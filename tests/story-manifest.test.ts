import { expect, it } from "vitest";
import { parseJob } from "../src/domain.js";
import {
  BEDTIME_VOICE_PRESET,
  buildBedtimeVoiceStylePrompt,
  getStoryPreset,
  presetWarnings,
  STORY_PRESETS,
  SUNRISE_REFERENCE,
} from "../src/presets/storybook.js";
import { checkOutput } from "../src/render/quality.js";
import {
  canonicalJson,
  computeJobFingerprint,
  computeManifestFingerprint,
  deriveOutputPath,
  parseStoryManifest,
  sha256Hex,
  verifyManifestAgainstJob,
  verifyShortVariantAgainstParent,
  type StoryManifest,
} from "../src/story/manifest.js";
import { resolveContainedPath } from "../src/story/schema.js";
import { calculateFrameBudget } from "../src/story/storyboard.js";

const STAMP = "2026-12-21T10:00:00+07:00";
const HASH_A = sha256Hex("asset-a");
const HASH_B = sha256Hex("ref-a");
const HASH_C = sha256Hex("music-a");

function makeScenes(count: number, eachSeconds: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    duration: eachSeconds,
    voice: `คืนที่ดาวส่องแสง ฉากที่ ${i + 1}`,
    visualQuery: `bedtime forest lantern scene ${i + 1}`,
  }));
}

function makeJob(count: number, eachSeconds: number, jobId = "CT-101") {
  const scenes = makeScenes(count, eachSeconds);
  const duration = count * eachSeconds;
  return parseJob({
    Job_ID: jobId,
    Created_At: STAMP,
    Category: "นิทานสอนใจ",
    Topic: "โคมไฟกลางป่าดาว",
    Hook: "เคยไหมที่คืนเงียบสงบทำให้ใจอบอุ่น",
    Script: scenes.map((s) => s.voice).join(" "),
    Scenes_JSON: JSON.stringify(scenes),
    Duration: duration,
    Caption: "นิทานก่อนนอน",
    Hashtags: "#นิทานก่อนนอน",
    Sources: "original story",
    Status: "PENDING",
    Progress: 0,
    Output_URL: "",
    Error_Message: "",
    Updated_At: STAMP,
    Retry_Count: 0,
  });
}

function makeManifest(
  job: ReturnType<typeof makeJob>,
  preset: "STORY_BEDTIME" | "STORY_SHORT" = "STORY_BEDTIME",
  variantId = "master-v1",
): StoryManifest {
  return {
    schemaVersion: "2.0",
    jobId: job.Job_ID,
    variantId,
    preset,
    sourceFingerprint: computeJobFingerprint(job),
    title: job.Topic,
    artStyle: "Warm watercolor storybook illustration",
    characters: [
      {
        id: "mali",
        name: "มะลิ",
        appearance: "เด็กหญิงผมสั้นสีดำ ตาอบอุ่น",
        clothing: "เสื้อนอนผ้าฝ้ายสีครีม",
        palette: ["#f6ead7", "#6f8fa8", "#e8c47d"],
        personality: "อ่อนโยน ช่างสงสัย",
        referenceImages: [
          {
            id: "mali-ref-1",
            relativePath: "characters/mali-front.png",
            sha256: HASH_B,
            humanApproved: true,
          },
        ],
        humanConsistencyReviewRequired: true,
      },
    ],
    scenes: job.Scenes_JSON.map((s) => ({
      id: s.id,
      voice: s.voice,
      plannedDuration: s.duration,
      imagePrompt: `Warm watercolor illustration for scene ${s.id}`,
      characterIds: ["mali"],
      assetReference: `img-${s.id}`,
      motion: "SLOW_ZOOM_IN",
      transition: "CROSSFADE",
      direction: {
        action: "walking softly with a warm lantern",
        camera: "wide calm framing",
        location: "quiet starry forest path",
        lighting: "soft amber lantern glow",
        mood: "peaceful bedtime",
      },
      aiLabeled: true,
    })),
    plannedDuration: job.Duration,
    audio: {
      source: "MANUAL_TOVA_WAV",
      mode: "SINGLE_WAV",
      plannedDurationSeconds: job.Duration,
      timingStatus: "PLANNED",
      narrationTrimAllowed: false,
    },
    music: {
      mood: "WARM",
      style: "Soft piano and ambient pad",
      sha256: HASH_C,
      targetLufs: -17,
      licenseStatus: "VERIFIED",
    },
    sfx: [],
    assetProvenance: job.Scenes_JSON.map((s) => ({
      assetId: `img-${s.id}`,
      kind: "image",
      source: "local-approved",
      license: "original-generated",
      rightsStatus: "VERIFIED",
      provider: "mock",
      model: "mock-bedtime-v1",
      sha256: HASH_A,
      relativePath: `images/scene-${s.id}.png`,
      humanReviewed: true,
    })),
  };
}

it("defines STORY_BEDTIME (1920x1080, 600s) and STORY_SHORT (1080x1920, 45s) with sunrise reference", () => {
  const bedtime = getStoryPreset("STORY_BEDTIME");
  const short = getStoryPreset("STORY_SHORT");
  expect(bedtime).toMatchObject({
    width: 1920,
    height: 1080,
    aspectRatio: "16:9",
    fps: 30,
    targetDurationSeconds: 600,
    allowLoudEndCta: false,
  });
  expect(bedtime.storyArcGuide).toHaveLength(7);
  expect(short).toMatchObject({
    width: 1080,
    height: 1920,
    aspectRatio: "9:16",
    fps: 30,
    targetDurationSeconds: 45,
    allowLoudEndCta: false,
  });
  expect(SUNRISE_REFERENCE.role).toBe("HISTORICAL_REFERENCE_ONLY");
  expect(() => getStoryPreset("FACT" as never)).toThrow("INVALID_STORY_PRESET");
  expect(Object.keys(STORY_PRESETS)).toEqual(["STORY_BEDTIME", "STORY_SHORT"]);
});

it("applies preset-aware duration warnings without flagging 600s as Shorts", () => {
  const longJob = makeJob(24, 25);
  const longWarnings = presetWarnings(longJob, getStoryPreset("STORY_BEDTIME"));
  expect(longWarnings.join(" ")).not.toMatch(/30–60|Duration/);

  const shortJob = makeJob(6, 7.5, "CT-102");
  const shortWarnings = presetWarnings(shortJob, getStoryPreset("STORY_SHORT"));
  expect(shortWarnings.join(" ")).not.toMatch(/480–720|Duration/);

  const mismatchedWarnings = presetWarnings(
    longJob,
    getStoryPreset("STORY_SHORT"),
  );
  expect(mismatchedWarnings.join(" ")).toContain("STORY_SHORT");
});

it.each([1, 3, 6, 10, 20, 24, 30])(
  "calculates exact contiguous frame budget for %i scenes",
  (count) => {
    const each = count === 24 ? 25 : 45 / count;
    const budget = calculateFrameBudget(Array(count).fill(each), 30);
    expect(budget.scenes).toHaveLength(count);
    expect(budget.scenes[0].startFrame).toBe(0);
    expect(budget.scenes.at(-1)?.endFrame).toBe(budget.totalFrames);
    for (let i = 1; i < budget.scenes.length; i++) {
      expect(budget.scenes[i].startFrame).toBe(budget.scenes[i - 1].endFrame);
      expect(budget.scenes[i].frameCount).toBeGreaterThanOrEqual(1);
    }
    if (count === 24) {
      expect(budget.totalSeconds).toBe(600);
      expect(budget.totalFrames).toBe(18000);
    }
  },
);

it("supports 1920x1080 600s (18000 frames) in checkOutput while keeping 1080x1920 default", () => {
  const report = {
    format: { format_name: "mov,mp4", duration: "600.0" },
    streams: [
      {
        codec_type: "video",
        codec_name: "h264",
        duration: "600.0",
        width: 1920,
        height: 1080,
        pix_fmt: "yuv420p",
        avg_frame_rate: "30/1",
        nb_frames: "18000",
        sample_aspect_ratio: "1:1",
      },
      {
        codec_type: "audio",
        codec_name: "aac",
        sample_rate: "48000",
        channels: 2,
        duration: "600.0",
      },
    ],
  };
  expect(
    checkOutput(report, 600, { width: 1920, height: 1080, fps: 30 }).frames,
  ).toBe(18000);
  expect(() => checkOutput(report, 600)).toThrow("INVALID_VIDEO_OUTPUT");
});

it("computes deterministic key-order-independent fingerprints", () => {
  expect(canonicalJson({ b: 1, a: { d: 4, c: 3 } })).toBe(
    canonicalJson({ a: { c: 3, d: 4 }, b: 1 }),
  );
  const job = makeJob(24, 25);
  expect(computeJobFingerprint(job)).toMatch(/^[0-9a-f]{64}$/);
});

it("validates a 24x25s bedtime manifest against its job and file hashes", async () => {
  const job = makeJob(24, 25);
  const parsed = parseStoryManifest(makeManifest(job));
  const verified = await verifyManifestAgainstJob(parsed, job, {
    hashFile: async () => HASH_A,
  });
  expect(verified.valid).toBe(true);
  expect(verified.frameBudget.totalFrames).toBe(18000);
  expect(verified.deliveryBlockedReasons).toEqual([]);
  expect(verified.outputPath).toBe(deriveOutputPath(parsed));

  await expect(
    verifyManifestAgainstJob(parsed, job, { hashFile: async () => HASH_B }),
  ).rejects.toThrow("FILE_HASH_MISMATCH");
});

it("flags unverified rights and unapproved character references as delivery blockers", async () => {
  const job = makeJob(2, 22.5);
  const manifest = makeManifest(job, "STORY_SHORT", "short-v1");
  manifest.assetProvenance[0].rightsStatus = "PENDING_REVIEW";
  manifest.assetProvenance[0].humanReviewed = false;
  manifest.music.licenseStatus = "RESTRICTED";
  manifest.characters[0].referenceImages[0].humanApproved = false;
  const verified = await verifyManifestAgainstJob(
    parseStoryManifest(manifest),
    job,
  );
  expect(verified.deliveryBlockedReasons).toEqual([
    "UNVERIFIED_ASSET_RIGHTS:img-1",
    "UNREVIEWED_ASSET:img-1",
    "UNVERIFIED_MUSIC_RIGHTS",
    "UNAPPROVED_CHARACTER_REF:mali/mali-ref-1",
  ]);
});

it.each([
  ["bad preset", (m: StoryManifest) => ({ ...m, preset: "FACT" })],
  [
    "raw ffmpeg filter in motion",
    (m: StoryManifest) => ({
      ...m,
      scenes: [{ ...m.scenes[0], motion: "zoompan=z=1;rm -rf /" }],
    }),
  ],
  [
    "bad transition",
    (m: StoryManifest) => ({
      ...m,
      scenes: [{ ...m.scenes[0], transition: "WIPE" }],
    }),
  ],
  [
    "bad music mood",
    (m: StoryManifest) => ({
      ...m,
      music: { ...m.music, mood: "METAL" },
    }),
  ],
  ["duration mismatch", (m: StoryManifest) => ({ ...m, plannedDuration: 99 })],
  [
    "unknown character id",
    (m: StoryManifest) => ({
      ...m,
      scenes: [{ ...m.scenes[0], characterIds: ["ghost"] }],
    }),
  ],
  [
    "duplicate character id",
    (m: StoryManifest) => ({
      ...m,
      characters: [m.characters[0], m.characters[0]],
    }),
  ],
  [
    "missing asset reference",
    (m: StoryManifest) => ({
      ...m,
      scenes: [{ ...m.scenes[0], assetReference: "missing-asset" }],
    }),
  ],
])("rejects invalid manifest: %s", (_label, mutate) => {
  const job = makeJob(1, 45);
  const broken = mutate(makeManifest(job, "STORY_SHORT", "short-v1"));
  expect(() => parseStoryManifest(broken)).toThrow();
});

it.each([
  "../secret.png",
  "/etc/passwd",
  "images\\scene.png",
  "images/scene;rm.png",
  "images/../escape.png",
  "images/scene\0.png",
])("rejects unsafe relative path %s", (badPath) => {
  expect(() => resolveContainedPath("/tmp/story-root", badPath)).toThrow(
    "UNSAFE_ASSET_PATH",
  );
});

it("verifies STORY_SHORT variant against parent and rejects out-of-bounds excerpts", () => {
  const parentJob = makeJob(24, 25, "CT-101");
  const parent = parseStoryManifest(
    makeManifest(parentJob, "STORY_BEDTIME", "master-v1"),
  );
  const shortJob = makeJob(3, 15, "CT-102");
  const short = parseStoryManifest({
    ...makeManifest(shortJob, "STORY_SHORT", "short-promo-1"),
    parentJobId: parent.jobId,
    sourceFingerprint: computeManifestFingerprint(parent),
    sourceExcerpt: {
      sourceSceneIds: [1, 2, 3],
      audioStartSeconds: 0,
      audioEndSeconds: 45,
    },
  });
  const ok = verifyShortVariantAgainstParent(short, parent);
  expect(ok.valid).toBe(true);
  expect(ok.outputPath).not.toBe(ok.parentOutputPath);
  expect(ok.separateJobRequiredForDelivery).toBe(false);

  expect(() =>
    verifyShortVariantAgainstParent(
      { ...short, parentJobId: "CT-999" },
      parent,
    ),
  ).toThrow("PARENT_JOB_MISMATCH");
  expect(() =>
    verifyShortVariantAgainstParent(
      { ...short, sourceFingerprint: HASH_A },
      parent,
    ),
  ).toThrow("PARENT_FINGERPRINT_MISMATCH");
  expect(() =>
    verifyShortVariantAgainstParent(
      {
        ...short,
        sourceExcerpt: { sourceSceneIds: [99] },
      },
      parent,
    ),
  ).toThrow("EXCERPT_OUT_OF_BOUNDS");
  expect(() =>
    verifyShortVariantAgainstParent(
      {
        ...short,
        sourceExcerpt: { audioStartSeconds: 10, audioEndSeconds: 650 },
      },
      parent,
    ),
  ).toThrow("EXCERPT_OUT_OF_BOUNDS");
});

it("rejects mismatched job scenes when verifying manifest", async () => {
  const job = makeJob(2, 22.5, "CT-101");
  const manifest = parseStoryManifest(
    makeManifest(job, "STORY_SHORT", "short-v1"),
  );
  const otherJob = makeJob(2, 22.5, "CT-202");
  await expect(verifyManifestAgainstJob(manifest, otherJob)).rejects.toThrow(
    "MANIFEST_JOB_MISMATCH",
  );
  const tamperedJob = {
    ...job,
    Script: "บทที่เปลี่ยนไปแล้ว",
  };
  await expect(verifyManifestAgainstJob(manifest, tamperedJob)).rejects.toThrow(
    "MANIFEST_FINGERPRINT_MISMATCH",
  );
});

it("exposes owner-approved bedtime voice preset defaults and builds style prompts", () => {
  expect(BEDTIME_VOICE_PRESET.id).toBe("BEDTIME_AOEDE_NATURAL_V1");
  expect(BEDTIME_VOICE_PRESET.status).toBe("OWNER_APPROVED_DEFAULT");
  expect(BEDTIME_VOICE_PRESET.voiceName).toBe("Aoede");
  expect(BEDTIME_VOICE_PRESET.deliveryMode).toBe("CONTINUOUS_PASS_SLICED");
  expect(BEDTIME_VOICE_PRESET.slicingDefaults.sampleRate).toBe(24000);
  expect(BEDTIME_VOICE_PRESET.slicingDefaults.channels).toBe(1);
  expect(BEDTIME_VOICE_PRESET.levelingDefaults.targetActiveSpeechRmsDbfs).toBe(
    -16.0,
  );
  expect(STORY_PRESETS.STORY_BEDTIME.defaultVoicePreset).toBe(
    BEDTIME_VOICE_PRESET,
  );
  expect(STORY_PRESETS.STORY_SHORT.defaultVoicePreset).toBe(
    BEDTIME_VOICE_PRESET,
  );

  expect(buildBedtimeVoiceStylePrompt()).toBe(BEDTIME_VOICE_PRESET.stylePrompt);
  expect(buildBedtimeVoiceStylePrompt({ continuous: false })).toBe(
    BEDTIME_VOICE_PRESET.perSceneStylePrompt,
  );
  const withNotes = buildBedtimeVoiceStylePrompt({
    pronunciationNotes: "เจ้าปุย = ปุย เสียงสามัญ",
  });
  expect(withNotes).toContain("Pronunciation: เจ้าปุย = ปุย เสียงสามัญ:");
  expect(withNotes.endsWith(":")).toBe(true);
  expect(
    buildBedtimeVoiceStylePrompt({
      continuous: false,
      pronunciationNotes: "   ",
    }),
  ).toBe(BEDTIME_VOICE_PRESET.perSceneStylePrompt);
});
