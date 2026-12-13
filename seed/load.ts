// Shared by seed.ts and generate-bank.ts.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { QuestionOut } from "@/lib/ai/schemas";
import { COURSE, QUESTIONS, TOPICS, type SeedQuestion, type SeedTopic } from "./cs101";

export const BANK_PATH = join(process.cwd(), "seed", "cs101-bank.json");

export type Bank = {
  generatedAt: string;
  model: string;
  /** Measured exam map from the real slides/papers. Replaces the placeholder shares when present. */
  topics?: SeedTopic[];
  questions: (QuestionOut & { id: string; topic: string })[];
};

export function loadBank(): Bank | null {
  return existsSync(BANK_PATH) ? (JSON.parse(readFileSync(BANK_PATH, "utf8")) as Bank) : null;
}

export function seedToQuestionOut(q: SeedQuestion): QuestionOut {
  return {
    title: q.title,
    type: q.type,
    difficulty: q.difficulty,
    prompt: q.prompt,
    starter_code: q.starter,
    reference_solution: q.reference,
    tests: q.tests.map(([stdin, expected_stdout]) => ({ stdin, expected_stdout })),
    expected_output: q.expected ?? null,
  };
}

export { COURSE, QUESTIONS, TOPICS };
