#!/usr/bin/env node
// Cycle 415 (G2/G3): Sapporo entry / TV-tower / ice-dungeon approach
// strollers. Sapporo had the fewest pedestrians (15 vs 17-21 elsewhere);
// entry spawn (0,40) was 7m, TV tower (0,-34) 6.2m and the ice dungeon
// entrance (12.2,-26.8) 5.1m from the nearest pedestrian route.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const routes = [...readFileSync(join(root, 'game', 'js', 'sapporo-system.js'), 'utf8')
  .matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

assert.equal(routes.length, 43, '37 sapporo pedestrians incl. approach 4 + Tanukikoji 6 + edge 12');
const report = {};
for (const [name, [x, z]] of Object.entries({
  entrySpawn: [0, 40], airportGate: [0, 47.6], tvTower: [0, -34],
  iceDungeon: [12.2, -26.8], odoriArch: [0, 25],
})) {
  const d = nearest(x, z);
  report[name] = +d.toFixed(1);
  assert.ok(d <= 4, `sapporo ${name} ped coverage ${d.toFixed(1)}m <= 4m`);
}
// New lanes clear the airport gate box (z>=47.6), the snow-block edging
// rows (z=34.8/-32.8, |x|>=7.2) and stay off the dungeon portal pad.
for (const r of routes.slice(15, 19)) { // cycle 490: approach lanes precede Tanukikoji routes
  for (let t = 0; t <= 1.001; t += 0.05) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    assert.ok(z <= 46, 'approach lane clear of airport gate box z>=47.6');
    assert.ok(Math.hypot(x - 12.2, z + 26.8) >= 2.2, 'dungeon portal pad clear');
    assert.ok(!(Math.abs(Math.abs(z) - 33.8) < 1.2 && Math.abs(x) >= 7.2),
      'snow-block edging rows clear');
  }
}
console.log(`test-sapporo-approach-peds PASS (sapporo m: ${JSON.stringify(report)})`);
