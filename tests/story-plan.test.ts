import { existsSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { cli } from "../src/cli.js";
import { target } from "../src/config.js";
import { columns } from "../src/domain.js";
import { driveReader, sheetsReader } from "../src/google/read.js";
import { run } from "../src/jobs.js";
import { settings } from "./fixtures.js";

const STAMP = "2026-12-21T10:00:00+07:00";

function makeStoryRow(
  jobId: string,
  sceneCount: number,
  eachSeconds: number,
  overrides: Partial<{
    status: string;
    outputUrl: string;
    errorMessage: string;
  }> = {},
) {
  const scenes = Array.from({ length: sceneCount }, (_, i) => ({
    id: i + 1,
    duration: eachSeconds,
    voice: `ข้อความลับนิทานฉากที่ ${i + 1}`,
    visualQuery: `bedtime lantern forest ${i + 1}`,
  }));
  return [
    jobId,
    STAMP,
    "นิทานสอนใจ",
    "คืนที่หิ่งห้อยหลงทาง",
    "เคยไหมในคืนที่มืดสนิท",
    "บทนิทานเต็มที่ห้ามพิมพ์ในคำสั่งวางแผน",
    JSON.stringify(scenes),
    sceneCount * eachSeconds,
    "caption",
    "#นิทานก่อนนอน",
    "original",
    overrides.status ?? "PENDING",
    0,
    overrides.outputUrl ?? "",
    overrides.errorMessage ?? "",
    STAMP,
    0,
  ];
}

function harness(queueRows: unknown[][], testData: boolean | null = null) {
  const queue = structuredClone(queueRows);
  const config: unknown[][] = structuredClone(settings);
  if (testData !== null) {
    config.push(
      ["queue_tab", "Content Queue"],
      ["logs_tab", "Logs"],
      ["output_folder_id"],
      ["schema_version", "1.0"],
      ["render_command", "untrusted"],
      ["test_data", testData],
    );
  }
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
    if (!values) throw Error("unexpected range " + range);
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
    const out = vi.fn();
    const err = vi.fn();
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
  return { invoke, get, list };
}

it("plans STORY_BEDTIME 24x25=600s read-only, detects profile mismatch and hides full script", async () => {
  const { invoke, get, list } = harness([makeStoryRow("CT-101", 24, 25)], true);
  const res = await invoke("story:plan", "CT-101", "--preset", "STORY_BEDTIME");
  expect(res.code).toBe(0);
  expect(res.data).toMatchObject({
    readOnly: true,
    productionEnabled: false,
    jobId: "CT-101",
    preset: "STORY_BEDTIME",
    testData: true,
    duration: 600,
    sceneCount: 24,
    plannedFrames: 18000,
    profileCompatible: false,
    requestedProfile: { width: 1920, height: 1080, fps: 30, language: "th-TH" },
    configuredProfile: {
      width: 1080,
      height: 1920,
      fps: 30,
      language: "th-TH",
    },
  });
  expect(res.data.blockers).toEqual(["TEST_DATA", "PROFILE_MISMATCH"]);
  expect(res.data.profileRecommendation).toContain("STORY_BEDTIME");
  expect(res.data.warnings.join(" ")).not.toMatch(/30–60/);
  expect(
    get.mock.calls.filter(([q]) => q.range === "Settings!A2:B"),
  ).toHaveLength(1);
  expect(list).not.toHaveBeenCalled();
  expect(JSON.stringify(res.data)).not.toMatch(/ข้อความลับ|บทนิทานเต็ม|เคยไหมในคืน/);
  expect(existsSync("outputs/CT-101")).toBe(false);
});

it("plans STORY_SHORT 45s=1350 frames cleanly when test_data=false and job is eligible", async () => {
  const { invoke, get } = harness([makeStoryRow("CT-102", 6, 7.5)], false);
  const res = await invoke(
    "story:plan",
    "CT-102",
    "--preset",
    "STORY_SHORT",
    "--dry-run",
  );
  expect(res.code).toBe(0);
  expect(res.data).toMatchObject({
    readOnly: true,
    productionEnabled: false,
    preset: "STORY_SHORT",
    duration: 45,
    sceneCount: 6,
    plannedFrames: 1350,
    profileCompatible: true,
    profileRecommendation: null,
    blockers: [],
  });
  expect(
    get.mock.calls.filter(([q]) => q.range === "Settings!A2:B"),
  ).toHaveLength(1);
});

it.each([
  ["DRAFT", { status: "DRAFT" }, ["TEST_MODE_UNKNOWN", "NOT_ELIGIBLE"]],
  ["COMPLETED", { status: "COMPLETED" }, ["TEST_MODE_UNKNOWN", "NOT_ELIGIBLE"]],
  [
    "existing output",
    { outputUrl: "https://drive.google.com/file/d/abc" },
    ["TEST_MODE_UNKNOWN", "EXISTING_OUTPUT"],
  ],
  [
    "existing error",
    { errorMessage: "previous error" },
    ["TEST_MODE_UNKNOWN", "EXISTING_ERROR"],
  ],
])("reports blockers for %s", async (_label, overrides, expectedBlockers) => {
  const { invoke } = harness([makeStoryRow("CT-103", 3, 15, overrides)], null);
  const res = await invoke("story:plan", "CT-103", "--preset", "STORY_SHORT");
  expect(res.code).toBe(0);
  expect(res.data.blockers).toEqual(expectedBlockers);
});

it.each([
  [["story:plan", "bad", "--preset", "STORY_BEDTIME"], 2],
  [["story:plan", "CT-101"], 2],
  [["story:plan", "CT-101", "--preset", "FACT"], 2],
  [
    [
      "story:plan",
      "CT-101",
      "--preset",
      "STORY_BEDTIME",
      "--preset",
      "STORY_SHORT",
    ],
    2,
  ],
  [["jobs:render", "CT-101"], 7],
])("rejects CLI %j with exit code %i before dispatch", async (args, code) => {
  const dispatch = vi.fn();
  expect(await cli(args, dispatch, vi.fn(), vi.fn())).toBe(code);
  expect(dispatch).not.toHaveBeenCalled();
});
