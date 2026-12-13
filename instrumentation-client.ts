import * as Sentry from "@sentry/nextjs";
import { SENTRY_DATA_COLLECTION, scrub } from "@/lib/scrub";

const PROVIDER_HOSTS = /api\.anthropic\.com|generativelanguage\.googleapis\.com|openrouter\.ai/;

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  integrations: [Sentry.browserTracingIntegration()],
  tracesSampleRate: 1,
  dataCollection: SENTRY_DATA_COLLECTION,
  // Trace headers only to our own API, never to AI providers (they'd reject or log them).
  tracePropagationTargets: [/^\//],
  beforeSend: (e) => scrub(e),
  beforeSendTransaction: (e) => scrub(e),
  beforeSendSpan: (s) => scrub(s),
  beforeBreadcrumb: (b) => {
    // Provider calls carry the user's key in headers; keep only method + host + status.
    if ((b.category === "fetch" || b.category === "xhr") && typeof b.data?.url === "string" && PROVIDER_HOSTS.test(b.data.url)) {
      return { ...b, data: { method: b.data.method, url: new URL(b.data.url).origin, status_code: b.data.status_code } };
    }
    return scrub(b);
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
