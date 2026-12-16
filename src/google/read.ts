import { google, type sheets_v4, type drive_v3 } from "googleapis";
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
