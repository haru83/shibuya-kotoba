#!/usr/bin/env node
// Cycle 364/403 (G9): dungeon doorways were bare gaps, then doors
// on every corridor cell touching a room overlapped along edges,
// met perpendicular at corners and hung on narrow wall stubs. A
// door now needs a clean wall segment (one room neighbour, corridor
// straight through, solid wall where the posts land) and doors stay
// 3+ cells apart; presentation only, no colliders.
// Cycle 408: corridors widened to two cells (4m), so openings are
// door pairs centred between two corridor cells with solid wall
// beyond both posts.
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
    assert.ok(doors.length >= 2, `${d.id} ${floor}F has doors (${doors.length})`);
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
      // Clean wall segment: exactly one room neighbour (no corner /
      // perpendicular meeting), corridor through, solid wall beyond
      // both posts. Wide doors span door.gx..gx+span (cycle 408).
      assert.ok(door.widthCells === 1 || door.widthCells === 2, 'door width set');
      const roomDirs = [[1,0],[-1,0],[0,1],[0,-1]]
        .filter(([dx, dy]) => inRoom(door.gx + dx, door.gy + dy));
      assert.equal(roomDirs.length, 1, 'door has one room side');
      const [rdx, rdy] = roomDirs[0];
      assert.ok(layout.grid[(door.gy - rdy) * layout.gridSize + (door.gx - rdx)],
        'corridor passes through door');
      const [sx, sy] = rdx !== 0 ? [0, 1] : [1, 0];
      if (door.widthCells === 2) {
        const px = door.gx + sx, py = door.gy + sy;
        assert.ok(layout.grid[py * layout.gridSize + px] && !inRoom(px, py),
          'wide door pair cell is corridor');
        assert.ok(inRoom(px + rdx, py + rdy), 'wide door pair touches same room side');
        assert.ok(layout.grid[(py - rdy) * layout.gridSize + (px - rdx)],
          'corridor passes through wide door pair');
      }
      for (const off of [-1, door.widthCells]) {
        const nx = door.gx + sx * off, ny = door.gy + sy * off;
        assert.ok(!(nx >= 0 && ny >= 0 && nx < layout.gridSize && ny < layout.gridSize
          && layout.grid[ny * layout.gridSize + nx]), 'door post lands on solid wall');
      }
    }
    for (let i = 0; i < doors.length; i++) for (let j = i + 1; j < doors.length; j++) {
      assert.ok(Math.hypot(doors[i].gx - doors[j].gx, doors[i].gy - doors[j].gy) >= 3,
        'doors never overlap (3+ cells apart)');
    }
  }
}
assert.ok(totalDoors / floors >= 4, `door density (${totalDoors}/${floors} floors)`);
// Presentation only: doors must never add colliders or block paths.
assert.ok(!/doorState[^;]*colliders\.push/.test(dungeonSrc), 'doors add no colliders');
assert.ok(dungeonSrc.includes('buildDoors(group, grad, theme)'), 'doors built per floor');
assert.ok(dungeonSrc.includes('doorOpenAmount(door.open, dist, dt)'), 'doors animate in update');
console.log(`test-dungeon-doors PASS (${totalDoors} doors over ${floors} floors)`);
