---
name: enforce-standards
description: Use when asked to enforce the engineering standards in a repository, add architecture or lint rules, set up import/layer boundaries, API contract checks, or security scans, or when a repo's checks let standard violations through.
---

# Enforce the standards in a repo

Skills are advice; checks are enforcement. This turns the standards into checks that fail on **new**
breaks while existing ones are recorded in a list that only shrinks (a ratchet). Rule templates and
tool choices per language: `kit.md` in this folder.

## Steps

1. **Survey first, reuse what exists.** Find the repo's lint config, boundary/architecture checks,
   test guards, CI workflows, local gate scripts, git hooks, security scanners, and API contracts.
   Extend those; never add a second tool for a job one already does. Respect the team's rules on
   where checks run (CI on or off, local gate, how long a check may take).
2. **Map standards to checks.** For each standard pick the cheapest check that holds (see `kit.md`):
   lint rule → import/boundary rule → small repo test (guard) → external scanner.
3. **Write the rules, run them, read every hit.** Exclude real exceptions by path with a one-line
   reason (startup/composition root, logger, CLI scripts, adapters) — never by weakening the rule.
4. **Record today's breaks as the baseline** using the tool's own mechanism (ESLint bulk
   suppressions, a baseline file the check compares against). New breaks fail; fixed ones must be
   pruned so the list only shrinks.
5. **Prove each rule** with a throwaway file that breaks it, confirm the check fails with a clear
   message, delete the file.
6. **Wire it where checks already run** (the lint step, the local gate, CI). Don't add hooks that
   change other people's workflow without the owner's word.
7. **Document** in the repo's checks docs: what each rule checks, where the baseline lives, how to
   prune, and that the baseline is never grown by hand.
8. **Verify** with the checks for what changed (lint, typecheck, the check's own tests); commit and
   push per the repo's workflow; tell the owner what now fails and who is likely to hit it first
   (sessions or people with uncommitted work in files on the list).

## Rules for the rules

- Every rule names the standard it enforces and says how to fix it in its message.
- Baselines are generated, never edited by hand, and never grown to make a change pass.
- A check that can't run where the team runs checks (wrong OS, missing tool) is not enforcement —
  wrap it (container, pinned binary) or report it as not done.
- Start with rules that have zero or few current breaks (pure prevention), then the ratcheted ones.

## Red flags

- A new linter or scanner added next to one that already covers it
- `--suppress-all` (or equivalent) run after the first baseline to make a failing change pass
- An exclusion with no reason, or a rule turned to "warn" to get green
- A check only in a disabled CI workflow
