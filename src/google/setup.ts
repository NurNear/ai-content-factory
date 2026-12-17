import { constants } from "node:fs";
import { mkdir, lstat, open } from "node:fs/promises";
import { join } from "node:path";
import type { drive_v3 } from "googleapis";
import { fail } from "../errors.js";
import { requireFolder, checkFolder } from "./destination.js";

const root = ".delivery-private";
async function privateDir(dir: string) {
  const s = await lstat(dir);
  if (!s.isDirectory() || s.uid !== process.getuid?.() || s.mode & 0o077)
    fail("UNSAFE_DELIVERY_DIRECTORY", 4);
}
export async function folderId(dir = root) {
  try {
    await privateDir(dir);
    const f = await open(
      join(dir, "folder.id"),
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
    );
    try {
      const s = await f.stat();
      if (
        !s.isFile() ||
        s.uid !== process.getuid?.() ||
        s.mode & 0o077 ||
        s.size > 256
      )
        fail("UNSAFE_FOLDER_RECORD", 4);
      return requireFolder(await f.readFile("utf8"));
    } finally {
      await f.close();
    }
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw e;
  }
}
type Files = Pick<drive_v3.Drive["files"], "get" | "generateIds" | "create">;
export async function setupFolder(files: Files, dir = root) {
  let id = await folderId(dir);
  const fresh = !id;
  if (!id) {
    id = requireFolder(
      (await files.generateIds({ count: 1, space: "drive", type: "files" }))
        .data.ids?.[0],
    );
    try {
      await mkdir(dir, { mode: 0o700 });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    }
    await privateDir(dir);
    const f = await open(join(dir, "folder.id"), "wx", 0o600);
    try {
      await f.writeFile(id);
      await f.sync();
    } finally {
      await f.close();
    }
  }
  const verify = async (fileId: string) => {
    await checkFolder(fileId, async (q) => {
      const result = await files.get({
        ...q,
        fields: q.fields + ",shared,ownedByMe,appProperties",
      });
      const data = result.data;
      if (
        data.shared !== false ||
        data.ownedByMe !== true ||
        data.appProperties?.acfDestination !== "clips-v1"
      )
        fail("PRIVATE_FOLDER_NOT_VERIFIED", 4);
      return result;
    });
    return {
      folderVerified: true,
      url: "https://drive.google.com/drive/folders/" + fileId,
      uploadEnabled: false,
    };
  };
  if (!fresh) {
    try {
      return await verify(id);
    } catch (e) {
      if ((e as { response?: { status?: number } })?.response?.status !== 404)
        throw e;
    }
  }
  const created = await files.create(
    {
      requestBody: {
        id,
        name: "AI Content Factory - Clips",
        mimeType: "application/vnd.google-apps.folder",
        parents: ["root"],
        appProperties: { acfDestination: "clips-v1" },
      },
      fields: "id",
    },
    { retry: false },
  );
  if (created.data.id !== id) fail("FOLDER_ID_MISMATCH", 4);
  return verify(id);
}
