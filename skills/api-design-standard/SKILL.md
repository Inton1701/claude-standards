---
name: api-design-standard
description: Use when adding, changing, or reviewing any API endpoint or contract — REST routes, OpenAPI specs, GraphQL schemas, gRPC protos, WebSocket/SSE messages, webhooks, or queue message formats — including a single new endpoint added straight in code.
---

# API design standard

An API is a promise to every client, including old phone builds that stay installed for months.
Language- and framework-neutral. For other styles (GraphQL, gRPC, WebSocket/SSE, webhooks,
queues, MQTT, SOAP) see `styles.md` in this folder.

## Spec first — even for one endpoint

The contract (OpenAPI / SDL / proto / AsyncAPI) is written or updated **before or with** the code,
lives in the repo, is linted in CI (Spectral or similar), and a diff tool (oasdiff, buf breaking or
similar) fails the build on a breaking change. Request validation, response types, docs and client
types are generated from it. An endpoint added straight in code without the spec is the most common
way APIs drift.

## REST rules

1. **Resources, not actions.** Plural nouns; the method says what happens. Nest only for real ownership, ≤ 2 levels. Non-CRUD actions, in order: a state field (`PATCH status`) → an action resource (`POST /payments/9/refunds`) → a documented `POST /reports/5/regenerate` exception.
2. **Predictable URLs.** One template `/{version}/{collection}/{id}/{sub}`; lowercase kebab-case; same query names on every list: `limit`, `cursor`, `sort` (`-field` = desc), filters named as response fields, `q` for search. No file extensions, table names, or internal details.
3. **Methods by meaning (RFC 9110).** GET/HEAD safe; PUT/DELETE idempotent; POST not — needs `Idempotency-Key`. POST create → `201` + `Location`; long work → `202` + status URL. PATCH = partial (one documented format), guarded by `If-Match`/`ETag` or `version` → `412`/`409`. GET never changes data. No method tunnelling.
4. **Useful status codes.** Never `200` for a failure. 4xx = client must change; 5xx = server failed, retry may work. 401 vs 403; 404 instead of 403 when existence must not leak. 409 conflict, 412 precondition, 426 client too old, 429 and 503 always with `Retry-After`. Rate-limited endpoints send rate-limit headers.
5. **Consistent errors.** RFC 9457 Problem Details (`application/problem+json`) from **every** layer — including framework errors (unknown route, bad JSON, body too large), auth middleware, and the gateway. Body: `type`, `title`, `status`, stable `code`, `requestId`, `errors[]` (all field errors, one path style). One catalog of codes; a code is never renamed or reused; the spec lists the codes each endpoint can return. Vendor errors are translated in the adapter. No stack traces/SQL to clients.
6. **Right part of the request.** Path = identity; query = read options; body = data; headers = auth, idempotency, `If-Match`, request ID, client build. No secrets or personal data in URLs (they are logged everywhere). Signed URLs: short expiry, one object, one action.
7. **Treat change carefully.** Additive only within a version; clients ignore unknown fields and enum values from build 1. Breaking change → new major (`/v2`) run side by side. Expand → migrate → contract. Deprecate with `Deprecation` (RFC 9745) and `Sunset` (RFC 8594) headers, track usage per client and app build, remove only at zero usage or after sunset **and** a minimum-build gate (426). Support every client build still allowed to connect. Changelog.
8. **Consistent formats.** One field casing. Dates ISO 8601 UTC. Money = integer minor units + currency. IDs as strings. Enums lowercase strings. `[]` never `null` for empty lists. One null/absent rule. Same resource = same shape everywhere. One list envelope: `{ data, nextCursor, hasMore }`. Every resource has `id`, `createdAt`, `updatedAt`, and `version` if editable. Requests use the response field names. Responses mapped by DTO, never raw rows.

## Also required

- **Every list paginated** with a hard max `limit`; cursor for large or growing collections.
- **Auth:** every endpoint authenticated unless marked public in the spec; object-level permission checks per `security-standard`.
- **Rate limits** per user/key; stricter on costly actions.
- **Caching:** `ETag`/`Cache-Control` on cacheable GETs; `Cache-Control: no-store` on personal data.
- **Request ID** echoed in a response header and in every error.

## Rationalizations

| Excuse | Reality |
|---|---|
| "Just one endpoint, no spec needed" | One un-specced endpoint becomes the template. Spec first |
| "Return 200 with `{ error }`, simpler for the client" | Breaks retries, monitoring, caches. Use the status code |
| "One generic Error response is fine" | List the codes each endpoint can return, or clients can't handle them |
| "Rename the field, the app updates anyway" | Old builds stay for months. Add the new field, deprecate the old |
| "Lists are small" | They grow. Paginate with a max |

## Red flags

- A route added in code with no spec change in the same commit
- A verb in a path segment; filters as path segments
- `200` on a failure path; an error body without `code` or `requestId`
- A list endpoint without `limit`; a token or email in a query string
- A removed/renamed field or a new required request field inside an existing version
