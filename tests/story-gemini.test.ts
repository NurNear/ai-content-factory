import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import {
  createGeminiTts,
  estimateGeminiTtsCostUsd,
  synthesizeSceneAudioCached,
  wrapPcm16ToWav,
} from "../src/audio/gemini-tts.js";
import { cli } from "../src/cli.js";
import {
  geminiConfig,
  GEMINI_DEFAULT_IMAGE_MODEL,
  GEMINI_DEFAULT_TTS_MODEL,
  GEMINI_DEFAULT_TTS_VOICE,
} from "../src/config.js";
import { parseJob } from "../src/domain.js";
import { postGeminiJson } from "../src/google/gemini-http.js";
import {
  aspectRatioForDimensions,
  buildCharacterConsistencyPrompt,
  createGeminiImageProvider,
  estimateGeminiImageCostUsd,
  generateSceneImageCached,
} from "../src/media/gemini-image.js";
import { createSolidPng, createToneWav } from "../src/render/story.js";
import { sha256Hex } from "../src/story/manifest.js";
import { runStoryAssets, runStoryAudio } from "../src/story/media-service.js";

const FAKE_KEY = "AIzaSyFakeOfflineTestKey12345";
const STAMP = "2026-12-21T15:00:00+07:00";

function makeJob(status = "PENDING", outputUrl = "") {
  const scenes = [
    {
      id: 1,
      duration: 2.0,
      voice: "เคยไหมในคืนที่เงียบสงบ ดวงดาวส่องแสงอ่อนโยน",
      visualQuery: "quiet starry forest lantern path",
    },
    {
      id: 2,
      duration: 2.0,
      voice: "หิ่งห้อยตัวน้อยบินนำทางอย่างอบอุ่น",
      visualQuery: "glowing firefly guiding wooden bridge",
    },
  ];
  return parseJob({
    Job_ID: "CT-201",
    Created_At: STAMP,
    Category: "นิทานสอนใจ",
    Topic: "โคมไฟกลางป่าดาว",
    Hook: "เคยไหมในคืนเงียบสงบ",
    Script: scenes.map((s) => s.voice).join(" "),
    Scenes_JSON: JSON.stringify(scenes),
    Duration: 4.0,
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

it("parses geminiConfig with defaults and rejects missing or bad values without leaking key", () => {
  expect(GEMINI_DEFAULT_TTS_VOICE).toBe("Aoede");
  expect(geminiConfig({ GEMINI_API_KEY: FAKE_KEY })).toEqual({
    apiKey: FAKE_KEY,
    ttsModel: GEMINI_DEFAULT_TTS_MODEL,
    ttsVoice: GEMINI_DEFAULT_TTS_VOICE,
    imageModel: GEMINI_DEFAULT_IMAGE_MODEL,
  });
  expect(() => geminiConfig({ GEMINI_API_KEY: "" })).toThrow(
    "MISSING_GEMINI_API_KEY",
  );
  expect(() => geminiConfig({ GEMINI_API_KEY: "bad key with space" })).toThrow(
    "MISSING_GEMINI_API_KEY",
  );
  try {
    geminiConfig({ GEMINI_API_KEY: FAKE_KEY, GEMINI_TTS_MODEL: "bad/model!" });
    expect.unreachable();
  } catch (err) {
    const msg = (err as Error).message;
    expect(msg).toContain("INVALID_GEMINI_CONFIG");
    expect(msg).not.toContain(FAKE_KEY);
  }
});

it("sends API key strictly in x-goog-api-key header and sanitizes HTTP/network errors", async () => {
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
  );
  const res = await postGeminiJson({
    apiKey: FAKE_KEY,
    model: GEMINI_DEFAULT_TTS_MODEL,
    payload: { hello: "world" },
    fetchImpl: fetchMock as unknown as typeof fetch,
  });
  expect(res).toEqual({ ok: true });
  const [url, init] = fetchMock.mock.calls[0] as unknown as [
    string,
    RequestInit,
  ];
  expect(url).toBe(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_DEFAULT_TTS_MODEL}:generateContent`,
  );
  expect(url).not.toContain(FAKE_KEY);
  expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe(
    FAKE_KEY,
  );
  expect(init.redirect).toBe("error");

  for (const [status, expectedMsg] of [
    [401, "GEMINI_AUTH_ERROR"],
    [403, "GEMINI_AUTH_ERROR"],
    [429, "GEMINI_RATE_LIMIT"],
    [400, "GEMINI_BAD_REQUEST"],
    [500, "GEMINI_HTTP_500"],
  ] as const) {
    const errFetch = vi.fn(
      async () => new Response(`secret ${FAKE_KEY}`, { status }),
    );
    await expect(
      postGeminiJson({
        apiKey: FAKE_KEY,
        model: GEMINI_DEFAULT_TTS_MODEL,
        payload: {},
        fetchImpl: errFetch as unknown as typeof fetch,
      }),
    ).rejects.toThrow(expectedMsg);
    expect(errFetch).toHaveBeenCalledTimes(1); // zero retries
  }

  const netFetch = vi.fn(async () => {
    throw new Error(`network ${FAKE_KEY}`);
  });
  await expect(
    postGeminiJson({
      apiKey: FAKE_KEY,
      model: GEMINI_DEFAULT_TTS_MODEL,
      payload: {},
      fetchImpl: netFetch as unknown as typeof fetch,
    }),
  ).rejects.toThrow("GEMINI_NETWORK_ERROR");
});

it("synthesizes WAV and raw L16 PCM via Gemini TTS with SHA-256 caching and tamper detection", async () => {
  const dir = await mkdtemp(join(tmpdir(), "acf-gem-tts-"));
  try {
    const sampleWav = createToneWav(2.0, 220, 24000);
    const rawPcm = sampleWav.subarray(44);
    expect(wrapPcm16ToWav(rawPcm, 24000, 1).length).toBe(sampleWav.length);

    // Handle Tova-like inconsistent byteRate header safely.
    const quirkWav = Buffer.from(sampleWav);
    quirkWav.writeUInt32LE(96000, 28);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: "audio/L16;codec=pcm;rate=24000",
                        data: rawPcm.toString("base64"),
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: "audio/wav",
                        data: quirkWav.toString("base64"),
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
      voiceName: "Kore",
      stylePrompt: "Speak gently in Central Thai",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    const first = await synthesizeSceneAudioCached({
      cacheDir: dir,
      tts,
      text: "เคยไหมในคืนเงียบสงบ",
      language: "th-TH",
    });
    expect(first.cacheHit).toBe(false);
    expect(first.inspected.durationSeconds).toBe(2.0);
    expect(first.meta.rightsStatus).toBe("PENDING_REVIEW");
    expect(first.meta.humanReviewed).toBe(false);

    const second = await synthesizeSceneAudioCached({
      cacheDir: dir,
      tts,
      text: "เคยไหมในคืนเงียบสงบ",
      language: "th-TH",
    });
    expect(second.cacheHit).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const third = await synthesizeSceneAudioCached({
      cacheDir: dir,
      tts,
      text: "ข้อความฉากที่สอง",
      language: "th-TH",
    });
    expect(third.inspected.headerWarnings).toEqual(["INCONSISTENT_BYTE_RATE"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Tamper cached WAV -> must fail closed.
    const existing = await readFile(first.file);
    existing[existing.length - 1] ^= 0xff;
    await writeFile(first.file, existing);
    await expect(
      synthesizeSceneAudioCached({
        cacheDir: dir,
        tts,
        text: "เคยไหมในคืนเงียบสงบ",
        language: "th-TH",
      }),
    ).rejects.toThrow("CACHE_CORRUPTED");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("generates Gemini images with verified character reference, provenance, and SHA-256 caching", async () => {
  const dir = await mkdtemp(join(tmpdir(), "acf-gem-img-"));
  try {
    expect(aspectRatioForDimensions(1920, 1080)).toBe("16:9");
    expect(aspectRatioForDimensions(1080, 1920)).toBe("9:16");
    expect(aspectRatioForDimensions(1024, 1024)).toBe("1:1");

    const refPng = createSolidPng(64, 64, [240, 220, 180]);
    const refPath = join(dir, "mali-ref.png");
    await writeFile(refPath, refPng);
    await symlink(refPath, join(dir, "mali-link.png"));

    const generatedPng = createSolidPng(128, 72, [24, 34, 58]);
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    { text: "Generated bedtime illustration" },
                    {
                      inlineData: {
                        mimeType: "image/png",
                        data: generatedPng.toString("base64"),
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
    const provider = createGeminiImageProvider({
      apiKey: FAKE_KEY,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const prompt = buildCharacterConsistencyPrompt({
      scenePrompt: "walking along a starry forest path",
      artStyle: "warm watercolor bedtime illustration",
      characters: [
        {
          id: "mali",
          name: "มะลิ",
          appearance: "เด็กหญิงผมสั้นสีดำ",
          clothing: "เสื้อนอนผ้าฝ้ายสีครีม",
          palette: ["#f6ead7", "#6f8fa8"],
          personality: "อ่อนโยน",
          referenceImages: [
            {
              id: "ref-1",
              relativePath: "mali-ref.png",
              sha256: sha256Hex(refPng),
              humanApproved: true,
            },
          ],
          humanConsistencyReviewRequired: true,
        },
      ],
      direction: {
        action: "holding a warm lantern",
        camera: "wide shot",
        location: "quiet forest",
        lighting: "soft moonlight",
        mood: "calm",
      },
    });
    expect(prompt).toContain("Consistent characters");
    expect(prompt).toContain("Scene staging");

    const cacheDir = join(dir, "cache");
    const first = await generateSceneImageCached({
      cacheDir,
      provider,
      prompt,
      width: 1920,
      height: 1080,
      references: [
        {
          rootDir: dir,
          relativePath: "mali-ref.png",
          expectedSha256: sha256Hex(refPng),
        },
      ],
    });
    expect(first.cacheHit).toBe(false);
    expect(first.meta.aspectRatio).toBe("16:9");
    expect(first.meta.humanReviewed).toBe(false);
    expect(first.meta.humanConsistencyReviewRequired).toBe(true);
    expect(first.meta.referenceHashes).toEqual([sha256Hex(refPng)]);

    const [, sentInit] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const sentBody = JSON.parse(sentInit.body as string);
    expect(sentBody.generationConfig.imageConfig.aspectRatio).toBe("16:9");
    expect(sentBody.contents[0].parts[1].inlineData.mimeType).toBe("image/png");

    // Second call hits cache with zero API calls.
    const second = await generateSceneImageCached({
      cacheDir,
      provider,
      prompt,
      width: 1920,
      height: 1080,
      references: [
        {
          rootDir: dir,
          relativePath: "mali-ref.png",
          expectedSha256: sha256Hex(refPng),
        },
      ],
    });
    expect(second.cacheHit).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Reject symlink reference.
    await expect(
      generateSceneImageCached({
        cacheDir,
        provider,
        prompt,
        width: 1920,
        height: 1080,
        references: [
          {
            rootDir: dir,
            relativePath: "mali-link.png",
            expectedSha256: sha256Hex(refPng),
          },
        ],
      }),
    ).rejects.toThrow("UNSAFE_ASSET_PATH");

    // Tamper cached image -> must fail closed.
    await writeFile(first.file, Buffer.from("corrupted"));
    await expect(
      generateSceneImageCached({
        cacheDir,
        provider,
        prompt,
        width: 1920,
        height: 1080,
        references: [
          {
            rootDir: dir,
            relativePath: "mali-ref.png",
            expectedSha256: sha256Hex(refPng),
          },
        ],
      }),
    ).rejects.toThrow("UNSUPPORTED_IMAGE_FORMAT");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("orchestrates dry-run default and explicit single-scene execution for audio and assets", async () => {
  const dir = await mkdtemp(join(tmpdir(), "acf-gem-svc-"));
  try {
    const job = makeJob();
    const audioDry = await runStoryAudio({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_TTS_MODEL,
      voiceName: "Kore",
      options: { cacheRoot: dir },
    });
    expect(audioDry).toMatchObject({
      readOnly: true,
      liveApiCalled: false,
      totalScenes: 2,
      cachedScenes: 0,
      uncachedScenes: 2,
    });
    expect(JSON.stringify(audioDry)).not.toContain("เคยไหม");
    expect(estimateGeminiTtsCostUsd(600)).toBeCloseTo(0.192, 3);
    expect(estimateGeminiImageCostUsd(24)).toBeCloseTo(0.936, 3);

    const wav = createToneWav(2.5, 220, 24000);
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
    const audioExec = await runStoryAudio({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_TTS_MODEL,
      voiceName: "Kore",
      options: { execute: true, sceneId: 1, cacheRoot: dir },
      createTts: () =>
        createGeminiTts({
          apiKey: FAKE_KEY,
          fetchImpl: ttsFetch as unknown as typeof fetch,
        }),
    });
    expect(audioExec).toMatchObject({
      readOnly: false,
      liveApiCalled: true,
      generatedScenes: 1,
      cachedScenes: 0,
    });
    expect(audioExec.scenes[0]).toMatchObject({
      id: 1,
      timingStatus: "OVERRUN_REQUIRES_APPROVAL",
      autoTrimAllowed: false,
    });

    const audioRerun = await runStoryAudio({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_TTS_MODEL,
      voiceName: "Kore",
      options: { execute: true, sceneId: 1, cacheRoot: dir },
      createTts: () =>
        createGeminiTts({
          apiKey: FAKE_KEY,
          fetchImpl: ttsFetch as unknown as typeof fetch,
        }),
    });
    expect(audioRerun).toMatchObject({
      liveApiCalled: false,
      generatedScenes: 0,
      cachedScenes: 1,
    });
    expect(ttsFetch).toHaveBeenCalledTimes(1);

    const assetsDry = await runStoryAssets({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_IMAGE_MODEL,
      options: { cacheRoot: dir },
    });
    expect(assetsDry).toMatchObject({
      readOnly: true,
      liveApiCalled: false,
      aspectRatio: "16:9",
      totalScenes: 2,
      uncachedScenes: 2,
    });

    const png = createSolidPng(64, 36, [20, 30, 50]);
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
                        data: png.toString("base64"),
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
    const assetsExec = await runStoryAssets({
      job,
      preset: "STORY_BEDTIME",
      model: GEMINI_DEFAULT_IMAGE_MODEL,
      options: { execute: true, sceneId: 1, cacheRoot: dir },
      createProvider: () =>
        createGeminiImageProvider({
          apiKey: FAKE_KEY,
          fetchImpl: imgFetch as unknown as typeof fetch,
        }),
    });
    expect(assetsExec).toMatchObject({
      readOnly: false,
      liveApiCalled: true,
      generatedScenes: 1,
      cachedScenes: 0,
    });
    expect(assetsExec.scenes[0]).toMatchObject({ humanReviewed: false });

    // Block execution on DRAFT or non-empty Output_URL.
    await expect(
      runStoryAudio({
        job: makeJob("DRAFT"),
        preset: "STORY_BEDTIME",
        model: GEMINI_DEFAULT_TTS_MODEL,
        voiceName: "Kore",
        options: { execute: true, cacheRoot: dir },
      }),
    ).rejects.toThrow("NOT_ELIGIBLE");
    await expect(
      runStoryAssets({
        job: makeJob("PENDING", "https://drive.google.com/existing"),
        preset: "STORY_BEDTIME",
        model: GEMINI_DEFAULT_IMAGE_MODEL,
        options: { execute: true, cacheRoot: dir },
      }),
    ).rejects.toThrow("NOT_ELIGIBLE");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("validates story:audio and story:assets CLI flags safely before dispatch", async () => {
  const dispatch = vi.fn(async () => ({}));
  const sink = vi.fn();
  for (const bad of [
    ["story:audio", "bad", "--preset", "STORY_BEDTIME"],
    ["story:audio", "CT-201", "--preset", "FACT"],
    ["story:audio", "CT-201", "--preset", "STORY_BEDTIME", "--scene", "0"],
    [
      "story:audio",
      "CT-201",
      "--preset",
      "STORY_BEDTIME",
      "--dry-run",
      "--execute",
    ],
    ["story:assets", "CT-201", "--preset", "STORY_BEDTIME", "--scene", "abc"],
    [
      "story:assets",
      "CT-201",
      "--preset",
      "STORY_BEDTIME",
      "--dry-run",
      "--execute",
    ],
  ]) {
    expect(await cli(bad, dispatch, sink, sink)).toBe(2);
  }
  expect(await cli(["jobs:render", "CT-201"], dispatch, sink, sink)).toBe(7);
  expect(dispatch).not.toHaveBeenCalled();

  expect(
    await cli(
      [
        "story:audio",
        "CT-201",
        "--preset",
        "STORY_BEDTIME",
        "--scene",
        "2",
        "--voice",
        "Aoede",
      ],
      dispatch,
      sink,
      sink,
    ),
  ).toBe(0);
  expect(dispatch).toHaveBeenCalledExactlyOnceWith(
    "story:audio",
    "CT-201",
    "STORY_BEDTIME",
    expect.objectContaining({
      execute: false,
      sceneId: 2,
      voiceName: "Aoede",
      artStyle: undefined,
    }),
  );
});
