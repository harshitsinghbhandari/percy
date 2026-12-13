"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MistakeSummary } from "@/db/schema";
import { NeedsKey, askTutor } from "@/lib/ai/tutor-client";

export function PatternsPanel({ initial, failedCount }: { initial: MistakeSummary | null; failedCount: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(initial);

  async function analyse() {
    setBusy(true);
    try {
      setData(await askTutor("patterns", {}));
      router.refresh();
    } catch (e) {
      if (e instanceof NeedsKey) router.push(`/key?reason=${e.reason ?? ""}`);
      else toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl border-2 border-border bg-card p-6 shadow-[0_4px_0_0_var(--border)]">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Your mistake patterns</h2>
        <Button variant="outline" onClick={analyse} disabled={busy || failedCount === 0} data-testid="analyse">
          {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} {data ? "Look again" : "Find my patterns"}
        </Button>
      </div>
      {failedCount === 0 && !data && (
        <p className="mt-3 text-muted-foreground">No failed attempts yet. Percy looks for repeated mistakes once you have a few.</p>
      )}
      {failedCount > 0 && !data && (
        <p className="mt-3 text-muted-foreground">Percy reads your recent failed attempts and finds the mistakes you keep making.</p>
      )}
      {data && (
        <div className="mt-4 grid gap-3">
          {data.patterns.map((p) => (
            <div key={p.title} className="rounded-2xl bg-muted p-4">
              <div className="font-semibold">{p.title}</div>
              <div className="mt-1 text-sm text-muted-foreground">{p.detail}</div>
              {p.topic && <div className="mt-2 text-xs font-semibold text-primary">{p.topic}</div>}
            </div>
          ))}
          <div className="rounded-2xl bg-tested-soft p-4 text-sm">
            <span className="font-semibold">Tip for your next question: </span>
            {data.tip}
          </div>
        </div>
      )}
    </div>
  );
}
