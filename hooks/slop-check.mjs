// PreToolUse hook (Write|Edit): blocks new UI/doc content that matches known AI-slop patterns.
// Exit 2 blocks the edit and sends the reason back to Claude. Checks only the text being written,
// so old slop in a file never blocks an unrelated edit. Escape hatch: put `slop-ok` in the content.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const UI = /\.(tsx|jsx|vue|svelte|html?|css|scss|astro)$/i;
const DOC = /\.(md|mdx)$/i;
// Files that list the banned patterns on purpose.
const SKIP = /(^|[\\/])(SKILL|DESIGN|design-template)\.md$/i;

const RULES = [
  { files: UI, re: /from-(purple|indigo|violet|fuchsia)-\d+/i, why: 'purple/indigo gradient' },
  { files: UI, re: /linear-gradient\([^)]*(purple|violet|indigo|#8b5cf6|#a855f7|#6366f1|#7c3aed)/i, why: 'purple/indigo gradient' },
  { files: UI, re: /bg-clip-text[^"'`]*text-transparent|text-transparent[^"'`]*bg-clip-text/, why: 'gradient text' },
  { files: UI, re: /<h[1-6][^>]*>[^<]*\p{Extended_Pictographic}/u, why: 'emoji in heading' },
  { files: DOC, re: /^#{1,6} [^\n]*\p{Extended_Pictographic}/mu, why: 'emoji in heading' },
  {
    files: new RegExp(`${UI.source}|${DOC.source}`, 'i'),
    re: /\b(seamless(ly)?|effortless(ly)?|supercharge|unleash|elevate your|empower(s|ing)? you|cutting-edge|next-gen(eration)?|revolutioni[sz]e|game-?changer|delve|unlock the power|in today's fast-paced)\b/i,
    why: 'marketing filler word',
  },
];

export function check(filePath, text) {
  if (!filePath || SKIP.test(filePath) || text.includes('slop-ok')) return [];
  return [...new Set(RULES.filter((r) => r.files.test(filePath) && r.re.test(text)).map((r) => r.why))];
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '')) {
  let input = '';
  process.stdin.on('data', (c) => { input += c; });
  process.stdin.on('end', () => {
    let hits = [];
    let filePath = '';
    try {
      const { tool_input: t = {} } = JSON.parse(input);
      filePath = t.file_path ?? '';
      const text = [t.content, t.new_string, ...(t.edits ?? []).map((e) => e.new_string)].filter(Boolean).join('\n');
      hits = check(filePath, text);
    } catch {
      process.exit(0); // never block on a payload we can't read
    }
    if (hits.length) {
      process.stderr.write(
        `slop-check blocked ${filePath}: ${hits.join(', ')}. ` +
        `Follow DESIGN.md and standards-kit:visual-design-standard. ` +
        `If this is truly intended, add a "slop-ok" comment and say why.\n`,
      );
      process.exit(2);
    }
  });
}
