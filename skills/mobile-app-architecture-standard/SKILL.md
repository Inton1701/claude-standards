---
name: mobile-app-architecture-standard
description: Use when building or reviewing a phone app feature (React Native/Expo, native, Flutter) that stores data on the device, syncs with a server, works with bad or no signal, runs in the background, asks for device permissions, or must cope with old app builds still installed.
---

# Mobile app architecture standard

Phones lose signal, get killed, run old builds for months, and have limited battery and memory.
Structure, state and data rules from `frontend-architecture-standard` also apply; release rules
from `release-operations-standard`; store and signing rules from `production-reliability-standard`.

## Required

**Local data and sync**
- [ ] Data the user creates is saved on the device first, in a real local database (SQLite or equivalent) with transactions — not a key-value blob for structured or growing data
- [ ] Every record gets a client-generated ID at creation; uploads are idempotent by that ID
- [ ] An outbox table of pending changes; a sync worker sends them in order, in batches, and marks each one by the server's per-item answer
- [ ] Records editable on more than one device carry a `version`; a 409 conflict is kept and shown to the user (theirs vs server's), never silently overwritten or dropped
- [ ] Pull changes with `updatedSince`/cursor including deletions (tombstones), not full reloads
- [ ] Nothing is deleted locally until the server confirms it

**Network and retries**
- [ ] Sync triggered by: after a change, app start, app returning to the foreground, connectivity regained (network listener) — not a tight polling timer
- [ ] Retry only retryable failures (no signal, timeout, 408, 429 with `Retry-After`, 5xx) with backoff + jitter and a cap
- [ ] **401 is not retried**: refresh the token once; if that fails, stop syncing, keep the data, and ask the user to sign in again
- [ ] Other 4xx: mark the item failed with the server's error code, keep it, show it with a fix or retry action
- [ ] Every request has a timeout and sends the app build and platform in a header

**Old builds**
- [ ] The server can refuse builds below a minimum with 426; the app then stops the affected feature, keeps local data, and shows an update screen with a store link
- [ ] Client ignores unknown fields and enum values from build 1; behavior changes ride on server-sent flags, not on store review timing

**Background and lifecycle**
- [ ] Work that must finish after the user leaves (upload of finished work) uses the platform's background task API; it is short, resumable, and safe to be killed at any point
- [ ] App state survives being killed: in-progress work restored from the local DB on next start

**Device and permissions**
- [ ] Explain why before each OS permission prompt; handle "denied" and "denied forever" with a path to settings; feature degrades instead of crashing
- [ ] Battery and memory: no work while idle in the foreground without a reason, release camera and large images promptly, resize images before storing

**Quality**
- [ ] Crash and error reporting with release/build tags and source maps; personal data scrubbed
- [ ] Deep links validated like any input; only allowed routes
- [ ] Tests for the sync worker cover: offline then online, app killed mid-upload, 401, 409, 426, partial batch success

## Rationalizations

| Excuse | Reality |
|---|---|
| "AsyncStorage is enough for the queue" | No transactions, size limits, whole-blob rewrites. Use the local DB |
| "Retry 401 like other errors" | An expired session retries forever and drains battery. Ask to sign in |
| "A 30 s timer covers reconnects" | Wastes battery while offline and is slow when signal returns. Use a network listener |
| "Background upload later" | Users close the app right after finishing. Finished work must upload |

## Red flags

- Structured user data stored as one JSON string
- A sync loop with no per-item result handling
- Retrying every non-2xx
- A permission request with no explanation screen before it
- Local records deleted before the server confirms
