#!/usr/bin/env node
// Cycle 395 (user feedback): dungeon rooms were cramped (26m floor,
// 4-8m rooms) and chest taps leaked into quiz option selection.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
const uiSrc = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8'), { window, console });
vm.runInNewContext(dungeonSrc, { window, console });
const D = window.ShibuyaDungeon;

let floors = 0;
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const L = D.generateLayout(floor, d.id);
    floors++;
    assert.equal(L.gridSize, 19, `${d.id} ${floor}F 19x19 grid (38m)`);
    assert.equal(L.tile, 2);
    for (const r of L.rooms) {
      assert.ok(r.w * L.tile >= 6, `${d.id} ${floor}F ${r.role} room width ${r.w * 2}m >= 6m`);
      assert.ok(r.h * L.tile >= 6, `${d.id} ${floor}F ${r.role} room depth ${r.h * 2}m >= 6m`);
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 19 && r.y + r.h <= 19, 'room inside grid');
    }
    const boss = L.rooms.find((r) => r.role === 'boss');
    if (boss) assert.ok(boss.w * 2 >= 14 && boss.h * 2 >= 12, 'boss arena 14x12m+');
    // Every carved cell reachable from entrance (BFS).
    const start = L.rooms[0];
    const seen = new Set([Math.round(start.cy) * 19 + Math.round(start.cx)]);
    const q = [[Math.round(start.cx), Math.round(start.cy)]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * 19 + nx;
        if (nx < 0 || ny < 0 || nx >= 19 || ny >= 19 || seen.has(k) || !L.grid[k]) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    const carved = L.grid.filter(Boolean).length;
    assert.equal(seen.size, carved, `${d.id} ${floor}F all carved cells reachable`);
    const spawn = D.spawnPosForFloor(floor, { dungeonId: d.id }, L);
    assert.deepEqual([spawn.x, spawn.z], [0, 15], 'entrance spawn in enlarged room');
  }
}
assert.ok(floors >= 97, `all dungeon floors checked (${floors})`);

// Camera: dungeon range + entry framing.
assert.ok(gameSrc.includes("if (state.mode === 'dungeon') return [18, 42];"), 'dungeon cam range');
assert.ok(zoneSrc.includes('dist: 25,'), 'dungeon cam dist 25');
assert.ok(zoneSrc.includes('pitch: 0.78,'), 'dungeon cam pitch');
assert.ok(zoneSrc.includes('distRange: [18, 42]'), 'dungeon cam range');
assert.ok(zoneSrc.includes('fog: { near: 18, far: 55'), 'dungeon fog widened');

// Chest tap leak guard.
const m = uiSrc.match(/function quizOptionClickAllowed\([^)]*\) \{[\s\S]*?\n  \}/);
assert.ok(m, 'quizOptionClickAllowed present');
const allowed = new Function(m[0] + '\nreturn quizOptionClickAllowed;')();
assert.equal(allowed(1000, 1000), false, 'same-gesture click blocked');
assert.equal(allowed(1000, 1300), false, 'ghost click window blocked');
assert.equal(allowed(1000, 1450), true, 'deliberate tap allowed');
assert.equal(allowed(1000, 5000), true);
assert.ok(uiSrc.includes('if (!quizOptionClickAllowed(stepOpenedAt, performance.now())) return;'),
  'option handler guarded');
console.log(`test-dungeon-expansion: PASS (${floors} floors)`);
