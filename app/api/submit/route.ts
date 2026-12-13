import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { attempts, courses, questions, type TestResult } from "@/db/schema";
import { HttpError, parseBody, route } from "@/lib/api";
import { nextQuestionId, topicReadinessFor } from "@/lib/data";
import { gradeTests, predictMatches } from "@/lib/grading";
import { RUN_LIMIT_PER_MIN, clientIp, rateLimit } from "@/lib/limits";
import { getSessionCtx, ownsCourse } from "@/lib/session";

const Body = z.object({ questionId: z.string(), code: z.string().max(64_000) });

export const POST = route(async (req) => {
  if (!rateLimit(`run:${clientIp(req)}`, RUN_LIMIT_PER_MIN)) throw new HttpError(429, "Too many submissions. Wait a minute and try again.");
  const { questionId, code } = await parseBody(req, Body);
  const ctx = await getSessionCtx();
  const row = db
    .select({ q: questions, owner: courses.owner })
    .from(questions)
    .innerJoin(courses, eq(courses.id, questions.courseId))
    .where(eq(questions.id, questionId))
    .get();
  if (!row || !ownsCourse(ctx, row.owner)) throw new HttpError(404, "Question not found");
  const q = row.q;
  const before = topicReadinessFor(ctx, q.courseId, q.topicId);

  let passed: boolean;
  let results: TestResult[];
  let message: string;
  let compileOutput: string | undefined;
  if (q.type === "predict_output") {
    passed = predictMatches(code, q.expectedOutput ?? "");
    results = [
      { index: 0, passed, hidden: false, status: "ok", message: passed ? "Correct!" : "Not quite. Trace the program line by line." },
    ];
    message = results[0].message!;
  } else {
    const g = await gradeTests(code, q.tests);
    passed = g.passed;
    message = g.message;
    compileOutput = g.compileOutput;
    results =
      g.compileOutput !== undefined
        ? [{ index: 0, passed: false, hidden: false, status: "compile_error", message: g.message, got: g.compileOutput }]
        : g.results;
    if (results.some((r) => r.status === "internal_error")) {
      // Runner trouble is not the student's fault: don't record it as a failed attempt.
      return NextResponse.json({
        passed: false,
        results,
        message: "The code runner had a problem. Please try again in a moment.",
        runnerError: true,
      });
    }
  }

  const ins = db.insert(attempts).values({ sessionId: ctx.sid, questionId, code, results, passed }).returning({ id: attempts.id }).get();
  const after = topicReadinessFor(ctx, q.courseId, q.topicId);
  return NextResponse.json({
    attemptId: ins.id,
    passed,
    results,
    message,
    compileOutput,
    readiness: { before, after },
    nextQuestionId: nextQuestionId(ctx, q.courseId, questionId),
  });
});
