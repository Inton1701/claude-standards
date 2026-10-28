---
name: frontend-architecture-standard
description: Use when building, restructuring, or reviewing a web or app front-end page, screen, feature folder, data fetching, client state, forms, or shared components — any framework — especially when data from the server is shown in more than one place.
---

# Frontend architecture standard

How front-end code is organized. Bugs and UX details stay in `frontend-engineering-standard`,
copy in `ui-copy-gate`, loading speed in `performance-optimization-standard`. Phone-specific
concerns in `mobile-app-architecture-standard`.

## Required

**Structure**
- [ ] Folders by feature (`orders/`, `checkout/`, `billing/`), each with a public `index`; features don't import each other's internals; shared UI in one shared folder
- [ ] Logic separate from view: data, state and rules in hooks/services/view models; components render. A screen component is short and reads as layout
- [ ] Every screen uses the shared design system components and page shell — no one-off copies of buttons, inputs, modals, tables
- [ ] Composition over configuration: children, slots, compound components — not a component with a dozen boolean props

**State — pick the right home**

| State | Home |
|---|---|
| Server data (lists, records, counts) | A server-state cache library (e.g. TanStack Query, SWR, RTK Query, Apollo) — keyed queries, invalidated after mutations |
| What makes a view shareable (filters, search, sort, page, tab, selected id) | The URL |
| Form input | A form library or local state, validated with the shared schema |
| UI-only (open/closed, hover) | Local component state |
| Truly app-wide client state (theme, signed-in user) | A small store |

- [ ] Server data never copied into local or global state; never kept in sync by hand-made events or refetch signals — invalidate the query instead
- [ ] Derived values (counts, filtered lists, "is valid") computed from the source, not stored
- [ ] One status per request or screen (`idle | loading | empty | error | success`), not separate `loading`/`error`/`data` flags. Multi-step flows (upload, checkout, sync, wizard) use an explicit state machine

**Data**
- [ ] Components never call `fetch` directly. One API client layer, types generated from the API spec; responses mapped to view models there
- [ ] Forms use the same validation schema as the backend (generated or shared)
- [ ] Optimistic updates only when safe (never payments): cancel in-flight queries, save the previous value, apply, roll back on error, invalidate on settle. Single-place display → render the pending value, no cache surgery
- [ ] Version conflicts (409/412) shown to the user with their input kept, plus the latest server version

**Reliability and quality**
- [ ] Error boundary per route and per independent section; a crash shows a fallback with a retry, not a blank app
- [ ] Accessibility in the shared components: semantic elements, labels, keyboard paths, visible focus not hidden by sticky bars, targets ≥ 24×24 CSS px (WCAG 2.2 AA)
- [ ] Tests check behavior through what the user sees and does (Testing Library style), not internal state; components' states (loading, empty, error, long text) shown in a story/catalog; end-to-end only on critical paths

## When needed

| Pattern | Add when |
|---|---|
| Local-first / offline queue | Users work without signal (see mobile standard) |
| Virtualized lists | Lists render more than a few hundred rows |
| Micro-frontends | Separate teams ship separately — almost never |

## Rationalizations

| Excuse | Reality |
|---|---|
| "Nothing else shares the list, plain state is enough" | The badge, the header and the next page will. Server data goes in the query cache from the start |
| "A small changed-signal keeps them in sync" | Hand-made sync is the stale-data bug class. Invalidate the query |
| "Filters in state is simpler" | Refresh or a shared link loses them. Put them in the URL |
| "Just one page, no feature folder" | The first page is the template for the rest |

## Red flags

- `useState`/store holding a list that came from the server
- `fetch(` inside a component
- Three or more `useState` flags for one request
- A page component over ~150 lines mixing data, state and layout
- Filters or tabs that reset on refresh
- Hand-written types for API responses
