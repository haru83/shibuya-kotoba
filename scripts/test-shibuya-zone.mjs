#!/usr/bin/env node
// Standalone Node stub test for Cycle 328 Shibuya photo-accurate detail re-render.
// Measures draw calls (mesh / instanced / drawCalls / maxTexturePx / glbBytes)
// using the real OSM, shop, and NPC data, and asserts all 4 Shibuya landmarks,
// zero real brand signs on landmark textures, zero collider/vehicle regressions,
// and intact ShibuyaMap + ShibuyaProps APIs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const osm = JSON.parse(readFileSync(join(root, 'game', 'data', 'shibuya_osm.json'), 'utf8'));
const shops = JSON.parse(readFileSync(join(root, 'game', 'data', 'shibuya_shops.json'), 'utf8'));
const npcs = JSON.parse(readFileSync(join(root, 'game', 'data', 'shibuya_npcs.json'), 'utf8'));
const mapSrc = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');

class MockVec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = s; this.y = s; this.z = s; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
}
class MockMatrix4 {
  makeTranslation() { return this; }
  compose() { return this; }
}
class MockColor {
  constructor(h = 0xffffff) { this.hex = h; }
  setHex(h) { this.hex = h; return this; }
}
class MockObj {
  constructor() {
    this.children = [];
    this.position = new MockVec3();
    this.rotation = new MockVec3();
    this.scale = new MockVec3(1, 1, 1);
    this.matrix = new MockMatrix4();
    this.visible = true;
    this.parent = null;
    this.userData = {};
  }
  add(...items) {
    for (const it of items) {
      if (it) { it.parent = this; this.children.push(it); }
    }
    return this;
  }
  remove(item) {
    const i = this.children.indexOf(item);
    if (i >= 0) { this.children.splice(i, 1); if (item) item.parent = null; }
  }
  clone() {
    const o = new this.constructor();
    o.geometry = this.geometry;
    o.material = this.material;
    o.isMesh = this.isMesh;
    o.isInstancedMesh = this.isInstancedMesh;
    o.isLineSegments = this.isLineSegments;
    o.isPoints = this.isPoints;
    for (const c of this.children) o.add(c.clone());
    return o;
  }
  updateMatrix() {}
  traverse(fn) {
    fn(this);
    for (const c of this.children) if (c && c.traverse) c.traverse(fn);
  }
}
class MockMesh extends MockObj {
  constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; this.isMesh = true; }
}
class MockInstancedMesh extends MockObj {
  constructor(geo, mat, count) {
    super();
    this.geometry = geo;
    this.material = mat;
    this.count = count;
    this.isInstancedMesh = true;
    this.instanceMatrix = { needsUpdate: false };
    this.instanceColor = { needsUpdate: false };
  }
  setMatrixAt() {}
  setColorAt() {}
}
class MockLineSegments extends MockObj {
  constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; this.isLineSegments = true; }
}
class MockPoints extends MockObj {
  constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; this.isPoints = true; }
}
class MockGeo {
  constructor() { this.attributes = {}; }
  setAttribute(k, v) { this.attributes[k] = v; }
  rotateX() { return this; }
  rotateY() { return this; }
  rotateZ() { return this; }
  translate() { return this; }
  scale() { return this; }
  dispose() {}
}
class MockMat {
  constructor(opts = {}) {
    Object.assign(this, opts);
    this.color = new MockColor(opts.color !== undefined ? opts.color : 0xffffff);
    this.emissive = new MockColor(opts.emissive || 0x000000);
    this.opacity = opts.opacity !== undefined ? opts.opacity : 1;
  }
  clone() { return new MockMat(this); }
}
class MockShape {
  moveTo() {}
  lineTo() {}
  closePath() {}
}

const createdTextures = [];
const makeCtx = (ownerCanvas) => ({
  fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', lineJoin: '',
  font: '', textAlign: '', textBaseline: '', globalAlpha: 1,
  fillRect() {}, strokeRect() {}, clearRect() {}, drawImage() {},
  beginPath() {}, closePath() {}, arc() {}, ellipse() {}, fill() {}, stroke() {},
  moveTo() {}, lineTo() {}, save() {}, restore() {}, translate() {}, rotate() {},
  clip() {}, setLineDash() {},
  fillText(txt) {
    ownerCanvas._texts.push(String(txt));
  },
  createRadialGradient: () => ({ addColorStop() {} }),
  createLinearGradient: () => ({ addColorStop() {} })
});
const makeEl = () => {
  const el = {
    style: {}, className: '', innerHTML: '', width: 0, height: 0,
    children: [], parentNode: null, _texts: [],
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) { c.parentNode = null; },
    addEventListener() {},
    classList: { add() {}, remove() {}, toggle() {} }
  };
  el.getContext = () => makeCtx(el);
  return el;
};

globalThis.document = { createElement: () => makeEl(), getElementById: () => makeEl() };
globalThis.window = {
  THREE: {
    Group: MockObj,
    Object3D: MockObj,
    Mesh: MockMesh,
    InstancedMesh: MockInstancedMesh,
    LineSegments: MockLineSegments,
    Points: MockPoints,
    Vector3: MockVec3,
    Matrix4: MockMatrix4,
    Color: MockColor,
    Shape: MockShape,
    BufferGeometry: MockGeo,
    BufferAttribute: class { constructor(a, n) { this.array = a; this.itemSize = n; } },
    PlaneGeometry: MockGeo,
    BoxGeometry: MockGeo,
    CylinderGeometry: MockGeo,
    SphereGeometry: MockGeo,
    ConeGeometry: MockGeo,
    TorusGeometry: MockGeo,
    CircleGeometry: MockGeo,
    RingGeometry: MockGeo,
    OctahedronGeometry: MockGeo,
    DodecahedronGeometry: MockGeo,
    CapsuleGeometry: MockGeo,
    ExtrudeGeometry: MockGeo,
    EdgesGeometry: MockGeo,
    MeshToonMaterial: MockMat,
    MeshBasicMaterial: MockMat,
    LineBasicMaterial: MockMat,
    PointsMaterial: MockMat,
    CanvasTexture: class {
      constructor(c) {
        this.canvas = c;
        this.width = c ? c.width : 0;
        this.height = c ? c.height : 0;
        this.repeat = { set() {} };
        createdTextures.push({ w: this.width, h: this.height, texts: c ? c._texts.slice() : [] });
      }
    },
    DoubleSide: 2,
    FrontSide: 0,
    BackSide: 1,
    RepeatWrapping: 1,
    AdditiveBlending: 2,
    SRGBColorSpace: 'srgb'
  },
  KotobaToon: {
    getToonGradient: () => ({}),
    toonMat: (c, o) => new MockMat(Object.assign({ color: c }, o)),
    makeContactShadow: () => new MockMesh(new MockGeo(), new MockMat({ transparent: true, opacity: 0.65 })),
    addOutline: (m) => { const o = new MockMesh(m.geometry, new MockMat()); m.add(o); return o; },
    makeOutlinedMesh: (g, c) => {
      const m = new MockMesh(g, new MockMat({ color: c }));
      m.add(new MockMesh(g, new MockMat()));
      return m;
    },
    buildShibaCompanion3D: () => {
      const r = new MockObj();
      for (let i = 0; i < 14; i++) r.add(new MockMesh(new MockGeo(), new MockMat()));
      return { root: r };
    },
    decayFactor: (base, dt) => Math.pow(base, dt * 60),
    rateDampFactor: (rate, dt) => 1 - Math.pow(1 - rate / 60, dt * 60)
  },
  KotobaStudy: { db: { shops } },
  ShibuyaAssets: null
};

vm.runInThisContext(mapSrc);
vm.runInThisContext(propsSrc);

const MapApi = globalThis.window.ShibuyaMap;
const PropsApi = globalThis.window.ShibuyaProps;
assert.ok(MapApi && PropsApi, 'ShibuyaMap and ShibuyaProps must mount on window');

// Build complete Shibuya scene
const worldGroup = new MockObj();
const spots = MapApi.buildWorldFromOsm(worldGroup, osm);
assert.ok(spots && spots.hachikoPos && spots.signPos && spots.questBoardPos, 'buildWorldFromOsm returns all landmark spots');

const landmarkTexEnd = createdTextures.length;
const shopEntries = MapApi.buildShopfronts(worldGroup, shops);
assert.equal(shopEntries.length, shops.length, 'All 15 shopfronts built');

const propTexStart = createdTextures.length;
PropsApi.populate(worldGroup, osm, npcs, makeEl());
const landmarkAndPropTexts = [
  ...createdTextures.slice(0, landmarkTexEnd).flatMap((t) => t.texts),
  ...createdTextures.slice(propTexStart).flatMap((t) => t.texts)
];

// ---------------------------------------------------------------------------
// 1. DRAW CALLS & TEXTURE BUDGET (BEFORE baseline: 6096 drawCalls)
// ---------------------------------------------------------------------------
let mesh = 0, instanced = 0, lineSegments = 0, points = 0;
let hachikoGroup = null, stationTrain = null, centerGaiLanterns = null;
worldGroup.traverse((o) => {
  if (o.isInstancedMesh) instanced++;
  else if (o.isMesh) mesh++;
  else if (o.isLineSegments) lineSegments++;
  else if (o.isPoints) points++;
  if (o.userData && o.userData.isHachikoMonument) hachikoGroup = o;
  if (o.userData && o.userData.isStationTrain) stationTrain = o;
  if (o.userData && o.userData.isCenterGaiLanterns) centerGaiLanterns = o;
});
const drawCalls = mesh + instanced + lineSegments + points;
const BASELINE_DRAW_CALLS = 6096;
assert.ok(drawCalls < BASELINE_DRAW_CALLS, `Draw calls must decrease (got ${drawCalls} vs baseline ${BASELINE_DRAW_CALLS})`);
assert.ok(instanced >= 35, `Expected >= 35 InstancedMeshes from static prop & landmark batching, got ${instanced}`);

// All non-ground canvas textures (all landmark/shop/prop textures) must be <= 512px
// (The first 2 textures are the pre-existing 2048x2048 full-map OSM ground day/night canvases.)
const nonGroundTextures = createdTextures.slice(2);
const maxTexturePx = Math.max(0, ...nonGroundTextures.map((t) => Math.max(t.w, t.h)));
assert.ok(maxTexturePx <= 512, `All landmark/prop textures must be <= 512px, got ${maxTexturePx}`);
const propTextures = createdTextures.slice(propTexStart);
const maxPropTexturePx = Math.max(0, ...propTextures.map((t) => Math.max(t.w, t.h)));
assert.ok(maxPropTexturePx <= 512, `All prop textures must be <= 512px, got ${maxPropTexturePx}`);

// ---------------------------------------------------------------------------
// 2. FEATURE ASSERTIONS FOR ALL 4 LANDMARKS
// ---------------------------------------------------------------------------
// 2a. Scramble Crossing: 5 crosswalks (1 iconic diagonal), 6 billboards, synchronized all-green signals
const landmarkAllText = landmarkAndPropTexts.join(' | ');
assert.ok(landmarkAllText.includes('渋谷スクランブル'), 'Scramble media screen title drawn');
assert.ok(landmarkAllText.includes('ファッション'), 'Scramble billboard fashion copy drawn');
assert.ok(landmarkAllText.includes('カラオケ · 音楽'), 'Scramble billboard karaoke/music copy drawn');
assert.ok(landmarkAllText.includes('ゲーム · 音楽'), 'Scramble billboard arcade/music copy drawn');
assert.ok(landmarkAllText.includes('ラーメン · グルメ'), 'Scramble billboard gourmet copy drawn');
assert.ok(landmarkAllText.includes('歩車分離 · 渋谷'), 'Scramble crossing all-way placard drawn');

// Zero real brand names on upgraded/new landmark & prop textures
for (const forbidden of ['QFRONT', 'TSUTAYA', 'Starbucks', 'STARBUCKS', '109', 'JR 渋谷駅', 'Hikarie', 'YAMANOTE']) {
  assert.ok(!landmarkAllText.includes(forbidden), `Landmark/prop canvas texture must not include real brand "${forbidden}"`);
}

// 2b. Hachiko Monument: detailed Akita + shiny golden-bronze paws/muzzle + 忠犬ハチ公 plaque
assert.ok(hachikoGroup, 'Hachiko monument group mounted');
let hasShinyBronze = false;
hachikoGroup.traverse((o) => {
  if (o.isMesh && o.material && o.material.color && o.material.color.hex === 0xd4a652) hasShinyBronze = true;
});
assert.ok(hasShinyBronze, 'Hachiko monument must include polished shiny bronze paws/muzzle material');
assert.ok(landmarkAllText.includes('忠犬ハチ公'), 'Hachiko inscription plaque drawn');

// 2c. Center Gai: upgraded arch, continuous shop row, blade signs, overhead lanterns
assert.ok(landmarkAllText.includes('渋谷センター街'), 'Center Gai entrance arch drawn');
assert.ok(landmarkAllText.includes('ようこそ センター街'), 'Center Gai arch crest drawn');
assert.ok(centerGaiLanterns && centerGaiLanterns.count >= 36, 'Center Gai overhead string lanterns mounted');

// 2d. Shibuya Station: exit signage, elevated viaduct + animated generic commuter train
assert.ok(landmarkAllText.includes('渋谷駅 ハチ公口'), 'Shibuya Station Hachiko Exit sign drawn');
assert.ok(stationTrain, 'Elevated Shibuya Station commuter train mounted');
PropsApi.update(0.016, 1.0, { x: 0, z: 6 });
const trainZMove = stationTrain.position.z;
PropsApi.update(0.016, 12.0, { x: 0, z: 6 });
const trainZDwell = stationTrain.position.z;
PropsApi.update(0.016, 20.0, { x: 0, z: 6 });
const trainZDepart = stationTrain.position.z;
assert.ok(trainZMove < 40 && trainZDwell === 48 && trainZDepart > 55,
  `Commuter train must glide into platform, pause at z=48, and depart (got ${trainZMove.toFixed(1)}, ${trainZDwell}, ${trainZDepart.toFixed(1)})`);

// Time-of-day visuals & night transition
MapApi.setTimeOfDayVisuals('night');
PropsApi.setTimeOfDay('night', 'clear');
MapApi.setTimeOfDayVisuals('day');
PropsApi.setTimeOfDay('day', 'clear');

// ---------------------------------------------------------------------------
// 3. HARD CONSTRAINTS: COLLIDERS & CYCLE 295 VEHICLE ROUTES UNTOUCHED
// ---------------------------------------------------------------------------
const colStats = MapApi.getColliderStats();
assert.equal(colStats.total, 509, `Collider total must remain 509 (506 - 3 subway kiosks + 6 props, cycle 488) (got ${colStats.total})`);
assert.equal(colStats.byGroup.world, 17, `World colliders must remain 17 (20 - 3 subway kiosks, cycle 488) (got ${colStats.byGroup.world})`);
assert.equal(colStats.byGroup.shop, 49, `Shop colliders must remain 49 (got ${colStats.byGroup.shop})`);
assert.equal(colStats.byGroup.props, 443, `Prop colliders must remain 443 (437 + 6 in freed kiosk space, cycle 488) (got ${colStats.byGroup.props})`);

const popStats = PropsApi.getPopulateStats();
assert.deepEqual(popStats.vehicles, [168, 97, 163, 120, 166, 94], 'Cycle 295 vehicle routes must remain unchanged');
assert.equal(MapApi.isPedestrianZone(0, 0, 0), true, 'Scramble crossing remains pedestrian zone');
assert.equal(MapApi.isPedestrianZone(18, 46, 0), true, 'Hachiko Square remains pedestrian zone');

const summary = {
  mesh,
  instanced,
  lineSegments,
  points,
  drawCalls,
  baselineDrawCalls: BASELINE_DRAW_CALLS,
  maxTexturePx,
  glbBytes: 0
};
console.log('test-shibuya-zone: PASS');
console.log('scene stats:', JSON.stringify(summary));
