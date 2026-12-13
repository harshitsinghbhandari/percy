// Self-host Monaco so the page loads no third-party scripts (strict CSP; BYOK keys live in this page).
import { cpSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const src = join(process.cwd(), "node_modules", "monaco-editor", "min", "vs");
const dest = join(process.cwd(), "public", "monaco", "vs");
if (existsSync(dest)) rmSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });
console.log("monaco copied to public/monaco/vs");
