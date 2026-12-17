import { columns, guard, queue } from "../src/domain.js";
import { vi } from "vitest";
export const scene = {
  id: 1,
  duration: 45,
  voice: "สวัสดี",
  visualQuery: "green tree",
};
const stamp = "2026-12-16T10:00:00+07:00";
export const rows = ["PENDING", "DRAFT", "DRAFT", "PENDING"].map((s, i) => [
  "CT-00" + (i + 1),
  stamp,
  "science",
  "ต้นไม้",
  "รู้ไหม",
  "สวัสดี",
  JSON.stringify([scene]),
  45,
  "caption",
  "#tree",
  "reference",
  s,
  0,
  "",
  "",
  stamp,
  0,
]);
export const settings = Object.entries({
  execution_mode: "MANUAL",
  polling_enabled: false,
  cron_enabled: false,
  auto_publish: false,
  language: "th-TH",
  width: 1080,
  height: 1920,
  fps: 30,
  default_duration: 45,
  max_workers: 1,
});
export function fake(data = rows) {
  return {
    tabs: vi.fn(async () => [] as string[]),
    jobs: vi.fn(async () => queue(columns, data)),
    drive: vi.fn(async () => true),
    reviewSettings: vi.fn(async () => ({
      config: guard(settings),
      testData: null,
    })),
    settings: vi.fn(async () => guard(settings)),
    write: vi.fn(),
    upload: vi.fn(),
    provider: vi.fn(),
  };
}
