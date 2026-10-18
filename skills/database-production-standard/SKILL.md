---
name: database-production-standard
description: Use before writing or reviewing any database migration, schema change, or production query — checks DB-level constraints, indexing, reversible migrations, row-level access control, connection pooling, backups, and transactions.
---

For any production database work, on any project:

- [ ] Constraints enforced at the DB level (NOT NULL, FK, unique, check) — never rely on app-layer validation as the only guard
- [ ] Every foreign key and every frequent WHERE/JOIN column is indexed
- [ ] Migrations are additive/reversible — no destructive change (drop column, drop table, type change) ships without a tested rollback path first
- [ ] Row-level access control (RLS or equivalent) enforced at the DB layer, not filtered in app code only
- [ ] Connection pooling (session pooler) used, never raw per-request connections at scale
- [ ] Backups are automated and the restore path is actually tested, not assumed to work
- [ ] Multi-step writes that must succeed/fail together are wrapped in a transaction — no partial-write state
- [ ] Sensitive data is masked/excluded at the query layer, not just hidden in UI

**Why:** schema/data-layer mistakes are the hardest production class to undo — a bad migration or missing constraint can corrupt or leak data before anyone notices.

**How to apply:** check this list before writing or reviewing any migration, schema change, or query layer touching production data. Prototypes/local-only DBs can skip — say why if skipping something that looks production-facing.
