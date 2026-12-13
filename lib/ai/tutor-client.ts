"use client";
import * as Sentry from "@sentry/nextjs";
import { loadCreds } from "../keys";
import { runJobBrowser } from "./browser";
import type { Job, JobName, Tier, TutorJob, TutorResult } from "./jobs";
import { AiError } from "./json";
import { ExplainOut, FeedbackOut, PatternsOut } from "./schemas";

const SCHEMAS = { feedback: FeedbackOut, explain: ExplainOut, patterns: PatternsOut };

export class NeedsKey extends Error {
  constructor(
    message: string,
    public reason?: string,
  ) {
    super(message);
  }
}

/**
 * One tutoring request. With the user's own key the browser calls the provider directly (the
 * server only supplies the prompt). Without one it goes through Percy's free-tier proxy.
 */
export async function askTutor<J extends TutorJob>(job: J, ids: { questionId?: string; attemptId?: number }): Promise<TutorResult[J]> {
  const creds = loadCreds();
  return Sentry.startSpan(
    {
      name: `invoke_agent ${job}`,
      op: "gen_ai.invoke_agent",
      forceTransaction: true,
      attributes: { "gen_ai.agent.name": job, "gen_ai.pipeline.name": "tutor", "percy.key": creds ? "user" : "percy" },
    },
    async () => {
      if (creds) {
        const ctx = await fetch("/api/ai/context", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ job, ...ids }),
        });
        const c = await ctx.json();
        if (!ctx.ok) throw new AiError(c.error ?? "Couldn't prepare the request.");
        const full: Job<TutorResult[J]> = {
          name: c.name as JobName,
          promptId: c.promptId,
          system: c.system,
          user: c.user,
          tier: c.tier as Tier,
          maxTokens: c.maxTokens,
          schema: SCHEMAS[job] as never,
        };
        const result = await runJobBrowser(creds, full);
        if (job === "patterns")
          await fetch("/api/patterns", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(result) });
        return result;
      }
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ job, ...ids }),
      });
      const data = await res.json();
      window.dispatchEvent(new Event("percy-usage"));
      if (res.status === 402) throw new NeedsKey(data.error, data.reason);
      if (!res.ok) throw new AiError(data.error ?? "AI request failed.");
      return data.result as TutorResult[J];
    },
  );
}
