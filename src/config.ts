import { z } from "zod";
import { resolve } from "node:path";
import { fail } from "./errors.js";
export const target = "1G_oVzEkCzCcjnYUm9RW3r4yJDORyS0UTjK88Tl8UF-8";
const pathFor = (name: string) =>
  z
    .string()
    .transform((p) => resolve(p))
    .refine((p) => p === resolve("secrets", name));
const env = z.object({
  GOOGLE_SPREADSHEET_ID: z.literal(target),
  GOOGLE_CREDENTIALS_PATH: pathFor("credentials.json"),
  GOOGLE_TOKEN_PATH: pathFor("token.json"),
  GOOGLE_SHEET_QUEUE: z.literal("Content Queue"),
  GOOGLE_SHEET_SETTINGS: z.literal("Settings"),
  GOOGLE_SHEET_LOGS: z.literal("Logs"),
  GOOGLE_DRIVE_OUTPUT_FOLDER_ID: z
    .string()
    .regex(/^[\w-]*$/)
    .optional(),
  EXECUTION_MODE: z.literal("MANUAL"),
  POLLING_ENABLED: z.literal("false"),
  CRON_ENABLED: z.literal("false"),
  AUTO_PUBLISH: z.literal("false"),
});
export function config(input: NodeJS.ProcessEnv) {
  const result = env.safeParse(input);
  if (!result.success)
    fail(
      "INVALID_CONFIG " + result.error.issues.map((i) => i.path[0]).join(","),
      2,
    );
  return result.data;
}
export type Config = ReturnType<typeof config>;

export const GEMINI_DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";
export const GEMINI_DEFAULT_TTS_VOICE = "Aoede";
export const GEMINI_DEFAULT_IMAGE_MODEL = "gemini-2.5-flash-image";

const geminiModelSchema = z.string().regex(/^[A-Za-z0-9._-]{3,80}$/);
const geminiVoiceSchema = z.string().regex(/^[A-Za-z0-9_-]{2,40}$/);

const geminiEnv = z.object({
  GEMINI_API_KEY: z.string().trim().min(10).regex(/^\S+$/),
  GEMINI_TTS_MODEL: geminiModelSchema.optional(),
  GEMINI_TTS_VOICE: geminiVoiceSchema.optional(),
  GEMINI_IMAGE_MODEL: geminiModelSchema.optional(),
});

export function geminiConfig(input: NodeJS.ProcessEnv) {
  const result = geminiEnv.safeParse(input);
  if (!result.success) {
    const keyIssue = result.error.issues.some(
      (i) => i.path[0] === "GEMINI_API_KEY",
    );
    if (keyIssue) fail("MISSING_GEMINI_API_KEY", 2);
    fail(
      "INVALID_GEMINI_CONFIG " +
        result.error.issues.map((i) => i.path[0]).join(","),
      2,
    );
  }
  return {
    apiKey: result.data.GEMINI_API_KEY,
    ttsModel: result.data.GEMINI_TTS_MODEL ?? GEMINI_DEFAULT_TTS_MODEL,
    ttsVoice: result.data.GEMINI_TTS_VOICE ?? GEMINI_DEFAULT_TTS_VOICE,
    imageModel: result.data.GEMINI_IMAGE_MODEL ?? GEMINI_DEFAULT_IMAGE_MODEL,
  };
}
export type GeminiConfig = ReturnType<typeof geminiConfig>;

export function geminiDefaults(input: NodeJS.ProcessEnv) {
  const ttsModel = geminiModelSchema.safeParse(input.GEMINI_TTS_MODEL);
  const ttsVoice = geminiVoiceSchema.safeParse(input.GEMINI_TTS_VOICE);
  const imageModel = geminiModelSchema.safeParse(input.GEMINI_IMAGE_MODEL);
  return {
    ttsModel: ttsModel.success ? ttsModel.data : GEMINI_DEFAULT_TTS_MODEL,
    ttsVoice: ttsVoice.success ? ttsVoice.data : GEMINI_DEFAULT_TTS_VOICE,
    imageModel: imageModel.success
      ? imageModel.data
      : GEMINI_DEFAULT_IMAGE_MODEL,
  };
}
