#!/usr/bin/env node
// Cycle 503 (user feedback, UI overhaul stage 13): level-test guide
// folded behind 자세히; JLPT/retention/new-limit/session/easy-day/
// postpone/stats are compact tap rows showing the current value,
// controls and explanations in the fold. Postpone stays open while
// armed so the confirm tap is reachable after re-render.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
for (const token of ['setting-row-wrap', 'quest-row setting-row',
  "settingSummary('target', '목표 JLPT 난이도', `${p.jlptLevel}`)",
  "settingSummary('repeat', '목표 기억률'",
  "settingSummary('star', '하루 신규 단어'",
  "settingSummary('repeat', '복습 세션 크기'",
  "settingSummary('moon', '쉬는 요일', `${easyLabel}`)",
  "settingSummary('moon', '복습 일정 미루기'",
  "postponeArmed.until > Date.now() ? ' open' : ''",
  'deck-head-details"><summary>자세히</summary>']) {
  assert.ok(ui.includes(token), `setting row token: ${token}`);
}
for (const id of ['btn-phone-leveltest', 'jlpt-opt', 'retention-opt',
  'newlimit-opt', 'sessionsize-opt', 'easyday-opt', 'postpone-opt']) {
  assert.ok(ui.includes(id), `handler kept: ${id}`);
}
for (const gone of ["<strong>${ico('target')} 목표 JLPT 난이도</strong>",
  '<div class="phone-card">\n        <strong>${ico(\'chart\')} 내 시부야 학습 통계</strong>' ]) {
  assert.ok(!ui.includes(gone), `text card removed: ${gone}`);
}
assert.ok(css.includes('.setting-row'), 'setting row css');
assert.ok(en.includes('"자세히": "Details"'), 'en details label');
console.log('test-setting-rows: PASS');
