import { guard, type Rows } from "../domain.js";
import { fail, safe } from "../errors.js";
import { checkFolder } from "./destination.js";

export const clipsFolder = "1N_OgeRv0dbeNhn_YIy2tAFNl_IRbThBh";
const logColumns = [
  "Timestamp",
  "Job_ID",
  "Level",
  "Event",
  "Message",
  "Run_ID",
];
export function checkTarget(value?: unknown, target: string = clipsFolder) {
  if (value !== undefined && value !== "" && value !== target)
    fail("OUTPUT_FOLDER_CONFLICT", 4);
}

async function readStage<T>(
  stage: "SHEETS_SETTINGS" | "SHEETS_LOGS" | "DRIVE_FOLDER",
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const sanitized = safe(error);
    if (sanitized.exit === 5) throw sanitized;
    const e = error as {
      response?: { status?: unknown };
      code?: unknown;
      cause?: { code?: unknown };
    } | null;
    const status = e?.response?.status;
    if (
      typeof status === "number" &&
      Number.isInteger(status) &&
      status >= 400 &&
      status <= 599
    )
      fail(`${stage}_HTTP_${status}`, 6);
    const code = e?.cause?.code ?? e?.code;
    if (
      typeof code === "string" &&
      [
        "ENOTFOUND",
        "EAI_AGAIN",
        "ETIMEDOUT",
        "ECONNREFUSED",
        "ECONNRESET",
        "ENETUNREACH",
      ].includes(code)
    )
      fail(`${stage}_NETWORK_${code}`, 6);
    fail(`${stage}_READ_FAILED`, 6);
  }
}

export async function checkSheet(
  read: (range: string) => Promise<Rows>,
  target: string,
) {
  const rows = await readStage("SHEETS_SETTINGS", () => read("Settings!A2:B"));
  guard(rows);
  const folder = rows.find(([key]) => key === "output_folder_id")?.[1];
  checkTarget(folder, target);
  const [header] = await readStage("SHEETS_LOGS", () => read("Logs!1:1"));
  if (
    header?.length !== logColumns.length ||
    logColumns.some((name, i) => header[i] !== name)
  )
    fail("INVALID_LOG_HEADER", 4);
  return folder ? "matched" : "blank";
}
export async function preflight(
  read: (range: string) => Promise<Rows>,
  get: Parameters<typeof checkFolder>[1],
  target: string = clipsFolder,
) {
  const settingsFolder = await checkSheet(read, target);
  return {
    ...(await checkFolder(target, (query) =>
      readStage("DRIVE_FOLDER", () => get(query)),
    )),
    settingsFolder,
    logsVerified: true,
    uploadEnabled: false,
  };
}
