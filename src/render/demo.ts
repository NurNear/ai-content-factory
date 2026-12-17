import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  mkdtemp,
  writeFile,
  rename,
  chmod,
  mkdir,
  rmdir,
  stat,
  unlink,
} from "node:fs/promises";
import { join, resolve } from "node:path";
import { fail } from "../errors.js";
import { inputs } from "./inputs.js";
import { graph } from "./graph.js";
import { music } from "./music.js";
import { overlay } from "./overlay.js";
import { checkOutput } from "./quality.js";

async function tool(name: "ffmpeg" | "ffprobe", args: string[], cwd: string) {
  try {
    return await promisify(execFile)(
      resolve(".tools", name),
      ["-hide_banner", ...args],
      { cwd, timeout: 240000, maxBuffer: 2 ** 20 },
    );
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      fail("LOCAL_MEDIA_TOOLS_REQUIRED", 10);
    return fail(name === "ffmpeg" ? "FFMPEG_FAILED" : "FFPROBE_FAILED", 10);
  }
}
export async function renderDemo() {
  const { video, scenes, seconds } = await inputs();
  const lock = ".tts-private/render.lock";
  try {
    await mkdir(lock, { mode: 0o700 });
  } catch {
    return fail("DEMO_RENDER_LOCKED", 10);
  }
  try {
    const dir = await mkdtemp(".tts-private/render-");
    const partial = join(dir, "preview.partial.mp4");
    const file = join(dir, "rain.mp4");
    const score = join(dir, "score.pcm");
    await writeFile(join(dir, "captions.ass"), overlay(scenes), {
      mode: 0o600,
      flag: "wx",
    });
    await writeFile(score, music(seconds), { mode: 0o600, flag: "wx" });
    try {
      const encode = await tool(
        "ffmpeg",
        [
          "-nostdin",
          "-n",
          "-xerror",
          "-filter_complex_threads",
          "2",
          "-i",
          video,
          ...scenes.flatMap((s) => ["-i", resolve(s.file)]),
          "-f",
          "s16le",
          "-ar",
          "48000",
          "-ac",
          "2",
          "-i",
          "score.pcm",
          "-filter_complex",
          graph(
            scenes.map((s) => s.seconds),
            true,
          ),
          "-map",
          "[v]",
          "-map",
          "[a]",
          "-map_metadata",
          "-1",
          "-map_chapters",
          "-1",
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-crf",
          "18",
          "-threads",
          "4",
          "-pix_fmt",
          "yuv420p",
          "-r",
          "30",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-ar",
          "48000",
          "-ac",
          "2",
          "-movflags",
          "+faststart",
          "preview.partial.mp4",
        ],
        dir,
      );
      if (
        !/fontselect:.*Thonburi/i.test(encode.stderr) ||
        /glyph .*not found/i.test(encode.stderr)
      )
        fail("THAI_FONT_UNVERIFIED", 10);
      await chmod(partial, 0o600);
      const probe = await tool(
        "ffprobe",
        [
          "-v",
          "error",
          "-show_streams",
          "-show_format",
          "-of",
          "json",
          "preview.partial.mp4",
        ],
        dir,
      );
      const report = checkOutput(JSON.parse(probe.stdout), seconds);
      const decode = await tool(
        "ffmpeg",
        [
          "-nostdin",
          "-xerror",
          "-i",
          "preview.partial.mp4",
          "-af",
          "volumedetect",
          "-f",
          "null",
          "-",
        ],
        dir,
      );
      const peak = Number(
        decode.stderr.match(/max_volume: ([-.0-9]+) dB/)?.[1],
      );
      if (!Number.isFinite(peak) || peak <= -35 || peak >= 0)
        fail("INVALID_MIX_LEVEL", 10);
      await rename(partial, file);
      return {
        privateDemo: true,
        file,
        bytes: (await stat(file)).size,
        ...report,
        peakDb: peak,
        decoded: true,
      };
    } finally {
      await unlink(score);
    }
  } finally {
    await rmdir(lock);
  }
}
