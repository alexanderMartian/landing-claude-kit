# Packages — data for /landing intake

Source: the Fiverr gig "Landing pages on Next.js" (final state 2026-11-16). This file is DATA: what each
package includes and which feature-switch values it implies. Logic lives in `/landing`; skills and agents
read the switches in the `## Project status` header of `CLAUDE.md`, never this file and never `Package:`.
When the gig changes, edit this file only.

## Packages

| | Basic | Standard | Premium |
|---|---|---|---|
| Name | Starter Page | Business Landing | Pro Landing with CMS |
| Price | $80 | $130 | $250 |
| Delivery | 5 days | 7 days | 10 days |
| Pages | 1 (landing) | 2 (landing + thank-you) | 3 (landing + thank-you + 1 page of the client's choice) |
| Sections (max) | 6 | 10 | 14 (whole site) |
| Revisions | 2 | 3 | 5 |
| Plugins | 0 | 1 (Brevo) | 2 (Brevo + Sanity CMS) |
| Opt-in form | no | yes | yes |
| Autoresponder | no | yes | yes |

**Every package:** responsive layout, 90+ mobile PageSpeed (typical result), smooth scroll animations, contact
form with alerts to email / Slack / Telegram, messenger button (WhatsApp, Telegram or phone link), deployment
on the client's Cloudflare account with their domain or a free subdomain (domain not included), Privacy Policy
and custom 404 pages, speed optimization, social media icons, content upload, TypeScript code the client owns.

**Standard and Premium add:** newsletter signup + welcome email (Brevo); technical SEO (meta tags, social
preview, sitemap, Search Console); analytics (visitors, traffic sources, which ads bring leads) with a
thank-you page.

**Premium adds:** one extra page of the client's choice, up to 14 sections total, Sanity CMS, 30-day support.

**Design:** a Figma design from the client is followed closely (line A). No design → 2–3 reference sites from
the client, the page is designed in Claude Design in that style, 2 rounds of changes on a live preview, approved
before any code (line B). No Figma file is delivered.

**Not offered:** e-commerce, payments, copywriting (placeholder copy is used when the client has no texts),
express delivery, plugin installation. Rankings in Google are never guaranteed.

## Feature-switch defaults

| Package | SEO | Animations | Newsletter | Analytics | CMS | Support |
|---|---|---|---|---|---|---|
| Basic | hygiene | standard | no | no | no | no |
| Standard | full | standard | brevo | umami | no | no |
| Premium | full | standard | brevo | umami | sanity | 30 days |

- `Analytics: umami` is the default; `ga4` only when the client asks for Google Analytics (it needs a cookie
  consent banner; Umami doesn't).
- `Animations: rich` is never a package default — only on request in a `custom` deal.
- Hosting is always Cloudflare (the client's own free account, the developer is invited as a member).
- Premium includes one extra page of the client's choice → one entry in `Pages:` (the same as one "Additional page" extra). Privacy / 404 / thank-you are starter pages and never count as extra pages.

## Extras → switches

| Extra | Price | Effect in the kit |
|---|---|---|
| Sanity CMS setup | $90, +2 days | `CMS: sanity` |
| Additional section | $15, +1 day | information only — section count is not checked by the kit |
| Opt-in form | $15, +1 day | `Newsletter: brevo` |
| Autoresponder integration | $15, 0 days | welcome email configured in the Brevo dashboard (no code) — checked in done |
| Additional page | $45, +2 days | one more page in `Pages:` (` · /<slug> — <name>`), built from its own design like the home page |
| Additional revision | $15, +1 day | not a kit concern |

A package with any extra is still recorded under its own name (`Package: Basic`); only the affected switches
change.

## Fiverr Requirements questions
<!-- TODO: to be written later, together with the Fiverr order flow. Include for Premium / "Additional page": which page, what is on it, its URL name; line A — is its design in the same Figma file. -->
