# Analytics troubleshooting

Symptom → cause → fix. Match the symptom (and the exact error text) before proposing a fix — never guess a cause
that you can't see in the browser, the build log or the code. Causes are listed from the most common. Fixes point
to the steps of `SKILL.md` and the snippets in `snippets.md`. Rows marked (check) come from general experience,
not from a verified page — confirm before telling the client.

Where to look (on the live site unless stated otherwise):
- DevTools → Network, filter `umami` or `google`: was the script loaded, are data requests sent?
- DevTools → Console: CSP errors ("Refused to load / connect") and script errors.
- DevTools → Application → Cookies: `cc_cookie` (the banner's choice), `_ga`, `_ga_…` (Google Analytics).
- Umami: the website → Realtime. GA4: Reports → Realtime.
- Is this the live build? `curl -s https://<domain>/robots.txt` (downloads the file and prints it) allows
  indexing only on the live build — a test build never loads analytics (`IS_PRODUCTION`).

## Umami

| Symptom | Cause | Fix |
|---|---|---|
| Umami shows zero visits | 1) Not the live build — `PRODUCTION_URL` not set yet (`/deploy` step 7). 2) `NEXT_PUBLIC_UMAMI_WEBSITE_ID` missing in Build variables, or added after the last build. 3) `data-domains` ≠ the address in the browser (`www.` vs none). 4) An ad blocker on your own browser | 1) Expected before launch. 2) Add the ID (`/deploy` step 5), then push or retry the build — `NEXT_PUBLIC_` values are baked in at build time. 3) Compare the tag's `data-domains` with `location.hostname` in the Console; `SITE_URL` must be the address visitors use (redirect the other one). 4) Test in a private window without extensions |
| No `<script src="https://cloud.umami.is/script.js">` in the live page | `<UmamiScript />` not in `app/layout.tsx`, or one of its conditions is false (live build, ID) | Check the layout and step 2; the script is added after hydration — look in Elements, not in View source |
| Visits from workers.dev or a test branch are counted | The test build thinks it is live | Not an analytics bug — `next.config.ts` live/test rule → `/deploy` troubleshooting |
| `lead` / `newsletter_signup` never appear in Umami → Events | `trackEvent(...)` missing in the form, placed before the `ok` check, or the request failed | Step 5 + snippet "Forms"; send a real test lead on the live site and watch Network for the Umami request |
| Real traffic is higher than Umami shows | Visitors' ad blockers block `cloud.umami.is` (check) | Normal partial loss; nothing to fix |

## GA4 and the banner

| Symptom | Cause | Fix |
|---|---|---|
| GA4 Realtime empty after "Accept all" | 1) Not the live build. 2) `NEXT_PUBLIC_GA_ID` missing or added after the build. 3) CSP blocks Google (Console). 4) Ad blocker | 1–2) As in Umami row 1. 3) CSP section below. 4) Private window without extensions. Network must show `gtag/js?id=G-…` and then data requests to `…google-analytics.com` |
| A request to a Google domain BEFORE any choice in the banner | Rarely our code (gtag.js loads only after "Accept"). Usually an embed: Google Maps, YouTube, Google Fonts by URL, a Calendly widget — an iframe loads its own Google scripts and cookies (check) | Find the initiator in Network. YouTube → `youtube-nocookie.com`; a map → a static image with a link, or load the iframe only after a click; fonts → `next/font` (self-hosted). Never "fix" it by loading GA earlier |
| The banner doesn't appear | 1) A choice is already stored (`cc_cookie`). 2) The browser sends Global Privacy Control (Brave, DuckDuckGo, Firefox with the setting) — `respectGpc` hides the banner on purpose (check which browsers). 3) An automated browser (Lighthouse, Playwright) — `hideFromBots`. 4) The library failed to load (Console) | 1) Delete the site's cookies (Application → Cookies) and reload. 2–3) Expected. 4) Is `vanilla-cookieconsent` in `package.json`, is `<CookieConsent />` in `app/layout.tsx`? |
| The banner shows on every page load | The choice is not saved: this browser blocks cookies for the site, or a `cookie` option (name, domain) was added to `run()` | Test in a normal window with default settings; keep `run()` as in snippet "Banner" (no `cookie` option) |
| "Accept all" and "Reject all" look different | Someone restyled one button or removed `equalWeightButtons` | Restore snippet "Banner style" and the `guiOptions` block — equal buttons are an EU requirement, not a design choice |
| Banner colours or font don't match the site | The `#cc-main` variables block is missing, or the project renamed its tokens | Snippet "Banner style"; map to the project's own token names |
| "Cookie settings" does nothing | `<CookieConsent />` is not mounted, so the library was never started | Mount it in `app/layout.tsx` (snippet "Consent default") |
| `_ga*` cookies remain after withdrawing consent | The `autoClear` block was changed, or GA set its cookies on a parent domain the library doesn't try (check) | Restore the `analytics.autoClear` block; check Application → Cookies for the cookie's Domain column |
| GA4 numbers are much lower than Umami or the real traffic | Basic consent mode: GA counts only visitors who pressed "Accept" (by design), plus ad blockers | Nothing to fix — tell the client in plain words (`SKILL.md` step 8) |
| `generate_lead` is not in Admin → Events, so it can't be marked as a key event | GA lists an event only after it has happened at least once; reports can lag up to about a day (check) | Send one real test lead on the live site with "Accept all", wait, then mark the star |

## CSP

| Symptom | Cause | Fix |
|---|---|---|
| Console: `Refused to load the script 'https://cloud.umami.is/…'` or `'https://www.googletagmanager.com/…'` | The domain is missing in `script-src` | Snippet "CSP" for this system |
| Console: `Refused to connect to 'https://gateway.umami.is/…'` | `connect-src` has only `cloud.umami.is` — Umami Cloud moved data collection to `gateway.umami.is` on 2026-06-06; typical for projects made before that | Add `https://gateway.umami.is` to `connect-src` (snippet "CSP") |
| Console: `Refused to connect to 'https://region1.google-analytics.com/…'` (or another regional host) | A bare host like `www.google-analytics.com` instead of the wildcard | Use the wildcards from snippet "CSP": `https://*.google-analytics.com https://*.analytics.google.com` |
| Console: a CSP error naming `doubleclick.net`, `google.com` or `googleadservices.com` | Google Signals or Google Ads turned on in the client's GA / Ads account | Not covered by this skill (no ads category). Ask the client to keep Google Signals off, or treat Google Ads as a separate task |

## Build and types

| Symptom | Cause | Fix |
|---|---|---|
| `Property 'cookieBanner' does not exist` | The texts block is not in `content/site.ts` | Snippet "Banner texts" |
| `Cannot find module 'vanilla-cookieconsent'` | The library isn't installed | Step 3.1 — ask, then `pnpm add vanilla-cookieconsent` |
| Type conflict on `window.gtag` / `window.dataLayer` ("Subsequent property declarations must have the same type") | Another package declares them too (`@types/gtag.js`, `@next/third-parties`) | The kit uses neither — remove the extra package, keep the declaration in `lib/analytics.ts` |
