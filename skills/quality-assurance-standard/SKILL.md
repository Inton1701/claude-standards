---
name: quality-assurance-standard
description: Use when fixing a bug or writing/reviewing tests — checks that the fix ships with a regression test, flaky tests get fixed same day, and test coverage follows the pyramid shape.
---

Testing/debugging *process* (TDD order, scientific-method debugging) is governed separately by dedicated debugging/TDD skills when installed. This skill is the quality bar their output must meet, on any project:

- [ ] Every bug fix ships with a regression test reproducing the original failure — a fix without one is a guess, not verified
- [ ] Reproduce before fixing — never patch blind off the reported symptom alone
- [ ] Fix at the shared/root function, check every caller, not just the one the ticket named
- [ ] Flaky tests fixed or deleted same day — never left as "rerun until green"
- [ ] Integration/E2E tests hit a real DB/API boundary for critical paths — mocks substitute only at the unit level, never at that boundary
- [ ] Coverage follows the pyramid: many unit tests on logic, fewer integration, minimal E2E on critical paths only — not inverted

**Why:** separates the acceptance bar from the process — a debugging/TDD skill enforces HOW to debug/test, this covers WHAT counts as done, so neither duplicates the other.

**How to apply:** check when reviewing or writing any bug fix or test suite, on any project. If a debugging/TDD skill is already active this session, treat this list as its exit criteria, not a replacement step.
