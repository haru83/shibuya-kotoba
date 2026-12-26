#!/usr/bin/env node
// Cycle 680: the death modal appears mid-combat while the player is
// still tapping attack/dash, so an in-flight tap could answer the
// death quiz (usually wrong, losing the fee-halving chance) or hit
// retry/town and settle the fee before the quiz is read. Dialogue,
// parry and ougi choices got this guard in cycles 677/679; the
// death modal was the remaining combat-appearing choice surface.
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

// In-flight combat tap right after the modal opens: blocked.
assert.equal(choiceClickAllowed(1000, 1200, 1, true), false);
// Tap that started before the modal existed (never armed the
// button itself): blocked even seconds later.
assert.equal(choiceClickAllowed(1000, 4000, 1, false), false);
// A fresh tap on the button after the opening window counts.
assert.equal(choiceClickAllowed(1000, 4000, 1, true), true);
// Keyboard clicks (detail 0) pass the time guard alone.
assert.equal(choiceClickAllowed(1000, 4000, 0, false), true);

// Wiring: timestamp + armed flags reset per modal open, quiz
// choices and both settlement buttons arm on their own
// pointerdown and guard click.
assert.ok(game.includes('deathOpenedAt = performance.now();'),
  'open timestamp recorded');
assert.ok(game.includes(
  'deathChoiceArmed = choiceClickAllowed(deathOpenedAt, performance.now(), 1, true);'),
  'quiz choice pointerdown arms');
assert.ok(game.includes(
  'if (!choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathChoiceArmed)) return;'),
  'quiz choice click guarded');
assert.ok(game.includes(
  'if (!choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathRetryArmed)) return;'),
  'retry click guarded');
assert.ok(game.includes(
  'if (!choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathTownArmed)) return;'),
  'town click guarded');
// Guards must run before quiz accounting and fee settlement.
const choiceBlock = game.slice(game.indexOf('let deathChoiceArmed = false;'));
assert.ok(choiceBlock.indexOf('deathChoiceArmed)) return;') <
  choiceBlock.indexOf('deathCtx.quizDone = true;'),
  'choice guard precedes quiz accounting');
const retryBlock = game.slice(game.indexOf('btnDeathRetry.addEventListener'));
assert.ok(retryBlock.indexOf('deathRetryArmed)) return;') <
  retryBlock.indexOf('resolveDeath(true);'),
  'retry guard precedes settlement');
console.log('test-death-modal-ghost-click: PASS');
