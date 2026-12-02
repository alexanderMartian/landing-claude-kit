---
name: landing
description: Orchestrator for a client landing project. Runs the intake questionnaire, fills the Project status block in CLAUDE.md, detects the current phase (intake / scaffold / build / qa / done) and routes to the right skill or tells the next step. Two design lines share one core: figma (Figma MCP Bridge) and claude-design (HTML reference in design/reference.html). Use when the user runs /landing or asks "what's next" on a landing project.
---

# /landing — orchestrator v2

1. Read `## Project status` at the top of `CLAUDE.md`. If the block is missing or still has `<...>`
   placeholders, the project is in `intake`. Otherwise act by the `Phase:` line. If `Deploy:` is past
   `not started` and not yet `handed over`, add one line to the report with its state and what it waits
   for, e.g. `Deploy: invited — waiting for the client's invite; run /deploy when the email arrives`.
2. Do one step, then report in 2–3 lines (Ukrainian) and stop.
3. Always end with one line: `Next: <exact command or skill>`.

## Phase: intake

Ask everything in ONE message, numbered:

1. Client / project name.
2. Package: `Basic | Standard | Premium | custom | portfolio` — a deal label only (see "Feature
   switches" below).
3. Design source: `figma` → ask for the Figma file link; `claude-design` → ask for the approved
   HTML file (it will live at `design/reference.html`). There is no third option: when the client
   brought no design, the user creates one in Claude Design first and hands over the HTML.
4. Site language.
5. Lead form delivery — where submissions go: `resend (email) | slack | telegram | other (name it)`.
6. Messenger button: `whatsapp (number) | telegram (@name) | phone (number) | no`.
7. Main CTA — the one action a visitor must take (e.g. "Book a table", "Order a call").
8. GitHub repo of this project (created from the `landing-starter` template) — the link, or "not yet".
9. Feature switches — see below.
10. Extra pages built from the design (Premium includes one of the client's choice; each "Additional page" extra
    adds one — `packages.md`): for each, its name and URL name (lowercase Latin kebab-case, e.g. `about`), and
    where its design is — line A: its frame in the same Figma file (same Figma page or another one); line B: its
    own HTML export. "None" is a fine answer. Privacy / 404 / thank-you are starter pages — never asked here.

Hosting is not asked: it is always Cloudflare (the client's own account, built from the GitHub repo) —
write `Hosting: cloudflare`.

### Feature switches
Skills read these switches in the `CLAUDE.md` header, not `Package:` (single exception:
`Package: portfolio` tells `/seo-setup` and the agents to keep JSON-LD to `WebSite`):

| Switch | Values | Read by |
|---|---|---|
| `SEO:` | `hygiene \| full` | `/seo-setup`, `landing-auditor`, `code-reviewer` |
| `Animations:` | `standard \| rich` | `/animate` |
| `Newsletter:` | `brevo \| other: … \| no` | intake, `/analytics` (the `newsletter_signup` event), done checklist |
| `Analytics:` | `umami \| ga4 \| no` | `/analytics`, `code-reviewer`, done checklist |
| `CMS:` | `no \| sanity` | done checklist (sanity not implemented in this kit version) |
| `Support:` | `no \| 30 days` | done checklist |
| `Wide:` | `grow \| center` | `figma-import` / `html-import` (steps 2, 4, 5), `section-check` above the widest artboard |

`Wide:` is not a package switch and is not asked: intake writes `Wide: grow` for every package (portfolio too) and
names it in the summary line ("… · wide screens grow up to 2560"); `center` only when the user asks for it.

Package defaults and extras live in `.claude/skills/landing/references/packages.md`.

How intake fills them:
- `references/packages.md` exists → the intake message asks two switch questions only: "any extras
  ordered?" and "analytics: Umami (default) or Google Analytics?". After the answers, take the chosen
  package's switch values from `packages.md`, apply the extras and the analytics answer (only where the
  package includes analytics), show the result in one line ("Standard → SEO full, Animations standard,
  Newsletter brevo, Analytics umami, …") and ask a short follow-up only if something is still open
  (e.g. the answer was `custom`).
- `packages.md` is missing, or the package is `custom` / not in it → add the six package switches (all but `Wide:`) to the same
  intake message as one question each.
- `portfolio` → `SEO: full` (the skill keeps JSON-LD to `WebSite`), `Newsletter: no`, `CMS: no`,
  `Support: no`; ask only `Animations` and `Analytics`.

Then fill the `## Project status` header of `CLAUDE.md` with the answers (create the block if
missing) and set `Phase: scaffold`. Rules for the answers:

- An `other` answer is recorded as given (e.g. `Form: SendPulse`, `Newsletter: other: MailerLite`) and
  means custom setup later — say so in one line (same single route handler, configured manually by
  that service's docs). Never block on it.
- The section table is NOT filled here — sections are mapped by `figma-import` step 1 (line A) or
  `html-import` step 1 (line B).
- `Pages:` = `/ (home)` plus ` · /<slug> — <name>` per extra page, in the order given. A URL name that is not
  kebab-case, is only digits or is `privacy` / `thank-you` / `api` → propose a fixed one and ask. A design in
  another Figma file → stop and ask (copy the frame into the main file in the user's drafts).

## Phase: scaffold

The project is a repo created from the `landing-starter` template —
https://github.com/alexanderMartian/landing-starter, button "Use this template" (README there), Owner =
the client's own GitHub organization — never the personal account (Cloudflare advises one GitHub account
per Cloudflare account; `/deploy` step 1 checks it). Common checks:
`package.json` with the `qa:*` scripts, `.claude/`, `scripts/`, `wrangler.jsonc` and `.gitignore` with
`.qa/` and `design/*.png` exist; `node_modules` is installed. A project NOT made from the starter → say
so, give the template link above, and stop: copying the kit by hand is not supported in v2.

Then adapt the starter to the intake answers — one step, show the file list before editing, commit
after the user's OK (`chore: scaffold from intake`):
- `content/site.ts`: `lang`, `business` (name, tagline; email / phone / address only if given),
  `messenger` from the `Messenger:` line, `social` URLs if given. Anything not given keeps its
  `// PLACEHOLDER` comment.
- `Package: Basic` → delete `app/thank-you/` and set
  `contactForm.redirectToThankYou: false`; Standard / Premium → keep it, set `true`.
- `Newsletter: no` → delete `app/api/subscribe/` and `components/NewsletterForm.tsx`, and remove the
  Brevo lines from `.env.example`.
- `Analytics: no` → remove the analytics lines from `.env.example`.
Then `pnpm lint` and `pnpm typecheck` must pass.

Then by `Design source:`

- **figma** — `.mcp.json` is copied into the project and the `figma-bridge` MCP tool `list_files`
  returns the design file (Figma Desktop open + Figma MCP Bridge plugin running).
- **claude-design** — `design/reference.html` exists (the specs are generated later, by `html-import`
  step 1: annotation → `--probe` → `spec-from-html.mjs`). If the reference is missing, tell the user
  to export the approved Claude Design page as HTML to `design/reference.html` — never design or
  invent it yourself. Every extra page of `Pages:` has its own export at `design/<slug>/reference.html`;
  a missing one is listed the same way (it may come later — the home page can be built first).

Tell the user only the missing items. When all pass → set `Phase: build`, and offer once:
`/deploy` (steps 0–6) can run now, in parallel with the build, so the client watches a preview link
while sections are made — optional, the launch itself waits for `Phase: done`.

## Phase: build

Pages are built one after another: the home table first, then each `### Page /<slug>` table in the order of
`Pages:`. Take the first section marked 🔄, otherwise the first ⬜ (in that page order), and run the import skill
for it:

- line A (`figma`) → `figma-import`;
- line B (`claude-design`) → `html-import`. If that skill is not in `.claude/skills/` yet, say it
  is not installed in this kit version and stop.

A page of `Pages:` with no table yet → its import step 1 (map the page) once the previous pages are ✅.
A row with `(change N)` in Notes belongs to a design change → `/redesign` continues it.

When all sections of a page are ✅ → `node scripts/section-check.mjs --page` for the home page,
`--page --route <slug>` for an extra page (must be OK). When every page is done → set `Phase: qa`. On line A also tell the user Figma is no longer needed:
`Rename-Item .mcp.json .mcp.json.off` stops the Figma MCP Bridge server from starting in this
project (explain the command in one line). Line B has nothing to switch off.

## Phase: qa

Suggest, in this order:

1. `visual-qa` (dev server running) — give it every page: the paths of `Pages:` plus `/privacy` and
   `/thank-you` (when it exists), e.g. "use visual-qa on / /about /privacy /thank-you";
2. `/seo-setup` if not done — for EVERY project: the skill reads `SEO:` and does `hygiene` or `full`;
3. `/analytics` if not done and `Analytics:` is not `no` — the skill reads the switch and adds Umami, or
   GA4 together with the cookie banner;
4. `/animate` if not done — REQUIRED: scroll animations are sold in every package (standard set;
   rich effects only when `Animations: rich`). Added after visual-qa, never while building sections —
   section-check compares static screenshots;
5. `landing-auditor` (needs the production build: the user runs `pnpm prod` → port 3001; dev on
   3000 can keep running) — on every page of `Pages:`;
6. `code-reviewer`.

Never launch an agent yourself — name it and wait for the user to ask. When there are no Critical
issues → set `Phase: done`.

## Phase: done

Launch: `/deploy` steps 7–9 (steps 0–6 may already be done during the build) — it owns everything
about Cloudflare (the client's account, Git connection, secrets, domain, `PRODUCTION_URL`, live-site
checks, the Google index check and the handover).

Handover checklist — always: `PLACEHOLDER` comments resolved (grep the repo) and no lorem ipsum
left; scroll animations in place (`/animate` done, reduced-motion respected); lead form tested on
production; the messenger button opens the real chat / number (if there is one); Privacy Policy and
404 pages in place; `Deploy: live` (or `handed over`) — live on the client's Cloudflare account with HTTPS;
Lighthouse ≥ 90 mobile. Several pages (`Pages:` lists more than the home page): the menu works from every page
(links between pages, `/#<id>` to home sections), and every page has its own title and description. Then by switch:
- `SEO: full` with several pages → every page of `Pages:` is in `sitemap.xml`.
- `Newsletter: brevo` → signup tested on production AND the welcome email (autoresponder in the Brevo
  dashboard) arrives.
- `Analytics: umami` → the client's Umami Website ID is set (Cloudflare build variable), and a visit and
  a test `lead` show up in Umami.
- `Analytics: ga4` → GA4 loads only after consent in the cookie banner (reject → no Google requests;
  checked by hand — automated browsers don't see the banner), a visit and the test `generate_lead`
  show up in GA4 Realtime, and `generate_lead` is marked as a key event.
- Analytics problems → `/analytics` troubleshooting.
- `CMS: sanity` → CMS handover; say plainly that the Sanity integration is not implemented in this
  kit version yet.
- `Support:` not `no` → the support window is agreed with the client (start date + length).

Before giving the repo to a client: remove `design/` (and optionally the `data-spec` attributes).
Report what's left.

## Rules

- If the user asks for Figma work and `.mcp.json` is missing but `.mcp.json.off` exists, tell them
  to run `Rename-Item .mcp.json.off .mcp.json` and restart Claude Code.
- The `Phase:` line and the section table in `CLAUDE.md` are the only source of truth. Update them;
  never track progress elsewhere.
- Package facts (what each package includes, its switch defaults, extras) live in
  `references/packages.md` — never
  restate them here. Skills read the switches, not `Package:` (except the `portfolio` JSON-LD rule).
- No implementation details here — they live in `figma-import`, `html-import`, `seo-setup`,
  `analytics`, `animate`, `client-copy`, `redesign` and the agents.
- The client changed the design after sections were built (any phase, even after handover) → `/redesign`;
  never re-pull sections by hand.
- Don't skip phases. If the user asks to jump ahead, warn once in one line, then do what they ask.
