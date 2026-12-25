import { execFile } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { expect, it, vi } from "vitest";
import {
  createGeminiTts,
  synthesizeSceneAudioCached,
} from "../src/audio/gemini-tts.js";
import { cli } from "../src/cli.js";
import { GEMINI_DEFAULT_IMAGE_MODEL } from "../src/config.js";
import { parseJob } from "../src/domain.js";
import {
  createGeminiImageProvider,
  discoverReferenceImages,
} from "../src/media/gemini-image.js";
import { importLocalVideo } from "../src/media/local-video.js";
import { createSolidPng, createToneWav } from "../src/render/story.js";
import { sha256Hex } from "../src/story/manifest.js";
import {
  DEFAULT_BEDTIME_ART_STYLE,
  runStoryAssets,
} from "../src/story/media-service.js";
import {
  prepareStoryManifest,
  renderLocalStoryJob,
  validateLocalStory,
  verifyLocalStoryOutput,
} from "../src/story/production.js";

const FAKE_KEY = "AIzaSyFakeOfflineHybridKey12345";
const STAMP = "2026-12-21T16:15:00+07:00";

function makeJob(jobId = "CT-401", eachSeconds = 2.0) {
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
    Status: "PENDING",
    Progress: 0,
    Output_URL: "",
    Error_Message: "",
    Updated_At: STAMP,
    Retry_Count: 0,
  });
}

async function createFlowStyleMp4(
  outputPath: string,
  seconds = 1.5,
  width = 1280,
  height = 720,
  fps = 24,
) {
  // Generate a 24fps MP4 with its own audio track to verify normalization and muting.
  await promisify(execFile)(
    resolve(".tools", "ffmpeg"),
    [
      "-hide_banner",
      "-nostdin",
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=0x1e2c4a:s=${width}x${height}:r=${fps}:d=${seconds}`,
      "-f",
      "lavfi",
      "-i",
      `sine=frequency=440:sample_rate=44100:duration=${seconds}`,
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-shortest",
      outputPath,
    ],
    { timeout: 30000, maxBuffer: 4 * 1024 * 1024 },
  );
}

it("validates local MP4 files and rejects unsafe or invalid inputs", async () => {
  const root = await mkdtemp(join(tmpdir(), "acf-vid-"));
  try {
    await mkdir(join(root, "manual/videos"), { recursive: true });
    const mp4Path = join(root, "manual/videos/scene-1.mp4");
    await createFlowStyleMp4(mp4Path, 1.0, 640, 360, 24);
    const bytes = await readFile(mp4Path);
    const validHash = sha256Hex(bytes);

    const ok = await importLocalVideo({
      rootDir: root,
      relativePath: "manual/videos/scene-1.mp4",
      expectedSha256: validHash,
      source: "manual-local-video",
      license: "owner-supplied-review-required",
      rightsStatus: "PENDING_REVIEW",
      provider: "manual",
      humanReviewed: false,
    });
    expect(ok.technical).toMatchObject({
      mimeType: "video/mp4",
      width: 640,
      height: 360,
      bytes: bytes.length,
      sha256: validHash,
    });
    expect(ok.technical.durationSeconds).toBeGreaterThan(0.8);

    // Hash mismatch
    await expect(
      importLocalVideo({
        rootDir: root,
        relativePath: "manual/videos/scene-1.mp4",
        expectedSha256: "0".repeat(64),
        source: "manual-local-video",
        license: "test",
        rightsStatus: "PENDING_REVIEW",
        humanReviewed: false,
      }),
    ).rejects.toThrow("FILE_HASH_MISMATCH");

    // Non-MP4 bytes
    await writeFile(
      join(root, "manual/videos/fake.mp4"),
      Buffer.from("not an mp4 file at all"),
    );
    await expect(
      importLocalVideo({
        rootDir: root,
        relativePath: "manual/videos/fake.mp4",
        source: "manual-local-video",
        license: "test",
        rightsStatus: "PENDING_REVIEW",
        humanReviewed: false,
      }),
    ).rejects.toThrow("UNSUPPORTED_VIDEO_FORMAT");

    // Empty file
    await writeFile(join(root, "manual/videos/empty.mp4"), Buffer.alloc(0));
    await expect(
      importLocalVideo({
        rootDir: root,
        relativePath: "manual/videos/empty.mp4",
        source: "manual-local-video",
        license: "test",
        rightsStatus: "PENDING_REVIEW",
        humanReviewed: false,
      }),
    ).rejects.toThrow("INVALID_VIDEO_SIZE");

    // Path traversal
    await expect(
      importLocalVideo({
        rootDir: root,
        relativePath: "../escape.mp4",
        source: "manual-local-video",
        license: "test",
        rightsStatus: "PENDING_REVIEW",
        humanReviewed: false,
      }),
    ).rejects.toThrow("UNSAFE_ASSET_PATH");

    // Symlink rejected
    await symlink(mp4Path, join(root, "manual/videos/link.mp4"));
    await expect(
      importLocalVideo({
        rootDir: root,
        relativePath: "manual/videos/link.mp4",
        source: "manual-local-video",
        license: "test",
        rightsStatus: "PENDING_REVIEW",
        humanReviewed: false,
      }),
    ).rejects.toThrow("UNSAFE_ASSET_PATH");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30000);

it("discovers Whisk references, enforces max 6, skips Flow video scenes, and renders hybrid MP4 end-to-end", async () => {
  const root = await mkdtemp(join(tmpdir(), "acf-hybrid-"));
  const storiesRoot = join(root, "stories");
  const outputsRoot = join(root, "outputs");
  const job = makeJob("CT-401", 2.0);
  const jobDir = join(storiesRoot, job.Job_ID);
  try {
    await mkdir(join(jobDir, "manual/references"), { recursive: true });
    await mkdir(join(jobDir, "manual/videos"), { recursive: true });

    // Whisk character reference image
    const refPng = createSolidPng(64, 64, [210, 180, 120]);
    const refHash = sha256Hex(refPng);
    await writeFile(join(jobDir, "manual/references/hero.png"), refPng);

    // Reject more than 6 explicit references
    await expect(
      discoverReferenceImages(
        jobDir,
        Array.from({ length: 7 }, (_, i) => `manual/references/r${i}.png`),
      ),
    ).rejects.toThrow("TOO_MANY_REFERENCE_IMAGES");

    // Google Flow 24fps 720p MP4 with audio track for scene 1
    const flowPath = join(jobDir, "manual/videos/scene-1.mp4");
    await createFlowStyleMp4(flowPath, 1.5, 1280, 720, 24);

    // Seed cached Gemini TTS audio for both scenes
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
    for (const scene of job.Scenes_JSON) {
      await synthesizeSceneAudioCached({
        cacheDir: join(jobDir, "audio-cache"),
        tts,
        text: scene.voice,
        language: "th-TH",
      });
    }

    // 1. runStoryAssets dry-run detects Whisk ref + skips Flow scene 1 (saves API cost!)
    const dryAssets = await runStoryAssets({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_IMAGE_MODEL,
      options: {
        cacheRoot: storiesRoot,
        artStyle: DEFAULT_BEDTIME_ART_STYLE,
      },
    });
    expect(dryAssets).toMatchObject({
      readOnly: true,
      liveApiCalled: false,
      totalScenes: 2,
      skippedManualScenes: 1,
      uncachedScenes: 1,
      referenceCount: 1,
      referenceHashes: [refHash],
      estimatedCostUsd: 0.039,
    });
    expect(dryAssets.scenes[0]).toMatchObject({ id: 1, manualAsset: "video" });
    expect(dryAssets.scenes[1]).toMatchObject({ id: 2, manualAsset: null });

    // 2. runStoryAssets execute calls Gemini Image ONLY ONCE (scene 2) with Whisk ref inlineData
    const scene2Png = createSolidPng(1920, 1080, [42, 38, 64]);
    const imgFetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        contents?: {
          parts?: { inlineData?: { mimeType: string; data: string } }[];
        }[];
      };
      const inlineParts = (body.contents?.[0]?.parts ?? []).filter(
        (p) => p.inlineData,
      );
      expect(inlineParts).toHaveLength(1);
      expect(inlineParts[0].inlineData?.mimeType).toBe("image/png");
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: "image/png",
                      data: scene2Png.toString("base64"),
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
    const execAssets = await runStoryAssets({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_IMAGE_MODEL,
      options: {
        execute: true,
        cacheRoot: storiesRoot,
        artStyle: DEFAULT_BEDTIME_ART_STYLE,
      },
      createProvider: () =>
        createGeminiImageProvider({
          apiKey: FAKE_KEY,
          fetchImpl: imgFetch as unknown as typeof fetch,
        }),
    });
    expect(imgFetch).toHaveBeenCalledTimes(1);
    expect(execAssets).toMatchObject({
      readOnly: false,
      liveApiCalled: true,
      generatedScenes: 1,
      skippedManualScenes: 1,
      referenceCount: 1,
      referenceHashes: [refHash],
    });
    expect(execAssets.scenes[0]).toMatchObject({
      id: 1,
      skipped: true,
      manualAsset: "video",
    });

    // 3. prepareStoryManifest finds Flow video scene 1 AND Whisk-ref-cached Gemini image scene 2
    const dryPrep = await prepareStoryManifest({
      job,
      preset: "STORY_BEDTIME",
      storiesRoot,
      outputsRoot,
      artStyle: DEFAULT_BEDTIME_ART_STYLE,
    });
    expect(dryPrep).toMatchObject({
      readOnly: true,
      readyImageScenes: 2,
      readyVideoScenes: 1,
      referenceCount: 1,
      missingAudioScenes: [],
      missingImageScenes: [],
    });

    const prep = await prepareStoryManifest({
      job,
      preset: "STORY_BEDTIME",
      execute: true,
      storiesRoot,
      outputsRoot,
      artStyle: DEFAULT_BEDTIME_ART_STYLE,
    });
    expect(prep.deliveryBlockedReasons).toContain(
      "UNVERIFIED_ASSET_RIGHTS:vid-1",
    );
    expect(prep.deliveryBlockedReasons).toContain("UNREVIEWED_ASSET:vid-1");

    const manifestJson = JSON.parse(await readFile(prep.manifestPath, "utf8"));
    expect(manifestJson.scenes[0]).toMatchObject({
      id: 1,
      assetReference: "vid-1",
      aiLabeled: true,
    });
    expect(manifestJson.scenes[1]).toMatchObject({
      id: 2,
      assetReference: "img-2",
      aiLabeled: true,
    });

    // 4. validateLocalStory passes
    const valid = await validateLocalStory({ job, storiesRoot, outputsRoot });
    expect(valid.valid).toBe(true);

    // 5. Real FFmpeg hybrid render (24fps 720p Flow MP4 + 1080p PNG Ken Burns + Thai WAV + BGM + Style E)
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

    const verified = await verifyLocalStoryOutput({
      jobId: job.Job_ID,
      storiesRoot,
      outputsRoot,
    });
    expect(verified).toMatchObject({
      verified: true,
      receiptMatched: true,
      width: 1920,
      height: 1080,
      frames: 120,
      decoded: true,
    });

    // 6. Tampering the Flow MP4 fails validateLocalStory hash check
    const rawFlow = await readFile(flowPath);
    rawFlow[rawFlow.length - 1] ^= 1;
    await writeFile(flowPath, rawFlow);
    await expect(
      validateLocalStory({ job, storiesRoot, outputsRoot }),
    ).rejects.toThrow("FILE_HASH_MISMATCH vid-1");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30000);

it("validates --ref CLI flag safely before dispatch", async () => {
  const dispatch = vi.fn(async () => ({}));
  const sink = vi.fn();
  const sevenRefs = Array.from({ length: 7 }, (_, i) => [
    "--ref",
    `manual/references/r${i}.png`,
  ]).flat();

  for (const bad of [
    [
      "story:assets",
      "CT-401",
      "--preset",
      "STORY_BEDTIME",
      "--ref",
      "../a.png",
    ],
    [
      "story:assets",
      "CT-401",
      "--preset",
      "STORY_BEDTIME",
      "--ref",
      "manual/references/bad.txt",
    ],
    [
      "story:prepare",
      "CT-401",
      "--preset",
      "STORY_BEDTIME",
      "--ref",
      "manual/references/a;rm.png",
    ],
    ["story:assets", "CT-401", "--preset", "STORY_BEDTIME", ...sevenRefs],
  ]) {
    expect(await cli(bad, dispatch, sink, sink)).toBe(2);
  }
  expect(dispatch).not.toHaveBeenCalled();

  expect(
    await cli(
      [
        "story:assets",
        "CT-401",
        "--preset",
        "STORY_BEDTIME",
        "--ref",
        "manual/references/hero.png",
      ],
      dispatch,
      sink,
      sink,
    ),
  ).toBe(0);
  expect(dispatch).toHaveBeenCalledExactlyOnceWith(
    "story:assets",
    "CT-401",
    "STORY_BEDTIME",
    expect.objectContaining({
      referencePaths: ["manual/references/hero.png"],
    }),
  );
});

it("prefers manual/images (.png/.jpeg) over image-cache and manual/videos over manual/images", async () => {
  const root = await mkdtemp(join(tmpdir(), "acf-manual-override-"));
  const storiesRoot = join(root, "stories");
  const outputsRoot = join(root, "outputs");
  const job = makeJob("CT-402", 2.0);
  const jobDir = join(storiesRoot, job.Job_ID);
  try {
    await mkdir(join(jobDir, "manual/audio"), { recursive: true });
    await mkdir(join(jobDir, "manual/images"), { recursive: true });
    await mkdir(join(jobDir, "manual/videos"), { recursive: true });

    // Seed manual WAV audio for both scenes.
    for (const scene of job.Scenes_JSON) {
      await writeFile(
        join(jobDir, `manual/audio/scene-${scene.id}.wav`),
        createToneWav(2.0, 220, 24000),
      );
    }

    // Seed cached Gemini images for both scenes in image-cache/.
    const cachedPng = createSolidPng(64, 64, [10, 20, 30]);
    const imgFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: "image/png",
                        data: cachedPng.toString("base64"),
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
    await runStoryAssets({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_IMAGE_MODEL,
      options: {
        execute: true,
        cacheRoot: storiesRoot,
        artStyle: DEFAULT_BEDTIME_ART_STYLE,
      },
      createProvider: () =>
        createGeminiImageProvider({
          apiKey: FAKE_KEY,
          fetchImpl: imgFetch as unknown as typeof fetch,
        }),
    });
    expect(imgFetch).toHaveBeenCalledTimes(2);

    // Add manual overrides: scene 1 as .png, scene 2 as .jpeg.
    const manualPng = createSolidPng(64, 64, [180, 120, 60]);
    const manualPngPath = join(jobDir, "manual/images/scene-1.png");
    await writeFile(manualPngPath, manualPng);
    const manualPngHash = sha256Hex(manualPng);

    const manualJpegPath = join(jobDir, "manual/images/scene-2.jpeg");
    await promisify(execFile)(
      resolve(".tools", "ffmpeg"),
      [
        "-hide_banner",
        "-nostdin",
        "-y",
        "-f",
        "lavfi",
        "-i",
        "color=c=0x223344:s=64x64:d=0.1",
        "-frames:v",
        "1",
        manualJpegPath,
      ],
      { timeout: 30000, maxBuffer: 4 * 1024 * 1024 },
    );
    const manualJpegHash = sha256Hex(await readFile(manualJpegPath));

    // runStoryAssets dry-run skips both manual images (including .jpeg).
    const dryAssets = await runStoryAssets({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_IMAGE_MODEL,
      options: {
        cacheRoot: storiesRoot,
        artStyle: DEFAULT_BEDTIME_ART_STYLE,
      },
    });
    expect(dryAssets).toMatchObject({
      skippedManualScenes: 2,
      uncachedScenes: 0,
    });
    expect(dryAssets.scenes[0]).toMatchObject({ id: 1, manualAsset: "image" });
    expect(dryAssets.scenes[1]).toMatchObject({ id: 2, manualAsset: "image" });

    // prepareStoryManifest resolves both scenes to MANUAL_IMAGE (overriding image-cache/).
    const prepImages = await prepareStoryManifest({
      job,
      preset: "STORY_BEDTIME",
      execute: true,
      storiesRoot,
      outputsRoot,
      artStyle: DEFAULT_BEDTIME_ART_STYLE,
    });
    const manifestImages = JSON.parse(
      await readFile(prepImages.manifestPath, "utf8"),
    ) as {
      assetProvenance: {
        assetId: string;
        kind: string;
        source: string;
        relativePath: string;
        sha256: string;
      }[];
    };
    const img1 = manifestImages.assetProvenance.find(
      (a) => a.assetId === "img-1",
    );
    const img2 = manifestImages.assetProvenance.find(
      (a) => a.assetId === "img-2",
    );
    expect(img1).toMatchObject({
      kind: "image",
      source: "MANUAL_IMAGE",
      relativePath: "manual/images/scene-1.png",
      sha256: manualPngHash,
    });
    expect(img2).toMatchObject({
      kind: "image",
      source: "MANUAL_IMAGE",
      relativePath: "manual/images/scene-2.jpeg",
      sha256: manualJpegHash,
    });
    const validImages = await validateLocalStory({
      job,
      storiesRoot,
      outputsRoot,
    });
    expect(validImages.valid).toBe(true);

    // Adding manual/videos/scene-1.mp4 overrides manual/images/scene-1.png.
    const manualVideoPath = join(jobDir, "manual/videos/scene-1.mp4");
    await createFlowStyleMp4(manualVideoPath, 1.5, 640, 360, 24);
    const manualVideoHash = sha256Hex(await readFile(manualVideoPath));

    const prepHybrid = await prepareStoryManifest({
      job,
      preset: "STORY_BEDTIME",
      execute: true,
      overwrite: true,
      storiesRoot,
      outputsRoot,
      artStyle: DEFAULT_BEDTIME_ART_STYLE,
    });
    const manifestHybrid = JSON.parse(
      await readFile(prepHybrid.manifestPath, "utf8"),
    ) as {
      assetProvenance: {
        assetId: string;
        kind: string;
        source: string;
        relativePath: string;
        sha256: string;
      }[];
    };
    expect(
      manifestHybrid.assetProvenance.find((a) => a.assetId === "vid-1"),
    ).toMatchObject({
      kind: "video",
      source: "MANUAL_VIDEO",
      relativePath: "manual/videos/scene-1.mp4",
      sha256: manualVideoHash,
    });
    expect(
      manifestHybrid.assetProvenance.find((a) => a.assetId === "img-2"),
    ).toMatchObject({
      kind: "image",
      source: "MANUAL_IMAGE",
      relativePath: "manual/images/scene-2.jpeg",
      sha256: manualJpegHash,
    });
    const validHybrid = await validateLocalStory({
      job,
      storiesRoot,
      outputsRoot,
    });
    expect(validHybrid.valid).toBe(true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30000);
