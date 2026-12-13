# Percy

**Percy turns any programming course into a personal tutor that actually runs your code.**

Upload the slides and past papers of a course and Percy builds an exam map (how much each topic is taught compared with how many marks it carries), writes practice questions in the professor's style weighted by those marks, and grades your code on real tests. Every generated question has to pass its own tests on the code runner before a student sees it. The demo course is IITB CS101 (C++ with simplecpp, no graphics).

Live at `https://percy.hsbhandari.dev`.

## What it does

- **Exam map.** AI extracts the topics from the slides and tags every past-paper question with its topic and marks. Taught share vs tested share, per topic.
- **Questions in the professor's style.** Write the function, find the bug, predict the output. Easy, exam and hard. At least 5 tests each, the last one hidden.
- **Self-check.** A question is kept only if its reference solution passes its own tests on the runner (and a find-the-bug starter must actually fail one). Failures are thrown away and regenerated.
- **Practice.** Monaco editor, Run with your own stdin, Submit against all tests, clear messages for compile errors, time limits and memory limits.
- **Tutoring.** "Why did I fail?" after a failed submit, "Explain this concept" tied to the topic and the course's own slides, and mistake patterns across attempts.
- **Readiness.** Recent pass rate per topic, weighted by exam marks. Topics you fail come back first in Next question.
- **Free tier, then your key.** 20 AI-assisted questions on CS101 on Percy's key (capped at about $1/day for everyone), then bring your own Anthropic, Gemini or OpenRouter key. Your key is called straight from the browser and never reaches the server. Running and submitting code is always free.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js UI + Monaco]
    BYOK[Your key: direct calls]
  end
  subgraph EC2["EC2 t3.medium, Docker Compose"]
    Caddy[Caddy, HTTPS]
    App[Next.js app<br/>API routes, grading, readiness<br/>free-tier proxy, SQLite + Drizzle]
    subgraph Private["internal network"]
      J0[Judge0 CE 1.13.1<br/>server + workers + Postgres + Redis]
    end
  end
  AI[(Anthropic / Gemini / OpenRouter)]
  Sentry[(Sentry)]
  UI -->|HTTPS| Caddy --> App
  App -->|runCode| J0
  App -->|free tier, Percy's key| AI
  BYOK -->|user's key| AI
  UI -. traces .-> Sentry
  App -. traces .-> Sentry
```

- Judge0 sits on a Docker network marked `internal`: no published ports, no route to or from the internet. The app is the only thing that reaches it.
- All code execution goes through one function, `runCode(lang, code, stdin, limits)` in `lib/runner`, so Judge0 can be swapped for Piston without touching anything else.
- With your own key, the browser calls the provider directly. The server only supplies the prompt (built from the database) and never sees the key. PDFs are read in the browser and sent only to the AI provider; Percy stores the exam map and the questions, never the files.
- Every AI pipeline step is its own Sentry span (`gen_ai.invoke_agent` per step, `gen_ai.chat` per model call with model, tokens and outcome), in the browser and on the server. Headers, bodies, prompts and anything shaped like a key are scrubbed before sending.

## Stack

TypeScript, Next.js 16 (App Router, Proxy), Tailwind v4 + shadcn/ui, Monaco (self-hosted), Recharts, Motion + canvas-confetti, SQLite + Drizzle, Auth.js (GitHub, Google), Judge0 CE, Anthropic SDK (server) and raw `fetch` (browser), Sentry, Vitest, Playwright, Docker Compose, Caddy, GitHub Actions.

## Run it locally

Requirements: Node 22+, pnpm 10, and `g++` (or clang on macOS).

```bash
pnpm install                      # also copies Monaco into public/monaco
cp .env.example .env.local
# In .env.local set: RUNNER=local   (see "Code runner" below)
pnpm db:migrate
pnpm seed                         # loads CS101; every question is self-checked on the runner
pnpm seed:demo                    # optional: a session with some progress, see "Demo session"
pnpm dev
```

Open http://localhost:3000 and click **Try CS101**.

### Code runner

Production uses Judge0. Judge0 CE 1.13.1 needs a cgroup v1 host, which Docker Desktop on macOS does not provide (submissions fail with `Internal Error ... /box/main.cpp`). For development set `RUNNER=local`: it compiles with your local `g++` and runs with a time limit. It has **no sandbox** and macOS ignores the memory limit, so it is refused when `NODE_ENV=production` unless `ALLOW_LOCAL_RUNNER=1` (only the CI e2e job sets that).

On a Linux host with cgroup v1 you can run real Judge0 locally:

```bash
cp infra/judge0.conf.example infra/judge0.conf
docker compose -f infra/docker-compose.judge0-dev.yml up -d      # Judge0 on 127.0.0.1:2358
# .env.local: JUDGE0_URL=http://127.0.0.1:2358 and JUDGE0_AUTH_TOKEN=<AUTHN_TOKEN from judge0.conf>
```

### AI

- **Free tier** needs `ANTHROPIC_API_KEY` in the server env. Without it, AI buttons send you to the key screen.
- **Your own key**: open `/key`, pick a provider, paste the key, optionally "Remember my key" (off keeps it for this tab only).
- **Upload** (`/upload`) always uses your own key.

### Demo session

With `DEMO_MODE=1`, visiting `/api/demo` switches the browser to the seeded demo session (strong on loops and arrays, weak on recursion and pointers, with mistake patterns already filled in). Use it for recording the demo video.

### Regenerating the CS101 bank with Percy

The hand-written questions in `seed/cs101.ts` are the fallback. To have Percy build the real bank from the actual course material (best model for the exam map, mid model for questions, each self-checked):

```bash
ANTHROPIC_API_KEY=... RUNNER=local pnpm bank:generate --slides ~/cs101/slides --papers ~/cs101/papers --count 30
pnpm seed
```

This writes `seed/cs101-bank.json` (questions and the measured exam map, never the PDFs) and logs its cost under an `offline-` day so it does not use up the live daily cap.

## Tests

```bash
pnpm test                # Vitest: grading, output matching, readiness, simplecpp swap, Judge0 mapping, limits, key scrubbing
pnpm build && pnpm e2e   # Playwright: open question, submit, pass; plus failures and a BYOK upload (provider mocked)
pnpm lint && pnpm typecheck
```

## Deploy

Push to `main` runs CI (lint, typecheck, unit, build, e2e), builds the image, copies it to the EC2 box over SSH, and restarts with `docker compose up -d`. Migrations run when the app container starts.

One-time server setup (Ubuntu 22.04, t3.medium, 30 GB, ports 22/80/443):

```bash
scp infra/server-setup.sh ubuntu@<ip>: && ssh ubuntu@<ip> ./server-setup.sh   # Docker, cgroup v1, swap, backup cron
sudo reboot
# then in /opt/percy: .env (from .env.example) and judge0.conf (from infra/judge0.conf.example), with real secrets
```

After the first deploy, load the course once: `cd /opt/percy && docker compose exec app node scripts/seed/seed.mjs`.

GitHub Actions secrets: `EC2_HOST`, `EC2_SSH_KEY`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`. Everything else lives only in `/opt/percy/.env` on the server.

Backups: `infra/backup.sh` runs daily from cron and keeps 14 days of SQLite snapshots in `/opt/percy/data/backups` (set `BACKUP_S3_URI` to also copy them to S3).

## Layout

| Path       | What                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/`     | Pages and API routes                                                                                                                       |
| `lib/`     | `runner/` (runCode, Judge0, local), `grading`, `readiness`, `ai/` (jobs, browser and server clients, pipeline), limits, session, scrubbing |
| `prompts/` | Every prompt, one versioned file per job                                                                                                   |
| `db/`      | Drizzle schema and migrations                                                                                                              |
| `seed/`    | CS101 seed questions, bank generator, demo session                                                                                         |
| `infra/`   | docker-compose, Caddyfile, simplecpp header, Judge0 config, server setup, backup                                                           |
| `e2e/`     | Playwright tests                                                                                                                           |
