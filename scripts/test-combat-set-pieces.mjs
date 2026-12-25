#!/usr/bin/env node
// Cycle 409 (G9/G3): combat rooms doubled twice to ~196m2 average but
// dressing stayed on the walls and 136/261 combat rooms hold at most
// one mob, so the fight space read as an empty hall. Every combat
// room now gets a centre relic island (ring + large central brazier +
// two flanking braziers), instanced to six draw calls per floor.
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
assert.ok(D && D.combatSetPiecePlan, 'combatSetPiecePlan exported');
assert.equal(D.combatSetPiecePlan(null, 'shibuya', 1), null);
assert.equal(D.combatSetPiecePlan({ rooms: [{ id: 0, role: 'boss', wx: 0, wz: 0, w: 13, h: 11 }] }, 'shibuya', 10), null,
  'boss room keeps arena dressing, no set piece');

let floors = 0, combatRooms = 0, pieces = 0;
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const L = D.generateLayout(floor, d.id);
    floors++;
    const plan = D.combatSetPiecePlan(L, d.id, floor);
    const combat = L.rooms.filter((r) => r.role === 'combat');
    combatRooms += combat.length;
    if (!combat.length) { assert.equal(plan, null); continue; }
    assert.ok(plan, `${d.id} ${floor}F plan`);
    assert.equal(plan.rooms.length, combat.length, `${d.id} ${floor}F every combat room dressed`);
    assert.equal(plan.pieces.length, combat.length * 3, 'centre + two flanks per room');
    assert.ok(plan.drawEstimate <= 6, 'instanced draw budget');
    pieces += plan.pieces.length;
    for (const entry of plan.rooms) {
      const room = L.rooms[entry.roomId];
      assert.equal(room.role, 'combat');
      assert.deepEqual([entry.center.x, entry.center.z], [room.wx, room.wz], 'island at room centre');
      assert.ok(entry.ringRadius >= 3 && entry.ringRadius <= 3.4, 'ring scaled to room');
      const [center, flankA, flankB] = entry.pieces;
      assert.equal(center.kind, 'center');
      assert.ok(center.scale > flankA.scale, 'centre piece is the large one');
      for (const p of entry.pieces) {
        // Inside the room with a wide lane to every wall.
        const halfW = room.w * L.tile / 2, halfH = room.h * L.tile / 2;
        assert.ok(Math.abs(p.x - room.wx) + p.r <= halfW - 3,
          `${d.id} ${floor}F piece keeps >=3m lane to side walls`);
        assert.ok(Math.abs(p.z - room.wz) + p.r <= halfH - 3,
          `${d.id} ${floor}F piece keeps >=3m lane to end walls`);
      }
      assert.ok(Math.hypot(flankA.x - flankB.x, flankA.z - flankB.z) >= 4.79,
        'flanks separated across the centre');
      assert.ok(Math.hypot(center.x - flankA.x, center.z - flankA.z) >= 2.39,
        'centre and flank do not overlap');
    }
  }
}
assert.ok(floors >= 97, `all floors checked (${floors})`);
assert.ok(combatRooms >= 250, `combat rooms dressed (${combatRooms})`);
// Wiring: reserved before spawns, built on floor entry, colliders on.
assert.ok(dungeonSrc.includes('const setPiecePlan = combatSetPiecePlan(layout, currentDungeonId, currentFloor);'),
  'set pieces reserved in placed before props/mobs');
assert.ok(dungeonSrc.includes('propCount += buildCombatSetPieces(group, grad, theme); // cycle 409'),
  'set pieces built on floor entry');
assert.ok(dungeonSrc.includes('colliders.push({ x: piece.x, z: piece.z, r: piece.r });'),
  'set pieces carry player colliders');
console.log(`test-combat-set-pieces PASS (${floors} floors, ${combatRooms} combat rooms, ${pieces} pieces)`);
