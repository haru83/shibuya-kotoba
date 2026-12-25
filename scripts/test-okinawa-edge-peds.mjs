#!/usr/bin/env node
// Cycle 531 (G2/G3): Okinawa edge pedestrians. Okinawa/Sapporo tied
// fewest village pedestrians (25): kiln plaza east edge, Tomari plaza
// west edge and both shop-row back alleys were 4-10m+ from a route.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 31, '31 okinawa pedestrians incl. cycle 531 edge lanes 6');

const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

for (const [name, x, z, max] of [
  ['kiln plaza east edge', 54, 35, 4],
  ['kiln plaza far edge', 41, 39.5, 4],
  ['tomari plaza west edge', -54, 35, 4],
  ['tomari plaza far edge', -41, 39.5, 4],
  ['tsuboya back alley', 54, 0, 4],
  ['heiwa back alley', -54, 0, 4],
]) {
  const d = nearest(x, z);
  assert.ok(d <= max, `${name} ped coverage ${d.toFixed(1)}m <= ${max}m`);
}

// New lanes clear fixed colliders/props (sampled along each segment).
const obstacles = [
  [54, 37.8, 1.0, 'kiln lamp'], [54, 32.2, 1.0, 'kiln lamp south'],
  [46.5, 39.2, 1.2, 'kiln pots'], [41, 38.8, 0.9, 'kiln bench'],
  [39, 37, 1.4, 'kiln tree'], [-54, 37.5, 1.0, 'tomari crate'],
  [-54, 32.5, 1.0, 'tomari crate south'], [-54, 37.8, 1.0, 'tomari lamp'],
  [-41, 38.8, 0.9, 'tomari bench'], [-39, 37, 1.4, 'tomari palm'],
  [-54.5, 28, 1.0, 'heiwa palm north'], [-54.5, -24, 1.0, 'heiwa palm south'],
  [54, -31, 1.4, 'beach palm'],
];
for (const r of routes.slice(-6)) {
  for (let t = 0; t <= 1.001; t += 0.02) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    for (const [ox, oz, clear, label] of obstacles) {
      assert.ok(Math.hypot(x - ox, z - oz) >= clear,
        `lane (${r.ax},${r.az})->(${r.bx},${r.bz}) clears ${label}`);
    }
    // Kiln box, Tomari boat box, east/west shop rows.
    assert.ok(!(x >= 46.9 && x <= 53.1 && z >= 30.4 && z <= 39.4), 'lane clears kiln box');
    assert.ok(!(x >= -51.6 && x <= -48.4 && z >= 31.2 && z <= 38.8), 'lane clears boat box');
    assert.ok(!(x >= 46 && x <= 52.4 && z >= -29.3 && z <= 29.3), 'lane clears east shops');
    assert.ok(!(x >= -52.4 && x <= -46 && z >= -29.3 && z <= 29.3), 'lane clears west shops');
    assert.ok(x >= -56 && x <= 56 && z >= -46 && z <= 50, 'lane inside play bounds');
  }
}
console.log('test-okinawa-edge-peds: PASS (31 peds, kiln/tomari plaza edges + back alleys covered)');
