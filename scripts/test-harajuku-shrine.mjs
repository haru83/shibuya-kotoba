#!/usr/bin/env node
// Cycle 301 standalone Node stub test for Harajuku detail enrichment:
// verifies Ema wish list, Omikuji weighted table, once-per-KST-day limit,
// bad-fortune tying ("結んで帰る"), save persistence, and mock-THREE scene draw-call budget.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');

// Minimal THREE + Toon + DOM mock to test pure logic AND measure scene draw calls without a browser.
class MockVec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = s; this.y = s; this.z = s; return this; }
}
class MockObj {
  constructor() {
    this.children = [];
    this.position = new MockVec3();
    this.rotation = new MockVec3();
    this.scale = new MockVec3(1, 1, 1);
    this.matrix = {};
  }
  add(...items) { this.children.push(...items); return this; }
  remove(item) { const i = this.children.indexOf(item); if (i >= 0) this.children.splice(i, 1); }
  clone() { return new MockObj(); }
  updateMatrix() {}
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
  setMatrixAt() {}
  setColorAt() {}
}
class MockPoints extends MockObj {
  constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; this.isPoints = true; }
}
class MockGeo {
  setAttribute() {}
}
const mockCtx = {
  fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', font: '', textAlign: '',
  fillRect() {}, strokeRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
  moveTo() {}, lineTo() {}, fillText() {},
  createRadialGradient: () => ({ addColorStop() {} })
};
const mockEl = () => ({
  style: {}, className: '', innerHTML: '', width: 0, height: 0,
  children: [], parentNode: null,
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
  removeChild(c) { c.parentNode = null; },
  addEventListener() {},
  getContext: () => mockCtx,
  classList: { toggle() {} }
});

globalThis.document = { createElement: () => mockEl() };
globalThis.window = {
  THREE: {
    Group: MockObj,
    Object3D: MockObj,
    Mesh: MockMesh,
    InstancedMesh: MockInstancedMesh,
    Points: MockPoints,
    Color: class { setHex() { return this; } },
    Vector3: MockVec3,
    BufferGeometry: MockGeo,
    BufferAttribute: class {},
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
    MeshToonMaterial: class {},
    MeshBasicMaterial: class {},
    PointsMaterial: class {},
    CanvasTexture: class { constructor() { this.colorSpace = ''; } },
    DoubleSide: 2,
    SRGBColorSpace: 'srgb'
  },
  KotobaToon: {
    getToonGradient: () => ({}),
    toonMat: () => ({}),
    makeContactShadow: () => new MockMesh(new MockGeo(), {}),
    addOutline: (m) => { const o = new MockMesh(m.geometry, {}); m.add(o); return o; },
    makeOutlinedMesh: (geo) => { const m = new MockMesh(geo, {}); m.add(new MockMesh(geo, {})); return m; }
  }
};

eval(hjSrc);
const Hj = globalThis.window.ShibuyaHarajuku;
assert.ok(Hj, 'ShibuyaHarajuku should mount on window');

// 1. Metadata & data-table checks
const meta = Hj.getMetadata();
assert.equal(meta.emaWishes.length, 4, 'Expected 4 ema wishes');
assert.equal(new Set(meta.emaWishes.map((w) => w.id)).size, 4, 'Ema wish IDs must be unique');
assert.equal(meta.omikujiTable.length, 6, 'Expected 6 omikuji grades');
const weightSum = meta.omikujiTable.reduce((s, f) => s + f.weight, 0);
assert.equal(weightSum, 100, 'Omikuji weights should sum to 100');
assert.deepEqual(
  meta.omikujiTable.map((f) => f.gradeJp),
  ['大吉', '中吉', '小吉', '吉', '末吉', '凶'],
  'Omikuji grades should cover 大吉 through 凶'
);
assert.equal(meta.cosplayPedLines.length, 6, 'Expected 6 cosplay ped lines');
assert.equal(meta.mangaReaders.length, 3, 'Expected 3 seated manga readers');

// 2. Deterministic pickOmikuji covers all 6 grades across [0, 1)
const seenGrades = new Set();
for (const sample of [0.0, 0.15, 0.2, 0.4, 0.65, 0.85, 0.95]) {
  seenGrades.add(Hj.pickOmikuji(() => sample).gradeJp);
}
assert.equal(seenGrades.size, 6, 'All 6 omikuji grades must be reachable');

// 3. Ema wish persistence + invalid wish guard + cap at 24
let saves = 0;
const mockStudy = { profile: {}, saveProfile: () => { saves++; } };
assert.equal(Hj.hangEmaWish('invalid_id', { study: mockStudy }).ok, false);
const r1 = Hj.hangEmaWish('goukaku', { study: mockStudy, dateStr: '2026-12-23' });
const r2 = Hj.hangEmaWish('ryouen', { study: mockStudy, dateStr: '2026-12-23' });
assert.equal(r1.ok, true);
assert.equal(r2.totalHung, 2);
assert.deepEqual(r2.hungIds, ['goukaku', 'ryouen']);
assert.equal(saves, 2);
for (let i = 0; i < 30; i++) {
  Hj.hangEmaWish('kenkou', { study: mockStudy, dateStr: '2026-12-23' });
}
assert.equal(mockStudy.profile.harajukuShrine.emaWishes.length, 24, 'Ema wish list should cap at 24');

// 4. Omikuji once-per-KST-day limit + next-day reset + tying ("結んで帰る")
const tieBeforeDraw = Hj.tieOmikuji({ study: mockStudy, dateStr: '2026-12-23' });
assert.equal(tieBeforeDraw.ok, false, 'Cannot tie before drawing today');

const d1 = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-23', rng: () => 0.95 });
assert.equal(d1.ok, true);
assert.equal(d1.alreadyToday, false);
assert.equal(d1.fortune.gradeJp, '凶');

const d1Repeat = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-23', rng: () => 0.01 });
assert.equal(d1Repeat.ok, true);
assert.equal(d1Repeat.alreadyToday, true);
assert.equal(d1Repeat.fortune.id, d1.fortune.id, 'Same KST day must return existing draw');

const tied = Hj.tieOmikuji({ study: mockStudy, dateStr: '2026-12-23' });
assert.equal(tied.ok, true);
assert.equal(tied.tied, true);
assert.equal(mockStudy.profile.harajukuShrine.omikujiLast.tied, true);

const dNextDay = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-24', rng: () => 0.01 });
assert.equal(dNextDay.ok, true);
assert.equal(dNextDay.alreadyToday, false);
assert.equal(dNextDay.fortune.gradeJp, '大吉', 'Next KST day allows a fresh draw');
assert.equal(dNextDay.tied, false);

// 5. Mock-THREE scene build & draw-call guardrail report
const group = new MockObj();
const fxLayer = mockEl();
Hj.enter(group, fxLayer);
const stats = Hj.getStats();
assert.ok(stats, 'getStats() should populate after enter()');
assert.equal(stats.cosplayPedCount, 4, 'Expected 4 cosplay pedestrians');
assert.equal(stats.mangaReaderCount, 3, 'Expected 3 manga readers');
assert.equal(stats.glbBytes, 0, 'Zero new GLB files');
assert.ok(stats.maxTexturePx <= 512, 'Texture budget <= 512px');
assert.ok(stats.particleCount <= 110, 'Particle budget <= 110');
assert.ok(stats.instancedCount >= 16, `Expected instanced props (>=16), got ${stats.instancedCount}`);

console.log('test-harajuku-shrine: PASS');
console.log('scene stats:', JSON.stringify(stats));
