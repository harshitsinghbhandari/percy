import { describe, expect, it } from "vitest";
import { allocateQuestions, computeShares, validateUpload, type UploadFile } from "./upload-limits";

const f = (o: Partial<UploadFile>): UploadFile => ({ name: "a.pdf", size: 1000, pages: 10, kind: "slides", ...o });

describe("validateUpload", () => {
  it("accepts slides + 3 papers", () => {
    expect(validateUpload([f({}), f({ kind: "paper" }), f({ kind: "paper" }), f({ kind: "paper" })])).toEqual([]);
  });
  it("needs a past paper", () => expect(validateUpload([f({})]).join()).toMatch(/past paper/));
  it("caps files at 10", () =>
    expect(validateUpload(Array.from({ length: 11 }, (_, i) => f({ kind: i ? "slides" : "paper", pages: 1 }))).join()).toMatch(
      /At most 10/,
    ));
  it("caps each file at 2 MB", () =>
    expect(validateUpload([f({ size: 3 * 1024 * 1024 }), f({ kind: "paper" })]).join()).toMatch(/over 2 MB/));
  it("needs total pages under 250", () =>
    expect(validateUpload([f({ pages: 200 }), f({ kind: "paper", pages: 50 })]).join()).toMatch(/under 250/));
  it("rejects non-PDFs", () =>
    expect(validateUpload([f({ name: "x.docx", type: "application/msword" }), f({ kind: "paper" })]).join()).toMatch(/isn't a PDF/));
});

describe("computeShares", () => {
  const topics = [
    { name: "Loops", slide_share: 0.5 },
    { name: "Arrays", slide_share: 0.5 },
  ];
  it("uses printed marks when present", () => {
    const s = computeShares(topics, [
      { topic: "Loops", marks: 15 },
      { topic: "Arrays", marks: 5 },
    ]);
    expect(s.find((x) => x.name === "Loops")!.tested).toBeCloseTo(0.75);
    expect(s.find((x) => x.name === "Loops")!.taught).toBeCloseTo(0.5);
  });
  it("falls back to frequency when no marks are printed", () => {
    const s = computeShares(topics, [
      { topic: "Loops", marks: null },
      { topic: "Loops", marks: null },
      { topic: "Arrays", marks: null },
      { topic: "Unknown", marks: null },
    ]);
    expect(s.find((x) => x.name === "Loops")!.tested).toBeCloseTo(2 / 3);
  });
});

describe("allocateQuestions", () => {
  it("gives more questions to topics with more marks, and adds up", () => {
    const a = allocateQuestions(
      [
        { name: "A", tested: 0.6 },
        { name: "B", tested: 0.3 },
        { name: "C", tested: 0.1 },
        { name: "D", tested: 0 },
      ],
      10,
    );
    expect(a.reduce((s, x) => s + x.count, 0)).toBe(10);
    expect(a[0]).toEqual({ name: "A", count: 6 });
    expect(a.find((x) => x.name === "D")).toBeUndefined();
  });
});
