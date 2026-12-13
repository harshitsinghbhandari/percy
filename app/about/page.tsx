import { ArrowDown, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

function Box({ title, children, tone = "card" }: { title: string; children: ReactNode; tone?: "card" | "primary" | "tested" | "muted" }) {
  return (
    <div
      className={cn(
        "rounded-3xl border-2 p-5",
        tone === "primary" && "border-primary bg-accent",
        tone === "tested" && "border-tested bg-tested-soft",
        tone === "muted" && "border-border bg-muted",
        tone === "card" && "border-border bg-card",
      )}
    >
      <div className="font-bold">{title}</div>
      <div className="mt-1 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

const STEPS = [
  [
    "Map the exam",
    "AI pulls the topic list out of your slides, then tags every past-paper question with its topic and marks. The exam map puts taught next to tested.",
  ],
  [
    "Write questions in your professor's style",
    "Weighted by marks, AI writes write-the-function, find-the-bug and predict-the-output questions, each with at least five tests and a reference solution.",
  ],
  [
    "Prove every question works",
    "A question is only kept after its reference solution passes its own tests on the code runner. Failures are thrown away and rewritten.",
  ],
  [
    "Practise, fail, learn",
    "Run with your own input, submit against hidden tests, get a plain-words reason when you fail, and a tip built from your repeated mistakes.",
  ],
  ["Close the weak spots", "Readiness per topic is your recent pass rate weighted by exam marks. Topics you failed come back first."],
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-4xl font-bold tracking-tight">How Percy works</h1>
      <ol className="mt-8 grid gap-4 md:grid-cols-2">
        {STEPS.map(([t, d], i) => (
          <li key={t} className={cn("rounded-3xl border-2 border-border bg-card p-6", i === 0 && "md:col-span-2")}>
            <div className="text-lg font-bold">{t}</div>
            <p className="mt-1 text-muted-foreground">{d}</p>
          </li>
        ))}
      </ol>

      <h2 className="mt-16 text-3xl font-bold tracking-tight">Architecture</h2>
      <p className="mt-2 max-w-[70ch] text-muted-foreground">
        Two small servers. The code runner has no public IP and only accepts the app, and your own AI key never touches either.
      </p>
      <div className="mt-8 grid items-center gap-4 lg:grid-cols-[1fr_auto_1.3fr_auto_1fr]" data-testid="architecture">
        <div className="flex flex-col gap-4">
          <Box title="Your browser" tone="primary">
            Next.js UI, Monaco editor. With your own key, calls Anthropic, Gemini or OpenRouter directly. PDFs are read here.
          </Box>
          <Box title="AI providers" tone="muted">
            Anthropic, Gemini, OpenRouter. Reached from the browser with your key, or from the server for the free tier.
          </Box>
        </div>
        <ArrowRight className="mx-auto hidden size-8 text-muted-foreground lg:block" />
        <ArrowDown className="mx-auto size-8 text-muted-foreground lg:hidden" />
        <div className="flex flex-col gap-4 rounded-[2rem] border-2 border-dashed border-border p-4">
          <div className="text-sm font-semibold text-muted-foreground">AWS EC2: hub VM + private Judge0 VM</div>
          <Box title="Caddy (hub)">HTTPS for percy.hsbhandari.dev, the only public entry point.</Box>
          <Box title="Next.js app" tone="primary">
            Pages and API routes. Grading, readiness, rate limits, the free-tier proxy with a $1/day cap. SQLite via Drizzle.
          </Box>
          <Box title="Judge0 CE (private VM)" tone="tested">
            Compiles and runs C++ with 2s CPU, 128 MB memory, no network. Reached only through runCode().
          </Box>
        </div>
        <ArrowRight className="mx-auto hidden size-8 text-muted-foreground lg:block" />
        <ArrowDown className="mx-auto size-8 text-muted-foreground lg:hidden" />
        <div className="flex flex-col gap-4">
          <Box title="Sentry">
            Errors, performance and AI agent traces from browser and server. Keys and request bodies are scrubbed before sending.
          </Box>
          <Box title="GitHub Actions">Push to main runs the tests, builds the image, deploys over SSH and runs migrations.</Box>
          <Box title="Daily backup">The SQLite file is copied every day.</Box>
        </div>
      </div>
    </div>
  );
}
