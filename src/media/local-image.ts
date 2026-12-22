import { lstat, readFile } from "node:fs/promises";
import { fail } from "../errors.js";
import { sha256Hex } from "../story/manifest.js";
import { resolveContainedPath, type RightsStatus } from "../story/schema.js";

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

export interface InspectedImage {
  readonly mimeType: "image/png" | "image/jpeg";
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly sha256: string;
}

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function parsePng(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return null;
  }
  const ihdrType = bytes.toString("ascii", 12, 16);
  if (ihdrType !== "IHDR") return null;
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

function parseJpeg(bytes: Buffer): { width: number; height: number } | null {
  if (
    bytes.length < 4 ||
    bytes[0] !== 0xff ||
    bytes[1] !== 0xd8 ||
    bytes[2] !== 0xff
  ) {
    return null;
  }
  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9) continue;
    if (offset + 2 > bytes.length) return null;
    const segmentLength = bytes.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > bytes.length) return null;
    // SOF0, SOF1, SOF2 contain image dimensions.
    if (
      (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) &&
      segmentLength >= 7
    ) {
      const height = bytes.readUInt16BE(offset + 3);
      const width = bytes.readUInt16BE(offset + 5);
      if (width <= 0 || height <= 0) return null;
      return { width, height };
    }
    offset += segmentLength;
  }
  return null;
}

export function inspectImageBuffer(bytes: Buffer): InspectedImage {
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
    fail("INVALID_IMAGE_SIZE", 9);
  }
  const png = parsePng(bytes);
  if (png) {
    return {
      mimeType: "image/png",
      width: png.width,
      height: png.height,
      bytes: bytes.length,
      sha256: sha256Hex(bytes),
    };
  }
  const jpeg = parseJpeg(bytes);
  if (jpeg) {
    return {
      mimeType: "image/jpeg",
      width: jpeg.width,
      height: jpeg.height,
      bytes: bytes.length,
      sha256: sha256Hex(bytes),
    };
  }
  return fail("UNSUPPORTED_IMAGE_FORMAT", 9);
}

export interface LocalImageImportOptions {
  readonly rootDir: string;
  readonly relativePath: string;
  readonly expectedSha256?: string;
  readonly source: string;
  readonly license: string;
  readonly rightsStatus: RightsStatus;
  readonly provider?: string;
  readonly model?: string;
  readonly humanReviewed: boolean;
}

export async function importLocalImage(options: LocalImageImportOptions) {
  const fullPath = resolveContainedPath(options.rootDir, options.relativePath);
  const stat = await lstat(fullPath).catch(() => fail("ASSET_NOT_FOUND", 9));
  if (!stat.isFile()) {
    fail("UNSAFE_ASSET_PATH", 4);
  }
  if (stat.size <= 0 || stat.size > MAX_IMAGE_BYTES) {
    fail("INVALID_IMAGE_SIZE", 9);
  }
  const bytes = await readFile(fullPath);
  const inspected = inspectImageBuffer(bytes);
  if (
    options.expectedSha256 !== undefined &&
    inspected.sha256 !== options.expectedSha256
  ) {
    fail("FILE_HASH_MISMATCH", 4);
  }
  return {
    originalImmutable: true as const,
    technical: {
      relativePath: options.relativePath,
      ...inspected,
    },
    provenance: {
      source: options.source,
      license: options.license,
      rightsStatus: options.rightsStatus,
      provider: options.provider,
      model: options.model,
      humanReviewed: options.humanReviewed,
    },
  };
}
