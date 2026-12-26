#!/usr/bin/env node
// Cycle 677: dialogue opens on the context button's pointerdown
// and the parry modal appears on a timer mid-combat, so a tap
// already in flight could auto-answer the choice under the
// finger (dungeon quizzes got this guard in cycle 403).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const core = game.slice(
  game.indexOf('/*CHOICE-CLICK-CORE-START*/'),
  game.indexOf('/*CHOICE-CLICK-CORE-END*/'));
const choiceClickAllowed = new Function(`${core}; return choiceClickAllowed;`)();

// Opening gesture window: nothing counts, armed or not.
assert.equal(choiceClickAllowed(1000, 1100, 1, true), false);
assert.equal(choiceClickAllowed(1000, 1449, 0, false), false);
// After the window: pointer clicks need their own armed pointerdown.
assert.equal(choiceClickAllowed(1000, 2000, 1, false), false);
assert.equal(choiceClickAllowed(1000, 2000, 1, true), true);
// Keyboard/programmatic clicks (detail 0) pass the time guard alone.
assert.equal(choiceClickAllowed(1000, 2000, 0, false), true);

// Both surfaces wire the guard.
assert.ok(game.includes('choiceClickAllowed(dlgOpenedAt, performance.now(), e.detail, dlgArmed)'),
  'dialogue choices guarded');
assert.ok(game.includes('choiceClickAllowed(parryOpenedAt, performance.now(), e.detail, parryArmed)'),
  'parry choices guarded');
assert.ok(game.includes('_choiceClickAllowed: choiceClickAllowed'),
  'pure helper exported for tests');
console.log('test-choice-ghost-click: PASS');
