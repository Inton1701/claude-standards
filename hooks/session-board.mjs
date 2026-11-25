// Session board: lets Claude sessions open on the same machine see what each other is doing and
// ask before touching the same file. One JSON file per session in ~/.claude/session-board/.
//   SessionStart      register; tell Claude about other live sessions in the same repo
//   UserPromptSubmit  record the current task; mention peers only when the peer set changes
//   PreToolUse        record edited files; first edit of a file another live session touched
//                     recently is blocked once (exit 2) so Claude asks that session first
//   SessionEnd        remove this session's entry
// Never blocks on its own errors. Messaging itself uses Claude Code's ListAgents/SendMessage.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LIVE_MS = 2 * 60 * 60 * 1000; // a session not seen for 2h counts as gone
const CLAIM_MS = 30 * 60 * 1000; // a file edit "claims" the file for 30 min

export function boardDir() {
  return process.env.SESSION_BOARD_DIR || path.join(os.homedir(), '.claude', 'session-board');
}

export function repoRoot(dir) {
  let d = path.resolve(dir || '.');
  for (;;) {
    if (fs.existsSync(path.join(d, '.git'))) return d;
    const up = path.dirname(d);
    if (up === d) return path.resolve(dir || '.');
    d = up;
  }
}

const norm = (p) => path.resolve(p).replace(/\\/g, '/').toLowerCase();
const file = (id) => path.join(boardDir(), `${id.replace(/[^\w-]/g, '')}.json`);
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const save = (e) => { fs.mkdirSync(boardDir(), { recursive: true }); fs.writeFileSync(file(e.session_id), JSON.stringify(e)); };

function peers(me, now) {
  if (!fs.existsSync(boardDir())) return [];
  return fs.readdirSync(boardDir())
    .filter((n) => n.endsWith('.json'))
    .map((n) => read(path.join(boardDir(), n)))
    .filter((e) => e && e.session_id !== me.session_id && e.repo === me.repo && now - e.updated < LIVE_MS);
}

// ponytail: regex guess at files a shell command writes (>, >>, tee, sed -i, cp/mv dest, rm).
// Misses writes made inside scripts; good enough to catch the common ones.
export function bashTargets(cmd, cwd) {
  if (!cmd) return [];
  const out = new Set();
  const add = (p) => { if (p && !/^(\/dev\/|&|\$)/.test(p)) out.add(path.resolve(cwd || '.', p.replace(/^['"]|['"]$/g, ''))); };
  for (const m of cmd.matchAll(/(?:^|[^0-9&<])>{1,2}\s*([^\s;&|<>]+)/g)) add(m[1]);
  for (const m of cmd.matchAll(/\btee\s+(?:-a\s+)?([^\s;&|<>]+)/g)) add(m[1]);
  for (const m of cmd.matchAll(/\bsed\s+-i\S*\s+(?:'[^']*'|"[^"]*"|\S+)\s+([^\s;&|<>]+)/g)) add(m[1]);
  for (const m of cmd.matchAll(/\b(?:cp|mv)\s+(?:-\S+\s+)*\S+\s+([^\s;&|<>]+)/g)) add(m[1]);
  for (const m of cmd.matchAll(/\brm\s+(?:-\S+\s+)*([^\s;&|<>]+)/g)) add(m[1]);
  return [...out];
}

const ago = (now, t) => `${Math.max(1, Math.round((now - t) / 60000))} min ago`;
const describe = (now, p) => {
  const files = Object.values(p.files || {}).filter(([t]) => now - t < CLAIM_MS).map(([, shown]) => path.basename(shown));
  return `- task: "${p.task || 'unknown'}" (active ${ago(now, p.updated)})${files.length ? `; editing ${files.slice(0, 5).join(', ')}` : ''}`;
};
const HOW = 'Coordinate with ListAgents + SendMessage: ask before changing files another session is editing; answer peers\' requests honestly (safe / wait until X / no, why).';

// Returns { stdout, stderr, code } so the logic is testable without spawning.
export function handle(input, now = Date.now()) {
  const id = input.session_id;
  if (!id) return { code: 0 };
  const repo = norm(repoRoot(input.cwd));
  const me = read(file(id)) || { session_id: id, repo, task: '', files: {}, warned: {}, seen: '' };
  me.repo = repo;
  me.updated = now;
  const ev = input.hook_event_name;

  if (ev === 'SessionEnd') {
    try { fs.unlinkSync(file(id)); } catch {}
    return { code: 0 };
  }

  const ps = peers(me, now);
  const ctx = (event, text) => ({ code: 0, stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }) });

  if (ev === 'SessionStart' || ev === 'UserPromptSubmit') {
    if (ev === 'UserPromptSubmit' && input.prompt) {
      me.task = input.prompt.replace(/<pasted_content[\s\S]*?<\/pasted_content[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
    }
    const seen = ps.map((p) => p.session_id).sort().join(',');
    const changed = seen !== me.seen;
    me.seen = seen;
    save(me);
    if (!ps.length || (ev === 'UserPromptSubmit' && !changed)) return { code: 0 };
    return ctx(ev, `Other Claude sessions are working in this repo:\n${ps.map((p) => describe(now, p)).join('\n')}\n${HOW}`);
  }

  if (ev === 'PreToolUse') {
    const t = input.tool_input || {};
    const targets = t.file_path ? [t.file_path] : bashTargets(t.command, input.cwd);
    for (const target of targets) {
      const f = norm(target);
      const owner = ps.find((p) => p.files && now - (p.files[f]?.[0] || 0) < CLAIM_MS);
      me.files[f] = [now, target];
      if (owner && !me.warned[f]) {
        me.warned[f] = now;
        save(me);
        return {
          code: 2,
          stderr:
            `session-board: ${path.basename(target)} was edited ${ago(now, owner.files[f][0])} by another session in this repo ` +
            `(its task: "${owner.task || 'unknown'}"). Before changing it: ListAgents, then SendMessage that session ` +
            `with what you want to change and why, and ask if it is safe. Do not edit until it answers ` +
            `(a busy session reads messages only between its steps). Safe → retry; it will go through. ` +
            `Wait/no → tell the user. No answer after a few minutes → ask the user, do not just go ahead.\n`,
        };
      }
    }
    save(me);
    return { code: 0 };
  }
  save(me);
  return { code: 0 };
}

if (fileURLToPath(import.meta.url) === path.resolve(process.argv[1] ?? '')) {
  let raw = '';
  process.stdin.on('data', (c) => { raw += c; });
  process.stdin.on('end', () => {
    let r = { code: 0 };
    try { r = handle(JSON.parse(raw)); } catch { process.exit(0); } // never block on our own errors
    if (r.stdout) process.stdout.write(r.stdout);
    if (r.stderr) process.stderr.write(r.stderr);
    process.exit(r.code);
  });
}
