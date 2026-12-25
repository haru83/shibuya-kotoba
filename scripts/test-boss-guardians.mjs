#!/usr/bin/env node
// Cycle 355 (G9): boss floors generated 2 combat rooms but spawned only
// the boss, so every boss approach was two empty rooms. One guardian per
// combat room (cap 2); objective text keys off the boss, not mob count.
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
assert.ok(D && D.bossGuardianRooms, 'bossGuardianRooms exported');

// Pure plan: combat rooms only, depth order, cap 2, junk-safe.
assert.deepEqual([...D.bossGuardianRooms(null)], []);
assert.deepEqual([...D.bossGuardianRooms([])], []);
const fake = [
  { id: 0, role: 'entrance', depth: 0 }, { id: 1, role: 'boss', depth: 2 },
  { id: 2, role: 'combat', depth: 3 }, { id: 3, role: 'combat', depth: 1 },
  { id: 4, role: 'combat', depth: 2 }, { id: 5, role: 'elevator', depth: 1 },
  null
];
assert.deepEqual([...D.bossGuardianRooms(fake).map((r) => r.id)], [3, 4, 2], 'cycle 405: every combat room, depth order');

// Every real boss floor: a guardian in every combat room (cycle 405)
// + a non-boss guardian pool.
let bossFloors = 0;
for (const d of D.listDungeons()) {
  for (const f of Object.keys(d.bossFloors || {})) {
    bossFloors++;
    const floor = Number(f);
    const L = D.generateLayout(floor, d.id);
    const rooms = D.bossGuardianRooms(L.rooms);
    assert.equal(rooms.length, L.rooms.filter((r) => r.role === 'combat').length, `${d.id} ${floor}F every combat room guarded`);
    assert.ok(rooms.every((r) => r.role === 'combat'), `${d.id} ${floor}F combat only`);
    const biome = D.getBiomeForFloor(floor, d.id);
    const eligible = biome.mobs.filter((id) => {
      const m = D.getMonsterDef(id, d.id);
      return m && !m.isBoss && id !== d.bossFloors[f]
        && (!m.floors || (floor >= m.floors[0] && floor <= m.floors[1]));
    });
    const pool = eligible.length ? eligible : biome.mobs.filter((id) => {
      const m = D.getMonsterDef(id, d.id);
      return m && !m.isBoss && id !== d.bossFloors[f];
    });
    assert.ok(pool.length >= 1, `${d.id} ${floor}F guardian pool ${pool}`);
  }
}
assert.equal(bossFloors, 8, 'shibuya 10/20 + 6 village boss floors (cycle 379 meiji)');

// Wiring: spawn in boss branch, objective keyed on bossRef.alive.
assert.ok(dungeonSrc.includes('bossGuardianRooms(layout ? layout.rooms : [])'));
assert.ok(dungeonSrc.includes("(bossRef && bossRef.alive) ? `${head} · 수호자를 격파하라!`"));

console.log(`test-boss-guardians: PASS (${bossFloors} boss floors, every combat room guarded, pools ok)`);
