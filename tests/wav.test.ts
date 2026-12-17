import { it, expect } from "vitest";
import { measureWav } from "../src/audio/wav.js";
import { tone } from "./tone.js";
it("measures actual PCM samples including extra RIFF chunks", () => {
  const sample = tone();
  const b = Buffer.concat([
    sample.subarray(0, 12),
    Buffer.from("JUNK\x01\x00\x00\x00x\x00"),
    sample.subarray(12),
  ]);
  b.writeUInt32LE(b.length - 8, 4);
  expect(measureWav(b)).toEqual({
    seconds: 0.5,
    sampleRate: 24000,
    peak: 1200,
  });
});
it.each([0, 4, 20, 22, 24, 28, 32, 34, 40])(
  "rejects damaged WAV at %i",
  (offset) => {
    const b = tone();
    b[offset] ^= 1;
    expect(() => measureWav(b)).toThrow("INVALID_PCM_WAV");
  },
);
it("rejects empty and silent data", () => {
  for (const b of [Buffer.alloc(0), tone().fill(0, 44)])
    expect(() => measureWav(b)).toThrow("INVALID_PCM_WAV");
});
