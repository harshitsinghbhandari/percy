import Link from "next/link";
import { Flame } from "lucide-react";
import { Percy } from "@/components/percy";
import { buttonVariants } from "@/components/ui/button";
import { courseView, listCourses, mistakeSummary } from "@/lib/data";
import { getSessionCtx } from "@/lib/session";
import { cn, pct } from "@/lib/utils";
import { PatternsPanel } from "./patterns-panel";

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { course } = await searchParams;
  const ctx = await getSessionCtx();
  const courses = listCourses(ctx);
  const v = courseView(ctx, course ?? "cs101") ?? (courses[0] ? courseView(ctx, courses[0].id) : null);
  if (!v) return <div className="mx-auto max-w-3xl px-6 py-20 text-center text-lg">No courses yet.</div>;
  const weak = v.topics.filter((t) => t.weak);
  const failedCount = v.topics.reduce((s, t) => s + t.questions.filter((q) => q.status === "failed").length, 0);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Readiness</h1>
          <p className="mt-2 text-lg text-muted-foreground">{v.course.name}</p>
        </div>
        {courses.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {courses.map((c) => (
              <Link
                key={c.id}
                href={`/progress?course=${c.id}`}
                className={cn(
                  "rounded-full border-2 px-4 py-1.5 text-sm font-medium",
                  c.id === v.course.id ? "border-primary bg-accent text-accent-foreground" : "border-border hover:bg-muted",
                )}
              >
                {c.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-6 rounded-3xl bg-primary p-6 text-primary-foreground shadow-[0_4px_0_0_var(--primary-deep)]">
            <Percy mood={v.overall >= 0.8 ? "happy" : "idle"} className="size-24 shrink-0 [--primary:var(--primary-deep)]" />
            <div>
              <div className="text-sm font-medium opacity-90">Overall exam readiness</div>
              <div className="text-6xl font-bold tracking-tight" data-testid="progress-overall">
                {pct(v.overall)}
              </div>
            </div>
          </div>
          <div className="rounded-3xl border-2 border-border bg-card p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Flame className="size-5 text-fail" /> Weak spots
            </h2>
            {weak.length ? (
              <ul className="mt-3 space-y-2">
                {weak.map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-2xl bg-fail-soft px-4 py-3">
                    <span className="font-semibold">{t.name}</span>
                    <span className="text-sm">{pct(t.testedShare)} of marks</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-muted-foreground">None right now. Failed topics show up here and come back first in Next question.</p>
            )}
            {v.nextQuestionId && (
              <Link href={`/practice/${v.nextQuestionId}`} className={cn(buttonVariants({ size: "lg" }), "mt-5 w-full")}>
                Next question
              </Link>
            )}
          </div>
        </div>

        <div className="rounded-3xl border-2 border-border bg-card p-6 shadow-[0_4px_0_0_var(--border)]">
          <h2 className="text-xl font-bold">By topic</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Recent pass rate per topic. Topics are ordered by how many exam marks they carry.
          </p>
          <ul className="mt-5 space-y-4" data-testid="topic-readiness">
            {v.topics.map((t) => (
              <li key={t.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 font-semibold">
                    {t.name}
                    {t.weak && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-fail-soft px-2 py-0.5 text-xs text-fail">
                        <Flame className="size-3" /> weak
                      </span>
                    )}
                  </span>
                  <span className="text-muted-foreground">
                    <span className="font-semibold text-foreground">{pct(t.readiness)}</span> ready · {pct(t.testedShare)} of marks
                  </span>
                </div>
                <div
                  className="mt-1.5 h-2.5 rounded-full bg-muted"
                  role="meter"
                  aria-valuenow={Math.round(t.readiness * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${t.name} readiness`}
                >
                  <div
                    className={cn("h-full rounded-full", t.readiness >= 0.8 ? "bg-pass" : "bg-primary")}
                    style={{ width: `${Math.max(t.readiness * 100, 1.5)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6">
        <PatternsPanel initial={mistakeSummary(ctx)} failedCount={failedCount} />
      </div>
    </div>
  );
}
