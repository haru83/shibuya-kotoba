#!/usr/bin/env node
// Cycle 590: buff consumables bypassed the full-gauge guard, so at
// full HP+SP with an equal/stronger buff already running (mergeBuff
// keeps the stronger stat and discards the item's, duration too)
// using one -- or buying a buff drink / meal -- paid for zero
// benefit. isBuffCovered mirrors mergeBuff per stat: stronger
// active = covered even if expiring soon, equal = covered only
// when it outlasts the candidate, stronger candidate = real gain.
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
assert.ok(Study && Rpg && Rpg.isBuffCovered, 'modules mount + helper exported');
Study.profile.yen = 1000000;
Rpg.addItem('matcha_elixir', 3); // atk +15, 180s
Rpg.addItem('genki_drink', 3); // atk +20 / drop +10, 180s
Rpg.addItem('omamori', 2); // drop +20, 240s
const FULL = { hp: 100, maxHp: 100, sp: 100, maxSp: 100 };

// No active buff: buff item at full gauges is a real gain.
assert.equal(Rpg.isBuffCovered(15, 0, 180), false);
assert.equal(Rpg.useConsumable('genki_drink', FULL).ok, true, 'first buff applies');
assert.equal(Rpg.getItemCount('genki_drink'), 2);

// Weaker (matcha atk15 < 20) and equal (genki again) at full
// gauges: blocked, nothing consumed.
for (const id of ['matcha_elixir', 'genki_drink']) {
  const before = Rpg.getItemCount(id);
  const check = Rpg.canUseConsumable(id, 100, 100, { sp: 100, maxSp: 100 });
  assert.equal(check.ok, false, `${id} covered at full gauges`);
  assert.equal(check.reason, 'buff_no_benefit');
  assert.equal(Rpg.useConsumable(id, FULL).ok, false);
  assert.equal(Rpg.getItemCount(id), before, `${id} not consumed`);
  const list = Rpg.getFieldHealingItems(FULL);
  assert.equal(list.find((it) => it.id === id).usable, false, `${id} unusable in field list`);
}

// Stronger candidate stat (omamori drop20 > 10) still usable.
assert.equal(Rpg.useConsumable('omamori', FULL).ok, true, 'stronger drop buff applies');
// Now genki is covered on both stats (atk equal/long, drop weaker).
assert.equal(Rpg.canUseConsumable('genki_drink', 100, 100, { sp: 100, maxSp: 100 }).reason,
  'buff_no_benefit');

// Any gauge benefit allows use despite a covered buff.
assert.equal(Rpg.useConsumable('matcha_elixir', { hp: 50, maxHp: 100, sp: 100, maxSp: 100 }).ok,
  true, 'HP heal benefit allowed');
assert.equal(Rpg.useConsumable('matcha_elixir', { hp: 100, maxHp: 100, sp: 0, maxSp: 100 }).ok,
  true, 'SP heal benefit allowed');
// Legacy caller without SP bounds keeps old behaviour.
assert.equal(Rpg.canUseConsumable('matcha_elixir', 100, 100).ok, true, 'legacy no-SP allowed');

// Equal stat expiring soon: candidate extends, so allowed.
// Stronger stat expiring soon: merge discards candidate, blocked.
{
  const soon = Date.now() + 5000;
  Rpg.state.activeBuff = {
    name: 'test', atkPct: 20, dropPct: 20,
    atkName: 'test', dropName: 'test',
    atkExpiresAt: soon, dropExpiresAt: soon, expiresAt: soon
  };
  assert.equal(Rpg.isBuffCovered(20, 10, 180), false, 'equal atk expiring soon extends');
  assert.equal(Rpg.isBuffCovered(15, 0, 180), true, 'weaker atk discarded even if stronger expires soon');
  assert.equal(Rpg.canUseConsumable('matcha_elixir', 100, 100, { sp: 100, maxSp: 100 }).reason,
    'buff_no_benefit');
  assert.equal(Rpg.canUseConsumable('genki_drink', 100, 100, { sp: 100, maxSp: 100 }).ok, true);
}

// Vending + meal: covered buff at full gauges charges nothing.
{
  const far = Date.now() + 600000;
  Rpg.state.activeBuff = {
    name: 'test', atkPct: 30, dropPct: 30,
    atkName: 'test', dropName: 'test',
    atkExpiresAt: far, dropExpiresAt: far, expiresAt: far
  };
  Study.openShopSession('street_vending');
  const yen = Study.profile.yen;
  const blocked = Rpg.buyVendingDrink('genki_drink', FULL);
  assert.equal(blocked.ok, false, 'covered buff drink blocked');
  assert.equal(blocked.reason, 'buff_no_benefit');
  assert.equal(Study.profile.yen, yen, 'no yen spent');
  assert.equal(Rpg.buyVendingDrink('genki_drink', { hp: 10, maxHp: 100, sp: 100, maxSp: 100 }).ok,
    true, 'hurt player can buy');
  Study.openShopSession('shop_ramen');
  const yen2 = Study.profile.yen;
  const meal = Rpg.buyRamenBuff('shop_ramen', { hp: 100, maxHp: 100 });
  assert.equal(meal.ok, false, 'meal covered by stronger buff blocked');
  assert.equal(meal.reason, 'meal_no_benefit');
  assert.equal(Study.profile.yen, yen2, 'meal not charged');
  Study.closeShopSession();
}

// UI wiring: bag + vending surface the no-benefit state.
{
  const ui = read('game/js/study-ui.js');
  assert.ok(ui.includes("useCheck.reason === 'buff_no_benefit' ? '효과 없음'"), 'bag label');
  assert.ok(ui.includes('Rpg.isBuffCovered(it.buffAtkPct, it.buffDropPct, it.buffDurationSec)'),
    'vending covered check');
  assert.ok(ui.includes("buffCovered ? '효과 없음' : 'HP·SP 가득'"), 'vending label');
}
console.log('test-buff-no-benefit: PASS');
