import { z } from "zod";
import { fail } from "../errors.js";

const report = z.object({
  format: z.object({
    format_name: z.string(),
    duration: z.coerce.number().positive(),
  }),
  streams: z
    .array(
      z.object({
        codec_type: z.string(),
        codec_name: z.string(),
        duration: z.coerce.number().positive(),
        width: z.number().optional(),
        height: z.number().optional(),
        pix_fmt: z.string().optional(),
        avg_frame_rate: z.string().optional(),
        nb_frames: z.coerce.number().optional(),
        sample_rate: z.coerce.number().optional(),
        channels: z.number().optional(),
        sample_aspect_ratio: z.string().optional(),
      }),
    )
    .length(2),
});
export function checkOutput(input: unknown, seconds: number) {
  const parsed = report.safeParse(input);
  if (!parsed.success || !Number.isFinite(seconds) || seconds <= 0)
    fail("INVALID_MEDIA_REPORT", 10);
  const { format, streams } = parsed.data;
  const video = streams.find((s) => s.codec_type === "video");
  const audio = streams.find((s) => s.codec_type === "audio");
  if (
    !format.format_name.split(",").includes("mp4") ||
    video?.codec_name !== "h264" ||
    video.width !== 1080 ||
    video.height !== 1920 ||
    video.avg_frame_rate !== "30/1" ||
    video.pix_fmt !== "yuv420p" ||
    video.sample_aspect_ratio !== "1:1" ||
    video.nb_frames !== Math.ceil(seconds * 30)
  )
    fail("INVALID_VIDEO_OUTPUT", 10);
  if (
    audio?.codec_name !== "aac" ||
    audio.sample_rate !== 48000 ||
    audio.channels !== 2
  )
    fail("INVALID_AUDIO_OUTPUT", 10);
  if ([format, video, audio].some((t) => Math.abs(t.duration - seconds) > 0.05))
    fail("AV_DURATION_MISMATCH", 10);
  return {
    width: video.width,
    height: video.height,
    frames: video.nb_frames,
    fps: 30,
    video: video.codec_name,
    audio: audio.codec_name,
    seconds: format.duration,
    audioSeconds: audio.duration,
  };
}
