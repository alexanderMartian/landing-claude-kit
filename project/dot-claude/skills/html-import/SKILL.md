---
name: html-import
description: Builds one landing section at a time from an HTML reference page (design/reference.html, exported from Claude Design) — line B of the kit. Annotates the reference with section ids and data-spec marks, probes whether it is adaptive, generates the page map and per-section specs with scripts/spec-from-html.mjs at the design width and every confirmed extra width, plans responsive behaviour from the measured widths and patterns, codes the section mobile-first for 360–2560 px, verifies every measured width by numbers and pixel diff, other widths by layout rules and the whole page by section positions, then commits; also re-pulls a changed section for /redesign. Works page by page on a multi-page site (each extra page of `Pages:` has its own reference in design/<slug>/; shared header and footer from the home page). Use when the user runs /html-import, asks to build a section from an HTML reference, or /landing routes to the build phase on the claude-design line.
---

# HTML import — one section per run

Line B twin of `figma-import`: same principles, same step order, same checks — only the design
source differs. Where this file is silent, `figma-import` rules apply (responsive patterns, build
rules, verification discipline).

## Principles
1. **The reference is the truth only at the widths it was measured at** — its design width (the
   primary artboard, `design/`) and, when it is adaptive, every extra width the user confirmed after
   `--probe` (extra artboards, `design/<W>/`). Every other width follows
   `.claude/skills/_shared/references/responsive-patterns.md` and
   `.claude/skills/_shared/references/breakpoints.md` (→ Line B: the reference's `@media` boundaries
   are our breakpoints), not guesses.
2. **Numbers over eyes.** Spec mismatches from `scripts/section-check.mjs` are fixed first; images
   are a final check for what numbers can't catch.
3. **The spec is generated, never hand-written.** `scripts/spec-from-html.mjs` is the only writer
   of `design/page.json` and `design/*.spec.json`. Wrong value in a spec = wrong annotation in the
   reference → fix the attribute, re-run the script (`--section <id>`), never edit the JSON. The
   one sanctioned foreign mark is a top-level `"copyUpdated": true` set by /client-copy — the
   script respects it (won't overwrite without `--force`); never remove it (except `--force` on a
   re-pull where the user chose the client's new texts — Re-pull → Copy), never set it yourself.
4. **The reference is read whole ONCE** (step 1). After that read only the current section's
   fragment (line range between its `id` and the next section). Never re-read the full file for a
   section — the spec and `content/site.ts` are the memory.
5. **One section per run, end to end:** desktop match → all widths → page positions →
   lint/typecheck → status → commit. Never start the next section in the same run.
6. **Keep the Pro limit:** read at most ~5 images per section (same budget as figma-import).
   Prefer text reports.
7. **Height comes from content.** No fixed heights on text, cards or sections. A height mismatch
   means typography or spacing is off — find which.

## Pages (`Pages:` in `CLAUDE.md`)
The section being built belongs to one page — the table it is in: the home table or a `### Page /<slug>` table.
Every page has its own export. Everywhere below, `design/` means **that page's design folder**: `design/` for the
home page, `design/<slug>/` for an extra page — its reference `design/<slug>/reference.html`, its backup
`design/<slug>/reference.orig.html`, its widths `design/<slug>/<W>/`, its map `design/<slug>/page.json`
(`spec-from-html.mjs` writes next to the reference it measures). Every `scripts/section-check.mjs` /
`design-compare.mjs` call for an extra page gets `--route <slug>`; its sections are rendered in
`app/<slug>/page.tsx`. The home page is measured first — then `spec-from-html.mjs` recognises the shared header and
footer on an extra page (same ids, no spec there). Section ids are unique across the whole site.

## 0. Preconditions — check, stop with a short Ukrainian message if any fails
- `design/reference.html` exists (an extra page: `design/<slug>/reference.html`). If not: the user exports the
  approved Claude Design page as HTML to that path — never design or invent it yourself.
- Playwright is installed (`pnpm exec playwright --version`); if not, ask before installing
  (`pnpm add -D playwright` + `pnpm exec playwright install chromium`) — never add dependencies
  without the user's OK.
- Dev server: `node scripts/visual-check.mjs --ping`. If down, ask the user to run `pnpm dev`.
  Never start servers yourself.
- `CLAUDE.md` has `## Project status`.

## 1. Map and annotate the page (only when this page's table is empty or its `design/page.json` is missing)
1. **Backup first:** copy `design/reference.html` → `design/reference.orig.html`. The backup is
   never edited again; it is the proof of what Claude Design delivered.
2. Read the reference once, whole. Identify the top-level sections (header, hero, …, footer).
   A **bundled export** (`<script type="__bundler/template">`) is mostly embedded fonts and scripts
   (Nudge AI: 337 KB, the template 82 KB) — read only the template part: find its line range
   (`grep -n '<script type="__bundler/template">'` — the content starts on the next line and ends at
   the following `</script>`) and read that range, never the whole file.
3. **Annotate — attributes only, nothing else:**
   - each section element gets `id="<kebab-id>"` (`section[id]`, `header[id]`, `footer[id]` — the
     selectors `spec-from-html.mjs` scans for); ids are unique across the whole site — on an extra page an id
     another page already uses gets the page prefix (`about-hero`);
   - **an extra page's header / footer**: compare them with the home reference (markup, classes, links). The
     same → the home ids `header` / `footer` (shared: no row, no spec on this page). Different → stop and ask: a
     variant of the shared component (a prop, `app/layout.tsx` picks it by page) or this page's own section with
     its own id;
   - 6–15 key elements per section get `data-spec="<id>-<name>"` (section box needs no mark — its
     key is its id): headings, one body text, buttons, one representative card, media, absolutely
     positioned decor, every item of a repeated row.
   - Allowed edits: ADD `id` / `data-spec` attributes to existing elements. Forbidden: adding,
     removing, wrapping or renaming elements, touching classes, styles, text or attributes that
     exist. If sections are plain `<div>`s and CSS has no tag selectors (`div`, `section`,
     `body >` …), renaming the wrapper tag `div` → `section` is allowed; if CSS targets tags, stop
     and ask.
   - **Bundled export** (the file has `<script type="__bundler/template">`): the page markup lives
     inside a JS string with escaped quotes and is unpacked in the browser. Add the attributes there,
     in the same escaped form (`data-spec=\"hero-title\"`). If an element's markup occurs more than
     once in the file, mark every occurrence the same way.
   - **Verify the annotation word by word** (works for one 300 KB line too):
     `git diff --no-index --word-diff=porcelain design/reference.orig.html design/reference.html`
     (`--no-index` compares two files outside the repo, `--word-diff=porcelain` prints every added
     word on a `+` line and every removed one on a `-` line; lines starting with a space or `~` are
     unchanged text, and the `diff` / `index` / `---` / `+++` / `@@` header lines are not changes).
     Insert each attribute right after the tag name, followed by a space, so it stays a separate word.
     Allowed: no `-` lines at all, and every `+` line is only an `id="…"` / `data-spec="…"`
     (bundled: `\"…\"`). Anything else = revert and redo.
4. **Is the reference adaptive?** `node scripts/spec-from-html.mjs design/reference.html --probe
   --width <W>` — `<W>` = the design width: the width the user approved the design at (a Claude Design
   export often records it, e.g. `"$preview":{"width":1440…}`); unknown → ask. Show the user its
   result in one message — `@media` boundaries, ranges, proposed widths, verdict — and ask which
   widths to measure (they may drop one, e.g. 700), then wait:
   - `ADAPTIVE` → the confirmed widths; `PARTLY ADAPTIVE` → only the widths marked OK;
   - `NOT ADAPTIVE` → the design width only (desktop-only reference, patterns below it).
5. `node scripts/spec-from-html.mjs design/reference.html --widths <confirmed, e.g. 1440,768,375>`
   (desktop only: `--width <W>`) → writes `design/page.json`, `design/<id>.spec.json` and
   `design/<id>.png` for every section at the design width, and the same files in `design/<W>/` for
   every extra width. Read its report: fix every warning (duplicate ids, negative `gapBefore`,
   "no [data-spec]") by fixing annotation and re-running. "hidden at <W>" is information (that
   element or section isn't shown at that width), not a warning.
6. Fill the status table in `CLAUDE.md`: Section (clean name), `id`, ⬜ (no node ids on line B).
   Fill `Reference:` above the table: `design/reference.html, 1440px · measured at 1440, 768, 375 ·
   @media 640 / 768 / 1024` (or `· desktop only`). An extra page: add its block below the home table (format in
   the `CLAUDE.md` comment) — `### Page /<slug> — <name>`, its own `- Reference: design/<slug>/reference.html, …`
   line, its table without the shared header / footer. Its `@media` boundaries (from `--probe`) must be the home
   page's — the breakpoints are shared by the whole site; other boundaries → stop and ask. Its measured widths may
   differ from the home page's (desktop only is fine).
7. Show the table **with `gapBefore` per measured width** (`80 · 375: 48`) from the `page.json` files
   in one message and ask to confirm (merge / split / skip). Wait for the answer.

## 2. Tokens and fonts (first section only; extend when new values appear)
- Collect tokens from the reference's CSS (inline `<style>` or linked files next to it): colors →
  shadcn variables + brand extras, type scale (fluid per `_shared/references/breakpoints.md`),
  radii, shadows, content width. Write into `app/globals.css`.
- **Adaptive reference** (`Reference:` lists extra widths): its `@media` boundaries from that line are
  our breakpoints (`md:` = 768 etc.; any other boundary → a named breakpoint in `@theme`), and its own
  fluid values (`clamp(…)`, `vw`) are copied as they are — `breakpoints.md` → Line B.
- **Section spacing:** one `@utility mt-section-<name>` per distinct `gapBefore` > 0 in
  `design/page.json` (fluid, `_shared/references/breakpoints.md` → Spacing between sections); with
  extra widths its anchors come from each `design/<W>/page.json`.
- **Wide screens** (`Wide:`): the same as `figma-import` step 2 → Wide screens, `W` = the widest measured width
  (`--breakpoint-wide`, `--wpx`, the container segment W → T, a `wide` line in every type and spacing utility).
  Above `W` the reference's own behaviour is not copied — the switch decides.
- **Fonts:** the reference usually loads Google Fonts via `<link>` — map to `next/font/google`,
  only the weights actually used. A font that isn't on Google Fonts → stop and ask for files
  (`next/font/local`). More than 2 families → tell the user (same rule as figma-import).
- Set `Tokens: ✅` in the status.
- **An extra page** shares the tokens of `app/globals.css`: compare its CSS variables, fonts and sizes with them,
  add only new ones, never fork a token per page; a different value for the same role (another primary colour,
  another body font) → stop and ask. Its section spacing adds `mt-section-*` utilities only for `gapBefore`
  values the existing ones don't cover.

## 3. Pull the section (fragment only)
1. Read only this section's HTML fragment (grep the `id`, read that line range) plus the CSS rules
   it uses. A **repeated section** (same structure as one already built): reuse the component, add
   the data, make sure its elements carry `data-spec` in the reference, re-run
   `spec-from-html.mjs --section <id>`, check. Any change to the shared component → agree with the
   user, then re-check every section that uses it.
2. **Images:** localize every image the section references into `public/images/<id>/` —
   kebab-case names: copy local files from the reference's folder; download remote URLs (Unsplash
   etc.) with `curl -L -o public/images/<id>/<name>.jpg "<url>"` (`-L` follows redirects, `-o`
   names the output file). The built site must never depend on a foreign CDN. Generic icons →
   `lucide-react`; inline SVG logos/illustrations → `public/images/<id>/<name>.svg`. Put one line
   in the report: remote images need a commercial-use license check before handover.
3. Texts → `content/site.ts` **verbatim**, Lorem ipsum included — `// PLACEHOLDER: lorem from the
   design` as a code comment, never inside rendered strings. HTML is literal: UPPERCASE is visible
   in the markup (no image-guessing needed) — keep the written case, note `text-transform:
   uppercase` from CSS where used. Obvious typos: fix and list each as «було → стало» in the
   report (brand names and wordplay stay).

## 4. Responsive plan — mandatory stop
Step 3 is finished before the plan: specs exist (generated in step 1), texts are in
`content/site.ts`, assets are in `public/images/<id>/`. A desktop-only reference: every width below
it comes from patterns. An adaptive one: a column at a measured width says `reference` (the layout is
the reference at that width, `responsive-patterns.md` rule 9) and the layout switches at the
reference's `@media` boundaries; patterns fill only the widths between. Read
`_shared/references/responsive-patterns.md`, split the section into blocks, pick one pattern per
block, post the plan in Ukrainian (max 8 lines, same table format as figma-import step 4, with the `> W`
column naming each block's kind when `Wide: grow`) + one line for the spacing above the section — **and stop**. Wait for the user's OK.

## 5. Build — mobile-first, all widths in one pass
Same rules as `figma-import` step 5 (read `figma-import/references/figma-mapping.md` → Sizes/
Tokens sections still apply where they are not Figma-specific, plus
`_shared/references/breakpoints.md`):
- `components/sections/<Name>.tsx`, Server Component, `<section id="<id>">`; `data-spec` values in
  the code = **exactly the keys annotated in the reference** — otherwise `section-check` can't
  match elements. Render in `app/page.tsx` in design order; spacing via `mt-section-*` from
  `page.json`. An extra page: `app/<slug>/page.tsx` — the first section creates it (a Server Component with
  `<main>` and `export const metadata = { title: "<page name>" }`; `/seo-setup` completes it later). Header /
  footer go to `app/layout.tsx` on a site with extra pages; their links follow `CLAUDE.md` → Conventions →
  Several pages (`/#<id>`, `next/link`, `aria-current`).
- Base classes = 360 px, then `md:` `lg:` `xl:` `2xl:` `3xl:`. Translate structure, don't copy
  coordinates: flex/grid + gap + padding; `max-w-*`; tokens only (no raw hex). Images:
  `next/image` with real `sizes`; `preload` only on the hero (LCP) image. Menus, accordions,
  dialogs → shadcn components.
- **Above `W` (`Wide: grow`):** `wide:` twins exactly as `figma-import` step 5 → Above `W`.
- **Forms:** `.claude/skills/_shared/references/forms.md` — error slots always rendered, one-line error texts, one
  status element; a reference that shows errors by inserting elements is not copied for that part.
- **Two traps of HTML references** (each cost a full iteration on Nudge AI):
  - **Box sizing.** A reference without a `box-sizing` reset sizes boxes as content-box (`width` +
    padding + border); Tailwind is border-box. Take outer sizes from the spec / `design-compare
    --measure`, never from the CSS `width` / `height` (Nudge AI: icon `40px` + 1 px border = 42 px
    outer → `size-[42px]`, not `size-10`).
  - **Line height.** A reference without a base `line-height` renders text at `normal` (≈ 1.2–1.3);
    Tailwind sets 1.5 on the whole page. An element whose CSS has no `line-height` gets
    `leading-[normal]` (Nudge AI: the 13 px "Features" eyebrow was 3 px taller and moved everything
    below it).

## 6. Verify the measured widths (loop, max 3 iterations for all of them together)
1. `node scripts/section-check.mjs <id> --widths <design width>` — with extra widths list every
   measured width (`--widths 1440,768,375`); each is compared with its own spec and image. Fix every
   spec mismatch, every `texts` line and every `ink` issue (glyphs off: box → layout, letters → text
   style — read as in figma-import step 6.3; ±1 is rendering, info only); numbers win over impressions.
2. When numbers are clean, **always** open `.qa/sections/<id>-diff.png` (and `<id>-<W>-diff.png`
   for every extra width) and explain every red zone (font rendering / fixed typo / real
   difference). A word or shape drawn twice = a shifted element → fix the position. For manual
   measuring between iterations use `node scripts/design-compare.mjs --offsets` (beacons from the
   specs) or `--measure "<text>"`, with `--width <W>` for an extra width.
3. A spec value that looks wrong = wrong annotation → fix the attribute in `design/reference.html`
   (attributes only!), re-run `spec-from-html.mjs --section <id>` with the same `--widths` list as in
   step 1, re-check.
4. Anti-oscillation and the 3-iteration stop: same as figma-import.

## 7. Verify all widths and the page (max 2 rounds)
1. `node scripts/section-check.mjs <id>` — 360, 412, 768, 1024, 1280, 1440, 1920, 2560 + every
   measured width; fix every "Layout rules" item and "content stretches beyond design" (`Wide: center`) / "text
   did not grow" and "lines over 80 characters" (`Wide: grow`).
2. Always look at `.qa/sections/<id>-360.png`; other widths only if flagged. No measured width may
   regress.
3. **The switch width** — same rule as figma-import step 7.4: a section that changes structure gets
   one more look at the width where its desktop structure starts (from the step 4 plan: usually
   `<id>-1024.png`; on an adaptive reference the matching `@media` boundary). Skip it when that
   width was measured (its numbers are checked) or the section keeps one structure.
4. `node scripts/section-check.mjs --page` (an extra page: `--page --route <slug>`) — every built section starts at its reference `y` at
   every measured width (`design/page.json` and each `design/<W>/page.json`), no touching or
   overlapping at any width.

## 8. Finish
- `pnpm lint`, then `pnpm typecheck`; fix until both pass.
- Shared changes (`app/globals.css`, `app/layout.tsx`, shared components) → re-run `section-check`
  for every ✅ section that uses them, and `--page` — on every page that has built sections (`--route <slug>`).
- Status table: section → ✅; Notes = spec + texts count, pixel diff with red-zone explanations,
  known differences, placeholders.
- **Commit = everything this section touched** (`git status` first — including `design/<W>/` specs
  and `page.json` of every extra width; an extra page: `app/<slug>/page.tsx` and everything under `design/<slug>/`; ignored files stay out, never `git add -f`). Propose `feat(<id>): build section from reference` with the file list. Commit
  only after the user says yes.

## Re-pull (a built section whose reference changed)
Runs for a row whose Notes say `re-pull (change N)` — set by `/redesign`, which decides what to re-pull and has had
the user save the new export over `design/reference.orig.html` (an extra page: over its own
`design/<slug>/reference.orig.html` — every page's export changes on its own; "Once per design change" below runs
once per changed page). Asked to re-pull directly → suggest `/redesign`
(it logs the change and counts the revision).

**Once per design change — rebuild the annotated reference** (`/redesign` step 4 runs it before the first section;
skip when `design/reference.html` already carries the new markup):
1. Copy `design/reference.orig.html` → `design/reference.html` (the old annotated file stays in git).
2. Put the annotation back — attributes only, as in step 1.3. Unchanged sections get exactly the attributes they had
   (`git show HEAD:design/reference.html`, that section's fragment only). Changed and new sections: elements still
   there keep their keys, new elements get new keys, a new section gets its `id`. Verify with the step 1 word-diff
   against `reference.orig.html` (no `-`, `+` only `id` / `data-spec`).
3. The CSS changed → `--probe` first: new `@media` boundaries → show them and ask (the breakpoints and the measured
   widths may change; a dropped width's `design/<W>/` folder is deleted only with the user's OK).
Commit `chore(design): new reference for design change N`.

**Per section:**
1. `node scripts/spec-from-html.mjs design/reference.html --widths <the same list> --section <id>` — plus
   `--keep-copy` when the section has `"copyUpdated": true` (re-measures and keeps the mark; see Copy). It rewrites
   `page.json` at every width too.
2. Images (step 3.2) only for new or changed pictures; a picture the section no longer uses → delete its file.
   **Copy.** A section without the mark → step 3.3 as usual. A section with the mark (copy rewritten by
   /client-copy): compare only the words — the `text` values of the new spec's `texts` with the old ones
   (`git show HEAD:design/<id>.spec.json`), positions ignored. **Same words** → `content/site.ts` stays, no
   question. **Different words** (the client changed the copy in the design) → show «було → стало» of the changed
   texts and ask: take the client's texts (re-run step 1 with `--force` instead of `--keep-copy` — it drops the
   mark — then step 3.3, Decisions line `YYYY-MM-DD — design change N: <id> took the client's copy from the
   design`) or keep ours (nothing more to do). A text field the design added → ask: the design text now, or
   `/client-copy` later.
3. **What changed:** `git diff design/<id>.spec.json design/<W>/<id>.spec.json` → a «було → стало» table.
4. Step 4 — the plan stop for the changed blocks only. Step 5 — edit the existing component: keep its `data-spec`
   keys, `<Reveal>` wrappers and `data-reveal`, anchors and the section `id`. Steps 6–8 as usual; status → ✅ and
   the `re-pull (change N)` mark removed; commit `fix(<id>): design change N — <what changed>`.
   Next: `/clear`, then `/redesign`.

## Image budget per section
`design/<id>.png` (0–1) · `<id>-diff.png` (1–2) · `<id>-360.png` (1) · switch width (0–1) · flagged
widths (0–2) · per extra width: `design/<W>/<id>.png` (0–1) + `<id>-<W>-diff.png` (1).

## Context hygiene
One section per session: after the commit, tell the user to run `/clear` before the next section.
Never read the whole reference twice. Long tasks arrive as `.qa/prompts/<name>.md` — read the file.

## Report (Ukrainian, max 10 lines)
```
<Section> ✅ — spec 14/14 · 375: 10/10 · texts 20/20 · 375: 18/18 · pixel diff 2.1% / 375: 3.0% · 9 widths OK · page OK
Red zones: <each zone → what it is>
Fixed: <short list>
Left: <none | differences and why>
Placeholders: <none | fields with // PLACEHOLDER>
Typos fixed: <none | «було → стало»>
Images: <N local, M downloaded — license check before handover | all local>
Next: /clear, then /html-import <next section> (or /landing)
```

## Stop and ask when
`design/reference.html` (or an extra page's `design/<slug>/reference.html`) missing or doesn't render · an extra
page's header / footer differs from the home page's · an extra page's `@media` boundaries or token values differ
from the home page's · sections not separable (one flat div soup and
CSS blocks tag renaming) · annotation diff shows anything beyond added attributes · design width
unknown · `--probe` says NOT / PARTLY ADAPTIVE (confirm desktop only or which widths) · new `@media`
boundaries after a re-pull · font not on
Google Fonts · a remote image won't download (auth, dead link) · a responsive choice hides or
reorders content · a re-pull where the client changed the words of a section with `copyUpdated` · still
mismatching after 3 iterations.

## Don't
- Don't edit `design/reference.orig.html`, spec JSONs, `scripts/` or `.claude/` to pass a check.
- Don't change anything in `design/reference.html` except adding `id` / `data-spec` attributes.
- Don't leave `<img src="https://…">` remote URLs in the built site.
- Don't put `h-*`, `max-h-*` + `overflow-hidden` or `line-clamp` on text to make it fit.
- Don't render `[PLACEHOLDER …]` or invented copy — reference texts verbatim, markers in comments.
- Don't touch other sections' files, install packages or add fonts without asking, or hardcode copy.
- Don't use the `visual-qa` agent here — it checks technical bugs, not design match.
