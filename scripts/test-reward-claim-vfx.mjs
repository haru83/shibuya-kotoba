// Cycle 397: daily-quest / weekly-goal reward claim VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

const m = game.match(/function rewardClaimVfxPlan\([^)]*\) \{[\s\S]*?\n  \}\n  let pendingRewardClaimVfx/);
assert.ok(m, 'rewardClaimVfxPlan present');
const plan = new Function(m[0].replace(/\n  let pendingRewardClaimVfx$/, '') + '\nreturn rewardClaimVfxPlan;')();

const weekly = plan({ kind: 'weekly-goal' });
assert.equal(weekly.show, true);
assert.equal(weekly.grand, true);
assert.equal(weekly.arrowRain, true, 'weekly goal gets arrow rain');
assert.equal(weekly.color, '#e9b44c');

for (const count of [1, 2]) {
  const p = plan({ kind: 'daily-quests', count });
  assert.equal(p.show, true, `daily claim x${count}`);
  assert.equal(p.arrowRain, false);
}
const triple = plan({ kind: 'daily-quests', count: 3 });
assert.equal(triple.grand, true);
assert.equal(triple.arrowRain, true, '3+ daily claims grand');
assert.ok(triple.circleSize > plan({ kind: 'daily-quests', count: 1 }).circleSize);
assert.ok(plan({ kind: 'daily-quests', count: 99 }).circleSize <= 4.4, 'size capped');
assert.equal(plan({ kind: 'daily-quests', count: 0 }).show, false);
assert.equal(plan({ kind: 'daily-quests' }).show, false);
assert.equal(plan({ kind: 'nope' }).show, false);
assert.equal(plan(null).show, false);

for (const token of [
  "spawnMomentVfx(plan, 'reward-claim')",
  "window.addEventListener('kotoba:reward-claim'",
  'pendingRewardClaimVfx = plan',
  'flushRewardClaimVfx();',
  '_rewardClaimVfxPlan: rewardClaimVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
assert.ok(ui.includes("kind: 'daily-quests', count: res.count"), 'daily claim dispatch');
assert.ok(ui.includes("kind: 'weekly-goal'"), 'weekly claim dispatch');
assert.equal(ui.split("new CustomEvent('kotoba:reward-claim'").length - 1, 2,
  'exactly two dispatch sites (daily + weekly)');
console.log('test-reward-claim-vfx: PASS');
