import { expect, it, vi } from "vitest";
import { cli } from "../src/cli.js";
import { config, target } from "../src/config.js";
import { columns, parseJob, queue } from "../src/domain.js";
import { run } from "../src/jobs.js";
import { fake, rows, scene } from "./fixtures.js";

const env = {
  GOOGLE_SPREADSHEET_ID: target,
  GOOGLE_CREDENTIALS_PATH: "./secrets/credentials.json",
  GOOGLE_TOKEN_PATH: "./secrets/token.json",
  GOOGLE_SHEET_QUEUE: "Content Queue",
  GOOGLE_SHEET_SETTINGS: "Settings",
  GOOGLE_SHEET_LOGS: "Logs",
  EXECUTION_MODE: "MANUAL",
  POLLING_ENABLED: "false",
  CRON_ENABLED: "false",
  AUTO_PUBLISH: "false",
};
it("accepts the documented config without reading disk", () =>
  expect(config(env).GOOGLE_SPREADSHEET_ID).toBe(target));
it.each([
  ["GOOGLE_SPREADSHEET_ID", "wrong"],
  ["GOOGLE_TOKEN_PATH", "../token.json"],
  ["GOOGLE_CREDENTIALS_PATH", "secrets/token.json"],
  ["EXECUTION_MODE", "AUTO"],
  ["AUTO_PUBLISH", "true"],
  ["POLLING_ENABLED", "0"],
  ["CRON_ENABLED", ""],
])("rejects unsafe env %s", (key, value) => {
  expect(() => config({ ...env, [key]: value })).toThrow(
    "INVALID_CONFIG " + key,
  );
});
it.each(["--status BAD --status PENDING", "--status=DRAFT --status=PENDING"])(
  "rejects ambiguous filter %s",
  async (args) => {
    const dispatch = vi.fn();
    expect(
      await cli(["jobs:list", ...args.split(" ")], dispatch, vi.fn(), vi.fn()),
    ).toBe(2);
    expect(dispatch).not.toHaveBeenCalled();
  },
);
it("rejects service filter before any read", async () => {
  const api = fake();
  await expect(run(api, "jobs:list", undefined, "BAD")).rejects.toMatchObject({
    exit: 2,
  });
  expect(api.tabs).not.toHaveBeenCalled();
});
it("keeps the job and field in JSON errors", () => {
  const { raw } = queue(columns, rows)[0];
  expect(() => parseJob({ ...raw, Scenes_JSON: "not-json" })).toThrow(
    "CT-001 Scenes_JSON invalid JSON",
  );
});
it("checks multi-scene tolerance", () => {
  const { raw } = queue(columns, rows)[0];
  const parse = (delta: number) =>
    parseJob({
      ...raw,
      Scenes_JSON: JSON.stringify([
        { ...scene, duration: 20 },
        { ...scene, id: 2, duration: 25 + delta },
      ]),
    });
  expect(parse(0.0000005).Scenes_JSON).toHaveLength(2);
  expect(() => parse(0.000002)).toThrow("sum mismatch");
});
it("reports short duration without modifying it or the queue", async () => {
  const data = structuredClone(rows);
  data[0][6] = JSON.stringify([{ ...scene, duration: 20 }]);
  data[0][7] = 20;
  const before = structuredClone(data);
  const api = fake(data);
  const output = vi.fn();
  expect(
    await cli(
      ["jobs:render", "CT-001", "--dry-run"],
      (cmd, key) => run(api, cmd, key),
      output,
      vi.fn(),
    ),
  ).toBe(0);
  expect(JSON.parse(output.mock.calls[0][0])).toMatchObject({
    duration: 20,
    warnings: expect.arrayContaining([expect.stringContaining("Duration")]),
  });
  expect(data).toEqual(before);
  expect(api.settings).toHaveBeenCalledOnce();
  expect(api.drive).not.toHaveBeenCalled();
});
it("auth:test checks Drive and live settings once through the reader interface", async () => {
  const api = fake();
  expect(await run(api, "auth:test")).toMatchObject({
    drive: true,
    settings: { execution_mode: "MANUAL" },
  });
  expect(api.drive).toHaveBeenCalledOnce();
  expect(api.settings).toHaveBeenCalledOnce();
});
