import { timeline, type StoryTimeline } from "./timeline.js";
import { imageMotionFilter } from "./image-motion.js";
import type { StoryPreset } from "../presets/storybook.js";
import type { MotionEffect } from "../story/schema.js";
import { fail } from "../errors.js";

// Coordinates are constants for the 1920x1080 Sonoma clip only.
export function graph(durations: readonly number[], music: boolean) {
  const { frames, fade, shots } = timeline(durations);
  const secs = (n: number) => (n / 30).toFixed(6);
  const crops = ["608:1080:656:0", "540:960:450:114", "576:1024:136:44"];
  const filters = [
    "[0:v]fps=30,format=yuv420p,split=3[s0][s1][s2]",
    ...shots.map(
      ({ start, end }, i) =>
        "[s" +
        i +
        "]trim=start_frame=" +
        start +
        ":end_frame=" +
        end +
        ",setpts=PTS-STARTPTS,crop=" +
        crops[i] +
        ",scale=1080:1920:flags=lanczos,setsar=1,settb=1/30[v" +
        i +
        "]",
    ),
    "[v0][v1]xfade=transition=fade:duration=" +
      secs(fade) +
      ":offset=" +
      secs(shots[1].start) +
      "[v01]",
    "[v01][v2]xfade=transition=fade:duration=" +
      secs(fade) +
      ":offset=" +
      secs(shots[2].start) +
      ",format=yuv420p,fade=in:s=0:n=6,fade=out:s=" +
      (frames - 9) +
      ":n=9,ass=filename=captions.ass:shaping=complex,format=yuv420p[v]",
    "[1:a][2:a][3:a]concat=n=3:v=0:a=1,aresample=48000,aformat=channel_layouts=stereo[voice]",
    music
      ? "[voice][4:a]amix=inputs=2:duration=first:normalize=0[mix]"
      : "[voice]anull[mix]",
    "[mix]alimiter=limit=0.89:level=false:latency=1[a]",
  ];
  return filters.join(";");
}

export interface StoryGraphScene {
  readonly kind?: "image" | "video";
  readonly motion: MotionEffect;
  readonly focalX?: number;
  readonly focalY?: number;
  readonly audioGainDb?: number;
}

export interface StoryGraphSfx {
  readonly startSeconds: number;
  readonly gainDb: number;
}

export interface StoryGraphInput {
  readonly preset: StoryPreset;
  readonly timeline: StoryTimeline;
  readonly scenes: readonly StoryGraphScene[];
  readonly audioMode: "PER_SCENE_WAV" | "SINGLE_WAV";
  readonly hasMusic: boolean;
  readonly sfx?: readonly StoryGraphSfx[];
  readonly subtitleFile?: string;
}

export function storyGraph(input: StoryGraphInput) {
  const { preset, timeline: tl, scenes, audioMode, hasMusic } = input;
  const sfx = input.sfx ?? [];
  const subtitleFile = input.subtitleFile ?? "captions.ass";
  if (!/^[A-Za-z0-9._-]+\.ass$/.test(subtitleFile)) {
    fail("INVALID_SUBTITLE_FILE", 10);
  }
  if (!scenes.length || scenes.length !== tl.shots.length) {
    fail("INVALID_STORY_GRAPH", 10);
  }
  for (const item of sfx) {
    if (
      !Number.isFinite(item.startSeconds) ||
      item.startSeconds < 0 ||
      !Number.isFinite(item.gainDb) ||
      item.gainDb > 0
    ) {
      fail("INVALID_SFX_SPEC", 10);
    }
  }

  const fps = tl.fps;
  const secs = (frames: number) => (frames / fps).toFixed(6);
  const filters: string[] = [];

  for (let i = 0; i < tl.shots.length; i++) {
    const shot = tl.shots[i];
    const scene = scenes[i];
    if ((scene.kind ?? "image") === "video") {
      filters.push(
        `[${i}:v]fps=${fps},scale=${preset.width}:${preset.height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${preset.width}:${preset.height},trim=start_frame=0:end_frame=${shot.frameCount},setpts=PTS-STARTPTS,setsar=1,settb=1/${fps},format=yuv420p[v${i}]`,
      );
    } else {
      filters.push(
        `[${i}:v]${imageMotionFilter({
          motion: scene.motion,
          width: preset.width,
          height: preset.height,
          fps,
          frameCount: shot.frameCount,
          focalX: scene.focalX,
          focalY: scene.focalY,
        })}[v${i}]`,
      );
    }
  }

  let currentLabel = "v0";
  for (let i = 0; i < tl.transitions.length; i++) {
    const tr = tl.transitions[i];
    const nextLabel = `v${i + 1}`;
    const outLabel = `m${i}`;
    if (tr.overlapFrames === 0) {
      filters.push(
        `[${currentLabel}][${nextLabel}]concat=n=2:v=1:a=0,settb=1/${fps}[${outLabel}]`,
      );
    } else {
      const xfadeMode = tr.transition === "FADE" ? "fadeblack" : "fade";
      filters.push(
        `[${currentLabel}][${nextLabel}]xfade=transition=${xfadeMode}:duration=${secs(tr.overlapFrames)}:offset=${secs(tr.offsetFrames)},settb=1/${fps}[${outLabel}]`,
      );
    }
    currentLabel = outLabel;
  }

  const fadeIn = Math.min(6, Math.max(1, Math.floor(tl.totalFrames / 6)));
  const fadeOut = Math.min(9, Math.max(1, Math.floor(tl.totalFrames / 6)));
  filters.push(
    `[${currentLabel}]format=yuv420p,fade=in:s=0:n=${fadeIn},fade=out:s=${tl.totalFrames - fadeOut}:n=${fadeOut},ass=filename=${subtitleFile}:shaping=complex,format=yuv420p[v]`,
  );

  const imageCount = tl.shots.length;
  let nextInputIdx = imageCount;
  if (audioMode === "PER_SCENE_WAV") {
    const sceneAudioLabels: string[] = [];
    for (let i = 0; i < imageCount; i++) {
      const idx = nextInputIdx++;
      const gainDb = scenes[i].audioGainDb;
      if (
        gainDb !== undefined &&
        (!Number.isFinite(gainDb) || gainDb < -12 || gainDb > 12)
      ) {
        fail("INVALID_STORY_GRAPH", 10);
      }
      const gain =
        gainDb !== undefined && Math.abs(gainDb) >= 0.01
          ? `,volume=${gainDb.toFixed(2)}dB`
          : "";
      const pause = tl.shots[i].pauseAfterSeconds;
      const pad = pause > 0 ? `,apad=pad_dur=${pause.toFixed(6)}` : "";
      filters.push(
        `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo${gain}${pad}[va${i}]`,
      );
      sceneAudioLabels.push(`[va${i}]`);
    }
    if (imageCount === 1) {
      filters.push(`[va0]anull[voice]`);
    } else {
      filters.push(
        `${sceneAudioLabels.join("")}concat=n=${imageCount}:v=0:a=1[voice]`,
      );
    }
  } else {
    const idx = nextInputIdx++;
    filters.push(
      `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo[voice]`,
    );
  }

  const mixInputs = ["[voice]"];
  if (hasMusic) {
    const musicIdx = nextInputIdx++;
    filters.push(
      `[${musicIdx}:a]aresample=48000,aformat=channel_layouts=stereo[bgm]`,
    );
    mixInputs.push("[bgm]");
  }
  for (let i = 0; i < sfx.length; i++) {
    const sfxIdx = nextInputIdx++;
    const delayMs = Math.round(sfx[i].startSeconds * 1000);
    filters.push(
      `[${sfxIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${sfx[i].gainDb}dB,adelay=${delayMs}|${delayMs}[sfx${i}]`,
    );
    mixInputs.push(`[sfx${i}]`);
  }

  if (mixInputs.length === 1) {
    filters.push(`[voice]anull[mix]`);
  } else {
    filters.push(
      `${mixInputs.join("")}amix=inputs=${mixInputs.length}:duration=first:normalize=0[mix]`,
    );
  }
  filters.push(`[mix]alimiter=limit=0.89:level=false:latency=1[a]`);

  return {
    filterComplex: filters.join(";"),
    videoMap: "[v]",
    audioMap: "[a]",
    expectedFrames: tl.totalFrames,
    totalSeconds: tl.totalSeconds,
  };
}
