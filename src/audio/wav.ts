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

export interface WavInspectionOptions {
  readonly allowInconsistentByteRate?: boolean;
  readonly silenceThreshold?: number;
}

export interface WavInspection {
  readonly sampleRate: number;
  readonly channels: 1 | 2;
  readonly bitsPerSample: 16;
  readonly durationSeconds: number;
  readonly peak: number;
  readonly peakDbfs: number;
  readonly leadingSilenceSeconds: number;
  readonly trailingSilenceSeconds: number;
  readonly silentFrameRatio: number;
  readonly headerWarnings: readonly string[];
}

// Read-only PCM WAV inspector supporting mono/stereo and optional header warnings.
export function inspectWav(
  wav: Buffer,
  options?: WavInspectionOptions,
): WavInspection {
  const invalid = () => fail("INVALID_PCM_WAV", 8);
  const tag = (i: number) => wav.toString("latin1", i, i + 4);
  if (
    wav.length < 44 ||
    tag(0) !== "RIFF" ||
    tag(8) !== "WAVE" ||
    wav.readUInt32LE(4) !== wav.length - 8
  ) {
    return invalid();
  }
  const silenceThreshold = options?.silenceThreshold ?? 32;
  let rate = 0;
  let channels: 1 | 2 = 1;
  let blockAlign = 0;
  let dataStart = 0;
  let dataSize = 0;
  const warnings: string[] = [];

  for (let offset = 12; offset < wav.length;) {
    if (offset + 8 > wav.length) return invalid();
    const n = wav.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = start + n;
    if (end + (n % 2) > wav.length) return invalid();
    switch (tag(offset)) {
      case "fmt ": {
        if (rate || n < 16 || wav.readUInt16LE(start) !== 1) return invalid();
        const ch = wav.readUInt16LE(start + 2);
        const align = wav.readUInt16LE(start + 12);
        const bits = wav.readUInt16LE(start + 14);
        if ((ch !== 1 && ch !== 2) || bits !== 16 || align !== ch * 2) {
          return invalid();
        }
        rate = wav.readUInt32LE(start + 4);
        channels = ch;
        blockAlign = align;
        if (rate < 8000 || rate > 192000) return invalid();
        const byteRate = wav.readUInt32LE(start + 8);
        if (byteRate !== rate * blockAlign) {
          if (options?.allowInconsistentByteRate) {
            warnings.push("INCONSISTENT_BYTE_RATE");
          } else {
            return invalid();
          }
        }
        break;
      }
      case "data":
        if (!rate || dataSize || !n || n % blockAlign !== 0) return invalid();
        dataStart = start;
        dataSize = n;
        break;
    }
    offset = end + (n % 2);
  }
  if (!dataSize) return invalid();

  const totalFrames = dataSize / blockAlign;
  let peak = 0;
  let firstActive = -1;
  let lastActive = -1;
  let silentFrames = 0;
  for (let frame = 0; frame < totalFrames; frame++) {
    let framePeak = 0;
    const base = dataStart + frame * blockAlign;
    for (let ch = 0; ch < channels; ch++) {
      const sample = Math.abs(wav.readInt16LE(base + ch * 2));
      if (sample > framePeak) framePeak = sample;
    }
    if (framePeak > peak) peak = framePeak;
    if (framePeak <= silenceThreshold) {
      silentFrames += 1;
    } else {
      if (firstActive === -1) firstActive = frame;
      lastActive = frame;
    }
  }
  if (!peak) return invalid();

  const leadingSilenceSeconds =
    firstActive === -1 ? totalFrames / rate : firstActive / rate;
  const trailingSilenceSeconds =
    lastActive === -1
      ? totalFrames / rate
      : (totalFrames - 1 - lastActive) / rate;
  return {
    sampleRate: rate,
    channels,
    bitsPerSample: 16,
    durationSeconds: totalFrames / rate,
    peak,
    peakDbfs: Number((20 * Math.log10(peak / 32768)).toFixed(2)),
    leadingSilenceSeconds: Number(leadingSilenceSeconds.toFixed(6)),
    trailingSilenceSeconds: Number(trailingSilenceSeconds.toFixed(6)),
    silentFrameRatio: Number((silentFrames / totalFrames).toFixed(6)),
    headerWarnings: warnings,
  };
}

export function measureActiveSpeechRmsDbfs(
  wav: Buffer,
  options?: WavInspectionOptions,
): number {
  const invalid = () => fail("INVALID_PCM_WAV", 8);
  const tag = (i: number) => wav.toString("latin1", i, i + 4);
  if (
    wav.length < 44 ||
    tag(0) !== "RIFF" ||
    tag(8) !== "WAVE" ||
    wav.readUInt32LE(4) !== wav.length - 8
  ) {
    return invalid();
  }
  const activeThreshold = 185; // ~ -45 dBFS
  let rate = 0;
  let channels: 1 | 2 = 1;
  let blockAlign = 0;
  let dataStart = 0;
  let dataSize = 0;

  for (let offset = 12; offset < wav.length;) {
    if (offset + 8 > wav.length) return invalid();
    const n = wav.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = start + n;
    if (end + (n % 2) > wav.length) return invalid();
    switch (tag(offset)) {
      case "fmt ": {
        if (rate || n < 16 || wav.readUInt16LE(start) !== 1) return invalid();
        const ch = wav.readUInt16LE(start + 2);
        const align = wav.readUInt16LE(start + 12);
        const bits = wav.readUInt16LE(start + 14);
        if ((ch !== 1 && ch !== 2) || bits !== 16 || align !== ch * 2) {
          return invalid();
        }
        rate = wav.readUInt32LE(start + 4);
        channels = ch;
        blockAlign = align;
        if (rate < 8000 || rate > 192000) return invalid();
        const byteRate = wav.readUInt32LE(start + 8);
        if (
          byteRate !== rate * blockAlign &&
          !options?.allowInconsistentByteRate
        ) {
          return invalid();
        }
        break;
      }
      case "data":
        if (!rate || dataSize || !n || n % blockAlign !== 0) return invalid();
        dataStart = start;
        dataSize = n;
        break;
    }
    offset = end + (n % 2);
  }
  if (!dataSize) return invalid();

  const totalFrames = dataSize / blockAlign;
  let activeSumSq = 0;
  let activeSamples = 0;
  let allSumSq = 0;
  let peak = 0;
  for (let frame = 0; frame < totalFrames; frame++) {
    let framePeak = 0;
    let frameSumSq = 0;
    const base = dataStart + frame * blockAlign;
    for (let ch = 0; ch < channels; ch++) {
      const sample = wav.readInt16LE(base + ch * 2);
      const abs = Math.abs(sample);
      if (abs > framePeak) framePeak = abs;
      const norm = sample / 32768;
      frameSumSq += norm * norm;
    }
    if (framePeak > peak) peak = framePeak;
    allSumSq += frameSumSq;
    if (framePeak > activeThreshold) {
      activeSumSq += frameSumSq;
      activeSamples += channels;
    }
  }
  if (!peak) return invalid();

  const rms =
    activeSamples > 0
      ? Math.sqrt(activeSumSq / activeSamples)
      : Math.sqrt(allSumSq / (totalFrames * channels));
  return Number((20 * Math.log10(rms)).toFixed(2));
}

export function computeSceneGainDb(
  activeRmsDbfs: number,
  targetRmsDbfs = -16.0,
  minDb = -6,
  maxDb = 6,
): number {
  if (
    !Number.isFinite(activeRmsDbfs) ||
    !Number.isFinite(targetRmsDbfs) ||
    !Number.isFinite(minDb) ||
    !Number.isFinite(maxDb) ||
    minDb > maxDb
  ) {
    fail("INVALID_AUDIO_GAIN", 10);
  }
  const delta = targetRmsDbfs - activeRmsDbfs;
  if (Math.abs(delta) < 0.25) return 0;
  return Number(Math.min(maxDb, Math.max(minDb, delta)).toFixed(2));
}
