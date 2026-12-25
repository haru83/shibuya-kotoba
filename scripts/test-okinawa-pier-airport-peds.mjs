#!/usr/bin/env node
// Cycle 413 (G2/G3): Okinawa pier + airport strollers. Landmark audit
// across all six villages: Okinawa's glass-boat/pier tip (15.3m) and
// Sapporo airport counter (12.8m) had the farthest nearest ped route;
// the walkable pier deck (x -4.8..4.8, z -34..-46) had no peds at all.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const routes = [...readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8')
  .matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

assert.equal(routes.length, 43, '43 okinawa pedestrians incl. Heiwa 6 + edge 18 (cycles 531/538/546)');
const landmarks = {
  pierTip: [0, -44], pierMid: [0, -40], airportCounter: [0, 45.8],
  airportExitOsaka: [-4.2, 46], airportExitShibuya: [4.2, 46], entrySpawn: [0, 40],
};
const report = {};
for (const [name, [x, z]] of Object.entries(landmarks)) {
  const d = nearest(x, z);
  report[name] = +d.toFixed(1);
  assert.ok(d <= 4, `${name} ped coverage ${d.toFixed(1)}m <= 4m`);
}
// Whole pier centreline and airport approach stay within 4m of a route.
for (let z = -34; z >= -44; z -= 2) {
  assert.ok(nearest(0, z) <= 4, `pier z=${z} ped coverage <= 4m`);
}
for (let z = 34; z <= 44; z += 2) {
  assert.ok(nearest(0, z) <= 4, `airport approach z=${z} ped coverage <= 4m`);
}
// New lanes stay on the pier deck (rails x=+-4.55, sea colliders beyond
// x=+-4.9) and clear of the airport portals at (+-4.2, 46).
const added = routes.slice(-28, -24); // cycles 460/531/538/546: Heiwa + edge routes appended after pier/airport
for (const r of added.slice(0, 2)) {
  assert.ok(Math.abs(r.ax) <= 3 && Math.abs(r.bx) <= 3, 'pier lane inside deck');
  assert.ok(Math.min(r.az, r.bz) >= -44 && Math.max(r.az, r.bz) <= -34, 'pier lane on deck span');
}
for (const r of added.slice(2)) {
  for (let t = 0; t <= 1.001; t += 0.05) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    assert.ok(Math.hypot(x + 4.2, z - 46) >= 2, 'osaka portal clear');
    assert.ok(Math.hypot(x - 4.2, z - 46) >= 2, 'shibuya portal clear');
    assert.ok(z <= 44, 'airport lane stops before counter row');
  }
}
console.log(`test-okinawa-pier-airport-peds PASS (landmark ped distance m: ${JSON.stringify(report)}, okinawa peds ${routes.length})`);
