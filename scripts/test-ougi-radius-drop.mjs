#!/usr/bin/env node
// Cycle 589: dungeon ougi hit every mob on the 62m floor and
// always dropped its item; world ougi was zone-wide too. Ougi is
// now a 12m shockwave around the player (wall-blocked in the
// dungeon) and drops roll dropChance like slash/pet kills.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(read('game/js/rpg-data.js'), { window, console });
vm.runInNewContext(read('game/js/dungeon-system.js'), { window, console });
const D = window.ShibuyaDungeon;
assert.equal(D.ougiRadius, 12);
const at = { x: 0, z: 22 }; // dungeon entrance
const mob = (x, z, alive = true) => ({ x, z, alive, def: { radius: 0.7 } });
assert.equal(D.ougiHitsMob(mob(0, 22), at), true, 'point blank');
assert.equal(D.ougiHitsMob(mob(0, 10), at), true, '12m away');
assert.equal(D.ougiHitsMob(mob(0, 9.2), at), false, 'beyond radius+body');
assert.equal(D.ougiHitsMob(mob(0, -18), at), false, 'boss room from entrance untouched');
assert.equal(D.ougiHitsMob(mob(24, -24), at), false, 'far corner untouched');
assert.equal(D.ougiHitsMob(mob(0, 22, false), at), false, 'dead mob');
assert.equal(D.ougiHitsMob(mob(0, 22), null), false, 'no origin');

const dungeon = read('game/js/dungeon-system.js');
assert.ok(dungeon.includes('if (!ougiHitsMob(m, at)) continue;'), 'radius wired');
assert.ok(dungeon.includes('!hasLineOfSight(at.x, at.z, m.x, m.z)'), 'walls block ougi');
assert.ok(!dungeon.includes('spawnLootOrb(m.x, m.z, yenDrop, m.def.dropId)'),
  'guaranteed ougi drop removed');
const game = read('game/js/game.js');
assert.ok(game.includes('> 12) continue;'), 'world ougi radius wired');
assert.ok(game.includes('}, { x: state.player.x, z: state.player.z });'),
  'dungeon ougi receives player origin');
console.log('test-ougi-radius-drop: OK');
