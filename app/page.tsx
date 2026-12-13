import Link from "next/link";
import { ArrowRight, Bug, KeyRound, ListChecks, Target } from "lucide-react";
import { ExamMapChart } from "@/components/exam-map-chart";
import { Percy } from "@/components/percy";
import { buttonVariants } from "@/components/ui/button";
import { courseView } from "@/lib/data";
import { getSessionCtx } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function Home() {
  const cs101 = courseView(await getSessionCtx(), "cs101");
  const top = cs101?.topics.slice(0, 6) ?? [];
  return (
    <div className="mx-auto max-w-7xl px-6">
      {/* Hero */}
      <section className="grid items-center gap-10 pt-16 pb-20 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="text-5xl leading-[1.05] font-bold tracking-tight md:text-6xl">
            Your course, turned into a tutor that <span className="text-primary">runs your code</span>.
          </h1>
          <p className="mt-6 max-w-[48ch] text-xl text-muted-foreground">
            Percy maps what your exams actually test, writes questions in your professor&apos;s style, and grades your C++ on real tests.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/course/cs101" className={cn(buttonVariants({ size: "lg" }), "h-14 px-8 text-lg")} data-testid="try-cs101">
              Try CS101 <ArrowRight className="size-5" />
            </Link>
            <Link href="/about" className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "h-14 text-lg")}>
              How it works
            </Link>
          </div>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[460px]">
          <div className="absolute inset-6 rotate-6 rounded-[3rem] bg-tested-soft" />
          <div className="absolute inset-6 -rotate-3 rounded-[3rem] bg-accent" />
          <Percy mood="happy" className="relative size-full p-10 motion-safe:animate-[float_6s_ease-in-out_infinite]" />
        </div>
      </section>

      {/* What Percy does */}
      <section className="grid gap-5 pb-20 lg:grid-cols-6">
        <div className="rounded-3xl border-2 border-border bg-card p-7 shadow-[0_4px_0_0_var(--border)] lg:col-span-4">
          <Target className="size-7 text-tested" />
          <h2 className="mt-3 text-2xl font-bold">Study what the exam tests</h2>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">
            Percy reads the slides and past papers and puts each topic&apos;s share of teaching next to its share of marks. This is the
            CS101 map.
          </p>
          {top.length > 0 && (
            <div className="mt-4">
              <ExamMapChart rows={top.map((t) => ({ name: t.name, taught: t.taughtShare, tested: t.testedShare }))} />
            </div>
          )}
        </div>
        <div className="relative flex flex-col overflow-hidden rounded-3xl bg-primary p-7 text-primary-foreground shadow-[0_4px_0_0_var(--primary-deep)] lg:col-span-2">
          <ListChecks className="size-7" />
          <h2 className="mt-3 text-2xl font-bold">Graded on real tests</h2>
          <p className="mt-2 opacity-90">
            Every question ships with hidden edge-case tests, and its own reference solution must pass them before you ever see it.
          </p>
          <p className="mt-4 opacity-90">
            Compile errors, infinite loops and memory blowups each get a plain-words message, never a crash.
          </p>
          <Percy
            mood="happy"
            className="pointer-events-none absolute -right-8 -bottom-10 size-48 opacity-90 [--primary:var(--primary-deep)]"
          />
        </div>
        <div className="rounded-3xl bg-tested-soft p-7 lg:col-span-3">
          <Bug className="size-7 text-tested" />
          <h2 className="mt-3 text-2xl font-bold">Feedback that finds your habits</h2>
          <p className="mt-2 text-muted-foreground">
            After a failed submit, Percy explains why without handing over the answer, and spots the mistakes you keep repeating across
            attempts.
          </p>
        </div>
        <div className="rounded-3xl border-2 border-border bg-card p-7 lg:col-span-3">
          <KeyRound className="size-7 text-primary" />
          <h2 className="mt-3 text-2xl font-bold">Free to start, your key after</h2>
          <p className="mt-2 text-muted-foreground">
            Running and submitting code is always free. 20 AI-assisted questions on CS101 are on us, then plug in an Anthropic, Gemini or
            OpenRouter key. It never leaves your browser.
          </p>
          <Link href="/upload" className={cn(buttonVariants({ variant: "outline" }), "mt-5")}>
            Upload your own course
          </Link>
        </div>
      </section>
    </div>
  );
}
