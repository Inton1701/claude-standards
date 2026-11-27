// PreToolUse hook (Write|Edit): nudge-only reminder of which engineering-standard
// skills apply to the file being written, based on path/extension. Never blocks —
// prints nothing on no match, prints additionalContext JSON on match.
const RULES = [
  { re: /\.(tsx|jsx)$/i, skills: ['ui-copy-gate', 'frontend-engineering-standard', 'performance-optimization-standard'] },
  { re: /\.html?$/i, skills: ['ui-copy-gate', 'performance-optimization-standard'] },
  { re: /(^|[\\/])migrations?[\\/]/i, skills: ['database-production-standard'] },
  { re: /\.sql$/i, skills: ['database-production-standard'] },
  { re: /(^|[\\/])(functions|edge-functions|api)[\\/].*\.(ts|js)$/i, skills: ['production-reliability-standard', 'backend-architecture-standard'] },
  { re: /(^|[\\/])(api|server|backend|routes|controllers|services|repositories|adapters|providers|jobs|workers|webhooks)[\\/].*\.(ts|js|mjs|py|go|java|kt|cs|rb|php|rs)$/i, skills: ['backend-architecture-standard'] },
  { re: /(^|[\\/])\.github[\\/]workflows[\\/].*\.ya?ml$/i, skills: ['cicd-pipeline-standard'] },
  { re: /\.(test|spec)\.(ts|tsx|js|jsx)$/i, skills: ['quality-assurance-standard'] },
  { re: /report|export/i, skills: ['reports-export-standard'] },
  { re: /\.(ts|tsx|js|jsx|mjs|py|go|java|kt|cs|rb|php|rs|swift|dart|vue|svelte)$/i, skills: ['coding-habits-standard'] },
  { re: /\.(tsx|jsx|vue|svelte)$/i, skills: ['frontend-architecture-standard'] },
  { re: /(openapi|swagger|asyncapi)[^\\/]*\.(ya?ml|json)$|\.(graphql|gql|proto)$/i, skills: ['api-design-standard'] },
  { re: /(^|[\\/])(api|routes|controllers|webhooks)[\\/]/i, skills: ['api-design-standard'] },
  { re: /auth|login|session|password|permission|access|upload|import|secret|admin|token/i, skills: ['security-standard'] },
  { re: /(^|[\\/])(mobile|android|ios)[\\/]|app\.(json|config\.(ts|js))$/i, skills: ['mobile-app-architecture-standard'] },
  { re: /(^|[\\/])(ai|llm|prompts?)[\\/]|(llm|prompt|anthropic|openai|claude|gemini)[^\\/]*\.(ts|js|py|go)$/i, skills: ['ai-feature-standard'] },
  { re: /release|rollout|feature-?flags?|runbook|alerts?\.(ya?ml|json)$/i, skills: ['release-operations-standard'] },
  { re: /(^|[\\/])(docs[\\/](adr|design|architecture)|\.planning)[\\/]|(ARCHITECTURE|PLAN|SPEC|DESIGN-DOC)\.md$/i, skills: ['scalable-architecture-default'] },
  { re: /\.(tsx|jsx|vue|svelte|html?|css|scss|astro)$/i, skills: ['visual-design-standard'] },
  { re: /(^|[\\/])(docs[\\/]ux|mocks)[\\/]|(onboarding|pricing|paywall|billing|upgrade|referral|notification|streak)[^\\/]*\.(tsx|jsx|vue|svelte|ts|js)$/i, skills: ['ux-process-standard'] },
];

let input = '';
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  try {
    const { tool_input } = JSON.parse(input);
    const filePath = tool_input?.file_path ?? '';
    const matched = new Set();
    for (const rule of RULES) {
      if (rule.re.test(filePath)) {
        for (const s of rule.skills) matched.add(s);
      }
    }
    if (matched.size > 0) {
      // Skills from the plugin are named <plugin>:<skill>.
      const list = [...matched].map((s) => `standards-kit:${s}`).join(', ');
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          additionalContext: `This file matches: ${list}. Check the relevant skill(s) before finishing this edit.`,
        },
      }));
    }
  } catch {
    // Never block on a malformed/unexpected payload.
  }
});
