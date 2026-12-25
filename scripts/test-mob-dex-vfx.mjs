// Cycle 388: monster-dex first registration VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const m = game.match(/function mobDexVfxPlan\(detail, mode\) \{[\s\S]*?\n  \}\n  function spawnMobDexVfx/);
assert.ok(m, 'pure plan function present');
const planFn = new Function(m[0].replace(/\n  function spawnMobDexVfx$/, '') + '\nreturn mobDexVfxPlan;')();

const normal = planFn({ found: 3, total: 22 }, 'world');
assert.equal(normal.show, true); assert.equal(normal.milestone, false);
assert.equal(normal.complete, false); assert.equal(normal.arrowRain, false);
assert.equal(normal.color, '#b388ff');
const mile = planFn({ found: 10, total: 22 }, 'dungeon');
assert.equal(mile.milestone, true); assert.equal(mile.color, '#ff8fab');
assert.ok(mile.circleSize > normal.circleSize);
const done = planFn({ found: 22, total: 22 }, 'world');
assert.equal(done.complete, true); assert.equal(done.arrowRain, true);
assert.equal(done.color, '#e9b44c'); assert.ok(done.circleSize > mile.circleSize);
assert.equal(planFn({ found: 5, total: 22 }, 'title').show, false, 'title stays card-only');
assert.equal(planFn(null, 'world').show, false);
assert.equal(planFn({ found: 0, total: 22 }, 'world').show, false);
assert.equal(planFn({ found: 99, total: 22 }, 'world').found, 22, 'found clamped to total');
for (const token of ["spawnMomentVfx(plan, 'mob-dex')", "Sound.legacyTrio('dex', plan.grand)",
  'spawnMobDexVfx(mobDexVfxPlan(e && e.detail, state.mode))',
  '_mobDexVfxPlan: mobDexVfxPlan']) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
console.log('test-mob-dex-vfx: PASS');
