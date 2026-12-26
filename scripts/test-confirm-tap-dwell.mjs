#!/usr/bin/env node
// Cycle 686: two-tap confirms (save import overwrite / restore,
// custom-word delete, review postpone, NG+ start) armed and
// confirmed on the same button with no dwell, so one double-tap
// confirmed before the "정말" label could be read.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Pure core behaviour, extracted from game.js markers.
const core = game.split('/*CONFIRM-TAP-CORE-START*/')[1]
  .split('/*CONFIRM-TAP-CORE-END*/')[0];
const confirmTapAllowed = new Function(core + '; return confirmTapAllowed;')();
assert.equal(confirmTapAllowed(1000, 1000), false, 'same tap');
assert.equal(confirmTapAllowed(1000, 1300), false, 'double-tap');
assert.equal(confirmTapAllowed(1000, 1599), false, 'just under dwell');
assert.equal(confirmTapAllowed(1000, 1600), true, 'dwell met');
assert.equal(confirmTapAllowed(0, 5000), true, 'unarmed epoch passes time only');

// game.js wirings: import + restore.
for (const token of [
  'pendingImportArmedAt = performance.now(); // cycle 686',
  'if (!confirmTapAllowed(pendingImportArmedAt, performance.now())) return true;',
  'pendingRestoreArmedAt = performance.now(); // cycle 686',
  'if (!confirmTapAllowed(pendingRestoreArmedAt, performance.now())) return;'])
  assert.ok(game.includes(token), 'game wiring: ' + token);
// study-ui wirings: deck delete + postpone + NG+.
for (const token of [
  'customDeleteArmedAt = performance.now(); // cycle 686',
  'if (!confirmTapAllowed(customDeleteArmedAt, performance.now())) return; // cycle 686',
  'if (!confirmTapAllowed(postponeArmed.at, performance.now())) return; // cycle 686',
  'if (!confirmTapAllowed(armedAt, performance.now())) return; // cycle 686'])
  assert.ok(study.includes(token), 'study wiring: ' + token);
console.log('test-confirm-tap-dwell: PASS');
