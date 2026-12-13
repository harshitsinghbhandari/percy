export type Lang = "cpp";

export type Limits = { cpuSec: number; memoryMb: number };
export const DEFAULT_LIMITS: Limits = { cpuSec: 2, memoryMb: 128 };

export type RunStatus = "ok" | "compile_error" | "runtime_error" | "time_limit" | "memory_limit" | "internal_error";

export type RunResult = {
  status: RunStatus;
  stdout: string;
  stderr: string;
  compileOutput: string;
  timeMs?: number;
  memoryKb?: number;
  exitCode?: number | null;
};

export type Runner = (lang: Lang, code: string, stdin: string, limits: Limits) => Promise<RunResult>;

/** A short, student-friendly line for every non-ok status. */
export function statusMessage(r: RunResult, limits: Limits = DEFAULT_LIMITS): string {
  switch (r.status) {
    case "ok":
      return "Ran successfully.";
    case "compile_error":
      return "Your code didn't compile. Check the compiler message below.";
    case "time_limit":
      return `Time limit exceeded (${limits.cpuSec}s). Look for an infinite loop or a slow algorithm.`;
    case "memory_limit":
      return `Memory limit exceeded (${limits.memoryMb} MB). Look for huge arrays or runaway recursion.`;
    case "runtime_error":
      return "Your program crashed while running (runtime error). Check array bounds, division by zero and the stderr below.";
    case "internal_error":
      return "The code runner had a problem. This isn't your fault, please try again in a moment.";
  }
}
