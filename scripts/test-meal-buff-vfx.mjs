// Cycle 467: shop meal-buff celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*MEAL-BUFF-VFX-CORE-START\*\/([\s\S]*?)\/\*MEAL-BUFF-VFX-CORE-END\*\//);
assert.ok(m, 'mealBuffVfxPlan core present');
const plan = new Function(m[1] + '\nreturn mealBuffVfxPlan;')();
assert.equal(plan({}).show, false, 'empty detail stays quiet');
assert.equal(plan({ price: 1000, atkPct: 0 }).show, false, 'no buff stays quiet');
const crepe = plan({ price: 1050, atkPct: 15 });
assert.ok(crepe.show && !crepe.grand && !crepe.arrowRain && crepe.bursts === 2 && crepe.color === '#ff9f43');
const ramen = plan({ price: 2500, atkPct: 20 });
assert.ok(ramen.grand && ramen.arrowRain && ramen.bursts === 3 && ramen.color === '#e9b44c', 'premium meal grand');
const a = audio.match(/\/\*MEAL-BUFF-CORE-START\*\/([\s\S]*?)\/\*MEAL-BUFF-CORE-END\*\//);
assert.ok(a, 'mealBuffPlan core present');
const splan = new Function(a[1] + '\nreturn mealBuffPlan;')();
assert.ok(splan(false).claps >= 12 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function mealBuffSound(grand)', 'mealBuff: mealBuffSound', '_mealBuffPlan: mealBuffPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnMealBuffVfx(plan)', "spawnMomentVfx(plan, 'meal-buff')", "window.addEventListener('kotoba:meal-buff'"]) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((study.match(/kotoba:meal-buff/g) || []).length, 1, 'single dispatch site');
assert.ok(quest.includes('meal: { shopId: sessShopId, price: svc.price'), 'quest exposes meal detail');
assert.ok(en.includes('"완식! 버프 획득!": "Meal finished! Buff gained!"'), 'en meal label');
console.log('test-meal-buff-vfx: PASS');
