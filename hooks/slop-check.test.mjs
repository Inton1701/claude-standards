// Run: node hooks/slop-check.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check } from './slop-check.mjs';

assert.deepEqual(check('a.tsx', '<div className="bg-gradient-to-r from-purple-500 to-pink-500">'), ['purple/indigo gradient']);
assert.deepEqual(check('a.tsx', '<h1 className="bg-clip-text text-transparent">Hi</h1>'), ['gradient text']);
assert.deepEqual(check('README.md', '## 🚀 Getting started'), ['emoji in heading']);
assert.deepEqual(check('page.tsx', '<p>A seamless experience</p>'), ['marketing filler word']);
assert.deepEqual(check('page.tsx', '<p>Seamless</p> {/* slop-ok: client copy */}'), []);
assert.deepEqual(check('server.ts', 'from-purple-500 seamless'), []); // not UI/doc
assert.deepEqual(check('skills/x/SKILL.md', '## 🚀 seamless'), []); // lists patterns on purpose
assert.deepEqual(check('page.tsx', '<button className="bg-primary text-white">Save</button>'), []);

// End to end: the hook process blocks with exit 2 and a reason on stderr.
const hook = fileURLToPath(new URL('./slop-check.mjs', import.meta.url));
const run = (tool_input) => spawnSync('node', [hook], { input: JSON.stringify({ tool_input }), encoding: 'utf8' });
const bad = run({ file_path: 'x.tsx', new_string: '<p>Unleash your data</p>' });
assert.equal(bad.status, 2);
assert.match(bad.stderr, /marketing filler/);
assert.equal(run({ file_path: 'x.tsx', content: '<p>Export report</p>' }).status, 0);
assert.equal(run({ file_path: 'x.tsx', edits: [{ new_string: 'from-indigo-600' }] }).status, 2);
console.log('slop-check: all checks pass');
