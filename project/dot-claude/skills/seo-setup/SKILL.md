---
name: seo-setup
description: Adds SEO to a Next.js (App Router, Next 16) landing page in one of two modes driven by the SEO switch in CLAUDE.md — hygiene (title, description, favicon, lang, preview-blocking robots) or full (everything plus OpenGraph/Twitter via the opengraph-image file convention, sitemap, canonical, JSON-LD for a local business, keyword phrases woven into metadata and — via /client-copy — visible copy, NAP consistency with Google Business Profile, Search Console). Live vs test is decided by the build (next.config.ts: Cloudflare + main + PRODUCTION_URL), fail-closed indexing. Use when the user runs /seo-setup or /landing suggests it in the qa phase.
---

# SEO setup — two modes by the SEO switch

## Scope — read this first, tell the user the mode in one line
- Read `CLAUDE.md`: the `SEO:` switch, `Package`, `Business`, `Hosting`, site language, `Pages:` — and
  `content/site.ts` (name, address, phone, hours, socials, menu).
- **Several pages** (`Pages:` lists more than the home page): every page gets its own title and description
  (step 2b), full mode its own canonical and OG URL; the sitemap, keyword phrases and checks cover every page.
  Starter pages: `/privacy` is a normal page, `/thank-you` is never indexed.
- **Mode by the `SEO:` switch** (in the `## Project status` header, not the Conventions bullet) — `hygiene` → steps marked [H] only; `full` → all steps. The switch
  is filled by /landing intake from the package; never derive the mode from the package name
  yourself. `SEO:` missing → ask the user which mode, don't guess.
  `Package: portfolio` or a fictional business → full structure but JSON-LD
  is `WebSite` only (step 6) — never put an invented address, phone or hours into structured data.
- This skill covers **on-page, technical and on-site local SEO** — everything that lives in the
  code. Off-page work (links, citations, running Google Business Profile, collecting reviews,
  content marketing) is ongoing marketing, not a one-time setup, and is outside every package.
  Rankings are never guaranteed — say so whenever a client asks.
- Missing facts (site URL, address, phone, hours) → ask once, in one message. Never invent them.
- Semantic markup, single `<h1>` and image `alt`s are NOT steps here — the build rules and
  section-check/visual-qa already enforce them.
- Before starting, read the Next.js docs bundled in `node_modules/next/dist/docs/` for Metadata,
  `opengraph-image`, `icon`, `sitemap`, `robots`, `viewport` — follow them where this file differs.

## Step 1 [H] — one site URL (`lib/site-url.ts`, already in the starter — check, don't rewrite)
It must read exactly like this (an older project with `??` or other comments → bring it in line):
```ts
// Site address for SEO (canonical, sitemap, OpenGraph). On Cloudflare next.config.ts fills NEXT_PUBLIC_SITE_URL
// from PRODUCTION_URL on the live build only; test builds get "" — so `||` (not `??`): empty → localhost placeholder.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

// Fail-closed: indexable ONLY on the live build (Cloudflare + main + PRODUCTION_URL, see next.config.ts).
// Your PC, test branches and workers.dev before launch stay out of Google.
export const IS_PRODUCTION = process.env.NEXT_PUBLIC_ENV === "production";
```
Live vs test is decided once per build in `next.config.ts` (the `env` block) — the user's only
action is typing `PRODUCTION_URL` on launch day (`/deploy` step 7). Never add a "set
NEXT_PUBLIC_ENV=production" instruction anywhere; `.env.example` already explains all three names.
Use `SITE_URL` everywhere below — never hard-code the domain. The worst failure of this scheme is
"site not indexed until `PRODUCTION_URL` is set", never "previews indexed forever".

## Step 2 [H] — metadata in `app/layout.tsx`
Keep the existing layout JSX. Hygiene mode adds:
```tsx
import type { Metadata, Viewport } from "next";
import { SITE_URL, IS_PRODUCTION } from "@/lib/site-url";

export const metadata: Metadata = {
  title: { default: "<Business> — <value prop>" },   // ≤ 60 chars
  description: "<140–160 chars: what, for whom, where (city for a local business), main CTA>",
  robots: IS_PRODUCTION ? { index: true, follow: true } : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "<page bg or brand color from app/globals.css>" };
```
`<html lang>`: `en` / `uk` … as the site language. Title/description copy comes from the page
content, in the site's language; in full mode they are written with the keyword phrases (step 7).
Several pages → `title.template: "%s | <Business>"` in hygiene mode too.

**Full mode extends the same object:** `metadataBase: new URL(SITE_URL)`,
`title.template: "%s | <Business>"`,
`openGraph` (type website, siteName, locale `en_US | uk_UA`, title, description — no `url` here),
`twitter: { card: "summary_large_image" }`, and — once the client has a Search Console code —
`verification: { google: "<code>" }` (leave a commented line until then).
**No `alternates` / `openGraph.url` in the layout:** Next.js passes layout metadata to every page, so a
`canonical: "/"` there tells Google that `/about` and `/privacy` are copies of the home page. Each page sets its own
(step 2b). An older project with `alternates: { canonical: "/" }` in the layout → move it to `app/page.tsx`.
Don't list OG images here — step 3 adds them through the file convention.

## Step 2b — metadata of every page ([H] title + description; [full] canonical + OG URL)
Next.js merges metadata shallowly: a page's `openGraph` object replaces the layout's whole `openGraph` (siteName and
locale are lost). So in full mode every page builds its metadata with one helper — the rule lives in one file:
```ts
// lib/metadata.ts — per-page metadata. Next.js replaces a nested openGraph object instead of merging it,
// so every page passes through here and gets the full set (canonical, OG url, siteName, locale).
import type { Metadata } from "next";

export function pageMetadata({ path, title, description }: { path: string; title?: string; description: string }): Metadata {
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, siteName: "<Business>", locale: "<en_US | uk_UA>", ...(title ? { title } : {}), description },
  };
}
```
- Full mode: `app/page.tsx` → `export const metadata = pageMetadata({ path: "/", description: "<home description>" })`
  (no `title` — the layout's `title.default` stays); every extra page of `Pages:` →
  `pageMetadata({ path: "/<slug>", title: "<page title>", description: "<its own 140–160 chars>" })`;
  `app/privacy/page.tsx` → `path: "/privacy"`.
- Hygiene mode: no helper — every extra page exports `{ title, description }` only.
- `app/thank-you/page.tsx` (both modes) → `robots: { index: false, follow: false }`: a page after the form has no
  place in search.
- Each page's title and description describe that page (an About page says who the business is), never copy the
  home page's.

## Step 3 — social preview image (`app/opengraph-image.*`) [full]
Next.js adds `og:image` (+ size, type, alt) automatically for `app/opengraph-image.png|jpg`
(1200×630) with `app/opengraph-image.alt.txt`.
- The user has an image → put it there (≤ 1 MB). Remove any `public/opengraph-image.png` reference.
- If not → ask. Offer, with the user's OK, a generated card `app/opengraph-image.tsx`
  (`ImageResponse`: business name + one line + brand colors). Never invent a photo.

## Step 4 [H] — icons
- `app/icon.svg` or `app/icon.png` (from the logo; 32×32+ for PNG) and `app/apple-icon.png`
  (180×180). Delete the create-next-app `app/favicon.ico` if it is still the default icon.
- No logo file → ask; don't draw one.

## Step 5 — robots [H] and sitemap [full]
`app/robots.ts` is written in BOTH modes — preview protection is safety, not marketing:
```ts
import type { MetadataRoute } from "next";
import { SITE_URL, IS_PRODUCTION } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  if (!IS_PRODUCTION) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/" }], sitemap: `${SITE_URL}/sitemap.xml` };
}
```
In hygiene mode there is no sitemap — drop the `sitemap` property there. Never disallow `/_next/`.
`app/sitemap.ts` [full]: one entry `{ url: SITE_URL, lastModified: <date of last content change> }`, plus
`${SITE_URL}/<slug>` for every extra page of `Pages:` and `${SITE_URL}/privacy`; never `/thank-you`.

## Step 6 — JSON-LD [full] (in `app/layout.tsx`, inside `<body>`)
Render once, escaped against XSS:
`dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}`.

**Portfolio / fictional** → only `{ "@type": "WebSite", name, url: SITE_URL }`.
**Real local business** → `@graph` with the business and the website. Pick the most specific type:
café `CafeOrCoffeeShop` · restaurant `Restaurant` · bakery `Bakery` · bar `BarOrPub` · beauty salon
`BeautySalon` · hair salon/barber `HairSalon` · dentist `Dentist` · gym `ExerciseGym` · car repair
`AutoRepair` · hotel `Hotel` · other with an address `LocalBusiness` · online-only `Organization`
(+ `areaServed`). Extend this list when a new kind of client appears.
Required by Google: `name`, `address`. Everything else only if real: `telephone`, `priceRange`,
`geo` (only if the user gave coordinates), `openingHoursSpecification`, `sameAs` (social URLs),
food places: `servesCuisine`, `menu` (anchor URL), `acceptsReservations`.
- Keep the values in a `business` object in `content/site.ts` and build both the visible
  footer/contacts AND `jsonLd` from it — page text and structured data must never disagree.
- **NAP consistency** (Name, Address, Phone): the values must match the client's Google Business
  Profile exactly, character for character — Google cross-checks them. Ask the user to confirm
  against GBP; list any mismatch as a question, don't pick a side yourself.
- **FAQPage** (optional): if the landing has an FAQ section, add a second `@graph` node
  `{"@type": "FAQPage", mainEntity: [...Question/Answer from content/site.ts]}` — answers verbatim
  from the page, never invented. Several pages → the FAQPage script goes into the page that shows the FAQ
  (`app/page.tsx` or `app/<slug>/page.tsx`), not the layout: markup must describe the page it is on.
- **Never add `aggregateRating` / `Review` markup from the site's own testimonials** —
  self-serving review markup violates Google's guidelines and risks a manual action. Reviews
  belong in Google Business Profile.

## Step 7 — keyword phrases [full]
Keywords live on two layers; this skill NEVER edits visible copy itself.
1. **Agree the phrases.** Propose 3–5 phrases people would search for this business
   («coffee shop Brooklyn», «кав'ярня Поділ»), from the business type + city + services, in the
   site's language. Several pages → phrases per page: 3–5 for the home page, 1–3 for each extra page (what
   that page is about — «barista courses Kyiv» for a courses page); one phrase belongs to one page, so pages don't
   compete. The user confirms them with the client. Line B tip: when the user designs in
   Claude Design themselves, agree the phrases BEFORE generating the design and feed them into the
   design prompt — then headings are born optimized.
2. **Meta layer (this skill's own job):** weave the phrases into title, description and the OG
   title/description of step 2 (and each page's own, step 2b). This never touches the design.
3. **Visible layer (analysis + proposals only):** read `content/site.ts`, build a coverage table (one per page —
   its H1, headings and texts) —
   each phrase: found in H1 / section headings / body / image alts (count inflected forms, not
   only exact matches) → missing where → proposed edit (field, «було → стало»). Post the table
   and STOP. Rules: 1–2 natural occurrences per phrase maximum — no keyword stuffing; a phrase
   that doesn't fit naturally stays meta-only (say so honestly).
4. **Execution of approved text edits goes through `/client-copy`** — it owns safe copy changes:
   rewrites the fields, sets `copyUpdated: true` in the affected sections' specs (so
   section-check stops comparing those texts against the design) and records a Decisions line.
   The design is a contract with the client — visible words change only with the client's OK.
   Exception: image `alt` texts are not design-visible; this skill may edit them directly after
   showing the list.
5. After approved edits: re-run `node scripts/section-check.mjs <id>` for the affected sections —
   geometry must stay clean (height comes from content, a slightly longer heading must not break
   layout) — and glance at the section screenshot.

## After all steps
1. `pnpm typecheck`, `pnpm lint`, `pnpm build` — report errors.
2. List what was created/changed, one line each, and what is still missing (OG image, icon,
   address, Search Console code…).
3. After deploy, tell the user to check:
   - `<SITE_URL>/robots.txt` (and that a preview deployment's robots says `Disallow: /`);
     [full] `<SITE_URL>/sitemap.xml`
   - [full] Rich Results Test — https://search.google.com/test/rich-results (business type
     detected, no errors) and https://validator.schema.org
   - [full] Social preview — https://www.opengraph.xyz or
     https://developers.facebook.com/tools/debug/
   - [full] Google Search Console: add the domain, submit the sitemap, request indexing of `/` and of every
     extra page.
   - Several pages: open every page and check its `<title>`, description and ([full]) `<link rel="canonical">` —
     each page points to itself (`curl -s <SITE_URL>/about | grep -o '<link rel="canonical"[^>]*>'` downloads the
     page and prints only its canonical tag).
4. [full] **Google Business Profile mini-checklist for the client** (hand it over — GBP is the
   single strongest local ranking factor, stronger than anything in the code): claim and verify
   the profile (business.google.com) · pick the most specific primary category · fill hours,
   phone, website, photos · keep NAP identical to the site · collect and answer reviews. Bonus:
   import the profile into Bing Places (one click, free visibility).
5. Honest closing line for the client when relevant: this setup makes the site fully readable and
   indexable; positions in Google depend on competition, reviews and off-page work and are not
   guaranteed in any package.
