export class Failure extends Error {
  constructor(
    message: string,
    readonly exit = 1,
  ) {
    super(message);
  }
}
export function fail(message: string, exit = 1): never {
  throw new Failure(message, exit);
}
export function safe(error: unknown) {
  if (error instanceof Failure) return error;
  const e = error as {
    response?: { data?: { error?: unknown } };
    message?: string;
  };
  if (
    e?.response?.data?.error === "invalid_grant" ||
    e?.message === "invalid_grant"
  )
    return new Failure("INVALID_GRANT — npm run auth:login", 5);
  return new Failure("API_OR_RUNTIME_ERROR", 6);
}
