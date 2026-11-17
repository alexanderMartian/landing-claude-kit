#!/usr/bin/env node
/**
 * Sync the kit into a clone of landing-starter (card 30).
 *
 * The kit on disk (this repo's `project/`) is the original; landing-starter on GitHub carries a copy of it.
 * This script makes the copy equal to the original: it reports added / changed / removed files and writes them.
 * It never touches the starter's own code (app/, components/, lib/, configs) — only the kit files below.
 *
 * Usage (from anywhere):
 *   node <kit>/tools/sync-starter.mjs <path-to-starter-clone>          show the report and sync
 *   node <kit>/tools/sync-starter.mjs <path-to-starter-clone> --check  report only; exit 1 if out of sync
 *
 * Then, in the starter clone: pnpm lint; pnpm typecheck; git add -A; git commit; git push.
 * No dependencies (Node built-ins only); works on Windows and Linux.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---- What is synced: the single source of truth for "which kit files live in the starter" ----
const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RULES = [
  // single files
  { kind: "file", from: "project/CLAUDE.md", to: "CLAUDE.md" },
  { kind: "file", from: "project/.gitattributes", to: ".gitattributes" },
  // mirrored folders: files missing in the kit are removed from the starter copy
  { kind: "dir", from: "project/dot-claude", to: ".claude", match: () => true },
  { kind: "dir", from: "project/scripts", to: "scripts", match: (f) => f.endsWith(".mjs"), flat: true },
];
// Never written or removed in the starter (local-only files that are not part of the kit).
const PROTECTED = new Set([".claude/settings.local.json"]);

// ---- args ----
const args = process.argv.slice(2);
const check = args.includes("--check");
const targetArg = args.find((a) => !a.startsWith("--"));
if (!targetArg) {
  console.error("Usage: node tools/sync-starter.mjs <path-to-starter-clone> [--check]");
  process.exit(2);
}
const TARGET = path.resolve(targetArg);

function fail(msg) {
  console.error(`✗ ${msg}`);
  process.exit(2);
}
if (!fs.existsSync(path.join(KIT, "project", "dot-claude"))) fail(`kit not found next to this script (${KIT})`);
if (!fs.existsSync(path.join(TARGET, "package.json"))) fail(`no package.json in ${TARGET} — is this a starter clone?`);
{
  // Inside the kit = a relative path that doesn't climb out (on Windows another drive gives an absolute path).
  const r = path.relative(KIT, TARGET);
  if (r === "" || (!r.startsWith("..") && !path.isAbsolute(r))) {
    fail("the target is inside the kit folder — point it to the starter clone");
  }
}
let pkgName = "";
try {
  pkgName = JSON.parse(fs.readFileSync(path.join(TARGET, "package.json"), "utf8")).name ?? "";
} catch {
  /* reported below */
}

// ---- helpers ----
const rel = (p) => p.split(path.sep).join("/");
function walk(dir, flat) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!flat) for (const f of walk(full, false)) out.push(path.join(e.name, f));
    } else if (e.isFile()) out.push(e.name);
  }
  return out;
}
// Same content regardless of CRLF/LF (git stores LF anyway: .gitattributes eol=lf).
const norm = (buf) => buf.toString("binary").replace(/\r\n/g, "\n");
const same = (a, b) => a.equals(b) || norm(a) === norm(b);

// ---- plan ----
const plan = []; // { action: "add" | "change" | "remove", to, from? }
let unchanged = 0;
for (const r of RULES) {
  if (r.kind === "file") {
    const src = path.join(KIT, r.from);
    const dst = path.join(TARGET, r.to);
    if (!fs.existsSync(src)) fail(`kit file missing: ${r.from}`);
    if (!fs.existsSync(dst)) plan.push({ action: "add", from: src, to: r.to });
    else if (!same(fs.readFileSync(src), fs.readFileSync(dst))) plan.push({ action: "change", from: src, to: r.to });
    else unchanged++;
    continue;
  }
  const srcFiles = walk(path.join(KIT, r.from), r.flat).filter(r.match);
  const dstFiles = walk(path.join(TARGET, r.to), r.flat).filter(r.match);
  const srcSet = new Set(srcFiles.map(rel));
  for (const f of srcFiles) {
    const to = `${r.to}/${rel(f)}`;
    if (PROTECTED.has(to)) continue;
    const src = path.join(KIT, r.from, f);
    const dst = path.join(TARGET, r.to, f);
    if (!fs.existsSync(dst)) plan.push({ action: "add", from: src, to });
    else if (!same(fs.readFileSync(src), fs.readFileSync(dst))) plan.push({ action: "change", from: src, to });
    else unchanged++;
  }
  for (const f of dstFiles) {
    const to = `${r.to}/${rel(f)}`;
    if (!srcSet.has(rel(f)) && !PROTECTED.has(to)) plan.push({ action: "remove", to });
  }
}

// ---- report ----
console.log(`Kit:     ${KIT}`);
console.log(`Starter: ${TARGET}${pkgName && pkgName !== "landing-starter" ? `  (package "${pkgName}" — a client project, not the template)` : ""}`);
const mark = { add: "+ added  ", change: "~ changed", remove: "- removed" };
for (const p of plan.sort((a, b) => a.to.localeCompare(b.to))) console.log(`  ${mark[p.action]}  ${p.to}`);
console.log(
  `${plan.length === 0 ? "✓ in sync" : `${plan.length} file(s) differ`} · ${unchanged} unchanged` +
    (check ? " · --check: nothing written" : ""),
);

if (check) process.exit(plan.length === 0 ? 0 : 1);

// ---- apply ----
for (const p of plan) {
  const dst = path.join(TARGET, ...p.to.split("/"));
  if (p.action === "remove") {
    fs.rmSync(dst);
    // drop folders left empty inside the synced area
    let dir = path.dirname(dst);
    while (dir.startsWith(TARGET) && dir !== TARGET && fs.readdirSync(dir).length === 0) {
      fs.rmdirSync(dir);
      dir = path.dirname(dir);
    }
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(p.from, dst);
  }
}
if (plan.length) {
  console.log("✓ synced. Next, in the starter clone: pnpm lint; pnpm typecheck; then commit and push.");
}
