// Run: node hooks/stop-gate.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.STOP_GATE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-state-'));
process.env.OBSIDIAN_VAULT = path.join(os.tmpdir(), 'gate-no-vault'); // until the page tests below
const { handle, changedFiles, projectPage } = await import('./stop-gate.mjs');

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

// --- Project page: Now inject at start, one nag per session when commits outdate the page.
const vault = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-vault-'));
process.env.OBSIDIAN_VAULT = vault;
const page = path.join(vault, 'wiki', 'work', 'projects', `${path.basename(repo)}.md`);
const age = (t) => fs.utimesSync(page, t, t);
const commit = (name) => { write(`docs/${name}.md`, name); git('add', 'docs'); git('commit', '-qm', name); };
const context = (r) => r.stdout && JSON.parse(r.stdout).hookSpecificOutput.additionalContext;

assert.match(context(handle(ev('SessionStart', { session_id: 'p0' }))), /No project page/, 'missing page: one-line hint');
assert.equal(handle(ev('Stop', { session_id: 'p0' })).code, 0, 'missing page never blocks');

fs.mkdirSync(path.dirname(page), { recursive: true });
fs.writeFileSync(page, '# x\n## Now\n- 1\n- 2\n\n- 3\n- 4\n- 5\n- 6\n## Done\n- old\n');
age(new Date('2000-01-01'));
const now = context(handle(ev('SessionStart', { session_id: 'p1' })));
assert.match(now, /Now:\n- 1\n- 2\n- 3\n- 4\n- 5$/, 'Now section, 5 lines max, no Done');

assert.equal(handle(ev('Stop', { session_id: 'p1' })).code, 0, 'dirty tree but no commits this session: silent');
commit('p1');
const nag = handle(ev('Stop', { session_id: 'p1' }));
assert.equal(nag.code, 2);
assert.match(nag.stderr, /project page/);
assert.doesNotMatch(nag.stderr, /Checks fail/);
assert.equal(handle(ev('Stop', { session_id: 'p1' })).code, 0, 'nags once per session');

handle(ev('SessionStart', { session_id: 'p2' })); commit('p2');
assert.equal(handle(ev('Stop', { session_id: 'p2', stop_hook_active: true })).code, 0, 'second stop in a row passes');

age(new Date(Date.now() + 60_000));
handle(ev('SessionStart', { session_id: 'p3' })); commit('p3');
assert.equal(handle(ev('Stop', { session_id: 'p3' })).code, 0, 'page saved after the commits: silent');
age(new Date('2000-01-01'));

write('.claude/stop-gate.json', '{"progress": false}');
assert.equal(handle(ev('SessionStart', { session_id: 'p4' })).stdout, undefined, 'progress: false: no inject');
commit('p4');
assert.equal(handle(ev('Stop', { session_id: 'p4' })).code, 0, 'progress: false: no nag');
write('.claude/stop-gate.json', '{}');

handle(ev('SessionStart', { session_id: 'p5' }));
write('bad/a.ts', '3'); git('add', 'bad'); git('commit', '-qm', 'p5');
const both = handle(ev('Stop', { session_id: 'p5' }));
assert.equal(both.code, 2, 'opted in + failing scripts + stale page: one combined block');
assert.match(both.stderr, /project page[\s\S]*boom/);

process.env.OBSIDIAN_VAULT = path.join(vault, 'missing');
handle(ev('SessionStart', { session_id: 'p6' })); commit('p6');
assert.equal(handle(ev('Stop', { session_id: 'p6' })).code, 0, 'no vault (other machine): silent');
process.env.OBSIDIAN_VAULT = vault;

assert.equal(projectPage(vault, {}), null, 'repo is the vault: no page');
assert.match(projectPage('/x/Personal Project/tool', {}).rel, /personal[\\/]projects[\\/]tool\.md$/);
assert.equal(projectPage('/x/w', { page: 'wiki/p.md' }).rel, 'wiki/p.md');

fs.rmSync(repo, { recursive: true, force: true });
fs.rmSync(vault, { recursive: true, force: true });
console.log('stop-gate: all checks pass');
