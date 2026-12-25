#!/usr/bin/env node
// Cycle 532 (G2/G3): Sapporo edge pedestrians. Sapporo fewest village
// pedestrians (25): crab plaza east edge, Tanukikoji plaza west edge
// and both shop-row back alleys were 4-10m+ from a route.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'sapporo-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 31, '31 sapporo pedestrians incl. cycle 532 edge lanes 6');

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
]) {
  const d = nearest(x, z);
  assert.ok(d <= max, `${name} ped coverage ${d.toFixed(1)}m <= ${max}m`);
}

// New lanes clear fixed colliders/props (sampled along each segment).
const obstacles = [
  [54, 37.8, 1.0, 'crab lamp'], [54, 32.2, 1.0, 'crab lamp south'],
  [41, 38.8, 0.9, 'crab bench'], [39, 37, 1.4, 'crab pine'],
  [-54, 37.8, 1.0, 'tanuki lamp'], [-54, 32.2, 1.0, 'tanuki lamp south'],
  [-41, 38.8, 0.9, 'tanuki bench'], [-39, 37, 1.4, 'tanuki pine'],
  [54, -33, 1.4, 'viewpoint pine'],
];
for (const r of routes.slice(-6)) {
  for (let t = 0; t <= 1.001; t += 0.02) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    for (const [ox, oz, clear, label] of obstacles) {
      assert.ok(Math.hypot(x - ox, z - oz) >= clear,
        `lane (${r.ax},${r.az})->(${r.bx},${r.bz}) clears ${label}`);
    }
    // Crab/Tanuki sculpture boxes, east/west shop rows.
    assert.ok(!(x >= 47.0 && x <= 53.0 && z >= 32.5 && z <= 37.5), 'lane clears crab box');
    assert.ok(!(x >= -53.0 && x <= -47.0 && z >= 32.5 && z <= 37.5), 'lane clears tanuki box');
    assert.ok(!(x >= 46 && x <= 52.4 && z >= -29.3 && z <= 29.3), 'lane clears east shops');
    assert.ok(!(x >= -52.4 && x <= -46 && z >= -29.3 && z <= 29.3), 'lane clears west shops');
    assert.ok(x >= -56 && x <= 56 && z >= -40 && z <= 50, 'lane inside play bounds');
  }
}
console.log('test-sapporo-edge-peds: PASS (31 peds, plaza edges + back alleys covered)');
