#!/usr/bin/env node
// Cycle 405 (G9): no empty dungeon rooms. Measured before: 72 rooms
// across 97 floors had no mob and no feature (rest event 20, rest
// combat 21, extra reward 25, boss combat 3, treasure combat 3).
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
assert.ok(D && D.floorMobPlan, 'floorMobPlan exported');
assert.equal(D.floorMobPlan(null).count, 0); assert.equal(D.floorMobPlan(null).roomIds.length, 0);

// Pure plan shapes.
const fake = (type, roles) => ({ type, floor: 8, rooms: roles.map((role, id) => ({ id, role, depth: id })) });
assert.equal(D.floorMobPlan(fake('boss', ['entrance', 'boss', 'combat'])).count, 0, 'boss uses guardians');
{
  const plan = D.floorMobPlan(fake('rest', ['entrance', 'spring', 'goal', 'event', 'combat', 'combat']));
  assert.deepEqual([...plan.roomIds], [4, 5, 4, 5], 'cycle 410: rest side rooms hold guardian pairs');
}
{
  const plan = D.floorMobPlan(fake('treasure', ['entrance', 'event', 'combat', 'combat', 'combat', 'combat', 'combat', 'combat', 'treasure']));
  assert.equal(plan.count, 16, 'cycle 410: treasure mob rooms hold pairs');
  assert.equal(new Set(plan.roomIds).size, 8, 'every treasure mob room guarded');
}

let floors = 0, empty = 0, restMobs = 0, treasureMobs = 0;
for (const d of D.listDungeons()) {
  for (let f = 1; f <= d.floorCount; f++) {
    floors++;
    const L = D.generateLayout(f, d.id);
    const plan = D.floorMobPlan(L);
    const mobIn = {};
    for (const id of plan.roomIds) mobIn[id] = (mobIn[id] || 0) + 1;
    if (L.type === 'boss') for (const r of D.bossGuardianRooms(L.rooms)) mobIn[r.id] = 1;
    if (L.type === 'rest') restMobs += plan.count;
    if (L.type === 'treasure') treasureMobs += plan.count;
    // At most one reward room (the chest room) per floor.
    assert.ok(L.rooms.filter((r) => r.role === 'reward').length <= 1,
      `${d.id} ${f}F at most one reward room`);
    const chestRoom = L.rooms.find((r) => r.role === 'reward') || L.rooms[L.goalId];
    for (const r of L.rooms) {
      let feature = ['entrance', 'elevator', 'goal', 'treasure', 'spring', 'trap', 'boss'].includes(r.role);
      if (r.role === 'event' && L.type !== 'boss') feature = true; // shrine, rest included
      if (chestRoom && r.id === chestRoom.id && L.type !== 'boss') feature = true;
      if (!feature && !mobIn[r.id]) {
        empty++;
        assert.fail(`${d.id} ${f}F empty room ${r.role}`);
      }
    }
    if (L.type === 'treasure') {
      const tr = L.rooms.find((r) => r.role === 'treasure');
      assert.ok(mobIn[tr.id] >= 1, `${d.id} ${f}F treasure room guarded`);
    }
    if (L.type === 'rest') {
      for (const role of ['spring', 'goal', 'event', 'entrance']) {
        const r = L.rooms.find((x) => x.role === role);
        if (r) assert.ok(!mobIn[r.id], `${d.id} ${f}F rest ${role} room stays safe`);
      }
    }
  }
}
assert.equal(floors, 97, 'all floors swept');
assert.equal(empty, 0, 'no empty rooms');
assert.ok(restMobs > 0 && treasureMobs > 100, `rest ${restMobs} treasure ${treasureMobs} mobs planned`);

// Wiring: spawn uses the plan, shrine spawns on rest, rare stays off rest.
assert.ok(dungeonSrc.includes('const mobPlan = floorMobPlan(layout)'), 'spawn uses plan');
assert.ok(dungeonSrc.includes('if (!isBossFloor && layout) {'), 'shrine on rest too');
assert.ok(dungeonSrc.includes("floorType !== 'rest' && rareAllowed"), 'rare off rest');
console.log(`test-empty-rooms PASS (97 floors, 0 empty rooms, rest side mobs ${restMobs}, treasure mobs ${treasureMobs})`);
