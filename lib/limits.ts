import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { aiUsage, sessions } from "@/db/schema";
import type { SessionCtx } from "./session";

// ponytail: in-memory sliding windows, fine for one app container. Move to SQLite/Redis if we scale out.
const hits = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    hits.set(key, arr);
    return false;
  }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 50_000) hits.clear();
  return true;
}

/** Caddy is the only thing in front of the app, so the first X-Forwarded-For entry is the client. */
export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

export const RUN_LIMIT_PER_MIN = Number(process.env.RUN_LIMIT_PER_MIN ?? 30);
export const AI_LIMIT_PER_MIN = Number(process.env.AI_LIMIT_PER_MIN ?? 10);

/** The cap resets at midnight IST. */
export function today(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

export function todayCostUsd(): number {
  const r = db
    .select({ total: sql<number>`coalesce(sum(${aiUsage.costUsd}), 0)` })
    .from(aiUsage)
    .where(eq(aiUsage.day, today()))
    .get();
  return r?.total ?? 0;
}

export type FreeTier = { available: boolean; reason?: "no_key" | "daily_cap" | "used_up"; used: number; limit: number };

export function freeTierStatus(ctx: SessionCtx): FreeTier {
  const limit = Number(process.env.FREE_TIER_QUESTIONS ?? 20);
  const cap = Number(process.env.FREE_TIER_DAILY_CAP_USD ?? 1);
  const used =
    db
      .select({ n: sql<number>`coalesce(sum(${sessions.freeAiUsed}), 0)` })
      .from(sessions)
      .where(inArray(sessions.id, ctx.sessionIds))
      .get()?.n ?? 0;
  if (!process.env.ANTHROPIC_API_KEY) return { available: false, reason: "no_key", used, limit };
  if (todayCostUsd() >= cap) return { available: false, reason: "daily_cap", used, limit };
  if (used >= limit) return { available: false, reason: "used_up", used, limit };
  return { available: true, used, limit };
}

export function logUsage({
  offline,
  ...row
}: {
  offline?: boolean;
  sessionId: string | null;
  questionId: string | null;
  job: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}) {
  db.insert(aiUsage)
    .values({ ...row, day: offline ? `offline-${today()}` : today() })
    .run();
}

export { and, eq };
