import { it, expect, vi } from "vitest";
import { cli } from "../src/cli.js";
import { target } from "../src/config.js";
import { columns } from "../src/domain.js";
import { sheetsReader, driveReader } from "../src/google/read.js";
import { run } from "../src/jobs.js";
import { rows, settings } from "./fixtures.js";

function harness() {
  const queue = structuredClone(rows);
  const config: unknown[][] = structuredClone(settings);
  const mutate = vi.fn(() => {
    throw Error("unexpected write");
  });
  const list = vi.fn(async () => ({ data: { files: [] } }));
  const get = vi.fn(async ({ range }: { range: string }) => {
    const values = new Map<string, unknown[][]>([
      ["'Content Queue'!A1:Q1", [columns]],
      ["'Content Queue'!A2:Q", queue],
      ["Settings!A2:B", config],
    ]).get(range);
    if (!values) throw Error("unexpected range");
    return { data: { values } };
  });
  const api = {
    get: async () => ({
      data: {
        sheets: ["Dashboard", "Content Queue", "Settings", "Logs"].map(
          (title) => ({ properties: { title } }),
        ),
      },
    }),
    values: { get, update: mutate, append: mutate },
    batchUpdate: mutate,
  };
  const readers = {
    ...sheetsReader(target, api as never),
    drive: driveReader({ list, create: mutate } as never),
  };
  async function invoke(...args: string[]) {
    const out = vi.fn(),
      err = vi.fn();
    const code = await cli(
      args,
      (cmd, key, filter) => run(readers, cmd, key, filter),
      out,
      err,
    );
    expect(mutate).not.toHaveBeenCalled();
    return {
      code,
      error: err.mock.calls[0]?.[0],
      data: code === 0 ? JSON.parse(out.mock.calls[0][0]) : undefined,
    };
  }
  return { invoke, get, list, queue, config };
}
it("checks the entire read path and compares snapshots around dry run", async () => {
  const { invoke, list, get, queue } = harness();
  const before = structuredClone(queue);
  expect((await invoke("auth:test")).data.drive).toBe(true);
  expect((await invoke("jobs:list", "--status", "PENDING")).data).toHaveLength(
    2,
  );
  const counts = await invoke("jobs:status");
  expect(counts.data).toMatchObject({ PENDING: 2, DRAFT: 2 });
  expect((await invoke("jobs:get", "CT-004")).data.Scenes_JSON).toHaveLength(1);
  expect((await invoke("jobs:validate", "CT-004")).data.valid).toBe(true);
  get.mockClear();
  expect(
    (await invoke("jobs:render", "CT-004", "--dry-run")).data,
  ).toMatchObject({ dryRun: true, duration: 45, scenes: 1 });
  expect(
    get.mock.calls.filter(([p]) => p.range === "Settings!A2:B"),
  ).toHaveLength(1);
  expect(await invoke("jobs:status")).toEqual(counts);
  expect(queue).toEqual(before);
  expect(list).toHaveBeenCalledOnce();
});
it.each([
  ["duplicate", 1, "DUPLICATE_ID"],
  ["output", 4, "NOT_ELIGIBLE"],
  ["draft", 4, "NOT_ELIGIBLE"],
  ["json", 1, "Scenes_JSON"],
  ["unsafe", 4, "UNSAFE_SETTINGS"],
  ["api", 6, "API_OR_RUNTIME_ERROR"],
  ["missing", 3, "NOT_FOUND"],
] as const)(
  "fails closed on %s across adapters and CLI",
  async (kind, code, message) => {
    const { invoke, queue, config, get, list } = harness();
    switch (kind) {
      case "duplicate":
        queue.push([...queue[0]]);
        break;
      case "output":
        queue[0][13] = "existing";
        break;
      case "draft":
        queue[0][11] = "DRAFT";
        break;
      case "json":
        queue[0][6] = "{private-data";
        break;
      case "unsafe":
        config.push(["cron_enabled", true]);
        break;
      case "api":
        get.mockRejectedValueOnce(Error("Authorization private-data"));
        break;
      case "missing":
        queue.shift();
        break;
    }
    const result = await invoke("jobs:render", "CT-001", "--dry-run");
    expect(result.code).toBe(code);
    expect(result.error).toContain(message);
    expect(result.error).not.toMatch(/Authorization|private-data/);
    expect(list).not.toHaveBeenCalled();
  },
);

const extra: (string | boolean)[][] = [
  ["queue_tab", "Content Queue"],
  ["logs_tab", "Logs"],
  ["output_folder_id"],
  ["schema_version", "1.0"],
  ["render_command", "untrusted placeholder"],
  ["test_data", true],
];
it("validates extended Settings while excluding metadata from output", async () => {
  const { config, invoke } = harness();
  config.push(...extra);
  const check = await invoke("auth:test");
  expect(check.code).toBe(0);
  expect(check.data.settings).toEqual(Object.fromEntries(settings));
  const plan = await invoke("jobs:render", "CT-001", "--dry-run");
  expect(plan.code).toBe(0);
  expect(plan.data.config).toEqual(check.data.settings);
  expect(JSON.stringify(plan)).not.toContain("untrusted");
  expect((await invoke("jobs:validate", "CT-001")).data).toMatchObject({
    id: "CT-001",
    scenes: 1,
    sceneSeconds: 45,
    duration: 45,
    hasOutput: false,
  });
});
it.each([
  "queue_tab",
  "logs_tab",
  "output_folder_id",
  "schema_version",
  "render_command",
  "test_data",
  "unexpected",
])("rejects invalid extended setting %s", async (key) => {
  const { config, invoke } = harness();
  config.push(...extra.filter(([name]) => name !== key), [
    key,
    key === "test_data" ? "false" : 23,
  ]);
  expect((await invoke("auth:test")).code).toBe(4);
});
it("rejects incomplete metadata and wrong tab names", async () => {
  const { config, invoke } = harness();
  config.push(...extra.slice(1));
  expect((await invoke("auth:test")).code).toBe(4);
  config.push(["queue_tab", "Dashboard"]);
  expect((await invoke("auth:test")).code).toBe(4);
});

it.each([true, false, null])(
  "reviews test_data=%s without exposing content or allowing production",
  async (flag) => {
    const { config, invoke, get, list } = harness();
    if (flag !== null) config.push(...extra.slice(0, -1), ["test_data", flag]);
    const { code, data } = await invoke("jobs:review", "CT-001");
    expect(code).toBe(0);
    expect(data).toMatchObject({
      readOnly: true,
      productionEnabled: false,
      testData: flag,
      plannedFrames: 1350,
      plannedScenes: [{ id: 1, fromMs: 0, toMs: 45000 }],
    });
    expect(data.blockers).toEqual(
      flag === false ? [] : [flag ? "TEST_DATA" : "TEST_MODE_UNKNOWN"],
    );
    expect(
      get.mock.calls.filter(([q]) => q.range === "Settings!A2:B"),
    ).toHaveLength(1);
    expect(list).not.toHaveBeenCalled();
    expect(JSON.stringify(data)).not.toMatch(/ต้นไม้|สวัสดี|untrusted/);
  },
);
it("flags draft status and rejects unsafe settings during review", async () => {
  const { invoke, config } = harness();
  expect((await invoke("jobs:review", "CT-002")).data.blockers).toContain(
    "NOT_ELIGIBLE",
  );
  config.push(["cron_enabled", true]);
  expect((await invoke("jobs:review", "CT-001")).code).toBe(4);
});
