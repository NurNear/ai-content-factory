import { randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  readdir,
  readFile,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { GEMINI_DEFAULT_IMAGE_MODEL } from "../config.js";
import { fail } from "../errors.js";
import { postGeminiJson } from "../google/gemini-http.js";
import type { AIImageProvider } from "../pipeline.js";
import type {
  CharacterProfile,
  SceneVisualDirection,
} from "../story/characters.js";
import { sha256Hex } from "../story/manifest.js";
import { resolveContainedPath } from "../story/schema.js";
import { imageCacheKey } from "./image-provider.js";
import { inspectImageBuffer, MAX_IMAGE_BYTES } from "./local-image.js";

const inlineImageResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z.array(
              z.object({
                inlineData: z
                  .object({
                    mimeType: z.string(),
                    data: z.string().min(1),
                  })
                  .optional(),
              }),
            ),
          })
          .optional(),
      }),
    )
    .min(1),
});

const imageCacheMetaSchema = z.strictObject({
  cacheKey: z.string().regex(/^[0-9a-f]{64}$/),
  provider: z.literal("google-ai-studio"),
  model: z.string().min(1),
  mimeType: z.enum(["image/png", "image/jpeg"]),
  extension: z.enum(["png", "jpg"]),
  width: z.int().positive(),
  height: z.int().positive(),
  aspectRatio: z.enum(["16:9", "9:16", "1:1"]),
  bytes: z.int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  referenceHashes: z.array(z.string().regex(/^[0-9a-f]{64}$/)),
  rightsStatus: z.literal("PENDING_REVIEW"),
  humanReviewed: z.literal(false),
  humanConsistencyReviewRequired: z.literal(true),
  createdAt: z.string().min(1),
});

export function aspectRatioForDimensions(
  width: number,
  height: number,
): "16:9" | "9:16" | "1:1" {
  if (
    !Number.isInteger(width) ||
    width <= 0 ||
    !Number.isInteger(height) ||
    height <= 0
  ) {
    fail("INVALID_IMAGE_DIMENSIONS", 9);
  }
  if (width > height) return "16:9";
  if (height > width) return "9:16";
  return "1:1";
}

export function estimateGeminiImageCostUsd(imageCount: number): number {
  if (!Number.isFinite(imageCount) || imageCount <= 0) return 0;
  // Approximate per-image cost estimate for Gemini Flash Image.
  return Number((imageCount * 0.039).toFixed(4));
}

export function buildCharacterConsistencyPrompt(input: {
  readonly scenePrompt: string;
  readonly artStyle: string;
  readonly characters?: readonly CharacterProfile[];
  readonly direction?: SceneVisualDirection;
}): string {
  const sections: string[] = [`Art style: ${input.artStyle.trim()}.`];
  if (input.characters?.length) {
    const descriptions = input.characters.map(
      (c) =>
        `${c.name} (${c.id}): appearance: ${c.appearance}; clothing: ${c.clothing}; palette: ${c.palette.join(", ")}; personality: ${c.personality}.`,
    );
    sections.push(
      `Consistent characters (keep design unchanged): ${descriptions.join(" | ")}`,
    );
  }
  if (input.direction) {
    const d = input.direction;
    sections.push(
      `Scene staging: action=${d.action}; camera=${d.camera}; location=${d.location}; lighting=${d.lighting}; mood=${d.mood}.`,
    );
  }
  sections.push(`Scene illustration: ${input.scenePrompt.trim()}.`);
  sections.push("No text, no watermarks, no logos.");
  return sections.join("\n");
}

export interface GeminiReferenceImageInput {
  readonly rootDir: string;
  readonly relativePath: string;
  readonly expectedSha256: string;
}

export const MAX_REFERENCE_IMAGES = 6;

export interface DiscoveredReferenceImages {
  readonly references: GeminiReferenceImageInput[];
  readonly referenceHashes: string[];
  readonly relativePaths: string[];
}

export async function discoverReferenceImages(
  jobDir: string,
  explicitRelativePaths?: readonly string[],
): Promise<DiscoveredReferenceImages> {
  const candidates: string[] = [];
  if (explicitRelativePaths && explicitRelativePaths.length > 0) {
    const seen = new Set<string>();
    for (const relPath of explicitRelativePaths) {
      resolveContainedPath(jobDir, relPath);
      if (!seen.has(relPath)) {
        seen.add(relPath);
        candidates.push(relPath);
      }
    }
    if (candidates.length > MAX_REFERENCE_IMAGES) {
      fail("TOO_MANY_REFERENCE_IMAGES", 4);
    }
  } else {
    const refsDir = join(jobDir, "manual", "references");
    const dirStat = await lstat(refsDir).catch(() => null);
    if (!dirStat) {
      return { references: [], referenceHashes: [], relativePaths: [] };
    }
    if (!dirStat.isDirectory()) {
      fail("UNSAFE_ASSET_PATH", 4);
    }
    const entries = (await readdir(refsDir))
      .filter((name) => /\.(png|jpe?g)$/i.test(name))
      .sort();
    if (entries.length > MAX_REFERENCE_IMAGES) {
      fail("TOO_MANY_REFERENCE_IMAGES", 4);
    }
    for (const fileName of entries) {
      candidates.push(`manual/references/${fileName}`);
    }
  }

  const references: GeminiReferenceImageInput[] = [];
  for (const relPath of candidates.sort()) {
    const full = resolveContainedPath(jobDir, relPath);
    const stat = await lstat(full).catch(() => fail("ASSET_NOT_FOUND", 9));
    if (!stat.isFile()) {
      fail("UNSAFE_ASSET_PATH", 4);
    }
    if (stat.size <= 0 || stat.size > MAX_IMAGE_BYTES) {
      fail("INVALID_IMAGE_SIZE", 9);
    }
    const bytes = await readFile(full);
    const inspected = inspectImageBuffer(bytes);
    references.push({
      rootDir: jobDir,
      relativePath: relPath,
      expectedSha256: inspected.sha256,
    });
  }

  const referenceHashes = references.map((r) => r.expectedSha256).sort();
  return {
    references,
    referenceHashes,
    relativePaths: references.map((r) => r.relativePath),
  };
}

export async function loadVerifiedReferenceImage(
  ref: GeminiReferenceImageInput,
) {
  const fullPath = resolveContainedPath(ref.rootDir, ref.relativePath);
  const stat = await lstat(fullPath).catch(() => fail("ASSET_NOT_FOUND", 9));
  if (!stat.isFile()) {
    fail("UNSAFE_ASSET_PATH", 4);
  }
  if (stat.size <= 0 || stat.size > MAX_IMAGE_BYTES) {
    fail("INVALID_IMAGE_SIZE", 9);
  }
  const bytes = await readFile(fullPath);
  const inspected = inspectImageBuffer(bytes);
  if (inspected.sha256 !== ref.expectedSha256) {
    fail("FILE_HASH_MISMATCH", 4);
  }
  return {
    mimeType: inspected.mimeType,
    dataBase64: bytes.toString("base64"),
    sha256: inspected.sha256,
  };
}

export interface GeminiImageProviderOptions {
  readonly apiKey: string;
  readonly model?: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

export interface GeminiImageProvider extends AIImageProvider {
  readonly model: string;
  generateWithReferences(input: {
    readonly prompt: string;
    readonly width: number;
    readonly height: number;
    readonly references?: readonly {
      readonly mimeType: "image/png" | "image/jpeg";
      readonly dataBase64: string;
    }[];
  }): Promise<{
    bytes: Buffer;
    mimeType: "image/png" | "image/jpeg";
    width: number;
    height: number;
    provider: string;
    model: string;
    rightsReference: string;
  }>;
}

export function createGeminiImageProvider(
  options: GeminiImageProviderOptions,
): GeminiImageProvider {
  const model = options.model ?? GEMINI_DEFAULT_IMAGE_MODEL;

  async function generateWithReferences(input: {
    readonly prompt: string;
    readonly width: number;
    readonly height: number;
    readonly references?: readonly {
      readonly mimeType: "image/png" | "image/jpeg";
      readonly dataBase64: string;
    }[];
  }) {
    if (!input.prompt.trim()) fail("INVALID_IMAGE_REQUEST", 9);
    const aspectRatio = aspectRatioForDimensions(input.width, input.height);
    const parts: Record<string, unknown>[] = [{ text: input.prompt.trim() }];
    for (const ref of input.references ?? []) {
      parts.push({
        inlineData: {
          mimeType: ref.mimeType,
          data: ref.dataBase64,
        },
      });
    }
    const raw = await postGeminiJson({
      apiKey: options.apiKey,
      model,
      fetchImpl: options.fetchImpl,
      timeoutMs: options.timeoutMs,
      payload: {
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio },
        },
      },
    });
    const parsed = inlineImageResponseSchema.safeParse(raw);
    if (!parsed.success) fail("GEMINI_IMAGE_MISSING", 9);

    const imagePart = parsed.data.candidates
      .flatMap((c) => c.content?.parts ?? [])
      .find(
        (p) =>
          p.inlineData?.mimeType === "image/png" ||
          p.inlineData?.mimeType === "image/jpeg",
      );
    if (!imagePart?.inlineData) fail("GEMINI_IMAGE_MISSING", 9);

    const bytes = Buffer.from(imagePart.inlineData.data, "base64");
    const inspected = inspectImageBuffer(bytes);
    return {
      bytes,
      mimeType: inspected.mimeType,
      width: inspected.width,
      height: inspected.height,
      provider: "google-ai-studio",
      model,
      rightsReference: "GOOGLE_AI_STUDIO_PAID_TIER_REVIEW_REQUIRED",
    };
  }

  return {
    model,
    generateWithReferences,
    async generate({ prompt, width, height }) {
      const result = await generateWithReferences({ prompt, width, height });
      return {
        bytes: result.bytes,
        provider: result.provider,
        model: result.model,
        rightsReference: result.rightsReference,
      };
    },
  };
}

async function writeAtomic0600(targetPath: string, data: Buffer | string) {
  const tempPath = `${targetPath}.${randomUUID()}.tmp`;
  await writeFile(tempPath, data, { mode: 0o600, flag: "wx" });
  try {
    await rename(tempPath, targetPath);
  } catch (e) {
    await unlink(tempPath).catch(() => {});
    throw e;
  }
}

export async function readImageCacheEntry(cacheDir: string, cacheKey: string) {
  const metaPath = join(cacheDir, `${cacheKey}.json`);
  const metaStat = await lstat(metaPath).catch(() => null);
  if (!metaStat) return null;
  if (!metaStat.isFile()) fail("CACHE_CORRUPTED", 9);
  let metaRaw: unknown;
  try {
    metaRaw = JSON.parse(await readFile(metaPath, "utf8"));
  } catch {
    return fail("CACHE_CORRUPTED", 9);
  }
  const parsedMeta = imageCacheMetaSchema.safeParse(metaRaw);
  if (!parsedMeta.success || parsedMeta.data.cacheKey !== cacheKey) {
    fail("CACHE_CORRUPTED", 9);
  }
  const imagePath = join(cacheDir, `${cacheKey}.${parsedMeta.data.extension}`);
  const imgStat = await lstat(imagePath).catch(() => null);
  if (!imgStat?.isFile()) fail("CACHE_CORRUPTED", 9);
  const bytes = await readFile(imagePath);
  const inspected = inspectImageBuffer(bytes);
  if (
    inspected.sha256 !== parsedMeta.data.sha256 ||
    inspected.mimeType !== parsedMeta.data.mimeType
  ) {
    fail("CACHE_CORRUPTED", 9);
  }
  return {
    cacheHit: true as const,
    file: imagePath,
    metaFile: metaPath,
    meta: parsedMeta.data,
  };
}

export async function generateSceneImageCached(options: {
  readonly cacheDir: string;
  readonly provider: GeminiImageProvider;
  readonly prompt: string;
  readonly width: number;
  readonly height: number;
  readonly references?: readonly GeminiReferenceImageInput[];
  readonly now?: Date;
}) {
  const aspectRatio = aspectRatioForDimensions(options.width, options.height);
  const loadedRefs = [];
  for (const ref of options.references ?? []) {
    loadedRefs.push(await loadVerifiedReferenceImage(ref));
  }
  const referenceHashes = loadedRefs.map((r) => r.sha256).sort();
  const cacheKey = imageCacheKey({
    provider: "google-ai-studio",
    model: options.provider.model,
    prompt: options.prompt,
    width: options.width,
    height: options.height,
    referenceHashes,
    parameters: { aspectRatio },
  });

  await mkdir(options.cacheDir, { recursive: true, mode: 0o700 });
  const existing = await readImageCacheEntry(options.cacheDir, cacheKey);
  if (existing) {
    return existing;
  }

  const generated = await options.provider.generateWithReferences({
    prompt: options.prompt,
    width: options.width,
    height: options.height,
    references: loadedRefs.map((r) => ({
      mimeType: r.mimeType,
      dataBase64: r.dataBase64,
    })),
  });
  const extension = generated.mimeType === "image/png" ? "png" : "jpg";
  const meta = {
    cacheKey,
    provider: "google-ai-studio" as const,
    model: generated.model,
    mimeType: generated.mimeType,
    extension: extension as "png" | "jpg",
    width: generated.width,
    height: generated.height,
    aspectRatio,
    bytes: generated.bytes.length,
    sha256: sha256Hex(generated.bytes),
    referenceHashes,
    rightsStatus: "PENDING_REVIEW" as const,
    humanReviewed: false as const,
    humanConsistencyReviewRequired: true as const,
    createdAt: (options.now ?? new Date()).toISOString(),
  };
  const imagePath = join(options.cacheDir, `${cacheKey}.${extension}`);
  const metaPath = join(options.cacheDir, `${cacheKey}.json`);
  await writeAtomic0600(imagePath, generated.bytes);
  await writeAtomic0600(metaPath, JSON.stringify(meta, null, 2));
  return {
    cacheHit: false as const,
    file: imagePath,
    metaFile: metaPath,
    meta,
  };
}
