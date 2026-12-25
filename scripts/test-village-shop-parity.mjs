#!/usr/bin/env node
// Cycle 378: Harajuku / Asakusa / Kyoto physical shop-counter parity.
// Each village must expose food + item + clothing counters, category
// sessions must allow only their own commerce, and food/item services
// must exist in RPG data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const gearSrc = read('game/js/avatar-gear.js');
const studySrc = read('game/js/study-engine.js');
const rpgDataSrc = read('game/js/rpg-data.js');
const questSrc = read('game/js/quest-system.js');
const wardrobeData = JSON.parse(read('game/data/wardrobe.json'));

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
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {}
};
new Function('window', gearSrc)(globalThis.window);
new Function('window', studySrc)(globalThis.window);
new Function('window', rpgDataSrc)(globalThis.window);
new Function('window', questSrc)(globalThis.window);

const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
const D = globalThis.window.KotobaRpgData;
assert.ok(Study && Rpg && D, 'core modules mount');

Study.db.wardrobe = wardrobeData;
Study.profile.yen = 200000;
Study.profile.stamps = 100;
Study.profile.level = 10;
Study.profile.wardrobe.owned = [wardrobeData[0].id];
Rpg.addItem('yakusou', 20);
Rpg.addItem('kinoko', 20);

const villages = [
  { file: 'harajuku', food: 'hj_crepe', item: 'hj_photo', clothing: 'hj_closet' },
  { file: 'asakusa', food: 'as_ningyoyaki', item: 'as_souvenir', clothing: 'as_kimono' },
  { file: 'kyoto', food: 'ky_wagashi', item: 'ky_craft', clothing: 'ky_kimono_shop' }
];

for (const v of villages) {
  const src = read(`game/js/${v.file}-system.js`);
  for (const id of [v.food, v.item, v.clothing]) {
    assert.ok(src.includes(`id: '${id}'`), `${v.file} counter ${id} wired`);
  }
  assert.ok(src.includes(`foodShopIds: ['${v.food}']`), `${v.file} food metadata`);
  assert.ok(src.includes(`itemShopIds: ['${v.item}']`), `${v.file} item metadata`);
  assert.ok(src.includes('openShopDisplayModal'), `${v.file} opens shop modal`);
  assert.deepEqual(Study.getShopCategories(v.food), ['ramen'], `${v.food} food category`);
  assert.deepEqual(Study.getShopCategories(v.item), ['items'], `${v.item} item category`);
  assert.deepEqual(Study.getShopCategories(v.clothing), ['clothing'], `${v.clothing} clothing category`);
  assert.ok(D.SHOP_SERVICES[v.food] && D.SHOP_SERVICES[v.food].price > 0, `${v.food} food service`);
  assert.ok(D.SHOP_SERVICES[v.item] && D.SHOP_SERVICES[v.item].items.length >= 5, `${v.item} item service`);
}

// Food counters: buff order allowed, item/clothing commerce blocked.
for (const v of villages) {
  Study.openShopSession(v.food);
  assert.equal(Rpg.buyRamenBuff(v.food).ok, true, `${v.food} allows food buff`);
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', `${v.food} blocks item purchase`);
  assert.equal(Study.buyAvatarGear('gear-face-shades').reason, 'shop_required', `${v.food} blocks clothing`);
}

// Item counters: buy/sell/craft allowed, food/clothing blocked.
for (const v of villages) {
  Study.openShopSession(v.item);
  assert.equal(Rpg.buyShopItem('onigiri', 1).ok, true, `${v.item} allows item purchase`);
  assert.equal(Rpg.sellMaterial('yakusou', 1).ok, true, `${v.item} allows material sale`);
  assert.equal(Rpg.craftRecipe('craft_kaifuku').ok, true, `${v.item} allows crafting`);
  assert.equal(Rpg.buyRamenBuff(v.food).reason, 'shop_required', `${v.item} blocks food order`);
  assert.equal(Study.buyAvatarGear('gear-face-shades').reason, 'shop_required', `${v.item} blocks clothing`);
}

// Clothing counters (incl. new Asakusa kimono): wardrobe allowed, others blocked.
for (const [i, v] of villages.entries()) {
  Study.openShopSession(v.clothing);
  assert.equal(Study.buyWardrobeItem(wardrobeData[i + 1].id, 'yen').ok, true, `${v.clothing} allows wardrobe`);
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', `${v.clothing} blocks items`);
  assert.equal(Rpg.buyRamenBuff(v.food).reason, 'shop_required', `${v.clothing} blocks food`);
}

// Menu context still blocks everything.
Study.closeShopSession();
assert.equal(Rpg.buyRamenBuff('hj_crepe').reason, 'shop_required', 'menu blocks new food shops');
assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'menu blocks new item shops');

console.log('test-village-shop-parity: PASS');
