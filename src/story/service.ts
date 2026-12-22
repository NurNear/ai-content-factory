import type { z } from "zod";
import type { Job, settings } from "../domain.js";
import {
  getStoryPreset,
  presetWarnings,
  type StoryPresetName,
} from "../presets/storybook.js";
import { computeJobFingerprint } from "./manifest.js";
import { calculateFrameBudget } from "./storyboard.js";

export interface PlanStoryInput {
  readonly job: Job;
  readonly config: z.infer<typeof settings>;
  readonly testData: boolean | null;
  readonly preset: StoryPresetName;
}

export function planStoryJob({
  job,
  config,
  testData,
  preset,
}: PlanStoryInput) {
  const presetSpec = getStoryPreset(preset);
  const frameBudget = calculateFrameBudget(
    job.Scenes_JSON.map((s) => s.duration),
    presetSpec.fps,
  );
  const requestedProfile = {
    width: presetSpec.width,
    height: presetSpec.height,
    fps: presetSpec.fps,
    language: presetSpec.language,
    aspectRatio: presetSpec.aspectRatio,
  };
  const configuredProfile = {
    width: config.width,
    height: config.height,
    fps: config.fps,
    language: config.language,
  };
  const profileCompatible =
    config.width === presetSpec.width &&
    config.height === presetSpec.height &&
    config.fps === presetSpec.fps &&
    config.language === presetSpec.language;

  const blockers: string[] = [];
  if (testData === true) blockers.push("TEST_DATA");
  else if (testData === null) blockers.push("TEST_MODE_UNKNOWN");
  if (job.Status !== "PENDING") blockers.push("NOT_ELIGIBLE");
  if (job.Output_URL !== "") blockers.push("EXISTING_OUTPUT");
  if (job.Error_Message !== "") blockers.push("EXISTING_ERROR");
  if (!profileCompatible) blockers.push("PROFILE_MISMATCH");

  const profileRecommendation = profileCompatible
    ? null
    : `Settings configures ${config.width}x${config.height}@${config.fps} (${config.language}) while ${presetSpec.id} requires ${presetSpec.width}x${presetSpec.height}@${presetSpec.fps} (${presetSpec.language}); keep Settings unchanged in read-only mode and approve multi-profile support before production.`;

  // Never include full Script, Hook or scene voice narration in plan output.
  return {
    readOnly: true as const,
    productionEnabled: false as const,
    jobId: job.Job_ID,
    status: job.Status,
    preset: presetSpec.id,
    testData,
    sourceFingerprint: computeJobFingerprint(job),
    duration: job.Duration,
    sceneCount: job.Scenes_JSON.length,
    plannedFrames: frameBudget.totalFrames,
    requestedProfile,
    configuredProfile,
    profileCompatible,
    profileRecommendation,
    warnings: presetWarnings(job, presetSpec),
    blockers,
    pendingChecks: [
      "Owner episode approval",
      "Character reference and visual consistency review",
      "Manual Tova WAV import and actual duration check",
      "Asset source and license verification",
      "Thai subtitle Style E safe-area and timing review",
      "Paid API cost approval (if requested)",
    ],
    plannedWorkflow: [
      "Local Story Manifest (Step 11 contract)",
      "Approved AI illustrations + manual Tova WAV import",
      "Actual audio timing and dynamic N-scene timeline",
      "Still-image motion + Style E subtitles + BGM/SFX",
      "FFmpeg local preview + quality check + owner review",
      "Explicit approved private Drive delivery + Sheets readback",
    ],
  };
}
