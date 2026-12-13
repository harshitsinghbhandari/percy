import type { TestCase, TestResult } from "@/db/schema";
import { runCode, statusMessage, type RunResult } from "./runner";

/** Test output match: CRLF -> LF, trailing spaces on each line and trailing blank lines ignored. */
export function normalizeOutput(s: string): string {
  return s
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[ \t]+$/, ""))
    .join("\n")
    .trimEnd();
}

export function outputsMatch(got: string, expected: string): boolean {
  return normalizeOutput(got) === normalizeOutput(expected);
}

/** predict_output: exact match after trimming whitespace at the end (spec section 6). */
export function predictMatches(answer: string, expected: string): boolean {
  return answer.replace(/\r\n?/g, "\n").trimEnd() === expected.replace(/\r\n?/g, "\n").trimEnd();
}

/** The last test is always hidden, whatever the data says. */
export function withHiddenLast(tests: TestCase[]): TestCase[] {
  return tests.map((t, i) => ({ ...t, hidden: t.hidden || i === tests.length - 1 }));
}

export type GradeOutcome = {
  passed: boolean;
  results: TestResult[];
  /** Set when the code didn't compile; tests weren't run. */
  compileOutput?: string;
  message: string;
};

export function toTestResult(i: number, t: TestCase, r: RunResult): TestResult {
  const passed = r.status === "ok" && outputsMatch(r.stdout, t.expected_stdout);
  const message = r.status === "ok" ? (passed ? "Passed" : "Wrong answer") : statusMessage(r);
  const res: TestResult = { index: i, passed, hidden: t.hidden, status: r.status, message };
  if (!t.hidden) {
    res.input = t.stdin;
    res.expected = t.expected_stdout;
    res.got = r.status === "ok" ? r.stdout : r.stdout || r.stderr;
  }
  return res;
}

/** Runs code against every test. Compiles first on test 0 so a compile error costs one run, not N. */
export async function gradeTests(code: string, rawTests: TestCase[]): Promise<GradeOutcome> {
  const tests = withHiddenLast(rawTests);
  if (tests.length === 0) return { passed: false, results: [], message: "This question has no tests." };
  const first = await runCode("cpp", code, tests[0].stdin);
  if (first.status === "compile_error") {
    return {
      passed: false,
      results: [],
      compileOutput: first.compileOutput,
      message: statusMessage(first),
    };
  }
  const rest = await Promise.all(tests.slice(1).map((t) => runCode("cpp", code, t.stdin)));
  const results = [first, ...rest].map((r, i) => toTestResult(i, tests[i], r));
  const passed = results.every((r) => r.passed);
  const failed = results.filter((r) => !r.passed).length;
  return {
    passed,
    results,
    message: passed ? `All ${results.length} tests passed!` : `${failed} of ${results.length} tests failed.`,
  };
}
