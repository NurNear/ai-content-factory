import { it, expect, vi } from "vitest";
import { target, config, type Config } from "../src/config.js";
import { authorize } from "../src/google/auth.js";
import { driveReader, sheetsReader } from "../src/google/read.js";
import { columns } from "../src/domain.js";
import { rows, settings } from "./fixtures.js";
const key = {
  client_id: "dummy",
  client_secret: "mock",
  redirect_uris: ["http://localhost"],
};
const token = { ...key, type: "authorized_user", refresh_token: "fake" };
const c = {
  GOOGLE_CREDENTIALS_PATH: "credentials",
  GOOGLE_TOKEN_PATH: "token",
} as Config;
const load = (saved: unknown) => async (p: string) =>
  p === "token" ? saved : { installed: key };
it("uses only refresh credentials", async () => {
  const setCredentials = vi.fn();
  const OAuth = vi.fn(
    class {
      setCredentials = setCredentials;
    },
  );
  await authorize(c, load(token), OAuth as never);
  expect(OAuth).toHaveBeenCalledWith("dummy", "mock");
  expect(setCredentials).toHaveBeenCalledWith({ refresh_token: "fake" });
});
it.each([
  null,
  {},
  { ...token, type: "bad" },
  { ...token, client_id: "different" },
  { ...token, refresh_token: "" },
])("reject token %#", async (saved) => {
  await expect(authorize(c, load(saved))).rejects.toThrow("auth:login");
});
it("rejects missing file", async () => {
  await expect(
    authorize(c, async (p) => {
      if (p === "token") throw Error("secret");
      return { installed: key };
    }),
  ).rejects.toThrow("auth:login");
});
it("checks adapter calls", async () => {
  const get = vi
    .fn()
    .mockResolvedValueOnce({ data: { values: [columns] } })
    .mockResolvedValueOnce({ data: { values: rows } })
    .mockResolvedValueOnce({ data: { values: settings } });
  const api = {
    values: { get },
    get: vi.fn(async () => ({ data: { sheets: [] } })),
  };
  expect(() => sheetsReader("other", api as never)).toThrow("TARGET");
  const read = sheetsReader(target, api as never);
  await expect(read.tabs()).rejects.toThrow("TAB");
  expect(await read.jobs()).toHaveLength(4);
  expect(await read.settings()).toMatchObject({ max_workers: 1 });
  expect(get.mock.calls.map(([p]) => p.range)).toEqual([
    "'Content Queue'!A1:Q1",
    "'Content Queue'!A2:Q",
    "Settings!A2:B",
  ]);
  for (const [p] of get.mock.calls)
    expect(p).toMatchObject({
      spreadsheetId: target,
      valueRenderOption: "UNFORMATTED_VALUE",
    });
  expect(
    await driveReader({
      list: vi.fn().mockResolvedValue({ data: { files: [] } }),
    })(),
  ).toBe(true);
  expect(() => config({})).toThrow("CONFIG");
});

import http from "node:http";
import { loopback } from "../src/google/loopback.js";
it("restricts callback, restores factory and closes on rejection without networking", async () => {
  const original = http.createServer;
  const close = vi.fn();
  const listen = vi.fn();
  const factory = vi.spyOn(http, "createServer").mockReturnValue({
    once: vi.fn(),
    listen,
    close,
    closeAllConnections: vi.fn(),
    listening: true,
  } as unknown as http.Server);
  try {
    await expect(
      loopback(async () => {
        http.createServer().listen(0, () => {});
        throw Error("cancel");
      }),
    ).rejects.toThrow("cancel");
    expect(http.createServer).toBe(factory);
    expect(listen).toHaveBeenCalledWith(0, "127.0.0.1", expect.any(Function));
    expect(close).toHaveBeenCalledOnce();
  } finally {
    factory.mockRestore();
  }
  expect(http.createServer).toBe(original);
});
