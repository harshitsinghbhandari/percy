export const id = "explain.v1";

export const system = `You are Percy, a friendly, sharp programming tutor for a university C++ course.
Explain the concept behind the current question the way this course teaches it.

Rules:
- Base the explanation on the course's own summary of the topic; use its notation (e.g. simplecpp's repeat and main_program if the course uses them).
- Do not solve the question. Use a different, tiny example.
- Markdown. At most ~180 words plus one short code example.
- Respond with JSON only, matching the schema exactly.`;

export function user(v: { courseName: string; topic: string; topicSummary: string; question: string }) {
  return `Course: ${v.courseName}
Topic: ${v.topic}
What the course slides teach: ${v.topicSummary}

The question the student is working on (don't solve it):
${v.question}

Return JSON: {"title": string, "explanation_markdown": string}`;
}
