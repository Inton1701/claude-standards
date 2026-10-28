---
name: coding-habits-standard
description: Use when writing, editing, refactoring, or reviewing any code in any language — functions, modules, bug fixes, small feature additions to existing code, and especially when the code being touched is already messy.
---

# Coding habits standard

Habits that keep code easy to read and change. Language-neutral. Pairs with
`backend-architecture-standard` (structure) and `quality-assurance-standard` (tests).

## The habits

1. **Easy main path.** Guard clauses first, return early; main path at the left margin; nesting ≤ 2–3 levels; no `else` after `return`/`throw`; top-level function reads as named steps; one level of detail per function; name meaningful conditions (`isOverdue(invoice)`).
2. **Names by meaning.** The business's words, one word per concept across code, DB, API, UI (keep a glossary). No `data`, `info`, `obj`, `temp`, `t`, `d`, `handle()`, `process()`, `Manager`, `Utils`. Functions verb+noun and do what they say (`get…` never writes). Booleans `is/has/can`. Units in names (`timeoutMs`, `amountCents`). One verb per kind of action.
3. **External systems behind a boundary.** Business code never calls a framework, DB driver, SDK, file system, env vars, **clock, or random/ID generator** directly — they are passed in. Translate outside shapes and errors at the edge. Test: does it do I/O, change over time, or come from a vendor? Yes → boundary. Don't wrap the standard library or pure helpers.
4. **Invalid states hard to represent.** One status field (or tagged type), not flag piles. Explicit state machine for lifecycles. Parse raw input once into value types (`Email`, `Money`, `Score`). Separate ID types. No `-1`/`""` sentinels. DB constraints as the last guard. Untyped input (`any`, raw dicts) is parsed at the boundary, never passed inward.
5. **Decisions separate from actions.** Business rules are pure functions (data in, result out, no I/O, time passed in). The shell loads → decides → acts. A function either answers or does, not both. Decisions return meaningful results (`Extend`, `Reject(reason)`), not `{ ok: false }`.
6. **Useful errors.** Say what failed, which IDs, why, what next. Wrap with context, keep the cause. Never swallow (`console.log` + carry on is swallowing). Log once at the top. Expected errors typed; bugs fail loud. Mark retryable. IDs in, secrets and personal data out.
7. **Focused changes.** One purpose per change and commit. Refactor in its own commit before the feature. No drive-by renames, reformatting, rewrites. Unrelated issues go to a list. Root cause + all callers *is* in scope.
8. **One source of truth.** Search before writing. Each rule, shape, constant, error code, limit lives in one place. Duplicate *knowledge* is the enemy, not similar-looking code. Rule of three before extracting. Derived values computed, not stored.
9. **Security habits.** Never trust input (check at the boundary). Deny by default. Least privilege for every key, user, service. See `security-standard`.

## When the code you must touch is the mess

Don't stack a new feature on top of it, and don't rewrite the file.
1. **Tidy first, separate commit:** extract the decision into a pure function, inject clock/IDs, flatten nesting, rename the unclear names — only in the code the task touches, behavior unchanged, tests pass.
2. **Then the feature**, small, in its own commit.

"Keep the change small" means small *diff per commit*, not "leave the mess you have to work inside".

## Known gaps

A gap that affects **correctness, data, security, money, or running on more than one server** is fixed now or raised to the owner now — never shipped as a code comment. A `ponytail:` or `TODO` comment is only for a known performance/scale ceiling with an upgrade path, never for a bug or a broken behavior change.

## Rationalizations

| Excuse | Reality |
|---|---|
| "Keep the change small, so I kept the structure" | Small diff ≠ keep the mess. Tidy commit first, then the feature |
| "Freeze the global clock in the test" | Pass the clock in. Global fakes hide the dependency |
| "`{ ok: false }` is enough" | Caller can't tell why. Return a reason or throw a typed error |
| "Marked it with a ponytail comment" | Comment ≠ fix. Correctness gaps are fixed or raised |
| "Old clients will break, noted it" | Noting a break ships the break. Keep the old behavior or gate it |
| "Renamed a few things while I was here" | Separate commit, or not at all |

## Red flags

- Nesting deeper than 3, or a function you can't summarize in one sentence
- `any`/untyped input flowing past the boundary
- `now()`, `new Date()`, `random()`, `env` read inside a rule
- SQL or SDK call in the same function as a business rule
- An error path that only logs
- A comment describing a known bug
