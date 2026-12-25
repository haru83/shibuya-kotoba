#!/usr/bin/env node
// Cycle 451 (G3 + Polyfork expansion): after the kaido (cycle 450),
// the Sumida riverbank was the sparsest Polyfork road — 5 mounts
// over a 112m promenade with both gate plazas and the mid-east
// waterside bare. Six extra mounts reuse the same credited GLBs
// (cherry tree / stone lantern / park bench, no new bytes).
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
const defs = table.road_asakusa;
assert.equal(defs.length, 3, '3 unique Polyfork GLBs (unchanged set)');

const NEW = [[-11, -44], [-11, 40], [-10, -20], [11.8, -30], [11.4, 2], [-9.5, 21]];
const FIXED = [
  [-10.5, -30], [10.5, 34], [9.5, -12], [-10, 8], [-9.5, -2], // existing Polyfork mounts
  [-6.5, -18], [7.5, 14], [5.5, -32], [-7.5, 26], [8.5, -6], [-8.5, 36], // NPC/monster/rest/story
  [-7.8, 0], // signpost
  [0, -50.5], [0, 50.5], [0, -53.5], [0, 53.5], // portals + gate arches
  [11.4, -38], [11.4, -22], [11.4, 18], [11.4, 38] // instanced waterside benches
];
for (const lz of [-49, -42, -28, -14, 0, 14, 28, 42, 49]) {
  FIXED.push([-9.2, lz], [8.2, lz]); // vermilion lanterns
}
for (let z = -46; z <= 46; z += 9.2) {
  FIXED.push([-13.5, z]); // west sakura row
  if (Math.abs(z) > 10) FIXED.push([11.6, z]); // riverside willows
}
FIXED.push([-13.5, -50], [-13.5, 50], [11.6, -50], [11.6, 50]); // plaza corner trees

function segDist(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
const PED_ROUTES = [
  [[-2, 47], [-2, 12]], [[-2, 12], [-2, -12]], [[-2, -12], [-2, -47]],
  [[2, -47], [2, -12]], [[2, -12], [2, 12]], [[2, 12], [2, 47]],
  [[-6.5, -44], [-5.2, -26]], [[-5.2, -26], [-4.9, -18]], [[-4.9, -18], [-6.5, -4]],
  [[-6.5, -4], [-6.5, 16]], [[-6.5, 16], [-5.8, 34]], [[-5.8, 34], [-4.5, 46]],
  [[-4.5, 46], [-6.2, 30]], [[-6.2, 30], [-6.5, 8]], [[-6.5, 8], [-5.0, -10]],
  [[-5.0, -10], [-4.9, -18]], [[-4.9, -18], [-6.2, -34]], [[-6.2, -34], [-6.5, -44]],
  [[9.6, -44], [9.6, 44]], [[10.0, 44], [10.0, -44]]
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
    assert.ok(m.x >= -16 && m.x <= 13.5 && m.z >= -56 && m.z <= 56,
      `mount in bounds: ${def.file} ${m.x},${m.z}`);
    const isNew = NEW.some(([nx, nz]) => nx === m.x && nz === m.z);
    if (!isNew) continue;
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
assert.equal(mounts, 11, '11 mounts (5 original + 6 cycle 451)');
assert.equal(draws, 11, '11 expected primitive draws (riverbank 52 -> 58 of 140)');
assert.equal(bytes, 72332 + 61864 + 77964, 'unique GLB bytes unchanged');
assert.ok(bytes <= 250000, 'within 250KB per-zone guardrail');
assert.ok(credits.includes('Cycle 451 Sumida riverbank placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkProps(group, zoneId)'), 'mount wiring present');

console.log('test-riverbank-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
