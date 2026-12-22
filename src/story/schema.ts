import { isAbsolute, relative, resolve } from "node:path";
import { z } from "zod";
import { fail } from "../errors.js";

export const nonEmptyText = z.string().regex(/\S/);

export const motionSchema = z.enum([
  "STATIC",
  "SLOW_ZOOM_IN",
  "SLOW_ZOOM_OUT",
  "PAN_LEFT",
  "PAN_RIGHT",
  "PAN_UP",
  "PAN_DOWN",
  "KEN_BURNS",
]);
export type MotionEffect = z.infer<typeof motionSchema>;

export const transitionSchema = z.enum(["CUT", "FADE", "CROSSFADE"]);
export type TransitionEffect = z.infer<typeof transitionSchema>;

export const musicMoodSchema = z.enum([
  "WARM",
  "HAPPY",
  "SAD",
  "MYSTERIOUS",
  "ADVENTURE",
  "EMOTIONAL",
]);
export type MusicMood = z.infer<typeof musicMoodSchema>;

export const rightsStatusSchema = z.enum([
  "VERIFIED",
  "PENDING_REVIEW",
  "RESTRICTED",
]);
export type RightsStatus = z.infer<typeof rightsStatusSchema>;

export const assetKindSchema = z.enum([
  "image",
  "video",
  "audio",
  "music",
  "sfx",
]);
export type AssetKind = z.infer<typeof assetKindSchema>;

export const timingStatusSchema = z.enum([
  "PLANNED",
  "MEASURED",
  "ESTIMATED_CUES",
]);
export type TimingStatus = z.infer<typeof timingStatusSchema>;

export const sha256Schema = z.string().regex(/^[0-9a-f]{64}$/);
export const safeSlugSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/);

export const safeRelativePathSchema = z
  .string()
  .min(1)
  .max(240)
  .refine((value) => {
    if (value.startsWith("/") || value.startsWith("\\")) return false;
    if (value.includes("\\") || value.includes("\0")) return false;
    if (/[\p{Cc};|&$`{}'"<>]/u.test(value)) return false;
    if (/^[A-Za-z]:/.test(value)) return false;
    const segments = value.split("/");
    return segments.every(
      (seg) => seg.length > 0 && seg !== "." && seg !== "..",
    );
  }, "unsafe relative path");

export function resolveContainedPath(
  rootDir: string,
  relativePath: string,
): string {
  const parsed = safeRelativePathSchema.safeParse(relativePath);
  if (!parsed.success) fail("UNSAFE_ASSET_PATH", 4);
  const root = resolve(rootDir);
  const full = resolve(root, parsed.data);
  const rel = relative(root, full);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) {
    fail("UNSAFE_ASSET_PATH", 4);
  }
  return full;
}

export const assetProvenanceItemSchema = z.strictObject({
  assetId: safeSlugSchema,
  kind: assetKindSchema,
  source: nonEmptyText,
  license: nonEmptyText,
  rightsStatus: rightsStatusSchema,
  provider: nonEmptyText.optional(),
  model: nonEmptyText.optional(),
  sha256: sha256Schema,
  relativePath: safeRelativePathSchema,
  humanReviewed: z.boolean(),
});
export type AssetProvenanceItem = z.infer<typeof assetProvenanceItemSchema>;

export const audioManifestSchema = z.strictObject({
  source: z.enum(["MANUAL_TOVA_WAV", "MOCK"]),
  mode: z.enum(["SINGLE_WAV", "PER_SCENE_WAV"]),
  relativePath: safeRelativePathSchema.optional(),
  sha256: sha256Schema.optional(),
  plannedDurationSeconds: z.number().positive(),
  actualDurationSeconds: z.number().positive().optional(),
  timingStatus: timingStatusSchema,
  sampleRate: z.int().positive().optional(),
  channels: z.int().min(1).max(2).optional(),
  peakDbfs: z.number().finite().max(0).optional(),
  silenceSeconds: z.number().nonnegative().optional(),
  narrationTrimAllowed: z.literal(false),
});
export type AudioManifest = z.infer<typeof audioManifestSchema>;

export const musicManifestSchema = z.strictObject({
  mood: musicMoodSchema,
  style: nonEmptyText,
  relativePath: safeRelativePathSchema.optional(),
  sha256: sha256Schema.optional(),
  targetLufs: z.number().finite().max(0).optional(),
  licenseStatus: rightsStatusSchema,
});
export type MusicManifest = z.infer<typeof musicManifestSchema>;

export const sfxItemSchema = z.strictObject({
  id: safeSlugSchema,
  name: nonEmptyText,
  relativePath: safeRelativePathSchema,
  sha256: sha256Schema,
  startSeconds: z.number().nonnegative(),
  gainDb: z.number().finite().max(0),
  licenseStatus: rightsStatusSchema,
});
export type SfxItem = z.infer<typeof sfxItemSchema>;

export const sourceExcerptSchema = z
  .strictObject({
    sourceSceneIds: z.array(z.int().positive()).min(1).optional(),
    audioStartSeconds: z.number().nonnegative().optional(),
    audioEndSeconds: z.number().positive().optional(),
  })
  .refine((excerpt) => {
    const hasScenes = excerpt.sourceSceneIds !== undefined;
    const hasStart = excerpt.audioStartSeconds !== undefined;
    const hasEnd = excerpt.audioEndSeconds !== undefined;
    if (hasStart !== hasEnd) return false;
    if (
      hasStart &&
      hasEnd &&
      excerpt.audioEndSeconds! <= excerpt.audioStartSeconds!
    )
      return false;
    return hasScenes || (hasStart && hasEnd);
  }, "invalid source excerpt bounds");
export type SourceExcerpt = z.infer<typeof sourceExcerptSchema>;
