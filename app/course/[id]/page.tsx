import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Flame } from "lucide-react";
import { ExamMapChart } from "@/components/exam-map-chart";
import { Percy } from "@/components/percy";
import { StatusIcon, TYPE_LABEL } from "@/components/status-chip";
import { buttonVariants } from "@/components/ui/button";
import { courseView } from "@/lib/data";
import { getSessionCtx } from "@/lib/session";
import { cn, pct } from "@/lib/utils";

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = courseView(await getSessionCtx(), id);
  if (!v) notFound();
  const total = v.topics.reduce((s, t) => s + t.questions.length, 0);
  const passed = v.topics.reduce((s, t) => s + t.questions.filter((q) => q.status === "passed").length, 0);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <section className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{v.course.name}</h1>
          <p className="mt-3 max-w-[60ch] text-lg text-muted-foreground">
            {passed} of {total} questions passed. Questions come in exam-weight order, and topics you fail come back first.
          </p>
          <div className="mt-6 flex items-center gap-3">
            {v.nextQuestionId ? (
              <Link href={`/practice/${v.nextQuestionId}`} className={cn(buttonVariants({ size: "lg" }))} data-testid="next-question">
                {v.attemptsCount ? "Next question" : "Start practising"} <ArrowRight className="size-5" />
              </Link>
            ) : (
              <span className="text-lg font-semibold text-pass">Every question passed. Exam ready.</span>
            )}
            <Link href={`/progress?course=${v.course.id}`} className={cn(buttonVariants({ variant: "ghost", size: "lg" }))}>
              See progress
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-6 rounded-3xl border-2 border-border bg-card p-6 shadow-[0_4px_0_0_var(--border)]">
          <Percy mood={v.overall >= 0.8 ? "happy" : "idle"} className="size-28 shrink-0" />
          <div>
            <div className="text-sm font-medium text-muted-foreground">Exam readiness</div>
            <div className="text-6xl font-bold tracking-tight" data-testid="overall-readiness">
              {pct(v.overall)}
            </div>
            <div className="text-sm text-muted-foreground">recent pass rate, weighted by exam marks</div>
          </div>
        </div>
      </section>

      <section className="mt-12 rounded-3xl border-2 border-border bg-card p-6 shadow-[0_4px_0_0_var(--border)]">
        <h2 className="text-2xl font-bold">Exam map</h2>
        <p className="mt-1 max-w-[70ch] text-muted-foreground">
          How much each topic is taught compared with how many marks it carries in past papers. Big orange bars are where the marks are.
        </p>
        <div className="mt-4">
          <ExamMapChart rows={v.topics.map((t) => ({ name: t.name, taught: t.taughtShare, tested: t.testedShare }))} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-bold">Topics</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {v.topics.map((t) => (
            <div key={t.id} className={cn("rounded-3xl border-2 bg-card p-5", t.weak ? "border-fail/60" : "border-border")}>
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-lg font-semibold">{t.name}</h3>
                <div className="text-sm text-muted-foreground">
                  <span className="font-semibold text-tested">{pct(t.testedShare)}</span> of marks · ready{" "}
                  <span className="font-semibold text-foreground">{pct(t.readiness)}</span>
                </div>
              </div>
              {t.weak && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-fail-soft px-2.5 py-1 text-xs font-semibold text-fail">
                  <Flame className="size-3.5" /> Weak spot: comes back first
                </div>
              )}
              <ul className="mt-3 space-y-1">
                {t.questions.map((q) => (
                  <li key={q.id}>
                    <Link href={`/practice/${q.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted">
                      <StatusIcon status={q.status} />
                      <span className="flex-1 font-medium">{q.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {TYPE_LABEL[q.type]} · {q.difficulty}
                      </span>
                    </Link>
                  </li>
                ))}
                {t.questions.length === 0 && <li className="px-2 py-2 text-sm text-muted-foreground">No questions for this topic yet.</li>}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
