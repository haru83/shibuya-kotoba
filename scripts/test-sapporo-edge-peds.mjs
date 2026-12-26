#!/usr/bin/env node
// Cycle 532+539+548 (G2/G3): Sapporo edge pedestrians. Cycle 532: crab/
// Tanukikoji plaza edges + back alleys. Cycle 539: north/south aprons
// and both mid side streets were 9-16m from a route (31 peds, fewest).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'sapporo-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 43, '43 sapporo pedestrians incl. cycle 532+539+548 edge lanes 18');

const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

for (const [name, x, z, max] of [
  ['crab plaza east edge', 54, 35, 4],
  ['crab plaza far edge', 41, 39.5, 4],
  ['tanukikoji plaza west edge', -54, 35, 4],
  ['tanukikoji plaza far edge', -41, 39.5, 4],
  ['nijo back alley', 54, 0, 4],
  ['tanukikoji back alley', -54, 0, 4],
  ['north-east apron', 24, 42, 4],
  ['north-west apron', -24, 42, 4],
  ['east mid street', 24, 5, 4],
  ['west mid street', -24, 5, 4],
  ['south-east apron', 24, -35, 4],
  ['south-west apron', -24, -35, 4],
  ['odori east wing', 20, 33, 4],
  ['odori west wing', -20, 33, 4],
  ['tv plaza east wing', 20, -31, 4],
  ['tv plaza west wing', -20, -31, 4],
  ['moiwa deck far end', 51, -32.5, 4],
  ['nakajima promenade far end', -51, -32.5, 4],
]) {
  const d = nearest(x, z);
  assert.ok(d <= max, `${name} ped coverage ${d.toFixed(1)}m <= ${max}m`);
}

// New lanes clear fixed colliders/props (sampled along each segment).
const obstacles = [
  [14.5, 28.5, 3.4, 'shiba sculpture'], [-14.5, 28.5, 3.4, 'castle sculpture'],
  [15.5, -16.5, 3.4, 'swan sculpture'], [-15.5, -16.5, 3.4, 'owl sculpture'],
  [24, -21, 1.0, 'polyfork lamp'],
  [23.2, 28.5, 1.6, 'citizen statue'], [-23.2, 28.5, 1.6, 'citizen statue'],
  [23.2, -20, 1.6, 'citizen statue'], [-23.2, -20, 1.6, 'citizen statue'],
  [19, -30, 1.2, 'citizen statue'], [-19, -30, 1.2, 'citizen statue'],
  [14.2, -29, 1.2, 'spirit lantern'], [43.5, -32.5, 1.4, 'snowman'],
  [48.5, -34.6, 1.4, 'cafe table'], [12.2, -26.8, 2.2, 'ice dungeon entrance'],
  [-12.2, -26.8, 2.2, 'snow road exit'],
];
for (const r of routes.slice(-6)) {
  for (let t = 0; t <= 1.001; t += 0.02) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    for (const [ox, oz, clear, label] of obstacles) {
      assert.ok(Math.hypot(x - ox, z - oz) >= clear,
        `lane (${r.ax},${r.az})->(${r.bx},${r.bz}) clears ${label}`);
    }
    // Clock tower, ramen row, tram car/shelter, central shop rows.
    assert.ok(!(x >= -23.4 && x <= -15.6 && z >= -1.0 && z <= 9.0), 'lane clears clock tower');
    assert.ok(!(x >= -29.4 && x <= -26.2 && z >= 10.9 && z <= 24.7), 'lane clears ramen row');
    assert.ok(!(x >= 26.1 && x <= 34.5 && z >= -14.35 && z <= -10.0), 'lane clears tram');
    assert.ok(!(Math.abs(x) >= 6.4 && Math.abs(x) <= 13.5 && z >= -11.8 && z <= 21.8), 'lane clears central shops');
    assert.ok(x >= -56 && x <= 56 && z >= -40 && z <= 50, 'lane inside play bounds');
  }
}
console.log('test-sapporo-edge-peds: PASS (43 peds, plaza edges + back alleys + aprons + mid streets + plaza wings + deck ends covered)');
