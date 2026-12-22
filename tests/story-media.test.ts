import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import {
  compareAudioDurationToPlan,
  importManualWav,
} from "../src/audio/import.js";
import { inspectWav } from "../src/audio/wav.js";
import {
  createMockImageProvider,
  imageCacheKey,
} from "../src/media/image-provider.js";
import {
  importLocalImage,
  inspectImageBuffer,
} from "../src/media/local-image.js";
import { sha256Hex } from "../src/story/manifest.js";
import { tone } from "./tone.js";

function makeMinimalJpeg(width: number, height: number): Buffer {
  const sof0 = Buffer.alloc(19);
  sof0[0] = 0xff;
  sof0[1] = 0xc0;
  sof0.writeUInt16BE(17, 2); // length
  sof0[4] = 8; // precision
  sof0.writeUInt16BE(height, 5);
  sof0.writeUInt16BE(width, 7);
  sof0[9] = 3; // components
  return Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]),
    sof0,
    Buffer.from([0xff, 0xd9]),
  ]);
}

function makeStereoWav(sampleRate = 24000, frames = 2400): Buffer {
  const channels = 2;
  const blockAlign = channels * 2;
  const dataSize = frames * blockAlign;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * blockAlign, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < frames; i++) {
    const val = i < 240 || i >= frames - 240 ? 0 : 1800;
    const base = 44 + i * blockAlign;
    buf.writeInt16LE(val, base);
    buf.writeInt16LE(-val, base + 2);
  }
  return buf;
}

it("generates a valid offline PNG mock and deterministic image cache key", async () => {
  const provider = createMockImageProvider();
  const generated = await provider.generate({
    prompt: "Quiet lantern forest at night",
    width: 1920,
    height: 1080,
  });
  expect(generated.provider).toBe("mock");
  expect(generated.rightsReference).toBe("MOCK_OFFLINE_ONLY");
  const info = inspectImageBuffer(generated.bytes);
  expect(info).toMatchObject({
    mimeType: "image/png",
    width: 1920,
    height: 1080,
  });
  const key1 = imageCacheKey({
    provider: "mock",
    model: "mock-bedtime-v1",
    prompt: "Quiet lantern forest",
    width: 1920,
    height: 1080,
    referenceHashes: ["b", "a"],
    parameters: { seed: 42, steps: 20 },
  });
  const key2 = imageCacheKey({
    provider: "mock",
    model: "mock-bedtime-v1",
    prompt: " Quiet lantern forest ",
    width: 1920,
    height: 1080,
    referenceHashes: ["a", "b"],
    parameters: { steps: 20, seed: 42 },
  });
  expect(key1).toBe(key2);
});

it("imports valid PNG/JPEG safely and rejects traversal, symlink, bad hash and bad format", async () => {
  const root = await mkdtemp(join(tmpdir(), "acf-story-img-"));
  try {
    const provider = createMockImageProvider();
    const png = (
      await provider.generate({
        prompt: "moon",
        width: 1920,
        height: 1080,
      })
    ).bytes;
    const jpeg = makeMinimalJpeg(1080, 1920);
    await writeFile(join(root, "scene1.png"), png);
    await writeFile(join(root, "scene2.jpg"), jpeg);
    await writeFile(join(root, "bad.png"), Buffer.from("not-an-image"));
    await symlink(join(root, "scene1.png"), join(root, "link.png"));

    const importedPng = await importLocalImage({
      rootDir: root,
      relativePath: "scene1.png",
      expectedSha256: sha256Hex(png),
      source: "local",
      license: "original",
      rightsStatus: "VERIFIED",
      humanReviewed: true,
    });
    expect(importedPng.originalImmutable).toBe(true);
    expect(importedPng.technical).toMatchObject({
      mimeType: "image/png",
      width: 1920,
      height: 1080,
    });

    const importedJpeg = await importLocalImage({
      rootDir: root,
      relativePath: "scene2.jpg",
      source: "local",
      license: "original",
      rightsStatus: "PENDING_REVIEW",
      humanReviewed: false,
    });
    expect(importedJpeg.technical).toMatchObject({
      mimeType: "image/jpeg",
      width: 1080,
      height: 1920,
    });

    await expect(
      importLocalImage({
        rootDir: root,
        relativePath: "../escape.png",
        source: "local",
        license: "original",
        rightsStatus: "VERIFIED",
        humanReviewed: true,
      }),
    ).rejects.toThrow("UNSAFE_ASSET_PATH");
    await expect(
      importLocalImage({
        rootDir: root,
        relativePath: "link.png",
        source: "local",
        license: "original",
        rightsStatus: "VERIFIED",
        humanReviewed: true,
      }),
    ).rejects.toThrow("UNSAFE_ASSET_PATH");
    await expect(
      importLocalImage({
        rootDir: root,
        relativePath: "scene1.png",
        expectedSha256: "0".repeat(64),
        source: "local",
        license: "original",
        rightsStatus: "VERIFIED",
        humanReviewed: true,
      }),
    ).rejects.toThrow("FILE_HASH_MISMATCH");
    await expect(
      importLocalImage({
        rootDir: root,
        relativePath: "bad.png",
        source: "local",
        license: "original",
        rightsStatus: "VERIFIED",
        humanReviewed: true,
      }),
    ).rejects.toThrow("UNSUPPORTED_IMAGE_FORMAT");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it("inspects mono and stereo WAV without mutating originals and handles Tova byteRate quirk", async () => {
  const root = await mkdtemp(join(tmpdir(), "acf-story-wav-"));
  try {
    const stereo = makeStereoWav(24000, 2400);
    const stereoInfo = inspectWav(stereo);
    expect(stereoInfo.channels).toBe(2);
    expect(stereoInfo.durationSeconds).toBe(0.1);
    expect(stereoInfo.leadingSilenceSeconds).toBe(0.01);
    expect(stereoInfo.trailingSilenceSeconds).toBe(0.01);
    expect(stereoInfo.headerWarnings).toEqual([]);

    const badByteRate = tone();
    badByteRate.writeUInt32LE(96000, 28); // Tova header quirk: 96000 instead of 48000
    const before = Buffer.from(badByteRate);
    expect(() => inspectWav(badByteRate)).toThrow("INVALID_PCM_WAV");

    await writeFile(join(root, "tova.wav"), badByteRate);
    const imported = await importManualWav({
      rootDir: root,
      relativePath: "tova.wav",
      expectedSha256: sha256Hex(badByteRate),
      allowInconsistentByteRate: true,
      rights: {
        source: "manual-owner-upload",
        speaker: "Tova",
        license: "owner-supplied",
        rightsStatus: "PENDING_REVIEW",
        commercialUseAllowed: false,
      },
    });
    expect(imported.originalImmutable).toBe(true);
    expect(imported.normalizationCopyPlannedOnly).toBe(true);
    expect(imported.technical.headerWarnings).toEqual([
      "INCONSISTENT_BYTE_RATE",
    ]);
    expect(imported.technical.durationSeconds).toBe(0.5);
    expect(imported.rights.speaker).toBe("Tova");
    expect(await readFile(join(root, "tova.wav"))).toEqual(before);

    expect(compareAudioDurationToPlan(45.8, 45)).toMatchObject({
      status: "OVERRUN_REQUIRES_APPROVAL",
      autoTrimAllowed: false,
      requiresTimelineApproval: true,
    });
    expect(compareAudioDurationToPlan(45.1, 45).status).toBe("MATCH");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
