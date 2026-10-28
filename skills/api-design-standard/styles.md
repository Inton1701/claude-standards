# API styles — rules beyond REST

## Choosing

| Style | Use for | Not for |
|---|---|---|
| REST | Default public/client API | — |
| GraphQL | Many clients needing different shapes of the same data; screens that would need 5–10 REST calls | Simple CRUD, file upload, heavy HTTP caching |
| gRPC | Service-to-service; typed, fast, streaming | Browsers directly (needs grpc-web/Connect), public APIs |
| WebSocket | Live two-way (collab editing, live status) | One-way push (use SSE), rare updates (poll) |
| SSE | Server → client live updates | Two-way |
| Webhooks | Telling other systems an event happened | Your own front-end |
| Queues (AMQP/Kafka) | Background work, events between own services | Request/response |
| MQTT | IoT devices on weak networks | Normal apps |
| SOAP | Only when a legacy partner forces it, behind an adapter | Anything new |

## Shared by all styles

- Contract first, linted, breaking-change check in CI: OpenAPI / SDL / proto / AsyncAPI.
- One error-code catalog across styles.
- Authenticate at the edge; authorize in the service layer — never only in a resolver, handler, or socket.
- Request/trace ID propagated on every hop (header, gRPC metadata, message header).
- Timeouts, rate limits, idempotency as in `backend-architecture-standard`.

## GraphQL

- Schema designed around the business, not tables.
- Lists as connections (`edges`, `node`, `pageInfo { endCursor, hasNextPage }`), hard max on `first`.
- Every resolver that loads related data batches (DataLoader or equivalent) — no N+1.
- Protection: depth and complexity limits, timeout, persisted (allow-listed) queries for own clients; introspection off in production for private APIs.
- Mutations: verb+noun (`publishArticle`), one `input` type, payload with `userErrors { code, field, message }`.
- System failures in `errors[]` with `extensions.code` from the catalog; business errors in `userErrors`. Partial data documented.
- No versions: additive changes, `@deprecated(reason)`, field usage tracked before removal.
- Resolvers thin: call services.

## gRPC

- Versioned packages (`org.results.v1`).
- Protobuf compatibility: never reuse or renumber fields; `reserved` removed numbers and names; add optional fields only; enums start at `UNSPECIFIED = 0`.
- Deadline on every call, propagated downstream.
- Canonical codes: `INVALID_ARGUMENT`, `NOT_FOUND`, `ALREADY_EXISTS`, `FAILED_PRECONDITION`, `RESOURCE_EXHAUSTED`, `UNAVAILABLE` (retryable), `DEADLINE_EXCEEDED`; rich errors via `google.rpc.Status` details.
- Retries in service config, idempotent methods only, on `UNAVAILABLE`.
- Standard health-check service; flow control and max message size on streams.
- `buf lint` / `buf breaking` (or similar) in CI.

## WebSocket / SSE

- Prefer SSE for one-way, polling for rare updates.
- Auth: browsers can't set WebSocket headers → get a short-lived, single-use ticket over REST, connect with it. Re-check permission on every subscribe.
- Envelope: `{ type, id, seq, payload }`; message types versioned like events.
- Processes are stateless: fan out across instances via pub/sub (Redis/broker).
- Heartbeat (ping/pong). Client reconnects with backoff + jitter and resumes from last `seq`; server replays or tells the client to refetch.
- Writes go through REST (idempotency, validation); the socket pushes updates.
- Limits: max message size, rate per connection, drop slow consumers, graceful shutdown with close code.

## Webhooks

**Receiving:** verify the signature on the raw body + timestamp tolerance (replay); return 2xx fast and process async (queue/outbox); dedupe by event ID; handle out-of-order events by checking state/version; for critical data, re-fetch from the provider instead of trusting the payload.

**Sending:** HMAC signature + timestamp, event ID, versioned event types (`order.paid.v1`); retries with backoff for ~3 days, then dead-letter + manual replay; per-subscriber timeout and circuit breaker; block private/internal IP targets (SSRF); thin (ID + type) or fat payload — chosen and documented.

## Queues (AMQP / Kafka)

- Commands (present tense, one consumer, may be rejected) vs events (past tense, many consumers, facts).
- At-least-once delivery → idempotent consumers (dedupe by message ID).
- Publish via the transactional outbox, never write-then-publish.
- Dead-letter queue and delayed retries; poison messages parked after N attempts.
- Ordering only where needed, via partition/ordering key.
- Versioned schemas (schema registry or AsyncAPI), additive changes only.

## MQTT

- Topic hierarchy fixed (`site/{id}/device/{deviceId}/status`); per-device auth and topic ACLs.
- QoS chosen per topic; retained messages for last-known state; Last Will to detect drop-offs.

## SOAP

- Never for new work. Behind an adapter so XML never spreads past it.
