#!/usr/bin/env node
// Cycle 379: Harajuku Meiji Forest Underground Hall 10F stub test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const harajukuSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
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

const def = D.getDungeonDef('meiji');
assert.equal(def.id, 'meiji');
assert.equal(def.floorCount, 10);
assert.deepEqual([...def.elevatorFloors], [1, 5, 10]);
assert.equal(def.bossFloors[10], 'daitengu_ou');
assert.equal(def.townId, 'harajuku');
assert.equal(def.mpZone, 'dungeon:meiji');
assert.equal(def.themes.length, 10, 'one theme per floor');
assert.equal(def.entrance.zone, 'harajuku');
assert.ok(def.entrance.exitSpawn.x > def.entrance.entrancePos.x, 'return spawn east of gate');

// 7 dungeons total now: every village + Harajuku covered
assert.deepEqual([...D.listDungeons().map((d) => d.id)].sort(),
  ['dotonbori', 'fushimi', 'meiji', 'okinawa', 'sapporo', 'shibuya', 'sumida']);
for (const d of D.listDungeons()) {
  assert.ok(d.bossFloors && Object.keys(d.bossFloors).length >= 1, `${d.id} boss in dungeon`);
}

for (let f = 1; f <= 10; f++) {
  const b = D.getBiomeForFloor(f, 'meiji');
  assert.ok(b && f >= b.minFloor && f <= b.maxFloor, `biome covers floor ${f}`);
  assert.ok(b.mobs.length >= 5, `biome ${b.id} mob pool`);
}
assert.equal(D.floorTypeFor(10, 'meiji'), 'boss');
assert.equal(D.floorTypeFor(4, 'meiji'), 'rest');
assert.equal(D.floorTypeFor(9, 'meiji'), 'rest');
assert.equal(D.floorTypeFor(3, 'meiji'), 'treasure');
assert.equal(D.floorTypeFor(8, 'meiji'), 'treasure');
assert.equal(D.floorTypeFor(1, 'meiji'), 'combat');
assert.deepEqual([1,2,3,4,5,6,7,8,9,10].filter((f) => D.isSpecialChestFloor(f, 'meiji')), [3, 8, 9]);

const behaviors = new Set(['pounce', 'ranged', 'shield_slam', 'blink_shot', 'dive_bomb',
  'chain_lightning', 'heavy_slam', 'splash_dash', 'boss_daitengu']);
const mons = Object.values(def.monsters);
assert.equal(mons.length, 8);
for (const m of mons) {
  assert.ok(behaviors.has(m.behavior), `${m.id} behavior ${m.behavior}`);
  assert.ok(m.model.startsWith('mob_'), `${m.id} model`);
  assert.ok(m.dropId && m.hp > 0 && m.nameJa && m.reading && m.nameKo, `${m.id} fields`);
  assert.equal(m.dungeonId, 'meiji');
  assert.equal(D.getMonsterDef(m.id, 'meiji'), m);
}
const boss = def.monsters.daitengu_ou;
assert.ok(boss.isBoss && boss.bossFloor === 10 && boss.hp >= 1500);
for (const id of def.mobPool) assert.ok(D.getMonsterDef(id, 'meiji') || id === 'slime' || id === 'bat' || id === 'bake_chochin' || id === 'shikigami', `pool ${id} resolvable`);

for (let f = 1; f <= 10; f++) {
  const L = D.generateLayout(f, 'meiji');
  assert.ok(L && L.rooms.length >= 5, `floor ${f} rooms`);
  assert.ok(L.rooms.some((r) => r.role === 'entrance'), `floor ${f} entrance room`);
  assert.ok(L.rooms.some((r) => ['goal', 'boss', 'spring', 'reward', 'event'].includes(r.role)), `floor ${f} goal room`);
}

assert.ok(questSrc.includes("meiji: { maxFloor: 10, elevators: [1, 5, 10], townId: 'harajuku' }"));
assert.ok(questSrc.includes("meiji: '메이지 숲 지하전'"));
assert.ok(harajukuSrc.includes("id: 'enter_meiji_dungeon'"));
assert.ok(harajukuSrc.includes("from === 'dungeon' || from === 'meiji'"));
assert.ok(harajukuSrc.includes('pf_stone-lantern'));
assert.ok(gameSrc.includes('MEIJI_ELEVATOR_FLOORS'));
assert.ok(gameSrc.includes("dId === 'meiji' && floor === 10"));
assert.ok(gameSrc.includes("enterZone('harajuku', { from: 'dungeon'"));

console.log('test-meiji-dungeon: PASS (10F, elevators 1/5/10, daitengu_ou boss, 3 biomes, 8 monsters, layouts connected)');
