#!/usr/bin/env node
// Cycle 445 (G3 + Polyfork expansion): Kyoto was the sparsest village
// left (3 mounts) and the Arashiyama lane itself had no Polyfork props.
// Five 1-prim mounts of already-credited GLBs (stone lantern x2, park
// bench x2, cherry tree x1) dress the lane edges and bridge plaza
// inside the 141->146 draw budget.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/kyoto-system.js'), 'utf8');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const tableMatch = src.match(/const POLYFORK_VILLAGE_PROPS = Object\.freeze\((\[[\s\S]*?\])\);/);
assert.ok(tableMatch, 'POLYFORK_VILLAGE_PROPS table present');
// eslint-disable-next-line no-eval
const defs = eval(tableMatch[1]);
assert.equal(defs.length, 5, '5 unique Polyfork GLBs reused');

let bytes = 0, draws = 0, mounts = 0, laneMounts = 0;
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
    assert.ok(m.z >= -56 && m.z <= 50, `mount inside playable z: ${def.file} ${m.x},${m.z}`);
    if (m.x < -26) {
      laneMounts++;
      // Arashiyama mounts clear the lane pedestrian routes
      // (x -43.6/-41.2/-38.6), connectors (z 25.8/-15.4) and the
      // bridge route (z 36.4, x -54..-40).
      if (m.z >= -26 && m.z <= 36) {
        for (const laneX of [-43.6, -41.2, -38.6]) {
          assert.ok(Math.abs(m.x - laneX) > 1.5, `mount clear of lane route: ${def.file} ${m.x},${m.z}`);
        }
      }
      for (const connZ of [25.8, -15.4]) {
        if (m.x >= -44) assert.ok(Math.abs(m.z - connZ) > 1.5, `mount clear of connector: ${def.file} ${m.x},${m.z}`);
      }
      if (m.x <= -40) assert.ok(Math.abs(m.z - 36.4) > 1.5, `mount clear of bridge route: ${def.file} ${m.x},${m.z}`);
    }
  }
}
assert.equal(mounts, 11, '11 mounts (7 + 4 Higashiyama cycle 466)');
assert.equal(laneMounts, 6, '6 mounts in Arashiyama west district');
assert.equal(draws, 24, '24 expected primitive draws (Kyoto budget 150)');
assert.equal(bytes, 170116 + 81448 + 61864 + 77964 + 72332, 'unique GLB bytes');
assert.ok(credits.includes('Cycle 445 Kyoto Arashiyama placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkVillageProps(group)'), 'mount wiring present');

console.log('test-kyoto-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
