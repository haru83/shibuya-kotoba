#!/usr/bin/env node
// Cycle 696: a meal refills SP as well as HP, but the no-benefit
// guard only looked at HP. At full HP with SP drained and the
// meal buff already covered, it refused the meal claiming no
// effect. SP bounds now join the guard; unknown SP (legacy
// callers) keeps the HP-only behaviour.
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
Study.profile.yen = 1000000;
Study.openShopSession('shop_ramen');
const price = D.SHOP_SERVICES.shop_ramen.price;

// First meal installs the buff (gain even at full gauges).
assert.equal(Rpg.buyRamenBuff('shop_ramen',
  { hp: 100, maxHp: 100, sp: 100, maxSp: 100 }).ok, true);
// Full HP + drained SP: SP refill is a real benefit, allow+charge.
const yen = Study.profile.yen;
const spMeal = Rpg.buyRamenBuff('shop_ramen',
  { hp: 100, maxHp: 100, sp: 10, maxSp: 100 });
assert.equal(spMeal.ok, true, 'SP benefit allowed');
assert.equal(Study.profile.yen, yen - price);
// Both gauges full + covered buff: refuse, no charge, SP message.
const refused = Rpg.buyRamenBuff('shop_ramen',
  { hp: 100, maxHp: 100, sp: 100, maxSp: 100 });
assert.equal(refused.ok, false);
assert.equal(refused.reason, 'meal_no_benefit');
assert.ok(refused.msg.includes('HP·SP'), 'message names both gauges');
assert.equal(Study.profile.yen, yen - price, 'no charge on refusal');
// Legacy caller without SP bounds keeps the HP-only guard.
assert.equal(Rpg.buyRamenBuff('shop_ramen',
  { hp: 100, maxHp: 100 }).reason, 'meal_no_benefit');
// Hurt player still always eats.
assert.equal(Rpg.buyRamenBuff('shop_ramen',
  { hp: 40, maxHp: 100, sp: 100, maxSp: 100 }).ok, true);

// UI wiring passes live SP bounds.
const ui = read(join('game', 'js', 'study-ui.js'));
assert.ok(ui.includes('sp: liveGs.sp, maxSp: liveGs.maxSp'), 'meal SP passed');
console.log('test-meal-sp-benefit: PASS');
