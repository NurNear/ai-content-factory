import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { cli } from "../src/cli.js";
import { parseJob, type Job } from "../src/domain.js";
import type { DeliveryGateway } from "../src/google/deliver.js";
import { localLedger } from "../src/local-ledger.js";
import { deliverStoryJob } from "../src/story/delivery-service.js";
import {
  computeJobFingerprint,
  computeManifestFingerprint,
  parseStoryManifest,
  sha256Hex,
  type StoryManifest,
} from "../src/story/manifest.js";
import {
  manifestFilePath,
  renderReceiptPath,
} from "../src/story/production.js";

const STAMP = "2026-12-21T16:00:00+07:00";
const FOLDER_ID = "1XgYSUDGsTwiqHwnDEIiAxEu_X-ANVtFO";
const FILE_ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz";

function makeJob(
  jobId = "CT-401",
  status: Job["Status"] = "PENDING",
  outputUrl = "",
): Job {
  return parseJob({
    Job_ID: jobId,
    Created_At: STAMP,
    Category: "นิทานสอนใจ",
    Topic: "โคมไฟกลางป่าดาว",
    Hook: "เคยไหมในคืนเงียบสงบ",
    Script: "เคยไหมในคืนเงียบสงบ ดวงดาวส่องแสงอ่อนโยน",
    Scenes_JSON: JSON.stringify([
      {
        id: 1,
        duration: 45,
        voice: "เคยไหมในคืนเงียบสงบ ดวงดาวส่องแสงอ่อนโยน",
        visualQuery: "quiet starry forest lantern path",
      },
    ]),
    Duration: 45,
    Caption: "นิทานก่อนนอน",
    Hashtags: "#นิทานก่อนนอน",
    Sources: "original",
    Status: status,
    Progress: status === "COMPLETED" ? 100 : 0,
    Output_URL: outputUrl,
    Error_Message: "",
    Updated_At: STAMP,
    Retry_Count: 0,
  });
}

async function setupWorkspace(options: {
  job?: Job;
  preset?: "STORY_BEDTIME" | "STORY_SHORT";
  variantId?: string;
  parentJobId?: string;
  rightsVerified?: boolean;
}) {
  const root = await mkdtemp(join(tmpdir(), "acf-step15-"));
  const storiesRoot = join(root, "stories");
  const outputsRoot = join(root, "outputs");
  const ledgerRoot = join(root, "ledger");
  const job = options.job ?? makeJob();
  const preset = options.preset ?? "STORY_BEDTIME";
  const variantId = options.variantId ?? "master";
  const jobDir = join(storiesRoot, job.Job_ID);
  const outDir = join(outputsRoot, job.Job_ID);
  await mkdir(join(jobDir, "manual/images"), { recursive: true });
  await mkdir(join(jobDir, "manual/audio"), { recursive: true });
  await mkdir(outDir, { recursive: true });

  const imgBytes = Buffer.from("fake-image-bytes");
  const audBytes = Buffer.from("fake-audio-bytes");
  const mp4Bytes = Buffer.from("verified-mp4-binary-payload");
  await writeFile(join(jobDir, "manual/images/scene-1.png"), imgBytes);
  await writeFile(join(jobDir, "manual/audio/scene-1.wav"), audBytes);
  const mp4Path = join(
    outDir,
    `${job.Job_ID}-${variantId}-${preset.toLowerCase()}.mp4`,
  );
  await writeFile(mp4Path, mp4Bytes);

  const rightsStatus =
    options.rightsVerified === false ? "PENDING_REVIEW" : "VERIFIED";
  const humanReviewed = options.rightsVerified !== false;

  const manifest: StoryManifest = parseStoryManifest({
    schemaVersion: "2.0",
    jobId: job.Job_ID,
    variantId,
    preset,
    parentJobId: options.parentJobId,
    sourceFingerprint: computeJobFingerprint(job),
    sourceExcerpt:
      preset === "STORY_SHORT" && options.parentJobId
        ? { sourceSceneIds: [1] }
        : undefined,
    title: job.Topic,
    artStyle: "watercolor",
    characters: [],
    scenes: [
      {
        id: 1,
        voice: job.Scenes_JSON[0].voice,
        plannedDuration: 45,
        imagePrompt: "lantern path",
        characterIds: [],
        assetReference: "img-1",
        motion: "SLOW_ZOOM_IN",
        transition: "CROSSFADE",
      },
    ],
    plannedDuration: 45,
    audio: {
      source: "MANUAL_TOVA_WAV",
      mode: "PER_SCENE_WAV",
      plannedDurationSeconds: 45,
      timingStatus: "MEASURED",
      narrationTrimAllowed: false,
    },
    music: {
      mood: "WARM",
      style: "soft piano",
      licenseStatus: rightsStatus,
    },
    sfx: [],
    assetProvenance: [
      {
        assetId: "img-1",
        kind: "image",
        source: "manual",
        license: "original",
        rightsStatus,
        sha256: sha256Hex(imgBytes),
        relativePath: "manual/images/scene-1.png",
        humanReviewed,
      },
      {
        assetId: "audio-scene-1",
        kind: "audio",
        source: "manual",
        license: "original",
        rightsStatus,
        sha256: sha256Hex(audBytes),
        relativePath: "manual/audio/scene-1.wav",
        humanReviewed,
      },
    ],
  });

  await writeFile(
    manifestFilePath(storiesRoot, job.Job_ID, variantId),
    JSON.stringify(manifest, null, 2),
  );
  const mp4Sha = sha256Hex(mp4Bytes);
  await writeFile(
    renderReceiptPath(storiesRoot, job.Job_ID, variantId, "render"),
    JSON.stringify({
      jobId: job.Job_ID,
      variantId,
      preset,
      mode: "render",
      manifestFingerprint: computeManifestFingerprint(manifest),
      file: mp4Path,
      bytes: mp4Bytes.length,
      sha256: mp4Sha,
      width: preset === "STORY_BEDTIME" ? 1920 : 1080,
      height: preset === "STORY_BEDTIME" ? 1080 : 1920,
      frames: 1350,
      fps: 30,
      seconds: 45,
      audioSeconds: 45,
      peakDb: -12,
      createdAt: STAMP,
    }),
  );

  const verifyLocalMp4 = vi.fn(async () => ({
    readOnly: true as const,
    verified: true as const,
    mode: "render" as const,
    jobId: job.Job_ID,
    variantId,
    preset,
    file: mp4Path,
    bytes: mp4Bytes.length,
    sha256: mp4Sha,
    width: preset === "STORY_BEDTIME" ? 1920 : 1080,
    height: preset === "STORY_BEDTIME" ? 1080 : 1920,
    frames: 1350,
    fps: 30,
    video: "h264",
    audio: "aac",
    seconds: 45,
    audioSeconds: 45,
    peakDb: -12,
    decoded: true as const,
    receiptMatched: true,
    deliveryBlockedReasons:
      options.rightsVerified === false ? ["UNVERIFIED_ASSET_RIGHTS:img-1"] : [],
  }));

  const state = {
    job,
    matchingLogs: 0,
    uploaded: new Map<
      string,
      {
        id: string;
        parents: string[];
        trashed: boolean;
        mimeType: string;
        size: string;
        sha256Checksum: string;
      }
    >(),
  };

  const gateway: DeliveryGateway = {
    preflight: vi.fn(async () => ({
      destinationFolder: FOLDER_ID,
      testData: false as boolean | null,
      settingsFolder: "matched" as const,
      logsVerified: true as const,
      folderVerified: true as const,
      canAddChildren: true as const,
      privateFolderVerified: true as const,
    })),
    readSnapshot: vi.fn(async () => ({
      rowIndex: 4,
      job: state.job,
      matchingLogs: state.matchingLogs,
    })),
    listRemoteMatches: vi.fn(async () =>
      Array.from(state.uploaded.values()).map((f) => ({
        id: f.id,
        name: "existing.mp4",
        sha256Checksum: f.sha256Checksum,
      })),
    ),
    generateFileId: vi.fn(async () => FILE_ID),
    uploadMp4: vi.fn(async (input) => {
      state.uploaded.set(input.fileId, {
        id: input.fileId,
        parents: [input.folder],
        trashed: false,
        mimeType: "video/mp4",
        size: String(mp4Bytes.length),
        sha256Checksum: mp4Sha,
      });
      return { id: input.fileId };
    }),
    getRemoteFile: vi.fn(async ({ fileId }) => {
      const f = state.uploaded.get(fileId);
      if (!f) throw new Error("NOT_FOUND");
      return { data: f };
    }),
    commitReceipt: vi.fn(async (input) => {
      state.job = { ...state.job, ...input.fields };
      state.matchingLogs = 1;
    }),
  };

  return {
    root,
    storiesRoot,
    outputsRoot,
    ledger: localLedger(ledgerRoot),
    gateway,
    state,
    verifyLocalMp4,
    job,
    mp4Bytes,
    mp4Sha,
  };
}

it("delivers one approved local MP4 end-to-end with reservation, Drive verify, atomic receipt, and readback", async () => {
  const ws = await setupWorkspace({ rightsVerified: true });
  try {
    // 1. Default dry-run: zero uploads, zero Sheets commits
    const dry = await deliverStoryJob({
      jobId: ws.job.Job_ID,
      storiesRoot: ws.storiesRoot,
      outputsRoot: ws.outputsRoot,
      ledger: ws.ledger,
      gateway: ws.gateway,
      verifyLocalMp4: ws.verifyLocalMp4,
      now: new Date("2026-12-21T09:00:00Z"),
    });
    expect(dry).toMatchObject({
      readOnly: true,
      delivered: false,
      action: "dry_run",
      blockers: [],
      lockScope: "SINGLE_MACHINE_LOCAL_LEDGER_ONLY",
    });
    expect(ws.gateway.uploadMp4).not.toHaveBeenCalled();
    expect(ws.gateway.commitReceipt).not.toHaveBeenCalled();

    // 2. Execute with explicit delivery approval
    const res = await deliverStoryJob({
      jobId: ws.job.Job_ID,
      execute: true,
      approveDelivery: true,
      storiesRoot: ws.storiesRoot,
      outputsRoot: ws.outputsRoot,
      ledger: ws.ledger,
      gateway: ws.gateway,
      verifyLocalMp4: ws.verifyLocalMp4,
      now: new Date("2026-12-21T09:00:00Z"),
    });
    expect(res).toMatchObject({
      readOnly: false,
      delivered: true,
      action: "delivered",
      fileId: FILE_ID,
      url: `https://drive.google.com/file/d/${FILE_ID}/view`,
      readbackVerified: true,
    });
    expect(ws.gateway.uploadMp4).toHaveBeenCalledTimes(1);
    expect(ws.gateway.commitReceipt).toHaveBeenCalledTimes(1);

    // 3. Reconcile confirms alreadyRecorded with zero re-uploads
    const check = await deliverStoryJob({
      jobId: ws.job.Job_ID,
      reconcile: true,
      storiesRoot: ws.storiesRoot,
      outputsRoot: ws.outputsRoot,
      ledger: ws.ledger,
      gateway: ws.gateway,
      verifyLocalMp4: ws.verifyLocalMp4,
    });
    expect(check).toMatchObject({
      readOnly: true,
      delivered: true,
      action: "alreadyRecorded",
    });
    expect(ws.gateway.uploadMp4).toHaveBeenCalledTimes(1);
  } finally {
    await rm(ws.root, { recursive: true, force: true });
  }
});

it("recovers a simulated crash after Drive upload without uploading twice via --reconcile", async () => {
  const ws = await setupWorkspace({ rightsVerified: true });
  try {
    // Reserve & upload directly to simulate crash right before Sheets batchUpdate
    await ws.ledger.insertIfAbsent({
      jobId: ws.job.Job_ID,
      folder: FOLDER_ID,
      fileId: FILE_ID,
      bytes: ws.mp4Bytes.length,
      sha256: ws.mp4Sha,
    });
    ws.state.uploaded.set(FILE_ID, {
      id: FILE_ID,
      parents: [FOLDER_ID],
      trashed: false,
      mimeType: "video/mp4",
      size: String(ws.mp4Bytes.length),
      sha256Checksum: ws.mp4Sha,
    });

    const preview = await deliverStoryJob({
      jobId: ws.job.Job_ID,
      reconcile: true,
      storiesRoot: ws.storiesRoot,
      outputsRoot: ws.outputsRoot,
      ledger: ws.ledger,
      gateway: ws.gateway,
      verifyLocalMp4: ws.verifyLocalMp4,
      now: new Date("2026-12-21T09:05:00Z"),
    });
    expect(preview).toMatchObject({
      readOnly: true,
      delivered: false,
      action: "reconcile_preview",
      fileId: FILE_ID,
    });
    expect(ws.gateway.uploadMp4).not.toHaveBeenCalled();

    const recovered = await deliverStoryJob({
      jobId: ws.job.Job_ID,
      reconcile: true,
      execute: true,
      approveDelivery: true,
      storiesRoot: ws.storiesRoot,
      outputsRoot: ws.outputsRoot,
      ledger: ws.ledger,
      gateway: ws.gateway,
      verifyLocalMp4: ws.verifyLocalMp4,
      now: new Date("2026-12-21T09:05:00Z"),
    });
    expect(recovered).toMatchObject({
      readOnly: false,
      delivered: true,
      action: "reconciled",
      readbackVerified: true,
    });
    expect(ws.gateway.uploadMp4).not.toHaveBeenCalled();
    expect(ws.gateway.commitReceipt).toHaveBeenCalledTimes(1);
  } finally {
    await rm(ws.root, { recursive: true, force: true });
  }
});

it("blocks unsafe deliveries (approval missing, test_data, rights, short same ID, checksum mismatch, duplicate)", async () => {
  const ws = await setupWorkspace({ rightsVerified: false });
  try {
    // Missing explicit approval
    await expect(
      deliverStoryJob({
        jobId: ws.job.Job_ID,
        execute: true,
        storiesRoot: ws.storiesRoot,
        outputsRoot: ws.outputsRoot,
        ledger: ws.ledger,
        gateway: ws.gateway,
        verifyLocalMp4: ws.verifyLocalMp4,
      }),
    ).rejects.toThrow("DELIVERY_APPROVAL_REQUIRED");

    // Unverified rights
    await expect(
      deliverStoryJob({
        jobId: ws.job.Job_ID,
        execute: true,
        approveDelivery: true,
        storiesRoot: ws.storiesRoot,
        outputsRoot: ws.outputsRoot,
        ledger: ws.ledger,
        gateway: ws.gateway,
        verifyLocalMp4: ws.verifyLocalMp4,
      }),
    ).rejects.toThrow("DELIVERY_RIGHTS_BLOCKED");
  } finally {
    await rm(ws.root, { recursive: true, force: true });
  }

  // test_data=true
  const wsTest = await setupWorkspace({ rightsVerified: true });
  try {
    vi.mocked(wsTest.gateway.preflight).mockResolvedValueOnce({
      destinationFolder: FOLDER_ID,
      testData: true,
      settingsFolder: "matched",
      logsVerified: true,
      folderVerified: true,
      canAddChildren: true,
      privateFolderVerified: true,
    });
    await expect(
      deliverStoryJob({
        jobId: wsTest.job.Job_ID,
        execute: true,
        approveDelivery: true,
        storiesRoot: wsTest.storiesRoot,
        outputsRoot: wsTest.outputsRoot,
        ledger: wsTest.ledger,
        gateway: wsTest.gateway,
        verifyLocalMp4: wsTest.verifyLocalMp4,
      }),
    ).rejects.toThrow("TEST_DATA");
  } finally {
    await rm(wsTest.root, { recursive: true, force: true });
  }

  // STORY_SHORT sharing parentJobId === jobId
  const wsShort = await setupWorkspace({
    preset: "STORY_SHORT",
    variantId: "short-01",
    parentJobId: "CT-401",
    rightsVerified: true,
  });
  try {
    await expect(
      deliverStoryJob({
        jobId: wsShort.job.Job_ID,
        variantId: "short-01",
        execute: true,
        approveDelivery: true,
        storiesRoot: wsShort.storiesRoot,
        outputsRoot: wsShort.outputsRoot,
        ledger: wsShort.ledger,
        gateway: wsShort.gateway,
        verifyLocalMp4: wsShort.verifyLocalMp4,
      }),
    ).rejects.toThrow("SHORT_REQUIRES_SEPARATE_JOB_ID");
  } finally {
    await rm(wsShort.root, { recursive: true, force: true });
  }

  // Remote checksum mismatch -> ZERO Sheets commit!
  const wsBadHash = await setupWorkspace({ rightsVerified: true });
  try {
    vi.mocked(wsBadHash.gateway.getRemoteFile).mockResolvedValueOnce({
      data: {
        id: FILE_ID,
        parents: [FOLDER_ID],
        trashed: false,
        mimeType: "video/mp4",
        size: String(wsBadHash.mp4Bytes.length),
        sha256Checksum: "f".repeat(64),
      },
    });
    await expect(
      deliverStoryJob({
        jobId: wsBadHash.job.Job_ID,
        execute: true,
        approveDelivery: true,
        storiesRoot: wsBadHash.storiesRoot,
        outputsRoot: wsBadHash.outputsRoot,
        ledger: wsBadHash.ledger,
        gateway: wsBadHash.gateway,
        verifyLocalMp4: wsBadHash.verifyLocalMp4,
      }),
    ).rejects.toThrow("OUTPUT_VERIFICATION_FAILED");
    expect(wsBadHash.gateway.commitReceipt).not.toHaveBeenCalled();
  } finally {
    await rm(wsBadHash.root, { recursive: true, force: true });
  }

  // COMPLETED job (e.g. CT-004 protection)
  const wsDone = await setupWorkspace({
    job: makeJob(
      "CT-004",
      "COMPLETED",
      "https://drive.google.com/file/d/x/view",
    ),
    rightsVerified: true,
  });
  try {
    await expect(
      deliverStoryJob({
        jobId: "CT-004",
        execute: true,
        approveDelivery: true,
        storiesRoot: wsDone.storiesRoot,
        outputsRoot: wsDone.outputsRoot,
        ledger: wsDone.ledger,
        gateway: wsDone.gateway,
        verifyLocalMp4: wsDone.verifyLocalMp4,
      }),
    ).rejects.toThrow("NOT_ELIGIBLE");
  } finally {
    await rm(wsDone.root, { recursive: true, force: true });
  }
});

it("validates story:deliver CLI guards before dispatch and keeps jobs:render at exit 7", async () => {
  const dispatch = vi.fn(async () => ({}));
  const sink = vi.fn();
  expect(await cli(["story:deliver", "bad"], dispatch, sink, sink)).toBe(2);
  expect(
    await cli(
      ["story:deliver", "CT-401", "--dry-run", "--execute"],
      dispatch,
      sink,
      sink,
    ),
  ).toBe(2);
  expect(
    await cli(["story:deliver", "CT-401", "--execute"], dispatch, sink, sink),
  ).toBe(4);
  expect(await cli(["jobs:render", "CT-401"], dispatch, sink, sink)).toBe(7);
  expect(dispatch).not.toHaveBeenCalled();

  expect(
    await cli(
      [
        "story:deliver",
        "CT-401",
        "--variant",
        "master",
        "--reconcile",
        "--execute",
        "--approve-delivery",
      ],
      dispatch,
      sink,
      sink,
    ),
  ).toBe(0);
  expect(dispatch).toHaveBeenCalledExactlyOnceWith(
    "story:deliver",
    "CT-401",
    undefined,
    expect.objectContaining({
      variantId: "master",
      reconcile: true,
      execute: true,
      approveDelivery: true,
    }),
  );
});
