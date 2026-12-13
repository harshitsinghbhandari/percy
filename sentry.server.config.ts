import * as Sentry from "@sentry/nextjs";
import { SENTRY_DATA_COLLECTION, scrub } from "@/lib/scrub";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1,
  dataCollection: SENTRY_DATA_COLLECTION,
  // Never send keys: scrub every event, transaction, span and breadcrumb.
  beforeSend: (e) => scrub(e),
  beforeSendTransaction: (e) => scrub(e),
  beforeSendSpan: (s) => scrub(s),
  beforeBreadcrumb: (b) => scrub(b),
});
