// Cycle 385: achievement-unlock VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const m = game.match(/function achievementVfxPlan\(detail, mode\) \{[\s\S]*?\n  \}\n  function spawnAchievementVfx/);
assert.ok(m, 'pure plan function present');
const planFn = new Function(m[0].replace(/\n  function spawnAchievementVfx$/, '') + '\nreturn achievementVfxPlan;')();

const bronze = planFn({ count: 1, items: [{ id: 'a', tier: 1, title: null }] }, 'world');
assert.equal(bronze.show, true);
assert.equal(bronze.maxTier, 1);
assert.equal(bronze.arrowRain, false);
assert.equal(bronze.color, '#cd7f32');

const silver = planFn({ count: 1, items: [{ id: 'a', tier: 2, title: null }] }, 'dungeon');
assert.equal(silver.color, '#c0c8d8');
assert.ok(silver.circleSize > bronze.circleSize);
assert.equal(silver.arrowRain, false);

const gold = planFn({ count: 1, items: [{ id: 'a', tier: 3, title: '칭호' }] }, 'kyoto');
assert.equal(gold.titleUnlock, true);
assert.equal(gold.arrowRain, true, 'tier 3 title unlock gets full celebration');
assert.equal(gold.color, '#e9b44c');
assert.ok(gold.circleSize > silver.circleSize);

const multi = planFn({ count: 3, items: [{ tier: 1 }, { tier: 2 }, { tier: 1 }] }, 'world');
assert.equal(multi.count, 3);
assert.equal(multi.maxTier, 2);
assert.equal(multi.arrowRain, true, 'multi-unlock burst gets arrow rain');

const title = planFn({ count: 1, items: [{ tier: 3, title: 'x' }] }, 'title');
assert.equal(title.show, false, 'title screen stays toast-only');

const empty = planFn(null, 'world');
assert.equal(empty.show, false);
assert.equal(empty.count, 0);

const clamped = planFn({ items: [{ tier: 99 }] }, 'world');
assert.equal(clamped.maxTier, 3, 'tier clamped to 3');

for (const token of [
  "window.addEventListener('kotoba:achievement'",
  "spawnMomentVfx(plan, 'achievement')",
  "Sound.legacyTrio('achievement', plan.grand)",
  "_achievementVfxPlan: achievementVfxPlan",
  "spawnVfx('celestial-arrow-rain'"
]) assert.ok(game.includes(token), `wiring token: ${token}`);

// The event source must still dispatch with tier/title detail.
const ach = readFileSync(join(root, 'game/js/achievements.js'), 'utf8');
assert.ok(ach.includes("new CustomEvent('kotoba:achievement'"), 'achievements dispatch');
assert.ok(ach.includes('title: f.tier >= 3 ? f.def.title : null'), 'title detail');
console.log('test-achievement-vfx: PASS');
