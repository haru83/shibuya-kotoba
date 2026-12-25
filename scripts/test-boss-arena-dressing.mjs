#!/usr/bin/env node
// Cycle 407: boss rooms doubled to 26x22m in cycle 403, but their
// dressing stayed on the perimeter. Every boss arena now gets a
// collider-free ritual inlay (rings + rune ticks + eight braziers)
// that keeps doorway mouths and the telegraph centre clear.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8'), { window, console });
vm.runInNewContext(dungeonSrc, { window, console });
const D = window.ShibuyaDungeon;
assert.equal(typeof D.bossArenaDressingPlan, 'function', 'bossArenaDressingPlan exported');
assert.equal(D.bossArenaDressingPlan(null, 'shibuya', 20), null, 'null layout is safe');

let bossFloors = 0;
let braziers = 0;
const accents = new Set();
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const layout = D.generateLayout(floor, d.id);
    const plan = D.bossArenaDressingPlan(layout, d.id, floor);
    if (layout.type !== 'boss') {
      assert.equal(plan, null, `${d.id} ${floor}F non-boss floor has no arena dressing`);
      continue;
    }
    bossFloors++;
    const room = layout.rooms.find((r) => r.role === 'boss');
    assert.ok(plan, `${d.id} ${floor}F boss arena plan exists`);
    assert.equal(plan.roomId, room.id, 'plan targets the boss room');
    assert.equal(plan.braziers.length, 8, `${d.id} ${floor}F has eight braziers`);
    assert.equal(plan.ticks.length, 16, 'sixteen rune ticks');
    assert.equal(plan.rings.length, 2, 'two ritual rings');
    assert.ok(plan.drawEstimate <= 8, `draw estimate ${plan.drawEstimate} stays bounded`);
    accents.add(plan.accent);
    braziers += plan.braziers.length;

    for (const ring of plan.rings) {
      assert.ok(ring.radius * ring.ellipseZ < room.h, 'ring fits inside the arena depth');
      assert.ok(ring.radius < room.w, 'ring fits inside the arena width');
    }
    for (const tick of plan.ticks) {
      assert.ok(Math.hypot(tick.x - room.wx, tick.z - room.wz) >= 5,
        'rune ticks keep the boss centre clear');
    }
    for (const b of plan.braziers) {
      assert.ok(b.gx > room.x && b.gx < room.x + room.w - 1, 'brazier inset from side walls');
      assert.ok(b.gy > room.y && b.gy < room.y + room.h - 1, 'brazier inset from end walls');
      assert.ok(Math.hypot(b.x - room.wx, b.z - room.wz) >= 8,
        'brazier stays on the arena perimeter');
      // The wall cell behind the brazier must not open to a corridor.
      const dx = Math.sign(b.edgeGx - b.gx);
      const dy = Math.sign(b.edgeGy - b.gy);
      const outsideX = b.edgeGx + dx;
      const outsideY = b.edgeGy + dy;
      const outsideInRoom = outsideX >= room.x && outsideX < room.x + room.w &&
        outsideY >= room.y && outsideY < room.y + room.h;
      if (!outsideInRoom) {
        assert.equal(layout.grid[outsideY * layout.gridSize + outsideX], 0,
          `${d.id} ${floor}F brazier does not block a doorway mouth`);
      }
    }
    for (let i = 0; i < plan.braziers.length; i++) {
      for (let j = i + 1; j < plan.braziers.length; j++) {
        assert.ok(Math.hypot(
          plan.braziers[i].x - plan.braziers[j].x,
          plan.braziers[i].z - plan.braziers[j].z) >= 4,
        'braziers stay separated around the arena');
      }
    }
  }
}
assert.equal(bossFloors, 8, 'all eight boss floors checked');
assert.equal(braziers, 64, 'eight braziers on every boss floor');
assert.ok(accents.size >= 6, `dungeon-themed accents (${accents.size})`);

for (const needle of [
  'function bossArenaDressingPlan',
  'function buildBossArenaDressing',
  'propCount += buildBossArenaDressing(group, grad, theme); // cycle 407',
  'bossArenaDressingPlan,'
]) assert.ok(dungeonSrc.includes(needle), `wiring: ${needle}`);

console.log(`test-boss-arena-dressing: PASS (${bossFloors} boss floors, ${braziers} braziers, ${accents.size} accents)`);
