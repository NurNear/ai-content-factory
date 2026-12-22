import { lstat, readFile } from "node:fs/promises";
import { z } from "zod";
import { fail } from "../errors.js";
import { sha256Hex } from "../story/manifest.js";
import {
  nonEmptyText,
  resolveContainedPath,
  rightsStatusSchema,
} from "../story/schema.js";
import { inspectWav } from "./wav.js";

export const MAX_WAV_BYTES = 200 * 1024 * 1024;

export const audioRightsEvidenceSchema = z.strictObject({
  source: nonEmptyText,
  speaker: nonEmptyText,
  license: nonEmptyText,
  rightsStatus: rightsStatusSchema,
  commercialUseAllowed: z.boolean(),
  notes: nonEmptyText.optional(),
});
export type AudioRightsEvidence = z.infer<typeof audioRightsEvidenceSchema>;

export function compareAudioDurationToPlan(
  actualSeconds: number,
  plannedSeconds: number,
  toleranceSeconds = 0.25,
) {
  if (
    !Number.isFinite(actualSeconds) ||
    actualSeconds <= 0 ||
    !Number.isFinite(plannedSeconds) ||
    plannedSeconds <= 0 ||
    !Number.isFinite(toleranceSeconds) ||
    toleranceSeconds < 0
  ) {
    fail("INVALID_TIMING", 8);
  }
  const deltaSeconds = Number((actualSeconds - plannedSeconds).toFixed(6));
  const status =
    deltaSeconds > toleranceSeconds
      ? ("OVERRUN_REQUIRES_APPROVAL" as const)
      : deltaSeconds < -toleranceSeconds
        ? ("UNDERRUN" as const)
        : ("MATCH" as const);
  return {
    plannedSeconds,
    actualSeconds,
    deltaSeconds,
    status,
    autoTrimAllowed: false as const,
    requiresTimelineApproval: status === "OVERRUN_REQUIRES_APPROVAL",
  };
}

export interface ManualWavImportOptions {
  readonly rootDir: string;
  readonly relativePath: string;
  readonly expectedSha256?: string;
  readonly allowInconsistentByteRate?: boolean;
  readonly rights: AudioRightsEvidence;
}

export async function importManualWav(options: ManualWavImportOptions) {
  const rightsResult = audioRightsEvidenceSchema.safeParse(options.rights);
  if (!rightsResult.success) {
    fail("INVALID_AUDIO_RIGHTS", 1);
  }
  const fullPath = resolveContainedPath(options.rootDir, options.relativePath);
  const stat = await lstat(fullPath).catch(() => fail("ASSET_NOT_FOUND", 8));
  if (!stat.isFile()) {
    fail("UNSAFE_ASSET_PATH", 4);
  }
  if (stat.size <= 0 || stat.size > MAX_WAV_BYTES) {
    fail("INVALID_WAV_SIZE", 8);
  }
  const bytes = await readFile(fullPath);
  const sha256 = sha256Hex(bytes);
  if (
    options.expectedSha256 !== undefined &&
    sha256 !== options.expectedSha256
  ) {
    fail("FILE_HASH_MISMATCH", 4);
  }
  const inspected = inspectWav(bytes, {
    allowInconsistentByteRate: options.allowInconsistentByteRate,
  });
  return {
    originalImmutable: true as const,
    normalizationCopyPlannedOnly: true as const,
    technical: {
      relativePath: options.relativePath,
      bytes: bytes.length,
      sha256,
      ...inspected,
    },
    rights: rightsResult.data,
  };
}
