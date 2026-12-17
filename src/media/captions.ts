import { fail } from "../errors.js";

const words = new Intl.Segmenter("th", { granularity: "word" });
const glyphs = new Intl.Segmenter("th", { granularity: "grapheme" });
function width(s: string) {
  return Array.from(glyphs.segment(s)).length;
}
function wrap(text: string) {
  const value = text.replace(/\s+/gu, " ").trim();
  if (!value || /[<>\p{Cc}]/u.test(value)) fail("INVALID_SUBTITLE", 9);
  // Prefer a phrase boundary when both halves fit on screen.
  if (width(value) > 22) {
    const breaks = Array.from(value.matchAll(/ /g), (m) => [
      value.slice(0, m.index),
      value.slice(m.index + 1),
    ])
      .filter((parts) => parts.every((s) => width(s) <= 22))
      .sort(
        (a, b) =>
          Math.abs(width(a[0]) - width(a[1])) -
          Math.abs(width(b[0]) - width(b[1])),
      );
    if (breaks.length) return breaks[0];
  }
  const lines: string[] = [];
  let line = "";
  for (const { segment } of words.segment(value)) {
    for (const { segment: unit } of width(segment) > 22
      ? glyphs.segment(segment)
      : [{ segment }]) {
      if (width(line + unit) > 22) {
        if (line.trim()) lines.push(line.trim());
        line = "";
      }
      line += unit;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}
function time(ms: number, sep: string) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    [
      Math.floor(ms / 3600000),
      Math.floor(ms / 60000) % 60,
      Math.floor(ms / 1000) % 60,
    ]
      .map(pad)
      .join(":") +
    sep +
    String(ms % 1000).padStart(3, "0")
  );
}
export type Narration = { voice: string; seconds: number };
export function captions(scenes: readonly Narration[]) {
  if (!scenes.length) fail("NO_SCENES", 9);
  let elapsed = 0;
  const cues = scenes.flatMap(({ voice, seconds }, index) => {
    if (!Number.isFinite(seconds) || seconds <= 0) fail("INVALID_TIMING", 9);
    const start = Math.round(elapsed * 1000);
    elapsed += seconds;
    const end = Math.round(elapsed * 1000);
    const lines = wrap(voice);
    const pages = [];
    for (let i = 0; i < lines.length; i += 2)
      pages.push(lines.slice(i, i + 2).join("\n"));
    const total = pages.reduce((n, p) => n + width(p), 0);
    let weight = 0,
      from = start;
    return pages.map((text) => {
      weight += width(text);
      const to = start + Math.round(((end - start) * weight) / total);
      if (!Number.isSafeInteger(to) || to <= from) fail("INVALID_TIMING", 9);
      const cue = {
        scene: index + 1,
        from,
        to,
        text,
        estimated: pages.length > 1,
      };
      from = to;
      return cue;
    });
  });
  const format = (sep: string) =>
    cues
      .map(({ from, to, text }, i) =>
        [
          i + 1,
          time(from, sep) + " --> " + time(to, sep),
          sep === "." ? text.replaceAll("&", "&amp;") : text,
        ].join("\n"),
      )
      .join("\n\n") + "\n";
  return { cues, srt: format(","), vtt: "WEBVTT\n\n" + format(".") };
}
