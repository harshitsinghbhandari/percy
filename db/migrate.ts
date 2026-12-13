// Runs pending migrations. Used on deploy and by `pnpm db:migrate`.
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db } from "./index";

migrate(db, { migrationsFolder: process.env.MIGRATIONS_DIR ?? "./db/migrations" });
console.log("migrations applied");
