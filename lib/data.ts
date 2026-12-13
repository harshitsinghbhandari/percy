import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { attempts, courses, questions, sessions, topics } from "@/db/schema";
import { overallReadiness, pickNextQuestion, questionStatus, topicReadiness, weakTopicIds, type AttemptLite } from "./readiness";
import { ownsCourse, type SessionCtx } from "./session";

export function listCourses(ctx: SessionCtx) {
  const owners = ["public", ...ctx.sessionIds, ...(ctx.userId ? [ctx.userId] : [])];
  return db.select().from(courses).where(inArray(courses.owner, owners)).orderBy(asc(courses.createdAt)).all();
}

export function getCourse(ctx: SessionCtx, courseId: string) {
  const c = db.select().from(courses).where(eq(courses.id, courseId)).get();
  return c && ownsCourse(ctx, c.owner) ? c : null;
}

function attemptsFor(ctx: SessionCtx, courseId: string): AttemptLite[] {
  return (
    db
      .select({
        questionId: attempts.questionId,
        topicId: questions.topicId,
        passed: attempts.passed,
        createdAt: attempts.createdAt,
        id: attempts.id,
      })
      .from(attempts)
      .innerJoin(questions, eq(questions.id, attempts.questionId))
      .where(and(inArray(attempts.sessionId, ctx.sessionIds), eq(questions.courseId, courseId)))
      .all()
      // id breaks ties inside the same second
      .map((a) => ({ ...a, createdAt: a.createdAt + a.id / 1e9 }))
  );
}

export function courseView(ctx: SessionCtx, courseId: string) {
  const course = getCourse(ctx, courseId);
  if (!course) return null;
  const tps = db
    .select()
    .from(topics)
    .where(eq(topics.courseId, courseId))
    .all()
    .sort((a, b) => b.testedShare - a.testedShare);
  const qs = db
    .select({
      id: questions.id,
      topicId: questions.topicId,
      title: questions.title,
      type: questions.type,
      difficulty: questions.difficulty,
      source: questions.source,
    })
    .from(questions)
    .where(eq(questions.courseId, courseId))
    .all();
  const att = attemptsFor(ctx, courseId);
  const weak = weakTopicIds(att);
  const topicRows = tps.map((t) => ({
    ...t,
    readiness: topicReadiness(att.filter((a) => a.topicId === t.id)),
    weak: weak.has(t.id),
    questions: qs.filter((q) => q.topicId === t.id).map((q) => ({ ...q, status: questionStatus(q.id, att) })),
  }));
  return {
    course,
    topics: topicRows,
    overall: overallReadiness(tps, att),
    nextQuestionId: pickNextQuestion(tps, qs, att),
    attemptsCount: att.length,
  };
}

export function nextQuestionId(ctx: SessionCtx, courseId: string, excludeId?: string) {
  const tps = db.select().from(topics).where(eq(topics.courseId, courseId)).all();
  const qs = db
    .select({ id: questions.id, topicId: questions.topicId, difficulty: questions.difficulty })
    .from(questions)
    .where(eq(questions.courseId, courseId))
    .all();
  return pickNextQuestion(tps, qs, attemptsFor(ctx, courseId), excludeId);
}

export function topicReadinessFor(ctx: SessionCtx, courseId: string, topicId: string) {
  return topicReadiness(attemptsFor(ctx, courseId).filter((a) => a.topicId === topicId));
}

export function questionView(ctx: SessionCtx, questionId: string) {
  const row = db
    .select({ q: questions, t: topics, c: courses })
    .from(questions)
    .innerJoin(topics, eq(topics.id, questions.topicId))
    .innerJoin(courses, eq(courses.id, questions.courseId))
    .where(eq(questions.id, questionId))
    .get();
  if (!row || !ownsCourse(ctx, row.c.owner)) return null;
  const last = db
    .select()
    .from(attempts)
    .where(and(eq(attempts.questionId, questionId), inArray(attempts.sessionId, ctx.sessionIds)))
    .orderBy(desc(attempts.createdAt), desc(attempts.id))
    .limit(1)
    .get();
  const passedEver = !!db
    .select({ id: attempts.id })
    .from(attempts)
    .where(and(eq(attempts.questionId, questionId), inArray(attempts.sessionId, ctx.sessionIds), eq(attempts.passed, true)))
    .get();
  const tip = db
    .select({ m: sessions.mistakeSummary })
    .from(sessions)
    .where(inArray(sessions.id, ctx.sessionIds))
    .all()
    .find((r) => r.m)?.m?.tip;
  const { q, t, c } = row;
  return {
    course: { id: c.id, name: c.name, isPublic: c.owner === "public" },
    topic: { id: t.id, name: t.name },
    question: {
      id: q.id,
      title: q.title,
      type: q.type,
      difficulty: q.difficulty,
      prompt: q.prompt,
      starterCode: q.starterCode,
      testCount: q.tests.length,
      // Only visible tests' inputs go to the browser; never the hidden one or the reference solution.
      sampleTests: q.tests
        .slice(0, -1)
        .filter((x) => !x.hidden)
        .slice(0, 2),
    },
    lastAttempt: last ? { id: last.id, code: last.code, passed: last.passed } : null,
    passedEver,
    tip: tip ?? null,
  };
}

export function mistakeSummary(ctx: SessionCtx) {
  const rows = db.select({ m: sessions.mistakeSummary }).from(sessions).where(inArray(sessions.id, ctx.sessionIds)).all();
  return rows.find((r) => r.m)?.m ?? null;
}
