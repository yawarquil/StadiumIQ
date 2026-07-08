// Security guard: assert the client bundle contains no server secret.
// Run after `next build`. Greps every client chunk for the demo AUTH_SECRET
// fallback plus any real AUTH_SECRET / GEMINI_API_KEY values present in the
// environment. Exits non-zero (failing CI) if a secret ever reaches the
// browser bundle.
//
// Usage: node scripts/check-no-secrets.mjs
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const STATIC_DIR = ".next/static";

/** Literal needles that must never appear in a client chunk. */
const forbidden = ["stadiumiq-demo-fallback-secret-not-for-production-2026"];
for (const name of ["GEMINI_API_KEY", "AUTH_SECRET"]) {
  const value = process.env[name];
  if (value && value.length >= 10) forbidden.push(value);
}

/** Recursively collect .js files under a directory. */
function jsFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...jsFiles(full));
    else if (entry.endsWith(".js")) out.push(full);
  }
  return out;
}

let files;
try {
  files = jsFiles(STATIC_DIR);
} catch {
  console.error(`[check-no-secrets] ${STATIC_DIR} not found — run \`next build\` first.`);
  process.exit(2);
}

const leaks = [];
for (const file of files) {
  const contents = readFileSync(file, "utf8");
  for (const needle of forbidden) {
    if (contents.includes(needle)) leaks.push({ file, needle: needle.slice(0, 8) + "…" });
  }
}

if (leaks.length > 0) {
  console.error("[check-no-secrets] SECRET LEAK in client bundle:");
  for (const leak of leaks) console.error(`  ${leak.file} contains ${leak.needle}`);
  process.exit(1);
}

console.log(
  `[check-no-secrets] clean — scanned ${String(files.length)} client chunks, no secrets.`,
);
