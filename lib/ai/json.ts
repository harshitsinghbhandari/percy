import type { z } from "zod";

export class AiError extends Error {}

/** Pulls the JSON object out of a model reply (handles ```json fences and chatter around it). */
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new AiError("The AI reply had no JSON object in it.");
  return JSON.parse(body.slice(start, end + 1));
}

export type RawCall = (extraUserNote?: string) => Promise<string>;

/** Validates with zod; on failure retries once with the error, then fails with a clear message. */
export async function callValidated<T>(call: RawCall, schema: z.ZodType<T>): Promise<T> {
  let note: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await call(note);
    try {
      const parsed = schema.safeParse(extractJson(text));
      if (parsed.success) return parsed.data;
      note = `Your previous reply did not match the required JSON schema: ${parsed.error.issues
        .slice(0, 5)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}. Reply again with JSON only.`;
    } catch (e) {
      note = `Your previous reply was not valid JSON (${(e as Error).message}). Reply again with JSON only.`;
    }
  }
  throw new AiError("The AI returned an answer in the wrong format twice. Please try again.");
}
