import { describe, expect, it } from "vitest";
import { normalizeOutput, outputsMatch, predictMatches, toTestResult, withHiddenLast } from "./grading";

describe("output matching", () => {
  it("ignores trailing spaces, CRLF and trailing blank lines", () => {
    expect(outputsMatch("1 2 3 \r\n4\n\n", "1 2 3\n4")).toBe(true);
    expect(normalizeOutput("a  \n b\t\n")).toBe("a\n b");
  });
  it("still cares about leading spaces and inner differences", () => {
    expect(outputsMatch(" 1", "1")).toBe(false);
    expect(outputsMatch("1 2", "1  2")).toBe(false);
  });
  it("predict_output trims only at the end", () => {
    expect(predictMatches("42\n\n  ", "42")).toBe(true);
    expect(predictMatches(" 42", "42")).toBe(false);
    expect(predictMatches("4 2", "42")).toBe(false);
  });
});

describe("hidden tests", () => {
  const tests = [
    { stdin: "1", expected_stdout: "1", hidden: false },
    { stdin: "2", expected_stdout: "2", hidden: false },
  ];
  it("always hides the last test", () => {
    expect(withHiddenLast(tests).map((t) => t.hidden)).toEqual([false, true]);
  });
  it("never leaks input/expected/got of a hidden test", () => {
    const hidden = withHiddenLast(tests)[1];
    const r = toTestResult(1, hidden, { status: "ok", stdout: "nope", stderr: "", compileOutput: "" });
    expect(r.passed).toBe(false);
    expect(r).not.toHaveProperty("input");
    expect(r).not.toHaveProperty("expected");
    expect(r).not.toHaveProperty("got");
  });
  it("shows input/expected/got for a failed visible test", () => {
    const r = toTestResult(0, tests[0], { status: "ok", stdout: "7\n", stderr: "", compileOutput: "" });
    expect(r).toMatchObject({ passed: false, input: "1", expected: "1", got: "7\n", message: "Wrong answer" });
  });
  it("gives a clear message on time limit", () => {
    const r = toTestResult(0, tests[0], { status: "time_limit", stdout: "", stderr: "", compileOutput: "" });
    expect(r.message).toMatch(/Time limit/);
  });
});
