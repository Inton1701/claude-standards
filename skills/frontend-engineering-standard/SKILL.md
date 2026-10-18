---
name: frontend-engineering-standard
description: Use when building or editing an interactive component, form, upload flow, or overlay (modal/dropdown/tooltip) — checks state-sync bugs (stale data, race conditions), design security (DOM-hidden secrets, XSS, client-only auth), file-upload validation, and element positioning/z-index issues.
---

Engineering-level frontend bugs, separate from copy/visual rules (`ui-copy-gate`) and general style consistency.

**State/async**
- [ ] After create/update/delete succeeds, the list/view showing that data refetches or updates optimistically — never left stale
- [ ] A slow request that resolves after the user navigated away or changed input is discarded, not applied (abort or request-id guard against race conditions)
- [ ] UI primitives (button/input/card) defined once and reused — never rebuilt slightly differently per page
- [ ] Form inputs are fully controlled (value+onChange from state) — never a mix that drifts out of sync
- [ ] Rapid-fire actions (search-as-you-type, double-click submit, resize handlers) are debounced/throttled
- [ ] No setState/update applied after a component unmounts mid-request

**Design security**
- [ ] No sensitive data rendered to the DOM then hidden via CSS/JS — if it's in the DOM it's visible via inspect/view-source; gate it server-side instead
- [ ] No sensitive data stored unencrypted in localStorage/sessionStorage — prefer httpOnly cookies for tokens, not JS-readable storage
- [ ] No sensitive data in URL query params — ends up in browser history, server logs, referrer headers
- [ ] User-generated content rendered as text, never raw HTML (no `dangerouslySetInnerHTML`/`innerHTML` on untrusted input)
- [ ] Hiding a button/menu item is UX only, never the actual access control — the API enforces authorization independently
- [ ] Appropriate `autocomplete` hints set on password/sensitive fields

**File uploads**
- [ ] File type and size validated on both client (fast feedback) and server (the only check that counts) — client-side is never trusted alone
- [ ] Server checks actual file content (magic bytes), not just extension or client-reported MIME type
- [ ] Filename sanitized before storage — never use the raw client-supplied filename as a path (path traversal risk)
- [ ] Uploads stored with signed URLs/access control, never a publicly-writable or directly-served-from-webroot folder
- [ ] Max upload size enforced server-side; upload shows explicit progress/loading state
- [ ] Images resized/compressed before storage or on delivery, not served at raw upload size

**Element positioning**
- [ ] Dropdowns/tooltips/modals render via a portal (or equivalent) so a parent's `overflow: hidden` or stacking context never clips or buries them
- [ ] z-index values follow one deliberate scale, not ad hoc increasing numbers per component
- [ ] Fixed/sticky elements checked against safe-area insets on notched phones, and checked that they don't permanently cover content below
- [ ] Layout checked against content-driven height changes (long names/numbers) — truncate/wrap deliberately, don't let overflow silently break it

**Why:** most frontend time loss is state-sync and layout-collision bugs, not copy/visual issues (those are already gated separately). Security/upload items close holes that are easy to miss because they look fine visually while being wrong underneath.

**How to apply:** check this list when building/editing any interactive component, form, upload flow, or overlay (modal/dropdown/tooltip), on any project.
