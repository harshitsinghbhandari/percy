// Keeps API keys out of Sentry. Used by beforeSend / beforeSendTransaction / beforeBreadcrumb on browser and server.

const KEY_PATTERNS = [
  /sk-ant-[A-Za-z0-9_-]{8,}/g, // Anthropic
  /sk-or-[A-Za-z0-9_-]{8,}/g, // OpenRouter
  /AIza[0-9A-Za-z_-]{20,}/g, // Google / Gemini
  /sk-[A-Za-z0-9_-]{20,}/g, // anything else OpenAI-shaped
  /(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi,
];
const SECRET_KEYS = /^(x-api-key|x-goog-api-key|authorization|cookie|set-cookie|api[_-]?key|key|apikey|x-auth-token)$/i;

export function redactString(s: string): string {
  let out = s;
  for (const re of KEY_PATTERNS)
    out = out.replace(re, (m, p1) => (typeof p1 === "string" && /bearer/i.test(p1) ? `${p1}[redacted]` : "[redacted]"));
  // Gemini keys in query strings, just in case some caller still uses ?key=
  return out.replace(/([?&]key=)[^&\s"]+/gi, "$1[redacted]");
}

/** Deep-copies and redacts: secret-named fields are blanked, every string is pattern-scrubbed. */
export function scrub<T>(value: T, depth = 0): T {
  if (depth > 12) return value;
  if (typeof value === "string") return redactString(value) as T;
  if (Array.isArray(value)) return value.map((v) => scrub(v, depth + 1)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SECRET_KEYS.test(k) ? "[redacted]" : scrub(v, depth + 1);
    }
    return out as T;
  }
  return value;
}

/**
 * Sentry 11 collects headers, bodies and AI prompts by default. Percy turns all of it off:
 * headers can carry API keys, and prompts carry student code.
 */
export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [] as never[],
  urlQueryParams: false,
  genAI: { inputs: false, outputs: false },
  stackFrameVariables: false,
};
