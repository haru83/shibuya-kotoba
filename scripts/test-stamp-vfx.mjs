// Cycle 386: landmark stamp VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const m = game.match(/function stampVfxPlan\(res\) \{[\s\S]*?\n  \}\n  \/\*STAMP-RALLY-VFX-CORE-END\*\//);
assert.ok(m, 'pure plan function present');
const planFn = new Function(m[0].replace(/\n  \/\*STAMP-RALLY-VFX-CORE-END\*\/$/, '') + '\nreturn stampVfxPlan;')();

const first = planFn({ ok: true, first: true, count: 3, total: 19 });
assert.equal(first.show, true); assert.equal(first.arrowRain, false); assert.equal(first.color, '#ff8fab');
const revisit = planFn({ ok: true, repeat: true, count: 3, total: 19 });
assert.equal(revisit.show, true); assert.ok(revisit.circleSize < first.circleSize);
const already = planFn({ ok: true, repeat: true, alreadyToday: true, count: 3, total: 19 });
assert.equal(already.show, false, 'already-today photo stays quiet');
const milestone = planFn({ ok: true, first: true, count: 10, total: 19, milestone: { label: 'x' } });
assert.equal(milestone.arrowRain, true); assert.equal(milestone.color, '#e9b44c');
const complete = planFn({ ok: true, first: true, count: 19, total: 19 });
assert.equal(complete.complete, true); assert.equal(complete.arrowRain, true);
assert.ok(complete.circleSize > milestone.circleSize);
assert.equal(planFn(null).show, false);
assert.equal(planFn({ ok: false, first: true }).show, false);
for (const token of ["spawnMomentVfx(atSpot, 'landmark-stamp')", 'spawnStampVfx(stampVfxPlan(res), spot)', '_stampVfxPlan: stampVfxPlan']) {
  assert.ok(game.includes(token), `wiring token: ${token}`);
}
console.log('test-stamp-vfx: PASS');
