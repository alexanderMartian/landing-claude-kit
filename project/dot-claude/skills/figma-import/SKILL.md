---
name: figma-import
description: Builds one landing section at a time from Figma artboards (a desktop frame plus optional mobile / tablet frames) through the Figma MCP Bridge — finds and groups the artboards, maps the page (sections + spacing per artboard), pulls the section once per artboard (spec + reference image + assets), plans responsive behaviour from the artboards and patterns, codes it mobile-first for 360–2560 px, verifies every artboard width by numbers and pixel diff, other widths by layout rules and the whole page by section positions, then commits; also re-pulls a changed section for /redesign. Works page by page on a multi-page site (extra pages of `Pages:` in design/<slug>/, shared header and footer from the home page). Use when the user runs /figma-import, asks to build a section from Figma, or /landing routes to the build phase.
---

# Figma import — one section per run

## Principles
1. **The design is the truth only at its artboard widths** — the desktop frame (usually 1920, the primary artboard) and every mobile / tablet frame (extra artboards). Every other width (360–1440, 2560) follows `.claude/skills/_shared/references/responsive-patterns.md` and `.claude/skills/_shared/references/breakpoints.md` (→ Several artboards), not guesses.
2. **Numbers over eyes.** Spec mismatches from `scripts/section-check.mjs` are fixed first; images are a final check for what numbers can't catch.
3. **Figma once per section.** Pull everything into `design/` (primary) and `design/<W>/` (each extra artboard, `<W>` = its width) in step 3; later iterations never call Figma again.
4. **One section per run, end to end:** desktop match → all widths → page positions → lint/typecheck → status → commit. Never start the next section in the same run.
5. **Keep the Pro limit:** read at most ~5 images per section (budget below). Prefer text reports.
6. **The spec and the tools describe the design, not our code.** Never change spec values, `scripts/` or `.claude/` to make a check pass. If a check looks wrong, report it — tool fixes go to the kit after review. Allowed spec edits: add a missing element from Figma; drop `h` of a content-driven block; fix a value that was copied wrong from Figma (say so in a `_note`). A top-level `"copyUpdated": true` set by /client-copy is sanctioned — never remove it (except a re-pull where the user chose the client's new texts — Re-pull → Copy), and never set it yourself. A top-level `"_inkAccepted": { "<text start or data-spec key>": "<reason>" }` — a glyph difference the user accepted (rendering, a deliberate change) — is added only after the user's yes, with a Decisions line.
7. **Height comes from content.** No fixed heights on text, cards or sections (`references/figma-mapping.md` → Sizes). A height mismatch means typography or spacing is off — find which.

## Pages (`Pages:` in `CLAUDE.md`)
The section being built belongs to one page — the table it is in: the home table or a `### Page /<slug>` table.
Everywhere below, `design/` means **that page's design folder**: `design/` for the home page, `design/<slug>/` for an
extra page (its artboards `design/<slug>/<W>/`, its map `design/<slug>/page.json`); every `scripts/section-check.mjs`
call for an extra page gets `--route <slug>`, and its sections are rendered in `app/<slug>/page.tsx` instead of
`app/page.tsx`. Header and footer are shared — built once, from the home page (step 1.7). Section ids are unique
across the whole site. All pages come from the one Figma file of `Figma file:`.

## Tools (MCP server `figma-bridge`, read; four write tools only on request)
| Need | Tool |
|---|---|
| Is the plugin connected | `list_files` |
| Page → artboards → sections (+ their bounds) | `get_design_context` (no selection = current page, `depth: 2`) |
| Full tree of one section | `get_node` with the section node id |
| Tokens | `get_variable_defs`, `get_styles` |
| Reference image, assets → files | `save_screenshots` |
| Figma changes on request (Figma changes below) | `set_node_visibility`, `set_node_properties`, `set_text_properties`, `set_auto_layout` |

Every other edit tool and `run_script` is denied in `.claude/settings.json`; the four above are `ask` — Claude Code
asks before each call.

### Figma changes (only after the user says yes)
The Figma checklists below (Photo checklist, Design-file traps, an element removed from the site) are changes in the
user's copy. Default: the user makes them. You may make them yourself only like this:
1. **Offer.** Show one table — artboard · layer (name + node id) · property · now → after · temporary (restored after
   the export) or permanent (a fix of the copy) — and ask «Зробити це в Figma самому?». No answer or «ні» → the
   user does it by hand, as before.
2. **First time in a project:** ask the user to save a version in Figma (`Ctrl+Alt+S` → Save to version history) and
   wait for «далі». Read each tool's description in the Bridge server once and make one test change + restore on
   one layer before the batch.
3. **Allowed:** visibility of layers over a photo; corner radius of an image and its frames; text Auto height
   (Resizing); Fill / Hug of a child in auto layout. Never move, delete, rename, restyle or rewrite anything,
   never touch another file or frames outside the listed ones.
4. **Log before calling:** append every change to `.qa/figma-changes.json` — `{ "nodeId", "artboard", "property",
   "before", "after", "kind": "temporary" | "permanent", "done": false }`. `set_node_visibility` returns the
   previous values — keep them as `before`.
5. **After the export:** restore every `temporary` entry to `before`, then `get_node` each changed layer and compare
   with `before`. Anything not restored → stop and tell the user which layer to fix by hand. Mark entries `done`.
   `permanent` entries stay; re-read the section and `page.json` as after a user change.
6. Report the changes in one line («Figma: сховано 6 шарів на 3 артбордах, повернуто; Auto height — about 768»).
Not exported by the Bridge — check the reference image or ask the user: text case (UPPERCASE), Vertical trim (`leadingTrim`), child fill/hug sizing. Check `blendMode` on image nodes when it is present (`MULTIPLY` → `mix-blend-multiply`).

## 0. Preconditions — check, stop with a short Ukrainian message if any fails
- `list_files` returns the design file. If not: «Відкрий Figma Desktop → копію макета → Plugins → Development → Figma MCP Bridge і напиши "далі"». The file must be a copy in the user's drafts (the plugin needs edit access on the free plan).
- The connected file is the right one: its `fileName` must match the `Figma file:` line in `CLAUDE.md`. If the line is empty (first run), write the name there. If it differs, or several files are connected, stop and ask which file to use — never build from another file. With several files connected, pass `fileKey` to every Figma call.
- Dev server: `node scripts/visual-check.mjs --ping`. If down, ask the user to run `pnpm dev`. Never start servers yourself.
- `CLAUDE.md` has `## Project status`.
- Claude Code runs from the project root (Bridge writes files relative to that folder). In Bash use relative paths (`scripts/…`, `design/…`).

## 1. Map the page (only when this page's table has no node ids or its `design/page.json` is missing)
1. **Find the artboards.** `get_design_context` with `depth: 2`. It reads the selection if something is selected (`selectionCount > 0`) — ask the user to press Esc in Figma and call again. List every top-level frame of the page with its size and number of child frames, and classify it:
   - **page-like**: width 320–2560 and (≥ 2 child frames, or height ≥ width) — a candidate artboard;
   - **not page-like** (a component, a card, a strip, a style board) — show it, propose to ignore;
   - **another page of the site**: a page-like frame whose name points to another page of `Pages:` ("About — Desktop") or whose sections are mostly different from this page's — it belongs to that page and is mapped when that page's turn comes; only listed now. A site with no extra pages in `Pages:` → ask whether the client meant one (`/landing` intake adds it);
   - **close widths**: two page-like frames whose widths differ by < 10 % (1920 / 1900, 1440 / 1366) — two versions of one width, two artboards, or two pages of the site? Ask.
   The widest confirmed artboard is the **primary** (→ `design/`); every other one is an **extra artboard** (→ `design/<W>/`, `<W>` = its width, e.g. `design/375/`).
   **One page-like frame and nothing doubtful → no question**, go on. Otherwise ask in one message, then wait:
   ```
   Frame              Size         Sections  Page      Role
   Desktop            1920×6200    8         / (home)  primary → design/
   Mobile             375×9400     8         / (home)  extra → design/375/
   About — Desktop    1920×3100    5         /about    later → design/about/
   Desktop alt        1900×6150    8         ?         close to 1920 — another version, or another page?
   Card               360×200      0         —         ignore? (not a page)
   ```
   Each page of the site has its own primary (its widest frame) and its own extra artboards — an extra page may have
   a mobile frame or not (then its narrow widths come from the patterns), whatever the home page has.
   Artboards are read from the current Figma page. If the user says a mobile / tablet version or this site page's
   frames are on another Figma page of the same file, ask them to switch the page in Figma and write "далі", then
   call again and add its frames. A design in another Figma file → stop and ask (copy the frames into this file).
2. **Sections = direct children of each artboard that are frames.** If the children are mostly loose texts, rectangles, groups and images (a flat design), propose a split by y-ranges (name + y from–to) and ask the user to wrap each range into a frame in their copy: select the layers → `Ctrl + Alt + G` → rename. Then call again. Same for every artboard.
3. **Match the sections of each extra artboard to the primary's** — by layer name, then by order. The same section on every artboard keeps one `id` (one component, one `<section id>`). Anything that doesn't match 1:1 → ask: merged / split on that artboard, a section only that artboard has (its own `id`), a section that artboard doesn't have (`375: —` — checked there by layout rules only).
4. Fill the status table: Section (clean name), `id` (kebab-case, unique across the whole site — becomes `<section id>`; an id another page already uses gets the page prefix: `about-hero`), Figma node (`12:345`, extra artboards appended: `12:345 · 375: 20:15`), ⬜. Fill `Artboards:` in the header: `1920 2013:1 (primary) · 375 2100:1`. An extra page: add its block below the home table (format in the `CLAUDE.md` comment) — `### Page /<slug> — <name>`, its own `- Artboards:` line, its table.
5. Write **`design/page.json`** — the page map of the primary artboard, from the section frames' bounds (y relative to the artboard) — and the same for every extra artboard in **`design/<W>/page.json`** (`"pageWidth": <W>`, its own y / height / gapBefore, the same ids; a section it doesn't have is left out):
```json
{
  "pageWidth": 1920,
  "sections": [
    { "id": "header", "nodeId": "2013:2", "y": 55, "height": 61, "overlay": true },
    { "id": "hero", "nodeId": "2013:3", "y": 0, "height": 1000, "gapBefore": 0 },
    { "id": "menu", "nodeId": "2013:5", "y": 1300, "height": 677, "gapBefore": 80 }
  ]
}
```
   - `gapBefore` = this `y` − (previous `y` + previous `height`), in design order. A frame that lies over another one (header over hero) gets `"overlay": true` and no gap.
   - A gap < 0 (frames overlap) or an odd value (1–7 px) → show it and ask; never guess.
6. Show the table **with `gapBefore` per artboard** (`80 · 375: 48`) in one message and ask to confirm (merge / split / skip, layer names like "Frame 247"). Wait for the answer.
7. **Shared header and footer (an extra page).** Compare its header / footer frames with the home page's (layer names, structure, `design/header.png` / `design/footer.png`). The same → they keep the home ids (`header`, `footer`), stay in this page's `page.json` (positions), get no table row and no spec here — they are checked on the home page. Different (another layout, colours, links) → stop and ask: a variant of the shared component (a prop, `app/layout.tsx` picks it by page) or this page's own section with its own id, row and spec.

## 2. Tokens and fonts (first section only; extend when new values appear)
- `get_variable_defs` and `get_styles`. Many files have none — then collect tokens from the section values in step 3.
- Map per `references/figma-mapping.md` → Tokens: colors into the shadcn variables + brand extras, fonts, type scale (fluid tokens per `.claude/skills/_shared/references/breakpoints.md`), radii, shadows, content width. Write into `app/globals.css`. Line heights as `round(<ratio>em, 1px)` and fluid spacing as `round(clamp(…), 1px)` — Figma draws whole pixels (`breakpoints.md` → Whole pixels). Fluid values in `cqi`, never `vw` (`breakpoints.md` → Fluid size formula: `vw` counts the desktop scrollbar); header and footer go inside the `@container` wrapper of `app/layout.tsx`, fixed elements outside it. Every `@utility text-<name>` you add → put `<name>` into the `font-size` list in `lib/utils.ts` (else `cn()` takes it for a colour and drops it next to `text-<color>`). Fonts via `next/font`; a font that isn't on Google Fonts → ask for files (`next/font/local`).
- **Several artboards:** every token takes one anchor per artboard (its value there) — `breakpoints.md` → Several artboards (two anchors = one clamp; three or more = segments; an odd artboard width = a named breakpoint in `@theme`).
- **Section spacing:** one `@utility mt-section-<name>` per distinct `gapBefore` > 0 in `design/page.json` (fluid, `.claude/skills/_shared/references/breakpoints.md` → Spacing between sections); with extra artboards its anchors come from each `design/<W>/page.json`.
- **Wide screens (`Wide:` in `CLAUDE.md`, `breakpoints.md` → Above the widest artboard).** `W` = the primary artboard width. `Wide: grow` (no numbers yet) → complete the line to `grow · 2560 · +<g>%` (g = 0.03125 % × (2560 − W), rounded) and write: `--breakpoint-wide: <W/16>rem` in `@theme`, `--wpx` by the formula in `:root` (replacing the starter's `1px`, with the W · T · g comment), `--container-content` as a fluid segment W → T, and a `@variant wide { font-size: calc(<V at W> * var(--wpx)); }` line in every type utility and every fluid spacing utility (`mt-section-*`, `py-section`; not the gutters — they stay at their `W` value, the container is centred). `Wide: center` → none of it; `--wpx` stays `1px`.
- **Several font families:** never swap a family globally to fit one section. Add a separate token/utility for the extra family and use it only where Figma uses it. Tell the user when the design uses more than 2 families.
- Set `Tokens: ✅` in the status.
- **An extra page** shares the tokens of `app/globals.css`: compare its values with them, add only new ones (a colour, a size), never fork a token per page; its section spacing adds `mt-section-*` utilities only for `gapBefore` values the existing ones don't cover (anchors from its own `page.json` files).

## 3. Pull the section (once per artboard)
Steps 1–3 below run for the primary artboard into `design/`, then for every extra artboard that has this section into `design/<W>/` (same file names). Extra-artboard rules:
- **Same keys:** an element that exists on several artboards keeps one `data-spec` key in every spec (it is one element in the code). An element only that artboard has (a burger button) gets its own key; an element that artboard hides is left out of its spec.
- **Assets** are exported once, from the primary artboard. The same picture in another crop → the same file (crop with `object-position`); a different picture → its own file with a `-<W>` suffix (`hero-375.jpg`). The same picture whose crop on that artboard `object-position` can't reproduce (other aspect, the horizon or the subject in another place) → also its own `-<W>` file, exported from that artboard's frame.
- **Texts** come from the primary artboard. A text that differs on another artboard (a shortened heading) → ask: one field in `content/site.ts`, or a second field for that width.
- `frame.pageWidth` / `frame.x` follow the same rules, with the artboard's width as the page width.

1. `get_node` with the section's node id. If the response is huge (≈150+ nodes), call `get_node` per direct child instead.
   - **Repeated section** (same structure as a section already built, e.g. a second product carousel): don't run steps 4–5 again. Read only the heading and text nodes, reuse the component, add the data, copy the spec with new keys/node ids, check. Any change to the shared component → agree with the user, then re-check every section that uses it.
   - **Design-file traps** — look for them in the `get_node` output of every artboard and list the ones found in one message (what, where, what to change in Figma — the user, or you after their yes: Tools → Figma changes, `permanent`); they make the spec wrong, not the code:
     - a child wider or taller than a parent with `clipsContent: true` → Figma silently cuts it (an "about" text 320 wide in a 197 column; a field whose arrow falls outside). Ask the user to set the child to Fill container in the copy;
     - a TEXT with `textAutoResize: NONE` whose `h` > lines × round(line height) → empty lines in the box, every position below is off (130 vs 104). Ask for Auto height on that text layer;
     - a frame without auto layout (`layoutMode` absent) holding centred content: hiding a child re-centres the content instead of shrinking the frame. Before anything in it is hidden, ask for auto layout or a new fixed height;
     - Figma rounds a text box width up (130.03 → 131): a text `w` 1 px wider than ours is not a difference.
   - **After the user changes something in Figma**, call `get_node` again and compare the property that had to change before you go on — never trust "done". Not changed → say exactly where to click (Auto height lives on the TEXT layer: Design → Text → Resizing, not on its frame).
   - **An element removed from the site** (a button, a block, a nav item) → ask the user to hide it in the Figma copy on every artboard too, then re-read the section and `page.json`: auto layout closed the gap, the heights hug. Otherwise every overlay and every section below it stays off.
2. `save_screenshots` (Bridge never overwrites files — delete the old file first; re-pull: see Re-pull):
   - reference: `{ nodeId: <section>, outputPath: "design/<id>.png", format: "PNG", scale: 1 }` (extra artboard: `"design/<W>/<id>.png"`)
   - photos → `public/images/<id>/<name>.jpg` (`format: "JPG"`, `scale: 2`); logos and illustrations → `.svg` (`format: "SVG"`). Generic icons → `lucide-react` instead of exporting. Kebab-case names.
   - Re-exported an asset in another format → delete the old file before the commit.
   - **Photo checklist** (photo, background, any raster under text). The user changes Figma, or you do it after their yes (Tools → Figma changes) — ask once, per artboard that has its own file:
     1. before: hide every layer drawn over the photo — texts, chips, buttons, play icons, scrim / tint fills — **on every artboard you export from** (on Hofmann the 768 / 390 frames kept the CTA text and buttons); set Corner radius to 0 on the image and its frames (radius comes from CSS; otherwise white corners); check `clipsContent` on the parents up to the artboard (a clipping track cut gallery photos 4–6 to empty frames);
     2. after: open the exported file and look at it — only the picture, no text, chips, scrim, white corners, empty area. Take the size from the file itself: Bridge reports 1x width / height even for `scale: 2`. Put that size into `width` / `height` of the image;
     3. last: the hidden layers are shown and the radius restored — by the user, or by you from the log.
   - **Re-export of a changed asset → a new file name** (`cta-390.jpg` → `cta-390-2.jpg`, next `-3`…): `next/image` keeps optimised copies by address — in `.next\dev\cache\images` (you may not delete it) and in the dev server's memory — so the same name keeps showing the old picture. Update the path in `content/site.ts` / the component, update `width` / `height`, delete the old file in the same commit. No cache clearing, no restart.
3. Write `design/<id>.spec.json` (extra artboard: `design/<W>/<id>.spec.json`) — 6–15 elements that define the look (section box, headings, one body text, buttons, one representative card, media, auto-layout containers):
```json
{
  "section": "hero",
  "nodeId": "12:345",
  "frame": { "width": 1920, "height": 860 },
  "elements": {
    "hero":       { "h": 860, "paddingTop": 120, "paddingBottom": 120, "bg": "#0b0b12" },
    "hero-title": { "w": 760, "fontSize": 72, "lineHeight": 80, "fontWeight": 700, "letterSpacing": -1.44, "color": "#ffffff", "fontFamily": "Inter" },
    "hero-cta":   { "x": 360, "y": 520, "w": 220, "h": 56, "radius": 12, "bg": "#5b5bf7", "color": "#ffffff", "fontSize": 18 },
    "hero-media": { "w": 720, "h": 640, "radius": 24 }
  }
}
```
   - `frame`: `width`/`height` of the Figma section frame. If the frame is narrower than the page (e.g. 1760 inside 1920) or starts below the top of our `<section>` (header overlay), add `"x"` = its `bounds.x` in the design frame, `"y"` = its offset from the top of our `<section>` (usually 0) and `"pageWidth"` = design frame width (1920). The checker then compares only that area. In that case don't put `w`/`h` on the section key.
   - Keys = `data-spec` values in the code; the section's own key = its `id` (no `data-spec` on `<section>`).
   - Props: `x y w h` (px, relative to the Figma frame's top-left), `fontSize lineHeight fontWeight letterSpacing fontFamily color bg radius paddingTop paddingRight paddingBottom paddingLeft gap rowGap columnGap`. Unit conversions are in `references/figma-mapping.md`. Keys starting with `_` are notes, ignored by the checker.
   - `x`/`y` only for anchors not placed by auto layout (sum the parents' `bounds` up to the section). Omit `w` for hug text (`textAutoResize: WIDTH_AND_HEIGHT`) and for fill children. Never invent values — only what `get_node` returned.
   - **Must be in the spec:** every absolutely positioned icon, badge, control or decorative image (a heart over a photo, carousel arrows, dots, side decor) with `x y w h`; `x`/`y` of the main elements of a centered block (input, button, subtitle); `x`/`y` of **every** item in a row of repeated items (each column heading, each card) — not only the first and the last; every text with 2+ lines with `h` (the checker uses it to detect Vertical trim).
   - **`texts` — the text map:** every visible TEXT node of the section (max ~40; for repeated cards only the first card), copied from `get_node`: `{ "text": "<characters>", "x": …, "y": …, "w": …, "align": "LEFT|CENTER|RIGHT" }` — x/y summed up to the section frame, `w` = text box width, `align` = `textAlignHorizontal`. The checker finds each text on the page (typo-tolerant) and reports any text that is off by more than 3 px. It catches shifts the elements list doesn't cover (Footer: columns 2–4 were 22–70 px off with spec 31/31).
```json
"texts": [
  { "text": "PRIVACY", "x": 459, "y": 96, "w": 99, "align": "LEFT" },
  { "text": "Join in and ger 15% off!", "x": 777, "y": 88, "w": 366, "align": "CENTER" }
]
```
4. Texts → `content/site.ts` **verbatim**, Lorem ipsum included. Fake copy gets a code comment above the field — `// PLACEHOLDER: lorem from the design` — never a marker inside the rendered string or `alt`. Real design texts (names, prices, buttons) are not placeholders. `PLACEHOLDER` means only "fake copy to replace" (it is grepped at handover) — typo fixes get `// Typos fixed vs design: "ger" → "get"`, questions get `// NOTE: …`.
   - **Case:** compare every heading, nav item and logo with `design/<id>.png` — Bridge doesn't export UPPERCASE. Keep `characters` as written, add `uppercase` when the image shows caps.
   - **Typos** ("Out Products", "INFOTNATION"): fix obvious ones and list each as «було → стало» in the report — the user confirms with the client (brand names and wordplay stay).
   - **Vertical trim:** a text box shorter than lines × lineHeight with all glyphs inside it means Figma Vertical trim ("Cap height to baseline"), not a design error. See `references/figma-mapping.md` → Text.

## 4. Responsive plan — mandatory stop
**Step 3 is finished before the plan:** spec (elements + texts) for every artboard, texts in `content/site.ts` and asset files are written. "No code before OK" means no component code — data files are part of step 3.
Read `.claude/skills/_shared/references/responsive-patterns.md`. Split the section into blocks, pick one pattern per block, post the plan in Ukrainian (max 8 lines) — starting with what step 3 wrote (`design/footer.spec.json — 12 elements, 20 texts · design/375/footer.spec.json — 9 elements, 20 texts · 4 icons in public/images/footer/`) — **and stop**. A column at an artboard width says `artboard` (the layout is that artboard, rule 9); patterns fill only the other widths:
```
Block              Pattern        360           412           768        1280        ≥1920
Text + image       split          stack, img↓   stack, img↓   stack      2 cols      design
Feature cards ×4   card-grid      1 col         1 col         2 cols     4 cols      design
Category tiles ×4  tiles (19)     2 cols        2 cols        4 cols     4 cols      design
```
Add one line for the spacing above the section (`mt-section-lg` = 80 px from `page.json`). With `Wide: grow` the `≥1920` column becomes `> W` and names each block's kind — `full` / `feature` / `content` (`breakpoints.md` → Above the widest artboard), plus the first-screen cap for a hero. Wait for the user's OK or corrections before writing code.

## 5. Build — mobile-first, all widths in one pass
Read `references/figma-mapping.md` and `.claude/skills/_shared/references/breakpoints.md` first.
- `components/sections/<Name>.tsx`, Server Component, `<section id="<id>">`. `data-spec="<key>"` on every spec element. Client-only parts (menu, accordion, form) in small separate components. A form → `.claude/skills/_shared/references/forms.md`: error slots always rendered (overlay in the design's gap or a reserved line — named in the step 4 plan), one-line error texts, one status element.
- Render it in `app/page.tsx` inside `<main>` in design order (Header/Footer may go to `app/layout.tsx`; on a site with extra pages they go there). Without this the checker can't find the section. An extra page: `app/<slug>/page.tsx` — the first section creates it (a Server Component with `<main>` and `export const metadata = { title: "<page name>" }`; `/seo-setup` completes the metadata later). Links in the header / footer follow `CLAUDE.md` → Conventions → Several pages (`/#<id>`, `next/link`, `aria-current`).
- **Spacing above the section** comes from `design/page.json`: `className="mt-section-*"` on the section in `app/page.tsx` (margin, not padding — the gap stays outside the section's background). The section component accepts `className` and merges it with `cn()`; never hard-code the gap inside a reusable component. `gapBefore: 0` → no class.
- Base classes = 360 px, then `md:` `lg:` `xl:` `2xl:` `3xl:`. Design values land at `3xl` (1920) or are the max of a fluid token. With a phone artboard (≈ 360–430) the base classes carry its values; every other artboard's values land at its width (`breakpoints.md` → Several artboards).
- **Above `W` (`Wide: grow`):** every local px value ≥ 3 gets its `wide:*-grow-<V at W>` twin (`pt-35 wide:pt-grow-35`), a `fs-grow-*` for a one-off font size, `content` blocks a `wide:max-w-[min(21.1111em,50ch)]`-style cap with their own numbers (`breakpoints.md` → three kinds of blocks), `feature` blocks `max-w-content`. Only `wide:` classes are added — classes for `W` and below stay as checked. Above `W` nothing but `wide:`: a `2xl:` / `3xl:` class on the same property wins over `wide:` wherever its breakpoint is above `W` (Tailwind sorts it later) — put the value of that range into the `wide:` class instead. `Wide: center` → nothing above `W`.
- Translate Figma structure, don't copy coordinates: auto layout → flex/grid + gap + padding; fixed text widths → `max-w-*`; content width from the token; full-bleed backgrounds.
- Tokens only (no raw hex, no `text-[#...]`). Images: `next/image` with real `sizes`; `preload` only on the hero (LCP) image — Next 16 replacement for the deprecated `priority`.
- Icons: by the Figma layer name (`arrow-right` → `ArrowRight`, not a chevron). Menus, accordions, dialogs → shadcn components, not hand-made ones.

## 6. Verify the artboard widths (loop, max 3 iterations for all of them together)
1. `node scripts/section-check.mjs <id> --widths 1920` — with extra artboards list every artboard width (`--widths 1920,375`); each one is compared with its own spec and image.
2. Fix every spec mismatch it prints (`hero-title fontSize: ours 64 ≠ design 72`). Numbers win over impressions. Line A adds whole-pixel checks: `lineHeight: ours 25.6 ≠ design 26` → `round(<ratio>em, 1px)`; `not whole px: <id> height 903.20` → find the unrounded line height, spacing or media ratio inside; `fractional inside` is info — fix what Figma has whole; `section top … is not whole px` comes from above → `--page` in step 7. `image not painted` → run again before reading the diff. A `→ looks like Figma Vertical trim` hint: ask the user to confirm the setting in Figma, then apply the trim (figma-mapping.md → Text). Never cover a height difference with `h-*`, `max-h-*` + `overflow-hidden` or a magic gap.
3. Fix every `texts` line (`"Jobs" is off by x +70 px`) the same way — find which container is off, don't move single texts.
   Then the `ink` lines (where the glyph pixels land, Figma PNG vs ours — what a PerfectPixel overlay shows):
   - `ink "…": box y +1` → the text box is 1 px off: layout around it (padding, gap, a fractional height above — look for `not whole px` too);
   - `ink "…": letters y +2 inside the box` → text style: line height (whole px), letter-spacing, `tabular-nums`, a glyph the font lacks (glyph runs show which part moved: «01» in place, «/ 04» pushed);
   - `ink glyph [key]` → an SVG stand-in off: export the glyph outline from Figma (figma-mapping.md → Text);
   - `ink ±1` and `ink width differs` are info — font rendering, don't chase it. A difference the user accepts → `_inkAccepted` in the spec (principle 6).
4. When spec and texts are clean, **always** open `.qa/sections/<id>-diff.png` — and `<id>-<W>-diff.png` for every extra artboard — (a low % proves nothing: a dark, sparse section hid a 70 px shift at 3%). Red = differs from Figma. Go through the `red zones` the checker lists and name each one: font rendering (thin outline of the same glyphs), a fixed typo (only those words), or a real difference — missing or extra element, order, image crop, white box around a photo (blend mode), alignment, icons, decor. **A word or shape drawn twice = a shifted element** → add it to the spec and fix the position. Open `design/<id>.png` (or `design/<W>/<id>.png`) only if the diff is unclear.
5. Pixel diff > 10% is reported as an issue by the checker — the section is not done until every red zone is explained and the real ones are fixed. Never write "expected" for a zone you haven't looked at; when the % grows between runs, read the diff image before explaining it.
6. Ignore thin red outlines around glyphs and anything under 2 px. Exception: glyphs **doubled** by ~1 px in a whole block (the user sees it in a PerfectPixel overlay) are not rendering — the block sits on a fractional y. Look for an unrounded line height, spacing clamp or media ratio above it (`breakpoints.md` → Whole pixels), not in the block itself.
7. Anti-oscillation: never undo a fix unless the next measurement got worse. If the same property flips twice, stop and report it. A fix that "has no effect" → first check it reached the browser (CLAUDE.md → Conventions → stale CSS) before changing the code again.
8. After 3 iterations, stop and list what still differs and why (missing font, longer copy, image crop).

## 7. Verify all widths and the page (max 2 rounds)
1. `node scripts/section-check.mjs <id>` — 360, 412, 768, 1024, 1280, 1440, 1920, 2560 + every artboard width.
2. Fix every "Layout rules" item and every "content stretches beyond design" (`Wide: center`) / "text did not grow" and "lines over 80 characters" (`Wide: grow`).
3. Always look at `.qa/sections/<id>-360.png`; other widths only if they have issues. Check against the plan: hierarchy, spacing rhythm, CTA visible without hunting, nothing cramped.
4. **The switch width.** If the section changes structure (columns, side-by-side blocks, the nav), also look at the screenshot of the width where its desktop structure starts — the breakpoint from your step 4 plan, usually `.qa/sections/<id>-1024.png` (`lg:`), or `-1280.png` for a block started at `xl:`. Sizes there are only part-way to the desktop ones, so this is where a block gets cramped while every rule still passes. Cramped → move the switch to the next breakpoint (`lg:` → `xl:`, `responsive-patterns.md` rule 5) or adjust the in-between size, and say so in the report. Skip it when the switch width is an artboard (its numbers are checked) or the section keeps one structure at every width.
5. The full run re-checks every artboard — no artboard may regress.
6. `node scripts/section-check.mjs --page` (an extra page: `--page --route <slug>`) — every built section must start at its Figma y on every artboard (1920 and each `design/<W>/page.json`) and must not touch or overlap its neighbours at any width. The report names the first section where the difference appears; fix that one (its gap or the height of the section above), not the ones below. Same for `not whole px from <id>`: every top and height on an artboard must be a whole px — fix the fraction where it starts (`breakpoints.md` → Whole pixels), even when every y is within ±2.

## 8. Finish
- `pnpm lint`, then `pnpm typecheck`; fix until both pass.
- **Shared changes:** if this run changed `app/globals.css`, `app/layout.tsx` or a component used by other sections, re-run `section-check` for every ✅ section that uses it, and `--page` — on every page that has built sections (`--route <slug>` for extra pages).
- Status table: section → ✅; Notes = spec + texts count, pixel diff with what the red zones are, known differences, placeholders.
- **Commit = everything this section touched.** Run `git status`: every file this run changed or created must be in the list (component, `content/site.ts`, `app/page.tsx` or `app/<slug>/page.tsx` / `app/layout.tsx` for fonts or placement, `app/globals.css`, `design/<id>.spec.json`, `design/page.json`, `design/<W>/<id>.spec.json` + `design/<W>/page.json` for every extra artboard — under `design/<slug>/` for an extra page —, `public/images/<id>/`, `CLAUDE.md`). Ignored files (`design/*.png`, `.qa/`) stay out — never `git add -f`. (Coffea: a Testimonials commit missed the font in `layout.tsx` and the data in `site.ts` — it didn't build on its own.)
- Propose the commit (`feat(<id>): build section from Figma`) with the file list. Commit only after the user says yes. After the commit `git status` must show nothing from this section.

## Re-pull (a built section whose design changed)
Runs for a row whose Notes say `re-pull (change N)` — set by `/redesign`, which decides what to re-pull. Asked to
re-pull directly → suggest `/redesign` (it logs the change and counts the revision).
1. **Step 3 again**, for every artboard that has the section (node ids from the table):
   - Reference image: `/redesign` left the new screenshot in `.qa/redesign/<id>.png` (`.qa/redesign/<W>/<id>.png`; an extra page: `.qa/redesign/<slug>/…`)
     → delete the old `design/<id>.png` and move the new one there. No new screenshot (step 2b skipped) → delete
     the old one, then `save_screenshots` as in step 3.
   - Assets: export only new or changed pictures (a changed one under a new name — step 3); a picture the section no longer uses → delete its file in the
     same commit.
   - Spec: rewrite `design/<id>.spec.json` (and `design/<W>/<id>.spec.json`) from the new `get_node` — elements
     still in the design keep their keys (they are the `data-spec` values in the code), new elements get new keys,
     removed ones are dropped. `texts` always hold the new design copy. A section with `"copyUpdated": true` keeps
     the mark in the new primary spec for now (see Copy).
   - **Copy.** A section without the mark → step 3.4 as usual (the design copy goes into `content/site.ts`).
     A section with the mark (copy rewritten by /client-copy): compare only the words — the `text` values of the
     new spec's `texts` with the old ones (`git show HEAD:design/<id>.spec.json`), positions ignored.
     **Same words** → keep the mark, leave `content/site.ts` as it is, no question. **Different words** (the client
     changed the copy in the design) → show «було → стало» of the changed texts and ask: take the client's texts
     (drop the mark, write them into `content/site.ts` as in step 3.4, Decisions line
     `YYYY-MM-DD — design change N: <id> took the client's copy from the design`) or keep ours (the mark stays).
     A text field the design added → ask: the design text now, or `/client-copy` later.
2. **What changed:** `git diff design/<id>.spec.json design/<W>/<id>.spec.json` → a «було → стало» table for the
   user (element · property · old → new; added / removed elements; changed texts).
3. **Step 4 — the plan stop, for the changed blocks only**: each changed block with what changed and its pattern;
   unchanged blocks say "no change".
4. **Step 5 — edit the existing component**, don't rewrite it: keep its `data-spec` keys, `<Reveal>` wrappers and
   `data-reveal` from /animate, anchors and the section `id`; leave untouched code as it is.
5. **Steps 6–8 as usual.** Status → ✅ and the `re-pull (change N)` mark removed from Notes; commit
   `fix(<id>): design change N — <what changed>`. Report: the usual one + a line «Змінено: …»;
   Next: `/clear`, then `/redesign`.

## Image budget per section
`design/<id>.png` (0–1) · `<id>-diff.png` (1–2) · `<id>-360.png` (1) · switch width (0–1) · flagged widths (0–2) · per extra artboard: `design/<W>/<id>.png` (0–1) + `<id>-<W>-diff.png` (1). Never re-read `get_node` output — the spec files are the memory.

## Context hygiene
One section per session: after the commit, tell the user to run `/clear` before the next section. Never `get_node` a whole large section twice. Long tasks from the user arrive as `.qa/prompts/<name>.md` — read the file.

## Report (Ukrainian, max 10 lines)
```
<Section> ✅ — spec 14/14 · 375: 10/10 · texts 20/20 · 375: 18/18 · pixel diff 2.1% / 375: 3.0% · 9 widths OK · page OK
Red zones: <each zone → what it is (typo fix / font rendering / …)>
Fixed: <short list>
Left: <none | differences and why>
Placeholders: <none | fields with // PLACEHOLDER>
Typos fixed: <none | «було → стало»>
Next: /clear, then /figma-import <next section> (or /landing)
```

## Stop and ask when
Bridge not reachable · font not on Google Fonts · a frame that may be another page of the site · an extra page's header / footer differs from the home page's · a page's design in another Figma file · flat design (no section frames) · section boundaries unclear · section frames overlap or a gap looks odd · a responsive choice hides or reorders content · frames close in width (< 10 %) or a frame that doesn't look like a page · an extra artboard's sections don't match the primary's 1:1 · a text differs between artboards · a design-file trap in step 3 (clipped child, fixed text box with empty lines, a frame without auto layout) · an exported photo shows text, chips, a scrim, white corners or an empty area · a change the user made in Figma doesn't show in `get_node` · Vertical trim suspected (confirm in Figma) · a re-pull where the client changed the words of a section with `copyUpdated` · text glyphs really overflow their box in Figma (real design error: ask — exact visual match with a commented compensation, or honest spacing) · still mismatching after 3 iterations.

## Don't
- Don't call `get_node` on the whole page, and don't re-pull a section unless its row says `re-pull (change N)`.
- Don't change the Figma file without the user's yes, beyond the four allowed changes, or without the log (Tools → Figma changes); never leave a `temporary` change unrestored.
- Don't edit spec values, `scripts/` or `.claude/` to pass a check (principle 6).
- Don't put `h-*`, `max-h-*` + `overflow-hidden` or `line-clamp` on text to make it fit — even if the Figma frame has `clipsContent: true`.
- Don't render `[PLACEHOLDER …]` or invented copy ("Customer Name", "Role") — design texts verbatim, markers in code comments.
- Don't touch other sections' files, install packages, add fonts without asking, or hardcode copy.
- Don't use the `visual-qa` agent here — it checks technical bugs, not design match.
