#!/usr/bin/env node
// Cycle 689: bulk sell (전부/여분 판매) sat next to sell-1 and
// one mistap dumped every crafting material at 35% of list,
// irreversibly. Two-tap arm with the 600ms dwell and 6s expiry
// (687/688 parity); sell-1 stays one tap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

for (const token of [
  'let shopSellAllArm',
  "'정말 여분 판매' : '정말 전부 판매'",
  'performance.now() - shopSellAllArm.at > 6000',
  'confirmTapAllowed(shopSellAllArm.at, performance.now())',
]) assert.ok(study.includes(token), 'study wiring: ' + token);

// The arm gate must run before the bulk sell dispatch, and only
// for qty > 1 so sell-1 remains a single tap.
const handler = study.split("'.btn-shop-sell'")[1];
assert.ok(handler.indexOf('if (qty > 1)') <
  handler.indexOf('Rpg.sellMaterial'), 'bulk gate before sell');
assert.ok(handler.indexOf('confirmTapAllowed(shopSellAllArm.at') <
  handler.indexOf('Rpg.sellMaterial'), 'dwell before sell');
for (const token of ['"정말 전부 판매":', '"정말 여분 판매":'])
  assert.ok(en.includes(token), 'en label: ' + token);
console.log('test-shop-sell-all-confirm: PASS');
