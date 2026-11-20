# Deploy troubleshooting

Symptom → cause → fix. Match the symptom (and the exact error text from the log) before proposing a
fix — never guess a cause that isn't in the log. Fixes point to the steps of `SKILL.md`.

- Build logs: Worker → Deployments → View build history → the build.
- Runtime logs: the Worker's Observability / logs tab (enabled in `wrangler.jsonc`).
- Analytics shows no visits, or CSP errors name an analytics domain → the analytics skill's
  troubleshooting, not here.

## Build

| Symptom | Cause | Fix |
|---|---|---|
| Build fails at the deploy step; the log says the Worker name doesn't match | `name` in `wrangler.jsonc` ≠ the Worker's name in the dashboard | Make them equal (also `services[0].service`), push |
| `ERR_PNPM_…`, "Unsupported engine", or the lockfile is read oddly | The build image ran its default pnpm 9.10.0 | `package.json` must have `"packageManager": "pnpm@10.x.y"` (exact version) |
| The log starts with another Node version; `next build` complains about Node | No `.node-version` — the image default was used (`engines` is not read) | `.node-version` in the repo root with `24` |
| Endless build / `opennextjs-cloudflare build` calls itself | The `build` script in `package.json` runs OpenNext | `build` stays `next build`; OpenNext only in `cf:build` and in the dashboard commands |
| Build stopped after 20 minutes | Free plan build timeout | Abnormal for a landing: look for something hanging during static generation (e.g. a `fetch` at build time) |
| `Could not resolve "<package>"` | The package has workerd-specific code or doesn't run on Workers | OpenNext's workerd how-to; or build variables `WRANGLER_BUILD_CONDITIONS=""` and `WRANGLER_BUILD_PLATFORM="node"`. Never add a package without asking |
| `FinalizationRegistry is not defined` | `compatibility_date` too old | Starter has 2026-11-01 — never lower it below 2025-05-05 |
| Old guides mention `Your Worker exceeded the size limit of 3 MiB` | That limit was removed on 2026-09-04 | Current limit: 64 MiB uncompressed ("Total Upload" in the log), error code 10027 |
| Deploy rejected, code 10027 | Worker over 64 MiB | Find what got bundled (an SDK, big data files); server code uses plain `fetch` |
| `Script startup exceeded CPU time limit` (10021) | Heavy code at module top level | Move client setup and big constants inside the route handler |

## Running site

| Symptom | Cause | Fix |
|---|---|---|
| Form returns 500; logs show `undefined` instead of a key | The secret is in Build variables instead of Variables & Secrets, or the site runs as a Worker Preview | Runtime secrets only in Settings → Variables & Secrets (step 5); previews only as Version URLs |
| A variable added in the dashboard disappeared after a push | Deploy overwrote vars from `wrangler.jsonc` | `"keep_vars": true` in `wrangler.jsonc`, or add it as type Secret |
| Images return error 9422 | The 5,000 unique transformations a month of the Free plan are used up (cached ones keep working, nothing is charged) | Fewer widths in `images.deviceSizes` / `imageSizes`, or `unoptimized` with ready WebP files |
| `/_next/image?…` fails on workers.dev only | IMAGES binding without a custom domain — not documented by Cloudflare | Report it to the user with the exact error; test again after go-live on the domain |
| Site shows Error 1027 | 100,000 Worker requests in a day (UTC) — bots or an attack | Rare for a landing: Cloudflare WAF / Bot Fight rules, or Workers Paid on the client's account |
| Console: `Refused to load the script` / `Refused to connect` | The domain in the error is not in the CSP (often in `script-src` but missing in `connect-src`) | Add that domain to the right directive line of the CSP list in `next.config.ts`, with a comment line above it naming the service; an analytics domain → `/analytics` → `references/troubleshooting.md` |

## Connection and handover

| Symptom | Cause | Fix |
|---|---|---|
| The repo is not in the list at Create application | The GitHub app is installed with "Only select repositories" without this repo, or on another account | GitHub → the organization's Settings → GitHub Apps → Cloudflare Workers and Pages → Repository access |
| After a repo transfer or after leaving the account, builds don't start or fail on authorization | The app doesn't see the repo / the build token was Oleksandr's | Step 9: the client creates a new build token; after a transfer — Settings → Builds → Disconnect → Connect |

## Indexing

| Symptom | Cause | Fix |
|---|---|---|
| Live site's `robots.txt` says `Disallow` (or its pages say `noindex`) | `PRODUCTION_URL` not set, or Branch control isn't `main` — the build thinks it is a test | Set `PRODUCTION_URL` (step 7), check Branch control, rebuild |
| Leads from the live site arrive with `[PREVIEW]` | Same cause | Same fix |
| A workers.dev address shows up in Google | `workers_dev` wasn't turned off after go-live, or it was indexed before that | `"workers_dev": false` → push; then wait for Google to recrawl (weeks). `SEO: full` → canonical already points at the domain |
| Step 0 stopped: "starter deploy setup missing" | The project was made from an older starter | Copy the missing pieces from the current landing-starter (step 0) |
