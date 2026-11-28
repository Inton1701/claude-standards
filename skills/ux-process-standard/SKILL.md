---
name: ux-process-standard
description: Use before building a new screen, page, flow, or feature with more than one control, when redesigning one, when a screen feels crowded or hard to learn, or when work touches onboarding, pricing, upgrades, retention, notifications, streaks, referrals, or gamification.
---

# UX process standard

How it looks is `visual-design-standard`; behaviour and placement are `frontend-engineering-standard`.
This skill is the order of work that keeps new screens learnable, plus the honest-psychology rules.

## Order of work (new screen or feature with more than one control)
1. **Brief** from `brief-template.md` (this folder) in `docs/ux/<feature>.md`: users, top 3 tasks,
   shown vs hidden, first run, screen budget.
2. **Familiar reference.** Name 1-2 well-known products whose screen does the same job and what you copy.
   New users should recognise the layout, not learn it.
3. **Wireframe** at `/mocks/<feature>/wireframe`: grey boxes and real labels, no accent colour.
4. **3 variants** at `/mocks/<feature>/a|b|c` with the real UI kit and fake data. Each changes something that
   matters (layout, where actions live, how much is shown) and exports a one-line `note`.
5. **Owner picks or combines**, recorded in the brief's table (part, from which variant, what is missing in all).
   Stop for this OK before building the real screen.
6. **Build**, screenshot at 375 and 1280, then review with `standards-kit:ux-reviewer` and `standards-kit:ui-consistency`.

No `/mocks` route yet: copy `templates/Mocks.tsx` (React + Vite; it lists `src/mocks/<feature>/<name>.tsx`
and renders one full-size) and route `/mocks*` to it in the entry file. Other stacks: same idea, one
file per mock, one index page.

## Screen budget and colour
- Defaults: 6 controls at 375 px, 10 at 1280 px, one primary button per screen, tap targets 40 px.
  A choice group (radios, segmented buttons) counts as one control.
- Over budget: group or hide first (sections with summaries, "more", detail screen). Raising a budget needs
  the owner's explicit OK for that number; a written reason alone is not enough.
- **60:30:10:** 60% base (`bg`), 30% structure (surfaces, borders, text), 10% one accent (`primary`) for the
  main action, current item and focus. Never a second accent to make something "pop".
- Enforce with `templates/ui-budget.mjs` (Playwright; reads `ui-budget.json`; fails on controls over budget,
  two primaries, sideways scroll, small tap targets, accent over 15% of the page, layout shift over 0.1) and `templates/ui-lint.mjs`
  (raw elements, colour literals, palette colours, arbitrary values, icon imports outside the kit).
  Adapt the kit path and icon library at the top of each, then wire them as `npm run budget` and into lint.

## UI anti-patterns (never)
Placeholder as the label · disabled submit with no reason shown · icon-only button without a label ·
infinite scroll where users need to find things again · modal on a modal · carousel for important content ·
"Are you sure?" without naming the action · toast for an error the user must act on (show it inline).

## Psychology: honest use only
Onboarding, pricing, upgrades, retention, notifications, streaks, referrals, gamification: read
`growth-psychology.md` (this folder). Each principle is allowed only when the claim behind it is true and
checkable; the banned column and the "always banned" list are dark patterns and never ship.

## Red flags
- Building the real screen before the owner picked from the variants
- Variants that differ only in colour
- Raising the screen budget to fit the design
- A countdown, "only N left" or "N people viewing" with no real data behind it
- Cancel or delete harder to find than sign-up
