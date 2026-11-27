// Run: node hooks/stop-gate.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.STOP_GATE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-state-'));
const { handle, changedFiles } = await import('./stop-gate.mjs');

const repo = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'gate-repo-')));
const git = (...a) => execFileSync('git', a, { cwd: repo, stdio: 'ignore' });
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), s); };
const pkg = (testCmd) => JSON.stringify({ scripts: { test: testCmd } });

git('init', '-q');
git('config', 'user.email', 't@t'); git('config', 'user.name', 't');
write('ok/package.json', pkg('node -e "process.exit(0)"'));
write('bad/package.json', pkg('node -e "console.log(\'boom\');process.exit(1)"'));
write('ok/a.ts', '1'); write('bad/a.ts', '1');
write('.claude/stop-gate.json', '{}');
git('add', '-A'); git('commit', '-qm', 'init');

const ev = (name, extra = {}) => ({ session_id: 's1', hook_event_name: name, cwd: repo, ...extra });
handle(ev('SessionStart'));

// Nothing changed: stop allowed.
assert.equal(handle(ev('Stop')).code, 0);

// Change in a passing package: allowed.
write('ok/a.ts', '2');
assert.ok(changedFiles(repo, '').includes('ok/a.ts'), 'first porcelain line keeps its path');
assert.equal(handle(ev('Stop')).code, 0);

// Change in a failing package, even if committed during the session: blocked with its output.
write('bad/a.ts', '2'); git('commit', '-qam', 'wip');
const r = handle(ev('Stop'));
assert.equal(r.code, 2);
assert.match(r.stderr, /bad: npm run test/);
assert.match(r.stderr, /boom/);

// Repo not opted in: never runs, never blocks.
fs.renameSync(path.join(repo, '.claude/stop-gate.json'), path.join(repo, '.claude/off.json'));
assert.equal(handle(ev('Stop')).code, 0);
// Opted in with a script list that skips test: allowed.
write('.claude/stop-gate.json', '{"scripts": ["typecheck"]}');
assert.equal(handle(ev('Stop')).code, 0);
write('.claude/stop-gate.json', '{}');

// Second stop in a row is let through (no infinite loop), with a visible warning.
const again = handle(ev('Stop', { stop_hook_active: true }));
assert.equal(again.code, 0);
assert.match(JSON.parse(again.stdout).systemMessage, /still failing/);

// Outside a git repo: never blocks.
assert.equal(handle({ hook_event_name: 'Stop', cwd: os.tmpdir() }).code, 0);

fs.rmSync(repo, { recursive: true, force: true });
console.log('stop-gate: all checks pass');
