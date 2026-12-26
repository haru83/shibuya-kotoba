#!/usr/bin/env node
// Cycle 528 (G2/G3): Harajuku edge pedestrians. Harajuku had the
// fewest village pedestrians (21 vs 23-25 elsewhere): the Omotesando
// east sidewalk was 9.1m from the nearest route along its whole
// length, the south station promenade west/mid-east 10.3-15.8m, the
// shrine courtyard west 8.2m and the Omotesando north end 7.0m.
// Cycle 534: fewest again at 27 vs 29-31 elsewhere; courtyard east
// 5.1m / west 5.4m, promenade north-west 6.0m / south-west 5.0m and
// Cat Street connector far edges 2.7m, so six lanes bring it to 33.
// Cycle 540: fewest again at 33 vs 35-37 elsewhere; west back alley
// 10.2-12.8m, NW forest edge 8.5m, Cat Street SE edge and Omotesando
// north apron 6.9m, shrine SW forest edge 5.4m, so six lanes to 39.
// Cycle 549: fewest again at 39 vs 41-43 elsewhere; west forest far
// edge 8-9m, Takeshita NE corner 8.1m, courtyard NE corner 5m, south
// promenade south-edge gap 5-6m, Cat Street east back alley 8.7m, so
// six lanes to 45.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
const routes = [...src.matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
assert.equal(routes.length, 45, '45 harajuku pedestrians incl. cycle 534+540+549 edge lanes 18');

const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

// Previously empty edges now have a walker within a few metres.
for (const [name, x, z, max] of [
  ['omotesando east sidewalk north', 25.5, -20, 4],
  ['omotesando east sidewalk mid', 25.5, 0, 4],
  ['omotesando east sidewalk south', 25.5, 20, 4],
  ['south promenade west', -16, 36, 4],
  ['south promenade far west', -20, 32, 6],
  ['south promenade mid-east', 14, 36, 4],
  ['shrine courtyard west', -16, -45, 6],
  ['omotesando north end', 16, -25, 4],
  ['courtyard east edge', 6.6, -44, 4],
  ['courtyard west edge', -17.2, -42, 4],
  ['promenade north-west edge', -13, 30.5, 4],
  ['promenade south-west edge', -6, 41.5, 4],
  ['south connector south edge', 38, 41.2, 4],
  ['north connector east edge', 42, -33.2, 4],
  ['west back alley north', -15.8, -8, 4],
  ['west back alley south', -15.8, 16, 4],
  ['north-west forest edge', -20, -28, 4],
  ['shrine south-west forest edge', -22.6, -44, 4],
  ['cat street south-east edge', 52.5, 36, 4],
  ['omotesando north apron', 20, -34, 4],
  ['west forest far north', -24, -18, 4],
  ['west forest far mid', -24, 4, 4],
  ['takeshita north-east corner', 6, -25, 4],
  ['courtyard north-east corner', 7, -56, 4],
  ['south promenade south edge mid', 17, 41.8, 4],
  ['cat street east back alley', 53.5, -6, 4],
]) {
  const d = nearest(x, z);
  assert.ok(d <= max, `${name} ped coverage ${d.toFixed(1)}m <= ${max}m`);
}

// New lanes clear fixed colliders/props (sampled along each segment).
const obstacles = [
  // [x, z, minClearance, label]
  [24.4, -21, 1.4, 'east keyaki'], [24.4, -5, 1.4, 'east keyaki mid'],
  [24.4, 11, 1.4, 'east keyaki south'], [24.4, 27, 1.4, 'east keyaki far south'],
  [22.95, 3.2, 2.6, 'east bollard'],
  [-18.2, 34.5, 1.6, 'south accent keyaki west'],
  [-11.4, 38.5, 1.6, 'south accent keyaki'],
  [11.2, 38.5, 1.4, 'south accent keyaki mid'],
  [20.0, 39.5, 2.2, 'south accent keyaki east'],
  [15.6, -21, 0.9, 'west keyaki north'], [15.6, -28, 1.2, 'west keyaki end'],
  // Cycle 534 lane obstacles.
  [3.5, -43.5, 1.8, 'ema rack'], [4.5, -49.5, 1.9, 'omikuji stand'],
  [-15.6, -50.2, 1.6, 'guardian camphor'], [-17.4, -48.6, 1.5, 'guardian camphor west'],
  [-19, -45, 1.6, 'west forest tree'], [-17, -33, 1.6, 'west forest tree north'],
  [-20, 32, 1.5, 'promenade forest tree'], [-15, 38, 1.5, 'promenade south tree'],
  [-11.4, 38.5, 1.6, 'south accent keyaki west-mid'],
  [42, 37.5, 1.4, 'cat street bench'],
  // Cycle 540 lane obstacles.
  [-20, -21, 1.6, 'west forest tree north'], [-22, -9, 1.6, 'west forest tree mid'],
  [-22, 5, 1.6, 'west forest tree south'], [-22, 19, 1.6, 'west forest tree far south'],
  [-21, -28, 1.4, 'nw forest tree'], [-18, -32, 1.0, 'nw shrub'],
  [-24, -40, 1.2, 'sw forest tree'], [-24, -47, 1.2, 'sw forest tree south'],
  [18, -33, 1.6, 'omotesando north tree'], [24, -33, 1.6, 'omotesando north tree east'],
  // Cycle 549 lane obstacles.
  [-25, -22, 1.6, 'west forest tree'], [-26, -14, 1.6, 'west forest tree north-mid'],
  [-20, -21, 1.6, 'west forest tree inner'], [-26, -2, 1.6, 'west forest tree mid'],
  [-22, 5, 1.6, 'west forest tree inner-mid'], [-26, 12, 1.6, 'west forest tree south'],
  [6.5, -19.5, 1.2, 'takeshita planter'], [8, -54, 1.0, 'courtyard shrub'],
  [20, 39.5, 1.8, 'promenade keyaki east'], [19, 38, 1.2, 'promenade planter'],
  [22, 37, 1.2, 'promenade shrub'],
];
for (const r of routes.slice(-6)) {
  for (let t = 0; t <= 1.001; t += 0.02) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    for (const [ox, oz, clear, label] of obstacles) {
      assert.ok(Math.hypot(x - ox, z - oz) >= clear,
        `lane (${r.ax},${r.az})->(${r.bx},${r.bz}) clears ${label}`);
    }
    // Flagship fronts at x 27.8 (canopy edge x 26.525 overhead).
    assert.ok(x <= 26.4 || z > 36 || x >= 38, 'lane clears flagship fronts');
    // West barrel box x -14.1..-11.7, z -35.8..-31.4; haiden z <= -52.4.
    assert.ok(!(x >= -14.1 && x <= -11.7 && z >= -35.8 && z <= -31.4),
      'lane clears west barrel box');
    // Cycle 534 boxes: Cat Street shop rows (west x 31.1..37.9,
    // east x 46.1..52.9) and flagship fronts.
    assert.ok(!(x >= 31.1 && x <= 37.9 && z >= -34.6 && z <= 34.6),
      'lane clears cat street west shops');
    assert.ok(!(x >= 46.1 && x <= 52.9 && z >= -39.6 && z <= 29.6),
      'lane clears cat street east shops');
    // Temizuya box x -16.4..-12.6, z -40.1..-36.9.
    assert.ok(!(x >= -16.6 && x <= -12.4 && z >= -40.3 && z <= -36.7),
      'lane clears temizuya box');
    // Haiden box x -14.8..2.8, z -61.2..-52.4 (cycle 549 north lane).
    assert.ok(!(x >= -14.8 && x <= 2.8 && z >= -61.2 && z <= -52.4),
      'lane clears haiden box');
    assert.ok(x >= -26 && x <= 54 && z >= -60 && z <= 42, 'lane inside play bounds');
  }
}
console.log('test-harajuku-edge-peds: PASS (45 peds, courtyard + promenade + connector + back alley + forest + takeshita + cat back alley edges covered)');
