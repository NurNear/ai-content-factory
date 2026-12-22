import { randomUUID } from "node:crypto";
import {
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  rmdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import { basename, join, relative, resolve } from "node:path";
import { z } from "zod";
import { readAudioCacheEntry, ttsCacheKey } from "../audio/gemini-tts.js";
import {
  compareAudioDurationToPlan,
  importManualWav,
} from "../audio/import.js";
import {
  GEMINI_DEFAULT_IMAGE_MODEL,
  GEMINI_DEFAULT_TTS_MODEL,
  GEMINI_DEFAULT_TTS_VOICE,
} from "../config.js";
import { id as jobIdSchema, type Job } from "../domain.js";
import { fail } from "../errors.js";
import {
  aspectRatioForDimensions,
  buildCharacterConsistencyPrompt,
  discoverReferenceImages,
  readImageCacheEntry,
} from "../media/gemini-image.js";
import { imageCacheKey } from "../media/image-provider.js";
import { importLocalImage } from "../media/local-image.js";
import { importLocalVideo } from "../media/local-video.js";
import { getStoryPreset, type StoryPresetName } from "../presets/storybook.js";
import {
  renderStoryLocal,
  verifyRenderedMp4,
  type LocalStorySceneInput,
} from "../render/story.js";
import {
  collectDeliveryBlockers,
  computeJobFingerprint,
  computeManifestFingerprint,
  deriveOutputPath,
  parseStoryManifest,
  sha256Hex,
  verifyManifestAgainstJob,
  type StoryManifest,
} from "./manifest.js";
import { DEFAULT_BEDTIME_ART_STYLE } from "./media-service.js";
import {
  resolveContainedPath,
  safeSlugSchema,
  type MotionEffect,
  type MusicMood,
  type RightsStatus,
} from "./schema.js";

const localRenderReceiptSchema = z.strictObject({
  jobId: jobIdSchema,
  variantId: safeSlugSchema,
  preset: z.enum(["STORY_BEDTIME", "STORY_SHORT"]),
  mode: z.enum(["preview", "render"]),
  manifestFingerprint: z.string().regex(/^[0-9a-f]{64}$/),
  file: z.string().min(1),
  bytes: z.int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  width: z.int().positive(),
  height: z.int().positive(),
  frames: z.int().positive(),
  fps: z.int().positive(),
  seconds: z.number().positive(),
  audioSeconds: z.number().positive(),
  peakDb: z.number().finite(),
  createdAt: z.string().min(1),
});
export type LocalRenderReceipt = z.infer<typeof localRenderReceiptSchema>;

export function defaultVariantId(preset: StoryPresetName): string {
  return preset === "STORY_BEDTIME" ? "master" : "short-01";
}

export function derivePreviewPath(
  manifest: Pick<StoryManifest, "jobId" | "variantId" | "preset">,
): string {
  return `outputs/${manifest.jobId}/${manifest.jobId}-${manifest.variantId}-${manifest.preset.toLowerCase()}-preview.mp4`;
}

function validateJobAndVariant(jobId: string, variantId: string) {
  if (!jobIdSchema.safeParse(jobId).success) fail("INVALID_JOB_ID", 2);
  if (!safeSlugSchema.safeParse(variantId).success) fail("INVALID_VARIANT", 2);
}

export function manifestFilePath(
  storiesRoot: string,
  jobId: string,
  variantId: string,
): string {
  validateJobAndVariant(jobId, variantId);
  return join(storiesRoot, jobId, `manifest-${variantId}.json`);
}

export function renderReceiptPath(
  storiesRoot: string,
  jobId: string,
  variantId: string,
  mode: "preview" | "render",
): string {
  validateJobAndVariant(jobId, variantId);
  return join(storiesRoot, jobId, `${mode}-${variantId}.json`);
}

async function writeAtomic0600(targetPath: string, data: string | Buffer) {
  const tempPath = `${targetPath}.${randomUUID()}.tmp`;
  await writeFile(tempPath, data, { mode: 0o600, flag: "wx" });
  try {
    await rename(tempPath, targetPath);
  } catch (e) {
    await unlink(tempPath).catch(() => {});
    throw e;
  }
}

async function readRegularFile(
  path: string,
  missingCode: string,
  missingExit: number,
): Promise<Buffer> {
  const info = await lstat(path).catch(() => fail(missingCode, missingExit));
  if (!info.isFile()) fail("UNSAFE_ASSET_PATH", 4);
  return readFile(path);
}

async function readLocalManifest(
  storiesRoot: string,
  jobId: string,
  variantId: string,
): Promise<{ path: string; manifest: StoryManifest }> {
  const path = manifestFilePath(storiesRoot, jobId, variantId);
  const bytes = await readRegularFile(path, "MANIFEST_NOT_FOUND", 3);
  let raw: unknown;
  try {
    raw = JSON.parse(bytes.toString("utf8"));
  } catch {
    return fail("INVALID_STORY_MANIFEST json", 1);
  }
  return { path, manifest: parseStoryManifest(raw) };
}

function toPosixRelative(rootDir: string, fullPath: string): string {
  const rel = relative(resolve(rootDir), resolve(fullPath)).replaceAll(
    "\\",
    "/",
  );
  // Validate containment.
  resolveContainedPath(rootDir, rel);
  return rel;
}

interface DiscoveredAudio {
  readonly source: "GEMINI_CACHE" | "MANUAL_WAV";
  readonly relativePath: string;
  readonly sha256: string;
  readonly durationSeconds: number;
  readonly sampleRate: number;
  readonly channels: 1 | 2;
  readonly peakDbfs: number;
  readonly provider?: string;
  readonly model?: string;
  readonly license: string;
  readonly rightsStatus: RightsStatus;
  readonly humanReviewed: boolean;
}

interface DiscoveredVisual {
  readonly kind: "image" | "video";
  readonly source: "GEMINI_CACHE" | "MANUAL_IMAGE" | "MANUAL_VIDEO";
  readonly relativePath: string;
  readonly sha256: string;
  readonly provider?: string;
  readonly model?: string;
  readonly license: string;
  readonly rightsStatus: RightsStatus;
  readonly humanReviewed: boolean;
}

async function fileExistsRegular(path: string): Promise<boolean> {
  const info = await lstat(path).catch(() => null);
  return info !== null && info.isFile();
}

export interface DiscoverStoryAssetsInput {
  readonly job: Job;
  readonly preset: StoryPresetName;
  readonly jobDir: string;
  readonly ttsModel: string;
  readonly voiceName: string;
  readonly imageModel: string;
  readonly artStyle: string;
  readonly stylePrompt?: string;
  readonly referencePaths?: readonly string[];
}

export async function discoverStoryAssets(input: DiscoverStoryAssetsInput) {
  const presetSpec = getStoryPreset(input.preset);
  const aspectRatio = aspectRatioForDimensions(
    presetSpec.width,
    presetSpec.height,
  );
  const audioCacheDir = join(input.jobDir, "audio-cache");
  const imageCacheDir = join(input.jobDir, "image-cache");
  const discoveredRefs = await discoverReferenceImages(
    input.jobDir,
    input.referencePaths,
  );

  const sceneAudio = new Map<number, DiscoveredAudio>();
  const sceneImages = new Map<number, DiscoveredVisual>();
  const missingAudioScenes: number[] = [];
  const missingImageScenes: number[] = [];
  let videoSceneCount = 0;

  for (const scene of input.job.Scenes_JSON) {
    // 1. Audio: Gemini cache first, then manual per-scene WAV fallback.
    const audioKey = ttsCacheKey({
      provider: "google-ai-studio",
      model: input.ttsModel,
      voiceName: input.voiceName,
      stylePrompt: input.stylePrompt,
      language: presetSpec.language,
      text: scene.voice,
    });
    const cachedAudio = await readAudioCacheEntry(audioCacheDir, audioKey);
    if (cachedAudio) {
      sceneAudio.set(scene.id, {
        source: "GEMINI_CACHE",
        relativePath: toPosixRelative(input.jobDir, cachedAudio.file),
        sha256: cachedAudio.meta.sha256,
        durationSeconds: cachedAudio.inspected.durationSeconds,
        sampleRate: cachedAudio.inspected.sampleRate,
        channels: cachedAudio.inspected.channels,
        peakDbfs: cachedAudio.inspected.peakDbfs,
        provider: cachedAudio.meta.provider,
        model: cachedAudio.meta.model,
        license: "google-ai-studio-review-required",
        rightsStatus: cachedAudio.meta.rightsStatus,
        humanReviewed: cachedAudio.meta.humanReviewed,
      });
    } else {
      const manualRel = `manual/audio/scene-${scene.id}.wav`;
      if (await fileExistsRegular(join(input.jobDir, manualRel))) {
        const imported = await importManualWav({
          rootDir: input.jobDir,
          relativePath: manualRel,
          allowInconsistentByteRate: true,
          rights: {
            source: "manual-local-wav",
            speaker: input.voiceName,
            license: "owner-supplied-review-required",
            rightsStatus: "PENDING_REVIEW",
            commercialUseAllowed: false,
          },
        });
        sceneAudio.set(scene.id, {
          source: "MANUAL_WAV",
          relativePath: manualRel,
          sha256: imported.technical.sha256,
          durationSeconds: imported.technical.durationSeconds,
          sampleRate: imported.technical.sampleRate,
          channels: imported.technical.channels,
          peakDbfs: imported.technical.peakDbfs,
          provider: "manual",
          license: imported.rights.license,
          rightsStatus: imported.rights.rightsStatus,
          humanReviewed: false,
        });
      } else {
        missingAudioScenes.push(scene.id);
      }
    }

    // 2. Visual: Manual Flow MP4 first, then Gemini image cache, then manual PNG/JPEG fallback.
    const manualVideoRel = `manual/videos/scene-${scene.id}.mp4`;
    if (await fileExistsRegular(join(input.jobDir, manualVideoRel))) {
      const imported = await importLocalVideo({
        rootDir: input.jobDir,
        relativePath: manualVideoRel,
        source: "manual-local-video",
        license: "owner-supplied-review-required",
        rightsStatus: "PENDING_REVIEW",
        provider: "manual",
        humanReviewed: false,
      });
      sceneImages.set(scene.id, {
        kind: "video",
        source: "MANUAL_VIDEO",
        relativePath: manualVideoRel,
        sha256: imported.technical.sha256,
        provider: "manual",
        license: imported.provenance.license,
        rightsStatus: imported.provenance.rightsStatus,
        humanReviewed: imported.provenance.humanReviewed,
      });
      videoSceneCount += 1;
      continue;
    }

    const prompt = buildCharacterConsistencyPrompt({
      scenePrompt: scene.visualQuery,
      artStyle: input.artStyle,
    });
    const imgKey = imageCacheKey({
      provider: "google-ai-studio",
      model: input.imageModel,
      prompt,
      width: presetSpec.width,
      height: presetSpec.height,
      referenceHashes: discoveredRefs.referenceHashes,
      parameters: { aspectRatio },
    });
    const cachedImage = await readImageCacheEntry(imageCacheDir, imgKey);
    if (cachedImage) {
      sceneImages.set(scene.id, {
        kind: "image",
        source: "GEMINI_CACHE",
        relativePath: toPosixRelative(input.jobDir, cachedImage.file),
        sha256: cachedImage.meta.sha256,
        provider: cachedImage.meta.provider,
        model: cachedImage.meta.model,
        license: "google-ai-studio-review-required",
        rightsStatus: cachedImage.meta.rightsStatus,
        humanReviewed: cachedImage.meta.humanReviewed,
      });
    } else {
      let foundManual = false;
      for (const ext of ["png", "jpg"] as const) {
        const manualRel = `manual/images/scene-${scene.id}.${ext}`;
        if (await fileExistsRegular(join(input.jobDir, manualRel))) {
          const imported = await importLocalImage({
            rootDir: input.jobDir,
            relativePath: manualRel,
            source: "manual-local-image",
            license: "owner-supplied-review-required",
            rightsStatus: "PENDING_REVIEW",
            provider: "manual",
            humanReviewed: false,
          });
          sceneImages.set(scene.id, {
            kind: "image",
            source: "MANUAL_IMAGE",
            relativePath: manualRel,
            sha256: imported.technical.sha256,
            provider: "manual",
            license: imported.provenance.license,
            rightsStatus: imported.provenance.rightsStatus,
            humanReviewed: imported.provenance.humanReviewed,
          });
          foundManual = true;
          break;
        }
      }
      if (!foundManual) missingImageScenes.push(scene.id);
    }
  }

  let singleAudio: DiscoveredAudio | undefined;
  let audioMode: "PER_SCENE_WAV" | "SINGLE_WAV" = "PER_SCENE_WAV";
  if (missingAudioScenes.length === input.job.Scenes_JSON.length) {
    const singleRel = "manual/audio/narration.wav";
    if (await fileExistsRegular(join(input.jobDir, singleRel))) {
      const imported = await importManualWav({
        rootDir: input.jobDir,
        relativePath: singleRel,
        allowInconsistentByteRate: true,
        rights: {
          source: "manual-local-single-wav",
          speaker: input.voiceName,
          license: "owner-supplied-review-required",
          rightsStatus: "PENDING_REVIEW",
          commercialUseAllowed: false,
        },
      });
      singleAudio = {
        source: "MANUAL_WAV",
        relativePath: singleRel,
        sha256: imported.technical.sha256,
        durationSeconds: imported.technical.durationSeconds,
        sampleRate: imported.technical.sampleRate,
        channels: imported.technical.channels,
        peakDbfs: imported.technical.peakDbfs,
        provider: "manual",
        license: imported.rights.license,
        rightsStatus: imported.rights.rightsStatus,
        humanReviewed: false,
      };
      audioMode = "SINGLE_WAV";
      missingAudioScenes.length = 0;
    }
  }

  const actualDurationSeconds =
    audioMode === "SINGLE_WAV" && singleAudio
      ? singleAudio.durationSeconds
      : sceneAudio.size === input.job.Scenes_JSON.length
        ? Number(
            input.job.Scenes_JSON.reduce(
              (sum, s) => sum + (sceneAudio.get(s.id)?.durationSeconds ?? 0),
              0,
            ).toFixed(6),
          )
        : undefined;

  return {
    audioMode,
    sceneAudio,
    singleAudio,
    sceneImages,
    videoSceneCount,
    referenceCount: discoveredRefs.references.length,
    referenceHashes: discoveredRefs.referenceHashes,
    missingAudioScenes,
    missingImageScenes,
    actualDurationSeconds,
  };
}

export interface PrepareStoryManifestInput {
  readonly job: Job;
  readonly preset: StoryPresetName;
  readonly variantId?: string;
  readonly ttsModel?: string;
  readonly voiceName?: string;
  readonly imageModel?: string;
  readonly artStyle?: string;
  readonly stylePrompt?: string;
  readonly referencePaths?: readonly string[];
  readonly motion?: MotionEffect;
  readonly musicMood?: MusicMood;
  readonly showAiBadge?: boolean;
  readonly execute?: boolean;
  readonly overwrite?: boolean;
  readonly storiesRoot?: string;
  readonly outputsRoot?: string;
}

export async function prepareStoryManifest(input: PrepareStoryManifestInput) {
  const presetSpec = getStoryPreset(input.preset);
  const variantId = input.variantId ?? defaultVariantId(input.preset);
  const storiesRoot = input.storiesRoot ?? ".stories-private";
  const outputsRoot = input.outputsRoot ?? "outputs";
  const manifestPath = manifestFilePath(
    storiesRoot,
    input.job.Job_ID,
    variantId,
  );
  const jobDir = join(storiesRoot, input.job.Job_ID);
  const artStyle = input.artStyle?.trim() || DEFAULT_BEDTIME_ART_STYLE;

  const discovered = await discoverStoryAssets({
    job: input.job,
    preset: input.preset,
    jobDir,
    ttsModel: input.ttsModel ?? GEMINI_DEFAULT_TTS_MODEL,
    voiceName: input.voiceName ?? GEMINI_DEFAULT_TTS_VOICE,
    imageModel: input.imageModel ?? GEMINI_DEFAULT_IMAGE_MODEL,
    artStyle,
    stylePrompt: input.stylePrompt,
    referencePaths: input.referencePaths,
  });

  const timingComparison =
    discovered.actualDurationSeconds !== undefined
      ? compareAudioDurationToPlan(
          discovered.actualDurationSeconds,
          input.job.Duration,
        )
      : null;

  const outputPath = join(
    outputsRoot,
    input.job.Job_ID,
    basename(
      deriveOutputPath({
        jobId: input.job.Job_ID,
        variantId,
        preset: input.preset,
      }),
    ),
  );

  if (!input.execute) {
    return {
      readOnly: true as const,
      prepared: false as const,
      jobId: input.job.Job_ID,
      variantId,
      preset: input.preset,
      manifestPath,
      outputPath,
      totalScenes: input.job.Scenes_JSON.length,
      readyAudioScenes:
        discovered.audioMode === "SINGLE_WAV"
          ? input.job.Scenes_JSON.length
          : discovered.sceneAudio.size,
      readyImageScenes: discovered.sceneImages.size,
      readyVideoScenes: discovered.videoSceneCount,
      referenceCount: discovered.referenceCount,
      missingAudioScenes: discovered.missingAudioScenes,
      missingImageScenes: discovered.missingImageScenes,
      audioMode: discovered.audioMode,
      plannedDurationSeconds: input.job.Duration,
      actualDurationSeconds: discovered.actualDurationSeconds ?? null,
      timingComparison,
    };
  }

  if (
    input.job.Status !== "PENDING" ||
    input.job.Output_URL !== "" ||
    input.job.Error_Message !== ""
  ) {
    fail("NOT_ELIGIBLE", 4);
  }
  if (
    discovered.missingAudioScenes.length > 0 ||
    discovered.missingImageScenes.length > 0
  ) {
    fail(
      `MISSING_STORY_ASSETS audio=${discovered.missingAudioScenes.join(",") || "none"} image=${discovered.missingImageScenes.join(",") || "none"}`,
      4,
    );
  }
  if (!input.overwrite && (await fileExistsRegular(manifestPath))) {
    fail("MANIFEST_ALREADY_EXISTS", 4);
  }

  const assetProvenance: StoryManifest["assetProvenance"] = [];
  for (const scene of input.job.Scenes_JSON) {
    const visual = discovered.sceneImages.get(scene.id)!;
    const isVideo = visual.kind === "video";
    assetProvenance.push({
      assetId: `${isVideo ? "vid" : "img"}-${scene.id}`,
      kind: visual.kind,
      source: visual.source,
      license: visual.license,
      rightsStatus: visual.rightsStatus,
      provider: visual.provider,
      model: visual.model,
      sha256: visual.sha256,
      relativePath: visual.relativePath,
      humanReviewed: visual.humanReviewed,
    });
  }
  if (discovered.audioMode === "SINGLE_WAV" && discovered.singleAudio) {
    assetProvenance.push({
      assetId: "audio-narration",
      kind: "audio",
      source: discovered.singleAudio.source,
      license: discovered.singleAudio.license,
      rightsStatus: discovered.singleAudio.rightsStatus,
      provider: discovered.singleAudio.provider,
      model: discovered.singleAudio.model,
      sha256: discovered.singleAudio.sha256,
      relativePath: discovered.singleAudio.relativePath,
      humanReviewed: discovered.singleAudio.humanReviewed,
    });
  } else {
    for (const scene of input.job.Scenes_JSON) {
      const aud = discovered.sceneAudio.get(scene.id)!;
      assetProvenance.push({
        assetId: `audio-scene-${scene.id}`,
        kind: "audio",
        source: aud.source,
        license: aud.license,
        rightsStatus: aud.rightsStatus,
        provider: aud.provider,
        model: aud.model,
        sha256: aud.sha256,
        relativePath: aud.relativePath,
        humanReviewed: aud.humanReviewed,
      });
    }
  }

  const firstAudio = discovered.singleAudio ?? discovered.sceneAudio.get(1)!;
  const manifest = parseStoryManifest({
    schemaVersion: "2.0",
    jobId: input.job.Job_ID,
    variantId,
    preset: input.preset,
    sourceFingerprint: computeJobFingerprint(input.job),
    title: input.job.Topic,
    artStyle,
    characters: [],
    scenes: input.job.Scenes_JSON.map((scene) => {
      const aud = discovered.sceneAudio.get(scene.id);
      const visual = discovered.sceneImages.get(scene.id);
      const isVideo = visual?.kind === "video";
      return {
        id: scene.id,
        voice: scene.voice,
        plannedDuration: scene.duration,
        actualDuration: aud?.durationSeconds,
        imagePrompt: buildCharacterConsistencyPrompt({
          scenePrompt: scene.visualQuery,
          artStyle,
        }),
        characterIds: [],
        assetReference: `${isVideo ? "vid" : "img"}-${scene.id}`,
        motion: input.motion ?? presetSpec.defaultMotion,
        transition: presetSpec.defaultTransition,
        aiLabeled:
          input.showAiBadge === false
            ? false
            : isVideo || visual?.source === "GEMINI_CACHE",
      };
    }),
    plannedDuration: input.job.Duration,
    actualDuration: discovered.actualDurationSeconds,
    audio: {
      source: "MANUAL_TOVA_WAV",
      mode: discovered.audioMode,
      relativePath:
        discovered.audioMode === "SINGLE_WAV"
          ? discovered.singleAudio?.relativePath
          : undefined,
      sha256:
        discovered.audioMode === "SINGLE_WAV"
          ? discovered.singleAudio?.sha256
          : undefined,
      plannedDurationSeconds: input.job.Duration,
      actualDurationSeconds: discovered.actualDurationSeconds,
      timingStatus:
        discovered.audioMode === "SINGLE_WAV" ? "ESTIMATED_CUES" : "MEASURED",
      sampleRate: firstAudio.sampleRate,
      channels: firstAudio.channels,
      peakDbfs: firstAudio.peakDbfs,
      narrationTrimAllowed: false,
    },
    music: {
      mood: input.musicMood ?? presetSpec.defaultMusicMood,
      style: presetSpec.bgmStyle,
      targetLufs: presetSpec.loudnessTargetLufs,
      licenseStatus: "VERIFIED",
    },
    sfx: [],
    assetProvenance,
  });

  await mkdir(jobDir, { recursive: true, mode: 0o700 });
  await writeAtomic0600(manifestPath, JSON.stringify(manifest, null, 2));

  return {
    readOnly: false as const,
    prepared: true as const,
    jobId: manifest.jobId,
    variantId: manifest.variantId,
    preset: manifest.preset,
    manifestPath,
    manifestFingerprint: computeManifestFingerprint(manifest),
    outputPath,
    plannedDurationSeconds: manifest.plannedDuration,
    actualDurationSeconds: manifest.actualDuration ?? null,
    timingComparison,
    deliveryBlockedReasons: collectDeliveryBlockers(manifest),
  };
}

export async function validateLocalStory(input: {
  readonly job: Job;
  readonly variantId?: string;
  readonly storiesRoot?: string;
  readonly outputsRoot?: string;
}) {
  const variantId = input.variantId ?? "master";
  const storiesRoot = input.storiesRoot ?? ".stories-private";
  const outputsRoot = input.outputsRoot ?? "outputs";
  const { path: manifestPath, manifest } = await readLocalManifest(
    storiesRoot,
    input.job.Job_ID,
    variantId,
  );
  const jobDir = join(storiesRoot, input.job.Job_ID);
  const verified = await verifyManifestAgainstJob(manifest, input.job, {
    hashFile: async (relativePath) => {
      const full = resolveContainedPath(jobDir, relativePath);
      const bytes = await readRegularFile(full, "ASSET_NOT_FOUND", 4);
      return sha256Hex(bytes);
    },
  });
  if (manifest.audio.relativePath && manifest.audio.sha256) {
    const audioFull = resolveContainedPath(jobDir, manifest.audio.relativePath);
    const bytes = await readRegularFile(audioFull, "ASSET_NOT_FOUND", 4);
    if (sha256Hex(bytes) !== manifest.audio.sha256) {
      fail("FILE_HASH_MISMATCH audio", 4);
    }
  }
  const actualDurationSeconds =
    manifest.actualDuration ?? manifest.plannedDuration;
  const outputPath = join(
    outputsRoot,
    manifest.jobId,
    basename(deriveOutputPath(manifest)),
  );
  return {
    readOnly: true as const,
    valid: true as const,
    jobId: manifest.jobId,
    variantId: manifest.variantId,
    preset: manifest.preset,
    manifestPath,
    manifestFingerprint: computeManifestFingerprint(manifest),
    outputPath,
    frameBudget: verified.frameBudget,
    plannedDurationSeconds: manifest.plannedDuration,
    actualDurationSeconds,
    timingComparison: compareAudioDurationToPlan(
      actualDurationSeconds,
      manifest.plannedDuration,
    ),
    deliveryBlockedReasons: verified.deliveryBlockedReasons,
  };
}

export interface RenderLocalStoryJobInput {
  readonly job: Job;
  readonly variantId?: string;
  readonly mode: "preview" | "render";
  readonly maxScenes?: number;
  readonly execute?: boolean;
  readonly overwrite?: boolean;
  readonly acceptActualTiming?: boolean;
  readonly showAiBadge?: boolean;
  readonly storiesRoot?: string;
  readonly outputsRoot?: string;
}

export async function renderLocalStoryJob(input: RenderLocalStoryJobInput) {
  const variantId = input.variantId ?? "master";
  const storiesRoot = input.storiesRoot ?? ".stories-private";
  const outputsRoot = input.outputsRoot ?? "outputs";
  const validated = await validateLocalStory({
    job: input.job,
    variantId,
    storiesRoot,
    outputsRoot,
  });
  const { manifest } = await readLocalManifest(
    storiesRoot,
    input.job.Job_ID,
    variantId,
  );
  const presetSpec = getStoryPreset(manifest.preset);
  const selectedScenes =
    input.mode === "preview" && input.maxScenes !== undefined
      ? manifest.scenes.slice(
          0,
          Math.min(input.maxScenes, manifest.scenes.length),
        )
      : manifest.scenes;

  const isSingleAudio = manifest.audio.mode === "SINGLE_WAV";
  const plannedSeconds = Number(
    selectedScenes.reduce((sum, s) => sum + s.plannedDuration, 0).toFixed(6),
  );
  const actualSeconds =
    isSingleAudio && selectedScenes.length === manifest.scenes.length
      ? (manifest.actualDuration ?? plannedSeconds)
      : Number(
          selectedScenes
            .reduce(
              (sum, s) => sum + (s.actualDuration ?? s.plannedDuration),
              0,
            )
            .toFixed(6),
        );
  const timingComparison = compareAudioDurationToPlan(
    actualSeconds,
    plannedSeconds,
  );

  const outputName = basename(
    input.mode === "preview"
      ? derivePreviewPath(manifest)
      : deriveOutputPath(manifest),
  );
  const targetDir = join(outputsRoot, manifest.jobId);
  const targetOutputPath = join(targetDir, outputName);
  const receiptFile = renderReceiptPath(
    storiesRoot,
    manifest.jobId,
    variantId,
    input.mode,
  );

  if (!input.execute) {
    return {
      readOnly: true as const,
      rendered: false as const,
      mode: input.mode,
      jobId: manifest.jobId,
      variantId: manifest.variantId,
      preset: manifest.preset,
      outputPath: targetOutputPath,
      sceneCount: selectedScenes.length,
      plannedSeconds,
      actualSeconds,
      timingComparison,
      requiresActualTimingApproval: timingComparison.requiresTimelineApproval,
      deliveryBlockedReasons: validated.deliveryBlockedReasons,
    };
  }

  if (
    input.job.Status !== "PENDING" ||
    input.job.Output_URL !== "" ||
    input.job.Error_Message !== ""
  ) {
    fail("NOT_ELIGIBLE", 4);
  }
  if (timingComparison.requiresTimelineApproval && !input.acceptActualTiming) {
    fail("AUDIO_OVERRUN_REQUIRES_APPROVAL", 4);
  }
  if (!input.overwrite && (await fileExistsRegular(targetOutputPath))) {
    fail("OUTPUT_ALREADY_EXISTS", 4);
  }

  const jobDir = join(storiesRoot, manifest.jobId);
  await mkdir(storiesRoot, { recursive: true, mode: 0o700 });
  const lockDir = join(storiesRoot, "render.lock");
  try {
    await mkdir(lockDir, { mode: 0o700 });
  } catch {
    return fail("STORY_RENDER_LOCKED", 10);
  }

  const workDir = await mkdtemp(join(jobDir, "work-"));
  try {
    const assetById = new Map(
      manifest.assetProvenance.map((item) => [item.assetId, item]),
    );
    const localScenes: LocalStorySceneInput[] = selectedScenes.map((scene) => {
      const visualAsset = assetById.get(scene.assetReference);
      if (!visualAsset) {
        fail("MISSING_ASSET_REFERENCE " + scene.assetReference, 4);
      }
      const audioAsset = isSingleAudio
        ? undefined
        : assetById.get(`audio-scene-${scene.id}`);
      if (!isSingleAudio && !audioAsset) {
        fail("MISSING_SCENE_AUDIO " + scene.id, 4);
      }
      const visualPath = resolveContainedPath(jobDir, visualAsset.relativePath);
      return {
        id: scene.id,
        imageFile: visualAsset.kind === "video" ? undefined : visualPath,
        videoFile: visualAsset.kind === "video" ? visualPath : undefined,
        audioFile: audioAsset
          ? resolveContainedPath(jobDir, audioAsset.relativePath)
          : undefined,
        voice: scene.voice,
        durationSeconds:
          isSingleAudio && selectedScenes.length === manifest.scenes.length
            ? (manifest.actualDuration ?? manifest.plannedDuration) *
              (scene.plannedDuration / manifest.plannedDuration)
            : (scene.actualDuration ?? scene.plannedDuration),
        motion: scene.motion,
        transition: scene.transition,
        aiLabeled: input.showAiBadge === false ? false : scene.aiLabeled,
        timingEstimated: isSingleAudio,
      };
    });

    const singleAudioFile =
      isSingleAudio && manifest.audio.relativePath
        ? resolveContainedPath(jobDir, manifest.audio.relativePath)
        : undefined;

    const rendered = await renderStoryLocal({
      workDir,
      outputName,
      preset: presetSpec,
      scenes: localScenes,
      singleAudioFile,
      musicMood: manifest.music.mood,
    });

    await mkdir(targetDir, { recursive: true, mode: 0o700 });
    const tempOut = `${targetOutputPath}.${randomUUID()}.tmp`;
    await copyFile(rendered.file, tempOut);
    await rename(tempOut, targetOutputPath);

    const mp4Bytes = await readFile(targetOutputPath);
    const sha256 = sha256Hex(mp4Bytes);
    const receipt: LocalRenderReceipt = {
      jobId: manifest.jobId,
      variantId: manifest.variantId,
      preset: manifest.preset,
      mode: input.mode,
      manifestFingerprint: validated.manifestFingerprint,
      file: targetOutputPath,
      bytes: rendered.bytes,
      sha256,
      width: rendered.width,
      height: rendered.height,
      frames: rendered.frames,
      fps: rendered.fps,
      seconds: rendered.seconds,
      audioSeconds: rendered.audioSeconds,
      peakDb: rendered.peakDb,
      createdAt: new Date().toISOString(),
    };
    await writeAtomic0600(receiptFile, JSON.stringify(receipt, null, 2));

    return {
      readOnly: false as const,
      rendered: true as const,
      mode: input.mode,
      jobId: manifest.jobId,
      variantId: manifest.variantId,
      preset: manifest.preset,
      file: targetOutputPath,
      receiptFile,
      bytes: rendered.bytes,
      sha256,
      width: rendered.width,
      height: rendered.height,
      frames: rendered.frames,
      fps: rendered.fps,
      seconds: rendered.seconds,
      audioSeconds: rendered.audioSeconds,
      peakDb: rendered.peakDb,
      decoded: true as const,
      deliveryBlockedReasons: validated.deliveryBlockedReasons,
    };
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
    await rmdir(lockDir).catch(() => {});
  }
}

export async function verifyLocalStoryOutput(input: {
  readonly jobId: string;
  readonly variantId?: string;
  readonly mode?: "preview" | "render";
  readonly storiesRoot?: string;
  readonly outputsRoot?: string;
}) {
  const variantId = input.variantId ?? "master";
  const mode = input.mode ?? "render";
  const storiesRoot = input.storiesRoot ?? ".stories-private";
  const outputsRoot = input.outputsRoot ?? "outputs";
  const { manifest } = await readLocalManifest(
    storiesRoot,
    input.jobId,
    variantId,
  );
  const presetSpec = getStoryPreset(manifest.preset);
  const targetOutputPath = join(
    outputsRoot,
    manifest.jobId,
    basename(
      mode === "preview"
        ? derivePreviewPath(manifest)
        : deriveOutputPath(manifest),
    ),
  );
  const receiptPath = renderReceiptPath(
    storiesRoot,
    manifest.jobId,
    variantId,
    mode,
  );
  let receipt: LocalRenderReceipt | null = null;
  if (await fileExistsRegular(receiptPath)) {
    const raw = JSON.parse(await readFile(receiptPath, "utf8"));
    const parsed = localRenderReceiptSchema.safeParse(raw);
    if (!parsed.success) fail("INVALID_RENDER_RECEIPT", 4);
    receipt = parsed.data;
  }

  const expectedSeconds =
    receipt !== null && mode === "preview"
      ? receipt.seconds
      : (manifest.actualDuration ?? manifest.plannedDuration);
  const verified = await verifyRenderedMp4(targetOutputPath, expectedSeconds, {
    width: presetSpec.width,
    height: presetSpec.height,
    fps: presetSpec.fps,
  });

  if (receipt !== null) {
    const manifestFingerprint = computeManifestFingerprint(manifest);
    if (
      receipt.sha256 !== verified.sha256 ||
      receipt.bytes !== verified.bytes ||
      receipt.manifestFingerprint !== manifestFingerprint
    ) {
      fail("RECEIPT_MISMATCH", 4);
    }
  }

  return {
    readOnly: true as const,
    verified: true as const,
    mode,
    jobId: manifest.jobId,
    variantId: manifest.variantId,
    preset: manifest.preset,
    ...verified,
    receiptMatched: receipt !== null,
    deliveryBlockedReasons: collectDeliveryBlockers(manifest),
  };
}
