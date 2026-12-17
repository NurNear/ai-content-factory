import { it, expect, vi } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setupFolder, folderId } from "../src/google/setup.js";
import { checkSheet, preflight } from "../src/google/preflight.js";
import { settings } from "./fixtures.js";
const data = {
  id: "new-id",
  mimeType: "application/vnd.google-apps.folder",
  shared: false,
  ownedByMe: true,
  appProperties: { acfDestination: "clips-v1" },
  trashed: false,
  capabilities: { canAddChildren: true },
};
function mock() {
  return {
    generateIds: vi.fn(async () => ({ data: { ids: [data.id] } })),
    create: vi.fn(async () => ({ data: { id: data.id } })),
    get: vi.fn(async () => ({ data })),
  };
}
async function testDir(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "acf-setup-"));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
it("reserves one ID, creates once, verifies on repeat", () =>
  testDir(async (dir) => {
    const api = mock();
    await setupFolder(api as never, dir);
    expect(await folderId(dir)).toBe(data.id);
    await setupFolder(api as never, dir);
    expect(api.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        requestBody: expect.objectContaining({
          id: data.id,
          parents: ["root"],
          mimeType: data.mimeType,
        }),
      }),
      { retry: false },
    );
    expect(api.generateIds).toHaveBeenCalledOnce();
    expect(api.get).toHaveBeenCalledTimes(2);
  }));
it("recovers lost response by readback", () =>
  testDir(async (dir) => {
    const api = mock();
    api.create.mockRejectedValueOnce(Error("timeout"));
    await expect(setupFolder(api as never, dir)).rejects.toThrow();
    expect((await setupFolder(api as never, dir)).folderVerified).toBe(true);
    expect(api.create).toHaveBeenCalledOnce();
  }));
it("blocks shared destination", () =>
  testDir(async (dir) => {
    const api = mock();
    api.get.mockResolvedValueOnce({ data: { ...data, shared: true } });
    await expect(setupFolder(api as never, dir)).rejects.toThrow(
      "PRIVATE_FOLDER_NOT_VERIFIED",
    );
  }));
it("checks saved destination and rejects conflicting Settings", async () => {
  const read = async (r: string) =>
    r.startsWith("Settings")
      ? settings
      : [["Timestamp", "Job_ID", "Level", "Event", "Message", "Run_ID"]];
  const api = mock();
  await preflight(read, api.get, data.id);
  expect(api.get).toHaveBeenCalledWith(
    expect.objectContaining({ fileId: data.id }),
  );
  await expect(
    checkSheet(
      async () => [
        ...settings,
        ["output_folder_id", "other"],
        ["schema_version", "1"],
        ["render_command", "ignored"],
        ["queue_tab", "Content Queue"],
        ["logs_tab", "Logs"],
        ["test_data", true],
      ],
      "",
    ),
  ).rejects.toThrow("OUTPUT_FOLDER_CONFLICT");
});
