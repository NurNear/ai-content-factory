import { it, expect } from "vitest";
import { checkOutput } from "../src/render/quality.js";
const sample = {
  format: { format_name: "mov,mp4,m4a,3gp,3g2,mj2", duration: "11.7000" },
  streams: [
    {
      codec_type: "video",
      codec_name: "h264",
      duration: "11.7000",
      width: 1080,
      height: 1920,
      pix_fmt: "yuv420p",
      avg_frame_rate: "30/1",
      nb_frames: "351",
      sample_aspect_ratio: "1:1",
    },
    {
      codec_type: "audio",
      codec_name: "aac",
      sample_rate: "48000",
      channels: 2,
      duration: "11.695",
    },
  ],
};
it("accepts rounding to the next frame", () =>
  expect(checkOutput(sample, 11.694667).frames).toBe(351));
it.each([
  { width: 1920 },
  { height: 1080 },
  { avg_frame_rate: "24/1" },
  { nb_frames: 350 },
  { pix_fmt: "yuv444p" },
  { sample_aspect_ratio: "2:1" },
  { codec_name: "vp9" },
])("rejects incompatible video %#", (patch) => {
  const report = structuredClone(sample);
  Object.assign(report.streams[0], patch);
  expect(() => checkOutput(report, 11.694667)).toThrow();
});
it.each([
  { channels: 1 },
  { codec_name: "opus" },
  { duration: 11.4 },
  { sample_rate: 24000 },
])("rejects incompatible audio %#", (patch) => {
  const report = structuredClone(sample);
  Object.assign(report.streams[1], patch);
  expect(() => checkOutput(report, 11.694667)).toThrow();
});
import { overlay } from "../src/render/overlay.js";
it("positions text at consecutive scene boundaries without ASS injection", () => {
  const ass = overlay([
    { voice: "ฝนตก", seconds: 2.7322 },
    { voice: "หยดน้ำ", seconds: 3.7444 },
  ]);
  expect(ass).toContain("0:00:02.73,0:00:06.48,Thai");
  expect(ass).toContain("หยดน้ำ");
  expect(() => overlay([{ voice: "ไทย{\\pos(0,0)}", seconds: 1 }])).toThrow(
    "INVALID_OVERLAY",
  );
});
import { timeline } from "../src/render/timeline.js";
it("overlaps only video around scene boundaries and preserves narration length", () => {
  const t = timeline([2.732208, 3.744417, 5.218042]);
  expect(t.frames).toBe(351);
  expect(t.shots).toEqual([
    { start: 0, end: 86 },
    { start: 78, end: 198 },
    { start: 190, end: 351 },
  ]);
  expect(t.shots.reduce((n, s) => n + s.end - s.start, 0) - 2 * t.fade).toBe(
    t.frames,
  );
});
it("rejects unsupported timelines", () => {
  for (const input of [
    [1, 2],
    [1, 2, NaN],
    [1, 0.1, 2],
  ])
    expect(() => timeline(input)).toThrow();
});
import { graph } from "../src/render/graph.js";
it("discards stock audio and keeps subtitles after transitions", () => {
  const g = graph([2, 3, 4], false);
  expect(g).not.toContain("[0:a]");
  expect(g).not.toContain("[4:a]");
  expect(g.lastIndexOf("xfade")).toBeLessThan(g.indexOf("ass="));
  expect(graph([2, 3, 4], true)).toContain("duration=first");
});
import { music } from "../src/render/music.js";
import { cli } from "../src/cli.js";
import { vi } from "vitest";
it("creates a finite quiet stereo score of the requested length", () => {
  const pcm = music(2);
  expect(pcm.length).toBe(2 * 48000 * 4);
  let peak = 0,
    different = false;
  for (let i = 0; i < pcm.length; i += 4) {
    const left = pcm.readInt16LE(i),
      right = pcm.readInt16LE(i + 2);
    peak = Math.max(peak, Math.abs(left), Math.abs(right));
    if (left !== right) different = true;
  }
  expect(peak).toBeGreaterThan(200);
  expect(peak).toBeLessThan(3000);
  expect(different).toBe(true);
  expect(pcm.readInt16LE(pcm.length - 2)).toBe(0);
});
it("keeps demo separate from job rendering and only accepts a fixed demo", async () => {
  const dispatch = vi.fn(async () => ({})),
    sink = vi.fn();
  expect(await cli(["render:demo", "CT-004"], dispatch, sink, sink)).toBe(2);
  expect(
    await cli(["render:demo", "--output", "other"], dispatch, sink, sink),
  ).toBe(2);
  expect(await cli(["jobs:render", "CT-004"], dispatch, sink, sink)).toBe(7);
  expect(dispatch).not.toHaveBeenCalled();
  expect(await cli(["render:demo"], dispatch, sink, sink)).toBe(0);
  expect(dispatch).toHaveBeenCalledExactlyOnceWith(
    "render:demo",
    undefined,
    undefined,
  );
});
