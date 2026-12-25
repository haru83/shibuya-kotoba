#!/usr/bin/env node
// Cycle 505 (UI overhaul stage 15): review complete/empty screens
// showed long paragraphs plus always-open weekly/weakness boxes.
// Now status chips + folded details; weekly claim stays one-tap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
for (const token of ['review-done-chips', '남은 복습 ${moreDue}개',
  '복습 덱 ${allCount}개', 'review-detail-fold',
  'return w.claimable ? weeklyBox',
  '<summary>답안 기록 ${w.total}개 · 정답률 ${w.accuracy}%</summary>',
  'id="btn-review-done"', 'id="btn-seed-more"', 'id="btn-weekly-claim"']) {
  assert.ok(ui.includes(token), `review done token: ${token}`);
}
for (const gone of ['현재 내 복습 덱에 ${allCount}개 단어가 관리되고 있습니다',
  '오늘·다음 주 예정량을 보고 여유가 있을 때']) {
  assert.ok(!ui.includes(gone), `long paragraph removed: ${gone}`);
}
assert.ok(css.includes('.review-done-chips'), 'chips css');
assert.ok(en.includes('"남은 복습": "Reviews left"'), 'en reviews left');
console.log('test-review-done-rows: PASS');
