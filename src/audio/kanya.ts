import { execFile } from "node:child_process";
import { release, tmpdir } from "node:os";
import { join } from "node:path";
import { mkdtemp, readFile, unlink, rmdir } from "node:fs/promises";
import type { TTS } from "../pipeline.js";
import { fail } from "../errors.js";
import { lines } from "./demo.js";

export function kanya(): TTS {
  return {
    cacheId: "macOS-Kanya-" + release() + "-24000-default",
    async synthesize(text, language) {
      if (language !== "th-TH" || !lines.some((line) => line === text))
        fail("PRIVATE_DEMO_ONLY", 8);
      if (process.platform !== "darwin") fail("MACOS_REQUIRED", 8);
      const dir = await mkdtemp(join(tmpdir(), "acf-private-"));
      const file = join(dir, "speech.wav");
      try {
        await new Promise<void>((resolve, reject) => {
          const child = execFile(
            "/usr/bin/say",
            ["-v", "Kanya", "-o", file, "--data-format=LEI16@24000"],
            { timeout: 30000 },
            (err) => (err ? reject(err) : resolve()),
          );
          child.stdin?.on("error", reject);
          child.stdin?.end(text);
        });
        return await readFile(file);
      } catch {
        return fail("KANYA_UNAVAILABLE", 8);
      } finally {
        await unlink(file).catch((e) => {
          if (e.code !== "ENOENT") throw e;
        });
        await rmdir(dir);
      }
    },
  };
}
