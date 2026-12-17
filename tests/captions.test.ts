import { it, expect } from "vitest";
import { captions } from "../src/media/captions.js";
it("rounds cumulative samples and preserves Thai phrase boundaries", () => {
  const c = captions(
    [2.732208, 3.744417, 5.218042].map((seconds) => ({
      voice: "ลองให้ AI ช่วยนับดูสิ จะได้คำตอบเหมือนกันไหม",
      seconds,
    })),
  );
  expect(c.cues.map((x) => [x.from, x.to])).toEqual([
    [0, 2732],
    [2732, 6477],
    [6477, 11695],
  ]);
  expect(c.srt).toContain("00:00:06,477 --> 00:00:11,695");
  expect(c.vtt).toContain("WEBVTT\n\n1\n00:00:00.000");
  expect(c.cues[0].text).toBe("ลองให้ AI ช่วยนับดูสิ\nจะได้คำตอบเหมือนกันไหม");
});
it("preserves graphemes and splits long cues into contiguous pages", () => {
  const voice = "กิ้".repeat(110);
  const { cues } = captions([{ voice, seconds: 8 }]);
  expect(cues.length).toBeGreaterThan(1);
  expect(
    cues
      .map((c) => c.text)
      .join("")
      .replaceAll("\n", ""),
  ).toBe(voice);
  for (const [i, c] of cues.entries()) {
    expect(c.from).toBe(i ? cues[i - 1].to : 0);
    expect(c.estimated).toBe(true);
    expect(c.text.split("\n").length).toBeLessThanOrEqual(2);
    for (const l of c.text.split("\n")) expect(l).toMatch(/^(กิ้){1,22}$/);
  }
  expect(cues.at(-1)?.to).toBe(8000);
});
it.each([0, -1, NaN, Infinity, 0.00001])(
  "rejects invalid timing %s",
  (seconds) => expect(() => captions([{ voice: "ครับ", seconds }])).toThrow(),
);
it.each(["", "   ", "<b>ไทย", "-->"])("rejects invalid text %s", (voice) =>
  expect(() => captions([{ voice, seconds: 2 }])).toThrow(),
);
