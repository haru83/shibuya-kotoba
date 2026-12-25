#!/usr/bin/env node
// Phase 2 (cycle 307) standalone Node stub test for Asakusa/Skytree zone + train unlock quest:
// verifies zone registration, save migration defaults (asakusa locked on old saves),
// train unlock quest state transitions & bidirectional fast-travel readiness,
// pedestrian pool non-overlap vs Shibuya & Harajuku, lesson/quiz/ruby validity,
// English i18n coverage, and mock-THREE scene draw-call budget.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
const keigoData = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
const keigoById = new Map(keigoData.map((l) => [l.id, l]));

// Minimal THREE + Toon + DOM + localStorage mock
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

const storage = new Map();
const localStorageStub = {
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

// Load zone-registry -> study-engine -> harajuku-system -> asakusa-system
new Function('window', zoneSrc)(globalThis.window);
new Function('window', studySrc)(globalThis.window);
new Function('window', hjSrc)(globalThis.window);
new Function('window', asSrc)(globalThis.window);

const Zones = globalThis.window.KotobaZones;
const Study = globalThis.window.KotobaStudy;
const Hj = globalThis.window.ShibuyaHarajuku;
const As = globalThis.window.ShibuyaAsakusa;

assert.ok(Zones && Study && Hj && As, 'All modules should mount on window');

// ---------------------------------------------------------------------------
// 1. ZONE REGISTRATION
// ---------------------------------------------------------------------------
const asDef = Zones.get('asakusa');
assert.ok(asDef, 'asakusa zone must be registered');
assert.equal(asDef.mpZone, 'city:asakusa');
assert.equal(asDef.townId, 'asakusa');
assert.equal(asDef.unlockByDefault, false, 'asakusa must be locked by default');
assert.equal(asDef.loader.src, 'js/asakusa-system.js');
assert.equal(asDef.loader.global, 'ShibuyaAsakusa');
assert.equal(asDef.exitTo.zone, 'world');
assert.equal(asDef.theme.pedVoicePoolId, 'asakusa_shitamachi');
assert.equal(asDef.theme.outfitSetId, 'asakusa_traditional');
const plan = Zones.resolveZoneTransition('asakusa', {});
assert.equal(plan.mpZone, 'city:asakusa');
assert.equal(plan.visibleGroupKey, 'asakusa');
assert.equal(plan.hud.minimapLabel, 'ASAKUSA');

// ---------------------------------------------------------------------------
// 2. SAVE MIGRATION DEFAULTS (old saves keep progress & asakusa locked)
// ---------------------------------------------------------------------------
const migratedZones = Zones.sanitizeUnlockedZones(undefined);
assert.ok(migratedZones.includes('world'), 'legacy save keeps world unlocked');
assert.ok(!migratedZones.includes('asakusa'), 'legacy save must keep asakusa locked');

// Simulate loading a legacy save blob with existing XP/yen/completed & no unlockedZones
const legacySave = {
  xp: 2450,
  yen: 8700,
  stamps: 14,
  completed: { keigo: ['greeting-boss'], zoneLessons: ['hj_lesson_crepe'], diaries: [], quotes: [], grammar: [], idioms: [], signs: 3, parries: 2, writings: 1 }
};
storage.set('kotoba_shibuya_profile_v1', JSON.stringify(legacySave));
// Re-evaluate study-engine to load legacy save cleanly
new Function('window', studySrc)(globalThis.window);
const StudyMigrated = globalThis.window.KotobaStudy;
assert.equal(StudyMigrated.profile.xp, 2450, 'legacy XP preserved');
assert.equal(StudyMigrated.profile.yen, 8700, 'legacy yen preserved');
assert.ok(StudyMigrated.profile.completed.keigo.includes('greeting-boss'), 'legacy keigo progress preserved');
assert.ok(StudyMigrated.profile.completed.zoneLessons.includes('hj_lesson_crepe'), 'legacy zoneLessons preserved');
assert.equal(StudyMigrated.isZoneUnlocked('asakusa'), false, 'asakusa stays locked after legacy migration');

// ---------------------------------------------------------------------------
// 3. TRAIN UNLOCK QUEST STATE TRANSITIONS
// ---------------------------------------------------------------------------
const beforeStatus = As.getTrainQuestStatus(StudyMigrated);
assert.equal(beforeStatus.unlocked, false);
assert.equal(beforeStatus.action, 'train_quest');
assert.equal(beforeStatus.lessonId, 'as_quest_train_ticket');

const unlockRes = As.completeTrainUnlock(StudyMigrated);
assert.equal(unlockRes.ok, true);
assert.equal(unlockRes.newlyUnlocked, true);
assert.equal(unlockRes.unlocked, true);
assert.equal(StudyMigrated.isZoneUnlocked('asakusa'), true, 'asakusa unlocked in save profile');
assert.ok(StudyMigrated.profile.completed.zoneLessons.includes('as_quest_train_ticket'), 'train quest recorded in zoneLessons');
assert.equal(StudyMigrated.profile.townProgress.asakusa.unlocked, true);
assert.equal(StudyMigrated.profile.townProgress.asakusa.waypointUnlocked, true);

const afterStatus = As.getTrainQuestStatus(StudyMigrated);
assert.equal(afterStatus.unlocked, true);
assert.equal(afterStatus.action, 'fast_travel', 'after unlock, station triggers fast_travel without repeating quest');

const repeatUnlock = As.completeTrainUnlock(StudyMigrated);
assert.equal(repeatUnlock.newlyUnlocked, false, 'unlock helper is idempotent');

// ---------------------------------------------------------------------------
// 4. PEDESTRIAN POOL NON-OVERLAP (vs Shibuya AND Harajuku)
// ---------------------------------------------------------------------------
const meta = As.getMetadata();
const hjMeta = Hj.getMetadata();

assert.ok(meta.pedLines.length >= 18, `Expected >= 18 Asakusa ped lines, got ${meta.pedLines.length}`);
assert.ok(meta.bumpLines.length >= 4, `Expected >= 4 Asakusa bump lines, got ${meta.bumpLines.length}`);

const shibuyaJp = new Set();
for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
const harajukuJp = new Set(
  [...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp)
);
const seenAsakusaJp = new Set();

for (const line of [...meta.pedLines, ...meta.bumpLines]) {
  assert.ok(line.id && line.jp && line.pronunciation && line.ko, `Ped line ${line.id} incomplete`);
  assert.ok(!seenAsakusaJp.has(line.jp), `Duplicate Asakusa ped line: ${line.jp}`);
  seenAsakusaJp.add(line.jp);
  assert.ok(!shibuyaJp.has(line.jp), `Ped line overlaps Shibuya: ${line.jp}`);
  assert.ok(!harajukuJp.has(line.jp), `Ped line overlaps Harajuku: ${line.jp}`);
  assert.ok(enSrc.includes(JSON.stringify(line.ko) + ':'), `Missing en.js translation for ped line: ${line.ko}`);
}

// ---------------------------------------------------------------------------
// 5. NPC & LESSON DATA VALIDITY (including Train Quest lesson + ruby check)
// ---------------------------------------------------------------------------
assert.equal(meta.npcs.length, 13, `Cycle 377: 13 NPCs incl. quote 2, got ${meta.npcs.length}`);
const dedicatedNpcs = meta.npcs.filter((n) => n.grade === 'C');
assert.ok(dedicatedNpcs.length >= 4, `Expected >= 4 dedicated NPC lessons, got ${dedicatedNpcs.length}`);

function assertValidCustomLesson(l, expectedSpeaker) {
  assert.ok(l && l.id && l.title && l.completionKind === 'zoneLessons', `Lesson ${l && l.id} invalid`);
  assert.ok(Array.isArray(l.dialogue) && l.dialogue.length >= 3, `Lesson ${l.id} needs >= 3 turns`);
  const speakers = l.dialogue.map((d) => d.speaker);
  if (expectedSpeaker) {
    assert.ok(speakers.includes(expectedSpeaker), `Lesson ${l.id} missing speaker role '${expectedSpeaker}'`);
  }
  assert.ok(!speakers.some((s) => s === '곰' || s === '토끼'), `Lesson ${l.id} uses bare 곰/토끼 speaker`);
  for (const turn of l.dialogue) {
    assert.ok(turn.text && turn.pronunciation && turn.translation, `Turn missing fields in ${l.id}`);
    const ruby = StudyMigrated.buildRubyHtml(turn.text, turn.pronunciation, false);
    assert.ok(ruby && ruby.includes('<ruby>'), `Ruby alignment produced no <ruby> for ${l.id}: ${turn.text}`);
    assert.ok(enSrc.includes(JSON.stringify(turn.translation) + ':'), `Missing en.js for turn: ${turn.translation}`);
  }
  assert.ok(Array.isArray(l.vocab) && l.vocab.length >= 3, `Lesson ${l.id} needs >= 3 vocab items`);
  assert.ok(Array.isArray(l.grammarPoints) && l.grammarPoints.length >= 2, `Lesson ${l.id} needs >= 2 grammarPoints`);
  assert.ok(Array.isArray(l.quiz) && l.quiz.length >= 1, `Lesson ${l.id} needs quiz`);
  for (const q of l.quiz) {
    assert.ok(q.question && Array.isArray(q.options) && q.options.length >= 3, `Invalid quiz in ${l.id}`);
    assert.ok(q.options.includes(q.answer), `Quiz answer not in options in ${l.id}`);
    assert.ok(q.explanation && q.explanation.includes('\n주요 단어\n・'), `Quiz explanation not list-form compatible in ${l.id}`);
    assert.ok(enSrc.includes(JSON.stringify(q.explanation) + ':'), `Missing en.js for quiz explanation in ${l.id}`);
  }
}

for (const npc of meta.npcs) {
  assert.ok(npc.x >= meta.bounds.minX && npc.x <= meta.bounds.maxX && npc.z >= meta.bounds.minZ && npc.z <= meta.bounds.maxZ,
    `NPC ${npc.id} out of playable bounds`);
  if (npc.grade === 'B') {
    const base = keigoById.get(npc.refId);
    assert.ok(base, `B-grade NPC ${npc.id} references missing keigo ${npc.refId}`);
    const mapped = (base.dialogue || []).map((ln) => (npc.speakerMap && npc.speakerMap[ln.speaker]) || ln.speaker);
    assert.ok(mapped.includes(npc.role), `B-grade NPC ${npc.id} role '${npc.role}' missing from mapped speakers`);
    assert.ok(!mapped.some((s) => s === '곰' || s === '토끼'), `B-grade NPC ${npc.id} leaked bare 곰/토끼`);
  } else if (npc.type === 'anime') {
    assert.ok(npc.refId.startsWith('aq-village-'), `quote NPC ${npc.id} refId`);
  } else {
    assertValidCustomLesson(npc.customLesson, npc.role);
  }
}

// Validate Train Ticket Unlock Quest lesson vocabulary coverage
const tq = meta.trainQuestLesson;
assertValidCustomLesson(tq, '역무원');
const tqCorpus = tq.dialogue.map((d) => d.text).join(' ');
for (const term of ['切符', '乗り換え', '何番線', '片道', '往復', 'ICカード']) {
  assert.ok(tqCorpus.includes(term), `Train unlock quest dialogue missing required term: ${term}`);
}

// ---------------------------------------------------------------------------
// 6. MOCK-THREE SCENE BUILD, COLLISION BOUNDS & DRAW-CALL GUARDRAIL
// ---------------------------------------------------------------------------
const group = new MockObj();
const fxLayer = mockEl();
const entered = As.enter(group, fxLayer);
assert.ok(entered && entered.spawnPos, 'enter() must return spawnPos');
assert.equal(As.isActive(), true);

const stats = As.getStats();
assert.ok(stats, 'getStats() populated after enter()');
assert.equal(stats.npcCount, 13);
assert.equal(stats.pedCount, 29, 'Cycle 533: plaza/courtyard/back-lane strollers (29 peds)');
assert.equal(stats.pedLineCount, 18);
assert.equal(stats.glbBytes, 0, 'Zero new GLB files');
assert.ok(stats.maxTexturePx <= 512, 'Canvas textures <= 512px');
assert.ok(stats.particleCount <= 110, 'Particle budget <= 110');
assert.ok(stats.instancedCount >= 12, `Expected >= 12 instanced meshes, got ${stats.instancedCount}`);
assert.ok(stats.approxDrawCalls <= 150, `Expected <= 150 approx draw calls, got ${stats.approxDrawCalls}`);

// Verify collision clamping & Kaminarimon pier collider push-out
const clamped = As.resolveCollision(999, -999);
assert.equal(clamped.x, meta.bounds.maxX);
assert.equal(clamped.z, meta.bounds.minZ);
const pushed = As.resolveCollision(5.6, 30.0); // inside east Kaminarimon pier
assert.ok(pushed.x !== 5.6 || pushed.z !== 30.0, 'Kaminarimon pier collider should push player out');

As.clear(group);
assert.equal(As.isActive(), false, 'clear() resets active flag');
assert.equal(group.children.length, 0, 'clear() empties scene group');

console.log('test-asakusa-zone: PASS');
console.log('scene stats:', JSON.stringify(stats));
