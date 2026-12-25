#!/usr/bin/env node
// Cycle 408 (G9): rooms doubled twice but corridors stayed one 2m
// cell wide. Corridor legs now carve with a 2x2 brush (4m wide) and
// room openings pair into one wide door. Assert across every floor:
// corridor area roughly doubled, every carved cell reachable, and
// doors are overwhelmingly the wide kind.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8'), { window, console });
vm.runInNewContext(readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8'), { window, console });
const D = window.ShibuyaDungeon;

let floors = 0, corridorCells = 0, doors = 0, wideDoors = 0;
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const L = D.generateLayout(floor, d.id);
    floors++;
    const inRoom = (x, y) => L.rooms.some((r) =>
      x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    let corr = 0;
    for (let y = 0; y < L.gridSize; y++) for (let x = 0; x < L.gridSize; x++) {
      if (L.grid[y * L.gridSize + x] && !inRoom(x, y)) corr++;
    }
    corridorCells += corr;
    assert.ok(corr >= 24, `${d.id} ${floor}F corridor cells ${corr} (4m brush)`);
    const ds = D.doorwayCells(L);
    doors += ds.length;
    wideDoors += ds.filter((door) => door.widthCells === 2).length;
    // Reachability: widening must not seal or orphan any carved cell.
    const s = L.rooms[0];
    const seen = new Set([Math.round(s.cy) * L.gridSize + Math.round(s.cx)]);
    const q = [[Math.round(s.cx), Math.round(s.cy)]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * L.gridSize + nx;
        if (nx < 0 || ny < 0 || nx >= L.gridSize || ny >= L.gridSize || seen.has(k) || !L.grid[k]) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    assert.equal(seen.size, L.grid.filter(Boolean).length,
      `${d.id} ${floor}F all carved cells reachable`);
  }
}
assert.ok(floors >= 97, `all floors checked (${floors})`);
assert.ok(corridorCells / floors >= 40,
  `avg corridor cells ${(corridorCells / floors).toFixed(1)} (was ~23 at 2m)`);
assert.ok(wideDoors / doors >= 0.9, `wide doors ${wideDoors}/${doors}`);
console.log(`test-wide-corridors PASS (${floors} floors, avg ${(corridorCells / floors).toFixed(1)} corridor cells, ${wideDoors}/${doors} wide doors)`);
