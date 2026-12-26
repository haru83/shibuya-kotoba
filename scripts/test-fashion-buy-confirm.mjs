#!/usr/bin/env node
// Cycle 693: protagonist fashion (up to ¥95,000) and pet
// costumes (up to 25 stamps / ¥25,000) were one-tap buys next
// to equip buttons. Pricey buys arm first (¥10,000+ / 10+
// stamps), confirm after the 600ms dwell, expire in 6s, and
// are keyed by surface+item+currency. Equip and cheap buys
// stay one tap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const gear = readFileSync(join(root, 'game/js/avatar-gear.js'), 'utf8');
const wardrobe = JSON.parse(readFileSync(join(root, 'game/data/wardrobe.json'), 'utf8'));

for (const token of [
  'let fashionBuyArm',
  "'정말 구매'",
  'fashionBuyArm.key === `gear:${it.id}`',
  'fashionBuyArm.key === `costume:${sel.id}:stamp`',
  'fashionBuyArm.key === `costume:${sel.id}:yen`',
  'performance.now() - fashionBuyArm.at > 6000',
  'confirmTapAllowed(fashionBuyArm.at, performance.now())',
  'Number(b.dataset.price) >= 10000',
  'Number(b.dataset.price) >= 10',
  'data-price="${it.acquire.yen}"',
  'data-price="${sel.stampCost}"',
  'data-price="${sel.yenCost}"',
]) assert.ok(study.includes(token), 'study wiring: ' + token);

// Arm gates run before both purchase dispatches and clear first.
const gearHandler = study.split("querySelectorAll('[data-shop-gear-act]')")[1];
assert.ok(gearHandler.indexOf('Number(b.dataset.price) >= 10000') <
  gearHandler.indexOf('Study.buyAvatarGear(id)'), 'gear arm before buy');
assert.ok(gearHandler.indexOf("fashionBuyArm = { key: '', at: 0 };") <
  gearHandler.indexOf('Study.buyAvatarGear(id)'), 'gear arm clears before buy');
const costumeHandler = study.split("querySelectorAll('[data-shop-costume-act]')")[1];
assert.ok(costumeHandler.indexOf('const pricey') <
  costumeHandler.indexOf('Study.buyWardrobeItem(id, currency)'), 'costume arm before buy');
assert.ok(costumeHandler.includes('`costume:${id}:${currency}`'),
  'costume arm keyed by currency');

// The guarded prices really exist in the catalogs.
assert.ok(gear.includes('yen: 95000'), 'max fashion price present');
assert.equal(Math.max(...wardrobe.map((it) => it.stampCost)), 25);
assert.equal(Math.max(...wardrobe.map((it) => it.yenCost)), 25000);
assert.ok(en.includes('"정말 구매":'), 'en label');
console.log('test-fashion-buy-confirm: PASS');
