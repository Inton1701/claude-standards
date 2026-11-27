// UserPromptSubmit: sizes the task and names the reviewers that fit it, in one short line of context.
// Silent for small tasks and plain questions, to save tokens. The team-lead skill says what to do with it.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROLES = [
  ['standards-kit:ux-reviewer', /\b(screen|page|modal|dialog|form|onboarding|layout|mobile|ux|flow|wizard|settings page)s?\b/i],
  ['standards-kit:ui-consistency', /\b(button|modal|dialog|icon|style|restyle|theme|colou?r|component)s?\b/i],
  ['standards-kit:api-backend-reviewer', /\b(api|endpoint|route|service|backend|controller|webhook)s?\b/i],
  ['standards-kit:db-reviewer', /\b(migration|table|column|index|schema|database|sql|query|queries)s?\b/i],
  ['standards-kit:architecture-critic', /\b(architecture|system design|design doc|adr|scal(e|ing|able)|microservices?|queue|cache)\b/i],
  ['standards-kit:red-team-auditor', /\b(account|auth|login|password|token|permission|role|upload|payment|billing|secret|security|admin)s?\b/i],
];
const BIG = /\b(feature|new page|new screen|module|redesign|rewrite|architecture|system|dashboard|onboarding)\b/i;
const SMALL = /\b(typo|rename|wording|label|copy text|bump|comment)\b/i;
const QUESTION = /^\s*(what|why|how|where|when|which|who|is|are|can|does|do|should|explain)\b[^.!]*\?\s*$/i;

export function route(prompt) {
  const p = String(prompt ?? '');
  if (!p.trim() || QUESTION.test(p)) return null;
  const roles = ROLES.filter(([, re]) => re.test(p)).map(([name]) => name);
  const size = SMALL.test(p) && roles.length <= 1 ? 'S' : BIG.test(p) || roles.length >= 4 ? 'L' : 'M'; // 3 role words is still one change to an existing page
  if (size === 'S' || !roles.length) return null;
  return { size, roles };
}

export function message(r) {
  const gate = r.size === 'L'
    ? 'Size L: write the UX brief (standards-kit:ux-process-standard) or design doc first and get the owner OK before code.'
    : 'Size M: build, then review.';
  return `Team lead (skill standards-kit:team-lead): ${gate} Reviewers after building: ${r.roles.join(', ')}.`;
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
