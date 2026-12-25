#!/usr/bin/env node
// Cycle 500 (user feedback, UI overhaul stage 10): deck management
// rows were always-on text with four note paragraphs; now compact
// tap rows, detail/actions in the fold, notes in one "자세히" fold.
// Anime vocab chip parenthesized reading becomes ruby.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

for (const token of ['deck-row-wrap', 'quest-row deck-row',
  'sentenceRubyHtml(card.word, card.reading)',
  'sentenceRubyHtml(v.word, v.reading)',
  'deck-head-details"><summary>자세히</summary><div class="card-ex">보류한 카드는']) {
  assert.ok(ui.includes(token), `deck row token: ${token}`);
}
// Handler classes and ids preserved.
for (const id of ['btn-deck-suspend', 'btn-deck-edit', 'btn-deck-delete',
  'deck-search-input', 'btn-custom-word-add', 'btn-custom-list-add',
  'btn-anki-export', 'btn-deck-manage']) {
  assert.ok(ui.includes(id), `handler kept: ${id}`);
}
// Old always-on rows/notes gone.
for (const gone of ['deck-row-main', 'deck-reading', 'deck-meaning',
  'deck-state', '<p class="deck-note">보류한 카드',
  '<p class="deck-note">게임 밖에서',
  '<p class="deck-note">단어 목록을',
  '<p class="deck-note">모은 카드를',
  '(${Study.escapeHtml(v.reading)})']) {
  assert.ok(!ui.includes(gone), `text card removed: ${gone}`);
}
assert.ok(css.includes('.deck-row-wrap'), 'deck row css');
console.log('test-deck-rows: PASS');
