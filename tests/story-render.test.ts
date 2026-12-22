import { expect, it, vi } from "vitest";
import {
  computeSceneGainDb,
  inspectWav,
  measureActiveSpeechRmsDbfs,
} from "../src/audio/wav.js";
import { cli } from "../src/cli.js";
import { captions } from "../src/media/captions.js";
import { inspectImageBuffer } from "../src/media/local-image.js";
import { getStoryPreset } from "../src/presets/storybook.js";
import { storyGraph } from "../src/render/graph.js";
import { imageMotionFilter } from "../src/render/image-motion.js";
import { storyMusic } from "../src/render/music.js";
import { storyOverlay } from "../src/render/overlay.js";
import { createSolidPng, createToneWav } from "../src/render/story.js";
import { storyTimeline } from "../src/render/timeline.js";
import {
  motionSchema,
  musicMoodSchema,
  type TransitionEffect,
} from "../src/story/schema.js";

it.each([1, 3, 6, 10, 20, 24, 30])(
  "builds exact dynamic N-scene timeline for %i scenes",
  (count) => {
    const each = count === 24 ? 25 : 45 / count;
    const transitions: TransitionEffect[] = ["CROSSFADE", "FADE", "CUT"];
    const tl = storyTimeline(
      Array.from({ length: count }, (_, i) => ({
        id: i + 1,
        durationSeconds: each,
        transition: transitions[i % transitions.length],
        pauseAfterSeconds: i === 0 ? 0.5 : 0,
        timingEstimated: i === 0 && count === 1,
      })),
    );
    expect(tl.shots).toHaveLength(count);
    expect(tl.transitions).toHaveLength(count - 1);
    const totalShotFrames = tl.shots.reduce((sum, s) => sum + s.frameCount, 0);
    const totalOverlapFrames = tl.transitions.reduce(
      (sum, t) => sum + t.overlapFrames,
      0,
    );
    expect(totalShotFrames - totalOverlapFrames).toBe(tl.totalFrames);
    if (count === 24) {
      expect(tl.totalSeconds).toBe(600.5);
      expect(tl.totalFrames).toBe(18015);
    }
    expect(tl.hasEstimatedTiming).toBe(count === 1);
  },
);

it("preserves exact 24x25=600s=18000 frames and 45s=1350 frames without trimming", () => {
  const bedtime = storyTimeline(
    Array.from({ length: 24 }, (_, i) => ({
      id: i + 1,
      durationSeconds: 25,
      transition: "CROSSFADE" as const,
    })),
  );
  expect(bedtime.totalFrames).toBe(18000);
  const short = storyTimeline(
    Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      durationSeconds: 7.5,
      transition: "CROSSFADE" as const,
    })),
  );
  expect(short.totalFrames).toBe(1350);
});

it("rejects invalid timeline inputs", () => {
  expect(() => storyTimeline([])).toThrow("INVALID_STORY_TIMELINE");
  expect(() =>
    storyTimeline([{ id: 2, durationSeconds: 2, transition: "CUT" }]),
  ).toThrow("INVALID_STORY_TIMELINE");
  expect(() =>
    storyTimeline([{ id: 1, durationSeconds: 0.1, transition: "CUT" }]),
  ).toThrow("INVALID_STORY_TIMELINE");
  expect(() =>
    storyTimeline([
      { id: 1, durationSeconds: 2, transition: "CUT", pauseAfterSeconds: -1 },
    ]),
  ).toThrow("INVALID_STORY_TIMELINE");
});

it.each(motionSchema.options)(
  "generates safe FFmpeg zoompan filter for %s in 16:9 and 9:16",
  (motion) => {
    const f16 = imageMotionFilter({
      motion,
      width: 1920,
      height: 1080,
      fps: 30,
      frameCount: 60,
      focalX: 0.3,
      focalY: 0.6,
    });
    const f9 = imageMotionFilter({
      motion,
      width: 1080,
      height: 1920,
      fps: 30,
      frameCount: 45,
    });
    expect(f16).toContain(
      "scale=1920:1080:force_original_aspect_ratio=increase",
    );
    expect(f16).toContain("d=60:s=1920x1080:fps=30");
    expect(f16).toContain("setsar=1,settb=1/30,format=yuv420p");
    expect(f9).toContain("d=45:s=1080x1920:fps=30");
  },
);

it("rejects raw FFmpeg injection and invalid motion bounds", () => {
  expect(() =>
    imageMotionFilter({
      motion: "zoompan=z=1;rm -rf /" as never,
      width: 1920,
      height: 1080,
      fps: 30,
      frameCount: 30,
    }),
  ).toThrow("INVALID_MOTION_EFFECT");
  expect(() =>
    imageMotionFilter({
      motion: "STATIC",
      width: 1920,
      height: 1080,
      fps: 30,
      frameCount: 30,
      focalX: 1.5,
    }),
  ).toThrow("INVALID_MOTION_FOCAL");
});

it("builds dynamic N-scene filtergraph for PER_SCENE_WAV and SINGLE_WAV with SFX", () => {
  const preset = getStoryPreset("STORY_BEDTIME");
  const tl = storyTimeline([
    {
      id: 1,
      durationSeconds: 2,
      pauseAfterSeconds: 0.5,
      transition: "CROSSFADE",
    },
    { id: 2, durationSeconds: 2, transition: "CUT" },
    { id: 3, durationSeconds: 2, transition: "FADE" },
  ]);
  const perScene = storyGraph({
    preset,
    timeline: tl,
    scenes: [
      { motion: "SLOW_ZOOM_IN" },
      { motion: "PAN_RIGHT" },
      { motion: "KEN_BURNS" },
    ],
    audioMode: "PER_SCENE_WAV",
    hasMusic: true,
    sfx: [{ startSeconds: 1.2, gainDb: -12 }],
  });
  expect(perScene.filterComplex).toContain("xfade=transition=fade:");
  expect(perScene.filterComplex).toContain("concat=n=2:v=1:a=0");
  expect(perScene.filterComplex).toContain("apad=pad_dur=0.500000");
  expect(perScene.filterComplex).toContain("adelay=1200|1200");
  expect(perScene.filterComplex).toContain(
    "amix=inputs=3:duration=first:normalize=0",
  );
  expect(perScene.filterComplex).toContain("alimiter=limit=0.89");
  expect(perScene.filterComplex.lastIndexOf("xfade")).toBeLessThan(
    perScene.filterComplex.indexOf("ass=filename=captions.ass"),
  );

  const single = storyGraph({
    preset: getStoryPreset("STORY_SHORT"),
    timeline: tl,
    scenes: [
      { motion: "STATIC" },
      { motion: "SLOW_ZOOM_OUT" },
      { motion: "PAN_UP" },
    ],
    audioMode: "SINGLE_WAV",
    hasMusic: false,
  });
  expect(single.filterComplex).toContain("[3:a]aresample=48000");
  expect(single.filterComplex).toContain("[voice]anull[mix]");

  expect(() =>
    storyGraph({
      preset,
      timeline: tl,
      scenes: [
        { motion: "STATIC" },
        { motion: "STATIC" },
        { motion: "STATIC" },
      ],
      audioMode: "SINGLE_WAV",
      hasMusic: false,
      subtitleFile: "../evil.ass",
    }),
  ).toThrow("INVALID_SUBTITLE_FILE");
});

it("renders profile-aware Style E ASS overlay with safe margins, AI label, and reviewed cues", () => {
  const bedtime = getStoryPreset("STORY_BEDTIME");
  const short = getStoryPreset("STORY_SHORT");
  const narration = [
    {
      voice: "เคยไหมในคืนที่เงียบสงบ ดวงดาวค่อย ๆ ส่องแสง",
      seconds: 3,
    },
  ];
  const assWide = storyOverlay(narration, bedtime, {
    aiLabelRanges: [{ fromMs: 0, toMs: 2500 }],
  });
  expect(assWide).toContain("PlayResX: 1920");
  expect(assWide).toContain("PlayResY: 1080");
  expect(assWide).toContain("Style: Thai,Sukhumvit Set,58,");
  expect(assWide).toContain("ภาพจำลอง AI");
  expect(assWide).toContain("\\1c&H009CD9FF&");

  const assTall = storyOverlay(narration, short);
  expect(assTall).toContain("PlayResX: 1080");
  expect(assTall).toContain("PlayResY: 1920");
  expect(assTall).toContain("Style: Thai,Sukhumvit Set,76,");

  const reviewed = captions(narration, {
    maxGraphemesPerLine: 34,
    reviewedCues: [
      { scene: 1, from: 200, to: 1800, text: "ทบทวนเวลาแล้ว", estimated: false },
    ],
  });
  expect(reviewed.srt).toContain("00:00:00,200 --> 00:00:01,800");
  expect(() =>
    captions(narration, {
      maxGraphemesPerLine: 6,
      reviewedCues: [
        {
          scene: 1,
          from: 0,
          to: 1000,
          text: "ข้อความยาวเกินกรอบ",
          estimated: false,
        },
      ],
    }),
  ).toThrow("SUBTITLE_OVERFLOW");
  expect(() =>
    storyOverlay([{ voice: "ไทย{\\pos(0,0)}", seconds: 2 }], bedtime),
  ).toThrow("INVALID_OVERLAY");
  expect(() =>
    storyOverlay(narration, bedtime, { fontName: "Bad;Font{}" }),
  ).toThrow("INVALID_OVERLAY_FONT");
});

it.each(musicMoodSchema.options)(
  "synthesizes calm non-clipping stereo BGM for mood %s",
  (mood) => {
    const pcm = storyMusic(2, mood);
    expect(pcm.length).toBe(2 * 48000 * 4);
    let peak = 0;
    for (let i = 0; i < pcm.length; i += 2) {
      peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
    }
    expect(peak).toBeGreaterThan(200);
    expect(peak).toBeLessThan(3000);
    expect(pcm.readInt16LE(pcm.length - 2)).toBe(0);
    expect(pcm.readInt16LE(pcm.length - 4)).toBe(0);
  },
);

it("generates 600s storyMusic quickly with exact byte size", () => {
  const pcm = storyMusic(600, "WARM");
  expect(pcm.length).toBe(600 * 48000 * 4);
  expect(pcm.readInt16LE(pcm.length - 2)).toBe(0);
});

it("synthesizes audible sustained WARM bedtime lullaby with seamless 16s loop wrap", () => {
  const pcm = storyMusic(32, "WARM");
  const loopFrames = 16 * 48000;
  // Measure RMS over the steady middle region [1s, 17s] (outside fade-in/out).
  const startFrame = 1 * 48000;
  const endFrame = 17 * 48000;
  let sumSq = 0;
  let count = 0;
  for (let f = startFrame; f < endFrame; f++) {
    const l = pcm.readInt16LE(f * 4);
    const r = pcm.readInt16LE(f * 4 + 2);
    sumSq += l * l + r * r;
    count += 2;
  }
  const rms = Math.sqrt(sumSq / count);
  expect(rms).toBeGreaterThanOrEqual(600);
  expect(rms).toBeLessThanOrEqual(1600);

  // Seamless wrap check at the 16s boundary (no large step/click).
  const beforeL = pcm.readInt16LE((loopFrames - 1) * 4);
  const afterL = pcm.readInt16LE(loopFrames * 4);
  const beforeR = pcm.readInt16LE((loopFrames - 1) * 4 + 2);
  const afterR = pcm.readInt16LE(loopFrames * 4 + 2);
  expect(Math.abs(afterL - beforeL)).toBeLessThan(250);
  expect(Math.abs(afterR - beforeR)).toBeLessThan(250);
});

it("creates valid offline PNG and WAV fixtures", () => {
  const png = createSolidPng(64, 36, [24, 34, 58]);
  expect(inspectImageBuffer(png)).toMatchObject({
    mimeType: "image/png",
    width: 64,
    height: 36,
  });
  const wav = createToneWav(0.5, 220, 24000);
  expect(inspectWav(wav)).toMatchObject({
    sampleRate: 24000,
    channels: 1,
    durationSeconds: 0.5,
  });
});

it("routes render:story-fixture CLI safely and keeps jobs:render fail-closed", async () => {
  const dispatch = vi.fn(async () => ({}));
  const sink = vi.fn();
  expect(
    await cli(["render:story-fixture", "CT-004"], dispatch, sink, sink),
  ).toBe(2);
  expect(
    await cli(
      ["render:story-fixture", "--preset", "FACT"],
      dispatch,
      sink,
      sink,
    ),
  ).toBe(2);
  expect(await cli(["jobs:render", "CT-004"], dispatch, sink, sink)).toBe(7);
  expect(dispatch).not.toHaveBeenCalled();

  expect(
    await cli(
      ["render:story-fixture", "--preset", "STORY_SHORT"],
      dispatch,
      sink,
      sink,
    ),
  ).toBe(0);
  expect(dispatch).toHaveBeenCalledExactlyOnceWith(
    "render:story-fixture",
    undefined,
    "STORY_SHORT",
  );
});

it("levels per-scene active speech RMS safely and injects FFmpeg volume filter", () => {
  const quiet = createToneWav(0.5, 220, 24000); // amplitude ~6500 (~ -17 dBFS rms)
  const quietRms = measureActiveSpeechRmsDbfs(quiet);
  expect(quietRms).toBeLessThan(-16);
  expect(computeSceneGainDb(quietRms)).toBeGreaterThan(0);

  // Deadband near target (-16 dBFS) returns 0
  expect(computeSceneGainDb(-16.1)).toBe(0);
  expect(computeSceneGainDb(-15.9)).toBe(0);
  // Clamps extreme swings to [-6, +6]
  expect(computeSceneGainDb(-30)).toBe(6);
  expect(computeSceneGainDb(-5)).toBe(-6);
  // Quiet scene boosted, loud scene attenuated
  expect(computeSceneGainDb(-21)).toBe(5);
  expect(computeSceneGainDb(-13)).toBe(-3);

  const preset = getStoryPreset("STORY_SHORT");
  const tl = storyTimeline([
    { id: 1, durationSeconds: 2, transition: "CROSSFADE" },
    { id: 2, durationSeconds: 2, transition: "CROSSFADE" },
  ]);
  const leveled = storyGraph({
    preset,
    timeline: tl,
    scenes: [
      { motion: "STATIC", audioGainDb: 3.5 },
      { motion: "STATIC", audioGainDb: 0 },
    ],
    audioMode: "PER_SCENE_WAV",
    hasMusic: false,
  });
  expect(leveled.filterComplex).toContain(",volume=3.50dB[va0]");
  expect(leveled.filterComplex).not.toContain("volume=0.00dB");
  expect(() =>
    storyGraph({
      preset,
      timeline: tl,
      scenes: [{ motion: "STATIC", audioGainDb: 15 }, { motion: "STATIC" }],
      audioMode: "PER_SCENE_WAV",
      hasMusic: false,
    }),
  ).toThrow("INVALID_STORY_GRAPH");
});
