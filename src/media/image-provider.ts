import { deflateSync } from "node:zlib";
import { fail } from "../errors.js";
import type { AIImageProvider } from "../pipeline.js";
import { canonicalJson, sha256Hex } from "../story/manifest.js";

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function createPlaceholderPng(width: number, height: number): Buffer {
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // standard filter
  ihdr[12] = 0; // non-interlaced
  // Store a valid single-row deflate payload for lightweight offline fixtures.
  const idat = deflateSync(Buffer.from([0, 0x18, 0x20, 0x36]));
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export interface ImageCacheKeyInput {
  readonly provider: string;
  readonly model: string;
  readonly prompt: string;
  readonly width: number;
  readonly height: number;
  readonly referenceHashes?: readonly string[];
  readonly parameters?: Readonly<Record<string, string | number | boolean>>;
}

export function imageCacheKey(input: ImageCacheKeyInput): string {
  return sha256Hex(
    canonicalJson({
      provider: input.provider,
      model: input.model,
      prompt: input.prompt.trim(),
      width: input.width,
      height: input.height,
      referenceHashes: [...(input.referenceHashes ?? [])].sort(),
      parameters: input.parameters ?? {},
    }),
  );
}

export function createMockImageProvider(): AIImageProvider {
  return {
    async generate({ prompt, width, height }) {
      if (
        !prompt.trim() ||
        !Number.isInteger(width) ||
        width <= 0 ||
        !Number.isInteger(height) ||
        height <= 0
      ) {
        fail("INVALID_IMAGE_REQUEST", 9);
      }
      return {
        bytes: createPlaceholderPng(width, height),
        provider: "mock",
        model: "mock-bedtime-v1",
        rightsReference: "MOCK_OFFLINE_ONLY",
      };
    },
  };
}
