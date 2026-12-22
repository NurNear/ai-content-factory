import { describe, expect, it, vi } from "vitest";
import { cli } from "../src/cli.js";
import { columns, parseJob, queue, type Job } from "../src/domain.js";
import {
  formatBangkokIso,
  updateJobContent,
  updateJobStatus,
  type StatusGateway,
  type StatusSnapshot,
} from "../src/google/status.js";
import { getStoryPreset } from "../src/presets/storybook.js";
import { storyOverlay } from "../src/render/overlay.js";
import { rows } from "./fixtures.js";

function makeJob(overrides: Partial<Job> = {}): Job {
  const base = parseJob(queue(columns, [rows[1]])[0].raw); // CT-002 DRAFT
  return { ...base, ...overrides };
}

function makeGateway(
  initial: Job,
  options: { row?: number; corruptReadback?: boolean } = {},
) {
  const row = options.row ?? 7;
  let current: Job = { ...initial };
  const writeJobStatus = vi.fn<StatusGateway["writeJobStatus"]>(
    async ({ status, updatedAt }) => {
      if (options.corruptReadback) {
        current = {
          ...current,
          Status: status,
          Updated_At: "2020-01-01T00:00:00+07:00",
        };
      } else {
        current = { ...current, Status: status, Updated_At: updatedAt };
      }
    },
  );
  const writeJobContent = vi.fn<StatusGateway["writeJobContent"]>(
    async ({ hook, script, scenesJson, updatedAt }) => {
      if (options.corruptReadback) {
        current = {
          ...current,
          Hook: hook,
          Script: "tampered",
          Scenes_JSON: JSON.parse(scenesJson) as Job["Scenes_JSON"],
          Updated_At: updatedAt,
        };
      } else {
        current = {
          ...current,
          Hook: hook,
          Script: script,
          Scenes_JSON: JSON.parse(scenesJson) as Job["Scenes_JSON"],
          Updated_At: updatedAt,
        };
      }
    },
  );
  const readJobStatus = vi.fn<StatusGateway["readJobStatus"]>(
    async (): Promise<StatusSnapshot> => ({
      row,
      rowIndex: row - 1,
      job: { ...current },
    }),
  );
  return {
    gateway: { readJobStatus, writeJobStatus, writeJobContent },
    readJobStatus,
    writeJobStatus,
    writeJobContent,
  };
}

describe("jobs:set-status (updateJobStatus & CLI guards)", () => {
  it("performs dry-run without writing when execute is false", async () => {
    const job = makeJob({ Job_ID: "CT-006", Status: "DRAFT" });
    const { gateway, writeJobStatus } = makeGateway(job);

    const res = await updateJobStatus({
      jobId: "CT-006",
      toStatus: "PENDING",
      execute: false,
      gateway,
    });

    expect(res).toEqual({
      readOnly: true,
      updated: false,
      alreadyInStatus: false,
      jobId: "CT-006",
      row: 7,
      fromStatus: "DRAFT",
      toStatus: "PENDING",
    });
    expect(writeJobStatus).not.toHaveBeenCalled();
  });

  it("updates DRAFT to PENDING with +07:00 timestamp and verifies readback", async () => {
    const now = new Date("2026-12-21T10:15:30.000Z");
    const expectedStamp = formatBangkokIso(now);
    expect(expectedStamp).toBe("2026-12-21T17:15:30.000+07:00");

    const job = makeJob({ Job_ID: "CT-006", Status: "DRAFT" });
    const { gateway, readJobStatus, writeJobStatus } = makeGateway(job, {
      row: 7,
    });

    const res = await updateJobStatus({
      jobId: "CT-006",
      toStatus: "PENDING",
      execute: true,
      gateway,
      now,
    });

    expect(res).toEqual({
      readOnly: false,
      updated: true,
      verified: true,
      jobId: "CT-006",
      row: 7,
      fromStatus: "DRAFT",
      toStatus: "PENDING",
      updatedAt: expectedStamp,
    });
    expect(writeJobStatus).toHaveBeenCalledTimes(1);
    expect(writeJobStatus).toHaveBeenCalledWith({
      rowIndex: 6,
      status: "PENDING",
      updatedAt: expectedStamp,
    });
    expect(readJobStatus).toHaveBeenCalledTimes(2);
  });

  it("returns alreadyInStatus without writing when target matches current status", async () => {
    const job = makeJob({ Job_ID: "CT-006", Status: "PENDING" });
    const { gateway, writeJobStatus } = makeGateway(job);

    const res = await updateJobStatus({
      jobId: "CT-006",
      toStatus: "PENDING",
      execute: true,
      gateway,
    });

    expect(res).toEqual({
      readOnly: false,
      updated: false,
      alreadyInStatus: true,
      jobId: "CT-006",
      row: 7,
      fromStatus: "PENDING",
      toStatus: "PENDING",
    });
    expect(writeJobStatus).not.toHaveBeenCalled();
  });

  it("protects COMPLETED, PUBLISHED, and rows with Output_URL or Error_Message", async () => {
    const blocked: Job[] = [
      makeJob({ Job_ID: "CT-004", Status: "COMPLETED", Progress: 100 }),
      makeJob({ Job_ID: "CT-008", Status: "PUBLISHED" }),
      makeJob({
        Job_ID: "CT-009",
        Status: "PENDING",
        Output_URL: "https://drive.google.com/file/d/abc/view",
      }),
      makeJob({
        Job_ID: "CT-010",
        Status: "DRAFT",
        Error_Message: "previous failure",
      }),
    ];

    for (const job of blocked) {
      const { gateway, writeJobStatus } = makeGateway(job);
      await expect(
        updateJobStatus({
          jobId: job.Job_ID,
          toStatus: "PENDING",
          execute: true,
          gateway,
        }),
      ).rejects.toMatchObject({
        message: "STATUS_CHANGE_NOT_ALLOWED",
        exit: 4,
      });
      expect(writeJobStatus).not.toHaveBeenCalled();
    }
  });

  it("fails with STATUS_READBACK_MISMATCH if reread does not match", async () => {
    const job = makeJob({ Job_ID: "CT-006", Status: "DRAFT" });
    const { gateway } = makeGateway(job, { corruptReadback: true });

    await expect(
      updateJobStatus({
        jobId: "CT-006",
        toStatus: "PENDING",
        execute: true,
        gateway,
      }),
    ).rejects.toMatchObject({ message: "STATUS_READBACK_MISMATCH", exit: 6 });
  });

  it("rejects invalid CLI invocations before calling dispatch", async () => {
    const dispatch = vi.fn();
    const out = vi.fn();
    const err = vi.fn();

    const cases = [
      ["jobs:set-status", "CT-004", "--status", "COMPLETED"],
      ["jobs:set-status", "CT-006"],
      ["jobs:set-status", "bad", "--status", "PENDING"],
      [
        "jobs:set-status",
        "CT-006",
        "--status",
        "PENDING",
        "--dry-run",
        "--execute",
      ],
      ["jobs:set-status", "CT-006", "--status", "PENDING", "--status", "DRAFT"],
    ];

    for (const args of cases) {
      const code = await cli(args, dispatch, out, err);
      expect(code).toBe(2);
    }
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("dispatches valid jobs:set-status arguments with filter and execute flag", async () => {
    const dispatch = vi.fn(async () => ({
      readOnly: true,
      updated: false,
      alreadyInStatus: false,
      jobId: "CT-006",
      row: 7,
      fromStatus: "DRAFT" as const,
      toStatus: "PENDING" as const,
    }));
    const out = vi.fn();
    const err = vi.fn();

    const code = await cli(
      ["jobs:set-status", "CT-006", "--status", "PENDING", "--execute"],
      dispatch,
      out,
      err,
    );

    expect(code).toBe(0);
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith(
      "jobs:set-status",
      "CT-006",
      "PENDING",
      expect.objectContaining({ execute: true }),
    );
  });

  it("supports dry-run and verified execute in updateJobContent", async () => {
    const now = new Date("2026-12-22T03:10:00.000Z");
    const expectedStamp = formatBangkokIso(now);
    const job = makeJob({ Job_ID: "CT-006", Status: "PENDING", Duration: 45 });
    const scenes = [
      {
        id: 1,
        duration: 45,
        voice: "เจ้าปุย ก้มมองบ่อน้ำคะ",
        visualQuery: "little girl bunny in yellow nightgown by pond",
      },
    ];
    const { gateway, writeJobContent } = makeGateway(job, { row: 7 });

    const dry = await updateJobContent({
      jobId: "CT-006",
      hook: "ใครขโมยพระจันทร์คะ",
      script: "เจ้าปุย ก้มมองบ่อน้ำคะ",
      scenes,
      execute: false,
      gateway,
      now,
    });
    expect(dry).toEqual({
      readOnly: true,
      updated: false,
      jobId: "CT-006",
      row: 7,
      sceneCount: 1,
    });
    expect(writeJobContent).not.toHaveBeenCalled();

    const live = await updateJobContent({
      jobId: "CT-006",
      hook: "ใครขโมยพระจันทร์คะ",
      script: "เจ้าปุย ก้มมองบ่อน้ำคะ",
      scenes,
      execute: true,
      gateway,
      now,
    });
    expect(live).toEqual({
      readOnly: false,
      updated: true,
      verified: true,
      jobId: "CT-006",
      row: 7,
      sceneCount: 1,
      updatedAt: expectedStamp,
    });
    expect(writeJobContent).toHaveBeenCalledTimes(1);
    expect(writeJobContent).toHaveBeenCalledWith({
      rowIndex: 6,
      hook: "ใครขโมยพระจันทร์คะ",
      script: "เจ้าปุย ก้มมองบ่อน้ำคะ",
      scenesJson: JSON.stringify(scenes),
      updatedAt: expectedStamp,
    });
  });

  it("blocks updateJobContent on COMPLETED jobs and invalid scene duration sums", async () => {
    const completed = makeJob({
      Job_ID: "CT-004",
      Status: "COMPLETED",
      Progress: 100,
    });
    const gw1 = makeGateway(completed);
    await expect(
      updateJobContent({
        jobId: "CT-004",
        hook: "hook",
        script: "script",
        scenes: completed.Scenes_JSON,
        execute: true,
        gateway: gw1.gateway,
      }),
    ).rejects.toMatchObject({ message: "STATUS_CHANGE_NOT_ALLOWED", exit: 4 });
    expect(gw1.writeJobContent).not.toHaveBeenCalled();

    const pending = makeJob({
      Job_ID: "CT-006",
      Status: "PENDING",
      Duration: 45,
    });
    const gw2 = makeGateway(pending);
    await expect(
      updateJobContent({
        jobId: "CT-006",
        hook: "hook",
        script: "script",
        scenes: [
          {
            id: 1,
            duration: 10,
            voice: "สวัสดีค่ะ",
            visualQuery: "cute bunny",
          },
        ],
        execute: true,
        gateway: gw2.gateway,
      }),
    ).rejects.toMatchObject({ exit: 1 });
    expect(gw2.writeJobContent).not.toHaveBeenCalled();
  });

  it("parses --motion on story:prepare and --style-prompt on story:audio and story:prepare", async () => {
    const dispatch = vi.fn(async () => ({
      readOnly: true,
      updated: false,
      alreadyInStatus: false,
      jobId: "CT-006",
      row: 7,
      fromStatus: "PENDING" as const,
      toStatus: "PENDING" as const,
    }));
    const out = vi.fn();
    const err = vi.fn();

    expect(
      await cli(
        [
          "story:audio",
          "CT-006",
          "--preset",
          "STORY_SHORT",
          "--style-prompt",
          "Read softly in Thai:",
        ],
        dispatch,
        out,
        err,
      ),
    ).toBe(0);
    expect(dispatch).toHaveBeenLastCalledWith(
      "story:audio",
      "CT-006",
      "STORY_SHORT",
      expect.objectContaining({ stylePrompt: "Read softly in Thai:" }),
    );

    expect(
      await cli(
        [
          "story:prepare",
          "CT-006",
          "--preset",
          "STORY_SHORT",
          "--motion",
          "STATIC",
          "--style-prompt",
          "Read softly in Thai:",
        ],
        dispatch,
        out,
        err,
      ),
    ).toBe(0);
    expect(dispatch).toHaveBeenLastCalledWith(
      "story:prepare",
      "CT-006",
      "STORY_SHORT",
      expect.objectContaining({
        motion: "STATIC",
        stylePrompt: "Read softly in Thai:",
      }),
    );

    expect(
      await cli(
        [
          "story:prepare",
          "CT-006",
          "--preset",
          "STORY_SHORT",
          "--motion",
          "WOBBLE",
        ],
        dispatch,
        out,
        err,
      ),
    ).toBe(2);
    expect(
      await cli(
        [
          "story:audio",
          "CT-006",
          "--preset",
          "STORY_SHORT",
          "--style-prompt",
          "   ",
        ],
        dispatch,
        out,
        err,
      ),
    ).toBe(2);

    const longValidPrompt = "a".repeat(520);
    expect(
      await cli(
        [
          "story:audio",
          "CT-006",
          "--preset",
          "STORY_SHORT",
          "--style-prompt",
          longValidPrompt,
        ],
        dispatch,
        out,
        err,
      ),
    ).toBe(0);
    expect(dispatch).toHaveBeenLastCalledWith(
      "story:audio",
      "CT-006",
      "STORY_SHORT",
      expect.objectContaining({ stylePrompt: longValidPrompt }),
    );

    expect(
      await cli(
        [
          "story:audio",
          "CT-006",
          "--preset",
          "STORY_SHORT",
          "--style-prompt",
          "a".repeat(801),
        ],
        dispatch,
        out,
        err,
      ),
    ).toBe(2);
  });

  it("parses --no-ai-badge on story:prepare, story:preview, and story:render and omits badge in storyOverlay", async () => {
    const dispatch = vi.fn(async () => ({
      readOnly: true,
      updated: false,
      alreadyInStatus: false,
      jobId: "CT-006",
      row: 7,
      fromStatus: "PENDING" as const,
      toStatus: "PENDING" as const,
    }));
    const out = vi.fn();
    const err = vi.fn();

    expect(
      await cli(
        ["story:prepare", "CT-006", "--preset", "STORY_SHORT", "--no-ai-badge"],
        dispatch,
        out,
        err,
      ),
    ).toBe(0);
    expect(dispatch).toHaveBeenLastCalledWith(
      "story:prepare",
      "CT-006",
      "STORY_SHORT",
      expect.objectContaining({ showAiBadge: false }),
    );

    expect(
      await cli(
        ["story:preview", "CT-006", "--no-ai-badge"],
        dispatch,
        out,
        err,
      ),
    ).toBe(0);
    expect(dispatch).toHaveBeenLastCalledWith(
      "story:preview",
      "CT-006",
      undefined,
      expect.objectContaining({ showAiBadge: false }),
    );

    expect(
      await cli(
        ["story:render", "CT-006", "--no-ai-badge"],
        dispatch,
        out,
        err,
      ),
    ).toBe(0);
    expect(dispatch).toHaveBeenLastCalledWith(
      "story:render",
      "CT-006",
      undefined,
      expect.objectContaining({ showAiBadge: false }),
    );

    expect(await cli(["story:render", "CT-006"], dispatch, out, err)).toBe(0);
    expect(dispatch).toHaveBeenLastCalledWith(
      "story:render",
      "CT-006",
      undefined,
      expect.objectContaining({ showAiBadge: true }),
    );

    const ass = storyOverlay(
      [{ voice: "สวัสดีค่ะ", seconds: 3 }],
      getStoryPreset("STORY_SHORT"),
    );
    expect(ass).not.toContain("ภาพจำลอง AI");
    expect(ass).toContain("สวัสดีค่ะ");
  });
});
