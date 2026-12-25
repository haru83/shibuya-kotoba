// Cycle 392: Polyfork hero props in Shibuya itself (the start zone
// was the only zone with zero Polyfork props). Static budget/credit
// checks here; actual placement is proven by the collider totals in
// test-shibuya-zone / test-shibuya-perf (496 -> 501 = +5 mounts,
// each mount registers one prop collider via tryPlace/canPlace).
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/shibuya-props.js'), 'utf8');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const tableMatch = src.match(/const POLYFORK_SHIBUYA_PROPS = Object\.freeze\((\[[\s\S]*?\])\);/);
assert.ok(tableMatch, 'POLYFORK_SHIBUYA_PROPS table present');
// eslint-disable-next-line no-eval
const defs = eval(tableMatch[1]);
assert.equal(defs.length, 4, '4 unique Polyfork GLBs reused');

let bytes = 0, draws = 0, mounts = 0;
for (const def of defs) {
  assert.ok(def.file.startsWith('pf_') && !def.file.endsWith('.mjs'), `GLB only: ${def.file}`);
  const glb = join(root, 'game/assets/models', def.file + '.glb');
  assert.ok(existsSync(glb), `GLB on disk: ${def.file}`);
  assert.equal(statSync(glb).size, def.bytes, `byte size matches table: ${def.file}`);
  assert.ok(credits.includes(def.src), `CC BY credit retained: ${def.src}`);
  assert.ok(def.r > 0 && def.r <= 1, `collider radius sane: ${def.file}`);
  bytes += def.bytes;
  draws += def.prims * def.mounts.length;
  mounts += def.mounts.length;
  for (const m of def.mounts) {
    // Hero anchors stay in the start area (scramble/Hachiko/Center-gai),
    // never inside the spawn disc (r~16 around 0,6) or Hachiko pedestal.
    assert.ok(Math.hypot(m.x, m.z - 6) > 17, `anchor outside spawn disc: ${def.file} ${m.x},${m.z}`);
    assert.ok(Math.hypot(m.x - 18, m.z - 46) > 4, `anchor clear of Hachiko: ${def.file}`);
    if (m.edge) {
      // Cycle 454: edge anchors sit in the outer bands beside the
      // procedural edge clusters, still inside the 350m play field.
      assert.ok(Math.hypot(m.x, m.z - 6) >= 100, `edge anchor in outer band: ${def.file} ${m.x},${m.z}`);
      assert.ok(Math.abs(m.x) <= 160 && Math.abs(m.z) <= 160, `edge anchor in field: ${def.file}`);
    } else {
      assert.ok(Math.abs(m.x) <= 30 && Math.abs(m.z) <= 55, `anchor in start area: ${def.file}`);
    }
  }
}
assert.equal(mounts, 10, '10 mounts (5 start + 5 edge, cycle 454)');
assert.equal(draws, 11, '11 expected primitive draws (Shibuya draw budget, cycle 454)');
assert.equal(bytes, 263840, 'unique GLB bytes');
assert.ok(credits.includes('Cycle 392 Shibuya placement'), 'placement recorded in credits');

// Wiring: placement goes through tryPlace/canPlace + prop collider,
// stats reset per populate and exposed for audits.
for (const token of ['POLYFORK_SHIBUYA_PROPS',
  "label: 'polyfork ' + def.file", 'getPolyforkStats:',
  'polyforkStats = { glbBytes: 0, glbDraws: 0, glbMounts: 0 };']) {
  assert.ok(src.includes(token), `wiring token: ${token}`);
}
assert.ok(src.includes('window.ShibuyaAssets.mount(def.file, propGroup'),
  'mounts into propGroup via ShibuyaAssets');

console.log('test-shibuya-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
