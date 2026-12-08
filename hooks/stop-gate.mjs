// Stop gate: Claude may not end its turn while the code it changed this session fails its checks.
//   SessionStart  remember HEAD, so commits made during the session still count as "changed"
//   Stop          for each package (folder with package.json) holding changed files, run the
//                 scripts it has among typecheck / lint / test; any failure blocks the stop (exit 2)
//                 and feeds the last lines of output back to Claude.
// A second Stop in a row (stop_hook_active) is let through so a check Claude cannot fix never
// loops forever; the message tells Claude to report the failure instead of claiming done.
// Opt-in per repo: runs only where `.claude/stop-gate.json` exists, so big or already-failing suites
// elsewhere never slow down or block a stop. The file may list the scripts: {"scripts": ["typecheck", "lint"]}.
// Project page (every repo, no opt-in): the Obsidian project page holds the repo's state.
//   SessionStart  prints its `## Now` section (max 5 lines) as context.
//   Stop          blocks once per session when commits were made this session and the page is older
//                 than the newest of them. `.claude/stop-gate.json` keys: "page" (vault-relative path),
//                 "progress": false (skip). Vault: OBSIDIAN_VAULT, else the owner's default.
// Never blocks on its own errors.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = ['typecheck', 'lint', 'test'];
const TAIL = 30; // lines of failing output sent back; keeps tokens down
const NOW_LINES = 5;
const vault = () => process.env.OBSIDIAN_VAULT || 'C:\\Users\\arist\\Documents\\Obsidian Vault';

const stateFile = (id) => path.join(process.env.STOP_GATE_DIR || path.join(os.tmpdir(), 'stop-gate'), `${String(id).replace(/[^\w-]/g, '')}.txt`);
const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd(); // trimEnd: porcelain lines start with a space

export function changedFiles(root, startHead) {
  const files = new Set();
  for (const line of git(root, ['status', '--porcelain', '-uall']).split('\n')) {
    if (line) files.add(line.slice(3).split(' -> ').pop().replace(/^"|"$/g, ''));
  }
  if (startHead) for (const f of git(root, ['diff', '--name-only', startHead, 'HEAD']).split('\n')) if (f) files.add(f);
  return [...files];
}

// Nearest folder (up to the repo root) with a package.json, for each changed file.
export function packagesFor(root, files) {
  const pkgs = new Set();
  for (const f of files) {
    let d = path.dirname(path.join(root, f));
    while (d.startsWith(root) && !fs.existsSync(path.join(d, 'package.json'))) d = path.dirname(d);
    if (fs.existsSync(path.join(d, 'package.json'))) pkgs.add(d);
  }
  return [...pkgs];
}

// The repo's Obsidian project page, or null when there is none to check (no vault, repo is the vault, opted out).
export function projectPage(root, cfg) {
  if (cfg?.progress === false || !fs.existsSync(vault()) || path.resolve(root) === path.resolve(vault())) return null;
  const personal = /[\\/]Personal Project[\\/]/i.test(root + path.sep);
  const rel = cfg?.page || path.join('wiki', personal ? 'personal' : 'work', 'projects', `${path.basename(root)}.md`);
  return { file: path.join(vault(), rel), rel };
}

export function nowSection(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^## Now\b/.test(l));
  if (start < 0) return '';
  const end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).filter((l) => l.trim()).slice(0, NOW_LINES).join('\n');
}

// Commits this session, and the page not saved since the newest one.
function pageStale(root, page, startHead) {
  if (!page || !startHead || !fs.existsSync(page.file)) return false;
  const times = git(root, ['log', '--format=%ct', `${startHead}..HEAD`]).split('\n').filter(Boolean).map(Number);
  return times.length > 0 && fs.statSync(page.file).mtimeMs < Math.max(...times) * 1000;
}

const readCfg = (root) => { try { return JSON.parse(fs.readFileSync(path.join(root, '.claude', 'stop-gate.json'), 'utf8')); } catch { return null; } };

function runChecks(pkg, wanted) {
  const scripts = JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8')).scripts ?? {};
  const failures = [];
  for (const s of wanted.filter((s) => scripts[s])) {
    const r = spawnSync(`npm run --silent ${s}`, { cwd: pkg, encoding: 'utf8', shell: true, timeout: 240_000 });
    if (r.status !== 0) failures.push({ script: s, out: `${r.stdout}\n${r.stderr}`.trim().split('\n').slice(-TAIL).join('\n') });
  }
  return failures;
}

export function handle(input) {
  const cwd = input.cwd || process.cwd();
  let root;
  try { root = git(cwd, ['rev-parse', '--show-toplevel']).trim(); } catch { return { code: 0 }; }
  root = path.resolve(root);

  const cfg = readCfg(root);
  const page = projectPage(root, cfg);

  if (input.hook_event_name === 'SessionStart') {
    fs.mkdirSync(path.dirname(stateFile(input.session_id)), { recursive: true });
    try { fs.writeFileSync(stateFile(input.session_id), git(root, ['rev-parse', 'HEAD'])); } catch { /* no commits yet */ }
    if (!page) return { code: 0 };
    let context = `No project page for ${path.basename(root)}; set "page" in .claude/stop-gate.json.`;
    if (fs.existsSync(page.file)) {
      const now = nowSection(fs.readFileSync(page.file, 'utf8'));
      context = now && `Project page ${page.rel}, Now:\n${now}`; // empty Now: stay silent
    }
    return context ? { code: 0, stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } }) } : { code: 0 };
  }
  if (input.hook_event_name !== 'Stop') return { code: 0 };

  let state = [];
  try { state = fs.readFileSync(stateFile(input.session_id), 'utf8').trim().split('\n'); } catch { /* session started before the hook */ }
  const startHead = state[0] || '';
  const stale = !input.stop_hook_active && !state.includes('nagged') && pageStale(root, page, startHead);

  const wanted = cfg ? cfg.scripts ?? SCRIPTS : []; // no config: not opted in to checks
  const pkgs = wanted.length ? packagesFor(root, changedFiles(root, startHead)) : [];
  const failed = pkgs.flatMap((p) => runChecks(p, wanted).map((f) => ({ ...f, pkg: path.relative(root, p) || '.' })));
  if (!failed.length && !stale) return { code: 0 };

  const detail = failed.map((f) => `--- ${f.pkg}: npm run ${f.script}\n${f.out}`).join('\n');
  if (input.stop_hook_active) {
    return { code: 0, stdout: JSON.stringify({ systemMessage: `Stop gate: checks still failing (${failed.map((f) => `${f.pkg} ${f.script}`).join(', ')}).` }) };
  }
  const parts = [];
  if (stale) {
    fs.appendFileSync(stateFile(input.session_id), '\nnagged'); // once per session
    parts.push(`Update the Obsidian project page (Now/Done) before stopping: ${page.file}`);
  }
  if (failed.length) parts.push(`Checks fail in code you changed. Fix them before stopping. If you cannot fix one, stop and say plainly which check fails and why; never call the work done.\n${detail}`);
  return { code: 2, stderr: parts.join('\n') };
}

if (fileURLToPath(import.meta.url) === path.resolve(process.argv[1] ?? '')) {
  let raw = '';
  process.stdin.on('data', (c) => (raw += c));
  process.stdin.on('end', () => {
    let r = { code: 0 };
    try { r = handle(JSON.parse(raw || '{}')); } catch { /* never block on own errors */ }
    if (r.stdout) process.stdout.write(r.stdout);
    if (r.stderr) process.stderr.write(r.stderr);
    process.exit(r.code);
  });
}
