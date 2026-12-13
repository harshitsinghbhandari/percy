import * as Sentry from "@sentry/nextjs";
import { SENTRY_DATA_COLLECTION, scrub } from "@/lib/scrub";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1,
  dataCollection: SENTRY_DATA_COLLECTION,
  beforeSend: (e) => scrub(e),
  beforeSendTransaction: (e) => scrub(e),
  beforeBreadcrumb: (b) => scrub(b),
});
