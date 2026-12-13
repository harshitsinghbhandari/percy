import Anthropic from "@anthropic-ai/sdk";
import * as Sentry from "@sentry/nextjs";
import { logUsage } from "../limits";
import type { Job } from "./jobs";
import { AiError, callValidated } from "./json";
import { DEFAULT_MODELS, FREE_TIER_MODEL, costUsd } from "./models";

let client: Anthropic | undefined;

/**
 * Runs a job on OUR Anthropic key. Every call's cost goes into ai_usage for the daily cap.
 * Live traffic only ever uses the free-tier model; scripts (bank generation) may pass a tier model.
 */
export async function runJobServer<T>(
  job: Job<T>,
  meta: { sessionId: string | null; questionId: string | null },
  /** offline: logged under an "offline-" day so bank generation doesn't eat the live daily cap. */
  opts: { model?: string; offline?: boolean } = {},
): Promise<T> {
  client ??= new Anthropic();
  const model = opts.model ?? FREE_TIER_MODEL;
  return callValidated(async (note) => {
    return Sentry.startSpan(
      {
        name: `chat ${model}`,
        op: "gen_ai.chat",
        attributes: {
          "gen_ai.operation.name": "chat",
          "gen_ai.provider.name": "anthropic",
          "gen_ai.request.model": model,
          "gen_ai.request.max_tokens": job.maxTokens,
          "percy.job": job.name,
          "percy.prompt": job.promptId,
          "percy.key": "percy",
        },
      },
      async (span) => {
        try {
          const msg = await client!.messages.create({
            model,
            max_tokens: job.maxTokens,
            system: job.system,
            messages: [{ role: "user", content: note ? `${job.user}\n\n${note}` : job.user }],
            ...(job.tier === "cheap" ? { output_config: { effort: "low" as const } } : {}),
          });
          const { input_tokens, output_tokens } = msg.usage;
          logUsage({
            ...meta,
            offline: opts.offline,
            job: job.name,
            model,
            inputTokens: input_tokens,
            outputTokens: output_tokens,
            costUsd: costUsd(model, input_tokens, output_tokens),
          });
          span.setAttributes({
            "gen_ai.response.model": msg.model,
            "gen_ai.usage.input_tokens": input_tokens,
            "gen_ai.usage.output_tokens": output_tokens,
            "gen_ai.usage.total_tokens": input_tokens + output_tokens,
            "percy.outcome": msg.stop_reason === "refusal" ? "refusal" : "ok",
          });
          if (msg.stop_reason === "refusal") throw new AiError("The model declined this request.");
          return msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
        } catch (e) {
          span.setAttribute("percy.outcome", "error");
          span.setStatus({ code: 2, message: "error" });
          if (e instanceof Anthropic.RateLimitError)
            throw new AiError("Percy's free tier is busy right now. Try again in a minute, or add your own key.");
          if (e instanceof Anthropic.APIError) throw new AiError(`AI provider error (${e.status ?? "network"}). Please try again.`);
          throw e;
        }
      },
    );
  }, job.schema);
}

export const modelForTier = (tier: Job<unknown>["tier"]) => DEFAULT_MODELS.anthropic[tier];
