#!/usr/bin/env node
// Cycle 501 (user feedback, UI overhaul stage 11): word codex cards
// were always-on text; now compact tap rows, example/actions in the
// fold, seen/silhouette locks kept, guide notes folded, ruby queue.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

for (const token of ['vocab-row-wrap', 'quest-row vocab-row',
  "row('codex-seen'", "row('codex-silhouette'", "row('codex-collected'",
  'sentenceRubyHtml(w.word, w.reading)',
  // Cycle 511: guide note moved into the collection pill row fold.
  'collection-guide-row']) {
  assert.ok(ui.includes(token), `vocab row token: ${token}`);
}
for (const id of ['btn-srs-quick', 'btn-say', 'btn-codex-reveal',
  'btn-seen-words-add', 'btn-beginner-add']) {
  assert.ok(ui.includes(id), `handler kept: ${id}`);
}
for (const gone of ['phone-card codex-seen', 'phone-card codex-silhouette',
  'card-jp codex-q', '${Study.escapeHtml(w.word)}(${Study.escapeHtml(w.reading)})']) {
  assert.ok(!ui.includes(gone), `text card removed: ${gone}`);
}
assert.ok(css.includes('.vocab-row'), 'vocab row css');
console.log('test-vocab-codex-rows: PASS');
