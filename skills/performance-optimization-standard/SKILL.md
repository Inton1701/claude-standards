---
name: performance-optimization-standard
description: Use when building a page/route or a data-heavy endpoint, or when an app feels slow, laggy, janky or less smooth than a native iOS app — checks code splitting, image/font loading, caching, compression, N+1 queries, and perceived speed (instant feedback, no blank reloads, prefetch, no layout shift, fast endpoints, push instead of polling).
---

For any production-facing feature, on any project:

**Frontend**
- [ ] Routes/heavy components code-split (lazy import), not all bundled into the initial load
- [ ] Images lazy-loaded below the fold, served already resized/compressed for display size and in a modern format (webp/avif) — delivery-time, distinct from upload-time compression
- [ ] Fonts use `font-display: swap` or are preloaded, so text isn't blocked waiting on a font file
- [ ] No heavy dependency pulled in for what a few lines of native code would cover
- [ ] Static assets served with long cache + hashed filenames, cache-busting only on real change

**Backend**
- [ ] No N+1 queries — relations eager-loaded/batched, never fetched in a loop
- [ ] Read-heavy endpoints cache their response (ETag/Cache-Control or server-side cache), invalidated on write
- [ ] Responses compressed (gzip/brotli)
- [ ] Slow queries monitored/logged — pairs with the indexing already required for production databases

**Feels instant (perceived speed)** — the screen answers at once; the network catches up behind it.
Already required elsewhere: optimistic updates (`frontend-architecture-standard`), skeletons
(`production-reliability-standard`), idempotency and ETag (`api-design-standard`), motion
(`visual-design-standard` → `motion.md`).
- [ ] Every tap shows a response within 100 ms (press state, optimistic change, or progress), even
      when the server takes longer
- [ ] Refetching never blanks the screen: keep showing the previous data (stale-while-revalidate),
      update in place; cached data shows first on return visits
- [ ] Loading indicators only after ~300 ms, so fast loads don't flash a skeleton or spinner;
      once shown, keep it at least ~300 ms so it doesn't flicker
- [ ] Prefetch on intent: data for the next screen loads on hover/focus/press-in or when its link
      scrolls into view; route code preloaded the same way
- [ ] No layout shift (CLS < 0.1): images and media have width/height or aspect-ratio, late content
      gets reserved space, fonts don't reflow the page
- [ ] Typing never waits on the network: search debounced ~150-250 ms, stale requests cancelled
      (AbortController / query cancellation) so an old response never overwrites a newer one
- [ ] Back keeps the user's place: scroll position, filters and open tabs restored
- [ ] Page and screen transitions show where you went (View Transitions API on web, shared-element
      / native stack transitions on mobile), within the motion durations
- [ ] Touch: no tap delay (`touch-action: manipulation`), `overscroll-behavior` set on scroll areas,
      safe-area padding, correct keyboard type, focused field scrolled above the keyboard; mobile
      confirms important actions with a light haptic
- [ ] Main thread stays free: nothing blocks input for more than 50 ms (INP < 200 ms); heavy work in
      a worker or chunked
- [ ] Backend: interactive endpoints answer p95 < 200 ms; writes return the updated object so the
      client never refetches to show it; one request carries what a screen needs (no request waterfalls)
- [ ] Backend: work slower than ~1 s returns 202 and runs as a job; progress and live changes are
      pushed (SSE/websocket), not polled; uploads go straight to storage with progress shown
- [ ] Backend: one error shape (code + message + field) so the client can show the error inline
      next to what caused it

**Why:** a slow page reads as "broken" to a user even when functionally correct — load speed is part of the production quality bar, not a separate nice-to-have.

**How to apply:** check when building any page/route or data-heavy endpoint, on any project.
