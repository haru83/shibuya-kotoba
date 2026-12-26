#!/usr/bin/env node
// Standalone Node stub test for the physical shop commerce system:
// verifies that purchases/sales/forging/crafting are blocked in menu context
// and across mismatched shop categories, allowed in matching shop sessions
// (clothing, weapon, items, ramen, vending), while equipping/using owned items
// and meta purchases (streak freeze / offering) remain allowed everywhere.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const gearSrc = readFileSync(join(root, 'game', 'js', 'avatar-gear.js'), 'utf8');
const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
const rpgDataSrc = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const studyUiSrc = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const harajukuSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
const wardrobeData = JSON.parse(readFileSync(join(root, 'game', 'data', 'wardrobe.json'), 'utf8'));

// Minimal browser/localStorage stub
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

// Load modules in browser boot order: avatar-gear -> study-engine -> rpg-data -> quest-system
new Function('window', gearSrc)(globalThis.window);
new Function('window', studySrc)(globalThis.window);
new Function('window', rpgDataSrc)(globalThis.window);
new Function('window', questSrc)(globalThis.window);

const Gear = globalThis.window.KotobaAvatarGear;
const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
const D = globalThis.window.KotobaRpgData;

assert.ok(Gear && Study && Rpg && D, 'All core modules should mount on window');

// Seed wardrobe data + generous resources + owned items/materials
Study.db.wardrobe = wardrobeData;
Study.profile.xp = 50000;
Study.profile.level = 10;
Study.profile.yen = 200000;
Study.profile.stamps = 100;
const starterCostume = wardrobeData[0];
const buyableCostume = wardrobeData[1];
const buyableCostume2 = wardrobeData[2];
Study.profile.wardrobe.owned = [starterCostume.id];
Rpg.addItem('yakusou', 5);
Rpg.addItem('kinoko', 5);
Rpg.addItem('onigiri', 2);
Rpg.addItem('take', 5);
Rpg.addItem('sumi_drop', 5);
Rpg.addItem('sakura_ha', 5);
Rpg.addItem('hikaru_kinoko', 5);
Rpg.addItem('kotodama_stone', 10);

// Ensure clean start (menu context: no active shop session)
Study.closeShopSession();
assert.equal(Study.getActiveShopSession(), null, 'No active shop session in menu context');

// ---------------------------------------------------------------------------
// 1. MENU CONTEXT: ALL COMMERCE BLOCKED, EQUIP/USE/META ALLOWED
// ---------------------------------------------------------------------------
{
  const yenBefore = Study.profile.yen;
  const stampsBefore = Study.profile.stamps;

  const wRes = Study.buyWardrobeItem(buyableCostume.id, 'yen');
  assert.equal(wRes.ok, false, 'buyWardrobeItem blocked in menu');
  assert.equal(wRes.reason, 'shop_required');

  const gClothRes = Study.buyAvatarGear('gear-head-beanie');
  assert.equal(gClothRes.ok, false, 'buyAvatarGear (clothing) blocked in menu');
  assert.equal(gClothRes.reason, 'shop_required');

  const gWepRes = Study.buyAvatarGear('gear-weapon-flame');
  assert.equal(gWepRes.ok, false, 'buyAvatarGear (weapon skin) blocked in menu');
  assert.equal(gWepRes.reason, 'shop_required');

  // Direct bypass attempt on KotobaAvatarGear.buyGear must also be blocked
  const directBypass = Gear.buyGear(Study.profile, 'gear-head-beanie');
  assert.equal(directBypass.ok, false, 'Direct KotobaAvatarGear.buyGear blocked without shop session');
  assert.equal(directBypass.reason, 'shop_required');

  const potRes = Rpg.buyShopItem('onigiri', 1);
  assert.equal(potRes.ok, false, 'buyShopItem blocked in menu');
  assert.equal(potRes.reason, 'shop_required');

  const sellRes = Rpg.sellMaterial('yakusou', 1);
  assert.equal(sellRes.ok, false, 'sellMaterial blocked in menu');
  assert.equal(sellRes.reason, 'shop_required');

  const craftRes = Rpg.craftRecipe('craft_kaifuku');
  assert.equal(craftRes.ok, false, 'craftRecipe blocked in menu');
  assert.equal(craftRes.reason, 'shop_required');

  const ramenRes = Rpg.buyRamenBuff();
  assert.equal(ramenRes.ok, false, 'buyRamenBuff blocked in menu');
  assert.equal(ramenRes.reason, 'shop_required');

  const forgeRes = Rpg.craftOrEquipWeapon('take_katana');
  assert.equal(forgeRes.ok, false, 'forging unowned weapon blocked in menu');
  assert.equal(forgeRes.reason, 'shop_required');

  const vendRes = Rpg.buyVendingDrink('ocha');
  assert.equal(vendRes.ok, false, 'buyVendingDrink blocked in menu');
  assert.equal(vendRes.reason, 'shop_required');

  assert.equal(Study.profile.yen, yenBefore, 'Blocked menu actions must not spend yen');
  assert.equal(Study.profile.stamps, stampsBefore, 'Blocked menu actions must not spend stamps');
  assert.equal(Rpg.getItemCount('yakusou'), 5, 'Blocked sellMaterial must not remove material');

  // Equip / unequip / use owned items MUST work in menu context
  assert.equal(Study.toggleEquipItem(starterCostume.id), true, 'Equip owned wardrobe costume allowed in menu');
  assert.equal(Study.toggleAvatarGear('gear-head-cap'), true, 'Equip owned starter avatar gear allowed in menu');
  const eqOwnedWep = Rpg.craftOrEquipWeapon(D.WEAPONS[0].id);
  assert.equal(eqOwnedWep.ok, true, 'Equip owned weapon allowed in menu');
  const usePot = Rpg.useConsumable('onigiri', { hp: 50, maxHp: 100 });
  assert.equal(usePot.ok, true, 'Use owned consumable allowed in menu');

  // Meta purchases remain untouched (excluded from shop restriction)
  const freezeRes = Study.buyStreakFreeze();
  assert.equal(freezeRes.ok, true, 'buyStreakFreeze remains allowed outside shops');
  const offerRes = Study.buyPurificationOffering('stamp');
  assert.equal(offerRes.ok, true, 'buyPurificationOffering remains allowed outside shops');
}

// ---------------------------------------------------------------------------
// 2. CLOTHING SHOPS (shop_109, shop_seibu, hj_closet, hj_ribbon)
// ---------------------------------------------------------------------------
{
  const s = Study.openShopSession('shop_109');
  assert.ok(s && s.categories.includes('clothing'), 'shop_109 opens clothing session');

  assert.equal(Study.buyWardrobeItem(buyableCostume.id, 'yen').ok, true, 'Clothing shop allows wardrobe purchase');
  assert.equal(Study.buyAvatarGear('gear-head-beanie').ok, true, 'Clothing shop allows avatar clothing gear');

  // Cycle 575: former premium legendary is yen-buyable in clothing shop
  const crown = Study.buyAvatarGear('gear-head-crown');
  assert.equal(crown.ok, true, 'Former premium gear is yen-buyable in clothing shop');

  // Cross-category mismatches MUST be blocked in clothing shop
  assert.equal(Study.buyAvatarGear('gear-weapon-flame').reason, 'shop_required', 'Weapon skin blocked in clothing shop');
  assert.equal(Rpg.craftOrEquipWeapon('take_katana').reason, 'shop_required', 'Weapon forge blocked in clothing shop');
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Potion purchase blocked in clothing shop');
  assert.equal(Rpg.sellMaterial('yakusou', 1).reason, 'shop_required', 'Material sale blocked in clothing shop');
  assert.equal(Rpg.craftRecipe('craft_kaifuku').reason, 'shop_required', 'Workshop craft blocked in clothing shop');
  assert.equal(Rpg.buyRamenBuff().reason, 'shop_required', 'Ramen buff blocked in clothing shop');

  // Harajuku fashion shops also grant clothing category
  const hjSess = Study.openShopSession('hj_closet');
  assert.ok(hjSess && hjSess.categories.includes('clothing'), 'hj_closet opens clothing session');
  assert.equal(Study.buyWardrobeItem(buyableCostume2.id, 'stamp').ok, true, 'Harajuku clothing shop allows costume purchase');
  assert.ok(Study.openShopSession('hj_ribbon').categories.includes('clothing'), 'hj_ribbon opens clothing session');
  assert.ok(Study.openShopSession('shop_seibu').categories.includes('clothing'), 'shop_seibu opens clothing session');
}

// ---------------------------------------------------------------------------
// 3. WEAPON SHOP (shop_dojo)
// ---------------------------------------------------------------------------
{
  const s = Study.openShopSession('shop_dojo');
  assert.ok(s && s.categories.includes('weapon'), 'shop_dojo opens weapon session');

  const forgeOk = Rpg.craftOrEquipWeapon('take_katana');
  assert.equal(forgeOk.ok, true, 'Weapon shop allows weapon forging');
  assert.equal(forgeOk.forged, true);

  const skinOk = Study.buyAvatarGear('gear-weapon-flame');
  assert.equal(skinOk.ok, true, 'Weapon shop allows weapon skin purchase');

  // Cycle 575: former premium weapon skin is yen-buyable
  assert.equal(Study.buyAvatarGear('gear-weapon-rainbow').ok, true, 'Former premium weapon skin is yen-buyable');

  // Cross-category mismatches blocked
  assert.equal(Study.buyAvatarGear('gear-face-shades').reason, 'shop_required', 'Clothing gear blocked in weapon shop');
  assert.equal(Study.buyWardrobeItem(wardrobeData[3].id, 'yen').reason, 'shop_required', 'Costume blocked in weapon shop');
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Potion blocked in weapon shop');
  assert.equal(Rpg.sellMaterial('yakusou', 1).reason, 'shop_required', 'Material sale blocked in weapon shop');
  assert.equal(Rpg.buyRamenBuff().reason, 'shop_required', 'Ramen blocked in weapon shop');
}

// ---------------------------------------------------------------------------
// 4. ITEM SHOP (shop_pharmacy)
// ---------------------------------------------------------------------------
{
  const s = Study.openShopSession('shop_pharmacy');
  assert.ok(s && s.categories.includes('items'), 'shop_pharmacy opens items session');

  assert.equal(Rpg.buyShopItem('onigiri', 1).ok, true, 'Item shop allows potion/consumable purchase');
  assert.equal(Rpg.sellMaterial('yakusou', 1).ok, true, 'Item shop allows material selling');
  assert.equal(Rpg.craftRecipe('craft_kaifuku').ok, true, 'Item shop allows workshop crafting');

  // Cross-category mismatches blocked
  assert.equal(Study.buyAvatarGear('gear-face-shades').reason, 'shop_required', 'Clothing blocked in item shop');
  assert.equal(Study.buyAvatarGear('gear-weapon-thunder').reason, 'shop_required', 'Weapon skin blocked in item shop');
  assert.equal(Rpg.craftOrEquipWeapon('sakura_blade').reason, 'shop_required', 'Weapon forge blocked in item shop');
  assert.equal(Rpg.buyRamenBuff().reason, 'shop_required', 'Ramen blocked in item shop');
}

// ---------------------------------------------------------------------------
// 5. RAMEN SHOP (shop_ramen) & VENDING (street_vending) & NON-COMMERCE SHOP
// ---------------------------------------------------------------------------
{
  const s = Study.openShopSession('shop_ramen');
  assert.ok(s && s.categories.includes('ramen'), 'shop_ramen opens ramen session');
  assert.equal(Rpg.buyRamenBuff().ok, true, 'Ramen shop allows ramen buff order');
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Potion blocked in ramen shop');
  assert.equal(Study.buyAvatarGear('gear-face-shades').reason, 'shop_required', 'Clothing blocked in ramen shop');

  const v = Study.openShopSession('street_vending');
  assert.ok(v && v.categories.includes('vending'), 'street_vending opens vending session');
  assert.equal(Rpg.buyVendingDrink('ocha').ok, true, 'Vending machine allows drink purchase');
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Pharmacy item blocked at vending machine');

  // Non-commerce shop clears session and blocks commerce
  assert.equal(Study.openShopSession('shop_bank'), null, 'Non-commerce shop does not open session');
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Commerce blocked in non-commerce shop');

  // Explicit closeShopSession clears session
  Study.openShopSession('shop_pharmacy');
  Study.closeShopSession();
  assert.equal(Study.getActiveShopSession(), null);
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Commerce blocked after closing shop session');
}

// ---------------------------------------------------------------------------
// 6. STATIC UI & HARAJUKU WIRING CHECKS
// ---------------------------------------------------------------------------
{
  const shibaStart = studyUiSrc.indexOf('function renderShibaTab()');
  const shibaEnd = studyUiSrc.indexOf('function renderTestSettingsTab()');
  assert.ok(shibaStart > 0 && shibaEnd > shibaStart);
  const shibaBlock = studyUiSrc.slice(shibaStart, shibaEnd);
  assert.equal(shibaBlock.includes('data-action="buy-'), false, 'Phone wardrobe menu must not render costume buy buttons');
  assert.equal(shibaBlock.includes('data-gear-action="buy"'), false, 'Phone wardrobe menu must not render gear buy buttons');
  assert.ok(shibaBlock.includes('btn-goto-shop'), 'Phone wardrobe menu must provide shop location guide');

  const hubStart = studyUiSrc.indexOf('function openRpgHubModal(');
  const hubEnd = studyUiSrc.indexOf('function openVendingModal(');
  assert.ok(hubStart > 0 && hubEnd > hubStart);
  const hubBlock = studyUiSrc.slice(hubStart, hubEnd);
  assert.ok(hubBlock.includes('Study.closeShopSession()'), 'RPG Hub menu must close any shop session');
  assert.equal(hubBlock.includes('btn-item-sell'), false, 'Menu bag must not render material sell buttons');
  assert.equal(hubBlock.includes('btn-buy-pot'), false, 'Menu forge tab must not render potion buy buttons');
  assert.equal(hubBlock.includes('btn-order-ramen'), false, 'Menu forge tab must not render ramen order button');
  assert.equal(hubBlock.includes('btn-craft-recipe'), false, 'Menu forge tab must not render craft buttons');

  const dispStart = studyUiSrc.indexOf('function openShopDisplayModal(');
  assert.ok(dispStart > 0);
  const dispBlock = studyUiSrc.slice(dispStart);
  assert.ok(dispBlock.includes('Study.openShopSession(shop.id)'), 'Shop display modal must open shop session');
  assert.ok(dispBlock.includes('btn-shop-buy-pot') && dispBlock.includes('btn-shop-sell') && dispBlock.includes('btn-shop-forge-w') && dispBlock.includes('btn-shop-order-ramen'), 'Shop display modal must render category counters');

  assert.ok(harajukuSrc.includes("id: 'hj_closet'") && harajukuSrc.includes("id: 'hj_ribbon'") && harajukuSrc.includes('openShopDisplayModal'), 'Harajuku fashion shops must open clothing shop modal');
}

console.log('test-shop-system: PASS');
