import type { StockVideo } from "./media/commons.js";
import type { Job, settings } from "./domain.js";
import type { z } from "zod";
import { fail } from "./errors.js";
export interface TTS {
  readonly cacheId: string;
  synthesize(text: string, language: string): Promise<Buffer>;
}
export interface Assets {
  byId(id: number): Promise<StockVideo>;
  search(query: string): Promise<StockVideo[]>;
  download(
    video: StockVideo,
  ): Promise<{ file: string; cacheHit: boolean; reviewRequired: boolean }>;
}
export interface AIImageProvider {
  generate(input: { prompt: string; width: number; height: number }): Promise<{
    bytes: Buffer;
    provider: string;
    model: string;
    rightsReference: string;
  }>;
}
export interface Subtitles {
  create(scenes: readonly { voice: string; seconds: number }[]): {
    srt: string;
    vtt: string;
  };
}
export interface Renderer {
  render(job: Job, inputs: string[], output: string): Promise<void>;
}
export interface Storage {
  upload(path: string, folder: string): Promise<string>;
}
export function warnings(j: Job) {
  return [
    ...(j.Duration < 30 || j.Duration > 60
      ? ["Duration outside 30–60 seconds"]
      : []),
    "Review Thai narration timing, facts and source rights",
  ];
}
export function plan(j: Job, config: z.infer<typeof settings>) {
  if (j.Status !== "PENDING" || j.Output_URL !== "") fail("NOT_ELIGIBLE", 4);
  return {
    dryRun: true,
    id: j.Job_ID,
    config,
    duration: j.Duration,
    scenes: j.Scenes_JSON.length,
    output: "outputs/" + j.Job_ID + ".mp4",
    steps: [
      "Thai TTS",
      "Find and verify assets",
      "Subtitles",
      "FFmpeg",
      "Drive upload and verification",
    ],
    futureStatuses: [
      "PROCESSING",
      "GENERATING_AUDIO",
      "DOWNLOADING_ASSETS",
      "RENDERING",
      "COMPLETED only after verification, otherwise FAILED",
    ],
    warnings: warnings(j),
  };
}
