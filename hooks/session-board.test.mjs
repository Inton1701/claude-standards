// Run: node hooks/session-board.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-'));
process.env.SESSION_BOARD_DIR = dir;
const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-'));
fs.mkdirSync(path.join(repo, '.git'));
const other = fs.mkdtempSync(path.join(os.tmpdir(), 'other-'));
const { handle } = await import('./session-board.mjs');

const t0 = 1_000_000_000_000;
const ev = (session_id, hook_event_name, extra = {}, cwd = repo) => ({ session_id, hook_event_name, cwd, ...extra });
const ctxOf = (r) => r.stdout && JSON.parse(r.stdout).hookSpecificOutput.additionalContext;

// A starts alone: silent.
assert.equal(handle(ev('A', 'SessionStart'), t0).stdout, undefined);
handle(ev('A', 'UserPromptSubmit', { prompt: 'fix the invoice modal' }), t0);
handle(ev('A', 'PreToolUse', { tool_input: { file_path: path.join(repo, 'src/Modal.tsx') } }), t0);

// B starts in a subfolder of the same repo: told about A's task and file.
const start = ctxOf(handle(ev('B', 'SessionStart', {}, path.join(repo, 'src')), t0 + 60_000));
assert.match(start, /fix the invoice modal/);
assert.match(start, /Modal\.tsx/);

// B's next prompt: peer set unchanged, so no repeat (saves tokens).
assert.equal(handle(ev('B', 'UserPromptSubmit', { prompt: 'restyle buttons' }), t0 + 70_000).stdout, undefined);

// B edits a different file: allowed.
assert.equal(handle(ev('B', 'PreToolUse', { tool_input: { file_path: path.join(repo, 'src/Button.tsx') } }), t0 + 80_000).code, 0);

// B edits A's file: blocked once with instructions, then allowed on retry.
const blocked = handle(ev('B', 'PreToolUse', { tool_input: { file_path: path.join(repo, 'src/Modal.tsx') } }), t0 + 90_000);
assert.equal(blocked.code, 2);
assert.match(blocked.stderr, /SendMessage/);
assert.equal(handle(ev('B', 'PreToolUse', { tool_input: { file_path: path.join(repo, 'src/Modal.tsx') } }), t0 + 95_000).code, 0);

// Shell writes count too: A appends via Bash, then B's Edit of that file is blocked once.
const { bashTargets } = await import('./session-board.mjs');
assert.deepEqual(bashTargets("echo hi >> notes.txt && tail -n 2 notes.txt", repo), [path.resolve(repo, 'notes.txt')]);
assert.deepEqual(bashTargets("sed -i 's/a/b/' src/x.ts", repo), [path.resolve(repo, 'src/x.ts')]);
assert.deepEqual(bashTargets("ls 2>&1 | grep x > /dev/null", repo), []);
handle(ev('A', 'PreToolUse', { tool_input: { command: "echo 'edited by A' >> notes.txt" } }), t0 + 96_000);
assert.equal(handle(ev('B', 'PreToolUse', { tool_input: { file_path: path.join(repo, 'notes.txt') } }), t0 + 97_000).code, 2);

// A session in another repo never sees them.
assert.equal(handle(ev('C', 'SessionStart', {}, other), t0 + 100_000).stdout, undefined);

// Claims expire after 30 min; sessions expire after 2h.
assert.equal(handle(ev('C', 'PreToolUse', { tool_input: { file_path: path.join(repo, 'src/Button.tsx') } }, repo), t0 + 80_000 + 31 * 60_000).code, 0);
assert.equal(handle(ev('D', 'SessionStart'), t0 + 3 * 60 * 60_000).stdout, undefined);

// SessionEnd removes the entry.
handle(ev('A', 'SessionEnd'), t0 + 200_000);
assert.ok(!fs.existsSync(path.join(dir, 'A.json')));

fs.rmSync(dir, { recursive: true, force: true });
console.log('session-board: all checks pass');
