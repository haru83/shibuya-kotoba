#!/usr/bin/env node
// Cycle 364 (G9): dungeon doorways were bare gaps. Every corridor
// cell touching a room gets a framed sliding door that opens on
// approach and closes behind; presentation only, no colliders.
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
assert.ok(D && D.doorwayCells && D.doorOpenAmount, 'door helpers exported');

// Open/close easing: fast open, gentle close, clamped.
assert.equal(D.doorOpenAmount(0, 2, 1), 1, 'opens fully within a second up close');
assert.ok(D.doorOpenAmount(0, 2, 0.1) > 0.2 && D.doorOpenAmount(0, 2, 0.1) < 0.3, 'opens at 2.4/s');
assert.equal(D.doorOpenAmount(1, 9, 1), 0, 'closes when far');
assert.ok(D.doorOpenAmount(1, 9, 0.1) > 0.8, 'closes gently at 1.5/s');
assert.equal(D.doorOpenAmount(0.5, 3.4, 0), 0.5, 'threshold distance does not snap');
assert.equal(D.doorOpenAmount(0, 1, -5), 0, 'negative dt clamped');
assert.equal(D.doorwayCells(null).length, 0, 'null layout safe');

let floors = 0;
let totalDoors = 0;
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const layout = D.generateLayout(floor, d.id);
    const doors = D.doorwayCells(layout);
    floors++;
    totalDoors += doors.length;
    assert.ok(doors.length >= 3, `${d.id} ${floor}F has doors (${doors.length})`);
    const inRoom = (x, y) => layout.rooms.some((r) =>
      x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    const seen = new Set();
    for (const door of doors) {
      assert.ok(layout.grid[door.gy * layout.gridSize + door.gx], 'door on carved cell');
      assert.ok(!inRoom(door.gx, door.gy), 'door in corridor, not inside a room');
      assert.ok(door.axis === 'x' || door.axis === 'z', 'door axis set');
      assert.equal(door.open, 0, 'doors start closed');
      const key = door.gx + ',' + door.gy;
      assert.ok(!seen.has(key), 'no duplicate door cell');
      seen.add(key);
    }
  }
}
assert.ok(totalDoors / floors >= 8, `door density (${totalDoors}/${floors} floors)`);
// Presentation only: doors must never add colliders or block paths.
assert.ok(!/doorState[^;]*colliders\.push/.test(dungeonSrc), 'doors add no colliders');
assert.ok(dungeonSrc.includes('buildDoors(group, grad, theme)'), 'doors built per floor');
assert.ok(dungeonSrc.includes('doorOpenAmount(door.open, dist, dt)'), 'doors animate in update');
console.log(`test-dungeon-doors PASS (${totalDoors} doors over ${floors} floors)`);
