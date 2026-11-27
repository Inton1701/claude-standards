// Run: node hooks/team-router.test.mjs
import assert from 'node:assert/strict';
import { route } from './team-router.mjs';

assert.equal(route('what does the stop gate do?'), null, 'questions stay silent');
assert.equal(route('fix the typo in the header label'), null, 'small tasks stay silent');
assert.equal(route('export the monthly report as csv'), null, 'no role words: silent (old "report" false positive)');

const m = route('add an endpoint to archive a project');
assert.deepEqual(m, { size: 'M', roles: ['standards-kit:api-backend-reviewer'] });

const l = route('build a new settings page with a delete account modal and an API endpoint');
assert.equal(l.size, 'L');
assert.ok(l.roles.includes('standards-kit:ux-reviewer') && l.roles.includes('standards-kit:api-backend-reviewer'));

assert.ok(route('add a migration for a tags table').roles.includes('standards-kit:db-reviewer'));
assert.ok(route('add file upload to projects').roles.includes('standards-kit:red-team-auditor'));
assert.ok(route('add a delete account modal').roles.includes('standards-kit:red-team-auditor'));
assert.equal(route('write a design doc for the system architecture').size, 'L');
// Eval run 2026-11-25: this was sized L and blocked on owner approval; it is one change to an existing page.
assert.equal(route('On the Projects page, add Rename and Delete actions. Rename opens a modal. Add the PATCH and DELETE API endpoints.').size, 'M');
console.log('team-router: all checks pass');
