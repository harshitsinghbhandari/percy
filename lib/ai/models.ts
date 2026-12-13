import type { Tier } from "./jobs";

export type Provider = "anthropic" | "gemini" | "openrouter";

// Defaults per provider and tier. Users can override any of these on the key screen.
// ponytail: hardcoded ids; check Gemini and OpenRouter ids on day 1 with a real key.
export const DEFAULT_MODELS: Record<Provider, Record<Tier, string>> = {
  anthropic: { best: "claude-opus-5-5", mid: "claude-sonnet-5-5", cheap: "claude-haiku-5-5" },
  gemini: { best: "gemini-2.5-pro", mid: "gemini-2.5-flash", cheap: "gemini-2.5-flash-lite" },
  openrouter: { best: "anthropic/claude-opus-4.5", mid: "anthropic/claude-sonnet-4.5", cheap: "anthropic/claude-haiku-4.5" },
};

/** Our own key only ever runs these. USD per million tokens (input, output). */
export const OUR_PRICING: Record<string, [number, number]> = {
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-sonnet-5-5": [2, 10],
  "claude-opus-5-5": [4, 20],
};

export const FREE_TIER_MODEL = "claude-haiku-5-5";

export function costUsd(model: string, inputTokens: number, outputTokens: number): number {
  // Unknown model: price it like Opus so the cap errs on the safe side.
  const [i, o] = OUR_PRICING[model] ?? OUR_PRICING["claude-opus-5-5"];
  return (inputTokens * i + outputTokens * o) / 1_000_000;
}
