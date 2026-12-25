#!/usr/bin/env node
// Cycle 510 (UI overhaul stage 20): home word-of-the-day, streak
// repair banner and daily quests were always-expanded text cards.
// One-line pill rows now; example/actions/descriptions in the fold,
// quest claim stays one tap in the summary without toggling it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
for (const row of ['home-wotd-row', 'home-quest-row', 'home-repair-row']) {
  assert.ok(ui.includes(`quest-row ${row}`), `home row: ${row}`);
}
assert.ok(!ui.includes('phone-card wotd-card'), 'old wotd card gone');
assert.ok(!ui.includes('phone-card repair-banner'), 'old repair card gone');
assert.ok(ui.includes('id="btn-wotd-speak"') && ui.includes('id="btn-wotd-srs"'), 'wotd actions kept');
assert.ok(ui.includes('btn-claim-quest" data-qid='), 'claim button kept');
assert.ok(ui.includes('e.stopPropagation();'), 'claim does not toggle fold');
assert.ok(css.includes('.home-wotd-row{') || css.includes('.home-wotd-row,'), 'home row css');
assert.ok(en.includes('일 스트릭 복구 퀘스트'), 'en repair label');
console.log('test-home-rows: PASS');
