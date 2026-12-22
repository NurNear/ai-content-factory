import { lstat, readFile } from "node:fs/promises";
import { basename } from "node:path";
import { isDeepStrictEqual } from "node:util";
import {
  inspectDelivery,
  reserveDelivery,
  type DeliveryLedger,
} from "../delivery.js";
import { fail } from "../errors.js";
import type { DeliveryGateway } from "../google/deliver.js";
import { previewReceipt } from "../receipt.js";
import { parseStoryManifest } from "./manifest.js";
import {
  manifestFilePath,
  validateLocalStory,
  verifyLocalStoryOutput,
} from "./production.js";

export interface DeliverStoryOptions {
  readonly jobId: string;
  readonly variantId?: string;
  readonly execute?: boolean;
  readonly approveDelivery?: boolean;
  readonly reconcile?: boolean;
  readonly storiesRoot?: string;
  readonly outputsRoot?: string;
  readonly ledger: DeliveryLedger;
  readonly gateway: DeliveryGateway;
  readonly verifyLocalMp4?: typeof verifyLocalStoryOutput;
  readonly now?: Date;
}

async function readManifestSafe(
  storiesRoot: string,
  jobId: string,
  variantId: string,
) {
  const path = manifestFilePath(storiesRoot, jobId, variantId);
  const info = await lstat(path).catch(() => fail("MANIFEST_NOT_FOUND", 3));
  if (!info.isFile()) fail("UNSAFE_ASSET_PATH", 4);
  return parseStoryManifest(JSON.parse(await readFile(path, "utf8")));
}

export async function deliverStoryJob(options: DeliverStoryOptions) {
  const variantId = options.variantId ?? "master";
  const storiesRoot = options.storiesRoot ?? ".stories-private";
  const outputsRoot = options.outputsRoot ?? "outputs";
  const verifyMp4 = options.verifyLocalMp4 ?? verifyLocalStoryOutput;
  const now = options.now ?? new Date();

  if (options.execute && !options.approveDelivery) {
    fail("DELIVERY_APPROVAL_REQUIRED", 4);
  }

  const pf = await options.gateway.preflight();
  const existingClaim = await options.ledger.find(options.jobId);
  const snapshot = await options.gateway.readSnapshot(
    options.jobId,
    existingClaim?.fileId,
  );
  const manifest = await readManifestSafe(
    storiesRoot,
    options.jobId,
    variantId,
  );
  const verified = await verifyMp4({
    jobId: options.jobId,
    variantId,
    mode: "render",
    storiesRoot,
    outputsRoot,
  });

  const shortSharesJobId =
    manifest.preset === "STORY_SHORT" && manifest.parentJobId === options.jobId;

  const commonBlockers: string[] = [];
  if (pf.testData === true) commonBlockers.push("TEST_DATA");
  else if (pf.testData === null) commonBlockers.push("TEST_MODE_UNKNOWN");
  if (shortSharesJobId) commonBlockers.push("SHORT_REQUIRES_SEPARATE_JOB_ID");
  if (!verified.receiptMatched) {
    commonBlockers.push("MISSING_LOCAL_RENDER_RECEIPT");
  }
  if (verified.deliveryBlockedReasons.length > 0) {
    commonBlockers.push("DELIVERY_RIGHTS_BLOCKED");
  }

  // Manual reconciliation recovery mode: NEVER uploads a second file.
  if (options.reconcile) {
    if (!existingClaim) fail("NO_DELIVERY_RESERVATION", 4);
    const evidence = {
      folder: pf.destinationFolder,
      bytes: verified.bytes,
      sha256: verified.sha256,
    };
    const remote = await inspectDelivery(
      options.ledger,
      options.jobId,
      evidence,
      options.gateway.getRemoteFile,
    );
    if (
      snapshot.job.Status === "COMPLETED" &&
      snapshot.job.Progress === 100 &&
      snapshot.job.Output_URL === remote.url &&
      snapshot.matchingLogs === 1
    ) {
      return {
        readOnly: true as const,
        delivered: true as const,
        action: "alreadyRecorded" as const,
        jobId: options.jobId,
        variantId,
        preset: verified.preset,
        fileId: remote.fileId,
        url: remote.url,
        bytes: verified.bytes,
        sha256: verified.sha256,
      };
    }

    const receipt = await previewReceipt(
      options.ledger,
      snapshot.job,
      evidence,
      options.gateway.getRemoteFile,
      async () =>
        options.gateway.readSnapshot(options.jobId, existingClaim.fileId),
      now,
    );
    if (receipt.action === "alreadyRecorded") {
      return {
        readOnly: true as const,
        delivered: true as const,
        action: "alreadyRecorded" as const,
        jobId: options.jobId,
        variantId,
        preset: verified.preset,
        fileId: remote.fileId,
        url: remote.url,
        bytes: verified.bytes,
        sha256: verified.sha256,
      };
    }

    if (!options.execute) {
      return {
        readOnly: true as const,
        delivered: false as const,
        action: "reconcile_preview" as const,
        jobId: options.jobId,
        variantId,
        preset: verified.preset,
        fileId: remote.fileId,
        url: remote.url,
        blockers: commonBlockers,
        receiptPlan: receipt,
      };
    }
    if (commonBlockers.length > 0) fail(commonBlockers[0], 4);
    await options.gateway.commitReceipt({
      rowIndex: snapshot.rowIndex,
      fields: { ...receipt.fields, Progress: 100 },
      log: receipt.log,
    });
    const readback = await previewReceipt(
      options.ledger,
      snapshot.job,
      evidence,
      options.gateway.getRemoteFile,
      async () =>
        options.gateway.readSnapshot(options.jobId, existingClaim.fileId),
      now,
    );
    if (readback.action !== "alreadyRecorded") {
      fail("READBACK_VERIFICATION_FAILED", 4);
    }
    return {
      readOnly: false as const,
      delivered: true as const,
      action: "reconciled" as const,
      jobId: options.jobId,
      variantId,
      preset: verified.preset,
      fileId: remote.fileId,
      url: remote.url,
      bytes: verified.bytes,
      sha256: verified.sha256,
      readbackVerified: true as const,
    };
  }

  // Standard delivery flow.
  const blockers = [...commonBlockers];
  if (
    snapshot.job.Status !== "PENDING" ||
    snapshot.job.Output_URL !== "" ||
    snapshot.job.Error_Message !== ""
  ) {
    blockers.push("NOT_ELIGIBLE");
  }
  if (existingClaim !== undefined) {
    blockers.push("DELIVERY_ALREADY_RESERVED");
  }
  if (snapshot.matchingLogs > 0) {
    blockers.push("DELIVERY_LOG_EXISTS");
  }
  if (snapshot.job.Status === "PENDING") {
    await validateLocalStory({
      job: snapshot.job,
      variantId,
      storiesRoot,
      outputsRoot,
    });
  }

  const remoteMatches = await options.gateway.listRemoteMatches(
    pf.destinationFolder,
    options.jobId,
    verified.sha256,
  );
  if (remoteMatches.length > 0) {
    blockers.push("DELIVERY_DUPLICATE_REMOTE");
  }

  if (!options.execute) {
    return {
      readOnly: true as const,
      delivered: false as const,
      action: "dry_run" as const,
      jobId: options.jobId,
      variantId,
      preset: verified.preset,
      file: verified.file,
      bytes: verified.bytes,
      sha256: verified.sha256,
      destinationFolder: pf.destinationFolder,
      testData: pf.testData,
      ledgerReserved: existingClaim !== undefined,
      remoteMatches: remoteMatches.length,
      blockers,
      deliveryBlockedReasons: verified.deliveryBlockedReasons,
      lockScope: "SINGLE_MACHINE_LOCAL_LEDGER_ONLY" as const,
    };
  }

  if (blockers.length > 0) {
    fail(blockers[0], 4);
  }

  const fileId = await options.gateway.generateFileId();
  await reserveDelivery(options.ledger, {
    jobId: options.jobId,
    folder: pf.destinationFolder,
    fileId,
    bytes: verified.bytes,
    sha256: verified.sha256,
  });

  // Re-read after local reservation to detect concurrent sheet edits before upload.
  const rereadAfterReserve = await options.gateway.readSnapshot(
    options.jobId,
    fileId,
  );
  if (
    rereadAfterReserve.matchingLogs !== 0 ||
    !isDeepStrictEqual(rereadAfterReserve.job, snapshot.job)
  ) {
    fail("RECEIPT_CONFLICT", 4);
  }

  await options.gateway.uploadMp4({
    fileId,
    name: basename(verified.file),
    folder: pf.destinationFolder,
    filePath: verified.file,
    appProperties: {
      jobId: options.jobId,
      variantId,
      preset: verified.preset,
      sha256: verified.sha256,
    },
  });

  const evidence = {
    folder: pf.destinationFolder,
    bytes: verified.bytes,
    sha256: verified.sha256,
  };
  const receipt = await previewReceipt(
    options.ledger,
    snapshot.job,
    evidence,
    options.gateway.getRemoteFile,
    async () => options.gateway.readSnapshot(options.jobId, fileId),
    now,
  );
  if (receipt.action !== "preview") {
    fail("RECEIPT_CONFLICT", 4);
  }

  await options.gateway.commitReceipt({
    rowIndex: snapshot.rowIndex,
    fields: { ...receipt.fields, Progress: 100 },
    log: receipt.log,
  });

  const readback = await previewReceipt(
    options.ledger,
    snapshot.job,
    evidence,
    options.gateway.getRemoteFile,
    async () => options.gateway.readSnapshot(options.jobId, fileId),
    now,
  );
  if (readback.action !== "alreadyRecorded") {
    fail("READBACK_VERIFICATION_FAILED", 4);
  }

  return {
    readOnly: false as const,
    delivered: true as const,
    action: "delivered" as const,
    jobId: options.jobId,
    variantId,
    preset: verified.preset,
    fileId,
    url: receipt.fields.Output_URL,
    bytes: verified.bytes,
    sha256: verified.sha256,
    readbackVerified: true as const,
    lockScope: "SINGLE_MACHINE_LOCAL_LEDGER_ONLY" as const,
  };
}
