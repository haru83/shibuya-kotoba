// Cycle 390: elevator permanent-unlock VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const m = game.match(/function elevatorUnlockVfxPlan\(dungeonId, floor\) \{[\s\S]*?\n  \}\n  function spawnElevatorUnlockVfx/);
assert.ok(m, 'pure plan function present');
const planFn = new Function(m[0].replace(/\n  function spawnElevatorUnlockVfx$/, '') + '\nreturn elevatorUnlockVfxPlan;')();

const expected = {
  shibuya: [5, 20], fushimi: [5, 15], dotonbori: [10, 15],
  okinawa: [4, 12], sapporo: [5, 15], sumida: [5, 10], meiji: [5, 10]
};
for (const [dungeonId, [mid, deepest]] of Object.entries(expected)) {
  const midPlan = planFn(dungeonId, mid);
  assert.equal(midPlan.show, true, dungeonId);
  assert.equal(midPlan.deepest, false, dungeonId);
  assert.equal(midPlan.arrowRain, false, dungeonId);
  const deepPlan = planFn(dungeonId, deepest);
  assert.equal(deepPlan.show, true, dungeonId);
  assert.equal(deepPlan.deepest, true, dungeonId);
  assert.equal(deepPlan.arrowRain, true, dungeonId);
  assert.equal(deepPlan.color, '#e9b44c', dungeonId);
  assert.ok(deepPlan.circleSize > midPlan.circleSize, dungeonId);
  assert.equal(planFn(dungeonId, 1).show, false, `${dungeonId} floor 1 quiet`);
}
assert.equal(planFn('shibuya', 7).show, false, 'non-elevator floor quiet');
assert.equal(planFn('okinawa', 5).show, false, 'okinawa elevators are 1/4/8/12');
assert.equal(planFn('unknown', 5).show, false);
assert.equal(planFn(null, 5).dungeonId, null);
assert.equal(planFn('shibuya', 'x').show, false);

for (const token of [
  'spawnElevatorUnlockVfx(elevatorUnlockVfxPlan(dId, it.floor))',
  "old.__meta !== 'elevator-unlock'",
  "spawnVfx('spell-indicator-sector'",
  '_elevatorUnlockVfxPlan: elevatorUnlockVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
console.log('test-elevator-unlock-vfx: PASS');
