#!/usr/bin/env node
// Cycle 517 (UI overhaul stage 27): quest tab ending/NG+ card,
// empty-state cards and main-story inner cards were always-open
// text cards. One-line pill rows/folds now; handlers kept.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
assert.ok(ui.includes('<details class="ending-row-wrap">'), 'ending fold');
assert.ok(ui.includes('class="quest-row ending-row"'), 'ending pill row');
assert.ok(!ui.includes('<div class="rpg-card-head"><strong>${ico(\'trophy\')} 시부야 해방 엔딩</strong></div>'), 'no always-open ending card');
for (const id of ['btn-ngplus', 'btn-ending-replay', 'ngplus-note']) {
  assert.ok(ui.includes(`id="${id}"`), id + ' kept');
}
assert.ok(ui.includes("querySelector('#btn-ngplus')"), 'ngplus handler kept');
assert.ok(ui.includes("querySelector('#btn-ending-replay')"), 'replay handler kept');
assert.equal((ui.match(/quest-empty-row/g) || []).length, 3, 'three empty rows');
assert.ok(!ui.includes('rpg-card quest-filter-empty'), 'no filter empty card');
assert.ok(ui.includes('<div class="main-story-guide-row"><strong>'), 'story inner simple row');
assert.ok(!ui.includes('rpg-card main-story-guide-row'), 'no story inner card');
for (const cls of ['.ending-row', '.quest-empty-row', '.main-story-guide-row']) {
  assert.ok(css.includes(cls), cls + ' css');
}
console.log('test-quest-ending-rows: PASS');
