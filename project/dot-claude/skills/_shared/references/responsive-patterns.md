# Responsive patterns (desktop frame → all widths)

Pick one pattern per block. "Signal" = what you see in `get_node` / the reference image.

## General rules
1. **DOM order = mobile reading order.** Change visual order on desktop only (`lg:order-*`), never the other way round.
2. **Never hide content or CTAs** on mobile. Only decor may hide (`hidden lg:block`). Hiding anything else → ask.
3. **Alternating (zig-zag) layouts lose the alternation on mobile** — same order in every row.
4. **No new dependencies** for sliders: use CSS scroll-snap (pattern 11) or a grid.
5. **The desktop structure starts at `lg:` (1024)** unless the block is too dense — then `xl:` — or an artboard or the reference's `@media` boundaries say otherwise (rule 9).
6. Decor must never cause horizontal scroll: anchor it to the container and put `overflow-x-clip` on the section.
7. **Readability overlay on mobile is allowed:** text over a photo may get a gradient/scrim below `lg:` (`lg:hidden`) even if Figma has none — the crop changes on narrow screens. At 1920 the section stays identical to the design.
8. **Spacing between sections** comes from `design/page.json` (`mt-section-*`, breakpoints.md), not from each section's own guess.
9. **An artboard beats a pattern.** At every artboard width (`design/<W>/` — a mobile / tablet frame in Figma, or a width an adaptive reference was measured at) the layout is that artboard: columns, order, what is shown. Patterns only fill the widths between and around artboards (`breakpoints.md` → Several artboards). If an artboard contradicts a rule above (hides a CTA, reorders content), follow the artboard and say so in the responsive plan.
10. **Equal items → `grid` with a fixed column count per breakpoint** (`grid grid-cols-2 sm:grid-cols-4`). `flex-wrap` only for items of free length (tags, chips, inline links): with equal items it leaves rows of 3 + 1 and columns that don't line up (Coffea Categories: 3 + 1 at 412, 2 + 2 misaligned at 375). section-check reports it as "uneven wrap"; a wrap the design itself draws (rule 9) → `data-allow-wrap` on the container.
11. **Screen-based heights: `svh`, and only as a minimum** — `min-h-[70svh]`. Never `h-screen` / `100vh` (it jumps as the address bar shows and hides) and never a fixed height on a block with text: a phone held sideways (≈ 844 × 390) is wide but very short. `dvh` only for a full-screen overlay (mobile menu); an overlay taller than the screen scrolls (`overflow-y-auto`).
12. **Container queries** (`@container` on a parent + `@md:` on children, built into Tailwind v4) only for a component that sits in slots of different widths (the same card in a 3-column grid and in a narrow column). Sections and the page structure use the screen breakpoints.

## 1. Header / navigation
Signal: logo + row of links + button at the top. → 360–1023: logo + burger (shadcn `Sheet`, links stacked, CTA inside the sheet and optionally a small CTA next to the burger) · `lg:` links in a row. Sticky only if the design implies it. Burger button ≥ 44 px, `aria-label`.
Several pages (`Pages:` in `CLAUDE.md`): the same header on every page (`app/layout.tsx`). Page links are `next/link` (`/<slug>`), home sections are `/#<id>` (`CLAUDE.md` → Conventions → Several pages); the current page's link gets `aria-current="page"` and the design's active look (or, without one, a subtle underline / weight). The sheet closes on every link click — anchor or page link — so it is not left open on the new page.

## 2. Split hero / split block (text + media side by side)
Signal: horizontal auto layout, 2 children ≈ equal width (or 5/7). → mobile: stack — text first, media below (media first only if the block is visual-led, e.g. product shot) · `lg:` 2 columns (`grid lg:grid-cols-2` or `lg:grid-cols-[5fr_7fr]`), `items-center` · ≥1920 design.
Headline uses the fluid display token; CTA group stacks full-width on mobile.

## 3. Centered hero over a background image
Signal: full-width image fill, centered text on top. → image full-bleed `fill object-cover`, a gradient/overlay token so text stays readable at every width (the crop changes), text centered in the container, min height `min-h-[70svh] lg:min-h-[design]`. Export the image at scale 2.

## 4. Card grid
Signal: N similar children (same component / same size), horizontal or wrapped. → `grid` with columns from the breakpoints table (1 → 2 → N) — never `flex-wrap` for equal cards (rule 10). Cards: same internal padding at all widths, equal heights (`h-full` + flex column, CTA pinned with `mt-auto`).

## 5. Feature list (icon + title + text rows)
Signal: repeated small icon + text groups. → mobile: single column, icon left of text (`flex gap-4`) or icon above for centered designs · `md:` 2 cols · `lg:` design count.

## 6. Alternating rows (zig-zag)
Signal: rows where image and text swap sides. → mobile: every row = image then text (or text then image — pick one, same for all) · `lg:` restore alternation with `lg:order-last` on every second media.

## 7. Steps / process / timeline (horizontal with arrows or lines)
Signal: numbered items in a row, connectors between them. → mobile: vertical list, number on the left, connector as a vertical line (`border-l`) or hidden · `lg:` horizontal as in design; connectors are decor (`aria-hidden`).

## 8. Stats / numbers row
Signal: 3–4 big numbers with labels. → mobile: `grid-cols-2` (3 items: last spans 2 or single column) · `lg:` one row. Numbers use a fluid token.

## 9. Logo strip / partners
Signal: row of small logos. → mobile: `grid grid-cols-3` (or 2), logos `h-8 w-auto object-contain` · `lg:` one row `justify-between`. No marquee unless the design animates it.

## 10. Pricing
Signal: 2–4 plan cards, one highlighted. → mobile: stacked cards in design order (highlighted plan keeps its accent, no reordering without asking) · `md:` 2 cols when 2 or 4 plans · `lg:` design. Feature comparison tables → keep a table inside `overflow-x-auto` with a sticky first column, or convert to per-plan lists (ask).

## 11. Testimonials / horizontal list wider than the screen
Signal: row of quotes or cards that wouldn't fit in 360. → mobile: CSS scroll-snap row (`flex overflow-x-auto snap-x snap-mandatory gap-4 -mx-4 px-4`, children `snap-start shrink-0 basis-[85%]`) — the next card peeks in, the strongest "there is more" cue (dots alone are easy to miss) — or a simple stack · `lg:` grid as in design. The scroller lives inside the section — no page overflow. The last card within 3–4 swipes (more items → a stack or "show more"); never auto-advance.
**With dots (the design draws them):** the section stays a Server Component and renders the cards; a small client `<Carousel>` gets them as `pages: ReactNode[]` and adds only: the scroll-snap track; dots as `<button>`s — a small visible dot inside a transparent hit area ≥ 44 px below `lg:`, ≥ 24 px from `lg:`, hit areas never overlapping; the current dot from an `IntersectionObserver` on the slides (`aria-current="true"`); a dot click scrolls to its slide (`scrollIntoView({ inline: "start" })`, smooth only without reduced motion). Markup (W3C APG carousel): wrapper `aria-roledescription="carousel"` + `aria-label` (the section heading); each slide `role="group"`, `aria-roledescription="slide"`, `aria-label="2 of 5"`; each dot `aria-label="Show slide 2 of 5"`. Arrows, if drawn, are labelled `<button>`s. Never hijack the mouse wheel or vertical swipes. No new dependency.

## 12. FAQ
Signal: list of questions, often title on the left and list on the right. → shadcn `Accordion` (single, collapsible) · mobile: title above the list · `lg:` 2 columns as in design.

## 13. Contact / form block
Signal: form + contact info or image. → mobile: stack, form first if it is the goal of the block · inputs full width, `text-base`, labels visible · `lg:` split as in design. Form logic is a separate task — build the UI only.

## 14. Footer
Signal: logo + several link columns + bottom bar. → mobile: logo/info, then link groups in `grid-cols-2`, bottom bar stacked and centered/left · `md:` more columns · `lg:` design.

## 15. Decorative elements (blobs, shapes, rotated labels, background patterns)
Signal: absolute nodes overlapping content, not text. → `aria-hidden`, positioned relative to the container, scaled down (`scale-75 lg:scale-100`) or hidden below `lg:` if they cover content. Never let them create overflow.

## 16. Big display text / marquee words
Signal: oversized headline, often edge to edge. → fluid token, `text-balance`, allow 2–3 lines on mobile; never shrink below the mobile minimum to force one line.

## 17. Button groups
Signal: 2+ buttons in a row. → mobile: `flex flex-col gap-3`, each `w-full` · `sm:` `flex-row`, `w-auto`.

## 18. Media embeds (video, map)
→ `aspect-video w-full`, lazy (`loading="lazy"`), poster image for video.

## 19. Category tiles (icon + 1–2 word label)
Signal: 4–8 small equal tiles in one row on desktop. → 360: `grid grid-cols-2` (never one column, never `flex-wrap` — rule 10) · `sm:` one row when they fit (4 tiles → `sm:grid-cols-4`; 6–8 → `sm:grid-cols-3`, `md:grid-cols-4`) · `lg:` design. Tiles keep equal widths at every width. Coffea Categories: `grid grid-cols-2 sm:grid-cols-4 lg:flex …`.

## Writing the plan
For every block: pattern number + what happens at 360 / 412 / 768 / 1280 / ≥1920. If no pattern fits, describe the closest one and adapt; if the adaptation changes content, ask.
