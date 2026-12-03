#!/usr/bin/env node
// Checks ONE landing section against its Figma reference and responsive rules (used by the figma-import skill),
// or, with --page, the position of every section on the page.
//
// Usage:
//   node scripts/section-check.mjs <section-id> [--route <slug>] [--widths 360,768,1920] [--base http://localhost:3000] [--path /]
//   node scripts/section-check.mjs --page [--route <slug>] [--widths 360,1920] [--base …] [--path /]
//
// Pages: without --route the home page (/) is checked against design/. --route <slug> checks an extra page of the
// site: it opens /<slug> and reads everything below from design/<slug>/ instead of design/ (its artboards in
// design/<slug>/<W>/). A slug is lowercase Latin kebab-case, never only digits (digit folders are artboard widths);
// privacy, thank-you and api are starter pages, not design pages. --path only overrides the URL path.
// Section ids are unique across the whole site; shared sections (header, footer) have their spec on the home page.
//
// Inputs (optional, created by the figma-import skill or scripts/spec-from-html.mjs):
//   design/<section-id>.png        reference image of the section frame (scale 1)
//   design/<section-id>.spec.json  key values from the design: { frame: { width, height }, elements: { "<data-spec key>": {...} } }
//   design/page.json               page map (--page): { pageWidth, sections: [{ id, nodeId, y, height, gapBefore, overlay? }] }
//
// Artboards (several design widths — e.g. a desktop and a mobile frame in Figma, or one adaptive HTML reference
// measured at several widths): the primary (widest) artboard lives in design/ as above; every extra artboard lives in
// design/<W>/ with the same file names and format (design/375/hero.spec.json, design/375/hero.png, design/375/page.json).
// The folder name is the viewport width that artboard is checked at. The set of artboards = the folders that exist.
//
// A spec with top-level "copyUpdated": true (set by /client-copy after rewriting the section's texts) skips the
// text-map check and reports a pixel diff above the limit as info — geometry and layout rules still run in full.
// The mark is read from the primary spec only and applies to every artboard.
//
// Section mode: at every artboard width it measures every [data-spec] element against that artboard's spec, finds
// every text of spec.texts at its design position (±3 px, typo-tolerant), and makes a pixel diff with that
// artboard's png (transparent parts of the reference are not compared; red zones are listed; > 10% = issue).
// Widths = the standard list + every artboard width (no duplicates); --widths replaces the whole list.
// At every width it runs layout rules (overflow, small text, tap targets, overlaps, clipped text, upscaled images,
// invisible blocks, uneven wrap of equal items); above the widest artboard, by `- Wide:` in CLAUDE.md: center (or no
// line) → content that stretched is an issue; grow → widths that grew are info, a spec text whose font size did not
// grow with --wpx is an issue (skip one with data-wide="fixed"), lines over 80 characters are an issue. A section with
// a form: every form is submitted empty (requests to /api/ blocked) — anything that moved, or an error text on 2+
// lines, is an issue (forms.md). A text height mismatch that
// matches the Figma "Vertical trim" signature or a 1.5 line height where the design has `normal` gets a hint.
// Page mode: at every artboard width every built section must start at that artboard's y (±2 px); at other widths
// (rules from the nearest artboard's map) sections that have a gap in the design must not touch, and no section may
// overlap the next one.
// Whole pixels (line A only — `- Design source: figma` in CLAUDE.md): Figma draws every line and box on whole px.
// At artboard widths a spec lineHeight must equal round(design) exactly (25.6 → 26), a section's height must be
// whole (issue; fractional boxes inside are listed as info), and --page names the first section whose top or height
// is fractional. --page also opens every artboard width in a window with a classic scrollbar (window = width + bar,
// page = width) — a section that moves there means fluid sizes in vw (they count the bar); use cqi. Images are decoded before the shot; one still not painted is named and its pixel diff % not counted.
// Glyph check (every artboard width, both lines): for every found spec text the box of its glyph pixels in the
// reference PNG vs our shot — "box" off ≥ 1 px = layout issue, letters off ≥ 2 px inside a box in place = text-style
// issue, ±1 = font rendering (info); small SVG spec elements the same way. Skipped (by the DOM, not by guessing
// from pixels): a text over an img / video / canvas / url() background (incl. a chip over a photo), outlined text
// (stroke without fill), faint text (colour × opacity < 35%). A fraction the spec has too (Figma's own .5) is not
// listed as "fractional inside". The script waits up to 30 s for a dev server that is still starting. A spec
// `"_inkAccepted": { "<text start or key>": "<reason>" }` (only after the user's yes) turns those issues into info.
// Output: a short text report + screenshots in .qa/sections/. Exit code 1 when anything is off.
import { mkdirSync, readFileSync, existsSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const DEFAULT_WIDTHS = [360, 412, 768, 1024, 1280, 1440, 1920, 2560];
const OUT = join(".qa", "sections");

// ---------- args ----------
const argv = process.argv.slice(2);
const flag = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? undefined : argv[i + 1];
};
const VALUE_FLAGS = ["widths", "base", "path", "route"];
const pageMode = argv.includes("--page");
const id = argv.find((a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(argv[i - 1]?.slice(2)));
if (!id && !pageMode) {
  console.log("Usage: node scripts/section-check.mjs <section-id> [--route <slug>] [--widths 360,1920] [--base http://localhost:3000] [--path /]");
  console.log("       node scripts/section-check.mjs --page [--route <slug>] [--widths 360,1920]");
  process.exit(2);
}

// ---------- page of the site: home (design/) or an extra page (--route <slug> → design/<slug>/) ----------
const RESERVED_SLUGS = ["privacy", "thank-you", "api"];
const route = argv.includes("--route") ? flag("route") ?? "" : undefined;
if (route !== undefined) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(route) || /^\d+$/.test(route)) {
    console.log(`BAD ROUTE: "${route}" — a page slug is lowercase Latin kebab-case and never only digits (digit folders in design/ are artboard widths), e.g. --route about`);
    process.exit(2);
  }
  if (RESERVED_SLUGS.includes(route)) {
    console.log(`BAD ROUTE: "${route}" is a starter page (${RESERVED_SLUGS.join(", ")}) — it has no design to check against`);
    process.exit(2);
  }
}
const DESIGN = route ? join("design", route) : "design";
if (route && !existsSync(DESIGN)) {
  console.log(`NO PAGE DESIGN: ${DESIGN}/ is missing — run step 1 of figma-import / html-import for the page /${route} first`);
  process.exit(2);
}
const base = flag("base") ?? "http://localhost:3000";
const url = new URL(flag("path") ?? (route ? `/${route}` : "/"), base).toString();

// ---------- design line: whole-pixel checks only on line A ----------
// Figma lays out every text line and box on whole px; a fraction in our layout puts glyphs on another pixel row
// (text "doubled" in a PerfectPixel overlay although every value is within tolerance). On line B the reference is
// drawn by Chrome itself, so fractions there are the design — these checks stay off. Line = `- Design source:` in
// CLAUDE.md (no line or no file → off).
const lineA = (() => {
  try {
    return /^-\s*Design source:\s*figma\b/im.test(readFileSync("CLAUDE.md", "utf8"));
  } catch {
    return false;
  }
})();
// Above the widest artboard: `- Wide: grow · <T> · +<g>%` in CLAUDE.md (breakpoints.md → Above the widest artboard).
// grow → widths that grew are expected (info), a text whose font size did not grow is an issue, lines over 80
// characters are an issue. center, or no line (projects before card 52) → content must not stretch (as before).
const wideMode = (() => {
  try {
    const m = /^-\s*Wide:\s*(grow|center)\b([^\n]*)/im.exec(readFileSync("CLAUDE.md", "utf8"));
    if (!m) return { grow: false };
    const nums = /·\s*(\d{3,4})\s*·\s*\+?\s*([\d.]+)\s*%/.exec(m[2]);
    return { grow: m[1].toLowerCase() === "grow", T: nums ? Number(nums[1]) : 2560, g: nums ? Number(nums[2]) / 100 : null };
  } catch {
    return { grow: false };
  }
})();
const LINE_MAX = 80; // characters per line above the widest artboard (Baymard 50–75, WCAG 1.4.8 ≤ 80)
const isFrac = (v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v - Math.round(v)) > 0.01;
const fmtPx = (v) => (isFrac(v) ? v.toFixed(2) : String(Math.round(v)));

// ---------- design files: primary artboard in design/, extra artboards in design/<W>/ ----------
const readJson = (path, label) => {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    console.log(`${label} INVALID: ${path} — ${e.message}`);
    process.exit(2);
  }
};
// Extra artboard folders: <page design folder>/<digits>/, ascending. Folders with other names are pages, not artboards.
const extraWidths = existsSync(DESIGN)
  ? readdirSync(DESIGN, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^\d+$/.test(d.name))
      .map((d) => Number(d.name))
      .sort((a, b) => a - b)
  : [];
const widthList = (artboardWidths) =>
  [...new Set(flag("widths") ? flag("widths").split(",").map(Number) : [...DEFAULT_WIDTHS, ...artboardWidths])]
    .filter((w) => Number.isFinite(w) && w > 0)
    .sort((a, b) => a - b);

// Page mode: one map per artboard.
const pageMaps = [];
if (pageMode) {
  const pagePath = join(DESIGN, "page.json");
  if (!existsSync(pagePath)) {
    console.log(`NO PAGE MAP: ${pagePath} is missing — figma-import step 1 (or spec-from-html.mjs) writes it`);
    process.exit(2);
  }
  const primaryMap = readJson(pagePath, "PAGE MAP");
  pageMaps.push({ width: Number(primaryMap.pageWidth) || 1920, path: pagePath, map: primaryMap });
  for (const w of extraWidths) {
    const p = join(DESIGN, String(w), "page.json");
    if (existsSync(p) && w !== pageMaps[0].width) pageMaps.push({ width: w, path: p, map: readJson(p, "PAGE MAP") });
  }
}

// Section mode: one artboard per spec (or reference image) found for this section.
// viewport = the window width the artboard is checked at; designWidth/frameX/frameY = where the design frame sits
// inside our full-width <section> (frames narrower than the page, overlays).
function artboardOf(dir, folderWidth) {
  const specPath = join(dir, `${id}.spec.json`);
  const png = join(dir, `${id}.png`);
  if (folderWidth && !existsSync(specPath) && !existsSync(png)) return null;
  const spec = existsSync(specPath) ? readJson(specPath, "SPEC") : null;
  const frameX = Number(spec?.frame?.x) || 0;
  const frameY = Number(spec?.frame?.y) || 0;
  const designWidth = Number(spec?.frame?.width) || folderWidth || 1920;
  const viewport = folderWidth || Number(spec?.frame?.pageWidth) || (frameX ? 1920 : designWidth);
  return { dir, spec, png, viewport, designWidth, frameX, frameY, primary: !folderWidth };
}
const artboards = [];
const notes = []; // printed under the SECTION line
if (!pageMode) {
  artboards.push(artboardOf(DESIGN));
  for (const w of extraWidths) {
    const a = artboardOf(join(DESIGN, String(w)), w);
    if (!a) continue;
    if (a.viewport === artboards[0].viewport) {
      console.log(`  ! ${DESIGN}/${w}/ has the same width as the primary artboard in ${DESIGN}/ — ignored`);
      continue;
    }
    artboards.push(a);
  }
  // Which pages have a spec / reference image for this id: design/ (home) and every design/<slug>/.
  const pageDirs = [
    "design",
    ...(existsSync("design")
      ? readdirSync("design", { withFileTypes: true })
          .filter((d) => d.isDirectory() && !/^\d+$/.test(d.name))
          .map((d) => join("design", d.name))
      : []),
  ];
  const holders = pageDirs.filter((d) => existsSync(join(d, `${id}.spec.json`)) || existsSync(join(d, `${id}.png`)));
  const routeOf = (d) => (d === "design" ? "without --route (home page)" : `--route ${d.slice("design".length + 1)}`);
  if (holders.length > 1)
    notes.push(`! "${id}" has design files on several pages (${holders.map((d) => `${d}/`).join(", ")}) — section ids must be unique across the site`);
  if (!holders.includes(DESIGN) && holders.length) {
    if (route && holders.includes("design"))
      notes.push(`shared section: its design is on the home page (design/) — numbers, texts and pixel diff are checked without --route; here only layout rules run`);
    else notes.push(`! no design files for "${id}" in ${DESIGN}/ — found in ${holders.map((d) => `${d}/`).join(", ")}: run it ${holders.map(routeOf).join(" or ")}`);
  }
}
const primary = artboards[0];
const byWidth = new Map(artboards.map((a) => [a.viewport, a]));
const widest = Math.max(...artboards.map((a) => a.viewport));
// /client-copy marks the primary spec only; the mark covers every artboard of the section.
const copyUpdated = primary?.spec?.copyUpdated === true;
const widths = widthList(pageMode ? pageMaps.map((m) => m.width) : artboards.map((a) => a.viewport));

// ---------- server + playwright ----------
// A dev server that is still starting (or compiling the first request) answers late: retry for up to 30 s.
{
  let up = false;
  for (let i = 0; i < 30 && !up; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      up = res.status < 500;
    } catch {
      /* not yet */
    }
    if (!up) {
      if (i === 0) console.log(`waiting for ${url} (up to 30 s)…`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  if (!up) {
    console.log(`SERVER DOWN: ${url} is not reachable — run \`pnpm dev\``);
    process.exit(2);
  }
}

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("Playwright not installed: run `pnpm add -D playwright` and `pnpm exec playwright install chromium`");
  process.exit(2);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

// Hide the Next.js dev indicator and freeze CSS motion so screenshots are stable.
const FREEZE_CSS = `
  nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
`;

// ---------- in-page helpers (plain JS, run inside the browser) ----------
const PAGE_HELPERS = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  // Any CSS color (rgb, oklch, color(...)) -> "#rrggbb" or "transparent".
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
  window.__label = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.dataset.spec) s += `[${el.dataset.spec}]`;
    else if (el.id) s += `#${el.id}`;
    else if (typeof el.className === "string" && el.className.trim()) s += "." + el.className.trim().split(/\s+/).slice(0, 2).join(".");
    const t = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24);
    return t ? `${s} "${t}"` : s;
  };
  window.__textLeaves = (root) =>
    [...root.querySelectorAll("*")].filter(
      (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && window.__visible(el)
    );
};

async function preparePage(width) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
  await page.addStyleTag({ content: FREEZE_CSS });
  await page.evaluate(PAGE_HELPERS);
  await page.evaluate(() => document.fonts.ready);
  if (pageMode) {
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
      // loaded is not painted: wait for decoding too, or the screenshot may show an empty box
      await Promise.race([
        Promise.all(imgs.map((i) => (i.decode ? i.decode().catch(() => null) : null))),
        new Promise((r) => setTimeout(r, 3000)),
      ]);
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(250);
    return { context, page, section: null };
  }
  const exists = await page.evaluate((sid) => !!document.getElementById(sid), id);
  if (!exists) return { context, page, section: null };
  // Scroll through the section so lazy images load, then back to top.
  await page.evaluate(async (sid) => {
    const el = document.getElementById(sid);
    const top = el.getBoundingClientRect().top + window.scrollY;
    const bottom = top + el.offsetHeight;
    for (let y = Math.max(0, top - 200); y < bottom; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    const imgs = [...el.querySelectorAll("img")];
    await Promise.race([
      Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))),
      new Promise((r) => setTimeout(r, 5000)),
    ]);
    await Promise.race([
      Promise.all(imgs.map((i) => (i.decode ? i.decode().catch(() => null) : null))),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
    window.scrollTo(0, 0);
  }, id);
  await page.waitForTimeout(250);
  return { context, page, section: page.locator(`#${id}`) };
}

// ---------- spec measurement ----------
async function measure(page, keys) {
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
          // unrounded, for the whole-pixel check (line A): the section's own top on the page, others relative to it
          rawY: key === sid ? r.top + window.scrollY : r.top - sr.top, rawH: r.height,
          fontSize: px(s.fontSize), lineHeight: px(s.lineHeight), fontWeight: Number(s.fontWeight),
          letterSpacing: s.letterSpacing === "normal" ? 0 : px(s.letterSpacing), fontFamily: s.fontFamily,
          color: window.__toHex(s.color), bg: window.__toHex(s.backgroundColor),
          radius: px(s.borderTopLeftRadius),
          paddingTop: px(s.paddingTop), paddingRight: px(s.paddingRight), paddingBottom: px(s.paddingBottom), paddingLeft: px(s.paddingLeft),
          gap: px(row ? s.columnGap : s.rowGap), rowGap: px(s.rowGap), columnGap: px(s.columnGap),
          isText: [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
          trimmed: /trim/.test(s.textBoxTrim || s.getPropertyValue("text-box-trim") || "") && !/none/.test(s.textBoxTrim || ""),
        };
      }
      return out;
    },
    { sid: id, keys }
  );
}

const DIFF_LIMIT = 10; // % — above it the section is not done until the red zones are explained
const TOL = { x: 2, y: 2, w: 2, h: 2, fontSize: 0.5, lineHeight: 1, letterSpacing: 0.3, radius: 1, gap: 2, rowGap: 2, columnGap: 2, paddingTop: 2, paddingRight: 2, paddingBottom: 2, paddingLeft: 2 };
const hexDist = (a, b) => {
  if (a === b) return 0;
  if (a === "transparent" || b === "transparent" || !/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return 999;
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return Math.max(...x.map((v, i) => Math.abs(v - y[i])));
};

function compareSpec(specEls, measured, ab) {
  const fails = [];
  let checks = 0;
  for (const [key, want] of Object.entries(specEls)) {
    const got = measured[key];
    if (!got) { fails.push(`${key}: element with data-spec="${key}" not found`); continue; }
    for (const [prop, exp] of Object.entries(want)) {
      if (exp === null || exp === undefined || prop.startsWith("_")) continue;
      checks++;
      const act = prop === "x" ? got.x - ab.frameX : prop === "y" ? got.y - ab.frameY : got[prop];
      let ok;
      if (prop === "color" || prop === "bg") ok = hexDist(String(exp).toLowerCase(), act) <= 3;
      else if (prop === "fontFamily") ok = sameFamily(act, exp);
      else if (prop === "fontWeight") ok = Number(exp) === act;
      else if (prop === "lineHeight" && lineA && typeof act === "number") {
        // Figma draws a line on whole px (25.6 → 26): ours must be exactly that, not within ±1
        const whole = Math.round(Number(exp));
        if (Math.abs(act - whole) > 0.01) {
          fails.push(`${key} lineHeight: ours ${act} ≠ design ${whole} (Figma ${exp} drawn as whole px)${isFrac(act) ? " → round(<ratio>em, 1px)" : ""}`);
          continue;
        }
        ok = true;
      }
      else if (prop in TOL) ok = typeof act === "number" && Math.abs(act - Number(exp)) <= TOL[prop];
      else { fails.push(`${key} ${prop}: unknown property in spec — fix the spelling (not checked)`); continue; } // typo guard: a silent skip would look like a passed check
      if (!ok) fails.push(`${key} ${prop}: ours ${act} ≠ design ${exp}${prop === "h" ? heightHint(got, Number(exp)) : ""}`);
    }
  }
  return { checks, fails };
}

// Font family: Figma names the family ("Reggae One"); next/font names it after the variable — Google fonts keep the
// real name ("'Playfair Display', 'Playfair Display Fallback'"), next/font/local uses the JS name ("reggae, 'reggae Fallback'").
// Compare letters only and accept a computed name that is the start of the design name (reggae → reggaeone).
function sameFamily(act, exp) {
  const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, "");
  const want = norm(exp);
  const names = String(act).split(",").map(norm).filter((n) => n && !n.endsWith("fallback"));
  return names.some((n) => n === want || n.includes(want) || (n.length >= 4 && want.startsWith(n)));
}

// Figma "Vertical trim: Cap height to baseline" makes a text box shorter than lines × lineHeight:
// trimmed height = (lines − 1) × lineHeight + cap height (≈ 0.62–0.78 × fontSize, font-dependent).
// Bridge doesn't export it, so recognise it by the numbers. Padding (buttons, badges) is outside the text: lines are
// counted without it and added back to both bounds.
function trimHint(got, want) {
  const lh = Number(got.lineHeight), fs = Number(got.fontSize);
  if (!got.isText || !(lh > 0) || !(fs > 0) || got.trimmed || want >= got.h) return "";
  const pad = (Number(got.paddingTop) || 0) + (Number(got.paddingBottom) || 0);
  const lines = Math.max(1, Math.round((got.h - pad) / lh));
  const lo = (lines - 1) * lh + 0.62 * fs - 2 + pad;
  const hi = (lines - 1) * lh + 0.78 * fs + 2 + pad;
  if (want >= lo && want <= hi)
    return ` → looks like Figma Vertical trim (cap height to baseline): add [text-box:trim-both_cap_alphabetic]; ask the user to confirm in Figma (Typography → Type settings → Vertical trim)`;
  if (want > hi && want < lines * lh + pad)
    return ` → text box shorter than ${lines} × ${lh} but taller than trimmed text: maybe Vertical trim + fixed-height box, or wrapping differs — ask the user to check Vertical trim and resizing (Hug / Fixed) in Figma`;
  return "";
}

// Tailwind sets line-height 1.5 (preflight and the text-* sizes); Figma "Auto" and an HTML reference without a
// line-height mean `normal` (≈ 1.1–1.4 × font size, font-dependent) → every line of ours is taller.
// Signature: ours ≈ 1.5 × font size and the design height (padding removed) / (lines × font size) is in 1.1–1.4.
function normalHint(got, want) {
  const lh = Number(got.lineHeight), fs = Number(got.fontSize);
  if (!got.isText || !(lh > 0) || !(fs > 0) || want >= got.h) return "";
  if (lh / fs < 1.45 || lh / fs > 1.55) return "";
  const pad = (Number(got.paddingTop) || 0) + (Number(got.paddingBottom) || 0);
  const lines = Math.max(1, Math.round((got.h - pad) / lh));
  const ratio = (want - pad) / (lines * fs);
  if (ratio < 1.1 || ratio > 1.4) return "";
  return ` → line height: ours ${lh} = 1.5 × ${fs}, design ≈ ${Math.round(ratio * 100) / 100} × font size — looks like \`normal\` (Figma "Auto" or no line-height in the reference): use leading-[normal] or the token's --line-height: normal (not leading-normal = 1.5)`;
}

// One line: the "normal" and the Vertical trim ranges don't overlap, and the trim "in between" branch would
// misname a 1.5 line height — so "normal" is checked first. Several lines: both can fit → show both.
function heightHint(got, want) {
  const normal = normalHint(got, want), trim = trimHint(got, want);
  const pad = (Number(got.paddingTop) || 0) + (Number(got.paddingBottom) || 0);
  const lines = Math.max(1, Math.round((got.h - pad) / Number(got.lineHeight)) || 1);
  if (lines === 1) return normal || trim;
  if (normal && trim) return ` → two possible causes:${normal.slice(2)};${trim.slice(2)}`;
  return normal || trim;
}

// ---------- text map: every Figma text must be on the page at its place ----------
// spec.texts = [{ text, x, y, w?, align? }] — x/y/w of the Figma text box relative to the frame,
// align = LEFT | CENTER | RIGHT (textAlignHorizontal). Texts are matched by similarity, so a fixed typo
// ("prodcts" → "products") still finds its element; each element is used once.
const TEXT_TOL = 3;
async function checkTexts(page, texts, ab) {
  const found = await page.evaluate(
    ({ sid, texts, fx, fy }) => {
      const section = document.getElementById(sid);
      const sr = section.getBoundingClientRect();
      const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
      const grams = (s) => { const g = new Map(); const t = ` ${s} `; for (let i = 0; i < t.length - 1; i++) { const k = t.slice(i, i + 2); g.set(k, (g.get(k) || 0) + 1); } return g; };
      const sim = (a, b) => {
        if (a === b) return 1;
        const A = grams(a), B = grams(b); let both = 0, n = 0;
        for (const [k, v] of A) { both += Math.min(v, B.get(k) || 0); n += v; }
        for (const v of B.values()) n += v;
        return n ? (2 * both) / n : 0;
      };
      // For the glyph check: pictures in the section (img / video / canvas / url() backgrounds). A text over one
      // can't be separated from it by colour (a star on a night sky read as a letter; a chip over a photo).
      const picEls = [...section.querySelectorAll("*")]
        .filter((e) => /^(IMG|VIDEO|CANVAS|PICTURE)$/.test(e.tagName) || /url\(/.test(getComputedStyle(e).backgroundImage));
      const pics = picEls.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
      // An opaque fill between the text and the picture (a gold button over a photo) hides the picture: such a text
      // is checked as usual. Only boxes that don't hold a picture themselves count (else the section's own colour
      // under its background photo would "cover" it).
      const onSolidFill = (el) => {
        for (let a = el; a && a !== section; a = a.parentElement) {
          if (picEls.some((p) => a.contains(p))) break;
          if (alphaOf(getComputedStyle(a).backgroundColor) >= 0.9) return true;
        }
        return false;
      };
      // Alpha of any computed colour: rgba(r, g, b, a) and every modern form with " / a" — Tailwind 4 writes
      // bg-black/50 as oklab(… / 0.5) (card 53: an oklab chip read as opaque). No alpha → 1, transparent → 0.
      const alphaOf = (c) => {
        const s = String(c || "").trim();
        if (!s || s === "transparent") return s ? 0 : 1;
        const pct = (v) => parseFloat(v) * (v.endsWith("%") ? 0.01 : 1);
        let m = /\/\s*([\d.]+%?)\s*\)$/.exec(s);
        if (m) return pct(m[1]);
        m = /^rgba\(\s*[^,]+,[^,]+,[^,]+,\s*([\d.]+%?)\s*\)$/.exec(s);
        return m ? pct(m[1]) : 1;
      };
      const inkSkip = (el, r) => {
        const s = getComputedStyle(el);
        if (parseFloat(s.webkitTextStrokeWidth) > 0 || alphaOf(s.webkitTextFillColor) === 0) return "outlined text (stroke, no fill)";
        let op = alphaOf(s.color);
        for (let p = el; p && p !== document.body; p = p.parentElement) op *= Number(getComputedStyle(p).opacity);
        if (op < 0.35) return `faint text (opacity ${Math.round(op * 100)}%)`;
        if (!onSolidFill(el) && pics.some((q) => r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top)) return "text on an image";
        return null;
      };
      // Text leaves plus their parents: a text split into spans (logo "C" + "offee") is matched as a whole.
      const base = window.__textLeaves(section);
      const els = [...new Set([...base, ...base.map((e) => e.parentElement).filter((p) => p && section.contains(p) && p !== section && (p.textContent || "").trim().length <= 80)])];
      const leaves = els.map((el) => {
        const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ");
        const range = document.createRange(); range.selectNodeContents(el);
        const rr = range.getBoundingClientRect(), er = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        // Top of the text's first line box = what Figma calls the text node's y. The element box is not it:
        // a button or a link with padding / flex centering has its text lower than its own top.
        let top;
        if (/trim/.test(s.textBoxTrim || "") && !/none/.test(s.textBoxTrim || "")) {
          top = er.top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop); // trimmed box = Figma's trimmed box
        } else {
          const first = range.getClientRects()[0] || rr;
          const lh = parseFloat(s.lineHeight);
          top = Number.isFinite(lh) ? first.top - (lh - first.height) / 2 : first.top;
        }
        const lhPx = parseFloat(s.lineHeight);
        return {
          el, label: window.__label(el), t: norm(el.textContent || own),
          left: rr.left - sr.left - fx, right: rr.right - sr.left - fx,
          top: top - sr.top - fy,
          lh: Number.isFinite(lhPx) ? lhPx : (range.getClientRects()[0] || rr).height,
          skip: inkSkip(el, rr),
        };
      });
      const used = new Set();
      return texts.map((want) => {
        const t = norm(want.text);
        const ax = String(want.align || "LEFT").toUpperCase();
        const wx = ax === "CENTER" ? want.x + (want.w || 0) / 2 : ax === "RIGHT" ? want.x + (want.w || 0) : want.x;
        let best = null;
        for (const l of leaves) {
          if (used.has(l)) continue;
          const s = sim(t, l.t);
          if (s < 0.6) continue;
          const lx = ax === "CENTER" ? (l.left + l.right) / 2 : ax === "RIGHT" ? l.right : l.left;
          const dist = Math.hypot(lx - wx, l.top - want.y);
          // prefer the most similar text; among equally similar ones the nearest
          if (!best || s > best.s + 0.05 || (Math.abs(s - best.s) <= 0.05 && dist < best.dist)) best = { l, s, lx, dist };
        }
        if (!best) return { text: want.text, missing: true };
        used.add(best.l);
        return {
          text: want.text, found: best.l.t, label: best.l.label, dx: Math.round(best.lx - wx), dy: Math.round(best.l.top - want.y), x: Math.round(best.lx), y: Math.round(best.l.top),
          // unrounded, frame coordinates — for the glyph (ink) check
          raw: { left: best.l.left, right: best.l.right, top: best.l.top, lh: best.l.lh, bx: best.lx - wx, by: best.l.top - want.y, skip: best.l.skip },
          want: { x: want.x, y: want.y, w: want.w || best.l.right - best.l.left, align: ax },
        };
      });
    },
    { sid: id, texts: texts.filter((t) => t && t.text), fx: ab.frameX, fy: ab.frameY }
  );
  return found.map((r) => {
    if (r.missing) return { ...r, fail: `"${r.text}": not found in the section` };
    const off = [];
    if (Math.abs(r.dx) > TEXT_TOL) off.push(`x ${r.dx > 0 ? "+" : ""}${r.dx}`);
    if (Math.abs(r.dy) > TEXT_TOL) off.push(`y ${r.dy > 0 ? "+" : ""}${r.dy}`);
    return off.length ? { ...r, fail: `"${r.text}" is off by ${off.join(", ")} px (ours x ${r.x} y ${r.y})` } : r;
  });
}

// ---------- pixel diff (in a blank page, no extra deps) ----------
async function pixelDiff(oursB64, designB64, ab) {
  const page = await browser.newPage();
  const res = await page.evaluate(
    async ({ oursB64, designB64, fw, fx, fy }) => {
      const load = (b64) => new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = "data:image/png;base64," + b64; });
      const [ours, design] = await Promise.all([load(oursB64), load(designB64)]);
      // Compare only the part of our section where the Figma frame sits (fx, fy, fw wide).
      const W = Math.min(fw, ours.naturalWidth - fx);
      const dScale = W / design.naturalWidth;
      const dH = Math.round(design.naturalHeight * dScale);
      // Offset frame (narrower than the section): compare only the frame's height; section padding around it is ours.
      const oursH = fx || fy ? Math.min(ours.naturalHeight - fy, dH) : ours.naturalHeight - fy;
      const H = Math.max(oursH, dH);
      const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); return [c, x]; };
      const [, a] = mk(); a.drawImage(ours, fx, fy, W, oursH, 0, 0, W, oursH);
      // Transparent parts of the reference (header over a photo, frames without a fill) show OUR pixels
      // underneath, so only what Figma actually paints is compared.
      const [, b] = mk(); b.drawImage(ours, fx, fy, W, oursH, 0, 0, W, oursH); b.drawImage(design, 0, 0, W, dH);
      const [, t] = mk(); t.clearRect(0, 0, W, H); t.drawImage(design, 0, 0, W, dH);
      const T = t.getImageData(0, 0, W, dH).data;
      let clear = 0;
      for (let p = 3; p < T.length; p += 4) if (T[p] < 128) clear++;
      const transparentPct = (clear / (W * dH)) * 100;
      const A = a.getImageData(0, 0, W, H).data, B = b.getImageData(0, 0, W, H).data;
      const [outC, o] = mk();
      const img = o.createImageData(W, H), D = img.data;
      const BAND = 40, bands = new Array(Math.ceil(H / BAND)).fill(0);
      const CELL = 20, cols = Math.ceil(W / CELL), cells = new Uint32Array(cols * Math.ceil(H / CELL));
      let diff = 0;
      for (let p = 0; p < A.length; p += 4) {
        const d = Math.max(Math.abs(A[p] - B[p]), Math.abs(A[p + 1] - B[p + 1]), Math.abs(A[p + 2] - B[p + 2]));
        const g = (B[p] * 0.3 + B[p + 1] * 0.59 + B[p + 2] * 0.11) * 0.35 + 165; // faded design as background
        if (d > 40) {
          diff++;
          const i = p / 4, y = Math.floor(i / W), x = i % W;
          bands[Math.floor(y / BAND)]++;
          cells[Math.floor(y / CELL) * cols + Math.floor(x / CELL)]++;
          D[p] = 230; D[p + 1] = 30; D[p + 2] = 30;
        } else { D[p] = D[p + 1] = D[p + 2] = g; }
        D[p + 3] = 255;
      }
      o.putImageData(img, 0, 0);
      const top = bands
        .map((n, i) => ({ from: i * BAND, to: Math.min(H, (i + 1) * BAND), pct: (n / (W * BAND)) * 100 }))
        .filter((x) => x.pct >= 5)
        .sort((x, y) => y.pct - x.pct)
        .slice(0, 3);
      // Red zones: 20px cells with ≥ 8% red pixels, joined with their neighbours → bounding boxes.
      const hot = (k) => cells[k] >= CELL * CELL * 0.08;
      const seen = new Uint8Array(cells.length), zones = [];
      for (let k = 0; k < cells.length; k++) {
        if (seen[k] || !hot(k)) continue;
        const stack = [k]; seen[k] = 1;
        let x1 = Infinity, y1 = Infinity, x2 = -1, y2 = -1, n = 0;
        while (stack.length) {
          const c = stack.pop(), cx = c % cols, cy = Math.floor(c / cols);
          n += cells[c]; x1 = Math.min(x1, cx); x2 = Math.max(x2, cx); y1 = Math.min(y1, cy); y2 = Math.max(y2, cy);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
            const nx = cx + dx, ny = cy + dy, nk = ny * cols + nx;
            if (nx >= 0 && nx < cols && ny >= 0 && nk < cells.length && !seen[nk] && hot(nk)) { seen[nk] = 1; stack.push(nk); }
          }
        }
        zones.push({ x1: x1 * CELL, y1: y1 * CELL, x2: Math.min(W, (x2 + 1) * CELL), y2: Math.min(H, (y2 + 1) * CELL), n });
      }
      zones.sort((p, q) => q.n - p.n);
      return { pct: (diff / (W * H)) * 100, oursH, designH: dH, top, zones: zones.slice(0, 5), transparentPct, png: outC.toDataURL("image/png").split(",")[1] };
    },
    { oursB64, designB64, fw: ab.designWidth, fx: ab.frameX, fy: ab.frameY }
  );
  await page.close();
  return res;
}

// ---------- layout rules ----------
async function rules(page, width) {
  return page.evaluate(
    async ({ sid, width }) => {
      const section = document.getElementById(sid);
      const vw = document.documentElement.clientWidth;
      const issues = [];
      const all = [...section.querySelectorAll("*")].filter(window.__visible);

      // 1. horizontal overflow of the page caused by this section
      if (document.documentElement.scrollWidth > vw + 1) {
        const off = all.filter((el) => { const r = el.getBoundingClientRect(); return r.right > vw + 1 || r.left < -1; });
        const top = off.filter((el) => !off.some((o) => o !== el && o.contains(el))).slice(0, 3);
        if (top.length) issues.push(`overflow-x: ${top.map((el) => `${window.__label(el)} (right ${Math.round(el.getBoundingClientRect().right)})`).join(" | ")}`);
      }
      const texts = window.__textLeaves(section);
      // 2. text cut by an overflow-hidden/clip ancestor or by ellipsis.
      //    Text inside a horizontal scroller (carousel) that is just scrolled out of view is not "cut".
      const clipped = texts.filter((el) => {
        const r = el.getBoundingClientRect();
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const s = getComputedStyle(p);
          if (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) {
            const pr = p.getBoundingClientRect();
            if (r.right > pr.right + 1 || r.left < pr.left - 1) return false;
          }
          if (/(hidden|clip)/.test(s.overflowX + s.overflowY)) {
            const pr = p.getBoundingClientRect();
            if (r.right > pr.right + 1 || r.left < pr.left - 1 || r.bottom > pr.bottom + 1) return true;
          }
          if (p === section) break;
        }
        return el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow === "ellipsis";
      });
      if (clipped.length) issues.push(`text cut off: ${clipped.slice(0, 3).map(window.__label).join(" | ")}`);
      // 3. small text. [data-allow-small]: legal, captions, badges, short uppercase eyebrows (breakpoints.md → Type);
      //    text inside an aria-hidden="true" mockup (a drawn phone / dashboard UI) is decoration, not text to read.
      const small = texts.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 14 && !el.closest("[data-allow-small], [aria-hidden=true]"));
      if (small.length) issues.push(`text < 14px: ${small.slice(0, 3).map((el) => `${window.__label(el)} ${getComputedStyle(el).fontSize}`).join(" | ")}`);
      // 4. tap targets (touch widths only; inline links inside text are exempt). The hit area = the element box plus
      //    its absolutely positioned ::before / ::after when the element itself is positioned — the usual way to
      //    enlarge a small control (`relative` + `after:absolute after:-inset-y-1`); then it is the pseudo-element's
      //    containing block and the resolved insets are relative to its padding box. Any other pseudo-element is
      //    ignored (never hides a real problem).
      const hitBox = (el) => {
        const r = el.getBoundingClientRect();
        const box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, grown: false };
        const s = getComputedStyle(el);
        if (s.position === "static") return box;
        for (const which of ["::before", "::after"]) {
          const p = getComputedStyle(el, which);
          if (p.content === "none" || p.content === "normal" || p.display === "none" || p.position !== "absolute") continue;
          const [l, t, w, h] = [p.left, p.top, p.width, p.height].map(parseFloat);
          if (![l, t, w, h].every(Number.isFinite)) continue;
          const x = r.left + parseFloat(s.borderLeftWidth) + l, y = r.top + parseFloat(s.borderTopWidth) + t;
          if (x < box.left || y < box.top || x + w > box.right || y + h > box.bottom) box.grown = true;
          box.left = Math.min(box.left, x); box.top = Math.min(box.top, y);
          box.right = Math.max(box.right, x + w); box.bottom = Math.max(box.bottom, y + h);
        }
        return box;
      };
      if (width < 1024) {
        const tap = all.filter((el) => el.matches("a[href], button, input:not([type=hidden]), select, textarea, [role=button], summary"))
          .filter((el) => getComputedStyle(el).display !== "inline")
          // Not for people: honeypots / hidden controls (aria-hidden, inert, tabindex=-1 off-screen).
          .filter((el) => !el.closest("[aria-hidden=true], [inert]"))
          .filter((el) => { const r = el.getBoundingClientRect(); return !(el.tabIndex < 0 && (r.right <= 0 || r.left >= innerWidth)); })
          .map((el) => ({ el, b: hitBox(el) }))
          .filter(({ b }) => b.right - b.left < 44 || b.bottom - b.top < 44);
        if (tap.length) issues.push(`tap target < 44px: ${tap.slice(0, 3).map(({ el, b }) => { const r = el.getBoundingClientRect(); return `${window.__label(el)} ${Math.round(r.width)}×${Math.round(r.height)}${b.grown ? ` (hit area ${Math.round(b.right - b.left)}×${Math.round(b.bottom - b.top)})` : ""}`; }).join(" | ")}`);
      }
      // 4b. pointer cursor on everything clickable (mouse widths only). Tailwind v4 gives buttons cursor: default.
      if (width >= 1024) {
        const noPointer = all
          .filter((el) => el.matches("a[href], button:not(:disabled), [role=button], summary, label[for], select, input[type=submit], input[type=button], input[type=checkbox], input[type=radio]"))
          .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; }) // skip sr-only labels
          .filter((el) => getComputedStyle(el).cursor !== "pointer");
        if (noPointer.length) issues.push(`no pointer cursor (clickable): ${noPointer.slice(0, 4).map(window.__label).join(" | ")}`);
      }
      // 5. overlapping texts
      const pairs = [];
      const list = texts.filter((el) => !el.closest("[data-allow-overlap]")).slice(0, 200);
      for (let i = 0; i < list.length && pairs.length < 3; i++) {
        for (let j = i + 1; j < list.length && pairs.length < 3; j++) {
          const a = list[i], b = list[j];
          if (a.contains(b) || b.contains(a)) continue;
          const r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
          const ix = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left);
          const iy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top);
          if (ix > 2 && iy > 2 && ix * iy > 16) pairs.push(`${window.__label(a)} × ${window.__label(b)}`);
        }
      }
      if (pairs.length) issues.push(`overlapping text: ${pairs.join(" | ")}`);
      // 6. upscaled (blurry) images. With srcset, img.naturalWidth is density-corrected (e.g. a 2560px original served
      //    for a 3840w candidate reports 1706), so the real pixel width is read from the file itself (cached request).
      const realWidth = (i) => new Promise((done) => {
        if (!i.srcset) return done(i.naturalWidth);
        const probe = new Image();
        probe.onload = () => done(probe.naturalWidth);
        probe.onerror = () => done(i.naturalWidth);
        probe.src = i.currentSrc || i.src;
      });
      const up = [];
      for (const i of [...section.querySelectorAll("img")].filter(window.__visible)) {
        if (!i.naturalWidth) continue;
        const w = await realWidth(i);
        const shown = i.getBoundingClientRect().width;
        if (shown > w * 1.05) up.push(`${decodeURIComponent(i.currentSrc || i.src).split("/").pop().slice(0, 40)} ${w}px→${Math.round(shown)}px`);
      }
      if (up.length) issues.push(`image upscaled: ${up.slice(0, 2).join(" | ")}`);
      // 7. invisible blocks (stuck enter animation)
      const ghost = [...section.querySelectorAll("*")].filter((el) => { const r = el.getBoundingClientRect(); return r.height > 40 && Number(getComputedStyle(el).opacity) < 0.05; });
      if (ghost.length) issues.push(`invisible (opacity 0): ${ghost.slice(0, 2).map(window.__label).join(" | ")}`);
      // 8. uneven wrap (responsive-patterns rule 10): one repeated component (≥ 3, same tag + classes) in a wrapping
      //    flex row that breaks into rows of different counts (3 + 1) or whose columns don't line up. Chips (items
      //    with text only — free length) and [data-allow-wrap] (the design draws the wrap) are exempt.
      const wraps = [];
      for (const el of all) {
        const s = getComputedStyle(el);
        if (!s.display.includes("flex") || s.flexWrap === "nowrap" || s.flexDirection.startsWith("column")) continue;
        if (el.closest("[data-allow-wrap]")) continue;
        const kids = [...el.children].filter(window.__visible);
        if (kids.length < 3) continue;
        const sig = (k) => `${k.tagName}|${typeof k.className === "string" ? k.className.trim() : ""}`;
        if (new Set(kids.map(sig)).size !== 1) continue;
        if (kids.every((k) => k.children.length === 0)) continue;
        const lines = [];
        for (const k of kids) {
          const r = k.getBoundingClientRect();
          let line = lines.find((l) => Math.abs(l.top - r.top) <= 2);
          if (!line) lines.push((line = { top: r.top, lefts: [] }));
          line.lefts.push(Math.round(r.left));
        }
        if (lines.length < 2) continue;
        const counts = lines.map((l) => l.lefts.length);
        const sameCount = counts.every((c) => c === counts[0]);
        const aligned = sameCount && lines.every((l) => l.lefts.every((x, i) => Math.abs(x - lines[0].lefts[i]) <= 2));
        if (!aligned) wraps.push(`${window.__label(el)} rows ${counts.join(" + ")}${sameCount ? " (columns don't line up)" : ""}`);
      }
      if (wraps.length) issues.push(`uneven wrap (use grid — responsive-patterns rule 10): ${wraps.slice(0, 3).join(" | ")}`);
      return issues;
    },
    { sid: id, width }
  );
}

// ---------- hover states (design width, mouse) ----------
// Every button / link should visibly react to the mouse (color, background, opacity, underline, shadow, transform…),
// even when Figma has no hover state drawn.
async function hoverCheck(page) {
  const SEL = "a[href], button:not(:disabled), [role=button]";
  const handles = await page.$$(`#${id} :is(${SEL})`);
  const look = (el) => {
    const pick = (e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor, s.opacity, s.textDecorationLine, s.boxShadow, s.transform, s.borderColor, s.filter, s.outlineStyle].join("|"); };
    return [pick(el), ...[...el.querySelectorAll("*")].slice(0, 6).map(pick)].join("#");
  };
  const none = [];
  for (const h of handles.slice(0, 16)) {
    const visible = await h.evaluate((el) => window.__visible(el));
    if (!visible) continue;
    const before = await h.evaluate(look);
    try { await h.hover({ timeout: 1500 }); } catch { continue; }
    await page.waitForTimeout(30);
    const after = await h.evaluate(look);
    if (before === after) none.push(await h.evaluate((el) => window.__label(el)));
    await page.mouse.move(0, 0);
  }
  return none;
}

// ---------- glyph (ink) check: where the letters land, Figma PNG vs our shot ----------
// What a PerfectPixel overlay shows and the element boxes don't. For every found text of spec.texts: the bounding box
// of the glyph pixels ("ink") inside its first line, in the Figma PNG and in our shot. Δbox = where the text box sits
// (layout), Δink in box = where the letters sit inside it (text style). Built from ink-compare (Hofmann, 2026-11-30):
// ink = |ΔR|+|ΔG|+|ΔB| > 90 against the colour at the search area's top-left; search area = line box + 4 px
// (2 px for glyph elements); a transparent Figma PNG is composited over the section's background first (else faint
// anti-aliased pixels count as ink and Figma looks ~1 px wider).
const INK_PAD = 4, INK_EL_PAD = 2;
async function inkCheck(oursB64, designB64, ab, bg, texts, glyphs) {
  const page = await browser.newPage();
  const res = await page.evaluate(
    async ({ oursB64, designB64, fx, fy, bg, texts, glyphs, PAD, EL_PAD }) => {
      const load = async (b64, fill) => {
        const img = new Image();
        img.src = "data:image/png;base64," + b64;
        await img.decode();
        const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight);
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (fill) { ctx.fillStyle = fill; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, c.width, c.height);
      };
      const [L, F] = [await load(oursB64), await load(designB64, bg)];
      // ink box inside [x, y, w, h] + pad; null = no ink; full = ink fills the whole area (text on a photo / chip)
      const ink = (im, [bx, by, bw, bh], pad) => {
        const x0 = Math.max(0, Math.floor(bx - pad)), y0 = Math.max(0, Math.floor(by - pad));
        const x1 = Math.min(im.width - 1, Math.ceil(bx + bw + pad)), y1 = Math.min(im.height - 1, Math.ceil(by + bh + pad));
        if (x1 <= x0 || y1 <= y0) return null;
        const at = (x, y) => (y * im.width + x) * 4;
        const b0 = at(x0, y0), bgc = [im.data[b0], im.data[b0 + 1], im.data[b0 + 2]];
        let l = 1e9, t = 1e9, r = -1, b = -1;
        const cols = new Uint8Array(x1 - x0 + 1);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const i = at(x, y);
          if (Math.abs(im.data[i] - bgc[0]) + Math.abs(im.data[i + 1] - bgc[1]) + Math.abs(im.data[i + 2] - bgc[2]) > 90) {
            if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; cols[x - x0] = 1;
          }
        }
        if (r < 0) return null;
        // glyph runs: columns of ink separated by ≥ 3 empty columns ("01" · "/" · "04")
        const runs = [];
        let start = -1, gap = 0;
        cols.forEach((v, i) => {
          if (v) { if (start < 0) start = i; gap = 0; }
          else if (start >= 0 && ++gap >= 3) { runs.push(`${start + x0}–${i - gap + x0}`); start = -1; gap = 0; }
        });
        if (start >= 0) runs.push(`${start + x0}–${cols.length - 1 - gap + x0}`);
        const full = l <= x0 + 1 && r >= x1 - 1 && t <= y0 + 1 && b >= y1 - 1;
        return { l, t, r: r + 1, b: b + 1, runs, full };
      };
      const anchor = (box, align) => (align === "CENTER" ? (box.l + box.r) / 2 : align === "RIGHT" ? box.r : box.l);
      const rows = texts.map((tx) => {
        const { raw, want } = tx;
        if (raw.skip) return { text: tx.text, skip: raw.skip };
        // Figma PNG = frame coordinates; our shot = section coordinates (frame + fx / fy)
        const f = ink(F, [want.x, want.y, want.w, raw.lh], PAD);
        const v = ink(L, [raw.left + fx, raw.top + fy, raw.right - raw.left, raw.lh], PAD);
        if (!f || !v) return { text: tx.text, skip: "no ink found (text on an image, or colour too close to the background)" };
        if (f.full || v.full) return { text: tx.text, skip: "text on an image or a chip — ink not separable" };
        const vf = { l: v.l - fx, r: v.r - fx, t: v.t - fy, b: v.b - fy };
        const absX = anchor(vf, want.align) - anchor(f, want.align), absY = vf.t - f.t;
        return {
          text: tx.text,
          boxX: raw.bx, boxY: raw.by,
          inX: Math.round(absX - raw.bx), inY: Math.round(absY - raw.by),
          dw: (v.r - v.l) - (f.r - f.l),
          runs: `fig ${f.runs.join(", ")} · ours ${v.runs.map((s) => s.replace(/\d+/g, (n) => String(n - fx))).join(", ")}`,
        };
      });
      const els = glyphs.map((g) => {
        const f = ink(F, [g.fx, g.fy, g.fw, g.fh], EL_PAD);
        const v = ink(L, [g.x + fx, g.y + fy, g.w, g.h], EL_PAD);
        if (!f || !v || f.full || v.full) return { key: g.key, skip: true };
        return {
          key: g.key,
          inX: Math.round((v.l - fx - g.x) - (f.l - g.fx)), inY: Math.round((v.t - fy - g.y) - (f.t - g.fy)),
          dw: (v.r - v.l) - (f.r - f.l), dh: (v.b - v.t) - (f.b - f.t),
        };
      });
      return { rows, els };
    },
    { oursB64, designB64, fx: ab.frameX, fy: ab.frameY, bg, texts, glyphs, PAD: INK_PAD, EL_PAD: INK_EL_PAD }
  );
  await page.close();
  return res;
}

// Levels: box off ≥ 1 px → issue (layout, always fixable); letters off ≥ 2 px inside a box in place → issue (text
// style); letters ±1 → info (Figma and Chrome render the same font differently); text on an image → skipped.
// spec "_inkAccepted": { "<text start>": "<reason>" } — set only after the user's yes (Decisions) — turns a text's
// ink issues into info. Texts already off by > 3 px are reported by the text map and not repeated here.
const normInk = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
async function inkReport(page, buf, ab, spec, textRes) {
  if (!spec || !existsSync(ab.png)) return [];
  const found = (textRes ?? []).filter((r) => r.raw && Math.abs(r.dx) <= TEXT_TOL && Math.abs(r.dy) <= TEXT_TOL);
  // texts the text map already reports (off > 3 px) — named, so the counts below add up
  const farOff = (textRes ?? []).filter((r) => r.raw && !(Math.abs(r.dx) <= TEXT_TOL && Math.abs(r.dy) <= TEXT_TOL)).map((r) => `"${r.text.slice(0, 30)}"`);
  const { bg, glyphs } = await page.evaluate(
    ({ sid, els, fx, fy }) => {
      const sec = document.getElementById(sid);
      let e = sec, bg = "";
      while (e && /^(rgba\(0, 0, 0, 0\)|transparent)$/.test((bg = getComputedStyle(e).backgroundColor))) e = e.parentElement;
      if (!e) bg = "#ffffff";
      const sr = sec.getBoundingClientRect();
      const glyphs = [];
      // glyph elements: small spec elements with a full box whose element is an SVG (or holds only an SVG)
      for (const [key, w] of Object.entries(els)) {
        if (![w.x, w.y, w.w, w.h].every((n) => typeof n === "number") || w.w > 64 || w.h > 64) continue;
        const el = sec.querySelector(`[data-spec="${key}"]`);
        if (!el) continue;
        const isGlyph = el.tagName.toLowerCase() === "svg" || (!(el.textContent || "").trim() && !!el.querySelector("svg"));
        if (!isGlyph) continue;
        const r = el.getBoundingClientRect();
        glyphs.push({ key, x: r.left - sr.left - fx, y: r.top - sr.top - fy, w: r.width, h: r.height, fx: w.x, fy: w.y, fw: w.w, fh: w.h });
      }
      return { bg, glyphs };
    },
    { sid: id, els: spec.elements ?? {}, fx: ab.frameX, fy: ab.frameY }
  );
  if (!found.length && !glyphs.length) return [];
  const { rows, els } = await inkCheck(buf.toString("base64"), readFileSync(ab.png).toString("base64"), ab, bg, found, glyphs);
  const accepted = spec._inkAccepted && typeof spec._inkAccepted === "object" ? spec._inkAccepted : {};
  const acceptedFor = (text) => {
    const n = normInk(text);
    const k = Object.keys(accepted).find((a) => normInk(a) && n.startsWith(normInk(a)));
    return k ? accepted[k] : null;
  };
  const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
  const r1 = (n) => Math.round(n * 10) / 10;
  const issues = [], noise = [], wide = [], acc = [], skipped = [];
  let exact = 0;
  for (const r of rows) {
    const q = `"${r.text.slice(0, 30)}"`;
    if (r.skip) { skipped.push(`${q} (${r.skip})`); continue; }
    const bx = r1(r.boxX), by = r1(r.boxY);
    const probs = [];
    if (Math.abs(bx) >= 1 || Math.abs(by) >= 1)
      probs.push(`box ${[Math.abs(bx) >= 1 ? `x ${sign(bx)}` : "", Math.abs(by) >= 1 ? `y ${sign(by)}` : ""].filter(Boolean).join(" ")} → layout around the text (padding, gap, a height above)`);
    if (Math.abs(r.inX) >= 2 || Math.abs(r.inY) >= 2)
      probs.push(`letters ${[Math.abs(r.inX) >= 2 ? `x ${sign(r.inX)}` : "", Math.abs(r.inY) >= 2 ? `y ${sign(r.inY)}` : ""].filter(Boolean).join(" ")} inside the box → text style (line height, letter-spacing, tabular-nums, a glyph the font lacks)${Math.abs(r.inX) >= 2 ? ` · glyph runs ${r.runs}` : ""}`);
    if (probs.length) {
      const why = acceptedFor(r.text);
      if (why) acc.push(`${q} (${why})`);
      else issues.push(`   - ink ${q}: ${probs.join("; ")}`);
      continue;
    }
    if (Math.abs(r.inX) === 1 || Math.abs(r.inY) === 1) noise.push(q);
    else exact++;
    if (Math.abs(r.dw) >= 2) wide.push(`${q} ${sign(r.dw)}`);
  }
  for (const g of els) {
    if (g.skip) { skipped.push(`[${g.key}]`); continue; }
    if (Math.abs(g.inX) >= 2 || Math.abs(g.inY) >= 2 || Math.abs(g.dw) >= 2 || Math.abs(g.dh) >= 2) {
      const why = acceptedFor(g.key);
      const msg = `glyph [${g.key}]: offset x ${sign(g.inX)} y ${sign(g.inY)}, size ${sign(g.dw)} × ${sign(g.dh)} vs Figma → use the glyph outline exported from Figma (figma-mapping.md → Text)`;
      if (why) acc.push(`[${g.key}] (${why})`);
      else issues.push(`   - ink ${msg}`);
    } else exact++;
  }
  const checked = rows.length + els.length - skipped.length;
  const out = [`   ink: ${exact}/${checked} exact · ${noise.length} ±1 · ${issues.length} off${skipped.length ? ` · ${skipped.length} skipped` : ""}`];
  out.push(...issues);
  if (noise.length) out.push(`   ink ±1 (Figma / Chrome font rendering, not counted): ${noise.slice(0, 6).join(", ")}${noise.length > 6 ? ` … +${noise.length - 6}` : ""}`);
  if (wide.length) out.push(`   ink width differs ≥ 2 px (info — rendering on a long line, or a different wrap / digit): ${wide.slice(0, 6).join(", ")}`);
  if (acc.length) out.push(`   ink accepted (_inkAccepted in the spec): ${acc.join(", ")}`);
  if (skipped.length) out.push(`   ink skipped: ${skipped.slice(0, 6).join(", ")}${skipped.length > 6 ? ` … +${skipped.length - 6}` : ""}`);
  if (farOff.length) out.push(`   ink not checked (already off > ${TEXT_TOL} px in the text map above): ${farOff.join(", ")}`);
  return out;
}

// ---------- page mode ----------
// Positions of all sections from design/page.json. y in the map is relative to the top of the design frame.
async function pagePositions(page, ids) {
  return page.evaluate((ids) => {
    const out = {};
    for (const sid of ids) {
      const el = document.getElementById(sid);
      if (!el) { out[sid] = null; continue; }
      const r = el.getBoundingClientRect();
      out[sid] = {
        top: Math.round(r.top + window.scrollY), bottom: Math.round(r.bottom + window.scrollY), h: Math.round(r.height),
        rawTop: r.top + window.scrollY, rawH: r.height,
      };
    }
    return out;
  }, ids);
}

// Line A: the same page in a window with a classic (desktop Windows) scrollbar. Playwright hides scrollbars by default,
// so everything above sees a page as wide as the window; a real desktop window is ~15 px wider than its page. Fluid
// sizes in vw count that scrollbar (a 768 page sized as 783); in cqi (the @container wrapper) they don't. Sections
// must stay where they are. null = scrollbars overlay here (macOS default), nothing to compare.
let sbBrowser = null;
async function scrollbarPositions(width, ids) {
  sbBrowser ??= await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), ignoreDefaultArgs: ["--hide-scrollbars"] });
  const context = await sbBrowser.newContext({ viewport: { width, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
  const sb = await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth);
  if (sb <= 0) { await context.close(); return null; }
  await page.setViewportSize({ width: width + sb, height: 1000 }); // page width = the artboard again
  await page.addStyleTag({ content: FREEZE_CSS });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(250);
  const pos = await pagePositions(page, ids);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  await context.close();
  return { sb, clientWidth, pos };
}

async function runPage() {
  const TOLP = 2;
  let issues = 0;
  console.log(`PAGE — ${url} — maps: ${pageMaps.map((m) => `${m.width} (${m.path}, ${(m.map.sections ?? []).filter((s) => s && !s.overlay).length} sections)`).join(", ")}`);
  const notBuilt = new Set();

  for (const width of widths) {
    // The artboard's own map gives exact positions; other widths take order, sections and gaps from the nearest map.
    const exact = pageMaps.find((m) => m.width === width);
    const near = exact ?? [...pageMaps].sort((a, b) => Math.abs(a.width - width) - Math.abs(b.width - width) || b.width - a.width)[0];
    const all = (near.map.sections ?? []).filter((s) => s && s.id);
    const flow = all.filter((s) => !s.overlay);
    const { context, page } = await preparePage(width);
    const pos = await pagePositions(page, all.map((s) => s.id));
    const built = flow.filter((s) => pos[s.id]);
    for (const s of flow) if (!pos[s.id]) notBuilt.add(s.id);
    const lines = [];

    // DOM order must follow the design order.
    const order = [...built].sort((a, b) => pos[a.id].top - pos[b.id].top).map((s) => s.id);
    const want = built.map((s) => s.id);
    if (order.join() !== want.join()) lines.push(`   - order: ours ${order.join(" → ")} ≠ design ${want.join(" → ")}`);

    if (exact) {
      // Exact positions. Report the first section where the difference appears — everything below shifts with it.
      let firstOff = null;
      const rows = [];
      for (const s of built) {
        const d = pos[s.id].top - Number(s.y);
        rows.push(`${s.id} ${lineA ? fmtPx(pos[s.id].rawTop) : pos[s.id].top}/${s.y}${Math.abs(d) > TOLP ? ` (${d > 0 ? "+" : ""}${d})` : ""}`);
        if (Math.abs(d) > TOLP && !firstOff) firstOff = { s, d };
      }
      lines.unshift(`   y ours/design: ${rows.join(" · ")}`);
      if (lineA) {
        // Whole pixels: name the section where the fraction starts — its own height, or the gap before it.
        const start = built.find((s) => isFrac(pos[s.id].rawH) || isFrac(pos[s.id].rawTop));
        if (start) {
          const p = pos[start.id];
          const where = isFrac(p.rawTop)
            ? `${start.id} top ${fmtPx(p.rawTop)} (design ${start.y}) — the gap before ${start.id} (or an overlay / section not in the map above it)`
            : `${start.id} height ${fmtPx(p.rawH)} (design ${start.height}) — inside ${start.id}`;
          lines.push(`   - not whole px from ${start.id}: ${where}; every section below sits on a fraction (glyphs move to another pixel row). Look for an unrounded line height, spacing clamp() or media ratio (breakpoints.md → Whole pixels)`);
        }
        const sbRun = await scrollbarPositions(width, built.map((s) => s.id));
        if (!sbRun) lines.push(`   scrollbar check skipped: scrollbars overlay the page in this browser`);
        else {
          const drift = built.find((s) => sbRun.pos[s.id] && Math.abs(sbRun.pos[s.id].rawTop - pos[s.id].rawTop) > 1);
          if (drift) {
            const d = sbRun.pos[drift.id].rawTop - pos[drift.id].rawTop;
            lines.push(`   - with a ${sbRun.sb} px scrollbar (window ${width + sbRun.sb}, page ${sbRun.clientWidth}) ${drift.id} moves ${d > 0 ? "+" : ""}${fmtPx(d)} px: fluid sizes in vw count the scrollbar — use cqi inside the @container wrapper (breakpoints.md → Fluid size formula)`);
          } else lines.push(`   scrollbar ${sbRun.sb} px: same positions ✓`);
        }
      }
      if (firstOff) {
        const i = built.indexOf(firstOff.s);
        const prev = built[i - 1];
        const why = prev
          ? `gap after ${prev.id}: ours ${pos[firstOff.s.id].top - pos[prev.id].bottom} ≠ design ${firstOff.s.gapBefore ?? Number(firstOff.s.y) - (Number(prev.y) + Number(prev.height))}` +
            (Math.abs(pos[prev.id].h - Number(prev.height)) > TOLP ? `; ${prev.id} height ours ${pos[prev.id].h} ≠ design ${prev.height}` : "")
          : "first section starts at the wrong place";
        lines.push(`   - ${firstOff.s.id} starts at y ${pos[firstOff.s.id].top} ≠ design ${firstOff.s.y} (${firstOff.d > 0 ? "+" : ""}${firstOff.d}px): ${why}`);
      }
    }

    // Every width: no overlaps; sections with a gap in Figma must not touch.
    for (let i = 1; i < built.length; i++) {
      const prev = built[i - 1], cur = built[i];
      if (flow.indexOf(cur) !== flow.indexOf(prev) + 1) continue; // a section between them is not built yet
      const gap = pos[cur.id].top - pos[prev.id].bottom;
      const designGap = cur.gapBefore ?? Number(cur.y) - (Number(prev.y) + Number(prev.height));
      if (gap < -1) lines.push(`   - ${cur.id} overlaps ${prev.id} by ${-gap}px`);
      else if (designGap > 0 && gap <= 0) lines.push(`   - ${cur.id} touches ${prev.id}: gap 0, design ${designGap}px (mt-section-* missing?)`);
    }

    const bad = lines.some((l) => l.startsWith("   - "));
    issues += lines.filter((l) => l.startsWith("   - ")).length;
    console.log(`[${width}] ${bad ? "ISSUES" : "OK"} · ${built.length}/${flow.length} sections on the page${exact ? ` · exact y from ${exact.path}` : pageMaps.length > 1 ? ` · rules by ${near.path}` : ""}`);
    for (const l of lines) console.log(l);
    await context.close();
  }
  if (notBuilt.size) console.log(`Not built yet (skipped): ${[...notBuilt].join(", ")}`);
  await browser.close();
  if (sbBrowser) await sbBrowser.close();
  console.log(issues ? `RESULT: ${issues} issue(s)` : "RESULT: OK");
  process.exit(issues ? 1 : 0);
}
if (pageMode) await runPage();

// ---------- run ----------
let total = 0;
const atDesign = {}; // widths of spec elements at the primary artboard, for the "stretch" rule
const fontAtDesign = {}; // font sizes of spec texts at the primary artboard, for the Wide: grow "did not grow" rule

// Longest line of every text block in the section, in characters (word boxes grouped by line). Blocks = the nearest
// non-inline ancestor of each text node; hidden and aria-hidden text skipped. Used above the widest artboard.
async function lineLengths(page) {
  return page.evaluate((sid) => {
    const section = document.getElementById(sid);
    const blocks = new Map();
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      let b = n.parentElement;
      if (!b || b.closest('[aria-hidden="true"]') || !window.__visible(b)) continue;
      while (b !== section && getComputedStyle(b).display.startsWith("inline")) b = b.parentElement;
      // a line that never wraps (marquee, one-line label) is not a paragraph: its length is the design's choice
      if (/^(nowrap|pre)$/.test(getComputedStyle(b).whiteSpace) || /^(nowrap|pre)$/.test(getComputedStyle(n.parentElement).whiteSpace)) continue;
      if (!blocks.has(b)) blocks.set(b, []);
      blocks.get(b).push(n);
    }
    const out = [];
    for (const [b, nodes] of blocks) {
      const lines = []; // { top, chars }
      const lh = parseFloat(getComputedStyle(b).lineHeight) || parseFloat(getComputedStyle(b).fontSize) * 1.2;
      let words = 0;
      for (const n of nodes) {
        for (const m of n.textContent.matchAll(/\S+/g)) {
          if (++words > 3000) break;
          const r = document.createRange();
          r.setStart(n, m.index);
          r.setEnd(n, m.index + m[0].length);
          const rect = r.getClientRects()[0];
          if (!rect || !rect.width) continue;
          let line = lines.find((l) => Math.abs(l.top - rect.top) < lh / 2);
          if (!line) lines.push((line = { top: rect.top, chars: -1 }));
          line.chars += m[0].length + 1; // + the space before it (−1 start)
        }
      }
      if (!lines.length) continue;
      const max = Math.max(...lines.map((l) => l.chars));
      const label = (b.dataset.spec || b.textContent.trim().slice(0, 28)).replace(/\s+/g, " ");
      out.push({ label, max, lines: lines.length });
    }
    return out.sort((a, c) => c.max - a.max);
  }, id);
}
// Forms in the section (forms.md): submit each one empty and compare positions before / after — an error that
// appears must not move anything (0 px). Requests to /api/ are blocked during the check, so a form that happens to
// be valid when empty sends nothing. Error texts (the targets of aria-describedby) must stay on one line.
async function formCheck(page) {
  const hasForm = await page.evaluate((sid) => !!document.getElementById(sid)?.querySelector("form"), id);
  if (!hasForm) return { issues: [], info: "" };
  await page.route("**/api/**", (r) => r.abort());
  const snap = () =>
    page.evaluate((sid) => {
      const section = document.getElementById(sid);
      const slots = new Set();
      for (const c of section.querySelectorAll("[aria-describedby]"))
        for (const ref of c.getAttribute("aria-describedby").split(/\s+/)) slots.add(ref);
      const out = {};
      let i = 0;
      for (const el of section.querySelectorAll("input, textarea, select, button, label, a, h1, h2, h3, h4, h5, h6, p, [data-spec]")) {
        if (slots.has(el.id) || el.closest('[aria-hidden="true"]') || el.getAttribute("role") === "status" || el.getAttribute("role") === "alert" || !window.__visible(el)) continue;
        const r = el.getBoundingClientRect();
        const key = el.dataset.spec || el.id || `${el.tagName.toLowerCase()}#${i}`;
        i++;
        out[key] = { x: r.left, y: r.top + window.scrollY, h: r.height };
      }
      const s = section.getBoundingClientRect();
      out["(section height)"] = { x: 0, y: 0, h: s.height };
      return out;
    }, id);
  const before = await snap();
  const forms = await page.evaluate((sid) => {
    const fs = [...document.getElementById(sid).querySelectorAll("form")];
    for (const f of fs) f.requestSubmit();
    return fs.length;
  }, id);
  await page.waitForTimeout(400);
  const after = await snap();
  const out = [];
  const moved = Object.entries(before)
    .filter(([k, b]) => after[k] && (Math.abs(after[k].y - b.y) > 0.5 || Math.abs(after[k].x - b.x) > 0.5 || Math.abs(after[k].h - b.h) > 0.5))
    .map(([k, b]) => `${k} ${k === "(section height)" ? `${Math.round(b.h)}→${Math.round(after[k].h)}` : `${after[k].y - b.y > 0 ? "+" : ""}${Math.round((after[k].y - b.y) * 10) / 10}px`}`);
  if (moved.length)
    out.push(`form errors move the layout (${forms} form(s) submitted empty): ${moved.slice(0, 4).join(", ")}${moved.length > 4 ? ` … +${moved.length - 4}` : ""} — always-rendered error slot (forms.md)`);
  const wraps = await page.evaluate((sid) => {
    const res = [];
    const section = document.getElementById(sid);
    for (const c of section.querySelectorAll("[aria-describedby]"))
      for (const ref of c.getAttribute("aria-describedby").split(/\s+/)) {
        const el = document.getElementById(ref);
        if (!el || !el.textContent.trim()) continue;
        const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
        const rects = [...el.getClientRects()];
        const r = el.getBoundingClientRect();
        if (r.height > lh * 1.5 || rects.length > 1) res.push(`"${el.textContent.trim().slice(0, 32)}"`);
      }
    return res;
  }, id);
  if (wraps.length) out.push(`error text wraps to 2+ lines: ${wraps.slice(0, 3).join(", ")} — shorten it in content/site.ts or lib/schemas.ts (forms.md)`);
  const shown = await page.evaluate((sid) => {
    const section = document.getElementById(sid);
    const ids = new Set();
    for (const c of section.querySelectorAll("[aria-describedby]")) for (const ref of c.getAttribute("aria-describedby").split(/\s+/)) ids.add(ref);
    return [...ids].filter((i) => document.getElementById(i)?.textContent.trim()).length;
  }, id);
  await page.unroute("**/api/**");
  // Always say that the forms were checked — a clean run is otherwise silent.
  const info = `forms: ${forms} submitted empty, ${shown} error(s) shown — ${moved.length ? "layout moved" : "nothing moved"}${wraps.length ? "" : ", all on one line"}`;
  return { issues: out, info };
}

const ruleHits = {}; // rule issue text -> widths where it occurred
const abLabel = (a) =>
  `${a.viewport} (${a.dir}/${a.frameX || a.frameY || a.designWidth !== a.viewport ? `, frame ${a.designWidth}px at x${a.frameX} y${a.frameY}` : ""}${a.spec ? "" : ", no spec"})`;
console.log(`SECTION ${id} — ${url} — artboards: ${artboards.map(abLabel).join(", ")}${copyUpdated ? " — copy updated" : ""}`);
// Notes starting with "!" (wrong page, duplicate id) count as issues: the run would otherwise look clean.
for (const n of notes) {
  console.log(`   ${n.startsWith("!") ? "- " + n.slice(2) : n}`);
  if (n.startsWith("!")) total++;
}

for (const width of widths) {
  const ab = byWidth.get(width); // the artboard checked at this width, if any
  const spec = ab?.spec;
  const { context, page, section } = await preparePage(width);
  if (!section) {
    console.log(`[${width}] NOT FOUND: no element with id="${id}"`);
    total++;
    await context.close();
    continue;
  }
  const shot = join(OUT, `${id}-${width}.png`);
  // Visible images that are not painted yet: wait once more, then name them — their pixel diff % is not reliable.
  const unpainted = () =>
    page.evaluate((sid) => {
      const el = document.getElementById(sid);
      return [...el.querySelectorAll("img")]
        .filter((i) => window.__visible(i) && (!i.complete || i.naturalWidth === 0))
        .map((i) => decodeURIComponent((i.currentSrc || i.src).split("/").pop().split("?")[0] || i.alt || "img").slice(0, 40));
    }, id);
  let notPainted = await unpainted();
  if (notPainted.length) {
    await page.waitForTimeout(1500);
    notPainted = await unpainted();
  }
  const buf = await section.screenshot({ path: shot });
  const lines = [];
  let textRes = null; // found texts (with unrounded boxes) — reused by the glyph check

  if (ab) {
    if (spec?.elements) {
      const keys = Object.keys(spec.elements);
      const m = await measure(page, keys);
      if (ab.primary)
        for (const k of keys)
          if (m[k]) {
            atDesign[k] = m[k].w;
            if (m[k].isText) fontAtDesign[k] = m[k].fontSize;
          }
      const { checks, fails } = compareSpec(spec.elements, m, ab);
      lines.push(`spec ${checks - fails.length}/${checks} OK`);
      for (const f of fails.slice(0, 12)) lines.push(`   - ${f}`);
      if (fails.length > 12) lines.push(`   … and ${fails.length - 12} more`);
      total += fails.length;
      if (lineA) {
        // Whole pixels: a fractional height of the section = an issue (the drift starts inside it);
        // fractional boxes inside are listed as info — a centred item may sit on .5 in Figma too.
        const own = m[id] ?? (await measure(page, [id]))[id];
        // A fractional top comes from a section above — info here, the issue belongs to --page.
        const sec = [];
        if (own && isFrac(own.rawH)) sec.push(`height ${fmtPx(own.rawH)}`);
        if (own && isFrac(own.rawY)) lines.push(`   section top ${fmtPx(own.rawY)} is not whole px — the fraction comes from above: run --page`);
        // Figma itself has .5 for a centred item (burger y 34.5): the same fraction in the spec is no finding
        const fracOf = (v) => v - Math.floor(v);
        const sameFrac = (ours, design) =>
          typeof design === "number" && Math.abs(fracOf(ours) - fracOf(design)) < 0.02;
        const inner = keys
          .filter((k) => k !== id && m[k])
          .flatMap((k) => {
            const want = spec.elements[k] ?? {};
            return [
              isFrac(m[k].rawY) && !sameFrac(m[k].rawY, typeof want.y === "number" ? want.y + ab.frameY : undefined) ? `${k} y ${fmtPx(m[k].rawY)}` : null,
              isFrac(m[k].rawH) && !sameFrac(m[k].rawH, want.h) ? `${k} h ${fmtPx(m[k].rawH)}` : null,
            ];
          })
          .filter(Boolean);
        if (sec.length) {
          lines.push(`   - not whole px: ${id} ${sec.join(", ")} — Figma draws whole px; look for an unrounded line height, spacing clamp() or media ratio (breakpoints.md → Whole pixels)`);
          total++;
        }
        if (inner.length) lines.push(`   fractional inside (whole in Figma? same causes): ${inner.slice(0, 8).join(" · ")}${inner.length > 8 ? ` … +${inner.length - 8}` : ""}`);
      }
    }
    if (copyUpdated) {
      // /client-copy rewrote this section's rendered texts on purpose (the mark is set in step 4 of that skill):
      // the design is no longer the truth for the words, so the text map is skipped — geometry and rules still run.
      lines.push(`${lines.length ? "   " : ""}texts: skipped (copy updated after design — /client-copy)`);
    } else if (Array.isArray(spec?.texts) && spec.texts.length) {
      const res = await checkTexts(page, spec.texts, ab);
      textRes = res;
      const fails = res.filter((r) => r.fail);
      lines.push(`${lines.length ? "   " : ""}texts ${res.length - fails.length}/${res.length} OK`);
      for (const r of fails.slice(0, 12)) lines.push(`   - ${r.fail}`);
      if (fails.length > 12) lines.push(`   … and ${fails.length - 12} more`);
      total += fails.length;
    }
    if (existsSync(ab.png)) {
      const d = await pixelDiff(buf.toString("base64"), readFileSync(ab.png).toString("base64"), ab);
      const diffPath = join(OUT, ab.primary ? `${id}-diff.png` : `${id}-${width}-diff.png`);
      writeFileSync(diffPath, Buffer.from(d.png, "base64"));
      const bands = d.top.map((b) => `${b.from}–${b.to}px ${b.pct.toFixed(0)}%`).join(", ");
      lines.push(`${lines.length ? "   " : ""}pixel diff ${d.pct.toFixed(1)}%${bands ? ` (worst rows: ${bands})` : ""} → ${diffPath}`);
      if (d.transparentPct > 20) lines.push(`   reference is ${d.transparentPct.toFixed(0)}% transparent — only what Figma paints is compared`);
      if (d.zones.length)
        lines.push(`   red zones (x × y, relative to the frame): ${d.zones.map((z) => `${z.x1}–${z.x2} × ${z.y1}–${z.y2}`).join(" · ")}`);
      if (notPainted.length)
        lines.push(`   image not painted: ${notPainted.join(", ")} — the pixel diff % is not reliable (the photo is missing in the shot, not on the site); run the section again`);
      if (d.pct > DIFF_LIMIT) {
        if (notPainted.length) {
          lines.push(`   pixel diff ${d.pct.toFixed(1)}% > ${DIFF_LIMIT}% — not counted: images not painted in the shot`);
        } else if (copyUpdated) {
          lines.push(`   pixel diff ${d.pct.toFixed(1)}% > ${DIFF_LIMIT}% — info only (copy updated after design; red text areas are the new copy)`);
        } else {
          lines.push(`   - pixel diff ${d.pct.toFixed(1)}% > ${DIFF_LIMIT}%: open ${diffPath} and name what each red zone is before marking the section done`);
          total++;
        }
      }
      if (!ab.frameX && !ab.frameY && Math.abs(d.oursH - d.designH) > 4) { lines.push(`   - height: ours ${d.oursH} ≠ design ${d.designH}`); total++; }
      const inkLines = await inkReport(page, buf, ab, spec, textRes);
      for (const l of inkLines) {
        lines.push(l);
        if (l.startsWith("   - ")) total++;
      }
    }
  } else if (width > widest && wideMode.grow) {
    // Wide: grow — expected growth factor of --wpx at this width (1 at W, 1 + g at T, then flat)
    const g = wideMode.g ?? 0.0003125 * (wideMode.T - widest);
    const f = 1 + (g * Math.min(width - widest, wideMode.T - widest)) / Math.max(1, wideMode.T - widest);
    lines.push(`Wide: grow — --wpx ×${f.toFixed(3)} here (W ${widest} · T ${wideMode.T} · +${Math.round(g * 100)}%)`);
    if (Object.keys(atDesign).length) {
      const m = await measure(page, Object.keys(atDesign));
      const ratios = Object.entries(atDesign).filter(([k, w]) => k !== id && m[k] && w > 0).map(([k, w]) => m[k].w / w);
      if (ratios.length)
        lines.push(`   widths ×${Math.min(...ratios).toFixed(2)}–×${Math.max(...ratios).toFixed(2)} of design (expected: content ≈ ×${f.toFixed(2)}, feature with the container, full = screen)`);
      const fixedKeys = await page.evaluate(
        (sid) => [...document.getElementById(sid).querySelectorAll('[data-wide="fixed"] [data-spec], [data-spec][data-wide="fixed"]')].map((e) => e.dataset.spec),
        id,
      );
      if (f > 1.04) {
        const flat = Object.entries(fontAtDesign)
          .filter(([k, fs]) => !fixedKeys.includes(k) && m[k] && typeof fs === "number" && m[k].fontSize < fs * (1 + (f - 1) / 2))
          .map(([k, fs]) => `${k} ${fs}→${m[k].fontSize}px (≈${Math.round(fs * f * 10) / 10})`);
        if (flat.length) {
          lines.push(`   - text did not grow: ${flat.slice(0, 5).join(", ")}${flat.length > 5 ? ` … +${flat.length - 5}` : ""} — its type utility needs the wide line, a local size wide:fs-grow-*; meant to stay → data-wide="fixed"`);
          total++;
        }
      }
    }
    const ll = await lineLengths(page);
    const long = ll.filter((b) => b.max > LINE_MAX);
    if (long.length) {
      lines.push(`   - lines over ${LINE_MAX} characters: ${long.slice(0, 4).map((b) => `"${b.label}" ${b.max}`).join(", ")} — content block: wide max-w = min(width at W / font size at W in em, ≈75 characters in ch) — breakpoints.md`);
      total++;
    } else if (ll.length) lines.push(`   longest line ${ll[0].max} characters ("${ll[0].label}")`);
  } else if (width > widest && Object.keys(atDesign).length) {
    const m = await measure(page, Object.keys(atDesign));
    const stretched = Object.entries(atDesign)
      .filter(([k, w]) => k !== id && m[k] && m[k].w > w * 1.05)
      .map(([k, w]) => `${k} ${w}→${m[k].w}px`);
    if (stretched.length) lines.push(`   - content stretches beyond design: ${stretched.slice(0, 4).join(", ")}`);
    total += stretched.length ? 1 : 0;
  }

  const issues = await rules(page, width);
  if (ab?.primary) {
    const noHover = await hoverCheck(page);
    if (noHover.length) issues.push(`no hover state: ${noHover.slice(0, 4).join(" | ")}${noHover.length > 4 ? ` … +${noHover.length - 4}` : ""}`);
  }
  const fc = await formCheck(page); // last: it changes the page (errors shown)
  issues.push(...fc.issues);
  if (fc.info) lines.push(`   ${fc.info}`);
  for (const i of issues) (ruleHits[i] ??= []).push(width);

  const head = lines.length && !lines[0].startsWith("   ") ? lines.shift() : "";
  const bad = lines.some((l) => l.startsWith("   - ")) || issues.length;
  console.log(`[${width}] ${bad ? "ISSUES" : "OK"}${head ? ` · ${head}` : ""}${issues.length ? ` · ${issues.length} rule issue(s)` : ""} → ${shot}`);
  for (const l of lines) console.log(l);
  await context.close();
}

// Same rule issue at several widths is printed once with the list of widths.
const ruleList = Object.entries(ruleHits);
if (ruleList.length) {
  console.log("Layout rules:");
  for (const [issue, ws] of ruleList) console.log(`   - [${ws.join(",")}] ${issue}`);
  total += ruleList.length;
}

await browser.close();
console.log(total ? `RESULT: ${total} issue(s)` : "RESULT: OK");
process.exit(total ? 1 : 0);
