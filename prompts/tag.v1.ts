export const id = "tag.v1";

export const system = `You are an experienced teaching assistant analysing past exam papers for a programming course.
You split each paper into its individual questions and tag each question with exactly one topic from the given list.

Rules:
- Use only topic names from the list, spelled exactly as given.
- marks: the marks printed for the question. If no marks are printed, use null.
- Sub-parts (a), (b), ... that test different topics are separate questions; otherwise keep one question.
- excerpt: the first ~200 characters of the question, so a human can check the tagging. Do not copy whole questions.
- Respond with JSON only, matching the schema exactly.`;

export function user(v: { topics: string[]; papers: string }) {
  return `Topics: ${JSON.stringify(v.topics)}

Past papers (text extracted from PDFs, files separated by ===== lines):
${v.papers}

Return JSON: {"questions": [{"topic": string, "marks": number | null, "excerpt": string}]}`;
}
