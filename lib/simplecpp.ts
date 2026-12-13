import { readFileSync } from "node:fs";
import { join } from "node:path";

let header: string | undefined;
function getHeader() {
  header ??= readFileSync(join(process.cwd(), "infra", "simplecpp.h"), "utf8");
  return header;
}

const INCLUDE_RE = /^[ \t]*#[ \t]*include[ \t]*[<"]simplecpp(?:\.h)?[>"][ \t]*$/m;

/**
 * Replaces `#include <simplecpp>` with our small header, inline, so Judge0 stays stock.
 * A `#line` directive keeps compiler error line numbers matching the student's code.
 */
export function swapSimplecpp(code: string, headerText: string = getHeader()): string {
  const m = INCLUDE_RE.exec(code);
  if (!m) return code;
  const lineNo = code.slice(0, m.index).split("\n").length; // 1-based line of the include
  return code.slice(0, m.index) + `${headerText}\n#line ${lineNo + 1}` + code.slice(m.index + m[0].length);
}
