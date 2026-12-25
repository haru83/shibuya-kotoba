#!/usr/bin/env node
// Cycle 496 (user feedback, UI overhaul stage 6): clothing shop slots.
// Avatar outfits, pet costumes and weapon skins were the last shop
// surfaces still rendering always-on text cards with intro banners;
// now they use the bag's AC circular slots + one detail panel.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');

for (const token of ['function shopGearGridHtml', 'function shopGearActionHtml',
  "aria-label=\"${ariaLabel}\"", "'주인공 의상 슬롯'", 'aria-label="펫 코스튬 슬롯"',
  "'무기 스킨 슬롯'", 'data-shop-costume-act="buy-stamp"',
  'data-shop-costume-act="buy-yen"', 'data-shop-gear-act="buy"',
  'data-shop-gear-act="equip"', 'slot-badge-rare', 'bag-selected-label']) {
  assert.ok(ui.includes(token), `clothing shop slot token: ${token}`);
}
// Old text-card grid + intro banners gone from the shop surfaces.
for (const gone of ['shop-grid', '옷가게에서 주인공 의상을 구매하고',
  '펫 코스튬을 스탬프나 엔으로 구매하고',
  '무기 외형 스킨을 구매하고 장착할 수 있어요']) {
  assert.ok(!ui.includes(gone), `clothing shop card removed: ${gone}`);
}
// Selection resets when the slot filter chips change.
assert.ok(ui.includes("clothingAvatarSlot = b.dataset.slot || 'all'; shopSelId = null;"),
  'avatar filter resets selection');
assert.ok(ui.includes("clothingCostumeSlot = b.dataset.slot || 'all'; shopSelId = null;"),
  'costume filter resets selection');
// New strings translated.
for (const key of ['"표시할 상품이 없어요."', '"주인공 의상 슬롯"',
  '"펫 코스튬 슬롯"', '"무기 스킨 슬롯"']) {
  assert.ok(en.includes(key), `en entry: ${key}`);
}
console.log('test-clothing-shop-slot-grid: PASS');
