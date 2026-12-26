#!/usr/bin/env node
// Cycle 575 (user feedback): hero wardrobe shows owned items only,
// no paid items — all fashion is bought with in-game yen, and the
// catalogue doubles to 56 items (8 per slot).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Gear = require(join(root, 'game/js/avatar-gear.js'));
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const gearSrc = readFileSync(join(root, 'game/js/avatar-gear.js'), 'utf8');

assert.equal(Gear.ITEMS.length, 56, '56 fashion items');
for (const slot of Gear.SLOT_IDS) {
  assert.equal(Gear.ITEMS.filter((it) => it.slot === slot).length, 8, `${slot} has 8 items`);
}
const ids = new Set(Gear.ITEMS.map((it) => it.id));
assert.equal(ids.size, 56, 'unique ids');
for (const it of Gear.ITEMS) {
  assert.ok(['starter', 'yen'].includes(it.acquire.type), `${it.id} starter/yen only`);
  assert.ok(!('price' in it), `${it.id} has no paid price`);
  if (it.acquire.type === 'yen') {
    assert.ok(it.acquire.yen > 0 && it.acquire.level >= 1, `${it.id} yen price + level`);
  }
}
for (const src of [gearSrc, ui, engine]) {
  assert.ok(!src.includes('premium'), 'no premium path remains');
  assert.ok(!src.includes('유료 · 준비 중'), 'no paid placeholder remains');
}
// Former premium legendaries are yen-buyable now.
for (const id of ['gear-head-crown', 'gear-face-star', 'gear-top-galaxy',
  'gear-bottom-rainbow', 'gear-shoes-gold', 'gear-back-jet', 'gear-weapon-rainbow']) {
  const it = Gear.byId(id);
  assert.equal(it.acquire.type, 'yen', `${id} yen`);
  const profile = { yen: 999999, level: 99, avatarGear: { owned: [], equipped: {} } };
  const res = Gear.buyGear(profile, id);
  assert.ok(res.ok && profile.avatarGear.owned.includes(id), `${id} buyable with yen`);
  assert.equal(profile.yen, 999999 - it.acquire.yen, `${id} yen deducted`);
}
// Wardrobe surface filters to owned; shop surface keeps full catalogue.
assert.ok(ui.includes('it.slot === gearSlotFilter && gear.owned.includes(it.id)'),
  'wardrobe owned-only filter');
assert.ok(ui.includes('이 부위 보유 아이템이 없어요.'), 'empty slot guidance');
assert.ok(!ui.includes('${gear.owned.length}/${Gear.ITEMS.length} 보유'),
  'no owned/total denominator in wardrobe');
assert.ok(ui.includes("Gear.ITEMS.filter((it) => it.slot !== 'weapon'"),
  'clothing shop shows full catalogue');
// Economy sink: yen pool covers all non-starters, stamp pool is null.
assert.equal(Gear.gearSinkSummary([], 'stamp', 99, 999), null, 'no stamp gear sink');
const sink = Gear.gearSinkSummary([], 'yen', 99, 999999);
assert.equal(sink.total, 49, '49 yen fashion items');
console.log('test-hero-fashion-yen-only: PASS');
