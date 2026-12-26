#!/usr/bin/env node
// Cycle 726: sequential chip picks (chant strip / ougi modal)
// double-penalised one mistake. The ougi modal re-shuffled its
// chips on every correct pick, so the second tap of a double-tap
// landed on a random chip and could count a wrong pick (pending
// fail + decayed reward) the player never chose; and a double-tap
// on the same wrong chip counted twice on both surfaces (chant
// time penalty twice, ougi wrong-count twice). Chips now keep a
// stable order per open (picked chip disables in place, like the
// chant strip) and the same slot+token wrong pick inside the
// 450ms ghost window counts once.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const validate = readFileSync(join(root, 'scripts/validate-content.mjs'), 'utf8');

const core = game.match(
  /\/\*CHIP-PICK-CORE-START\*\/([\s\S]*?)\/\*CHIP-PICK-CORE-END\*\//);
assert.ok(core, 'chip-pick core block present');
const decide = new Function(core[1] + '; return chipPickRepeatDecision;')();

// First wrong pick counts; the double-tap echo does not.
assert.equal(decide('', 0, '0:は', 1000), 'count');
assert.equal(decide('0:は', 1000, '0:は', 1100), 'ignore-repeat');
assert.equal(decide('0:は', 1000, '0:は', 1449), 'ignore-repeat');
// A deliberate re-tap after the window counts again.
assert.equal(decide('0:は', 1000, '0:は', 1450), 'count');
// A different token, or the same token at a later slot, counts.
assert.equal(decide('0:は', 1000, '0:を', 1100), 'count');
assert.equal(decide('0:は', 1000, '1:は', 1100), 'count');
assert.equal(decide(null, null, '0:は', 1000), 'count');

// Ougi chips shuffle once per open and render in that stable order.
assert.ok(game.includes('ougiChipOrder = fairShuffle(ougiTargetTokens);'),
  'chip order shuffled once on open');
assert.equal(game.split('fairShuffle(ougiTargetTokens)').length - 1, 2,
  'only open + length-mismatch fallback shuffle ougi chips');
const render = game.slice(game.indexOf('function renderOugiUi'),
  game.indexOf('function closeDialogue'));
assert.ok(render.includes('? ougiChipOrder : fairShuffle(ougiTargetTokens); // cycle 726'),
  'render reuses the stable chip order');
assert.ok(render.includes('btn.disabled = ougiPicked.includes(tk);'),
  'picked chip disables in place');

// Both wrong branches consult the repeat decision before counting.
for (const wiring of [
  "chipPickRepeatDecision(chant.lastWrongKey, chant.lastWrongAt, wrongKey, nowMs) === 'count'",
  "chipPickRepeatDecision(ougiLastWrongKey, ougiLastWrongAt, wrongKey, nowMs) === 'count'",
  '_chipPickRepeatDecision: chipPickRepeatDecision, // cycle 726'])
  assert.ok(game.includes(wiring), `wiring: ${wiring}`);
const chantPick = game.slice(game.indexOf('function pickChantChip'),
  game.indexOf('/*OUGI-BAG-START*/'));
assert.ok(chantPick.indexOf("=== 'count'") < chantPick.indexOf('chant.wrongCount++;'),
  'chant guard precedes wrong-count');
assert.ok(chantPick.indexOf("=== 'count'") < chantPick.indexOf('chant.timeLeft ='),
  'chant guard precedes time penalty');
assert.ok(render.indexOf("=== 'count'") < render.indexOf('ougiWrongCount++;'),
  'ougi guard precedes wrong-count');
// Repeat state resets when a new chant / modal opens.
assert.ok(game.includes("chant.lastWrongKey = ''; chant.lastWrongAt = 0;"),
  'chant repeat state reset on start');
assert.ok(game.includes("ougiLastWrongKey = ''; ougiLastWrongAt = 0; // cycle 726"),
  'ougi repeat state reset on open');
assert.ok(validate.includes('cycle 726'), 'validate guard present');

console.log('test-chip-pick-repeat-guard: PASS');
