#!/usr/bin/env node
// Line B (claude-design): builds the design/ reference files from a reference HTML page.
// Opens the reference in Playwright at the design width(s), measures it, and writes the same files
// figma-import steps 1–3 pull from Figma — in the exact format scripts/section-check.mjs reads:
//   design/page.json        { pageWidth, sections: [{ id, y, height, gapBefore, overlay? }] }
//   design/<id>.spec.json   { section, frame: { width, height }, elements: { key: {…} }, texts: […] }
//   design/<id>.png         screenshot of the section (gitignored, used for the pixel diff)
//
// Usage:
//   node scripts/spec-from-html.mjs <reference.html> --probe [--width 1440]
//   node scripts/spec-from-html.mjs <reference.html> [--width 1920 | --widths 1440,768,375] [--section <id>] [--force | --keep-copy]
//
// --probe writes nothing. It lists the reference's width @media boundaries (min-width / max-width, also the
// `width >= …` range syntax; em/rem × 16), splits the widths into ranges, proposes one width per range (a standard
// width inside the range, else its middle; the top range gets --width), and checks at each proposed width that the
// page is adaptive: no horizontal scroll and no section wider than the window. Claude shows the result to the user
// and asks which widths to measure. Container queries and height queries are not considered.
//
// --widths measures the same reference at several widths (artboards). The widest is the primary artboard → design/;
// every other width → design/<W>/ with the same file names and format (section-check reads both). The page is
// reloaded at every width so @media rules and the reference's own scripts settle cleanly. If design/page.json
// already exists, the widest width must equal its pageWidth — the primary artboard is never replaced by accident
// (to start over with another design width, delete design/*.json first).
//
// Pages: the files are written next to the reference. design/reference.html is the home page (→ design/, as above);
// design/<slug>/reference.html is the extra page /<slug> (→ design/<slug>/, its widths in design/<slug>/<W>/; the
// primary-width, copyUpdated and stale-folder rules apply inside that folder). A slug is lowercase Latin kebab-case,
// never only digits; privacy, thank-you and api are starter pages. On an extra page a section that already has a spec
// on the home page (shared header / footer) stays in page.json but gets no spec or image there. Measure the home page
// first. Section ids are unique across the site — an id with a spec on another extra page is a warning.
//
// Sections = elements matching `section[id], header[id], footer[id]`, in DOM order. Elements measured
// inside a section = everything with [data-spec] + the section itself (its key = its id, like figma-import).
// An element hidden at a width (display: none, zero size, invisible) is left out of that width's spec — the report
// lists it; a section hidden at a width gets no spec there and is left out of that width's page.json.
// All texts become the spec's text map, measured with the same first-line-top formula section-check uses.
//
// A primary spec with top-level "copyUpdated": true (set by /client-copy after rewriting the section's texts) is
// NOT overwritten without --force, and neither are that section's specs at the other widths — the mark covers
// every artboard (section-check reads it from the primary spec only). --force writes clean specs and DROPS the mark;
// --keep-copy writes new specs and KEEPS the mark in the primary spec (a /redesign re-pull that keeps the copy
// rewritten by /client-copy: new geometry, the rewritten copy stays). The report says which.
//
// The reference is served over a one-shot local HTTP server on 127.0.0.1 (file:// blocks module scripts,
// so a reference that uses them would render wrong). The server dies when the script exits.
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname, basename, extname, resolve, relative, sep } from "node:path";

// ---------- args ----------
const argv = process.argv.slice(2);
const flag = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? undefined : argv[i + 1];
};
const VALUE_FLAGS = ["width", "widths", "section"];
const force = argv.includes("--force");
const keepCopy = argv.includes("--keep-copy");
const probe = argv.includes("--probe");
const htmlArg = argv.find((a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(argv[i - 1]?.slice(2)));
const USAGE = [
  "Usage: node scripts/spec-from-html.mjs <reference.html> --probe [--width 1440]",
  "       node scripts/spec-from-html.mjs <reference.html> [--width 1920 | --widths 1440,768,375] [--section <id>] [--force | --keep-copy]",
  "       <reference.html>: design/reference.html (home page → design/) or design/<slug>/reference.html (extra page → design/<slug>/)",
].join("\n");
if (!htmlArg) {
  console.log(USAGE);
  process.exit(2);
}
if (force && keepCopy) {
  console.log("Use either --force (drop the copyUpdated mark) or --keep-copy (keep it), not both.");
  process.exit(2);
}
const htmlPath = resolve(htmlArg);
if (!existsSync(htmlPath)) {
  console.log(`NOT FOUND: ${htmlArg}`);
  process.exit(2);
}
const width = Number(flag("width")) || 1920;
// Widest first: it is the primary artboard (design/).
const widths = flag("widths")
  ? [...new Set(flag("widths").split(",").map(Number))].filter((w) => Number.isFinite(w) && w > 0).sort((a, b) => b - a)
  : [width];
if (!widths.length) {
  console.log(`BAD --widths: "${flag("widths")}"\n${USAGE}`);
  process.exit(2);
}
const primaryWidth = widths[0];
const onlySection = flag("section");

// ---------- page of the site: the folder the reference lives in ----------
// design/reference.html → the home page, files in design/; design/<slug>/reference.html → the extra page /<slug>,
// files in design/<slug>/. A reference anywhere else writes into design/ (as before pages existed).
const RESERVED_SLUGS = ["privacy", "thank-you", "api"];
const relParts = relative(process.cwd(), dirname(htmlPath)).split(sep).filter(Boolean);
let route = null;
if (relParts[0] === "design" && relParts.length > 1) {
  const slug = relParts[1];
  if (relParts.length > 2 || /^\d+$/.test(slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    console.log(`BAD PLACE: ${htmlArg} — a reference lives in design/ (home page) or design/<slug>/ (an extra page; slug = lowercase Latin kebab-case, never only digits — digit folders are artboard widths)`);
    process.exit(2);
  }
  if (RESERVED_SLUGS.includes(slug)) {
    console.log(`BAD PLACE: design/${slug}/ — "${slug}" is a starter page (${RESERVED_SLUGS.join(", ")}), not a design page`);
    process.exit(2);
  }
  route = slug;
}
const DESIGN = route ? join("design", route) : "design";
const dirOf = (w) => (w === primaryWidth ? DESIGN : join(DESIGN, String(w)));

if (!probe && existsSync(join(DESIGN, "page.json"))) {
  let existing;
  try { existing = Number(JSON.parse(readFileSync(join(DESIGN, "page.json"), "utf8")).pageWidth); } catch { /* unreadable — regenerate */ }
  if (existing && existing !== primaryWidth) {
    console.log(`PRIMARY MISMATCH: ${DESIGN}/page.json is ${existing}px, the widest width of this run is ${primaryWidth}px.`);
    console.log(`  Include ${existing} in --widths (it stays the primary artboard), or delete ${DESIGN}/*.json to start over with another design width.`);
    process.exit(2);
  }
}

// Shared sections (header, footer): on an extra page a section whose spec already exists on the home page (design/)
// stays in this page's page.json (positions) but gets no spec / image here — it is checked on the home page.
// The same id on another extra page is a warning: section ids are unique across the site.
const homeIds = new Set(
  route && existsSync("design") ? readdirSync("design").filter((f) => f.endsWith(".spec.json")).map((f) => basename(f, ".spec.json")) : []
);
const otherPageDirs = existsSync("design")
  ? readdirSync("design", { withFileTypes: true })
      .filter((d) => d.isDirectory() && !/^\d+$/.test(d.name) && d.name !== route)
      .map((d) => join("design", d.name))
  : [];

// ---------- one-shot static server (serves the reference's folder) ----------
const root = dirname(htmlPath);
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf",
  ".mp4": "video/mp4", ".webm": "video/webm",
};
const server = createServer((req, res) => {
  try {
    const path = resolve(root, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, ""));
    if (!path.startsWith(root + sep) && path !== root) { res.writeHead(403).end(); return; }
    const body = readFileSync(path);
    res.writeHead(200, { "content-type": MIME[extname(path).toLowerCase()] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/${encodeURIComponent(basename(htmlPath))}`;

// ---------- playwright ----------
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("Playwright not installed: run `pnpm add -D playwright` and `pnpm exec playwright install chromium`");
  process.exit(2);
}
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const finish = async (code) => {
  await browser.close();
  server.close();
  process.exit(code);
};

const PAGE_HELPERS = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  window.__toHex = (css) => {
    if (!css || css === "transparent") return "transparent";
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a === 0) return "transparent";
    return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  };
  window.__visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05;
  };
  window.__textLeaves = (root) =>
    [...root.querySelectorAll("*")].filter(
      (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && window.__visible(el)
    );
};

// Fresh page at one width: load, freeze motion, wait for fonts and lazy images.
async function openAt(w) {
  const context = await browser.newContext({ viewport: { width: w, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
  // Freeze motion so measurements and screenshots are stable (same as section-check).
  await page.addStyleTag({ content: `*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }` });
  await page.evaluate(PAGE_HELPERS);
  await page.evaluate(() => document.fonts.ready);
  // Scroll the whole page so lazy images load and layout settles, then back to top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    const imgs = [...document.images];
    await Promise.race([
      Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))),
      new Promise((r) => setTimeout(r, 5000)),
    ]);
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(250);
  return { context, page };
}

// ---------- --probe: is the reference adaptive, and at which widths to measure it ----------
if (probe) {
  const STANDARD = [375, 768, 1024, 1280, 1440, 1920];
  const { context, page } = await openAt(width);
  const conditions = await page.evaluate(() => {
    const out = [];
    const walk = (rules) => {
      for (const r of rules) {
        if (r.media && r.conditionText !== undefined) out.push(r.conditionText);
        if (r.cssRules) { try { walk(r.cssRules); } catch { /* cross-origin */ } }
      }
    };
    for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { /* cross-origin sheet: not readable */ } }
    return out;
  });
  await context.close();
  // Range starts: min-width N → a range starts at N; max-width N → the next range starts at N + 1.
  const toPx = (v, unit) => Math.round(Number(v) * (unit === "px" ? 1 : 16));
  const starts = new Set([0]);
  const bounds = new Set();
  for (const c of conditions) {
    for (const m of c.matchAll(/\((min|max)-width\s*:\s*([\d.]+)(px|em|rem)\s*\)/g)) {
      const px = toPx(m[2], m[3]);
      bounds.add(`${m[1]}-width ${px}`);
      starts.add(m[1] === "min" ? px : px + 1);
    }
    for (const m of c.matchAll(/width\s*(>=|>|<=|<)\s*([\d.]+)(px|em|rem)/g)) {
      const px = toPx(m[2], m[3]);
      bounds.add(`width ${m[1]} ${px}`);
      starts.add(m[1] === ">=" ? px : m[1] === ">" ? px + 1 : m[1] === "<=" ? px + 1 : px);
    }
  }
  const s = [...starts].sort((a, b) => a - b);
  const ranges = s.map((lo, i) => ({ lo, hi: i + 1 < s.length ? s[i + 1] - 1 : Infinity }));
  for (const r of ranges) {
    const inside = STANDARD.filter((w) => w >= r.lo && w <= r.hi);
    if (r.hi === Infinity) r.pick = Math.max(width, r.lo);
    else if (inside.length) r.pick = inside[0];
    else r.pick = r.lo === 0 ? r.hi : Math.round((r.lo + r.hi) / 20) * 10;
  }
  // The adaptivity check at every proposed width.
  for (const r of ranges) {
    const { context: c, page: p } = await openAt(r.pick);
    r.check = await p.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const wide = [...document.querySelectorAll("section, header, footer")].filter((el) => el.getBoundingClientRect().width > vw + 1);
      return { scroll: document.documentElement.scrollWidth > vw + 1, wide: wide.length, height: document.documentElement.scrollHeight };
    });
    await c.close();
  }
  const fmt = (r) => `${r.lo}–${r.hi === Infinity ? "∞" : r.hi}`;
  console.log(`PROBE ${basename(htmlPath)} (top range measured at --width ${width})`);
  console.log(bounds.size ? `@media width boundaries: ${[...bounds].join(" · ")}` : "@media width boundaries: none — the layout can only change through fluid units (%, vw, clamp)");
  for (const r of ranges) {
    const bad = r.check.scroll || r.check.wide;
    console.log(`  range ${fmt(r)} px → measure at ${r.pick}: ${bad ? `NOT ADAPTIVE (${[r.check.scroll && "horizontal scroll", r.check.wide && `${r.check.wide} section(s) wider than the window`].filter(Boolean).join(", ")})` : "OK"} · page height ${r.check.height}px`);
  }
  // Without @media rules the single range says nothing about phones: check a phone width too.
  if (ranges.length === 1) {
    const { context: c, page: p } = await openAt(375);
    const ok = await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    await c.close();
    console.log(`  phone check at 375: ${ok ? "OK (fluid layout)" : "NOT ADAPTIVE (horizontal scroll)"}`);
    ranges[0].phone = ok;
  }
  const good = ranges.filter((r) => !r.check.scroll && !r.check.wide);
  const verdict = ranges.length === 1
    ? (ranges[0].phone ? "ADAPTIVE (fluid, no @media) — measure the design width; extra widths only if the user wants them" : "NOT ADAPTIVE — desktop only")
    : good.length === ranges.length ? "ADAPTIVE"
    : good.length > 1 && good.some((r) => r.hi === Infinity) ? `PARTLY ADAPTIVE — broken at ${ranges.filter((r) => !good.includes(r)).map((r) => r.pick).join(", ")}; measure only the OK widths`
    : "NOT ADAPTIVE — desktop only";
  console.log(`RESULT: ${verdict}`);
  if (good.length > 1) console.log(`Proposed: --widths ${good.map((r) => r.pick).sort((a, b) => b - a).join(",")}  (ask the user before measuring)`);
  await finish(0);
}

// ---------- measurement (same formulas as section-check's measure() / checkTexts(), so both use one ruler) ----------
async function findSections(page) {
  return page.evaluate(() => {
    return [...document.querySelectorAll("section[id], header[id], footer[id]")].map((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        id: el.id,
        y: Math.round(r.top + window.scrollY),
        height: Math.round(r.height),
        w: Math.round(r.width),
        visible: window.__visible(el),
        overlay: s.position === "fixed" || s.position === "absolute",
        specKeys: [...new Set([...el.querySelectorAll("[data-spec]")].map((n) => n.dataset.spec))],
      };
    });
  });
}

async function measure(page, sid, keys) {
  return page.evaluate(
    ({ sid, keys }) => {
      const section = document.getElementById(sid);
      const sr = section.getBoundingClientRect();
      const px = (v) => (v === "normal" ? "normal" : Math.round(parseFloat(v) * 100) / 100);
      const out = {};
      for (const key of keys) {
        const el = key === sid ? section : section.querySelector(`[data-spec="${key}"]`);
        if (!el) { out[key] = null; continue; }
        if (!window.__visible(el)) { out[key] = { hidden: true }; continue; }
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        const row = s.display.includes("flex") && !s.flexDirection.startsWith("column");
        out[key] = {
          x: Math.round(r.left - sr.left), y: Math.round(r.top - sr.top), w: Math.round(r.width), h: Math.round(r.height),
          fontSize: px(s.fontSize), lineHeight: px(s.lineHeight), fontWeight: Number(s.fontWeight),
          letterSpacing: s.letterSpacing === "normal" ? 0 : px(s.letterSpacing), fontFamily: s.fontFamily,
          color: window.__toHex(s.color), bg: window.__toHex(s.backgroundColor),
          radius: px(s.borderTopLeftRadius),
          paddingTop: px(s.paddingTop), paddingRight: px(s.paddingRight), paddingBottom: px(s.paddingBottom), paddingLeft: px(s.paddingLeft),
          gap: px(row ? s.columnGap : s.rowGap), rowGap: px(s.rowGap), columnGap: px(s.columnGap),
          isText: [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
        };
      }
      return out;
    },
    { sid, keys }
  );
}

// Text map: same first-line-top formula as section-check's checkTexts, so the build matches at ±3 px.
async function collectTexts(page, sid) {
  return page.evaluate((sid) => {
    const section = document.getElementById(sid);
    const sr = section.getBoundingClientRect();
    const alignOf = (s) => (s.textAlign === "center" ? "CENTER" : s.textAlign === "right" || s.textAlign === "end" ? "RIGHT" : "LEFT");
    return window.__textLeaves(section).map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const rr = range.getBoundingClientRect();
      const s = getComputedStyle(el);
      let top;
      if (/trim/.test(s.textBoxTrim || "") && !/none/.test(s.textBoxTrim || "")) {
        top = el.getBoundingClientRect().top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop);
      } else {
        const first = range.getClientRects()[0] || rr;
        const lh = parseFloat(s.lineHeight);
        top = Number.isFinite(lh) ? first.top - (lh - first.height) / 2 : first.top;
      }
      return {
        text: (el.textContent || "").replace(/\s+/g, " ").trim(),
        x: Math.round(rr.left - sr.left),
        y: Math.round(top - sr.top),
        w: Math.round(rr.width),
        align: alignOf(s),
      };
    }).filter((t) => t.text);
  }, sid);
}

// ---------- copyUpdated guard: read the primary specs once, before anything is written ----------
const readSpec = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; } };
const marked = new Set(); // section ids whose primary spec carries "copyUpdated": true
if (existsSync(DESIGN))
  for (const f of readdirSync(DESIGN).filter((f) => f.endsWith(".spec.json")))
    if (readSpec(join(DESIGN, f))?.copyUpdated === true) marked.add(basename(f, ".spec.json"));
const keepTargets = [...marked].filter((id) => !onlySection || id === onlySection);
const keepWarning = keepCopy && !probe && !keepTargets.length
  ? `--keep-copy changes nothing: no ${onlySection ? `"copyUpdated" mark on ${onlySection}` : 'section has a "copyUpdated" mark'}`
  : null;

// ---------- measure every width ----------
const out = []; // report lines
const warnings = keepWarning ? [keepWarning] : [];
let checkedIds = false;
for (const w of widths) {
  const dir = dirOf(w);
  mkdirSync(dir, { recursive: true });
  const { context, page } = await openAt(w);
  const found = await findSections(page);
  if (!checkedIds) {
    // Same DOM at every width: ids are checked once.
    checkedIds = true;
    if (!found.length) {
      console.log("NO SECTIONS: the reference has no `section[id]` (or header[id]/footer[id]) elements — add ids first");
      await finish(2);
    }
    const dupes = found.map((s) => s.id).filter((id, i, a) => a.indexOf(id) !== i);
    if (dupes.length) {
      console.log(`DUPLICATE IDS: ${[...new Set(dupes)].join(", ")} — ids must be unique`);
      await finish(2);
    }
    if (onlySection && !found.some((s) => s.id === onlySection)) {
      console.log(`NOT FOUND: no section with id="${onlySection}" (have: ${found.map((s) => s.id).join(", ")})`);
      await finish(2);
    }
    if (route) {
      if (!existsSync(join("design", "page.json")))
        warnings.push("the home page is not measured yet (no design/page.json) — shared sections (header, footer) can't be recognised; measure design/reference.html first");
      const shared = found.filter((s) => homeIds.has(s.id)).map((s) => s.id);
      if (shared.length) out.push(`  shared (home): ${shared.join(", ")} — in page.json only, spec skipped (checked on the home page)`);
    }
    for (const s of found) {
      const others = otherPageDirs.filter((d) => existsSync(join(d, `${s.id}.spec.json`)));
      if (others.length) warnings.push(`${s.id}: also has a spec in ${others.map((d) => `${d}/`).join(", ")} — section ids must be unique across the site`);
    }
  }

  // page.json of this width (sections hidden at this width are left out).
  const shown = found.filter((s) => s.visible);
  const hiddenSections = found.filter((s) => !s.visible).map((s) => s.id);
  const pageJson = { pageWidth: w, sections: [] };
  let prevFlow = null;
  for (const s of shown) {
    const entry = { id: s.id, y: s.y, height: s.height };
    if (s.overlay) entry.overlay = true;
    else {
      entry.gapBefore = prevFlow ? s.y - (prevFlow.y + prevFlow.height) : 0;
      if (entry.gapBefore < 0) warnings.push(`[${w}] ${s.id}: negative gapBefore (${entry.gapBefore}) — overlapping sections in the reference, check it`);
      prevFlow = s;
    }
    pageJson.sections.push(entry);
  }
  writeFileSync(join(dir, "page.json"), JSON.stringify(pageJson, null, 2) + "\n");
  out.push(`[${w}] → ${dir}/ · page.json: ${pageJson.sections.length} sections (${pageJson.sections.filter((s) => s.overlay).map((s) => s.id).join(", ") || "none"} overlay)${hiddenSections.length ? ` · hidden at ${w}: ${hiddenSections.join(", ")}` : ""}`);

  // per-section spec + screenshot
  const targets = (onlySection ? found.filter((s) => s.id === onlySection) : found);
  for (const s of targets) {
    if (homeIds.has(s.id)) continue; // shared section of an extra page — reported once above
    const specPath = join(dir, `${s.id}.spec.json`);
    if (marked.has(s.id) && !force && !keepCopy) {
      out.push(`  ${s.id}: SKIPPED — primary spec has "copyUpdated": true (texts rewritten by /client-copy; the mark covers every width); use --keep-copy (new specs, keep the mark) or --force (drop it)`);
      continue;
    }
    if (!s.visible) {
      out.push(`  ${s.id}: hidden at ${w} — no spec at this width`);
      continue;
    }
    const keys = [s.id, ...s.specKeys];
    const m = await measure(page, s.id, keys);
    const elements = {};
    const hidden = [];
    for (const key of keys) {
      const got = m[key];
      if (!got) continue;
      if (got.hidden) { hidden.push(key); continue; }
      const el = {};
      for (const [prop, val] of Object.entries(got)) {
        if (prop === "isText") continue;
        if (val === "normal" || val === null || Number.isNaN(val)) continue; // not comparable by section-check
        el[prop] = val;
      }
      if (key === s.id) { delete el.x; delete el.y; } // the section itself always sits at 0,0
      elements[key] = el;
    }
    let texts = await collectTexts(page, s.id);
    if (texts.length > 40) {
      warnings.push(`[${w}] ${s.id}: ${texts.length} texts — kept the first 40 (same cap as figma-import)`);
      texts = texts.slice(0, 40);
    }
    // A section box narrower than the page (max-width container, centered): record the real viewport in
    // frame.pageWidth, or section-check would run the design check in a shrunken viewport (= the box width).
    const frame = { width: s.w, height: s.height };
    if (s.w < w - 1) frame.pageWidth = w;
    const keepMark = keepCopy && marked.has(s.id) && w === primaryWidth; // the mark lives in the primary spec only
    const spec = keepMark ? { section: s.id, copyUpdated: true, frame, elements, texts } : { section: s.id, frame, elements, texts };
    writeFileSync(specPath, JSON.stringify(spec, null, 2) + "\n");
    await page.locator(`[id=${JSON.stringify(s.id)}]`).screenshot({ path: join(dir, `${s.id}.png`) });
    const note = [];
    if (!s.specKeys.length) note.push("no [data-spec] in the reference — only the section box is checkable, add data-spec to key elements");
    if (hidden.length) note.push(`hidden at ${w}: ${hidden.join(", ")}`);
    if (force && marked.has(s.id) && w === primaryWidth) note.push('"copyUpdated" mark DROPPED by --force — texts will be checked against this reference again');
    if (keepMark) note.push('"copyUpdated" mark KEPT (--keep-copy) — texts stay skipped by section-check');
    out.push(`  ${s.id}: ${Object.keys(elements).length} elements · ${texts.length} texts · ${dir}/${s.id}.png${note.length ? ` — ${note.join("; ")}` : ""}`);
  }
  await context.close();
}

// Extra artboard folders left over from an earlier run with other widths.
const stale = existsSync(DESIGN)
  ? readdirSync(DESIGN, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^\d+$/.test(d.name) && !widths.includes(Number(d.name)))
      .map((d) => `${DESIGN}/${d.name}/`)
  : [];
if (stale.length) warnings.push(`${stale.join(", ")} not measured in this run — section-check still uses it; delete it if that width was dropped`);

console.log(`REFERENCE ${basename(htmlPath)} → ${widths.map((w) => `${w} (${dirOf(w)}/)`).join(", ")}`);
for (const r of out) console.log(r);
for (const w of warnings) console.log("  ! " + w);
console.log(warnings.length ? `RESULT: OK with ${warnings.length} warning(s)` : "RESULT: OK");
await finish(0);
