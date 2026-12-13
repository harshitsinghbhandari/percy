// Bundled into the CLI scripts (migrate/seed) in place of @sentry/nextjs: they don't report to Sentry.
type Span = { setAttribute: () => void; setAttributes: () => void; setStatus: () => void };
const span: Span = { setAttribute() {}, setAttributes() {}, setStatus() {} };
export function startSpan<T>(_opts: unknown, fn: (s: Span) => T): T {
  return fn(span);
}
export function captureException() {}
