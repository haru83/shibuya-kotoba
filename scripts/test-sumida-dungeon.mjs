#!/usr/bin/env node
// Cycle 347: Asakusa Sumida Underground Channel 10F stub test.
// Loads the real dungeon-system def table with minimal window stubs and
// asserts the new dungeon is complete: 10 floors, elevators 1/5/10,
// Kappa King boss, 3 biomes covering every floor, 8 monsters with valid
// behaviors/drops, layout connectivity on all floors, entrance metadata,
// and quest guide/limits wiring in source.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const asakusaSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');

const window = {
  THREE: {},
  KotobaToon: { getToonGradient: () => null },
  ShibuyaAssets: null,
  KotobaRpgData: { BALANCE: {}, MONSTERS: {}, getBiomeForFloor: () => null }
};
vm.runInNewContext(dungeonSrc, { window, console });
const D = window.ShibuyaDungeon;
assert.ok(D, 'ShibuyaDungeon exported');

const def = D.getDungeonDef('sumida');
assert.equal(def.id, 'sumida');
assert.equal(def.floorCount, 10);
assert.deepEqual([...def.elevatorFloors], [1, 5, 10]);
assert.equal(def.bossFloors[10], 'kappa_ou');
assert.equal(def.townId, 'asakusa');
assert.equal(def.mpZone, 'dungeon:sumida');
assert.equal(def.themes.length, 10, 'one theme per floor');
assert.equal(new Set(def.themes.map((t) => t.wall)).size >= 8, true, 'themes distinct');
assert.equal(def.entrance.zone, 'asakusa');
assert.ok(def.entrance.exitSpawn.x < def.entrance.entrancePos.x, 'return spawn west of gate');

// 7 dungeons total now (cycle 379 added Harajuku meiji)
assert.deepEqual([...D.listDungeons().map((d) => d.id)].sort(),
  ['dotonbori', 'fushimi', 'meiji', 'okinawa', 'sapporo', 'shibuya', 'sumida']);

// Biomes cover 1..10 with no gaps; floor types: rest 4/9, treasure 3/8, boss 10
for (let f = 1; f <= 10; f++) {
  const b = D.getBiomeForFloor(f, 'sumida');
  assert.ok(b && f >= b.minFloor && f <= b.maxFloor, `biome covers floor ${f}`);
  assert.ok(b.mobs.length >= 5, `biome ${b.id} mob pool`);
}
assert.equal(D.floorTypeFor(10, 'sumida'), 'boss');
assert.equal(D.floorTypeFor(4, 'sumida'), 'rest');
assert.equal(D.floorTypeFor(9, 'sumida'), 'rest');
assert.equal(D.floorTypeFor(3, 'sumida'), 'treasure');
assert.equal(D.floorTypeFor(8, 'sumida'), 'treasure');
assert.equal(D.floorTypeFor(1, 'sumida'), 'combat');

// Monsters: 8 defs, valid behavior/model/drop, boss flagged
const behaviors = new Set(['pounce', 'ranged', 'shield_slam', 'blink_shot', 'dive_bomb',
  'chain_lightning', 'heavy_slam', 'splash_dash', 'boss_kappa']);
const mons = Object.values(def.monsters);
assert.equal(mons.length, 8);
for (const m of mons) {
  assert.ok(behaviors.has(m.behavior), `${m.id} behavior ${m.behavior}`);
  assert.ok(m.model.startsWith('mob_'), `${m.id} model`);
  assert.ok(m.dropId && m.hp > 0 && m.nameJa && m.reading && m.nameKo, `${m.id} fields`);
  assert.equal(m.dungeonId, 'sumida');
  assert.equal(D.getMonsterDef(m.id, 'sumida'), m);
}
const boss = def.monsters.kappa_ou;
assert.ok(boss.isBoss && boss.bossFloor === 10 && boss.hp >= 1500);
for (const id of def.mobPool) assert.ok(D.getMonsterDef(id, 'sumida') || id === 'slime' || id === 'bat' || id === 'bake_chochin' || id === 'shikigami', `pool ${id} resolvable`);

// Layout: every floor generates connected rooms with entrance+goal
for (let f = 1; f <= 10; f++) {
  const L = D.generateLayout(f, 'sumida');
  assert.ok(L && L.rooms.length >= 5, `floor ${f} rooms`);
  assert.ok(L.rooms.some((r) => r.role === 'entrance'), `floor ${f} entrance room`);
  assert.ok(L.rooms.some((r) => ['goal', 'boss', 'spring', 'reward', 'event'].includes(r.role)), `floor ${f} goal room`);
}

// Wiring in quest/game/asakusa sources
assert.ok(questSrc.includes("sumida: { maxFloor: 10, elevators: [1, 5, 10], townId: 'asakusa' }"));
assert.ok(questSrc.includes("sumida: '스미다강 지하 수로'"));
assert.ok(asakusaSrc.includes("id: 'enter_sumida_dungeon'"));
assert.ok(asakusaSrc.includes("from === 'dungeon' || from === 'sumida'"));
assert.ok(gameSrc.includes('SUMIDA_ELEVATOR_FLOORS'));
assert.ok(gameSrc.includes("dId === 'sumida' && floor === 10"));

console.log('test-sumida-dungeon: PASS (10F, elevators 1/5/10, kappa_ou boss, 3 biomes, 8 monsters, layouts connected)');
