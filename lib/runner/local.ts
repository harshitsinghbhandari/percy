// DEV ONLY. Compiles with the host g++ and runs the binary with a wall-clock timeout.
// ponytail: no real sandbox and no memory limit on macOS (ulimit -v is ignored there).
// Never enabled in production; see lib/runner/index.ts.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Runner } from "./types";

const dir = join(tmpdir(), "percy-local-runner");
mkdirSync(dir, { recursive: true });

function exec(cmd: string, args: string[], stdin: string, timeoutMs: number) {
  return new Promise<{ stdout: string; stderr: string; code: number | null; timedOut: boolean; ms: number }>((resolve) => {
    const t0 = Date.now();
    const p = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const cap = 1 << 20; // 1 MB of output is plenty
    p.stdout.on("data", (d) => (stdout.length < cap ? (stdout += d) : p.kill("SIGKILL")));
    p.stderr.on("data", (d) => (stderr.length < cap ? (stderr += d) : null));
    const timer = setTimeout(() => {
      timedOut = true;
      p.kill("SIGKILL");
    }, timeoutMs);
    p.on("close", (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, code, timedOut, ms: Date.now() - t0 });
    });
    p.stdin.on("error", () => {});
    p.stdin.end(stdin);
  });
}

const compiling = new Map<string, Promise<{ ok: boolean; output: string; bin: string }>>();

function compile(code: string) {
  const hash = createHash("sha256").update(code).digest("hex").slice(0, 16);
  const bin = join(dir, hash);
  if (existsSync(bin)) return Promise.resolve({ ok: true, output: "", bin });
  let p = compiling.get(hash);
  if (!p) {
    const src = `${bin}.cpp`;
    writeFileSync(src, code);
    p = exec(process.env.LOCAL_CXX ?? "g++", ["-std=c++17", "-O2", "-o", bin, src], "", 30_000).then((r) => ({
      ok: r.code === 0,
      output: r.stderr.split(src).join("main.cpp"),
      bin,
    }));
    compiling.set(hash, p);
    p.finally(() => compiling.delete(hash));
  }
  return p;
}

export const localRunner: Runner = async (_lang, code, stdin, limits) => {
  const c = await compile(code);
  if (!c.ok) return { status: "compile_error", stdout: "", stderr: "", compileOutput: c.output };
  const kb = limits.memoryMb * 1024;
  // Linux honours ulimit -v; macOS ignores it.
  const r = await exec("/bin/sh", ["-c", `ulimit -v ${kb * 4} 2>/dev/null; exec "$0"`, c.bin], stdin, limits.cpuSec * 1000 + 500);
  const base = { stdout: r.stdout, stderr: r.stderr, compileOutput: "", timeMs: r.ms, exitCode: r.code };
  if (r.timedOut) return { ...base, status: "time_limit" };
  if (/bad_alloc|Cannot allocate memory/i.test(r.stderr)) return { ...base, status: "memory_limit" };
  if (r.code !== 0) return { ...base, status: "runtime_error" };
  return { ...base, status: "ok" };
};
