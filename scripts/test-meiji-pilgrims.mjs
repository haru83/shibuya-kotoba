#!/usr/bin/env node
// Cycle 412 (G2/G3): Meiji Jingu pilgrim pedestrians. After cycle 411
// fixed Kyoto, Harajuku's shrine sando/courtyard was the emptiest
// walked path: nearest ped route 13.0m from the haiden, 12.1m from
// omikuji, 10.0m from the Meiji dungeon entrance. Four pilgrims now
// walk the sando lanes, courtyard east side and dungeon approach.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const routes = [...readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8')
  .matchAll(/\{\s*ax:\s*(-?[\d.]+),\s*az:\s*(-?[\d.]+),\s*bx:\s*(-?[\d.]+),\s*bz:\s*(-?[\d.]+),/g)]
  .map((m) => ({ ax: +m[1], az: +m[2], bx: +m[3], bz: +m[4] }));
const distSeg = (x, z, r) => {
  const dx = r.bx - r.ax, dz = r.bz - r.az, L = dx * dx + dz * dz;
  let t = L ? ((x - r.ax) * dx + (z - r.az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (r.ax + dx * t), z - (r.az + dz * t));
};
const nearest = (x, z) => Math.min(...routes.map((r) => distSeg(x, z, r)));

assert.equal(routes.length, 39, '39 harajuku pedestrians incl. Meiji pilgrims 4 + edge lanes 12');
const landmarks = {
  dungeon: [-12, -22], torii: [-6, -30], temizuya: [-14.5, -38.5],
  ema: [3.5, -43.5], omikuji: [4.5, -49.5], haiden: [-6, -52],
};
const report = {};
for (const [name, [x, z]] of Object.entries(landmarks)) {
  const d = nearest(x, z);
  report[name] = +d.toFixed(1);
  assert.ok(d <= 7, `${name} ped coverage ${d.toFixed(1)}m <= 7m`);
}
// Whole sando centreline stays within 6m of a ped route.
for (let z = -28; z >= -52; z -= 4) {
  const d = nearest(-6, z);
  assert.ok(d <= 6, `sando z=${z} ped coverage ${d.toFixed(1)}m <= 6m`);
}
// Pilgrim lanes clear the barrel boxes, haiden box and ema/omikuji.
const pilgrims = routes.slice(17, 21); // cycle 412 lanes; 528 edge lanes follow
for (const r of pilgrims) {
  for (let t = 0; t <= 1.001; t += 0.05) {
    const x = r.ax + (r.bx - r.ax) * t, z = r.az + (r.bz - r.az) * t;
    assert.ok(!(x >= 0.4 && x <= 2.8 && z >= -37.5 && z <= -32.1), 'east barrel box clear');
    assert.ok(!(x >= -14.1 && x <= -11.7 && z >= -35.8 && z <= -31.4), 'west barrel box clear');
    assert.ok(z >= -52, 'haiden box clear');
    assert.ok(Math.hypot(x - 3.5, z + 43.5) >= 1.8, 'ema collider clear');
    assert.ok(Math.hypot(x - 4.5, z + 49.5) >= 1.8, 'omikuji collider clear');
  }
}
console.log(`test-meiji-pilgrims PASS (landmark ped distance m: ${JSON.stringify(report)}, harajuku peds ${routes.length})`);
