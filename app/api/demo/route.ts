import { NextResponse } from "next/server";
import { DEMO_SESSION_ID } from "@/seed/demo-id";

/** DEMO_MODE=1 only: switches this browser to the seeded demo session (for recording the video). */
export async function GET(req: Request) {
  if (process.env.DEMO_MODE !== "1") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const res = NextResponse.redirect(new URL("/course/cs101", req.url));
  res.cookies.set("percy_sid", DEMO_SESSION_ID, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
