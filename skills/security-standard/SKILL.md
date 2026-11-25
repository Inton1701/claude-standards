---
name: security-standard
description: Use when writing or reviewing any code that handles sign-in, permissions, personal data, file uploads, URLs supplied by users, secrets, admin features, payments, data import/export, or third-party calls — and before shipping any new endpoint or feature to production.
---

# Security standard

Based on OWASP Top 10:2025, OWASP API Security Top 10:2023, OWASP ASVS 5.0, NIST SP 800-63B-4,
and the privacy law that applies where the product runs (e.g. GDPR, CCPA, national data privacy acts). Language-neutral. AI features also follow
`ai-feature-standard`; cookies, CORS, HTTPS and secrets in client bundles stay in
`production-reliability-standard`.

## Required

**Access control** (Top 10 A01; API1, API3, API5)
- [ ] Every read and write checks that *this* caller may touch *this* record (owner, shared member, organization/tenant). Deny by default. Repositories always scope by tenant/owner; the check sits inside the query, not a separate earlier step
- [ ] Return 404, not 403, when admitting the record exists would leak
- [ ] Request DTO allow-lists editable fields — never bind a body to a model (`role`, `owner_id`, `class_id` can't slip in). Response DTO leaves out internal and sensitive fields
- [ ] Function-level: admin and internal endpoints separated, each checks role; nothing relies on the UI hiding a button
- [ ] Tests prove user A cannot read or change user B's records, for every new endpoint

**Input and injection** (A05; API7)
- [ ] Parameterized queries only; never SQL, shell, HTML, file paths or regex built from input strings
- [ ] Output escaped for its context (HTML, attribute, URL, CSV formula cells `= + - @`)
- [ ] Server-side fetch of a user-supplied URL: https only, host allow-list, re-checked on every redirect, private/link-local/metadata IPs blocked after DNS resolution, timeout, size cap, content-type check

**Files** (OWASP File Upload Cheat Sheet)
- [ ] Type from the file's bytes, not the name or header; size limit; random server name; private storage; served only after a permission check
- [ ] Images: strip metadata (EXIF location, device) before storing — required for photos of people. Use a proven image library (re-encoding is safest), not a hand-written parser; apply the orientation before stripping
- [ ] Archives and documents parsed with limits (zip bombs, huge pages)

**Authentication** (A07; API2; NIST 800-63B-4)
- [ ] Proven library or provider; no home-made crypto or token formats
- [ ] Passwords: Argon2id (≥ 19 MiB memory, t=2, p=1), else scrypt, bcrypt only for legacy. Min 15 characters when the password is the only factor (8 with MFA); no composition rules; no scheduled rotation; check against a breached-password list
- [ ] MFA for admin and staff accounts; login rate-limited with lockout/backoff; constant-time comparison for secrets and tokens
- [ ] Tokens and sessions expire, refresh, and can be revoked server-side; password change revokes other sessions

**Secrets and configuration** (A02)
- [ ] Secrets only in env or a secret manager; never in the repo, logs, URLs, error messages, or client bundles; secret scanning in CI; rotation plan per key
- [ ] Each key/user/service account has the minimum permissions; the app's DB user is not a superuser or owner
- [ ] Secure defaults: debug off, directory listing off, default accounts removed, security headers (CSP, HSTS, `nosniff`, `frame-ancestors`)

**Personal data** (A04; applicable privacy law)
- [ ] Collect only what the feature needs; mark personal fields in the schema
- [ ] Sensitive fields encrypted at rest where the impact of a leak is high; TLS everywhere
- [ ] Personal data masked in logs, analytics, error trackers, and AI prompts
- [ ] Retention period defined; export and delete paths exist for a person's data
- [ ] Children's or other sensitive-category data: stricter defaults — private by default, no public URLs, access logged

**Abuse and resource limits** (API4, API6)
- [ ] Rate limits per user and per costly action (import, export, AI, SMS, email, password reset); request size, page size, rows per import capped
- [ ] Limit counters live in a shared store (database, Redis) — a counter in process memory resets on restart and multiplies with every server
- [ ] Spending caps and alerts on metered vendors
- [ ] Sensitive business flows (redeem codes, sign-up, trials) protected against automation and replay

**Supply chain and integrity** (A03, A08)
- [ ] Lockfile committed; dependency audit and update bot in CI; no package added for what a few lines can do
- [ ] Webhooks and callbacks verify signatures; downloaded code or models are pinned and checksummed

**Logging and errors** (A09, A10)
- [ ] Audit log for sign-in, failed sign-in, permission changes, exports, deletes, admin actions: who, what, when, from where; append-only to the app
- [ ] Alerts on spikes in failed logins, 403/404 sweeps, rate-limit hits
- [ ] Exceptions never fail open: a failed check denies. No stack traces or internals to clients

**Before shipping a feature** — answer in the PR: who can call this? what if they're malicious? what data can leak? what can be abused for cost? Scans in CI: code scanning, dependency scan, secret scan. Run the `standards-kit:red-team-auditor` agent on the diff (and on the local/staging app, if one is running) before shipping auth, uploads, payments, admin, import/export, or AI features; fix every CRITICAL/HIGH first. External test before big launches.

## Rationalizations

| Excuse | Reality |
|---|---|
| "The UI only shows their own records" | Attackers call the API directly. Check every record server-side |
| "Strip photo metadata later, needs a library" | Location of a child's photo is a privacy leak. Required now |
| "Rate limits on import later" | Import is a costly action. Required now |
| "It's behind login, so it's safe" | Most API breaches are by logged-in users reading others' data |
| "Internal endpoint, no auth needed" | Internal endpoints need their own secret or network restriction |

## Red flags

- A query on a user-owned table without the owner/tenant in the `WHERE`
- `Object.assign(model, req.body)` or equivalent
- A URL from input passed to an HTTP client
- A password, token, or email in a log line or URL
- `catch` that lets the request continue after an auth or permission check fails
