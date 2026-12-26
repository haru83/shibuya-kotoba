#!/usr/bin/env node
// Cycle 645: village shop counters in lazy zone modules loaded
// study-ui themselves and entered unconditionally, so walking away,
// changing zone, or dying during the load still teleported the
// player into the shop, and a load failure was silent. Every village
// counter must route through enterVillageShopWhenReady, which
// revalidates the intent (lazyRetryStillHere) and surfaces load
// failure via withUI's toast.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const game = read('game/js/game.js');

// Central helper: dead/title guard, immediate entry when UI is
// ready, intent-revalidated lazy entry otherwise, explicit failure
// when no loader exists, and public export for zone modules.
for (const token of [
  'function enterVillageShopWhenReady(shopCfg, returnZone) {',
  "if (!shopCfg || !shopCfg.id || state.dead || state.mode === 'title') return false;",
  'return enterVillageShop(shopCfg, returnZone);',
  'withUI(lazyRetryStillHere(() => enterVillageShop(shopCfg, returnZone)));',
  "showToast('로딩에 실패했어요. 다시 시도해 주세요.');",
  '    enterVillageShopWhenReady,'
]) assert.ok(game.includes(token), 'game.js wired: ' + token);

// The helper must capture intent before the async load: lazyRetryStillHere
// is constructed inside enterVillageShopWhenReady, not after loading.
const helperStart = game.indexOf('function enterVillageShopWhenReady');
const helperEnd = game.indexOf('function exitShop()', helperStart);
const helper = game.slice(helperStart, helperEnd);
assert.ok(helper.indexOf('lazyRetryStillHere') > 0
  && helper.indexOf('lazyRetryStillHere') < helper.indexOf('return true;'),
  'intent captured before async load');

// All six village modules use the central guard with their own zone,
// keep the modal-only fallback, and no longer self-load study-ui
// with a silent catch.
const zones = [
  ['game/js/asakusa-system.js', 'asakusa'],
  ['game/js/harajuku-system.js', 'harajuku'],
  ['game/js/kyoto-system.js', 'kyoto'],
  ['game/js/okinawa-system.js', 'okinawa'],
  ['game/js/osaka-system.js', 'osaka'],
  ['game/js/sapporo-system.js', 'sapporo']
];
for (const [file, zone] of zones) {
  const src = read(file);
  assert.ok(src.includes(
    `window.KotobaGame.enterVillageShopWhenReady(shopCfg, '${zone}')`),
    `${file}: central guard for ${zone}`);
  assert.ok(src.includes('window.KotobaUI.openShopDisplayModal(shopCfg, { shopOnly: true })'),
    `${file}: modal fallback kept`);
  assert.ok(!src.includes("KotobaLazy.load('study-ui').then(openNow)"),
    `${file}: unguarded self-load removed`);
  assert.ok(!src.includes('.catch(() => {})'),
    `${file}: silent load failure removed`);
}

console.log('test-village-shop-lazy-entry-guard: PASS');
