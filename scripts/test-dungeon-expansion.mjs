#!/usr/bin/env node
// Cycle 395/403 (user feedback): dungeon rooms doubled twice
// (62m floor, 12-20m rooms); chest taps must never leak into quiz
// option selection, and the shrine tap must reach its quiz.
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
    assert.equal(L.gridSize, 31, `${d.id} ${floor}F 31x31 grid (62m)`);
    assert.equal(L.tile, 2);
    for (const r of L.rooms) {
      assert.ok(r.w * L.tile >= 12, `${d.id} ${floor}F ${r.role} room width ${r.w * 2}m >= 12m`);
      assert.ok(r.h * L.tile >= 12, `${d.id} ${floor}F ${r.role} room depth ${r.h * 2}m >= 12m`);
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 31 && r.y + r.h <= 31, 'room inside grid');
    }
    const boss = L.rooms.find((r) => r.role === 'boss');
    if (boss) assert.ok(boss.w * 2 >= 26 && boss.h * 2 >= 22, 'boss arena 26x22m+');
    // Every carved cell reachable from entrance (BFS).
    const start = L.rooms[0];
    const seen = new Set([Math.round(start.cy) * 31 + Math.round(start.cx)]);
    const q = [[Math.round(start.cx), Math.round(start.cy)]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * 31 + nx;
        if (nx < 0 || ny < 0 || nx >= 31 || ny >= 31 || seen.has(k) || !L.grid[k]) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    const carved = L.grid.filter(Boolean).length;
    assert.equal(seen.size, carved, `${d.id} ${floor}F all carved cells reachable`);
    const spawn = D.spawnPosForFloor(floor, { dungeonId: d.id }, L);
    assert.deepEqual([spawn.x, spawn.z], [0, 22], 'entrance spawn in enlarged room');
  }
}
assert.ok(floors >= 97, `all dungeon floors checked (${floors})`);

// Camera: dungeon range + entry framing.
assert.ok(gameSrc.includes("if (state.mode === 'dungeon') return [22, 56];"), 'dungeon cam range');
assert.ok(zoneSrc.includes('dist: 32,'), 'dungeon cam dist 32');
assert.ok(zoneSrc.includes('pitch: 0.78,'), 'dungeon cam pitch');
assert.ok(zoneSrc.includes('distRange: [22, 56]'), 'dungeon cam range');
assert.ok(zoneSrc.includes('fog: { near: 24, far: 78'), 'dungeon fog widened');

// Chest tap leak guard.
const m = uiSrc.match(/function quizOptionClickAllowed\([^)]*\) \{[\s\S]*?\n  \}/);
assert.ok(m, 'quizOptionClickAllowed present');
const allowed = new Function(m[0] + '\nreturn quizOptionClickAllowed;')();
assert.equal(allowed(1000, 1000), false, 'same-gesture click blocked');
assert.equal(allowed(1000, 1300), false, 'ghost click window blocked');
assert.equal(allowed(1000, 1450), true, 'deliberate tap allowed');
assert.equal(allowed(1000, 5000), true);
// The guard must live in the dungeon quiz modal itself (cycle 403:
// it was wired into the level test, whose stepOpenedAt was undefined,
// while the dungeon options had no guard at all), and an option must
// be armed by its own fresh pointerdown so a held opening tap can
// never select.
const dq = uiSrc.slice(uiSrc.indexOf('function openDungeonQuizModal'));
assert.ok(dq.includes('if (!quizOptionClickAllowed(stepOpenedAt, performance.now())) return;'),
  'dungeon option handler guarded');
assert.ok(dq.includes('armed = quizOptionClickAllowed(stepOpenedAt, performance.now());'),
  'option armed by fresh pointerdown');
assert.ok(dq.includes('if (e.detail !== 0 && !armed) return;'),
  'unarmed ghost click blocked');
const lt = uiSrc.slice(uiSrc.indexOf('function openLevelTest'), uiSrc.indexOf('function openDungeonQuizModal'));
assert.ok(lt.includes('const stepOpenedAt = performance.now();'),
  'level test defines its stepOpenedAt');
// Shrine tap path: gate must accept the kind in dungeon mode.
assert.ok(gameSrc.includes("|| it.kind === 'dungeon_event_shrine') {"),
  'shrine kind in dungeon interact gate');
assert.ok(dungeonSrc.includes('언령 제단 言霊の祠'), 'shrine label names the shrine');
assert.ok(dungeonSrc.includes('퀴즈 1문제 · HP 30% 회복 + 보상'), 'shrine label explains effect');
console.log(`test-dungeon-expansion: PASS (${floors} floors)`);
