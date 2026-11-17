# landing-claude-kit 2.0

Skills, agents and scripts for building client landing pages on Next.js with Claude Code.

> The full guide (skills, agents, the order process) will be written at the end of the build — card №24 in
> `BUILD.md`. For now this file explains how the kit is stored and updated.

## How it works

**GitHub is the main place.** The newest kit is always here, in `landing-claude-kit`.

**New Claude chat.** Paste the start message — that's all. Claude takes the kit from GitHub, works on it, and puts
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

**The starter.** `landing-starter` (a template repo on GitHub) carries a copy of the kit. Claude updates it after
a group of kit changes. You don't need to do anything. Details: [`tools/README.md`](tools/README.md).

**New order.** Open `landing-starter` on GitHub → **Use this template** → name the project. The new repo already
has the fresh kit inside. Clone it, open it in Claude Code, type `/landing`.

**One rule.** Don't change the kit in two places at the same time. Chat changed it → `git pull` on your computer
first. You changed it on your computer → `git push` first, then start a chat.

## What is where

| Folder / file | What it is | Goes into the starter? |
|---|---|---|
| `project/` | the kit itself: `CLAUDE.md`, skills and agents (`dot-claude/` → `.claude/`), `scripts/` | yes |
| `global/CLAUDE.md` | your global rules for Claude Code on this computer | no |
| `figma/mcp.json` | Figma bridge settings, copied into a project as `.mcp.json` only for Figma designs | no |
| `tools/` | `sync-starter.mjs` — keeps the starter's copy of the kit up to date | no |
| `BUILD.md` | the build journal: card queue, decisions, notes | no |

Repos: [landing-claude-kit](https://github.com/alexanderMartian/landing-claude-kit) ·
[landing-starter](https://github.com/alexanderMartian/landing-starter)
