---
name: reports-export-standard
description: Use when building or reviewing any report, data export, or printable document (CSV, XLSX, PDF) — checks bounded date ranges, full-dataset export, Excel number formatting, print artifacts, and column/format customization.
---

For any report or export feature, on any project:

- [ ] Report/export date range is bounded — either a required max range (e.g. 90 days) or a server-side cap that rejects/warns past it, so one request can't scan unbounded history and degrade the server for other users
- [ ] Export reflects the full filtered dataset, not just the currently-rendered page — a paginated 20-row view shouldn't silently cap the export at 20
- [ ] Report is self-describing — its own header states the scope (date range, filters applied), so it's still meaningful opened later out of context
- [ ] Column headers are human-readable labels, not raw field/DB names (`created_at` → "Date Created")
- [ ] Timestamps shown in consistent local time, not raw UTC
- [ ] Exported filename is specific (e.g. `visitor-log_2026-01-01_to_2026-01-31.csv`), not a generic `export.csv` that overwrites or confuses across downloads
- [ ] Totals/aggregates shown actually match the sum of the displayed rows — inconsistent rounding between rows and totals reads as a math error
- [ ] Numeric-looking identifiers (phone numbers, reference codes, long IDs) export as text, not native numbers — Excel/CSV auto-reformats long numbers (scientific notation, dropped leading zeros) unless that column is explicitly typed/escaped as text
- [ ] Printed/PDF reports never leak environment artifacts — no browser print header/footer (URL, date stamp), no localhost/dev URLs baked into the template
- [ ] Report layout is minimal and direct — no oversized decorative text, standard document font, reads like a plain printable document, not a web page
- [ ] Report supports customization before export — at minimum, which columns/fields to include; ideally also format choice (PDF/CSV/XLSX) and sort order
- [ ] Before calling an export done, open the actual file (CSV/XLSX/PDF) and check it's usable — numbers intact, no stray links, no clipped columns — not just "it ran without erroring"

**Why:** a report is data leaving the system in a form someone else will read or import elsewhere — formatting/scope mistakes here corrupt data (Excel reformatting IDs) or leak internal details (localhost links, raw field names) in a way that's easy to miss because the export "worked."

**How to apply:** check this list when building or reviewing any report screen, export button, or document-generation endpoint, on any project.
