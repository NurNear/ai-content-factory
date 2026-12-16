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
