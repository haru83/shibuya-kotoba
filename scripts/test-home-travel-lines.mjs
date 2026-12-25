#!/usr/bin/env node
// Cycle 504 (user feedback, UI overhaul stage 14): home fast-travel
// buttons were title+long-description cards; now one-line pill rows
// (name + unlock tag + chevron), village names carry ruby readings,
// and the word-of-the-day example shows ruby with the translation on
// its own line instead of parentheses.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
const dests = ['rpg-hub', 'outskirts', 'asakusa', 'kyoto', 'osaka',
  'okinawa', 'sapporo', 'dungeon', 'combat', 'fullmap', 'world', 'purge'];
for (const d of dests) {
  assert.ok(ui.includes(`class="travel-btn travel-line" data-travel="${d}"`),
    `travel line kept: ${d}`);
}
for (const token of ['<ruby>浅草<rt>あさくさ</rt></ruby>',
  '<ruby>京都<rt>きょうと</rt></ruby>',
  '<ruby>大阪<rt>おおさか</rt></ruby>',
  '<ruby>沖縄<rt>おきなわ</rt></ruby>',
  '<ruby>札幌<rt>さっぽろ</rt></ruby>',
  "'빠른 이동' : '해금 필요'",
  '<div class="card-ex">${quizTextHtml(wotd.exampleJa)}</div>']) {
  assert.ok(ui.includes(token), `home line token: ${token}`);
}
for (const gone of ['NPC 퀘스트 수주, 카타나 강화',
  '긴자선 전철 빠른 이동 · 가미나리몬',
  '스타듀밸리식 층별 채굴',
  '(${Study.escapeHtml(wotd.exampleKo)})']) {
  assert.ok(!ui.includes(gone), `description card removed: ${gone}`);
}
assert.ok(css.includes('.travel-line'), 'travel line css');
assert.ok(en.includes('"해금 필요": "Unlock needed"'), 'en unlock tag');
console.log('test-home-travel-lines: PASS');
