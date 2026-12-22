import { z } from "zod";
import type { Job } from "../domain.js";
import { fail } from "../errors.js";

export const STORY_PRESET_NAMES = ["STORY_BEDTIME", "STORY_SHORT"] as const;
export const storyPresetSchema = z.enum(STORY_PRESET_NAMES);
export type StoryPresetName = z.infer<typeof storyPresetSchema>;

export interface VoicePresetSpec {
  readonly id: string;
  readonly status: "OWNER_APPROVED_DEFAULT";
  readonly approvedAt: string;
  readonly referenceJobId: string;
  readonly referenceVersion: string;
  readonly provider: "google-ai-studio";
  readonly model: string;
  readonly voiceName: string;
  readonly language: "th-TH";
  readonly deliveryMode: "CONTINUOUS_PASS_SLICED";
  readonly stylePrompt: string;
  readonly perSceneStylePrompt: string;
  readonly slicingDefaults: {
    readonly paragraphSeparator: string;
    readonly silenceDetectNoiseDb: number;
    readonly silenceDetectMinDurationSeconds: number;
    readonly leadPadSeconds: number;
    readonly trailPadSeconds: number;
    readonly fadeSeconds: number;
    readonly sampleRate: number;
    readonly channels: 1;
  };
  readonly levelingDefaults: {
    readonly targetActiveSpeechRmsDbfs: number;
    readonly deadbandDb: number;
    readonly clampMinDb: number;
    readonly clampMaxDb: number;
  };
  readonly verifiedMetrics: {
    readonly cpsRange: string;
    readonly integratedLufs: number;
    readonly lraLu: number;
    readonly truePeakDbfs: number;
  };
}

export const BEDTIME_VOICE_PRESET = {
  id: "BEDTIME_AOEDE_NATURAL_V1",
  status: "OWNER_APPROVED_DEFAULT",
  approvedAt: "2026-12-22",
  referenceJobId: "CT-006",
  referenceVersion: "v5",
  provider: "google-ai-studio",
  model: "gemini-2.5-flash-preview-tts",
  voiceName: "Aoede",
  language: "th-TH",
  deliveryMode: "CONTINUOUS_PASS_SLICED",
  stylePrompt:
    "Speak in natural, warm, gentle, and softly bright Central Thai like a caring storyteller reading a bedtime picture book to a child sitting beside you. Keep one natural, flowing, unhurried conversational rhythm throughout the entire story (never stiff, never rushed, never dragging or overly dramatic). Breathe naturally, keep a gentle smiling warmth, and leave a clear calm pause of about 1 second of silence at every blank line between paragraphs without reading any symbols aloud:",
  perSceneStylePrompt:
    "Speak in natural, warm, gentle, and softly bright Central Thai like a caring storyteller reading a bedtime picture book to a child sitting beside you. Keep one natural, flowing, unhurried conversational rhythm (never stiff, never rushed, never dragging or overly dramatic), breathe naturally, and keep a gentle smiling warmth without reading any symbols aloud:",
  slicingDefaults: {
    paragraphSeparator: "\n\n\n",
    silenceDetectNoiseDb: -38,
    silenceDetectMinDurationSeconds: 0.25,
    leadPadSeconds: 0.18,
    trailPadSeconds: 0.25,
    fadeSeconds: 0.015,
    sampleRate: 24000,
    channels: 1,
  },
  levelingDefaults: {
    targetActiveSpeechRmsDbfs: -16.0,
    deadbandDb: 0.25,
    clampMinDb: -6,
    clampMaxDb: 6,
  },
  verifiedMetrics: {
    cpsRange: "9.9–12.2",
    integratedLufs: -17.9,
    lraLu: 2.5,
    truePeakDbfs: -4.8,
  },
} as const satisfies VoicePresetSpec;

export function buildBedtimeVoiceStylePrompt(options?: {
  readonly continuous?: boolean;
  readonly pronunciationNotes?: string;
}): string {
  const base =
    options?.continuous === false
      ? BEDTIME_VOICE_PRESET.perSceneStylePrompt
      : BEDTIME_VOICE_PRESET.stylePrompt;
  const notes = options?.pronunciationNotes?.trim();
  if (!notes) return base;
  return base.replace(/:$/, `. Pronunciation: ${notes}:`);
}

export const SUNRISE_REFERENCE = {
  id: "SUNRISE_CT004_REFERENCE",
  role: "HISTORICAL_REFERENCE_ONLY",
  jobId: "CT-004",
  voiceReference: "Manual Tova WAV",
  musicReference: "Sunrise 96 BPM soft bell/pad",
  subtitleStyle: "STYLE_E",
  loudnessReferenceLufs: -16.4,
  peakReferenceDbtp: -3.2,
  note: "Historical accepted reference from Step 10. Not a FACT production mode and must not trigger rerendering CT-004.",
} as const;

export interface StoryArcBeat {
  readonly phase: string;
  readonly startSeconds: number;
  readonly endSeconds: number;
  readonly goal: string;
}

export interface SubtitleStyleSpec {
  readonly baseStyle: "STYLE_E";
  readonly fontReference: "Sukhumvit Set";
  readonly playResX: number;
  readonly playResY: number;
  readonly maxLinesPerPage: 2;
  readonly maxGraphemesPerLine: number;
  readonly safeMarginX: number;
  readonly safeMarginBottom: number;
  readonly wordSegmentation: "Intl.Segmenter(th)";
}

export interface StoryPreset {
  readonly id: StoryPresetName;
  readonly role: "PRIMARY_FULL_EPISODE" | "PROMO_SHORT_CLIP";
  readonly implementationStatus: "contract_only";
  readonly language: "th-TH";
  readonly width: number;
  readonly height: number;
  readonly aspectRatio: "16:9" | "9:16";
  readonly fps: 30;
  readonly container: "mp4";
  readonly videoCodec: "h264";
  readonly audioCodec: "aac";
  readonly audioSampleRate: 48000;
  readonly audioChannels: 2;
  readonly targetDurationSeconds: number;
  readonly recommendedMinSeconds: number;
  readonly recommendedMaxSeconds: number;
  readonly targetSceneCount: {
    readonly min: number;
    readonly max: number;
    readonly exampleCount: number;
    readonly exampleSceneSeconds: number;
  };
  readonly defaultMotion: "SLOW_ZOOM_IN";
  readonly defaultTransition: "CROSSFADE";
  readonly defaultMusicMood: "WARM";
  readonly defaultVoicePreset: VoicePresetSpec;
  readonly bgmStyle: string;
  readonly loudnessTargetLufs: number;
  readonly maxTruePeakDbtp: number;
  readonly allowLoudEndCta: false;
  readonly subtitleStyle: SubtitleStyleSpec;
  readonly storyArcGuide?: readonly StoryArcBeat[];
  readonly promoRules?: {
    readonly initialShortsPerEpisode: 1;
    readonly hookWithinSeconds: 3;
    readonly preserveEndingForFullEpisode: true;
    readonly allowFabricatedLinks: false;
    readonly closeWithTitleAndYoutubeInvite: true;
    readonly requiresSeparateJobIdForDelivery: true;
  };
}

export const STORY_PRESETS: Readonly<Record<StoryPresetName, StoryPreset>> = {
  STORY_BEDTIME: {
    id: "STORY_BEDTIME",
    role: "PRIMARY_FULL_EPISODE",
    implementationStatus: "contract_only",
    language: "th-TH",
    width: 1920,
    height: 1080,
    aspectRatio: "16:9",
    fps: 30,
    container: "mp4",
    videoCodec: "h264",
    audioCodec: "aac",
    audioSampleRate: 48000,
    audioChannels: 2,
    targetDurationSeconds: 600,
    recommendedMinSeconds: 480,
    recommendedMaxSeconds: 720,
    targetSceneCount: {
      min: 20,
      max: 30,
      exampleCount: 24,
      exampleSceneSeconds: 25,
    },
    defaultMotion: "SLOW_ZOOM_IN",
    defaultTransition: "CROSSFADE",
    defaultMusicMood: "WARM",
    defaultVoicePreset: BEDTIME_VOICE_PRESET,
    bgmStyle: "Soft Piano / Ambient",
    loudnessTargetLufs: -17,
    maxTruePeakDbtp: -2,
    allowLoudEndCta: false,
    subtitleStyle: {
      baseStyle: "STYLE_E",
      fontReference: "Sukhumvit Set",
      playResX: 1920,
      playResY: 1080,
      maxLinesPerPage: 2,
      maxGraphemesPerLine: 34,
      safeMarginX: 120,
      safeMarginBottom: 96,
      wordSegmentation: "Intl.Segmenter(th)",
    },
    storyArcGuide: [
      {
        phase: "Opening Hook",
        startSeconds: 0,
        endSeconds: 30,
        goal: "Open with a gentle question within the first 3 seconds",
      },
      {
        phase: "Character Introduction",
        startSeconds: 30,
        endSeconds: 120,
        goal: "Introduce main characters and calm bedtime setting",
      },
      {
        phase: "Journey",
        startSeconds: 120,
        endSeconds: 300,
        goal: "Begin the gentle journey with atmospheric imagery",
      },
      {
        phase: "Obstacle",
        startSeconds: 300,
        endSeconds: 450,
        goal: "Encounter a meaningful, calm-paced obstacle or mystery",
      },
      {
        phase: "Resolution",
        startSeconds: 450,
        endSeconds: 540,
        goal: "Resolve the conflict thoughtfully with warmth",
      },
      {
        phase: "Warm Ending",
        startSeconds: 540,
        endSeconds: 580,
        goal: "Close the story gently with comforting imagery",
      },
      {
        phase: "Goodnight Fade",
        startSeconds: 580,
        endSeconds: 600,
        goal: "Say goodnight and fade audio softly with no loud CTA",
      },
    ],
  },
  STORY_SHORT: {
    id: "STORY_SHORT",
    role: "PROMO_SHORT_CLIP",
    implementationStatus: "contract_only",
    language: "th-TH",
    width: 1080,
    height: 1920,
    aspectRatio: "9:16",
    fps: 30,
    container: "mp4",
    videoCodec: "h264",
    audioCodec: "aac",
    audioSampleRate: 48000,
    audioChannels: 2,
    targetDurationSeconds: 45,
    recommendedMinSeconds: 30,
    recommendedMaxSeconds: 60,
    targetSceneCount: {
      min: 3,
      max: 10,
      exampleCount: 6,
      exampleSceneSeconds: 7.5,
    },
    defaultMotion: "SLOW_ZOOM_IN",
    defaultTransition: "CROSSFADE",
    defaultMusicMood: "WARM",
    defaultVoicePreset: BEDTIME_VOICE_PRESET,
    bgmStyle: "Soft Piano / Ambient (promo excerpt)",
    loudnessTargetLufs: -16.5,
    maxTruePeakDbtp: -2,
    allowLoudEndCta: false,
    subtitleStyle: {
      baseStyle: "STYLE_E",
      fontReference: "Sukhumvit Set",
      playResX: 1080,
      playResY: 1920,
      maxLinesPerPage: 2,
      maxGraphemesPerLine: 22,
      safeMarginX: 56,
      safeMarginBottom: 370,
      wordSegmentation: "Intl.Segmenter(th)",
    },
    promoRules: {
      initialShortsPerEpisode: 1,
      hookWithinSeconds: 3,
      preserveEndingForFullEpisode: true,
      allowFabricatedLinks: false,
      closeWithTitleAndYoutubeInvite: true,
      requiresSeparateJobIdForDelivery: true,
    },
  },
};

export function getStoryPreset(name: StoryPresetName): StoryPreset {
  const parsed = storyPresetSchema.safeParse(name);
  if (!parsed.success) fail("INVALID_STORY_PRESET", 2);
  return STORY_PRESETS[parsed.data];
}

export function presetWarnings(job: Job, preset: StoryPreset): string[] {
  const warnings: string[] = [];
  if (
    job.Duration < preset.recommendedMinSeconds ||
    job.Duration > preset.recommendedMaxSeconds
  ) {
    warnings.push(
      `Duration ${job.Duration}s outside ${preset.id} recommended range ${preset.recommendedMinSeconds}–${preset.recommendedMaxSeconds}s (target ${preset.targetDurationSeconds}s)`,
    );
  }
  if (
    job.Scenes_JSON.length < preset.targetSceneCount.min ||
    job.Scenes_JSON.length > preset.targetSceneCount.max
  ) {
    warnings.push(
      `Scene count ${job.Scenes_JSON.length} outside ${preset.id} typical range ${preset.targetSceneCount.min}–${preset.targetSceneCount.max}`,
    );
  }
  warnings.push(
    "Review Thai narration timing, character consistency, facts and source rights",
  );
  return warnings;
}
