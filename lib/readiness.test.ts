import { describe, expect, it } from "vitest";
import { overallReadiness, pickNextQuestion, questionStatus, topicReadiness, type AttemptLite } from "./readiness";

const a = (questionId: string, topicId: string, passed: boolean, createdAt: number): AttemptLite => ({
  questionId,
  topicId,
  passed,
  createdAt,
});

describe("topicReadiness", () => {
  it("is 0 with no attempts", () => expect(topicReadiness([])).toBe(0));
  it("does not give 100% for one lucky pass", () => expect(topicReadiness([a("q", "t", true, 1)])).toBeCloseTo(1 / 3));
  it("uses only the last 5 submissions", () => {
    const old = [1, 2, 3].map((i) => a("q", "t", false, i));
    const recent = [4, 5, 6, 7, 8].map((i) => a("q", "t", true, i));
    expect(topicReadiness([...old, ...recent])).toBe(1);
  });
  it("changes after an attempt", () => {
    const before = [a("q1", "t", true, 1), a("q2", "t", true, 2), a("q3", "t", true, 3)];
    expect(topicReadiness([...before, a("q4", "t", false, 4)])).toBeLessThan(topicReadiness(before));
  });
});

describe("overallReadiness", () => {
  const topics = [
    { id: "loops", name: "Loops", testedShare: 0.8, taughtShare: 0.5 },
    { id: "io", name: "IO", testedShare: 0.2, taughtShare: 0.5 },
  ];
  const three = (t: string, passed: boolean) => [1, 2, 3].map((i) => a(`${t}${i}`, t, passed, i));
  it("weights by exam marks", () => {
    expect(overallReadiness(topics, three("loops", true))).toBeCloseTo(0.8);
    expect(overallReadiness(topics, three("io", true))).toBeCloseTo(0.2);
  });
});

describe("pickNextQuestion (weak-spot loop)", () => {
  const topics = [
    { id: "big", name: "Big", testedShare: 0.7, taughtShare: 0.5 },
    { id: "small", name: "Small", testedShare: 0.3, taughtShare: 0.5 },
  ];
  const qs = [
    { id: "b1", topicId: "big", difficulty: "easy" },
    { id: "b2", topicId: "big", difficulty: "exam" },
    { id: "s1", topicId: "small", difficulty: "easy" },
    { id: "s2", topicId: "small", difficulty: "exam" },
  ];
  it("starts with the highest exam-weight topic", () => expect(pickNextQuestion(topics, qs, [])).toBe("b1"));
  it("brings a failed topic back first", () => {
    expect(pickNextQuestion(topics, qs, [a("s1", "small", false, 1)])).toBe("s2");
  });
  it("retries the failed question once the topic has nothing untried", () => {
    const att = [a("s2", "small", true, 1), a("s1", "small", false, 2)];
    expect(pickNextQuestion(topics, qs, att)).toBe("s1");
  });
  it("returns null when all are passed", () => {
    const att = qs.map((q, i) => a(q.id, q.topicId, true, i));
    expect(pickNextQuestion(topics, qs, att)).toBeNull();
    expect(questionStatus("b1", att)).toBe("passed");
  });
});
