#!/usr/bin/env node
// Cycle 584: heal consumables also restore SP, but the full-gauge
// guard only looked at HP. At full HP with SP drained the bag said
// "HP 가득" and quick potion refused (HUD onigiri, checking both
// gauges, worked); conversely the vending path had no guard at all,
// so a pure-heal drink at full HP+SP burned yen for zero benefit.
// Guard now blocks only when neither gauge can benefit (buff items
// always usable), and use messages report clamped HP/SP amounts.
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
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {}
};
for (const f of ['avatar-gear.js', 'study-engine.js', 'rpg-data.js', 'quest-system.js']) {
  new Function('window', read(join('game', 'js', f)))(globalThis.window);
}
const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
assert.ok(Study && Rpg, 'modules mount');
Study.profile.yen = 100000;
Rpg.addItem('onigiri', 2);
Rpg.addItem('ocha', 1);
Rpg.addItem('matcha_elixir', 1);

// Full HP, drained SP: pure-heal item is usable for its SP.
{
  const check = Rpg.canUseConsumable('onigiri', 100, 100, { sp: 10, maxSp: 100 });
  assert.equal(check.ok, true, 'SP benefit makes full-HP use ok');
  const list = Rpg.getFieldHealingItems({ hp: 100, maxHp: 100, sp: 10, maxSp: 100 });
  assert.equal(list.find((it) => it.id === 'onigiri').usable, true);
  const before = Rpg.getItemCount('onigiri');
  const res = Rpg.useConsumable('onigiri', { hp: 100, maxHp: 100, sp: 10, maxSp: 100 });
  assert.equal(res.ok, true);
  assert.equal(res.healedHp, 0, 'no HP actually restored');
  assert.equal(res.healedSp, 60, 'SP restored');
  assert.ok(res.msg.includes('SP +60') && !res.msg.includes('HP +'),
    `msg reports clamped amounts: ${res.msg}`);
  assert.equal(Rpg.getItemCount('onigiri'), before - 1);
}

// Full HP and full SP: blocked, nothing consumed.
{
  const check = Rpg.canUseConsumable('onigiri', 100, 100, { sp: 100, maxSp: 100 });
  assert.equal(check.ok, false);
  assert.equal(check.reason, 'hp_full');
  const before = Rpg.getItemCount('onigiri');
  const res = Rpg.useConsumable('onigiri', { hp: 100, maxHp: 100, sp: 100, maxSp: 100 });
  assert.equal(res.ok, false);
  assert.equal(Rpg.getItemCount('onigiri'), before, 'blocked use consumes nothing');
  const list = Rpg.getFieldHealingItems({ hp: 100, maxHp: 100, sp: 100, maxSp: 100 });
  assert.equal(list.find((it) => it.id === 'onigiri').usable, false);
  assert.equal(list[0].usable, true, 'usable (buff) item sorts first for quick potion');
}

// Legacy callers without SP bounds keep HP-only behaviour; buff
// items stay usable at full gauges.
{
  assert.equal(Rpg.canUseConsumable('onigiri', 100, 100).ok, false, 'legacy HP-only block');
  assert.equal(Rpg.canUseConsumable('matcha_elixir', 100, 100, { sp: 100, maxSp: 100 }).ok,
    true, 'buff item usable at full gauges');
  // Partial clamp in message.
  const res = Rpg.useConsumable('ocha', { hp: 95, maxHp: 100, sp: 90, maxSp: 100 });
  assert.equal(res.ok, true);
  assert.equal(res.healedHp, 5);
  assert.equal(res.healedSp, 10);
  assert.ok(res.msg.includes('HP +5') && res.msg.includes('SP +10'), res.msg);
}

// Vending: pure-heal drink blocked at full gauges without spending;
// buff drink and SP-drained purchase still work.
{
  Study.openShopSession('street_vending');
  const yen = Study.profile.yen;
  const blocked = Rpg.buyVendingDrink('ocha', { hp: 100, maxHp: 100, sp: 100, maxSp: 100 });
  assert.equal(blocked.ok, false, 'pure-heal vending blocked at full gauges');
  assert.equal(blocked.reason, 'hp_full');
  assert.equal(Study.profile.yen, yen, 'blocked vending spends no yen');
  const spOnly = Rpg.buyVendingDrink('ramune', { hp: 100, maxHp: 100, sp: 0, maxSp: 100 });
  assert.equal(spOnly.ok, true, 'SP benefit allows vending purchase');
  const buff = Rpg.buyVendingDrink('genki_drink', { hp: 100, maxHp: 100, sp: 100, maxSp: 100 });
  assert.equal(buff.ok, true, 'buff drink buyable at full gauges');
  Study.closeShopSession();
}

// Wiring: bag, quick potion and vending pass live SP gauges.
{
  const game = read('game/js/game.js');
  const ui = read('game/js/study-ui.js');
  assert.ok(game.includes('getFieldHealingItems({ hp: state.hp, maxHp: state.maxHp, sp: state.sp, maxSp: state.maxSp })'));
  assert.ok(game.includes('state.hp >= state.maxHp && state.sp >= state.maxSp'));
  assert.ok(ui.includes('sp: liveState ? liveState.sp : null'));
  assert.ok(ui.includes('HP·SP 가득'), 'bag/vending full label');
  assert.ok(ui.includes('buyVendingDrink(b.dataset.iid, live'));
}
console.log('test-consumable-full-gauge: PASS');
