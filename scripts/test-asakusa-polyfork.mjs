#!/usr/bin/env node
// Cycle 444 (G3 + Polyfork expansion): Asakusa had the sparsest
// Polyfork dressing of any village (2 mounts) and the Denpoin/Rokku
// west expansion had none. Draw headroom was only 147/150, so three
// 1-prim mounts (bench x2, street lamp x1) of already-credited GLBs
// dress the Rokku lane edge and north connector plaza.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/asakusa-system.js'), 'utf8');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const tableMatch = src.match(/const POLYFORK_VILLAGE_PROPS = Object\.freeze\((\[[\s\S]*?\])\);/);
assert.ok(tableMatch, 'POLYFORK_VILLAGE_PROPS table present');
// eslint-disable-next-line no-eval
const defs = eval(tableMatch[1]);
assert.equal(defs.length, 4, '4 unique Polyfork GLBs reused');

let bytes = 0, draws = 0, mounts = 0, westMounts = 0;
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
    assert.ok(m.x >= -56 && m.x <= 26, `mount inside playable x: ${def.file} ${m.x},${m.z}`);
    assert.ok(m.z >= -58 && m.z <= 50, `mount inside playable z: ${def.file} ${m.x},${m.z}`);
    if (m.x < -26) {
      westMounts++;
      // West mounts clear the Denpoin lane pedestrian routes
      // (x -40.2/-41.6/-43.8/-44.2) and the carousel collider.
      for (const laneX of [-40.2, -41.6, -43.8, -44.2]) {
        assert.ok(Math.abs(m.x - laneX) > 1.5, `mount clear of lane route: ${def.file} ${m.x},${m.z}`);
      }
      assert.ok(Math.hypot(m.x + 49.8, m.z + 13) > 4.7, `mount clear of carousel: ${def.file} ${m.x},${m.z}`);
    }
  }
}
assert.equal(mounts, 5, '5 mounts (2 original + 3 cycle 444)');
assert.equal(westMounts, 3, '3 mounts in Denpoin/Rokku west district');
assert.equal(draws, 12, '12 expected primitive draws (Asakusa budget 150)');
assert.equal(bytes, 96612 + 81448 + 77964 + 49772, 'unique GLB bytes');
assert.ok(credits.includes('Cycle 444 Asakusa Denpoin placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkVillageProps(group)'), 'mount wiring present');

console.log('test-asakusa-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
