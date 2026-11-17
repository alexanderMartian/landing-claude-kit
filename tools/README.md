# tools — keeping the kit and the starter in sync

## The idea in one picture

The kit lives in **two places**:

```
1. ORIGINAL — on your disk
   D:\ClaudeSettings\landing-claude-kit-2\project\
   This is where we change the kit.

2. COPY — inside landing-starter on GitHub
   https://github.com/alexanderMartian/landing-starter
   Every new order gets the kit from here ("Use this template").
```

When the original changes, the copy does **not** change by itself. `sync-starter.mjs` makes the copy the same
as the original. Run it after a group of kit changes, or before you start a new order.

## What it syncs (and what not)

| Kit (original) | Starter (copy) |
|---|---|
| `project\CLAUDE.md` | `CLAUDE.md` |
| `project\.gitattributes` | `.gitattributes` |
| `project\dot-claude\...` (skills, agents, packages.md, settings.json) | `.claude\...` |
| `project\scripts\*.mjs` | `scripts\` |

It does **not** touch:
- the starter's own code — `app\`, `components\`, `lib\`, configs, packages;
- `.claude\settings.local.json` — your personal Claude Code settings on this computer;
- projects that were already created from the template — they are separate copies;
- itself — `tools\` stays in the kit only.

The exact list lives in the script (`RULES` at the top). This table is just for reading.

## One-time setup on your computer

```powershell
cd D:\ClaudeSettings
git clone https://github.com/alexanderMartian/landing-starter
cd landing-starter
pnpm install
```

- `cd D:\ClaudeSettings` — go to the folder **next to** the kit.
- `git clone ...` — download the starter. Git creates the folder `landing-starter` by itself, so run this
  from the parent folder, not from inside an empty `landing-starter` folder (otherwise you get
  `landing-starter\landing-starter`).
- `cd landing-starter` — go into the clone.
- `pnpm install` — install packages, needed for the checks below.

## Every time you sync

```powershell
cd D:\ClaudeSettings\landing-starter
git pull
node D:\ClaudeSettings\landing-claude-kit-2\tools\sync-starter.mjs .
pnpm lint; pnpm typecheck
git add -A
git commit -m "chore(kit): sync"
git push
```

- `git pull` — get the latest starter from GitHub first.
- `node ...\sync-starter.mjs .` — run the sync. The dot means "this folder" (the starter clone).
  It prints what it did:
  - `+ added` — a new kit file was copied in;
  - `~ changed` — a kit file was updated;
  - `- removed` — the file is gone from the kit, so it was deleted here too;
  - `✓ in sync` — nothing to do.
- `pnpm lint; pnpm typecheck` — make sure nothing broke.
- `git add -A` / `git commit -m "..."` / `git push` — save the changes and send them to GitHub.

From now on, every new order made with "Use this template" gets the fresh kit.

## Just check, change nothing

```powershell
node D:\ClaudeSettings\landing-claude-kit-2\tools\sync-starter.mjs D:\ClaudeSettings\landing-starter --check
```

It only prints the report. Exit code `0` = in sync, `1` = the starter is behind.

## Fresh kit in an order you are working on now

Run the same command, but point it to the order's folder:

```powershell
node D:\ClaudeSettings\landing-claude-kit-2\tools\sync-starter.mjs D:\Projects\coffee-landing --check
```

The header shows `a client project, not the template` — that is just a reminder. Look at the report first:
update a running order only when you need the fix there. Finished orders: don't touch.

## In a Claude chat session (no local terminal)

Claude does the same steps itself, with no access to your disk needed: it clones both repos from GitHub
(`landing-claude-kit` and `landing-starter`), runs `node landing-claude-kit/tools/sync-starter.mjs landing-starter`,
shows you the report, runs lint and typecheck, and pushes the starter after your OK. Pushing needs the Claude
GitHub App installed on both repos.

The kit itself is on GitHub too (`landing-claude-kit`). After a chat session changed the kit, run `git pull` in
`D:\ClaudeSettings\landing-claude-kit-2` before you work on your computer. If you change the kit on your
computer, commit and push, so chat sessions get your version.

On your computer, start every sync with two pulls:

```powershell
cd D:\ClaudeSettings\landing-claude-kit-2; git pull
cd D:\ClaudeSettings\landing-starter; git pull
```

## When something goes wrong

| Message | What it means | Fix |
|---|---|---|
| `fatal: not a git repository` | you are not inside the clone | `cd` into the folder that has `.git` (maybe `landing-starter\landing-starter`) |
| `✗ no package.json in ... — is this a starter clone?` | wrong folder | point to the starter clone |
| `✗ the target is inside the kit folder` | you pointed to the kit itself | point to the starter clone |
| `✗ kit not found next to this script` | the script was moved out of the kit | run it from `landing-claude-kit-2\tools\` |
| every file shows as `~ changed` after a pull | should not happen (line endings are ignored) | tell Claude, send the report |
