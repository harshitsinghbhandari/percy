// Checked in the browser before any AI call, and mirrored in the copy on the upload screen.
export const MAX_FILES = 10;
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_TOTAL_PAGES = 250;

export type UploadFile = { name: string; size: number; pages: number; kind: "slides" | "paper"; type?: string };

export function validateUpload(files: UploadFile[]): string[] {
  const errors: string[] = [];
  if (files.length === 0) errors.push("Add at least one file.");
  if (files.length > MAX_FILES) errors.push(`At most ${MAX_FILES} PDFs (you have ${files.length}).`);
  for (const f of files) {
    if (f.type && f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) errors.push(`${f.name} isn't a PDF.`);
    if (f.size > MAX_FILE_BYTES) errors.push(`${f.name} is over 2 MB.`);
  }
  const pages = files.reduce((s, f) => s + f.pages, 0);
  if (pages >= MAX_TOTAL_PAGES) errors.push(`Total pages must be under ${MAX_TOTAL_PAGES} (you have ${pages}).`);
  if (!files.some((f) => f.kind === "paper")) errors.push("Add at least one past paper.");
  if (!files.some((f) => f.kind === "slides")) errors.push("Add at least one slides PDF.");
  return errors;
}

/** taught = share of slides, tested = share of marks (or of question count when papers print no marks). */
export function computeShares(
  topics: { name: string; slide_share: number }[],
  tagged: { topic: string; marks: number | null }[],
): { name: string; taught: number; tested: number }[] {
  const slideTotal = topics.reduce((s, t) => s + t.slide_share, 0) || 1;
  const useMarks = tagged.some((q) => q.marks !== null && q.marks > 0);
  const weightOf = (q: { marks: number | null }) => (useMarks ? (q.marks ?? 0) : 1);
  const known = new Set(topics.map((t) => t.name));
  const valid = tagged.filter((q) => known.has(q.topic));
  const markTotal = valid.reduce((s, q) => s + weightOf(q), 0) || 1;
  return topics.map((t) => ({
    name: t.name,
    taught: t.slide_share / slideTotal,
    tested: valid.filter((q) => q.topic === t.name).reduce((s, q) => s + weightOf(q), 0) / markTotal,
  }));
}

/** How many questions each topic gets, weighted by exam marks (high-weight topics first). */
export function allocateQuestions(shares: { name: string; tested: number }[], total: number): { name: string; count: number }[] {
  const sorted = [...shares].sort((a, b) => b.tested - a.tested);
  const raw = sorted.map((s) => ({ name: s.name, exact: s.tested * total }));
  const out = raw.map((r) => ({ name: r.name, count: Math.floor(r.exact) }));
  let left = total - out.reduce((s, o) => s + o.count, 0);
  const byRemainder = raw.map((r, i) => ({ i, rem: r.exact - Math.floor(r.exact) })).sort((a, b) => b.rem - a.rem);
  for (const { i } of byRemainder) {
    if (left <= 0) break;
    if (sorted[i].tested > 0) {
      out[i].count++;
      left--;
    }
  }
  return out.filter((o) => o.count > 0);
}
