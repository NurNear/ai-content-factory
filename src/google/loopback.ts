import http from "node:http";

// local-auth 3.0.1 creates its listener synchronously without a host option.
// Restrict that single server in the one-shot login CLI, restoring the
// factory before yielding to the event loop.
export async function loopback<T>(start: () => Promise<T>): Promise<T> {
  const create = http.createServer;
  let callback: http.Server | undefined;
  let pending: Promise<T>;
  const timeout = AbortSignal.timeout(300000);
  let rejectLogin: (reason: Error) => void;
  const failure = new Promise<never>((_, reject) => {
    rejectLogin = reject;
  });
  try {
    http.createServer = ((...args: Parameters<typeof create>) => {
      const server = create(...args);
      callback = server;
      const listen = server.listen;
      server.once("error", rejectLogin);
      server.listen = function (port: number, ready: () => void) {
        return Reflect.apply(listen, server, [port, "127.0.0.1", ready]);
      } as typeof listen;
      return server;
    }) as typeof create;
    pending = start();
  } finally {
    http.createServer = create;
  }
  const expire = () => rejectLogin(new Error("LOGIN_TIMEOUT"));
  timeout.addEventListener("abort", expire);
  try {
    return await Promise.race([pending, failure]);
  } finally {
    timeout.removeEventListener("abort", expire);
    if (callback?.listening) {
      callback.close();
      callback.closeAllConnections();
    }
  }
}
