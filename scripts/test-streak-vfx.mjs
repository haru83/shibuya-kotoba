// Cycle 401: streak milestone VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');

const m = game.match(/function streakVfxPlan\([^)]*\) \{[\s\S]*?\n  \}\n  let pendingStreakVfx/);
assert.ok(m, 'streakVfxPlan present');
const plan = new Function(m[0].replace(/\n  let pendingStreakVfx$/, '') + '\nreturn streakVfxPlan;')();

for (const days of [3, 7, 14, 30, 50, 100, 200, 365, 400, 1000]) {
  assert.equal(plan({ days }).show, true, `milestone ${days} shows`);
}
for (const days of [0, 1, 2, 4, 6, 8, 29, 31, 99, 366, -7]) {
  assert.equal(plan({ days }).show, false, `non-milestone ${days} quiet`);
}
assert.equal(plan({}).show, false);
assert.equal(plan(null).show, false);
assert.equal(plan({ days: 'x' }).show, false);
const week = plan({ days: 7 });
assert.equal(week.arrowRain, false, 'small milestone no arrow rain');
assert.equal(week.grand, false);
const month = plan({ days: 30 });
assert.equal(month.grand, true, '30 days grand');
assert.equal(month.arrowRain, true);
assert.equal(month.color, '#e9b44c', 'gold at 30+');
assert.ok(plan({ days: 100 }).circleSize >= month.circleSize, 'grows with milestone');
assert.ok(plan({ days: 1000 }).circleSize <= 4.4, 'circle capped');
assert.ok(plan({ days: 1000 }).roseSize <= 1.35, 'rose capped');

for (const token of [
  "spawnMomentVfx(plan, 'streak-milestone')",
  "window.addEventListener('kotoba:streak-milestone'",
  'pendingStreakVfx = plan',
  "dlg.addEventListener('close', flushStreakVfx)",
  'flushStreakVfx();',
  '_streakVfxPlan: streakVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
// Exactly one dispatch site, only from the streak increment paths.
assert.equal(engine.split("new CustomEvent('kotoba:streak-milestone'").length - 1, 1,
  'exactly one dispatch site');
assert.equal(engine.split('dispatchStreakMilestone(').length - 1, 3,
  'helper definition + two increment call sites');
const evalFn = engine.slice(engine.indexOf('function evaluateStreakOnActivity()'));
assert.ok(evalFn.indexOf('dispatchStreakMilestone(false)') > evalFn.indexOf('diffDays <= 1'),
  'normal increment dispatch');
assert.ok(evalFn.indexOf('dispatchStreakMilestone(true)') > evalFn.indexOf('streakFreezes -= 1'),
  'freeze increment dispatch');
console.log('test-streak-vfx: PASS');
