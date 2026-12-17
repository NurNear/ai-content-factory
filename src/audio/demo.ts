import { createHash } from "node:crypto";
import {
  lstat,
  mkdir,
  readFile,
  writeFile,
  rename,
  unlink,
  rmdir,
} from "node:fs/promises";
import { join } from "node:path";
import { fail } from "../errors.js";
import type { TTS } from "../pipeline.js";
import { measureWav } from "./wav.js";

// Only these private, synthetic lines can reach the system voice.
export const lines = Object.freeze([
  "เช้านี้ฝนตกเบา ๆ ที่หน้าต่าง",
  "ตอนแปดโมงครึ่ง ฉันนับหยดน้ำได้ 12 หยด",
  "ลองให้ AI ช่วยนับดูสิ จะได้คำตอบเหมือนกันไหม",
] as const);
const targets = [3, 4, 5];
const digest = (input: string | Buffer) =>
  createHash("sha256").update(input).digest("hex");
function missing(error: unknown) {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT";
}
async function privateDir(dir: string) {
  await mkdir(dir, { mode: 0o700 }).catch((e) => {
    if (e.code !== "EEXIST") throw e;
  });
  const stat = await lstat(dir);
  if (!stat.isDirectory() || (stat.mode & 0o077) !== 0)
    fail("UNSAFE_AUDIO_DIRECTORY", 8);
}
async function cached(path: string) {
  try {
    const audio = await readFile(path);
    if ((await readFile(path + ".sha256", "utf8")) !== digest(audio))
      fail("AUDIO_CACHE_CORRUPT", 8);
    return measureWav(audio);
  } catch (e) {
    if (!missing(e)) throw e;
  }
}
function audioPath(dir: string, cacheId: string, line: string) {
  return join(
    dir,
    digest(JSON.stringify(["pcm-v1", cacheId, "th-TH", line])) + ".wav",
  );
}
export async function cachedNarration(cacheId: string, dir = ".tts-private") {
  const stat = await lstat(dir).catch(() => fail("DEMO_AUDIO_REQUIRED", 9));
  if (!stat.isDirectory() || (stat.mode & 0o077) !== 0)
    fail("UNSAFE_AUDIO_DIRECTORY", 8);
  const scenes = [];
  for (const voice of lines) {
    const file = audioPath(dir, cacheId, voice);
    const info = await cached(file);
    if (!info) fail("DEMO_AUDIO_REQUIRED", 9);
    scenes.push({ voice, seconds: info.seconds, file });
  }
  return scenes;
}
export async function demo(provider: TTS, dir = ".tts-private") {
  await privateDir(dir);
  const lock = join(dir, "demo.lock");
  try {
    await mkdir(lock, { mode: 0o700 });
  } catch {
    return fail("AUDIO_LOCK_UNAVAILABLE", 8);
  }
  const scenes = [];
  try {
    for (const [index, line] of lines.entries()) {
      const path = audioPath(dir, provider.cacheId, line);
      let info = await cached(path);
      const hit = !!info;
      if (!info) {
        const audio = await provider.synthesize(line, "th-TH");
        info = measureWav(audio);
        const tmp = join(lock, "audio.wav");
        await writeFile(tmp, audio, { mode: 0o600, flag: "wx" });
        await writeFile(tmp + ".sha256", digest(audio), {
          mode: 0o600,
          flag: "wx",
        });
        await rename(tmp, path);
        await rename(tmp + ".sha256", path + ".sha256");
      }
      scenes.push({
        id: index + 1,
        file: path,
        cacheHit: hit,
        ...info,
        target: targets[index],
        overrun: info.seconds > targets[index],
      });
    }
    return {
      privateDemo: true,
      provider: provider.cacheId,
      scenes,
      totalSeconds: scenes.reduce((n, s) => n + s.seconds, 0),
      targetSeconds: targets.reduce((a, b) => a + b, 0),
    };
  } finally {
    for (const file of ["audio.wav", "audio.wav.sha256"])
      await unlink(join(lock, file)).catch((e) => {
        if (!missing(e)) throw e;
      });
    await rmdir(lock);
  }
}
