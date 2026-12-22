import { execFile } from "node:child_process";
import { lstat, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { fail } from "../errors.js";
import { sha256Hex } from "../story/manifest.js";
import { resolveContainedPath, type RightsStatus } from "../story/schema.js";

export const MAX_VIDEO_BYTES = 150 * 1024 * 1024;

export interface InspectedVideo {
  readonly mimeType: "video/mp4";
  readonly width: number;
  readonly height: number;
  readonly durationSeconds: number;
  readonly bytes: number;
  readonly sha256: string;
}

export function hasMp4Header(bytes: Buffer): boolean {
  return bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp";
}

export async function probeLocalVideo(
  fullPath: string,
): Promise<{ width: number; height: number; durationSeconds: number }> {
  let stdout: string;
  try {
    const result = await promisify(execFile)(
      resolve(".tools", "ffprobe"),
      [
        "-hide_banner",
        "-v",
        "error",
        "-show_streams",
        "-show_format",
        "-of",
        "json",
        fullPath,
      ],
      { timeout: 30000, maxBuffer: 4 * 1024 * 1024 },
    );
    stdout = result.stdout;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") {
      fail("LOCAL_MEDIA_TOOLS_REQUIRED", 10);
    }
    return fail("FFPROBE_FAILED", 10);
  }

  let parsed: {
    streams?: {
      codec_type?: string;
      width?: number;
      height?: number;
      duration?: string | number;
    }[];
    format?: {
      duration?: string | number;
    };
  };
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return fail("INVALID_VIDEO_STREAM", 9);
  }

  const videoStream = parsed.streams?.find((s) => s.codec_type === "video");
  if (!videoStream) {
    fail("INVALID_VIDEO_STREAM", 9);
  }
  const width = Number(videoStream.width);
  const height = Number(videoStream.height);
  const durationSeconds = Number(
    videoStream.duration ?? parsed.format?.duration,
  );
  if (
    !Number.isInteger(width) ||
    width <= 0 ||
    !Number.isInteger(height) ||
    height <= 0 ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0
  ) {
    fail("INVALID_VIDEO_STREAM", 9);
  }
  return { width, height, durationSeconds };
}

export interface LocalVideoImportOptions {
  readonly rootDir: string;
  readonly relativePath: string;
  readonly expectedSha256?: string;
  readonly source: string;
  readonly license: string;
  readonly rightsStatus: RightsStatus;
  readonly provider?: string;
  readonly model?: string;
  readonly humanReviewed: boolean;
  readonly probeImpl?: typeof probeLocalVideo;
}

export async function importLocalVideo(options: LocalVideoImportOptions) {
  const fullPath = resolveContainedPath(options.rootDir, options.relativePath);
  const stat = await lstat(fullPath).catch(() => fail("ASSET_NOT_FOUND", 9));
  if (!stat.isFile()) {
    fail("UNSAFE_ASSET_PATH", 4);
  }
  if (stat.size <= 0 || stat.size > MAX_VIDEO_BYTES) {
    fail("INVALID_VIDEO_SIZE", 9);
  }
  const bytes = await readFile(fullPath);
  if (!hasMp4Header(bytes)) {
    fail("UNSUPPORTED_VIDEO_FORMAT", 9);
  }
  const sha256 = sha256Hex(bytes);
  if (
    options.expectedSha256 !== undefined &&
    sha256 !== options.expectedSha256
  ) {
    fail("FILE_HASH_MISMATCH", 4);
  }
  const probed = await (options.probeImpl ?? probeLocalVideo)(fullPath);
  return {
    technical: {
      mimeType: "video/mp4" as const,
      width: probed.width,
      height: probed.height,
      durationSeconds: probed.durationSeconds,
      bytes: bytes.length,
      sha256,
    } satisfies InspectedVideo,
    provenance: {
      source: options.source,
      license: options.license,
      rightsStatus: options.rightsStatus,
      provider: options.provider,
      model: options.model,
      relativePath: options.relativePath,
      humanReviewed: options.humanReviewed,
    },
  };
}
