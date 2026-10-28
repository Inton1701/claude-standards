---
name: scalable-architecture-default
description: Use when proposing or choosing a backend architecture — checks whether a monolith or modular boundaries actually fits this project's scale and maintainability need, instead of defaulting to either by habit.
---

Don't always reach for monolith by habit. Default to modular boundaries (clear module/service interfaces) even inside one deployable, so pieces can split out later without a rewrite. Monolith isn't banned — for small scope, single team, early-stage work, a modular monolith is the right lazy choice (no microservices for speculative scale).

**Why:** defaulting to monolith thinking out of habit is as wrong as overcorrecting into always-microservices. The decision should follow the project's actual scale/maintainability need, not habit in either direction.

**How to apply:** before proposing backend architecture, check: does this need independent scaling or separate ownership later? Yes → modular boundaries now, even in one deployable. Genuinely small/short-lived → monolith fine, state why briefly. Never silently default either direction. Layer and pattern rules inside the chosen shape: `backend-architecture-standard`.

**Record the decision (ADR):** every significant architecture decision — shape, database, a major library or vendor, a sync or auth model, a pattern that departs from the standards — gets one short file in `docs/adr/NNNN-title.md`: **Context** (the forces), **Decision**, **Options considered** (and why not), **Consequences** (what gets easier, harder, what to watch). Status: proposed / accepted / superseded by NNNN. Never edit an accepted ADR's decision; supersede it with a new one. Read existing ADRs before proposing a change to something they cover.
