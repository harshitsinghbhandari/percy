import * as Sentry from "@sentry/nextjs";
import type { QuestionOut } from "./ai/schemas";
import { gradeTests, predictMatches } from "./grading";
import { runCode, statusMessage } from "./runner";

export type SelfCheck = { ok: true } | { ok: false; reason: string };

/**
 * A generated question is only kept if its reference solution passes its own tests on the runner.
 * find_bug also needs its buggy starter to fail at least one test, or there's no bug to find.
 */
export async function selfCheck(q: QuestionOut): Promise<SelfCheck> {
  return Sentry.startSpan(
    { name: "self_check", op: "gen_ai.invoke_agent", attributes: { "gen_ai.agent.name": "self_check", "percy.question.type": q.type } },
    async (span) => {
      const out = await check(q);
      span.setAttribute("percy.outcome", out.ok ? "pass" : "fail");
      if (!out.ok) span.setAttribute("percy.reason", out.reason);
      return out;
    },
  );
}

async function check(q: QuestionOut): Promise<SelfCheck> {
  if (q.type === "predict_output") {
    const r = await runCode("cpp", q.reference_solution, "");
    if (r.status !== "ok") return { ok: false, reason: `reference program: ${statusMessage(r)} ${r.compileOutput.slice(0, 300)}` };
    if (!predictMatches(r.stdout, q.expected_output ?? ""))
      return { ok: false, reason: `expected_output doesn't match what the program prints: ${JSON.stringify(r.stdout.slice(0, 200))}` };
    return { ok: true };
  }
  if (q.tests.length < 5) return { ok: false, reason: "needs at least 5 tests" };
  const tests = q.tests.map((t) => ({ ...t, hidden: false }));
  const ref = await gradeTests(q.reference_solution, tests);
  if (ref.results.some((r) => r.status === "internal_error")) return { ok: false, reason: "code runner unavailable" };
  if (ref.compileOutput !== undefined)
    return { ok: false, reason: `reference solution doesn't compile: ${ref.compileOutput.slice(0, 300)}` };
  if (!ref.passed) {
    const bad = ref.results.find((r) => !r.passed)!;
    return {
      ok: false,
      reason: `reference fails test ${bad.index + 1}: expected ${JSON.stringify(bad.expected)} got ${JSON.stringify(bad.got?.slice(0, 200))}`,
    };
  }
  if (q.type === "find_bug") {
    const starter = await gradeTests(q.starter_code, tests);
    if (starter.passed) return { ok: false, reason: "the buggy starter code already passes every test" };
  }
  return { ok: true };
}
