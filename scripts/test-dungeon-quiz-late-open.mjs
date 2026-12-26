#!/usr/bin/env node
// Cycle 604: a late-arriving dungeon/delivery quiz (lazy UI load +
// deferred datasets) overwrote whatever dialogue was open and could
// pay rewards after the player left the dungeon/shop or changed
// floors. The opener must revalidate caller context and defer while
// the encounter dialog is occupied.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const ui = read('game/js/study-ui.js');
const seg = ui.slice(ui.indexOf('function openDungeonQuizModal('), ui.indexOf('// --- GLOBAL BINDINGS ---'));

assert.ok(seg.includes('opts.isStillValid'), 'validity callback consulted');
assert.ok((seg.match(/if \(!stillValid\(\)\) return;/g) || []).length >= 2,
  'validity checked before and after dataset load');
assert.ok(seg.includes('if (encounterDialog.open)'), 'occupied dialog defers');
assert.ok(seg.includes('_deferAttempt: attempt + 1'), 'deferral retries');
assert.ok(seg.includes('attempt < 40'), 'deferral capped');
assert.ok(seg.indexOf('if (encounterDialog.open)') < seg.indexOf('encounterQuizActive = true;'),
  'deferral happens before claiming the dialog');

const game = read('game/js/game.js');
assert.ok((game.match(/isStillValid:/g) || []).length >= 4,
  'delivery/chest/shrine/elevator callers pass validity');
assert.ok(game.includes("state.mode === 'interior' && state.activeShop"),
  'delivery validity pins shop');
assert.ok((game.match(/state\.mode === 'dungeon'/g) || []).length >= 3,
  'dungeon callers pin mode/dungeon/floor');

console.log('test-dungeon-quiz-late-open: OK');
