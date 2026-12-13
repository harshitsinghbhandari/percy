import { describe, expect, it } from "vitest";
import { mapJudge0 } from "./judge0";
import { DEFAULT_LIMITS } from "./types";

const b64 = (s: string) => Buffer.from(s).toString("base64");
const resp = (id: number, extra: Partial<Parameters<typeof mapJudge0>[0]> = {}) => ({
  stdout: null,
  stderr: null,
  compile_output: null,
  message: null,
  status: { id, description: "" },
  time: "0.01",
  memory: 1000,
  exit_code: 0,
  ...extra,
});

describe("Judge0 status mapping", () => {
  it("accepted -> ok with decoded stdout", () => {
    const r = mapJudge0(resp(3, { stdout: b64("42\n") }), DEFAULT_LIMITS);
    expect(r).toMatchObject({ status: "ok", stdout: "42\n", timeMs: 10 });
  });
  it("compile error keeps the compiler output", () => {
    expect(mapJudge0(resp(6, { compile_output: b64("main.cpp:3: error") }), DEFAULT_LIMITS)).toMatchObject({
      status: "compile_error",
      compileOutput: "main.cpp:3: error",
    });
  });
  it("time limit", () => expect(mapJudge0(resp(5), DEFAULT_LIMITS).status).toBe("time_limit"));
  it("a crash at the memory cap is a memory limit", () => {
    expect(mapJudge0(resp(11, { memory: 128 * 1024 }), DEFAULT_LIMITS).status).toBe("memory_limit");
    expect(mapJudge0(resp(7, { stderr: b64("std::bad_alloc") }), DEFAULT_LIMITS).status).toBe("memory_limit");
  });
  it("an ordinary crash is a runtime error", () =>
    expect(mapJudge0(resp(11, { memory: 2000 }), DEFAULT_LIMITS).status).toBe("runtime_error"));
  it("internal error (e.g. cgroup v2 host) is never blamed on the student", () => {
    expect(mapJudge0(resp(13, { message: b64("No such file or directory @ rb_sysopen - /box/main.cpp") }), DEFAULT_LIMITS).status).toBe(
      "internal_error",
    );
  });
});
