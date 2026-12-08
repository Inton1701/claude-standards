// UserPromptSubmit: sizes the task, names the reviewers and the skills to load, in one short line of context.
// Silent for small tasks and discussion, to save tokens. The team-lead skill says what to do with it.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const UI = ['standards-kit:frontend-engineering-standard', 'standards-kit:ui-copy-gate'];
const ROLES = [
  ['standards-kit:ux-reviewer', /\b(screen|page|modal|dialog|form|onboarding|layout|mobile|ux|flow|wizard|settings page)s?\b/i, UI],
  ['standards-kit:ui-consistency', /\b(button|modal|dialog|icon|style|restyle|theme|colou?r|component)s?\b/i, UI],
  ['standards-kit:api-backend-reviewer', /\b(api|endpoint|route|service|backend|controller|webhook)s?\b/i, ['standards-kit:backend-architecture-standard']],
  ['standards-kit:db-reviewer', /\b(migration|table|column|index|schema|database|sql|query|queries)s?\b/i, ['standards-kit:database-production-standard']],
  ['standards-kit:architecture-critic', /\b(architecture|system design|design doc|adr|scal(e|ing|able)|microservices?|queue|cache)\b/i, []],
  ['standards-kit:red-team-auditor', /\b(account|auth|login|password|token|permission|role|upload|payment|billing|secret|security|admin)s?\b/i, []],
];
const BUG = /\b(bug|broken|crash(es|ed|ing)?|errors?|exceptions?|fail(s|ed|ing)?|not working|doesn'?t work|returns? [45]\d\d|regression)\b/i;
const BIG = /\b(feature|new page|new screen|module|redesign|rewrite|architecture|system|dashboard|onboarding)\b/i;
const SMALL = /\b(typo|rename|wording|label|copy text|bump|comment)\b/i;
// Questions and talk about plans/rules are discussion, not build work. Messages from other agents are not owner prompts.
const DISCUSS = /\?|\b(should we|what if|thoughts|ideas?|plans?|specs?|rules?|skills?)\b|claude\.md|<agent-message\b|\[subagent hand-back\]/i;

export function route(prompt) {
  const p = String(prompt ?? '');
  if (!p.trim() || DISCUSS.test(p)) return null;
  const hits = ROLES.filter(([, re]) => re.test(p));
  const roles = hits.map(([name]) => name);
  const load = [...new Set([...hits.flatMap(([, , l]) => l), ...(BUG.test(p) ? ['superpowers:systematic-debugging'] : [])])];
  const size = SMALL.test(p) && roles.length <= 1 ? 'S' : BIG.test(p) || roles.length >= 4 ? 'L' : 'M'; // 3 role words is still one change to an existing page
  if (size === 'S' || (!roles.length && !load.length)) return null;
  return { size, roles, load };
}

export function message(r) {
  const gate = r.size === 'L'
    ? 'Size L: write the UX brief (standards-kit:ux-process-standard) or design doc first and get the owner OK before code.'
    : 'Size M: build, then review.';
  const reviewers = r.roles.length ? ` Reviewers after building: ${r.roles.join(', ')}.` : '';
  const load = r.load.length ? ` Load: ${r.load.join(', ')}.` : '';
  return `Team lead (skill standards-kit:team-lead): ${gate}${reviewers}${load}`;
}

if (fileURLToPath(import.meta.url) === path.resolve(process.argv[1] ?? '')) {
  let raw = '';
  process.stdin.on('data', (c) => (raw += c));
  process.stdin.on('end', () => {
    try {
      const r = route(JSON.parse(raw || '{}').prompt);
      if (r) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: message(r) } }));
    } catch { /* never block a prompt */ }
    process.exit(0);
  });
}
