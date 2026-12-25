// Cycle 427: workshop crafting success celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*ITEM-CRAFTED-VFX-CORE-START\*\/([\s\S]*?)\/\*ITEM-CRAFTED-VFX-CORE-END\*\//);
assert.ok(m, 'itemCraftedVfxPlan core present');
const plan = new Function(m[1] + '\nreturn itemCraftedVfxPlan;')();
assert.equal(plan({ qty: 1, materialCount: 5 }).show, false, 'no output stays quiet');
assert.equal(plan({ output: 'dango', qty: 0, materialCount: 3 }).show, false, 'zero qty stays quiet');
const light = plan({ output: 'dango', qty: 1, materialCount: 3 });
assert.ok(light.show && !light.grand && !light.arrowRain && light.bursts === 2 && light.color === '#ffa94d');
const heavy = plan({ output: 'omamori', qty: 1, materialCount: 5 });
assert.ok(heavy.grand && heavy.arrowRain && heavy.bursts === 3 && heavy.color === '#e9b44c', '5+ materials grand');
const batch = plan({ output: 'ramune', qty: 3, materialCount: 4 });
assert.ok(batch.grand && batch.arrowRain, '3+ output grand');

const a = audio.match(/\/\*ITEM-CRAFTED-CORE-START\*\/([\s\S]*?)\/\*ITEM-CRAFTED-CORE-END\*\//);
assert.ok(a, 'itemCraftedPlan core present');
const splan = new Function(a[1] + '\nreturn itemCraftedPlan;')();
assert.ok(splan(false).claps >= 12 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function itemCraftedSound(grand)', 'itemCrafted: itemCraftedSound', '_itemCraftedPlan: itemCraftedPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnItemCraftedVfx(plan)', "spawnMomentVfx(plan, 'item-crafted')", 'function flushItemCraftedVfx()', 'flushItemCraftedVfx();', "window.addEventListener('kotoba:item-crafted'", 'pendingItemCraftedVfx.count']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((quest.match(/kotoba:item-crafted/g) || []).length, 1, 'single dispatch site');
const craft = quest.slice(quest.indexOf('function craftRecipe'), quest.indexOf('// --- ITEM USES'));
assert.ok(craft.indexOf('addItem(r.output') < craft.indexOf('kotoba:item-crafted'), 'dispatch after output granted');
assert.ok(craft.indexOf('missing') < craft.indexOf('kotoba:item-crafted'), 'failure path before dispatch');
assert.equal((study.match(/cycle 427: success celebration queues for dialog close/g) || []).length, 1, 'shop handler skips double blip');
assert.ok(en.includes('"제작 완료!": "Crafted!"'), 'en crafted label');
console.log('test-item-crafted-vfx: PASS');
