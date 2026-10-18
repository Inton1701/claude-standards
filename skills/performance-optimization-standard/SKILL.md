---
name: performance-optimization-standard
description: Use when building a page/route or a data-heavy endpoint — checks code splitting, image/font loading strategy, static asset caching, response compression, and N+1 query avoidance.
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

**Why:** a slow page reads as "broken" to a user even when functionally correct — load speed is part of the production quality bar, not a separate nice-to-have.

**How to apply:** check when building any page/route or data-heavy endpoint, on any project.
