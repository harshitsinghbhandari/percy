"use client";
import * as Sentry from "@sentry/nextjs";
import type { Creds } from "../keys";
import { allocateQuestions, computeShares, validateUpload } from "../upload-limits";
import { runJobBrowser } from "./browser";
import { jobs, type JobName } from "./jobs";
import { AiError } from "./json";
import type { QuestionOut } from "./schemas";

export type UploadInput = { courseName: string; files: { file: File; kind: "slides" | "paper" }[]; questionCount: number };
export type Progress = { step: string; detail?: string; done?: number; total?: number };
export type PipelineResult = { courseId: string; saved: number; dropped: number; map: { name: string; taught: number; tested: number }[] };

const TYPES: QuestionOut["type"][] = ["write_function", "find_bug", "predict_output"];
const DIFFS: QuestionOut["difficulty"][] = ["exam", "easy", "hard"];

/** Each pipeline step is its own gen_ai.invoke_agent span, nested under the upload pipeline. */
const step = <T>(name: JobName | "pdf_read" | "self_check_and_save", fn: () => Promise<T>) =>
  Sentry.startSpan(
    {
      name: `invoke_agent ${name}`,
      op: "gen_ai.invoke_agent",
      attributes: { "gen_ai.agent.name": name, "gen_ai.pipeline.name": "upload" },
    },
    fn,
  );

async function readPdf(file: File) {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  return { pages: totalPages, text: String(text) };
}

async function postJson<T>(url: string, body: unknown): Promise<{ status: number; data: T }> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, data: (await res.json()) as T };
}

async function pool<T>(items: T[], n: number, fn: (t: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(n, queue.length) }, async () => {
      while (queue.length) await fn(queue.shift()!);
    }),
  );
}

export async function runUploadPipeline(creds: Creds, input: UploadInput, onProgress: (p: Progress) => void): Promise<PipelineResult> {
  return Sentry.startSpan(
    {
      name: "invoke_agent percy.upload",
      op: "gen_ai.invoke_agent",
      forceTransaction: true,
      attributes: { "gen_ai.agent.name": "percy", "gen_ai.pipeline.name": "upload", "gen_ai.provider.name": creds.provider },
    },
    async () => {
      // 1. Cheap checks first: count and size, before even parsing.
      const pre = validateUpload(
        input.files.map((f) => ({ name: f.file.name, size: f.file.size, pages: 0, kind: f.kind, type: f.file.type })),
      );
      if (pre.length) throw new AiError(pre.join(" "));

      onProgress({ step: "Reading your PDFs", detail: "This happens in your browser. The files never reach Percy's server." });
      const docs = await step("pdf_read", () => Promise.all(input.files.map(async (f) => ({ ...f, ...(await readPdf(f.file)) }))));
      const errs = validateUpload(docs.map((d) => ({ name: d.file.name, size: d.file.size, pages: d.pages, kind: d.kind })));
      // ponytail: text only. Scanned PDFs (no text layer) are rejected rather than sent as images.
      for (const d of docs)
        if (d.text.replace(/\s/g, "").length < 40 * d.pages)
          errs.push(`${d.file.name} looks scanned (no selectable text). Use a PDF with real text.`);
      if (errs.length) throw new AiError(errs.join(" "));

      const join = (kind: "slides" | "paper") =>
        docs
          .filter((d) => d.kind === kind)
          .map((d) => `===== ${d.file.name}\n${d.text}`)
          .join("\n\n");

      onProgress({ step: "Finding the topics in your slides" });
      const { topics } = await step("topic_extraction", () =>
        runJobBrowser(creds, jobs.topics({ courseName: input.courseName, slides: join("slides") })),
      );

      onProgress({ step: "Tagging past-paper questions by topic and marks" });
      const tagged = await step("question_tagging", () =>
        runJobBrowser(creds, jobs.tag({ topics: topics.map((t) => t.name), papers: join("paper") })),
      );
      if (tagged.questions.length === 0) throw new AiError("Couldn't find any questions in the past papers.");

      const map = computeShares(topics, tagged.questions);
      const summaries = Object.fromEntries(topics.map((t) => [t.name, t.summary]));
      const created = await postJson<{ courseId: string; topicIds: Record<string, string>; error?: string }>("/api/courses", {
        name: input.courseName,
        topics: map.map((m) => ({ name: m.name, summary: summaries[m.name] ?? "", taughtShare: m.taught, testedShare: m.tested })),
      });
      if (created.status !== 200) throw new AiError(created.data.error ?? "Couldn't save the course.");
      const { courseId, topicIds } = created.data;

      // 2. Questions, weighted by exam marks. Each one must pass its self-check on the server.
      const styleNotes = tagged.questions
        .slice(0, 6)
        .map((q) => q.excerpt)
        .join(" | ");
      const slots = allocateQuestions(map, input.questionCount).flatMap((a) =>
        Array.from({ length: a.count }, (_, i) => ({ topic: a.name, i })),
      );
      let saved = 0;
      let dropped = 0;
      const titles: string[] = [];
      onProgress({ step: "Writing questions and checking each one runs", done: 0, total: slots.length });
      await pool(slots, 3, async ({ topic, i }) => {
        const type = TYPES[i % TYPES.length];
        const difficulty = DIFFS[i % DIFFS.length];
        let note = "";
        for (let tryNo = 0; tryNo < 2; tryNo++) {
          try {
            const q = await step("question_generation", () =>
              runJobBrowser(
                creds,
                jobs.generate({
                  courseName: input.courseName,
                  topic,
                  topicSummary: (summaries[topic] ?? "") + note,
                  type,
                  difficulty,
                  styleNotes,
                  avoidTitles: titles,
                }),
              ),
            );
            const r = await step("self_check_and_save", () =>
              postJson<{ saved: boolean; reason?: string; error?: string }>(`/api/courses/${courseId}/questions`, {
                topicId: topicIds[topic],
                question: q,
              }),
            );
            if (r.data.saved) {
              saved++;
              titles.push(q.title);
              break;
            }
            // Thrown away; regenerate once with the reason.
            note = `\n(Your previous attempt was rejected by the self-check: ${r.data.reason ?? r.data.error}. Make sure the reference solution really passes every test.)`;
            if (tryNo === 1) dropped++;
          } catch (e) {
            if (tryNo === 1) dropped++;
            if (e instanceof AiError && /rejected the key|quota/.test(e.message)) throw e;
          }
        }
        onProgress({ step: "Writing questions and checking each one runs", done: saved + dropped, total: slots.length });
      });
      if (saved === 0) throw new AiError("None of the generated questions passed their self-check. Try again, or try a stronger model.");
      return { courseId, saved, dropped, map };
    },
  );
}
