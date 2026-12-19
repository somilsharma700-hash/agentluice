// Structured logging + error-monitoring hook (Sentry slot).
// Rules: one JSON line per event; never log secrets, tokens, passwords,
// full emails/phones, or request bodies. captureError is best-effort and
// must never throw into a user flow.
const SECRET_KEY = /pass|token|secret|key|cookie|auth|hash|email|phone/i;

function scrub(value: unknown, depth = 0): unknown {
  if (depth > 3) return "[depth]";
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => scrub(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>))
      out[k] = SECRET_KEY.test(k) ? "[redacted]" : scrub(v, depth + 1);
    return out;
  }
  if (typeof value === "string") return value.slice(0, 300);
  return value;
}

export function logEvent(level: "info" | "warn" | "error", event: string, fields: Record<string, unknown> = {}) {
  try {
    const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...(scrub(fields) as object) });
    if (level === "error") console.error(line); else console.log(line);
  } catch { /* logging must never break the request */ }
}

/** Report an error to Sentry when SENTRY_DSN is set; always structured-log. */
const scrubText = (t: string) => t
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
  .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, "[phone]")
  .replace(/\b[A-Za-z0-9_-]{24,}\b/g, "[token]");

export async function captureError(error: unknown, context: Record<string, unknown> = {}) {
  const message = scrubText(error instanceof Error ? error.message : String(error));
  logEvent("error", "capture_error", { message: message.slice(0, 300), ...context });
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return false;
  try {
    // Minimal Sentry envelope via the store API — no SDK dependency until
    // the owner connects a Sentry project (then @sentry/nextjs can replace
    // this slot; callers do not change).
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/\//g, "");
    const res = await fetch(`${u.protocol}//${u.host}/api/${projectId}/store/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${u.username}, sentry_client=louis-agent/1.0`,
      },
      body: JSON.stringify({
        event_id: crypto.randomUUID().replaceAll("-", ""),
        timestamp: new Date().toISOString(),
        platform: "node",
        level: "error",
        logger: "louis-agent",
        message: { formatted: message.slice(0, 500) },
        extra: scrub(context),
        environment: process.env.NODE_ENV ?? "development",
      }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch { return false; }
}
