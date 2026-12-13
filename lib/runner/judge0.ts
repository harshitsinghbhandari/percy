import type { Limits, RunResult, Runner } from "./types";

// Judge0 CE 1.13.1 language ids.
const LANG_IDS = { cpp: 54 } as const; // C++ (GCC 9.2.0)

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const unb64 = (s: string | null | undefined) => (s ? Buffer.from(s, "base64").toString("utf8") : "");

type Judge0Response = {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  status: { id: number; description: string };
  time: string | null;
  memory: number | null;
  exit_code: number | null;
};

export function mapJudge0(r: Judge0Response, limits: Limits): RunResult {
  const stderr = unb64(r.stderr);
  const base = {
    stdout: unb64(r.stdout),
    stderr,
    compileOutput: unb64(r.compile_output),
    timeMs: r.time ? Math.round(parseFloat(r.time) * 1000) : undefined,
    memoryKb: r.memory ?? undefined,
    exitCode: r.exit_code,
  };
  const id = r.status.id;
  if (id === 3 || id === 4) return { ...base, status: "ok" }; // Accepted / Wrong Answer (we never send expected_output)
  if (id === 5) return { ...base, status: "time_limit" };
  if (id === 6) return { ...base, status: "compile_error" };
  if (id >= 7 && id <= 12) {
    // Judge0 has no separate MLE status: a blown memory limit shows up as a crash near the cap.
    const nearCap = (r.memory ?? 0) >= limits.memoryMb * 1024 * 0.9;
    const badAlloc = /bad_alloc|Cannot allocate memory/i.test(stderr);
    return { ...base, status: nearCap || badAlloc ? "memory_limit" : "runtime_error" };
  }
  return { ...base, status: "internal_error", stderr: stderr || unb64(r.message) };
}

export const judge0Runner: Runner = async (lang, code, stdin, limits) => {
  const url = process.env.JUDGE0_URL ?? "http://judge0-server:2358";
  const res = await fetch(`${url}/submissions?base64_encoded=true&wait=true`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(process.env.JUDGE0_AUTH_TOKEN ? { "X-Auth-Token": process.env.JUDGE0_AUTH_TOKEN } : {}),
    },
    body: JSON.stringify({
      language_id: LANG_IDS[lang],
      source_code: b64(code),
      stdin: b64(stdin),
      cpu_time_limit: limits.cpuSec,
      wall_time_limit: limits.cpuSec * 2 + 1,
      memory_limit: limits.memoryMb * 1024,
      enable_network: false,
      compiler_options: "-O2",
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    return { status: "internal_error", stdout: "", stderr: `Judge0 HTTP ${res.status}`, compileOutput: "" };
  }
  return mapJudge0((await res.json()) as Judge0Response, limits);
};
