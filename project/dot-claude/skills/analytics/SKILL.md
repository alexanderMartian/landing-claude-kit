---
name: analytics
description: Adds visitor analytics to a Next.js (App Router, Next 16) landing page by the Analytics switch in CLAUDE.md — umami (cookieless Umami Cloud script, no banner) or ga4 (Google Analytics 4 in basic consent mode, only together with a vanilla-cookieconsent banner; GA never loads before "Accept"); no → nothing. Also adds the CSP lines, the lead / newsletter_signup events through one lib/analytics.ts helper, the "Cookie settings" footer button (ga4) and the analytics paragraph in the Privacy texts. Use when the user runs /analytics or /landing suggests it in the qa phase.
---

# Analytics — by the Analytics switch

Code for every step lives in `references/snippets.md`; symptoms → causes → fixes in
`references/troubleshooting.md`. This file is the order of work only.

## Step 0 — scope (tell the user the mode in one line)
- Read `CLAUDE.md` → `## Project status`: `Analytics:`, `Newsletter:`, `Language:`, `Package:`.
- `Analytics: no` → say "no analytics in this project" and stop. Check nothing is left over: no
  `NEXT_PUBLIC_UMAMI_WEBSITE_ID` / `NEXT_PUBLIC_GA_ID` in `.env.example`, no analytics domains in the CSP.
- `Analytics:` missing → ask `umami | ga4 | no`, don't guess. Never derive it from the package name.
- Steps are marked [U] (umami only), [G] (ga4 only) or unmarked (both).
- Only one system per project. Switching later (umami → ga4) = run this skill again: remove the old
  system's component, CSP lines and env name, then add the new one.
- The site ID is NOT needed to run this skill: the client gives it, it is typed into Cloudflare as a
  build variable in `/deploy` step 5. Locally the script never loads (test build), so `.env.local`
  needs no ID.
- Facts this skill must not invent: the client's company name, contact email, data retention period.
  Missing → ask once, in one message.

## Step 1 — env name
`.env.example` (already in the starter) lists both names. Keep ONLY the one for this project
(`NEXT_PUBLIC_UMAMI_WEBSITE_ID` [U] or `NEXT_PUBLIC_GA_ID` [G]) and delete the other line.
`NEXT_PUBLIC_` = baked into the browser code at build time; it is a public ID, not a secret.

## Step 2 [U] — Umami script
- `components/UmamiScript.tsx` (Server Component, snippet "Umami"): `next/script` with
  `src="https://cloud.umami.is/script.js"`, `strategy="afterInteractive"`, `data-website-id` from the env,
  `data-domains` = the hostname of `SITE_URL` (`lib/site-url.ts`). Renders `null` unless `IS_PRODUCTION`
  AND the ID is set — your PC, test branches and workers.dev before launch are never counted.
- Mount `<UmamiScript />` in `app/layout.tsx` at the end of `<body>`.
- Don't add `data-exclude-search` (it strips query strings; UTM reports may break).
- No banner, no `vanilla-cookieconsent`, no "Cookie settings" button: Umami sets no cookies.

## Step 3 [G] — GA4 + cookie consent banner
1. **Ask first:** "Install `vanilla-cookieconsent` (cookie banner library, MIT, no dependencies, no
   account)? Command: `pnpm add vanilla-cookieconsent`." Wait for "yes" — the kit never adds
   dependencies on its own. "No" → stop and offer `Analytics: umami` instead.
2. **Consent default** (snippet "Consent default"): an inline `<script>` as the FIRST child of `<head>`
   in `app/layout.tsx` — defines `dataLayer` / `gtag` and sets all four Consent Mode v2 parameters
   (`ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`) to `denied`. Rendered in
   every build (it sends nothing by itself).
3. **Banner** — `components/CookieConsent.tsx` (`"use client"`, snippet "Banner"), mounted in `<body>`:
   - shown in EVERY build (your PC, previews, live) so the design and texts can be checked before launch;
     `gtag.js` is loaded ONLY when `IS_PRODUCTION`, the ID is set AND the visitor accepted analytics —
     on previews the buttons just remember the choice;
   - basic consent mode: no Google request at all before "Accept";
   - browsers that send Global Privacy Control get no banner and no analytics (`respectGpc: true`);
   - categories: `necessary` (read-only) + `analytics` (off by default) — NO marketing / ads category
     (Google Ads is a separate task);
   - "Accept all" and "Reject all" on the first layer, equal weight (`equalWeightButtons: true`);
   - withdrawing consent clears `_ga*` cookies and reloads the page (a loaded `gtag.js` can't be unloaded);
   - the library is loaded with dynamic `import()` after hydration — not in the main bundle, no layout
     shift (the banner is a fixed layer).
4. **Texts** → `content/site.ts` → `cookieBanner` (title, description with a link to `/privacy`, button
   labels, category names and descriptions, `settingsLink`) in the site language (`Language:`).
   Components never hardcode copy.
5. **Style** → `app/globals.css`: map the library's CSS variables to the site's theme tokens (background,
   text, primary color, font, radius). Both first-layer buttons must look the same — never give "Accept"
   a stronger color or size.
6. **"Cookie settings" button** — `components/CookieSettingsButton.tsx` (snippet), a `<button>` (it is an
   action, not a link) that reopens the preferences. Put it in the footer section next to the Privacy
   link. No footer section → ask where it goes.

## Step 4 — CSP (`next.config.ts`)
The CSP is a list with a comment per line — extend the existing directive line with the analytics domains and
put a `// + <service> (kit /analytics): …` comment line right above it — never touch the other entries (a
directive is one string, so a domain can't get a line of its own). Exact domains: snippet "CSP" (they come from Umami's and
Google's docs). Typical miss: the domain is in `script-src` but not in `connect-src` → the script loads,
data is never sent. The banner itself needs no new domains.

## Step 5 — events (`lib/analytics.ts`)
- Create `lib/analytics.ts` (snippet "trackEvent"): `trackEvent(name: "lead" | "newsletter_signup")`
  plus the `window.umami` / `window.gtag` types. It sends the name to Umami as is, and to GA4 as
  `generate_lead` (for `lead`) / `newsletter_signup`. No analytics loaded (PC, preview, rejected
  consent) → it does nothing and never throws.
- `components/ContactForm.tsx`: `trackEvent("lead")` right after the response is `ok`, BEFORE
  `router.push("/thank-you")` or the in-place success message — a visitor who opens `/thank-you` by a
  direct link is never counted.
- `components/NewsletterForm.tsx` (only when `Newsletter:` is not `no`): `trackEvent("newsletter_signup")`
  after a successful response. It counts form submissions, not confirmed (double opt-in) subscriptions.
- Forms call only `trackEvent` — never `window.umami` / `window.gtag` directly.

## Step 6 — Privacy texts (`content/site.ts` → `privacy.sections`)
Add an "Analytics" section in the site language, with `// PLACEHOLDER: review with the client` on the
line above it (this skill gives no legal advice — the client owns the policy):
- [U] Umami counts visits as aggregate statistics; no cookies, no personal profile. The existing
  "Cookies" section ("no cookies for tracking") stays true.
- [G] the necessary cookie `cc_cookie` that stores the visitor's choice (6 months); Google Analytics 4, only
  with consent: cookies `_ga` and `_ga_<ID>`, Google as the processor,
  possible transfer of data to the USA, retention as set in GA, how to withdraw consent (the
  "Cookie settings" button). Rewrite the "Cookies" section accordingly — it is no longer true.
Update `privacy.updated` to today's date.

## Step 7 — checks on your PC
Ask the user to start `pnpm dev` (the kit never starts servers itself), then:
- `pnpm lint` and `pnpm typecheck` pass;
- DevTools → Console: no "Refused to load / connect" CSP errors;
- [U] nothing is sent to Umami locally — expected (test build);
- [G] check the banner by hand in a normal browser — Lighthouse, visual-check and Playwright never see it (the
  library hides it from automated browsers, `hideFromBots`). The banner shows on first visit; "Accept all" and
  "Reject all" look the same; the choice is
  remembered after reload; "Cookie settings" reopens the preferences; DevTools → Network shows no
  request to `google-analytics.com` / `googletagmanager.com` locally (test build) — with either answer.
The real check ("a visit shows up", "reject → no Google requests") happens on the live site in
`/deploy` step 8; problems → `references/troubleshooting.md`.

## Step 8 — report and Decisions
- One line in `## Decisions`: `Analytics: <umami|ga4> set up <YYYY-MM-DD> — events: lead[, newsletter_signup]`.
- Tell the user what to ask the client (one message):
  - [U] register at cloud.umami.is (free Hobby plan: 1 website, no team access — so it must be the
    client's own account), add the website with the live domain, send the **Website ID** (a UUID);
  - [G] create a GA4 property, send the **Measurement ID** (`G-…`); after the first lead mark
    `generate_lead` as a key event; keep Enhanced measurement on (page changes based on browser
    history events). Tell the client in plain words: GA4 counts only visitors who pressed "Accept",
    so its numbers will be lower than the real traffic.
- The ID goes into Cloudflare as a build variable in `/deploy` step 5 (a change needs a new build).
