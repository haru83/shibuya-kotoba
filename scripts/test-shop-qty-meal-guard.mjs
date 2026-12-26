#!/usr/bin/env node
// Cycle 585: shop consumables could only be bought one tap at a
// time (buyShopItem already took qty), and a full-HP meal whose
// buff was already covered by a stronger/longer active buff
// charged yen for zero benefit. Shop UI now offers x5, qty is
// integer-clamped, and buyRamenBuff refuses no-benefit meals
// when the caller passes HP (legacy callers unchanged).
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
const D = globalThis.window.KotobaRpgData;
assert.ok(Study && Rpg && D, 'modules mount');
Study.profile.yen = 1000000;

// x5 purchase: count and yen move by exactly 5.
Study.openShopSession('shop_pharmacy');
{
  const price = D.ITEMS.onigiri.price;
  const before = Rpg.getItemCount('onigiri');
  const yen = Study.profile.yen;
  const res = Rpg.buyShopItem('onigiri', 5);
  assert.equal(res.ok, true);
  assert.equal(Rpg.getItemCount('onigiri'), before + 5);
  assert.equal(Study.profile.yen, yen - price * 5);
  // Fractional qty floors, huge qty clamps at 99.
  const b2 = Rpg.getItemCount('onigiri');
  assert.equal(Rpg.buyShopItem('onigiri', 2.9).ok, true);
  assert.equal(Rpg.getItemCount('onigiri'), b2 + 2);
}

// Meal guard: first meal at full HP ok (buff gain), second
// identical meal at full HP refused with no charge.
Study.openShopSession('shop_ramen');
{
  const price = D.SHOP_SERVICES.shop_ramen.price;
  const yen = Study.profile.yen;
  const first = Rpg.buyRamenBuff('shop_ramen', { hp: 100, maxHp: 100 });
  assert.equal(first.ok, true, 'buff gain at full HP allowed');
  assert.equal(Study.profile.yen, yen - price);
  const second = Rpg.buyRamenBuff('shop_ramen', { hp: 100, maxHp: 100 });
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'meal_no_benefit');
  assert.equal(Study.profile.yen, yen - price, 'no charge on refusal');
  // Hurt player can always eat (heal benefit).
  const hurt = Rpg.buyRamenBuff('shop_ramen', { hp: 40, maxHp: 100 });
  assert.equal(hurt.ok, true, 'heal benefit allowed');
  // Legacy caller without HP info unchanged.
  assert.equal(Rpg.buyRamenBuff('shop_ramen').ok, true);
}

// UI wiring: x5 button + qty handler + HP passed to meal.
{
  const ui = read(join('game', 'js', 'study-ui.js'));
  assert.ok(ui.includes('data-qty="5"') && ui.includes('5개 구매'), 'x5 button');
  assert.ok(ui.includes('const qty = Math.max(1, Number(b.dataset.qty) || 1);')
    && ui.includes('Rpg.buyShopItem(b.dataset.iid, qty)'), 'qty handler');
  assert.ok(ui.includes('Rpg.buyRamenBuff(shop.id, liveGs ? { hp: liveGs.hp, maxHp: liveGs.maxHp, sp: liveGs.sp, maxSp: liveGs.maxSp }'), 'meal HP passed');
}
console.log('test-shop-qty-meal-guard: PASS');
