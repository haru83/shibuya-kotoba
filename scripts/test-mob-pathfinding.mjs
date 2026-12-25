// Cycle 363: G9 mob corridor pathfinding (BFS waypoints + leash).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
import vm from 'node:vm';
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8'), { window, console });
vm.runInNewContext(readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8'), { window, console });
const D = window.ShibuyaDungeon;
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error(m); };
ok(D && typeof D.findPathCells === 'function', 'findPathCells exported');
ok(typeof D.leashDecision === 'function', 'leashDecision exported');
// U-shaped wall: straight line blocked, path must detour.
const G = 5;
const grid = new Array(G * G).fill(1);
for (let y = 0; y < 4; y++) grid[y * G + 2] = 0; // wall column, gap at bottom
const path = D.findPathCells(grid, G, 0, 0, 4, 0);
ok(Array.isArray(path) && path.length >= 8, 'detour path found');
ok(path[path.length - 1][0] === 4 && path[path.length - 1][1] === 0, 'path reaches target');
let px = 0, py = 0;
for (const [x, y] of path) {
  ok(Math.abs(x - px) + Math.abs(y - py) === 1, 'path steps adjacent');
  ok(grid[y * G + x] === 1, 'path cells walkable');
  px = x; py = y;
}
ok(D.findPathCells(grid, G, 0, 0, 0, 0).length === 0, 'same cell empty path');
ok(D.findPathCells(grid, G, 2, 0, 4, 0) === null, 'solid start null');
const solidTarget = D.findPathCells(grid, G, 0, 0, 2, 0);
ok(Array.isArray(solidTarget) && solidTarget.length > 0, 'solid target -> nearest walkable');
// Leash: regular mobs give up far away, boss/golden never.
ok(D.leashDecision(false, false, 27) === true, 'regular leashes (cycle 403: 26m)');
ok(D.leashDecision(false, false, 18) === false, 'inside doubled room keeps aggro');
ok(D.leashDecision(false, false, 10) === false, 'near keeps aggro');
ok(D.leashDecision(true, false, 99) === false, 'boss never leashes');
ok(D.leashDecision(false, true, 99) === false, 'golden never leashes');
// Real layouts: entrance room center can path to goal room center.
for (const dId of D.listDungeons().map((d) => d.id)) {
  for (const f of [1, 3, 7]) {
    const L = D.generateLayout(f, dId);
    if (!L) continue;
    const s = L.rooms[0], g = L.rooms[L.goalId];
    const p = D.findPathCells(L.grid, L.gridSize, Math.round(s.cx), Math.round(s.cy),
      Math.round(g.cx), Math.round(g.cy));
    ok(Array.isArray(p), `${dId} ${f}F entrance->goal path`);
    for (const [x, y] of p) ok(L.grid[y * L.gridSize + x] === 1, `${dId} ${f}F path walkable`);
  }
}
const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
ok(dungeon.includes('nextWaypoint(m, tx, tz, time)'), 'moveToward routes via waypoint');
ok(dungeon.includes('leashDecision(m.def.isBoss, m.golden, d)'), 'leash wired in update');
console.log(`test-mob-pathfinding PASS (${n} assertions)`);
