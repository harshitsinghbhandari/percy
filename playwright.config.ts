import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);

// Runs against a production build (`pnpm build` first). The code runner is the local g++
// runner so CI needs no Judge0; ALLOW_LOCAL_RUNNER opts in explicitly.
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `pnpm db:migrate && pnpm seed && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}/about`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      DATABASE_URL: process.env.E2E_DATABASE_URL ?? "./data/e2e.db",
      RUNNER: "local",
      ALLOW_LOCAL_RUNNER: "1",
      ANTHROPIC_API_KEY: "",
      AUTH_SECRET: "e2e-only-secret",
    },
  },
});
