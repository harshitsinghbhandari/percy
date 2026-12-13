// Pure progress math. No DB access here so it is easy to test.

export type AttemptLite = { questionId: string; topicId: string; passed: boolean; createdAt: number };
export type TopicLite = { id: string; name: string; testedShare: number; taughtShare: number };
export type QuestionLite = { id: string; topicId: string; difficulty: string };
export type QuestionStatus = "not_tried" | "failed" | "passed";

export const RECENT_WINDOW = 5;
export const CONFIDENT_AFTER = 3;

/**
 * Topic readiness in [0, 1]: pass rate over the topic's last RECENT_WINDOW submissions,
 * scaled down until there are CONFIDENT_AFTER of them (one lucky pass isn't 100% ready).
 */
export function topicReadiness(attempts: AttemptLite[]): number {
  const recent = [...attempts].sort((a, b) => b.createdAt - a.createdAt).slice(0, RECENT_WINDOW);
  if (recent.length === 0) return 0;
  const rate = recent.filter((a) => a.passed).length / recent.length;
  return rate * Math.min(1, recent.length / CONFIDENT_AFTER);
}

/** Overall readiness: topic readiness weighted by each topic's share of exam marks. */
export function overallReadiness(topics: TopicLite[], attempts: AttemptLite[]): number {
  if (topics.length === 0) return 0;
  const total = topics.reduce((s, t) => s + t.testedShare, 0);
  const weight = (t: TopicLite) => (total > 0 ? t.testedShare / total : 1 / topics.length);
  return topics.reduce((s, t) => s + weight(t) * topicReadiness(attempts.filter((a) => a.topicId === t.id)), 0);
}

export function questionStatus(questionId: string, attempts: AttemptLite[]): QuestionStatus {
  const mine = attempts.filter((a) => a.questionId === questionId);
  if (mine.length === 0) return "not_tried";
  return mine.some((a) => a.passed) ? "passed" : "failed";
}

/** A topic is weak if it has a question whose latest attempt failed. */
export function weakTopicIds(attempts: AttemptLite[]): Set<string> {
  const latest = new Map<string, AttemptLite>();
  for (const a of attempts) {
    const cur = latest.get(a.questionId);
    if (!cur || a.createdAt >= cur.createdAt) latest.set(a.questionId, a);
  }
  return new Set([...latest.values()].filter((a) => !a.passed).map((a) => a.topicId));
}

const DIFF_ORDER: Record<string, number> = { easy: 0, exam: 1, hard: 2 };

/**
 * "Next question" with the weak-spot loop: weak topics first (by exam weight), then topics by
 * how much exam weight is still missing. Inside a topic: untried questions (easy first), then
 * failed ones. Returns null when everything is passed.
 */
export function pickNextQuestion(
  topics: TopicLite[],
  questions: QuestionLite[],
  attempts: AttemptLite[],
  excludeId?: string,
): string | null {
  const weak = weakTopicIds(attempts);
  const gap = (t: TopicLite) => t.testedShare * (1 - topicReadiness(attempts.filter((a) => a.topicId === t.id)));
  const ordered = [...topics].sort((a, b) => {
    const wa = weak.has(a.id) ? 1 : 0;
    const wb = weak.has(b.id) ? 1 : 0;
    if (wa !== wb) return wb - wa;
    if (wa) return b.testedShare - a.testedShare;
    return gap(b) - gap(a);
  });
  for (const t of ordered) {
    const qs = questions
      .filter((q) => q.topicId === t.id && q.id !== excludeId)
      .map((q) => ({ q, s: questionStatus(q.id, attempts) }))
      .filter((x) => x.s !== "passed")
      .sort((a, b) => {
        if (a.s !== b.s) return a.s === "not_tried" ? -1 : 1;
        return (DIFF_ORDER[a.q.difficulty] ?? 1) - (DIFF_ORDER[b.q.difficulty] ?? 1);
      });
    if (qs.length) return qs[0].q.id;
  }
  return null;
}
