import { isDeepStrictEqual } from "node:util";
import { job, type Job } from "./domain.js";
import { inspectDelivery, type DeliveryLedger } from "./delivery.js";
import { fail } from "./errors.js";

type Snapshot = { job: Job; matchingLogs: number };
// Internal preview only. No writable adapter or production command.
export async function previewReceipt(
  ledger: DeliveryLedger,
  approved: Job,
  evidence: Parameters<typeof inspectDelivery>[2],
  get: Parameters<typeof inspectDelivery>[3],
  reread: () => Promise<Snapshot>,
  now: Date,
) {
  const original = job.parse(approved);
  if (
    original.Status !== "PENDING" ||
    original.Output_URL !== "" ||
    original.Error_Message !== ""
  )
    fail("NOT_ELIGIBLE", 4);
  const verified = await inspectDelivery(
    ledger,
    original.Job_ID,
    evidence,
    get,
  );
  const snapshot = await reread();
  const current = job.parse(snapshot.job);
  const result = {
    Output_URL: verified.url,
    Status: "COMPLETED" as const,
    Progress: 100,
  };
  const already = { ...original, ...result, Updated_At: current.Updated_At };
  if (snapshot.matchingLogs === 1 && isDeepStrictEqual(current, already))
    return { dryRun: true, action: "alreadyRecorded" } as const;
  if (snapshot.matchingLogs !== 0 || !isDeepStrictEqual(current, original))
    fail("RECEIPT_CONFLICT", 4);
  const time = new Date(now.getTime() + 7 * 3600000)
    .toISOString()
    .replace("Z", "+07:00");
  const fileId = verified.fileId;
  return {
    dryRun: true,
    action: "preview",
    jobId: original.Job_ID,
    fields: { ...result, Updated_At: time },
    log: [
      time,
      original.Job_ID,
      "INFO",
      "DELIVERY_VERIFIED",
      "MP4 verified",
      fileId,
    ],
  } as const;
}
