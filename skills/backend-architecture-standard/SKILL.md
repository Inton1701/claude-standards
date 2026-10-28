---
name: backend-architecture-standard
description: Use when writing, reviewing, or planning any backend code — endpoints, routes, services, data access, background jobs, webhooks, sync, or any integration with an outside vendor (payment, email, SMS, storage, AI) — and when starting a new backend or adding a feature module, on any language or framework.
---

# Backend architecture standard

The first module is the template. Every later feature, human- or AI-written, copies whatever
pattern already exists, so a shortcut in the foundation becomes the whole codebase. Rules here
are language-neutral; follow the project's language idiom for how, never skip what.

**"Lean" means fewer features, never missing layers.** Under "ship today", cut scope — not
structure, error handling, or reliability. The layers below cost minutes now and weeks later.

This standard overrides ponytail's "no interface with one implementation", "fewest files" and
"scaffold later" for backend foundation. Ponytail still governs feature logic inside the layers.

## 0. Pick the shape, say why

Before the first file: choose the architecture for this project's size (layered modular
monolith by default; clean/hexagonal when business rules are heavy; DDD only for a big domain)
and state the reason in one line. See `scalable-architecture-default`.

## 0b. Reuse the foundation that exists

Before writing shared pieces (errors, error handler, validation, DB/transaction helper, logger,
outbox, config, health), find the project's existing ones and use them. Missing → build it once
in the shared folder, never inside a feature. A checklist item you assume exists but cannot find:
say so to the owner, don't silently skip or silently rebuild.

## 1. Required in every backend (core)

**Structure**
- [ ] One folder per feature module; inside it, transport (route/controller) → service → repository
- [ ] Route/controller only: parse, validate, call service, map result to response. No SQL, no vendor calls, no business rules
- [ ] Service holds business rules; knows nothing about HTTP or the database driver
- [ ] Repository per entity/aggregate holds all data access; methods named for business needs (`listByCustomer`), no generic base repository, no rules inside; returns domain types, not raw rows
- [ ] Modules talk only through each other's public service interface — never import another module's repository or internals
- [ ] Request/response DTOs separate from domain types and DB rows; map at the edges
- [ ] Shared objects (DB pool, config, logger, vendor clients) created once in one composition root at startup and passed in. No global `getInstance()`, no hidden module-level state that business code reaches for
- [ ] Config read and validated at startup; app refuses to start on missing/invalid values

**Outside vendors (adapter)**
- [ ] Every outside vendor (payment, email, SMS, storage, AI, another service) sits behind an interface the project owns — even with one vendor. Only the adapter imports the vendor SDK
- [ ] No vendor types/IDs leak past the adapter; DB stores `provider` + `provider_ref`, not `stripe_id`
- [ ] Webhooks normalized to the project's own event shape inside the adapter

**Errors and validation**
- [ ] Every request validated against a schema at the boundary (body, params, query) before the service runs
- [ ] Typed error hierarchy (NotFound, Validation, Conflict, Forbidden, ExternalService…) thrown by services; one central error handler maps them to one response shape (`code`, `message`, `requestId`)
- [ ] No per-route ad-hoc error strings; no swallowed errors; unexpected errors logged with stack + request id, never leaked to the client

**Data and concurrency** (with `database-production-standard`)
- [ ] Multi-step writes in one transaction, started by the service, passed to every repository (unit of work)
- [ ] Records more than one actor can edit carry a `version` column; update with `WHERE version = $n`; mismatch → Conflict. Never settle concurrent edits by client clocks
- [ ] Every list endpoint paginated with a hard max page size (cursor for large/growing tables)
- [ ] Side-effecting actions idempotent (idempotency key or natural unique key)

**Reliability** (with `production-reliability-standard`)
- [ ] Every outside call: timeout, retry with exponential backoff + jitter (only if idempotent), circuit breaker, honest fallback (never fake success), separate connection/concurrency limit per dependency
- [ ] A follow-up change in another module's tables in the same DB: call that module's public service inside the same transaction — no outbox needed
- [ ] Work that must happen after a write but leaves the DB (email, vendor call, cross-service sync) is recorded in an outbox table in the same transaction and delivered by a worker with retries + dead-letter. In-memory events / fire-and-forget only for losable work (analytics, cache warm)
- [ ] Slow work (> ~1 s, bulk, vendor-heavy) goes to a background queue, not the request
- [ ] Health endpoint (liveness + readiness incl. DB); graceful shutdown drains in-flight requests and jobs

**Scalability**
- [ ] Stateless processes: no session, cache, counter, or lock in process memory that must agree across instances — use DB/Redis
- [ ] Rate limiting per user/key at the edge

**Cross-cutting**
- [ ] Logging, caching, retry, metrics, auth added as middleware/wrappers (decorators) composed at the root, never copy-pasted into service methods; wrapper order written down where composed
- [ ] Structured logs with request id on every line; basic metrics (rate, errors, latency) in production

**Tests** (with `quality-assurance-standard`)
- [ ] Unit tests on services with fake repositories/adapters; integration tests on repositories against a real DB; contract test per adapter
- [ ] Test data builders/factories with valid defaults for each main entity

## 2. Add only when the trigger appears

| Pattern | Add when | Not before |
|---|---|---|
| Strategy | Same branch-on-type in 2+ places, or 3+ cases and growing | Two cases that will not grow |
| Builder | Many optional parts, cross-field rules, immutable result, or several output formats | A few required fields |
| Factory | Choosing an implementation at runtime (provider, strategy) | One implementation, chosen once |
| Facade | Callers juggle a messy subsystem | Subsystem already simple |
| Cache-aside | Read-heavy, rarely changing, measured slow | No measurement |
| CQRS read model | Reports/dashboards slow down writes | Reads are cheap |
| Saga | One business action spans services/providers, needs compensating steps | Single DB transaction covers it |
| Replicas / sharding | One DB measured as the limit | Any time before that |

Details, pitfalls and examples per pattern: `patterns.md` in this folder.

## Rationalizations — and the answer

| Excuse | Reality |
|---|---|
| "Ship today, keep it lean" | Cut features, not layers. Route+service+repo is three small files, not over-engineering |
| "No layer for other providers; it can get its own route later" | Second provider then touches checkout, webhooks, history, DB. Adapter now = one new file later |
| "An outbox would fix that" (then skipped) | Naming the fix and skipping it is shipping a known data-loss bug. Build it, or stop and ask the owner |
| "Last write wins by timestamp is fine for now" | Client clocks drift; a co-owner's edit vanishes silently. Version column is one column |
| "Just return all rows, lists are small" | Lists grow; unbounded queries become outages. Paginate with a max |
| "Inline validation / try-catch is simpler" | Every route then differs. Schema at the boundary + central error handler |
| "ponytail says no interface with one implementation" | Not at vendor boundaries or foundation layers — this standard wins there |
| "Every pattern, to be safe" | Core list + triggers only. A pattern with no trigger met is over-engineering — the other way to fail |
| "It's a small project" | Say so explicitly and pick the lighter shape in step 0; never skip silently |

## Red flags — stop and restructure

- SQL, ORM calls, or vendor SDK imports inside a route/controller
- A vendor's name in a service, DB column, or domain type
- `console.log`/print as the only error handling, or `.catch(() => log)` on work that matters
- A list query without a limit
- Concurrent edits resolved by client timestamps
- `getInstance()` or a module-level mutable map/cache in business code
- Outside call with no timeout
- A known gap written as a comment ("add X if it bites") instead of built or raised with the owner

**Skipping a core item:** allowed only for throwaway prototypes/scripts — state which item and why in one line.
