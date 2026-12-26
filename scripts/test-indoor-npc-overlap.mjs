#!/usr/bin/env node
// Cycle 709 (user feedback): NPCs in the Shibuya manga cafe/dojo
// read as overlapped at the same spot -- the six occupants sat in
// three aligned columns (seated behind standing, pilot in front of
// the mystic) in the middle of the room. Full audit of every shop
// interior (15 Shibuya + village): occupants (lesson NPCs, ambient
// guests, village owner) must keep clear of each other, of the
// board/display/seat/spawn/exit anchors, and standing occupants
// must not stand inside big-furniture colliders. The audit also
// found bic NPCs on TV-table corners, a station NPC against the
// ticket gate, 109 mannequins / salon chairs ~1m from lesson NPCs,
// and guests 1.6m from lesson NPCs -- all respread.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
const npcs = JSON.parse(
  readFileSync(join(root, 'game', 'data', 'shibuya_npcs.json'), 'utf8'));

const window = { THREE: {}, KotobaToon: {} };
vm.runInNewContext(src, { window, console });
const I = window.ShibuyaInteriors;
assert.ok(I && I.INDOOR_LAYOUTS, 'interior exports');

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function auditShop(shop, occupants, layout) {
  for (let i = 0; i < occupants.length; i++) {
    for (let j = i + 1; j < occupants.length; j++) {
      assert.ok(dist(occupants[i], occupants[j]) >= 2.0,
        `${shop}: ${occupants[i].id} vs ${occupants[j].id} ` +
        `${dist(occupants[i], occupants[j]).toFixed(2)}m < 2.0m`);
    }
  }
  const anchors = [
    ['board', layout.board[0], layout.board[1]],
    ['display', layout.display[0], layout.display[1]],
    ['seat', layout.seat[0], layout.seat[1]],
    ['spawn', 0, 3.9],
    ['exit', 0, 5.5]
  ];
  for (const n of occupants) {
    assert.ok(Math.abs(n.x) <= 7.8 && n.z >= -5.6 && n.z <= 5.9,
      `${shop}: ${n.id} inside room (${n.x},${n.z})`);
    for (const [label, ax, az] of anchors) {
      assert.ok(Math.hypot(n.x - ax, n.z - az) >= 1.4,
        `${shop}: ${n.id} clear of ${label}`);
    }
    if (n.pose !== 'sit') {
      for (const [cx, cz, w, d] of layout.colliders) {
        assert.ok(!(Math.abs(n.x - cx) < w / 2 + 0.45
          && Math.abs(n.z - cz) < d / 2 + 0.45),
          `${shop}: standing ${n.id} outside collider ${cx},${cz}`);
      }
    }
  }
}

for (const shop of Object.keys(I.INDOOR_LAYOUTS)) {
  const occupants = [
    ...npcs.filter((n) => n.shopId === shop)
      .map((n) => ({ id: n.id, x: n.ix, z: n.iz, pose: n.pose })),
    ...(I.INDOOR_GUESTS[shop] || [])
      .map((g, i) => ({ id: `guest${i}`, x: g.ix, z: g.iz, pose: g.pose }))
  ];
  auditShop(shop, occupants, I.INDOOR_LAYOUTS[shop]);
}

// Village shops: owner behind counter + two ambient guests.
auditShop('village', [
  { id: 'owner', x: 0, z: -4.3, pose: 'stand' },
  ...I.villageGuestsFor({ id: 'village_x', category: 'items' })
    .map((g, i) => ({ id: `guest${i}`, x: g.ix, z: g.iz, pose: g.pose }))
], I.villageLayoutFor({ id: 'village_x', category: 'items' }));

// Dojo specifically: no aligned columns left (the reported overlap)
// and a wide minimum spacing across the full room width.
const dojo = npcs.filter((n) => n.shopId === 'shop_dojo')
  .map((n) => ({ id: n.id, x: n.ix, z: n.iz }));
assert.equal(dojo.length, 6, 'dojo keeps 6 NPCs');
for (let i = 0; i < dojo.length; i++) {
  for (let j = i + 1; j < dojo.length; j++) {
    assert.ok(dist(dojo[i], dojo[j]) >= 3.4,
      `dojo spacing ${dojo[i].id} vs ${dojo[j].id}`);
    assert.ok(Math.abs(dojo[i].x - dojo[j].x) >= 1.2
      || Math.abs(dojo[i].z - dojo[j].z) >= 5.5,
      `dojo column ${dojo[i].id} vs ${dojo[j].id}`);
  }
}
const byId = new Map(dojo.map((n) => [n.id, n]));
assert.deepEqual([byId.get('npc_anime_aq-pilot-01').x,
  byId.get('npc_anime_aq-pilot-01').z], [2.8, 0.6], 'pilot respread');
assert.ok(src.includes('[2.8, 1.6, 2.2, 1.3]'), 'dojo center table collider moved');
assert.ok(src.includes("x: 2.8, y: 0.56, z: 1.6"), 'dojo books follow table');

// Furniture that read as extra people next to lesson NPCs.
for (const token of [
  "prop_fashion_mannequin', group, { x: -6.6, y: 0, z: -1.6",
  "prop_fashion_mannequin', group, { x: 6.6, y: 0, z: -1.6",
  "prop_salon_chair', group, { x: -6.6, y: 0, z: -0.4",
  "prop_salon_chair', group, { x: 6.6, y: 0, z: -0.4"
]) assert.ok(src.includes(token), `cycle 709 furniture respread: ${token}`);

console.log('test-indoor-npc-overlap: PASS (15 shops + village, dojo columns broken)');
