import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { localRunner } from "./runner/local";
import { DEFAULT_LIMITS } from "./runner/types";
import { swapSimplecpp } from "./simplecpp";

const program = `#include <simplecpp>
main_program {
  int n; cin >> n;
  repeat(n) { cout << "hi "; }
  cout << endl;
}
`;

describe("simplecpp swap", () => {
  it("inlines the header and keeps line numbers with #line", () => {
    const out = swapSimplecpp(program, "// HEADER");
    expect(out).not.toContain("#include <simplecpp>");
    expect(out).toContain("// HEADER\n#line 2\nmain_program {");
  });
  it("leaves code without simplecpp alone", () => {
    const code = "#include <iostream>\nint main(){}";
    expect(swapSimplecpp(code)).toBe(code);
  });
  it('accepts #include "simplecpp" too', () => {
    expect(swapSimplecpp('#include "simplecpp"\n', "H")).toBe("H\n#line 2\n");
  });

  let hasCxx = true;
  try {
    execSync("g++ --version", { stdio: "ignore" });
  } catch {
    hasCxx = false;
  }
  it.skipIf(!hasCxx)("main_program and repeat compile and run with the real header", async () => {
    const r = await localRunner("cpp", swapSimplecpp(program), "3\n", DEFAULT_LIMITS);
    expect(r.status).toBe("ok");
    expect(r.stdout.trim()).toBe("hi hi hi");
  });
  it.skipIf(!hasCxx)("compile errors point at the student's own line", async () => {
    const bad = "#include <simplecpp>\nmain_program {\n  int x = ;\n}\n";
    const r = await localRunner("cpp", swapSimplecpp(bad), "", DEFAULT_LIMITS);
    expect(r.status).toBe("compile_error");
    expect(r.compileOutput).toMatch(/:3:\d+: error/);
  });
});
