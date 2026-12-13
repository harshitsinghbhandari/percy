// Isomorphic: used by the browser (bring-your-own-key) and the server (free tier).
import type { z } from "zod";
import { prompts } from "@/prompts";
import { ExplainOut, FeedbackOut, PatternsOut, QuestionOut, TagOut, TopicsOut } from "./schemas";

export type Tier = "best" | "mid" | "cheap";

/** Sentry span names for each pipeline step. */
export type JobName = "topic_extraction" | "question_tagging" | "question_generation" | "feedback" | "explain" | "mistake_patterns";

export type Job<T> = {
  name: JobName;
  promptId: string;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  tier: Tier;
  maxTokens: number;
};

type V<F> = F extends (v: infer A) => string ? A : never;

export const jobs = {
  topics: (v: V<typeof prompts.topics.user>): Job<TopicsOut> => ({
    name: "topic_extraction",
    promptId: prompts.topics.id,
    system: prompts.topics.system,
    user: prompts.topics.user(v),
    schema: TopicsOut,
    tier: "best",
    maxTokens: 8000,
  }),
  tag: (v: V<typeof prompts.tag.user>): Job<TagOut> => ({
    name: "question_tagging",
    promptId: prompts.tag.id,
    system: prompts.tag.system,
    user: prompts.tag.user(v),
    schema: TagOut,
    tier: "best",
    maxTokens: 16000,
  }),
  generate: (v: V<typeof prompts.generate.user>): Job<QuestionOut> => ({
    name: "question_generation",
    promptId: prompts.generate.id,
    system: prompts.generate.system,
    user: prompts.generate.user(v),
    schema: QuestionOut as z.ZodType<QuestionOut>,
    tier: "mid",
    maxTokens: 12000,
  }),
  feedback: (v: V<typeof prompts.feedback.user>): Job<FeedbackOut> => ({
    name: "feedback",
    promptId: prompts.feedback.id,
    system: prompts.feedback.system,
    user: prompts.feedback.user(v),
    schema: FeedbackOut,
    tier: "cheap",
    maxTokens: 2000,
  }),
  explain: (v: V<typeof prompts.explain.user>): Job<ExplainOut> => ({
    name: "explain",
    promptId: prompts.explain.id,
    system: prompts.explain.system,
    user: prompts.explain.user(v),
    schema: ExplainOut,
    tier: "cheap",
    maxTokens: 2000,
  }),
  patterns: (v: V<typeof prompts.patterns.user>): Job<PatternsOut> => ({
    name: "mistake_patterns",
    promptId: prompts.patterns.id,
    system: prompts.patterns.system,
    user: prompts.patterns.user(v),
    schema: PatternsOut,
    tier: "cheap",
    maxTokens: 2000,
  }),
};

export type TutorJob = "feedback" | "explain" | "patterns";
export type TutorResult = { feedback: FeedbackOut; explain: ExplainOut; patterns: PatternsOut };
