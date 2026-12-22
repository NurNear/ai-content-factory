import { z } from "zod";
import { fail } from "../errors.js";
import { sceneVisualDirectionSchema } from "./characters.js";
import {
  motionSchema,
  nonEmptyText,
  safeSlugSchema,
  transitionSchema,
} from "./schema.js";

export const storySceneSchema = z.strictObject({
  id: z.int().positive(),
  voice: z.string().regex(/\S/).regex(/[ก-ฮ]/),
  plannedDuration: z.number().positive(),
  actualDuration: z.number().positive().optional(),
  imagePrompt: nonEmptyText,
  characterIds: z.array(safeSlugSchema),
  assetReference: safeSlugSchema,
  motion: motionSchema,
  transition: transitionSchema,
  direction: sceneVisualDirectionSchema.optional(),
  aiLabeled: z.boolean().optional(),
});
export type StoryScene = z.infer<typeof storySceneSchema>;

export interface SceneFrameBudget {
  readonly id: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly frameCount: number;
}

export interface FrameBudget {
  readonly fps: number;
  readonly totalSeconds: number;
  readonly totalFrames: number;
  readonly scenes: readonly SceneFrameBudget[];
}

export function calculateFrameBudget(
  durations: readonly number[],
  fps = 30,
): FrameBudget {
  if (
    !durations.length ||
    !Number.isInteger(fps) ||
    fps <= 0 ||
    durations.some((d) => !Number.isFinite(d) || d <= 0)
  ) {
    fail("INVALID_FRAME_BUDGET", 1);
  }
  const rawTotal = durations.reduce((sum, d) => sum + d, 0);
  const stableTotal = Number(rawTotal.toFixed(6));
  const totalFrames = Math.ceil(stableTotal * fps);
  let cumulative = 0;
  let prevEnd = 0;
  const scenes: SceneFrameBudget[] = durations.map((duration, index) => {
    cumulative += duration;
    const isLast = index === durations.length - 1;
    const targetEnd = isLast
      ? totalFrames
      : Math.min(totalFrames, Math.round(Number(cumulative.toFixed(6)) * fps));
    const endFrame = Math.max(prevEnd + 1, targetEnd);
    const startFrame = prevEnd;
    prevEnd = endFrame;
    return {
      id: index + 1,
      startFrame,
      endFrame,
      frameCount: endFrame - startFrame,
    };
  });
  return {
    fps,
    totalSeconds: stableTotal,
    totalFrames: Math.max(totalFrames, prevEnd),
    scenes,
  };
}

export function validateStoryboardScenes(
  scenes: readonly StoryScene[],
  plannedDuration: number,
) {
  if (
    !scenes.length ||
    !Number.isFinite(plannedDuration) ||
    plannedDuration <= 0
  ) {
    fail("SCENE_MISMATCH empty or invalid duration", 1);
  }
  for (let i = 0; i < scenes.length; i++) {
    if (scenes[i].id !== i + 1) {
      fail("SCENE_MISMATCH sequence", 1);
    }
  }
  const total = scenes.reduce((sum, s) => sum + s.plannedDuration, 0);
  if (Math.abs(total - plannedDuration) > 1e-6) {
    fail("SCENE_MISMATCH duration sum", 1);
  }
}
