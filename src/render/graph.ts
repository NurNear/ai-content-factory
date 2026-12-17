import { timeline } from "./timeline.js";

// Coordinates are constants for the 1920x1080 Sonoma clip only.
export function graph(durations: readonly number[], music: boolean) {
  const { frames, fade, shots } = timeline(durations);
  const secs = (n: number) => (n / 30).toFixed(6);
  const crops = ["608:1080:656:0", "540:960:450:114", "576:1024:136:44"];
  const filters = [
    "[0:v]fps=30,format=yuv420p,split=3[s0][s1][s2]",
    ...shots.map(
      ({ start, end }, i) =>
        "[s" +
        i +
        "]trim=start_frame=" +
        start +
        ":end_frame=" +
        end +
        ",setpts=PTS-STARTPTS,crop=" +
        crops[i] +
        ",scale=1080:1920:flags=lanczos,setsar=1,settb=1/30[v" +
        i +
        "]",
    ),
    "[v0][v1]xfade=transition=fade:duration=" +
      secs(fade) +
      ":offset=" +
      secs(shots[1].start) +
      "[v01]",
    "[v01][v2]xfade=transition=fade:duration=" +
      secs(fade) +
      ":offset=" +
      secs(shots[2].start) +
      ",format=yuv420p,fade=in:s=0:n=6,fade=out:s=" +
      (frames - 9) +
      ":n=9,ass=filename=captions.ass:shaping=complex,format=yuv420p[v]",
    "[1:a][2:a][3:a]concat=n=3:v=0:a=1,aresample=48000,aformat=channel_layouts=stereo[voice]",
    music
      ? "[voice][4:a]amix=inputs=2:duration=first:normalize=0[mix]"
      : "[voice]anull[mix]",
    "[mix]alimiter=limit=0.89:level=false:latency=1[a]",
  ];
  return filters.join(";");
}
