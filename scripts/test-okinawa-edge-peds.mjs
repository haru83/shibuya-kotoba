#!/usr/bin/env node
// Cycle 531 (G2/G3): Okinawa edge pedestrians. Okinawa/Sapporo tied
// fewest village pedestrians (25): kiln plaza east edge, Tomari plaza
// west edge and both shop-row back alleys were 4-10m+ from a route.
// Cycle 538: tied fewest again at 31; central beach strip 15.5m,
// south plaza wings 12.4m and central side streets 10.5-18m from a
// route, so six lanes bring it to 37.
// Cycle 546: tied fewest again at 37; shop aprons 7.5m, inner beach
// band 8.8m and far south-plaza wings 11.0m from a route, so six
// more lanes bring it to 43.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 43, '43 okinawa pedestrians incl. cycle 546 edge lanes 6');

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
  // Cycle 538 lanes.
  ['east beach strip', 21, -33.8, 4],
  ['west beach strip', -21, -33.8, 4],
  ['east south plaza wing', 16, 40.5, 4],
  ['west south plaza wing', -16, 40.5, 4],
  ['east side street', 20.5, 1, 4],
  ['west side street', -28, 1, 4],
  // Cycle 546 lanes.
  ['east shop apron', 33.8, 4, 4],
  ['west shop apron', -33.8, 4, 4],
  ['east inner beach band', 22, -25.5, 4],
  ['west inner beach band', -22, -24.2, 4],
  ['east far south wing', 31, 44.5, 4],
  ['west far south wing', -31, 44.5, 4],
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
  // Cycle 538 lane obstacles.
  [18.5, -31, 1.4, 'east beach palm'], [22.8, -28, 1.4, 'east beach palm 2'],
  [7.2, -30, 1.2, 'pier palm east'], [-7.2, -30, 1.2, 'pier palm west'],
  [-12.5, -28, 1.4, 'west beach palm'], [-19.5, -26, 1.4, 'west beach palm 2'],
  [21, 38, 1.4, 'east plaza palm'], [-21, 38, 1.4, 'west plaza palm'],
  [20, 44, 1.4, 'east plaza bougainvillea'], [-20, 44, 1.4, 'west plaza bougainvillea'],
  [13.5, 34, 1.4, 'east plaza palm inner'], [-13.5, 34, 1.4, 'west plaza palm inner'],
  [21, 12, 1.4, 'east side palm'], [23, -6, 1.4, 'east side palm south'],
  [16.5, 2, 1.4, 'east side bougainvillea'], [-23, 8, 1.4, 'west side palm'],
  // Cycle 546 lane obstacles.
  [37.2, 19, 1.4, 'east apron tree'], [37.2, 6, 1.4, 'east apron tree 2'],
  [37.2, -7, 1.4, 'east apron tree 3'], [-37.2, 19, 1.4, 'west apron tree'],
  [-37.2, 6, 1.4, 'west apron tree 2'], [-37.2, -7, 1.4, 'west apron tree 3'],
  [37.4, 16, 1.2, 'east apron planter'], [-37.4, 16, 1.2, 'west apron planter'],
  [20, 44, 1.4, 'east south bougainvillea 546'], [-20, 44, 1.4, 'west south bougainvillea 546'],
];
for (const r of routes.slice(-12)) {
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
    // Cycle 538: central shop rows and west market stall boxes.
    assert.ok(!(x >= 6.4 && x <= 12.8 && z >= -11.3 && z <= 21.3), 'lane clears central east shops');
    assert.ok(!(x >= -25 && x <= -20.1 && z >= -12.6 && z <= 16.6), 'lane clears market stalls');
    assert.ok(z >= -35.6 || Math.abs(x) <= 4.9, 'lane stays off the sea');
    // Cycle 546: apron lanes stay west/east of the pottery/Heiwa
    // lanes; far south wings clear the flank buildings (|x| <= 21.5).
    if (z < 30 && Math.abs(Math.abs(x) - 33.8) < 0.1) assert.ok(z >= -10.01 && z <= 19.01, 'apron lane in painted apron');
    if (z > 43) assert.ok(Math.abs(x) >= 25.99 && Math.abs(x) <= 35.01, 'far south wing clear of flank buildings');
    assert.ok(x >= -56 && x <= 56 && z >= -46 && z <= 50, 'lane inside play bounds');
  }
}
console.log('test-okinawa-edge-peds: PASS (43 peds, plazas + back alleys + aprons/inner beach/far south wings covered)');
