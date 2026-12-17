import { z } from "zod";
import { createHash, randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  readFile,
  writeFile,
  rename,
  unlink,
} from "node:fs/promises";
import { join } from "node:path";
import { fail } from "../errors.js";
import type { Assets } from "../pipeline.js";
const limit = 64 * 1024 * 1024;
const source = "https://commons.wikimedia.org/w/api.php";
const license = "https://creativecommons.org/publicdomain/zero/1.0/";
const video = z.object({
  size: z.int().positive().max(limit),
  width: z.int().positive(),
  height: z.int().positive(),
  duration: z.number().positive(),
  mime: z.literal("video/webm"),
  sha1: z.string().regex(/^[a-f0-9]{40}$/),
  url: z.url().refine((s) => {
    const u = new URL(s);
    return (
      u.origin === "https://upload.wikimedia.org" &&
      !u.username &&
      !u.password &&
      /^\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\/[^/]+\.webm$/i.test(
        u.pathname,
      )
    );
  }),
  descriptionurl: z
    .url()
    .startsWith("https://commons.wikimedia.org/wiki/File:"),
  extmetadata: z.object({
    Artist: z.object({
      value: z
        .string()
        .transform((s) => s.replace(/<[^>]*>/g, "").trim())
        .pipe(z.string().min(1)),
    }),
    LicenseShortName: z.object({ value: z.literal("CC0") }),
    License: z.object({ value: z.literal("cc0") }),
    LicenseUrl: z.object({
      value: z
        .string()
        .regex(
          /^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/(deed\.en)?$/,
        ),
    }),
  }),
});
const record = z.object({
  pageid: z.int().positive(),
  title: z.string().startsWith("File:"),
  imageinfo: z.tuple([video]),
});
export type StockVideo = z.infer<typeof record>;
const hash = (alg: string, b: Buffer) =>
  createHash(alg).update(b).digest("hex");
async function request(
  url: string,
  cap: number,
  mime: string,
  fetcher: typeof fetch,
) {
  try {
    const response = await fetcher(url, {
      redirect: "error",
      signal: AbortSignal.timeout(60000),
      headers: {
        "User-Agent":
          "AIContentFactory/1.0 (https://github.com/NurNear/ai-content-factory)",
      },
    });
    if (
      !response.ok ||
      !response.body ||
      response.headers.get("content-type")?.split(";")[0] !== mime ||
      Number(response.headers.get("content-length")) > cap
    ) {
      await response.body?.cancel();
      throw Error();
    }
    let count = 0;
    const chunks: Buffer[] = [];
    for await (const chunk of response.body) {
      count += chunk.length;
      if (count > cap) throw Error();
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  } catch {
    return fail("COMMONS_REQUEST_FAILED", 9);
  }
}
function verify(data: Buffer, info: StockVideo["imageinfo"][0]) {
  if (
    data.length !== info.size ||
    data.subarray(0, 4).toString("hex") !== "1a45dfa3" ||
    hash("sha1", data) !== info.sha1
  )
    fail("MEDIA_INTEGRITY_FAILED", 9);
  return hash("sha256", data);
}
async function save(path: string, data: string | Buffer) {
  const tmp = path + "." + randomUUID();
  await writeFile(tmp, data, { mode: 0o600, flag: "wx" });
  try {
    await rename(tmp, path);
  } finally {
    await unlink(tmp).catch(() => undefined);
  }
}
export function commons(fetcher = fetch, dir = "assets/commons"): Assets {
  async function lookup(ids: number[]) {
    if (!ids.length) return [];
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      pageids: ids.join("|"),
      prop: "imageinfo",
      iiprop: "url|size|mime|sha1|extmetadata",
      iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist|License",
    });
    const bytes = await request(
      source + "?" + params,
      1024 * 1024,
      "application/json",
      fetcher,
    );
    try {
      const result = JSON.parse(bytes.toString());
      if (result.error || result.warnings) throw Error();
      const pages = z.array(z.unknown()).parse(result.query?.pages ?? []);
      return pages.flatMap((p) => {
        const parsed = record.safeParse(p);
        return parsed.success && ids.includes(parsed.data.pageid)
          ? [parsed.data]
          : [];
      });
    } catch {
      return fail("COMMONS_SEARCH_FAILED", 9);
    }
  }
  return {
    async search(query: string) {
      if (!/^[a-zA-Z][a-zA-Z0-9 ]{0,79}$/.test(query))
        fail("INVALID_VISUAL_QUERY", 9);
      const url =
        "https://commons.wikimedia.org/w/rest.php/v1/search/page?q=" +
        encodeURIComponent(query + " filetype:video") +
        "&limit=10";
      const payload = await request(
        url,
        1024 * 1024,
        "application/json",
        fetcher,
      );
      let ids: number[];
      try {
        const pages = z
          .array(z.object({ id: z.int().positive() }))
          .max(10)
          .parse(JSON.parse(payload.toString()).pages);
        ids = pages.map((p) => p.id);
      } catch {
        return fail("COMMONS_SEARCH_FAILED", 9);
      }
      return lookup(ids);
    },
    async byId(id: number) {
      if (!Number.isSafeInteger(id) || id <= 0) fail("INVALID_PAGE_ID", 9);
      const match = (await lookup([id])).find((p) => p.pageid === id);
      if (!match) fail("NO_VERIFIED_CC0_VIDEO", 9);
      return match;
    },
    async download(candidate: StockVideo) {
      const parsed = record.safeParse(candidate);
      if (!parsed.success) fail("UNVERIFIED_MEDIA", 9);
      const {
        pageid,
        title,
        imageinfo: [v],
      } = parsed.data;
      await mkdir(dir, { recursive: true, mode: 0o700 });
      if (!(await lstat(dir)).isDirectory()) fail("INVALID_MEDIA_DIRECTORY", 9);
      const file = join(dir, pageid + "-" + v.sha1 + ".webm");
      let data: Buffer,
        cacheHit = true;
      try {
        const stat = await lstat(file);
        if (!stat.isFile() || stat.size !== v.size)
          fail("MEDIA_INTEGRITY_FAILED", 9);
        data = await readFile(file);
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
        cacheHit = false;
        data = await request(v.url, v.size, "video/webm", fetcher);
      }
      const sha256 = verify(data, v);
      if (!cacheHit) await save(file, data);
      const meta = {
        provider: "Wikimedia Commons",
        pageid,
        title,
        artist: v.extmetadata.Artist.value,
        source: v.descriptionurl,
        original: v.url,
        license: "CC0 1.0",
        licenseUrl: license,
        checkedAt: new Date().toISOString(),
        sha256,
        sha1: v.sha1,
        bytes: v.size,
        width: v.width,
        height: v.height,
        duration: v.duration,
        reviewRequired: true,
      };
      await save(file + ".json", JSON.stringify(meta, null, 2));
      return { file, cacheHit, ...meta };
    },
  };
}
