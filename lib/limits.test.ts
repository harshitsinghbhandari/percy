import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

// Fresh DB for this file; modules read DATABASE_URL on import.
process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "percy-limits-")), "t.db");
process.env.FREE_TIER_QUESTIONS = "20";
process.env.FREE_TIER_DAILY_CAP_USD = "1";

type Limits = typeof import("./limits");
let L: Limits;
let db: typeof import("@/db").db;
let sessions: typeof import("@/db/schema").sessions;

beforeAll(async () => {
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  ({ db } = await import("@/db"));
  ({ sessions } = await import("@/db/schema"));
  migrate(db, { migrationsFolder: "./db/migrations" });
  L = await import("./limits");
});

const ctx = (ids: string[]) => ({ sid: ids[0], userId: null, user: null, sessionIds: ids });

describe("free tier", () => {
  it("is off without a server key", () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(L.freeTierStatus(ctx(["a"])).reason).toBe("no_key");
  });
  it("stops at 20 questions, counted across a user's merged sessions", () => {
    process.env.ANTHROPIC_API_KEY = "test";
    db.insert(sessions)
      .values([
        { id: "s1", freeAiUsed: 12 },
        { id: "s2", freeAiUsed: 7 },
      ])
      .run();
    expect(L.freeTierStatus(ctx(["s1", "s2"]))).toMatchObject({ available: true, used: 19 });
    db.insert(sessions).values({ id: "s3", freeAiUsed: 1 }).run();
    expect(L.freeTierStatus(ctx(["s1", "s2", "s3"]))).toMatchObject({ available: false, reason: "used_up", used: 20 });
  });
  it("switches off for everyone once today's spend reaches the cap", () => {
    L.logUsage({
      sessionId: "x",
      questionId: null,
      job: "feedback",
      model: "claude-haiku-5-5",
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0.6,
    });
    expect(L.freeTierStatus(ctx(["fresh"])).available).toBe(true);
    L.logUsage({
      sessionId: "y",
      questionId: null,
      job: "feedback",
      model: "claude-haiku-5-5",
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0.41,
    });
    expect(L.freeTierStatus(ctx(["fresh"]))).toMatchObject({ available: false, reason: "daily_cap" });
  });
  it("offline bank generation doesn't count toward today's cap", () => {
    const before = L.todayCostUsd();
    L.logUsage({
      offline: true,
      sessionId: null,
      questionId: null,
      job: "question_generation",
      model: "claude-sonnet-5-5",
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 5,
    });
    expect(L.todayCostUsd()).toBeCloseTo(before);
  });
});

describe("rate limit", () => {
  it("allows N per window then blocks", () => {
    for (let i = 0; i < 3; i++) expect(L.rateLimit("t", 3, 60_000)).toBe(true);
    expect(L.rateLimit("t", 3, 60_000)).toBe(false);
    expect(L.rateLimit("other", 3, 60_000)).toBe(true);
  });
});

describe("cost", () => {
  it("prices Haiku 5.5 at $0.10 / $0.50 per million tokens", async () => {
    const { costUsd } = await import("./ai/models");
    expect(costUsd("claude-haiku-5-5", 1_000_000, 1_000_000)).toBeCloseTo(0.6);
  });
});
