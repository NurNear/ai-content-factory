import { fail } from "../errors.js";

const MODEL_PATTERN = /^[A-Za-z0-9._-]{3,80}$/;

export interface GeminiHttpOptions {
  readonly apiKey: string;
  readonly model: string;
  readonly payload: unknown;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

// Single-shot POST to Google AI Studio REST API with zero auto-retries.
// API key is sent strictly in the x-goog-api-key header, never in the URL.
export async function postGeminiJson(
  options: GeminiHttpOptions,
): Promise<unknown> {
  if (!options.apiKey || options.apiKey.trim().length < 10) {
    fail("MISSING_GEMINI_API_KEY", 2);
  }
  if (!MODEL_PATTERN.test(options.model)) {
    fail("INVALID_GEMINI_MODEL", 2);
  }
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${options.model}:generateContent`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": options.apiKey,
      },
      body: JSON.stringify(options.payload),
      redirect: "error",
      signal: AbortSignal.timeout(options.timeoutMs ?? 90_000),
    });
  } catch {
    return fail("GEMINI_NETWORK_ERROR", 6);
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      fail("GEMINI_AUTH_ERROR", 5);
    }
    if (response.status === 429) {
      fail("GEMINI_RATE_LIMIT", 6);
    }
    if (response.status === 400) {
      fail("GEMINI_BAD_REQUEST", 2);
    }
    fail(`GEMINI_HTTP_${response.status}`, 6);
  }

  try {
    return await response.json();
  } catch {
    return fail("GEMINI_INVALID_RESPONSE", 6);
  }
}
