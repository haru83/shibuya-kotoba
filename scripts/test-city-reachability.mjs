#!/usr/bin/env node
// Cycle 710: city reachability audit. BFS from spawn over the real
// collision oracle (0.5m grid, player radius 0.62) found three dead
// interactables: the QFRONT stamp spot sat 10.61m inside a building
// block (proximity 7.0m / tap gate 9.0m, so the stamp rally could
// never complete), the flower-shop keigo NPC spawned in a walled
// gap 8.07m from reachable ground, and a postbox was scattered
// into the sealed east pocket (x>=128.5, z 73.5..99.5). Stamp and
// NPC moved to reachable sidewalk; canPlace now excludes the pocket.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (n) => JSON.parse(readFileSync(join(root, 'game', 'data', n), 'utf8'));
const osm = load('shibuya_osm.json');
const shopsRaw = load('shibuya_shops.json');
const shops = Array.isArray(shopsRaw) ? shopsRaw : shopsRaw.shops;
const npcs = load('shibuya_npcs.json');

const src = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
const pure = src.slice(src.indexOf('const CELL_SIZE'), src.indexOf('function renderMapCanvas'));
const ctx = vm.createContext({ console });
const api = vm.runInContext(pure + `
;({ sanitizeBuildings, buildSpatialIndex, cleanAndAnalyzeRoads,
    isPointClear, addStaticCollider, heroColliderSpecs, shopColliderSpecs,
    findSidewalkPos, setActive: (b) => { activeBuildings = b; } })`, ctx);
const active = api.sanitizeBuildings(osm.buildings);
api.setActive(active);
api.buildSpatialIndex(active);
api.cleanAndAnalyzeRoads(osm);
for (const s of api.heroColliderSpecs()) api.addStaticCollider(s);
for (const s of shops) {
  const w = Math.min(7.6, Math.max(5.8, s.wallWidth || 6.4));
  for (const sp of api.shopColliderSpecs(s, w)) api.addStaticCollider(sp);
}

// BFS from spawn (0,6), 0.5m grid, player radius 0.62.
const R = 169, step = 0.5, N = Math.floor(2 * R / step) + 1;
const idx = (ix, iz) => iz * N + ix;
const walk = new Uint8Array(N * N), seen = new Uint8Array(N * N);
for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
  if (api.isPointClear(-R + ix * step, -R + iz * step, 0.62)) walk[idx(ix, iz)] = 1;
}
const q = [[Math.round(R / step), Math.round((6 + R) / step)]];
seen[idx(q[0][0], q[0][1])] = 1;
while (q.length) {
  const [ix, iz] = q.pop();
  for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
    const nx = ix + dx, nz = iz + dz;
    if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
    const i = idx(nx, nz);
    if (!walk[i] || seen[i]) continue;
    seen[i] = 1; q.push([nx, nz]);
  }
}
const reachable = [];
for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++)
  if (seen[idx(ix, iz)]) reachable.push([-R + ix * step, -R + iz * step]);
function nearestReachable(x, z) {
  let best = Infinity;
  for (const [cx, cz] of reachable) {
    const d = Math.hypot(cx - x, cz - z);
    if (d < best) best = d;
  }
  return best;
}

// Every city stamp spot within proximity-interaction range (7.0m);
// QFRONT itself now on reachable ground.
const rpg = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const stampBlock = rpg.slice(rpg.indexOf('const STAMP_SPOTS'), rpg.indexOf('const STAMP_MILESTONES'));
const stamps = [...stampBlock.matchAll(/id: '(lm_[^']+)', zone: 'city', x: (-?[\d.]+), z: (-?[\d.]+)/g)]
  .map((m) => ({ id: m[1], x: +m[2], z: +m[3] }));
assert.equal(stamps.length, 13, 'city stamp count');
for (const s of stamps) {
  const d = nearestReachable(s.x, s.z);
  assert.ok(d < 7.0, `${s.id} reachable within interaction range (${d.toFixed(2)}m)`);
}
const qfront = stamps.find((s) => s.id === 'lm_qfront');
assert.ok(nearestReachable(qfront.x, qfront.z) < 1.0, 'lm_qfront on reachable ground');

// Every outdoor (shopId-less) NPC spawn within dialogue range (6.2m).
for (const n of npcs.filter((n) => !n.shopId)) {
  const s = api.findSidewalkPos(n.x, n.z, 18);
  const d = nearestReachable(s.x, s.z);
  assert.ok(d < 6.2, `${n.id} spawn reachable (${d.toFixed(2)}m)`);
}
const flower = npcs.find((n) => n.id === 'npc_keigo_flower-shop');
const fs = api.findSidewalkPos(flower.x, flower.z, 18);
assert.ok(nearestReachable(fs.x, fs.z) < 1.0, 'flower-shop NPC on reachable ground');

// Sealed east pocket: walkable inside, unreachable from spawn, and
// street-prop placement excludes it.
assert.ok(api.isPointClear(160.26, 84.58, 0.62), 'pocket interior is walkable');
assert.ok(nearestReachable(160.26, 84.58) > 20, 'pocket is sealed from spawn');
const props = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
assert.ok(props.includes('if (x >= 128.5 && z >= 73.5 && z <= 99.5) return false;'),
  'canPlace excludes sealed pocket');

console.log('test-city-reachability: OK');
