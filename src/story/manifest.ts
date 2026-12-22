import { createHash } from "node:crypto";
import { z } from "zod";
import { id, type Job } from "../domain.js";
import { fail } from "../errors.js";
import { getStoryPreset, storyPresetSchema } from "../presets/storybook.js";
import { characterProfileSchema, validateCharacters } from "./characters.js";
import {
  assetProvenanceItemSchema,
  audioManifestSchema,
  musicManifestSchema,
  nonEmptyText,
  safeSlugSchema,
  sfxItemSchema,
  sha256Schema,
  sourceExcerptSchema,
} from "./schema.js";
import {
  calculateFrameBudget,
  storySceneSchema,
  validateStoryboardScenes,
} from "./storyboard.js";

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return Object.fromEntries(entries.map(([k, v]) => [k, sortKeys(v)]));
  }
  return value;
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

export function sha256Hex(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

export function computeJobFingerprint(j: Job): string {
  return sha256Hex(
    canonicalJson({
      jobId: j.Job_ID,
      topic: j.Topic,
      hook: j.Hook,
      script: j.Script,
      duration: j.Duration,
      scenes: j.Scenes_JSON.map((s) => ({
        id: s.id,
        duration: s.duration,
        voice: s.voice,
        visualQuery: s.visualQuery,
      })),
    }),
  );
}

export const storyManifestSchema = z.strictObject({
  schemaVersion: z.literal("2.0"),
  jobId: id,
  variantId: safeSlugSchema,
  preset: storyPresetSchema,
  parentJobId: id.optional(),
  sourceFingerprint: sha256Schema,
  sourceExcerpt: sourceExcerptSchema.optional(),
  title: nonEmptyText,
  artStyle: nonEmptyText,
  characters: z.array(characterProfileSchema),
  scenes: z.array(storySceneSchema).min(1),
  plannedDuration: z.number().positive(),
  actualDuration: z.number().positive().optional(),
  audio: audioManifestSchema,
  music: musicManifestSchema,
  sfx: z.array(sfxItemSchema),
  assetProvenance: z.array(assetProvenanceItemSchema),
});
export type StoryManifest = z.infer<typeof storyManifestSchema>;

export function computeManifestFingerprint(manifest: StoryManifest): string {
  return sha256Hex(canonicalJson(manifest));
}

export function deriveOutputPath(
  manifest: Pick<StoryManifest, "jobId" | "variantId" | "preset">,
): string {
  return `outputs/${manifest.jobId}/${manifest.jobId}-${manifest.variantId}-${manifest.preset.toLowerCase()}.mp4`;
}

export function parseStoryManifest(input: unknown): StoryManifest {
  const result = storyManifestSchema.safeParse(input);
  if (!result.success) {
    fail(
      "INVALID_STORY_MANIFEST " +
        result.error.issues.map((issue) => issue.path.join(".")).join(","),
      1,
    );
  }
  const manifest = result.data;
  validateStoryboardScenes(manifest.scenes, manifest.plannedDuration);
  validateCharacters(
    manifest.characters,
    manifest.scenes.flatMap((scene) => scene.characterIds),
  );

  const assetIds = new Set<string>();
  for (const item of manifest.assetProvenance) {
    if (assetIds.has(item.assetId)) {
      fail("DUPLICATE_ASSET_ID " + item.assetId, 1);
    }
    assetIds.add(item.assetId);
  }
  for (const scene of manifest.scenes) {
    if (!assetIds.has(scene.assetReference)) {
      fail("MISSING_ASSET_REFERENCE " + scene.assetReference, 1);
    }
  }
  if (
    Math.abs(manifest.audio.plannedDurationSeconds - manifest.plannedDuration) >
    1e-6
  ) {
    fail("AUDIO_PLANNED_DURATION_MISMATCH", 1);
  }
  if (
    manifest.preset === "STORY_SHORT" &&
    manifest.parentJobId !== undefined &&
    manifest.sourceExcerpt === undefined
  ) {
    fail("MISSING_SOURCE_EXCERPT", 1);
  }
  return manifest;
}

export function collectDeliveryBlockers(manifest: StoryManifest): string[] {
  const reasons: string[] = [];
  for (const item of manifest.assetProvenance) {
    if (item.rightsStatus !== "VERIFIED") {
      reasons.push(`UNVERIFIED_ASSET_RIGHTS:${item.assetId}`);
    }
    if (!item.humanReviewed) {
      reasons.push(`UNREVIEWED_ASSET:${item.assetId}`);
    }
  }
  if (manifest.music.licenseStatus !== "VERIFIED") {
    reasons.push("UNVERIFIED_MUSIC_RIGHTS");
  }
  for (const sfx of manifest.sfx) {
    if (sfx.licenseStatus !== "VERIFIED") {
      reasons.push(`UNVERIFIED_SFX_RIGHTS:${sfx.id}`);
    }
  }
  for (const character of manifest.characters) {
    for (const ref of character.referenceImages) {
      if (!ref.humanApproved) {
        reasons.push(`UNAPPROVED_CHARACTER_REF:${character.id}/${ref.id}`);
      }
    }
  }
  return reasons;
}

export async function verifyManifestAgainstJob(
  manifest: StoryManifest,
  job: Job,
  options?: { hashFile?: (relativePath: string) => Promise<string> },
) {
  if (manifest.jobId !== job.Job_ID) {
    fail("MANIFEST_JOB_MISMATCH", 1);
  }
  if (manifest.sourceFingerprint !== computeJobFingerprint(job)) {
    fail("MANIFEST_FINGERPRINT_MISMATCH", 1);
  }
  if (manifest.scenes.length !== job.Scenes_JSON.length) {
    fail("MANIFEST_SCENE_MISMATCH count", 1);
  }
  for (let i = 0; i < manifest.scenes.length; i++) {
    const ms = manifest.scenes[i];
    const js = job.Scenes_JSON[i];
    if (
      ms.id !== js.id ||
      ms.voice !== js.voice ||
      Math.abs(ms.plannedDuration - js.duration) > 1e-6
    ) {
      fail("MANIFEST_SCENE_MISMATCH scene " + js.id, 1);
    }
  }
  if (Math.abs(manifest.plannedDuration - job.Duration) > 1e-6) {
    fail("MANIFEST_DURATION_MISMATCH", 1);
  }
  if (options?.hashFile) {
    for (const item of manifest.assetProvenance) {
      const actualHash = await options.hashFile(item.relativePath);
      if (actualHash !== item.sha256) {
        fail("FILE_HASH_MISMATCH " + item.assetId, 4);
      }
    }
  }
  const preset = getStoryPreset(manifest.preset);
  return {
    valid: true,
    jobId: manifest.jobId,
    variantId: manifest.variantId,
    preset: manifest.preset,
    outputPath: deriveOutputPath(manifest),
    frameBudget: calculateFrameBudget(
      manifest.scenes.map((s) => s.plannedDuration),
      preset.fps,
    ),
    deliveryBlockedReasons: collectDeliveryBlockers(manifest),
  };
}

export function verifyShortVariantAgainstParent(
  shortManifest: StoryManifest,
  parentManifest: StoryManifest,
) {
  if (
    shortManifest.preset !== "STORY_SHORT" ||
    parentManifest.preset !== "STORY_BEDTIME"
  ) {
    fail("INVALID_VARIANT_PRESETS", 1);
  }
  if (shortManifest.parentJobId !== parentManifest.jobId) {
    fail("PARENT_JOB_MISMATCH", 1);
  }
  if (
    shortManifest.sourceFingerprint !==
    computeManifestFingerprint(parentManifest)
  ) {
    fail("PARENT_FINGERPRINT_MISMATCH", 1);
  }
  const outputPath = deriveOutputPath(shortManifest);
  const parentOutputPath = deriveOutputPath(parentManifest);
  if (
    shortManifest.variantId === parentManifest.variantId ||
    outputPath === parentOutputPath
  ) {
    fail("VARIANT_OUTPUT_COLLISION", 1);
  }
  const excerpt = shortManifest.sourceExcerpt;
  if (!excerpt) {
    fail("MISSING_SOURCE_EXCERPT", 1);
  }
  if (excerpt.sourceSceneIds) {
    const validSceneIds = new Set(parentManifest.scenes.map((s) => s.id));
    for (const sceneId of excerpt.sourceSceneIds) {
      if (!validSceneIds.has(sceneId)) {
        fail("EXCERPT_OUT_OF_BOUNDS scene " + sceneId, 1);
      }
    }
  }
  if (
    excerpt.audioStartSeconds !== undefined &&
    excerpt.audioEndSeconds !== undefined
  ) {
    if (
      excerpt.audioStartSeconds < 0 ||
      excerpt.audioEndSeconds <= excerpt.audioStartSeconds ||
      excerpt.audioEndSeconds > parentManifest.plannedDuration + 1e-6
    ) {
      fail("EXCERPT_OUT_OF_BOUNDS audio range", 1);
    }
  }
  return {
    valid: true,
    parentJobId: parentManifest.jobId,
    variantId: shortManifest.variantId,
    outputPath,
    parentOutputPath,
    separateJobRequiredForDelivery:
      shortManifest.jobId === parentManifest.jobId,
  };
}
