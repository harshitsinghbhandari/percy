"use client";
import * as Sentry from "@sentry/nextjs";
import { modelFor, type Creds } from "../keys";
import type { Job } from "./jobs";
import { AiError, callValidated } from "./json";

type RawResult = { text: string; inputTokens: number; outputTokens: number };

async function fail(res: Response, provider: string): Promise<never> {
  let detail = "";
  try {
    const j = await res.json();
    detail = j?.error?.message ?? j?.error ?? "";
  } catch {}
  if (res.status === 401 || res.status === 403)
    throw new AiError(`${provider} rejected the key (HTTP ${res.status}). Check it on the key screen.`);
  if (res.status === 429) throw new AiError(`${provider} rate limit or quota hit. Wait a bit or check your billing.`);
  throw new AiError(`${provider} error HTTP ${res.status}${detail ? `: ${String(detail).slice(0, 200)}` : ""}`);
}

async function callAnthropic(c: Creds, model: string, system: string, user: string, maxTokens: number, cheap: boolean): Promise<RawResult> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": c.key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
      ...(cheap ? { output_config: { effort: "low" } } : {}),
    }),
  });
  if (!res.ok) await fail(res, "Anthropic");
  const j = await res.json();
  if (j.stop_reason === "refusal") throw new AiError("The model declined this request.");
  const text = (j.content ?? [])
    .filter((b: { type: string }) => b.type === "text")
    .map((b: { text: string }) => b.text)
    .join("");
  return { text, inputTokens: j.usage?.input_tokens ?? 0, outputTokens: j.usage?.output_tokens ?? 0 };
}

async function callGemini(c: Creds, model: string, system: string, user: string, maxTokens: number): Promise<RawResult> {
  // Key in a header, never in the URL, so it can't end up in logs or breadcrumbs.
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": c.key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: maxTokens },
    }),
  });
  if (!res.ok) await fail(res, "Gemini");
  const j = await res.json();
  const parts: { text?: string; thought?: boolean }[] = j.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((p) => !p.thought && p.text)
    .map((p) => p.text)
    .join("");
  if (!text) throw new AiError(`Gemini returned no text (finish reason: ${j.candidates?.[0]?.finishReason ?? "unknown"}).`);
  return { text, inputTokens: j.usageMetadata?.promptTokenCount ?? 0, outputTokens: j.usageMetadata?.candidatesTokenCount ?? 0 };
}

async function callOpenRouter(c: Creds, model: string, system: string, user: string, maxTokens: number): Promise<RawResult> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${c.key}`, "X-Title": "Percy" },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) await fail(res, "OpenRouter");
  const j = await res.json();
  const text = j.choices?.[0]?.message?.content ?? "";
  return { text, inputTokens: j.usage?.prompt_tokens ?? 0, outputTokens: j.usage?.completion_tokens ?? 0 };
}

function rawCall(c: Creds, model: string, system: string, user: string, maxTokens: number, cheap: boolean) {
  if (c.provider === "anthropic") return callAnthropic(c, model, system, user, maxTokens, cheap);
  if (c.provider === "gemini") return callGemini(c, model, system, user, maxTokens);
  return callOpenRouter(c, model, system, user, maxTokens);
}

/** One validated AI job on the user's own key. Each model call is a gen_ai.chat span. */
export async function runJobBrowser<T>(c: Creds, job: Job<T>): Promise<T> {
  const model = modelFor(c, job.tier);
  return callValidated(async (note) => {
    return Sentry.startSpan(
      {
        name: `chat ${model}`,
        op: "gen_ai.chat",
        attributes: {
          "gen_ai.operation.name": "chat",
          "gen_ai.provider.name": c.provider,
          "gen_ai.request.model": model,
          "gen_ai.request.max_tokens": job.maxTokens,
          "percy.job": job.name,
          "percy.prompt": job.promptId,
          "percy.key": "user",
        },
      },
      async (span) => {
        try {
          const r = await rawCall(c, model, job.system, note ? `${job.user}\n\n${note}` : job.user, job.maxTokens, job.tier === "cheap");
          span.setAttributes({
            "gen_ai.usage.input_tokens": r.inputTokens,
            "gen_ai.usage.output_tokens": r.outputTokens,
            "gen_ai.usage.total_tokens": r.inputTokens + r.outputTokens,
            "percy.outcome": "ok",
          });
          return r.text;
        } catch (e) {
          span.setAttribute("percy.outcome", "error");
          span.setStatus({ code: 2, message: "error" });
          throw e;
        }
      },
    );
  }, job.schema);
}

/** A free call that proves the key works: lists models (or key info on OpenRouter). */
export async function testKey(c: Creds): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res =
      c.provider === "anthropic"
        ? await fetch("https://api.anthropic.com/v1/models?limit=1", {
            headers: { "x-api-key": c.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
          })
        : c.provider === "gemini"
          ? await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", { headers: { "x-goog-api-key": c.key } })
          : await fetch("https://openrouter.ai/api/v1/key", { headers: { authorization: `Bearer ${c.key}` } });
    if (res.ok) return { ok: true };
    return { ok: false, error: res.status === 401 || res.status === 403 ? "The provider rejected this key." : `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: `Couldn't reach the provider (${(e as Error).message}).` };
  }
}
