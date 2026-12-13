import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

// Each provider switches on only when its env vars are set, so the app runs fine without OAuth apps.
const providers: Provider[] = [];
if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) providers.push(GitHub);
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) providers.push(Google);

export const enabledProviders = providers.map((p) => (typeof p === "function" ? p({}).id : p.id));
export const authEnabled = providers.length > 0;

function upsertUser(provider: string, providerAccountId: string, name?: string | null, email?: string | null, image?: string | null) {
  const existing = db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.provider, provider), eq(users.providerAccountId, providerAccountId)))
    .get();
  if (existing) return existing.id;
  const id = randomUUID();
  db.insert(users).values({ id, provider, providerAccountId, name, email, image }).run();
  return id;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  trustHost: true,
  secret: process.env.AUTH_SECRET ?? (process.env.NODE_ENV !== "production" ? "percy-dev-only-secret" : undefined),
  session: { strategy: "jwt" },
  callbacks: {
    jwt({ token, account }) {
      if (account) token.uid = upsertUser(account.provider, account.providerAccountId, token.name, token.email, token.picture);
      return token;
    },
    session({ session, token }) {
      if (token.uid && session.user) session.user.id = token.uid as string;
      return session;
    },
  },
});
