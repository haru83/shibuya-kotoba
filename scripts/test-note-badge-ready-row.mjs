#!/usr/bin/env node
// Cycle 556 (UI audit P1-2): the note badge counts quests ready to
// report, so home must show them and lead to the giver -- before,
// no phone tab reached the quest board and the badge dead-ended.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const ui = read('game/js/study-ui.js');
const engine = read('game/js/study-engine.js');
const css = read('game/css/style.css');
const en = read('game/js/locales/en.js');
// Badge source and home surface agree on ready quests.
assert.ok(engine.includes('getActiveQuests().filter((q) => q.ready).length'), 'badge counts ready');
assert.ok(ui.includes('home-ready-row'), 'home ready row');
assert.ok(ui.includes('data-ready-qid'), 'ready row carries quest id');
assert.ok(ui.includes('보고 가능'), 'ready tag');
// Tap closes the note and guides to the giver; no report-in-note.
assert.ok(ui.includes('guideToQuest(btn.dataset.readyQid)'), 'tap guides');
assert.ok(ui.includes('function guideToQuest'), 'shared guidance helper');
// Quest board reuses the same guidance (no drift).
assert.ok(ui.includes('guideToQuest(b.dataset.qid)'), 'board reuses helper');
assert.equal((ui.match(/townKo.*에게 가서 보고하세요/g) || []).length, 1, 'single town-report toast');
assert.ok(css.includes('.home-ready-row'), 'row css');
assert.ok(en.includes('tap for guidance'), 'en translation');
console.log('test-note-badge-ready-row: PASS');
