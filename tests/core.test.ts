import { it, expect, vi } from "vitest";
import { existsSync } from "node:fs";
import { columns, guard, queue, parseJob } from "../src/domain.js";
import { run } from "../src/jobs.js";
import { cli } from "../src/cli.js";
import { fake, rows, settings, scene } from "./fixtures.js";

function changed(index: number, value: unknown) {
  const row: unknown[] = [...rows[0]];
  row[index] = value;
  return queue(columns, [row])[0].raw;
}
it("preserves blanks and row numbers", () => {
  const item = queue(columns, [[], rows[0]])[0];
  expect(item.row).toBe(3);
  expect(parseJob(item.raw)).toMatchObject({
    Output_URL: "",
    Error_Message: "",
    Scenes_JSON: [scene],
  });
  expect(queue(columns, [rows[0].slice(0, 13)])[0].raw).toMatchObject({
    Output_URL: "",
    Retry_Count: "",
  });
});
it.each([
  [0, "CT-01"],
  [1, "2026-12-01"],
  [3, " "],
  [5, ""],
  [6, "{"],
  [6, "[]"],
  [7, NaN],
  [7, 0],
  [7, 46],
  [11, "OTHER"],
  [12, 0.1],
  [12, 101],
  [16, -1],
  [16, "0"],
])("reject column %i = %s", (i, v) =>
  expect(() => parseJob(changed(Number(i), v))).toThrow(),
);
it.each([
  [scene, scene],
  [{ ...scene, id: 2 }],
  [{ ...scene, duration: 0 }],
  [{ ...scene, voice: "hello" }],
  [{ ...scene, visualQuery: "ไทย" }],
])("bad scenes %j", (...a) =>
  expect(() => parseJob(changed(6, JSON.stringify(a)))).toThrow(),
);
it("checks headers", () => {
  for (const h of [[], columns.slice(1), [...columns].reverse()])
    expect(() => queue(h, rows)).toThrow("HEADER");
});
it("rejects unsafe settings", () => {
  for (const data of [
    settings.slice(1),
    [...settings, settings[0]],
    [...settings, ["extra", true]],
    ...["AUTO", true, true, true, "", 0, -1, "30", NaN, 2].map((v, i) =>
      settings.map((r, j) => (i === j ? [r[0], v] : r)),
    ),
    [
      ...settings.slice(0, 1),
      ["polling_enabled", "false"],
      ...settings.slice(2),
    ],
  ])
    expect(() => guard(data)).toThrow("UNSAFE");
});
it("queries", async () => {
  const a = fake();
  expect(await run(a, "jobs:list")).toHaveLength(4);
  expect(await run(a, "jobs:list", undefined, "DRAFT")).toHaveLength(2);
  expect(await run(a, "jobs:status")).toMatchObject({
    DRAFT: 2,
    PENDING: 2,
    FAILED: 0,
  });
  expect(await run(a, "jobs:get", "CT-004")).toMatchObject({
    Scenes_JSON: [scene],
  });
  await expect(run(a, "jobs:get", "CT-999")).rejects.toThrow("NOT_FOUND");
});
it("plans once without effects", async () => {
  const a = fake();
  const file = "outputs/CT-004.mp4";
  const before = existsSync(file);
  expect(await run(a, "jobs:render", "CT-004")).toMatchObject({
    output: file,
    dryRun: true,
    config: { fps: 30 },
  });
  expect(a.settings).toHaveBeenCalledTimes(1);
  for (const fn of [a.write, a.drive, a.upload, a.provider])
    expect(fn).not.toHaveBeenCalled();
  expect(existsSync(file)).toBe(before);
});
it.each(["DRAFT", "COMPLETED", "FAILED", "output", "duplicate", "unsafe"])(
  "blocks %s",
  async (s) => {
    const data = structuredClone(rows);
    if (s === "duplicate") data.push(rows[0]);
    else if (s === "output") data[0][13] = "url";
    else if (s !== "unsafe") data[0][11] = s;
    const a = fake(data);
    if (s === "unsafe") a.settings.mockImplementation(async () => guard([]));
    await expect(run(a, "jobs:render", "CT-001")).rejects.toThrow(
      /NOT_ELIGIBLE|DUPLICATE|UNSAFE/,
    );
  },
);
it.each([
  ["--help", 0],
  ["--version", 0],
  ["jobs:list --status pending", 2],
  ["jobs:get", 2],
  ["jobs:get bad", 2],
  ["jobs:render CT-004", 7],
  ["jobs:render CT-004 --dry-run", 0],
  ["jobs:get CT-999", 3],
  ["jobs:list --status PENDING", 0],
])("cli %s", async (line, code) => {
  const dispatch = vi.fn((cmd: string, key?: string, f?: string) =>
    run(fake(), cmd, key, f),
  );
  expect(await cli(String(line).split(" "), dispatch, vi.fn(), vi.fn())).toBe(
    code,
  );
  if (code === 2 || code === 7 || String(line).startsWith("--"))
    expect(dispatch).not.toHaveBeenCalled();
});
it("sanitizes upstream failures", async () => {
  for (const [error, code] of [
    [Error("Authorization secret"), 6],
    [{ response: { data: { error: "invalid_grant" } }, secret: "secret" }, 5],
  ] as const) {
    const log = vi.fn();
    expect(
      await cli(
        ["auth:test"],
        async () => {
          throw error;
        },
        vi.fn(),
        log,
      ),
    ).toBe(code);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/Authorization|secret/);
  }
});
