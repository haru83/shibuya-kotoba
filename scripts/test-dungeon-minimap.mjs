#!/usr/bin/env node
// Cycle 365 (G9): dungeon minimap with fog of war. Explored rooms and
// corridors draw on the shared minimap; unvisited special rooms stay
// hidden until entered, so exploration still matters.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
const rpgSrc = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(rpgSrc, { window, console });
vm.runInNewContext(dungeonSrc, { window, console });
const D = window.ShibuyaDungeon;
assert.ok(D && D.revealExploredCells && D.dungeonMinimapModel
  && D.drawMinimap && D.getMapOverview, 'minimap helpers exported');
assert.equal(D.revealExploredCells(null, new Set(), 0, 0), 0, 'null layout safe');
assert.equal(D.dungeonMinimapModel(null, new Set(), null), null, 'null model safe');

let floors = 0;
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const layout = D.generateLayout(floor, d.id);
    floors++;
    const explored = new Set();
    const spawn = D.spawnPosForFloor(floor, { dungeonId: d.id }, layout);
    const added = D.revealExploredCells(layout, explored, spawn.x, spawn.z);
    assert.ok(added >= 9, `${d.id} ${floor}F entrance room revealed (${added})`);
    let model = D.dungeonMinimapModel(layout, explored, spawn);
    assert.equal(model.exploredCount, explored.size, 'model counts explored cells');
    assert.ok(model.exploredCount < model.totalCarved,
      `${d.id} ${floor}F fog of war hides unvisited floor`);
    assert.ok(model.cells.every((c) => layout.grid[c.gy * layout.gridSize + c.gx]),
      'only carved cells draw');
    // Goal/boss markers stay hidden until that room is entered.
    const goal = layout.rooms[layout.goalId];
    assert.ok(!model.markers.some((m) => m.x === goal.wx && m.z === goal.wz),
      `${d.id} ${floor}F goal marker hidden before entry`);
    D.revealExploredCells(layout, explored, goal.wx, goal.wz);
    model = D.dungeonMinimapModel(layout, explored, { x: goal.wx, z: goal.wz });
    assert.ok(model.markers.some((m) => m.x === goal.wx && m.z === goal.wz),
      `${d.id} ${floor}F goal marker appears after entry`);
    assert.equal(model.playerCell.gx, Math.round(goal.wx / 2) + 15, 'player cell x');
    // Walking every room centre eventually reveals the whole carved floor.
    for (const room of layout.rooms) {
      D.revealExploredCells(layout, explored, room.wx, room.wz);
    }
    // Corridor middles: reveal from every carved cell centre too.
    for (let y = 0; y < layout.gridSize; y++) for (let x = 0; x < layout.gridSize; x++) {
      if (layout.grid[y * layout.gridSize + x]) {
        D.revealExploredCells(layout, explored, (x - 15) * 2, (y - 15) * 2);
      }
    }
    model = D.dungeonMinimapModel(layout, explored, spawn);
    assert.equal(model.exploredCount, model.totalCarved,
      `${d.id} ${floor}F full exploration reveals all carved cells`);
  }
}
// Wiring: dungeon HUD shows the minimap, game loop draws it, tap opens
// the explored-floor overview.
assert.ok(zoneSrc.includes("minimapLabel: 'DUNGEON'"), 'dungeon minimap label');
assert.ok(gameSrc.includes('window.ShibuyaDungeon.drawMinimap(minimapCtx'),
  'game loop draws dungeon minimap');
assert.ok(gameSrc.includes('window.ShibuyaDungeon.getMapOverview()'),
  'minimap tap opens dungeon overview');
assert.ok(dungeonSrc.includes('exploredByFloor.set(exploredKey, exploredCells)'),
  'explored cells persist per floor');
console.log(`test-dungeon-minimap PASS (${floors} floors, fog of war + markers)`);
