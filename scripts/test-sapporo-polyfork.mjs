#!/usr/bin/env node
// Cycle 448 (G3 + Polyfork expansion): Sapporo was the last village in
// the Polyfork expansion queue (9 mounts, 4 unique GLBs; 113/150 draws).
// Seven mounts of already-credited GLBs (park bench x2, cafe table x2,
// vending machine, street lamp x2) dress the Nijo lane edges, crab
// plaza, Moiwa deck approach and both connectors.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/sapporo-system.js'), 'utf8');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const tableMatch = src.match(/const POLYFORK_VILLAGE_PROPS = Object\.freeze\((\[[\s\S]*?\])\);/);
assert.ok(tableMatch, 'POLYFORK_VILLAGE_PROPS table present');
// eslint-disable-next-line no-eval
const defs = eval(tableMatch[1]);
assert.equal(defs.length, 7, '7 unique Polyfork GLBs reused');

const NEW = [[36.4, -24], [45.9, 16], [40.5, 34.5], [48.5, -34.6],
  [24, 30], [24, -21], [36.4, 21.5],
  [-38.2, 33.5], [-36.4, -24], [-45.9, 16], [-36.4, 21.5]]; // cycle 490 west
const FIXED = [
  [45.8, 19], [45.8, -2], [36.2, 16], [36.2, -6], [45.8, -27], [36.2, 33], // stalls
  [44.4, 28], [37.6, 10], [44.4, 0], [37.6, -16], [44.4, -19],
  [41, 38.8], [38.6, -33.4], [27, 27.8], [27, -18.8], // procedural benches
  [24, 27.6], [24, -18.6], [54, 37.8], [54, 32.2], // procedural lamps
  [46.3, 30.6], [45.9, 12], [38.5, 36], [43.5, -32.5],
  [44.9, 8.5], [37.6, -10] // existing Polyfork mounts (east)
];
for (let i = 0; i < 6; i++) { FIXED.push([44.6, 31 - i * 11], [37.4, 27 - i * 11]); } // planters
for (let i = 0; i < 4; i++) FIXED.push([24.5, 24 - i * 13]);
for (let i = 0; i < 5; i++) { FIXED.push([44.8, 26 - i * 13], [37.2, 19 - i * 13]); } // trees
FIXED.push([39, 37], [54, -33], [38, -33], [20, 27]);
for (let i = 0; i < 6; i++) { FIXED.push([43.8, 34 - i * 12], [38.2, 28 - i * 12]); } // lamps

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
    assert.ok(m.x >= -56 && m.x <= 56, `mount inside playable x: ${def.file} ${m.x},${m.z}`);
    assert.ok(m.z >= -46 && m.z <= 50, `mount inside playable z: ${def.file} ${m.x},${m.z}`);
    if (m.x > 30) eastMounts++;
    if (NEW.some(([nx, nz]) => nx === m.x && nz === m.z)) {
      if (m.x > 30) {
        for (const [laneX, zMin, zMax] of [[38.6, -27, 35], [41.2, -18, 22], [43.6, -26, 36]]) {
          if (m.z >= zMin && m.z <= zMax) {
            assert.ok(Math.abs(m.x - laneX) > 1.5,
              `new mount clear of lane route: ${def.file} ${m.x},${m.z}`);
          }
        }
      }
      if (m.x >= 18 && m.x <= 42) {
        assert.ok(Math.abs(m.z - 25.8) > 1.5, `mount clear of south connector: ${m.x},${m.z}`);
        assert.ok(Math.abs(m.z + 15.4) > 1.5, `mount clear of north connector: ${m.x},${m.z}`);
      }
      if (m.x >= 39.5 && m.x <= 50) {
        assert.ok(Math.abs(m.z + 32.5) > 1.5, `mount clear of deck route: ${m.x},${m.z}`);
      }
      // Outside crab sculpture and Moiwa deck boxes.
      assert.ok(!(m.x >= 47 && m.x <= 53 && m.z >= 32.5 && m.z <= 37.5),
        `mount outside crab sculpture: ${m.x},${m.z}`);
      assert.ok(!(m.x >= 46.8 && m.x <= 52.6 && m.z >= -34.2 && m.z <= -28.8),
        `mount outside Moiwa deck: ${m.x},${m.z}`);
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
assert.equal(mounts, 20, '20 mounts (9 original + 7 cycle 448 + 4 cycle 490)');
assert.equal(eastMounts, 11, '11 mounts in Nijo east district');
assert.equal(draws, 48, '48 expected primitive draws (cycle 490 west mounts +5)');
assert.equal(bytes, 96612 + 81448 + 87820 + 147156 + 77964 + 63772 + 49772, 'unique GLB bytes');
assert.ok(credits.includes('Cycle 448 Sapporo Nijo placement'), 'placement recorded in credits');
assert.ok(credits.includes('Cycle 490 Sapporo Tanukikoji placement'), 'west placement recorded in credits');
assert.ok(src.includes('buildPolyforkVillageProps(group)'), 'mount wiring present');

console.log('test-sapporo-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
