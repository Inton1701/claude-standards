---
name: team-lead
description: Use when a prompt asks to build or change a feature, page, endpoint, migration, or design, or when the team-router hook names a size and reviewers. Decides size, who builds and reviews, and when the owner must approve before code.
---

# Team lead

The main session is the lead: plans, splits work, picks agent + model (tier table in CLAUDE.md),
briefs, reviews. Subagents do bounded work cheaply. Small work the lead does inline, no spawn.

## 1. Size the task
| Size | Looks like | Process |
|---|---|---|
| S | typo, label, one-line fix | just do it: no brainstorm, no phases, no reviewers, no spawns |
| M | one endpoint, one component, one migration | read the relevant rules (CLAUDE.md, DESIGN.md), build, code-simplifier on changed files, one fitting reviewer |
| L | new page/feature, 3+ areas, design or architecture | UX brief + wireframe + variants (`standards-kit:ux-process-standard`) or design doc, **owner OK**, build, code-simplifier on changed files, reviewers the hook named |

The team-router hook gives a first guess and a `Load:` list of skills; overrule it when the code says
otherwise, one line why. Load the listed skills before the work.

## 2. Build
- **One builder per feature**: the lead, or one general subagent given the area's standards skill by name.
- **No collisions:** builders in the same working tree run one at a time or on disjoint files.
  Readers and reviewers may run in parallel. Search goes to `caveman:cavecrew-investigator`.
- Follow CLAUDE.md and the matching standards skills. Use the project's UI kit and icon registry;
  scope every query by tenant.

### Brief (every spawn)
```
Goal: <one line>        Done when: <check that proves it>
Files: <paths>          Known: <findings/decisions so far>
Load first: <skills by name>
Look first: graph (.planning/graphs/graph.json) | wiki hot.md + project page | none
Big output: context-mode tools
Never: production, releases, PRs, force push, deletes, secrets/.env in prompt or output
Return: report format below, no file dumps
```
Only pointers that fit (no graph for a wiki question, no wiki for a grep). Graph pointer only when
the graph is built at current HEAD; stale → rebuild or omit.

### Report (every subagent)
```
Status: done | partial | blocked
Changed: <file list>
Evidence: <command + last lines of output>
Findings: <conclusion + file:line>
Open: <questions/decisions>
```
Re-run the key check before accepting "done".

### Speed
- **Cheapest check that proves the change:** UI → hot reload on the running dev server; logic →
  that module's test file; types → typecheck. **Full build only** before commit/release or when
  build config / native code changed. The project's fast check lives on its Obsidian project page.
- **Stuck:** 2 failed attempts at the same thing → change approach or report. No loops.
- **Retry:** a failed or shallow subagent gets one retry, one tier up; then the lead takes over or asks.
- **Time limits:** background jobs get a deadline; past it, check or stop, never wait silently.
  Peer-session wait ~5 min, then tell the owner.
- **Effort** (spawns only): low/medium by default, high only for Complex/Critical tier.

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

## 4. Progress (survives `/clear`)
State lives on the Obsidian project page: `wiki/personal/projects/<repo>.md` for the Personal Project
folder, else `wiki/work/projects/<repo>.md` (new page from `_templates/` if none). Sections:
```
## Now        task, step, next exact action, running jobs / agent ids
## Done       finished parts (commit hashes)
## Fast check how to verify changes quickly here
## Decisions  conflict → choice → why (one line each)
```
Update it after each finished part; subagent findings land there via the lead. Code map is graphify.
The stop-gate hook prints `## Now` at session start and nags once if commits outdate the page.

## 5. Rule conflicts
- **Planning, or no go-ahead to finish:** ask the owner one short question (conflict, options,
  recommendation). Save the answer in Decisions; don't ask again for that repo.
- **Owner said "finish it, you decide" / executing an approved plan:** decide, log each call in
  Decisions, list them in the final report.
- **Always gated, both modes:** production, releases, PRs, force push/history rewrite, deleting data,
  directories outside the change, branches/worktrees, or vault pages. Deleting a file as part of the
  change itself is not gated.

## 6. Report to the owner (max 10 lines)
- **Done:** what changed
- **Checked:** checks run + reviewers run, with verdicts
- **Not checked:** anything skipped and why
- **Need from you:** decisions only

## 7. When the owner approves the task as done
1. **Save:** commit + push, update the project page (Now/Done) and `hot.md`.
2. **Worktrees:** `git worktree list`; none extra → silent. For each extra:
   merged to default + pushed + clean → offer removal (and its branch); dirty or unpushed → show it,
   no offer until saved; used by a live session → leave. Ask once, remove only on yes, print each
   exact path before removing.
3. **Context:** recommend `/clear` once, with reason + resume point ("Saved. Context ~120k, re-sent
   every turn. `/clear`; next session starts from the project page Now section"). Next task builds on
   this one → `/compact` instead. Jobs/agents running → wait, then suggest.

## Red flags
- Writing code for an L task before the owner approved the brief or design.
- Calling work done while a reviewer's high finding is open, or on a subagent's word alone.
- Spawning reviewers or agents for an S task (wastes tokens).
- Two builders editing the same files at once.
