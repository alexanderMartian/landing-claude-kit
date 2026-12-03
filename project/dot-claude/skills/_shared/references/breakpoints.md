# Breakpoints, scales, container

## Widths we support and check
| Width | Device | Tailwind | What must hold |
|---|---|---|---|
| 360 | small Android (smallest we support) | base | one column, 16 px gutters, body ≥ 16 px, tap targets ≥ 44 px |
| 412 | large phone (most common phones are 360–414) | base | still one column; small tiles 2 columns; nothing wider than the screen |
| 768 | tablet portrait | `md:` | 2-column grids, still stacked hero |
| 1024 | tablet landscape / small laptop | `lg:` | desktop structure starts (split layouts, nav links) |
| 1280 | laptop | `xl:` | desktop structure, fluid sizes still below design |
| 1440 | large laptop | (`xl:`) | gutters ≥ 48 px — content must not touch edges |
| 1920 | primary artboard (the design width, usually 1920) | `3xl:` | equals the design (spec + pixel diff) |
| 2560 | 2K / QHD | above `3xl` | by the `Wide:` switch — `grow`: sizes and the content column grew, lines ≤ ~75 characters; `center`: content stops at design width, backgrounds full-bleed (→ Above the widest artboard) |

`2xl:` (1536) stays available for rare in-between fixes.

Phones in use (StatCounter, Aug 2026): 414, 360, 390, 393, 384 wide (US also 402). 360 and 412 cover the range;
a targeted look at other phones: `node scripts/visual-check.mjs --widths 375,390,414,430`.

Every extra artboard (`design/<W>/` — a mobile / tablet frame, or a width an adaptive HTML reference was measured
at) is checked by numbers too: the checked widths = this table + the artboard widths. A design wider than 1920 (2560)
is simply the primary artboard: its values land on its own breakpoint (`--breakpoint-4xl: 160rem`); above it the
`Wide:` switch decides (→ Above the widest artboard).

## Theme setup (`app/globals.css`, Tailwind v4)
```css
@theme {
  --breakpoint-3xl: 120rem;                 /* 1920 = primary artboard */
  --container-content: 75rem;               /* design content width, e.g. 1200 */
  --spacing-section: round(clamp(3rem, 1.962rem + 4.615cqi, 7.5rem), 1px);   /* 48 → 120 */
  --text-display: clamp(2.25rem, 1.731rem + 2.308cqi, 4.5rem);   /* 36 → 72 */
  --text-display--line-height: round(1.111em, 1px);   /* 80 / 72 from Figma */
  --text-h2: clamp(1.75rem, 1.462rem + 1.282cqi, 3rem);          /* 28 → 48 */
  --text-h2--line-height: round(1.2em, 1px);
}
```
Values are examples — compute yours from the design (formula below). Utilities: `text-display`, `text-h2`, `py-section`, `max-w-content`, `3xl:`.

**Whole pixels, as Figma draws them** (line A only — on line B the reference is drawn by Chrome itself, so copy
its values as they are). Figma lays out every text line and every box on whole px; CSS keeps the
fractions, they add up section by section, and a block that lands on y .5 gets its glyphs snapped to the other
pixel — in a PerfectPixel overlay the text looks doubled by 1 px although every spec value passes (Hofmann:
footer −5.3 px at 768). So:
- line height = `round(<ratio>em, 1px)` — the ratio still scales with the size, the result is whole
  (25.6 → 26, 13.8 → 14, 44.52 → 45). Same for one-offs: `leading-[round(1.2em,1px)]`, never `leading-[1.2]`.
  `normal` (Figma AUTO) stays `normal`.
- fluid spacing (padding, gap, gutter, section margins) = `round(clamp(…), 1px)`: at an artboard width the clamp
  gives 139.998, not 140, and Chrome floors layout sizes to 1/64 px → −0.03 px per section.
- font sizes stay unrounded — once the line height is whole, they don't change any height.

Tailwind v4 notes:
- shadcn puts its tokens into `@theme inline`. Variables there are compiled into the utilities and are **not** emitted as CSS variables in `:root` unless used, so `var(--my-token)` in your own CSS can be empty. Put your own tokens into a plain `@theme { … }` block.
- Custom classes: use `@utility name { … }`, not `@layer utilities { .name { … } }`. Only `@utility` classes work with variants (`lg:`, `hover:`) and get sorted by Prettier.

## Container
```tsx
<section id="services" className="bg-muted py-section">          {/* background: full-bleed */}
  <div className="mx-auto w-full max-w-content px-4 md:px-8 lg:px-12">
    …
  </div>
</section>
```
- `--container-content` = width of the content column in the primary frame (frame width − left − right padding of the section's inner frame).
- Gutters: 16 → 32 → 48 px (with extra artboards: the section's side padding in each artboard). At the design width the container is centered and the gutters are invisible, so it still matches the design.
- Full-bleed media (hero background, wide images) sit outside the container; everything readable sits inside.
- Above the widest artboard the `Wide:` switch decides: `center` — fluid tokens stop at their max, the container stops at `max-w-content` and the 2560 check reports anything that stretched; `grow` — the container and the sizes keep growing (next section).

## Above the widest artboard (`Wide:` in `CLAUDE.md`)
Figma shows the site only up to its widest artboard `W` (1440, 1920…). Wider screens are common (1920 on a 1440
design, 2560 on any), so the kit offers two modes:
- **`center`** — the design at `W` stays as is, centred; backgrounds go full-bleed. Simple; on 2560 the content
  looks small (a 1440 design fills 56 % of the screen).
- **`grow`** (default) — up to a limit `T` (2560) everything keeps growing a little: sizes by `+g` at `T`, the content
  column faster, paragraphs keep their line length. Above `T` it stops and centres. At `W` and below nothing changes,
  every artboard check stays exact. Google Material (window classes Large 1200–1600 / Extra-large ≥ 1600: "simply
  scaling up … isn't always the best") and IBM Carbon (max 1584, removable) both grow the layout past the laptop,
  but not the text endlessly — hence a limit and a cap on line length.

The switch line: `Wide: center`, or `Wide: grow · <T> · +<g %>`. Intake writes `Wide: grow`; step 2 of
`figma-import` / `html-import` completes it from `W`: `T` = 2560, `g` = 0.03125 % × (T − W) (the same growth per px
for every design: W 1440 → +35 %, W 1920 → +20 %, W 1280 → +40 %). The user may set other numbers.

### `grow`: the growth unit `--wpx`
One unit = 1 px up to `W`, then grows linearly to `1 + g` px at `T`, then stops:
```
s     = g / (T − W)
--wpx = clamp(1/16 rem, (1 − s·W)/16 rem + s·100 cqi, (1 + g)/16 rem)
--breakpoint-wide = W/16 rem
```
| W · T · g | `--wpx` | `--breakpoint-wide` | at 1920 / 2560 |
|---|---|---|---|
| 1440 · 2560 · 35 % | `clamp(0.0625rem, 0.034375rem + 0.03125cqi, 0.084375rem)` | `90rem` | 1.15 / 1.35 px |
| 1920 · 2560 · 20 % | `clamp(0.0625rem, 0.025rem + 0.03125cqi, 0.075rem)` | `120rem` | 1 / 1.2 px |
`--wpx` goes into `:root` (the starter has `--wpx: 1px` there — `center` keeps it), `--breakpoint-wide` into `@theme`
(it creates the `wide:` variant; a `W` that already is a breakpoint, e.g. `3xl` = 1920, still gets `wide` — sections
read `wide:` the same way on every design). `cqi` is resolved inside the `@container` wrapper, as every fluid value.
Zoom: part of `--wpx` is rem and the clamp ends are rem, so browser zoom and the font-size setting still scale it.

### `grow`: what grows
- **Type utilities** (`@utility text-*`): one more line, the size at `W` × `--wpx`; line heights stay
  `round(<ratio>em, 1px)`, so they follow:
  ```css
  @utility text-h2 {
    font-size: clamp(…);                                    /* artboard segments, as before */
    @variant wide { font-size: calc(74 * var(--wpx)); }     /* 74 @1440 → 85 @1920 → 100 @2560 */
  }
  ```
- **Local values in sections** (padding, gaps, offsets, icon sizes, radii): the starter's `*-grow-<V>` utilities, always
  with `wide:`, `V` = the px value at `W`: `wide:pt-grow-140` = 140 @1440 → 161 @1920 → 189 @2560 (whole px).
  Available: `pt pb pl pr px py mt gap gap-x gap-y top right bottom left w h size min-h max-w rounded` + `fs-grow-*`
  (font size only). Fluid spacing tokens (`mt-section-*`, `py-section`) get `@variant wide { … calc(V *
  var(--wpx)) … }` inside the utility, like type; the gutters don't (Hofmann: 72 px — the container is centred, the
  side space grows anyway). Values ≤ 2 px (hairlines, 1 px strokes) stay fixed.
- **Above `W` only `wide:`.** A `2xl:` / `3xl:` class on the same property beats `wide:` wherever its breakpoint
  is above `W` (W 1440: `3xl:pt-35` overrides `wide:pt-grow-35` from 1920 — Tailwind sorts `3xl` after `wide`). With
  `Wide: grow` the range above `W` is written with `wide:` classes only.
- **The content column** (`--container-content`) grows faster than the unit — from `C` at `W` to `C_T` at `T`, one
  more fluid segment (formula above, anchors (W, C) and (T, C_T)), whole px:
  `--container-content: round(clamp(81rem, 8.357rem + 80.714cqi, 137.5rem), 1px)` (1296 @1440 → 2200 @2560).
  Default `C_T` ≈ 0.86 × T, rounded to a round number (2200 at 2560; Hofmann), never less than `C × (1 + g)`. Gutters keep their `W` value as a
  minimum (the container is centred, they only grow).

### `grow`: three kinds of blocks (step 4 plan names one per block)
| Kind | What | Above `W` |
|---|---|---|
| **full** | backgrounds, bands, marquees, full-bleed photos, carousels' track | the whole screen, as at `W` |
| **feature** | the section's grid / split / card row, header row, footer grid | `max-w-content` (grows with the container); columns, cards and photos inside it grow with it |
| **content** | paragraphs, lead texts, form fields | keep the line length of `W`: `wide:max-w-[min(21.1111em,50ch)]` = min(box width at `W` ÷ font size at `W` in em — 380 ÷ 18; the cap N in ch) — grows with the font, capped at ≈ 75 characters |
The cap `N`: 75 characters per line (Baymard 50–75, WCAG 1.4.8 ≤ 80). `ch` = the width of "0", not of an average
letter, so `N` depends on the font: Geist 1ch = 0.66em, a letter ≈ 0.45em → `50ch`; Instrument Serif → `56ch`;
another font — measure once (`node scripts/design-compare.mjs --measure "<text>"` at 2560, characters ÷ width).
A text with no box in the design (hug) or wider than 75 characters already at `W` → a `48ch` cap from `W` + 1 px (W 1440: `min-[1441px]:max-w-[48ch]`;
not `wide:` — at `W` its box is the design's). `section-check` lists lines over 80 characters.

### `grow`: the first screen
A hero that grows with the width gets too tall for a 1920×1080 or 2560×1440 screen. Cap its media (or `min-h`) by
the screen height, never below its `W` value:
```
height = round(min(RATIO_HEIGHT, max(100svh − A × wpx, H px)), 1px)
Hofmann: wide:aspect-auto wide:h-[round(min((var(--container-content)_-_round(calc(64_*_var(--wpx)),1px))_*_700_/_1232,max(100svh_-_220_*_var(--wpx),700px)),1px)]
```
RATIO_HEIGHT = its column width × h/w of the design, `A` = everything above and below it inside the first screen
at `W` (header + paddings + rows, px; Hofmann 220), `H` = its height at `W` (700). `object-cover` crops a few %. A `justify-between`
column next to it keeps the design's distribution.

### `grow`: images and checks
- `sizes` follow the grown slots (`sizes` can't read `--wpx`): a share of the screen (`50vw`) stays right; a fixed
  px slot at `W` (`(min-width: 1440px) 440px`) → write its size at `T` (`594px`) or its vw share. Small fixed images
  (avatars, logos) grow too: export 3× when the 2× file is narrower than its size at `T` × 2 (Hofmann avatar 52 → 70).
  `deviceSizes` in `next.config.ts` stay as they are (no 3840: growth stops at `T`).
- `section-check` above `W` (`Wide: grow`): widths that grew are info (expected), a text whose font size did not
  grow is an issue (a type utility without its `wide` line; a text that must stay fixed gets `data-wide="fixed"`),
  lines over 80 characters are an issue.
- **Zoom (WCAG 1.4.4).** At 200 % a 2560 screen lays out at 1280 CSS px — below `W`, the design rules — so text grows
  ~1.4×, not 2×. Accepted criterion: ≥ 1.4× at 200 %, ≥ 2× at ≤ 300 %. Check it once per project on the hero h1 and a
  paragraph (DevTools zoom or `deviceScaleFactor`).

## Fluid size formula
Two anchors — value `V1` at width `W1` (narrow end) and `V2` at `W2` (wide end), all in px:
```
slope     = (V2 − V1) / (W2 − W1)
intercept = V1 − slope × W1
token     = clamp(V1/16 rem, intercept/16 rem + slope×100 cqi, V2/16 rem)
```
At `W1` it returns exactly `V1`, at `W2` exactly `V2`, so both ends pass the spec check.
**`cqi`, not `vw`.** `vw` is 1% of the window *including* the classic ~15 px scrollbar of desktop Windows browsers
(and macOS with "always show scrollbars"): a 768 px page in a 783 px window gets every fluid size computed for 783
(Hofmann: wordmark 106.05 instead of 104, sections drifting down to +21 px). `cqi` is 1% of the nearest container's
inline size — the starter's `app/layout.tsx` wraps header, page and footer in `<div className="@container">`
(`container-type: inline-size`), so `cqi` = the page width without the scrollbar. Phones and the checker's browser
have overlay scrollbars, so `vw` there looks right — the bug only shows in a normal desktop window.
- Every fixed element (messenger button, cookie banner, toasts, a fixed header) stays **outside** the wrapper:
  a container can become the containing block of its fixed descendants. A Sheet / Dialog portals into `body` — fine.
- `sizes` of images stays in `vw` (the browser picks the file before layout; a scrollbar's 15 px don't matter).
- Breakpoints (`md:` `lg:` `xl:`) are media queries of the window: near each one a ~15 px band switches a little
  early. At artboard widths nothing changes — leave them.
- Line B copies the reference's own fluid values as they are (they may be `vw`): the reference behaves the same way.
**One artboard** (desktop only): `W2` = the design width, `V2` = the design value `D`; `W1` = 360, `V1` = a mobile
minimum `M` from the tables below. Several artboards → the next section. Ready values for 360 → 1920:
| D at 1920 | M at 360 | token | at 768 / 1280 / 1440 |
|---|---|---|---|
| 72 | 36 | `clamp(2.25rem, 1.731rem + 2.308cqi, 4.5rem)` | 45 / 57 / 61 |
| 48 | 28 | `clamp(1.75rem, 1.462rem + 1.282cqi, 3rem)` | 33 / 40 / 42 |
| 32 | 20 | `clamp(1.25rem, 1.077rem + 0.769cqi, 2rem)` | 23 / 27 / 28 |
| 120 (section padding) | 48 | `round(clamp(3rem, 1.962rem + 4.615cqi, 7.5rem), 1px)` | 67 / 90 / 98 |

Line height in tokens is a **ratio** (Figma px / font size), so it scales with the size — wrapped in
`round(<ratio>em, 1px)` (Theme setup above). A spacing token is the same clamp wrapped in `round(…, 1px)`.

## Several artboards (`design/<W>/`)
With more than one design width — Figma mobile / tablet frames, or an adaptive HTML reference measured with
`spec-from-html.mjs --widths` — `section-check` compares numbers at every artboard width, so the values there must be
exactly that artboard's.
- **Anchors.** Every value gets one anchor per artboard: (artboard width, value from that artboard's spec). Between
  two neighbouring anchors use the formula above. Below the narrowest artboard the clamp holds its value (360 gets the
  375 value); above the widest — the `Wide:` switch (Above the widest artboard).
- **Two artboards** (375 + 1920): one token, the formula with `W1` = 375 and `W2` = 1920.
- **Three or more** (375 + 768 + 1920): one segment per pair of neighbours, switched at the lower artboard of the
  segment:
```css
/* app/globals.css */
@utility text-h2 {
  font-size: clamp(2rem, 1.523rem + 2.036cqi, 2.5rem);                   /* 32 @375 → 40 @768 */
  @variant md { font-size: clamp(2.5rem, 2.167rem + 0.694cqi, 3rem); }   /* 40 @768 → 48 @1920 */
}
```
- **An artboard width that is not a theme breakpoint** (834, 1366): name it once in `@theme`
  (`--breakpoint-tab: 52.125rem; /* 834 — tablet artboard */`) and switch segments and structure with that variant.
- **The same value on every artboard** → a plain fixed value, no clamp.
- **Steps** (`text-base xl:text-lg`) are fine as long as every switch lies between two artboards — each artboard must
  see its own value.
- **Structure** (columns, order, what is shown) at an artboard width = that artboard; switch it at the breakpoint at
  or below that width (a tablet artboard at 768 with 2 columns → `md:grid-cols-2`). Between artboards:
  `responsive-patterns.md`.
- **Section spacing** takes its anchors from every artboard's map: `gapBefore` in `design/page.json` and in each
  `design/<W>/page.json` (same section ids).
- **Several pages** (an extra page in `design/<slug>/`, its artboards in `design/<slug>/<W>/`): tokens are shared by
  the whole site and keep the home page's anchors. An extra page's artboard whose value differs from a token at
  that width → stop and ask (the client may have changed the design); never fork a token per page.

### Line B: the reference's breakpoints are ours
An adaptive reference switches its layout at its own `@media` boundaries (`spec-from-html.mjs --probe` lists them).
Use the same widths, or the build drifts from the reference between the measured widths: `min-width: N` → a
breakpoint at N, `max-width: N` → at N + 1. Tailwind's default `sm:` / `md:` / `lg:` (640 / 768 / 1024) cover the
usual case; any other boundary gets a named breakpoint in `@theme`. Fluid values written in the reference
(`clamp(32px, 5vw, 48px)`, `vw`, `%`) are copied as they are — they already give the measured value at every width;
recompute nothing.

## Type: what is fluid, what steps
Mobile minimums here are for a design without a mobile artboard; with one, its values are the minimums.
| Design size at 1920 | Mobile minimum | How |
|---|---|---|
| display ≥ 56 | 36–40 | fluid token |
| h1/h2 40–56 | 28–32 | fluid token |
| h3 24–32 | 20–24 | fluid token or `text-xl xl:text-2xl` |
| lead 20–24 | 18 | steps: `text-lg xl:text-xl` |
| body 16–20 | 16 (never less) | steps: `text-base xl:text-lg` |
| small 14 | 14 | fixed |
| < 14 (legal, captions, badges, uppercase eyebrows ≤ 3 words) | 12 (badges / eyebrows: as design, ≥ 11) | fixed + `data-allow-small` on the wrapper; text inside an `aria-hidden="true"` mockup is not checked |
Paragraph width: keep the design width as `max-w-*`, and never wider than ~70ch.

## Spacing between sections (from `design/page.json`)
Figma section frames often sit at a distance from each other; that distance is not inside any section, so the per-section check can't see it. `figma-import` step 1 writes it into `design/page.json` as `gapBefore`.
```css
/* app/globals.css — one utility per distinct gapBefore, fluid 360 → 1920, max = design value */
@utility mt-section-lg {
  margin-top: round(clamp(2.5rem, 1.923rem + 2.564cqi, 5rem), 1px); /* 40 → 80 px */
}
@utility mt-section-sm {
  margin-top: round(clamp(2rem, 1.538rem + 2.051cqi, 4rem), 1px);   /* 32 → 64 px */
}
```
```tsx
// app/page.tsx (an extra page: app/<slug>/page.tsx) — the page owns the rhythm; sections accept className and merge it with cn()
<ProductSection id="coffee-menu" className="mt-section-lg" … />
<Promo className="mt-section-sm" />
```
- Mobile minimum ≈ half of the design gap (never below 24 px) — without a mobile artboard; with one, its `gapBefore` from `design/<W>/page.json` (Several artboards above). Name by size (`-sm`, `-lg`) or role (`-tight`).
- Margin, not padding: a section with a background must not grow into the gap.
- `gapBefore: 0` → no class (sections touch in the design).
- **Several pages:** the utilities are shared by the whole site. A gap on an extra page reuses an existing utility
  only when it gives that page's value at every artboard width of that page (`design/<slug>/page.json` and each
  `design/<slug>/<W>/page.json`; a page without a mobile artboard — the design width only). Otherwise it gets its own
  utility, anchored on that page's maps (home 80 → 48 on mobile, About 80 → 32 → two utilities).
- Verify with `node scripts/section-check.mjs --page` (every extra page: `--page --route <slug>`).

## Spacing inside sections
- Section vertical padding: `py-section` (fluid). Sections with a different design padding get their own token.
- Gaps ≥ 48 px: step down — `gap-8 md:gap-12 xl:gap-[design]` — or a fluid token if used often.
- Gaps ≤ 32 px: keep the design value at all widths unless the 360 check shows cramping.
- Spacing inside cards stays the same at all widths (cards just get narrower).

## Grids
| Items | 360 | 768 | 1024+ |
|---|---|---|---|
| 2 | 1 col | 2 cols or 1 | 2 cols |
| 3 | 1 col | 1 col or 3 compact | 3 cols |
| 4 | 1 col | 2 cols | 4 cols (`lg:` or `xl:` if cards are text-heavy) |
| 5–6 | 1 col | 2 cols | 3 cols |
| logos 6–12 | 2–3 cols | 4 cols | design count in one row |
| small tiles (icon + label) 4–8 | 2 cols (never 1) | 3–4 cols | design (`responsive-patterns.md` 19) |

## Media
- Keep the Figma ratio: `aspect-[w/h]` with `next/image fill` + `sizes`.
- A fluid width × ratio can give a fractional height (330 × 5/4 = 412.5 at 768; Figma shows 413) and pushes
  everything below onto y .5. Then put the width into a variable and round the height:
  `[--panel-w:round(clamp(20.625rem,11.4rem+19.2cqi,27.5rem),1px)] w-(--panel-w)` (your own clamp) on the box, `h-[round(calc(var(--panel-w)*1.25),1px)]` on the
  media instead of `aspect-[4/5]` (`object-cover` → the crop differs by < 1 px).
- `sizes` = the image's **real width at every breakpoint** — the browser picks the file from it before layout, so a
  too-big `sizes` downloads a too-big file. Derive it from the layout, not by eye:
  - split: `(min-width: 1024px) 50vw, 100vw`; full-bleed: `(min-width: 1920px) 1920px, 100vw`;
  - grid / carousel of N cards: slot ≈ (container − gaps) / N per breakpoint, e.g. 4 visible cards from `lg:` and
    2 from `md:` → `(min-width: 1920px) 366px, (min-width: 1024px) 25vw, (min-width: 768px) 50vw, 85vw`
    (a fixed 1920 design width → px; a carousel showing 85 % of a card on phones → `85vw`).
  - Check: `visual-check` reports "images much wider than shown" when a file is > 1.5× its rendered width.
- Full-bleed hero on laptops: Next's default device sizes jump 1200 → 1920, so a 1280–1440 screen downloads 1920w.
  Add the steps in `next.config.ts`: `images.deviceSizes: [640, 750, 828, 1080, 1200, 1280, 1440, 1600, 1920, 2048, 3840]`.
- Large media in a split → full width on mobile, can switch to a shorter ratio (`aspect-[4/3]` → `aspect-video`) if the block gets too tall.

## Touch and forms (< 1024)
Buttons and links ≥ 44 × 44 px (`min-h-11`), inputs `text-base` (16 px — prevents iOS zoom), button groups stack full-width (`w-full sm:w-auto`).
- A small control inside a row whose height comes from the design (burger, icon link, inline field): grow the hit
  area without growing the row — a `before:absolute before:-inset-*` pseudo-element, or padding + the same negative
  margin (`py-[11.5px] -my-[11.5px]`). `size-11` on a burger in a 78 px header made it 80 (Hofmann).
- **Fixed to the bottom of the screen** (messenger button, sticky CTA, cookie banner): keep it ≥ 16 px above the
  bottom edge and look at it on a real phone with gesture navigation — Chrome on Android (135+) draws the page
  under the gesture bar once its own bottom bar hides. Covered there → add the safe area to the offset:
  `bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))]`.
