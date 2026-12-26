#!/usr/bin/env node
// Cycle 591: quest-needed items are reserved across every sink.
// Quick potion sorted protected items last but still ate them when
// they were the only healing item; selling all, crafting, and
// forging could likewise regress an active gather quest. Sinks may
// only spend the surplus above the summed quest reserve.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const storage = new Map();
const localStorageStub = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => { storage.delete(k); }
};
globalThis.localStorage = localStorageStub;
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init) { this.type = type; this.detail = init ? init.detail : null; }
};
globalThis.window = {
  localStorage: localStorageStub,
  addEventListener() {}, removeEventListener() {}, dispatchEvent() {}
};
for (const f of ['avatar-gear.js', 'study-engine.js', 'rpg-data.js', 'quest-system.js']) {
  new Function('window', read(join('game', 'js', f)))(globalThis.window);
}
const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
assert.ok(Study && Rpg && Rpg.getQuestReservedCount, 'modules mount + helper exported');
Study.profile.yen = 1000000;

// Quick potion: ichigo x3 is exactly the quest need -> protected;
// a 4th strawberry is surplus and no longer protected.
assert.equal(Rpg.acceptQuest('v_harajuku_ichigo').ok, true);
Rpg.addItem('ichigo', 3);
Rpg.addItem('hachimitsu', 1);
assert.equal(Rpg.getQuestReservedCount('ichigo'), 3);
assert.equal(Rpg.getQuestReservedCount('hachimitsu'), 1);
let list = Rpg.getFieldHealingItems({ hp: 10, maxHp: 100, sp: 10, maxSp: 100 });
assert.equal(list.find((it) => it.id === 'ichigo').questProtected, true, 'exact need protected');
assert.equal(list.find((it) => it.id === 'hachimitsu').questProtected, true, 'honey protected');
Rpg.addItem('ichigo', 1);
list = Rpg.getFieldHealingItems({ hp: 10, maxHp: 100, sp: 10, maxSp: 100 });
assert.equal(list.find((it) => it.id === 'ichigo').questProtected, false, 'surplus unprotected');
// Manual bag use remains the player's explicit choice.
assert.equal(Rpg.useConsumable('ichigo', { hp: 10, maxHp: 100, sp: 10, maxSp: 100 }).ok, true);
assert.equal(Rpg.getItemCount('ichigo'), 3, 'back to exact reserve');

// Sell: only the surplus above the reserve can be sold.
assert.equal(Rpg.acceptQuest('v_osaka_ginsuna').ok, true); // gin_no_suna x2
Rpg.addItem('gin_no_suna', 5);
Rpg.addItem('hoshi_no_kakera', 2);
Study.openShopSession('shop_pharmacy');
let res = Rpg.sellMaterial('gin_no_suna', 99);
assert.equal(res.ok, true);
assert.equal(res.sold, 3, 'sell-all clamps to surplus');
assert.equal(Rpg.getItemCount('gin_no_suna'), 2, 'reserve kept');
res = Rpg.sellMaterial('gin_no_suna', 1);
assert.equal(res.ok, false);
assert.equal(res.reason, 'quest_reserved');
assert.equal(Rpg.getItemCount('gin_no_suna'), 2, 'reserve unsellable');

// Craft: recipe needs gin x3, reserve holds 2 of 2 -> blocked;
// with 3 spare it crafts and still leaves the reserve.
let recipe = Rpg.getCraftRecipes().find((r) => r.id === 'craft_omamori_star');
assert.equal(recipe.canCraft, false, 'craft blocked by reserve');
assert.equal(recipe.mats.find((m) => m.id === 'gin_no_suna').reserved, 2);
res = Rpg.craftRecipe('craft_omamori_star');
assert.equal(res.ok, false);
assert.equal(res.reason, 'quest_reserved');
Rpg.addItem('gin_no_suna', 3);
recipe = Rpg.getCraftRecipes().find((r) => r.id === 'craft_omamori_star');
assert.equal(recipe.canCraft, true, 'spare materials craftable');
assert.equal(Rpg.craftRecipe('craft_omamori_star').ok, true);
assert.equal(Rpg.getItemCount('gin_no_suna'), 2, 'reserve survives crafting');
Study.closeShopSession();

// Forge: take_katana needs take x3; s2 reserves take x2.
assert.equal(Rpg.acceptQuest('s2_sakura_gather').ok, true);
Rpg.addItem('take', 4);
Rpg.addItem('sumi_drop', 3);
let readiness = Rpg.getWeaponReadiness('take_katana');
assert.equal(readiness.canCraft, false, 'forge blocked by reserve');
assert.ok(readiness.blockers.includes('quest_reserved'));
assert.equal(Rpg.canCraftWeapon('take_katana'), false);
Study.openShopSession('shop_dojo');
res = Rpg.craftOrEquipWeapon('take_katana');
assert.equal(res.ok, false);
assert.equal(res.reason, 'quest_reserved');
assert.equal(Rpg.getItemCount('take'), 4, 'nothing consumed on blocked forge');
Rpg.addItem('take', 1); // 5 total, 3 spare
readiness = Rpg.getWeaponReadiness('take_katana');
assert.equal(readiness.canCraft, true, 'spare bamboo forgeable');
assert.equal(Rpg.craftOrEquipWeapon('take_katana').ok, true);
assert.equal(Rpg.getItemCount('take'), 2, 'reserve survives forging');
Study.closeShopSession();

// UI wiring: quick potion skips protected, sell button shows lock.
{
  const game = read('game/js/game.js');
  const ui = read('game/js/study-ui.js');
  assert.ok(game.includes('!it.questProtected'), 'quick potion skips protected');
  assert.ok(game.includes('퀘스트에 필요한 아이템만 남아 있어요'), 'protected-only toast');
  assert.ok(ui.includes('const sellable = Math.max(0, sel.count - questReserved);'), 'sell surplus UI');
  assert.ok(ui.includes('🔒${m.reserved}'), 'material lock badge');
}
console.log('test-quest-item-reserve: PASS');
