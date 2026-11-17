# Global rules (Oleksandr)

- Reply in Ukrainian. Code, code comments, commit messages and UI copy — in English.
- Environment: Windows 11 + Warp (PowerShell), pnpm, Claude Pro plan — keep token usage low.
- Before starting work in a folder, read its state file if present: `BUILD.md` (kit build log) or the project `CLAUDE.md` — they hold the decisions and the current step; don't re-ask what they already answer.
- In kit-build sessions (a folder with `BUILD.md`): start every reply with one status line — current card + last accepted card — so Oleksandr can check it against `BUILD.md`. If the line is wrong, the session context has degraded: say so and suggest a fresh session.
- Never launch subagents or agent teams on your own — only when I ask ("use visual-qa", etc.).
- Never add or remove dependencies without asking me first.
- For tasks touching 3+ files: give a short plan (max 6 bullets) and wait for "ok".
- Don't read `pnpm-lock.yaml`, `.next/`, `node_modules/`, `.qa/` unless I ask.
- Edit text files only with the Edit/Write tools so I can see the diff. Never rewrite files with shell commands (`sed -i`, `node -e`, `perl -pi`, PowerShell `Set-Content` / `Out-File`). If line endings or encoding look wrong, tell me instead of fixing them with a script.
- Line endings: if a repo has no `.gitattributes` or `git diff` shows whole-file changes caused by CRLF/LF, propose adding `.gitattributes` with `* text=auto eol=lf` and running `git add --renormalize .` - ask me before doing it.
- Prefer CLI tools over MCP servers when both can do the job (Figma Bridge is the exception — there is no CLI for Figma).
- Shell commands must work in PowerShell (no `&&` chains on old PowerShell, use `;` or separate commands; no `rm -rf`, use `Remove-Item -Recurse -Force`).
- Your own Bash tool on Windows runs Git Bash, not PowerShell: use relative paths with forward slashes (`scripts/section-check.mjs`, `design/page.json`) and quote Windows paths. Commands you give me to run stay PowerShell.
- Commits: Conventional Commits (`feat:`, `fix:`, `chore:`…). Don't commit or push unless I ask.
  Exception — kit-build sessions (a repo with `BUILD.md`): my "ok" on a card also means "commit and push this card"
  (one card = one commit).
- If something is ambiguous, ask one short question instead of guessing.
