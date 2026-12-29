# landing-claude-kit 2.0

Skills, agents and scripts for building client landing pages on Next.js with Claude Code.

> **New here? The short version**
>
> - **Problem:** building a landing page with AI is fast, but the result drifts from the design and is hard to trust.
> - **Solution:** a fixed process for Claude Code — 9 skills lead a page from the client's brief to deploy, one section
>   at a time; scripts compare every section with the design by numbers; 3 agents check the result without editing files.
> - **Human in control:** the kit stops for my approval of the responsive plan, the texts and every commit.
> - **Where to look:** [skills](project/dot-claude/skills) · [agents](project/dot-claude/agents) ·
>   [check scripts](project/scripts) · [permission rules](project/dot-claude/settings.json) ·
>   [starter template](https://github.com/alexanderMartian/landing-starter)
> - **How it was made:** I design the process and review every change; the files are written together with Claude.
>
> The rest of this file is my working guide to the kit.

You open a client project in Claude Code and type `/landing`. Claude asks the order questions, then leads the
project through five phases — intake, scaffold, build, qa, done — one step at a time, and always ends with the
next command. Sections are built one by one from the design (a Figma file or an HTML page from Claude Design) and
checked against it by numbers and screenshots. The site goes live on the client's own Cloudflare account.

Every project uses the same stack: Next.js (App Router) + TypeScript, Tailwind CSS, shadcn/ui, Motion,
React Hook Form + Zod, hosted on Cloudflare Workers through the OpenNext adapter. The full list and the code
rules live in the project template [`project/CLAUDE.md`](project/CLAUDE.md).

**Contents:** [How it works](#how-it-works) · [What is where](#what-is-where) · [Setup](#one-time-setup-on-your-computer) ·
[A new order](#a-new-order-start-to-finish) · [Packages and switches](#packages-and-feature-switches) ·
[Design lines](#two-design-lines) · [Building sections](#building-sections) · [Skills](#skills) · [Agents](#agents) ·
[Scripts](#scripts) · [Design changes](#when-the-client-changes-the-design) ·
[Working with Claude](#working-with-claude-in-a-project) · [Changing the kit](#changing-the-kit)

## How it works

**GitHub is the main place.** The newest kit is always here, in `landing-claude-kit`.

**New Claude chat.** Paste the start message (it is at the top of `BUILD.md`) — that's all. Claude takes the kit from GitHub, works on it, and puts
the changes back on GitHub (one card = one commit). You don't need to do anything.

**Your computer.** The folder `D:\ClaudeSettings\landing-claude-kit-2` is your copy of the kit. It does **not**
update by itself. Before you work with the kit on your computer, get the fresh version:

```powershell
cd D:\ClaudeSettings\landing-claude-kit-2
git pull
```

- `cd ...` — go to the kit folder.
- `git pull` — download the newest files from GitHub into this folder.

Not working with the kit on your computer? Then do nothing.

If you change the kit on your computer yourself, send it to GitHub, so the next chat sees your version:

```powershell
git add -A
git commit -m "what you changed"
git push
```

**The starter.** `landing-starter` (a template repo on GitHub) carries a copy of the kit. When a kit change touches
`project/`, GitHub opens a pull request in `landing-starter` by itself (or adds to the one already open). You merge
it when a group of changes is finished — only then do new orders get the new kit. Details:
[`tools/README.md`](tools/README.md).

**New order.** Open `landing-starter` on GitHub → **Use this template** → name the project. The new repo already
has the fresh kit inside. Clone it, open it in Claude Code, type `/landing`.

**One rule.** Don't change the kit in two places at the same time. Chat changed it → `git pull` on your computer
first. You changed it on your computer → `git push` first, then start a chat.

## What is where

| Folder / file | What it is | Goes into the starter? |
|---|---|---|
| `project/` | the kit itself — see the table below | yes (`dot-claude/` becomes `.claude/`) |
| `global/CLAUDE.md` | your global rules for Claude Code on this computer ([Setup](#one-time-setup-on-your-computer)) | no |
| `figma/mcp.json` | Figma bridge settings, copied into a project as `.mcp.json` only for Figma designs | no |
| `tools/` | `sync-starter.mjs` and its guide [`tools/README.md`](tools/README.md) — keeps the starter's copy of the kit up to date | no |
| `.github/workflows/sync-starter.yml` | the automation: runs `sync-starter.mjs` after a push and opens the pull request in the starter | no |
| `BUILD.md` | the build journal: card queue, decisions, notes, the start message for a new chat | no |
| `docs/build-archive.md` | the full build history — why something was decided the way it was; normal sessions don't read it | no |

Inside `project/` (in a client project these files sit in the repo root, and `dot-claude/` is `.claude/`):

| Path | What it is |
|---|---|
| `CLAUDE.md` | template of the project's main file: the `Project status` header (order answers, phase, section table), stack, commands, structure, code conventions |
| `dot-claude/skills/` | the skills: `/landing` and the skills it routes to ([Skills](#skills)) |
| `dot-claude/skills/landing/references/packages.md` | the Fiverr packages: prices, what each includes, feature-switch defaults, extras |
| `dot-claude/skills/_shared/references/` | breakpoints and responsive patterns, read by both import skills |
| `dot-claude/agents/` | three agents: `visual-qa`, `landing-auditor`, `code-reviewer` ([Agents](#agents)) |
| `dot-claude/settings.json` | what Claude may run without asking (check scripts, lint, read-only git, Figma read tools), what it asks about every time (four Figma tools: hide / show layers, corner radius and size, text Auto height, auto layout Fill / Hug — used only after your yes, logged and restored, `figma-import` → Figma changes) and what it may never run (every other Figma tool that changes the file) |
| `scripts/` | check scripts used by several skills and agents ([Scripts](#scripts)) |
| `.gitattributes` | line endings: LF in every text file, on every OS |

## One-time setup on your computer

Windows 11 + Warp (PowerShell). You need:

| Tool | Why | Check |
|---|---|---|
| Node.js — the current LTS (24: Cloudflare builds with the version in the starter's `.node-version`) | runs Next.js and the check scripts; the starter needs ≥ 22.19 | `node -v` |
| pnpm | the package manager of every project | `pnpm -v` |
| Git for Windows | git itself, plus Git Bash — the shell Claude Code uses on Windows | `git --version` |
| Claude Code | — | `claude --version` |
| Figma Desktop + the Figma MCP Bridge plugin | only for Figma designs (line A) — [below](#figma-mcp-bridge-line-a-only) | — |

**Playwright's browser.** The check scripts open the site in Chromium. Download it once, inside any project:

```powershell
pnpm exec playwright install chromium
```

If a script later says the browser is missing (a project with a newer Playwright), run it again.

**Your global rules.** `global/CLAUDE.md` holds the rules Claude Code follows in every folder (reply in Ukrainian,
explain commands, no new packages without asking…). Claude Code reads them from your user folder:

```powershell
Copy-Item D:\ClaudeSettings\landing-claude-kit-2\global\CLAUDE.md $HOME\.claude\CLAUDE.md
```

It does not update by itself: after a `git pull` that changed `global/CLAUDE.md`, copy it again (if you added your
own lines to that file, merge them instead of overwriting).

**Node on Windows — two of them.** Claude Code's own shell is Git Bash with its own PATH, so it may run a different
Node than PowerShell (for example one from nvm inside Git Bash). After you update Node, check both: `node -v` in
Warp, and ask Claude to run `node -v` too. Different versions → Lighthouse prints `NODE TOO OLD` or a script fails.

### Figma MCP Bridge (line A only)

Claude reads a Figma file through two halves that talk to each other on your computer (`ws://localhost:1994`):

- **The server** — nothing to install. Claude Code starts it through `npx` in a project that has `.mcp.json`
  (a copy of the kit's `figma/mcp.json`, which pins the version: `@gethopp/figma-mcp-bridge@0.0.25`).
- **The plugin** in Figma Desktop — `D:\ClaudeSettings\figma-mcp-bridge\plugin` (a GitHub release of
  gethopp/figma-mcp-bridge), imported once: **Plugins → Development → Import plugin from manifest** → `manifest.json`.
  Don't move or delete the folder: Figma loads the plugin from that path.

Rules:
- The versions must match. New version in `figma/mcp.json` → the plugin from the same release, imported again.
- Figma Desktop only (not the browser). Work on a copy of the client's file in your drafts (free plan).
- The kit only reads the design: every Figma tool that changes the file is forbidden in `.claude/settings.json`.
- Every Figma session: open the file in Figma Desktop → run the plugin and keep it open → Esc, so nothing is
  selected → then start Claude Code.
- Done with Figma in a project: `Rename-Item .mcp.json .mcp.json.off` — the server no longer starts there.
  Need it again: `Rename-Item .mcp.json.off .mcp.json` and restart Claude Code.

**First run in a project.** Claude Code asks whether to allow the server from `.mcp.json` — answer yes. Check with
`/mcp` → `figma-bridge` connected. The very first start may time out while `npx` downloads the package:
`/mcp` → `figma-bridge` → Reconnect.

**Safety.** The server listens on your computer only (`127.0.0.1`) — never set `FIGMA_BRIDGE_HOST`. If Windows
Firewall asks about Node.js, press Cancel: no network access is needed.

## A new order, start to finish

### Before Claude

1. **Design.** The client has a Figma file → line A: duplicate it into your drafts. No design → line B: get 2–3
   sites the client likes, design the page in Claude Design, show it on a live preview (2 rounds of changes),
   and only after the client approves it export the page as HTML. No code before the design is approved.
2. **Repo.** Create a free GitHub organization for the client, then in
   [landing-starter](https://github.com/alexanderMartian/landing-starter) press **Use this template** →
   Owner = that organization (never your own account — `/deploy` checks it) → name it after the client.
3. **Your computer:**
   ```powershell
   cd D:\Projects
   git clone https://github.com/<client-org>/<project>
   cd <project>
   pnpm install
   ```
4. **The design into the project.** Line A: copy the kit's `figma/mcp.json` into the project root as `.mcp.json`.
   Line B: save the HTML as `design/reference.html`.
5. Start `pnpm dev` in one Warp tab, Claude Code in another, and type `/landing`.

### The five phases

`/landing` does one step per run, reports in 2–3 lines and ends with `Next: <command>`. Run it again whenever you
don't know what comes next.

| Phase | What Claude does | What you do | Moves on when |
|---|---|---|---|
| intake | asks all order questions in one message (package, design source, language, form, messenger, main CTA, repo, extras, analytics, extra pages) and fills the `Project status` header | answer from the client's order | the header is filled |
| scaffold | checks the starter, fills `content/site.ts`, deletes what the package doesn't include (thank-you page on Basic, newsletter when `Newsletter: no`), checks the design source | OK the file list; line A — Figma Desktop open with the plugin running | lint + typecheck pass, the design is reachable |
| build | builds one section per run with `/figma-import` or `/html-import`, page by page ([Building sections](#building-sections)) | approve each responsive plan; `/clear` between sections | every section ✅ and the page check is OK |
| qa | names the checks in order: `visual-qa` → `/seo-setup` → `/analytics` → `/animate` → `landing-auditor` → `code-reviewer` | ask for each one; run `pnpm prod` before `landing-auditor` | no Critical issues |
| done | `/deploy` steps 7–9 (launch, live checks, handover) and the handover checklist | the client-side clicks in Cloudflare | `Deploy: handed over` |

**Deploy runs in parallel.** Right after scaffold, `/deploy` steps 0–6 can put the site on a preview link
(`*.workers.dev`, test mode: not indexed, leads marked `[PREVIEW]`), so the client watches the sections appear.
Only the launch waits for `Phase: done`. The `Deploy:` line in the header shows where it stopped:
`not started → named → invited → connected → preview → live → handed over`.

**Where the state lives.** Only in the project's `CLAUDE.md`: the `Project status` header (switches, phase,
section table, `Deploy:`) and `## Decisions`. A new session in an order needs no start message — just `/landing`.

## Packages and feature switches

`Package:` in the header is only the name of the deal: `Basic | Standard | Premium | custom | portfolio`. Skills and
agents never read it — they read seven **feature switches**; intake fills six from the package defaults and writes `Wide: grow` for every package:

| Switch | Values | What it changes | Read by |
|---|---|---|---|
| `SEO:` | `hygiene` · `full` | hygiene: title, description, favicon, `lang`, test builds hidden from Google; full: + social preview, sitemap, canonical, JSON-LD, keyword phrases, Search Console | `/seo-setup`, `landing-auditor`, `code-reviewer` |
| `Animations:` | `standard` · `rich` | standard: scroll reveals and hover effects (every package); rich: extra effects, only on request | `/animate` |
| `Newsletter:` | `brevo` · `other: …` · `no` | signup form + welcome email | scaffold, `/analytics`, done checklist |
| `Analytics:` | `umami` · `ga4` · `no` | umami (default): no cookies, no banner; ga4: only when the client asks, always with a cookie banner | `/analytics`, `code-reviewer`, done checklist |
| `CMS:` | `no` · `sanity` | Sanity is not implemented in this kit version | done checklist |
| `Support:` | `no` · `30 days` | a support window after launch | done checklist |
| `Wide:` | `grow` (default, not asked) · `center` | above the widest artboard: grow up to 2560 or stay as designed, centred | `figma-import`, `html-import`, `section-check` |

- `custom` (or a package not in the list) → intake asks every switch separately.
- `portfolio` → the only time `Package:` matters: JSON-LD stays `WebSite` (not a local business).
- What each package includes, prices, delivery times, default switches and extras live **only** in
  [`packages.md`](project/dot-claude/skills/landing/references/packages.md). The gig changed → edit that file.

## Two design lines

Two ways in, one core: after the spec files exist, building and checking are the same.

| | Line A — `figma` | Line B — `claude-design` |
|---|---|---|
| When | the client brought a Figma file | no design: you make it in Claude Design, the client approves it |
| In the project | `.mcp.json`; the file open in Figma Desktop with the plugin running | `design/reference.html` (an extra page: `design/<slug>/reference.html`) |
| Build skill | `/figma-import` | `/html-import` |
| Spec numbers come from | Figma nodes, read through the bridge | the HTML, measured by `spec-from-html.mjs` — never edited by hand |
| Mobile / tablet designs | extra frames in the Figma file | the same HTML measured at more widths, if it is adaptive (`--probe` → `--widths`) |
| Checks | `section-check.mjs`, `visual-check.mjs` — the same on both lines | same |
| Side-by-side compare | `design-compare.mjs` without a reference: numbers from the spec only | `design-compare.mjs` with the reference: live page vs HTML |

**The design came as an HTML file** (a Claude Design export or any other HTML) → it is line B: `/html-import`, and
`design-compare.mjs` to compare. Never take it through `figma-import` (no importing the HTML into Figma first).

Line B rules worth knowing: the reference is changed **only** by adding `id` / `data-spec` attributes (the
untouched copy stays in `design/reference.orig.html`); images it loads from the web go to
`public/images/<section-id>/` and their licence is noted in the report.

## Building sections

One section per run, one section per session: `/landing` (or `/figma-import <id>` / `/html-import <id>`) → the
section is built, checked and committed → `/clear` → the next one. The import skill always goes in the same order:

| Step | What happens | You |
|---|---|---|
| 1. Map the page (first run on a page) | finds the sections (line A: frames and artboards in Figma; line B: annotates the reference, `--probe`), fills the section table in `CLAUDE.md` and `design/page.json` | confirm the artboards / widths |
| 2. Tokens (first section) | colors, fonts, type scale, spacing → `app/globals.css`; `Tokens: ✅` | — |
| 3. Pull the section | spec + reference image for every artboard, texts → `content/site.ts`, images → `public/images/<id>/` | — |
| 4. Responsive plan — **stop** | a table: every block of the section and how it looks at 360 / 412 / 768 / 1280 / 1920 | OK or correct it — no code before that |
| 5. Build | `components/sections/<Name>.tsx`, mobile-first, all widths in one pass | — |
| 6. Check the design widths | `section-check.mjs` against the spec and the image at every artboard width; up to 3 rounds of fixes | — |
| 7. Check all widths and the page | layout rules at 360–2560, then `--page`: every section at its design position, no overlaps | — |
| 8. Finish | lint + typecheck, ✅ in the table, the commit with its file list | say yes to the commit |

A section is ✅ only when the spec matches at every artboard width, the layout rules pass at 360–2560, lint and
typecheck pass, and it is committed. When something still differs after 3 rounds, the skill stops and says what
and why (a missing font, longer copy, an image crop).

### Mobile and tablet designs (artboards)

An artboard is one design width. The widest is the primary one and lives in `design/`; every other one in
`design/<W>/` (`design/375/`…) with the same files. Line A: frames of the same page in Figma (`figma-import` finds
and groups them, asks only when unsure). Line B: extra widths of an adaptive reference. Every artboard width is
checked by numbers, the widths between them by the layout rules. No mobile design → the mobile layout follows the
breakpoints and responsive patterns in `_shared/references/`.

### Several pages

An extra page (Premium, or the "Additional page" extra) is named at intake and listed in `Pages:`
(`/ (home) · /about — About us`). Pages are built one after another, the home page first.

- **Design:** line A — a frame in the same Figma file (the same or another Figma page; another file → Claude stops
  and asks); line B — its own HTML export, `design/<slug>/reference.html`.
- **Files:** `design/<slug>/` (its artboards in `design/<slug>/<W>/`), the code in `app/<slug>/page.tsx`, its own
  table in `CLAUDE.md` (`### Page /<slug>`).
- **Scripts** take `--route <slug>`; without it they work on the home page.
- **Header and footer** are shared (`app/layout.tsx`) and come from the home design. Section ids are unique across
  the site (`about-hero`, never a second `hero`).
- **The slug:** lowercase Latin kebab-case, not only digits; `privacy`, `thank-you` and `api` are taken.

### The `design/` folder

```
design/
├── page.json            home page: section positions and gaps (primary artboard)
├── hero.spec.json       the numbers of one section
├── hero.png             its image (gitignored)
├── reference.html       line B only — the annotated reference
├── reference.orig.html  line B only — the untouched backup
├── 375/                 an extra artboard: the same page.json / *.spec.json / *.png
└── about/               the extra page /about: the same files, its artboards in about/375/
```

`design/` is for building only — remove it before you hand the repo to the client.

## Skills

A skill is a step-by-step procedure Claude follows when you type its command. Most of the time you only type
`/landing` — it names the right skill in its `Next:` line.

| Skill | When | What it does |
|---|---|---|
| `/landing` | any time — "what's next?" | the orchestrator: intake, scaffold, then routes every phase to the right skill; never builds anything itself |
| `/figma-import` | build, line A | builds one section from Figma ([Building sections](#building-sections)); also re-pulls a changed section for `/redesign` |
| `/html-import` | build, line B | the same from the HTML reference |
| `/client-copy` | when texts are missing or must be rewritten | writes the copy within the design's length limits; shows a review table, writes to `content/site.ts` only after your OK. Real client — only the client's facts, gaps become `// PLACEHOLDER` questions; portfolio — invented copy is fine, reviews get a visible "sample" label |
| `/seo-setup` | qa, every project | `hygiene` or `full` by the `SEO:` switch; keyword phrases for visible text go through `/client-copy` |
| `/analytics` | qa, when `Analytics:` is not `no` | Umami, or GA4 with the cookie banner; the `lead` / `newsletter_signup` events; the analytics paragraph in the Privacy page |
| `/animate` | qa, after `visual-qa` — required | scroll reveals and hover effects, CSS first, `prefers-reduced-motion` everywhere; never animates the first screen |
| `/redesign` | the client changed the design, any phase | [below](#when-the-client-changes-the-design) |
| `/deploy` | any time after scaffold | from the repo to the client's Cloudflare account: steps 0–6 — preview link, 7–9 — launch, live checks, handover |

Every skill reports in Ukrainian in a few lines and stops; nothing is committed without your yes.

## Agents

An agent is a separate Claude with a fresh context and only read tools: it checks and reports, it never edits.
The fixes are made afterwards in your main session. Claude never starts an agent by itself — `/landing` names it,
you ask for it: "use visual-qa on / /about /privacy /thank-you".

| Agent | Needs | Checks | Model |
|---|---|---|---|
| `visual-qa` | dev server (`pnpm dev`, port 3000) | every page at 360 / 412 / 768 / 1024 / 1440 / 1920 in a real browser: console and network errors, broken images, overflow, dead links, mobile menu, keyboard focus, animations; then looks at a few screenshots for what code can't measure | Sonnet |
| `landing-auditor` | production build (`pnpm prod`, port 3001) | Lighthouse on mobile, median of 3 runs per page, Core Web Vitals, top performance fixes; static SEO checks by the `SEO:` switch | Haiku |
| `code-reviewer` | nothing running | the whole codebase before deploy (or the current changes): build health, dependencies, security, server/client boundary, performance, accessibility (WCAG 2.2), the project's Conventions, launch readiness; every finding verified in the code | Sonnet |

A local Lighthouse run is a test build: analytics and the cookie banner never load there. The real numbers with
them come from PageSpeed Insights on the live site. Done needs no Critical items from `code-reviewer` and
Lighthouse ≥ 90 on mobile.

## Scripts

The skills and agents run these themselves; you rarely need to. Exact flags: `## Commands` in
[`project/CLAUDE.md`](project/CLAUDE.md). Everything they write goes to `.qa/` (gitignored).

| Script | What it does | Run by | Needs |
|---|---|---|---|
| `scripts/section-check.mjs` | one section against its spec and image at every artboard width + layout rules at 360–2560; `--page` — every section's position on the page | `/figma-import`, `/html-import`, `/redesign` | dev server |
| `scripts/spec-from-html.mjs` | line B: measures the annotated reference → `page.json`, `*.spec.json`, `*.png`; `--probe` — is it adaptive, which widths to measure | `/html-import`, `/redesign` | nothing |
| `scripts/design-compare.mjs` | the magnifier when section-check says *where* it differs: spec vs live positions (`--offsets`), one element (`--measure`), side-by-side shots (`--shots`) | the import skills, or you | dev server |
| `scripts/visual-check.mjs` | whole-page QA in a real browser (`pnpm qa:visual`) | `visual-qa` | dev server |
| `scripts/lighthouse-summary.mjs` | Lighthouse with a short report (`pnpm qa:lh`) | `landing-auditor` | production server |
| `.claude/skills/redesign/scripts/design-diff.mjs` | line A: which sections changed in Figma since they were built | `/redesign` | nothing |

## When the client changes the design

Any phase, even after handover → `/redesign`. Never re-pull sections by hand.

1. **What changed.** Your list, plus: line A — the page map and `design-diff.mjs` screenshots; line B — a diff of the
   new reference against `reference.orig.html`. Claude shows the list and **stops** until you confirm it.
2. **Only the confirmed sections** are re-pulled, one per session, through the "Re-pull" of `/figma-import` or
   `/html-import`: the same `data-spec` keys, the component is edited (not rewritten), animations stay.
3. **Copy** written by `/client-copy` stays. Claude asks only when the client changed the words in the design.
4. Tokens are updated first; new, removed and reordered sections and new artboards are handled too.
5. The phase goes back to build; after it, qa repeats only what the change touched.
6. **Live site** → the work goes on a branch `redesign-N`; the client checks it on a Version URL before the merge.
7. `## Decisions` gets `design change N (revisions: N of M)`. More changes than the package allows → Claude warns
   you; whether to charge for it is your call.

## Working with Claude in a project

- **Every session:** Warp tab 1 — `pnpm dev` (keep it open); tab 2 — `git status` (should be clean) → `claude` →
  line A: `/mcp` (`figma-bridge` connected) → `/landing`.
- **Servers are yours.** Claude never starts or stops `pnpm dev` / `pnpm prod` — it asks you. Keep `pnpm dev`
  running in a Warp tab while you build.
- **Your yes first:** for a new package, for every commit (Claude shows the file list), for every agent.
- **One section per session.** After the commit — `/clear`. Lost the thread? `/landing`.
- **Files change only through Edit / Write**, so you always see the diff; never through shell commands.
- **`## Decisions`** in `CLAUDE.md` keeps deliberate choices with a date (an accepted Lighthouse score, a skipped
  feature, rewritten copy). Agents read it and don't report those as problems.
- **Placeholders.** Anything the client hasn't given yet is marked `// PLACEHOLDER: …` above the field in
  `content/site.ts`; the done checklist won't pass while one is left. Testimonials, stats, logos and awards are
  never invented.
- **Commands.** The ones Claude gives you are PowerShell (for Warp); its own shell is Git Bash.
- **A long task text** pasted into Claude Code in Warp can get cut. Put it in `.qa/prompts/<name>.md` (gitignored)
  and write one line: "Read .qa/prompts/<name>.md and do it".
- **Save your Pro limits:** your session's model — Opus at medium effort for everyday work (sections, fixes), high
  effort only for hard architecture decisions. Skills run on it; agents run on their own cheaper model
  ([Agents](#agents)). When you only need a report, run the script yourself — `pnpm qa:visual`, `pnpm qa:lh` cost
  no tokens; `/clear` between tasks; `/usage` shows what used the limit.
- **Your own Chrome** (optional): `$env:CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"` —
  the scripts use it instead of Playwright's Chromium.

### Known quirks

- Page 500 with "Parsing CSS source code failed" after a kit update: Tailwind scans every file git doesn't ignore,
  `.claude/` and `scripts/` included, and turns class examples from the kit's docs into CSS. The starter's
  `app/globals.css` excludes them (`@source not "../.claude"; @source not "../scripts";`); an order made before
  2026-12-02 → add those two lines after the `@import`s. Kit docs write class examples with real numbers, never
  `<placeholders>` inside `[…]`.

- Hydration warnings about unknown attributes on `<body>` (e.g. `cz-shortcut-listen`) come from browser extensions
  (ColorZilla…), not from the code.
- Lighthouse on your computer doesn't measure INP (the reaction to clicks) — check it in PageSpeed Insights after
  launch.
- **Figma MCP Bridge: `/mcp` shows `figma-bridge` failed / CONNECTION_CLOSED**, and running its `npx` command by hand
  prints `Class extends value undefined is not a constructor` → Node 26 with npm 11 breaks it. Use Node 24 (LTS):
  `nvm install 24` → `nvm use 24` (nvm-windows), `node -v` in Warp and in Claude, then restart Claude Code (Hofmann).
- **A CSS change doesn't show up** (a new class or a `globals.css` edit has no effect, `.tsx` edits do): the dev server
  (Turbopack, the part of `pnpm dev` that rebuilds the site on every save) sometimes stops rebuilding `globals.css`.
  Not a code problem — stop `pnpm dev` (Ctrl+C) and start it again, then Ctrl+Shift+R in the browser. Claude checks
  first whether the change reached the browser and asks you for this restart instead of rewriting code (Hofmann).
- **A replaced photo still shows the old picture:** `next/image` keeps optimised copies by the file's address — in
  `.next\dev\cache\images` and in the dev server's memory. figma-import re-exports a changed asset under a **new name**
  (`cta-390.jpg` → `cta-390-2.jpg`), so nothing needs clearing. Replaced a file under the same name by hand →
  Ctrl+C, `Remove-Item -Recurse -Force .next\dev\cache\images\*`, `pnpm dev` (Claude can't delete it: Claude Code
  protects `.next` from the agent).
- **Commands are only the skills listed in [Skills](#skills).** There is no `/new-landing` (Claude once invented it on
  Hofmann — it is in neither the kit nor its history): a new project is `/landing`.

## Changing the kit

- **A new idea from a real order** → first a line in `BUILD.md` → "Відкладене" (what broke, in which project);
  it becomes a card when it is taken into work.
- **A change** → a new chat with the start message from `BUILD.md` → a card → your OK → one commit → push
  ([How it works](#how-it-works)).
- **The starter** gets the change through the `kit-sync` pull request — merge it when the group of cards is
  finished ([`tools/README.md`](tools/README.md)).
- **Orders already made** from the template don't change. A fix needed in a running order: check it with
  `sync-starter.mjs <order folder> --check` first ([`tools/README.md`](tools/README.md) → "Fresh kit in an order
  you are working on now"). Finished orders: don't touch.

Repos: [landing-claude-kit](https://github.com/alexanderMartian/landing-claude-kit) ·
[landing-starter](https://github.com/alexanderMartian/landing-starter)
