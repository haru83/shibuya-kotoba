#!/usr/bin/env node
// Cycle 361 (G9): ordinary dungeon floors gain a fair spike-trap room:
// visible plates, warning phase, brief active phase, capped damage.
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
assert.ok(D && D.trapRoomCandidate && D.trapCycleDecision, 'trap helpers exported');

const fake = [
  { id: 0, role: 'entrance', depth: 0 },
  { id: 1, role: 'event', depth: 1 },
  { id: 2, role: 'combat', depth: 2 },
  { id: 3, role: 'combat', depth: 4 },
  { id: 4, role: 'goal', depth: 5 }
];
assert.equal(D.trapRoomCandidate(fake, 'combat', 2).id, 3, 'deepest combat room');
assert.equal(D.trapRoomCandidate(fake, 'boss', 10), null, 'boss floor excluded');
assert.equal(D.trapRoomCandidate(fake, 'rest', 4), null, 'rest floor excluded');
assert.equal(D.trapRoomCandidate(fake, 'combat', 1), null, 'first floor gentle');
assert.equal(D.trapCycleDecision(0, 0).phase, 'safe');
assert.equal(D.trapCycleDecision(1.8, 0).phase, 'warn');
assert.equal(D.trapCycleDecision(2.6, 0).phase, 'active');
assert.equal(D.trapCycleDecision(3.2, 0).phase, 'recover');
assert.equal(D.trapCycleDecision(6.2, 0).cycle, 1, 'cycle advances');
assert.equal(D.trapDamageForFloor(1), 9);
assert.equal(D.trapDamageForFloor(20), 24, 'damage capped');
assert.equal(D.trapPlatePositions({ wx: 2, wz: -4, w: 3, h: 3 }).length, 3);

let eligible = 0;
let trapped = 0;
for (const d of D.listDungeons()) {
  for (let floor = 1; floor <= d.floorCount; floor++) {
    const layout = D.generateLayout(floor, d.id);
    const traps = layout.rooms.filter((r) => r.role === 'trap');
    assert.ok(traps.length <= 1, `${d.id} ${floor}F at most one trap room`);
    if (floor >= 2 && layout.type !== 'boss' && layout.type !== 'rest') eligible++;
    if (traps.length) {
      trapped++;
      assert.ok(floor >= 2 && layout.type !== 'boss' && layout.type !== 'rest',
        `${d.id} ${floor}F trap only on ordinary floors`);
      assert.ok(layout.ascii.join('').includes('X'), `${d.id} ${floor}F ascii trap marker`);
    }
  }
}
assert.ok(trapped >= 50, `trap rooms cover ordinary floors (${trapped}/${eligible})`);
assert.ok(dungeonSrc.includes("['combat', 'event', 'trap', 'goal', 'treasure']"), 'trap room keeps mob encounters');
assert.ok(dungeonSrc.includes('plate.lastHitCycle !== decision.cycle'), 'damage once per activation');
console.log(`test-trap-room PASS (${trapped}/${eligible} eligible floors have a trap room)`);
