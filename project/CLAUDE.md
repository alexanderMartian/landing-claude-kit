# Project: <CLIENT NAME> landing

@AGENTS.md
<!-- Next.js rules for AI agents (created by create-next-app / next dev): read the bundled docs in node_modules/next/dist/docs/ before writing Next.js code. -->

<One line: what the business is, who the audience is, the main CTA.>
Package: <Basic | Standard | Premium | custom | portfolio>. Live URL: <https://...>

## Project status
<!-- Header filled by /landing intake at project start; updated after every section.
     The only source of truth for progress. -->
- Business: <name — what it does, in one line>
- Package: <Basic | Standard | Premium | custom | portfolio>   <!-- deal label only; skills read the feature switches below -->
- SEO: <hygiene | full>   <!-- feature switches: filled by intake (defaults from packages.md when it exists, otherwise asked one by one) -->
- Animations: <standard | rich>
- Newsletter: <brevo | other: ... | no>   <!-- brevo = signup form + welcome email (autoresponder in the Brevo dashboard) -->
- Analytics: <umami | ga4 | no>   <!-- umami: cookieless, no banner; ga4: needs a cookie consent banner -->
- CMS: <no | sanity>   <!-- sanity: not implemented in this kit version -->
- Support: <no | 30 days>
- Wide: grow   <!-- above the widest artboard: grow (default) = sizes and the content column keep growing up to 2560, step 2 of figma-import / html-import completes it to `grow · 2560 · +N%`; center = the design stays as is, centred (on request) — breakpoints.md → Above the widest artboard -->
- Design source: <figma | claude-design>
- Figma file: <exact file name as shown in Figma>   <!-- line A only; figma-import checks it against the file open in Figma -->
- Figma link: <https://www.figma.com/design/...> — a copy in my drafts, read through the Figma MCP Bridge plugin   <!-- line A only -->
- Artboards: <W> <node-id> (primary) · <W> <node-id> · …   <!-- line A only; home page — an extra page has its own line under its table; filled by figma-import step 1 after the user confirms; primary = widest → design/, every other artboard → design/<W>/; one artboard = one entry -->
- Reference: design/reference.html, <W>px · measured at <W>, <W>, … · @media <N> / <N> / …  | desktop only   <!-- line B only; home page — an extra page has its own line under its table; widths and @media boundaries from spec-from-html --probe, confirmed by the user (the boundaries are our breakpoints); untouched backup in design/reference.orig.html -->
- Pages: / (home)   <!-- pages built from the design; an extra page (Premium, or the "Additional page" extra) is added as ` · /<slug> — <name>` (e.g. `/ (home) · /about — About us`). Privacy / 404 / thank-you are starter pages — never listed here -->
- Language: <uk | en | ...>
- Main CTA: <the one action a visitor must take, e.g. "Book a table">
- Form: <resend | slack | telegram | other: ...>
- Messenger: <whatsapp: +380... | telegram: @name | phone: +380... | no>   <!-- floating chat/call button -->
- Hosting: cloudflare   <!-- always: the client's own Cloudflare account, built from this repo by Cloudflare -->
- Repo: <https://github.com/<client-org>/<project>>   <!-- in the client's own GitHub organization, never a personal account; created with "Use this template" from https://github.com/alexanderMartian/landing-starter -->
- Deploy: not started   <!-- not started | named | invited | connected | preview | live | handed over — set by /deploy; can start right after scaffold -->

- Phase: intake   <!-- intake | scaffold | build | qa | done -->
- Tokens: ⬜   <!-- ✅ when colors, fonts, type scale and spacing are in app/globals.css -->

| # | Section | id | Figma node | Status | Notes |
|---|---|---|---|---|---|
| 1 | <filled by figma-import / html-import step 1> | `<id>` | <node-id; extra artboards: `· 375: <node-id>` (`375: —` = not on that artboard); — on line B> | ⬜ | |

Status: ⬜ not started · 🔄 in progress · ✅ done (spec match at every artboard width + rules OK at 360–2560 + lint/typecheck + committed) · Notes `re-pull (change N)` / `new (change N)` = a design change in progress (`/redesign` continues it) · Header and footer (`app/layout.tsx`) are rows of the home table only — an extra page's table lists only its own sections

<!-- An extra page gets its own block below, in the order of `Pages:` — written by figma-import / html-import step 1:
### Page /<slug> — <name>
- Artboards: …   (line A, same format as above)  |  - Reference: design/<slug>/reference.html, …   (line B)
| # | Section | id | Figma node | Status | Notes |   (same columns and statuses as the home table) -->

## Stack
Next.js (App Router) + TypeScript · Tailwind CSS · shadcn/ui · lucide-react · Motion (`motion/react`) ·
React Hook Form + Zod · Route Handlers: lead form via `FORM_PROVIDER` (resend | slack | telegram),
`app/api/subscribe` for the newsletter (Brevo; only when `Newsletter:` is not `no`) ·
next/image · next/font · Metadata API — SEO scope by the `SEO:` switch (see `/seo-setup`) · pnpm.
Analytics per the `Analytics:` switch: `umami` (cookieless script, site ID from the client) or `ga4` (only together
with the cookie consent banner — GA4 must not load before consent); `no` → no analytics code at all. Set up by
`/analytics` in the qa phase.
Hosting: Cloudflare Workers via the OpenNext adapter, built by Cloudflare from the GitHub repo on every push —
no Vercel- or Netlify-specific features anywhere.
GSAP only if the client asked for it. Sanity CMS only when `CMS: sanity` (not implemented in this kit version yet).

## Commands
- `pnpm dev` — dev server on http://localhost:3000
- `pnpm lint` / `pnpm typecheck` (runs `next typegen` first — route types like `LayoutProps`) / `pnpm format`
- `pnpm build` then `pnpm start` — production build; `pnpm prod` — build + start on port 3001 (for Lighthouse)
- `pnpm qa:visual [paths...]` — whole-page screenshots + checks at the standard widths (dev server must run); pass every page of `Pages:` (`/ /about`)
- `pnpm qa:lh` — Lighthouse summary (production server must run)
- `node scripts/section-check.mjs <section-id> [--route <slug>] [--widths 360,1920]` — one section vs `design/<id>.*` (and `design/<W>/<id>.*` at every extra artboard width): numbers, texts, pixel diff, glyph positions (`ink`, what a PerfectPixel overlay shows) + layout rules at 360–2560 → `.qa/sections/`; `--route <slug>` = an extra page: opens `/<slug>` and reads `design/<slug>/`; without it — the home page and `design/`
- `node scripts/section-check.mjs --page [--route <slug>]` — every section's position on the page vs `design/page.json` and each `design/<W>/page.json` (gaps between sections); `--route` as above
- `node scripts/spec-from-html.mjs design/reference.html --probe [--width 1440]` — line B only: is the reference adaptive, its `@media` boundaries, proposed widths (writes nothing); an extra page: `design/<slug>/reference.html`
- `node scripts/spec-from-html.mjs design/reference.html [--width 1920 | --widths 1440,768,375] [--section <id>] [--force | --keep-copy]` — line B only: measure the annotated reference → `design/page.json`, `*.spec.json`, `*.png` (+ `design/<W>/` per extra width); writes next to the reference it measures (`design/<slug>/reference.html` → `design/<slug>/`)
- `node scripts/design-compare.mjs [--offsets | --measure "<text>" | --shots [--section <id>]] [--width <W>] [--route <slug>]` — manual measuring helpers (beacons from specs, text positions, side-by-side shots); `--width` picks the artboard, `--route` the extra page
- shadcn component: `pnpm dlx shadcn@latest add <name>` (style `new-york`, see `components.json`); then check `package.json` — the CLI can add a stray package (`cn` on Hofmann): remove what the component doesn't import. `button`, `input`, `label`, `textarea`, `sheet` are already in `components/ui/`
- `pnpm check:size` — OpenNext build for Cloudflare + Worker size (limit since 2026-09-04: 64 MiB uncompressed on every plan — "Total Upload" in the output; gzip is shown for reference only). Linux/CI only — on Windows Cloudflare builds it for you after push; don't run it locally

## Structure
- `app/` — routes; `app/layout.tsx` holds fonts, metadata defaults, JSON-LD, the `@container` wrapper (header, page, footer) and `<MessengerButton />` outside it
- `app/<slug>/page.tsx` — an extra page from the design (`Pages:`): its sections in design order and its own `metadata`. Reserved slugs: `privacy`, `thank-you`, `api`
- `app/privacy/page.tsx` (every package), `app/not-found.tsx` (custom 404), `app/thank-you/page.tsx` (Standard+; deleted on Basic) — texts in `content/site.ts`
- `app/api/contact/route.ts` — lead form endpoint (`FORM_PROVIDER` switch); `app/api/subscribe/route.ts` — newsletter signup (Standard+)
- `components/ui/` — shadcn (generated; edit only when needed)
- `components/` — `ContactForm`, `NewsletterForm` (deleted when `Newsletter: no`), `MessengerButton` (`messenger` in content; with `MessengerLift` it rises above the element marked `data-messenger-avoid` — put it on the footer's bottom row), `SocialIcons` + `BrandIcon` (brand SVGs); added by `/analytics` only: `UmamiScript` (umami) or `CookieConsent` + `CookieSettingsButton` (ga4)
- `components/sections/` — one file per landing section (Hero, Services, Pricing, FAQ, Contact…)
- `content/site.ts` — ALL texts, links, prices, contacts, and the `business` object (name, address, phone, hours — footer and JSON-LD are both built from it). Components never hardcode copy.
- `lib/` — `utils.ts` (cn — its `font-size` list holds every `@utility text-*` name of `globals.css`, else `cn` drops a size next to a colour), `schemas.ts` (Zod schemas shared by client and server), `site-url.ts` (SITE_URL + IS_PRODUCTION), `notify.ts` (server-only delivery to Resend / Slack / Telegram / Brevo with plain `fetch`), `analytics.ts` (added by `/analytics`: `trackEvent()` — forms report leads only through it, never call Umami / Google directly), `metadata.ts` (added by `/seo-setup` in full mode: `pageMetadata()` — every page's canonical and full openGraph; pages never write `alternates` / `openGraph` by hand)
- `wrangler.jsonc` (Worker name, IMAGES binding — the name and its self-reference are set by `/deploy`; `workers_dev` / `preview_urls` / `keep_vars` explained in its comments), `.node-version` (Node for Cloudflare builds), `open-next.config.ts` (adapter, kept empty), `public/_headers` (cache for static files)
- `public/` — images, favicons (`public/images/<section-id>/` — per-section assets)
- `design/` — design references, two shapes by `Design source:`.
  Line A (figma), written by `figma-import`: `page.json` (section positions and gaps), per section `<id>.png` + `<id>.spec.json`.
  Line B (claude-design): `reference.html` (annotated with `id`/`data-spec` attributes only) + `reference.orig.html` (untouched backup) + the same `page.json` / `*.spec.json` / `*.png` generated by `spec-from-html.mjs`.
  Several artboards (Figma mobile / tablet frames, or extra measured widths of an adaptive reference): the widest stays in `design/`, every other one in `design/<W>/` with the same `page.json` / `<id>.spec.json` / `<id>.png`.
  Extra pages: everything of one page lives in `design/<slug>/` — the same `page.json` / `<id>.spec.json` / `<id>.png`, its artboards in `design/<slug>/<W>/`, on line B its own `reference.html` + `reference.orig.html`. A slug is lowercase Latin kebab-case and never only digits (digit folders are artboard widths).
  `*.png` anywhere under `design/` is gitignored (`design/**/*.png`).

## Conventions
- Server Components by default. `"use client"` only for interactivity (Motion, forms, toggles) and keep those components small.
- Mobile-first Tailwind. Check 360px first.
- Fluid sizes (`clamp()`) use `cqi`, never `vw` — `vw` counts the ~15 px desktop scrollbar. `app/layout.tsx` wraps header, page and footer in `<div className="@container">`; every fixed element (messenger, cookie banner, toasts) stays outside it. `sizes` of images keeps `vw`.
- Wider than the widest artboard: by the `Wide:` switch. `grow` → type utilities get `@variant wide { font-size: calc(V * var(--wpx)) }`, local values `wide:*-grow-<V at W>` (`wide:pt-grow-140`), the container grows, paragraphs keep their line length in `em` capped at ≈ 75 characters (`ch`). Never edit classes below `wide:` for it — every artboard stays exact.
- No fixed heights on text, cards or sections: no `h-*`, no `max-h-*` + `overflow-hidden` on text. Height comes from content; sections use `min-h-*`; text width via `max-w-*`. Fixed sizes only for icons, avatars, dots.
- Spacing between sections: `mt-section-*` utilities (from `design/page.json`), set on the section in the page that renders it (`app/page.tsx` or `app/<slug>/page.tsx`); sections accept `className`.
- Several pages: section ids are unique across the whole site (`about-hero`, never a second `hero`). Header and footer are shared (`app/layout.tsx`) and built from the home design. Links to home sections are `/#<id>` (they work from every page), links between pages use `next/link` (`/<slug>`), the current page's nav link gets `aria-current="page"`. A one-page site keeps plain `#<id>` anchors.
- Colors, radii, fonts come from theme tokens — no raw hex values in components. Merge classes with `cn()`.
- Images: always `next/image` with `width`/`height` or `fill` + `sizes`. Only the hero (LCP) image gets the `preload` prop — the official Next 16 replacement for the deprecated `priority`. Don't use `loading="eager"` + `fetchPriority="high"` instead: it gives no preload hint in `<head>`.
- Fonts: `next/font`, families as in the design, `display: "swap"`. An extra family gets its own token/utility; never swap `--font-sans` for one section.
- Animations: added at the end with `/animate` — CSS first (tokens in `globals.css`, `data-reveal` + one `RevealObserver`, hover via Tailwind classes), the Motion library only for what CSS can't do (exit, layout, drag); rich effects only when `Animations: rich`. Never animate the first screen on load; only transform/opacity; everything respects `prefers-reduced-motion`. Don't add animations while building sections.
- Forms: one Zod schema in `lib/schemas.ts` → `zodResolver` on the client AND `safeParse` in the route handler. Add a honeypot field (validated loosely — the route answers a filled honeypot with a fake success). Return `{ ok: boolean, error?: string }`. Errors and the submit status never move the layout: an always-rendered slot (`<FieldError>`, overlaid in the design's gap or one reserved line), one-line error and status texts in `content/site.ts` (`lib/schemas.ts` reads them), validation on submit (`.claude/skills/_shared/references/forms.md`).
- Server code calls external services with plain `fetch` (see `lib/notify.ts`), never their SDKs — a small Worker starts fast (Cloudflare allows 1 s of startup CPU). Visitor input goes out as plain text only (Slack: escape `& < >`).
- Security headers and the CSP live in `next.config.ts`; the CSP is a list with a comment per line — add a service's domain to the right directive line with a comment line above it naming the service; never touch the other entries or rewrite the list. `'unsafe-eval'` stays dev-only.
- Social icons: `<SocialIcons />` / `<BrandIcon />` with brand SVGs from Simple Icons (CC0). Lucide has no brand logos — use it only for generic UI icons.
- `next` stays ≥ 16.2.3 and is updated together with `@opennextjs/cloudflare` (the adapter supports specific Next versions).
- Secrets only in env vars: `FORM_PROVIDER`, `RESEND_API_KEY`, `SLACK_WEBHOOK_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`, newsletter keys (`BREVO_API_KEY`, `BREVO_LIST_ID`). Never `NEXT_PUBLIC_` for secrets. Keep `.env.example` updated (it also lists `PRODUCTION_URL` — a Cloudflare build variable set only on launch day — and the public values `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ENV` and, when used, `NEXT_PUBLIC_UMAMI_WEBSITE_ID` / `NEXT_PUBLIC_GA_ID`).
- SEO: scope depends on the `SEO:` switch — `/seo-setup` does `hygiene` or `full`. The domain lives only in `lib/site-url.ts` (`SITE_URL`, `IS_PRODUCTION`). Live vs test is decided by the build in `next.config.ts`: live only when Cloudflare builds `main` AND `PRODUCTION_URL` is set (typed on launch day, `/deploy` step 7); everything else is test (noindex, `[PREVIEW]` leads) — fail-closed. Never type `NEXT_PUBLIC_ENV` / `NEXT_PUBLIC_SITE_URL` in the Cloudflare dashboard. Exactly one `<h1>` per page; `<html lang>` set; every extra page exports its own `metadata` — scope by `/seo-setup`.
- Accessibility: semantic tags (`header`, `main`, `section` with headings, `footer`), labels on all inputs, visible focus, links for navigation / buttons for actions, alt text on meaningful images (`alt=""` on decorative).
- TypeScript strict: no `any`, no unnecessary `!`.
- Stale CSS: an edit that "has no effect" → first check that it reached the browser (the element's computed style, or the class in the CSS the dev server serves). Not there → the dev server stopped rebuilding (Turbopack misses `globals.css` edits now and then): ask me to restart `pnpm dev`; never rewrite working code or explain it away.
- Never invent testimonials, reviews, client logos, stats or awards. Design copy (Lorem ipsum included) is rendered verbatim; fake copy is marked with a `// PLACEHOLDER: ...` comment above the field in `content/site.ts` — never inside the rendered text or `alt`. `alt` describes the image.

## Decisions
<!-- Deliberate choices with a date, one line each (accepted Lighthouse score, placeholder links, skipped features…).
     /client-copy adds a line here for every section whose copy it rewrote (the section's spec gets "copyUpdated": true);
     /redesign adds a `design change N` line per run (revisions used) and a line when a section takes the client's
     new copy from the design;
     /seo-setup adds the agreed keyword phrases. Reviewers and agents read this and must not report these as problems. -->

## Definition of Done
1. Section/feature done → `pnpm lint` and `pnpm typecheck` pass.
2. Before showing the client → `pnpm build` passes, then I run (or ask you to run) `visual-qa` and `landing-auditor`. Target Lighthouse ≥ 90 in every category on mobile.
3. Before deploy → `code-reviewer` on the full diff, no Critical items left.

## Don't
- Don't install packages, change the stack, or add a CMS without asking.
- Don't edit `components/ui/` wholesale or reformat files you didn't change.
- Don't start or stop the dev / production servers (`pnpm dev`, `pnpm prod`) — if a check needs one, ask me to start it.
- Don't create `middleware.ts` / `proxy.ts` (the OpenNext adapter doesn't support `proxy.ts` yet; headers go through `next.config.ts`).
- Don't enable `cacheComponents` / `"use cache"` (create-next-app 16.4 turns it on; a static landing doesn't need it) and don't use `export const runtime = "edge"` (unsupported by the adapter).
- Don't rewrite files with shell commands — Edit/Write only, so the diff is visible. Line endings are normalized by `.gitattributes`; don't "fix" them with scripts.

# Compact instructions
When compacting, keep: current task and its acceptance criteria, files changed, failing checks and their errors. Drop exploration output and old screenshots.
