#!/usr/bin/env node
// Cycle 527 (G2/G3): Asakusa edge pedestrians. Asakusa had the fewest
// village pedestrians (17 vs 21-25 elsewhere): the Sumida promenade is
// painted z -46..48 but its only lane covered z -20..22, and the west
// pine garden had lamps/benches with nobody walking between connectors.
// Cycle 533: still fewest at 23 vs 27-31 elsewhere; south plaza edges,
// courtyard side walks, Rokku back alley and Denpoin back lane were
// 4.6-9.8m from the nearest route, so six more lanes bring it to 29.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 29, '29 asakusa pedestrians incl. cycle 533 edge lanes 6');

const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

// Previously empty edges now have a walker within a few metres.
for (const [name, x, z, max] of [
  ['south promenade end', 20, 44, 4],
  ['south promenade mid', 20, 31, 4],
  ['north promenade end', 21, -44, 4],
  ['north-east courtyard', 17, -40, 4],
  ['west garden centre', -17, 0, 4],
  ['west garden south', -17, 26, 5],
  ['west garden north', -17, -19, 5],
  ['south plaza west edge', -12, 38, 4],
  ['south plaza east edge', 13, 38, 4],
  ['courtyard east walk', 11, -33, 4],
  ['courtyard west walk', -11, -33, 4],
  ['rokku back alley', -54, 0, 4],
  ['denpoin back lane', -27, 0, 4],
]) {
  const d = nearest(x, z);
  assert.ok(d <= max, `${name} ped coverage ${d.toFixed(1)}m <= ${max}m`);
}

// New lanes clear fixed colliders/props (sampled along each segment).
const obstacles = [
  // [x, z, minClearance, label]
  [20, 45, 1.3, 'south bench'],
  [18.2, 34, 1.1, 'riverbank tree'],
  [22.5, 24, 1.3, 'promenade bench'],
  [23.8, 30, 1.6, 'riverbank cherry'],
  [7.0, 35.0, 1.9, 'rickshaw'],
  [23.8, -28, 1.6, 'north riverbank tree'],
  [24.2, -22, 1.2, 'north promenade lamp'],
  [16, -38, 1.5, 'courtyard pine'],
  [12.5, -40.15, 1.2, 'omikuji paper rack'],
  [-14, 18, 1.3, 'garden bench'],
  [-14, -14, 1.3, 'garden bench north'],
  [-21, 22, 1.4, 'garden pine'],
  [-22, 8, 1.4, 'garden pine mid'],
  [-21, -6, 1.4, 'garden pine south'],
  // Cycle 533 lane obstacles.
  [-15, 42, 1.5, 'south plaza west tree'],
  [15, 42, 1.5, 'south plaza east tree'],
  [11.5, -30, 1.3, 'courtyard east bench'],
  [-11.5, -30, 1.3, 'courtyard west bench'],
  [14.5, -36, 1.0, 'courtyard east lamp'],
  [-49.8, -13, 4.4, 'carousel'],
  [-52.5, 36, 1.2, 'rokku north tree'],
  [-52.5, -30, 1.2, 'rokku south tree'],
  [-28.6, 14, 1.2, 'back lane bench'],
  [-28.6, -12, 1.2, 'back lane bench south'],
  [-28.6, 2, 1.0, 'back lane planter'],
];
for (const r of routes.slice(-6)) {
  for (let t = 0; t <= 1.001; t += 0.02) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    for (const [ox, oz, clear, label] of obstacles) {
      assert.ok(Math.hypot(x - ox, z - oz) >= clear,
        `lane (${r.ax},${r.az})->(${r.bx},${r.bz}) clears ${label}`);
    }
    // Kaminarimon east pier box x 3.25..7.95, z 28..32.
    assert.ok(!(x > 3.0 && x < 8.2 && z > 27.7 && z < 32.3),
      'lane clears kaminarimon pier box');
    // Cycle 533 boxes: west/east Denpoin shop rows, ferris wheel,
    // Sensoji hall and pagoda.
    assert.ok(!(x >= -53.2 && x <= -45.8 && z >= -29.9 && z <= 29.9),
      'lane clears west shop boxes');
    assert.ok(!(x >= -38.2 && x <= -30.8 && z >= -25.1 && z <= 35.1),
      'lane clears east shop boxes');
    assert.ok(!(x >= -52.1 && x <= -47.3 && z >= -0.7 && z <= 6.7),
      'lane clears ferris wheel box');
    assert.ok(!(x >= -12.5 && x <= 12.5 && z >= -58.3 && z <= -44.9),
      'lane clears sensoji hall box');
    assert.ok(!(x >= -21.8 && x <= -13.2 && z >= -46.3 && z <= -37.7),
      'lane clears pagoda box');
    assert.ok(x >= -56 && x <= 26 && z >= -58 && z <= 50, 'lane inside play bounds');
  }
}
console.log('test-asakusa-edge-peds: PASS (29 peds, plaza + courtyard + back lanes covered)');
