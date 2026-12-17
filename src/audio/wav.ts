import { fail } from "../errors.js";

// Read chunk sizes rather than assuming every WAV has a 44-byte header.
export function measureWav(wav: Buffer) {
  const invalid = () => fail("INVALID_PCM_WAV", 8);
  const tag = (i: number) => wav.toString("latin1", i, i + 4);
  if (
    wav.length < 44 ||
    tag(0) !== "RIFF" ||
    tag(8) !== "WAVE" ||
    wav.readUInt32LE(4) !== wav.length - 8
  )
    return invalid();
  let rate = 0,
    size = 0,
    peak = 0;
  for (let offset = 12; offset < wav.length;) {
    if (offset + 8 > wav.length) return invalid();
    const n = wav.readUInt32LE(offset + 4),
      start = offset + 8,
      end = start + n;
    if (end + (n % 2) > wav.length) return invalid();
    switch (tag(offset)) {
      case "fmt ":
        if (
          rate ||
          n < 16 ||
          wav.readUInt16LE(start) !== 1 ||
          wav.readUInt16LE(start + 2) !== 1 ||
          wav.readUInt16LE(start + 12) !== 2 ||
          wav.readUInt16LE(start + 14) !== 16
        )
          return invalid();
        rate = wav.readUInt32LE(start + 4);
        if (
          rate < 8000 ||
          rate > 192000 ||
          wav.readUInt32LE(start + 8) !== rate * 2
        )
          return invalid();
        break;
      case "data":
        if (!rate || size || !n || n % 2) return invalid();
        size = n;
        for (let i = start; i < end; i += 2)
          peak = Math.max(peak, Math.abs(wav.readInt16LE(i)));
        break;
    }
    offset = end + (n % 2);
  }
  if (!size || !peak) return invalid();
  return { sampleRate: rate, seconds: size / (2 * rate), peak };
}
