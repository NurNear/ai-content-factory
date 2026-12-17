import { captions, type Narration } from "../media/captions.js";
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
