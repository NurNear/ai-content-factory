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
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  } finally {
    vi.restoreAllMocks();
  }
}, 20000);
