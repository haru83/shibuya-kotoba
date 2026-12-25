#!/usr/bin/env node
// Cycle 502 (user feedback, UI overhaul stage 12): grammar, idiom
// and bookmark cards were always-on text; now compact tap rows with
// comparison/origin/example, actions and quiz slot in the fold, and
// codex head notes folded behind 자세히.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
for (const token of ['codex-row-wrap', 'quest-row vocab-row codex-row',
  'bookmark-row-wrap', "btn.closest('.codex-row-wrap, .phone-card')",
  'deck-head-details"><summary>자세히</summary><div class="card-ex">카드 아래 퀴즈',
  'deck-head-details"><summary>자세히</summary><div class="card-ex">미완료 레슨']) {
  assert.ok(ui.includes(token), `codex row token: ${token}`);
}
for (const id of ['btn-grammar-srs', 'btn-idiom-srs', 'btn-codex-quiz',
  'btn-bm-open', 'btn-bm-remove', 'codex-quiz-slot']) {
  assert.ok(ui.includes(id), `handler kept: ${id}`);
}
for (const gone of ['phone-card bookmark-card',
  '<small class="card-muted-note">카드 아래 퀴즈',
  '<small class="card-muted-note">미완료 명대사']) {
  assert.ok(!ui.includes(gone), `text card removed: ${gone}`);
}
assert.ok(css.includes('.codex-row'), 'codex row css');
console.log('test-codex-rows: PASS');
