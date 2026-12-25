// Cycle 399: NG+ start VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');

const m = game.match(/function ngPlusVfxPlan\([^)]*\) \{[\s\S]*?\n  \}\n  let pendingNgPlusVfx/);
assert.ok(m, 'ngPlusVfxPlan present');
const plan = new Function(m[0].replace(/\n  let pendingNgPlusVfx$/, '') + '\nreturn ngPlusVfxPlan;')();

const first = plan({ cycle: 1 });
assert.equal(first.show, true);
assert.equal(first.color, '#e9b44c', 'gold for the rarest milestone');
assert.equal(first.arrowRain, true);
assert.equal(first.grand, true);
const later = plan({ cycle: 3 });
assert.ok(later.circleSize > first.circleSize, 'grows per cycle');
const capped = plan({ cycle: 99 });
assert.ok(capped.circleSize <= 4.4, 'circle capped');
assert.ok(capped.roseSize <= 1.35, 'rose capped');
assert.equal(plan({ cycle: 0 }).show, false);
assert.equal(plan({}).show, false);
assert.equal(plan(null).show, false);
assert.equal(plan({ cycle: 'x' }).show, false);

for (const token of [
  "spawnMomentVfx(plan, 'ngplus-start')",
  "window.addEventListener('kotoba:ngplus-start'",
  'pendingNgPlusVfx = plan',
  "dlg.addEventListener('close', flushNgPlusVfx)",
  'flushNgPlusVfx();',
  '_ngPlusVfxPlan: ngPlusVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
assert.equal(quest.split("new CustomEvent('kotoba:ngplus-start'").length - 1, 1,
  'exactly one dispatch site');
// Dispatch only on success: after the canStart guard and after save().
const startFn = quest.slice(quest.indexOf('function startNgPlus()'));
assert.ok(startFn.indexOf('canStart') < startFn.indexOf('kotoba:ngplus-start'),
  'dispatch after canStart guard');
assert.ok(startFn.indexOf('save();') < startFn.indexOf('kotoba:ngplus-start'),
  'dispatch after save');
console.log('test-ngplus-vfx: PASS');
