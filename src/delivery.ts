import { id } from "./domain.js";
import { fail } from "./errors.js";
import { checkStoredVideo, validateEvidence } from "./google/destination.js";

type Evidence = Parameters<typeof checkStoredVideo>[0];
type Claim = Readonly<Evidence & { jobId: string }>;
export interface DeliveryLedger {
  // One atomic insert per Job_ID; never overwrite an existing reservation.
  insertIfAbsent(claim: Claim): Promise<boolean>;
  find(jobId: string): Promise<Claim | undefined>;
}
function validate(claim: Claim) {
  if (!id.safeParse(claim.jobId).success) fail("INVALID_DELIVERY_JOB", 2);
  validateEvidence(claim);
}

// Internal contract only. A claim is not approval to upload.
export async function reserveDelivery(ledger: DeliveryLedger, claim: Claim) {
  validate(claim);
  if ((await ledger.insertIfAbsent(Object.freeze({ ...claim }))) !== true)
    fail("DELIVERY_ALREADY_RESERVED", 4);
}

// Explicit reconciliation can inspect an existing object, never create one.
export async function inspectDelivery(
  ledger: DeliveryLedger,
  jobId: string,
  expected: Omit<Evidence, "fileId">,
  get: Parameters<typeof checkStoredVideo>[1],
) {
  if (!id.safeParse(jobId).success) fail("INVALID_DELIVERY_JOB", 2);
  const record = await ledger.find(jobId);
  if (
    !record ||
    record.jobId !== jobId ||
    record.folder !== expected.folder ||
    record.bytes !== expected.bytes ||
    record.sha256 !== expected.sha256
  )
    fail("DELIVERY_CONFLICT", 4);
  return { ...(await checkStoredVideo(record, get)), fileId: record.fileId };
}
