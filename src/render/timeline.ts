import { fail } from "../errors.js";
import type { TransitionEffect } from "../story/schema.js";
export function timeline(durations: readonly number[]) {
  if (
    durations.length !== 3 ||
    durations.some((n) => !Number.isFinite(n) || n < 0.5)
  )
    fail("UNSUPPORTED_DEMO_TIMING", 10);
  const [a, b, c] = durations;
  const frames = Math.ceil((a + b + c) * 30);
  const first = Math.round(a * 30),
    second = Math.round((a + b) * 30);
  const half = 4;
  // Every dissolve spans eight frames centred on a narration boundary.
  return {
    frames,
    fade: 2 * half,
    shots: [
      { start: 0, end: first + half },
      { start: first - half, end: second + half },
      { start: second - half, end: frames },
    ],
  };
}

export interface StoryTimelineSceneInput {
  readonly id: number;
  readonly durationSeconds: number;
  readonly transition: TransitionEffect;
  readonly pauseAfterSeconds?: number;
  readonly timingEstimated?: boolean;
}

export interface StoryTimelineShot {
  readonly id: number;
  readonly baseStartFrame: number;
  readonly baseEndFrame: number;
  readonly baseFrames: number;
  readonly startPadFrames: number;
  readonly endPadFrames: number;
  readonly frameCount: number;
  readonly pauseAfterSeconds: number;
}

export interface StoryTimelineTransition {
  readonly fromSceneId: number;
  readonly toSceneId: number;
  readonly transition: TransitionEffect;
  readonly overlapFrames: number;
  readonly beforeFrames: number;
  readonly afterFrames: number;
  readonly offsetFrames: number;
}

export interface StoryTimeline {
  readonly fps: number;
  readonly totalSeconds: number;
  readonly totalFrames: number;
  readonly shots: readonly StoryTimelineShot[];
  readonly transitions: readonly StoryTimelineTransition[];
  readonly hasEstimatedTiming: boolean;
}

export function storyTimeline(
  scenes: readonly StoryTimelineSceneInput[],
  options?: { readonly fps?: number; readonly crossfadeFrames?: number },
): StoryTimeline {
  const fps = options?.fps ?? 30;
  const crossfadeFrames = options?.crossfadeFrames ?? 12;
  if (
    !scenes.length ||
    !Number.isInteger(fps) ||
    fps <= 0 ||
    !Number.isInteger(crossfadeFrames) ||
    crossfadeFrames < 0
  ) {
    fail("INVALID_STORY_TIMELINE", 10);
  }
  const effectiveDurations = scenes.map((scene, index) => {
    const pause = scene.pauseAfterSeconds ?? 0;
    if (
      scene.id !== index + 1 ||
      !Number.isFinite(scene.durationSeconds) ||
      scene.durationSeconds < 0.25 ||
      !Number.isFinite(pause) ||
      pause < 0
    ) {
      fail("INVALID_STORY_TIMELINE", 10);
    }
    return scene.durationSeconds + pause;
  });

  const totalSeconds = Number(
    effectiveDurations.reduce((sum, n) => sum + n, 0).toFixed(6),
  );
  const totalFrames = Math.ceil(totalSeconds * fps);

  let cumulative = 0;
  let prevEnd = 0;
  const baseRanges = effectiveDurations.map((duration, index) => {
    cumulative += duration;
    const isLast = index === effectiveDurations.length - 1;
    const targetEnd = isLast
      ? totalFrames
      : Math.min(totalFrames, Math.round(Number(cumulative.toFixed(6)) * fps));
    const endFrame = Math.max(prevEnd + 1, targetEnd);
    const startFrame = prevEnd;
    prevEnd = endFrame;
    return {
      baseStartFrame: startFrame,
      baseEndFrame: endFrame,
      baseFrames: endFrame - startFrame,
    };
  });

  const transitions: StoryTimelineTransition[] = [];
  for (let i = 0; i < scenes.length - 1; i++) {
    const transition = scenes[i].transition;
    const maxAllowed = Math.floor(
      Math.min(baseRanges[i].baseFrames, baseRanges[i + 1].baseFrames) / 3,
    );
    const clamped =
      transition === "CUT" ? 0 : Math.min(crossfadeFrames, maxAllowed);
    const overlapFrames = clamped < 2 ? 0 : clamped;
    const beforeFrames = Math.floor(overlapFrames / 2);
    const afterFrames = overlapFrames - beforeFrames;
    transitions.push({
      fromSceneId: scenes[i].id,
      toSceneId: scenes[i + 1].id,
      transition,
      overlapFrames,
      beforeFrames,
      afterFrames,
      offsetFrames: baseRanges[i].baseEndFrame - beforeFrames,
    });
  }

  const shots: StoryTimelineShot[] = scenes.map((scene, i) => {
    const startPadFrames = i === 0 ? 0 : transitions[i - 1].beforeFrames;
    const endPadFrames =
      i === scenes.length - 1 ? 0 : transitions[i].afterFrames;
    const base = baseRanges[i];
    return {
      id: scene.id,
      baseStartFrame: base.baseStartFrame,
      baseEndFrame: base.baseEndFrame,
      baseFrames: base.baseFrames,
      startPadFrames,
      endPadFrames,
      frameCount: startPadFrames + base.baseFrames + endPadFrames,
      pauseAfterSeconds: scene.pauseAfterSeconds ?? 0,
    };
  });

  return {
    fps,
    totalSeconds,
    totalFrames: Math.max(totalFrames, prevEnd),
    shots,
    transitions,
    hasEstimatedTiming: scenes.some((s) => s.timingEstimated === true),
  };
}
