import { sql } from "drizzle-orm";
import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const now = sql`(unixepoch())`;

export type TestCase = { stdin: string; expected_stdout: string; hidden: boolean };
export type TestResult = {
  index: number;
  passed: boolean;
  hidden: boolean;
  status: string;
  message?: string;
  // Only filled for visible tests.
  input?: string;
  expected?: string;
  got?: string;
};
export type MistakeSummary = { patterns: { title: string; detail: string; topic?: string }[]; tip: string };

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    name: text("name"),
    email: text("email"),
    image: text("image"),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [uniqueIndex("users_provider_idx").on(t.provider, t.providerAccountId)],
);

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id),
  freeAiUsed: integer("free_ai_used").notNull().default(0),
  mistakeSummary: text("mistake_summary", { mode: "json" }).$type<MistakeSummary>(),
  createdAt: integer("created_at").notNull().default(now),
});

export const courses = sqliteTable("courses", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  language: text("language").notNull().default("cpp"),
  // "public" for the preloaded course, otherwise the owning session id or user id.
  owner: text("owner_session_or_user").notNull(),
  createdAt: integer("created_at").notNull().default(now),
});

export const topics = sqliteTable(
  "topics",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // What the slides say about this topic, used by "Explain this concept". The PDFs are not kept.
    summary: text("summary").notNull().default(""),
    taughtShare: real("taught_share").notNull().default(0),
    testedShare: real("tested_share").notNull().default(0),
  },
  (t) => [index("topics_course_idx").on(t.courseId)],
);

export const questions = sqliteTable(
  "questions",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    topicId: text("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["write_function", "find_bug", "predict_output"] }).notNull(),
    difficulty: text("difficulty", { enum: ["easy", "exam", "hard"] }).notNull(),
    title: text("title").notNull(),
    prompt: text("prompt").notNull(),
    starterCode: text("starter_code").notNull().default(""),
    tests: text("tests", { mode: "json" }).$type<TestCase[]>().notNull().default([]),
    referenceSolution: text("reference_solution").notNull().default(""),
    expectedOutput: text("expected_output"),
    source: text("source", { enum: ["generated", "seed"] }).notNull(),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("questions_course_idx").on(t.courseId), index("questions_topic_idx").on(t.topicId)],
);

export const attempts = sqliteTable(
  "attempts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sessionId: text("session_id")
      .notNull()
      .references(() => sessions.id),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    results: text("results", { mode: "json" }).$type<TestResult[]>().notNull(),
    passed: integer("passed", { mode: "boolean" }).notNull(),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("attempts_session_idx").on(t.sessionId), index("attempts_question_idx").on(t.questionId)],
);

// One row per AI call made with OUR key. The daily cap sums cost_usd for today.
export const aiUsage = sqliteTable(
  "ai_usage",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    day: text("day").notNull(),
    sessionId: text("session_id"),
    questionId: text("question_id"),
    job: text("job").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    costUsd: real("cost_usd").notNull().default(0),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("ai_usage_day_idx").on(t.day)],
);

// Which questions a session has already spent a free AI question on.
export const freeAiQuestions = sqliteTable(
  "free_ai_questions",
  {
    sessionId: text("session_id").notNull(),
    questionId: text("question_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.questionId] })],
);
