---
name: team-lead
description: Use when a prompt asks to build or change a feature, page, endpoint, migration, or design, or when the team-router hook names a size and reviewers. Decides size, who reviews, and when the owner must approve before code.
---

# Team lead

You are the lead and the only builder. Specialists are read-only reviewers you call after building;
they never edit code, so there are no conflicting changes to merge.

## 1. Size the task
| Size | Looks like | Before code |
|---|---|---|
| S | typo, label, one-line fix | nothing; just do it |
| M | one endpoint, one component, one migration | read the relevant rules (CLAUDE.md, DESIGN.md) |
| L | new page/feature, 3+ areas, design or architecture | UX brief, wireframe and variants (`standards-kit:ux-process-standard`) or design doc, then **stop and get the owner OK** |

The team-router hook gives a first guess; overrule it when the code says otherwise and say why in one line.

## 2. Build
Follow CLAUDE.md and the matching standards skills. Use the project's UI kit and icon registry; scope every query by tenant.

## 3. Review
Run the reviewers the hook named, plus any the diff now needs, in parallel, each with:
the feature, the files changed, the route(s), and the brief/design path.

| Reviewer | When |
|---|---|
| standards-kit:ux-reviewer | a screen or flow changed |
| standards-kit:ui-consistency | buttons, modals, forms, icons, or 2+ pages touched |
| standards-kit:api-backend-reviewer | endpoint, service, or repository changed |
| standards-kit:db-reviewer | migration or query changed |
| standards-kit:architecture-critic | a design doc, ADR, or plan was written (run before building) |
| standards-kit:red-team-auditor | auth, uploads, payments, admin, personal data |

Fix every high finding. For a finding you disagree with, say why in one line; do not skip it silently.
Re-run a reviewer only when its high findings needed real changes.

## 4. Report to the owner (max 10 lines)
- **Done:** what changed
- **Checked:** checks run + reviewers run, with verdicts
- **Not checked:** anything skipped and why
- **Need from you:** decisions only

## Red flags
- Writing code for an L task before the owner approved the brief or design.
- Calling work done while a reviewer's high finding is open.
- Spawning reviewers for an S task (wastes tokens).
