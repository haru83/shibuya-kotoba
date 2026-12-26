#!/usr/bin/env node
// Cycle 414 (G2/G3): Osaka Okinawa-airport counter + Asakusa Sensoji
// hall approach strollers. Landmark audit follow-up to cycle 413:
// Osaka airport counter was 11.4m and Sensoji hall front 10.8m from
// the nearest pedestrian route; both approaches had no peds at all.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const routesOf = (file) => [...readFileSync(join(root, 'game', 'js', file), 'utf8')
  .matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (routes, x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

const osaka = routesOf('osaka-system.js');
assert.equal(osaka.length, 42, '42 osaka pedestrians incl. cycle 545 edge lanes 6');
const osakaReport = {};
for (const [name, [x, z]] of Object.entries({
  airportCounter: [-8.6, 43.2], airportPad: [-8.6, 41.95], stationFront: [0, 47.6],
})) {
  const d = nearest(osaka, x, z);
  osakaReport[name] = +d.toFixed(1);
  assert.ok(d <= 6, `osaka ${name} ped coverage ${d.toFixed(1)}m <= 6m`);
}
assert.ok(nearest(osaka, -8.6, 43.2) <= 4, 'airport counter within 4m of a route');
// New lanes clear the counter collider (r=1.15) and station box (z>=47.6).
for (const r of osaka.slice(14, 17)) { // airport lanes, before district/edge lanes
  for (let t = 0; t <= 1.001; t += 0.05) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    assert.ok(Math.hypot(x + 8.6, z - 43.2) >= 1.6, 'airport counter collider clear');
    assert.ok(z <= 45, 'airport lane clear of station box z>=47.6');
  }
}

const asakusa = routesOf('asakusa-system.js');
assert.equal(asakusa.length, 47, '47 asakusa pedestrians incl. cycle 542+550 edge lanes 12');
const asakusaReport = {};
for (const [name, [x, z]] of Object.entries({
  hallFront: [0, -45.2], jokoro: [0, -34], hozomon: [0, -27],
})) {
  const d = nearest(asakusa, x, z);
  asakusaReport[name] = +d.toFixed(1);
  assert.ok(d <= 4, `asakusa ${name} ped coverage ${d.toFixed(1)}m <= 4m`);
}
// New lanes clear the jokoro collider (0,-34,r=1.75) and hall box
// (z<=-45.2), and stay inside the open centre past Hozomon.
for (const r of asakusa.slice(-32, -30)) { // sensoji lanes, before cycle 527/533/536/542/550 edge lanes
  for (let t = 0; t <= 1.001; t += 0.05) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    assert.ok(Math.hypot(x, z + 34) >= 2.2, 'jokoro collider clear');
    assert.ok(z >= -44 && z <= -30, 'sensoji lane between hozomon and hall');
    assert.ok(Math.abs(x) <= 3.5, 'sensoji lane in open centre');
  }
}
console.log(`test-osaka-asakusa-approach-peds PASS (osaka m: ${JSON.stringify(osakaReport)}, asakusa m: ${JSON.stringify(asakusaReport)})`);
