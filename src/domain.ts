import { z } from "zod";
import { fail } from "./errors.js";
export const columns =
  "Job_ID Created_At Category Topic Hook Script Scenes_JSON Duration Caption Hashtags Sources Status Progress Output_URL Error_Message Updated_At Retry_Count".split(
    " ",
  );
export const status = z.enum([
  "DRAFT",
  "PENDING",
  "PROCESSING",
  "GENERATING_AUDIO",
  "DOWNLOADING_ASSETS",
  "RENDERING",
  "COMPLETED",
  "APPROVED",
  "PUBLISHED",
  "FAILED",
]);
export const id = z.string().regex(/^CT-[0-9]{3,}$/);
const text = z.string().regex(/\S/);
const seconds = z.number().positive();
const integer = z.int().positive();
const timestamp = z.iso
  .datetime({ offset: true })
  .regex(/[+-](?:[01]\d|2[0-3]):[0-5]\d$/);
export const scene = z.strictObject({
  id: integer,
  duration: seconds,
  voice: text.regex(/[ก-ฮ]/),
  visualQuery: text.regex(/[a-z]/i).regex(/^[\x20-\x7e]+$/),
});
const scenes = z
  .array(scene)
  .min(1)
  .refine((a) => a.every((s, i) => s.id === i + 1), "sequence");
const summary = z.object({
  Job_ID: id,
  Topic: text,
  Status: status,
  Progress: z.int().min(0).max(100),
});
export const job = summary
  .extend({
    Created_At: timestamp,
    Category: text,
    Hook: text,
    Script: text,
    Scenes_JSON: scenes,
    Duration: seconds,
    Caption: text,
    Hashtags: text,
    Sources: text,
    Output_URL: z.string(),
    Error_Message: z.string(),
    Updated_At: timestamp,
    Retry_Count: z.int().nonnegative(),
  })
  .refine(
    (j) =>
      Math.abs(
        j.Scenes_JSON.reduce((n, s) => n + s.duration, 0) - j.Duration,
      ) <= 1e-6,
    { path: ["Duration"], message: "sum mismatch" },
  );
export type Job = z.infer<typeof job>;
export const settings = z.strictObject({
  execution_mode: z.literal("MANUAL"),
  polling_enabled: z.literal(false),
  cron_enabled: z.literal(false),
  auto_publish: z.literal(false),
  language: text,
  width: integer,
  height: integer,
  fps: integer,
  default_duration: seconds,
  max_workers: z.literal(1),
});
// Validate the complete extended layout, then discard all sheet metadata.
// In particular, render_command is untrusted text and never an instruction.
const extendedSettings = settings
  .extend({
    queue_tab: z.literal("Content Queue"),
    logs_tab: z.literal("Logs"),
    output_folder_id: z.string().regex(/^[A-Za-z0-9_-]*$/),
    schema_version: text,
    render_command: text,
    test_data: z.boolean(),
  })
  .transform(
    ({
      execution_mode,
      polling_enabled,
      cron_enabled,
      auto_publish,
      language,
      width,
      height,
      fps,
      default_duration,
      max_workers,
    }) => ({
      execution_mode,
      polling_enabled,
      cron_enabled,
      auto_publish,
      language,
      width,
      height,
      fps,
      default_duration,
      max_workers,
    }),
  );
const sheetSettings = z.union([settings, extendedSettings]);
export type Rows = unknown[][];
export function guard(rows: Rows) {
  const entries = rows.filter((row) => row.some((v) => v !== "" && v != null));
  if (
    entries.some(([key]) => typeof key !== "string") ||
    new Set(entries.map((r) => r[0])).size !== entries.length
  )
    fail("UNSAFE_SETTINGS_KEYS", 4);
  // Sheets omits the trailing cell when the folder has not been configured.
  const result = sheetSettings.safeParse(
    Object.fromEntries(
      entries.map(([key, value]) => [
        key,
        key === "output_folder_id" && value === undefined ? "" : value,
      ]),
    ),
  );
  if (!result.success) fail("UNSAFE_SETTINGS", 4);
  return result.data;
}
export function queue(header: unknown[], rows: Rows) {
  if (
    header.length !== columns.length ||
    columns.some((c, i) => header[i] !== c)
  )
    fail("INVALID_HEADER");
  const ids = new Set<string>();
  return rows.flatMap((row, i) => {
    if (!row.some((v) => v !== "" && v != null)) return [];
    const raw: Record<string, unknown> = Object.fromEntries(
      columns.map((c, k) => [c, row[k] ?? ""]),
    );
    const result = summary.safeParse(raw);
    if (!result.success)
      fail(
        "INVALID_ROW " +
          (i + 2) +
          " " +
          result.error.issues.map((e) => e.path.join(".")).join(","),
      );
    const key = result.data.Job_ID;
    if (ids.has(key)) fail("DUPLICATE_ID " + key);
    ids.add(key);
    return [{ raw, info: result.data, row: i + 2 }];
  });
}
export function parseJob(raw: Record<string, unknown>) {
  const key = id.safeParse(raw.Job_ID).data ?? "INVALID_ID";
  let value;
  try {
    if (typeof raw.Scenes_JSON !== "string") throw Error();
    value = JSON.parse(raw.Scenes_JSON);
  } catch {
    fail(key + " Scenes_JSON invalid JSON");
  }
  const result = job.safeParse({ ...raw, Scenes_JSON: value });
  if (!result.success)
    fail(
      key +
        " " +
        result.error.issues
          .map(
            (e) =>
              e.path.join(".") +
              " " +
              (e.code === "custom" ? e.message : e.code),
          )
          .join(", "),
    );
  return result.data;
}
