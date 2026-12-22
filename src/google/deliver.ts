import { createReadStream } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { google } from "googleapis";
import { target, type Config } from "../config.js";
import {
  columns,
  guard,
  parseJob,
  queue,
  type Job,
  type Rows,
} from "../domain.js";
import { fail } from "../errors.js";
import { authorize } from "./auth.js";
import {
  checkFolder,
  requireFolder,
  type checkStoredVideo,
} from "./destination.js";
import { checkSheet, checkTarget, clipsFolder } from "./preflight.js";
import { folderId } from "./setup.js";

export interface DeliveryPreflightResult {
  readonly destinationFolder: string;
  readonly testData: boolean | null;
  readonly settingsFolder: "matched" | "blank";
  readonly logsVerified: true;
  readonly folderVerified: true;
  readonly canAddChildren: true;
  readonly privateFolderVerified: true;
}

export interface DeliverySnapshot {
  readonly rowIndex: number; // 0-based sheet row index for batchUpdate
  readonly job: Job;
  readonly matchingLogs: number;
}

export interface RemoteMatch {
  readonly id: string;
  readonly name?: string | null;
  readonly sha256Checksum?: string | null;
}

export interface DeliveryGateway {
  preflight(): Promise<DeliveryPreflightResult>;
  readSnapshot(
    jobId: string,
    expectedFileId?: string,
  ): Promise<DeliverySnapshot>;
  listRemoteMatches(
    folder: string,
    jobId: string,
    sha256: string,
  ): Promise<readonly RemoteMatch[]>;
  generateFileId(): Promise<string>;
  uploadMp4(input: {
    readonly fileId: string;
    readonly name: string;
    readonly folder: string;
    readonly filePath: string;
    readonly appProperties: Record<string, string>;
  }): Promise<{ id: string }>;
  getRemoteFile: Parameters<typeof checkStoredVideo>[1];
  commitReceipt(input: {
    readonly rowIndex: number;
    readonly fields: {
      readonly Status: "COMPLETED";
      readonly Progress: 100;
      readonly Output_URL: string;
      readonly Updated_At: string;
    };
    readonly log: readonly string[];
  }): Promise<void>;
}

function cellValue(value: string | number) {
  return {
    userEnteredValue:
      typeof value === "number"
        ? { numberValue: value }
        : { stringValue: value },
  };
}

export async function createGoogleDeliveryGateway(
  c: Config,
): Promise<DeliveryGateway> {
  if (c.GOOGLE_SPREADSHEET_ID !== target) fail("INVALID_TARGET", 2);
  const saved = await folderId();
  const destinationFolder = saved ?? clipsFolder;
  checkTarget(c.GOOGLE_DRIVE_OUTPUT_FOLDER_ID, destinationFolder);
  requireFolder(destinationFolder);

  const auth = await authorize(c);
  const sheets = google.sheets({ version: "v4", auth }).spreadsheets;
  const files = google.drive({ version: "v3", auth }).files;

  let cachedTabIds: { queueSheetId: number; logsSheetId: number } | undefined;

  async function readRange(range: string): Promise<Rows> {
    const res = await sheets.values.get({
      spreadsheetId: target,
      range,
      valueRenderOption: "UNFORMATTED_VALUE",
    });
    return res.data.values ?? [];
  }

  async function loadTabIds() {
    if (cachedTabIds) return cachedTabIds;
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
    const queueSheetId = byTitle.get("Content Queue");
    const logsSheetId = byTitle.get("Logs");
    if (queueSheetId === undefined || logsSheetId === undefined) {
      fail("MISSING_TAB", 4);
    }
    cachedTabIds = { queueSheetId, logsSheetId };
    return cachedTabIds;
  }

  return {
    async preflight() {
      const settingsRows = await readRange("Settings!A2:B");
      guard(settingsRows);
      const flag: unknown = settingsRows.find(
        ([key]) => key === "test_data",
      )?.[1];
      const testData = typeof flag === "boolean" ? flag : null;
      const settingsFolder = await checkSheet(
        async (range) =>
          range === "Settings!A2:B" ? settingsRows : readRange(range),
        destinationFolder,
      );
      await checkFolder(destinationFolder, async (query) => {
        const res = await files.get({
          ...query,
          fields: `${query.fields},ownedByMe,shared`,
        });
        if (res.data.ownedByMe !== true || res.data.shared !== false) {
          fail("PRIVATE_FOLDER_NOT_VERIFIED", 4);
        }
        return res;
      });
      await loadTabIds();
      return {
        destinationFolder,
        testData,
        settingsFolder,
        logsVerified: true,
        folderVerified: true,
        canAddChildren: true,
        privateFolderVerified: true,
      };
    },

    async readSnapshot(jobId, expectedFileId) {
      const res = await sheets.values.batchGet({
        spreadsheetId: target,
        ranges: ["'Content Queue'!A:Q", "Logs!A:F"],
        valueRenderOption: "UNFORMATTED_VALUE",
      });
      const queueValues = res.data.valueRanges?.[0]?.values ?? [];
      const logsValues = res.data.valueRanges?.[1]?.values ?? [];
      const header = queueValues[0] ?? [];
      const items = queue(header, queueValues.slice(1));
      const found = items.find((item) => item.info.Job_ID === jobId);
      if (!found) fail("NOT_FOUND", 3);
      const parsedJob = parseJob(found.raw);

      const logRows = logsValues.slice(1);
      const matching = logRows.filter((row) => row[1] === jobId);
      if (expectedFileId !== undefined) {
        const expectedLog = [
          parsedJob.Updated_At,
          jobId,
          "INFO",
          "DELIVERY_VERIFIED",
          "MP4 verified",
          expectedFileId,
        ];
        if (!matching.every((row) => isDeepStrictEqual(row, expectedLog))) {
          fail("RECEIPT_CONFLICT", 4);
        }
      }
      return {
        rowIndex: found.row - 1,
        job: parsedJob,
        matchingLogs: matching.length,
      };
    },

    async listRemoteMatches(folder, jobId, sha256) {
      const escapedFolder = requireFolder(folder);
      const res = await files.list({
        q: `trashed = false and '${escapedFolder}' in parents`,
        pageSize: 1000,
        fields:
          "nextPageToken,incompleteSearch,files(id,name,sha256Checksum,appProperties)",
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
      });
      if (res.data.nextPageToken || res.data.incompleteSearch) {
        fail("DELIVERY_LIST_INCOMPLETE", 6);
      }
      const upperJob = jobId.toUpperCase();
      return (res.data.files ?? [])
        .filter((f) => {
          const nameHit = (f.name ?? "").toUpperCase().includes(upperJob);
          const propHit = f.appProperties?.jobId === jobId;
          const hashHit = f.sha256Checksum === sha256;
          return nameHit || propHit || hashHit;
        })
        .map((f) => ({
          id: f.id ?? "",
          name: f.name,
          sha256Checksum: f.sha256Checksum,
        }))
        .filter((f) => f.id.length > 0);
    },

    async generateFileId() {
      const res = await files.generateIds({
        count: 1,
        space: "drive",
        type: "files",
      });
      return requireFolder(res.data.ids?.[0]);
    },

    async uploadMp4(input) {
      const created = await files.create(
        {
          requestBody: {
            id: requireFolder(input.fileId),
            name: input.name,
            parents: [requireFolder(input.folder)],
            mimeType: "video/mp4",
            appProperties: input.appProperties,
          },
          media: {
            mimeType: "video/mp4",
            body: createReadStream(input.filePath),
          },
          fields: "id",
          supportsAllDrives: true,
        },
        { retry: false },
      );
      if (created.data.id !== input.fileId) {
        fail("UPLOAD_FILE_ID_MISMATCH", 6);
      }
      return { id: created.data.id };
    },

    async getRemoteFile(query) {
      const res = await files.get({
        ...query,
        fields: `${query.fields},ownedByMe,shared,appProperties`,
      });
      if (res.data.ownedByMe !== true || res.data.shared !== false) {
        fail("PRIVATE_FILE_NOT_VERIFIED", 4);
      }
      return res;
    },

    async commitReceipt(input) {
      const { queueSheetId, logsSheetId } = await loadTabIds();
      const statusCol = columns.indexOf("Status"); // 11
      const updatedCol = columns.indexOf("Updated_At"); // 15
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
                  rows: [
                    {
                      values: [
                        cellValue(input.fields.Status),
                        cellValue(input.fields.Progress),
                        cellValue(input.fields.Output_URL),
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
                  rows: [{ values: [cellValue(input.fields.Updated_At)] }],
                  fields: "userEnteredValue",
                },
              },
              {
                appendCells: {
                  sheetId: logsSheetId,
                  rows: [
                    {
                      values: input.log.map((v) => cellValue(v)),
                    },
                  ],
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
