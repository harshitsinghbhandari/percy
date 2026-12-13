import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { freeAiQuestions, sessions, type MistakeSummary } from "@/db/schema";
import { buildTutorJob } from "@/lib/ai/context";
import { runJobServer } from "@/lib/ai/server";
import { HttpError, parseBody, route } from "@/lib/api";
import { AI_LIMIT_PER_MIN, clientIp, freeTierStatus, rateLimit } from "@/lib/limits";
import { getSessionCtx } from "@/lib/session";

const Body = z.object({
  job: z.enum(["feedback", "explain", "patterns"]),
  questionId: z.string().optional(),
  attemptId: z.number().int().optional(),
});

/**
 * Free tier: tutoring on the preloaded course with Percy's key. The prompt is built here from the
 * DB, never taken from the client, so this can't be used as a general Claude proxy.
 */
export const POST = route(async (req) => {
  if (!rateLimit(`ai:${clientIp(req)}`, AI_LIMIT_PER_MIN)) throw new HttpError(429, "Too many AI requests. Wait a minute.");
  const body = await parseBody(req, Body);
  const ctx = await getSessionCtx();
  const { job, questionId, isPublic } = buildTutorJob(ctx, body.job, body);
  if (!isPublic) throw new HttpError(402, "Your own courses use your own key.", { byok: true });

  const tier = freeTierStatus(ctx);
  const already = questionId
    ? !!db
        .select()
        .from(freeAiQuestions)
        .where(and(eq(freeAiQuestions.questionId, questionId), inArray(freeAiQuestions.sessionId, ctx.sessionIds)))
        .get()
    : true;
  // Help on a question already counted is free, as long as the global cap and key allow it.
  if (!tier.available && !(already && tier.reason === "used_up")) {
    throw new HttpError(
      402,
      tier.reason === "daily_cap"
        ? "Percy's free AI is out for today. Add your own key to keep going."
        : tier.reason === "no_key"
          ? "Free AI isn't set up on this server. Add your own key."
          : `You've used all ${tier.limit} free AI questions. Add your own key to keep going.`,
      { byok: true, reason: tier.reason },
    );
  }
  if (body.job === "patterns" && tier.used === 0) throw new HttpError(400, "Try a few questions first.");

  const result = await Sentry.startSpan(
    {
      name: `invoke_agent ${job.name}`,
      op: "gen_ai.invoke_agent",
      attributes: { "gen_ai.agent.name": job.name, "gen_ai.pipeline.name": "tutor" },
    },
    () => runJobServer(job, { sessionId: ctx.sid, questionId }),
  );

  if (questionId && !already) {
    db.insert(freeAiQuestions).values({ sessionId: ctx.sid, questionId }).onConflictDoNothing().run();
    db.update(sessions)
      .set({ freeAiUsed: sql`${sessions.freeAiUsed} + 1` })
      .where(eq(sessions.id, ctx.sid))
      .run();
  }
  if (body.job === "patterns")
    db.update(sessions)
      .set({ mistakeSummary: result as MistakeSummary })
      .where(eq(sessions.id, ctx.sid))
      .run();
  return NextResponse.json({ result, freeTier: freeTierStatus(ctx) });
});
