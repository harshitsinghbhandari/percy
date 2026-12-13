import { describe, expect, it } from "vitest";
import { redactString, scrub } from "./scrub";

describe("scrub (no keys in Sentry)", () => {
  const anth = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789";
  const gem = "AIzaSyA1234567890abcdefghijklmnopqrstu";
  const orr = "sk-or-v1-0123456789abcdef0123456789abcdef";
  it("redacts every provider's key shape inside text", () => {
    const s = redactString(`a ${anth} b ${gem} c ${orr} d Bearer abc.def.ghi123`);
    expect(s).not.toContain(anth);
    expect(s).not.toContain(gem);
    expect(s).not.toContain(orr);
    expect(s).toContain("Bearer [redacted]");
  });
  it("redacts ?key= in URLs", () => {
    expect(redactString("https://x.googleapis.com/v1?key=SECRET&a=1")).toBe("https://x.googleapis.com/v1?key=[redacted]&a=1");
  });
  it("blanks secret-named fields deep in an event", () => {
    const ev = {
      request: { headers: { "x-api-key": "anything", "content-type": "json" } },
      extra: { list: [{ authorization: "x" }, `key is ${anth}`] },
    };
    const out = scrub(ev);
    expect(out.request.headers["x-api-key"]).toBe("[redacted]");
    expect(out.request.headers["content-type"]).toBe("json");
    expect(JSON.stringify(out)).not.toContain(anth);
    expect(ev.request.headers["x-api-key"]).toBe("anything"); // input not mutated
  });
});
