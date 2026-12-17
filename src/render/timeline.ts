import { fail } from "../errors.js";
export function timeline(durations: readonly number[]) {
  if (
    durations.length !== 3 ||
    durations.some((n) => !Number.isFinite(n) || n < 0.5)
  )
    fail("UNSUPPORTED_DEMO_TIMING", 10);
  const [a, b, c] = durations;
  const frames = Math.ceil((a + b + c) * 30);
  const first = Math.round(a * 30),
    second = Math.round((a + b) * 30);
  const half = 4;
  // Every dissolve spans eight frames centred on a narration boundary.
  return {
    frames,
    fade: 2 * half,
    shots: [
      { start: 0, end: first + half },
      { start: first - half, end: second + half },
      { start: second - half, end: frames },
    ],
  };
}
