---
name: deploy
description: Guides a client landing from its GitHub repo to a live site on the CLIENT'S own Cloudflare account (Workers + OpenNext, built by Workers Builds on every push) and through the handover — Worker name, the client's invite, Git connection, secrets, a preview link for the client, go-live (domain, PRODUCTION_URL, workers.dev off), live-site checks, the Google index check and the build-token handover. Tracks progress in the `Deploy:` line of CLAUDE.md so it can resume after days of waiting. Available any time after scaffold. Use when the user runs /deploy or /landing points to it.
---

# Deploy to the client's Cloudflare account

## How this skill works — read first
- **Two tracks.** `/landing` drives the build; `/deploy` drives the deployment. They run in parallel:
  steps 0–6 can be done any time after scaffold (the client watches progress on a preview link),
  steps 7–9 are the launch and the handover.
- **Who clicks.** You never touch the Cloudflare or GitHub dashboards. Oleksandr (or the client) does;
  you give the exact values with names already filled in, edit files, run read-only checks (`curl`),
  and keep `Deploy:` up to date. Commit and push only after the user's "ok"; explain every command
  you give or run in one line.
- **Dashboard labels change.** Labels below are from the Cloudflare docs of November 2026. If one is
  not where this file says, read the current page on developers.cloudflare.com — don't guess.
- **Resume.** Read `Deploy:` in the `## Project status` header and continue from that step. If the
  next step waits for someone else (invite, nameservers, 7 days after launch), ask whether it has
  happened before doing anything.

| `Deploy:` | Meaning | Next step |
|---|---|---|
| `not started` | Cloudflare not touched | 1 |
| `named` | Worker name is in `wrangler.jsonc` | 3 |
| `invited` | the client was asked to invite Oleksandr | 4 (once the invite email arrived) |
| `connected` | Worker created, GitHub connected, first build green | 5 |
| `preview` | site is up on workers.dev in test mode; the client watches it | 7 (when Phase is done) |
| `live` | launched on the final address, live checks passed | 9 |
| `handed over` | build token is the client's, Oleksandr's access removed | — nothing left |

## Rules that never bend
- **Production is decided by the build, not by a dashboard variable.** `next.config.ts` sets
  `NEXT_PUBLIC_ENV=production` only when ALL three hold: built by Cloudflare (`WORKERS_CI=1`), branch
  `main` (`WORKERS_CI_BRANCH`), and the build variable `PRODUCTION_URL` is set. Everything else is test
  mode: pages say `noindex` and form notifications start with `[PREVIEW]`.
- So: **never set `PRODUCTION_URL` before go-live (step 7)**, and never set `NEXT_PUBLIC_ENV` or
  `NEXT_PUBLIC_SITE_URL` in the dashboard — Workers Builds has ONE set of build variables for all
  branches, so a dashboard value would turn previews into production (`next.config.ts` overrides
  both on Cloudflare anyway). Not to be confused with `SITE_URL` — the ready address constant in
  `lib/site-url.ts` that the code uses.
- Previews are **Version URLs** (`opennextjs-cloudflare upload`). Never Worker Previews
  (`wrangler preview`, beta): they get no production secrets, and the Worker's self-reference binding
  points from a preview into production.
- Secret VALUES never go into the chat, the repo, `CLAUDE.md` or a commit — only their names.
- The repo belongs to the client's **GitHub organization**, never to Oleksandr's personal account:
  Cloudflare advises one GitHub account per Cloudflare account, and Oleksandr has many clients.

## Step 0 — preconditions
- `Deploy:` line missing (project made before this skill) → add
  `- Deploy: not started   <!-- not started | named | invited | connected | preview | live | handed over — set by /deploy -->`
  under `Repo:` and continue.
- `pnpm lint` and `pnpm typecheck` pass.
- The project has the starter's deploy setup — check, don't assume: `next.config.ts` mentions
  `WORKERS_CI_BRANCH`; `wrangler.jsonc` has `"preview_urls": true` and `"keep_vars": true`;
  `.node-version` exists; `lib/notify.ts` adds `[PREVIEW]`. Anything missing → the project comes from
  an older starter: name what is missing, offer to copy it from the current
  https://github.com/alexanderMartian/landing-starter, and stop until the user decides.

## Step 1 — repo owner
Run `git remote get-url origin`. Owner is an organization (`github.com/<client-org>/...`) → go on.
Owner is `alexanderMartian` → before ANY Cloudflare connection: create a free organization for the
client (GitHub → Your organizations → New organization → Free), then repo → Settings → General →
Transfer ownership → the organization, then point the local clone at the new address
(`git remote set-url origin <new URL>` — changes only where push/pull go, nothing in the code).
Update `Repo:` in `CLAUDE.md`. If Cloudflare is already connected to the personal account, say so:
after the transfer the connection must be removed and made again (step 4).

## Step 2 — Worker name → `named`
Propose a name from `Business:`: lowercase Latin letters, digits and dashes, starts with a letter,
at most 40 characters (preview aliases add to it and the total must stay under 63), e.g.
`acme-landing`. It becomes `<name>.<client-subdomain>.workers.dev`. After "ok": set it in
`wrangler.jsonc` → `name` AND `services[0].service` (the self-reference must equal `name`), commit
`chore(deploy): set worker name`, push.

## Step 3 — the client's account → `invited`
Give the user the invite message from `references/client-messages.md` (English, ready to send):
sign up at dash.cloudflare.com and confirm the email (Free plan is enough) → Members → Invite members
→ Oleksandr's email → scope: the whole account, role **Workers Platform Admin** → Create policy →
Invite. If the domain is already in that account: a second policy, scope = the domain, role
**Domain DNS**. Fallback when the role isn't listed: **Administrator** (removed at handover). The
same message asks whether the client has a domain and where it was bought (step 7 needs it), and,
if `Analytics: umami`, for the Umami site ID.

## Step 4 — Worker + Git connection → `connected`
Oleksandr accepts the invite from the email, switches to the client's account (account menu, top
left) and does: Workers & Pages → Create application → GitHub. GitHub asks for two things:
**Authorize** (links Oleksandr's GitHub user to Cloudflare, once) and **Install** (the
"Cloudflare Workers and Pages" app on the CLIENT'S ORGANIZATION → **Only select repositories** →
this repo only). Then the form — give these values:

| Field | Value |
|---|---|
| Project name | exactly the `name` from `wrangler.jsonc` (a mismatch fails the build) |
| Build command | `pnpm exec opennextjs-cloudflare build` |
| Deploy command | `pnpm exec opennextjs-cloudflare deploy` |
| Preview command (non-production branches) | `pnpm exec opennextjs-cloudflare upload` — replace the default `npx wrangler preview` |
| Root directory | empty (`/`) |

Save and Deploy. Then Settings → Build → Branch control: production branch `main`, **Enable Preview
Builds** on. The first build must be green (Deployments → View build history); a red one →
`references/troubleshooting.md`.

## Step 5 — secrets
Settings → Variables & Secrets → add each as type **Secret** (read at runtime; Secrets also survive
deploys). List ONLY what the switches need:
- `Form: resend` → `FORM_PROVIDER=resend`, `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`;
  `slack` → `FORM_PROVIDER=slack`, `SLACK_WEBHOOK_URL`; `telegram` → `FORM_PROVIDER=telegram`,
  `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`; `other: …` → by that service's docs.
- `Newsletter: brevo` → `BREVO_API_KEY`, `BREVO_LIST_ID`.
Build variables (Settings → Build → Build variables and secrets; baked into the code at build time,
a change needs a new build): `NEXT_PUBLIC_UMAMI_WEBSITE_ID` when `Analytics: umami`,
`NEXT_PUBLIC_GA_ID` when `Analytics: ga4`. NOT `PRODUCTION_URL` yet. Ask in which account each key was
issued (the client's Resend, Oleksandr's bot…) and write ONE line per key into `## Decisions`:
name + service + whose account — no values. Push any commit (or retry the build) so the build picks
up the variables.

## Step 6 — preview for the client → `preview`
The address is `https://<name>.<client-subdomain>.workers.dev` (Workers & Pages → the Worker →
Domains). Check it yourself: `curl -s <address>/robots.txt` (downloads the file and prints it) must
say `Disallow: /`; before `/seo-setup` has run there is no robots.txt (404) — then check the page
tag instead: `curl -s <address> | grep -o '<meta name="robots"[^>]*>'` (downloads the page and
prints only that tag) must say `noindex`. Then give the user the preview message from `references/client-messages.md`:
the link opens without login, updates 2–4 minutes after every push, test form submissions arrive
marked `[PREVIEW]`, and Oleksandr will say when sections are worth a look. Branch previews (pushes to
a branch other than `main`) get their own Version URL, shown in the build log and in the Worker's
version list.

## Step 7 — go-live (only when `Phase: done`, or the user insists)
Definition of Done 3 first: `code-reviewer` on the full diff, no Critical left — name the agent,
don't launch it. Then the address, by what the client answered in step 3:
- **(a) domain bought on Cloudflare / already in the client's account** → Worker → Settings →
  Domains & Routes → Add → Custom Domain → `example.com`. Cloudflare creates the DNS record and the
  HTTPS certificate itself. An old record on that name must be deleted first.
- **(b) domain at another registrar** → add the domain to the client's Cloudflare account; when it
  scans the existing DNS records, make sure the **mail records (MX, SPF/TXT, DKIM) are all there** —
  losing them breaks the client's email; then the client (or Oleksandr with access) replaces the
  nameservers at the registrar with the two Cloudflare shows. Activation takes minutes to a day —
  until then `Deploy:` stays `preview`; the next run asks whether the domain is active, then (a).
- **(c) no domain** → the workers.dev address is the final address. A domain is bought by the
  client, in the client's name; Cloudflare Registrar is simplest (it lands in the account as (a)),
  but it doesn't sell every zone — check before recommending.
- `www`: one canonical host. Redirect `www` → root (Rules → Redirect Rules, the www-to-root
  template; it needs a proxied DNS record for `www` — follow the current Cloudflare docs).
Then, in this order: build variable `PRODUCTION_URL=https://example.com` (exact origin, no trailing
slash; Settings → Build → Build variables) → for (a)/(b) set `"workers_dev": false` in `wrangler.jsonc` (removes the second copy of the
site on workers.dev; `preview_urls` stays true so branch previews keep working) → commit
`chore(deploy): go live`, push. For (c) there is nothing to change — push an empty commit
(`git commit --allow-empty -m "chore(deploy): go live"`, a commit with no file changes that only
triggers a build).

## Step 8 — live checks → `live`
Run and report (each command explained in one line):
- `curl -s https://example.com/robots.txt` → allows indexing; [full] has the `Sitemap:` line;
- `curl -sI https://example.com` (headers only) → 200, `content-security-policy` and
  `strict-transport-security` present;
- `curl -sI "https://example.com/_next/image?url=<a real image path>&w=640&q=75"` → 200, `image/*`;
- (a)/(b): the workers.dev address no longer serves the site;
- a branch preview, if one exists: its `robots.txt` still disallows.
Ask the user to: send a test lead (arrives WITHOUT `[PREVIEW]`), open DevTools → Console on the live
site (no "Refused to load / connect" CSP errors), and confirm the `/landing` done checklist
(Lighthouse). Analytics (when `Analytics:` is not `no`) — by hand in a normal browser, the test lead
above included:
- `umami` → the visit shows up in Umami → Realtime, the test lead as the event `lead`;
- `ga4` → the cookie banner appears; before a choice and after "Reject all" DevTools → Network shows
  no request to Google; after "Accept all" the visit and the test `generate_lead` show up in GA4 →
  Realtime (send the test lead after accepting);
- anything off → `/analytics` → `references/troubleshooting.md`.
All green → set `Live URL:` in the first lines of `CLAUDE.md`, add
`Deploy: live on <URL> since <YYYY-MM-DD>` to `## Decisions`, set `Deploy: live`.

## Step 9 — index check and handover → `handed over`
- **Index check, ≥ 7 days after the go-live date** (Google needs days to weeks; earlier there is
  nothing to see): search `site:example.com` → the client's pages; `site:<name>.<subdomain>.workers.dev`
  → nothing. [full] Search Console → Pages: no errors. A workers.dev copy found → see
  `references/troubleshooting.md`.
- **Build token.** Cloudflare created the build's API token in the name of whoever connected Git —
  Oleksandr. Before he leaves, the client: Worker → Settings → Build → API token → Create new token.
  Then a test push (empty commit) must build green.
- **Code**, if the client wants it: GitHub → the organization → People → invite the client as
  Owner. Remove `design/` first (the `/landing` done checklist).
- **Access.** With `Support: 30 days` Oleksandr stays until the window ends. Then: Members → `...` on
  his row → Leave account (or the client removes him). His GitHub authorization stays — it is shared
  by all his clients.
- Give the client the handover message from `references/client-messages.md`: the secret NAMES and in
  which service/account each was issued (values can't be read back from the dashboard).
Set `Deploy: handed over`.

## When something fails
Symptom → cause → fix table: `references/troubleshooting.md`. Build logs: Worker → Deployments →
View build history → the build. Runtime logs: the Worker's Observability / logs tab.
