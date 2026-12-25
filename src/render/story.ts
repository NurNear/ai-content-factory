import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rmdir,
  stat,
  lstat,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { deflateSync } from "node:zlib";
import {
  computeSceneGainDb,
  measureActiveSpeechRmsDbfs,
} from "../audio/wav.js";
import { fail } from "../errors.js";
import type { CaptionCue } from "../media/captions.js";
import {
  getStoryPreset,
  type StoryPreset,
  type StoryPresetName,
} from "../presets/storybook.js";
import { sha256Hex } from "../story/manifest.js";
import type {
  MotionEffect,
  MusicMood,
  TransitionEffect,
} from "../story/schema.js";
import { storyGraph, type StoryGraphSfx } from "./graph.js";
import { storyMusic } from "./music.js";
import { storyOverlay } from "./overlay.js";
import { checkOutput, type OutputVideoProfile } from "./quality.js";
import { storyTimeline } from "./timeline.js";

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

export function createSolidPng(
  width: number,
  height: number,
  rgb: readonly [number, number, number],
): Buffer {
  if (
    !Number.isInteger(width) ||
    width <= 0 ||
    !Number.isInteger(height) ||
    height <= 0
  ) {
    fail("INVALID_IMAGE_DIMENSIONS", 10);
  }
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0; // filter type none
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 3;
      raw[px] = rgb[0];
      raw[px + 1] = rgb[1];
      raw[px + 2] = rgb[2];
    }
  }
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export function createToneWav(
  seconds: number,
  hz = 220,
  sampleRate = 24000,
): Buffer {
  if (
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    !Number.isFinite(hz) ||
    hz <= 0
  ) {
    fail("INVALID_AUDIO_FIXTURE", 10);
  }
  const frames = Math.ceil(Number(seconds.toFixed(6)) * sampleRate);
  const dataSize = frames * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < frames; i++) {
    const t = i / sampleRate;
    const env = Math.max(0, Math.min(1, t / 0.08, (seconds - t) / 0.12));
    const sample = Math.round(Math.sin(2 * Math.PI * hz * t) * env * 6500);
    buf.writeInt16LE(sample, 44 + i * 2);
  }
  return buf;
}

async function runTool(
  name: "ffmpeg" | "ffprobe",
  args: string[],
  cwd: string,
) {
  try {
    return await promisify(execFile)(
      resolve(".tools", name),
      ["-hide_banner", ...args],
      { cwd, timeout: 1_200_000, maxBuffer: 16 * 1024 * 1024 },
    );
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") {
      fail("LOCAL_MEDIA_TOOLS_REQUIRED", 10);
    }
    return fail(name === "ffmpeg" ? "FFMPEG_FAILED" : "FFPROBE_FAILED", 10);
  }
}

export interface LocalStorySceneInput {
  readonly id: number;
  readonly imageFile?: string;
  readonly videoFile?: string;
  readonly audioFile?: string;
  readonly voice: string;
  readonly durationSeconds: number;
  readonly pauseAfterSeconds?: number;
  readonly motion: MotionEffect;
  readonly transition: TransitionEffect;
  readonly focalX?: number;
  readonly focalY?: number;
  readonly aiLabeled?: boolean;
  readonly timingEstimated?: boolean;
}

export interface LocalStoryRenderOptions {
  readonly workDir: string;
  readonly outputName: string;
  readonly preset: StoryPreset;
  readonly scenes: readonly LocalStorySceneInput[];
  readonly singleAudioFile?: string;
  readonly musicMood?: MusicMood | null;
  readonly sfx?: readonly (StoryGraphSfx & { readonly file: string })[];
  readonly reviewedCues?: readonly CaptionCue[];
  readonly crossfadeFrames?: number;
}

export async function renderStoryLocal(options: LocalStoryRenderOptions) {
  const { preset, workDir, scenes } = options;
  if (!/^[A-Za-z0-9._-]+\.mp4$/.test(options.outputName)) {
    fail("INVALID_OUTPUT_NAME", 10);
  }
  if (scenes.some((s) => Boolean(s.imageFile) === Boolean(s.videoFile))) {
    fail("INVALID_SCENE_MEDIA", 10);
  }
  const audioMode = options.singleAudioFile ? "SINGLE_WAV" : "PER_SCENE_WAV";
  if (audioMode === "PER_SCENE_WAV" && scenes.some((s) => !s.audioFile)) {
    fail("MISSING_SCENE_AUDIO", 10);
  }

  const tl = storyTimeline(
    scenes.map((s) => ({
      id: s.id,
      durationSeconds: s.durationSeconds,
      transition: s.transition,
      pauseAfterSeconds: s.pauseAfterSeconds,
      timingEstimated: s.timingEstimated,
    })),
    { fps: preset.fps, crossfadeFrames: options.crossfadeFrames },
  );

  const aiLabelRanges: { fromMs: number; toMs: number }[] = [];
  for (let i = 0; i < scenes.length; i++) {
    if (scenes[i].aiLabeled) {
      aiLabelRanges.push({
        fromMs: Math.round((tl.shots[i].baseStartFrame / tl.fps) * 1000),
        toMs: Math.round((tl.shots[i].baseEndFrame / tl.fps) * 1000),
      });
    }
  }

  const subtitleName = "captions.ass";
  const ass = storyOverlay(
    scenes.map((s) => ({
      voice: s.voice,
      seconds: s.durationSeconds + (s.pauseAfterSeconds ?? 0),
    })),
    preset,
    {
      reviewedCues: options.reviewedCues,
      aiLabelRanges: aiLabelRanges.length ? aiLabelRanges : undefined,
    },
  );
  await writeFile(join(workDir, subtitleName), ass, {
    mode: 0o600,
    flag: "wx",
  });

  const hasMusic = options.musicMood !== null;
  const musicMood = options.musicMood ?? preset.defaultMusicMood;
  const scorePath = join(workDir, "score.pcm");
  if (hasMusic) {
    await writeFile(scorePath, storyMusic(tl.totalSeconds, musicMood), {
      mode: 0o600,
      flag: "wx",
    });
  }

  const sceneGains: (number | undefined)[] =
    audioMode === "PER_SCENE_WAV" && scenes.length >= 2
      ? await Promise.all(
          scenes.map(async (s) => {
            const buf = await readFile(resolve(s.audioFile!));
            const rms = measureActiveSpeechRmsDbfs(buf, {
              allowInconsistentByteRate: true,
            });
            return computeSceneGainDb(rms);
          }),
        )
      : scenes.map(() => undefined);

  const graphResult = storyGraph({
    preset,
    timeline: tl,
    scenes: scenes.map((s, i) => ({
      kind: s.videoFile ? ("video" as const) : ("image" as const),
      motion: s.motion,
      focalX: s.focalX,
      focalY: s.focalY,
      audioGainDb: sceneGains[i],
    })),
    audioMode,
    hasMusic,
    sfx: (options.sfx ?? []).map((item) => ({
      startSeconds: item.startSeconds,
      gainDb: item.gainDb,
    })),
    subtitleFile: subtitleName,
  });

  const partialName = `${options.outputName}.partial.mp4`;
  const partialPath = join(workDir, partialName);
  const finalPath = join(workDir, options.outputName);

  const ffmpegArgs: string[] = [
    "-nostdin",
    "-n",
    "-xerror",
    "-filter_complex_threads",
    "2",
    ...scenes.flatMap((s) =>
      s.videoFile
        ? ["-stream_loop", "-1", "-i", resolve(s.videoFile)]
        : ["-i", resolve(s.imageFile!)],
    ),
    ...(audioMode === "SINGLE_WAV"
      ? ["-i", resolve(options.singleAudioFile!)]
      : scenes.flatMap((s) => ["-i", resolve(s.audioFile!)])),
    ...(hasMusic
      ? ["-f", "s16le", "-ar", "48000", "-ac", "2", "-i", "score.pcm"]
      : []),
    ...(options.sfx ?? []).flatMap((item) => ["-i", resolve(item.file)]),
    "-filter_complex",
    graphResult.filterComplex,
    "-map",
    graphResult.videoMap,
    "-map",
    graphResult.audioMap,
    "-map_metadata",
    "-1",
    "-map_chapters",
    "-1",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "19",
    "-threads",
    "4",
    "-pix_fmt",
    "yuv420p",
    "-r",
    String(preset.fps),
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-movflags",
    "+faststart",
    partialName,
  ];

  try {
    const encode = await runTool("ffmpeg", ffmpegArgs, workDir);
    if (
      !/fontselect:.*(Sukhumvit|Thonburi)/i.test(encode.stderr) ||
      /glyph .*not found/i.test(encode.stderr)
    ) {
      fail("THAI_FONT_UNVERIFIED", 10);
    }
    await chmod(partialPath, 0o600);
    const probe = await runTool(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_streams",
        "-show_format",
        "-of",
        "json",
        partialName,
      ],
      workDir,
    );
    const report = checkOutput(JSON.parse(probe.stdout), tl.totalSeconds, {
      width: preset.width,
      height: preset.height,
      fps: preset.fps,
    });
    const decode = await runTool(
      "ffmpeg",
      [
        "-nostdin",
        "-xerror",
        "-i",
        partialName,
        "-af",
        "volumedetect",
        "-f",
        "null",
        "-",
      ],
      workDir,
    );
    const peakDb = Number(
      decode.stderr.match(/max_volume: ([-.0-9]+) dB/)?.[1],
    );
    if (!Number.isFinite(peakDb) || peakDb <= -35 || peakDb >= 0) {
      fail("INVALID_MIX_LEVEL", 10);
    }
    await rename(partialPath, finalPath);
    return {
      file: finalPath,
      bytes: (await stat(finalPath)).size,
      ...report,
      peakDb,
      decoded: true as const,
      hasEstimatedTiming: tl.hasEstimatedTiming,
    };
  } finally {
    if (hasMusic) {
      await unlink(scorePath).catch(() => {});
    }
  }
}

export async function renderStoryFixture(
  presetName: StoryPresetName = "STORY_BEDTIME",
) {
  const preset = getStoryPreset(presetName);
  const root = ".stories-private";
  await mkdir(root, { recursive: true, mode: 0o700 });
  const lock = join(root, "render.lock");
  try {
    await mkdir(lock, { mode: 0o700 });
  } catch {
    return fail("STORY_RENDER_LOCKED", 10);
  }
  try {
    const workDir = await mkdtemp(join(root, "fixture-"));
    const palette: readonly (readonly [number, number, number])[] = [
      [24, 34, 58],
      [36, 48, 72],
      [48, 42, 66],
    ];
    const voices = [
      "เคยไหมในคืนที่เงียบสงบ ดวงดาวค่อย ๆ ส่องแสง",
      "โคมไฟดวงน้อยพาเราเดินผ่าน ป่าแห่งความฝันแสนอบอุ่น",
      "หลับตาลงช้า ๆ นะ ราตรีสวัสดิ์คืนนี้",
    ];
    const motions: readonly MotionEffect[] = [
      "SLOW_ZOOM_IN",
      "PAN_RIGHT",
      "KEN_BURNS",
    ];
    const transitions: readonly TransitionEffect[] = [
      "CROSSFADE",
      "FADE",
      "CUT",
    ];
    const frequencies = [220, 261.63, 196];

    const scenes: LocalStorySceneInput[] = [];
    for (let i = 0; i < 3; i++) {
      const imageFile = join(workDir, `scene-${i + 1}.png`);
      const audioFile = join(workDir, `scene-${i + 1}.wav`);
      await writeFile(
        imageFile,
        createSolidPng(preset.width, preset.height, palette[i]),
        { mode: 0o600, flag: "wx" },
      );
      await writeFile(audioFile, createToneWav(2.0, frequencies[i]), {
        mode: 0o600,
        flag: "wx",
      });
      scenes.push({
        id: i + 1,
        imageFile,
        audioFile,
        voice: voices[i],
        durationSeconds: 2.0,
        motion: motions[i],
        transition: transitions[i],
        aiLabeled: i === 0,
      });
    }

    const result = await renderStoryLocal({
      workDir,
      outputName: `fixture-${preset.id.toLowerCase()}.mp4`,
      preset,
      scenes,
      musicMood: "WARM",
    });
    return {
      offlineFixture: true as const,
      productionEnabled: false as const,
      preset: preset.id,
      ...result,
    };
  } finally {
    await rmdir(lock);
  }
}

export async function verifyRenderedMp4(
  filePath: string,
  expectedSeconds: number,
  profile: OutputVideoProfile,
) {
  const resolved = resolve(filePath);
  const info = await lstat(resolved).catch(() => fail("OUTPUT_NOT_FOUND", 10));
  if (!info.isFile()) {
    fail("UNSAFE_ASSET_PATH", 4);
  }
  const bytes = await readFile(resolved);
  const sha256 = sha256Hex(bytes);
  const workDir = dirname(resolved);
  const probe = await runTool(
    "ffprobe",
    ["-v", "error", "-show_streams", "-show_format", "-of", "json", resolved],
    workDir,
  );
  const report = checkOutput(
    JSON.parse(probe.stdout),
    expectedSeconds,
    profile,
  );
  const decode = await runTool(
    "ffmpeg",
    [
      "-nostdin",
      "-xerror",
      "-i",
      resolved,
      "-af",
      "volumedetect",
      "-f",
      "null",
      "-",
    ],
    workDir,
  );
  const peakDb = Number(decode.stderr.match(/max_volume: ([-.0-9]+) dB/)?.[1]);
  if (!Number.isFinite(peakDb) || peakDb <= -35 || peakDb >= 0) {
    fail("INVALID_MIX_LEVEL", 10);
  }
  return {
    file: filePath,
    bytes: info.size,
    sha256,
    ...report,
    peakDb,
    decoded: true as const,
  };
}
