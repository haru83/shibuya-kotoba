#!/usr/bin/env node
// Cycle 380: G2 indoor ambient guests fill sparse shops to >=4 occupants.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
const npcs = JSON.parse(readFileSync(join(root, 'game', 'data', 'shibuya_npcs.json'), 'utf8'));

const window = { THREE: {}, KotobaToon: {} };
vm.runInNewContext(src, { window, console });
const I = window.ShibuyaInteriors;
assert.ok(I, 'ShibuyaInteriors exported');
assert.ok(I.INDOOR_GUESTS, 'INDOOR_GUESTS exported');
assert.equal(typeof I.pickIndoorActivity, 'function');

const shops = Object.keys(I.INDOOR_LAYOUTS);
assert.equal(shops.length, 15, '15 indoor shops');
let guestTotal = 0;
for (const shop of shops) {
  const lesson = npcs.filter((n) => n.shopId === shop);
  const guests = I.INDOOR_GUESTS[shop] || [];
  guestTotal += guests.length;
  assert.ok(lesson.length + guests.length >= 4,
    `${shop} occupants ${lesson.length}+${guests.length} >= 4`);
  const layout = I.INDOOR_LAYOUTS[shop];
  guests.forEach((g, idx) => {
    assert.ok(g.pose === 'sit' || g.pose === 'stand', `${shop} guest ${idx} pose`);
    assert.ok(Math.abs(g.ix) <= 7.8 && g.iz >= -5.6 && g.iz <= 5.9,
      `${shop} guest ${idx} inside room`);
    for (const [cx, cz, w, d] of layout.colliders) {
      assert.ok(!(Math.abs(g.ix - cx) < w / 2 + 0.6 && Math.abs(g.iz - cz) < d / 2 + 0.6),
        `${shop} guest ${idx} outside collider ${cx},${cz}`);
    }
    for (const n of lesson) {
      assert.ok(Math.hypot(g.ix - n.ix, g.iz - n.iz) >= 1.6,
        `${shop} guest ${idx} clear of lesson NPC ${n.id}`);
    }
    // clear of board/display/seat anchors, spawn and exit mat
    for (const [ax, az] of [layout.board, layout.display, layout.seat, [0, 3.9], [0, 5.5]]) {
      assert.ok(Math.hypot(g.ix - ax, g.iz - az) >= 1.4,
        `${shop} guest ${idx} clear of anchor ${ax},${az}`);
    }
    const cfg = { ...g, id: `guest_${shop}_${idx}`, ambient: true };
    const act = I.pickIndoorActivity(cfg, idx + lesson.length, shop);
    assert.ok(act.kind && act.kind !== 'counter', `${shop} guest ${idx} activity ${act.kind}`);
    assert.ok(act.kind.startsWith(g.pose === 'sit' ? 'sit_' : 'stand_'),
      `${shop} guest ${idx} activity matches pose`);
  });
}
assert.equal(guestTotal, 16, '16 ambient guests total');
assert.equal((I.INDOOR_GUESTS.shop_clinic || []).length, 3, 'clinic was sparsest (1 lesson NPC)');

// Ambient guests must not look interactable: no ring/gem/label wiring.
assert.ok(src.includes('if (!cfg.ambient)'), 'ambient marker skip');
assert.ok(src.includes('indoorGuests = (INDOOR_GUESTS[shop.id] || villageGuestsFor(shop))'), 'guest spawn wiring');
assert.ok(src.includes('const dist = animateIndoorNpc(g, dt, time, player)'), 'guest animation wiring');
assert.ok(src.includes('indoorGuests = [];'), 'guest clear wiring');

console.log('test-indoor-guests: PASS (15 shops >=4 occupants, 16 guests, colliders/anchors clear)');
