#!/usr/bin/env node
// Cycle 449 (G3 + Polyfork expansion): the Okinawa port road was the
// sparsest Polyfork road (3 mounts, the test minimum) and its unique
// GLB bytes (241,100) already sit near the 250KB guardrail, so no new
// GLB file fits. Four extra mounts of the same credited rowboat and
// lighthouse dress the harbour water, west beach and harbour entrance.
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
const defs = table.road_okinawa_port;
assert.equal(defs.length, 2, '2 unique Polyfork GLBs reused (bytes guardrail)');

const NEW = [[-18, -28], [18, -38], [-13.5, 18], [-16, -42]];
const FIXED = [
  [-12.5, -20], [12.5, 8], [13.5, -32], // existing Polyfork mounts
  [-8.5, -8], [9, 18], [6.5, -26], [-9.5, 28], [10, -18], [-10, 8], // NPC/monster/rest/story
  [0, -43.2], [-10, 47.5], [10, 47.5] // portals
];
for (const px of [-17, 17, -19, 19, -24, 24, -30, 30, -14, 14, -28, 28]) {
  for (const pz of [38, 24, 10, -4, -14, 30, 14, -2, 20, 2, 46, -12]) FIXED.push([px, pz]); // palms (superset)
}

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
    // Clear of harbourfront ped routes and the pier centre lanes.
    assert.ok(Math.abs(m.z + 15.5) > 1.5 && Math.abs(m.z + 13.5) > 1.5,
      `new mount clear of harbourfront routes: ${m.x},${m.z}`);
    assert.ok(Math.abs(Math.abs(m.x) - 1.8) > 1.5 || m.z > -8,
      `new mount clear of pier lanes: ${m.x},${m.z}`);
    for (const [fx, fz] of FIXED) {
      assert.ok(Math.hypot(m.x - fx, m.z - fz) > 1.5,
        `new mount clear of fixed dressing (${fx},${fz}): ${def.file} ${m.x},${m.z}`);
    }
  }
}
assert.equal(mounts, 7, '7 mounts (3 original + 4 cycle 449)');
assert.equal(draws, 21, '21 expected primitive draws (port 69 -> 81 of 140)');
assert.equal(bytes, 82540 + 158560, 'unique GLB bytes unchanged');
assert.ok(bytes <= 250000, 'within 250KB per-zone guardrail');
assert.ok(credits.includes('Cycle 449 Okinawa port road placement'), 'placement recorded in credits');
assert.ok(src.includes('buildPolyforkProps(group, zoneId)'), 'mount wiring present');

console.log('test-port-polyfork: PASS', JSON.stringify({ bytes, draws, mounts }));
