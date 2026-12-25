#!/usr/bin/env node
// Cycle 410 (G9): pack encounters. Rooms doubled in cycle 403 (combat
// rooms average 196m2) but 171 of 413 mob rooms still held a single
// mob, and single-mob rooms can never pay the >=2 room-clear bonus.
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

let floors = 0, mobRooms = 0, total = 0, maxPerFloor = 0;
for (const d of D.listDungeons()) {
  for (let f = 1; f <= d.floorCount; f++) {
    floors++;
    const L = D.generateLayout(f, d.id);
    const plan = D.floorMobPlan(L);
    total += plan.count;
    maxPerFloor = Math.max(maxPerFloor, plan.count);
    const inRoom = {};
    for (const id of plan.roomIds) inRoom[id] = (inRoom[id] || 0) + 1;
    if (L.type === 'boss') {
      // Guardians spawn as pairs per combat room (wiring checked below).
      for (const r of D.bossGuardianRooms(L.rooms)) {
        mobRooms++;
        assert.equal(r.role, 'combat', `${d.id} ${f}F guardian room is combat`);
      }
      continue;
    }
    for (const r of L.rooms) {
      const isMobRoom = L.type === 'rest'
        ? r.role === 'combat'
        : ['combat', 'event', 'trap', 'goal', 'treasure'].includes(r.role);
      if (!isMobRoom) continue;
      mobRooms++;
      assert.ok((inRoom[r.id] || 0) >= 2,
        `${d.id} ${f}F ${r.role} room holds a pack, got ${inRoom[r.id] || 0}`);
    }
    if (L.type === 'rest') {
      for (const role of ['spring', 'goal', 'event', 'entrance']) {
        const r = L.rooms.find((x) => x.role === role);
        if (r) assert.ok(!inRoom[r.id], `${d.id} ${f}F rest ${role} stays safe`);
      }
    }
  }
}
assert.equal(floors, 97, 'all floors swept');
assert.ok(maxPerFloor <= 18, `per-floor cap holds (${maxPerFloor})`);
assert.ok(dungeonSrc.includes('for (let k = 0; k < 2; k++)'), 'guardian pair loop wired');
assert.ok(dungeonSrc.includes('guardianPool[(gi * 2 + k) % guardianPool.length]'), 'guardian pair pool rotation');
console.log(`test-mob-packs PASS (97 floors, ${mobRooms} mob rooms all >=2, ${total} planned mobs, max ${maxPerFloor}/floor)`);
