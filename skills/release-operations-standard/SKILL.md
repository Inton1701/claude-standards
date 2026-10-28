---
name: release-operations-standard
description: Use when shipping a change to a live production system, changing behavior real users depend on (calculations, payments, sync, sign-in), planning a rollout or rollback, adding feature flags, or setting up monitoring, alerts, runbooks, or incident handling.
---

# Release and operations standard

Live users turn every release into a risk. Ship so a bad change can be noticed and switched off
fast, without a new build. Pairs with `cicd-pipeline-standard` (pipeline gates) and the team's own
production process (approval, staging first, backup first) — this skill adds the code and
monitoring side.

## Required for any behavior change in production

**Switch it off without a deploy**
- [ ] Risky changes ship behind a runtime feature flag read on each request/job (DB, config service, or flag service) — not an env var that needs a restart
- [ ] The flag can target: everyone, a percentage, an organization/tenant, specific users, a client build
- [ ] Off = the old path, which stays in the code and in the tests until the new one is proven
- [ ] Clients (phone/web) get flag values from the server, cached with a short TTL and a safe default when offline
- [ ] Each flag has an owner and a removal date; old flags are deleted once fully on

**Record what produced the data**
- [ ] Data produced by versioned logic (calculation engine, pricing, import parser) stores the version that produced it; old data is not silently re-computed

**Roll out in steps**
- [ ] Shadow or compare first when possible: run old and new side by side on real inputs, review every difference before anyone sees the new output
- [ ] Then internal/owner → small cohort (e.g. 5% or one organization) → wider → everyone, with a hold period at each step
- [ ] Mobile store releases staged (percentage rollout), with a server-side flag so the new client code can stay dormant

**Know when to roll back — before starting**
- [ ] Written stop criteria with numbers: error rate, latency, a business signal (e.g. "items sent to manual review > X%", "payment failures > Y%"), and support reports
- [ ] Dashboard for those signals filtered by flag state, so new vs old can be compared
- [ ] Rollback steps written and tried on staging: flag off (seconds), deploy previous version (minutes), DB restore (last resort, backup taken first)
- [ ] DB changes are expand → migrate → contract, so the previous app version still runs against the new schema

**Watch it**
- [ ] SLOs for the main user journeys (e.g. "99.5% of uploads succeed", "p95 < 1 s")
- [ ] Alerts on SLO burn rate, multiwindow (Google SRE Workbook, ch. 5): page on 14.4× over 1 h (5 min short window) and 6× over 6 h (30 min); ticket on 1× over 3 days (6 h). Alert on what users feel, not on CPU
- [ ] Manual checks of the stop criteria (a query run on a schedule by a named person) are acceptable only while the change reaches internal users or a small cohort; automated alerts must exist before the change widens past that
- [ ] Every alert links a runbook: what it means, how to check, how to switch off or roll back, who to tell
- [ ] After an incident: short blameless note — what happened, impact, timeline, cause, what changes so it can't recur

## Rationalizations

| Excuse | Reality |
|---|---|
| "Env var plus restart is a kill switch" | It's all-or-nothing and needs a restart. Use a runtime flag |
| "We tested on staging, roll out to all" | Staging doesn't have real users' data. Small cohort first |
| "We'll watch the logs" | Without numbers decided in advance, nobody knows when to stop |
| "Delete the old code, the new one is better" | Keep the old path until the new one is proven in production |

## Red flags

- A release plan with no stop criteria or no rollback step
- A flag that needs a restart or a new app build to change
- A new algorithm whose output isn't tagged with its version
- An alert without a runbook; monitoring only CPU/memory
