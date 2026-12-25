#!/usr/bin/env node
// Cycle 530 (G2/G3): Osaka edge pedestrians. Osaka had the fewest
// village pedestrians (24): tower plaza north edge, Sankaku park
// north/west edges, Hozenji north plaza and Shinsekai north plaza
// were 6-8m+ from the nearest route.
// Cycle 537: still fewest at 30 vs 31-35 elsewhere; both shop back
// lanes were 11.4m from the nearest route, north-plaza outer edges
// 6.3-6.7m and south-connector aprons 5.2m, so six lanes bring it to 36.
// Cycle 545: fewest again at 36 vs 37-41; north canal-bank promenade
// corners 11.0/7.0m, tower/Sankaku plaza inner edges 5.8m and
// north-plaza canal edges 5.9m from the nearest route, so six more
// lanes bring it to 42.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 42, '42 osaka pedestrians incl. cycle 545 edge lanes 6');

const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

for (const [name, x, z, max] of [
  ['tower plaza north', 47, 44, 4],
  ['tower plaza east', 55, 35, 4],
  ['sankaku park north', -47, 44, 4],
  ['sankaku park west', -53, 36, 4],
  ['hozenji north plaza', -47, -42, 4],
  ['shinsekai north plaza', 47, -42, 4],
  // Cycle 537 lanes.
  ['east back lane mid', 55, 0, 4],
  ['west back lane mid', -55, 0, 4],
  ['east north plaza east edge', 55, -36, 4],
  ['west north plaza west edge', -55, -36, 4],
  ['east south connector apron', 26, 31, 4],
  ['west south connector apron', -26, 31, 4],
  // Cycle 545 lanes.
  ['canal bank west corner', -19, -43, 4],
  ['canal bank east corner', 19, -43, 4],
  ['canal bank centre back', 0, -43, 8],
  ['tower plaza inner edge', 49.5, 29, 4],
  ['sankaku plaza inner edge', -49.5, 29, 4],
  ['east north plaza canal edge', 49.5, -31, 4],
  ['west north plaza canal edge', -49.5, -31, 4],
]) {
  const d = nearest(x, z);
  assert.ok(d <= max, `${name} ped coverage ${d.toFixed(1)}m <= ${max}m`);
}

// New lanes clear fixed colliders/props (sampled along each segment).
const obstacles = [
  [46.2, 38.6, 1.6, 'lucky cat'], [54, 37.8, 1.0, 'tower lamp'],
  [54, 32.2, 1.0, 'tower lamp south'], [52.5, 30.2, 1.6, 'cafe table'],
  [41, 38.8, 1.4, 'tower bench'], [-52.5, 30.2, 1.4, 'sankaku bench'],
  [-41.5, 38.8, 1.6, 'skate rail'], [-43.8, -36, 1.6, 'hozenji basin'],
  [-54, -34, 1.2, 'hozenji lamp'], [45.8, -36, 1.8, 'north stall'],
  [52, -36, 1.6, 'north tree'], [54, -34, 1.2, 'north lamp'],
  [52.5, -30.5, 1.4, 'north bench'],
  // Cycle 537 lane obstacles.
  [54, -34, 1.0, 'east polyfork lamp 537'], [-54, -34, 1.0, 'west polyfork lamp 537'],
  [52.5, -30.5, 1.2, 'east north bench 537'], [-52.5, -30.5, 1.2, 'west north bench 537'],
  [20, 27, 1.4, 'east connector tree'], [-20, 27, 1.4, 'west connector tree'],
  [27, 27.8, 1.4, 'east connector bench'], [-27, 27.8, 1.4, 'west connector bench'],
  [24, 27.6, 1.2, 'east connector lamp'], [-24, 27.6, 1.2, 'west connector lamp'],
  [29, 23.5, 1.4, 'east connector polyfork bench'],
  // Cycle 545 lane obstacles.
  [52.5, 30.2, 1.4, 'tower cafe table 545'], [-52.5, 30.2, 1.4, 'sankaku bench 545'],
  [48.5, -34.5, 1.4, 'north cafe table 545'], [44.6, -36, 1.4, 'north yatai 545'],
  [52.5, -30.5, 1.4, 'north polyfork bench 545'], [-52.5, -30.5, 1.4, 'west north lamp 545'],
  [-51.5, -33.5, 1.0, 'hozenji lamp west 545'], [-42.5, -33.5, 1.0, 'hozenji lamp east 545'],
];
for (const r of routes.slice(-12)) {
  for (let t = 0; t <= 1.001; t += 0.02) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    for (const [ox, oz, clear, label] of obstacles) {
      assert.ok(Math.hypot(x - ox, z - oz) >= clear,
        `lane (${r.ax},${r.az})->(${r.bx},${r.bz}) clears ${label}`);
    }
    // Tower box, Sankaku stage/art wall, Hozenji statue box.
    assert.ok(!(x >= 46.9 && x <= 53.1 && z >= 31.9 && z <= 38.1), 'lane clears tower box');
    assert.ok(!(x >= -51.5 && x <= -42.5 && z >= 31.5 && z <= 38.5), 'lane clears sankaku stage');
    assert.ok(!(x >= -55.2 && x <= -54.0 && z >= 30.0 && z <= 40.0), 'lane clears art wall');
    assert.ok(!(x >= -49.2 && x <= -44.8 && z >= -37.7 && z <= -34.3), 'lane clears hozenji statue');
    // Cycle 537: shop-row boxes end at |x| 52.4; back lanes stay east/west of them.
    assert.ok(!(Math.abs(x) >= 46 && Math.abs(x) <= 52.4 && z >= -29.3 && z <= 29.3), 'lane clears shop rows');
    assert.ok(x >= -56 && x <= 56 && z >= -56 && z <= 50, 'lane inside play bounds');
    // Cycle 545: canal-bank lanes stay in front of backdrop towers
    // (z <= -45.5) and clear the flanking tower boxes (|x| >= 20.4).
    if (z < -40 && Math.abs(x) < 37) assert.ok(z >= -44 && Math.abs(x) <= 20, 'canal bank lane clear of backdrop');
    // Plaza inner-edge lanes clear tower/stage boxes.
    assert.ok(!(z > 29 && x >= 46.9 && x <= 53.1 && z >= 31.9), 'lane clears tower box south');
    assert.ok(!(z > 29 && x >= -51.5 && x <= -42.5 && z >= 31.5), 'lane clears sankaku stage south');
  }
}
console.log('test-osaka-edge-peds: PASS (42 peds, plazas + back lanes + canal bank covered)');
