import {
  captions,
  type CaptionCue,
  type Narration,
} from "../media/captions.js";
import type { StoryPreset } from "../presets/storybook.js";
import { fail } from "../errors.js";
function stamp(ms: number) {
  const cs = Math.round(ms / 10);
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    Math.floor(cs / 360000) +
    ":" +
    two(Math.floor(cs / 6000) % 60) +
    ":" +
    two(Math.floor(cs / 100) % 60) +
    "." +
    two(cs % 100)
  );
}
export function overlay(scenes: readonly Narration[]) {
  const { cues } = captions(scenes);
  const events = cues.map(({ from, to, text }) => {
    if (/[{}\\]/.test(text) || stamp(from) === stamp(to))
      fail("INVALID_OVERLAY", 10);
    return (
      "Dialogue: 0," +
      stamp(from) +
      "," +
      stamp(to) +
      ",Thai,,0,0,0,,{\\fad(80,80)}" +
      text.replaceAll("\n", "\\N")
    );
  });
  return (
    `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes
WrapStyle: 2
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Thai,Thonburi,78,&H00F5FCFF,&H00FFFFFF,&H300F131A,&H66000000,-1,0,0,0,100,100,0,0,1,4,2,2,56,56,370,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
` +
    events.join("\n") +
    "\n"
  );
}

export interface StoryOverlayOptions {
  readonly reviewedCues?: readonly CaptionCue[];
  readonly fontName?: string;
  readonly aiLabelRanges?: readonly {
    readonly fromMs: number;
    readonly toMs: number;
  }[];
}

export function storyOverlay(
  scenes: readonly Narration[],
  preset: StoryPreset,
  options?: StoryOverlayOptions,
): string {
  const style = preset.subtitleStyle;
  const fontName = options?.fontName ?? style.fontReference;
  if (!/^[A-Za-z0-9 ]{1,48}$/.test(fontName)) {
    fail("INVALID_OVERLAY_FONT", 10);
  }
  const { cues } = captions(scenes, {
    maxGraphemesPerLine: style.maxGraphemesPerLine,
    maxLinesPerPage: style.maxLinesPerPage,
    reviewedCues: options?.reviewedCues,
  });
  const fontSize = style.playResX > style.playResY ? 58 : 76;
  const badgeSize = style.playResX > style.playResY ? 28 : 34;

  const events = cues.map(({ from, to, text }) => {
    if (
      /[{}\\\p{Cc}]/u.test(text.replaceAll("\n", "")) ||
      stamp(from) === stamp(to)
    ) {
      fail("INVALID_OVERLAY", 10);
    }
    const lines = text.split("\n");
    const styledText =
      lines.length === 2
        ? `${lines[0]}\\N{\\1c&H009CD9FF&}${lines[1]}`
        : lines[0];
    return `Dialogue: 0,${stamp(from)},${stamp(to)},Thai,,0,0,0,,{\\fad(110,90)}${styledText}`;
  });

  if (options?.aiLabelRanges) {
    for (const range of options.aiLabelRanges) {
      if (
        !Number.isFinite(range.fromMs) ||
        !Number.isFinite(range.toMs) ||
        range.fromMs < 0 ||
        range.toMs <= range.fromMs ||
        stamp(range.fromMs) === stamp(range.toMs)
      ) {
        fail("INVALID_OVERLAY", 10);
      }
      events.push(
        `Dialogue: 1,${stamp(range.fromMs)},${stamp(range.toMs)},Thai,,0,0,0,,{\\an7\\pos(${style.safeMarginX},48)\\fs${badgeSize}\\bord1\\alpha&H32&}ภาพจำลอง AI`,
      );
    }
  }

  return (
    `[Script Info]
ScriptType: v4.00+
PlayResX: ${style.playResX}
PlayResY: ${style.playResY}
ScaledBorderAndShadow: yes
WrapStyle: 2
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Thai,${fontName},${fontSize},&H00F6FAFF,&H009CD9FF,&H300F131A,&H66000000,-1,0,0,0,100,100,0,0,1,3,1,2,${style.safeMarginX},${style.safeMarginX},${style.safeMarginBottom},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
` +
    events.join("\n") +
    "\n"
  );
}
