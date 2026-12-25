#!/usr/bin/env node
// Cycle 511 (UI overhaul stage 21): vocab codex head, beginner
// track and collection guide were always-expanded text cards
// above the word rows. One-line pill rows now; bars,
// explanations and actions in the fold, handlers kept.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
for (const row of ['vocab-head-row', 'beginner-track-row', 'collection-guide-row']) {
  assert.ok(ui.includes(`quest-row ${row}`) || ui.includes(`vocab-head-row ${row}`), `vocab head row: ${row}`);
}
assert.ok(!ui.includes('phone-card-head"><strong>단어 도감 수집'), 'old vocab codex head card gone');
assert.ok(!ui.includes('phone-card beginner-track-card'), 'old beginner card gone');
assert.ok(!ui.includes('phone-card word-collection-guide-summary'), 'old collection guide card gone');
for (const id of ['btn-codex-reveal', 'btn-beginner-add', 'btn-seen-words-add']) {
  assert.ok(ui.includes(`id="${id}"`), `action kept: ${id}`);
}
assert.ok(ui.includes('beginner.nextWords.map((w) => sentenceRubyHtml(w.word, w.reading))'), 'beginner next words ruby');
assert.ok(css.includes('.vocab-head-row{'), 'vocab head row css');
assert.ok(en.includes('Seen only ${collectionGuide.seenOnly}'), 'en collection sub');
console.log('test-vocab-head-rows: PASS');
