#!/usr/bin/env node
// Cycle 422 (G2/G3): road pedestrian density. Measured route length
// per pedestrian: villages 23.0-31.2 m/ped, but roads were 40.0
// (kaido) to 90.7 (asakusa riverside) m/ped with only 6 walkers
// each — the emptiest streets in the game. Counts now scale with
// route length (14/10/12/12), extra walkers share the proven routes
// in the same instanced pools, and speech bubbles cap at the
// nearest three so denser crowds stay readable on mobile.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const roads = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');

const expected = { road_asakusa: 14, road_kaido: 10, road_okinawa_port: 12, road_sapporo_snow: 12 };
const report = {};
for (const [id, count] of Object.entries(expected)) {
  const start = roads.indexOf(`${id}: {`);
  assert.ok(start >= 0, `${id} present`);
  const block = roads.slice(start, roads.indexOf('pedLines:', start));
  assert.ok(block.includes(`pedCount: ${count}, // cycle 422`), `${id} pedCount ${count}`);
  const routes = [...block.matchAll(/\[((?:\[-?[\d.]+,\s*-?[\d.]+\](?:,\s*)?)+)\]/g)]
    .map((m) => [...m[1].matchAll(/\[(-?[\d.]+),\s*(-?[\d.]+)\]/g)].map((p) => [+p[1], +p[2]]))
    .filter((r) => r.length >= 2);
  assert.equal(routes.length, 6, `${id} keeps 6 proven routes`);
  let len = 0;
  for (const r of routes) {
    for (let i = 1; i < r.length; i++) len += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
  }
  const before = len / 6;
  const after = len / count;
  report[id] = { routeM: Math.round(len), before: +before.toFixed(1), after: +after.toFixed(1) };
  assert.ok(before > 39, `${id} was sparse (${before.toFixed(1)} m/ped)`);
  assert.ok(after <= 40, `${id} density now ${after.toFixed(1)} m/ped <= 40 (village band 23-31, asakusa longest)`);
  assert.ok(after < before * 0.65, `${id} at least 35% denser`);
}

// Build loop honours the per-road count with palette wraparound, and
// bubbles are capped to the nearest two pedestrians (cycle 435).
for (const token of [
  'const pedTotal = Math.max(1, Math.min(20, content.pedCount || 6));',
  'outfit: pedColors[i % pedColors.length]',
  '.sort((a, b) => a.d - b.d).slice(0, 2)',
  'bubbleSlots.has(c.slot)',
]) {
  assert.ok(roads.includes(token), `roads token: ${token}`);
}

console.log(`test-road-ped-density PASS (m/ped: ${JSON.stringify(report)})`);
