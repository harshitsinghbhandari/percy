import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { questions, topics } from "@/db/schema";
import { QuestionOut } from "@/lib/ai/schemas";
import { HttpError, parseBody, route } from "@/lib/api";
import { getCourse } from "@/lib/data";
import { RUN_LIMIT_PER_MIN, clientIp, rateLimit } from "@/lib/limits";
import { selfCheck } from "@/lib/selfcheck";
import { getSessionCtx } from "@/lib/session";

const Body = z.object({ topicId: z.string(), question: QuestionOut });
const MAX_QUESTIONS_PER_COURSE = 40;

/** Self-checks a generated question on the runner and saves it only if it passes. */
export const POST = route(async (req, { params }) => {
  const { id } = await params;
  if (!rateLimit(`run:${clientIp(req)}`, RUN_LIMIT_PER_MIN)) throw new HttpError(429, "Too many runs. Wait a minute.");
  const ctx = await getSessionCtx();
  const course = getCourse(ctx, id);
  if (!course || course.owner === "public") throw new HttpError(404, "Course not found");
  const { topicId, question: q } = await parseBody(req, Body);
  if (
    !db
      .select()
      .from(topics)
      .where(and(eq(topics.id, topicId), eq(topics.courseId, id)))
      .get()
  )
    throw new HttpError(400, "Unknown topic");
  const n = db.select({ n: count() }).from(questions).where(eq(questions.courseId, id)).get()?.n ?? 0;
  if (n >= MAX_QUESTIONS_PER_COURSE) throw new HttpError(400, "This course already has the maximum number of questions.");

  const check = await selfCheck(q);
  if (!check.ok) return NextResponse.json({ saved: false, reason: check.reason }, { status: 422 });

  const qid = randomUUID();
  db.insert(questions)
    .values({
      id: qid,
      courseId: id,
      topicId,
      type: q.type,
      difficulty: q.difficulty,
      title: q.title,
      prompt: q.prompt,
      starterCode: q.starter_code,
      tests: q.tests.map((t, i) => ({ ...t, hidden: i === q.tests.length - 1 })),
      referenceSolution: q.reference_solution,
      expectedOutput: q.expected_output,
      source: "generated",
    })
    .run();
  return NextResponse.json({ saved: true, questionId: qid });
});
