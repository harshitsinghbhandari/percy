import { z } from "zod";

export const TopicsOut = z.object({
  topics: z
    .array(z.object({ name: z.string().min(1).max(60), slide_share: z.number().min(0).max(1), summary: z.string() }))
    .min(1)
    .max(25),
});

export const TagOut = z.object({
  questions: z.array(z.object({ topic: z.string(), marks: z.number().min(0).nullable(), excerpt: z.string() })),
});

const Test = z.object({ stdin: z.string(), expected_stdout: z.string() });
export const QuestionOut = z
  .object({
    title: z.string().min(1).max(80),
    type: z.enum(["write_function", "find_bug", "predict_output"]),
    difficulty: z.enum(["easy", "exam", "hard"]),
    prompt: z.string().min(10),
    starter_code: z.string(),
    reference_solution: z.string().min(1),
    tests: z.array(Test),
    expected_output: z.string().nullable(),
  })
  .refine((q) => (q.type === "predict_output" ? q.expected_output !== null : q.tests.length >= 5), {
    message: "test-graded questions need at least 5 tests; predict_output needs expected_output",
  });

export const FeedbackOut = z.object({
  headline: z.string(),
  explanation: z.string(),
  hint: z.string(),
  mistake_kind: z.string(),
});

export const ExplainOut = z.object({ title: z.string(), explanation_markdown: z.string() });

export const PatternsOut = z.object({
  patterns: z.array(z.object({ title: z.string(), detail: z.string(), topic: z.string() })).max(6),
  tip: z.string(),
});

export type TopicsOut = z.infer<typeof TopicsOut>;
export type TagOut = z.infer<typeof TagOut>;
export type QuestionOut = z.infer<typeof QuestionOut>;
export type FeedbackOut = z.infer<typeof FeedbackOut>;
export type ExplainOut = z.infer<typeof ExplainOut>;
export type PatternsOut = z.infer<typeof PatternsOut>;
