#!/usr/bin/env node
// Cycle 450 (G3 + Polyfork expansion): after the port road (cycle
// 449), the old kaido was the sparsest Polyfork road — 4 mounts over
// the largest road bounds (110x112m) with four branch verges bare.
// Six extra mounts reuse credited GLBs (second torii, west-branch
// signpost, four pine trees from the snow road — the only new file
// that fits the 250KB per-zone guardrail).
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
const defs = table.road_kaido;
assert.equal(defs.length, 4, '4 unique Polyfork GLBs (3 original + pine tree)');

const NEW = [[10.5, -44], [-30, -8], [16, 36], [-16, -36], [28, -28], [-30, 16]];
const FIXED = [
  [-10.5, -34], [11.5, -6], [-12.5, 24], [10, 30], // existing Polyfork mounts
  [-8, -14], [8, 20], [-12, 30], [9, -26], [-9, 2], [14, 12], // NPC/monster/rest/story
  [-7.2, 5], // crossroads signpost
  [0, -50.5], [-49.5, 0], [-43.5, 34], [43.5, -18], [0, 50.5], // portals
  [-6.5, 36], [6.5, 36], [-6.5, -20], [6.5, -20], [-6.5, -38], [6.5, -38] // lanterns
];
for (const [cx, cz] of [
  [-10, 42], [10, 42], [-10, 28], [10, 28], [-10, 14], [14, 14],
  [-10, -14], [10, -14], [-10, -28], [10, -28], [-10, -42], [10, -42],
  [-22, -10], [-36, -10], [-48, -10], [-22, 10], [-36, 10], [-48, 10],
  [-22, 42], [-34, 44], [-48, 22], [-56, 20], [-56, -24], [20, -24], [20, 30],
  [24, -25], [36, -26], [46, -27], [30, -7], [42, -8],
  [-28, 22], [-40, 25], [-30, 42], [-44, 43]
]) FIXED.push([cx, cz]); // cedars

// Distance from point to segment, for road/ped-route clearance.
function segDist(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
const ROADS = [
  [[0, 56], [0, -56]], [[0, 0], [-54, 0]],
  [[0, 22], [-18, 28]], [[-18, 28], [-46, 34]],
  [[0, -14], [22, -16]], [[22, -16], [48, -18]]
];
const PED_ROUTES = [
  [[4.5, 44], [4.5, 6]], [[-4.5, -6], [-4.5, -44]],
  [[-8, 4.2], [-46, 4.2]],
  [[-2, 25.5], [-18, 31.5]], [[-18, 31.5], [-42, 37.5]],
  [[2, -10.5], [22, -12.5]], [[22, -12.5], [44, -14.5]],
  [[44, -21.5], [22, -19.5]], [[22, -19.5], [2, -17.5]]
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
    const isNew = NEW.some(([nx, nz]) => nx === m.x && nz === m.z);
    if (!isNew) continue;
    for (const [a, b] of ROADS) {
      assert.ok(segDist(m.x, m.z, a, b) > 6,
        `new mount clear of road surface: ${def.file} ${m.x},${m.z}`);
    }
    for (const [a, b] of PED_ROUTES) {
      assert.ok(segDist(m.x, m.z, a, b) > 3,
        `new mount clear of ped routes: ${def.file} ${m.x},${m.z}`);
    }
    for (const [fx, fz] of FIXED) {
      assert.ok(Math.hypot(m.x - fx, m.z - fz) > 1.5,
        `new mount clear of fixed dressing (${fx},${fz}): ${def.file} ${m.x},${m.z}`);
    }
  }
}
assert.equal(mounts, 10, '10 mounts (4 original + 6 cycle 450)');
assert.equal(draws, 26, '26 expected primitive draws (kaido 75 -> 83 of 140)');
assert.equal(bytes, 51796 + 97116 + 48908 + 9668, 'unique GLB bytes');
assert.ok(bytes <= 250000, 'within 250KB per-zone guardrail');
assert.ok(credits.includes('Cycle 450 old kaido placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkProps(group, zoneId)'), 'mount wiring present');

console.log('test-kaido-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
