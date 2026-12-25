// Cycle 402: shop menu completion VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const interiors = readFileSync(join(root, 'game/js/interior-system.js'), 'utf8');

const m = game.match(/function menuCompleteVfxPlan\([^)]*\) \{[\s\S]*?\n  \}\n  let pendingMenuCompleteVfx/);
assert.ok(m, 'menuCompleteVfxPlan present');
const plan = new Function(m[0].replace(/\n  let pendingMenuCompleteVfx$/, '') + '\nreturn menuCompleteVfxPlan;')();

for (const completed of [1, 2, 4, 5, 9, 10, 14, 15]) {
  assert.equal(plan({ completed }).show, true, `completed ${completed} shows`);
}
for (const completed of [0, -1]) {
  assert.equal(plan({ completed }).show, false, `completed ${completed} quiet`);
}
assert.equal(plan({}).show, false);
assert.equal(plan(null).show, false);
assert.equal(plan({ completed: 'x' }).show, false);
assert.equal(plan({ completed: 1 }).arrowRain, false, 'first shop no arrow rain');
assert.equal(plan({ completed: 1 }).grand, false);
for (const completed of [5, 10, 15]) {
  assert.equal(plan({ completed }).grand, true, `${completed} shops grand`);
  assert.equal(plan({ completed }).arrowRain, true);
  assert.equal(plan({ completed }).color, '#e9b44c', 'gold at grand');
}
assert.ok(plan({ completed: 15 }).circleSize >= plan({ completed: 1 }).circleSize, 'grows with shops');
assert.ok(plan({ completed: 99 }).circleSize <= 4.4, 'circle capped');
assert.ok(plan({ completed: 99 }).roseSize <= 1.35, 'rose capped');
// 15 indoor shops carry menus (board word + 11 items each).
const menus = interiors.match(/const SHOP_MENUS = \{([\s\S]*?)\n  \};/);
assert.ok(menus, 'SHOP_MENUS present');
assert.equal((menus[1].match(/shop_\w+:/g) || []).length, 15, '15 menu shops');

for (const token of [
  "spawnMomentVfx(plan, 'menu-complete')",
  "window.addEventListener('kotoba:menu-complete'",
  'pendingMenuCompleteVfx = plan',
  "dlg.addEventListener('close', flushMenuCompleteVfx)",
  'flushMenuCompleteVfx();',
  '_menuCompleteVfxPlan: menuCompleteVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
// Exactly one dispatch site, inside the single claim path, after the
// one-time reward is marked so repeat claims stay quiet.
assert.equal(engine.split("new CustomEvent('kotoba:menu-complete'").length - 1, 1,
  'exactly one dispatch site');
const claim = engine.slice(engine.indexOf('function claimMenuCompletion'));
assert.ok(claim.indexOf('if (r.menuRewarded) return false;') < claim.indexOf('kotoba:menu-complete'),
  'dispatch after repeat-claim guard');
assert.ok(claim.indexOf('r.menuRewarded = true;') < claim.indexOf('kotoba:menu-complete'),
  'dispatch after marking rewarded');
console.log('test-menu-complete-vfx: PASS');
