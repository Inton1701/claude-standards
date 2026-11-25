---
name: scalable-architecture-default
description: Use when proposing, planning, or reviewing a system design or backend architecture — monolith vs modules vs services, choosing a database, queue, cache, or vendor, writing an ADR, design doc, or implementation plan — checks that the shape follows real numbers instead of habit or speculative scale.
---

**Numbers first.** Before proposing anything, write down: users and peak concurrent users, requests/s at peak, data size now and in a year, latency need, team size, budget, where it runs. Unknown → ask, or state the assumption in one line. No numbers → no Kafka, Redis, microservices, sharding, or k8s; each needs a number that the simple option fails.

Don't always reach for monolith by habit. Default to modular boundaries (clear module/service interfaces) even inside one deployable, so pieces can split out later without a rewrite. Monolith isn't banned — for small scope, single team, early-stage work, a modular monolith is the right lazy choice (no microservices for speculative scale).

**Why:** defaulting to monolith thinking out of habit is as wrong as overcorrecting into always-microservices. The decision should follow the project's actual scale/maintainability need, not habit in either direction.

**How to apply:** before proposing backend architecture, check: does this need independent scaling or separate ownership later? Yes → modular boundaries now, even in one deployable. Genuinely small/short-lived → monolith fine, state why briefly. Never silently default either direction. Layer and pattern rules inside the chosen shape: `backend-architecture-standard`.

**Record the decision (ADR):** every significant architecture decision — shape, database, a major library or vendor, a sync or auth model, a pattern that departs from the standards — gets one short file in `docs/adr/NNNN-title.md`: **Context** (the forces), **Decision**, **Options considered** (and why not), **Consequences** (what gets easier, harder, what to watch). Status: proposed / accepted / superseded by NNNN. Never edit an accepted ADR's decision; supersede it with a new one. Read existing ADRs before proposing a change to something they cover. Add two sections the template above leaves implicit: **Failure modes** (what breaks first, how it's noticed, how it recovers) and **At 10×** (what changes if load grows tenfold, and what stays).

**Critic pass before building.** Hand the ADR or plan to a fresh reviewer (subagent or `Plan` agent) with: "Find what breaks: wrong numbers, single points of failure, data loss on crash or retry, tenant leaks, a simpler option that meets the numbers." Fix or answer every point in the ADR before code starts. Security-sensitive design → also run `standards-kit:red-team-auditor` on the plan.
