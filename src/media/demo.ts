import { mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { cachedNarration } from "../audio/demo.js";
import { kanya } from "../audio/kanya.js";
import { captions } from "./captions.js";

export async function subtitleDemo() {
  const scenes = await cachedNarration(kanya().cacheId);
  const { srt, vtt, cues } = captions(scenes);
  const dir = await mkdtemp(join(".tts-private", "subtitles-"));
  for (const [ext, content] of Object.entries({ srt, vtt }))
    await writeFile(join(dir, "demo." + ext), content, {
      flag: "wx",
      mode: 0o600,
    });
  return {
    privateDemo: true,
    dir,
    cues: cues.map(({ scene, from, to, estimated }) => ({
      scene,
      from,
      to,
      estimated,
    })),
  };
}
