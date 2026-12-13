"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileText, KeyRound, Loader2, Trash2, Upload } from "lucide-react";
import { Percy } from "@/components/percy";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { runUploadPipeline, type Progress } from "@/lib/ai/pipeline";
import { useCreds } from "@/lib/keys";
import { MAX_FILES, validateUpload } from "@/lib/upload-limits";
import { cn } from "@/lib/utils";

type Picked = { file: File; kind: "slides" | "paper" };
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(2)} MB`;

function Picker({ kind, label, help, onAdd }: { kind: Picked["kind"]; label: string; help: string; onAdd: (f: Picked[]) => void }) {
  return (
    <label className="flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-border bg-card p-6 text-center hover:border-primary hover:bg-accent/40">
      <Upload className="size-7 text-primary" />
      <span className="font-semibold">{label}</span>
      <span className="text-sm text-muted-foreground">{help}</span>
      <input
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="sr-only"
        data-testid={`pick-${kind}`}
        onChange={(e) => {
          onAdd([...(e.target.files ?? [])].map((file) => ({ file, kind })));
          e.target.value = "";
        }}
      />
    </label>
  );
}

export function UploadForm() {
  const router = useRouter();
  const creds = useCreds();
  const [name, setName] = useState("");
  const [files, setFiles] = useState<Picked[]>([]);
  const [count, setCount] = useState(9);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  // Count, size and type are checked here; page counts are checked after the PDFs are read, still before any AI call.
  const issues = validateUpload(files.map((f) => ({ name: f.file.name, size: f.file.size, pages: 0, kind: f.kind, type: f.file.type })));

  async function start() {
    if (!creds) return;
    setRunning(true);
    setError(null);
    try {
      const r = await runUploadPipeline(creds, { courseName: name.trim(), files, questionCount: count }, setProgress);
      setFiles([]); // drop the only references to the PDFs
      router.push(`/course/${r.courseId}?new=${r.saved}`);
    } catch (e) {
      setError((e as Error).message);
      setRunning(false);
    }
  }

  if (creds === undefined) return <div className="mt-8 h-64 animate-pulse rounded-3xl bg-muted" />;
  if (!creds) {
    return (
      <div className="mt-8 flex items-center gap-6 rounded-3xl border-2 border-border bg-card p-6">
        <Percy mood="thinking" className="size-20 shrink-0" />
        <div className="flex-1">
          <div className="text-lg font-semibold">Uploading a course needs your own AI key</div>
          <p className="mt-1 text-muted-foreground">
            Reading slides and papers is the expensive part, so it always runs on your key, straight from your browser.
          </p>
        </div>
        <Link href="/key" className={cn(buttonVariants({ size: "lg" }))}>
          <KeyRound /> Add key
        </Link>
      </div>
    );
  }

  if (running) {
    return (
      <div className="mt-8 flex items-center gap-6 rounded-3xl border-2 border-border bg-card p-8" data-testid="pipeline-progress">
        <Percy mood="thinking" className="size-24 shrink-0 motion-safe:animate-bounce" />
        <div className="flex-1">
          <div className="flex items-center gap-2 text-xl font-semibold">
            <Loader2 className="size-5 animate-spin text-primary" /> {progress?.step ?? "Starting"}
          </div>
          {progress?.detail && <p className="mt-1 text-muted-foreground">{progress.detail}</p>}
          {progress?.total ? (
            <>
              <div className="mt-4 h-2.5 rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${((progress.done ?? 0) / progress.total) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {progress.done ?? 0} of {progress.total} questions written and checked. Questions that fail their own tests are thrown away
                and rewritten.
              </p>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="course-name">Course name</Label>
        <Input
          id="course-name"
          placeholder="e.g. CS213 Data Structures"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Picker kind="slides" label="Lecture slides" help="PDFs with selectable text" onAdd={(f) => setFiles((x) => [...x, ...f])} />
        <Picker
          kind="paper"
          label="Past papers"
          help="At least one. More papers, better map."
          onAdd={(f) => setFiles((x) => [...x, ...f])}
        />
      </div>
      {files.length > 0 && (
        <ul className="divide-y-2 divide-border rounded-3xl border-2 border-border bg-card">
          {files.map((f, i) => (
            <li key={`${f.file.name}-${i}`} className="flex items-center gap-3 px-5 py-3">
              <FileText className={cn("size-5", f.kind === "paper" ? "text-tested" : "text-primary")} />
              <span className="flex-1 truncate font-medium">{f.file.name}</span>
              <span className="text-xs text-muted-foreground">{f.kind === "paper" ? "Past paper" : "Slides"}</span>
              <span className="w-20 text-right text-xs text-muted-foreground">{mb(f.file.size)}</span>
              <button
                type="button"
                aria-label={`Remove ${f.file.name}`}
                onClick={() => setFiles((x) => x.filter((_, j) => j !== i))}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-fail"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2">
        <Label>How many questions</Label>
        <div className="flex gap-2">
          {[6, 9, 12].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setCount(n)}
              className={cn(
                "rounded-2xl border-2 px-5 py-2 font-semibold",
                count === n ? "border-primary bg-accent" : "border-border hover:bg-muted",
              )}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Limits: at most {MAX_FILES} PDFs, 2 MB each, under 250 pages in total. Your PDFs are read in this browser and sent only to your AI
        provider. Percy keeps the exam map and the questions, never the files.
      </p>
      {files.length > 0 && issues.length > 0 && (
        <ul className="rounded-2xl bg-fail-soft p-4 text-sm font-medium text-fail" data-testid="upload-issues">
          {issues.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      {error && (
        <div className="rounded-2xl bg-fail-soft p-4 text-sm font-medium text-fail" role="alert">
          {error}
        </div>
      )}
      <Button size="lg" className="self-start" disabled={!name.trim() || issues.length > 0} onClick={start} data-testid="start-upload">
        Build my exam map
      </Button>
    </div>
  );
}
