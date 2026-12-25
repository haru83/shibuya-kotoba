#!/usr/bin/env node
// Cycle 530 (G2/G3): Osaka edge pedestrians. Osaka had the fewest
// village pedestrians (24): tower plaza north edge, Sankaku park
// north/west edges, Hozenji north plaza and Shinsekai north plaza
// were 6-8m+ from the nearest route.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 30, '30 osaka pedestrians incl. cycle 530 edge lanes 6');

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
];
for (const r of routes.slice(-6)) {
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
    assert.ok(x >= -56 && x <= 56 && z >= -56 && z <= 50, 'lane inside play bounds');
  }
}
console.log('test-osaka-edge-peds: PASS (30 peds, tower/sankaku/hozenji/shinsekai north plazas covered)');
