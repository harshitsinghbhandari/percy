import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { attempts, courses, questions, topics } from "@/db/schema";
import { ownsCourse, type SessionCtx } from "../session";
import { jobs, type Job, type TutorJob } from "./jobs";

export class NotFound extends Error {}

function loadQuestion(ctx: SessionCtx, questionId: string) {
  const row = db
    .select({ q: questions, t: topics, c: courses })
    .from(questions)
    .innerJoin(topics, eq(topics.id, questions.topicId))
    .innerJoin(courses, eq(courses.id, questions.courseId))
    .where(eq(questions.id, questionId))
    .get();
  if (!row || !ownsCourse(ctx, row.c.owner)) throw new NotFound("Question not found");
  return row;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}\n...[truncated]` : s);

/**
 * Builds the job for a tutoring request from the DB. Used by the free-tier proxy and, via
 * /api/ai/context, by the browser for bring-your-own-key calls. Hidden test data never goes in.
 */
export function buildTutorJob(
  ctx: SessionCtx,
  job: TutorJob,
  ids: { questionId?: string; attemptId?: number },
): { job: Job<unknown>; questionId: string | null; isPublic: boolean } {
  if (job === "explain") {
    const r = loadQuestion(ctx, ids.questionId ?? "");
    return {
      job: jobs.explain({ courseName: r.c.name, topic: r.t.name, topicSummary: r.t.summary, question: r.q.prompt }),
      questionId: r.q.id,
      isPublic: r.c.owner === "public",
    };
  }
  if (job === "feedback") {
    const a = db
      .select()
      .from(attempts)
      .where(eq(attempts.id, ids.attemptId ?? -1))
      .get();
    if (!a || !ctx.sessionIds.includes(a.sessionId)) throw new NotFound("Attempt not found");
    const r = loadQuestion(ctx, a.questionId);
    const compile = a.results[0]?.status === "compile_error" ? (a.results[0].got ?? "") : undefined;
    const results = a.results
      .map((t) =>
        t.hidden
          ? `Test ${t.index + 1} (hidden): ${t.passed ? "passed" : `FAILED - ${t.message}`}`
          : `Test ${t.index + 1}: ${t.passed ? "passed" : `FAILED - ${t.message}\n  input: ${JSON.stringify(t.input)}\n  expected: ${JSON.stringify(t.expected)}\n  got: ${JSON.stringify(clip(t.got ?? "", 500))}`}`,
      )
      .join("\n");
    return {
      job: jobs.feedback({ question: r.q.prompt, code: clip(a.code, 6000), results, compileOutput: compile }),
      questionId: r.q.id,
      isPublic: r.c.owner === "public",
    };
  }
  // patterns
  const rows = db
    .select({ a: attempts, title: questions.title, topic: topics.name })
    .from(attempts)
    .innerJoin(questions, eq(questions.id, attempts.questionId))
    .innerJoin(topics, eq(topics.id, questions.topicId))
    .where(and(inArray(attempts.sessionId, ctx.sessionIds), eq(attempts.passed, false)))
    .orderBy(desc(attempts.createdAt), desc(attempts.id))
    .limit(12)
    .all();
  const text = rows
    .map(
      (r, i) =>
        `#${i + 1} "${r.title}" (topic: ${r.topic})\nFailures: ${
          r.a.results
            .filter((t) => !t.passed)
            .map((t) => t.message)
            .slice(0, 3)
            .join("; ") || "compile error"
        }\nCode:\n${clip(r.a.code, 1200)}`,
    )
    .join("\n\n");
  return { job: jobs.patterns({ attempts: text || "(no failed attempts yet)" }), questionId: null, isPublic: true };
}
