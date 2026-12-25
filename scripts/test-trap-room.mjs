#!/usr/bin/env node
// Cycle 361 (G9): ordinary dungeon floors gain a fair spike-trap room:
// visible plates, warning phase, brief active phase, capped damage.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const rpgSrc = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(rpgSrc, { window, console });
vm.runInNewContext(dungeonSrc, { window, console });
const D = window.ShibuyaDungeon;
assert.ok(D && D.trapRoomCandidate && D.trapCycleDecision, 'trap helpers exported');

const fake = [
  { id: 0, role: 'entrance', depth: 0 },
  { id: 1, role: 'event', depth: 1 },
  { id: 2, role: 'combat', depth: 2 },
  { id: 3, role: 'combat', depth: 4 },
  { id: 4, role: 'goal', depth: 5 }
];
assert.equal(D.trapRoomCandidate(fake, 'combat', 2).id, 3, 'deepest combat room');
assert.equal(D.trapRoomCandidate(fake, 'boss', 10), null, 'boss floor excluded');
assert.equal(D.trapRoomCandidate(fake, 'rest', 4), null, 'rest floor excluded');
assert.equal(D.trapRoomCandidate(fake, 'combat', 1), null, 'first floor gentle');
assert.equal(D.trapCycleDecision(0, 0).phase, 'safe');
assert.equal(D.trapCycleDecision(1.8, 0).phase, 'warn');
assert.equal(D.trapCycleDecision(2.6, 0).phase, 'active');
assert.equal(D.trapCycleDecision(3.2, 0).phase, 'recover');
assert.equal(D.trapCycleDecision(6.2, 0).cycle, 1, 'cycle advances');
assert.equal(D.trapDamageForFloor(1), 9);
assert.equal(D.trapDamageForFloor(20), 24, 'damage capped');
assert.equal(D.trapPlatePositions({ wx: 2, wz: -4, w: 3, h: 3 }).length, 5);
// Cycle 404: plates scale with the doubled rooms (centre + quadrants),
// never the old 3.2x2.4m cluster in a ~15x14m room.
{
  const room = { wx: 0, wz: 0, w: 8, h: 7 }; // 16x14m
  const plates = D.trapPlatePositions(room);
  const xs = plates.map((p) => p.x), zs = plates.map((p) => p.z);
  assert.ok(Math.max(...xs) - Math.min(...xs) >= 8, 'plate span >= half room width');
  assert.ok(Math.max(...zs) - Math.min(...zs) >= 7, 'plate span >= half room depth');
  assert.equal(new Set(plates.map((p) => p.offset)).size, 5, 'staggered offsets');
  const cover = plates.length * Math.PI * D.trapPlateRadius ** 2 / (16 * 14);
  assert.ok(cover > 0.08 && cover < 0.2, `floor coverage fair (${(cover * 100).toFixed(1)}%)`);
  for (let i = 0; i < plates.length; i++) for (let j = i + 1; j < plates.length; j++) {
    const gap = Math.hypot(plates[i].x - plates[j].x, plates[i].z - plates[j].z) - 2 * D.trapPlateRadius;
    assert.ok(gap >= 1.2, `safe lane between plates ${i}/${j} (${gap.toFixed(1)}m)`);
  }
}

let eligible = 0;
let trapped = 0;
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const layout = D.generateLayout(floor, d.id);
    const traps = layout.rooms.filter((r) => r.role === 'trap');
    assert.ok(traps.length <= 1, `${d.id} ${floor}F at most one trap room`);
    if (floor >= 2 && layout.type !== 'boss' && layout.type !== 'rest') eligible++;
    if (traps.length) {
      trapped++;
      assert.ok(floor >= 2 && layout.type !== 'boss' && layout.type !== 'rest',
        `${d.id} ${floor}F trap only on ordinary floors`);
      assert.ok(layout.ascii.join('').includes('X'), `${d.id} ${floor}F ascii trap marker`);
      // Cycle 404: every plate inside its room with wall margin, and
      // the pattern spans at least half the room on both axes.
      const room = traps[0];
      const plates = D.trapPlatePositions(room);
      assert.equal(plates.length, 5, `${d.id} ${floor}F five plates`);
      for (const p of plates) {
        assert.ok(Math.abs(p.x - room.wx) + D.trapPlateRadius <= room.w,
          `${d.id} ${floor}F plate inside room width`);
        assert.ok(Math.abs(p.z - room.wz) + D.trapPlateRadius <= room.h,
          `${d.id} ${floor}F plate inside room depth`);
      }
      const xs = plates.map((p) => p.x), zs = plates.map((p) => p.z);
      assert.ok(Math.max(...xs) - Math.min(...xs) >= room.w, 'span >= half width (m)');
      assert.ok(Math.max(...zs) - Math.min(...zs) >= room.h, 'span >= half depth (m)');
    }
  }
}
assert.ok(trapped >= 50, `trap rooms cover ordinary floors (${trapped}/${eligible})`);
assert.ok(dungeonSrc.includes("['combat', 'event', 'trap', 'goal', 'treasure']"), 'trap room keeps mob encounters');
assert.ok(dungeonSrc.includes('plate.lastHitCycle !== decision.cycle'), 'damage once per activation');
console.log(`test-trap-room PASS (${trapped}/${eligible} eligible floors have a trap room)`);
