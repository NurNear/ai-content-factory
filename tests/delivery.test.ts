import { expect, it, vi } from "vitest";
import {
  inspectDelivery,
  reserveDelivery,
  type DeliveryLedger,
} from "../src/delivery.js";
const expected = { folder: "dest", bytes: 42, sha256: "a".repeat(64) };
const claim = { ...expected, jobId: "CT-001", fileId: "reserved" };
function fakeLedger(): DeliveryLedger {
  const entries = new Map<string, typeof claim>();
  return {
    async insertIfAbsent(row) {
      if (entries.has(row.jobId)) return false;
      entries.set(row.jobId, row);
      return true;
    },
    async find(key) {
      return entries.get(key);
    },
  };
}
it("only one caller wins the simulated atomic insert even for different file IDs", async () => {
  const ledger = fakeLedger();
  const results = await Promise.allSettled([
    reserveDelivery(ledger, claim),
    reserveDelivery(ledger, { ...claim, fileId: "other" }),
  ]);
  expect(results.map((r) => r.status)).toEqual(["fulfilled", "rejected"]);
  expect(await ledger.find(claim.jobId)).toEqual(claim);
});
it("reconciles the reserved file after a lost response without retrying or releasing the claim", async () => {
  const ledger = fakeLedger();
  await reserveDelivery(ledger, claim);
  const get = vi.fn(async () => ({
    data: {
      id: claim.fileId,
      parents: [claim.folder],
      size: "42",
      sha256Checksum: claim.sha256,
      trashed: false,
      mimeType: "video/mp4",
    },
  }));
  get.mockRejectedValueOnce(Error("unknown outcome"));
  await expect(
    inspectDelivery(ledger, claim.jobId, expected, get),
  ).rejects.toThrow();
  expect(get).toHaveBeenCalledOnce();
  await expect(reserveDelivery(ledger, claim)).rejects.toThrow(
    "DELIVERY_ALREADY_RESERVED",
  );
  expect(
    (await inspectDelivery(ledger, claim.jobId, expected, get)).verified,
  ).toBe(true);
  expect(get).toHaveBeenCalledTimes(2);
});
it("blocks missing records and changed output evidence before Drive access", async () => {
  const ledger = fakeLedger(),
    get = vi.fn();
  await expect(
    inspectDelivery(ledger, claim.jobId, expected, get),
  ).rejects.toThrow("DELIVERY_CONFLICT");
  await reserveDelivery(ledger, claim);
  for (const patch of [
    { folder: "other" },
    { bytes: 44 },
    { sha256: "b".repeat(64) },
  ])
    await expect(
      inspectDelivery(ledger, claim.jobId, { ...expected, ...patch }, get),
    ).rejects.toThrow("DELIVERY_CONFLICT");
  expect(get).not.toHaveBeenCalled();
});
