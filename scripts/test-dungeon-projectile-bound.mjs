#!/usr/bin/env node
// Cycle 586: dungeon projectile cleanup kept the pre-maze 26m hall
// bound (+-12.5m) after floors grew to 62m, so ranged mobs and boss
// fans/rings fired outside the central 25x25m (boss room z~-18,
// entrance z=22) vanished after one frame. Bound is now the floor
// clamp (+-29.8m) and maze walls stop projectiles.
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
assert.ok(D && D.projectileExpired, 'projectileExpired exported');
assert.equal(D.projectileBound, 29.8, 'bound matches 62m floor clamp');

// Boss-room / entrance / outer-room shots survive (old bound: 12.5).
for (const [x, z] of [[0, -18], [0, 22], [-22, 22], [24, -24], [-29.8, 29.8]]) {
  assert.equal(D.projectileExpired({ x, z, life: 4.5 }, false, false), false,
    `projectile at ${x},${z} stays alive`);
}
// Beyond the floor, expired life, player hit, and walls remove it.
assert.equal(D.projectileExpired({ x: 29.81, z: 0, life: 4.5 }, false, false), true);
assert.equal(D.projectileExpired({ x: 0, z: -30, life: 4.5 }, false, false), true);
assert.equal(D.projectileExpired({ x: 0, z: 0, life: 0 }, false, false), true);
assert.equal(D.projectileExpired({ x: 0, z: 0, life: 4.5 }, true, false), true);
assert.equal(D.projectileExpired({ x: 0, z: -18, life: 4.5 }, false, true), true,
  'wall stops projectile');
assert.equal(D.projectileExpired(null, false, false), true);

// Wiring: update loop uses the helper, stale bound is gone.
const src = read('game/js/dungeon-system.js');
assert.ok(src.includes('if (projectileExpired(p, hitPlayer))'), 'update wired');
assert.ok(!src.includes('Math.abs(p.x) > 12.5'), 'stale 12.5 bound removed');
console.log('test-dungeon-projectile-bound: OK');
