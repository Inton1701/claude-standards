# DESIGN.md

Copy to the repo root as `DESIGN.md` and fill in. Claude reads this before any UI work
(`standards-kit:visual-design-standard`). Keep it under one page; replace every `<...>`.

## Product feel
<Two lines. Who uses it, where, how often. e.g. "Teachers on school laptops and cheap Android phones,
several times a day. Calm, fast, dense enough to see a whole class at once.">

## References
- <screenshot path or URL> — <what to copy from it: density, table style, nav>
- <screenshot path or URL> — <...>

## Tokens
Source of truth: <path to tailwind config / theme file / CSS variables>

| Token | Value |
|---|---|
| Font | <family>, fallback <...> |
| Type scale | <12 / 14 / 16 / 20 / 24 / 32> |
| Weights | <400, 500, 600> |
| Spacing scale | <4 / 8 / 12 / 16 / 24 / 32 / 48> |
| Radius | <control 6, card 8, dialog 12> |
| Shadow | <none on cards; menus/dialogs only> |
| Primary / neutral / danger | <token names> |

## Layout
- Nav: <sidebar / top bar / bottom tabs on mobile>
- Max content width: <...>
- Default list view: <table / list>; cards only for <...>

## Banned here
- Gradients, glassmorphism, emoji in headings or buttons
- <project-specific: e.g. "no illustrations", "no carousels">

## Done means
Screenshot at 375 and 1280 px, light + dark, matching the references above.
