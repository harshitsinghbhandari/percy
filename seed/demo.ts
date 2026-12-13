// pnpm seed:demo: a session with some progress already in, for recording the demo video.
// Open /api/demo (with DEMO_MODE=1) to switch your browser to this session.
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { attempts, questions, sessions, type TestResult } from "@/db/schema";
import { gradeTests, predictMatches } from "@/lib/grading";

import { DEMO_SESSION_ID } from "./demo-id";

// [question id, passed?] in order. Loops/arrays are strong, recursion and pointers are weak spots.
const SCRIPT: [string, boolean][] = [
  ["cs101-hms", true],
  ["cs101-digit-sum", true],
  ["cs101-repeat-doubling", true],
  ["cs101-array-max", true],
  ["cs101-reverse-bug", false],
  ["cs101-reverse-bug", true],
  ["cs101-second-largest", true],
  ["cs101-prefix-predict", true],
  ["cs101-count-primes-bug", true],
  ["cs101-grade", true],
  ["cs101-leap-year", true],
  ["cs101-stairs", false],
  ["cs101-count-digits-bug", false],
  ["cs101-pointer-predict", false],
];

async function main() {
  db.delete(attempts).where(eq(attempts.sessionId, DEMO_SESSION_ID)).run();
  db.insert(sessions)
    .values({ id: DEMO_SESSION_ID, freeAiUsed: 3 })
    .onConflictDoUpdate({ target: sessions.id, set: { freeAiUsed: 3 } })
    .run();
  const t0 = Math.floor(Date.now() / 1000) - SCRIPT.length * 600;
  for (const [i, [qid, pass]] of SCRIPT.entries()) {
    const q = db.select().from(questions).where(eq(questions.id, qid)).get();
    if (!q) throw new Error(`run pnpm seed first (missing ${qid})`);
    let code: string;
    let results: TestResult[];
    let passed: boolean;
    if (q.type === "predict_output") {
      code = pass ? q.expectedOutput! : "1 6";
      passed = predictMatches(code, q.expectedOutput ?? "");
      results = [
        { index: 0, passed, hidden: false, status: "ok", message: passed ? "Correct!" : "Not quite. Trace the program line by line." },
      ];
    } else {
      // Real grading of real code: the reference to pass, the starter to fail.
      code = pass ? q.referenceSolution : q.starterCode;
      const g = await gradeTests(code, q.tests);
      passed = g.passed;
      results =
        g.compileOutput !== undefined
          ? [{ index: 0, passed: false, hidden: false, status: "compile_error", message: g.message, got: g.compileOutput }]
          : g.results;
    }
    if (passed !== pass) throw new Error(`demo script expected ${qid} passed=${pass}`);
    db.insert(attempts)
      .values({ sessionId: DEMO_SESSION_ID, questionId: qid, code, results, passed, createdAt: t0 + i * 600 })
      .run();
  }
  db.update(sessions)
    .set({
      mistakeSummary: {
        patterns: [
          {
            title: "Base cases in recursion",
            detail: "Two recursive answers returned the wrong value for the smallest input (n < 10, n <= 1).",
            topic: "Recursion",
          },
          { title: "Loop bounds", detail: "The reverse loop ran over the whole array instead of stopping in the middle.", topic: "Arrays" },
        ],
        tip: "Before submitting, run your code on the smallest possible input (0, 1, an empty or one-element array).",
      },
    })
    .where(and(eq(sessions.id, DEMO_SESSION_ID)))
    .run();
  console.log(`demo session ${DEMO_SESSION_ID} ready with ${SCRIPT.length} attempts`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
