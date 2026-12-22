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

const MOOD_MELODY_OFFSETS: Readonly<
  Record<
    MusicMood,
    readonly (readonly [
      beatOffset: number,
      noteIndex: number,
      octaveShift: number,
      gain: number,
    ])[]
  >
> = {
  // Gentle 6/8 lullaby motifs (beats in [0, 6) per 4.0s bar).
  WARM: [
    [0, 3, 12, 0.24],
    [2, 2, 12, 0.18],
    [3, 1, 12, 0.19],
    [5, 2, 12, 0.16],
  ],
  HAPPY: [
    [0, 2, 12, 0.22],
    [1.5, 3, 12, 0.19],
    [3, 1, 12, 0.18],
    [4.5, 3, 12, 0.17],
  ],
  SAD: [
    [0, 3, 12, 0.21],
    [2.5, 1, 12, 0.18],
    [4, 2, 12, 0.17],
  ],
  MYSTERIOUS: [
    [0, 3, 12, 0.19],
    [2, 1, 12, 0.17],
    [4.5, 2, 12, 0.16],
  ],
  ADVENTURE: [
    [0, 2, 12, 0.22],
    [1.5, 3, 12, 0.2],
    [3, 2, 12, 0.18],
    [4.5, 1, 12, 0.17],
  ],
  EMOTIONAL: [
    [0, 3, 12, 0.23],
    [2, 2, 12, 0.19],
    [3.5, 1, 12, 0.18],
    [5, 3, 12, 0.15],
  ],
};

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

// Synthesizes a seamless 16s 6/8 bedtime lullaby loop (warm stereo pad + felt piano + music-box celesta + hall echo)
// and tiles it smoothly to the exact requested duration.
export function storyMusic(seconds: number, mood: MusicMood = "WARM"): Buffer {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    fail("INVALID_MUSIC_DURATION", 10);
  }
  const parsedMood = musicMoodSchema.safeParse(mood);
  if (!parsedMood.success) fail("INVALID_MUSIC_MOOD", 10);

  const rate = 48000;
  const barSeconds = 4;
  const loopSeconds = 16;
  const loopFrames = loopSeconds * rate;
  const beatSeconds = barSeconds / 6;
  const left = new Float64Array(loopFrames);
  const right = new Float64Array(loopFrames);
  const chords = MOOD_CHORDS[parsedMood.data];
  const melodyMotif = MOOD_MELODY_OFFSETS[parsedMood.data];

  // 1. Warm continuous stereo breathing pad (4 bars × 4s, raised-cosine overlapped envelope for zero clicks).
  const padDuration = barSeconds + 0.8;
  const padFrames = Math.round(padDuration * rate);
  const padVoices: readonly [number, number][] = [
    [0, 0.48],
    [1, 0.3],
    [2, 0.24],
  ];
  for (let c = 0; c < chords.length; c++) {
    const barStartFrame = Math.round((c * barSeconds - 0.4) * rate);
    const notes = chords[c];
    for (const [noteIdx, voiceGain] of padVoices) {
      const baseHz = midiToHz(notes[noteIdx]);
      const hzL = baseHz - 0.18;
      const hzR = baseHz + 0.18;
      const wL = (2 * Math.PI * hzL) / rate;
      const wR = (2 * Math.PI * hzR) / rate;
      const lfoStep = (2 * Math.PI * 2) / loopFrames;
      for (let i = 0; i < padFrames; i++) {
        const idx =
          (((barStartFrame + i) % loopFrames) + loopFrames) % loopFrames;
        const env = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / padFrames);
        const breath = 0.9 + 0.1 * Math.sin(lfoStep * idx);
        const amp = voiceGain * env * breath;
        left[idx] += amp * (Math.sin(wL * i) + 0.08 * Math.sin(2 * wL * i));
        right[idx] += amp * (Math.sin(wR * i) + 0.08 * Math.sin(2 * wR * i));
      }
    }
  }

  // 2. Soft felt piano 6/8 rocking accompaniment: [root, fifth, third, high, third, fifth].
  const pianoPattern = [0, 1, 2, 3, 2, 1] as const;
  const pianoDuration = 3.2;
  const pianoFrames = Math.round(pianoDuration * rate);
  for (let c = 0; c < chords.length; c++) {
    const barStart = c * barSeconds;
    const notes = chords[c];
    for (let b = 0; b < pianoPattern.length; b++) {
      const midi = notes[pianoPattern[b]];
      const hz = midiToHz(midi);
      const startFrame = Math.round((barStart + b * beatSeconds) * rate);
      const beatGain = b === 0 ? 0.16 : b === 3 ? 0.13 : 0.1;
      const pan = b === 0 ? -0.06 : (b % 2 === 0 ? -1 : 1) * 0.16;
      const gainL = beatGain * (1 - pan);
      const gainR = beatGain * (1 + pan);
      const w = (2 * Math.PI * hz) / rate;
      for (let i = 0; i < pianoFrames; i++) {
        const t = i / rate;
        const idx = (startFrame + i) % loopFrames;
        const taper = t > pianoDuration - 0.15 ? (pianoDuration - t) / 0.15 : 1;
        const env = (1 - Math.exp(-t * 28)) * Math.exp(-t * 1.05) * taper;
        const phase = w * i;
        const s =
          env *
          (Math.sin(phase) +
            0.2 * Math.sin(2 * phase) * Math.exp(-t * 2.6) +
            0.04 * Math.sin(3 * phase) * Math.exp(-t * 4.5));
        left[idx] += s * gainL;
        right[idx] += s * gainR;
      }
    }
  }

  // 3. Delicate music-box / celesta lullaby melody (one octave higher, subtle gentle contour).
  const bellDuration = 3.0;
  const bellFrames = Math.round(bellDuration * rate);
  for (let c = 0; c < chords.length; c++) {
    const barStart = c * barSeconds;
    const notes = chords[c];
    // Vary the final bar softly so the 16s phrase resolves calmly back to bar 1.
    const barMotif =
      c === chords.length - 1
        ? [
            [0, 3, 12, 0.2],
            [2.5, 2, 12, 0.15],
          ]
        : melodyMotif;
    for (let m = 0; m < barMotif.length; m++) {
      const [beatOffset, noteIdx, octaveShift, gain] = barMotif[m];
      // Slight gentle cadence variation on bar 2 (index 1).
      const resolvedIdx =
        c === 1 && m === 0 ? Math.min(notes.length - 1, noteIdx) : noteIdx;
      const midi = notes[resolvedIdx] + octaveShift;
      const hz = midiToHz(midi);
      const startFrame = Math.round(
        (barStart + beatOffset * beatSeconds) * rate,
      );
      const pan = (m % 2 === 0 ? 1 : -1) * 0.26;
      const gainL = gain * 0.72 * (1 - pan);
      const gainR = gain * 0.72 * (1 + pan);
      const w = (2 * Math.PI * hz) / rate;
      for (let i = 0; i < bellFrames; i++) {
        const t = i / rate;
        const idx = (startFrame + i) % loopFrames;
        const taper = t > bellDuration - 0.15 ? (bellDuration - t) / 0.15 : 1;
        const env = (1 - Math.exp(-t * 45)) * Math.exp(-t * 1.25) * taper;
        const phase = w * i;
        const s =
          env *
          (Math.sin(phase) +
            0.16 * Math.sin(2 * phase) * Math.exp(-t * 2.8) +
            0.05 * Math.sin(3.99 * phase) * Math.exp(-t * 5.5));
        left[idx] += s * gainL;
        right[idx] += s * gainR;
      }
    }
  }

  // 4. Seamless circular stereo hall echo (2-tap cross-channel delay).
  const tap1 = Math.round(0.33 * rate);
  const tap2 = Math.round(0.67 * rate);
  const wetLeft = new Float64Array(loopFrames);
  const wetRight = new Float64Array(loopFrames);
  for (let i = 0; i < loopFrames; i++) {
    const src1 = (i - tap1 + loopFrames) % loopFrames;
    const src2 = (i - tap2 + loopFrames) % loopFrames;
    wetLeft[i] = left[i] + 0.2 * right[src1] + 0.1 * left[src2];
    wetRight[i] = right[i] + 0.2 * left[src1] + 0.1 * right[src2];
  }

  // Soft warm saturation to tame transient spikes before peak normalization.
  let rawPeak = 0;
  for (let i = 0; i < loopFrames; i++) {
    const a = Math.abs(wetLeft[i]);
    const b = Math.abs(wetRight[i]);
    if (a > rawPeak) rawPeak = a;
    if (b > rawPeak) rawPeak = b;
  }
  const drive = rawPeak > 0 ? 1.8 / rawPeak : 0;
  let loopPeak = 0;
  for (let i = 0; i < loopFrames; i++) {
    wetLeft[i] = Math.tanh(wetLeft[i] * drive);
    wetRight[i] = Math.tanh(wetRight[i] * drive);
    const a = Math.abs(wetLeft[i]);
    const b = Math.abs(wetRight[i]);
    if (a > loopPeak) loopPeak = a;
    if (b > loopPeak) loopPeak = b;
  }
  const scale = loopPeak > 0 ? 2800 / loopPeak : 0;

  // Pre-quantize the 16s loop once for fast tiling on 600s bedtime episodes.
  const loopL = new Int16Array(loopFrames);
  const loopR = new Int16Array(loopFrames);
  for (let i = 0; i < loopFrames; i++) {
    loopL[i] = Math.round(wetLeft[i] * scale);
    loopR[i] = Math.round(wetRight[i] * scale);
  }

  const totalFrames = Math.ceil(Number(seconds.toFixed(6)) * rate);
  const pcm = Buffer.alloc(totalFrames * 4);
  const fadeInFrames = Math.max(
    1,
    Math.round(Math.min(0.8, seconds * 0.15) * rate),
  );
  const fadeOutFrames = Math.max(
    1,
    Math.round(Math.min(3.5, seconds * 0.25) * rate),
  );
  const fadeOutStart = totalFrames - fadeOutFrames;

  for (let i = 0; i < totalFrames; i++) {
    const loopIdx = i % loopFrames;
    if (i === totalFrames - 1) {
      pcm.writeInt16LE(0, i * 4);
      pcm.writeInt16LE(0, i * 4 + 2);
    } else if (i < fadeInFrames) {
      const fade = i / fadeInFrames;
      pcm.writeInt16LE(Math.round(loopL[loopIdx] * fade), i * 4);
      pcm.writeInt16LE(Math.round(loopR[loopIdx] * fade), i * 4 + 2);
    } else if (i >= fadeOutStart) {
      const fade = (totalFrames - 1 - i) / fadeOutFrames;
      pcm.writeInt16LE(Math.round(loopL[loopIdx] * fade), i * 4);
      pcm.writeInt16LE(Math.round(loopR[loopIdx] * fade), i * 4 + 2);
    } else {
      pcm.writeInt16LE(loopL[loopIdx], i * 4);
      pcm.writeInt16LE(loopR[loopIdx], i * 4 + 2);
    }
  }
  return pcm;
}
