import { loopback } from "./loopback.js";
import { google } from "googleapis";
import { authenticate } from "@google-cloud/local-auth";
import { readFile, writeFile, rename, chmod, unlink } from "node:fs/promises";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Config } from "../config.js";
import { fail } from "../errors.js";

const required = z.string().regex(/^[^\s]+$/);
const client = { client_id: required, client_secret: required };
const desktop = z.object({
  installed: z.object({
    ...client,
    redirect_uris: z
      .array(z.string())
      .min(1)
      .refine((a) => /^http:\/\/localhost(?:\/.*)?$/.test(a[0])),
  }),
});
const token = z.object({
  ...client,
  type: z.literal("authorized_user"),
  refresh_token: required,
});
const read = async (path: string): Promise<unknown> =>
  JSON.parse(await readFile(path, "utf8"));
const recovery = "INVALID_OR_MISSING_TOKEN — npm run auth:login";
async function installed(c: Config, load: typeof read) {
  try {
    return desktop.parse(await load(c.GOOGLE_CREDENTIALS_PATH)).installed;
  } catch {
    return fail("INVALID_DESKTOP_CREDENTIALS", 5);
  }
}
export async function authorize(
  c: Config,
  load = read,
  OAuth = google.auth.OAuth2,
) {
  const key = await installed(c, load);
  try {
    const saved = token.parse(await load(c.GOOGLE_TOKEN_PATH));
    if (saved.client_id !== key.client_id) fail(recovery);
    const auth = new OAuth(key.client_id, key.client_secret);
    auth.setCredentials({ refresh_token: saved.refresh_token });
    return auth;
  } catch {
    return fail(recovery, 5);
  }
}
export async function login(c: Config) {
  const key = await installed(c, read);
  const path = c.GOOGLE_TOKEN_PATH;
  const temp = path + "." + randomUUID();
  try {
    const auth = await loopback(() =>
      authenticate({
        keyfilePath: c.GOOGLE_CREDENTIALS_PATH,
        scopes: [
          "https://www.googleapis.com/auth/spreadsheets",
          "https://www.googleapis.com/auth/drive.file",
        ],
      }),
    );
    const data = token.parse({
      ...key,
      type: "authorized_user",
      refresh_token: auth.credentials.refresh_token,
    });
    await chmod(dirname(path), 0o700);
    await writeFile(temp, JSON.stringify(data), { mode: 0o600, flag: "wx" });
    await rename(temp, path);
    return { authorized: true };
  } catch {
    await unlink(temp).catch(() => undefined);
    return fail("LOGIN_FAILED — check consent and refresh token", 5);
  }
}
