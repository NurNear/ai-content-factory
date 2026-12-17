import { google, type sheets_v4, type drive_v3 } from "googleapis";
import { folderId, setupFolder } from "./setup.js";
import {
  checkTarget,
  preflight,
  checkSheet,
  clipsFolder,
} from "./preflight.js";
import { authorize } from "./auth.js";
import { target, type Config } from "../config.js";
import { fail } from "../errors.js";
import { guard, queue, type Rows } from "../domain.js";

export function sheetsReader(
  spreadsheetId: string,
  api: Pick<sheets_v4.Sheets["spreadsheets"], "get" | "values">,
) {
  if (spreadsheetId !== target) fail("INVALID_TARGET");
  async function values(range: string): Promise<Rows> {
    const res = await api.values.get({
      spreadsheetId,
      range,
      valueRenderOption: "UNFORMATTED_VALUE",
    });
    return res.data.values ?? [];
  }
  return {
    async tabs() {
      const { data } = await api.get({
        spreadsheetId,
        fields: "sheets(properties(title))",
      });
      const names = data.sheets?.map((s) => s.properties?.title);
      const required = ["Dashboard", "Content Queue", "Settings", "Logs"];
      if (!required.every((t) => names?.includes(t))) fail("MISSING_TAB");
      return required;
    },
    async settings() {
      return guard(await values("Settings!A2:B"));
    },
    async reviewSettings() {
      const rows = await values("Settings!A2:B");
      const config = guard(rows);
      const flag: unknown = rows.find(([key]) => key === "test_data")?.[1];
      return { config, testData: typeof flag === "boolean" ? flag : null };
    },
    async jobs() {
      return queue(
        (await values("'Content Queue'!A1:Q1"))[0] ?? [],
        await values("'Content Queue'!A2:Q"),
      );
    },
  };
}
export function driveReader(files: Pick<drive_v3.Drive["files"], "list">) {
  return async () => {
    await files.list({
      pageSize: 1,
      fields: "files(id)",
      q: "trashed = false",
    });
    return true;
  };
}
export async function connect(c: Config) {
  const auth = await authorize(c);
  return {
    ...sheetsReader(
      c.GOOGLE_SPREADSHEET_ID,
      google.sheets({ version: "v4", auth }).spreadsheets,
    ),
    drive: driveReader(google.drive({ version: "v3", auth }).files),
  };
}

export async function driveFiles(
  c: Config,
): Promise<Pick<drive_v3.Drive["files"], "get">> {
  const auth = await authorize(c);
  return google.drive({ version: "v3", auth }).files;
}

export async function deliveryCheck(c: Config, setup = false) {
  const saved = await folderId();
  const destination = saved ?? (setup ? "" : clipsFolder);
  checkTarget(c.GOOGLE_DRIVE_OUTPUT_FOLDER_ID, destination);
  if (c.GOOGLE_SPREADSHEET_ID !== target) fail("INVALID_TARGET");
  const auth = await authorize(c);
  const sheets = google.sheets({ version: "v4", auth }).spreadsheets;
  const files = google.drive({ version: "v3", auth }).files;
  const read = async (range: string) =>
    (
      await sheets.values.get({
        spreadsheetId: target,
        range,
        valueRenderOption: "UNFORMATTED_VALUE",
      })
    ).data.values ?? [];
  if (setup) {
    await checkSheet(read, destination);
    return setupFolder(files);
  }
  return preflight(read, (q) => files.get(q), destination);
}
