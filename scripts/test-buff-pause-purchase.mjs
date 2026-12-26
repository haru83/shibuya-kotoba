#!/usr/bin/env node
// Cycle 594: a buff bought/used while a menu/dialog had the buff
// clock paused ticked (and could expire) behind the UI, because
// only expiries that existed at pause start were frozen/shifted.
// applyBuff now anchors the merge at the pause start and adopts
// the resulting expiries into the pause snapshot, so the full
// duration starts counting when the UI closes.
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
assert.ok(Study && Rpg && Rpg.setBuffClockPaused, 'modules mount');
Study.profile.yen = 1000000;
const FULL = { hp: 100, maxHp: 100, sp: 100, maxSp: 100 };

// 1) No active buff: pause opened 10 minutes ago, meal bought
// inside the UI. HUD must show the full 300s, not an expired buff.
{
  Rpg.state.activeBuff = null;
  const pauseStart = Date.now() - 600000;
  assert.equal(Rpg.setBuffClockPaused(true, pauseStart), true);
  Study.openShopSession('shop_ramen');
  const bought = Rpg.buyRamenBuff('shop_ramen', { hp: 50, maxHp: 100 });
  assert.equal(bought.ok, true, 'meal bought inside UI');
  const hud = Rpg.getBuffHudState();
  assert.ok(hud, 'buff visible while UI open');
  assert.equal(hud.atkRemainingSec, 300, 'full duration frozen in UI (atk)');
  assert.equal(hud.dropRemainingSec, 300, 'full duration frozen in UI (drop)');
  // Close the UI 15 minutes after it opened: expiry shifts by the
  // whole pause, so the full duration remains at resume.
  const resume = pauseStart + 900000;
  assert.equal(Rpg.setBuffClockPaused(false, resume), true);
  const buff = Rpg.getActiveBuff();
  assert.ok(buff, 'buff survives UI close');
  assert.equal(buff.atkExpiresAt, resume + 300000, 'atk expiry = resume + duration');
  assert.equal(buff.dropExpiresAt, resume + 300000, 'drop expiry = resume + duration');
  Study.closeShopSession();
}

// 2) Existing frozen buff replaced by a stronger one inside the
// UI: the new stat freezes too, the kept stat keeps its frozen
// remaining time.
{
  const pauseStart = Date.now() - 600000;
  Rpg.state.activeBuff = {
    name: 'old', atkPct: 10, dropPct: 10, atkName: 'old', dropName: 'old',
    atkExpiresAt: pauseStart + 120000, dropExpiresAt: pauseStart + 120000,
    expiresAt: pauseStart + 120000
  };
  assert.equal(Rpg.setBuffClockPaused(true, pauseStart), true);
  Rpg.addItem('genki_drink', 1); // atk +20 / drop +10, 180s
  assert.equal(Rpg.useConsumable('genki_drink', FULL).ok, true, 'stronger buff used in UI');
  const hud = Rpg.getBuffHudState();
  assert.equal(hud.atkPct, 20, 'atk replaced');
  assert.equal(hud.atkRemainingSec, 180, 'new atk full duration frozen');
  assert.equal(hud.dropRemainingSec, 180, 'equal drop extended to candidate duration');
  const resume = pauseStart + 900000;
  assert.equal(Rpg.setBuffClockPaused(false, resume), true);
  const buff = Rpg.getActiveBuff();
  assert.equal(buff.atkExpiresAt, resume + 180000, 'atk expiry shifted by pause');
  assert.equal(buff.dropExpiresAt, resume + 180000, 'drop expiry shifted by pause');
}

// 3) Weaker buff inside the UI: stronger frozen buff is kept with
// its frozen remaining time (no accidental extension).
{
  const pauseStart = Date.now() - 600000;
  Rpg.state.activeBuff = {
    name: 'strong', atkPct: 30, dropPct: 0, atkName: 'strong', dropName: '',
    atkExpiresAt: pauseStart + 120000, dropExpiresAt: 0,
    expiresAt: pauseStart + 120000
  };
  assert.equal(Rpg.setBuffClockPaused(true, pauseStart), true);
  Rpg.addItem('matcha_elixir', 1); // atk +15, 180s
  assert.equal(Rpg.useConsumable('matcha_elixir',
    { hp: 50, maxHp: 100, sp: 100, maxSp: 100 }).ok, true, 'weaker buff used for heal');
  const hud = Rpg.getBuffHudState();
  assert.equal(hud.atkPct, 30, 'stronger atk kept');
  assert.equal(hud.atkRemainingSec, 120, 'kept atk remaining unchanged');
  const resume = pauseStart + 900000;
  assert.equal(Rpg.setBuffClockPaused(false, resume), true);
  assert.equal(Rpg.getActiveBuff().atkExpiresAt, resume + 120000,
    'kept atk shifted by pause only');
}

// 4) No pause: normal wall-clock behaviour unchanged.
{
  Rpg.state.activeBuff = null;
  Rpg.addItem('genki_drink', 1);
  const before = Date.now();
  assert.equal(Rpg.useConsumable('genki_drink', FULL).ok, true);
  const buff = Rpg.getActiveBuff();
  assert.ok(buff.atkExpiresAt >= before + 180000
    && buff.atkExpiresAt <= Date.now() + 180000, 'unpaused expiry = now + duration');
}

console.log('test-buff-pause-purchase: PASS');
