#!/usr/bin/env node
// Cycle 497 (user feedback, UI overhaul stage 7): menu board and
// display shelf were the last always-on text cards; now compact
// tap rows, regular/affinity as chips + details fold.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

for (const token of ['function shopStatusHtml', 'function regularChip',
  'function affinityChip', 'quest-row menu-row btn-menu-item',
  'const shelfRow =', 'shelf-row-btn', 'sentenceRubyHtml(it.word, it.reading)',
  'sentenceRubyHtml(wotd.word, wotd.reading)']) {
  assert.ok(ui.includes(token), `board/shelf row token: ${token}`);
}
// Action ids/handlers preserved.
for (const id of ['btn-slot-night', 'btn-slot-wotd', 'btn-slot-due',
  'btn-slot-sil', 'btn-board-open-shop']) {
  assert.ok(ui.includes(id), `action id kept: ${id}`);
}
// Old text cards + explainer lines gone.
for (const gone of ['function regularLine(', 'function affinityLine(',
  '탭하면 발음과 함께 도감에 등록돼요', '시부야 거리 자판기 특가',
  '복습할 때가 된 단어가 진열돼 있어요', '실루엣 슬롯이 비어 있어요']) {
  assert.ok(!ui.includes(gone), `text card removed: ${gone}`);
}
for (const key of ['"밤의 추천"', '"전부 모았어요!"', '"복습 기한인 단어가 없어요"']) {
  assert.ok(en.includes(key), `en entry: ${key}`);
}
assert.ok(css.includes('.shelf-row-btn'), 'shelf row css');
console.log('test-board-shelf-rows: PASS');
