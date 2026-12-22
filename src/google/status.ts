import { isDeepStrictEqual } from "node:util";
import { google } from "googleapis";
import { z } from "zod";
import { target, type Config } from "../config.js";
import {
  columns,
  guard,
  id as jobIdSchema,
  parseJob,
  queue,
  type Job,
  type Rows,
} from "../domain.js";
import { fail } from "../errors.js";
import { authorize } from "./auth.js";

export const manualJobStatusSchema = z.enum(["DRAFT", "PENDING"]);
export type ManualJobStatus = z.infer<typeof manualJobStatusSchema>;

export interface StatusSnapshot {
  readonly row: number; // 1-based sheet row number
  readonly rowIndex: number; // 0-based sheet row index for batchUpdate
  readonly job: Job;
}

export interface StatusGateway {
  readJobStatus(jobId: string): Promise<StatusSnapshot>;
  writeJobStatus(input: {
    readonly rowIndex: number;
    readonly status: ManualJobStatus;
    readonly updatedAt: string;
  }): Promise<void>;
  writeJobContent(input: {
    readonly rowIndex: number;
    readonly hook: string;
    readonly script: string;
    readonly scenesJson: string;
    readonly updatedAt: string;
  }): Promise<void>;
}

export function formatBangkokIso(now: Date): string {
  return new Date(now.getTime() + 7 * 3600000)
    .toISOString()
    .replace("Z", "+07:00");
}

function stringCell(value: string) {
  return { userEnteredValue: { stringValue: value } };
}

export async function createGoogleStatusGateway(
  c: Config,
): Promise<StatusGateway> {
  if (c.GOOGLE_SPREADSHEET_ID !== target) fail("INVALID_TARGET", 2);
  const auth = await authorize(c);
  const sheets = google.sheets({ version: "v4", auth }).spreadsheets;

  let cachedQueueSheetId: number | undefined;

  async function readRange(range: string): Promise<Rows> {
    const res = await sheets.values.get({
      spreadsheetId: target,
      range,
      valueRenderOption: "UNFORMATTED_VALUE",
    });
    return res.data.values ?? [];
  }

  async function loadQueueSheetId(): Promise<number> {
    if (cachedQueueSheetId !== undefined) return cachedQueueSheetId;
    const { data } = await sheets.get({
      spreadsheetId: target,
      fields: "sheets(properties(sheetId,title))",
    });
    const byTitle = new Map<string, number>();
    for (const s of data.sheets ?? []) {
      const title = s.properties?.title;
      const sheetId = s.properties?.sheetId;
      if (typeof title === "string" && typeof sheetId === "number") {
        byTitle.set(title, sheetId);
      }
    }
    const required = ["Dashboard", "Content Queue", "Settings", "Logs"];
    if (!required.every((tab) => byTitle.has(tab))) {
      fail("MISSING_TAB", 4);
    }
    cachedQueueSheetId = byTitle.get("Content Queue")!;
    return cachedQueueSheetId;
  }

  return {
    async readJobStatus(jobId: string): Promise<StatusSnapshot> {
      await loadQueueSheetId();
      guard(await readRange("Settings!A2:B"));
      const rows = await readRange("'Content Queue'!A:Q");
      const items = queue(rows[0] ?? [], rows.slice(1));
      const found = items.find((item) => item.info.Job_ID === jobId);
      if (!found) fail("NOT_FOUND", 3);
      return {
        row: found.row,
        rowIndex: found.row - 1,
        job: parseJob(found.raw),
      };
    },

    async writeJobStatus(input): Promise<void> {
      const queueSheetId = await loadQueueSheetId();
      const statusCol = columns.indexOf("Status"); // 11
      const updatedCol = columns.indexOf("Updated_At"); // 15
      // Intentionally do NOT write to Logs: delivery receipt expects matchingLogs === 0.
      await sheets.batchUpdate(
        {
          spreadsheetId: target,
          requestBody: {
            requests: [
              {
                updateCells: {
                  start: {
                    sheetId: queueSheetId,
                    rowIndex: input.rowIndex,
                    columnIndex: statusCol,
                  },
                  rows: [{ values: [stringCell(input.status)] }],
                  fields: "userEnteredValue",
                },
              },
              {
                updateCells: {
                  start: {
                    sheetId: queueSheetId,
                    rowIndex: input.rowIndex,
                    columnIndex: updatedCol,
                  },
                  rows: [{ values: [stringCell(input.updatedAt)] }],
                  fields: "userEnteredValue",
                },
              },
            ],
          },
        },
        { retry: false },
      );
    },

    async writeJobContent(input): Promise<void> {
      const queueSheetId = await loadQueueSheetId();
      const hookCol = columns.indexOf("Hook"); // 4
      const updatedCol = columns.indexOf("Updated_At"); // 15
      // Intentionally do NOT write to Logs: delivery receipt expects matchingLogs === 0.
      await sheets.batchUpdate(
        {
          spreadsheetId: target,
          requestBody: {
            requests: [
              {
                updateCells: {
                  start: {
                    sheetId: queueSheetId,
                    rowIndex: input.rowIndex,
                    columnIndex: hookCol,
                  },
                  rows: [
                    {
                      values: [
                        stringCell(input.hook),
                        stringCell(input.script),
                        stringCell(input.scenesJson),
                      ],
                    },
                  ],
                  fields: "userEnteredValue",
                },
              },
              {
                updateCells: {
                  start: {
                    sheetId: queueSheetId,
                    rowIndex: input.rowIndex,
                    columnIndex: updatedCol,
                  },
                  rows: [{ values: [stringCell(input.updatedAt)] }],
                  fields: "userEnteredValue",
                },
              },
            ],
          },
        },
        { retry: false },
      );
    },
  };
}

export async function updateJobStatus(input: {
  readonly jobId: string;
  readonly toStatus: ManualJobStatus;
  readonly execute: boolean;
  readonly gateway: StatusGateway;
  readonly now?: Date;
}) {
  if (
    !jobIdSchema.safeParse(input.jobId).success ||
    !manualJobStatusSchema.safeParse(input.toStatus).success
  ) {
    fail("USAGE", 2);
  }
  const snapshot = await input.gateway.readJobStatus(input.jobId);
  const current = snapshot.job;
  if (
    (current.Status !== "DRAFT" && current.Status !== "PENDING") ||
    current.Output_URL !== "" ||
    current.Error_Message !== ""
  ) {
    fail("STATUS_CHANGE_NOT_ALLOWED", 4);
  }

  if (current.Status === input.toStatus) {
    return {
      readOnly: !input.execute,
      updated: false,
      alreadyInStatus: true,
      jobId: input.jobId,
      row: snapshot.row,
      fromStatus: current.Status,
      toStatus: input.toStatus,
    };
  }

  if (!input.execute) {
    return {
      readOnly: true,
      updated: false,
      alreadyInStatus: false,
      jobId: input.jobId,
      row: snapshot.row,
      fromStatus: current.Status,
      toStatus: input.toStatus,
    };
  }

  const updatedAt = formatBangkokIso(input.now ?? new Date());
  await input.gateway.writeJobStatus({
    rowIndex: snapshot.rowIndex,
    status: input.toStatus,
    updatedAt,
  });

  const reread = await input.gateway.readJobStatus(input.jobId);
  if (
    reread.job.Status !== input.toStatus ||
    reread.job.Updated_At !== updatedAt
  ) {
    fail("STATUS_READBACK_MISMATCH", 6);
  }

  return {
    readOnly: false,
    updated: true,
    verified: true,
    jobId: input.jobId,
    row: snapshot.row,
    fromStatus: current.Status,
    toStatus: input.toStatus,
    updatedAt,
  };
}

export async function updateJobContent(input: {
  readonly jobId: string;
  readonly hook: string;
  readonly script: string;
  readonly scenes: Job["Scenes_JSON"];
  readonly execute: boolean;
  readonly gateway: StatusGateway;
  readonly now?: Date;
}) {
  if (!jobIdSchema.safeParse(input.jobId).success) {
    fail("USAGE", 2);
  }
  const snapshot = await input.gateway.readJobStatus(input.jobId);
  const current = snapshot.job;
  if (
    (current.Status !== "DRAFT" && current.Status !== "PENDING") ||
    current.Output_URL !== "" ||
    current.Error_Message !== ""
  ) {
    fail("STATUS_CHANGE_NOT_ALLOWED", 4);
  }

  const scenesJson = JSON.stringify(input.scenes);
  const updatedAt = formatBangkokIso(input.now ?? new Date());
  // Validate the full candidate row before writing to Google Sheets.
  const validated = parseJob({
    ...current,
    Hook: input.hook,
    Script: input.script,
    Scenes_JSON: scenesJson,
    Updated_At: updatedAt,
  });

  if (!input.execute) {
    return {
      readOnly: true,
      updated: false,
      jobId: input.jobId,
      row: snapshot.row,
      sceneCount: validated.Scenes_JSON.length,
    };
  }

  await input.gateway.writeJobContent({
    rowIndex: snapshot.rowIndex,
    hook: validated.Hook,
    script: validated.Script,
    scenesJson,
    updatedAt,
  });

  const reread = await input.gateway.readJobStatus(input.jobId);
  if (
    reread.job.Hook !== validated.Hook ||
    reread.job.Script !== validated.Script ||
    reread.job.Updated_At !== updatedAt ||
    !isDeepStrictEqual(reread.job.Scenes_JSON, validated.Scenes_JSON)
  ) {
    fail("CONTENT_READBACK_MISMATCH", 6);
  }

  return {
    readOnly: false,
    updated: true,
    verified: true,
    jobId: input.jobId,
    row: snapshot.row,
    sceneCount: validated.Scenes_JSON.length,
    updatedAt,
  };
}
