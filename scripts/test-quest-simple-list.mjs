#!/usr/bin/env node
// Cycle 493 (user feedback, UI overhaul stage 3): simple quest list.
// Quests were full text cards stacked with every detail visible; now
// each quest is one clean row (status dot, title, type/progress) and
// tapping expands the existing detail card. First ready quest starts
// expanded so claiming stays one tap away.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

for (const token of ['questExpandedId', 'data-quest-toggle', 'quest-row-list',
  'quest-row-dot', 'quest-row-chevron', 'quest-row-detail', 'aria-expanded',
  "e.state === 'ready'"]) {
  assert.ok(ui.includes(token), `simple quest list token: ${token}`);
}
// Cycle 552: note is read-only; accept/complete moved to NPC dialogue.
assert.ok(!ui.includes('btn-q-accept'), 'note accept removed');
assert.ok(!ui.includes('btn-q-complete'), 'note complete removed');
// Detail actions survive inside the expanded card.
for (const token of ['btn-q-go', '의뢰인에게 안내',
  'btn-q-story', 'btn-q-tts', 'quest-chain-chip', 'quest-state-chip',
  'quest-search-input', 'main-story-guide-summary']) {
  assert.ok(ui.includes(token), `quest detail/filter preserved: ${token}`);
}
// Summary line removed; sections render rows, not bare card stacks.
assert.ok(!ui.includes('quest-filter-result'), 'filter result summary removed');
assert.ok(!ui.includes('shown.map((e) => e.html).join'), 'bare card stack removed');
assert.ok(ui.includes('shown.map(questRowHtml).join'), 'sections render quest rows');
// AC-style row CSS with status dots and night theme.
for (const token of ['.quest-row {', '.quest-row.ready .quest-row-dot',
  '.quest-row.active .quest-row-dot', '.quest-row.done',
  'body.theme-night .quest-row']) {
  assert.ok(css.includes(token), `quest row CSS token: ${token}`);
}
console.log('test-quest-simple-list: PASS');
