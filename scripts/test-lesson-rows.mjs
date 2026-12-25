#!/usr/bin/env node
// Cycle 508 (UI overhaul stage 18): keigo/anime/diary lesson lists
// were two-line travel buttons with plain kanji titles. They now use
// the one-line pill row grammar with ruby titles; modal open and
// sibling bookmark handlers are unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
for (const cls of ['btn-open-keigo', 'btn-open-anime', 'btn-open-diary']) {
  assert.ok(ui.includes(`quest-row lesson-row ${cls}`), `lesson row: ${cls}`);
  assert.ok(!ui.includes(`travel-btn ${cls}`), `old travel btn gone: ${cls}`);
}
assert.ok(ui.includes('sentenceRubyHtml(a.quoteJa, a.quoteReading)'), 'anime ruby');
assert.ok(ui.includes('quizTextHtml(d.title)'), 'diary ruby');
assert.ok((ui.match(/lesson-row-wrap/g) || []).length >= 3, 'three wraps');
assert.ok(css.includes('.lesson-row{'), 'lesson row css');
console.log('test-lesson-rows: PASS');
