import { Command, CommanderError } from "commander";
import { pino } from "pino";
import { id, status } from "./domain.js";
import { fail, safe, Failure } from "./errors.js";
import { config } from "./config.js";
import { run } from "./jobs.js";
async function execute(name: string, key?: string, filter?: string) {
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
    .version("1.0.0")
    .exitOverride()
    .configureOutput({ writeOut: out, writeErr: () => {} });
  for (const name of [
    "render:demo",
    "subs:demo",
    "assets:search",
    "assets:get",
    "tts:demo",
    "auth:login",
    "auth:test",
    "drive:setup",
    "drive:check",
    "delivery:check",
    "jobs:list",
    "jobs:get",
    "jobs:validate",
    "jobs:review",
    "jobs:status",
    "jobs:render",
  ]) {
    const cmd = app.command(name);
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
    if (name === "tts:demo")
      cmd.description("Private macOS Kanya test with synthetic lines only");
    if (name === "jobs:review")
      cmd.description(
        "Check test mode and planned subtitle timings without rendering",
      );
    const keyed = [
      "jobs:review",
      "jobs:get",
      "jobs:validate",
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
    if (name === "jobs:render") cmd.option("--dry-run", "Plan only (required)");
    cmd.action(async () => {
      const key = keyed || name.startsWith("assets:") ? cmd.args[0] : undefined;
      const { status: filter, dryRun } = cmd.opts();
      if (name === "assets:get" && !/^[1-9][0-9]{0,14}$/.test(key ?? ""))
        fail("USAGE", 2);
      if (keyed && !id.safeParse(key).success) fail("USAGE", 2);
      if (name === "jobs:render" && !dryRun)
        fail("PIPELINE_NOT_IMPLEMENTED", 7);
      out(JSON.stringify(await dispatch(name, key, filter), null, 2));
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
