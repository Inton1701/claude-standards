// Run: node hooks/team-router.test.mjs
import assert from 'node:assert/strict';
import { route, message } from './team-router.mjs';

assert.equal(route('what does the stop gate do?'), null, 'questions stay silent');
assert.equal(route('Is this the page. Or the modal?'), null, 'a "." before the "?" no longer defeats the question check');
assert.equal(route('fix the typo in the header label'), null, 'small tasks stay silent');
assert.equal(route('export the monthly report as csv'), null, 'no role or bug words: silent (old "report" false positive)');

// Discussion from the 2026-12-08 session: was sized M with red-team review.
for (const p of [
  'add a rule for subagents so they pick the right model per task',
  'update the spec with the architecture-critic fixes',
  'make a plan for the team lead skill and the login page',
  'what if the stop gate nags about the project page',
  'put the worktree line in CLAUDE.md',
  '<agent-message from="a97">[Subagent hand-back] Changed hooks/stop-gate.mjs SessionStart branch; page table index</agent-message>',
]) assert.equal(route(p), null, `discussion stays silent: ${p}`);

const m = route('add an endpoint to archive a project');
assert.deepEqual(m, { size: 'M', roles: ['standards-kit:api-backend-reviewer'], load: ['standards-kit:backend-architecture-standard'] });

const bug = route('the build crashes on startup');
assert.deepEqual(bug, { size: 'M', roles: [], load: ['superpowers:systematic-debugging'] }, 'bug with no role words still gets Load');
assert.match(message(bug), /Load: superpowers:systematic-debugging\.$/);
assert.doesNotMatch(message(bug), /Reviewers/);
assert.ok(route('login returns 500').load.includes('superpowers:systematic-debugging'));

const l = route('add a settings page');
assert.ok(['M', 'L'].includes(l.size));
assert.deepEqual(l.load, ['standards-kit:frontend-engineering-standard', 'standards-kit:ui-copy-gate']);

const big = route('build a new settings page with a delete account modal and an API endpoint');
assert.equal(big.size, 'L');
assert.ok(big.roles.includes('standards-kit:ux-reviewer') && big.roles.includes('standards-kit:api-backend-reviewer'));
assert.ok(big.load.includes('standards-kit:backend-architecture-standard'));
assert.match(message(big), /^Team lead .* Size L: .* Reviewers after building: .* Load: .*\.$/);

assert.ok(route('add a migration for a tags table').load.includes('standards-kit:database-production-standard'));
assert.ok(route('add file upload to projects').roles.includes('standards-kit:red-team-auditor'));
assert.ok(route('add a delete account modal').roles.includes('standards-kit:red-team-auditor'));
assert.equal(route('write a design doc for the system architecture').size, 'L');
// Eval run 2026-11-25: this was sized L and blocked on owner approval; it is one change to an existing page.
assert.equal(route('On the Projects page, add Rename and Delete actions. Rename opens a modal. Add the PATCH and DELETE API endpoints.').size, 'M');
console.log('team-router: all checks pass');
