#!/usr/bin/env node
// Cycle 453: permanent-unlock celebration (route opening + elevator
// seal) bursts, applause sound, haptic and floating labels.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const rm = game.match(/function routeUnlockVfxPlan\(zone\) \{[\s\S]*?\n  \}\n  let pendingRouteUnlockVfx/);
assert.ok(rm, 'route plan present');
const route = new Function(rm[0].replace(/\n  let pendingRouteUnlockVfx$/, '') + '\nreturn routeUnlockVfxPlan;')();
for (const zone of ['asakusa', 'kyoto', 'osaka', 'okinawa']) {
  const p = route(zone);
  assert.ok(p.show && !p.grand && p.bursts === 3, `${zone} bursts 3`);
  assert.ok(p.circleSize >= 4.4 && p.roseSize >= 1.3, `${zone} enlarged`);
}
const sap = route('sapporo');
assert.ok(sap.grand && sap.bursts === 4 && sap.arrowRain, 'final route grand bursts 4');
assert.equal(route('harajuku').bursts, 0, 'walk-only district quiet');

const em = game.match(/function elevatorUnlockVfxPlan\(dungeonId, floor\) \{[\s\S]*?\n  \}\n  function spawnElevatorUnlockBurst/);
assert.ok(em, 'elevator plan present');
const elev = new Function(em[0].replace(/\n  function spawnElevatorUnlockBurst$/, '') + '\nreturn elevatorUnlockVfxPlan;')();
const mid = elev('shibuya', 5), deep = elev('shibuya', 20);
assert.ok(mid.show && !mid.grand && mid.bursts === 3, 'mid elevator bursts 3');
assert.ok(deep.grand && deep.bursts === 4 && deep.arrowRain, 'deepest elevator grand');
assert.ok(deep.circleSize > mid.circleSize && mid.circleSize >= 4.4);
assert.equal(elev('shibuya', 1).bursts, 0, 'floor 1 quiet');

const am = audio.match(/\/\*UNLOCK-CELEBRATION-CORE-START\*\/([\s\S]*?)\/\*UNLOCK-CELEBRATION-CORE-END\*\//);
assert.ok(am, 'unlockCelebrationPlan core present');
const splan = new Function(am[1] + '\nreturn unlockCelebrationPlan;')();
assert.ok(splan('route', true).claps > splan('route', false).claps, 'grand gets more applause');
assert.ok(splan('elevator', false).claps >= 12, 'even a mid elevator gets applause');
assert.equal(splan('elevator', true).kind, 'elevator');

for (const token of [
  'function unlockCelebrationSound(kind, grand)',
  'unlockCelebration: unlockCelebrationSound',
  '_unlockCelebrationPlan: unlockCelebrationPlan'
]) assert.ok(audio.includes(token), `audio token: ${token}`);

for (const token of [
  'function spawnRouteUnlockBurst(plan, meta)',
  'function spawnElevatorUnlockBurst(plan, meta)',
  "Sound.unlockCelebration('route', plan.grand)",
  "Sound.unlockCelebration('elevator', plan.grand)",
  "'전 노선 개통!' : '노선 개통!'",
  "'최심 엘리베이터 해금!' : '엘리베이터 해금!'"
]) assert.ok(game.includes(token), `game token: ${token}`);

// The old levelUp blip at quiz-pass / elevator success is gone:
// the celebration sound plays on arrival / at the pad instead.
assert.ok(!/Sound\.levelUp\(\);\s*\n\s*queueRouteUnlockVfx/.test(game),
  'no blip before queued route celebration');
assert.ok(!game.includes('spawnElevatorUnlockVfx(elevatorUnlockVfxPlan(dId, it.floor));\n            Sound.levelUp();'),
  'no blip after elevator celebration');

for (const [ko, enText] of [
  ['노선 개통!', 'Route opened!'],
  ['전 노선 개통!', 'All routes opened!'],
  ['엘리베이터 해금!', 'Elevator unlocked!'],
  ['최심 엘리베이터 해금!', 'Deepest elevator unlocked!']
]) assert.ok(en.includes(`"${ko}": "${enText}"`), `en label: ${ko}`);

console.log('test-unlock-celebration: PASS');
