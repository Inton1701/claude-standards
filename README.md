# claude-standards

Personal engineering standards for Claude Code, shipped as one plugin
(`standards-kit`) from this repo, which is also its own marketplace.

## What's here

- `skills/` — the standards. Claude Code reads each skill's description before
  acting; they fire when a prompt or file matches their territory (backend
  architecture and design patterns, API design, coding habits, security,
  frontend architecture, frontend engineering, mobile app architecture, AI
  features, release and operations, architecture default, database, CI/CD, QA,
  performance, reports/export, UI copy, visual design). As plugin skills they
  are named `standards-kit:<folder>`. `skills/visual-design-standard/motion.md` has the
  motion rules (press scale, enter from 0.97, error shake, directional slides, height auto,
  transform not left, instant theme switch, tooltip skip delay, velocity springs, rubber
  banding). `skills/visual-design-standard/design-template.md`
  is the starting point for a repo's `DESIGN.md`.
- `agents/red-team-auditor.md` — a subagent (`standards-kit:red-team-auditor`)
  that reviews a repo, diff, or plan as an attacker would: common OWASP issues
  and advanced ones (token confusion, races, SSRF, business logic, webhooks,
  AI prompt injection, CI supply chain). Reports only findings with a shown
  attack path. Never touches production or hosts it wasn't given.
- `skills/enforce-standards/` — turns the standards into checks in a repo
  (lint rules, import boundaries, API contract checks, security scans) with a
  baseline of existing breaks that only shrinks. `kit.md` maps each standard
  to a tool per language and has ESLint and CI templates.
- `hooks/standards-router.mjs` + `hooks/hooks.json` — a `PreToolUse` hook on
  `Write|Edit`. Nudge only, never blocks: it matches the file path being
  written against a routing table and names the skills that apply.
- `hooks/slop-check.mjs` — a second `PreToolUse` hook that **blocks** new UI
  and Markdown content matching AI-slop patterns (purple gradients, gradient
  text, emoji headings, marketing filler words). Checks only the text being
  written; `slop-ok` in the content lets it through. Test:
  `node hooks/slop-check.test.mjs`.
- `hooks/session-board.mjs` — lets several Claude sessions on one machine
  see each other. Each session writes its task and edited files to
  `~/.claude/session-board/`; a new session in the same repo is told what the
  others are doing. The first edit of a file another live session touched in
  the last 30 min is blocked once, so Claude asks that session (ListAgents +
  SendMessage) before changing it. Test: `node hooks/session-board.test.mjs`.
- `skills/ux-process-standard/` — order of work for a new screen: UX brief
  (`brief-template.md`), a familiar reference layout, a wireframe and 3 variants
  under `/mocks/<feature>/` for the owner to combine, then build. Screen budget
  (a choice group counts as one control, raising it needs the owner), 60:30:10
  colour, UI anti-patterns, and `growth-psychology.md` (20 principles, honest
  use only, dark patterns banned). `templates/` has the budget check, UI lint
  and `/mocks` page to copy into a repo.
- `skills/team-lead/` + `hooks/team-router.mjs` — on each prompt the router
  sizes the task (S silent, M build then review, L brief or design doc and the
  owner's OK first), names the reviewers that fit, and adds a `Load:` list of
  skills (backend, UI, DB, debugging). Discussion (a `?`, plan, spec, rule,
  skill, CLAUDE.md) stays silent. The skill holds the build flow: brief and
  report formats, one builder per feature, stuck rule, fast checks, cleanup.
  Test: `node hooks/team-router.test.mjs`.
- `agents/` reviewers, read-only, Sonnet: `ux-reviewer` (top tasks, crowding,
  the 20 design laws, psychology rules), `ui-consistency`, `api-backend-reviewer`,
  `db-reviewer`, `architecture-critic`.
- `hooks/stop-gate.mjs` — opt-in per repo with `.claude/stop-gate.json`
  (optional `{"scripts": ["typecheck","lint","test"]}`). At Stop it runs those
  scripts in every package with changed files and blocks the stop while one
  fails; a second stop in a row is let through with a warning.
  Project page (every repo, no opt-in): at SessionStart it prints the `## Now`
  section (max 5 lines) of the repo's Obsidian page,
  `wiki/personal/projects/<repo>.md` under the Personal Project folder, else
  `wiki/work/projects/<repo>.md` (vault: `OBSIDIAN_VAULT`, default
  `C:\Users\arist\Documents\Obsidian Vault`). At Stop it blocks once per
  session when commits were made this session and the page is older than the
  newest. Page sections: Now, Done, Fast check, Decisions. Keys in
  `.claude/stop-gate.json`: `"page": "wiki/.../name.md"` to point elsewhere,
  `"progress": false` to skip. Silent with no vault or no page.
  Test: `node hooks/stop-gate.test.mjs`.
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
