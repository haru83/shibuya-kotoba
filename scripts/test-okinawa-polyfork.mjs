#!/usr/bin/env node
// Cycle 447 (G3 + Polyfork expansion): Okinawa was the emptier of
// Okinawa/Sapporo (7 mounts, 2 unique GLBs vs 9 mounts / 4 GLBs;
// 116/150 draws). Seven mounts of already-credited GLBs (park bench x2,
// cafe table x2, vending machine, street lamp x2) dress the Tsuboya
// lane edges, kiln plaza, beach promenade and both connectors.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/okinawa-system.js'), 'utf8');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const tableMatch = src.match(/const POLYFORK_VILLAGE_PROPS = Object\.freeze\((\[[\s\S]*?\])\);/);
assert.ok(tableMatch, 'POLYFORK_VILLAGE_PROPS table present');
// eslint-disable-next-line no-eval
const defs = eval(tableMatch[1]);
assert.equal(defs.length, 6, '6 unique Polyfork GLBs reused');

// Cycle 447 new mounts, checked against stroller lanes / routes /
// fixed dressing (stalls, procedural benches, planters, trees, kiln,
// giant shisa, west shop row).
const NEW = [[36.4, -24], [45.9, 16], [40.5, 34.5], [48.5, -34.6],
  [24, 28.6], [24, -19.2], [36.4, 21.5]];
const FIXED = [
  [45.8, 19], [45.8, -2], [36.2, 16], [36.2, -6], [45.8, -27], [36.2, 33], // stalls
  [44.4, 28], [37.6, 10], [44.4, 0], [37.6, -16], [44.4, -19],
  [41, 38.8], [38.6, -33.4], [27, 27.8], [27, -18.8], // procedural benches
  [44.2, -30.8], // giant shisa
  [38.5, 36], [46.3, 30.6], [54, -31] // existing Polyfork mounts (east)
];
for (let i = 0; i < 6; i++) { FIXED.push([44.6, 31 - i * 11], [37.4, 27 - i * 11]); } // planters
for (let i = 0; i < 4; i++) FIXED.push([24.5, 24 - i * 13]);
for (let i = 0; i < 5; i++) { FIXED.push([44.8, 26 - i * 13], [37.2, 19 - i * 13]); } // trees
FIXED.push([39, 37], [52, -33], [38, -33], [20, 27]);

let bytes = 0, draws = 0, mounts = 0, eastMounts = 0;
for (const def of defs) {
  assert.ok(def.file.startsWith('pf_') && !def.file.endsWith('.mjs'), `GLB only: ${def.file}`);
  const glb = join(root, 'game/assets/models', def.file + '.glb');
  assert.ok(existsSync(glb), `GLB on disk: ${def.file}`);
  assert.equal(statSync(glb).size, def.bytes, `byte size matches table: ${def.file}`);
  assert.ok(credits.includes(def.src), `CC BY credit retained: ${def.src}`);
  assert.ok(def.r > 0 && def.r <= 1.2, `collider radius sane: ${def.file}`);
  bytes += def.bytes;
  draws += def.prims * def.mounts.length;
  mounts += def.mounts.length;
  for (const m of def.mounts) {
    assert.ok(m.x >= -26 && m.x <= 56, `mount inside playable x: ${def.file} ${m.x},${m.z}`);
    assert.ok(m.z >= -46 && m.z <= 50, `mount inside playable z: ${def.file} ${m.x},${m.z}`);
    if (m.x > 30) eastMounts++;
    if (NEW.some(([nx, nz]) => nx === m.x && nz === m.z)) {
      // Clear of Tsuboya stroller lanes inside the lane z-range.
      if (m.x > 30) {
        // [laneX, zMin, zMax] per stroller route segment.
        for (const [laneX, zMin, zMax] of [[38.6, -27, 35], [41.2, -18, 22], [43.6, -26, 36]]) {
          if (m.z >= zMin && m.z <= zMax) {
            assert.ok(Math.abs(m.x - laneX) > 1.5,
              `new mount clear of lane route: ${def.file} ${m.x},${m.z}`);
          }
        }
      }
      // Clear of connector + promenade stroller routes.
      if (m.x >= 18 && m.x <= 42) {
        assert.ok(Math.abs(m.z - 25.8) > 1.5, `mount clear of south connector: ${m.x},${m.z}`);
        assert.ok(Math.abs(m.z + 15.4) > 1.5, `mount clear of north connector: ${m.x},${m.z}`);
      }
      if (m.x >= 39.5 && m.x <= 50) {
        assert.ok(Math.abs(m.z + 32.5) > 1.5, `mount clear of promenade route: ${m.x},${m.z}`);
      }
      // Outside kiln box and west shop row boxes.
      assert.ok(!(m.x >= 46.9 && m.x <= 53.1 && m.z >= 30.4 && m.z <= 39.4),
        `mount outside kiln: ${m.x},${m.z}`);
      for (const sz of [12, 2, -8]) {
        assert.ok(!(m.x >= 30.6 && m.x <= 37 && m.z >= sz - 4.3 && m.z <= sz + 4.3),
          `mount outside west shop row: ${m.x},${m.z}`);
      }
      for (const [fx, fz] of FIXED) {
        assert.ok(Math.hypot(m.x - fx, m.z - fz) > 1.5,
          `new mount clear of fixed dressing (${fx},${fz}): ${def.file} ${m.x},${m.z}`);
      }
    }
  }
}
assert.equal(mounts, 14, '14 mounts (7 original + 7 cycle 447)');
assert.equal(eastMounts, 8, '8 mounts in Tsuboya east district');
assert.equal(draws, 34, '34 expected primitive draws (Okinawa 116 -> 126 of 150)');
assert.equal(bytes, 75992 + 96612 + 77964 + 63772 + 81448 + 49772, 'unique GLB bytes');
assert.ok(credits.includes('Cycle 447 Okinawa Tsuboya placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkVillageProps(group)'), 'mount wiring present');

console.log('test-okinawa-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
