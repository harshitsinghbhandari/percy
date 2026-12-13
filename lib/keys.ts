"use client";
// Bring-your-own-key storage. The key lives only in this browser and is sent only to the provider.
import { useMemo, useSyncExternalStore } from "react";
import { DEFAULT_MODELS, type Provider } from "./ai/models";
import type { Tier } from "./ai/jobs";

export type Creds = { provider: Provider; key: string; models?: Partial<Record<Tier, string>> };

const STORAGE_KEY = "percy.byok";

export function loadCreds(): Creds | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(STORAGE_KEY);
  try {
    return raw ? (JSON.parse(raw) as Creds) : null;
  } catch {
    return null;
  }
}

/** remember=false keeps it for this tab only (sessionStorage); true stores it in localStorage. */
export function saveCreds(c: Creds, remember: boolean) {
  clearCreds();
  (remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, JSON.stringify(c));
  window.dispatchEvent(new Event("percy-creds"));
}

export function clearCreds() {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event("percy-creds"));
}

export function isRemembered() {
  return typeof window !== "undefined" && localStorage.getItem(STORAGE_KEY) !== null;
}

export function modelFor(c: Creds, tier: Tier) {
  return c.models?.[tier] || DEFAULT_MODELS[c.provider][tier];
}

// React binding: reads the saved key without effects, and re-renders when it changes.

function subscribe(cb: () => void) {
  window.addEventListener("percy-creds", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("percy-creds", cb);
    window.removeEventListener("storage", cb);
  };
}
const rawSnapshot = () => sessionStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(STORAGE_KEY);

/** undefined while server rendering, null when no key is saved. */
export function useCreds(): Creds | null | undefined {
  const raw = useSyncExternalStore(subscribe, rawSnapshot, () => undefined);
  return useMemo(() => {
    if (raw === undefined) return undefined;
    try {
      return raw ? (JSON.parse(raw) as Creds) : null;
    } catch {
      return null;
    }
  }, [raw]);
}
