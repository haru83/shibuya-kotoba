#!/usr/bin/env node
// Cycle 372 (user feedback): Kyoto Arashiyama west expansion —
// playable width, district content density, collision and draw-call budget.
// Winter Airport Counter flight ticket unlock quest, shop category rules, Hokkaido
// dialect contrast quizzes, pedestrian 0-overlap (vs Shibuya/Harajuku/Asakusa/Kyoto/
// Osaka/Okinawa), Snow Trail road gate (road_sapporo_snow), and 15F Ice Cave dungeon.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
const gearSrc = readFileSync(join(root, 'game', 'js', 'avatar-gear.js'), 'utf8');
const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
const rpgDataSrc = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const roadsSrc = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
const osSrc = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
const okSrc = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
const spSrc = readFileSync(join(root, 'game', 'js', 'sapporo-system.js'), 'utf8');
const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
const keigoData = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
const wardrobeData = JSON.parse(readFileSync(join(root, 'game', 'data', 'wardrobe.json'), 'utf8'));
const keigoById = new Map(keigoData.map((l) => [l.id, l]));

// Minimal THREE + Toon + DOM + localStorage mock
class MockVec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = s; this.y = s; this.z = s; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
}
class MockObj {
  constructor() {
    this.children = [];
    this.position = new MockVec3();
    this.rotation = new MockVec3();
    this.scale = new MockVec3(1, 1, 1);
    this.matrix = {};
    this.visible = true;
    this.parent = null;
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
  clone() { return new MockObj(); }
  updateMatrix() { this.matrix = { x: this.position.x, z: this.position.z }; }
  traverse(fn) { fn(this); for (const c of this.children) if (c && c.traverse) c.traverse(fn); }
}
class MockMesh extends MockObj {
  constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; this.isMesh = true; }
  clone() { return new MockMesh(this.geometry, this.material); }
}
class MockInstancedMesh extends MockObj {
  constructor(geo, mat, count) {
    super();
    this.geometry = geo; this.material = mat; this.count = count;
    this.isInstancedMesh = true;
    this.instanceMatrix = { needsUpdate: false };
    this.instanceColor = { needsUpdate: false };
  }
  setMatrixAt(i, m) { (this._mats ||= [])[i] = m; }
  setColorAt() {}
}
class MockPoints extends MockObj {
  constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; this.isPoints = true; }
}
class MockLight extends MockObj {
  constructor(color, intensity, dist, decay) {
    super();
    this.color = { hex: color, setHex(h) { this.hex = h; } };
    this.intensity = intensity;
    this.distance = dist;
    this.decay = decay;
    this.isPointLight = true;
  }
}
class MockGeo {
  constructor() { this.attributes = {}; }
  setAttribute(k, v) { this.attributes[k] = v; }
  setIndex() {}
  computeBoundingSphere() {}
  dispose() {}
}
class MockMat {
  constructor(opts = {}) {
    Object.assign(this, opts);
    this.color = { hex: opts.color || 0xffffff, setHex(h) { this.hex = h; }, lerp() {} };
    this.emissive = { hex: 0, getHex() { return this.hex; }, setHex(h) { this.hex = h; }, lerp() {} };
  }
  clone() { return new MockMat({ color: this.color.hex }); }
  dispose() {}
}
class MockColor {
  constructor(h = 0) { this.hex = h; }
  setHex(h) { this.hex = h; return this; }
  multiplyScalar() { return this; }
}

const mockCtx = {
  fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', lineJoin: '', font: '', textAlign: '', globalAlpha: 1,
  fillRect() {}, strokeRect() {}, clearRect() {}, drawImage() {},
  beginPath() {}, closePath() {}, arc() {}, fill() {}, stroke() {},
  moveTo() {}, lineTo() {}, fillText() {}, save() {}, restore() {}, translate() {}, rotate() {}, clip() {},
  createRadialGradient: () => ({ addColorStop() {} })
};
const mockEl = () => ({
  style: {}, className: '', innerHTML: '', width: 0, height: 0,
  children: [], parentNode: null,
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
  removeChild(c) { c.parentNode = null; },
  addEventListener() {},
  getContext: () => mockCtx,
  classList: { add() {}, remove() {}, toggle() {} }
});

const storage = new Map();
const localStorageStub = {
  get length() { return storage.size; },
  key: (i) => [...storage.keys()][i] ?? null,
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => { storage.delete(k); }
};

globalThis.document = { createElement: () => mockEl() };
globalThis.localStorage = localStorageStub;
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init) { this.type = type; this.detail = init ? init.detail : null; }
};
globalThis.window = {
  localStorage: localStorageStub,
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {},
  THREE: {
    Group: MockObj,
    Object3D: MockObj,
    Mesh: MockMesh,
    InstancedMesh: MockInstancedMesh,
    Points: MockPoints,
    PointLight: MockLight,
    Color: MockColor,
    Vector3: MockVec3,
    BufferGeometry: MockGeo,
    BufferAttribute: class {
      constructor(arr, n) { this.array = arr; this.itemSize = n; }
      setXYZ() {}
      setXY() {}
    },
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
    MeshToonMaterial: MockMat,
    MeshBasicMaterial: MockMat,
    PointsMaterial: MockMat,
    CanvasTexture: class {
      constructor() { this.colorSpace = ''; this.repeat = { set() {} }; }
      dispose() {}
    },
    DoubleSide: 2,
    RepeatWrapping: 1,
    SRGBColorSpace: 'srgb'
  },
  KotobaToon: {
    getToonGradient: () => ({}),
    toonMat: () => new MockMat(),
    makeContactShadow: () => new MockMesh(new MockGeo(), new MockMat()),
    addOutline: (m) => { const o = new MockMesh(m.geometry, new MockMat()); m.add(o); return o; },
    makeOutlinedMesh: (geo) => { const m = new MockMesh(geo, new MockMat()); m.add(new MockMesh(geo, new MockMat())); return m; },
    disposeTree() {},
    decayFactor: (base, dt) => Math.pow(base, dt * 60),
    rateDampFactor: (rate, dt) => 1 - Math.pow(1 - rate / 60, dt * 60)
  },
  KotobaData: {
    elements: [
      { id: 'fire', kanji: '火' },
      { id: 'ice', kanji: '氷' },
      { id: 'thunder', kanji: '雷' },
      { id: 'wind', kanji: '風' }
    ]
  },
  ShibuyaAssets: null
};

// Seed legacy RPG save (pre-Sapporo: shibuya + fushimi + dotonbori + okinawa) BEFORE loading quest-system
const legacyRpgSave = {
  version: 2,
  inventory: { onigiri: 4, yakusou: 5, kinoko: 5 },
  ownedWeapons: ['bokuto', 'take_katana'],
  equippedWeapon: 'take_katana',
  activeQuests: {},
  completedQuests: ['m1_yoyogi_herbs'],
  maxFloorReached: 14,
  unlockedElevators: [1, 5, 10],
  dungeonProgress: {
    shibuya: { maxFloorReached: 14, unlockedElevators: [1, 5, 10], bossDefeated: false },
    fushimi: { maxFloorReached: 8, unlockedElevators: [1, 5], bossDefeated: false },
    dotonbori: { maxFloorReached: 10, unlockedElevators: [1, 5, 10], bossDefeated: false },
    okinawa: { maxFloorReached: 8, unlockedElevators: [1, 4, 8], bossDefeated: false }
  },
  stats: { totalKills: 120, totalGathered: 42, floorsCleared: 28 }
};
storage.set('kotoba_shibuya_rpg_v1', JSON.stringify(legacyRpgSave));

// Load modules in browser boot order
new Function('window', zoneSrc)(globalThis.window);
new Function('window', gearSrc)(globalThis.window);
new Function('window', studySrc)(globalThis.window);
new Function('window', rpgDataSrc)(globalThis.window);
new Function('window', questSrc)(globalThis.window);
new Function('window', dungeonSrc)(globalThis.window);
new Function('window', roadsSrc)(globalThis.window);
new Function('window', hjSrc)(globalThis.window);
new Function('window', asSrc)(globalThis.window);
new Function('window', kySrc)(globalThis.window);
new Function('window', osSrc)(globalThis.window);
new Function('window', okSrc)(globalThis.window);
new Function('window', spSrc)(globalThis.window);

const Zones = globalThis.window.KotobaZones;
const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
const Dng = globalThis.window.ShibuyaDungeon;
const Roads = globalThis.window.ShibuyaRoads;
const Hj = globalThis.window.ShibuyaHarajuku;
const As = globalThis.window.ShibuyaAsakusa;
const Ky = globalThis.window.ShibuyaKyoto;
const Os = globalThis.window.ShibuyaOsaka;
const Ok = globalThis.window.ShibuyaOkinawa;
const Sp = globalThis.window.ShibuyaSapporo;


// Collect world-space instance/mesh points for a built zone.
function zonePoints(Z) {
  const g = new MockObj();
  Z.enter(g, mockEl());
  const pts = [];
  const walk = (o, px, pz) => {
    const x = px + (o.position ? o.position.x : 0);
    const z = pz + (o.position ? o.position.z : 0);
    if (o.isInstancedMesh && o._mats) {
      for (const m of o._mats) if (m) pts.push({ x: x + (m.x || 0), z: z + (m.z || 0) });
    } else if (o.isMesh) pts.push({ x, z });
    for (const c of o.children || []) walk(c, x, z);
  };
  walk(g, 0, 0);
  const stats = Z.getStats();
  Z.clear(g);
  return { pts, stats };
}
const near = (pts, x, z, r = 2.5) => pts.some((p) => Math.hypot(p.x - x, p.z - z) <= r);

const { pts, stats } = zonePoints(Ky);
assert.ok(stats.approxDrawCalls <= 150, `draw calls ${stats.approxDrawCalls} <= 150`);
assert.equal(stats.npcCount, 18, '18 NPCs incl. Higashiyama tanuki (cycle 463)');
assert.equal(stats.pedCount, 47, '47 pedestrians incl. Higashiyama 6 + edge lanes 24 (cycles 529/535/544/551)');
// District content exists across the new street, not just at its mouth
for (const [x, z] of [[-37.2, 26], [-44.8, 19], [-37.4, 9], [-44.6, -5], [-37.2, -26], [-44.8, -33], [-41, 38.8]]) {
  assert.ok(near(pts, x, z, 3), `arashiyama prop instance near (${x},${z})`);
}
// Bounds reach the district; lane/connectors/bridge walkable, shops solid
Ky.enter(new MockObj(), mockEl()); // zonePoints cleared colliders
const meta = Ky.getMetadata();
assert.equal(meta.bounds.minX, -56, 'playable minX expanded to -56');
const lane = Ky.resolveCollision(-41, 0);
assert.ok(Math.abs(lane.x + 41) < 0.01 && Math.abs(lane.z) < 0.01, 'arashiyama lane centre walkable');
const south = Ky.resolveCollision(-28, 25.5);
assert.ok(Math.abs(south.x + 28) < 0.01, 'south connector walkable');
const north = Ky.resolveCollision(-28, -16);
assert.ok(Math.abs(north.x + 28) < 0.01, 'north connector walkable');
const bridge = Ky.resolveCollision(-54, 35);
assert.ok(Math.abs(bridge.x + 54) < 0.01 && Math.abs(bridge.z - 35) < 0.01, 'togetsukyo bridge walkable to viewpoint');
const river = Ky.resolveCollision(-54, 10);
assert.ok(river.x >= -53, 'katsura river blocks movement off-bridge');
const wall = Ky.resolveCollision(-49.2, 5);
assert.ok(Math.hypot(wall.x + 49.2, wall.z - 5) > 1, 'west shopfront row blocks movement');
const gate = Ky.resolveCollision(-35.0, -27);
assert.ok(Math.hypot(gate.x + 35.2, gate.z + 27) > 0.5, 'garden gate pillar blocks movement');
const clamped = Ky.resolveCollision(-80, 0);
assert.ok(clamped.x >= -56, 'west bound clamps at -56');
const ids = meta.npcs.map((n) => n.id);
for (const id of ['ky_boatman', 'ky_tofu_staff', 'ky_kitsune']) {
  assert.ok(ids.includes(id), `npc ${id} registered`);
}
console.log(`test-kyoto-expansion: PASS (${stats.approxDrawCalls} draw calls)`);
