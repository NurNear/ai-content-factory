import { it, expect } from "vitest";
import { mkdtemp, rm, writeFile, symlink, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { localLedger } from "../src/local-ledger.js";
import { reserveDelivery } from "../src/delivery.js";
const row = {
  jobId: "CT-001",
  fileId: "first",
  folder: "dest",
  bytes: 123,
  sha256: "a".repeat(64),
};
async function sandbox(run: (root: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "acf-test-"));
  try {
    await run(join(dir, "ledger"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
it("allows one concurrent claimant and preserves the winner across reopen", () =>
  sandbox(async (root) => {
    const claims = [row, { ...row, fileId: "second" }];
    const results = await Promise.allSettled(
      claims.map((c) => reserveDelivery(localLedger(root), c)),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")?.reason.message).toBe(
      "DELIVERY_ALREADY_RESERVED",
    );
    expect(await localLedger(root).find(row.jobId)).toEqual(
      claims[results.findIndex((r) => r.status === "fulfilled")],
    );
    expect(await readdir(root)).toEqual(["CT-001.json"]);
    await expect(reserveDelivery(localLedger(root), row)).rejects.toThrow(
      "DELIVERY_ALREADY_RESERVED",
    );
  }));
it("does not create a directory on lookup or accept traversal", () =>
  sandbox(async (root) => {
    const ledger = localLedger(root);
    expect(await ledger.find(row.jobId)).toBeUndefined();
    await expect(ledger.find("../CT-001")).rejects.toThrow(
      "INVALID_DELIVERY_JOB",
    );
    await expect(readdir(root)).rejects.toMatchObject({ code: "ENOENT" });
  }));
it("fails closed on damaged records and never replaces them", () =>
  sandbox(async (root) => {
    const ledger = localLedger(root);
    await reserveDelivery(ledger, row);
    await writeFile(join(root, "CT-001.json"), "{");
    await expect(ledger.find(row.jobId)).rejects.toThrow();
    expect(await ledger.insertIfAbsent(row)).toBe(false);
  }));
it("rejects redirected storage", () =>
  sandbox(async (root) => {
    await symlink(tmpdir(), root);
    await expect(reserveDelivery(localLedger(root), row)).rejects.toThrow(
      "UNSAFE_DELIVERY_DIRECTORY",
    );
  }));
