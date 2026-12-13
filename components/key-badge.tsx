"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { KeyRound, Sparkles } from "lucide-react";
import { loadCreds } from "@/lib/keys";

type Me = { freeTier: { available: boolean; used: number; limit: number; reason?: string } };

/** Shows where AI help comes from: the user's own key, or how many free questions are left. */
export function KeyBadge() {
  const [provider, setProvider] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    const sync = () => setProvider(loadCreds()?.provider ?? null);
    sync();
    window.addEventListener("percy-creds", sync);
    const refresh = () =>
      fetch("/api/me")
        .then((r) => r.json())
        .then(setMe)
        .catch(() => {});
    refresh();
    window.addEventListener("percy-usage", refresh);
    return () => {
      window.removeEventListener("percy-creds", sync);
      window.removeEventListener("percy-usage", refresh);
    };
  }, []);
  const label = provider
    ? `Your ${provider === "openrouter" ? "OpenRouter" : provider === "gemini" ? "Gemini" : "Anthropic"} key`
    : me?.freeTier.reason === "no_key" || me?.freeTier.reason === "daily_cap"
      ? "Add a key for AI"
      : me
        ? `${Math.max(0, me.freeTier.limit - me.freeTier.used)} free AI left`
        : "AI help";
  return (
    <Link
      href="/key"
      className="inline-flex h-9 items-center gap-2 rounded-full border-2 border-border bg-card px-3.5 text-sm font-medium hover:bg-muted"
      data-testid="key-badge"
    >
      {provider ? <KeyRound className="size-4 text-primary" /> : <Sparkles className="size-4 text-tested" />}
      {label}
    </Link>
  );
}
