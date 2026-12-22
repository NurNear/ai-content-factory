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
export interface OutputVideoProfile {
  readonly width: number;
  readonly height: number;
  readonly fps: number;
}
const defaultVideoProfile: OutputVideoProfile = {
  width: 1080,
  height: 1920,
  fps: 30,
};
export function checkOutput(
  input: unknown,
  seconds: number,
  profile: OutputVideoProfile = defaultVideoProfile,
) {
  const parsed = report.safeParse(input);
  if (
    !parsed.success ||
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    !Number.isInteger(profile.width) ||
    profile.width <= 0 ||
    !Number.isInteger(profile.height) ||
    profile.height <= 0 ||
    !Number.isInteger(profile.fps) ||
    profile.fps <= 0
  )
    fail("INVALID_MEDIA_REPORT", 10);
  const { format, streams } = parsed.data;
  const video = streams.find((s) => s.codec_type === "video");
  const audio = streams.find((s) => s.codec_type === "audio");
  const expectedFrames = Math.ceil(Number(seconds.toFixed(6)) * profile.fps);
  if (
    !format.format_name.split(",").includes("mp4") ||
    video?.codec_name !== "h264" ||
    video.width !== profile.width ||
    video.height !== profile.height ||
    video.avg_frame_rate !== `${profile.fps}/1` ||
    video.pix_fmt !== "yuv420p" ||
    video.sample_aspect_ratio !== "1:1" ||
    video.nb_frames !== expectedFrames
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
    fps: profile.fps,
    video: video.codec_name,
    audio: audio.codec_name,
    seconds: format.duration,
    audioSeconds: audio.duration,
  };
}
