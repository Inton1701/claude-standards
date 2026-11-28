---
name: visual-design-standard
description: Use when building or restyling any page, screen, component, landing page, dashboard, or mock — web, mobile, or desktop — and whenever UI output looks generic, templated, "AI-made", or off-brand (gradients, glassmorphism, emoji headings, three-card feature rows, everything rounded and shadowed).
---

# Visual design standard

UI behaviour, placement, and palette rules live in `frontend-engineering-standard`; labels and copy in
`ui-copy-gate`; the order of work for a new screen (brief, wireframe, variants, screen budget) in
`ux-process-standard`. This skill covers how it looks: type, spacing, layout, density, and the generic
"AI default" look.

## Required

**Start from the project's design, not from defaults**
- [ ] Read `DESIGN.md` at the repo root first. None → read the theme/tokens file and two existing
      screens, then ask for reference screenshots or an approved mock. Starting point for a new
      `DESIGN.md`: `design-template.md` in this folder.
- [ ] Match the existing screens before inventing anything. A new screen should look like it was
      always part of the app.

**Type**
- [ ] Fonts, sizes, and weights come from the type scale in `DESIGN.md`/tokens. At most 2 families
      and 3 weights on a screen.
- [ ] Hierarchy by size and weight, not by colour or decoration. One clear page title per screen.
- [ ] Body text 14–16 px web / platform default on mobile, line length ≤ 75 characters, line height
      1.4–1.6.

**Spacing and layout**
- [ ] Every margin, padding, and gap from the spacing scale (usually multiples of 4 or 8). No `13px`.
- [ ] Align to one grid; left edges of related items line up. Related things closer together than
      unrelated things.
- [ ] Layout follows the task: tables for comparing records, forms for entering, lists for
      scanning. Cards only when items are truly separate objects.

**Restraint**
- [ ] One primary action per view. Everything else secondary or tertiary.
- [ ] Colour 60:30:10: 60% base background, 30% structure (surfaces, borders, text), 10% one accent
      for the main action, current item and focus. Never a second accent to make something "pop".
- [ ] One radius and one shadow level per element type, from tokens. Flat by default; shadow only on
      things that float (menus, dialogs, toasts).
- [ ] Icons only where they speed up scanning (nav, actions, status). Never decorative icons beside
      every heading or label.
- [ ] Every visual element answers "what does this help the user do?" No answer → remove it.

**Motion** (full rules and values: `motion.md` in this folder)
- [ ] Animate only transform and opacity (height for expand/collapse); 150-250 ms, ease-out in, faster ease-in out.
- [ ] Pressables shrink to 0.97 when pressed; popovers and dialogs enter from 0.97, never from 0.
- [ ] Failed submit: one short shake next to an inline message. Slides follow direction (forward right, back left).
- [ ] Theme switch is instant; tooltips skip their delay after the first; gesture releases use springs
      with the finger's velocity and rubber-band at edges.
- [ ] `prefers-reduced-motion` respected: no movement, keep a short fade.

**Never (the AI default look)**
- [ ] Purple/indigo/blue gradients, gradient text, glassmorphism/backdrop blur on content
- [ ] Emoji in headings, buttons, or nav
- [ ] Centered hero with vague tagline + two buttons, on an app screen that isn't a landing page
- [ ] Three or four identical feature cards with icon + title + one sentence
- [ ] Everything `rounded-2xl shadow-lg`; nested cards inside cards
- [ ] Stat tiles with made-up numbers or "+12%" badges with no data behind them
- [ ] Filler copy: "seamless", "effortless", "unleash", "supercharge", "next-gen"
- [ ] Animations on page load that delay content

**Check it rendered**
- [ ] Before saying done: screenshot every changed screen (Playwright or the app) at 375 px and
      1280 px wide, light and dark if both exist. Compare against `DESIGN.md` references and the
      neighbouring screens. Fix what doesn't match, screenshot again.
- [ ] Contrast WCAG AA (4.5:1 text, 3:1 large text and UI controls); visible focus ring.

## Rationalizations

| Excuse | Reality |
|---|---|
| "No DESIGN.md, so I'll pick a nice modern style" | "Modern" = the generic AI look. Copy the existing screens or ask for references. |
| "A gradient makes it pop" | It makes it look generated. Hierarchy comes from type and space. |
| "Cards make it look organized" | Cards around everything add borders, not order. Use the layout the task needs. |
| "Icons make it friendlier" | Decorative icons slow scanning. Icons are for actions and status. |
| "I'll check it visually later" | Unrendered UI is unverified UI. Screenshot before done. |

## Red flags

- Writing a colour, size, or spacing value that isn't a token
- The screen would fit any product if you changed the logo
- You can't say which existing screen or reference this matches
- Done without a screenshot
