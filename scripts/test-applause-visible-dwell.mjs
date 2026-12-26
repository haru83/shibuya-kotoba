#!/usr/bin/env node
// Cycle 682: chest applause overlay, quiz-correct celebration and
// quest-claim highlight removed themselves via bare setTimeout, so
// hiding the page right after the moment erased them unseen.
// They now use the visible dwell timer (toast 238 / word card 681).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

assert.ok(game.includes('const chestApplauseDwell = registerVisibleDwellTimer(() => {'),
  'chest applause dwell registered');
assert.ok(game.includes('chestApplauseDwell.start(2100);'), 'applause starts visible dwell');
const applauseBlock = game.slice(game.indexOf('function spawnChestApplauseOverlay'),
  game.indexOf('function spawnDungeonRewardVfx'));
assert.ok(!applauseBlock.includes('setTimeout'), 'applause no bare setTimeout removal');
assert.ok(game.includes('    registerVisibleDwellTimer,\n'), 'dwell registrar exposed for study-ui');

assert.ok(study.includes('visibleDwellRemove(wrap, 1750);'), 'quiz celebration uses visible dwell');
assert.ok(!study.includes('setTimeout(() => wrap.remove(), 1750)'), 'celebration bare timeout gone');
assert.ok(study.includes('questClaimHighlightDwell.start(2600);'), 'claim highlight uses visible dwell');
assert.ok(!study.includes("setTimeout(() => claimBtns.forEach"), 'highlight bare timeout gone');
// Single registered dwell per surface (no per-celebration leak).
assert.equal((study.match(/quizCelebrationDwell = reg\(/g) || []).length, 1,
  'one celebration dwell registered lazily');

console.log('test-applause-visible-dwell: PASS');
