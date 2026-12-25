#!/usr/bin/env node
// Cycle 446 (G3 + Polyfork expansion): Harajuku had 6 mounts and only
// 2 draws of headroom (148/150). Two 1-prim mounts of already-credited
// GLBs (park bench, cherry tree) dress the Cat Street lane edges.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const tableMatch = src.match(/const POLYFORK_VILLAGE_PROPS = Object\.freeze\((\[[\s\S]*?\])\);/);
assert.ok(tableMatch, 'POLYFORK_VILLAGE_PROPS table present');
// eslint-disable-next-line no-eval
const defs = eval(tableMatch[1]);
assert.equal(defs.length, 5, '5 unique Polyfork GLBs reused');

let bytes = 0, draws = 0, mounts = 0, catMounts = 0;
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
    assert.ok(m.x >= -62 && m.x <= 62, `mount inside playable x: ${def.file} ${m.x},${m.z}`);
    assert.ok(m.z >= -62 && m.z <= 50, `mount inside playable z: ${def.file} ${m.x},${m.z}`);
    if (m.x > 30) {
      catMounts++;
      // Cat Street mounts clear stroller routes and connectors.
      if (m.z >= -28 && m.z <= 36) {
        for (const laneX of [40.2, 41.6, 43.8, 44.6]) {
          assert.ok(Math.abs(m.x - laneX) > 1.5 || Math.abs(m.z - 28) < 0.1 || Math.abs(m.z + 24) < 0.1 || Math.abs(m.z - 2) < 0.1,
            `new mount clear of lane route: ${def.file} ${m.x},${m.z}`);
        }
      }
      for (const connZ of [38.5, -30.5]) {
        assert.ok(Math.abs(m.z - connZ) > 1.5, `mount clear of connector: ${def.file} ${m.x},${m.z}`);
      }
    }
  }
}
assert.equal(mounts, 8, '8 mounts (6 original + 2 cycle 446)');
assert.equal(catMounts, 5, '5 mounts in Cat Street east district');
assert.equal(draws, 12, '12 expected primitive draws (Harajuku budget 150)');
assert.equal(bytes, 63772 + 81448 + 61864 + 77964 + 72332, 'unique GLB bytes');
assert.ok(credits.includes('Cycle 446 Harajuku Cat Street placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkVillageProps(group)'), 'mount wiring present');

console.log('test-harajuku-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
