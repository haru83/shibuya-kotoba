#!/usr/bin/env node
// Cycle 715: debounced panel searches (map / learn / bag / quest /
// mobdex) re-render and recreate their input, then restored focus
// with the caret forced to the end. Editing the middle of a query
// therefore jumped the caret, and the next keystrokes landed at
// the end. The exact selection must be captured at commit time
// and restored (clamped) on the recreated input; form submits
// must restore focus + selection the same way.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Selection capture / restore helpers.
assert.ok(study.includes('function searchSelection(input)'), 'capture helper');
assert.ok(study.includes('function restoreSearchSelection(input, selection)'),
  'restore helper');
assert.ok(study.includes('start: input.selectionStart'), 'captures start');
assert.ok(study.includes('end: input.selectionEnd'), 'captures end');
assert.ok(study.includes("direction: input.selectionDirection || 'none'"),
  'captures direction');
assert.ok(study.includes('const clamp = (n) => Math.max(0, Math.min(len,'),
  'restore clamps to recreated value length');
assert.ok(study.includes('input.setSelectionRange(start, end,'),
  'restore applies exact selection, not end-of-value');

// No surface may force the caret to the end after a search render.
assert.ok(!study.includes(
  'nextEl.setSelectionRange(nextEl.value.length, nextEl.value.length)'),
  'no forced end caret (map/learn)');
assert.ok(!study.includes('nextEl.setSelectionRange(end, end)'),
  'no forced end caret (rpg searches)');

// Debounce + flush pass the selection captured at commit time.
assert.equal(
  study.split('commit(input.value, searchSelection(input))').length - 1, 2,
  'debounce and flush both capture selection');

// All five debounced surfaces restore through the helper:
// map, learn, and bag/quest/mobdex via rpgSearchCommit.
for (const wiring of [
  "restoreSearchSelection(\n          mapDialogBody.querySelector('#map-search-input'), selection); // cycle 715",
  "restoreSearchSelection(\n        phoneBody.querySelector('#learn-search-input'), selection); // cycle 715",
  'restoreSearchSelection(\n          rpgDialogBody.querySelector(selector), selection); // cycle 715',
  '(value, selection) => {\n        mapQuery = value;',
  '(value, selection) => {\n      learnQuery = value;',
  '(setQuery, selector) => (value, selection) => {',
]) assert.ok(study.includes(wiring), `wiring: ${wiring.slice(0, 60)}`);

// Form submits (map / learn / bag) capture before render and
// restore focus + selection instead of dropping both.
for (const wiring of [
  'const selection = searchSelection(mapSearchInput); // cycle 715',
  'const selection = searchSelection(sInput); // cycle 715',
  'const selection = searchSelection(bagSearchInput); // cycle 715',
  "restoreSearchSelection(\n          rpgDialogBody.querySelector('#bag-search-input'), selection); // cycle 715",
]) assert.ok(study.includes(wiring), `submit wiring: ${wiring.slice(0, 60)}`);

console.log('test-search-caret-preserve: PASS');
