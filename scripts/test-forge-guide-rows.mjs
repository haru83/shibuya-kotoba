#!/usr/bin/env node
// Cycle 498 (user feedback, UI overhaul stage 8): phone forge tab
// banner + ramen card and the guide cards were always-on text
// cards; now compact tap rows, detail in the fold.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

for (const token of ['const forgeRow =', 'forge-row-wrap', 'forge-row-detail',
  'ramen-row', 'guide-row-summary', 'guide-row-detail',
  'sentenceRubyHtml(w.nameJa, w.reading)',
  'sentenceRubyHtml(it.nameJa, it.reading)',
  "sentenceRubyHtml('一蘭', 'いちらん')",
  'card.open = true']) {
  assert.ok(ui.includes(token), `forge/guide row token: ${token}`);
}
// Handler classes, ids and jump keys preserved.
for (const id of ['btn-shop-order-ramen', 'btn-forge-w', 'btn-goto-shop',
  'btn-forge-travel', 'btn-go-outskirts',
  'data-forge-key="weapon:${w.id}"', 'data-forge-key="recipe:${r.id}"']) {
  assert.ok(ui.includes(id), `handler kept: ${id}`);
}
// Old banner/text cards gone.
for (const gone of ['shop-catalog-banner', 'rpg-card forge-card',
  '시부야 라멘집에 방문해 주문할 수 있어요',
  '조건에 맞는 카드가 없어요']) {
  assert.ok(!ui.includes(gone), `text card removed: ${gone}`);
}
for (const key of ['"라멘 버프"', '"카타나 대장간"',
  '"HP 100% · 공격 +20% · 드롭 +15% (5분)"']) {
  assert.ok(en.includes(key), `en entry: ${key}`);
}
assert.ok(css.includes('.forge-row-detail'), 'forge row css');
assert.ok(css.includes('.home-guide:not([open]) .daily-reward-summary span'),
  'guide summary collapses to one line');
console.log('test-forge-guide-rows: PASS');
