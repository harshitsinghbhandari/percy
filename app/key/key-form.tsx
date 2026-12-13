"use client";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { testKey } from "@/lib/ai/browser";
import type { Tier } from "@/lib/ai/jobs";
import { DEFAULT_MODELS, type Provider } from "@/lib/ai/models";
import { clearCreds, isRemembered, saveCreds, useCreds, type Creds } from "@/lib/keys";
import { cn } from "@/lib/utils";

const PROVIDERS: { id: Provider; name: string; hint: string; placeholder: string }[] = [
  { id: "anthropic", name: "Anthropic", hint: "console.anthropic.com", placeholder: "sk-ant-..." },
  { id: "gemini", name: "Gemini", hint: "aistudio.google.com", placeholder: "AIza..." },
  { id: "openrouter", name: "OpenRouter", hint: "openrouter.ai/keys", placeholder: "sk-or-..." },
];
const TIERS: { id: Tier; label: string }[] = [
  { id: "best", label: "Exam map (best model)" },
  { id: "mid", label: "Question writing (mid model)" },
  { id: "cheap", label: "Feedback and explanations (cheap model)" },
];

export function KeyForm() {
  const creds = useCreds();
  if (creds === undefined) return <div className="mt-8 h-96 animate-pulse rounded-3xl bg-muted" />;
  return <Form initial={creds} />;
}

function Form({ initial }: { initial: Creds | null }) {
  const [provider, setProvider] = useState<Provider>(initial?.provider ?? "anthropic");
  const [key, setKey] = useState(initial?.key ?? "");
  const [remember, setRemember] = useState(() => !!initial && isRemembered());
  const [models, setModels] = useState<Partial<Record<Tier, string>>>(initial?.models ?? {});
  const [test, setTest] = useState<{ state: "idle" | "busy" | "ok" | "bad"; msg?: string }>({ state: "idle" });
  const [saved, setSaved] = useState(!!initial);

  async function onTest() {
    setTest({ state: "busy" });
    const r = await testKey({ provider, key: key.trim() });
    setTest(r.ok ? { state: "ok", msg: "This key works." } : { state: "bad", msg: r.error });
  }

  function onSave() {
    saveCreds({ provider, key: key.trim(), models: Object.fromEntries(Object.entries(models).filter(([, v]) => v?.trim())) }, remember);
    setSaved(true);
    toast.success(remember ? "Key saved in this browser." : "Key saved for this tab only.");
  }

  function onClear() {
    clearCreds();
    setKey("");
    setSaved(false);
    setTest({ state: "idle" });
    toast("Key removed from this browser.");
  }

  const p = PROVIDERS.find((x) => x.id === provider)!;
  return (
    <div className="mt-8 flex flex-col gap-6 rounded-3xl border-2 border-border bg-card p-6 shadow-[0_4px_0_0_var(--border)]">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Provider</span>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Provider">
          {PROVIDERS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={provider === x.id}
              onClick={() => {
                setProvider(x.id);
                setTest({ state: "idle" });
              }}
              className={cn(
                "rounded-2xl border-2 px-3 py-3 text-left transition-colors",
                provider === x.id ? "border-primary bg-accent" : "border-border hover:bg-muted",
              )}
            >
              <div className="font-semibold">{x.name}</div>
              <div className="text-xs text-muted-foreground">{x.hint}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="api-key">API key</Label>
        <Input
          id="api-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder={p.placeholder}
          value={key}
          onChange={(e) => setKey(e.target.value)}
          data-testid="api-key"
        />
        {test.state !== "idle" && (
          <div
            className={cn(
              "flex items-center gap-1.5 text-sm",
              test.state === "ok" ? "text-pass" : test.state === "bad" ? "text-fail" : "text-muted-foreground",
            )}
          >
            {test.state === "busy" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : test.state === "ok" ? (
              <CheckCircle2 className="size-4" />
            ) : (
              <XCircle className="size-4" />
            )}
            {test.state === "busy" ? "Checking..." : test.msg}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 rounded-2xl bg-muted p-4">
        <div>
          <Label htmlFor="remember">Remember my key</Label>
          <p className="mt-1 text-sm text-muted-foreground">Off: kept for this tab only. On: stored in this browser until you remove it.</p>
        </div>
        <Switch id="remember" checked={remember} onCheckedChange={setRemember} />
      </div>

      <details className="rounded-2xl border-2 border-border p-4">
        <summary className="cursor-pointer text-sm font-semibold">Models (optional)</summary>
        <div className="mt-3 flex flex-col gap-3">
          {TIERS.map((t) => (
            <div key={t.id} className="flex flex-col gap-1.5">
              <Label htmlFor={`model-${t.id}`}>{t.label}</Label>
              <Input
                id={`model-${t.id}`}
                placeholder={DEFAULT_MODELS[provider][t.id]}
                value={models[t.id] ?? ""}
                onChange={(e) => setModels((m) => ({ ...m, [t.id]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      </details>

      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={onSave} disabled={!key.trim()} data-testid="save-key">
          Save key
        </Button>
        <Button size="lg" variant="outline" onClick={onTest} disabled={!key.trim() || test.state === "busy"}>
          Test key
        </Button>
        {saved && (
          <Button size="lg" variant="ghost" onClick={onClear} className="ml-auto text-fail">
            Remove key
          </Button>
        )}
      </div>
    </div>
  );
}
