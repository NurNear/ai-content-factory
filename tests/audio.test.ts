import { it, expect, vi, afterEach, beforeEach } from "vitest";
import { mkdtemp, rm, mkdir, writeFile, readdir, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { demo, lines } from "../src/audio/demo.js";
import { kanya } from "../src/audio/kanya.js";
import { cli } from "../src/cli.js";
import { tone } from "./tone.js";
let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "acf-test-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});
function mock() {
  return { cacheId: "mock", synthesize: vi.fn(async () => tone()) };
}
it("caches by line and voice, preserves private permissions", async () => {
  const t = mock();
  const first = await demo(t, dir);
  expect(first.totalSeconds).toBe(1.5);
  expect(t.synthesize.mock.calls).toEqual(lines.map((l) => [l, "th-TH"]));
  const second = await demo(t, dir);
  expect(second.scenes.every((s) => s.cacheHit)).toBe(true);
  expect(t.synthesize).toHaveBeenCalledTimes(3);
  if (process.platform !== "win32")
    expect((await stat(first.scenes[0].file)).mode & 0o777).toBe(0o600);
  await demo({ ...t, cacheId: "different" }, dir);
  expect(t.synthesize).toHaveBeenCalledTimes(6);
});
it("rejects an altered cache entry without resynthesis", async () => {
  const t = mock();
  const first = await demo(t, dir);
  await writeFile(first.scenes[0].file, tone().fill(1, 44));
  await expect(demo(t, dir)).rejects.toThrow("AUDIO_CACHE_CORRUPT");
  expect(t.synthesize).toHaveBeenCalledTimes(3);
});
it("does not cache silent audio or retry", async () => {
  const t = mock();
  t.synthesize.mockResolvedValue(tone().fill(0, 44));
  await expect(demo(t, dir)).rejects.toThrow("INVALID_PCM_WAV");
  expect(t.synthesize).toHaveBeenCalledOnce();
  expect(await readdir(dir)).toEqual([]);
});
it("blocks concurrent use of same directory", async () => {
  await mkdir(join(dir, "demo.lock"));
  const t = mock();
  await expect(demo(t, dir)).rejects.toThrow("AUDIO_LOCK_UNAVAILABLE");
  expect(t.synthesize).not.toHaveBeenCalled();
});
it("does not accept arbitrary narration", async () => {
  await expect(kanya().synthesize("บทอื่น", "th-TH")).rejects.toThrow(
    "PRIVATE_DEMO_ONLY",
  );
  await expect(kanya().synthesize(lines[0], "en-US")).rejects.toThrow(
    "PRIVATE_DEMO_ONLY",
  );
});
it("rejects job IDs and extra options before loading a provider", async () => {
  const dispatch = vi.fn();
  for (const arg of ["CT-004", "--voice", "--dry-run"])
    expect(await cli(["tts:demo", arg], dispatch, vi.fn(), vi.fn())).toBe(2);
  expect(dispatch).not.toHaveBeenCalled();
});
it("marks an overrun without shortening the file", async () => {
  const t = mock();
  const b = Buffer.concat([tone(), Buffer.alloc(240000)]);
  b.writeUInt32LE(b.length - 8, 4);
  b.writeUInt32LE(b.length - 44, 40);
  t.synthesize.mockResolvedValue(b);
  const result = await demo(t, dir);
  expect(result.scenes[2]).toMatchObject({
    seconds: 5.5,
    target: 5,
    overrun: true,
  });
});
