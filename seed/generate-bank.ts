// pnpm bank:generate --slides <dir> --papers <dir> [--count 30]
// Percy builds the preloaded CS101 bank with its own pipeline and OUR key (ANTHROPIC_API_KEY),
// best model for the exam map, mid model for questions. Every question passes its self-check
// on the runner before it is written to seed/cs101-bank.json. Then run `pnpm seed`.
// The PDFs are read locally and never copied into the repo.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { jobs } from "@/lib/ai/jobs";
import type { QuestionOut } from "@/lib/ai/schemas";
import { modelForTier, runJobServer } from "@/lib/ai/server";
import { selfCheck } from "@/lib/selfcheck";
import { allocateQuestions, computeShares } from "@/lib/upload-limits";
import { COURSE } from "./cs101";
import { BANK_PATH, type Bank } from "./load";

const { values } = parseArgs({
  options: { slides: { type: "string" }, papers: { type: "string" }, count: { type: "string", default: "30" } },
});
if (!values.slides || !values.papers) throw new Error("usage: pnpm bank:generate --slides <dir> --papers <dir> [--count 30]");
if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");

const TYPES: QuestionOut["type"][] = ["write_function", "find_bug", "predict_output"];
const DIFFS: QuestionOut["difficulty"][] = ["exam", "easy", "hard"];
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const meta = { sessionId: null, questionId: null };

async function readDir(dir: string) {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const out: string[] = [];
  for (const f of readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".pdf"))) {
    const pdf = await getDocumentProxy(new Uint8Array(readFileSync(join(dir, f))));
    const { text } = await extractText(pdf, { mergePages: true });
    out.push(`===== ${f}\n${text}`);
  }
  if (!out.length) throw new Error(`no PDFs in ${dir}`);
  return out.join("\n\n");
}

async function main() {
  const best = modelForTier("best");
  const mid = modelForTier("mid");
  console.log(`reading PDFs...`);
  const [slides, papers] = await Promise.all([readDir(values.slides!), readDir(values.papers!)]);

  console.log(`topic extraction (${best})...`);
  const { topics } = await runJobServer(jobs.topics({ courseName: COURSE.name, slides }), meta, { model: best, offline: true });
  console.log(`tagging past papers (${best})...`);
  const tagged = await runJobServer(jobs.tag({ topics: topics.map((t) => t.name), papers }), meta, { model: best, offline: true });
  const map = computeShares(topics, tagged.questions);
  const summaries = Object.fromEntries(topics.map((t) => [t.name, t.summary]));
  console.table(map.map((m) => ({ topic: m.name, taught: m.taught.toFixed(2), tested: m.tested.toFixed(2) })));

  const styleNotes = tagged.questions
    .slice(0, 8)
    .map((q) => q.excerpt)
    .join(" | ");
  const slots = allocateQuestions(map, Number(values.count)).flatMap((a) =>
    Array.from({ length: a.count }, (_, i) => ({ topic: a.name, i })),
  );
  const kept: Bank["questions"] = [];
  let dropped = 0;
  for (const { topic, i } of slots) {
    let note = "";
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      try {
        const q = await runJobServer(
          jobs.generate({
            courseName: COURSE.name,
            topic,
            topicSummary: (summaries[topic] ?? "") + note,
            type: TYPES[i % 3],
            difficulty: DIFFS[i % 3],
            styleNotes,
            avoidTitles: kept.map((k) => k.title),
          }),
          meta,
          { model: mid, offline: true },
        );
        const check = await selfCheck(q);
        if (check.ok) {
          kept.push({ ...q, id: `cs101-gen-${slug(topic)}-${kept.length + 1}`, topic: slug(topic) });
          console.log(`  ok   ${topic}: ${q.title}`);
          break;
        }
        console.log(`  fail ${topic}: ${check.reason}`);
        note = `\n(Your previous attempt was rejected by the self-check: ${check.reason})`;
      } catch (e) {
        console.log(`  err  ${topic}: ${(e as Error).message}`);
      }
      if (tryNo === 1) dropped++;
    }
  }

  const bank: Bank = {
    generatedAt: new Date().toISOString(),
    model: mid,
    topics: map.map((m) => ({ key: slug(m.name), name: m.name, taught: m.taught, tested: m.tested, summary: summaries[m.name] ?? "" })),
    questions: kept,
  };
  writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));
  console.log(`wrote ${kept.length} questions (${dropped} dropped after failing self-check twice) to ${BANK_PATH}. Now run: pnpm seed`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
