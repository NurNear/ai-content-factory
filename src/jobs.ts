import type { connect } from "./google/read.js";
import { parseJob, status } from "./domain.js";
import { fail } from "./errors.js";
import { plan, warnings } from "./pipeline.js";
import { storyPresetSchema } from "./presets/storybook.js";
import { planStoryJob } from "./story/service.js";
type Readers = Awaited<ReturnType<typeof connect>>;
export async function run(
  api: Readers,
  command: string,
  key?: string,
  filter?: string,
) {
  if (command === "story:plan") {
    if (!storyPresetSchema.safeParse(filter).success) fail("USAGE", 2);
  } else if (
    filter !== undefined &&
    (command !== "jobs:list" || !status.safeParse(filter).success)
  ) {
    fail("USAGE", 2);
  }
  const tabs = await api.tabs();
  const rows = await api.jobs();
  const list = rows.map((r) => r.info);
  switch (command) {
    case "auth:test":
      return {
        tabs,
        settings: await api.settings(),
        jobs: list,
        drive: await api.drive(),
      };
    case "jobs:list":
      return list.filter((j) => filter === undefined || j.Status === filter);
    case "jobs:status":
      return Object.fromEntries(
        status.options.map((s) => [
          s,
          list.filter((j) => j.Status === s).length,
        ]),
      );
  }
  const item = rows.find((r) => r.info.Job_ID === key);
  if (!item) fail("NOT_FOUND", 3);
  const job = parseJob(item.raw);
  switch (command) {
    case "story:plan": {
      const { config, testData } = await api.reviewSettings();
      return planStoryJob({
        job,
        config,
        testData,
        preset: storyPresetSchema.parse(filter),
      });
    }
    case "jobs:review": {
      const { config, testData } = await api.reviewSettings();
      const { captions } = await import("./media/captions.js");
      const scenes = job.Scenes_JSON;
      const { cues } = captions(
        scenes.map((s) => ({ voice: s.voice, seconds: s.duration })),
      );
      const blockers: string[] = [];
      if (testData !== false)
        blockers.push(testData ? "TEST_DATA" : "TEST_MODE_UNKNOWN");
      if (
        job.Status !== "PENDING" ||
        job.Output_URL !== "" ||
        job.Error_Message !== ""
      )
        blockers.push("NOT_ELIGIBLE");
      if (
        config.width !== 1080 ||
        config.height !== 1920 ||
        config.fps !== 30 ||
        config.language !== "th-TH"
      )
        blockers.push("UNSUPPORTED_PROFILE");
      return {
        readOnly: true,
        productionEnabled: false,
        id: job.Job_ID,
        status: job.Status,
        testData,
        blockers,
        duration: job.Duration,
        plannedFrames: Math.ceil(job.Duration * config.fps),
        plannedScenes: scenes.map((s) => {
          const pages = cues.filter((c) => c.scene === s.id);
          return {
            id: s.id,
            fromMs: pages[0].from,
            toMs: pages[pages.length - 1].to,
            pages: pages.length,
          };
        }),
        pendingChecks: [
          "Owner approval",
          "Source and media rights",
          "Actual narration timing",
          "Caption and picture review",
          "Cost approval",
        ],
      };
    }
    case "jobs:get":
      return job;
    case "jobs:validate":
      return {
        valid: true,
        row: item.row,
        id: job.Job_ID,
        status: job.Status,
        scenes: job.Scenes_JSON.length,
        duration: job.Duration,
        sceneSeconds: job.Scenes_JSON.reduce((sum, s) => sum + s.duration, 0),
        hasOutput: job.Output_URL !== "",
        warnings: warnings(job),
      };
    case "jobs:render":
      return plan(job, await api.settings());
    default:
      return fail("USAGE", 2);
  }
}
