#!/usr/bin/env node
// Cycle 691: the buy-5 consumable button sat next to buy-1 and
// one mistap spent up to ¥13,000 (omamori x5). Two-tap arm with
// the 600ms dwell and 6s expiry (689/690 parity), keyed by item
// and quantity; buy-1 stays one tap and clears a stale arm.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

for (const token of [
  'let shopBuyBulkArm',
  "'정말 5개 구매'",
  'shopBuyBulkArm.id === selId && shopBuyBulkArm.qty === 5',
  'performance.now() - shopBuyBulkArm.at > 6000',
  'confirmTapAllowed(shopBuyBulkArm.at, performance.now())',
]) assert.ok(study.includes(token), 'study wiring: ' + token);

// The arm gate must run before the purchase dispatch, keyed by
// item and quantity so arming one consumable cannot confirm
// another, and the arm clears before dispatch (buy-1 included).
const handler = study.split("querySelectorAll('.btn-shop-buy-pot')")[1];
assert.ok(handler.indexOf('shopBuyBulkArm.id !== b.dataset.iid') <
  handler.indexOf('Rpg.buyShopItem(b.dataset.iid, qty)'),
  'item/qty arm before bulk buy');
assert.ok(handler.indexOf('confirmTapAllowed(shopBuyBulkArm.at') <
  handler.indexOf('Rpg.buyShopItem(b.dataset.iid, qty)'),
  'dwell before bulk buy');
assert.ok(handler.indexOf("shopBuyBulkArm = { id: '', qty: 0, at: 0 };") <
  handler.indexOf('Rpg.buyShopItem(b.dataset.iid, qty)'),
  'arm clears before dispatch');
assert.ok(en.includes('"정말 5개 구매":'), 'en label');
console.log('test-shop-bulk-buy-confirm: PASS');
