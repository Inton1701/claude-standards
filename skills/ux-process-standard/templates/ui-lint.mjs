// UI consistency lint: app code must go through the UI kit (src/components/ui).
// Outside the kit these are errors:
//   raw <button>, <dialog>, <input>      use Button / Modal / ConfirmDialog / FormField
//   colour literals (#hex, rgb(), hsl(), oklch()) and Tailwind palette colours (bg-red-500)
//                                        use the DESIGN.md tokens (bg-primary, text-danger, ...)
//   Tailwind arbitrary values (w-[13px]) use the spacing scale
//   icon imports (lucide-react)          use the registry in components/ui/icons.ts
//   transition-all, animating left/top/width/margin   animate transform and opacity (height is fine: expand/collapse)
// Escape hatch for a real exception: put `ui-lint-ok: <reason>` on the same line.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PALETTE = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white';
const RULES = [
  [/<(button|dialog|input)(?=[\s>/]|$)/, (m) => `raw <${m[1]}>: use the UI kit (Button / Modal / FormField)`],
  [/#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|oklch)\(/, () => 'colour literal: use a DESIGN.md token'],
  [new RegExp(`\\b(bg|text|border|ring|fill|stroke|from|to|via)-(${PALETTE})(-\\d{2,3})?\\b`), (m) => `palette colour "${m[0]}": use a DESIGN.md token`],
  [/\b[a-z-]+-\[[^\]]+\]/, (m) => `arbitrary value "${m[0]}": use the spacing/type scale`],
  [/from ['"]lucide-react['"]/, () => 'icon import: use icons from components/ui/icons.ts'],
  // Motion: animate transform and opacity only (layout properties re-layout every frame and stutter).
  // Height is allowed: expand/collapse to height auto is the one layout animation worth its cost.
  [/\btransition-all\b/, () => 'transition-all: name what moves (transition-transform, transition-opacity, transition-colors)'],
  [/transition(-property)?\s*:\s*['"]?[^;'"]*\b(left|top|right|bottom|width|margin)\b/, (m) => `animating ${m[2]}: animate transform (translate/scale) instead`],
  [/animate=\{\{[^}]*\b(left|top|right|bottom|width)\s*:/, (m) => `animating ${m[1]}: animate x/y/scale instead`],
];

export function lintText(text) {
  const problems = [];
  text.split('\n').forEach((line, i) => {
    if (line.includes('ui-lint-ok')) return;
    for (const [re, msg] of RULES) {
      const m = line.match(re);
      if (m) problems.push({ line: i + 1, message: msg(m) });
    }
  });
  return problems;
}

function* files(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!p.endsWith(path.join('components', 'ui'))) yield* files(p); }
    else if (/\.(tsx|ts|jsx|js)$/.test(e.name)) yield p;
  }
}

if (fileURLToPath(import.meta.url) === path.resolve(process.argv[1] ?? '')) {
  const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
  let count = 0;
  for (const f of files(src)) {
    for (const p of lintText(fs.readFileSync(f, 'utf8'))) {
      console.log(`${path.relative(process.cwd(), f)}:${p.line}  ${p.message}`);
      count++;
    }
  }
  if (count) { console.log(`ui-lint: ${count} problem(s)`); process.exit(1); }
}
