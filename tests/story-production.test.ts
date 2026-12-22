import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import {
  synthesizeSceneAudioCached,
  createGeminiTts,
} from "../src/audio/gemini-tts.js";
import { cli } from "../src/cli.js";
import { parseJob } from "../src/domain.js";
import {
  buildCharacterConsistencyPrompt,
  createGeminiImageProvider,
  generateSceneImageCached,
} from "../src/media/gemini-image.js";
import { createSolidPng, createToneWav } from "../src/render/story.js";
import { DEFAULT_BEDTIME_ART_STYLE } from "../src/story/media-service.js";
import {
  prepareStoryManifest,
  renderLocalStoryJob,
  validateLocalStory,
  verifyLocalStoryOutput,
} from "../src/story/production.js";

const FAKE_KEY = "AIzaSyFakeOfflineTestKey12345";
const STAMP = "2026-12-21T15:50:00+07:00";

function makeJob(
  jobId = "CT-301",
  status = "PENDING",
  outputUrl = "",
  eachSeconds = 2.0,
) {
  const scenes = [
    {
      id: 1,
      duration: eachSeconds,
      voice: "เคยไหมในคืนที่เงียบสงบ ดวงดาวส่องแสงอ่อนโยน",
      visualQuery: "quiet starry forest lantern path",
    },
    {
      id: 2,
      duration: eachSeconds,
      voice: "หิ่งห้อยตัวน้อยบินนำทางอย่างอบอุ่น",
      visualQuery: "glowing firefly guiding wooden bridge",
    },
  ];
  return parseJob({
    Job_ID: jobId,
    Created_At: STAMP,
    Category: "นิทานสอนใจ",
    Topic: "โคมไฟกลางป่าดาว",
    Hook: "เคยไหมในคืนเงียบสงบ",
    Script: scenes.map((s) => s.voice).join(" "),
    Scenes_JSON: JSON.stringify(scenes),
    Duration: eachSeconds * scenes.length,
    Caption: "นิทานก่อนนอน",
    Hashtags: "#นิทานก่อนนอน",
    Sources: "original",
    Status: status,
    Progress: 0,
    Output_URL: outputUrl,
    Error_Message: "",
    Updated_At: STAMP,
    Retry_Count: 0,
  });
}

it("runs full local production flow from cached Gemini assets through verified 16:9 MP4", async () => {
  const root = await mkdtemp(join(tmpdir(), "acf-prod-gem-"));
  const storiesRoot = join(root, "stories");
  const outputsRoot = join(root, "outputs");
  const job = makeJob("CT-301");
  const jobDir = join(storiesRoot, job.Job_ID);
  try {
    // Seed cached Gemini TTS & Image assets using offline mock fetch (0 network calls).
    const wav = createToneWav(2.0, 220, 24000);
    const ttsFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: "audio/wav",
                        data: wav.toString("base64"),
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        ),
    );
    const tts = createGeminiTts({
      apiKey: FAKE_KEY,
      fetchImpl: ttsFetch as unknown as typeof fetch,
    });
    const png1 = createSolidPng(1920, 1080, [24, 34, 58]);
    const png2 = createSolidPng(1920, 1080, [42, 38, 64]);
    let imgIdx = 0;
    const imgFetch = vi.fn(async () => {
      const bytes = imgIdx++ === 0 ? png1 : png2;
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: "image/png",
                      data: bytes.toString("base64"),
                    },
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      );
    });
    const imgProvider = createGeminiImageProvider({
      apiKey: FAKE_KEY,
      fetchImpl: imgFetch as unknown as typeof fetch,
    });

    for (const scene of job.Scenes_JSON) {
      await synthesizeSceneAudioCached({
        cacheDir: join(jobDir, "audio-cache"),
        tts,
        text: scene.voice,
        language: "th-TH",
      });
      await generateSceneImageCached({
        cacheDir: join(jobDir, "image-cache"),
        provider: imgProvider,
        prompt: buildCharacterConsistencyPrompt({
          scenePrompt: scene.visualQuery,
          artStyle: DEFAULT_BEDTIME_ART_STYLE,
        }),
        width: 1920,
        height: 1080,
      });
    }

    // 1. Prepare dry-run (zero writes)
    const dryPrep = await prepareStoryManifest({
      job,
      preset: "STORY_BEDTIME",
      storiesRoot,
      outputsRoot,
    });
    expect(dryPrep).toMatchObject({
      readOnly: true,
      prepared: false,
      readyAudioScenes: 2,
      readyImageScenes: 2,
      missingAudioScenes: [],
      missingImageScenes: [],
    });

    // 2. Prepare execute
    const prep = await prepareStoryManifest({
      job,
      preset: "STORY_BEDTIME",
      execute: true,
      storiesRoot,
      outputsRoot,
    });
    expect(prep).toMatchObject({ readOnly: false, prepared: true });
    await expect(
      prepareStoryManifest({
        job,
        preset: "STORY_BEDTIME",
        execute: true,
        storiesRoot,
        outputsRoot,
      }),
    ).rejects.toThrow("MANIFEST_ALREADY_EXISTS");

    // 3. Validate read-only
    const valid = await validateLocalStory({ job, storiesRoot, outputsRoot });
    expect(valid).toMatchObject({ readOnly: true, valid: true });
    expect(valid.frameBudget.totalFrames).toBe(120);

    // 4. Render dry-run
    const dryRender = await renderLocalStoryJob({
      job,
      mode: "render",
      storiesRoot,
      outputsRoot,
    });
    expect(dryRender).toMatchObject({ readOnly: true, rendered: false });

    // 5. Render execute (real offline FFmpeg encode + verify + receipt)
    const rendered = await renderLocalStoryJob({
      job,
      mode: "render",
      execute: true,
      storiesRoot,
      outputsRoot,
    });
    expect(rendered).toMatchObject({
      readOnly: false,
      rendered: true,
      width: 1920,
      height: 1080,
      frames: 120,
      fps: 30,
      decoded: true,
    });

    // Duplicate render refused without --overwrite
    await expect(
      renderLocalStoryJob({
        job,
        mode: "render",
        execute: true,
        storiesRoot,
        outputsRoot,
      }),
    ).rejects.toThrow("OUTPUT_ALREADY_EXISTS");

    // 6. Verify completely offline
    const verified = await verifyLocalStoryOutput({
      jobId: job.Job_ID,
      storiesRoot,
      outputsRoot,
    });
    expect(verified).toMatchObject({
      readOnly: true,
      verified: true,
      receiptMatched: true,
      width: 1920,
      height: 1080,
      frames: 120,
      decoded: true,
    });

    // 7. Tampering output fails receipt check
    const rawMp4 = await readFile(rendered.file!);
    rawMp4[rawMp4.length - 1] ^= 1;
    await writeFile(rendered.file!, rawMp4);
    await expect(
      verifyLocalStoryOutput({
        jobId: job.Job_ID,
        storiesRoot,
        outputsRoot,
      }),
    ).rejects.toThrow();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30000);

it("supports manual fallback assets, preview slicing, and blocks unapproved audio overrun", async () => {
  const root = await mkdtemp(join(tmpdir(), "acf-prod-man-"));
  const storiesRoot = join(root, "stories");
  const outputsRoot = join(root, "outputs");
  const job = makeJob("CT-302", "PENDING", "", 2.0);
  const jobDir = join(storiesRoot, job.Job_ID);
  try {
    await mkdir(join(jobDir, "manual/audio"), { recursive: true });
    await mkdir(join(jobDir, "manual/images"), { recursive: true });
    // Scene 1 intentionally overruns planned 2.0s by 0.6s -> must require approval!
    await writeFile(
      join(jobDir, "manual/audio/scene-1.wav"),
      createToneWav(2.6, 220, 24000),
    );
    await writeFile(
      join(jobDir, "manual/audio/scene-2.wav"),
      createToneWav(2.0, 261.63, 24000),
    );
    await writeFile(
      join(jobDir, "manual/images/scene-1.png"),
      createSolidPng(1080, 1920, [24, 34, 58]),
    );
    await writeFile(
      join(jobDir, "manual/images/scene-2.png"),
      createSolidPng(1080, 1920, [48, 42, 66]),
    );

    const prep = await prepareStoryManifest({
      job,
      preset: "STORY_SHORT",
      execute: true,
      storiesRoot,
      outputsRoot,
    });
    expect(prep.variantId).toBe("short-01");
    expect(prep.timingComparison?.status).toBe("OVERRUN_REQUIRES_APPROVAL");

    // Without acceptActualTiming -> blocked (never trims narration automatically!)
    await expect(
      renderLocalStoryJob({
        job,
        variantId: "short-01",
        mode: "preview",
        maxScenes: 1,
        execute: true,
        storiesRoot,
        outputsRoot,
      }),
    ).rejects.toThrow("AUDIO_OVERRUN_REQUIRES_APPROVAL");

    // With acceptActualTiming -> renders preview for scene 1 only
    const preview = await renderLocalStoryJob({
      job,
      variantId: "short-01",
      mode: "preview",
      maxScenes: 1,
      execute: true,
      acceptActualTiming: true,
      storiesRoot,
      outputsRoot,
    });
    expect(preview).toMatchObject({
      rendered: true,
      mode: "preview",
      width: 1080,
      height: 1920,
      decoded: true,
    });
    expect(preview.file).toContain("-preview.mp4");

    const verified = await verifyLocalStoryOutput({
      jobId: job.Job_ID,
      variantId: "short-01",
      mode: "preview",
      storiesRoot,
      outputsRoot,
    });
    expect(verified).toMatchObject({
      verified: true,
      receiptMatched: true,
      width: 1080,
      height: 1920,
    });

    // Block DRAFT & existing Output_URL
    await expect(
      prepareStoryManifest({
        job: makeJob("CT-302", "DRAFT"),
        preset: "STORY_SHORT",
        execute: true,
        storiesRoot,
        outputsRoot,
      }),
    ).rejects.toThrow("NOT_ELIGIBLE");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30000);

it("validates Step 14 CLI commands safely before dispatch and keeps jobs:render at exit 7", async () => {
  const dispatch = vi.fn(async () => ({}));
  const sink = vi.fn();
  for (const bad of [
    ["story:prepare", "bad", "--preset", "STORY_BEDTIME"],
    ["story:prepare", "CT-301", "--preset", "FACT"],
    ["story:prepare", "CT-301", "--preset", "STORY_BEDTIME", "--mood", "METAL"],
    [
      "story:prepare",
      "CT-301",
      "--preset",
      "STORY_BEDTIME",
      "--dry-run",
      "--execute",
    ],
    ["story:validate", "bad"],
    ["story:validate", "CT-301", "--variant", "../bad"],
    ["story:preview", "CT-301", "--max-scenes", "0"],
    ["story:preview", "CT-301", "--dry-run", "--execute"],
    ["story:render", "CT-301", "--dry-run", "--execute"],
    ["story:verify", "bad"],
  ]) {
    expect(await cli(bad, dispatch, sink, sink)).toBe(2);
  }
  expect(await cli(["jobs:render", "CT-301"], dispatch, sink, sink)).toBe(7);
  expect(dispatch).not.toHaveBeenCalled();

  expect(
    await cli(
      ["story:verify", "CT-301", "--variant", "short-01", "--preview"],
      dispatch,
      sink,
      sink,
    ),
  ).toBe(0);
  expect(dispatch).toHaveBeenCalledExactlyOnceWith(
    "story:verify",
    "CT-301",
    undefined,
    expect.objectContaining({ variantId: "short-01", preview: true }),
  );
});
