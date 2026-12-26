#!/usr/bin/env node
// Cycle 679: the ougi chip modal opens on a 550ms long-press while
// the finger is still down, so releasing it could click the chip
// rendered under the finger and count a wrong pick (pending fail +
// decayed reward) the player never chose. Dialogue/parry choices
// got this guard in cycle 677; ougi chips were the remaining
// pointerdown-opened choice surface.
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

// Long-press release right after open: blocked even if armed.
assert.equal(choiceClickAllowed(1000, 1200, 1, true), false);
// Held long-press released seconds later over a chip: the chip
// never got its own pointerdown, so still blocked.
assert.equal(choiceClickAllowed(1000, 4000, 1, false), false);
// A fresh tap on the chip after the opening window counts.
assert.equal(choiceClickAllowed(1000, 4000, 1, true), true);
// Keyboard clicks (detail 0) pass the time guard alone.
assert.equal(choiceClickAllowed(1000, 4000, 0, false), true);

// Wiring: timestamp set per modal open (later tokens undelayed),
// each rendered chip arms on its own pointerdown and guards click.
assert.ok(game.includes('ougiOpenedAt = performance.now();'),
  'open timestamp recorded');
assert.ok(game.includes(
  'ougiArmed = choiceClickAllowed(ougiOpenedAt, performance.now(), 1, true);'),
  'chip pointerdown arms');
assert.ok(game.includes(
  'if (!choiceClickAllowed(ougiOpenedAt, performance.now(), e.detail, ougiArmed)) return;'),
  'chip click guarded');
// The guard must run before any wrong-pick accounting.
const chipBlock = game.slice(game.indexOf('let ougiArmed = false;'));
assert.ok(chipBlock.indexOf('ougiArmed)) return;') <
  chipBlock.indexOf('ougiWrongCount++;'),
  'guard precedes wrong-count');
console.log('test-ougi-chip-ghost-click: PASS');
