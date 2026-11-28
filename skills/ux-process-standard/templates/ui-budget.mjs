// Screen budget check: opens each route from ui-budget.json at 375 px and 1280 px and fails when
//   - more visible controls (buttons, links, inputs, selects) than the budget allows; a choice group counts once
//   - more than one primary button on the screen (one main action per screen)
//   - the page scrolls sideways
//   - a control is smaller than 40 x 40 px at 375 px (hard to tap)
//   - the accent colour (primary) fills more than 15% of the page (60:30:10 rule, 10% target plus slack)
//   - content jumps while loading: cumulative layout shift over 0.1 (reserve space for images and late content)
// Needs the app running. Usage: npm run budget   (BASE_URL defaults to http://localhost:5180)
import fs from 'node:fs';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://localhost:5180';
const budget = JSON.parse(fs.readFileSync(new URL('../ui-budget.json', import.meta.url), 'utf8'));
const MIN_TAP = 40;
const MAX_ACCENT = 0.15;
const MAX_CLS = 0.1;

const browser = await chromium.launch();
const problems = [];
try {
  for (const route of budget.routes) {
    for (const width of [375, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      // Sum layout shifts not caused by user input, from the first paint on.
      await page.addInitScript(() => {
        window.__cls = 0;
        new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
          .observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(base + route.path, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('dialog:not([open])');
        };
        // One choice group (radios, a radiogroup, or toggle buttons in a group) is one decision: count it once.
        const choiceKey = (el) => el.closest('[role=radiogroup]') || (el.matches('[aria-pressed]') && el.closest('[role=group]')) || (el.matches('input[type=radio][name]') ? `radio:${el.name}` : el);
        const controls = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button]')].filter(visible);
        // Accent share: area of elements whose own background is the primary token, over the page area.
        const probe = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'bg-primary' }));
        const accent = getComputedStyle(probe).backgroundColor;
        probe.remove();
        const accentArea = [...document.querySelectorAll('body *')]
          .filter((el) => visible(el) && getComputedStyle(el).backgroundColor === accent)
          .reduce((sum, el) => { const r = el.getBoundingClientRect(); return sum + r.width * r.height; }, 0);
        return {
          cls: window.__cls ?? 0,
          accent: accentArea / (document.documentElement.scrollWidth * Math.max(document.documentElement.scrollHeight, window.innerHeight)),
          controls: new Set(controls.map(choiceKey)).size,
          primary: controls.filter((el) => el.dataset.variant === 'primary').length,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          small: controls
            .filter((el) => { const r = el.getBoundingClientRect(); return r.width < 40 || r.height < 40; })
            .map((el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30)),
        };
      });
      const max = width === 375 ? route.maxControlsMobile : route.maxControlsDesktop;
      const at = `${route.path} @${width}`;
      if (m.controls > max) problems.push(`${at}: ${m.controls} controls, budget ${max}. Move secondary actions into a "more" menu or a detail screen.`);
      if (m.primary > 1) problems.push(`${at}: ${m.primary} primary buttons; keep one main action per screen.`);
      if (m.accent > MAX_ACCENT) problems.push(`${at}: primary colour covers ${Math.round(m.accent * 100)}% of the page; keep the accent near 10% (60:30:10).`);
      if (m.cls > MAX_CLS) problems.push(`${at}: layout shift ${m.cls.toFixed(2)} (max ${MAX_CLS}); give images a size and reserve space for content that loads late.`);
      if (m.overflow) problems.push(`${at}: page scrolls sideways.`);
      if (width === 375 && m.small.length) problems.push(`${at}: controls under ${MIN_TAP}px: ${m.small.join(', ')}`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
if (problems.length) {
  console.log(problems.join('\n'));
  process.exit(1);
}
console.log(`ui-budget: ${budget.routes.length} route(s) within budget at 375 and 1280`);
