#!/usr/bin/env node
// Phase 3 standalone Node stub test for Kyoto village (city:kyoto) + Shinkansen unlock quest:
// verifies zone registration & transition plan, legacy save migration defaults (kyoto locked),
// Shinkansen unlock quest state transitions & bidirectional fast-travel readiness,
// shop category rule compliance (ky_kimono_shop clothing-only, menu purchase blocked),
// pedestrian pool 0 overlap vs Shibuya/Harajuku/Asakusa, 15 NPCs & lesson/quiz/ruby validity,
// English i18n coverage, and mock-THREE scene draw-call budget & collision behavior.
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
const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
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

// Load modules in browser boot order
new Function('window', zoneSrc)(globalThis.window);
new Function('window', gearSrc)(globalThis.window);
new Function('window', studySrc)(globalThis.window);
new Function('window', rpgDataSrc)(globalThis.window);
new Function('window', questSrc)(globalThis.window);
new Function('window', hjSrc)(globalThis.window);
new Function('window', asSrc)(globalThis.window);
new Function('window', kySrc)(globalThis.window);

const Zones = globalThis.window.KotobaZones;
const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
const Hj = globalThis.window.ShibuyaHarajuku;
const As = globalThis.window.ShibuyaAsakusa;
const Ky = globalThis.window.ShibuyaKyoto;

assert.ok(Zones && Study && Rpg && Hj && As && Ky, 'All modules should mount on window');

// ---------------------------------------------------------------------------
// 1. ZONE REGISTRATION & TRANSITION PLAN
// ---------------------------------------------------------------------------
const kyDef = Zones.get('kyoto');
assert.ok(kyDef, 'kyoto zone must be registered');
assert.equal(kyDef.mpZone, 'city:kyoto');
assert.equal(kyDef.townId, 'kyoto');
assert.equal(kyDef.unlockByDefault, false, 'kyoto must be locked by default');
assert.equal(kyDef.loader.src, 'js/kyoto-system.js');
assert.equal(kyDef.loader.global, 'ShibuyaKyoto');
assert.equal(kyDef.exitTo.zone, 'world');
assert.equal(kyDef.theme.pedVoicePoolId, 'kyoto_gion');
assert.equal(kyDef.theme.outfitSetId, 'kyoto_machiya');
assert.notEqual(kyDef.theme.palette.primary, Zones.get('asakusa').theme.palette.primary, 'Kyoto palette distinct from Asakusa');
assert.notEqual(kyDef.theme.palette.primary, Zones.get('harajuku').theme.palette.primary, 'Kyoto palette distinct from Harajuku');

const planToKyoto = Zones.resolveZoneTransition('kyoto', {});
assert.equal(planToKyoto.mpZone, 'city:kyoto');
assert.equal(planToKyoto.visibleGroupKey, 'kyoto');
assert.equal(planToKyoto.hud.minimapLabel, 'KYOTO');

const planToWorld = Zones.resolveZoneTransition('world', { from: 'kyoto' });
assert.equal(planToWorld.visibleGroupKey, 'world');
assert.ok(planToWorld.clearTargets.some((c) => c.zoneId === 'kyoto' && c.global === 'ShibuyaKyoto'));

// ---------------------------------------------------------------------------
// 2. LEGACY SAVE COMPATIBILITY (old saves keep progress & kyoto locked)
// ---------------------------------------------------------------------------
const migratedZones = Zones.sanitizeUnlockedZones(undefined);
assert.ok(migratedZones.includes('world'), 'legacy save keeps world unlocked');
assert.ok(!migratedZones.includes('kyoto'), 'legacy save must keep kyoto locked');

const legacySave = {
  xp: 5200,
  yen: 34000,
  stamps: 28,
  unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge', 'asakusa'],
  completed: {
    keigo: ['greeting-boss', 'ryokan-etiquette'],
    zoneLessons: ['as_quest_train_ticket'],
    diaries: [], quotes: [], grammar: [], idioms: [], signs: 5, parries: 3, writings: 2
  }
};
storage.set('kotoba_shibuya_profile_v1', JSON.stringify(legacySave));
new Function('window', studySrc)(globalThis.window);
const StudyMigrated = globalThis.window.KotobaStudy;
assert.equal(StudyMigrated.profile.xp, 5200, 'legacy XP preserved');
assert.equal(StudyMigrated.profile.yen, 34000, 'legacy yen preserved');
assert.equal(StudyMigrated.isZoneUnlocked('asakusa'), true, 'previously unlocked asakusa preserved');
assert.equal(StudyMigrated.isZoneUnlocked('kyoto'), false, 'kyoto stays locked after legacy migration');

// ---------------------------------------------------------------------------
// 3. SHINKANSEN UNLOCK QUEST STATE TRANSITIONS
// ---------------------------------------------------------------------------
const beforeStatus = Ky.getShinkansenQuestStatus(StudyMigrated);
assert.equal(beforeStatus.unlocked, false);
assert.equal(beforeStatus.action, 'shinkansen_quest');
assert.equal(beforeStatus.lessonId, 'ky_quest_shinkansen_ticket');

const unlockRes = Ky.completeShinkansenUnlock(StudyMigrated);
assert.equal(unlockRes.ok, true);
assert.equal(unlockRes.newlyUnlocked, true);
assert.equal(unlockRes.unlocked, true);
assert.equal(StudyMigrated.isZoneUnlocked('kyoto'), true, 'kyoto unlocked in save profile');
assert.ok(StudyMigrated.profile.completed.zoneLessons.includes('ky_quest_shinkansen_ticket'), 'Shinkansen quest recorded');
assert.equal(StudyMigrated.profile.townProgress.kyoto.unlocked, true);
assert.equal(StudyMigrated.profile.townProgress.kyoto.waypointUnlocked, true);

const afterStatus = Ky.getShinkansenQuestStatus(StudyMigrated);
assert.equal(afterStatus.unlocked, true);
assert.equal(afterStatus.action, 'fast_travel', 'after unlock, station triggers fast_travel');

const repeatUnlock = Ky.completeShinkansenUnlock(StudyMigrated);
assert.equal(repeatUnlock.newlyUnlocked, false, 'unlock helper is idempotent');

// ---------------------------------------------------------------------------
// 4. SHOP CATEGORY RULE (CYCLE 305): KIMONO SHOP CLOTHING-ONLY, MENU BLOCKED
// ---------------------------------------------------------------------------
StudyMigrated.db.wardrobe = wardrobeData;
StudyMigrated.profile.level = 10;
StudyMigrated.profile.yen = 100000;
StudyMigrated.profile.stamps = 80;
StudyMigrated.closeShopSession();
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', 'Menu wardrobe purchase stays blocked');
assert.equal(StudyMigrated.buyAvatarGear('gear-head-beanie').reason, 'shop_required', 'Menu clothing gear purchase stays blocked');

const kyShopCats = StudyMigrated.getShopCategories('ky_kimono_shop');
assert.deepEqual(kyShopCats, ['clothing'], 'ky_kimono_shop must be registered under clothing category');
const kySess = StudyMigrated.openShopSession('ky_kimono_shop');
assert.ok(kySess && kySess.categories.includes('clothing'), 'ky_kimono_shop opens clothing session');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').ok, true, 'ky_kimono_shop allows wardrobe purchase');
assert.equal(StudyMigrated.buyAvatarGear('gear-head-beanie').ok, true, 'ky_kimono_shop allows clothing gear purchase');
assert.equal(StudyMigrated.buyAvatarGear('gear-weapon-flame').reason, 'shop_required', 'Weapon skin blocked in Kyoto kimono shop');
assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Potion purchase blocked in Kyoto kimono shop');
assert.equal(Rpg.buyRamenBuff().reason, 'shop_required', 'Ramen order blocked in Kyoto kimono shop');
StudyMigrated.closeShopSession();

// ---------------------------------------------------------------------------
// 5. PEDESTRIAN POOL 0 OVERLAP (vs Shibuya, Harajuku, AND Asakusa)
// ---------------------------------------------------------------------------
const meta = Ky.getMetadata();
const hjMeta = Hj.getMetadata();
const asMeta = As.getMetadata();

assert.equal(meta.dungeonImplemented, true, 'Fushimi underground corridor dungeon implemented in cycle 311');
assert.ok(meta.fushimiDungeonEntrance && meta.fushimiDungeonReturn, 'Kyoto metadata exposes Fushimi dungeon entrance and return spawn');
const returnSpawn = Ky.spawnFor('dungeon');
assert.equal(returnSpawn.x, meta.fushimiDungeonReturn.x);
assert.equal(returnSpawn.z, meta.fushimiDungeonReturn.z);
assert.equal(returnSpawn.yaw, 0);
assert.ok(meta.pedLines.length >= 18, `Expected >= 18 Kyoto ped lines, got ${meta.pedLines.length}`);
assert.ok(meta.bumpLines.length >= 4, `Expected >= 4 Kyoto bump lines, got ${meta.bumpLines.length}`);

const shibuyaJp = new Set();
for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
const asakusaJp = new Set([...asMeta.pedLines, ...asMeta.bumpLines].map((l) => l.jp));
const seenKyotoJp = new Set();

for (const line of [...meta.pedLines, ...meta.bumpLines]) {
  assert.ok(line.id && line.jp && line.pronunciation && line.ko, `Ped line ${line.id} incomplete`);
  assert.equal(line.audio, `assets/audio/kyoto/${line.id}.mp3`, `Ped line ${line.id} wired to recorded Kyoto MP3`);
  assert.ok(!seenKyotoJp.has(line.jp), `Duplicate Kyoto ped line: ${line.jp}`);
  seenKyotoJp.add(line.jp);
  assert.ok(!shibuyaJp.has(line.jp), `Ped line overlaps Shibuya: ${line.jp}`);
  assert.ok(!harajukuJp.has(line.jp), `Ped line overlaps Harajuku: ${line.jp}`);
  assert.ok(!asakusaJp.has(line.jp), `Ped line overlaps Asakusa: ${line.jp}`);
  const ruby = StudyMigrated.buildRubyHtml(line.jp, line.pronunciation, false);
  assert.ok(ruby && ruby.includes('<ruby>'), `Ped line ruby alignment failed: ${line.jp}`);
  assert.ok(enSrc.includes(JSON.stringify(line.ko) + ':'), `Missing en.js translation for ped line: ${line.ko}`);
}

// ---------------------------------------------------------------------------
// 6. 15 NPCs & LESSON DATA VALIDITY (including Shinkansen quest + ruby + i18n)
// ---------------------------------------------------------------------------
assert.equal(meta.npcs.length, 17, `Expected 17 Kyoto NPCs (cycle 377 quote NPCs), got ${meta.npcs.length}`);
const dedicatedNpcs = meta.npcs.filter((n) => n.grade === 'C');
assert.ok(dedicatedNpcs.length >= 6, `Expected >= 6 dedicated NPC lessons, got ${dedicatedNpcs.length}`);

function assertValidCustomLesson(l, expectedSpeaker) {
  assert.ok(l && l.id && l.title && l.completionKind === 'zoneLessons', `Lesson ${l && l.id} invalid`);
  assert.ok(Array.isArray(l.dialogue) && l.dialogue.length >= 3, `Lesson ${l.id} needs >= 3 turns`);
  assert.ok(Array.isArray(l.audioFiles) && l.audioFiles.length === l.dialogue.length, `Lesson ${l.id} audioFiles length must match dialogue turns`);
  l.dialogue.forEach((_, idx) => {
    assert.equal(l.audioFiles[idx], `assets/audio/kyoto/${l.id}_t${idx + 1}.mp3`, `Lesson ${l.id} turn ${idx + 1} audio link mismatch`);
  });
  const speakers = l.dialogue.map((d) => d.speaker);
  if (expectedSpeaker) {
    assert.ok(speakers.includes(expectedSpeaker), `Lesson ${l.id} missing speaker role '${expectedSpeaker}'`);
  }
  assert.ok(!speakers.some((s) => s === '곰' || s === '토끼'), `Lesson ${l.id} uses bare 곰/토끼 speaker`);
  assert.ok(enSrc.includes(JSON.stringify(l.title) + ':'), `Missing en.js for lesson title: ${l.title}`);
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
  assert.ok(enSrc.includes(JSON.stringify(npc.name) + ':'), `Missing en.js for NPC name: ${npc.name}`);
  assert.ok(enSrc.includes(JSON.stringify(npc.role) + ':'), `Missing en.js for NPC role: ${npc.role}`);
  assert.ok(enSrc.includes(JSON.stringify(npc.titleKo) + ':'), `Missing en.js for NPC titleKo: ${npc.titleKo}`);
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

// Validate Shinkansen Unlock Quest lesson vocabulary coverage
const sq = meta.shinkansenQuestLesson;
assertValidCustomLesson(sq, '신칸센 역무원');
const sqCorpus = sq.dialogue.map((d) => d.text).join(' ');
for (const term of ['新幹線', 'のぞみ', '指定席', '自由席', '片道', '往復', '特急券']) {
  assert.ok(sqCorpus.includes(term), `Shinkansen unlock quest dialogue missing required term: ${term}`);
}

// ---------------------------------------------------------------------------
// 7. MOCK-THREE SCENE BUILD, COLLISION BOUNDS & DRAW-CALL GUARDRAIL
// ---------------------------------------------------------------------------
const group = new MockObj();
const fxLayer = mockEl();
const entered = Ky.enter(group, fxLayer);
assert.ok(entered && entered.spawnPos, 'enter() must return spawnPos');
assert.equal(Ky.isActive(), true);

const stats = Ky.getStats();
assert.ok(stats, 'getStats() populated after enter()');
assert.equal(stats.npcCount, 17);
assert.equal(stats.pedCount, 17, 'Cycle 411: Arashiyama + Fushimi pilgrim strollers (17 peds)');
assert.equal(stats.pedLineCount, 18);
assert.equal(stats.bumpLineCount, 4);
assert.equal(stats.glbBytes, 0, 'Zero new GLB files');
assert.ok(stats.maxTexturePx <= 512, 'Canvas textures <= 512px');
assert.ok(stats.particleCount <= 110, 'Particle budget <= 110');
assert.ok(stats.instancedCount >= 18, `Expected >= 18 instanced meshes, got ${stats.instancedCount}`);
assert.ok(stats.approxDrawCalls <= 150, `Expected Kyoto approxDrawCalls <= 150 (cycle 332 batched to 93), got ${stats.approxDrawCalls}`);

// Verify collision clamping, Machiya shop push-out, and Fushimi torii corridor walkthrough
const clamped = Ky.resolveCollision(999, -999);
assert.equal(clamped.x, meta.bounds.maxX);
assert.equal(clamped.z, meta.bounds.minZ);
const pushedShop = Ky.resolveCollision(-9.6, 17.0); // inside Kagetsu Ryokan
assert.ok(pushedShop.x !== -9.6 || pushedShop.z !== 17.0, 'Ryokan building collider should push player out');
const inToriiTunnel = Ky.resolveCollision(0, -45); // center of Senbon Torii tunnel is walkable!
assert.equal(inToriiTunnel.x, 0);
assert.equal(inToriiTunnel.z, -45);

Ky.clear(group);
assert.equal(Ky.isActive(), false, 'clear() resets active flag');
assert.equal(group.children.length, 0, 'clear() empties scene group');

console.log('test-kyoto-zone: PASS');
console.log('scene stats:', JSON.stringify(stats));
