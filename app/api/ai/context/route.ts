import { NextResponse } from "next/server";
import { z } from "zod";
import { buildTutorJob } from "@/lib/ai/context";
import { parseBody, route } from "@/lib/api";
import { getSessionCtx } from "@/lib/session";

const Body = z.object({
  job: z.enum(["feedback", "explain", "patterns"]),
  questionId: z.string().optional(),
  attemptId: z.number().int().optional(),
});

/** For bring-your-own-key: returns the prompt so the browser can call the provider directly. */
export const POST = route(async (req) => {
  const body = await parseBody(req, Body);
  const { job } = buildTutorJob(await getSessionCtx(), body.job, body);
  return NextResponse.json({
    name: job.name,
    promptId: job.promptId,
    system: job.system,
    user: job.user,
    tier: job.tier,
    maxTokens: job.maxTokens,
  });
});
