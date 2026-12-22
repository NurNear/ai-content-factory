// Original soft mallet pattern with a slow stereo pad. Interleaved stereo PCM.
export function music(seconds: number) {
  const rate = 48000;
  const pcm = Buffer.alloc(Math.ceil(seconds * rate) * 4);
  const notes = [
    [0, 50, 0.34],
    [0.14, 57, 0.19],
    [0.45, 66, 0.44],
    [1.54, 69, 0.26],
    [2.25, 76, 0.15],
    [2.92, 47, 0.32],
    [3.08, 54, 0.19],
    [3.45, 62, 0.4],
    [4.34, 66, 0.25],
    [5.09, 73, 0.21],
    [5.86, 43, 0.33],
    [6.12, 50, 0.19],
    [6.37, 59, 0.37],
    [7.14, 66, 0.23],
    [7.85, 69, 0.28],
    [8.63, 50, 0.31],
    [8.82, 57, 0.23],
    [9.1, 64, 0.29],
    [9.46, 66, 0.22],
    [9.86, 74, 0.19],
  ];
  const mix = new Float64Array(pcm.length / 2);
  for (const [start, midi, gain] of notes) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const pan = 0.22 * Math.sin(start * 4);
    for (let i = Math.round(start * rate); i < pcm.length / 4; i++) {
      const t = i / rate - start;
      const phase = 2 * Math.PI * hz * t;
      const env =
        (1 - Math.exp(-Math.max(t, 0) * 42)) *
        Math.exp(-t * (midi < 58 ? 0.85 : 1.65));
      const sample =
        gain *
        env *
        (Math.sin(phase) +
          0.19 * Math.sin(2.003 * phase) +
          0.055 * Math.sin(3.01 * phase));
      mix[2 * i] += sample * (1 - pan);
      mix[2 * i + 1] += sample * (1 + pan);
    }
  }
  for (let i = 0; i < mix.length; i++) {
    const t = i / (2 * rate);
    const fade = Math.max(0, Math.min(1, t / 0.35, (seconds - t) / 1.25));
    pcm.writeInt16LE(Math.round(mix[i] * fade * 2250), i * 2);
  }
  return pcm;
}

import { fail } from "../errors.js";
import { musicMoodSchema, type MusicMood } from "../story/schema.js";

const MOOD_CHORDS: Readonly<
  Record<MusicMood, readonly (readonly [number, number, number, number])[]>
> = {
  WARM: [
    [50, 57, 62, 66],
    [47, 54, 59, 62],
    [43, 50, 59, 66],
    [45, 52, 57, 64],
  ],
  HAPPY: [
    [48, 55, 60, 64],
    [43, 50, 55, 59],
    [45, 52, 57, 60],
    [41, 48, 53, 57],
  ],
  SAD: [
    [45, 52, 57, 60],
    [41, 48, 53, 57],
    [48, 55, 60, 64],
    [43, 50, 55, 59],
  ],
  MYSTERIOUS: [
    [45, 52, 56, 59],
    [43, 50, 54, 59],
    [41, 48, 52, 57],
    [40, 47, 52, 56],
  ],
  ADVENTURE: [
    [50, 57, 62, 69],
    [48, 55, 60, 67],
    [43, 50, 59, 62],
    [45, 52, 57, 64],
  ],
  EMOTIONAL: [
    [48, 55, 60, 64],
    [45, 52, 57, 60],
    [41, 48, 53, 60],
    [43, 50, 55, 62],
  ],
};

// Synthesizes a seamless 8s soft piano/ambient loop and tiles it to exact length.
export function storyMusic(seconds: number, mood: MusicMood = "WARM"): Buffer {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    fail("INVALID_MUSIC_DURATION", 10);
  }
  const parsedMood = musicMoodSchema.safeParse(mood);
  if (!parsedMood.success) fail("INVALID_MUSIC_MOOD", 10);

  const rate = 48000;
  const loopSeconds = 8;
  const loopFrames = loopSeconds * rate;
  const left = new Float64Array(loopFrames);
  const right = new Float64Array(loopFrames);
  const chords = MOOD_CHORDS[parsedMood.data];

  for (let c = 0; c < chords.length; c++) {
    const chordStart = c * 2;
    const notes = chords[c];
    for (let n = 0; n < notes.length; n++) {
      const midi = notes[n];
      const hz = 440 * 2 ** ((midi - 69) / 12);
      const offset = Math.round((chordStart + n * 0.16) * rate);
      const gain = n === 0 ? 0.28 : 0.16;
      const pan = n === 0 ? 0 : (n % 2 === 0 ? 1 : -1) * 0.2;
      for (let i = 0; i < Math.round(1.95 * rate); i++) {
        const idx = (offset + i) % loopFrames;
        const t = i / rate;
        const phase = 2 * Math.PI * hz * t;
        const env = (1 - Math.exp(-t * 14)) * Math.exp(-t * 1.45);
        const s =
          gain *
          env *
          (Math.sin(phase) +
            0.14 * Math.sin(2.002 * phase) +
            0.04 * Math.sin(3.005 * phase));
        left[idx] += s * (1 - pan);
        right[idx] += s * (1 + pan);
      }
    }
  }

  let loopPeak = 0;
  for (let i = 0; i < loopFrames; i++) {
    const a = Math.abs(left[i]);
    const b = Math.abs(right[i]);
    if (a > loopPeak) loopPeak = a;
    if (b > loopPeak) loopPeak = b;
  }
  const scale = loopPeak > 0 ? 2100 / loopPeak : 0;

  const totalFrames = Math.ceil(Number(seconds.toFixed(6)) * rate);
  const pcm = Buffer.alloc(totalFrames * 4);
  const fadeInSeconds = Math.min(0.6, seconds * 0.15);
  const fadeOutSeconds = Math.min(3.0, seconds * 0.25);

  for (let i = 0; i < totalFrames; i++) {
    const t = i / rate;
    const isLast = i === totalFrames - 1;
    const fade = isLast
      ? 0
      : Math.max(
          0,
          Math.min(1, t / fadeInSeconds, (seconds - t) / fadeOutSeconds),
        );
    const loopIdx = i % loopFrames;
    pcm.writeInt16LE(Math.round(left[loopIdx] * fade * scale), i * 4);
    pcm.writeInt16LE(Math.round(right[loopIdx] * fade * scale), i * 4 + 2);
  }
  return pcm;
}
