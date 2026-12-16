import type { connect } from "./google/read.js";
import { parseJob, status } from "./domain.js";
import { fail } from "./errors.js";
import { plan, warnings } from "./pipeline.js";
type Readers = Awaited<ReturnType<typeof connect>>;
export async function run(
  api: Readers,
  command: string,
  key?: string,
  filter?: string,
) {
  if (
    filter !== undefined &&
    (command !== "jobs:list" || !status.safeParse(filter).success)
  )
    fail("USAGE", 2);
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
    case "jobs:get":
      return job;
    case "jobs:validate":
      return { valid: true, row: item.row, warnings: warnings(job) };
    case "jobs:render":
      return plan(job, await api.settings());
    default:
      return fail("USAGE", 2);
  }
}
