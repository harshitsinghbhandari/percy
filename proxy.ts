import { NextResponse, type NextRequest } from "next/server";

const SID_COOKIE = "percy_sid";

/**
 * 1. Strict CSP with a per-request nonce: no third-party scripts can run on a page that holds a
 *    user's API key. The only outside hosts we talk to are the three AI providers.
 * 2. Gives every visitor an anonymous session cookie.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://avatars.githubusercontent.com https://lh3.googleusercontent.com",
    "font-src 'self' data:",
    "connect-src 'self' https://api.anthropic.com https://generativelanguage.googleapis.com https://openrouter.ai",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://github.com https://accounts.google.com",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);

  let newSid: string | undefined;
  if (!request.cookies.get(SID_COOKIE)) {
    newSid = crypto.randomUUID();
    // Make the new cookie visible to this same request's server code.
    headers.set("cookie", [request.headers.get("cookie"), `${SID_COOKIE}=${newSid}`].filter(Boolean).join("; "));
  }

  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (newSid) {
    res.cookies.set(SID_COOKIE, newSid, { httpOnly: true, sameSite: "lax", secure: !dev, maxAge: 60 * 60 * 24 * 365, path: "/" });
  }
  return res;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|monaco/|favicon.ico|monitoring).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
