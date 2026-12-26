#!/usr/bin/env node
// Cycle 598: ougi fired outside combat modes burned the gauge.
// Villages/roads/interiors expose the same ougi button, but unleash
// hit resolution only exists for world/boss/dungeon/outskirts, so
// firing there consumed the full 100% gauge and a daily chant-reward
// slot while hitting nothing. Firing is now refused there and the
// gauge is kept.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const game = read('game/js/game.js');
const en = read('game/js/locales/en.js');

// --- Behaviour: extracted isOugiCombatMode ---
const start = game.indexOf('/*OUGI-MODE-START*/');
const end = game.indexOf('/*OUGI-MODE-END*/', start);
assert.ok(start >= 0 && end > start, 'ougi mode segment found');
const isOugiCombatMode = new Function(
  `${game.slice(start, end)}\nreturn isOugiCombatMode;`)();

for (const m of ['world', 'boss', 'dungeon', 'outskirts']) {
  assert.equal(isOugiCombatMode(m), true, `${m} is a combat mode`);
}
for (const m of ['interior', 'osaka', 'kyoto', 'okinawa', 'sapporo',
  'asakusa', 'harajuku', 'road_osaka', 'title', 'dialogue', 'purge',
  '', null, undefined]) {
  assert.equal(isOugiCombatMode(m), false, `${m} is not a combat mode`);
}

// --- Wiring: every firing path refuses before consuming anything ---
function segment(from, to) {
  const a = game.indexOf(from);
  assert.ok(a >= 0, `segment start found: ${from}`);
  const b = game.indexOf(to, a);
  assert.ok(b > a, `segment end found: ${to}`);
  return game.slice(a, b);
}

// Tap chant: mode guard precedes the gauge check and the unleash.
{
  const seg = segment('function startOugiChant()', 'function updateChant');
  const guard = seg.indexOf('isOugiCombatMode(state.mode)');
  assert.ok(guard >= 0, 'startOugiChant mode guard present');
  assert.ok(guard < seg.indexOf('state.ougi < 100'),
    'startOugiChant guard precedes gauge check');
  assert.ok(seg.includes('게이지는 그대로예요'), 'startOugiChant keeps-gauge toast');
}
// Long-press modal: mode guard precedes opening.
{
  const seg = segment('function openOugiModal()', 'function switchOugiTab');
  const guard = seg.indexOf('isOugiCombatMode(state.mode)');
  assert.ok(guard >= 0, 'openOugiModal mode guard present');
  assert.ok(guard < seg.indexOf('ougiModal.classList.remove'),
    'openOugiModal guard precedes modal open');
}
// Unleash itself: guard precedes gauge consumption and reward claim,
// so a modal submitted after a mode change cannot burn either.
{
  const seg = segment('function unleashOugiAttack(', 'function endChant');
  const guard = seg.indexOf('!isOugiCombatMode(state.mode)');
  assert.ok(guard >= 0, 'unleashOugiAttack mode guard present');
  assert.ok(guard < seg.indexOf('state.ougi = 0'),
    'unleash guard precedes gauge consumption');
  assert.ok(guard < seg.indexOf('claimChantReward'),
    'unleash guard precedes chant-reward claim');
}
// Chant completion bonus: no second hit / bonus outside combat.
{
  const seg = segment('function endChant(completed)', 'function clearCombatQuizState');
  assert.ok(seg.includes('completed && !state.dead && isOugiCombatMode(state.mode)'),
    'endChant bonus gated on combat mode');
}
// English string shipped with the toast.
assert.ok(en.includes('"오의는 전투 중에만 발동할 수 있어요. 게이지는 그대로예요."'),
  'en translation for ougi combat-only toast');

console.log('test-ougi-combat-mode: OK');
