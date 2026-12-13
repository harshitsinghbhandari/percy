import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, parseBody, route } from "@/lib/api";
import { RUN_LIMIT_PER_MIN, clientIp, rateLimit } from "@/lib/limits";
import { runCode, statusMessage } from "@/lib/runner";

const Body = z.object({ code: z.string().max(64_000), stdin: z.string().max(64_000).default("") });

/** Run with the student's own stdin. Free, never counts toward the AI quota. */
export const POST = route(async (req) => {
  if (!rateLimit(`run:${clientIp(req)}`, RUN_LIMIT_PER_MIN)) throw new HttpError(429, "Too many runs. Wait a minute and try again.");
  const { code, stdin } = await parseBody(req, Body);
  const r = await runCode("cpp", code, stdin);
  return NextResponse.json({ ...r, message: statusMessage(r) });
});
