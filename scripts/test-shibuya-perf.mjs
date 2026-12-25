#!/usr/bin/env node
// Cycle 329 real-THREE regression test:
// 1. Loads real game/js/lib/three.min.js + real toon.js + shibuya-map.js +
//    shibuya-props.js + npc-system.js against real OSM/shop/NPC data.
// 2. Asserts mobile-safe Shibuya render budgets. Cycle 339: the
//    measurement includes the spawned outdoor NPCs (previously
//    outside the measured range: core 191 + NPC 316 = 507 actual).
//    Full scene incl. NPCs must stay <= 200 draws, uniqueMaterials
//    <= 150, uniqueTextures <= 60, non-ground textures <= 512px,
//    zero NaN vertices/matrices, intact colliders (506), vehicle routes,
//    day/night transitions, camera raycast, and 60 frames of real projectToScreen.
// 3. Verifies Asakusa -> road_asakusa (and all 4 road zones) enter/update/clear
//    with real THREE.PerspectiveCamera + real projectToScreen(vec3) (vec3.clone())
//    completes without throw or portal re-trigger loop.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJs = (rel) => readFileSync(join(root, 'game', 'js', rel), 'utf8');
const readData = (rel) => JSON.parse(readFileSync(join(root, 'game', 'data', rel), 'utf8'));

const threeSrc = readJs(join('lib', 'three.min.js'));
const toonSrc = readJs('toon.js');
const mapSrc = readJs('shibuya-map.js');
const propsSrc = readJs('shibuya-props.js');
const npcSrc = readJs('npc-system.js');
const zoneSrc = readJs('zone-registry.js');
const studySrc = readJs('study-engine.js');
const roadsSrc = readJs('roads-system.js');
const asakusaSrc = readJs('asakusa-system.js');

const osm = readData('shibuya_osm.json');
const shops = readData('shibuya_shops.json');
const npcs = readData('shibuya_npcs.json');

const makeCtx = () => ({
  fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', lineJoin: '',
  font: '', textAlign: '', textBaseline: '', globalAlpha: 1, shadowColor: '', shadowBlur: 0,
  fillRect() {}, strokeRect() {}, clearRect() {}, drawImage() {},
  beginPath() {}, closePath() {}, arc() {}, ellipse() {}, fill() {}, stroke() {},
  moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {}, rect() {},
  save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, clip() {}, setLineDash() {},
  fillText() {}, strokeText() {}, measureText: () => ({ width: 40 }),
  createRadialGradient: () => ({ addColorStop() {} }),
  createLinearGradient: () => ({ addColorStop() {} })
});

const makeEl = () => {
  const el = {
    style: {}, className: '', innerHTML: '', textContent: '', width: 0, height: 0, dataset: {},
    children: [], parentNode: null,
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) this.children.splice(i, 1);
      if (c) c.parentNode = null;
    },
    remove() { if (this.parentNode) this.parentNode.removeChild(this); },
    addEventListener() {},
    querySelectorAll: () => [],
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false }
  };
  el.getContext = () => makeCtx();
  return el;
};

const storage = new Map();
const localStorageStub = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => { storage.delete(k); }
};

globalThis.document = { createElement: () => makeEl(), getElementById: () => makeEl() };
globalThis.localStorage = localStorageStub;
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init) { this.type = type; this.detail = init ? init.detail : null; }
};
globalThis.window = {
  innerWidth: 390,
  innerHeight: 844,
  devicePixelRatio: 2,
  localStorage: localStorageStub,
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {},
  ShibuyaAssets: null
};
globalThis.self = globalThis.window;

// Load REAL three.min.js + toon + Shibuya + Zone/Road/Asakusa modules
vm.runInThisContext(threeSrc);
globalThis.window.THREE = globalThis.THREE || globalThis.window.THREE;
const THREE = globalThis.window.THREE;
assert.ok(THREE && THREE.PerspectiveCamera && THREE.InstancedMesh && THREE.Raycaster, 'Real three.min.js loaded');

vm.runInThisContext(toonSrc);
vm.runInThisContext(zoneSrc);
vm.runInThisContext(studySrc);
globalThis.window.KotobaStudy.db = { shops, npcs, osm };
vm.runInThisContext(mapSrc);
vm.runInThisContext(propsSrc);
vm.runInThisContext(npcSrc);
vm.runInThisContext(roadsSrc);
vm.runInThisContext(asakusaSrc);

const MapApi = globalThis.window.ShibuyaMap;
const PropsApi = globalThis.window.ShibuyaProps;
const NpcApi = globalThis.window.ShibuyaNpcs;
const AsakusaApi = globalThis.window.ShibuyaAsakusa;
const RoadsApi = globalThis.window.ShibuyaRoads;

// Mirror game.js's exact projectToScreen(vec3) contract (throws if vec3 is not a THREE.Vector3)
const cam = new THREE.PerspectiveCamera(55, 390 / 844, 0.1, 400);
cam.position.set(0, 14, 24);
cam.lookAt(0, 1.6, 0);
cam.updateMatrixWorld();
cam.updateProjectionMatrix();

function projectToScreen(vec3) {
  const v = vec3.clone().project(cam);
  const vw = globalThis.window.innerWidth;
  const vh = globalThis.window.innerHeight;
  const x = (v.x * 0.5 + 0.5) * vw;
  const y = (-v.y * 0.5 + 0.5) * vh;
  return { x, y, visible: x >= 0 && x <= vw && y >= 0 && y <= vh && v.z < 1 };
}

function measureGroup(rootObj, startChildIdx = 0, endChildIdx = rootObj.children.length) {
  const mats = new Set();
  const texs = new Set();
  const geos = new Set();
  let meshes = 0, instanced = 0, lines = 0, points = 0, sprites = 0, verts = 0, badVals = 0;
  let maxNonGroundTexPx = 0;
  for (let i = startChildIdx; i < endChildIdx; i++) {
    const ch = rootObj.children[i];
    if (!ch) continue;
    ch.traverse((o) => {
      if (o.position && (!Number.isFinite(o.position.x) || !Number.isFinite(o.position.y) || !Number.isFinite(o.position.z))) {
        badVals++;
      }
      if (o.isInstancedMesh) {
        instanced++;
        if (o.instanceMatrix && o.instanceMatrix.array) {
          const a = o.instanceMatrix.array;
          for (let k = 0; k < o.count * 16; k++) if (!Number.isFinite(a[k])) badVals++;
        }
      } else if (o.isMesh) meshes++;
      else if (o.isLineSegments) lines++;
      else if (o.isPoints) points++;
      else if (o.isSprite) sprites++;

      if (o.geometry) {
        geos.add(o.geometry);
        const pos = o.geometry.attributes && o.geometry.attributes.position;
        if (pos && pos.array) {
          verts += pos.count * (o.isInstancedMesh ? o.count : 1);
          for (let k = 0; k < pos.array.length; k++) if (!Number.isFinite(pos.array[k])) badVals++;
        }
      }
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) {
        if (!m) continue;
        mats.add(m);
        for (const prop of ['map', 'emissiveMap', 'alphaMap', 'gradientMap']) {
          if (m[prop]) texs.add(m[prop]);
        }
      }
    });
  }
  let texPx = 0;
  for (const t of texs) {
    const img = t.image || {};
    const w = img.width || 0;
    const h = img.height || 0;
    texPx += w * h;
    const dim = Math.max(w, h);
    if (dim !== 2048 && dim > maxNonGroundTexPx) maxNonGroundTexPx = dim;
  }
  return {
    draws: meshes + instanced + lines + points + sprites,
    meshes, instanced, lines, points, sprites,
    mats: mats.size,
    texs: texs.size,
    texMPx: +(texPx / 1e6).toFixed(2),
    maxNonGroundTexPx,
    geos: geos.size,
    verts,
    badVals
  };
}

// ---------------------------------------------------------------------------
// 1. SHIBUYA START VILLAGE REAL-THREE BUILD, BUDGETS & RUNTIME VERIFICATION
// ---------------------------------------------------------------------------
const worldGroup = new THREE.Group();
const fxLayer = makeEl();

const t0 = Date.now();
const spots = MapApi.buildWorldFromOsm(worldGroup, osm);
const nAfterWorld = worldGroup.children.length;
assert.ok(spots && spots.hachikoPos && spots.signPos && spots.questBoardPos, 'buildWorldFromOsm spots returned');

const shopEntries = MapApi.buildShopfronts(worldGroup, shops);
const nAfterShops = worldGroup.children.length;
assert.equal(shopEntries.length, shops.length, 'All 15 shopfronts built');

PropsApi.populate(worldGroup, osm, npcs, fxLayer);
const nAfterProps = worldGroup.children.length;
const buildMs = Date.now() - t0;

// Measure core Shibuya scene (World + Shopfronts + Props)
const shibuyaStats = measureGroup(worldGroup, 0, nAfterProps);
assert.equal(shibuyaStats.badVals, 0, `Shibuya scene must have zero NaN positions/matrices (got ${shibuyaStats.badVals})`);
assert.ok(shibuyaStats.draws <= 190, `Shibuya core draw calls must be <= 190 (got ${shibuyaStats.draws})`);
assert.ok(shibuyaStats.mats <= 150, `Shibuya unique materials must be <= 150 (got ${shibuyaStats.mats})`);
assert.ok(shibuyaStats.texs <= 60, `Shibuya unique textures must be <= 60 (got ${shibuyaStats.texs})`);
assert.ok(shibuyaStats.maxNonGroundTexPx <= 512, `Non-ground textures must be <= 512px (got ${shibuyaStats.maxNonGroundTexPx})`);

// Also mount NPCs and run 60 frames with real projectToScreen + camera raycast
NpcApi.spawnNpcs(worldGroup, fxLayer, npcs, globalThis.window.KotobaStudy, shops);

// Cycle 339: full-scene budget INCLUDING outdoor NPCs + GPS visuals.
const fullStats = measureGroup(worldGroup);
assert.equal(fullStats.badVals, 0, `Full Shibuya scene zero NaN (got ${fullStats.badVals})`);
assert.ok(fullStats.draws <= 200, `Full Shibuya draws incl. NPCs must be <= 200 (got ${fullStats.draws})`);
assert.ok(fullStats.mats <= 150, `Full Shibuya materials must be <= 150 (got ${fullStats.mats})`);
const npcStats = NpcApi.getInstStats();
assert.ok(npcStats && npcStats.poolCount <= 10, `NPC pools must be <= 10 (got ${npcStats && npcStats.poolCount})`);
assert.ok(npcStats.parts >= 200, `NPC instanced parts preserved (got ${npcStats.parts})`);
const outdoor = NpcApi.getAll().filter((n) => !n.isIndoor);
assert.equal(outdoor.length, 13, `Outdoor NPC count preserved (got ${outdoor.length})`);
assert.equal(NpcApi.getAll().filter((n) => n.isIndoor).length, 48, 'Indoor NPC count preserved');
// Animation must move instanced matrices (arm/torso/head/gem parts).
const torsoPool = (() => { let found = null; worldGroup.traverse((o) => { if (o.isInstancedMesh && o.count === 13 && o.geometry.type === 'CylinderGeometry') found = o; }); return found; })();
assert.ok(torsoPool, 'NPC torso instanced pool present');
const matBefore = Float32Array.from(torsoPool.instanceMatrix.array);
const nearNpc = outdoor[0];
for (let i = 0; i < 30; i++) {
  NpcApi.update(0.016, i * 0.25, { x: nearNpc.x + 2, z: nearNpc.z + 2, yaw: 0 }, projectToScreen, false);
}
let matChanged = 0;
for (let i = 0; i < matBefore.length; i++) if (Math.abs(matBefore[i] - torsoPool.instanceMatrix.array[i]) > 1e-6) matChanged++;
assert.ok(matChanged > 0, 'NPC animation updates instanced matrices');
const nearRes = NpcApi.update(0.016, 8, { x: nearNpc.x, z: nearNpc.z, yaw: 0 }, projectToScreen, false);
assert.ok(nearRes.nearest && nearRes.nearest.id === nearNpc.id, 'Nearest outdoor NPC surfaces');
// Completion recolors ring/gem instances.
NpcApi.refreshCompletionStates({ profile: { completed: { keigo: [nearNpc.refId], quotes: [] } } });
assert.equal(nearNpc.completed, true, 'NPC completion state refreshes');
const raycaster = new THREE.Raycaster();
const bMeshes = MapApi.getBuildingMeshes();
assert.ok(bMeshes.length >= 6, 'Merged building meshes available for camera raycast');

for (let i = 0; i < 60; i++) {
  const player = { x: Math.sin(i * 0.1) * 18, z: 6 + Math.cos(i * 0.1) * 18, yaw: i * 0.05 };
  PropsApi.update(0.016, i * 0.25, player, projectToScreen);
  NpcApi.update(0.016, i * 0.25, player, projectToScreen, false);
  if (i === 10) {
    raycaster.set(new THREE.Vector3(player.x, 1.8, player.z), new THREE.Vector3(0, 0.2, 1).normalize());
    raycaster.far = 20;
    const hits = raycaster.intersectObjects(bMeshes, false);
    assert.ok(Array.isArray(hits), 'Camera raycast against merged buildings returns array');
  }
}

// Verify night & day visual transitions do not throw and keep zero NaN
MapApi.setTimeOfDayVisuals('night');
PropsApi.setTimeOfDay('night', 'rain');
PropsApi.update(0.016, 15.0, { x: 0, z: 6, yaw: 0 }, projectToScreen);
MapApi.setTimeOfDayVisuals('day');
PropsApi.setTimeOfDay('day', 'clear');
PropsApi.update(0.016, 20.0, { x: 0, z: 6, yaw: 0 }, projectToScreen);

const postUpdateStats = measureGroup(worldGroup, 0, nAfterProps);
assert.equal(postUpdateStats.badVals, 0, 'Zero NaN positions/matrices after 60+ update frames');

// Verify colliders & Cycle 295 vehicle routes remain untouched
const colStats = MapApi.getColliderStats();
assert.equal(colStats.total, 509, `Collider total must remain 509 (506 - 3 subway kiosks + 6 props in freed space, cycle 488) (got ${colStats.total})`);
assert.equal(colStats.byGroup.world, 17, `World colliders must remain 17 (20 - 3 subway kiosks, cycle 488) (got ${colStats.byGroup.world})`);
assert.equal(colStats.byGroup.shop, 49, `Shop colliders must remain 49 (got ${colStats.byGroup.shop})`);
assert.equal(colStats.byGroup.props, 443, `Prop colliders must remain 443 (437 + 6 in freed kiosk space, cycle 488) (got ${colStats.byGroup.props})`);
assert.deepEqual(PropsApi.getPopulateStats().vehicles, [168, 97, 163, 120, 166, 94], 'Cycle 295 vehicle routes untouched');
// Cycle 433 (G2/G3): 350x350m Shibuya had only 28 route pedestrians
// outside the scramble, eight in each outer band, while ~82m villages
// carry 17-21. The expanded quotas must actually fill from real OSM
// routes, especially at the edges, without raising the draw budget.
const populateStats = PropsApi.getPopulateStats();
assert.deepEqual(populateStats.pedestriansByBand, [8, 12, 16, 16],
  `Cycle 433 pedestrian quotas by distance band (got ${JSON.stringify(populateStats.pedestriansByBand)})`);
assert.equal(PropsApi.getLivingStats().pedestrians, 67,
  'Cycle 433: 15 scramble + 52 route pedestrians');
assert.ok(populateStats.pedestrianSources.footway > 0, 'Cycle 433 footway pedestrians present');
assert.ok(populateStats.pedestrianSources.sidewalk > 0, 'Cycle 433 sidewalk pedestrians present');

// ---------------------------------------------------------------------------
// 2. ASAKUSA -> ROAD_ASAKUSA (+ ALL 4 ROADS) REAL-THREE TRANSITION TEST
// ---------------------------------------------------------------------------
const asGroup = new THREE.Group();
const roadGroup = new THREE.Group();
const roadFx = makeEl();

const asEntered = AsakusaApi.enter(asGroup, roadFx, { from: 'world' });
assert.ok(asEntered && asEntered.spawnPos, 'Asakusa enter succeeded');
const exitPos = AsakusaApi.RIVER_ROAD_EXIT;
const asUpd = AsakusaApi.update(0.016, 1.0, exitPos, { x: exitPos.x + 1, z: exitPos.z }, projectToScreen);
assert.ok(asUpd.nearest && asUpd.nearest.kind === 'zone_portal' && asUpd.nearest.portal.id === 'asakusa_to_road_asakusa',
  'Standing at Asakusa riverbank exit surfaces road_asakusa portal');
assert.equal(asUpd.nearest.portal.targetZone, 'road_asakusa');

// Transition Asakusa -> road_asakusa
AsakusaApi.clear(asGroup);
assert.equal(asGroup.children.length, 0, 'Asakusa cleared cleanly');

const rdEntered = RoadsApi.enter(roadGroup, roadFx, { zoneId: 'road_asakusa', from: 'asakusa' });
assert.ok(rdEntered && rdEntered.spawnPos && Number.isFinite(rdEntered.spawnPos.x) && Number.isFinite(rdEntered.spawnPos.z),
  'road_asakusa enter returned finite spawnPos');

// Verify spawn is outside return portal trigger radius (no re-trigger loop!)
const rdPortals = RoadsApi.getPortals();
const backToAsakusa = rdPortals.find((p) => p.targetZone === 'asakusa');
assert.ok(backToAsakusa, 'road_asakusa has return portal to asakusa');
const distToReturnPortal = Math.hypot(rdEntered.spawnPos.x - backToAsakusa.x, rdEntered.spawnPos.z - backToAsakusa.z);
assert.ok(distToReturnPortal > backToAsakusa.r,
  `road_asakusa spawn (${distToReturnPortal.toFixed(2)}m) must sit outside return portal radius (${backToAsakusa.r}m)`);

// Run 60 frames of road_asakusa update with REAL projectToScreen(vec3)
cam.position.set(rdEntered.spawnPos.x, 12, rdEntered.spawnPos.z + 18);
cam.lookAt(rdEntered.spawnPos.x, 1.6, rdEntered.spawnPos.z - 6);
cam.updateMatrixWorld();
for (let i = 0; i < 60; i++) {
  const upd = RoadsApi.update(0.016, i * 0.1, rdEntered.spawnPos, { x: rdEntered.spawnPos.x + 1.2, z: rdEntered.spawnPos.z }, projectToScreen);
  if (i === 0) {
    assert.equal(upd.nearest, null, 'Spawning on road_asakusa must not immediately trigger a portal');
  }
}
const visibleRoadLabels = rdPortals.filter((p) => p.labelEl && p.labelEl.style.display === 'block');
for (const p of visibleRoadLabels) {
  assert.ok(p.labelEl.style.left && p.labelEl.style.left.endsWith('px'), 'Road portal label sets style.left px for declutterWorldLabels');
  assert.ok(p.labelEl.style.top && p.labelEl.style.top.endsWith('px'), 'Road portal label sets style.top px for declutterWorldLabels');
}
const roadStats = measureGroup(roadGroup);
assert.equal(roadStats.badVals, 0, 'road_asakusa has zero NaN positions/matrices');
RoadsApi.clear(roadGroup);

// Smoke-test all remaining road zones with real THREE + real projectToScreen
for (const roadId of RoadsApi.ROAD_IDS) {
  const g = new THREE.Group();
  const res = RoadsApi.enter(g, roadFx, { zoneId: roadId, from: 'outskirts' });
  cam.position.set(res.spawnPos.x, 12, res.spawnPos.z + 18);
  cam.lookAt(res.spawnPos.x, 1.6, res.spawnPos.z);
  cam.updateMatrixWorld();
  RoadsApi.update(0.016, 0.5, res.spawnPos, { x: res.spawnPos.x + 1, z: res.spawnPos.z }, projectToScreen);
  assert.equal(measureGroup(g).badVals, 0, `${roadId} has zero NaN values`);
  RoadsApi.clear(g);
}

// ---------------------------------------------------------------------------
// 3. CYCLE 337 ROAD REGRESSION: all 4 walking roads, both entry ends,
//    real THREE. User reported empty roads + frozen camera: assert each
//    road builds visible meshes, the player can actually walk (collision
//    resolve + update frames, no throw), portals surface at the far end,
//    walking gates are open with a fully locked profile, and the
//    spawn-relative camera yaw (spawnYaw + PI, game.js enterZone) puts
//    the camera BEHIND the player facing along the road.
// ---------------------------------------------------------------------------
const lockedStudy = { isZoneUnlocked: () => false, profile: { unlockedZones: [] } };
for (const town of ['asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
  assert.equal(RoadsApi.evaluateUnlockGate(town, lockedStudy).allowed, true,
    `walking into ${town} must be allowed while fast-travel locked`);
}
const roadEntries = [
  ['road_asakusa', 'outskirts'], ['road_asakusa', 'asakusa'],
  ['road_kaido', 'outskirts'], ['road_kaido', 'kyoto'], ['road_kaido', 'osaka'],
  ['road_kaido', 'road_okinawa_port'], ['road_kaido', 'road_sapporo_snow'],
  ['road_okinawa_port', 'road_kaido'], ['road_okinawa_port', 'osaka'], ['road_okinawa_port', 'okinawa'],
  ['road_sapporo_snow', 'road_kaido'], ['road_sapporo_snow', 'sapporo']
];
const roadWalkStats = {};
for (const [zoneId, from] of roadEntries) {
  const g = new THREE.Group();
  g.visible = true;
  const res = RoadsApi.enter(g, roadFx, { zoneId, from });
  assert.ok(res && res.spawnPos && Number.isFinite(res.spawnYaw), `${zoneId} from ${from}: spawn+yaw`);
  const stats = measureGroup(g);
  assert.ok(stats.draws >= 20, `${zoneId} from ${from}: builds visible scene (draws=${stats.draws})`);
  assert.equal(stats.badVals, 0, `${zoneId} from ${from}: zero NaN`);
  for (const p of RoadsApi.getPortals()) {
    assert.equal(p.requiresUnlock, null, `${zoneId} portal ${p.id} must not be unlock-gated`);
  }
  // Camera behind player: camYaw = spawnYaw + PI (game.js cycle 337).
  const camYaw = res.spawnYaw + Math.PI;
  const camPos = {
    x: res.spawnPos.x + Math.sin(camYaw) * 14,
    z: res.spawnPos.z + Math.cos(camYaw) * 14
  };
  const facing = { x: Math.sin(res.spawnYaw), z: Math.cos(res.spawnYaw) };
  const toCam = { x: camPos.x - res.spawnPos.x, z: camPos.z - res.spawnPos.z };
  assert.ok(facing.x * toCam.x + facing.z * toCam.z < 0,
    `${zoneId} from ${from}: camera must sit behind player facing`);
  cam.position.set(camPos.x, 12, camPos.z);
  cam.lookAt(res.spawnPos.x, 1.6, res.spawnPos.z);
  cam.updateMatrixWorld();
  // Walk forward along facing for 240 frames through real collision+update.
  const player = { x: res.spawnPos.x, z: res.spawnPos.z, yaw: res.spawnYaw };
  const start = { ...player };
  let nearest = null;
  for (let i = 0; i < 240; i++) {
    const r = RoadsApi.resolveCollision(
      player.x + facing.x * 13.8 / 60, player.z + facing.z * 13.8 / 60);
    player.x = r.x; player.z = r.z;
    const upd = RoadsApi.update(1 / 60, i / 60, player, { x: player.x + 1, z: player.z }, projectToScreen);
    if (upd.nearest) nearest = upd.nearest;
  }
  const moved = Math.hypot(player.x - start.x, player.z - start.z);
  assert.ok(moved > 20, `${zoneId} from ${from}: player walks (moved=${moved.toFixed(1)}m)`);
  roadWalkStats[`${zoneId}<-${from}`] = { draws: stats.draws, moved: +moved.toFixed(1), nearest: nearest ? nearest.kind : null };
  RoadsApi.clear(g);
  assert.equal(g.children.length, 0, `${zoneId} clear empties group`);
}

console.log('test-shibuya-perf: PASS');
console.log('road walk stats:', JSON.stringify(roadWalkStats));
console.log('shibuya real-THREE stats:', JSON.stringify({ ...shibuyaStats, buildMs }));
console.log('shibuya full incl NPC stats:', JSON.stringify(fullStats));
console.log('npc inst stats:', JSON.stringify(npcStats));
console.log('road_asakusa real-THREE stats:', JSON.stringify(roadStats));
