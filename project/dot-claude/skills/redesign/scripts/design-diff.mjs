#!/usr/bin/env node
// design-diff.mjs — /redesign step 2b: which sections changed in the design since they were built.
// Compares every new section screenshot in .qa/redesign/ (saved there by /redesign from Figma) with the reference the
// section was built from in design/, same layout on both sides:
//   .qa/redesign/<id>.png ↔ design/<id>.png  ·  .qa/redesign/<W>/<id>.png ↔ design/<W>/<id>.png (extra artboard)
//
//   node .claude/skills/redesign/scripts/design-diff.mjs                  every section in .qa/redesign/
//   node .claude/skills/redesign/scripts/design-diff.mjs --section hero   one section, every artboard
//   node .claude/skills/redesign/scripts/design-diff.mjs --route about    an extra page of the site
//
// Pages: without --route the home page is compared (.qa/redesign/ ↔ design/). --route <slug> compares an extra page:
// .qa/redesign/<slug>/ ↔ design/<slug>/ (artboards .qa/redesign/<slug>/<W>/ ↔ design/<slug>/<W>/). A slug is
// lowercase Latin kebab-case, never only digits; privacy, thank-you and api are starter pages. Only digit folders are
// artboards, so a home run never picks up a page folder. On an extra page a section whose design is on the home page
// (shared header / footer: design/<id>.spec.json) is shown as "shared (home)" and not compared — run it without --route.
//
// A pixel is different when any channel (R, G, B, alpha) differs by more than 16 of 255. A section is CHANGED at
// ≥ 0.1% different pixels (a re-export of an untouched Figma frame gives 0%), or when one 40 px strip has ≥ 0.5%
// (a single changed word in a tall section is far below 0.1% of it; scattered noise never fills a strip), or when its
// size changed. Where: up to 3
// y-ranges with the most changes; a diff image next to the new screenshot (<id>-diff.png — changes red over the faded
// new design). Only an old image with no new one → "not exported" (removed, or not saved yet — the skill asks);
// a new one with no old image → NEW, or "old image missing" when the section already has a spec (built, png lost).
// Needs Playwright (already in the project, like section-check); no server. Exit 0 = compared, 2 = setup problem.

import { existsSync, readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, basename } from "node:path";

const CHANNEL = 16; // of 255 — above it a pixel counts as different
const LIMIT = 0.1; // % of different pixels from which a section is CHANGED
const BAND = 40; // px — height of the strips used to say where the changes are
const BAND_LIMIT = 0.5; // % of one strip — a local change (one word, one icon) in a tall section

const args = process.argv.slice(2);
const si = args.indexOf("--section");
const only = si >= 0 ? args[si + 1] : null;
if (si >= 0 && (!only || only.startsWith("--"))) {
  console.log("Usage: --section takes a section id, e.g. --section hero");
  process.exit(2);
}

// ---------- page of the site: home or an extra page (--route <slug>) ----------
const RESERVED_SLUGS = ["privacy", "thank-you", "api"];
const ri = args.indexOf("--route");
const route = ri >= 0 ? args[ri + 1] ?? "" : null;
if (route !== null) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(route) || /^\d+$/.test(route)) {
    console.log(`BAD ROUTE: "${route}" — a page slug is lowercase Latin kebab-case and never only digits (digit folders are artboard widths), e.g. --route about`);
    process.exit(2);
  }
  if (RESERVED_SLUGS.includes(route)) {
    console.log(`BAD ROUTE: "${route}" is a starter page (${RESERVED_SLUGS.join(", ")}) — it has no design`);
    process.exit(2);
  }
}
const NEW = route ? `.qa/redesign/${route}` : ".qa/redesign";
const OLD = route ? `design/${route}` : "design";
if (route && !existsSync(OLD)) {
  console.log(`No ${OLD}/ — the page /${route} has no design yet (figma-import step 1 maps it)`);
  process.exit(2);
}
if (!existsSync(NEW)) {
  console.log(`No ${NEW}/ — save the new screenshots there first (same names and folders as in ${OLD}/)`);
  process.exit(2);
}
// Shared sections of an extra page: their design lives on the home page.
const isShared = (id) => route !== null && existsSync(join("design", `${id}.spec.json`));

// ---------- artboards and sections ----------
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const pngs = (dir) => (isDir(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png") && !f.endsWith("-diff.png")).map((f) => basename(f, ".png")) : []);
const readJson = (p) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; } };
const widthDirs = (root) => (isDir(root) ? readdirSync(root).filter((d) => /^\d+$/.test(d) && isDir(join(root, d))) : []);

const primaryMap = readJson(join(OLD, "page.json"));
const extra = [...new Set([...widthDirs(OLD), ...widthDirs(NEW)])].sort((a, b) => Number(b) - Number(a));
const artboards = [{ sub: "", label: primaryMap?.pageWidth ? String(primaryMap.pageWidth) : "main" }, ...extra.map((w) => ({ sub: w, label: w }))];

const order = (primaryMap?.sections || []).map((s) => s.id);
const all = new Set();
for (const ab of artboards) for (const id of [...pngs(join(OLD, ab.sub)), ...pngs(join(NEW, ab.sub))]) all.add(id);
let ids = [...all].sort((a, b) => {
  const ia = order.indexOf(a), ib = order.indexOf(b);
  return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib) || a.localeCompare(b);
});
if (only) ids = ids.filter((id) => id === only);
if (!ids.length) {
  console.log(only ? `No screenshots of "${only}" in ${OLD}/ or ${NEW}/` : `No screenshots in ${NEW}/`);
  process.exit(2);
}

// ---------- browser (decodes and compares the PNGs in a canvas — no extra deps) ----------
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("Playwright not installed: run `pnpm add -D playwright` and `pnpm exec playwright install chromium`");
  process.exit(2);
}
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();

async function compare(oldB64, newB64) {
  return page.evaluate(
    async ({ oldB64, newB64, CHANNEL, BAND }) => {
      const load = (b64) => new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = "data:image/png;base64," + b64; });
      const [a, b] = await Promise.all([load(oldB64), load(newB64)]);
      const W = Math.min(a.naturalWidth, b.naturalWidth), H = Math.min(a.naturalHeight, b.naturalHeight);
      const pixels = (img) => {
        const c = document.createElement("canvas"); c.width = W; c.height = H;
        const x = c.getContext("2d", { willReadFrequently: true });
        x.drawImage(img, 0, 0); // overlap only: top-left aligned, no scaling
        return x.getImageData(0, 0, W, H).data;
      };
      const A = pixels(a), B = pixels(b);
      const out = document.createElement("canvas"); out.width = W; out.height = H;
      const o = out.getContext("2d");
      const img = o.createImageData(W, H), D = img.data;
      const bands = new Array(Math.ceil(H / BAND)).fill(0);
      let diff = 0, firstY = -1;
      for (let p = 0; p < A.length; p += 4) {
        const d = Math.max(Math.abs(A[p] - B[p]), Math.abs(A[p + 1] - B[p + 1]), Math.abs(A[p + 2] - B[p + 2]), Math.abs(A[p + 3] - B[p + 3]));
        if (d > CHANNEL) {
          diff++;
          const y = Math.floor(p / 4 / W);
          if (firstY < 0) firstY = y;
          bands[Math.floor(y / BAND)]++;
          D[p] = 230; D[p + 1] = 30; D[p + 2] = 30;
        } else {
          const al = B[p + 3] / 255; // faded new design (transparent parts as white)
          const g = ((B[p] * 0.3 + B[p + 1] * 0.59 + B[p + 2] * 0.11) * al + 255 * (1 - al)) * 0.35 + 165;
          D[p] = D[p + 1] = D[p + 2] = g;
        }
        D[p + 3] = 255;
      }
      o.putImageData(img, 0, 0);
      return {
        oldSize: [a.naturalWidth, a.naturalHeight], newSize: [b.naturalWidth, b.naturalHeight],
        diff, total: W * H, firstY, bands, png: diff ? out.toDataURL("image/png").split(",")[1] : null,
      };
    },
    { oldB64, newB64, CHANNEL, BAND }
  );
}

// Strips with changes → joined neighbours → the 3 ranges with the most changed pixels, top to bottom.
function where(bands, height) {
  const ranges = [];
  bands.forEach((n, i) => {
    if (!n) return;
    const last = ranges[ranges.length - 1];
    if (last && last.to === i) { last.to = i + 1; last.n += n; } else ranges.push({ from: i, to: i + 1, n });
  });
  return ranges
    .sort((x, y) => y.n - x.n).slice(0, 3)
    .sort((x, y) => x.from - y.from)
    .map((r) => `y ${r.from * BAND}–${Math.min(height, r.to * BAND)}`)
    .join(", ");
}

// ---------- run ----------
const rows = [], diffImages = [];
const summary = { changed: new Set(), added: new Set(), notExported: [], oldMissing: [], shared: [] };
for (const id of ids) {
  const cells = [];
  if (isShared(id)) {
    rows.push([id, ...artboards.map(() => "shared (home) — compare without --route")]);
    summary.shared.push(id);
    continue;
  }
  for (const ab of artboards) {
    const oldP = join(OLD, ab.sub, `${id}.png`), newP = join(NEW, ab.sub, `${id}.png`);
    const at = ab.sub ? `${id}@${ab.label}` : id;
    const hasOld = existsSync(oldP), hasNew = existsSync(newP);
    if (!hasOld && !hasNew) { cells.push("·"); continue; }
    if (hasOld && !hasNew) { cells.push("—  not exported"); summary.notExported.push(at); continue; }
    if (!hasOld) {
      if (existsSync(join(OLD, ab.sub, `${id}.spec.json`))) { cells.push("old image missing — not compared"); summary.oldMissing.push(at); }
      else { cells.push("NEW"); summary.added.add(id); }
      continue;
    }
    const r = await compare(readFileSync(oldP).toString("base64"), readFileSync(newP).toString("base64"));
    const pct = (r.diff / r.total) * 100;
    const sized = r.oldSize[0] !== r.newSize[0] || r.oldSize[1] !== r.newSize[1];
    const W = Math.min(r.oldSize[0], r.newSize[0]);
    const local = r.bands.some((n) => (n / (W * BAND)) * 100 >= BAND_LIMIT);
    if (!sized && pct < LIMIT && !local) { cells.push(`same (${pct.toFixed(2)}%)`); continue; }
    summary.changed.add(id);
    const loc = r.diff ? where(r.bands, Math.min(r.oldSize[1], r.newSize[1])) : "";
    if (sized) {
      const from = r.firstY >= 0 ? ` · from y ${r.firstY}` : ` · same up to y ${Math.min(r.oldSize[1], r.newSize[1])}`;
      cells.push(`CHANGED size ${r.oldSize.join("×")} → ${r.newSize.join("×")}${from}`);
    } else cells.push(`CHANGED ${pct < 1 ? pct.toFixed(2) : pct.toFixed(1)}%${loc ? ` · ${loc}` : ""}`);
    if (r.png) {
      const p = join(NEW, ab.sub, `${id}-diff.png`);
      writeFileSync(p, Buffer.from(r.png, "base64"));
      diffImages.push(p.replaceAll("\\", "/"));
    }
  }
  rows.push([id, ...cells]);
}
await browser.close();

// ---------- report ----------
const head = ["section", ...artboards.map((a) => a.label)];
const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
const line = (r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(widths[i] + 2))).join("").trimEnd();
console.log(`DESIGN DIFF — ${NEW} vs ${OLD}/ · ${ids.length} section${ids.length === 1 ? "" : "s"} · artboards: ${artboards.map((a) => a.label).join(", ")}`);
console.log(line(head));
for (const r of rows) console.log(line(r));
if (diffImages.length) console.log(`Diff images: ${diffImages.join(", ")}`);
const parts = [
  `Changed: ${summary.changed.size ? [...summary.changed].join(", ") : "none"}`,
  summary.added.size && `new: ${[...summary.added].join(", ")}`,
  summary.notExported.length && `not exported (removed?): ${summary.notExported.join(", ")}`,
  summary.oldMissing.length && `old image missing: ${summary.oldMissing.join(", ")}`,
  summary.shared.length && `shared (home, not compared here): ${summary.shared.join(", ")}`,
].filter(Boolean);
console.log(parts.join(" · "));
process.exit(0);
