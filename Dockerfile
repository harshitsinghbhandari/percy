# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY infra/copy-monaco.mjs infra/copy-monaco.mjs
RUN pnpm install --frozen-lockfile
COPY . .
# Public Sentry DSN is inlined into the browser bundle at build time.
ARG NEXT_PUBLIC_SENTRY_DSN=""
ARG SENTRY_ORG=""
ARG SENTRY_PROJECT=""
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN SENTRY_ORG=$SENTRY_ORG SENTRY_PROJECT=$SENTRY_PROJECT NEXT_TELEMETRY_DISABLED=1
# The Sentry auth token (source map upload) comes in as a BuildKit secret, never as a layer.
RUN --mount=type=secret,id=sentry_auth_token \
    SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null || true)" pnpm build && pnpm build:scripts
# better-sqlite3 loads its prebuilt binary through a computed path, which Next's tracer misses.
RUN cp -rL node_modules/better-sqlite3 /tmp/better-sqlite3

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 DATABASE_URL=/app/data/percy.db MIGRATIONS_DIR=/app/db/migrations NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/db/migrations ./db/migrations
COPY --from=build /app/infra/simplecpp.h ./infra/simplecpp.h
COPY --from=build /app/dist-scripts ./scripts
# The seed scripts need these at runtime (the bank JSON is optional).
COPY --from=build /app/seed ./seed
COPY --from=build /tmp/better-sqlite3 ./node_modules/better-sqlite3
RUN for d in /app/node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3; do rm -rf "$d" && cp -r /app/node_modules/better-sqlite3 "$d"; done
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
EXPOSE 3000
# Migrations run on every start (and so on every deploy), then the server.
CMD ["sh", "-c", "node scripts/db/migrate.mjs && node server.js"]
