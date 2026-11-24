# landing-claude-kit 2.0

Skills, agents and scripts for building client landing pages on Next.js with Claude Code.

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
| `dot-claude/settings.json` | what Claude may run without asking (check scripts, lint, read-only git, Figma read tools) and what it may never run (every Figma tool that changes the file) |
| `scripts/` | check scripts used by several skills and agents ([Scripts](#scripts)) |
| `.gitattributes` | line endings: LF in every text file, on every OS |

Repos: [landing-claude-kit](https://github.com/alexanderMartian/landing-claude-kit) ·
[landing-starter](https://github.com/alexanderMartian/landing-starter)
