import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { freeTierStatus } from "@/lib/limits";
import { getSessionCtx } from "@/lib/session";

export const GET = route(async () => {
  const ctx = await getSessionCtx();
  return NextResponse.json({ signedIn: !!ctx.userId, user: ctx.user, freeTier: freeTierStatus(ctx) });
});
