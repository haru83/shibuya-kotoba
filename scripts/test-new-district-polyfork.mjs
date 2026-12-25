#!/usr/bin/env node
// Cycle 466 (G3 + Polyfork): the three newest districts (Osaka Kuromon
// west, Kyoto Higashiyama east, Okinawa Heiwa west, cycles 458-460)
// had almost no Polyfork dressing (Kyoto east 0 mounts, Okinawa west
// 1 palm, Osaka west 3) while older districts were dressed in cycles
// 443-452. Eleven mounts of already-credited GLBs dress lane/plaza
// edges inside each village's 150 draw budget.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const credits = readFileSync(join(root, 'game/assets/models/POLYFORK-CREDITS.md'), 'utf8');

const VILLAGES = [
  {
    file: 'osaka-system.js', district: (m) => m.x <= -29, minDistrict: 6,
    pedLanes: [[-43.6, -36, 36], [-38.6, -35, 35], [-41.2, -18, 22]],
    fixed: [[-45.8, 19], [-45.8, -2], [-36.2, 16], [-36.2, -6], [-45.8, -36], [-36.2, 33],
      [-44.4, 28], [-37.6, 10], [-44.4, 0], [-37.6, -16], [-44.4, -19], [-41, 38.8], [-41, -38.6],
      [-43.8, -36], [-52.5, 30.2], [-54, -34], [-52.5, -30.5]],
  },
  {
    file: 'kyoto-system.js', district: (m) => m.x >= 29, minDistrict: 4,
    pedLanes: [[43.6, -26, 36], [38.6, -25, 35], [41.2, -18, 22]],
    fixed: [[45.8, 20], [45.8, -10], [36.2, 17], [36.2, -3], [45.8, 33], [36.2, -33],
      [44.4, 28], [37.6, 11], [44.4, 0], [37.6, -16], [44.4, -24], [41, 38.8], [41, -33.2],
      [39, 37], [52, -31], [39, -31]],
  },
  {
    file: 'okinawa-system.js', district: (m) => m.x <= -29, minDistrict: 4,
    pedLanes: [[-43.6, -26, 36], [-38.6, -27, 35], [-41.2, -18, 22]],
    fixed: [[-45.8, 19], [-45.8, -2], [-36.2, 16], [-36.2, -6], [-45.8, -32], [-36.2, 33],
      [-44.4, 28], [-37.6, 10], [-44.4, 0], [-37.6, -16], [-44.4, -19], [-41, 38.8], [-41, -34.5],
      [-39, 37], [-52, -30], [-39, -34], [-45.5, 35], [-44, -33.5]],
  },
];

let totalDistrict = 0;
for (const v of VILLAGES) {
  const src = readFileSync(join(root, 'game/js', v.file), 'utf8');
  const tableMatch = src.match(/const POLYFORK_VILLAGE_PROPS = Object\.freeze\((\[[\s\S]*?\])\);/);
  assert.ok(tableMatch, `${v.file} POLYFORK_VILLAGE_PROPS table present`);
  // eslint-disable-next-line no-eval
  const defs = eval(tableMatch[1]);
  let districtMounts = 0;
  for (const def of defs) {
    assert.ok(credits.includes(def.src), `CC BY credit retained: ${def.src}`);
    for (const m of def.mounts) {
      if (!v.district(m)) continue;
      districtMounts++;
      for (const [laneX, zMin, zMax] of v.pedLanes) {
        if (m.z >= zMin && m.z <= zMax) {
          assert.ok(Math.abs(m.x - laneX) > 1.5,
            `${v.file} mount clear of ped lane: ${def.file} ${m.x},${m.z}`);
        }
      }
      for (const [fx, fz] of v.fixed) {
        if (fx === m.x && fz === m.z) continue; // pre-466 mount itself
        assert.ok(Math.hypot(m.x - fx, m.z - fz) > 1.5,
          `${v.file} mount clear of fixed dressing (${fx},${fz}): ${def.file} ${m.x},${m.z}`);
      }
    }
  }
  assert.ok(districtMounts >= v.minDistrict,
    `${v.file} new district dressed: ${districtMounts} >= ${v.minDistrict}`);
  totalDistrict += districtMounts;
  console.log(v.file, 'district mounts', districtMounts);
}
assert.ok(credits.includes('Cycle 466 new-district placement'), 'placement recorded in credits');
console.log('test-new-district-polyfork: PASS', JSON.stringify({ totalDistrict }));
