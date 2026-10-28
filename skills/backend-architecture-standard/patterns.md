# Backend patterns — reference

Language-neutral. Pseudo-code only to show shape. Each entry: what, use when, skip when, rule, pitfalls.

## Foundation first

- **What:** before the first feature: module folders, layers, error types + central handler,
  boundary validation, config check, DB pool + transaction helper, structured logger with request
  id, health check, graceful shutdown, CI (lint, typecheck, tests), plus ONE reference module done
  fully right for others to copy.
- **Rule:** skeleton and conventions now; infrastructure (cache, queue, replicas) when a real need
  appears. Add import rules (lint / architecture test) so a service cannot import the web framework
  and a module cannot import another module's internals.
- **Pitfall:** "scaffold later" — later never comes and the first shortcut becomes the template.

## Layered architecture (controller → service → repository)

- **What:** transport parses/validates/maps; service holds rules; repository holds data access.
- **Rule:** dependencies point inward only. Service never sees HTTP request objects or DB driver types.
- **Pitfall:** "anemic" pass-through services are fine; business rules in controllers are not.

## Repository

- **What:** all reads/writes for one entity or aggregate behind one module, methods named by need.
  ```
  orderLines.upsertBatch(orderId, rows, tx)
  orderLines.listByOrder(orderId, cursor, limit)
  ```
- **Use when:** any persistent data. **Skip when:** throwaway script.
- **Rule:** no business rules inside; return domain types; accept a transaction handle.
- **Pitfalls:** generic `BaseRepository<T>` over an ORM (useless layer, hides ORM features);
  transactions opened inside each repository (partial writes) — the service owns the transaction.

## Unit of Work

- **What:** one transaction spanning several repository calls, opened and committed by the service.
- **Pitfall:** calling an outside vendor inside an open transaction — holds locks while waiting.
  Write to the outbox instead, commit, let the worker call the vendor.

## Adapter (ports and adapters)

- **What:** the project defines its own interface for an outside capability; each vendor is one
  adapter implementing it.
  ```
  interface PaymentProvider { createCheckout(order); refund(ref, amount); parseWebhook(raw) -> PaymentEvent }
  providers = { stripe: StripeProvider(cfg), paypal: PayPalProvider(cfg) }
  ```
- **Use when:** any outside vendor or service, even with one vendor (vendors change; tests need a fake).
- **Rule:** only the adapter imports the SDK; own types for money, status, events; DB stores
  `provider` + `provider_ref`.
- **Pitfall:** an interface that mirrors one vendor's API 1:1 — design it from the business need.

## Singleton → composition root

- **Verdict:** "one instance" is right for DB pool, config, logger, vendor clients. Classic
  `getInstance()` is wrong: hidden dependency, hard to fake, global mutable state.
- **Rule:** create once at startup in one place, pass into what needs it (dependency injection).
- **Pitfall:** in-memory state (cache, sessions, counters, locks) in a single instance breaks as
  soon as two processes run. Shared state goes to DB/Redis.

## Strategy

- **What:** interchangeable algorithms behind one shape, picked at runtime.
  ```
  shippingRules = { standard: shipStandard, express: shipExpress }
  cost = shippingRules[order.shippingMode](order)
  ```
- **Use when:** same branch-on-type in 2+ places, or 3+ cases and growing (shipping, export format,
  pricing, notification channel). **Skip when:** two cases that will not grow.
- **Rule:** a map/table of functions is enough unless a strategy carries its own state or
  dependencies; make the compiler/linter reject a missing case where the language allows.
- **Not Adapter:** adapter wraps someone else's API; strategy swaps your own rules.

## Observer / domain events

- **What:** a module announces a past-tense event (`payment.succeeded`); other modules subscribe.
- **Use when:** one action triggers reactions owned by other modules — removes direct calls.
- **Rule:** events that must not be lost → transactional outbox (write event row in the same
  transaction as the change; worker delivers with retries, dead-letter on repeated failure);
  handlers idempotent (at-least-once delivery). In-memory emitter only for losable work.
- **Pitfalls:** lost events on crash; in-memory events don't cross processes; too many events
  hide control flow — keep a list of events and their subscribers per module.

## Builder

- **Use when:** many optional parts, cross-field validation, immutable result, or the same steps
  producing different outputs (report as PDF / XLSX / HTML). Always for test data
  (`anOrder(status: paid)` with valid defaults).
- **Skip when:** a few required fields; the language already has named/default parameters; a
  library already provides a builder (query, document) — use it, never build SQL from strings.

## Decorator / middleware

- **What:** wrapper with the same interface adds behavior around the real object.
  ```
  provider = Logging(Retry(CircuitBreaker(Timeout(Stripe(cfg)))))
  ```
- **Use when:** cross-cutting concerns — logging, metrics, caching, retry, timeout, auth, rate limit.
- **Rule:** compose at the root; write the order there; wrappers stay technical.
- **Pitfalls:** cache before auth leaks data across users; retry on non-idempotent calls double
  charges; business rules hidden in wrappers; per-attempt vs total timeout confusion.

## Circuit breaker (+ timeout, retry, bulkhead, fallback)

- **States:** closed (count failures) → open (fail fast) → half-open (probe) → closed or open.
- **Use when:** any outside or cross-service call.
- **Rule:** timeout first (without it the breaker never trips on slow calls); retry with
  exponential backoff + jitter inside the breaker, idempotent calls only; count only timeouts,
  5xx, connection errors — not 4xx; per-dependency concurrency limit (bulkhead); honest fallback
  (cached value, "try later", queued job) — never fake success; alert when it opens. Use a proven
  library or service mesh, don't hand-roll.

## Optimistic locking

- **What:** `version` column; `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2`;
  0 rows → Conflict, client re-fetches and retries or shows the conflict.
- **Use when:** any record two actors (users, devices, co-owners, sync) can edit.
- **Pitfall:** "last write wins" by client timestamp — clocks drift, edits vanish silently.

## Idempotency key

- **What:** client sends a unique key per logical action; server stores key + result; a repeat
  returns the stored result without repeating the effect. Natural unique keys work too
  (`UNIQUE(order_id, line_no)`, provider event id).
- **Use when:** payments, sends, batch uploads, any retried request, webhook handlers.

## Queue-based load leveling

- **What:** request writes a job and returns; workers process at a steady rate.
- **Use when:** slow, bulk, or vendor-heavy work; spikes. Jobs idempotent; retries with backoff;
  dead-letter queue; visible job status for the user.

## Pagination

- Hard max page size on every list. Offset fine for small bounded tables; cursor (keyset on an
  indexed, unique, ordered column) for large or growing ones.

## Typed errors + central handler

- Services throw domain errors (NotFound, Validation, Conflict, Forbidden, RateLimited,
  ExternalService). One handler maps type → status + body `{ code, message, requestId }`.
  Unknown errors → 500 with request id, full detail only in logs.

## When-needed patterns

- **Factory:** runtime choice of implementation (provider by config, strategy by type).
- **Facade:** one simple entry over a messy subsystem or legacy module.
- **CQRS read model:** separate denormalized read tables/views when reports slow writes.
- **Saga:** multi-step action across services/providers; each step has a compensating action;
  orchestrated by a stored state machine, driven by the outbox/queue.
- **Cache-aside:** read → miss → load → store with TTL; invalidate on write; only after measuring.
- **Replicas / sharding:** only when one primary DB is measured as the bottleneck.
