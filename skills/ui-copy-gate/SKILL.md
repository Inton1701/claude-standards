---
name: ui-copy-gate
description: Use before writing or editing any form, input, label, list, table, or page in a UI — checks for placeholder text standing in for real values, unexplained jargon, pre-filled fake values, unbounded lists, crowded multi-concern pages, missing keyboard/focus accessibility, and missing input affordances (password show/hide toggle, clear buttons, copy buttons, native date/number types).
---

Before showing any form, field, list, page, or component, run this checklist. Fail any line → fix before output, not after.

**Copy/content**
- [ ] No placeholder text standing in for a real value (e.g. "e.g. John Doe", "Enter number here")
- [ ] No pre-filled/default value unless it's a real system value (today's date, logged-in user) — never a fake example
- [ ] No input description/helper text under a field unless the label alone is ambiguous
- [ ] Label is the shortest correct noun/phrase — no restating what the field obviously does
- [ ] No internal/dev jargon (API names, enum values, internal statuses) in user-facing copy — plain formal term instead
- [ ] Page/section has no more text than needed to act — if a sentence can be cut without losing meaning, cut it

**Lists/data**
- [ ] Any list/table that can grow past one screen has pagination or infinite-scroll, not an unbounded render
- [ ] Long list never forces horizontal scroll — check column count/width fits phone width
- [ ] Query/list has an explicit limit (page size) — never fetch-all by default
- [ ] Any user-entered field has validation at the boundary (type, length, required) before treated as trusted
- [ ] Any search/filter input filters as typed when list is local/small enough to do so instantly

**Page structure/flow**
- [ ] Page is compact — one page = one concern, not a bundle of unrelated sections
- [ ] A multi-step or multi-section task is split across separate pages/routes linked by buttons, never stacked top-to-bottom on one page
- [ ] Each page's content fits without requiring scroll to discover there's more below (if it doesn't fit, split it to another page, don't let it run long)
- [ ] Navigation between steps is an explicit button ("Next", "Continue", named action) — not a tab/accordion/collapse used to fake separation on one page

**Accessibility**
- [ ] Every interactive element reachable by keyboard alone, in a logical tab order
- [ ] Modals/dialogs trap focus while open and return focus to the trigger on close
- [ ] Focus state is visibly distinct — never `outline: none` with nothing replacing it
- [ ] Layout checked at tablet and landscape widths too, not just one phone-portrait breakpoint

**Input affordances**
- [ ] Password field has a show/hide toggle icon — never a bare masked field with no way to check what was typed
- [ ] Search input shows a clear ("×") button once it has text
- [ ] A field with a max length shows a live character counter as it approaches the limit
- [ ] A copyable value (reference code, API key, ID) has a copy-to-clipboard button, not just selectable text
- [ ] A long plain `<select>` (many options) is a searchable/filterable combobox instead
- [ ] Multi-value input (tags, recipient list) uses a chip/tag pattern, not a raw comma-separated string
- [ ] Date/time/phone-number inputs use the matching native input type or an explicit format mask, not a bare text field

**Why:** verbose scaffolding, unbounded lists, single crowded pages, unchecked a11y, and missing input affordances are easy defaults to drift into — this gate catches them mechanically instead of relying on remembering a preference.

**How to apply:** run as a literal checklist immediately before writing or editing any form, input, label, list, table, or multi-section page — not after. If a flagged item is being added deliberately (the user asked for it explicitly), say so, don't silently skip the gate.
