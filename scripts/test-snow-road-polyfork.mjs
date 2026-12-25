#!/usr/bin/env node
// Cycle 452 (G3 + Polyfork expansion): after the riverbank (cycle
// 451), the Sapporo snow road was the last sparse Polyfork road —
// 7 mounts over a 112m trail with both gate plazas and the mid
// verges bare. Six extra mounts reuse the same credited GLBs
// (snowman / pine tree / street lamp, no new bytes).
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/roads-system.js'), 'utf8');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const tableMatch = src.match(/const POLYFORK_PROPS = Object\.freeze\((\{[\s\S]*?\})\);\n\n  let polyforkStats/);
assert.ok(tableMatch, 'POLYFORK_PROPS table present');
// eslint-disable-next-line no-eval
const table = eval('(' + tableMatch[1] + ')');
const defs = table.road_sapporo_snow;
assert.equal(defs.length, 3, '3 unique Polyfork GLBs (unchanged set)');

const NEW = [[-13.5, -46], [13.5, 46], [13.5, -18], [-13.5, 18], [9.2, -14], [9.2, 34]];
const FIXED = [
  [-9.5, -26], [9.5, 26], [-11.5, -8], [11.5, 2], [-10.5, 40], [9.5, -38], [-9.5, 12], // existing mounts
  [-7, -16], [7.5, 16], [6, -30], [-8, 28], [9, -4], [-9, 38], // NPC/monster/rest/story
  [-7.2, 8.5], // signpost
  [0, -50.5], [0, 50.5], [0, -53.5], [0, 53.5] // portals + gate arches
];
for (let z = -44; z <= 44; z += 11) {
  if (Math.abs(z) < 8) continue;
  FIXED.push([-12.5, z], [12.5, z]); // instanced trail pines
}
FIXED.push([-15, -50], [15, -50], [-15, 50], [15, 50]); // gate-end pines
for (const lz of [-48, -40, -24, -12, 12, 24, 40, 48]) {
  FIXED.push([-7.2, lz], [7.2, lz]); // snow lanterns
}

function segDist(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
const PED_ROUTES = [
  [[-2.2, -47], [-2.2, 47]], [[2.2, 47], [2.2, -47]],
  [[-10.5, -44], [-10.5, -10]], [[10.5, -10], [10.5, -44]],
  [[-10.5, 8], [-10.5, 44]], [[10.5, 44], [10.5, 8]]
];

let bytes = 0, draws = 0, mounts = 0;
for (const def of defs) {
  assert.ok(def.file.startsWith('pf_') && !def.file.endsWith('.mjs'), `GLB only: ${def.file}`);
  assert.ok(existsSync(join(root, 'game/assets/models', def.file + '.glb')), `GLB on disk: ${def.file}`);
  assert.ok(def.tris <= 1800, `triangle guardrail: ${def.file}`);
  bytes += def.bytes;
  for (const m of def.mounts) {
    draws += def.prims;
    mounts++;
    assert.ok(m.x >= -16 && m.x <= 16 && m.z >= -56 && m.z <= 56,
      `mount in bounds: ${def.file} ${m.x},${m.z}`);
    const isNew = NEW.some(([nx, nz]) => nx === m.x && nz === m.z);
    if (!isNew) continue;
    // Frozen-creek banks are blocked for |x|>5.2, z -5.8..3.8.
    assert.ok(!(Math.abs(m.x) > 5.2 && m.z > -5.8 && m.z < 3.8),
      `new mount off creek banks: ${def.file} ${m.x},${m.z}`);
    for (const [a, b] of PED_ROUTES) {
      assert.ok(segDist(m.x, m.z, a, b) > 1.2,
        `new mount clear of ped routes: ${def.file} ${m.x},${m.z}`);
    }
    for (const [fx, fz] of FIXED) {
      assert.ok(Math.hypot(m.x - fx, m.z - fz) > 1.5,
        `new mount clear of fixed dressing (${fx},${fz}): ${def.file} ${m.x},${m.z}`);
    }
  }
}
assert.equal(mounts, 13, '13 mounts (7 original + 6 cycle 452)');
assert.equal(draws, 17, '17 expected primitive draws (snow road 52 -> 60 of 140)');
assert.equal(bytes, 87820 + 9668 + 49772, 'unique GLB bytes unchanged');
assert.ok(bytes <= 250000, 'within 250KB per-zone guardrail');
assert.ok(credits.includes('Cycle 452 Sapporo snow road placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkProps(group, zoneId)'), 'mount wiring present');

console.log('test-snow-road-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
