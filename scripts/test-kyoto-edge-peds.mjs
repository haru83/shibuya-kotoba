#!/usr/bin/env node
// Cycle 529 (G2/G3): Kyoto edge pedestrians. Kyoto tied Asakusa for
// fewest village pedestrians (23): the south station plaza (spawn)
// ends were 8.8m from the nearest route, Yasaka pagoda plaza
// north/east edges 6.4-9m, the east Fushimi approach 17m and the
// Arashiyama north garden plaza 5.2m.
import assert from 'node:assert/strict';
// Cycle 535: tied fewest again at 29 vs 30-33 elsewhere; station plaza
// centre 10.2m, Arashiyama south plaza east 8.6m, Yasaka south-east
// 5.2m, Kiyomizu south 5.1m, north garden south-east 4.8m and south
// connector north edge 3.8m, so six more lanes bring it to 35.
// Cycle 544: fewest again at 35 vs 36-41 elsewhere; shrine approach
// wings 11.7m, bamboo path north end 10.6m, north cross-connector
// 8.0m, central east sidewalk 7.5m, Arashiyama south plaza south
// edge 6.5m, so six more lanes bring it to 41.
// Cycle 551: fewest again at 41 vs 42-47 elsewhere; south cross-
// connector east/brook bank 11.5m, Kiyomizu north-east apron 9.9m,
// south cross-connector west 9.1m, north cross-connector east 7.9m,
// north garden east edge 6.8m, shrine approach east-inner 6.5m, so
// six more lanes bring it to 47.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 47, '47 kyoto pedestrians incl. cycle 544+551 edge lanes 12');

const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

// Previously empty edges now have a walker within a few metres.
for (const [name, x, z, max] of [
  ['station plaza west', -14, 44, 4],
  ['station plaza east', 14, 44, 4],
  ['yasaka plaza north', 49, 30, 4],
  ['yasaka plaza east', 55, 35, 4],
  ['east fushimi approach mid', 20, -32, 4],
  ['east fushimi approach south', 20, -42, 4],
  ['arashiyama north garden', -38, -29, 4],
  ['station plaza centre', 0, 46, 4],
  ['arashiyama south plaza east', -30, 35, 4],
  ['yasaka plaza south-east', 50, 39.5, 4],
  ['kiyomizu plaza south', 42, -39, 4],
  ['north garden south-east', -30, -33, 4],
  ['south connector north edge', -30, 22, 4],
  // Cycle 544 lanes.
  ['shrine approach west wing', -13, -32, 4],
  ['shrine approach east wing', 13, -32, 4],
  ['bamboo path north end', -18.7, -25.5, 4],
  ['north cross-connector west-centre', -10.5, -16, 4],
  ['central east sidewalk south', 5.8, 29, 4],
  ['arashiyama south plaza south edge', -39, 40, 4],
  // Cycle 551 lanes.
  ['south cross-connector brook bank', 21.5, 28.5, 4],
  ['south cross-connector east-centre', 13.5, 26, 4],
  ['kiyomizu north-east apron', 53, -29, 4],
  ['south cross-connector west', -9, 28, 4],
  ['north cross-connector east', 10, -16.5, 4],
  ['north garden east edge', -29, -22.5, 4],
  ['shrine approach east-inner', 5, -30.5, 4],
]) {
  const d = nearest(x, z);
  assert.ok(d <= max, `${name} ped coverage ${d.toFixed(1)}m <= ${max}m`);
}

// New lanes clear fixed colliders/props (sampled along each segment).
const obstacles = [
  // [x, z, minClearance, label]
  [-7.6, 43.2, 1.8, 'osaka ticket kiosk'],
  [-15, 41, 1.6, 'station tree west'], [15, 41, 1.6, 'station tree east'],
  [-19, 44, 1.2, 'station lantern west'], [18, 44, 1.0, 'station lantern east'],
  [45.8, 33, 1.8, 'yasaka stall'], [44.6, 31, 1.2, 'yasaka planter'],
  [54, 37.8, 1.0, 'yasaka lamp'],
  [21, -28, 0.75, 'approach lantern'], [21, -40, 0.75, 'approach lantern south'],
  [16.5, -28, 1.7, 'approach tree'], [18.5, -16, 1.7, 'moss tree'],
  [-35, -31, 1.6, 'north garden bamboo'], [-30, -31, 1.4, 'north garden tree'],
  [-37.4, -24, 1.2, 'north garden planter'],
  // Cycle 535 lane obstacles.
  [-7.6, 43.2, 1.4, 'osaka ticket kiosk'],
  [-32.5, 34.5, 1.7, 'arashiyama rickshaw'], [-30, 37, 0.8, 'south plaza tree'],
  [54, 37.8, 0.7, 'yasaka lamp'], [45.9, 36.5, 0.7, 'yasaka stone lantern'],
  [41, -33.2, 1.0, 'kiyomizu bench'], [36.6, -33.5, 1.4, 'kiyomizu tree'],
  [-41, -33.2, 1.0, 'north garden bench'], [-31, -31, 1.1, 'north garden rock'],
  [-35, -31, 1.2, 'north garden bamboo'],
  [-26.5, 24, 1.0, 'south connector planter'], [-27, 27.8, 1.0, 'south connector bench'],
  [-24, 27.6, 0.6, 'south connector lamp'], [-37.2, 26, 1.0, 'south connector tree'],
  // Cycle 544 lane obstacles.
  [-10.5, -28, 0.9, 'shrine rock west'], [10.5, -28, 0.9, 'shrine rock east'],
  [-7.2, -26, 1.0, 'shrine lantern west'], [7.2, -26, 1.0, 'shrine lantern east'],
  [-9.2, -24.5, 1.0, 'shrine bench'], [-10, -34, 1.4, 'shrine pine west'],
  [10, -34, 1.4, 'shrine pine east'],
  [-21, -18, 1.0, 'bamboo path lantern'], [-16.4, -12, 1.0, 'bamboo east lantern'],
  [6.2, 37, 1.0, 'central street lantern'], [5.85, 20.5, 1.0, 'andon lantern'],
  [-41, 38.8, 0.7, 'south plaza bench'], [-38.2, 34, 1.0, 'south plaza lamp'],
  // Cycle 551 lane obstacles.
  [15, 26, 1.4, 'south connector east tree'], [17.5, 32, 1.4, 'brook bank tree'],
  [-14, 28, 0.9, 'south connector west tree'], [-5.6, 27, 0.9, 'gion gate pillar'],
  [45.9, -28, 1.2, 'kiyomizu polyfork bench'], [52, -31, 1.2, 'kiyomizu apron tree'],
  [18.5, -16, 1.4, 'north connector east tree'], [15.6, -14, 1.0, 'north connector lantern'],
  [-30.5, -23.5, 1.0, 'north garden east rock'], [-27, -18.8, 1.0, 'north garden bench'],
  [5.6, -29.2, 1.2, 'shrine fox statue'], [4.5, -32.6, 1.0, 'shrine inner lantern'],
];
for (const r of routes.slice(-6)) {
  for (let t = 0; t <= 1.001; t += 0.02) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    for (const [ox, oz, clear, label] of obstacles) {
      assert.ok(Math.hypot(x - ox, z - oz) >= clear,
        `lane (${r.ax},${r.az})->(${r.bx},${r.bz}) clears ${label}`);
    }
    // Pagoda box x 46.4..53.6, z 31.4..38.6; brook box x >= 21.6.
    assert.ok(!(x >= 46.4 && x <= 53.6 && z >= 31.4 && z <= 38.6),
      'lane clears pagoda box');
    assert.ok(!(x >= 21.6 && x <= 28.5 && z >= -44 && z <= 2),
      'lane clears brook box');
    // Cycle 535 boxes: station, Yasaka pagoda and Kiyomizu backdrop.
    assert.ok(!(x >= -5.2 && x <= 5.2 && z >= 47.6 && z <= 50.8),
      'lane clears station box');
    assert.ok(!(x >= 46.4 && x <= 53.6 && z >= 31.4 && z <= 38.6),
      'lane clears yasaka pagoda box');
    assert.ok(!(x >= 44 && x <= 60 && z >= -46.5 && z <= -29.5),
      'lane clears kiyomizu backdrop box');
    assert.ok(x >= -56 && x <= 56 && z >= -56 && z <= 50, 'lane inside play bounds');
  }
}
console.log('test-kyoto-edge-peds: PASS (47 peds, shrine wings + bamboo + connector + sidewalk + plaza + cross-connector edges covered)');
