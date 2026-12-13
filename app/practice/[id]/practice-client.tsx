"use client";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, Lightbulb, Loader2, Play, Send, Sparkles } from "lucide-react";
import { CodeEditor } from "@/components/code-editor";
import { Markdown } from "@/components/markdown";
import { Percy, type Mood } from "@/components/percy";
import { TYPE_LABEL } from "@/components/status-chip";
import { Button } from "@/components/ui/button";
import type { TestResult } from "@/db/schema";
import type { ExplainOut, FeedbackOut } from "@/lib/ai/schemas";
import { NeedsKey, askTutor } from "@/lib/ai/tutor-client";
import type { questionView } from "@/lib/data";
import { cn } from "@/lib/utils";

type View = NonNullable<ReturnType<typeof questionView>>;
type RunOut = { status: string; stdout: string; stderr: string; compileOutput: string; message: string; timeMs?: number; error?: string };
type SubmitOut = {
  attemptId?: number;
  passed: boolean;
  results: TestResult[];
  message: string;
  compileOutput?: string;
  readiness?: { before: number; after: number };
  nextQuestionId?: string | null;
  runnerError?: boolean;
  error?: string;
};

const MILESTONE = 0.8;

export function PracticeClient({ v }: { v: View }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const q = v.question;
  const isPredict = q.type === "predict_output";
  const [code, setCode] = useState(v.lastAttempt?.code ?? q.starterCode);
  const [stdin, setStdin] = useState(q.sampleTests[0]?.stdin ?? "");
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [run, setRun] = useState<RunOut | null>(null);
  const [result, setResult] = useState<SubmitOut | null>(null);
  const [feedback, setFeedback] = useState<FeedbackOut | null>(null);
  const [explain, setExplain] = useState<ExplainOut | null>(null);
  const [aiBusy, setAiBusy] = useState<"feedback" | "explain" | null>(null);
  const [showExplain, setShowExplain] = useState(false);
  const mood: Mood = busy ? "thinking" : result ? (result.passed ? "happy" : "sad") : "idle";

  async function post<T>(url: string, body: unknown): Promise<T> {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({ error: "Unexpected response from the server." }));
    if (!res.ok && !("passed" in data)) throw new Error(data.error ?? `HTTP ${res.status}`);
    return data as T;
  }

  async function onRun() {
    setBusy("run");
    setRun(null);
    setResult(null);
    setFeedback(null);
    try {
      setRun(await post<RunOut>("/api/run", { code, stdin }));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function onSubmit() {
    setBusy("submit");
    setResult(null);
    setFeedback(null);
    try {
      const r = await post<SubmitOut>("/api/submit", { questionId: q.id, code });
      setResult(r);
      if (r.passed && !reduce) confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
      if (r.readiness && r.readiness.before < MILESTONE && r.readiness.after >= MILESTONE) {
        if (!reduce) {
          confetti({ particleCount: 160, spread: 100, origin: { y: 0.6 } });
          setTimeout(() => confetti({ particleCount: 100, angle: 60, spread: 70, origin: { x: 0 } }), 250);
          setTimeout(() => confetti({ particleCount: 100, angle: 120, spread: 70, origin: { x: 1 } }), 400);
        }
        toast.success(`${v.topic.name} is now ${Math.round(r.readiness.after * 100)}% ready!`);
      }
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function ai<J extends "feedback" | "explain">(job: J) {
    setAiBusy(job);
    try {
      if (job === "feedback") setFeedback(await askTutor("feedback", { attemptId: result?.attemptId }));
      else {
        setExplain(await askTutor("explain", { questionId: q.id }));
        setShowExplain(true);
      }
    } catch (e) {
      if (e instanceof NeedsKey) {
        toast.message(e.message);
        router.push(`/key?reason=${e.reason ?? ""}`);
      } else toast.error((e as Error).message);
    } finally {
      setAiBusy(null);
    }
  }

  return (
    <div className="mx-auto grid max-w-[1500px] gap-6 px-6 py-6 lg:h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Left: the question */}
      <section className="flex min-h-0 flex-col gap-4 overflow-y-auto pr-1">
        <Link
          href={`/course/${v.course.id}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> {v.course.name}
        </Link>
        <div className="rounded-3xl border-2 border-border bg-card p-6 shadow-[0_4px_0_0_var(--border)]">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-accent px-2.5 py-1 text-accent-foreground">{v.topic.name}</span>
            <span className="rounded-full bg-muted px-2.5 py-1">{TYPE_LABEL[q.type]}</span>
            <span className="rounded-full bg-muted px-2.5 py-1 capitalize">{q.difficulty}</span>
            {v.passedEver && <span className="rounded-full bg-pass-soft px-2.5 py-1 text-pass">Passed before</span>}
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight" data-testid="question-title">
            {q.title}
          </h1>
          <Markdown className="mt-3">{q.prompt}</Markdown>
          {!isPredict && <p className="mt-3 text-sm text-muted-foreground">Graded on {q.testCount} tests. The last one is hidden.</p>}
        </div>

        {v.tip && (
          <div className="flex gap-3 rounded-2xl bg-tested-soft p-4 text-sm">
            <Lightbulb className="mt-0.5 size-5 shrink-0 text-tested" />
            <div>
              <span className="font-semibold">Percy&apos;s tip from your past mistakes: </span>
              {v.tip}
            </div>
          </div>
        )}

        <div className="rounded-3xl border-2 border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold">
              <BookOpen className="size-5 text-primary" /> {explain ? explain.title : `Stuck on ${v.topic.name}?`}
            </div>
            {explain ? (
              <Button variant="ghost" size="sm" onClick={() => setShowExplain((s) => !s)}>
                {showExplain ? <EyeOff /> : <Eye />} {showExplain ? "Hide" : "Show"}
              </Button>
            ) : (
              <Button variant="outline" onClick={() => ai("explain")} disabled={aiBusy !== null} data-testid="explain">
                {aiBusy === "explain" ? <Loader2 className="animate-spin" /> : <Sparkles />} Explain this concept
              </Button>
            )}
          </div>
          {explain && showExplain && <Markdown className="mt-3">{explain.explanation_markdown}</Markdown>}
        </div>
      </section>

      {/* Right: editor and results */}
      <section className="flex min-h-0 flex-col gap-4">
        {isPredict ? (
          <div className="flex flex-col gap-2 rounded-3xl border-2 border-border bg-card p-5">
            <label htmlFor="answer" className="font-semibold">
              Your answer: exactly what the program prints
            </label>
            <textarea
              id="answer"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={6}
              spellCheck={false}
              className="rounded-xl border-2 border-input bg-background p-3 font-mono text-sm outline-none focus-visible:border-ring"
              data-testid="answer"
            />
          </div>
        ) : (
          <div className="min-h-[360px] flex-1 overflow-hidden rounded-3xl border-2 border-border bg-card p-1" data-testid="editor">
            <CodeEditor value={code} onChange={setCode} />
          </div>
        )}

        {!isPredict && (
          <div className="grid gap-2 md:grid-cols-[1fr_auto]">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="stdin" className="text-sm font-medium text-muted-foreground">
                Input for Run (stdin)
              </label>
              <textarea
                id="stdin"
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                rows={2}
                spellCheck={false}
                className="rounded-xl border-2 border-input bg-card p-2.5 font-mono text-sm outline-none focus-visible:border-ring"
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          {!isPredict && (
            <Button variant="outline" size="lg" onClick={onRun} disabled={busy !== null} data-testid="run">
              {busy === "run" ? <Loader2 className="animate-spin" /> : <Play />} Run
            </Button>
          )}
          <Button size="lg" onClick={onSubmit} disabled={busy !== null} data-testid="submit">
            {busy === "submit" ? <Loader2 className="animate-spin" /> : <Send />} Submit
          </Button>
          {result?.nextQuestionId && (
            <Button
              variant={result.passed ? "pass" : "ghost"}
              size="lg"
              className="ml-auto"
              onClick={() => router.push(`/practice/${result.nextQuestionId}`)}
              data-testid="next"
            >
              Next question <ArrowRight />
            </Button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {run && !result && (
            <motion.div
              key="run"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-3xl border-2 border-border bg-card p-5"
              data-testid="run-output"
            >
              <div className={cn("font-semibold", run.status === "ok" ? "text-foreground" : "text-fail")}>{run.message}</div>
              {run.compileOutput && (
                <pre className="mt-2 max-h-48 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
                  {run.compileOutput}
                </pre>
              )}
              {run.stdout !== "" && (
                <>
                  <div className="mt-3 text-xs font-medium text-muted-foreground">stdout</div>
                  <pre className="mt-1 max-h-48 overflow-auto rounded-xl bg-muted p-3 font-mono text-sm whitespace-pre-wrap">
                    {run.stdout}
                  </pre>
                </>
              )}
              {run.stderr && (
                <>
                  <div className="mt-3 text-xs font-medium text-muted-foreground">stderr</div>
                  <pre className="mt-1 max-h-32 overflow-auto rounded-xl bg-fail-soft p-3 font-mono text-sm whitespace-pre-wrap">
                    {run.stderr}
                  </pre>
                </>
              )}
            </motion.div>
          )}

          {result && (
            <motion.div
              key={`result-${result.attemptId ?? "x"}`}
              initial={reduce ? false : { opacity: 0, scale: 0.97, y: 10 }}
              animate={result.passed || reduce ? { opacity: 1, scale: 1, y: 0 } : { opacity: 1, scale: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className={cn("rounded-3xl border-2 p-5", result.passed ? "border-pass bg-pass-soft" : "border-fail bg-fail-soft")}
              data-testid="verdict"
              data-passed={result.passed}
            >
              <div className="flex items-center gap-4">
                <Percy mood={mood} className="size-16 shrink-0" />
                <div className="flex-1">
                  <div className={cn("text-2xl font-bold", result.passed ? "text-pass" : "text-fail")}>
                    {result.passed ? "Passed!" : result.runnerError ? "Runner hiccup" : "Not yet"}
                  </div>
                  <div className="text-sm">{result.message}</div>
                </div>
                {!result.passed && !result.runnerError && result.attemptId && (
                  <Button variant="outline" onClick={() => ai("feedback")} disabled={aiBusy !== null} data-testid="why">
                    {aiBusy === "feedback" ? <Loader2 className="animate-spin" /> : <Sparkles />} Why did I fail?
                  </Button>
                )}
              </div>

              {result.compileOutput !== undefined && (
                <pre className="mt-3 max-h-56 overflow-auto rounded-xl bg-card p-3 font-mono text-xs whitespace-pre-wrap">
                  {result.compileOutput}
                </pre>
              )}

              {result.compileOutput === undefined && !isPredict && result.results.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {result.results.map((t, i) => (
                    <motion.li
                      key={t.index}
                      initial={reduce ? false : { opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="rounded-2xl bg-card p-3"
                      data-testid="test-result"
                      data-hidden={t.hidden}
                      data-passed={t.passed}
                    >
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span>
                          Test {t.index + 1}
                          {t.hidden && " (hidden)"}
                        </span>
                        <span className={t.passed ? "text-pass" : "text-fail"}>{t.passed ? "Passed" : t.message}</span>
                      </div>
                      {!t.passed && !t.hidden && (
                        <div className="mt-2 grid gap-2 font-mono text-xs md:grid-cols-3">
                          <div>
                            <div className="mb-1 font-sans text-muted-foreground">Input</div>
                            <pre className="max-h-28 overflow-auto rounded-lg bg-muted p-2 whitespace-pre-wrap">{t.input || "(empty)"}</pre>
                          </div>
                          <div>
                            <div className="mb-1 font-sans text-muted-foreground">Expected</div>
                            <pre className="max-h-28 overflow-auto rounded-lg bg-muted p-2 whitespace-pre-wrap">{t.expected}</pre>
                          </div>
                          <div>
                            <div className="mb-1 font-sans text-muted-foreground">Got</div>
                            <pre className="max-h-28 overflow-auto rounded-lg bg-muted p-2 whitespace-pre-wrap">{t.got || "(nothing)"}</pre>
                          </div>
                        </div>
                      )}
                      {!t.passed && t.hidden && (
                        <div className="mt-1 text-xs text-muted-foreground">This test is hidden. Think about edge cases.</div>
                      )}
                    </motion.li>
                  ))}
                </ul>
              )}

              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 rounded-2xl bg-card p-4"
                  data-testid="feedback"
                >
                  <div className="font-semibold">{feedback.headline}</div>
                  <p className="mt-1 text-sm">{feedback.explanation}</p>
                  <p className="mt-2 flex gap-2 text-sm">
                    <Lightbulb className="mt-0.5 size-4 shrink-0 text-tested" /> {feedback.hint}
                  </p>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
