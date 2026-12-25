#!/usr/bin/env node
// Cycle 506 (UI overhaul stage 16): writing history was up to 20
// always-open text cards. Now one-line tap rows + summary chips;
// listen/share/delete actions stay in the fold.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
for (const token of ['writing-row-wrap', 'quest-row writing-row',
  'writing-chips', '누적 작문 ${wg.total}회',
  '오늘 전액 보상 ${wg.fullLeft}/${wg.fullCap}회',
  'data-writing-listen', 'data-writing-share', 'data-writing-delete',
  'id="diary-write-form"', 'id="btn-write-prompt-shuffle"']) {
  assert.ok(ui.includes(token), `writing row token: ${token}`);
}
assert.ok(!ui.includes('writing-history-card'), 'history card removed');
assert.ok(!ui.includes('writing-guide-summary'), 'summary paragraph removed');
assert.ok(css.includes('.writing-row{'), 'writing row css');
assert.ok(en.includes('"최근 작문 기록": "Recent writing"'), 'en recent writing');
console.log('test-writing-rows: PASS');
