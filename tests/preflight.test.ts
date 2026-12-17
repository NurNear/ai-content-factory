import { it, expect, vi } from "vitest";
import {
  clipsFolder,
  preflight,
  checkTarget,
} from "../src/google/preflight.js";
import { settings } from "./fixtures.js";
const header = ["Timestamp", "Job_ID", "Level", "Event", "Message", "Run_ID"];
function fixture(folder: string, columns = header) {
  const rows: unknown[][] = [
    ...settings,
    ["queue_tab", "Content Queue"],
    ["logs_tab", "Logs"],
    ["schema_version", "1"],
    ["render_command", "ignored"],
    ["test_data", true],
    folder ? ["output_folder_id", folder] : ["output_folder_id"],
  ];
  const read = vi.fn(async (range: string) =>
    range === "Settings!A2:B" ? rows : [columns],
  );
  const get = vi.fn(async () => ({
    data: {
      id: clipsFolder,
      mimeType: "application/vnd.google-apps.folder",
      trashed: false,
      capabilities: { canAddChildren: true },
    },
  }));
  return { read, get, rows };
}
it.each(["", clipsFolder])(
  "checks only approved metadata with folder %s",
  async (folder) => {
    const { read, get } = fixture(folder);
    expect(await preflight(read, get)).toMatchObject({
      uploadEnabled: false,
      logsVerified: true,
      settingsFolder: folder ? "matched" : "blank",
    });
    expect(read.mock.calls).toEqual([["Settings!A2:B"], ["Logs!1:1"]]);
    expect(get).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ fileId: clipsFolder }),
    );
  },
);
it("blocks conflicting destinations", async () => {
  expect(() => checkTarget("other")).toThrow("OUTPUT_FOLDER_CONFLICT");
  const { read, get } = fixture("other");
  await expect(preflight(read, get)).rejects.toThrow("OUTPUT_FOLDER_CONFLICT");
  expect(get).not.toHaveBeenCalled();
});
it("rejects changed Logs layout", async () => {
  const { read, get } = fixture("", header.slice().reverse());
  await expect(preflight(read, get)).rejects.toThrow("INVALID_LOG_HEADER");
  expect(get).not.toHaveBeenCalled();
});
it("stops before Drive on duplicate settings", async () => {
  const { rows, read, get } = fixture("");
  rows.push(["output_folder_id", clipsFolder]);
  await expect(preflight(read, get)).rejects.toThrow("UNSAFE_SETTINGS_KEYS");
  expect(get).not.toHaveBeenCalled();
});
it.each([
  ["SHEETS_SETTINGS", 403],
  ["SHEETS_LOGS", 429],
  ["DRIVE_FOLDER", 404],
] as const)(
  "isolates %s failures without raw details",
  async (stage, status) => {
    const { read, get } = fixture("");
    const error = {
      response: { status, data: { error: { message: "private" } } },
      message: "private",
    };
    if (stage === "DRIVE_FOLDER") get.mockRejectedValueOnce(error);
    else {
      if (stage === "SHEETS_LOGS") read.mockResolvedValueOnce(fixture("").rows);
      read.mockRejectedValueOnce(error);
    }
    await expect(preflight(read, get)).rejects.toMatchObject({
      message: stage + "_HTTP_" + status,
      exit: 6,
    });
    if (stage !== "DRIVE_FOLDER") expect(get).not.toHaveBeenCalled();
  },
);
it.each([
  [{ cause: { code: "ENOTFOUND" } }, "SHEETS_SETTINGS_NETWORK_ENOTFOUND", 6],
  [
    { code: "private", response: { status: "private" } },
    "SHEETS_SETTINGS_READ_FAILED",
    6,
  ],
  [
    { response: { status: 400, data: { error: "invalid_grant" } } },
    "INVALID_GRANT — npm run auth:login",
    5,
  ],
] as const)(
  "filters unexpected errors and preserves login guidance %#",
  async (error, message, exit) => {
    const { read, get } = fixture("");
    read.mockRejectedValueOnce(error);
    await expect(preflight(read, get)).rejects.toMatchObject({ message, exit });
  },
);
