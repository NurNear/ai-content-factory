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
