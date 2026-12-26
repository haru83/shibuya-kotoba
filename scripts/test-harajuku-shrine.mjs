#!/usr/bin/env node
// Standalone Node stub test for Harajuku detail enrichment & Meiji Jingu Waka Omikuji:
// verifies Ema wish list, 30-waka omigokoro collection table, 85%/15% draw logic,
// once-per-KST-day limit, collection persistence & cap, legacy gradeId save migration,
// tied-strips visual scaling, and mock-THREE scene draw-call budget.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
const seSrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');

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
assert.equal(meta.wakaTable.length, 30, 'Expected exactly 30 waka entries');
assert.equal(new Set(meta.wakaTable.map((w) => w.id)).size, 30, 'Waka IDs must be unique');
assert.equal(Hj.tieOmikuji, undefined, 'Legacy tieOmikuji API should be removed');
for (const w of meta.wakaTable) {
  assert.match(w.id, /^[a-z][a-z0-9_-]{0,39}$/, `Waka id must be a valid slug: ${w.id}`);
  for (const field of ['poemJp', 'reading', 'authorJp', 'authorReading', 'authorKo', 'translationKo', 'translationEn', 'commentaryKo', 'commentaryEn']) {
    assert.ok(typeof w[field] === 'string' && w[field].trim().length > 0, `Waka ${w.id} missing ${field}`);
  }
  assert.equal(w.poemJp.split('\n').length, 5, `Waka ${w.id} poemJp must have 5 lines`);
  assert.equal(w.reading.split('\n').length, 5, `Waka ${w.id} reading must have 5 lines`);
  assert.ok(Array.isArray(w.vocab) && w.vocab.length >= 2 && w.vocab.length <= 3, `Waka ${w.id} vocab must have 2-3 items`);
  for (const v of w.vocab) {
    assert.ok(v.word && v.reading && v.ko && v.en, `Waka ${w.id} vocab entry incomplete`);
  }
}
assert.equal(meta.cosplayPedLines.length, 6, 'Expected 6 cosplay ped lines');
assert.equal(meta.mangaReaders.length, 3, 'Expected 3 seated manga readers');

// 2. Deterministic pickWaka covers uncollected 85% bias & 15% all-30 duplicate path
{
  const seqRng = (vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };
  const collected = { [meta.wakaTable[0].id]: '2026-12-20' };
  // First roll < 0.85 -> picks from uncollected (index 0 of uncollected is wakaTable[1])
  const newPick = Hj.pickWaka(collected, seqRng([0.1, 0.0]));
  assert.equal(newPick.id, meta.wakaTable[1].id, 'Roll < 0.85 should pick from uncollected waka');
  // First roll >= 0.85 -> picks from all 30 (index 0 of all 30 is wakaTable[0], a duplicate)
  const dupPick = Hj.pickWaka(collected, seqRng([0.9, 0.0]));
  assert.equal(dupPick.id, meta.wakaTable[0].id, 'Roll >= 0.85 should allow duplicates from all 30');
  // All 30 collected -> still picks uniformly from all 30 without error
  const allCollected = Object.fromEntries(meta.wakaTable.map((w) => [w.id, '2026-12-20']));
  const fullPick = Hj.pickWaka(allCollected, seqRng([0.5]));
  assert.equal(fullPick.id, meta.wakaTable[15].id, 'Full collection should pick uniformly from all 30');
}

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

// 4. Waka omikuji once-per-KST-day limit + isNew vs duplicate + collection persistence
{
  const seqRng = (vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };
  const savesBefore = saves;

  // Day 1: fresh draw -> isNew true, saved into wakaCollection
  const d1 = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-23', rng: seqRng([0.1, 0.0]) });
  assert.equal(d1.ok, true);
  assert.equal(d1.alreadyToday, false);
  assert.equal(d1.isNew, true);
  assert.equal(d1.waka.id, meta.wakaTable[0].id);
  assert.equal(d1.collectionCount, 1);
  assert.equal(d1.totalCount, 30);
  assert.equal(mockStudy.profile.harajukuShrine.wakaCollection[d1.waka.id], '2026-12-23');
  assert.deepEqual(mockStudy.profile.harajukuShrine.omikujiLast, { wakaId: d1.waka.id, isNew: true });
  assert.equal(saves, savesBefore + 1);

  // Same KST day: cannot redraw, returns same waka, does not re-save
  const d1Repeat = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-23', rng: seqRng([0.1, 0.5]) });
  assert.equal(d1Repeat.ok, true);
  assert.equal(d1Repeat.alreadyToday, true);
  assert.equal(d1Repeat.waka.id, d1.waka.id, 'Same KST day must return existing waka');
  assert.equal(d1Repeat.isNew, true);
  assert.equal(d1Repeat.collectionCount, 1);
  assert.equal(saves, savesBefore + 1);

  // Day 2: force duplicate via rng >= 0.85 selecting index 0 (already collected)
  const d2Dup = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-24', rng: seqRng([0.9, 0.0]) });
  assert.equal(d2Dup.ok, true);
  assert.equal(d2Dup.alreadyToday, false);
  assert.equal(d2Dup.isNew, false, 'Drawing an already-collected waka must set isNew=false');
  assert.equal(d2Dup.waka.id, d1.waka.id);
  assert.equal(d2Dup.collectionCount, 1);
  assert.equal(mockStudy.profile.harajukuShrine.wakaCollection[d1.waka.id], '2026-12-23', 'Original collected date must be preserved');
  assert.deepEqual(mockStudy.profile.harajukuShrine.omikujiLast, { wakaId: d1.waka.id, isNew: false });

  // Day 3: draw new uncollected waka
  const d3New = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-25', rng: seqRng([0.2, 0.0]) });
  assert.equal(d3New.ok, true);
  assert.equal(d3New.alreadyToday, false);
  assert.equal(d3New.isNew, true);
  assert.equal(d3New.waka.id, meta.wakaTable[1].id);
  assert.equal(d3New.collectionCount, 2);
  assert.equal(mockStudy.profile.harajukuShrine.wakaCollection[d3New.waka.id], '2026-12-25');
}

// 5. Legacy save migration (old gradeId shape) + study-engine sanitizeHarajukuShrine cap
{
  const legacyStudy = {
    profile: {
      harajukuShrine: {
        emaWishes: [{ id: 'goukaku', dateStr: '2026-12-23' }],
        omikujiDate: '2026-12-23',
        omikujiLast: { gradeId: 'daikichi', tied: true }
      }
    },
    saveProfile() {}
  };
  // Same day as legacy draw: cannot redraw, omikujiLast treated as null, collection starts empty
  const sameDay = Hj.drawOmikuji({ study: legacyStudy, dateStr: '2026-12-23', rng: () => 0.1 });
  assert.equal(sameDay.ok, true);
  assert.equal(sameDay.alreadyToday, true, 'Legacy save omikujiDate must still block same-day redraw');
  assert.equal(sameDay.waka, null, 'Legacy gradeId draw should yield null waka without crashing');
  assert.equal(sameDay.collectionCount, 0);
  assert.equal(sameDay.totalCount, 30);

  // Next day: can draw normally and start collecting waka
  const nextDay = Hj.drawOmikuji({ study: legacyStudy, dateStr: '2026-12-24', rng: () => 0.0 });
  assert.equal(nextDay.ok, true);
  assert.equal(nextDay.alreadyToday, false);
  assert.equal(nextDay.isNew, true);
  assert.equal(nextDay.collectionCount, 1);

  // Extract & verify study-engine.js sanitizeHarajukuShrine directly
  const fnMatch = seSrc.match(/function sanitizeHarajukuShrine\(raw\)\s*\{[\s\S]*?\n  \}/);
  assert.ok(fnMatch, 'sanitizeHarajukuShrine must exist in study-engine.js');
  const sanitizeHarajukuShrine = new Function(
    'isPlainObject', 'cleanSaveText', 'parseDateStr',
    `${fnMatch[0]}\nreturn sanitizeHarajukuShrine;`
  )(
    (v) => !!v && typeof v === 'object' && !Array.isArray(v),
    (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : ''),
    (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
  );

  // Legacy shape sanitized cleanly
  const mig = sanitizeHarajukuShrine({
    emaWishes: [{ id: 'goukaku', dateStr: '2026-12-23' }],
    omikujiDate: '2026-12-23',
    omikujiLast: { gradeId: 'kyo', tied: true }
  });
  assert.equal(mig.omikujiDate, '2026-12-23');
  assert.equal(mig.omikujiLast, null);
  assert.deepEqual(mig.wakaCollection, {});

  // Cap at 30 + filter invalid keys and invalid dates
  const noisy = {
    omikujiDate: '2026-12-23',
    omikujiLast: { wakaId: 'haru_sugite', isNew: true },
    wakaCollection: { 'INVALID KEY!': '2026-12-23', bad_date: 'not-a-date' }
  };
  for (let i = 0; i < 40; i++) noisy.wakaCollection[`waka_${String(i).padStart(2, '0')}`] = '2026-12-23';
  const clean = sanitizeHarajukuShrine(noisy);
  assert.deepEqual(clean.omikujiLast, { wakaId: 'haru_sugite', isNew: true });
  assert.equal(Object.keys(clean.wakaCollection).length, 30, 'wakaCollection must cap at 30 entries');
  assert.equal(clean.wakaCollection['INVALID KEY!'], undefined);
  assert.equal(clean.wakaCollection.bad_date, undefined);
}

// 6. Mock-THREE scene build & draw-call guardrail report + tied strips scaling
const group = new MockObj();
const fxLayer = mockEl();
Hj.enter(group, fxLayer);
const stats = Hj.getStats();
assert.ok(stats, 'getStats() should populate after enter()');
assert.equal(stats.cosplayPedCount, 4, 'Expected 4 cosplay pedestrians');
assert.equal(stats.pedCount, 45, 'Cycle 534+540+549: Cat Street + Meiji pilgrim + edge strollers (45 peds)');
assert.equal(stats.mangaReaderCount, 3, 'Expected 3 manga readers');
assert.equal(stats.glbBytes, 0, 'Zero new GLB files');
assert.ok(stats.maxTexturePx <= 512, 'Texture budget <= 512px');
assert.ok(stats.particleCount <= 110, 'Particle budget <= 110');
assert.ok(stats.instancedCount >= 16, `Expected instanced props (>=16), got ${stats.instancedCount}`);
assert.ok(stats.approxDrawCalls <= 150, `Expected Harajuku approxDrawCalls <= 150, got ${stats.approxDrawCalls}`);

// Verify tied strips scale with collected waka count (base 12 + collected, capped at 24)
const instancedMeshes = [];
group.traverse((o) => { if (o && o.isInstancedMesh) instancedMeshes.push(o); });
Hj.syncOmikujiTiedStrips({ wakaCollection: {} });
const stripMesh = instancedMeshes.find((m) => m.count === 12);
assert.ok(stripMesh, 'Expected omikuji tied-strip InstancedMesh starting at base count 12');
Hj.syncOmikujiTiedStrips({ wakaCollection: { [meta.wakaTable[0].id]: '2026-12-23', [meta.wakaTable[1].id]: '2026-12-24' } });
assert.equal(stripMesh.count, 14, 'Strip count should increase by collected waka count (12 + 2 = 14)');
Hj.syncOmikujiTiedStrips({ wakaCollection: Object.fromEntries(meta.wakaTable.map((w) => [w.id, '2026-12-23'])) });
assert.equal(stripMesh.count, 24, 'Strip count must cap at existing max 24');

console.log('test-harajuku-shrine: PASS');
console.log('scene stats:', JSON.stringify(stats));
