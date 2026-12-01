#!/usr/bin/env node
// The magnifier for the fix loop: when section-check says WHERE the build differs, this says WHAT differs —
// in numbers, by comparing the live build with the reference live, side by side. Generalised from the
// Nudge AI one-off scripts (.qa/compare-shots.mjs, measure-offsets.mjs, measure-cards.mjs).
//
// Usage (modes can be combined; --offsets is the default when no mode is given):
//   node scripts/design-compare.mjs --offsets                    vertical map: every spec text y — spec vs live, with Δ
//   node scripts/design-compare.mjs --measure "Join the waitlist"  one element by its text: box/padding/font, ref vs live
//   node scripts/design-compare.mjs --shots [--section hero]     paired screenshots → .qa/compare/
//   common flags: [--route <slug>] [--ref design/reference.html] [--live http://localhost:3000] [--path /] [--width <n>]
//
// Pages: without --route the home page (/) is compared with design/. --route <slug> takes an extra page: marks from
// design/<slug>/ (its artboards in design/<slug>/<W>/), the reference design/<slug>/reference.html and the live page
// /<slug>. A slug is lowercase Latin kebab-case, never only digits; privacy, thank-you and api are starter pages.
// --ref / --path still override the reference file / the live path. Whole-page shots of an extra page are named
// <slug>-page-<side>-<W>.png so they don't overwrite the home page's.
//
// Marks for --offsets come from design/page.json + design/*.spec.json (written by figma-import or
// spec-from-html) — nothing is hard-coded per project. Default width = page.json pageWidth.
// Several artboards: --width <W> takes the marks of the artboard checked at that width — design/ for the primary
// width, design/<W>/ for an extra artboard. --offsets at a width without an artboard stops (the spec numbers
// belong to one width only); --measure and --shots need no spec and run at any width.
// The reference (line B: the HTML the design was approved as; convention: design/reference.html) is served
// over a one-shot local server. Without a reference file (line A) --measure and --shots run on the live
// page only and say so; --offsets never needs it — the spec IS the reference numbers.
// On line A --measure also prints the Figma side: the text box of the first spec text that starts with the query
// (x / y on the page, w, align) and the Δ to the live element box.
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname, basename, extname, resolve, sep } from "node:path";

// ---------- args ----------
const argv = process.argv.slice(2);
const flag = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? undefined : argv[i + 1];
};
const has = (name) => argv.includes(`--${name}`);
const measures = argv.flatMap((a, i) => (a === "--measure" && argv[i + 1] ? [argv[i + 1]] : []));
const doShots = has("shots");
const doOffsets = has("offsets") || (!doShots && !measures.length);
const onlySection = flag("section");

// ---------- page of the site: home (design/) or an extra page (--route <slug> → design/<slug>/) ----------
const RESERVED_SLUGS = ["privacy", "thank-you", "api"];
const route = has("route") ? flag("route") ?? "" : undefined;
if (route !== undefined) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(route) || /^\d+$/.test(route)) {
    console.log(`BAD ROUTE: "${route}" — a page slug is lowercase Latin kebab-case and never only digits (digit folders in design/ are artboard widths), e.g. --route about`);
    process.exit(2);
  }
  if (RESERVED_SLUGS.includes(route)) {
    console.log(`BAD ROUTE: "${route}" is a starter page (${RESERVED_SLUGS.join(", ")}) — it has no design to compare with`);
    process.exit(2);
  }
}
const DESIGN = route ? join("design", route) : "design";
if (route && !existsSync(DESIGN)) {
  console.log(`NO PAGE DESIGN: ${DESIGN}/ is missing — run step 1 of figma-import / html-import for the page /${route} first`);
  process.exit(2);
}
const refPath = resolve(flag("ref") ?? join(DESIGN, "reference.html"));
const liveBase = flag("live") ?? "http://localhost:3000";
const liveUrl = new URL(flag("path") ?? (route ? `/${route}` : "/"), liveBase).toString();
const hasRef = existsSync(refPath);

// ---------- spec files (primary artboard in design/, extra artboards in design/<W>/) ----------
const readMap = (dir) => {
  try { return JSON.parse(readFileSync(join(dir, "page.json"), "utf8")); } catch { return null; }
};
const primaryMap = existsSync(join(DESIGN, "page.json")) ? readMap(DESIGN) : null;
const primaryWidth = Number(primaryMap?.pageWidth) || 1920;
const width = Number(flag("width")) || primaryWidth;
const extraWidths = existsSync(DESIGN)
  ? readdirSync(DESIGN, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^\d+$/.test(d.name) && existsSync(join(DESIGN, d.name, "page.json")))
      .map((d) => Number(d.name))
      .sort((a, b) => b - a)
  : [];
const specDir = width === primaryWidth ? DESIGN : extraWidths.includes(width) ? join(DESIGN, String(width)) : null;
const pageMap = specDir === DESIGN ? primaryMap : specDir ? readMap(specDir) : null;
const specs = {};
if (specDir)
  for (const f of readdirSync(specDir).filter((f) => f.endsWith(".spec.json"))) {
    try { specs[basename(f, ".spec.json")] = JSON.parse(readFileSync(join(specDir, f), "utf8")); } catch { /* skip broken */ }
  }
if (doOffsets && primaryMap && !specDir) {
  const list = [`${primaryWidth} (${DESIGN}/)`, ...extraWidths.filter((w) => w !== primaryWidth).map((w) => `${w} (${DESIGN}/${w}/)`)];
  console.log(`NO SPEC AT ${width}px: --offsets needs an artboard width — artboards are ${list.join(", ")}`);
  process.exit(2);
}
if (doOffsets && (!pageMap || !Object.keys(specs).length)) {
  console.log(`NO SPEC DATA: --offsets needs ${specDir ?? DESIGN}/page.json and ${specDir ?? DESIGN}/*.spec.json (figma-import or spec-from-html writes them)`);
  process.exit(2);
}

// ---------- live server must be up ----------
try {
  const res = await fetch(liveUrl, { signal: AbortSignal.timeout(5000) });
  if (res.status >= 500) throw new Error();
} catch {
  console.log(`SERVER DOWN: ${liveUrl} is not reachable — run \`pnpm dev\``);
  process.exit(2);
}

// ---------- one-shot server for the reference ----------
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf",
};
let server = null, refUrl = null;
if (hasRef) {
  const root = dirname(refPath);
  server = createServer((req, res) => {
    try {
      const p = resolve(root, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, ""));
      if (!p.startsWith(root + sep) && p !== root) { res.writeHead(403).end(); return; }
      const body = readFileSync(p);
      res.writeHead(200, { "content-type": MIME[extname(p).toLowerCase()] ?? "application/octet-stream" }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  refUrl = `http://127.0.0.1:${server.address().port}/${encodeURIComponent(basename(refPath))}`;
}

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("Playwright not installed: run `pnpm add -D playwright` and `pnpm exec playwright install chromium`");
  process.exit(2);
}
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

async function open(url) {
  const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
  await page.addStyleTag({ content: `*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }` });
  await page.evaluate(() => document.fonts.ready);
  // Scroll through so reveal-on-scroll fires and lazy images load, then back to top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    const imgs = [...document.images];
    await Promise.race([
      Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))),
      new Promise((r) => setTimeout(r, 5000)),
    ]);
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(250);
  return page;
}

const sides = [["live", liveUrl]];
if (hasRef) sides.unshift(["ref", refUrl]);
const pages = {};
for (const [name, url] of sides) pages[name] = await open(url);
if (!hasRef && (doShots || measures.length))
  console.log(`NOTE: no reference at ${refPath} — ref side skipped, live only (line A: compare against spec/Figma numbers)`);

// ---------- --offsets: spec texts vs live page ----------
if (doOffsets) {
  const sections = (pageMap.sections ?? []).filter((s) => !onlySection || s.id === onlySection);
  const rows = []; // { mark, specY, type }
  for (const s of sections) {
    rows.push({ mark: `#${s.id}`, specY: s.y, section: s.id, isSection: true });
    for (const t of (specs[s.id]?.texts ?? []).slice(0, 8))
      rows.push({ mark: t.text.slice(0, 32), specY: s.y + t.y, relY: t.y, section: s.id, text: t.text, x: t.x, w: t.w, align: t.align });
  }
  const live = await pages.live.evaluate((rows) => {
    const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim();
    const leavesIn = (root) => [...root.querySelectorAll("*")].filter((e) => {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    // Same "top of the first line box" formula as section-check / spec-from-html, so Δ is honest
    // for texts inside padded elements (buttons, links).
    const textTop = (el) => {
      const s = getComputedStyle(el);
      if (/trim/.test(s.textBoxTrim || "") && !/none/.test(s.textBoxTrim || "")) {
        return el.getBoundingClientRect().top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop);
      }
      const range = document.createRange();
      range.selectNodeContents(el);
      const first = range.getClientRects()[0] || range.getBoundingClientRect();
      const lh = parseFloat(s.lineHeight);
      return Number.isFinite(lh) ? first.top - (lh - first.height) / 2 : first.top;
    };
    return rows.map((row) => {
      const section = document.getElementById(row.section);
      if (row.isSection) return section ? Math.round(section.getBoundingClientRect().top + scrollY) : null;
      if (!section) return null;
      // Only inside the text's own section (a menu item with the same words is not this text); among
      // several matches the one nearest to its design y within the section.
      const want = norm(row.text).slice(0, 24);
      const sTop = section.getBoundingClientRect().top;
      const hits = leavesIn(section).filter((e) => norm(e.textContent).startsWith(want));
      if (!hits.length) return null;
      const tops = hits.map(textTop);
      const best = tops.reduce((b, t) => (Math.abs(t - sTop - row.relY) < Math.abs(b - sTop - row.relY) ? t : b));
      return Math.round(best + scrollY);
    });
  }, rows);
  console.log(`OFFSETS @ ${width}px — ${specDir}/ vs ${liveUrl}`);
  let issues = 0;
  rows.forEach((row, i) => {
    const l = live[i];
    const d = l == null ? null : l - row.specY;
    const mark = (row.isSection ? row.mark : "  " + JSON.stringify(row.mark)).padEnd(38);
    if (l == null) { console.log(`${mark} spec ${String(row.specY).padStart(5)}  live     ? — not found`); issues++; }
    else console.log(`${mark} spec ${String(row.specY).padStart(5)}  live ${String(l).padStart(5)}  Δ ${d > 0 ? "+" : ""}${d}${Math.abs(d) > 3 ? "  <<" : ""}`);
    if (l != null && Math.abs(d) > 3) issues++;
  });
  console.log(issues ? `OFFSETS: ${issues} mark(s) off by > 3px (<<)` : "OFFSETS: all marks within 3px");
}

// ---------- --measure: one element by its text, ref vs live ----------
const measureIn = (page, query) =>
  page.evaluate((query) => {
    const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim();
    const el = [...document.querySelectorAll("body *")].find(
      (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && norm(e.textContent).startsWith(norm(query))
    );
    if (!el) return null;
    const box = (e) => {
      const cs = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return {
        x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height),
        font: `${cs.fontSize}/${cs.lineHeight} ${cs.fontWeight}`, pad: cs.padding, margin: cs.margin,
        gap: cs.gap, radius: cs.borderTopLeftRadius, color: cs.color, bg: cs.backgroundColor,
      };
    };
    // the bordered/rounded ancestor is usually "the card" the element sits in
    let card = null;
    for (let p = el.parentElement, i = 0; p && p !== document.body && i < 8; p = p.parentElement, i++) {
      const cs = getComputedStyle(p);
      if ((parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderTopLeftRadius) > 0) && p.getBoundingClientRect().width > 120) { card = p; break; }
    }
    const label = (e) => e.tagName.toLowerCase() + (e.dataset?.spec ? `[${e.dataset.spec}]` : e.id ? `#${e.id}` : "");
    return { el: { tag: label(el), ...box(el) }, parent: { tag: label(el.parentElement), ...box(el.parentElement) }, card: card ? { tag: label(card), ...box(card) } : null };
  }, query);

for (const q of measures) {
  console.log(`\nMEASURE ${JSON.stringify(q)} @ ${width}px`);
  const got = {};
  for (const name of Object.keys(pages)) got[name] = await measureIn(pages[name], q);
  const names = Object.keys(got);
  if (names.every((n) => !got[n])) { console.log("  not found on any side"); continue; }
  for (const part of ["el", "parent", "card"]) {
    const vals = names.map((n) => [n, got[n]?.[part] ?? null]);
    if (vals.every(([, v]) => !v)) continue;
    const same = vals.length === 2 && JSON.stringify(vals[0][1]) === JSON.stringify(vals[1][1]);
    console.log(`  ${same ? "=" : "≠"} ${part}`);
    for (const [n, v] of vals) console.log(`     ${n.padEnd(4)}: ${v ? JSON.stringify(v) : "not found"}`);
  }
  // Line A has no reference page: the Figma side is the spec's text map (text box x / y / w of that artboard).
  if (!hasRef) {
    const nq = String(q).toLowerCase().replace(/\s+/g, " ").trim();
    const hit = Object.entries(specs).flatMap(([sid, sp]) =>
      (sp?.texts ?? []).filter((t) => { const nt = String(t.text).toLowerCase().replace(/\s+/g, " ").trim(); return nt.startsWith(nq) || nq.startsWith(nt); }).map((t) => ({ sid, sp, t }))
    )[0];
    const sec = hit && (pageMap?.sections ?? []).find((s) => s.id === hit.sid);
    if (!hit) console.log(`  figma: no spec text starts with ${JSON.stringify(q)} at ${width}px (texts of ${specDir ?? "no artboard"}/*.spec.json)`);
    else {
      const fx = Number(hit.sp.frame?.x) || 0, fy = Number(hit.sp.frame?.y) || 0;
      const r1 = (n) => Math.round(n * 10) / 10;
      const fig = { x: r1(hit.t.x + fx), y: sec ? r1(Number(sec.y) + hit.t.y + fy) : null, w: hit.t.w ? r1(hit.t.w) : null, align: hit.t.align ?? "LEFT" };
      console.log(`  figma: ${hit.sid} text box ${JSON.stringify(fig)} (${specDir}/${hit.sid}.spec.json)`);
      const el = got.live?.el;
      if (el && fig.y !== null)
        console.log(`     Δ live el − figma text box: x ${Math.round(el.x - fig.x)} y ${Math.round(el.y - fig.y)} w ${fig.w ? Math.round(el.w - fig.w) : "—"} (el = element box — padding, line height or a block-level width change it; section-check's text map and ink lines measure the text itself)`);
    }
  }
}

// ---------- --shots: paired screenshots ----------
if (doShots) {
  mkdirSync(join(".qa", "compare"), { recursive: true });
  for (const name of Object.keys(pages)) {
    const page = pages[name];
    if (onlySection) {
      const found = await page.evaluate((id) => !!document.getElementById(id), onlySection);
      if (!found) { console.log(`SHOT ${name}: #${onlySection} not found`); continue; }
      const path = join(".qa", "compare", `${onlySection}-${name}-${width}.png`);
      await page.locator(`[id=${JSON.stringify(onlySection)}]`).screenshot({ path });
      console.log(`SHOT ${name}: ${path}`);
    } else {
      const path = join(".qa", "compare", `${route ? `${route}-` : ""}page-${name}-${width}.png`);
      await page.screenshot({ path, fullPage: true });
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      console.log(`SHOT ${name}: ${path} (height ${h})`);
    }
  }
}

await browser.close();
server?.close();
