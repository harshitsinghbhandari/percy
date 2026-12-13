import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import { courses, topics } from "@/db/schema";
import { HttpError, parseBody, route } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/limits";
import { getSessionCtx } from "@/lib/session";

const Body = z.object({
  name: z.string().min(1).max(80),
  topics: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        summary: z.string().max(2000),
        taughtShare: z.number().min(0).max(1),
        testedShare: z.number().min(0).max(1),
      }),
    )
    .min(1)
    .max(25),
});

/** Saves an uploaded course's exam map. Only the map is stored; the PDFs never reach this server. */
export const POST = route(async (req) => {
  if (!rateLimit(`course:${clientIp(req)}`, 5)) throw new HttpError(429, "Too many uploads. Wait a minute.");
  const body = await parseBody(req, Body);
  const ctx = await getSessionCtx();
  const courseId = randomUUID();
  const topicIds: Record<string, string> = {};
  db.transaction((tx) => {
    tx.insert(courses)
      .values({ id: courseId, name: body.name, owner: ctx.userId ?? ctx.sid })
      .run();
    for (const t of body.topics) {
      const id = randomUUID();
      topicIds[t.name] = id;
      tx.insert(topics)
        .values({ id, courseId, name: t.name, summary: t.summary, taughtShare: t.taughtShare, testedShare: t.testedShare })
        .run();
    }
  });
  return NextResponse.json({ courseId, topicIds });
});
