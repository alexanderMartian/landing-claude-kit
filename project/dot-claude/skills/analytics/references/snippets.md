# /analytics — code snippets

Tested together in a copy of landing-starter on 2026-11-20 (next 16.4, vanilla-cookieconsent 3.3.0): typecheck,
lint, build; in a browser at 360 px — a test build and a simulated live build (`NEXT_PUBLIC_ENV=production` + a
fake ID). Results: Umami tag only on the live build with the right `data-domains`; GA4 — no Google request before
"Accept" or after "Reject all", exactly one (`gtag/js`) after "Accept all"; "Accept all" / "Reject all" identical
(colour, size); GPC → no banner; withdrawing consent clears `_ga*` and reloads; no CSP errors.

Paste the code as is; only texts are translated into the site language (`content/site.ts`). File names follow the
starter. [U] = `Analytics: umami`, [G] = `Analytics: ga4`.

Sources (checked 2026-11-20): Google tag CSP guide (developers.google.com/tag-platform/security/guides/csp);
Umami Cloud changelog (collect endpoint → gateway.umami.is since 2026-06-06); vanilla-cookieconsent 3.3.0 type
definitions and CSS (npm package).

## Umami [U] — `components/UmamiScript.tsx`

```tsx
import Script from "next/script";
import { IS_PRODUCTION, SITE_URL } from "@/lib/site-url";

// Umami Cloud — cookieless visit counter (kit /analytics, Analytics: umami).
// Loads ONLY on the live build with an ID: your PC, test branches and workers.dev before launch are never counted.
export function UmamiScript() {
  const id = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  if (!IS_PRODUCTION || !id) return null;
  return (
    <Script
      src="https://cloud.umami.is/script.js"
      data-website-id={id}
      // Count only the live host — www.example.com and example.com are different hosts.
      data-domains={new URL(SITE_URL).hostname}
      strategy="afterInteractive"
    />
  );
}
```

In `app/layout.tsx`: `import { UmamiScript } from "@/components/UmamiScript";` and `<UmamiScript />` as the last
child of `<body>`.

## Consent default [G] — `app/layout.tsx`

```tsx
// Google Consent Mode v2 default (kit /analytics, Analytics: ga4): everything denied until the visitor chooses.
// Must run before any Google code — first child of <head>. Sends nothing by itself.
const CONSENT_DEFAULT = `window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});`;

// in RootLayout:
<html lang={site.lang}>
  <head>
    <script dangerouslySetInnerHTML={{ __html: CONSENT_DEFAULT }} />
  </head>
  <body>
    {children}
    <MessengerButton />
    <CookieConsent />
  </body>
</html>
```

`function(){dataLayer.push(arguments)}` must stay a classic function: gtag needs the `arguments` object, an arrow
function or an array breaks it. Next puts its own async chunks earlier in `<head>` — that is fine; the rule is
"before any Google code", and Google code is only injected by the banner after consent.

## Banner [G] — `components/CookieConsent.tsx`

Needs `vanilla-cookieconsent` (ask before `pnpm add vanilla-cookieconsent`). Import in `app/layout.tsx`:
`import { CookieConsent } from "@/components/CookieConsent";`.

```tsx
"use client";

import { useEffect } from "react";
import "vanilla-cookieconsent/dist/cookieconsent.css";
import { site } from "@/content/site";
import { IS_PRODUCTION } from "@/lib/site-url";

// Cookie consent banner + GA4 in basic consent mode (kit /analytics, Analytics: ga4).
// The banner shows in EVERY build (check design and texts before launch); gtag.js loads ONLY on the live build,
// with an ID, after the visitor accepted analytics. Before that not a single request goes to Google.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

function loadGoogleAnalytics() {
  if (!IS_PRODUCTION || !GA_ID || document.getElementById("ga-gtag")) return;
  const script = document.createElement("script");
  script.id = "ga-gtag";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
  window.gtag?.("js", new Date());
  window.gtag?.("config", GA_ID);
}

// Only analytics_storage changes; the three ad parameters stay "denied" (no ads category — Google Ads is a separate task).
function applyConsent(analytics: boolean) {
  window.gtag?.("consent", "update", { analytics_storage: analytics ? "granted" : "denied" });
  if (analytics) loadGoogleAnalytics();
}

export function CookieConsent() {
  useEffect(() => {
    const t = site.cookieBanner;
    // Separate chunk, loaded after hydration — not in the main bundle; the banner is a fixed layer (no layout shift).
    void import("vanilla-cookieconsent").then((CC) =>
      CC.run({
        // Browser sends Global Privacy Control → no banner, analytics stays off.
        respectGpc: true,
        categories: {
          necessary: { enabled: true, readOnly: true },
          // Off by default. Withdrawn consent → delete _ga* cookies and reload (a loaded gtag.js can't be unloaded).
          analytics: { autoClear: { cookies: [{ name: /^_ga/ }], reloadPage: true } },
        },
        guiOptions: {
          // "Accept all" and "Reject all" look the same (EU regulators) — never restyle one of them.
          consentModal: { layout: "box", position: "bottom left", equalWeightButtons: true },
          preferencesModal: { layout: "box", equalWeightButtons: true },
        },
        // onConsent also runs on every page load with a stored choice → GA comes back without a new click.
        onConsent: () => applyConsent(CC.acceptedCategory("analytics")),
        onChange: () => applyConsent(CC.acceptedCategory("analytics")),
        language: {
          default: site.lang,
          translations: {
            [site.lang]: {
              consentModal: {
                title: t.title,
                description: `${t.description} <a href="/privacy">${t.privacyLink}</a>`,
                acceptAllBtn: t.acceptAll,
                acceptNecessaryBtn: t.rejectAll,
                showPreferencesBtn: t.preferences,
              },
              preferencesModal: {
                title: t.preferencesTitle,
                acceptAllBtn: t.acceptAll,
                acceptNecessaryBtn: t.rejectAll,
                savePreferencesBtn: t.save,
                closeIconLabel: t.close,
                sections: [
                  { title: t.necessary.title, description: t.necessary.description, linkedCategory: "necessary" },
                  { title: t.analytics.title, description: t.analytics.description, linkedCategory: "analytics" },
                ],
              },
            },
          },
        },
      }),
    );
  }, []);
  return null;
}
```

Notes:
- The library hides the banner from automated browsers (`hideFromBots`, on by default): Lighthouse, visual-check and
  Playwright never see it — good for scores, but the banner is checked by hand in a normal browser.
- The library stores the visitor's choice in its own necessary cookie `cc_cookie` (182 days) — named in Privacy.

## Banner texts [G] — `content/site.ts`, before `privacy`

```ts
  // Cookie banner (kit /analytics, Analytics: ga4 only) — in the site language. The description may hold plain text
  // only; the link to /privacy is added by the component.
  cookieBanner: {
    title: "We use cookies",
    description: "Analytics cookies (Google Analytics) are set only if you accept them.",
    privacyLink: "Privacy Policy",
    acceptAll: "Accept all",
    rejectAll: "Reject all",
    preferences: "Manage preferences",
    preferencesTitle: "Cookie settings",
    save: "Save my choice",
    close: "Close",
    necessary: {
      title: "Necessary",
      description: "Needed for the site to work. One of them remembers your cookie choice.",
    },
    analytics: {
      title: "Analytics",
      description: "Google Analytics: which pages are visited and where visitors come from.",
    },
    settingsButton: "Cookie settings",
  },
```

## Banner style [G] — `app/globals.css`, at the end

```css
/* Cookie banner (kit /analytics, Analytics: ga4): the library's variables mapped to the site tokens.
   "Accept all" and "Reject all" share the primary style (equalWeightButtons) — never restyle one of them. */
#cc-main {
  --cc-font-family: var(--font-sans);
  --cc-bg: var(--background);
  --cc-primary-color: var(--foreground);
  --cc-secondary-color: var(--muted-foreground);
  --cc-link-color: var(--primary);
  --cc-separator-border-color: var(--border);
  --cc-btn-border-radius: var(--radius);
  --cc-modal-border-radius: var(--radius);
  --cc-btn-primary-bg: var(--primary);
  --cc-btn-primary-color: var(--primary-foreground);
  --cc-btn-primary-border-color: var(--primary);
  --cc-btn-primary-hover-bg: var(--foreground);
  --cc-btn-primary-hover-color: var(--background);
  --cc-btn-primary-hover-border-color: var(--foreground);
  --cc-btn-secondary-bg: var(--background);
  --cc-btn-secondary-color: var(--foreground);
  --cc-btn-secondary-border-color: var(--border);
  --cc-btn-secondary-hover-bg: var(--muted);
  --cc-btn-secondary-hover-color: var(--foreground);
  --cc-btn-secondary-hover-border-color: var(--border);
}
```

The library defines its defaults on `:root`; `#cc-main` (its container) wins. Token names are the starter's
shadcn tokens — a project that renamed them maps its own.

## Cookie settings [G] — `components/CookieSettingsButton.tsx`

```tsx
"use client";

import { site } from "@/content/site";

// Reopens the cookie preferences (kit /analytics, Analytics: ga4 only) — withdrawing consent must be as easy as giving it.
// A <button>: it is an action, not navigation. Style it like the footer links via className.
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => void import("vanilla-cookieconsent").then((CC) => CC.showPreferences())}
    >
      {site.cookieBanner.settingsButton}
    </button>
  );
}
```

Place it in the footer section next to the Privacy link, with the same classes as the footer links.

## CSP — `next.config.ts`

Extend the existing lines; put the comment line right above the changed entry. Never touch the other entries.

[U]
```ts
  // + Umami Cloud (kit /analytics): the tracker script.
  `script-src 'self' 'unsafe-inline' https://cloud.umami.is${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  // + Umami Cloud (kit /analytics): data goes to gateway.umami.is (since 2026-06-06); cloud.umami.is kept as fallback.
  "connect-src 'self' https://gateway.umami.is https://cloud.umami.is",
```

[G] (Google's list for GA4 without Google Signals — keep Signals off: it is an ads feature and needs more domains)
```ts
  // + Google Analytics 4 (kit /analytics): gtag.js — after consent only, see components/CookieConsent.tsx.
  `script-src 'self' 'unsafe-inline' https://*.googletagmanager.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  // + Google Analytics 4 (kit /analytics): measurement pixels.
  "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com",
  // + Google Analytics 4 (kit /analytics): sending the data (regional hosts too, hence the wildcards).
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
```

The banner itself needs no CSP change (bundled, inline styles already allowed).

## trackEvent — `lib/analytics.ts`

```ts
// One entry point for analytics events (kit /analytics). Forms call trackEvent(), never window.umami / window.gtag.
// No analytics loaded (your PC, test builds, rejected consent) → does nothing and never throws.
export type AnalyticsEvent = "lead" | "newsletter_signup";

// GA4 names: generate_lead is Google's recommended event for a lead; newsletter_signup is our own name.
const GA4_NAMES: Record<AnalyticsEvent, string> = {
  lead: "generate_lead",
  newsletter_signup: "newsletter_signup",
};

declare global {
  interface Window {
    umami?: { track: (event: string, data?: Record<string, string | number>) => void };
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function trackEvent(name: AnalyticsEvent) {
  try {
    window.umami?.track(name);
    window.gtag?.("event", GA4_NAMES[name]);
  } catch {
    // Analytics must never break a form.
  }
}
```

[G] Before consent `window.gtag` is only the queue from "Consent default": the event waits there and is sent only if
the visitor accepts on this page; after "Reject all" `gtag.js` never loads and nothing leaves the browser.

## Forms

`components/ContactForm.tsx` — add `import { trackEvent } from "@/lib/analytics";`, then in `onSubmit`:

```ts
      if (!data.ok) throw new Error(data.error);
      // kit /analytics: count the lead here — a direct visit to /thank-you is not a lead.
      trackEvent("lead");
      if (t.redirectToThankYou) {
```

`components/NewsletterForm.tsx` (only when `Newsletter:` is not `no`) — same import, then:

```ts
      if (!data.ok) throw new Error(data.error);
      // kit /analytics: counts the form submission (not the double opt-in confirmation).
      trackEvent("newsletter_signup");
      setStatus("success");
```

## Privacy — `content/site.ts` → `privacy.sections`

Translate into the site language. The `// PLACEHOLDER` line goes right above the section (never into the text).
Set `privacy.updated` to today's date.

[U] — add after "How we use it"; the existing "Cookies" section stays as is:
```ts
      // PLACEHOLDER: review with the client — analytics (kit /analytics, Umami).
      {
        heading: "Analytics",
        text: "We use Umami to count visits and see which pages are read and where visitors come from. Umami does not use cookies and does not identify you; we only see summary statistics.",
      },
```

[G] — replace the "Cookies" section (its "no cookies for tracking" is no longer true):
```ts
      // PLACEHOLDER: review with the client — cookies and Google Analytics (kit /analytics). Retention: check it in
      // Google Analytics → Admin → Data retention (GA4 default is 2 months) and keep the text in line with it.
      {
        heading: "Cookies and analytics",
        text: "A necessary cookie (cc_cookie) remembers your cookie choice for 6 months. Only if you accept analytics cookies do we use Google Analytics 4, provided by Google, to see which pages are visited and where visitors come from. It sets the cookie _ga and one more starting with _ga_ (up to 2 years) and Google keeps the data for 2 months. Google may process this data in the USA. Without your consent Google Analytics is not loaded at all. You can change your choice at any time with the “Cookie settings” button at the bottom of every page.",
      },
```
