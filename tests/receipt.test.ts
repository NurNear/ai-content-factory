import { it, expect, vi } from "vitest";
import { previewReceipt } from "../src/receipt.js";
import { reserveDelivery, type DeliveryLedger } from "../src/delivery.js";
import { parseJob, queue, columns, type Job } from "../src/domain.js";
import { rows } from "./fixtures.js";
const initial = parseJob(queue(columns, rows)[0].raw);
const now = new Date("2026-12-17T19:01:00Z");
const evidence = { folder: "folder", bytes: 42, sha256: "a".repeat(64) };
const claim = { ...evidence, jobId: initial.Job_ID, fileId: "reserved" };
async function fixture() {
  let saved: typeof claim | undefined;
  const ledger: DeliveryLedger = {
    async insertIfAbsent(c) {
      if (saved) return false;
      saved = c;
      return true;
    },
    async find() {
      return saved;
    },
  };
  const upload = vi.fn(async () => ({
    id: claim.fileId,
    parents: [claim.folder],
    size: "42",
    sha256Checksum: claim.sha256,
    trashed: false,
    mimeType: "video/mp4",
  }));
  await reserveDelivery(ledger, claim);
  const data = await upload();
  const get = vi.fn(async () => ({ data }));
  const sheet = { job: initial, matchingLogs: 0 };
  const read = vi.fn(async () => sheet);
  const preview = (approved: Job = initial) =>
    previewReceipt(ledger, approved, evidence, get, read, now);
  return { data, sheet, upload, get, read, preview };
}
it("previews verified results then reconciles a simulated lost Sheets response without a second upload", async () => {
  const { sheet, preview, upload } = await fixture();
  const first = await preview();
  expect(first.action).toBe("preview");
  if (first.action !== "preview") throw Error();
  expect(first.fields).toEqual({
    Updated_At: "2026-12-18T02:01:00.000+07:00",
    Output_URL: "https://drive.google.com/file/d/reserved/view",
    Status: "COMPLETED",
    Progress: 100,
  });
  expect(first.log).toEqual([
    first.fields.Updated_At,
    initial.Job_ID,
    "INFO",
    "DELIVERY_VERIFIED",
    "MP4 verified",
    "reserved",
  ]);
  sheet.job = { ...initial, ...first.fields };
  sheet.matchingLogs = 1;
  expect(await preview()).toEqual({ action: "alreadyRecorded", dryRun: true });
  expect(upload).toHaveBeenCalledOnce();
});
it("never prepares a receipt on checksum mismatch", async () => {
  const { data, preview, read } = await fixture();
  data.sha256Checksum = "b".repeat(64);
  await expect(preview()).rejects.toThrow("OUTPUT_VERIFICATION_FAILED");
  expect(read).not.toHaveBeenCalled();
});
it.each([
  { Topic: "changed" },
  { Output_URL: "other" },
  { Progress: 80 },
  { Status: "DRAFT" as const },
])("rejects queue drift %j", async (patch) => {
  const { sheet, preview } = await fixture();
  sheet.job = { ...initial, ...patch };
  await expect(preview()).rejects.toThrow("RECEIPT_CONFLICT");
});
it.each([1, 2])("blocks partial or duplicate logs %i", async (matching) => {
  const { sheet, preview } = await fixture();
  sheet.matchingLogs = matching;
  await expect(preview()).rejects.toThrow("RECEIPT_CONFLICT");
});
it("rejects a draft before remote verification", async () => {
  const { get, preview } = await fixture();
  await expect(preview({ ...initial, Status: "DRAFT" })).rejects.toThrow(
    "NOT_ELIGIBLE",
  );
  expect(get).not.toHaveBeenCalled();
});
