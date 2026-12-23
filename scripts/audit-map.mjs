#!/usr/bin/env node
/* Map collision/route/edge audit (cycle 29).
   Extracts the pure section of game/js/shibuya-map.js (CELL_SIZE ..
   renderMapCanvas) and measures, against the real OSM/shop data:
   hero/shopfront pass-through, road centrelines inside buildings,
   resolveCollision failure rate, pedestrian/facade band coverage,
   corridor openness, stamp/door reachability (1m BFS).
   Usage: node scripts/audit-map.mjs [--json] */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (name) => JSON.parse(readFileSync(join(root, 'game', 'data', name), 'utf8'));
const osm = load('shibuya_osm.json');
const shopsRaw = load('shibuya_shops.json');
const shops = Array.isArray(shopsRaw) ? shopsRaw : shopsRaw.shops;

const src = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
const pure = src.slice(src.indexOf('const CELL_SIZE'), src.indexOf('function renderMapCanvas'));
const ctx = vm.createContext({ console });
const api = vm.runInContext(pure + `
;({ sanitizeBuildings, buildSpatialIndex, cleanAndAnalyzeRoads, resolveCollision,
    isPointClear, isPedestrianZone, addStaticCollider, heroColliderSpecs, shopColliderSpecs,
    planPedestrianRoutes, facadeDecorPlan, pointInPoly, polyLength, clearRuns,
    getPlaza: () => plazaFootprints, getRoadClip: () => roadClipStats,
    setActive: (b) => { activeBuildings = b; } })`, ctx);

const active = api.sanitizeBuildings(osm.buildings);
api.setActive(active);
api.buildSpatialIndex(active);
const roads = api.cleanAndAnalyzeRoads(osm);
for (const spec of api.heroColliderSpecs()) api.addStaticCollider(spec);
for (const s of shops) {
  const w = Math.min(7.6, Math.max(5.8, s.wallWidth || 6.4));
  for (const spec of api.shopColliderSpecs(s, w)) api.addStaticCollider(spec);
}

const out = {};
out.buildings = { input: osm.buildings.length, active: active.length, plazaFootprints: api.getPlaza().length };
out.roadClip = api.getRoadClip();

// Hero footprint pass-through (sampled, margin 0)
function passThrough(cx, cz, hw, hd, insideFn) {
  let total = 0, clear = 0;
  for (let x = cx - hw; x <= cx + hw; x += 0.5) {
    for (let z = cz - hd; z <= cz + hd; z += 0.5) {
      if (!insideFn(x, z)) continue;
      total++;
      if (api.isPointClear(x, z, 0)) clear++;
    }
  }
  return total ? +(100 * clear / total).toFixed(1) : 0;
}
out.heroPassThroughPct = {
  turret109: passThrough(-79.5, -24.5, 5.4, 5.4, (x, z) => Math.hypot(x + 79.5, z + 24.5) < 5.4),
  hikarieBase: passThrough(96, 24, 9.25, 8.25, () => true)
};

// Shopfront surround pass-through
let shopTotal = 0, shopClear = 0;
for (const s of shops) {
  const w = Math.min(7.6, Math.max(5.8, s.wallWidth || 6.4));
  const cos = Math.cos(s.yaw), sin = Math.sin(s.yaw);
  for (let lx = -w / 2; lx <= w / 2; lx += 0.25) {
    const x = s.wx + lx * cos + 0.14 * sin;
    const z = s.wz - lx * sin + 0.14 * cos;
    shopTotal++;
    if (api.isPointClear(x, z, 0)) shopClear++;
  }
}
out.shopSurroundPassThroughPct = +(100 * shopClear / shopTotal).toFixed(1);

// Road centreline length inside buildings (0.5m samples)
function centrelineInside(roadList) {
  let inside = 0, total = 0;
  for (const r of roadList) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.ceil(len / 0.5));
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        if (Math.abs(x) > 175 || Math.abs(z) > 175) continue;
        total += len / steps;
        // Building polygons only (shopfront/hero colliders sit on
        // aprons where painted paths legitimately pass in front).
        for (const b of active) {
          if (x < b.bbox[0] || x > b.bbox[2] || z < b.bbox[1] || z > b.bbox[3]) continue;
          if (api.pointInPoly(x, z, b.pts)) { inside += len / steps; break; }
        }
      }
    }
  }
  return { insideM: +inside.toFixed(1), totalM: +total.toFixed(1) };
}
const rawVeh = osm.roads.filter((r) => !['footway', 'pedestrian', 'living_street'].includes(r.t));
const rawWalk = osm.roads.filter((r) => ['footway', 'pedestrian', 'living_street'].includes(r.t));
out.roadCentrelineInside = {
  vehRaw: centrelineInside(rawVeh), vehClipped: centrelineInside(roads.vehRoads),
  walkRaw: centrelineInside(rawWalk), walkClipped: centrelineInside(roads.walkRoads)
};

// resolveCollision failure: points within 1.15m of a wall (1m grid)
function resolveFailure(radius) {
  let total = 0, fail = 0;
  for (let x = -168; x <= 168; x += 1) {
    for (let z = -168; z <= 168; z += 1) {
      if (api.isPointClear(x, z, 1.15, 'building')) continue;
      if (!api.isPointClear(x, z, 0, 'building')) continue; // outside, near wall
      total++;
      const res = api.resolveCollision(x, z, radius);
      if (!api.isPointClear(res.x, res.z, radius - 0.01)) fail++;
    }
  }
  return { total, failPct: total ? +(100 * fail / total).toFixed(2) : 0 };
}
out.resolveFailure = { r115: resolveFailure(1.15), r062: resolveFailure(0.62) };
// In-game movement always passes prev (previous clear position); simulate
// prev as a clear point 2m away in some direction.
{
  let total = 0, fail = 0;
  for (let x = -168; x <= 168; x += 1) {
    for (let z = -168; z <= 168; z += 1) {
      if (api.isPointClear(x, z, 1.15, 'building')) continue;
      if (!api.isPointClear(x, z, 0, 'building')) continue;
      let prev = null;
      for (let i = 0; i < 8 && !prev; i++) {
        const a = (i / 8) * Math.PI * 2;
        const px = x + Math.cos(a) * 2, pz = z + Math.sin(a) * 2;
        if (api.isPointClear(px, pz, 0.62)) prev = { x: px, z: pz };
      }
      if (!prev) continue;
      total++;
      const res = api.resolveCollision(x, z, 0.62, prev);
      if (!api.isPointClear(res.x, res.z, 0.61)) fail++;
    }
  }
  out.resolveFailure.r062WithPrev = { total, failPct: +(100 * fail / total).toFixed(2) };
}

// 神宮通り corridor openness (centreline x=1, z 60..103, player radius)
{
  let total = 0, clear = 0;
  for (let z = 60; z <= 103; z += 0.5) {
    total++;
    if (api.isPointClear(1, z, 0.62, 'building')) clear++;
  }
  const south = osm.vehicleRoutes[3];
  const runs = api.clearRuns(south.pts, 1.0, 'building');
  out.corridor = {
    centrelineClearPct: +(100 * clear / total).toFixed(1),
    vehicleSouthLongestClearRunM: Math.round(Math.max(...runs.map((r) => api.polyLength(r))))
  };
}

// Pedestrian plan coverage
{
  const plan = api.planPedestrianRoutes(roads.walkRoads, roads.vehRoads);
  const byBand = [0, 0, 0, 0], lenByBand = [0, 0, 0, 0];
  let insideM = 0;
  for (const r of plan) {
    byBand[r.band]++;
    lenByBand[r.band] += r.len;
    insideM += centrelineInside([{ pts: r.pts }]).insideM;
  }
  out.pedestrians = {
    routes: plan.length, byBand,
    lenByBandM: lenByBand.map((v) => Math.round(v)),
    beyond80mRoutes: byBand[2] + byBand[3],
    centrelineInsideM: +insideM.toFixed(1),
    sources: plan.reduce((a, r) => { a[r.source] = (a[r.source] || 0) + 1; return a; }, {})
  };
}

// Facade decor band coverage
{
  const plan = api.facadeDecorPlan(active, shops);
  const bands = (list) => [0, 1, 2, 3].map((b) => list.filter((c) => c.band === b).length);
  out.facadeDecor = { awnings: bands(plan.awnings), signs: bands(plan.signs) };
}

// BFS reachability at player radius 0.62 (1m grid, bound ±169)
{
  const R = 169, N = R * 2 + 1;
  const walk = new Uint8Array(N * N);
  const idx = (x, z) => (z + R) * N + (x + R);
  for (let x = -R; x <= R; x++) {
    for (let z = -R; z <= R; z++) {
      if (api.isPointClear(x, z, 0.62)) walk[idx(x, z)] = 1;
    }
  }
  const seen = new Uint8Array(N * N);
  const queue = [[0, 6]];
  seen[idx(0, 6)] = 1;
  let reached = 0;
  while (queue.length) {
    const [x, z] = queue.pop();
    reached++;
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const nx = x + dx, nz = z + dz;
      if (Math.abs(nx) > R || Math.abs(nz) > R) continue;
      if (!walk[idx(nx, nz)] || seen[idx(nx, nz)]) continue;
      seen[idx(nx, nz)] = 1;
      queue.push([nx, nz]);
    }
  }
  let walkable = 0, pockets = 0, maxPocket = 0;
  const seen2 = new Uint8Array(N * N);
  for (let x = -R; x <= R; x++) {
    for (let z = -R; z <= R; z++) {
      if (!walk[idx(x, z)]) continue;
      walkable++;
      if (seen[idx(x, z)] || seen2[idx(x, z)]) continue;
      pockets++;
      let size = 0;
      const q = [[x, z]];
      seen2[idx(x, z)] = 1;
      while (q.length) {
        const [cx, cz] = q.pop();
        size++;
        for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
          const nx = cx + dx, nz = cz + dz;
          if (Math.abs(nx) > R || Math.abs(nz) > R) continue;
          if (!walk[idx(nx, nz)] || seen[idx(nx, nz)] || seen2[idx(nx, nz)]) continue;
          seen2[idx(nx, nz)] = 1;
          q.push([nx, nz]);
        }
      }
      if (size > maxPocket) maxPocket = size;
    }
  }
  const reachableNear = (x, z, rad) => {
    for (let dx = -rad; dx <= rad; dx++) {
      for (let dz = -rad; dz <= rad; dz++) {
        const nx = Math.round(x) + dx, nz = Math.round(z) + dz;
        if (Math.abs(nx) <= R && Math.abs(nz) <= R && seen[idx(nx, nz)]) return true;
      }
    }
    return false;
  };
  out.bfs = {
    walkableCells: walkable,
    reachedPct: +(100 * reached / walkable).toFixed(2),
    isolatedPockets: pockets,
    maxPocketCells: maxPocket,
    shopDoorsReachable: shops.filter((s) => reachableNear(s.doorX, s.doorZ, 4)).length + '/' + shops.length,
    unreachableDoors: shops.filter((s) => !reachableNear(s.doorX, s.doorZ, 4)).map((s) => s.id),
    edgeStampsReachable: [[-128, -128], [-128, 82], [138, -138], [110, 120]]
      .map(([x, z]) => reachableNear(x, z, 3))
  };
}

// Vehicle routes (cycle 295): replicate shibuya-props buildVehicleRoute
// (clip to box, 2.0m left-lane offset, cut into building-clear +
// pedestrian-zone-clear runs, longest run wins) for the 6 spawned
// vehicles and assert no chosen route enters a pedestrian zone
// (scramble start village / Hachiko plaza) or a building.
{
  const routeLimit = 175 - 6.5;
  const clipChainToBox = (pts, lim) => {
    const chains = [];
    let cur = null;
    const pushPt = (pt) => {
      if (!cur) { cur = [pt]; chains.push(cur); return; }
      const last = cur[cur.length - 1];
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 0.01) cur.push(pt);
    };
    for (let k = 0; k < pts.length - 1; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
      const dx = bx - ax, dz = bz - az;
      let t0 = 0, t1 = 1;
      const clip = (p, q) => {
        if (Math.abs(p) < 1e-9) return q >= 0;
        const t = q / p;
        if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
        return true;
      };
      const ok = clip(-dx, ax + lim) && clip(dx, lim - ax) && clip(-dz, az + lim) && clip(dz, lim - az);
      if (!ok || t1 < t0) { cur = null; continue; }
      const startPt = [ax + dx * t0, az + dz * t0];
      if (cur) {
        const last = cur[cur.length - 1];
        if (Math.hypot(startPt[0] - last[0], startPt[1] - last[1]) > 0.05) cur = null;
      }
      pushPt(startPt);
      pushPt([ax + dx * t1, az + dz * t1]);
      if (t1 < 1) cur = null;
    }
    return chains.filter((c) => c.length >= 2);
  };
  const offsetChain = (pts, lane) => {
    const segN = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const dx = pts[k + 1][0] - pts[k][0], dz = pts[k + 1][1] - pts[k][1];
      const len = Math.max(0.001, Math.hypot(dx, dz));
      segN.push([dz / len, -dx / len]);
    }
    return pts.map((pt, k) => {
      const n0 = segN[Math.max(0, k - 1)], n1 = segN[Math.min(segN.length - 1, k)];
      let nx = n0[0] + n1[0], nz = n0[1] + n1[1];
      const nl = Math.hypot(nx, nz);
      if (nl < 0.01) { nx = n1[0]; nz = n1[1]; } else { nx /= nl; nz /= nl; }
      const miter = Math.min(1.38, 1 / Math.max(0.72, nx * n1[0] + nz * n1[1]));
      return [pt[0] + nx * lane * miter, pt[1] + nz * lane * miter];
    });
  };
  const clearRuns = (pts) => {
    const runs = [];
    let cur = [];
    const flush = () => { if (cur.length >= 2) runs.push(cur); cur = []; };
    for (let k = 0; k < pts.length - 1; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.ceil(len / 1.0));
      for (let sIdx = k === 0 ? 0 : 1; sIdx <= steps; sIdx++) {
        const t = sIdx / steps;
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const clear = api.isPointClear(x, z, 0.9, 'building') && !api.isPedestrianZone(x, z, 1.0);
        if (clear) cur.push([x, z]); else flush();
      }
    }
    flush();
    return runs;
  };
  const longRoutes = osm.vehicleRoutes || [];
  const vehicles = [];
  for (let i = 0; i < Math.min(6, longRoutes.length * 2); i++) {
    const base = longRoutes[i % longRoutes.length];
    const rawPts = i < longRoutes.length ? base.pts : base.pts.slice().reverse();
    let best = null, bestLen = 0;
    for (const chain of clipChainToBox(rawPts, routeLimit)) {
      for (const run of clearRuns(offsetChain(chain, 2.0))) {
        let len = 0;
        for (let k = 1; k < run.length; k++) len += Math.hypot(run[k][0] - run[k - 1][0], run[k][1] - run[k - 1][1]);
        if (len > bestLen) { bestLen = len; best = run; }
      }
    }
    const pedPts = best ? best.filter(([x, z]) => api.isPedestrianZone(x, z, 0)).length : -1;
    vehicles.push({ route: base.name, dir: i < longRoutes.length ? 'fwd' : 'rev',
      len: Math.round(bestLen), pedZonePts: pedPts,
      start: best ? best[0].map((v) => Math.round(v)) : null,
      end: best ? best[best.length - 1].map((v) => Math.round(v)) : null });
  }
  out.vehicles = vehicles;
  const bad = vehicles.filter((v) => v.len < 28 || v.pedZonePts !== 0);
  if (bad.length) {
    console.error('vehicle route audit FAILED:', JSON.stringify(bad));
    process.exitCode = 1;
  }
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(out, null, 2));
} else {
  for (const [k, v] of Object.entries(out)) console.log(k, JSON.stringify(v));
}
