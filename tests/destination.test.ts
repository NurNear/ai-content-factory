import { expect, it, vi } from "vitest";
import { checkFolder, checkStoredVideo } from "../src/google/destination.js";
import { cli } from "../src/cli.js";
const folder = {
  id: "folder",
  trashed: false,
  mimeType: "application/vnd.google-apps.folder",
  capabilities: { canAddChildren: true },
};
const evidence = {
  folder: "folder",
  fileId: "video",
  bytes: 200,
  sha256: "a".repeat(64),
};
const video = {
  id: "video",
  parents: ["folder"],
  size: "200",
  sha256Checksum: evidence.sha256,
  mimeType: "video/mp4",
  trashed: false,
};

it("checks only folder metadata without disclosing ID", async () => {
  const get = vi.fn(async () => ({ data: folder }));
  expect(await checkFolder("folder", get)).toEqual({
    readOnly: true,
    folderVerified: true,
    canAddChildren: true,
  });
  expect(get).toHaveBeenCalledExactlyOnceWith({
    fileId: "folder",
    fields: "id,mimeType,trashed,capabilities(canAddChildren)",
    supportsAllDrives: true,
  });
});
it.each(["", "root", "../folder", "https://example.com"])(
  "rejects destination %s before I/O",
  async (id) => {
    const get = vi.fn();
    await expect(checkFolder(id, get)).rejects.toThrow("INVALID_OUTPUT_FOLDER");
    expect(get).not.toHaveBeenCalled();
  },
);
it.each([
  { id: "different" },
  { trashed: true },
  { trashed: null },
  { mimeType: "application/vnd.google-apps.shortcut" },
  { capabilities: null },
  { capabilities: { canAddChildren: false } },
])("rejects unsafe folder %j", async (patch) => {
  await expect(
    checkFolder("folder", async () => ({ data: { ...folder, ...patch } })),
  ).rejects.toThrow("OUTPUT_FOLDER_UNAVAILABLE");
});
it("verifies remote MP4 before constructing link", async () => {
  const get = vi.fn(async () => ({ data: video }));
  expect(await checkStoredVideo(evidence, get)).toEqual({
    verified: true,
    url: "https://drive.google.com/file/d/video/view",
  });
  expect(get).toHaveBeenCalledOnce();
});
it.each([
  { id: "another" },
  { parents: null },
  { parents: ["other"] },
  { parents: ["folder", "other"] },
  { trashed: true },
  { mimeType: "video/webm" },
  { size: "201" },
  { sha256Checksum: null },
  { sha256Checksum: "b".repeat(64) },
])("rejects mismatched remote object %j", async (patch) => {
  await expect(
    checkStoredVideo(evidence, async () => ({ data: { ...video, ...patch } })),
  ).rejects.toThrow("OUTPUT_VERIFICATION_FAILED");
});
it.each([{ bytes: 0 }, { bytes: 1.5 }, { sha256: "" }, { fileId: "../bad" }])(
  "rejects malformed evidence %j",
  async (patch) => {
    const get = vi.fn();
    await expect(
      checkStoredVideo({ ...evidence, ...patch }, get),
    ).rejects.toThrow("INVALID_OUTPUT_EVIDENCE");
    expect(get).not.toHaveBeenCalled();
  },
);
it("sanitizes destination read errors", async () => {
  const error = vi.fn();
  expect(
    await cli(
      ["drive:check"],
      async () => {
        throw Error("private");
      },
      vi.fn(),
      error,
    ),
  ).toBe(6);
  expect(error).toHaveBeenCalledExactlyOnceWith("API_OR_RUNTIME_ERROR");
});
