# claude-standards

Personal engineering standards for Claude Code, shipped as one plugin
(`standards-kit`) from this repo, which is also its own marketplace.

## What's here

- `skills/` — the standards. Claude Code reads each skill's description before
  acting; they fire when a prompt or file matches their territory (backend
  architecture and design patterns, API design, coding habits, security,
  frontend architecture, frontend engineering, mobile app architecture, AI
  features, release and operations, architecture default, database, CI/CD, QA,
  performance, reports/export, UI copy). As plugin skills they are named
  `standards-kit:<folder>`.
- `skills/enforce-standards/` — turns the standards into checks in a repo
  (lint rules, import boundaries, API contract checks, security scans) with a
  baseline of existing breaks that only shrinks. `kit.md` maps each standard
  to a tool per language and has ESLint and CI templates.
- `hooks/standards-router.mjs` + `hooks/hooks.json` — a `PreToolUse` hook on
  `Write|Edit`. Nudge only, never blocks: it matches the file path being
  written against a routing table and names the skills that apply.
- `.claude-plugin/` — `plugin.json` (the plugin) and `marketplace.json` (this
  repo as a marketplace).

## Install on a machine

Needs `node` on PATH and git access to this private repo (`gh auth login`,
then `gh auth setup-git`, with the `Inton1701` account active).

```
/plugin marketplace add Inton1701/claude-standards
/plugin install standards-kit@claude-standards
```

Then turn on auto-update, so every push reaches the machine: add
`"autoUpdate": true` to the `claude-standards` entry under
`extraKnownMarketplaces` in `~/.claude/settings.json` (or `/plugin` →
Marketplaces → `claude-standards` → Enable auto-update). Claude Code checks a
few minutes after the first message of a session. Manual update:

```
claude plugin marketplace update claude-standards
claude plugin update standards-kit@claude-standards
```

No `version` is set on purpose: each commit counts as a new version.

**Codex** does not read Claude plugins. Copy the skill folders into
`~/.agents/skills/` for Codex.

## Changing a standard

Edit `skills/<name>/SKILL.md`, check it (`claude plugin validate .`), commit,
push. Machines with auto-update pick it up; others run the update commands
above. Test locally without installing: `claude --plugin-dir .` then
`/reload-plugins`.

Standards use general terms only — no project names or project domain words,
except inside a labelled scenario.
