import { expect, it, vi } from "vitest";
import net from "node:net";
it("imports services without network, listeners, env or polling", async () => {
  const spies = [
    vi.spyOn(net.Socket.prototype, "connect"),
    vi.spyOn(net.Server.prototype, "listen"),
    vi.spyOn(process, "loadEnvFile"),
    vi.spyOn(globalThis, "setInterval"),
    vi.spyOn(globalThis, "fetch"),
  ];
  try {
    await import("../src/cli.js");
    await import("../src/render/demo.js");
    await import("../src/google/read.js");
    await import("../src/google/destination.js");
    await import("../src/presets/storybook.js");
    await import("../src/story/schema.js");
    await import("../src/story/characters.js");
    await import("../src/story/storyboard.js");
    await import("../src/story/manifest.js");
    await import("../src/story/service.js");
    await import("../src/media/local-image.js");
    await import("../src/media/local-video.js");
    await import("../src/media/image-provider.js");
    await import("../src/audio/import.js");
    await import("../src/render/image-motion.js");
    await import("../src/render/story.js");
    await import("../src/google/gemini-http.js");
    await import("../src/audio/gemini-tts.js");
    await import("../src/media/gemini-image.js");
    await import("../src/story/media-service.js");
    await import("../src/story/production.js");
    await import("../src/google/deliver.js");
    await import("../src/google/status.js");
    await import("../src/story/delivery-service.js");
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  } finally {
    vi.restoreAllMocks();
  }
}, 20000);
