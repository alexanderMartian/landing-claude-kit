#!/usr/bin/env node
// Line B (claude-design): builds the design/ reference files from a reference HTML page.
// Opens the reference in Playwright at the design width, measures it, and writes the same files
// figma-import steps 1–3 pull from Figma — in the exact format scripts/section-check.mjs reads:
//   design/page.json        { pageWidth, sections: [{ id, y, height, gapBefore, overlay? }] }
//   design/<id>.spec.json   { section, frame: { width, height }, elements: { key: {…} }, texts: […] }
//   design/<id>.png         screenshot of the section (gitignored, used for the pixel diff)
//
// Usage:
//   node scripts/spec-from-html.mjs <reference.html> [--width 1920] [--section <id>] [--force]
//
// Sections = elements matching `section[id], header[id], footer[id]`, in DOM order. Elements measured
// inside a section = everything with [data-spec] + the section itself (its key = its id, like figma-import).
// All texts become the spec's text map, measured with the same first-line-top formula section-check uses.
//
// A spec with top-level "copyUpdated": true (set by /client-copy after rewriting the section's texts) is
// NOT overwritten without --force — regenerating it would resurrect the text-map check against the old
// reference copy. --force writes a clean spec and DROPS the mark; the report says so.
//
// The reference is served over a one-shot local HTTP server on 127.0.0.1 (file:// blocks module scripts,
// so a reference that uses them would render wrong). The server dies when the script exits.
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname, basename, extname, resolve, sep } from "node:path";

// ---------- args ----------
const argv = process.argv.slice(2);
const flag = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? undefined : argv[i + 1];
};
const VALUE_FLAGS = ["width", "section"];
const force = argv.includes("--force");
const htmlArg = argv.find((a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(argv[i - 1]?.slice(2)));
if (!htmlArg) {
  console.log("Usage: node scripts/spec-from-html.mjs <reference.html> [--width 1920] [--section <id>] [--force]");
  process.exit(2);
}
const htmlPath = resolve(htmlArg);
if (!existsSync(htmlPath)) {
  console.log(`NOT FOUND: ${htmlArg}`);
  process.exit(2);
}
const width = Number(flag("width")) || 1920;
const onlySection = flag("section");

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
mkdirSync("design", { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const context = await browser.newContext({ viewport: { width, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
const page = await context.newPage();
await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
// Freeze motion so measurements and screenshots are stable (same as section-check).
await page.addStyleTag({ content: `*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }` });
await page.evaluate(() => {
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
});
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

// ---------- sections → design/page.json ----------
const found = await page.evaluate(() => {
  return [...document.querySelectorAll("section[id], header[id], footer[id]")].map((el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return {
      id: el.id,
      y: Math.round(r.top + window.scrollY),
      height: Math.round(r.height),
      w: Math.round(r.width),
      overlay: s.position === "fixed" || s.position === "absolute",
      specKeys: [...new Set([...el.querySelectorAll("[data-spec]")].map((n) => n.dataset.spec))],
    };
  });
});
if (!found.length) {
  console.log("NO SECTIONS: the reference has no `section[id]` (or header[id]/footer[id]) elements — add ids first");
  await browser.close();
  server.close();
  process.exit(2);
}
const dupes = found.map((s) => s.id).filter((id, i, a) => a.indexOf(id) !== i);
if (dupes.length) {
  console.log(`DUPLICATE IDS: ${[...new Set(dupes)].join(", ")} — ids must be unique`);
  await browser.close();
  server.close();
  process.exit(2);
}
if (onlySection && !found.some((s) => s.id === onlySection)) {
  console.log(`NOT FOUND: no section with id="${onlySection}" (have: ${found.map((s) => s.id).join(", ")})`);
  await browser.close();
  server.close();
  process.exit(2);
}

const warnings = [];
const pageJson = { pageWidth: width, sections: [] };
let prevFlow = null;
for (const s of found) {
  const entry = { id: s.id, y: s.y, height: s.height };
  if (s.overlay) entry.overlay = true;
  else {
    entry.gapBefore = prevFlow ? s.y - (prevFlow.y + prevFlow.height) : 0;
    if (entry.gapBefore < 0) warnings.push(`${s.id}: negative gapBefore (${entry.gapBefore}) — overlapping sections in the reference, check it`);
    prevFlow = s;
  }
  pageJson.sections.push(entry);
}
writeFileSync(join("design", "page.json"), JSON.stringify(pageJson, null, 2) + "\n");

// ---------- per-section spec + screenshot ----------
// Same measurement as section-check's measure(), so reference and build are judged by one ruler.
async function measure(sid, keys) {
  return page.evaluate(
    ({ sid, keys }) => {
      const section = document.getElementById(sid);
      const sr = section.getBoundingClientRect();
      const px = (v) => (v === "normal" ? "normal" : Math.round(parseFloat(v) * 100) / 100);
      const out = {};
      for (const key of keys) {
        const el = key === sid ? section : section.querySelector(`[data-spec="${key}"]`);
        if (!el) { out[key] = null; continue; }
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
async function collectTexts(sid) {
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

const report = [];
const targets = onlySection ? found.filter((s) => s.id === onlySection) : found;
for (const s of targets) {
  const specPath = join("design", `${s.id}.spec.json`);
  // copyUpdated guard: /client-copy marked this section's texts as intentionally rewritten.
  if (existsSync(specPath) && !force) {
    try {
      if (JSON.parse(readFileSync(specPath, "utf8")).copyUpdated === true) {
        report.push(`${s.id}: SKIPPED — spec has "copyUpdated": true (texts rewritten by /client-copy); use --force to overwrite`);
        continue;
      }
    } catch { /* unreadable old spec — regenerate it */ }
  }
  const keys = [s.id, ...s.specKeys];
  const m = await measure(s.id, keys);
  const elements = {};
  for (const key of keys) {
    const got = m[key];
    if (!got) continue;
    const el = {};
    for (const [prop, val] of Object.entries(got)) {
      if (prop === "isText") continue;
      if (val === "normal" || val === null || Number.isNaN(val)) continue; // not comparable by section-check
      el[prop] = val;
    }
    if (key === s.id) { delete el.x; delete el.y; } // the section itself always sits at 0,0
    elements[key] = el;
  }
  let texts = await collectTexts(s.id);
  if (texts.length > 40) {
    warnings.push(`${s.id}: ${texts.length} texts — kept the first 40 (same cap as figma-import)`);
    texts = texts.slice(0, 40);
  }
  // A section box narrower than the page (max-width container, centered): record the real viewport in
  // frame.pageWidth, or section-check would run the design check in a shrunken viewport (= the box width).
  const frame = { width: s.w, height: s.height };
  if (s.w < width - 1) frame.pageWidth = width;
  const spec = { section: s.id, frame, elements, texts };
  const hadCopyUpdated = force && existsSync(specPath) && (() => { try { return JSON.parse(readFileSync(specPath, "utf8")).copyUpdated === true; } catch { return false; } })();
  writeFileSync(specPath, JSON.stringify(spec, null, 2) + "\n");
  await page.locator(`[id=${JSON.stringify(s.id)}]`).screenshot({ path: join("design", `${s.id}.png`) });
  const note = [];
  if (!s.specKeys.length) note.push("no [data-spec] in the reference — only the section box is checkable, add data-spec to key elements");
  if (hadCopyUpdated) note.push('"copyUpdated" mark DROPPED by --force — texts will be checked against this reference again');
  report.push(`${s.id}: ${Object.keys(elements).length} elements · ${texts.length} texts · design/${s.id}.png${note.length ? ` — ${note.join("; ")}` : ""}`);
}

await browser.close();
server.close();

console.log(`REFERENCE ${basename(htmlPath)} @ ${width}px → design/`);
console.log(`page.json: ${pageJson.sections.length} sections (${pageJson.sections.filter((s) => s.overlay).map((s) => s.id).join(", ") || "none"} overlay)`);
for (const r of report) console.log("  " + r);
for (const w of warnings) console.log("  ! " + w);
console.log(warnings.length ? `RESULT: OK with ${warnings.length} warning(s)` : "RESULT: OK");
