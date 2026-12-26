// Cycle 389: fast-travel route-opening VFX plan + arrival wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const m = game.match(/function routeUnlockVfxPlan\(zone\) \{[\s\S]*?\n  \}\n  let pendingRouteUnlockVfx/);
assert.ok(m, 'pure plan function present');
const planFn = new Function(m[0].replace(/\n  let pendingRouteUnlockVfx$/, '') + '\nreturn routeUnlockVfxPlan;')();

const expected = {
  asakusa: ['train', '#ff6b4a', false],
  kyoto: ['shinkansen', '#9b7ede', false],
  osaka: ['train', '#ffb020', false],
  okinawa: ['flight', '#2ec4b6', false],
  sapporo: ['flight', '#7dd3fc', true]
};
for (const [zone, [transport, color, arrowRain]] of Object.entries(expected)) {
  const plan = planFn(zone);
  assert.equal(plan.show, true, zone);
  assert.equal(plan.zone, zone);
  assert.equal(plan.transport, transport, zone);
  assert.equal(plan.color, color, zone);
  assert.equal(plan.arrowRain, arrowRain, zone);
  assert.ok(plan.circleSize >= 3.6 && plan.roseSize >= 1.05, zone);
}
assert.ok(planFn('sapporo').circleSize > planFn('okinawa').circleSize,
  'final route gets the largest celebration');
assert.equal(planFn('harajuku').show, false, 'walk-only adjacent district has no ticket route');
assert.equal(planFn('world').show, false);
assert.equal(planFn(null).show, false);
assert.equal(planFn(undefined).zone, null);

for (const zone of Object.keys(expected)) {
  assert.ok(game.includes(`queueRouteUnlockVfx('${zone}')`), `queue wiring: ${zone}`);
}
assert.equal((game.match(/takePendingRouteUnlockVfx\)/g) || []).length, 5,
  'all five first-unlock boardings play the queued effect on arrival');
for (const token of [
  'function runTrainTransition(direction, midFn, onArrive)',
  'if (ok && onArrive) runStep(onArrive);',
  "old.__meta !== meta",
  "spawnVfx('spell-indicator-sector'",
  '_routeUnlockVfxPlan: routeUnlockVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
console.log('test-route-unlock-vfx: PASS');
