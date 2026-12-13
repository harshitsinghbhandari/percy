import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, isNull } from "drizzle-orm";
import { auth, authEnabled } from "@/auth";
import { db } from "@/db";
import { sessions } from "@/db/schema";

export const SID_COOKIE = "percy_sid";
const UUID_RE = /^[0-9a-f-]{36}$/i;

export type SessionCtx = {
  sid: string;
  userId: string | null;
  user: { name?: string | null; image?: string | null } | null;
  /** All session ids whose progress belongs to this person (one when anonymous). */
  sessionIds: string[];
};

/**
 * Anonymous cookie session by default. On sign-in the current anonymous session is linked to the
 * account, which merges its progress: everything is read across all of the user's sessions.
 */
export async function getSessionCtx(): Promise<SessionCtx> {
  const jar = await cookies();
  let sid = jar.get(SID_COOKIE)?.value;
  const setCookie = (id: string) => {
    try {
      jar.set(SID_COOKIE, id, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
      });
    } catch {
      // Server Components can't set cookies; proxy.ts already set one for page requests.
    }
  };
  if (!sid || !UUID_RE.test(sid)) {
    sid = randomUUID();
    setCookie(sid);
  }
  db.insert(sessions).values({ id: sid }).onConflictDoNothing().run();

  let userId: string | null = null;
  let user: SessionCtx["user"] = null;
  if (authEnabled) {
    const s = await auth();
    userId = s?.user?.id ?? null;
    user = s?.user ? { name: s.user.name, image: s.user.image } : null;
  }

  if (userId) {
    // Merge: claim this anonymous session for the account.
    db.update(sessions)
      .set({ userId })
      .where(and(eq(sessions.id, sid), isNull(sessions.userId)))
      .run();
    const row = db.select({ userId: sessions.userId }).from(sessions).where(eq(sessions.id, sid)).get();
    if (row?.userId && row.userId !== userId) {
      // This browser's session belongs to a different account: start a fresh one for this user.
      sid = randomUUID();
      db.insert(sessions).values({ id: sid, userId }).run();
      setCookie(sid);
    }
    const ids = db
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.userId, userId))
      .all()
      .map((r) => r.id);
    return { sid, userId, user, sessionIds: ids };
  }
  return { sid, userId: null, user: null, sessionIds: [sid] };
}

export function ownsCourse(ctx: SessionCtx, owner: string) {
  return owner === "public" || ctx.sessionIds.includes(owner) || (ctx.userId !== null && owner === ctx.userId);
}
