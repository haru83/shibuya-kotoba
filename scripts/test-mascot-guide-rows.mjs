#!/usr/bin/env node
// Cycle 507 (UI overhaul stage 17): mascot/combat guide summaries
// showed a second line/note while closed. collapsibleGuideHtml now
// keeps one summary line and moves the rest into the fold.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
for (const token of ['guide-note-row', "head.indexOf('<br>')",
  'card-ex', 'const cutAt', '${head}</span>']) {
  assert.ok(ui.includes(token), `guide fold token: ${token}`);
}
// All 8 mascot guides still render through the shared helper.
for (const cls of ['level-guide-summary', 'xp-guide-summary',
  'stamp-guide-summary', 'yen-guide-summary', 'streak-guide-summary',
  'pur-guide-summary', 'bond-guide-summary', 'pet-skill-summary']) {
  assert.ok(ui.includes(cls), `mascot guide: ${cls}`);
}
assert.ok(css.includes('.guide-note-row{'), 'guide note css');
console.log('test-mascot-guide-rows: PASS');
