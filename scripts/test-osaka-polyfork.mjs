#!/usr/bin/env node
// Cycle 443 (G3 + Polyfork expansion): Osaka had the sparsest
// Polyfork dressing of any village (2 mounts) with the most draw
// headroom (96/150), and the Shinsekai expansion plazas/connectors
// had none. Seven extra mounts of already-credited GLBs dress the
// tower plaza, north plaza and south connector.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/osaka-system.js'), 'utf8');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const tableMatch = src.match(/const POLYFORK_VILLAGE_PROPS = Object\.freeze\((\[[\s\S]*?\])\);/);
assert.ok(tableMatch, 'POLYFORK_VILLAGE_PROPS table present');
// eslint-disable-next-line no-eval
const defs = eval(tableMatch[1]);
assert.equal(defs.length, 5, '5 unique Polyfork GLBs reused');

let bytes = 0, draws = 0, mounts = 0;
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
    // Mounts sit in the Shinsekai (x >= 29) or Kuromon (x <= -29,
    // cycle 458) expansion, clear of lane centres (x +-41).
    assert.ok((m.x >= 29 && m.x <= 56) || (m.x <= -29 && m.x >= -56), `mount in expansion: ${def.file} ${m.x},${m.z}`);
    assert.ok(Math.abs(Math.abs(m.x) - 41) > 3, `mount clear of lane centre: ${def.file} ${m.x},${m.z}`);
    assert.ok(Math.abs(m.z) <= 40, `mount inside district: ${def.file} ${m.x},${m.z}`);
  }
}
assert.equal(mounts, 15, '15 mounts (12 + 3 Kuromon cycle 466)');
assert.equal(draws, 30, '30 expected primitive draws (Osaka budget 150)');
assert.equal(bytes, 377060, 'unique GLB bytes');
assert.ok(credits.includes('Cycle 443 Osaka Shinsekai placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkVillageProps(group)'), 'mount wiring present');

console.log('test-osaka-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
