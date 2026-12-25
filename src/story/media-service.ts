import { lstat } from "node:fs/promises";
import { join } from "node:path";
import {
  estimateGeminiTtsCostUsd,
  readAudioCacheEntry,
  synthesizeSceneAudioCached,
  ttsCacheKey,
  type GeminiTtsClient,
} from "../audio/gemini-tts.js";
import { compareAudioDurationToPlan } from "../audio/import.js";
import type { Job } from "../domain.js";
import { fail } from "../errors.js";
import {
  aspectRatioForDimensions,
  buildCharacterConsistencyPrompt,
  discoverReferenceImages,
  estimateGeminiImageCostUsd,
  generateSceneImageCached,
  readImageCacheEntry,
  type GeminiImageProvider,
} from "../media/gemini-image.js";
import { imageCacheKey } from "../media/image-provider.js";
import { getStoryPreset, type StoryPresetName } from "../presets/storybook.js";

export const DEFAULT_BEDTIME_ART_STYLE =
  "Warm soft watercolor storybook illustration for Thai bedtime story, gentle moonlight and amber lantern glow, cozy and peaceful atmosphere";

export interface StoryAudioCommandOptions {
  readonly execute?: boolean;
  readonly sceneId?: number;
  readonly voiceName?: string;
  readonly stylePrompt?: string;
  readonly cacheRoot?: string;
}

export interface StoryAssetsCommandOptions {
  readonly execute?: boolean;
  readonly sceneId?: number;
  readonly artStyle?: string;
  readonly cacheRoot?: string;
  readonly referencePaths?: readonly string[];
}

async function detectManualSceneAsset(
  jobDir: string,
  sceneId: number,
): Promise<"video" | "image" | null> {
  const videoStat = await lstat(
    join(jobDir, `manual/videos/scene-${sceneId}.mp4`),
  ).catch(() => null);
  if (videoStat?.isFile()) return "video";
  for (const ext of ["png", "jpg", "jpeg"] as const) {
    const imgStat = await lstat(
      join(jobDir, `manual/images/scene-${sceneId}.${ext}`),
    ).catch(() => null);
    if (imgStat?.isFile()) return "image";
  }
  return null;
}

function selectTargetScenes(job: Job, sceneId?: number) {
  if (sceneId === undefined) return job.Scenes_JSON;
  const target = job.Scenes_JSON.find((s) => s.id === sceneId);
  if (!target) fail("SCENE_NOT_FOUND", 3);
  return [target];
}

export async function runStoryAudio(input: {
  readonly job: Job;
  readonly preset: StoryPresetName;
  readonly model: string;
  readonly voiceName: string;
  readonly options: StoryAudioCommandOptions;
  readonly createTts?: () => GeminiTtsClient;
}) {
  const presetSpec = getStoryPreset(input.preset);
  const voiceName = input.options.voiceName ?? input.voiceName;
  const targets = selectTargetScenes(input.job, input.options.sceneId);
  const cacheDir = join(
    input.options.cacheRoot ?? ".stories-private",
    input.job.Job_ID,
    "audio-cache",
  );

  const planItems = await Promise.all(
    targets.map(async (scene) => {
      const cacheKey = ttsCacheKey({
        provider: "google-ai-studio",
        model: input.model,
        voiceName,
        stylePrompt: input.options.stylePrompt,
        language: presetSpec.language,
        text: scene.voice,
      });
      const hit = await readAudioCacheEntry(cacheDir, cacheKey);
      return { scene, cacheKey, cacheHit: hit !== null };
    }),
  );

  const uncachedSeconds = planItems
    .filter((item) => !item.cacheHit)
    .reduce((sum, item) => sum + item.scene.duration, 0);

  if (!input.options.execute) {
    // Dry-run default: never calls Google AI Studio API, never writes files, never prints full narration.
    return {
      readOnly: true as const,
      liveApiCalled: false as const,
      jobId: input.job.Job_ID,
      preset: presetSpec.id,
      provider: "google-ai-studio" as const,
      model: input.model,
      voiceName,
      totalScenes: planItems.length,
      cachedScenes: planItems.filter((item) => item.cacheHit).length,
      uncachedScenes: planItems.filter((item) => !item.cacheHit).length,
      estimatedCostUsd: estimateGeminiTtsCostUsd(uncachedSeconds),
      scenes: planItems.map(({ scene, cacheKey, cacheHit }) => ({
        id: scene.id,
        cacheKey,
        cacheHit,
        plannedSeconds: scene.duration,
      })),
    };
  }

  if (input.job.Status !== "PENDING" || input.job.Output_URL !== "") {
    fail("NOT_ELIGIBLE", 4);
  }
  const tts = input.createTts?.();
  if (!tts) fail("MISSING_GEMINI_TTS_CLIENT", 2);

  let generatedScenes = 0;
  let cachedScenes = 0;
  const scenes = [];
  for (const { scene } of planItems) {
    const result = await synthesizeSceneAudioCached({
      cacheDir,
      tts,
      text: scene.voice,
      language: presetSpec.language,
    });
    if (result.cacheHit) cachedScenes += 1;
    else generatedScenes += 1;
    const timing = compareAudioDurationToPlan(
      result.inspected.durationSeconds,
      scene.duration,
    );
    scenes.push({
      id: scene.id,
      file: result.file,
      sha256: result.meta.sha256,
      cacheHit: result.cacheHit,
      actualSeconds: result.inspected.durationSeconds,
      plannedSeconds: scene.duration,
      timingStatus: timing.status,
      autoTrimAllowed: timing.autoTrimAllowed,
      headerWarnings: result.inspected.headerWarnings,
    });
  }

  return {
    readOnly: false as const,
    liveApiCalled: generatedScenes > 0,
    jobId: input.job.Job_ID,
    preset: presetSpec.id,
    provider: "google-ai-studio" as const,
    model: tts.model,
    voiceName: tts.voiceName,
    generatedScenes,
    cachedScenes,
    scenes,
  };
}

export async function runStoryAssets(input: {
  readonly job: Job;
  readonly preset: StoryPresetName;
  readonly model: string;
  readonly options: StoryAssetsCommandOptions;
  readonly createProvider?: () => GeminiImageProvider;
}) {
  const presetSpec = getStoryPreset(input.preset);
  const aspectRatio = aspectRatioForDimensions(
    presetSpec.width,
    presetSpec.height,
  );
  const artStyle = input.options.artStyle?.trim() || DEFAULT_BEDTIME_ART_STYLE;
  const targets = selectTargetScenes(input.job, input.options.sceneId);
  const jobDir = join(
    input.options.cacheRoot ?? ".stories-private",
    input.job.Job_ID,
  );
  const cacheDir = join(jobDir, "image-cache");
  const discoveredRefs = await discoverReferenceImages(
    jobDir,
    input.options.referencePaths,
  );

  const planItems = await Promise.all(
    targets.map(async (scene) => {
      const manualAsset = await detectManualSceneAsset(jobDir, scene.id);
      const prompt = buildCharacterConsistencyPrompt({
        scenePrompt: scene.visualQuery,
        artStyle,
      });
      const cacheKey = imageCacheKey({
        provider: "google-ai-studio",
        model: input.model,
        prompt,
        width: presetSpec.width,
        height: presetSpec.height,
        referenceHashes: discoveredRefs.referenceHashes,
        parameters: { aspectRatio },
      });
      const hit =
        manualAsset === null
          ? await readImageCacheEntry(cacheDir, cacheKey)
          : null;
      return {
        scene,
        prompt,
        cacheKey,
        manualAsset,
        cacheHit: hit !== null,
      };
    }),
  );

  const skippedManualScenes = planItems.filter(
    (item) => item.manualAsset !== null,
  ).length;
  const cachedCount = planItems.filter(
    (item) => item.manualAsset === null && item.cacheHit,
  ).length;
  const uncachedCount = planItems.filter(
    (item) => item.manualAsset === null && !item.cacheHit,
  ).length;

  if (!input.options.execute) {
    // Dry-run default: never calls Google AI Studio API, never writes files.
    return {
      readOnly: true as const,
      liveApiCalled: false as const,
      jobId: input.job.Job_ID,
      preset: presetSpec.id,
      provider: "google-ai-studio" as const,
      model: input.model,
      aspectRatio,
      width: presetSpec.width,
      height: presetSpec.height,
      totalScenes: planItems.length,
      cachedScenes: cachedCount,
      skippedManualScenes,
      uncachedScenes: uncachedCount,
      referenceCount: discoveredRefs.references.length,
      referenceHashes: discoveredRefs.referenceHashes,
      estimatedCostUsd: estimateGeminiImageCostUsd(uncachedCount),
      scenes: planItems.map(({ scene, cacheKey, cacheHit, manualAsset }) => ({
        id: scene.id,
        cacheKey,
        cacheHit,
        manualAsset,
      })),
    };
  }

  if (input.job.Status !== "PENDING" || input.job.Output_URL !== "") {
    fail("NOT_ELIGIBLE", 4);
  }
  const provider = input.createProvider?.();
  if (!provider) fail("MISSING_GEMINI_IMAGE_CLIENT", 2);

  let generatedScenes = 0;
  let cachedScenes = 0;
  let skippedScenes = 0;
  const scenes = [];
  for (const { scene, prompt, manualAsset } of planItems) {
    if (manualAsset !== null) {
      skippedScenes += 1;
      scenes.push({
        id: scene.id,
        skipped: true as const,
        manualAsset,
        cacheHit: false,
      });
      continue;
    }
    const result = await generateSceneImageCached({
      cacheDir,
      provider,
      prompt,
      width: presetSpec.width,
      height: presetSpec.height,
      references: discoveredRefs.references,
    });
    if (result.cacheHit) cachedScenes += 1;
    else generatedScenes += 1;
    scenes.push({
      id: scene.id,
      file: result.file,
      sha256: result.meta.sha256,
      cacheHit: result.cacheHit,
      mimeType: result.meta.mimeType,
      width: result.meta.width,
      height: result.meta.height,
      humanReviewed: result.meta.humanReviewed,
    });
  }

  return {
    readOnly: false as const,
    liveApiCalled: generatedScenes > 0,
    jobId: input.job.Job_ID,
    preset: presetSpec.id,
    provider: "google-ai-studio" as const,
    model: provider.model,
    aspectRatio,
    generatedScenes,
    cachedScenes,
    skippedManualScenes: skippedScenes,
    referenceCount: discoveredRefs.references.length,
    referenceHashes: discoveredRefs.referenceHashes,
    scenes,
  };
}
