import { createHash } from "node:crypto";
import { readFile, lstat } from "node:fs/promises";
import { resolve } from "node:path";
import { fail } from "../errors.js";
import { cachedNarration } from "../audio/demo.js";
import { kanya } from "../audio/kanya.js";

// Only the reviewed demo file can be selected. Never use metadata as a path.
const rain =
  "assets/commons/180672367-6f70f03610d99c83aaf2853266f2f6026932381d.webm";
const expected =
  "d4688dc3f0396d6c06c79b6a0ecc0df4818982781dd99aae5f827ee9fe56a8ab";
export async function inputs() {
  const video = resolve(rain);
  const stat = await lstat(video).catch(() => fail("DEMO_VIDEO_REQUIRED", 10));
  if (!stat.isFile() || stat.size !== 53821636) fail("INVALID_DEMO_VIDEO", 10);
  const rights = await readFile(video + ".json", "utf8")
    .then((s) => JSON.parse(s))
    .catch(() => fail("DEMO_METADATA_REQUIRED", 10));
  if (
    rights?.license !== "CC0 1.0" ||
    rights?.pageid !== 180672367 ||
    rights?.sha256 !== expected ||
    createHash("sha256")
      .update(await readFile(video))
      .digest("hex") !== expected
  )
    fail("INVALID_DEMO_VIDEO", 10);
  const scenes = await cachedNarration(kanya().cacheId);
  const seconds = scenes.reduce((n, s) => n + s.seconds, 0);
  if (
    scenes.length !== 3 ||
    seconds > 18 ||
    scenes.some((s) => s.seconds < 0.5)
  )
    fail("UNSUPPORTED_DEMO_TIMING", 10);
  return { video, scenes, seconds };
}
