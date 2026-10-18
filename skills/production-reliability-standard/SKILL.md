---
name: production-reliability-standard
description: Use before writing or editing any production-facing page, button, endpoint, or mobile release build — checks loading/empty/error states, secrets never in the client bundle, session cookie flags, idempotency on side-effecting actions, and Play Store release requirements.
---

For any production-facing feature in any project, apply beyond `ui-copy-gate`:

**UX states**
- [ ] Every page that fetches data has a skeleton loading state, not blank/spinner-only, while it loads
- [ ] Every data view has an explicit empty state ("no records yet"), distinct from its loading and error states
- [ ] Every button/action that triggers a transaction (submit, delete, pay, send) shows a spinner/disabled state while in flight — never double-submittable
- [ ] One reusable error-screen component covers 404, 500/crash (with a copyable error reference, not just a blank page), session-expired, and offline — each a distinct screen, not a generic catch-all. Reference pattern: SOSchool's `ErrorScreen`/`PageBoundary` (apps/admin/src/ui/components.tsx)
- [ ] 403/Forbidden gets its own screen too if a logged-in user can legitimately lack access — don't silently fall through to sign-in

**Security**
- [ ] Every endpoint has rate limiting and input sanitization at the boundary — not just form-level validation
- [ ] Secrets (service_role keys, SMS/API tokens, etc.) never ship in the client bundle — confined to server/Edge Function env vars, verified against .gitignore
- [ ] Internal/cron/service-to-service endpoints require their own static secret header (e.g. `x-dispatch-secret` pattern), separate from the publishable anon key
- [ ] Session cookies/tokens set httpOnly, secure, sameSite; token expiry + refresh handled, not indefinite sessions
- [ ] User gets a warning before auto-logout (e.g. "signed out in 1 minute, stay signed in?") — not a silent kick to a session-ended screen
- [ ] Before a native camera/location/notification permission prompt fires, the UI explains why first — a cold OS prompt with no context gets reflexively denied
- [ ] CORS restricted to known origins — never `*` in production
- [ ] HTTPS enforced everywhere, no mixed content

**Reliability/observability/cost**
- [ ] Side-effecting or cost-incurring actions (SMS send, alert dispatch, payment) are idempotent server-side — a retried/duplicated request never repeats the effect
- [ ] External API calls (SMS, push, third-party) have an explicit timeout and retry/backoff policy — never hang or retry unboundedly
- [ ] Frontend and backend share a validated contract (schema, e.g. Zod/OpenAPI) for request/response shape
- [ ] Logs include a request ID or equivalent correlation id
- [ ] Before any schema change or data migration: confirm a tested backup/restore path exists first
- [ ] Metered external services (per-message SMS, usage-tiered APIs) have a cap or alert so a bug can't silently run up real cost
- [ ] Sensitive actions (export, delete, admin-level change) are logged with who/when — an audit trail, not just the action happening silently

**Mobile release** (apps shipping to Play Store)
- [ ] Signing keystore backed up somewhere durable — losing it means that app listing can never be updated again, ever
- [ ] Play Store Data Safety form kept accurate, privacy policy URL live

**Compliance** (flag for a decision, not a code fix)
- [ ] An actual data retention period and privacy policy page exist, distinct from any in-app anonymization

**Why:** any live production app with real users turns these gaps into outages, duplicate side effects, silent cost overrun, or an unrecoverable app listing, not just rough UX. Secret/endpoint/error-screen lines are confirmed against real working examples in SOSchool (dispatch-alert/index.ts `x-dispatch-secret` check; ErrorScreen/PageBoundary components), not hypothetical.

**How to apply:** check this list when building/editing any page, form, endpoint, or release build in a production deployment, on any project. Prototypes/local-only work can skip — say why if skipping something that looks production-facing. The compliance line is a status question to raise with the user, not something to silently implement.
