# tools — keeping the kit and the starter in sync

## The idea in one picture

The kit lives in **three places**:

```
1. ORIGINAL — on GitHub
   https://github.com/alexanderMartian/landing-claude-kit
   This is where the kit changes: chat sessions push here, and so do you.

2. YOUR COPY — on your disk
   D:\ClaudeSettings\landing-claude-kit-2
   It does not update by itself: `git pull` before you work with it,
   `git push` after you change something in it.

3. STARTER COPY — inside landing-starter on GitHub
   https://github.com/alexanderMartian/landing-starter
   Every new order gets the kit from here ("Use this template").
```

When the original changes, the starter copy does **not** change by itself. `sync-starter.mjs` makes it the same
as the original (only the files of `project/`). Usually GitHub runs it for you (next section); by hand — after a
group of kit changes, or before you start a new order.

## Automatic sync (GitHub Actions)

You usually don't run the script yourself. When a push to `landing-claude-kit` changes kit files (`project/`),
GitHub runs it automatically (`.github/workflows/sync-starter.yml`):

1. it syncs the kit into a copy of the starter and runs `pnpm lint` + `pnpm typecheck`;
2. if all is fine, it opens **one pull request** in `landing-starter` (branch `kit-sync`), or updates the one
   that is already open — so several kit changes collect in the same pull request;
3. you open it on GitHub (`landing-starter` → **Pull requests**), look at the list of changed files, and press
   **Merge** when the group of changes is finished. Only then do new orders get the new kit.

If the checks fail, nothing reaches the starter and GitHub emails you. If the kit is already in sync, an old
open pull request is closed automatically. You can also start a run by hand: `landing-claude-kit` → **Actions** →
**Sync kit into landing-starter** → **Run workflow**.

It needs the secret `STARTER_TOKEN` in `landing-claude-kit` (Settings → Secrets and variables → Actions) —
a token with access to `landing-starter` only (Contents and Pull requests: read and write). The token expires
(about a year): when runs fail with an auth error, create a new token and replace the secret.

The manual way below still works — use it if the automation is broken.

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
cd D:\ClaudeSettings\landing-claude-kit-2; git pull
cd D:\ClaudeSettings\landing-starter
git pull
node D:\ClaudeSettings\landing-claude-kit-2\tools\sync-starter.mjs .
pnpm lint; pnpm typecheck
git add -A
git commit -m "chore(kit): sync"
git push
```

- `cd ...landing-claude-kit-2; git pull` — get the newest kit from GitHub first. The script copies from this
  folder: an old copy here would put an old kit into the starter.
- `git pull` (in the starter) — get the latest starter from GitHub.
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

The header shows `a client project, not the template`. Look at the report first: update a running order only when
you need the fix there. Finished orders: don't touch.

In an order the script **never writes `CLAUDE.md`** — it holds the order's Project status, section table and
Decisions. Instead the report ends with `! CLAUDE.md  N template line(s) missing` and lists those lines in full,
under their section (`[Commands]`, `[Conventions]`…). Then:

1. `git status` in the order is clean → run the command without `--check` (copies the other files).
2. Paste the listed lines to Claude in the order: "add these template lines to CLAUDE.md with Edit, in their
   sections; where an older version of the same line is there, replace it; touch nothing else".
3. Claude shows `git diff`, commits `chore(kit): sync from landing-claude-kit@<hash>` after your yes.
4. Before the next Figma work in that order: `/exit` → `claude --continue` (new permissions and skill rules load at
   start).

The order is detected by its `CLAUDE.md` (first line is no longer `# Project: <CLIENT NAME> landing`), not only by
the package name — an order keeps `"name": "landing-starter"` from the template.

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
