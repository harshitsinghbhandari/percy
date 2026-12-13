import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { PatternsOut } from "@/lib/ai/schemas";
import { parseBody, route } from "@/lib/api";
import { getSessionCtx } from "@/lib/session";

/** Saves mistake patterns computed in the browser with the user's own key. */
export const POST = route(async (req) => {
  const body = await parseBody(req, PatternsOut);
  const ctx = await getSessionCtx();
  db.update(sessions).set({ mistakeSummary: body }).where(eq(sessions.id, ctx.sid)).run();
  return NextResponse.json({ ok: true });
});
