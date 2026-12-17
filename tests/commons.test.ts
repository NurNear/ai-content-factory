import { it, expect, vi, afterEach, beforeEach } from "vitest";
import { mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { commons } from "../src/media/commons.js";
import { cachedNarration } from "../src/audio/demo.js";
import { cli } from "../src/cli.js";
const bytes = Buffer.from("1a45dfa30102", "hex");
const video = {
  size: bytes.length,
  width: 1920,
  height: 1080,
  duration: 15,
  mime: "video/webm",
  sha1: createHash("sha1").update(bytes).digest("hex"),
  url: "https://upload.wikimedia.org/wikipedia/commons/d/dd/Rain.webm",
  descriptionurl: "https://commons.wikimedia.org/wiki/File:Rain.webm",
  extmetadata: {
    Artist: { value: "<b>Test</b>" },
    LicenseShortName: { value: "CC0" },
    License: { value: "cc0" },
    LicenseUrl: {
      value: "http://creativecommons.org/publicdomain/zero/1.0/deed.en",
    },
  },
};
let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "acf-media-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});
function setup(info: unknown = video) {
  const fetcher = vi.fn<typeof fetch>(async (input) => {
    if (String(input).includes("rest.php"))
      return Response.json({ pages: [{ id: 12 }] });
    if (String(input).includes("api.php"))
      return Response.json({
        query: {
          pages: [{ pageid: 12, title: "File:Rain.webm", imageinfo: [info] }],
        },
      });
    return new Response(bytes, { headers: { "content-type": "video/webm" } });
  });
  return { api: commons(fetcher, dir), fetcher };
}
it("searches by visual query, verifies rights and caches one download", async () => {
  const { api, fetcher } = setup();
  const list = await api.search("rain");
  expect(list).toHaveLength(1);
  expect(fetcher).toHaveBeenCalledTimes(2);
  const item = await api.byId(12);
  const first = await api.download(item);
  expect(first.cacheHit).toBe(false);
  expect(
    JSON.parse(await readFile(first.file + ".json", "utf8")),
  ).toMatchObject({ license: "CC0 1.0", artist: "Test", reviewRequired: true });
  expect((await api.download(item)).cacheHit).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(4);
  await writeFile(first.file, Buffer.alloc(bytes.length));
  await expect(api.download(item)).rejects.toThrow("MEDIA_INTEGRITY_FAILED");
});
it.each([
  { url: "https://example.org/a.webm" },
  { size: 70 * 1024 * 1024 },
  { mime: "video/mp4" },
  { extmetadata: {} },
  { extmetadata: { ...video.extmetadata, License: { value: "cc-by" } } },
  {
    extmetadata: {
      ...video.extmetadata,
      LicenseUrl: { value: "https://example.org" },
    },
  },
])("refuses unverified file %#", async (patch) => {
  const { api, fetcher } = setup({ ...video, ...patch });
  await expect(api.byId(12)).rejects.toThrow("NO_VERIFIED_CC0_VIDEO");
  expect(fetcher).toHaveBeenCalledOnce();
});
it("stops on service failures without retry or error leakage", async () => {
  const { api, fetcher } = setup();
  fetcher.mockRejectedValueOnce(Error("sensitive"));
  await expect(api.search("rain")).rejects.toThrow("COMMONS_REQUEST_FAILED");
  expect(fetcher).toHaveBeenCalledOnce();
});
it("does not download via redirects or save a bad response", async () => {
  const { api, fetcher } = setup();
  const item = await api.byId(12);
  fetcher.mockResolvedValueOnce(
    new Response(Buffer.alloc(7), {
      headers: { "content-type": "video/webm" },
    }),
  );
  await expect(api.download(item)).rejects.toThrow("COMMONS_REQUEST_FAILED");
  expect(fetcher.mock.calls[1][1]?.redirect).toBe("error");
});
it("rejects missing cached audio without generating it", async () => {
  await expect(cachedNarration("dummy", dir)).rejects.toThrow(
    "DEMO_AUDIO_REQUIRED",
  );
});
it("validates CLI usage before dispatch", async () => {
  const fn = vi.fn();
  for (const args of [
    ["assets:get", "../bad"],
    ["assets:search"],
    ["subs:demo", "CT-004"],
  ])
    expect(await cli(args, fn, vi.fn(), vi.fn())).toBe(2);
  expect(fn).not.toHaveBeenCalled();
});
