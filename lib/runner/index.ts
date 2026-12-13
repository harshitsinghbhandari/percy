import * as Sentry from "@sentry/nextjs";
import { swapSimplecpp } from "../simplecpp";
import { judge0Runner } from "./judge0";
import { DEFAULT_LIMITS, type Lang, type Limits, type RunResult, type Runner } from "./types";

export * from "./types";

function pickRunner(): Runner {
  if (process.env.RUNNER === "local") {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_RUNNER !== "1") {
      throw new Error("RUNNER=local has no sandbox and is refused in production");
    }
    // Loaded lazily so production bundles never touch child_process.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("./local").localRunner as Runner;
  }
  return judge0Runner;
}

/**
 * The only way Percy executes code. Swap Judge0 for Piston by adding a runner here.
 * Never throws: runner failures come back as status "internal_error".
 */
export async function runCode(lang: Lang, code: string, stdin: string, limits: Limits = DEFAULT_LIMITS): Promise<RunResult> {
  return Sentry.startSpan({ name: "runCode", op: "code.run", attributes: { lang } }, async (span) => {
    try {
      const r = await pickRunner()(lang, swapSimplecpp(code), stdin, limits);
      span.setAttribute("run.status", r.status);
      return r;
    } catch (e) {
      Sentry.captureException(e);
      return { status: "internal_error", stdout: "", stderr: "", compileOutput: "" };
    }
  });
}
