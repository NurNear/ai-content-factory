import type { drive_v3 } from "googleapis";
import { fail } from "../errors.js";

export function requireFolder(id?: string) {
  if (!id || id === "root" || !/^[A-Za-z0-9_-]+$/.test(id))
    fail("INVALID_OUTPUT_FOLDER — set GOOGLE_DRIVE_OUTPUT_FOLDER_ID", 2);
  return id;
}

type Metadata = drive_v3.Schema$File;
type ReadFile = (query: {
  fileId: string;
  fields: string;
  supportsAllDrives: true;
}) => Promise<{ data: Metadata }>;

export async function checkFolder(id: string, get: ReadFile) {
  const { data } = await get({
    fileId: requireFolder(id),
    fields: "id,mimeType,trashed,capabilities(canAddChildren)",
    supportsAllDrives: true,
  });
  if (
    data.id !== id ||
    data.trashed !== false ||
    data.mimeType !== "application/vnd.google-apps.folder" ||
    data.capabilities?.canAddChildren !== true
  )
    fail("OUTPUT_FOLDER_UNAVAILABLE", 4);
  return { readOnly: true, folderVerified: true, canAddChildren: true };
}

// Metadata integrity only. Media rights and job approval are separate gates.
export function validateEvidence(expected: {
  folder: string;
  fileId: string;
  bytes: number;
  sha256: string;
}) {
  const { folder, fileId, bytes, sha256 } = expected;
  requireFolder(folder);
  if (
    !/^[A-Za-z0-9_-]+$/.test(fileId) ||
    fileId === "root" ||
    fileId === folder ||
    !Number.isSafeInteger(bytes) ||
    bytes <= 0 ||
    !/^[a-f0-9]{64}$/.test(sha256)
  )
    fail("INVALID_OUTPUT_EVIDENCE", 2);
}

export async function checkStoredVideo(
  expected: Parameters<typeof validateEvidence>[0],
  get: ReadFile,
) {
  validateEvidence(expected);
  const { folder, fileId, bytes, sha256 } = expected;
  const { data } = await get({
    fileId,
    fields: "id,parents,trashed,mimeType,size,sha256Checksum",
    supportsAllDrives: true,
  });
  if (
    data.id !== fileId ||
    data.trashed !== false ||
    data.parents?.length !== 1 ||
    data.parents[0] !== folder ||
    data.mimeType !== "video/mp4" ||
    data.size !== String(bytes) ||
    data.sha256Checksum !== sha256
  )
    fail("OUTPUT_VERIFICATION_FAILED", 4);
  return {
    verified: true,
    url: `https://drive.google.com/file/d/${fileId}/view`,
  };
}
