#!/usr/bin/env node
// Cycle 499 (user feedback, UI overhaul stage 9): monster dex,
// achievement and combat-guide surfaces were always-on text cards;
// now compact tap rows, detail in the fold.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

for (const token of ['mobdex-row-wrap', 'quest-row mobdex-row',
  'sentenceRubyHtml(m.nameJa, m.reading)',
  'sentenceRubyHtml(drop.nameJa, drop.reading)',
  'ach-row-wrap', 'quest-row ach-row', 'card.open = true',
  'details class="combat-guide-row"', 'details class="element-guide-row"',
  'details class="buff-guide-row"', 'details class="recovery-guide-row"',
  'mobdex-row-list', 'ach-row-list']) {
  assert.ok(ui.includes(token), `dex/ach/combat row token: ${token}`);
}
// Handler classes, ids and jump keys preserved.
for (const id of ['btn-mob-habitat', 'btn-mob-word', 'btn-ach-title',
  'data-ach-jump=', 'id="ach-card-${r.def.id}"', 'ach-near-row',
  'mobdex-search-input']) {
  assert.ok(ui.includes(id), `handler kept: ${id}`);
}
// Old text cards gone.
for (const gone of ['rpg-card mobdex-card', 'rpg-card combat-guide-row',
  'rpg-card element-guide-row', 'rpg-card buff-guide-row',
  'rpg-card recovery-guide-row',
  '행을 누르면 해당 업적 카드로 이동해요']) {
  assert.ok(!ui.includes(gone), `text card removed: ${gone}`);
}
assert.ok(css.includes('.mobdex-row'), 'mobdex row css');
assert.ok(css.includes('.ach-card-highlight .ach-row'), 'ach highlight css');
console.log('test-dex-ach-combat-rows: PASS');
