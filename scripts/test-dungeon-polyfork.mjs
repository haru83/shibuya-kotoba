#!/usr/bin/env node
// Cycle 396: Polyfork hero props inside enlarged dungeon rooms.
// The entrance spirit lantern was previously the only Polyfork mount
// in any dungeon; every floor now gets three themed corner props.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const credits = readFileSync(join(root, 'game', 'assets', 'models', 'POLYFORK-CREDITS.md'), 'utf8');
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8'), { window, console });
vm.runInNewContext(dungeonSrc, { window, console });
const D = window.ShibuyaDungeon;
assert.equal(typeof D.dungeonPolyforkPlan, 'function', 'dungeonPolyforkPlan exported');
assert.equal(D.dungeonPolyforkPlan(null, 'shibuya', 1, []).length, 0, 'null layout is safe');

let floors = 0;
let mounts = 0;
const files = new Set();
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const layout = D.generateLayout(floor, d.id);
    const reserved = [
      { x: 0, z: 22, r: 2.4 },
      { x: 0, z: 26.5, r: 1.8 },
      ...layout.rooms
        .filter((r) => ['goal', 'treasure', 'reward', 'spring', 'event', 'boss'].includes(r.role))
        .map((r) => ({ x: r.wx, z: r.wz, r: 1.8 }))
    ];
    const plan = D.dungeonPolyforkPlan(layout, d.id, floor, reserved);
    floors++;
    mounts += plan.length;
    assert.equal(plan.length, 3, `${d.id} ${floor}F gets three hero props`);
    assert.ok(plan.reduce((sum, m) => sum + m.prims, 0) <= 8,
      `${d.id} ${floor}F Polyfork draw budget`);
    assert.equal(new Set(plan.map((m) => m.roomId)).size, 3,
      `${d.id} ${floor}F props spread across rooms`);
    for (const m of plan) {
      files.add(m.file);
      const room = layout.rooms[m.roomId];
      assert.ok(room, 'mount room exists');
      assert.ok(m.gx === room.x || m.gx === room.x + room.w - 1, 'mount hugs a room corner (x)');
      assert.ok(m.gy === room.y || m.gy === room.y + room.h - 1, 'mount hugs a room corner (y)');
      assert.ok(Math.hypot(m.x - room.wx, m.z - room.wz) >= 2.35,
        'mount keeps the room centre clear');
      for (const q of reserved) {
        assert.ok(Math.hypot(m.x - q.x, m.z - q.z) >= 1.55 + q.r,
          'mount clears reserved centres');
      }
      // Doorway mouths stay clear: no carved cell outside the room
      // may touch the chosen corner cell.
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = m.gx + dx;
        const ny = m.gy + dy;
        const inRoom = nx >= room.x && nx < room.x + room.w &&
          ny >= room.y && ny < room.y + room.h;
        if (!inRoom && nx >= 0 && ny >= 0 && nx < layout.gridSize && ny < layout.gridSize) {
          assert.equal(layout.grid[ny * layout.gridSize + nx], 0,
            `${d.id} ${floor}F doorway mouth clear`);
        }
      }
      assert.ok(existsSync(join(root, 'game', 'assets', 'models', `${m.file}.glb`)),
        `${m.file}.glb exists`);
      assert.ok(credits.includes(m.src), `${m.src} credited`);
    }
  }
}
assert.equal(floors, 97, 'all dungeon floors checked');
assert.equal(mounts, 291, 'three mounts on every floor');
assert.ok(files.size >= 10, `themed variety across dungeons (${files.size} files)`);

// Wiring + stale 26m bounds left behind by the cycle-395 enlargement.
for (const needle of [
  'const polyforkPlan = dungeonPolyforkPlan(layout, currentDungeonId, currentFloor, placed);',
  'propCount += buildDungeonPolyforkProps(group, polyforkPlan); // cycle 396',
  'bounds: { halfX: 31, halfZ: 31 }',
  'o.x = Math.max(-29.8, Math.min(29.8, o.x + o.vx * dt));'
]) assert.ok(dungeonSrc.includes(needle), `wiring: ${needle}`);
assert.ok(!dungeonSrc.includes('Math.max(-11.4'), 'stale loot clamp removed');

console.log(`test-dungeon-polyfork: PASS (${floors} floors, ${mounts} mounts, ${files.size} files)`);
