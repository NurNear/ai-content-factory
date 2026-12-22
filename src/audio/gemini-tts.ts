import { randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  readFile,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import {
  GEMINI_DEFAULT_TTS_MODEL,
  GEMINI_DEFAULT_TTS_VOICE,
} from "../config.js";
import { fail } from "../errors.js";
import { postGeminiJson } from "../google/gemini-http.js";
import type { TTS } from "../pipeline.js";
import { canonicalJson, sha256Hex } from "../story/manifest.js";
import { inspectWav } from "./wav.js";

const inlineAudioResponseSchema = z.object({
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

const audioCacheMetaSchema = z.strictObject({
  cacheKey: z.string().regex(/^[0-9a-f]{64}$/),
  provider: z.literal("google-ai-studio"),
  model: z.string().min(1),
  voiceName: z.string().min(1),
  language: z.string().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  sampleRate: z.int().positive(),
  channels: z.int().min(1).max(2),
  durationSeconds: z.number().positive(),
  peakDbfs: z.number().finite().max(0),
  headerWarnings: z.array(z.string()),
  rightsStatus: z.literal("PENDING_REVIEW"),
  humanReviewed: z.literal(false),
  createdAt: z.string().min(1),
});

export function wrapPcm16ToWav(
  pcm: Buffer,
  sampleRate = 24000,
  channels: 1 | 2 = 1,
): Buffer {
  const blockAlign = channels * 2;
  if (
    !pcm.length ||
    pcm.length % blockAlign !== 0 ||
    !Number.isInteger(sampleRate) ||
    sampleRate < 8000 ||
    sampleRate > 192000
  ) {
    fail("INVALID_PCM_WAV", 8);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * blockAlign, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export interface TtsCacheKeyInput {
  readonly provider: string;
  readonly model: string;
  readonly voiceName: string;
  readonly stylePrompt?: string;
  readonly language: string;
  readonly text: string;
}

export function ttsCacheKey(input: TtsCacheKeyInput): string {
  return sha256Hex(
    canonicalJson({
      provider: input.provider,
      model: input.model,
      voiceName: input.voiceName,
      stylePrompt: input.stylePrompt?.trim() ?? "",
      language: input.language,
      text: input.text.trim(),
    }),
  );
}

export function estimateGeminiTtsCostUsd(plannedSeconds: number): number {
  if (!Number.isFinite(plannedSeconds) || plannedSeconds <= 0) return 0;
  // ~32 audio output tokens/second at ~$10 / 1M output audio tokens.
  const estimatedTokens = plannedSeconds * 32;
  return Number(((estimatedTokens / 1_000_000) * 10).toFixed(4));
}

export interface GeminiTtsOptions {
  readonly apiKey: string;
  readonly model?: string;
  readonly voiceName?: string;
  readonly stylePrompt?: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

export interface GeminiTtsClient extends TTS {
  readonly model: string;
  readonly voiceName: string;
  readonly stylePrompt?: string;
}

function isWavBuffer(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.toString("latin1", 0, 4) === "RIFF" &&
    buf.toString("latin1", 8, 12) === "WAVE"
  );
}

export function createGeminiTts(options: GeminiTtsOptions): GeminiTtsClient {
  const model = options.model ?? GEMINI_DEFAULT_TTS_MODEL;
  const voiceName = options.voiceName ?? GEMINI_DEFAULT_TTS_VOICE;
  const stylePrompt = options.stylePrompt?.trim() || undefined;
  const cacheId = sha256Hex(
    canonicalJson({
      provider: "google-ai-studio",
      model,
      voiceName,
      stylePrompt: stylePrompt ?? "",
    }),
  ).slice(0, 16);

  return {
    cacheId,
    model,
    voiceName,
    stylePrompt,
    async synthesize(text: string, language: string): Promise<Buffer> {
      if (!text.trim() || !language.trim()) {
        fail("INVALID_TTS_REQUEST", 8);
      }
      const prompt = stylePrompt
        ? `${stylePrompt}\n\n${text.trim()}`
        : text.trim();
      const raw = await postGeminiJson({
        apiKey: options.apiKey,
        model,
        fetchImpl: options.fetchImpl,
        timeoutMs: options.timeoutMs,
        payload: {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        },
      });
      const parsed = inlineAudioResponseSchema.safeParse(raw);
      if (!parsed.success) fail("GEMINI_AUDIO_MISSING", 8);

      const audioPart = parsed.data.candidates
        .flatMap((c) => c.content?.parts ?? [])
        .find((p) => p.inlineData?.mimeType.toLowerCase().startsWith("audio/"));
      if (!audioPart?.inlineData) fail("GEMINI_AUDIO_MISSING", 8);

      const mime = audioPart.inlineData.mimeType.toLowerCase();
      const decoded = Buffer.from(audioPart.inlineData.data, "base64");
      if (!decoded.length) fail("GEMINI_AUDIO_MISSING", 8);

      let wav: Buffer;
      if (mime.includes("wav") || isWavBuffer(decoded)) {
        wav = decoded;
      } else if (mime.includes("l16") || mime.includes("pcm")) {
        const rateMatch = mime.match(/rate=(\d+)/);
        const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
        wav = wrapPcm16ToWav(decoded, sampleRate, 1);
      } else {
        return fail("GEMINI_AUDIO_MISSING", 8);
      }

      inspectWav(wav, { allowInconsistentByteRate: true });
      return wav;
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

export async function readAudioCacheEntry(cacheDir: string, cacheKey: string) {
  const wavPath = join(cacheDir, `${cacheKey}.wav`);
  const metaPath = join(cacheDir, `${cacheKey}.json`);
  const wavStat = await lstat(wavPath).catch(() => null);
  const metaStat = await lstat(metaPath).catch(() => null);
  if (!wavStat && !metaStat) return null;
  if (!wavStat?.isFile() || !metaStat?.isFile()) {
    fail("CACHE_CORRUPTED", 8);
  }
  const wavBytes = await readFile(wavPath);
  let metaRaw: unknown;
  try {
    metaRaw = JSON.parse(await readFile(metaPath, "utf8"));
  } catch {
    return fail("CACHE_CORRUPTED", 8);
  }
  const parsedMeta = audioCacheMetaSchema.safeParse(metaRaw);
  if (
    !parsedMeta.success ||
    parsedMeta.data.cacheKey !== cacheKey ||
    sha256Hex(wavBytes) !== parsedMeta.data.sha256
  ) {
    fail("CACHE_CORRUPTED", 8);
  }
  const inspected = inspectWav(wavBytes, { allowInconsistentByteRate: true });
  return {
    cacheHit: true as const,
    file: wavPath,
    metaFile: metaPath,
    meta: parsedMeta.data,
    inspected,
  };
}

export async function synthesizeSceneAudioCached(options: {
  readonly cacheDir: string;
  readonly tts: GeminiTtsClient;
  readonly text: string;
  readonly language: string;
  readonly now?: Date;
}) {
  const cacheKey = ttsCacheKey({
    provider: "google-ai-studio",
    model: options.tts.model,
    voiceName: options.tts.voiceName,
    stylePrompt: options.tts.stylePrompt,
    language: options.language,
    text: options.text,
  });
  await mkdir(options.cacheDir, { recursive: true, mode: 0o700 });
  const existing = await readAudioCacheEntry(options.cacheDir, cacheKey);
  if (existing) {
    return existing;
  }

  const wavBytes = await options.tts.synthesize(options.text, options.language);
  const inspected = inspectWav(wavBytes, { allowInconsistentByteRate: true });
  const sha256 = sha256Hex(wavBytes);
  const meta = {
    cacheKey,
    provider: "google-ai-studio" as const,
    model: options.tts.model,
    voiceName: options.tts.voiceName,
    language: options.language,
    sha256,
    sampleRate: inspected.sampleRate,
    channels: inspected.channels,
    durationSeconds: inspected.durationSeconds,
    peakDbfs: inspected.peakDbfs,
    headerWarnings: [...inspected.headerWarnings],
    rightsStatus: "PENDING_REVIEW" as const,
    humanReviewed: false as const,
    createdAt: (options.now ?? new Date()).toISOString(),
  };
  const wavPath = join(options.cacheDir, `${cacheKey}.wav`);
  const metaPath = join(options.cacheDir, `${cacheKey}.json`);
  await writeAtomic0600(wavPath, wavBytes);
  await writeAtomic0600(metaPath, JSON.stringify(meta, null, 2));
  return {
    cacheHit: false as const,
    file: wavPath,
    metaFile: metaPath,
    meta,
    inspected,
  };
}
