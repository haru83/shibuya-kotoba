#!/usr/bin/env node
// Cycle 411 (G2/G3): Fushimi pilgrim pedestrians. Measured across all
// six villages, the Kyoto Senbon Torii approach was the emptiest
// walked path: nearest ped route 31m from the Fushimi dungeon
// entrance (0,-55), vs 2.5-10m in every other village. Three pilgrims
// now walk the approach/tunnel lanes inside the walkable corridor.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const routesOf = (v) => [...readFileSync(join(root, 'game', 'js', `${v}-system.js`), 'utf8')
  .matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (routes, x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

// Every village dungeon entrance now has a ped route within 12m.
const entrances = {
  harajuku: [-12, -22], asakusa: [24.5, 6], kyoto: [0, -55],
  osaka: [8.4, -18.8], okinawa: [11.2, -31.8], sapporo: [12.2, -26.8],
};
const report = {};
for (const [v, [ex, ez]] of Object.entries(entrances)) {
  const d = nearest(routesOf(v), ex, ez);
  report[v] = +d.toFixed(1);
  assert.ok(d <= 12, `${v} dungeon entrance ped coverage ${d.toFixed(1)}m <= 12m`);
}
assert.ok(report.kyoto <= 6, `kyoto entrance coverage ${report.kyoto}m (was 31m)`);

// The whole torii approach centreline stays within 6m of a ped route.
const ky = routesOf('kyoto');
for (let z = -26; z >= -54; z -= 4) {
  const d = nearest(ky, 0, z);
  assert.ok(d <= 6, `torii approach z=${z} ped coverage ${d.toFixed(1)}m <= 6m`);
}
// Tunnel pilgrims stay inside the walkable corridor x in [-2, 2]
// (box colliders flank it from z=-33.5) and clear of the entrance.
const tunnel = ky.filter((r) => r.az <= -36 && r.bz <= -36 && Math.abs(r.ax) <= 2 && Math.abs(r.bx) <= 2);
assert.equal(tunnel.length, 2, 'two tunnel pilgrim lanes');
for (const r of tunnel) {
  assert.ok(Math.abs(r.ax) <= 1.5 && Math.abs(r.bx) <= 1.5, 'tunnel lane inside corridor');
  assert.ok(Math.min(r.az, r.bz) >= -53, 'tunnel lane stops before dungeon entrance');
}
console.log(`test-fushimi-pilgrims PASS (entrance ped distance m: ${JSON.stringify(report)}, kyoto peds ${ky.length})`);
