import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as schema from "./schema";

const url = process.env.DATABASE_URL ?? "./data/percy.db";
mkdirSync(dirname(url), { recursive: true });

// Reuse one connection across hot reloads in dev.
const g = globalThis as unknown as { __percyDb?: Database.Database };
const sqlite = g.__percyDb ?? new Database(url);
if (!g.__percyDb) {
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  g.__percyDb = sqlite;
}

export const db = drizzle(sqlite, { schema });
export { sqlite, schema };
