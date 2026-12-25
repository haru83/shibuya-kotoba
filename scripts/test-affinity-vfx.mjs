// Cycle 394: affinity level-up VFX plan + single-event wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');

const m = game.match(/function affinityVfxPlan\([^)]*\) \{[\s\S]*?\n  \}\n  function spawnAffinityVfx/);
assert.ok(m, 'affinityVfxPlan present');
const affinity = new Function(m[0].replace(/\n  function spawnAffinityVfx$/, '') + '\nreturn affinityVfxPlan;')();

for (const lv of [1, 2, 3, 4]) {
  const plan = affinity(lv);
  assert.equal(plan.show, true, `affinity Lv.${lv}`);
  assert.equal(plan.maxed, lv === 4);
  assert.equal(plan.arrowRain, lv === 4, 'only max affinity gets arrow rain');
}
assert.ok(affinity(4).circleSize > affinity(1).circleSize);
assert.ok(affinity(4).roseSize > affinity(1).roseSize);
assert.equal(affinity(4).color, '#e9b44c');
assert.equal(new Set([1, 2, 3].map((lv) => affinity(lv).color)).size, 3, 'pink deepens per level');
assert.equal(affinity(0).show, false);
assert.equal(affinity(5).show, false, 'affinity levels cap at 4 (thresholds 5/15/30/50)');
assert.equal(affinity('x').show, false);

for (const token of [
  "spawnMomentVfx(plan, 'affinity-level')",
  "window.addEventListener('kotoba:affinity'",
  'spawnAffinityVfx(affinityVfxPlan(d.level))',
  '_affinityVfxPlan: affinityVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
assert.ok(engine.includes("new CustomEvent('kotoba:affinity'"), 'engine dispatches affinity event');
assert.equal(engine.split("new CustomEvent('kotoba:affinity'").length - 1, 1,
  'single dispatch site in addNpcAffinity covers talk/prop/menu/quest');
console.log('test-affinity-vfx: PASS');
