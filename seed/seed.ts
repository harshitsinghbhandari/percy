// pnpm seed: loads the preloaded CS101 course. Every question must pass its self-check first.
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db } from "@/db";
import { courses, questions, topics } from "@/db/schema";
import type { QuestionOut } from "@/lib/ai/schemas";
import { selfCheck } from "@/lib/selfcheck";
import { COURSE, QUESTIONS, TOPICS, loadBank, seedToQuestionOut } from "./load";

async function main() {
  migrate(db, { migrationsFolder: process.env.MIGRATIONS_DIR ?? "./db/migrations" });
  const bank = loadBank();
  const topicList = bank?.topics?.length ? bank.topics : TOPICS;

  db.insert(courses)
    .values({ id: COURSE.id, name: COURSE.name, language: "cpp", owner: "public" })
    .onConflictDoUpdate({ target: courses.id, set: { name: COURSE.name } })
    .run();
  for (const t of topicList) {
    const id = `${COURSE.id}-${t.key}`;
    const v = { name: t.name, summary: t.summary, taughtShare: t.taught, testedShare: t.tested };
    db.insert(topics)
      .values({ id, courseId: COURSE.id, ...v })
      .onConflictDoUpdate({ target: topics.id, set: v })
      .run();
  }

  // With a measured bank, hand-written fallbacks attach to the bank topic of the same name (else skipped).
  const keys = new Set(topicList.map((t) => t.key));
  const byName = new Map(topicList.map((t) => [t.name.toLowerCase(), t.key]));
  const fallbackTopic = (key: string) => (keys.has(key) ? key : byName.get(TOPICS.find((t) => t.key === key)!.name.toLowerCase()));
  const seeds = QUESTIONS.flatMap((q) => {
    const topic = fallbackTopic(q.topic);
    if (!topic) console.warn(`skipping seed ${q.id}: no "${q.topic}" topic in the generated bank`);
    return topic ? [{ id: q.id, topic, source: "seed" as const, q: seedToQuestionOut(q) }] : [];
  });
  const all: { id: string; topic: string; source: "seed" | "generated"; q: QuestionOut }[] = [
    ...seeds,
    ...(bank?.questions ?? []).map(({ id, topic, ...q }) => ({ id, topic, source: "generated" as const, q })),
  ];

  let ok = 0;
  const failed: string[] = [];
  for (let i = 0; i < all.length; i += 4) {
    await Promise.all(
      all.slice(i, i + 4).map(async ({ id, topic, source, q }) => {
        const check = await selfCheck(q);
        if (!check.ok) {
          failed.push(`${source} ${id}: ${check.reason}`);
          return;
        }
        const v = {
          courseId: COURSE.id,
          topicId: `${COURSE.id}-${topic}`,
          type: q.type,
          difficulty: q.difficulty,
          title: q.title,
          prompt: q.prompt,
          starterCode: q.starter_code,
          tests: q.tests.map((t, j) => ({ ...t, hidden: j === q.tests.length - 1 })),
          referenceSolution: q.reference_solution,
          expectedOutput: q.expected_output,
          source,
        };
        db.insert(questions)
          .values({ id, ...v })
          .onConflictDoUpdate({ target: questions.id, set: v })
          .run();
        ok++;
      }),
    );
  }
  console.log(`seeded ${ok}/${all.length} questions (${topicList.length} topics)`);
  if (failed.length) {
    console.error(`self-check failures:\n  ${failed.join("\n  ")}`);
    // Hand-written seeds must all pass; generated ones are just skipped.
    if (failed.some((f) => f.startsWith("seed "))) process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
