#!/usr/bin/env node
// Cycle 381 (G9/G3): corridor dressing placements across every dungeon
// floor: corridor cells only, doorway cells clear, spaced sconces.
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
assert.ok(D && D.corridorDressingPlacements, 'corridor dressing helper exported');

let floors = 0, total = 0, min = Infinity, max = 0;
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const layout = D.generateLayout(floor, d.id);
    const spots = D.corridorDressingPlacements(layout);
    floors++; total += spots.length;
    min = Math.min(min, spots.length); max = Math.max(max, spots.length);
    assert.ok(spots.length >= 3, `${d.id} ${floor}F corridors dressed (${spots.length})`);
    const inRoom = (x, y) => layout.rooms.some((r) =>
      x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    for (const sp of spots) {
      assert.ok(layout.grid[sp.gy * layout.gridSize + sp.gx], `${d.id} ${floor}F spot on carved cell`);
      assert.ok(!inRoom(sp.gx, sp.gy), `${d.id} ${floor}F spot outside rooms`);
      // Sconce must sit on a wall side, never in a room opening.
      const wdx = Math.sign(sp.wallX - sp.x), wdy = Math.sign(sp.wallZ - sp.z);
      assert.ok(!layout.grid[(sp.gy + wdy) * layout.gridSize + (sp.gx + wdx)],
        `${d.id} ${floor}F sconce on wall side`);
      assert.ok(Math.abs(sp.wallX - sp.x) <= 0.741 && Math.abs(sp.wallZ - sp.z) <= 0.741,
        'sconce hugs its wall inside the corridor tile');
    }
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      assert.ok(Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z)  >= 3.6,
        `${d.id} ${floor}F sconces spaced, not stacked`);
    }
  }
}
assert.ok(dungeonSrc.includes('buildCorridorDressing(group, biome, grad, theme)'),
  'corridor dressing built on floor entry');
assert.ok(dungeonSrc.includes("Assets.mount('pf_spirit-lantern'"),
  'Polyfork spirit lantern mounted in dungeon entrance');
console.log(`test-corridor-dressing PASS (${floors} floors, ${total} sconces, ${min}-${max}/floor)`);
