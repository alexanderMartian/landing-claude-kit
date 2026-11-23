---
name: redesign
description: Handles a design change after sections were built — the client changed the Figma file or sent a new HTML reference. Finds what changed (the user's list, the page map, design-diff screenshots on line A, a diff of the reference on line B), shows the list and stops, then re-pulls only the changed sections through figma-import / html-import, asks per section about copy rewritten by /client-copy, handles new / removed / reordered sections, tokens and new artboards, resets statuses and the phase, works on a branch when the site is live, and logs the change with the revision count. Use when the user runs /redesign or says the client changed the design.
---

# /redesign — a design change after building

Reply in Ukrainian. Only what changed is touched: unchanged sections keep their spec, code and status. How one
section is taken from the design again lives in `figma-import` / `html-import` → "Re-pull"; this skill decides
what to re-pull and handles everything around it.

## Step 0 — context
- Read `CLAUDE.md`: `Design source:`, `Artboards:` / `Reference:`, `Package:`, `Phase:`, `Deploy:`, the section
  table and `## Decisions`. This run is design change **N** = the number of `design change` lines in Decisions + 1.
- Rows in 🔄 / ⬜ with `(change N)` in Notes → a change in progress: continue at step 4 with the next such row.
- `git status` must be clean — otherwise ask the user to commit or stash first.
- `Deploy:` is `live` or `handed over` → every push to `main` publishes. Work on a branch:
  `git switch -c redesign-<N>` (creates the branch and switches to it). The client sees it on a Version URL
  (`/deploy` → previews); it goes into `main` only after the client's OK (step 6).
- Delete `.qa/redesign/` if it exists — it holds only this run's new screenshots and page maps (the Bridge never
  overwrites files).
- Line A: Figma Desktop with the Bridge plugin on the file from `Figma file:` (figma-import step 0).
  Line B: ask the user to save the new export over `design/reference.orig.html` (the untouched backup), so
  `git diff` compares it with the export the site was built from.

## Step 1 — what the client changed
Ask in one message: which sections / what changed (the client's words are enough), and whether anything else may
have changed. "Не знаю" is a fine answer. Sections not built yet (⬜) are left out of everything below — they will
be built from the new design anyway.

## Step 2 — cheap check of the whole page
- **Line A:** `get_design_context` with `depth: 2` (Esc in Figma first, as figma-import step 1). For every
  artboard of `Artboards:` write the new page map to `.qa/redesign/page.json` / `.qa/redesign/<W>/page.json`
  (same shape as `design/page.json`) and compare with the committed one by `nodeId`: a section added, removed,
  reordered, taller / shorter, a gap changed. A new page-like frame → a new artboard. `design/` is not touched.
- **Line B:** `git diff --stat design/reference.orig.html`, then read only the changed hunks. Map each hunk to a
  section by its content (heading, nearby texts). A CSS rule of one section → that section; `:root` variables,
  `body`, fonts or `@media` boundaries → a token / breakpoint change.
- **Tokens:** line A — `get_variable_defs` / `get_styles` against the tokens in `app/globals.css`; line B — the
  CSS hunks above.

## Step 2b — screenshots (line A)
Skipped only when the user said the change is limited to the named sections. `save_screenshots` for every built
section on every artboard, with the settings of figma-import step 3:
`{ nodeId, outputPath: ".qa/redesign/<id>.png", format: "PNG", scale: 1 }` (extra artboard:
`".qa/redesign/<W>/<id>.png"`). Then `node .claude/skills/redesign/scripts/design-diff.mjs`. Read only its table;
open a `-diff.png` only when the user asks or a CHANGED row is unclear. "old image missing" → rely on steps 1–2
for that section.

## Step 3 — the list, then STOP
```
Design change 2 — revisions: 2 of 3 (Standard)
Changed:    hero (taller 1000 → 1080; client: new photo) · pricing (0.6% · y 180–220)
New:        faq — after pricing
Removed:    testimonials? (not in the new design)
Order:      —
Tokens:     --color-primary #5b5bf7 → #4f46e5
Artboards:  + 768 (new tablet frame)
Unchanged:  header, services, footer
Copy:       pricing was rewritten by /client-copy — keep our copy, or take the design's?
```
- Revisions: N of the package's `Revisions` in `.claude/skills/landing/references/packages.md`
  (`custom` / `portfolio` → "N, no package limit"). N > M → say: «ревізії пакета вичерпано — додаткова ревізія
  $15 (packages.md → Extras)»; charging is the user's decision. The user may say this change doesn't count
  (work in progress before delivery) → the Decisions line says `not counted`.
- Wait for the OK: the user confirms the list (may add or drop rows) and answers every copy question —
  keep **ours** (`copyUpdated` stays, only geometry is taken) or take the **design's** (the mark is dropped, the
  design copy goes into `content/site.ts` and is checked again). Never decide it yourself.

## Step 4 — record, then one section at a time
1. `CLAUDE.md`: Decisions line `YYYY-MM-DD — design change N (revisions: N of M, <Package>): changed hero,
   pricing; new faq; removed testimonials; tokens; copy pricing: ours.` · changed rows → 🔄 with Notes
   `re-pull (change N)` (+ `· copy: ours` / `· copy: design`) · new rows → ⬜ at their place with Notes
   `new (change N)` · `Phase:` qa / done → `build`. Line A: move the confirmed page maps from `.qa/redesign/`
   into `design/`. Commit `chore(design): start design change N`. Line B: then html-import → Re-pull →
   "Once per design change" (the new annotated reference) before the first section.
2. **Tokens / breakpoints first** (they move every section): update `app/globals.css` as in figma-import step 2 /
   html-import, then `node scripts/section-check.mjs <id>` for EVERY built section and `--page`. A section that
   broke → 🔄 with `re-pull (change N)`. Commit `style(tokens): design change N`.
3. **New artboard** → figma-import step 1 for it (a spec for every section at that width). A section that fails
   there → 🔄.
4. **Each 🔄 `re-pull (change N)` row** → `figma-import` / `html-import` → "Re-pull" for that section: new spec,
   `git diff` of the spec as a «було → стало» table, plan stop, code, checks, commit
   `fix(<id>): design change N — <what>`. **Each ⬜ `new (change N)` row** → the normal import.
   One section per session: after the commit tell the user `/clear`, then `/redesign` (step 0 continues).

## Step 5 — removed sections and order
- Removed (confirmed in step 3): delete `components/sections/<Name>.tsx`, its line in `app/page.tsx`, only its
  entries in `content/site.ts`, `design/<id>.*` and `design/<W>/<id>.*`, its table row. Grep the id for anchors
  (`#<id>` in the nav, buttons) → ask where they should point. Commit `feat: remove <id> section (design change N)`.
- Order changed: the order in `app/page.tsx` and in the table; `mt-section-*` from the new `page.json`.

## Step 6 — finish
- No row with `(change N)` left: clear those Notes marks (keep `copy:` decisions in Decisions only),
  `node scripts/section-check.mjs --page` OK, `pnpm lint`, `pnpm typecheck`. Delete `.qa/redesign/`.
- `Phase:` was qa / done → set `qa` and name what to rerun (never launch agents yourself): `visual-qa` — always;
  `/animate` — check reveals and hovers in the changed sections; `/seo-setup` — only if headings, the h1 or texts
  behind the metadata changed; `/client-copy` — if a section took design copy that is lorem; `landing-auditor` —
  if new or heavier images came in.
- On a branch: the user pushes it → the client gets the Version URL; after the client's OK the user merges it
  into `main` (that publishes). Give the commands with a one-line explanation each.

## Report (Ukrainian, max 10 lines)
```
Design change 2 ✅ (revisions 2 of 3) — hero, pricing re-pulled · faq added · testimonials removed · tokens updated
Checks: section-check OK at every artboard width · page OK · lint / typecheck OK
Copy: pricing — ours kept
Next: visual-qa, then /animate check (hero, pricing, faq) · branch redesign-2 → Version URL for the client
```

## Stop and ask when
Step 3 (always) · a section from the client's list shows no change in steps 2–2b (wrong frame? not saved in
Figma?) · a section is missing from the new design (removed or renamed?) · `Figma file:` doesn't match the open
file · new `@media` boundaries (line B) · a removed section is linked from the nav · a copy question unanswered ·
`git status` not clean · the site is live and the user wants to work on `main`.

## Don't
- Don't re-pull or touch sections not confirmed in step 3.
- Don't write into `design/` before step 3's OK — new screenshots and page maps wait in `.qa/redesign/`.
- Don't set or drop `copyUpdated` without the user's answer.
- Don't rewrite a component from scratch: keep its `data-spec` keys, `<Reveal>` wrappers and anchors.
- Don't push to `main` of a live site before the client's OK.
- Count revisions, never decide about charging.
