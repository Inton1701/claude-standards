# claude-standards

Personal Claude Code engineering standards: skills + one routing hook, meant to
follow across every machine and every project, not just one repo.

## What's here

- `skills/` — user-level skills (mirrors `~/.claude/skills/`). Claude Code
  checks every skill's description before acting; these fire when a prompt or
  file matches their territory (UI copy, production reliability, architecture,
  backend architecture and design patterns, API design, coding habits,
  security, frontend architecture, mobile app architecture, AI features,
  release and operations, database, CI/CD, QA, frontend engineering,
  performance).
- `hooks/standards-router.mjs` — a `PreToolUse` hook on `Write|Edit`. Nudge
  only, never blocks: it matches the file path/extension being written against
  a small routing table and injects a reminder naming which skill(s) apply, as
  a safety net for prompts that didn't semantically trigger a skill on their
  own.

## Setting up a new machine

1. Clone this repo.
2. Copy each folder under `skills/` into `~/.claude/skills/`.
3. Copy `hooks/standards-router.mjs` into `~/.claude/hooks/standards-router.mjs`.
4. Merge this into `~/.claude/settings.json` (keep whatever else is already
   there under `hooks` — add `PreToolUse` alongside it, don't replace):

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "\"<path to node.exe or 'node'>\" \"<path to standards-router.mjs>\"",
            "timeout": 5,
            "statusMessage": "Checking engineering standards..."
          }
        ]
      }
    ]
  }
}
```

On Windows, point `command` at an absolute `node.exe` path if `node` isn't
reliably on PATH for the hook runner's environment; on macOS/Linux `"node"` is
usually enough.

5. Restart Claude Code (or open `/hooks` once) so the new settings are picked
   up.

## Updating a standard

Edit the file under `skills/<name>/SKILL.md` here, push, then copy the updated
file into `~/.claude/skills/<name>/SKILL.md` on each machine (or symlink the
folder instead of copying, if your OS supports it, so a pull is enough).
