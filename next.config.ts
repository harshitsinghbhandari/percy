import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// ponytail: cacheComponents off. Nearly every page is per-session (cookie + SQLite),
// so the classic dynamic model is simpler. Turn it on if static marketing pages need it.
const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["better-sqlite3"],
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default withSentryConfig(nextConfig, {
  silent: true,
  // Browser events go through our own origin so the CSP can stay 'self'.
  tunnelRoute: "/monitoring",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  telemetry: false,
});
