import { Command, CommanderError } from "commander";
import { pino } from "pino";
import { id, status } from "./domain.js";
import { fail, safe, Failure } from "./errors.js";
import { config } from "./config.js";
import { run } from "./jobs.js";
async function execute(name: string, key?: string, filter?: string) {
  try {
    process.loadEnvFile(".env");
  } catch {
    fail("MISSING_ENV", 2);
  }
  const c = config(process.env);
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
    "auth:login",
    "auth:test",
    "jobs:list",
    "jobs:get",
    "jobs:validate",
    "jobs:status",
    "jobs:render",
  ]) {
    const cmd = app.command(name);
    const keyed = ["jobs:get", "jobs:validate", "jobs:render"].includes(name);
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
    if (name === "jobs:render")
      cmd.option("--dry-run", "Plan only (required in Step 4)");
    cmd.action(async () => {
      const key = keyed ? cmd.args[0] : undefined;
      const { status: filter, dryRun } = cmd.opts();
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
