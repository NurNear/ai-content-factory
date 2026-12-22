import { fail } from "../errors.js";

const words = new Intl.Segmenter("th", { granularity: "word" });
const glyphs = new Intl.Segmenter("th", { granularity: "grapheme" });
function width(s: string) {
  return Array.from(glyphs.segment(s)).length;
}
function wrap(text: string, maxWidth: number) {
  const value = text.replace(/\s+/gu, " ").trim();
  if (!value || /[<>\p{Cc}]/u.test(value)) fail("INVALID_SUBTITLE", 9);
  // Prefer a phrase boundary when both halves fit on screen.
  if (width(value) > maxWidth) {
    const breaks = Array.from(value.matchAll(/ /g), (m) => [
      value.slice(0, m.index),
      value.slice(m.index + 1),
    ])
      .filter((parts) => parts.every((s) => width(s) <= maxWidth))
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
    for (const { segment: unit } of width(segment) > maxWidth
      ? glyphs.segment(segment)
      : [{ segment }]) {
      if (width(line + unit) > maxWidth) {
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
export interface CaptionCue {
  readonly scene: number;
  readonly from: number;
  readonly to: number;
  readonly text: string;
  readonly estimated: boolean;
}
export interface CaptionsOptions {
  readonly maxGraphemesPerLine?: number;
  readonly maxLinesPerPage?: number;
  readonly reviewedCues?: readonly CaptionCue[];
}
function validateReviewedCues(
  reviewed: readonly CaptionCue[],
  maxGraphemesPerLine: number,
  maxLinesPerPage: number,
): CaptionCue[] {
  if (!reviewed.length) fail("NO_SCENES", 9);
  let prevTo = 0;
  return reviewed.map((cue) => {
    if (
      !Number.isSafeInteger(cue.scene) ||
      cue.scene < 1 ||
      !Number.isSafeInteger(cue.from) ||
      !Number.isSafeInteger(cue.to) ||
      cue.from < prevTo ||
      cue.to <= cue.from
    ) {
      fail("INVALID_TIMING", 9);
    }
    const rawLines = cue.text.split("\n");
    if (
      rawLines.length > maxLinesPerPage ||
      rawLines.some((line) => !line.trim() || /[<>\p{Cc}]/u.test(line))
    ) {
      fail("INVALID_SUBTITLE", 9);
    }
    if (rawLines.some((line) => width(line) > maxGraphemesPerLine)) {
      fail("SUBTITLE_OVERFLOW", 9);
    }
    prevTo = cue.to;
    return { ...cue };
  });
}
export function captions(
  scenes: readonly Narration[],
  options?: CaptionsOptions,
) {
  const maxGraphemesPerLine = options?.maxGraphemesPerLine ?? 22;
  const maxLinesPerPage = options?.maxLinesPerPage ?? 2;
  if (
    !Number.isInteger(maxGraphemesPerLine) ||
    maxGraphemesPerLine < 4 ||
    !Number.isInteger(maxLinesPerPage) ||
    maxLinesPerPage < 1 ||
    maxLinesPerPage > 2
  ) {
    fail("INVALID_SUBTITLE", 9);
  }
  let cues: CaptionCue[];
  if (options?.reviewedCues) {
    cues = validateReviewedCues(
      options.reviewedCues,
      maxGraphemesPerLine,
      maxLinesPerPage,
    );
  } else {
    if (!scenes.length) fail("NO_SCENES", 9);
    let elapsed = 0;
    cues = scenes.flatMap(({ voice, seconds }, index) => {
      if (!Number.isFinite(seconds) || seconds <= 0) fail("INVALID_TIMING", 9);
      const start = Math.round(elapsed * 1000);
      elapsed += seconds;
      const end = Math.round(elapsed * 1000);
      const lines = wrap(voice, maxGraphemesPerLine);
      const pages = [];
      for (let i = 0; i < lines.length; i += maxLinesPerPage)
        pages.push(lines.slice(i, i + maxLinesPerPage).join("\n"));
      const total = pages.reduce((n, p) => n + width(p), 0);
      let weight = 0,
        from = start;
      return pages.map((text) => {
        weight += width(text);
        const to = start + Math.round(((end - start) * weight) / total);
        if (!Number.isSafeInteger(to) || to <= from) fail("INVALID_TIMING", 9);
        const cue: CaptionCue = {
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
  }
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
