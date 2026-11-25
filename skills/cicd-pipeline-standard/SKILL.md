---
name: cicd-pipeline-standard
description: Use when setting up or reviewing a deploy pipeline or CI configuration — checks the minimum gate of lint/typecheck/test/build, dependency and secret scanning, staging before production, and a rollback path.
---

For any project with a production deploy, on any project:

- [ ] CI runs lint + typecheck + tests + production build on every push to main
- [ ] Dependency vulnerability scan (Dependabot/`npm audit` or equivalent) runs in CI, not ad hoc
- [ ] Secret scanning runs on every push — catches a committed key before it's treated as a historical fact
- [ ] Deploy step only fires on green CI — gate sits at deploy, not at commit/push (if the workflow commits straight to main, the commit itself still lands immediately; only the deploy waits)
- [ ] Staging deploy + smoke test happens before production deploy
- [ ] Previous deploy stays rollback-able (tagged build) before the next one ships
- [ ] API contract lint + breaking-change check, and architecture/import rules, run in CI when the repo has them (see `api-design-standard`, `backend-architecture-standard`)

**Environments** (The Twelve-Factor App)
- [ ] One build artifact promoted unchanged from staging to production — never rebuilt per environment
- [ ] All config (URLs, keys, flags, limits) from the environment, validated at startup; nothing environment-specific in code or the build
- [ ] Dev, staging and production run the same kinds and major versions of backing services (database, cache, queue)
- [ ] Processes stateless and disposable: start fast, shut down gracefully, no local disk state that must survive
- [ ] Logs to stdout as structured events; the platform collects them
- [ ] One-off admin tasks and migrations run as versioned scripts in the same release, not by hand

**Why:** this is the floor, not full maturity — SAST, container scanning, synthetic monitoring are real practices but overbuilt for a small project's current scale. Skip them by default; add a specific piece only when scale/team/incident actually calls for it, not preemptively. Exception: a system with live users needs runtime feature flags and staged rollout for risky changes — see `release-operations-standard`.

**How to apply:** check this list exists before treating any project's deploy setup as production-ready. Don't add the advanced tier unasked.
