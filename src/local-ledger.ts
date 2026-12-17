import { randomUUID } from "node:crypto";
import { link, lstat, mkdir, open, unlink } from "node:fs/promises";
import { constants } from "node:fs";
import { resolve, join } from "node:path";
import { z } from "zod";
import { id } from "./domain.js";
import type { DeliveryLedger } from "./delivery.js";
import { validateEvidence } from "./google/destination.js";
import { fail } from "./errors.js";

const record = z.strictObject({
  jobId: id,
  folder: z.string(),
  fileId: z.string(),
  bytes: z.number(),
  sha256: z.string(),
});
function code(e: unknown) {
  return (e as NodeJS.ErrnoException)?.code;
}
export function localLedger(
  root = resolve(".delivery-private"),
): DeliveryLedger {
  async function directory() {
    const stat = await lstat(root);
    if (
      !stat.isDirectory() ||
      (stat.mode & 0o077) !== 0 ||
      stat.uid !== process.getuid?.()
    )
      fail("UNSAFE_DELIVERY_DIRECTORY", 4);
  }
  function path(job: string) {
    if (!id.safeParse(job).success) fail("INVALID_DELIVERY_JOB", 2);
    return join(root, job + ".json");
  }
  return {
    async insertIfAbsent(claim) {
      const row = record.parse(claim);
      validateEvidence(row);
      const dest = path(row.jobId);
      try {
        await mkdir(root, { mode: 0o700 });
      } catch (e) {
        if (code(e) !== "EEXIST") throw e;
      }
      await directory();
      const temp = join(root, randomUUID() + ".tmp");
      const file = await open(temp, "wx", 0o600);
      try {
        try {
          await file.writeFile(JSON.stringify(row));
          await file.sync();
        } finally {
          await file.close();
        }
        // Publish only a complete record. link never replaces another process's claim.
        try {
          await link(temp, dest);
        } catch (e) {
          if (code(e) === "EEXIST") return false;
          throw e;
        }
        return true;
      } finally {
        await unlink(temp);
      }
    },
    async find(job) {
      const dest = path(job);
      try {
        await directory();
      } catch (e) {
        if (code(e) === "ENOENT") return undefined;
        throw e;
      }
      const file = await open(
        dest,
        constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
      ).catch((e) => {
        if (code(e) === "ENOENT") return undefined;
        throw e;
      });
      if (!file) return undefined;
      try {
        const stat = await file.stat();
        if (
          !stat.isFile() ||
          stat.size > 16384 ||
          (stat.mode & 0o077) !== 0 ||
          stat.uid !== process.getuid?.()
        )
          fail("INVALID_DELIVERY_RECORD", 4);
        const row = record.parse(JSON.parse(await file.readFile("utf8")));
        if (row.jobId !== job) fail("DELIVERY_CONFLICT", 4);
        validateEvidence(row);
        return row;
      } finally {
        await file.close();
      }
    },
  };
}
