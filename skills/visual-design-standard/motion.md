# Motion

Motion explains what happened (this came from there, that failed, this is pressed). It never decorates
and never delays content. Web values first; React Native (Reanimated / Gesture Handler) in brackets.

## Defaults
- Duration 150-250 ms for UI changes; up to 300 ms for things that travel far (sheets, page slides).
- Enter: ease-out. Exit: ease-in, and faster than the enter (about 2/3 of it).
- Animate only `transform` and `opacity` (plus `height` for expand/collapse). Never `left`, `top`,
  `width` or `margin`; never `transition-all`. The UI lint flags these.
- `prefers-reduced-motion: reduce` (RN: `useReducedMotion`): drop movement and scale, keep a short
  opacity change so state changes are still visible.

## The 10 rules
| # | Rule | Do | Values |
|---|---|---|---|
| 1 | Scale from 0.97 | Popovers, menus, dialogs and toasts enter from `scale(0.97)` + `opacity: 0`, never from `scale(0)` | 0.95-0.97, 150-200 ms ease-out, `transform-origin` at the trigger |
| 2 | Press feedback | Every pressable shrinks while pressed so the tap feels received | `:active { transform: scale(0.97) }`, 100 ms; RN `Pressable` + `withTiming(0.97)` |
| 3 | Shake on error | A failed submit shakes the field or form once, next to the inline error message (never shake alone) | ±4-6 px horizontal, 3-4 swings, ~300 ms; no shake under reduced motion |
| 4 | Directional slides | Motion shows where things live: forward slides in from the right, back from the left; drawers and sheets come from their own edge; toasts from where they stack | 200-300 ms ease-out; mirror for RTL |
| 5 | Smooth height: auto | Expand/collapse animates to the content's real height, no fixed max-height guess | `interpolate-size: allow-keywords` + `transition: height`, or `grid-template-rows: 0fr` → `1fr`; RN `Layout` transitions |
| 6 | Transform, not left | Move with `translate`, grow with `scale`, so it runs on the compositor at 60 fps | `transform`/`opacity` only (see Defaults) |
| 7 | Instant theme switch | Switching light/dark changes at once; colours never fade across the whole page | Add a class that sets `transition: none !important` for one frame while the theme flips |
| 8 | Tooltip skip delay | First tooltip waits; moving to the next one shows it at once | Open delay ~500 ms; skip delay window ~300 ms after one closes |
| 9 | Velocity springs | Things released by a gesture keep the finger's speed and settle with a spring, not a fixed duration | Spring with the release velocity (Motion `velocity`, Reanimated `withSpring(..., { velocity })`); stiffness ~300-400, damping ~30 |
| 10 | Rubber banding | Dragging past an edge resists (moves less than the finger) and springs back on release | Overscroll offset = distance × 0.2-0.3 (or a log curve); spring back on release |

## Never
- Animation on page load that delays content or blocks the first interaction
- Bounce or elastic easing on everyday UI (only rubber banding at real edges)
- Looping or pulsing elements that aren't live status
- Motion as the only signal (an error shake without a message, a colour flash without text)
