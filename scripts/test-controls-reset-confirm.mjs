#!/usr/bin/env node
// Cycle 698: the plain "기본값으로" button reset every control and
// accessibility setting (lefty, reduce-motion, font step, volumes,
// voice rate) on one tap with no undo. It now arms first (정말
// 기본값으로, 600ms dwell, 6s expiry), like cycles 686-697.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const handler = game.split("btnControlsReset.addEventListener('click'")[1];
assert.ok(handler, 'reset handler exists');
const resetAt = handler.indexOf('normalizeControlsSettings(null)');
assert.ok(handler.indexOf('let controlsResetArmedAt = 0') < resetAt,
  'arm state before reset');
assert.ok(handler.indexOf("'정말 기본값으로'") < resetAt,
  'arm label before reset');
assert.ok(handler.indexOf(
  'confirmTapAllowed(controlsResetArmedAt, performance.now())') < resetAt,
  '600ms dwell before reset');
assert.ok(handler.indexOf(
  'performance.now() - controlsResetArmedAt > 6000') < resetAt,
  'arm expires in 6s');
// Confirming clears the arm and restores the plain label.
assert.ok(handler.indexOf('controlsResetArmedAt = 0;') < resetAt,
  'arm cleared before reset');
assert.ok(handler.includes("btnControlsReset.textContent = '기본값으로';"),
  'label restored');

assert.ok(en.includes('"정말 기본값으로": "Really Reset to Defaults"'),
  'en label');
console.log('test-controls-reset-confirm: PASS');
