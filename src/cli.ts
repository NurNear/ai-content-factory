import { Command, CommanderError } from "commander";
import { pino } from "pino";
import { id, status } from "./domain.js";
import {
  BEDTIME_VOICE_PRESET,
  storyPresetSchema,
  type StoryPresetName,
} from "./presets/storybook.js";
import { fail, safe, Failure } from "./errors.js";
import { config, geminiConfig, geminiDefaults } from "./config.js";
import { run } from "./jobs.js";
import {
  manualJobStatusSchema,
  type ManualJobStatus,
} from "./google/status.js";
import {
  motionSchema,
  musicMoodSchema,
  safeRelativePathSchema,
  safeSlugSchema,
  type MotionEffect,
  type MusicMood,
} from "./story/schema.js";
export interface StoryMediaExtra {
  readonly execute?: boolean;
  readonly sceneId?: number;
  readonly voiceName?: string;
  readonly stylePrompt?: string;
  readonly artStyle?: string;
  readonly referencePaths?: readonly string[];
  readonly variantId?: string;
  readonly motion?: MotionEffect;
  readonly mood?: MusicMood;
  readonly overwrite?: boolean;
  readonly maxScenes?: number;
  readonly acceptActualTiming?: boolean;
  readonly showAiBadge?: boolean;
  readonly preview?: boolean;
  readonly approveDelivery?: boolean;
  readonly reconcile?: boolean;
}
async function execute(
  name: string,
  key?: string,
  filter?: string,
  extra?: StoryMediaExtra,
) {
  if (name === "story:verify") {
    const { verifyLocalStoryOutput } = await import("./story/production.js");
    return verifyLocalStoryOutput({
      jobId: key!,
      variantId: extra?.variantId,
      mode: extra?.preview ? "preview" : "render",
    });
  }
  if (name === "render:story-fixture")
    return (await import("./render/story.js")).renderStoryFixture(
      (filter as StoryPresetName | undefined) ?? "STORY_BEDTIME",
    );
  if (name === "render:demo")
    return (await import("./render/demo.js")).renderDemo();
  if (name === "subs:demo")
    return (await import("./media/demo.js")).subtitleDemo();
  if (name === "assets:search" || name === "assets:get") {
    const provider = (await import("./media/commons.js")).commons();
    if (name === "assets:get")
      return provider.download(await provider.byId(Number(key)));
    return (await provider.search(key!)).map(
      ({ pageid, title, imageinfo: [v] }) => ({
        pageid,
        title,
        source: v.descriptionurl,
        bytes: v.size,
        width: v.width,
        height: v.height,
        duration: v.duration,
        license: "CC0",
        reviewRequired: true,
      }),
    );
  }
  if (name === "tts:demo") {
    const { demo } = await import("./audio/demo.js");
    const { kanya } = await import("./audio/kanya.js");
    return demo(kanya());
  }
  try {
    process.loadEnvFile(".env");
  } catch {
    fail("MISSING_ENV", 2);
  }
  const c = config(process.env);
  if (name === "drive:setup")
    return (await import("./google/read.js")).deliveryCheck(c, true);
  if (name === "delivery:check")
    return (await import("./google/read.js")).deliveryCheck(c);
  if (name === "drive:check") {
    const { requireFolder, checkFolder } =
      await import("./google/destination.js");
    const folder = requireFolder(c.GOOGLE_DRIVE_OUTPUT_FOLDER_ID);
    const { driveFiles } = await import("./google/read.js");
    const files = await driveFiles(c);
    return checkFolder(folder, (query) => files.get(query));
  }
  if (name === "auth:login") return (await import("./google/auth.js")).login(c);
  if (name === "jobs:set-status") {
    const { createGoogleStatusGateway, updateJobStatus } =
      await import("./google/status.js");
    return updateJobStatus({
      jobId: key!,
      toStatus: filter as ManualJobStatus,
      execute: extra?.execute === true,
      gateway: await createGoogleStatusGateway(c),
    });
  }
  if (name === "story:deliver") {
    const { createGoogleDeliveryGateway } = await import("./google/deliver.js");
    const { localLedger } = await import("./local-ledger.js");
    const { deliverStoryJob } = await import("./story/delivery-service.js");
    return deliverStoryJob({
      jobId: key!,
      variantId: extra?.variantId,
      execute: extra?.execute === true,
      approveDelivery: extra?.approveDelivery === true,
      reconcile: extra?.reconcile === true,
      ledger: localLedger(),
      gateway: await createGoogleDeliveryGateway(c),
    });
  }
  if (
    name === "story:prepare" ||
    name === "story:validate" ||
    name === "story:preview" ||
    name === "story:render"
  ) {
    const { parseJob } = await import("./domain.js");
    const api = await (await import("./google/read.js")).connect(c);
    await api.tabs();
    const rows = await api.jobs();
    // Validate Settings safety once per invocation without mutating Sheets.
    await api.reviewSettings();
    const item = rows.find((r) => r.info.Job_ID === key);
    if (!item) fail("NOT_FOUND", 3);
    const job = parseJob(item.raw);
    const prod = await import("./story/production.js");
    if (name === "story:prepare") {
      const defaults = geminiDefaults(process.env);
      return prod.prepareStoryManifest({
        job,
        preset: filter as StoryPresetName,
        variantId: extra?.variantId,
        ttsModel: defaults.ttsModel,
        voiceName: extra?.voiceName ?? defaults.ttsVoice,
        stylePrompt:
          extra?.stylePrompt ?? BEDTIME_VOICE_PRESET.perSceneStylePrompt,
        imageModel: defaults.imageModel,
        artStyle: extra?.artStyle,
        referencePaths: extra?.referencePaths,
        motion: extra?.motion,
        musicMood: extra?.mood,
        showAiBadge: extra?.showAiBadge,
        execute: extra?.execute === true,
        overwrite: extra?.overwrite === true,
      });
    }
    if (name === "story:validate") {
      return prod.validateLocalStory({
        job,
        variantId: extra?.variantId,
      });
    }
    return prod.renderLocalStoryJob({
      job,
      variantId: extra?.variantId,
      mode: name === "story:preview" ? "preview" : "render",
      maxScenes: extra?.maxScenes,
      execute: extra?.execute === true,
      overwrite: extra?.overwrite === true,
      acceptActualTiming: extra?.acceptActualTiming === true,
      showAiBadge: extra?.showAiBadge,
    });
  }
  if (name === "story:audio" || name === "story:assets") {
    const { parseJob } = await import("./domain.js");
    const api = await (await import("./google/read.js")).connect(c);
    await api.tabs();
    const rows = await api.jobs();
    const item = rows.find((r) => r.info.Job_ID === key);
    if (!item) fail("NOT_FOUND", 3);
    const job = parseJob(item.raw);
    const preset = filter as StoryPresetName;
    if (name === "story:audio") {
      const defaults = geminiDefaults(process.env);
      const { runStoryAudio } = await import("./story/media-service.js");
      const shouldExecute = extra?.execute === true;
      const g = shouldExecute ? geminiConfig(process.env) : undefined;
      const model = g?.ttsModel ?? defaults.ttsModel;
      const voiceName = extra?.voiceName ?? g?.ttsVoice ?? defaults.ttsVoice;
      const stylePrompt =
        extra?.stylePrompt ?? BEDTIME_VOICE_PRESET.perSceneStylePrompt;
      const { createGeminiTts } = shouldExecute
        ? await import("./audio/gemini-tts.js")
        : { createGeminiTts: undefined };
      return runStoryAudio({
        job,
        preset,
        model,
        voiceName,
        options: {
          execute: shouldExecute,
          sceneId: extra?.sceneId,
          voiceName,
          stylePrompt,
        },
        createTts:
          shouldExecute && createGeminiTts && g
            ? () =>
                createGeminiTts({
                  apiKey: g.apiKey,
                  model,
                  voiceName,
                  stylePrompt,
                })
            : undefined,
      });
    }
    const defaults = geminiDefaults(process.env);
    const { runStoryAssets } = await import("./story/media-service.js");
    const shouldExecute = extra?.execute === true;
    const g = shouldExecute ? geminiConfig(process.env) : undefined;
    const model = g?.imageModel ?? defaults.imageModel;
    const { createGeminiImageProvider } = shouldExecute
      ? await import("./media/gemini-image.js")
      : { createGeminiImageProvider: undefined };
    return runStoryAssets({
      job,
      preset,
      model,
      options: {
        execute: shouldExecute,
        sceneId: extra?.sceneId,
        artStyle: extra?.artStyle,
        referencePaths: extra?.referencePaths,
      },
      createProvider:
        shouldExecute && createGeminiImageProvider && g
          ? () => createGeminiImageProvider({ apiKey: g.apiKey, model })
          : undefined,
    });
  }
  return run(
    await (await import("./google/read.js")).connect(c),
    name,
    key,
    filter,
  );
}
export async function cli(
  args: string[],
  dispatch = execute,
  out = (s: string) => console.log(s),
  error = (s: string) => pino({ base: null }, process.stderr).error(s),
) {
  const app = new Command()
    .name("acf")
    .description("AI Story Factory — manual on-demand Thai bedtime story CLI")
    .version("1.0.0")
    .exitOverride()
    .configureOutput({ writeOut: out, writeErr: () => {} });
  for (const name of [
    "render:demo",
    "render:story-fixture",
    "subs:demo",
    "assets:search",
    "assets:get",
    "tts:demo",
    "auth:login",
    "auth:test",
    "drive:setup",
    "drive:check",
    "delivery:check",
    "story:plan",
    "story:audio",
    "story:assets",
    "story:prepare",
    "story:validate",
    "story:preview",
    "story:render",
    "story:verify",
    "story:deliver",
    "jobs:list",
    "jobs:get",
    "jobs:validate",
    "jobs:review",
    "jobs:status",
    "jobs:set-status",
    "jobs:render",
  ]) {
    const cmd = app.command(name);
    if (name === "story:plan")
      cmd.description(
        "Plan a read-only bedtime or short story production without creating files",
      );
    if (name === "story:audio")
      cmd.description(
        "Plan or generate per-scene Gemini TTS audio (dry-run by default; --execute calls API)",
      );
    if (name === "story:assets")
      cmd.description(
        "Plan or generate per-scene Gemini AI images (dry-run by default; --execute calls API)",
      );
    if (name === "story:prepare")
      cmd.description(
        "Build a local versioned Story Manifest from cached or manual assets (dry-run default)",
      );
    if (name === "story:validate")
      cmd.description(
        "Read-only verification of local Story Manifest against job and asset SHA-256 hashes",
      );
    if (name === "story:preview")
      cmd.description(
        "Plan or render a local preview MP4 from a validated manifest (dry-run default)",
      );
    if (name === "story:render")
      cmd.description(
        "Plan or render a final local MP4 from a validated manifest (dry-run default)",
      );
    if (name === "story:verify")
      cmd.description(
        "Offline FFprobe, full-decode, and receipt SHA-256 verification of a local MP4",
      );
    if (name === "story:deliver")
      cmd.description(
        "Verify and deliver one approved local MP4 to private Drive + Sheets receipt (dry-run default)",
      );
    if (name === "drive:setup")
      cmd.description("Create or verify one private output folder in My Drive");
    if (name === "delivery:check")
      cmd.description(
        "Read Settings, Logs header and Clips folder metadata only",
      );
    if (name === "drive:check")
      cmd.description(
        "Read configured Drive folder metadata and check add-file capability",
      );
    if (name === "render:demo")
      cmd.description(
        "Render one private offline demo using fixed local media",
      );
    if (name === "render:story-fixture") {
      cmd.description(
        "Render a private offline N-scene story fixture MP4 (16:9 or 9:16)",
      );
      cmd.option(
        "--preset <preset>",
        "Story preset: STORY_BEDTIME (default) or STORY_SHORT",
        (value: string, previous: unknown) => {
          if (
            previous !== undefined ||
            !storyPresetSchema.safeParse(value).success
          )
            fail("USAGE", 2);
          return value;
        },
      );
    }
    if (name === "tts:demo")
      cmd.description("Private macOS Kanya test with synthetic lines only");
    if (name === "jobs:review")
      cmd.description(
        "Check test mode and planned subtitle timings without rendering",
      );
    if (name === "jobs:set-status")
      cmd.description(
        "Plan or update a DRAFT/PENDING job status in Google Sheets (dry-run default)",
      );
    const keyed = [
      "story:plan",
      "story:audio",
      "story:assets",
      "story:prepare",
      "story:validate",
      "story:preview",
      "story:render",
      "story:verify",
      "story:deliver",
      "jobs:review",
      "jobs:get",
      "jobs:validate",
      "jobs:set-status",
      "jobs:render",
    ].includes(name);
    if (name === "subs:demo")
      cmd.description("Private Thai subtitles from cached demo audio only");
    if (name === "assets:search")
      cmd
        .argument("<visualQuery>")
        .description("Search Commons for CC0 WebM metadata only");
    if (name === "assets:get")
      cmd
        .argument("<pageId>")
        .description("Verify and cache one Commons CC0 video");
    if (keyed) cmd.argument("<Job_ID>");
    if (
      name === "story:plan" ||
      name === "story:audio" ||
      name === "story:assets" ||
      name === "story:prepare"
    ) {
      cmd.option(
        "--preset <preset>",
        "Story preset: STORY_BEDTIME or STORY_SHORT (required)",
        (value: string, previous: unknown) => {
          if (
            previous !== undefined ||
            !storyPresetSchema.safeParse(value).success
          )
            fail("USAGE", 2);
          return value;
        },
      );
      cmd.option("--dry-run", "Read-only plan only (default behavior)");
    }
    if (
      name === "story:prepare" ||
      name === "story:validate" ||
      name === "story:preview" ||
      name === "story:render" ||
      name === "story:verify" ||
      name === "story:deliver"
    ) {
      cmd.option(
        "--variant <variantId>",
        "Manifest variant ID (default: master or short-01)",
        (value: string, previous: unknown) => {
          if (
            previous !== undefined ||
            !safeSlugSchema.safeParse(value).success
          )
            fail("USAGE", 2);
          return value;
        },
      );
    }
    if (name === "story:preview" || name === "story:render") {
      cmd.option("--dry-run", "Read-only plan only (default behavior)");
      cmd.option("--execute", "Explicitly render local MP4 via FFmpeg");
      cmd.option("--overwrite", "Allow replacing an existing output file");
      cmd.option(
        "--accept-actual-timing",
        "Approve rendering when actual audio exceeds planned duration",
      );
    }
    if (name === "story:preview") {
      cmd.option(
        "--max-scenes <count>",
        "Render only the first N scenes for preview",
        (value: string, previous: unknown) => {
          if (
            previous !== undefined ||
            !/^[1-9][0-9]?$/.test(value) ||
            Number(value) > 30
          )
            fail("USAGE", 2);
          return Number(value);
        },
      );
    }
    if (name === "story:prepare") {
      cmd.option(
        "--execute",
        "Explicitly write local manifest JSON to .stories-private/",
      );
      cmd.option("--overwrite", "Allow replacing an existing manifest file");
      cmd.option(
        "--mood <mood>",
        "BGM mood: WARM, HAPPY, SAD, MYSTERIOUS, ADVENTURE, EMOTIONAL",
        (value: string, previous: unknown) => {
          if (
            previous !== undefined ||
            !musicMoodSchema.safeParse(value).success
          )
            fail("USAGE", 2);
          return value;
        },
      );
      cmd.option(
        "--motion <motion>",
        "Scene motion effect: STATIC, SLOW_ZOOM_IN, SLOW_ZOOM_OUT, PAN_LEFT, PAN_RIGHT, PAN_UP, PAN_DOWN, KEN_BURNS",
        (value: string, previous: unknown) => {
          if (previous !== undefined || !motionSchema.safeParse(value).success)
            fail("USAGE", 2);
          return value;
        },
      );
      cmd.option(
        "--voice <voiceName>",
        "Gemini TTS voice name used when locating cached audio",
        (value: string, previous: unknown) => {
          if (previous !== undefined || !/^[A-Za-z0-9_-]{2,40}$/.test(value))
            fail("USAGE", 2);
          return value;
        },
      );
      cmd.option(
        "--art-style <style>",
        "Illustration art style used when locating cached images",
        (value: string, previous: unknown) => {
          if (previous !== undefined || !value.trim() || value.length > 200)
            fail("USAGE", 2);
          return value.trim();
        },
      );
    }
    if (
      name === "story:prepare" ||
      name === "story:preview" ||
      name === "story:render"
    ) {
      cmd.option("--no-ai-badge", "Hide on-screen ภาพจำลอง AI watermark badge");
    }
    if (name === "story:verify") {
      cmd.option("--preview", "Verify preview MP4 instead of final MP4");
    }
    if (name === "story:deliver") {
      cmd.option("--dry-run", "Read-only preflight check (default behavior)");
      cmd.option(
        "--execute",
        "Upload and commit atomic Sheets receipt (requires --approve-delivery)",
      );
      cmd.option(
        "--approve-delivery",
        "Explicit owner approval to upload MP4 and write Sheets receipt",
      );
      cmd.option(
        "--reconcile",
        "Manual recovery check/commit for an already-reserved delivery (never re-uploads)",
      );
    }
    if (name === "story:audio" || name === "story:assets") {
      cmd.option(
        "--execute",
        "Explicitly call Google AI Studio API for uncached scenes",
      );
      cmd.option(
        "--scene <sceneId>",
        "Target one scene ID only (positive integer)",
        (value: string, previous: unknown) => {
          if (previous !== undefined || !/^[1-9][0-9]{0,3}$/.test(value))
            fail("USAGE", 2);
          return Number(value);
        },
      );
    }
    if (name === "story:audio" || name === "story:prepare") {
      cmd.option(
        "--style-prompt <prompt>",
        "Optional Gemini TTS style/pronunciation prompt (must match audio and prepare)",
        (value: string, previous: unknown) => {
          if (previous !== undefined || !value.trim() || value.length > 800)
            fail("USAGE", 2);
          return value.trim();
        },
      );
    }
    if (name === "story:audio") {
      cmd.option(
        "--voice <voiceName>",
        "Override Gemini TTS prebuilt voice name",
        (value: string, previous: unknown) => {
          if (previous !== undefined || !/^[A-Za-z0-9_-]{2,40}$/.test(value))
            fail("USAGE", 2);
          return value;
        },
      );
    }
    if (name === "story:assets" || name === "story:prepare") {
      cmd.option(
        "--ref <relativePath>",
        "Character/style reference image relative to .stories-private/<Job_ID>/ (repeatable, max 6)",
        (value: string, previous: string[] = []) => {
          if (
            previous.length >= 6 ||
            !safeRelativePathSchema.safeParse(value).success ||
            !/\.(png|jpe?g)$/i.test(value)
          ) {
            fail("USAGE", 2);
          }
          return [...previous, value];
        },
      );
    }
    if (name === "story:assets") {
      cmd.option(
        "--art-style <style>",
        "Override illustration art style prompt",
        (value: string, previous: unknown) => {
          if (previous !== undefined || !value.trim() || value.length > 200)
            fail("USAGE", 2);
          return value.trim();
        },
      );
    }
    if (name === "jobs:list")
      cmd.option(
        "--status <status>",
        "Filter by one exact status",
        (value: string, previous: unknown) => {
          if (previous !== undefined || !status.safeParse(value).success)
            fail("USAGE", 2);
          return value;
        },
      );
    if (name === "jobs:set-status") {
      cmd.option(
        "--status <status>",
        "Target status: DRAFT or PENDING (required)",
        (value: string, previous: unknown) => {
          if (
            previous !== undefined ||
            !manualJobStatusSchema.safeParse(value).success
          )
            fail("USAGE", 2);
          return value;
        },
      );
      cmd.option("--dry-run", "Read-only status check (default behavior)");
      cmd.option(
        "--execute",
        "Explicitly update Status and Updated_At in Content Queue",
      );
    }
    if (name === "jobs:render") cmd.option("--dry-run", "Plan only (required)");
    cmd.action(async () => {
      const key = keyed || name.startsWith("assets:") ? cmd.args[0] : undefined;
      const {
        status: filter,
        dryRun,
        execute: shouldExecute,
        scene,
        voice,
        stylePrompt,
        artStyle,
        ref,
        preset,
        variant,
        motion,
        mood,
        overwrite,
        maxScenes,
        acceptActualTiming,
        aiBadge,
        preview,
        approveDelivery,
        reconcile,
      } = cmd.opts();
      if (name === "assets:get" && !/^[1-9][0-9]{0,14}$/.test(key ?? ""))
        fail("USAGE", 2);
      if (keyed && !id.safeParse(key).success) fail("USAGE", 2);
      if (
        (name === "story:plan" ||
          name === "story:audio" ||
          name === "story:assets" ||
          name === "story:prepare") &&
        !preset
      )
        fail("USAGE", 2);
      if (name === "jobs:set-status" && !filter) fail("USAGE", 2);
      if (
        (name === "story:audio" ||
          name === "story:assets" ||
          name === "story:prepare" ||
          name === "story:preview" ||
          name === "story:render" ||
          name === "story:deliver" ||
          name === "jobs:set-status") &&
        dryRun &&
        shouldExecute
      )
        fail("USAGE", 2);
      if (name === "story:deliver" && shouldExecute && !approveDelivery)
        fail("DELIVERY_APPROVAL_REQUIRED", 4);
      if (name === "jobs:render" && !dryRun)
        fail("PIPELINE_NOT_IMPLEMENTED", 7);
      if (
        name === "story:audio" ||
        name === "story:assets" ||
        name === "story:prepare" ||
        name === "story:validate" ||
        name === "story:preview" ||
        name === "story:render" ||
        name === "story:verify" ||
        name === "story:deliver" ||
        name === "jobs:set-status"
      ) {
        const extra: StoryMediaExtra = {
          execute: shouldExecute === true,
          sceneId: scene,
          voiceName: voice,
          stylePrompt,
          artStyle,
          referencePaths: ref,
          variantId: variant,
          motion,
          mood,
          overwrite: overwrite === true,
          maxScenes,
          acceptActualTiming: acceptActualTiming === true,
          showAiBadge: aiBadge !== false,
          preview: preview === true,
          approveDelivery: approveDelivery === true,
          reconcile: reconcile === true,
        };
        out(
          JSON.stringify(
            await dispatch(
              name,
              key,
              name === "jobs:set-status" ? filter : preset,
              extra,
            ),
            null,
            2,
          ),
        );
        return;
      }
      out(
        JSON.stringify(
          await dispatch(
            name,
            key,
            name === "story:plan" || name === "render:story-fixture"
              ? preset
              : filter,
          ),
          null,
          2,
        ),
      );
    });
  }
  try {
    await app.parseAsync(args, { from: "user" });
    return 0;
  } catch (e) {
    if (e instanceof CommanderError && !e.exitCode) return 0;
    const f =
      e instanceof CommanderError
        ? new Failure("USAGE — see --help", 2)
        : safe(e);
    error(f.message);
    return f.exit;
  }
}
