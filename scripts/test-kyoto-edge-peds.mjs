#!/usr/bin/env node
// Cycle 529 (G2/G3): Kyoto edge pedestrians. Kyoto tied Asakusa for
// fewest village pedestrians (23): the south station plaza (spawn)
// ends were 8.8m from the nearest route, Yasaka pagoda plaza
// north/east edges 6.4-9m, the east Fushimi approach 17m and the
// Arashiyama north garden plaza 5.2m.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 29, '29 kyoto pedestrians incl. cycle 529 edge lanes 6');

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
    assert.ok(x >= -56 && x <= 56 && z >= -56 && z <= 50, 'lane inside play bounds');
  }
}
console.log('test-kyoto-edge-peds: PASS (29 peds, station plaza + yasaka plaza + east approach + north garden covered)');
