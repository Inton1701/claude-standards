---
name: frontend-engineering-standard
description: Use when building or editing an interactive component, form, upload flow, or overlay (modal/dropdown/tooltip) — checks state-sync bugs (stale data, race conditions, concurrent edits), missing feedback (toasts, confirms, retry), form completeness (autofocus, enter-submit, unsaved-changes warning), design security (DOM-hidden secrets, XSS, client-only auth), file-upload validation, element positioning/z-index issues, button/element placement that follows familiar app conventions, and strict use of the project's UI color palette.
---

Engineering-level frontend bugs, separate from copy/visual rules (`ui-copy-gate`) and general style consistency. How the code is organized (feature folders, where state lives, API client, error boundaries) is in `frontend-architecture-standard`.

**State/async**
- [ ] After create/update/delete succeeds, every view showing that data refetches (invalidate the server-state cache) or updates optimistically — never left stale
- [ ] A slow request that resolves after the user navigated away or changed input is discarded, not applied (abort or request-id guard against race conditions)
- [ ] If a record changed since it was loaded, warn before overwrite instead of silently last-write-wins
- [ ] UI primitives (button/input/card) defined once and reused — never rebuilt slightly differently per page
- [ ] Form inputs are fully controlled (value+onChange from state) — never a mix that drifts out of sync
- [ ] Rapid-fire actions (search-as-you-type, double-click submit, resize handlers) are debounced/throttled
- [ ] No setState/update applied after a component unmounts mid-request

**Feedback**
- [ ] Success feedback (toast/snackbar) after save/delete/send — never silent success with no confirmation
- [ ] Destructive action has either a confirm step or an undo window ("Deleted. Undo") — never neither
- [ ] Bulk actions (select multiple rows, act together) require the same confirm step a single destructive action would
- [ ] Field-level errors show at the field that failed, with a specific actionable message ("Phone number must be 11 digits") — never only a generic banner ("Something went wrong")
- [ ] A disabled submit button shows why (tooltip/caption) — never just inert with no explanation
- [ ] A single failed request (500, timeout) offers a retry button on that action — doesn't force a full page reload to recover

**Forms**
- [ ] First field autofocuses on page/form load
- [ ] Enter key submits the form, not only a button click
- [ ] Unsaved-changes warning before navigating away from a dirty form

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
- [ ] Upload zone accepts drag-and-drop, not only click-to-browse

**Element positioning**
- [ ] Dropdowns/tooltips/modals render via a portal (or equivalent) so a parent's `overflow: hidden` or stacking context never clips or buries them
- [ ] z-index values follow one deliberate scale, not ad hoc increasing numbers per component
- [ ] Fixed/sticky elements checked against safe-area insets on notched phones, and checked that they don't permanently cover content below
- [ ] Layout checked against content-driven height changes (long names/numbers) — truncate/wrap deliberately, don't let overflow silently break it

**Button & element placement** — copy where well-known apps put things so users already know where to look
- [ ] One primary button per screen/dialog. Every other button is secondary or plain text. Never two filled buttons side by side.
- [ ] No crowded button rows: at most 2 buttons in a dialog footer or action group. Never 3+ choices as buttons ("Save / Don't save / Cancel"). Extra actions go under a ⋮ / "More" menu. When the user must pick 1 of 3+ options, show them as a list or radio choices with one Continue button.
- [ ] Dialog/modal footer: buttons right-aligned, primary on the far right, Cancel just left of it (Google Material, macOS, iOS, GitHub, Stripe). Same order in every dialog.
- [ ] Modal close: X top-right, plus Escape key and a click on the backdrop (unless the form has unsaved input).
- [ ] Destructive button (Delete/Remove) is red and labelled with the action ("Delete project", not "OK"). Focus starts on Cancel, not on the destructive button. Placed away from the primary button, never right next to Save.
- [ ] Page header: title on the left, page-level primary action ("New project", "Add member") on the top right (GitHub "New", Stripe, Notion). Account/avatar menu at the far top right (Google, GitHub).
- [ ] Page forms: Save/Submit at the bottom, aligned with the fields' left edge, Cancel beside it (Google Account, GitHub settings). Long forms keep a sticky footer bar so Save is always in view.
- [ ] Step-by-step flows (wizard): Back on the left, Next/Finish on the right, with step progress at the top (installers, Google Forms, checkout).
- [ ] Lists/tables: row actions at the right end of the row. One or two common ones as icons, the rest under a ⋮ menu (Gmail, Google Drive). Selecting rows shows a bulk action bar above the list (Gmail).
- [ ] Search box at the top of the list it filters, with filters/sort right beside it. Never in a separate panel.
- [ ] Mobile: main action within thumb reach. A full-width button at the bottom, or a floating + button bottom-right for "create" (Gmail, WhatsApp). Checkout/confirm uses a sticky bottom bar (Shopee, Grab). Back is top-left; sheet "Done" is top-right (iOS).
- [ ] Mobile main navigation: bottom tab bar with 3–5 items, icon plus label (Instagram, Spotify, YouTube). Never icon-only.
- [ ] Tap targets at least 44×44 px (Apple) / 48×48 dp (Android), with at least 8 px gap between them.
- [ ] Icon-only buttons only for universal icons (search, close, back, more ⋮, settings gear). Anything else gets a text label or at least a tooltip.
- [ ] Same action = same spot on every screen. If Save is bottom-right on one page, it is bottom-right everywhere.
- [ ] Desktop app (Tauri/Windows): follow the OS. Windows dialogs put OK/Save left of Cancel and macOS puts the primary on the right. Web apps use the web order above.

**Color palette** — strictly follow the project's UI palette
- [ ] Find the palette first (theme file, CSS variables, Tailwind config, design tokens, or the approved mock) before writing any color.
- [ ] Every color comes from a palette token/variable. No hardcoded hex/rgb values, no "close enough" shades, no new colors invented for one component.
- [ ] Buttons use the palette's roles: primary = brand/primary color, secondary = neutral, destructive = the palette's danger color. Same role = same color on every screen.
- [ ] Text, borders, backgrounds, and status colors (success/warning/error) also come from the palette, never ad hoc.
- [ ] Dark mode (if the app has one) uses the palette's dark values, checked on every changed screen.
- [ ] Need a color the palette doesn't have? Stop and ask. Never add one silently.

**Look of the screen** (type, spacing, layout, the generic AI look, screenshot before done): `visual-design-standard`.

**Why:** most frontend time loss is state-sync and layout-collision bugs, not copy/visual issues (those are already gated separately). Security/upload items close holes that are easy to miss because they look fine visually while being wrong underneath. Placement copies well-known apps so users find actions without being taught.

**How to apply:** check this list when building/editing any interactive component, form, upload flow, or overlay (modal/dropdown/tooltip), on any project.
