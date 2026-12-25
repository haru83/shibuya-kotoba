#!/usr/bin/env node
// Phase 5 standalone Node stub test for Okinawa village (city:okinawa),
// Airport Counter flight ticket unlock quest, shop category rules, Okinawa dialect
// comparison quizzes, pedestrian 0-overlap (vs Shibuya/Harajuku/Asakusa/Kyoto/Osaka),
// and Coral Cave (12F) dungeon.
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
const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
const osSrc = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
const okSrc = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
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
  fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', font: '', textAlign: '', globalAlpha: 1,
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

// Seed legacy RPG save (pre-Okinawa: shibuya + fushimi + dotonbori progress) BEFORE loading quest-system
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
    dotonbori: { maxFloorReached: 10, unlockedElevators: [1, 5, 10], bossDefeated: false }
  },
  stats: { totalKills: 90, totalGathered: 35, floorsCleared: 20 }
};
storage.set('kotoba_shibuya_rpg_v1', JSON.stringify(legacyRpgSave));

// Load modules in browser boot order
new Function('window', zoneSrc)(globalThis.window);
new Function('window', gearSrc)(globalThis.window);
new Function('window', studySrc)(globalThis.window);
new Function('window', rpgDataSrc)(globalThis.window);
new Function('window', questSrc)(globalThis.window);
new Function('window', dungeonSrc)(globalThis.window);
new Function('window', hjSrc)(globalThis.window);
new Function('window', asSrc)(globalThis.window);
new Function('window', kySrc)(globalThis.window);
new Function('window', osSrc)(globalThis.window);
new Function('window', okSrc)(globalThis.window);

const Zones = globalThis.window.KotobaZones;
const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
const Dng = globalThis.window.ShibuyaDungeon;
const Hj = globalThis.window.ShibuyaHarajuku;
const As = globalThis.window.ShibuyaAsakusa;
const Ky = globalThis.window.ShibuyaKyoto;
const Os = globalThis.window.ShibuyaOsaka;
const Ok = globalThis.window.ShibuyaOkinawa;

assert.ok(Zones && Study && Rpg && Dng && Hj && As && Ky && Os && Ok, 'All modules should mount on window');

// ---------------------------------------------------------------------------
// 1. ZONE REGISTRATION & TRANSITION PLAN
// ---------------------------------------------------------------------------
const okDef = Zones.get('okinawa');
assert.ok(okDef, 'okinawa zone must be registered');
assert.equal(okDef.mpZone, 'city:okinawa');
assert.equal(okDef.townId, 'okinawa');
assert.equal(okDef.unlockByDefault, false, 'okinawa must be locked by default');
assert.equal(okDef.loader.src, 'js/okinawa-system.js');
assert.equal(okDef.loader.global, 'ShibuyaOkinawa');
assert.equal(okDef.exitTo.zone, 'osaka');
assert.equal(okDef.theme.pedVoicePoolId, 'okinawa_kokusai');
assert.equal(okDef.theme.outfitSetId, 'okinawa_kariyushi');
for (const otherId of ['world', 'harajuku', 'asakusa', 'kyoto', 'osaka']) {
  assert.notEqual(okDef.theme.palette.primary, Zones.get(otherId).theme.palette.primary,
    `Okinawa palette must be distinct from ${otherId}`);
}

const planToOkinawa = Zones.resolveZoneTransition('okinawa', {});
assert.equal(planToOkinawa.mpZone, 'city:okinawa');
assert.equal(planToOkinawa.visibleGroupKey, 'okinawa');
assert.equal(planToOkinawa.hud.minimapLabel, 'OKINAWA');

const planToOsaka = Zones.resolveZoneTransition('osaka', { from: 'okinawa' });
assert.equal(planToOsaka.visibleGroupKey, 'osaka');
assert.ok(planToOsaka.clearTargets.some((c) => c.zoneId === 'okinawa' && c.global === 'ShibuyaOkinawa'));

// ---------------------------------------------------------------------------
// 2. LEGACY SAVE COMPATIBILITY (old saves keep progress & okinawa locked)
// ---------------------------------------------------------------------------
const migratedZones = Zones.sanitizeUnlockedZones(undefined);
assert.ok(migratedZones.includes('world'), 'legacy save keeps world unlocked');
assert.ok(!migratedZones.includes('okinawa'), 'legacy save must keep okinawa locked');

const legacySave = {
  xp: 9200,
  yen: 56000,
  stamps: 42,
  unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge', 'asakusa', 'kyoto', 'osaka'],
  completed: {
    keigo: ['greeting-boss', 'ryokan-etiquette'],
    zoneLessons: ['as_quest_train_ticket', 'ky_quest_shinkansen_ticket', 'os_quest_hankyu_ticket'],
    diaries: [], quotes: [], grammar: [], idioms: [], signs: 10, parries: 5, writings: 4
  }
};
storage.set('kotoba_shibuya_profile_v1', JSON.stringify(legacySave));
new Function('window', studySrc)(globalThis.window);
const StudyMigrated = globalThis.window.KotobaStudy;
assert.equal(StudyMigrated.profile.xp, 9200, 'legacy XP preserved');
assert.equal(StudyMigrated.profile.yen, 56000, 'legacy yen preserved');
assert.equal(StudyMigrated.isZoneUnlocked('osaka'), true, 'previously unlocked osaka preserved');
assert.equal(StudyMigrated.isZoneUnlocked('okinawa'), false, 'okinawa stays locked after legacy migration');

// ---------------------------------------------------------------------------
// 3. AIRPORT FLIGHT UNLOCK QUEST STATE TRANSITIONS
// ---------------------------------------------------------------------------
const beforeStatus = Ok.getFlightQuestStatus(StudyMigrated);
assert.equal(beforeStatus.unlocked, false);
assert.equal(beforeStatus.action, 'flight_quest');
assert.equal(beforeStatus.lessonId, 'ok_quest_flight_ticket');

const unlockRes = Ok.completeFlightUnlock(StudyMigrated);
assert.equal(unlockRes.ok, true);
assert.equal(unlockRes.newlyUnlocked, true);
assert.equal(unlockRes.unlocked, true);
assert.equal(StudyMigrated.isZoneUnlocked('okinawa'), true, 'okinawa unlocked in save profile');
assert.ok(StudyMigrated.profile.completed.zoneLessons.includes('ok_quest_flight_ticket'), 'Flight quest recorded');
assert.equal(StudyMigrated.profile.townProgress.okinawa.unlocked, true);
assert.equal(StudyMigrated.profile.townProgress.okinawa.waypointUnlocked, true);

const afterStatus = Ok.getFlightQuestStatus(StudyMigrated);
assert.equal(afterStatus.unlocked, true);
assert.equal(afterStatus.action, 'fast_travel', 'after unlock, airport counter triggers fast_travel');

const repeatUnlock = Ok.completeFlightUnlock(StudyMigrated);
assert.equal(repeatUnlock.newlyUnlocked, false, 'unlock helper is idempotent');

// Osaka return spawn from Okinawa lands neatly in Osaka Station plaza
const osFromOkinawa = Os.spawnFor('okinawa');
assert.ok(osFromOkinawa.x >= -10 && osFromOkinawa.x <= 10 && osFromOkinawa.z >= 35 && osFromOkinawa.z <= 45,
  'Osaka spawnFor("okinawa") lands at Osaka Station plaza');

// ---------------------------------------------------------------------------
// 4. SHOP CATEGORY RULE COMPLIANCE (CYCLE 305)
// ---------------------------------------------------------------------------
StudyMigrated.db.wardrobe = wardrobeData;
StudyMigrated.profile.level = 10;
StudyMigrated.profile.yen = 150000;
StudyMigrated.profile.stamps = 80;
StudyMigrated.closeShopSession();

// Menu blocked
assert.equal(Rpg.buyRamenBuff('ok_soba_shop').reason, 'shop_required', 'Food order blocked in menu');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', 'Clothing blocked in menu');
assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Item purchase blocked in menu');

// Food shops (ok_soba_shop / ok_taco_rice_shop): food orders ONLY
for (const foodId of ['ok_soba_shop', 'ok_taco_rice_shop']) {
  assert.deepEqual(StudyMigrated.getShopCategories(foodId), ['ramen'], `${foodId} registered as food/ramen category`);
  const sess = StudyMigrated.openShopSession(foodId);
  assert.ok(sess && sess.categories.includes('ramen'));
  const mealRes = Rpg.buyRamenBuff(foodId);
  assert.equal(mealRes.ok, true, `${foodId} allows food buff order`);
  assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', `Clothing blocked in ${foodId}`);
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', `Items blocked in ${foodId}`);
  assert.equal(StudyMigrated.buyAvatarGear('gear-weapon-flame').reason, 'shop_required', `Weapon blocked in ${foodId}`);
}

// Market item shop (ok_market_shop): items/sell/craft ONLY
assert.deepEqual(StudyMigrated.getShopCategories('ok_market_shop'), ['items']);
StudyMigrated.openShopSession('ok_market_shop');
assert.equal(Rpg.buyShopItem('onigiri', 1).ok, true, 'ok_market_shop allows item purchase');
assert.equal(Rpg.sellMaterial('yakusou', 1).ok, true, 'ok_market_shop allows material sale');
assert.equal(Rpg.craftRecipe('craft_kaifuku').ok, true, 'ok_market_shop allows workshop crafting');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', 'Clothing blocked in ok_market_shop');
assert.equal(Rpg.buyRamenBuff('ok_soba_shop').reason, 'shop_required', 'Food order blocked in ok_market_shop');

// Kariyushi clothing shop (ok_kariyushi_shop): clothing/costumes ONLY
assert.deepEqual(StudyMigrated.getShopCategories('ok_kariyushi_shop'), ['clothing']);
StudyMigrated.openShopSession('ok_kariyushi_shop');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').ok, true, 'ok_kariyushi_shop allows wardrobe purchase');
assert.equal(StudyMigrated.buyAvatarGear('gear-head-beanie').ok, true, 'ok_kariyushi_shop allows clothing gear purchase');
assert.equal(StudyMigrated.buyAvatarGear('gear-weapon-flame').reason, 'shop_required', 'Weapon skin blocked in ok_kariyushi_shop');
assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Item purchase blocked in ok_kariyushi_shop');
assert.equal(Rpg.buyRamenBuff('ok_soba_shop').reason, 'shop_required', 'Food order blocked in ok_kariyushi_shop');
StudyMigrated.closeShopSession();

// ---------------------------------------------------------------------------
// 5. PEDESTRIAN POOL 0 OVERLAP (vs Shibuya, Harajuku, Asakusa, Kyoto, AND Osaka)
// ---------------------------------------------------------------------------
const meta = Ok.getMetadata();
const hjMeta = Hj.getMetadata();
const asMeta = As.getMetadata();
const kyMeta = Ky.getMetadata();
const osMeta = Os.getMetadata();

assert.equal(meta.dungeonImplemented, true, 'Coral Cave dungeon implemented');
assert.ok(meta.pedLines.length >= 18, `Expected >= 18 Okinawa ped lines, got ${meta.pedLines.length}`);
assert.ok(meta.bumpLines.length >= 4, `Expected >= 4 Okinawa bump lines, got ${meta.bumpLines.length}`);

const shibuyaJp = new Set();
for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
const asakusaJp = new Set([...asMeta.pedLines, ...asMeta.bumpLines].map((l) => l.jp));
const kyotoJp = new Set([...kyMeta.pedLines, ...kyMeta.bumpLines].map((l) => l.jp));
const osakaJp = new Set([...osMeta.pedLines, ...osMeta.bumpLines].map((l) => l.jp));
const seenOkinawaJp = new Set();

for (const line of [...meta.pedLines, ...meta.bumpLines]) {
  assert.ok(line.id && line.jp && line.pronunciation && line.ko, `Ped line ${line.id} incomplete`);
  assert.equal(line.audio, `assets/audio/okinawa/${line.id}.mp3`, `Ped line ${line.id} audio path mismatch`);
  assert.ok(!seenOkinawaJp.has(line.jp), `Duplicate Okinawa ped line: ${line.jp}`);
  seenOkinawaJp.add(line.jp);
  assert.ok(!shibuyaJp.has(line.jp), `Ped line overlaps Shibuya: ${line.jp}`);
  assert.ok(!harajukuJp.has(line.jp), `Ped line overlaps Harajuku: ${line.jp}`);
  assert.ok(!asakusaJp.has(line.jp), `Ped line overlaps Asakusa: ${line.jp}`);
  assert.ok(!kyotoJp.has(line.jp), `Ped line overlaps Kyoto: ${line.jp}`);
  assert.ok(!osakaJp.has(line.jp), `Ped line overlaps Osaka: ${line.jp}`);
  const ruby = StudyMigrated.buildRubyHtml(line.jp, line.pronunciation, false);
  assert.ok(ruby && ruby.includes('<ruby>'), `Ped line ruby alignment failed: ${line.jp}`);
  assert.ok(enSrc.includes(JSON.stringify(line.ko) + ':'), `Missing en.js translation for ped line: ${line.ko}`);
}

// ---------------------------------------------------------------------------
// 6. 15 NPCs, OKINAWA DIALECT & TRAVEL LESSONS, AND FLIGHT UNLOCK QUEST
// ---------------------------------------------------------------------------
assert.equal(meta.npcs.length, 18, `Expected 18 Okinawa NPCs, got ${meta.npcs.length}`);
const dedicatedNpcs = meta.npcs.filter((n) => n.grade === 'C');
assert.equal(dedicatedNpcs.length, 12, `Expected 12 dedicated Okinawa NPC lessons, got ${dedicatedNpcs.length}`);

function assertValidCustomLesson(l, expectedSpeaker) {
  assert.ok(l && l.id && l.title && l.completionKind === 'zoneLessons', `Lesson ${l && l.id} invalid`);
  assert.ok(Array.isArray(l.dialogue) && l.dialogue.length >= 3, `Lesson ${l.id} needs >= 3 turns`);
  assert.ok(Array.isArray(l.audioFiles) && l.audioFiles.length === l.dialogue.length,
    `Lesson ${l.id} audioFiles must match dialogue length`);
  l.audioFiles.forEach((p, idx) => {
    assert.equal(p, `assets/audio/okinawa/${l.id}_t${idx + 1}.mp3`, `Lesson ${l.id} turn ${idx + 1} audio path mismatch`);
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
    assert.ok(q.question && Array.isArray(q.options) && q.options.length >= 4, `Invalid quiz in ${l.id}`);
    assert.equal(new Set(q.options).size, q.options.length, `Duplicate quiz options in ${l.id}`);
    assert.ok(q.options.includes(q.answer), `Quiz answer not in options in ${l.id}`);
    assert.ok(q.explanation && q.explanation.includes('\n주요 단어\n・'), `Quiz explanation not list-form compatible in ${l.id}`);
    assert.ok(enSrc.includes(JSON.stringify(q.explanation) + ':'), `Missing en.js for quiz explanation in ${l.id}`);
  }
}

const okinawaCorpusParts = [];
let contrastQuizCount = 0;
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
    okinawaCorpusParts.push(npc.customLesson.dialogue.map((d) => d.text).join(' '));
    if (npc.customLesson.quiz.some((q) => q.question.includes('표준어'))) contrastQuizCount++;
  }
}
const okinawaCorpus = okinawaCorpusParts.join(' ');
for (const kw of ['はいさい', 'めんそーれ', 'にふぇーでーびる', '救命胴衣', '合図', 'お会計']) {
  assert.ok(okinawaCorpus.includes(kw), `Dedicated Okinawa lessons missing key term: ${kw}`);
}
assert.ok(contrastQuizCount >= 5, `Expected >= 5 Okinawa dialect standard-Japanese contrast quizzes, got ${contrastQuizCount}`);

// Validate Airport Counter Flight Ticket Unlock Quest (4 turns + required terms)
const fq = meta.flightQuestLesson;
assertValidCustomLesson(fq, '공항 카운터 직원');
assert.equal(fq.dialogue.length, 4, 'Flight unlock quest must have 4 turns');
const fqCorpus = fq.dialogue.map((d) => d.text).join(' ');
for (const term of ['搭乗券', '保安検査', '搭乗口', '窓側', '通路側', '預け荷物']) {
  assert.ok(fqCorpus.includes(term), `Flight unlock quest dialogue missing required term: ${term}`);
}

// ---------------------------------------------------------------------------
// 7. CORAL CAVE (12F) DUNGEON & SAVE PROGRESS ISOLATION
// ---------------------------------------------------------------------------
const shProg = Rpg.getDungeonProgress('shibuya');
const fuProg = Rpg.getDungeonProgress('fushimi');
const doProg = Rpg.getDungeonProgress('dotonbori');
const okProg = Rpg.getDungeonProgress('okinawa');
assert.equal(shProg.maxFloorReached, 14, 'Shibuya progress preserved');
assert.equal(fuProg.maxFloorReached, 8, 'Fushimi progress preserved');
assert.equal(doProg.maxFloorReached, 10, 'Dotonbori progress preserved');
assert.equal(okProg.maxFloorReached, 0, 'Okinawa Coral Cave starts clean at 0 for legacy save');
assert.deepEqual(okProg.unlockedElevators, [1], 'Okinawa Coral Cave starts with 1F elevator only');

Rpg.recordFloorReached(8, 'okinawa');
assert.equal(Rpg.unlockElevator(4, 'okinawa'), true);
assert.equal(Rpg.unlockElevator(8, 'okinawa'), true);
assert.equal(Rpg.getDungeonProgress('okinawa').maxFloorReached, 8);
assert.deepEqual(Rpg.getDungeonProgress('okinawa').unlockedElevators, [1, 4, 8]);
assert.equal(Rpg.getDungeonProgress('dotonbori').maxFloorReached, 10, 'Dotonbori unaffected by Okinawa');
assert.equal(Rpg.getDungeonProgress('fushimi').maxFloorReached, 8, 'Fushimi unaffected by Okinawa');
assert.equal(Rpg.getDungeonProgress('shibuya').maxFloorReached, 14, 'Shibuya unaffected by Okinawa');

// Daily chest isolation
Rpg.noteChestOpened(2, 'okinawa');
assert.equal(Rpg.isChestClaimedToday(2, 'okinawa'), true);
assert.equal(Rpg.isChestClaimedToday(2, 'dotonbori'), false);
assert.equal(Rpg.isChestClaimedToday(2, 'fushimi'), false);
assert.equal(Rpg.isChestClaimedToday(2, 'shibuya'), false);

// Dungeon definition table checks
const okDngDef = Dng.getDungeonDef('okinawa');
assert.equal(okDngDef.id, 'okinawa');
assert.equal(okDngDef.name.ko, '산호 동굴');
assert.equal(okDngDef.floorCount, 12);
assert.deepEqual(okDngDef.elevatorFloors, [1, 4, 8, 12]);
assert.equal(okDngDef.boss.finalFloor, 12);
assert.equal(okDngDef.boss.finalBossId, 'ryugu_coral_dragon');
assert.equal(okDngDef.mpZone, 'dungeon:okinawa');
assert.equal(okDngDef.entrance.zone, 'okinawa');
assert.ok(okDngDef.monsters.ryugu_coral_dragon && okDngDef.monsters.ryugu_coral_dragon.isBoss, '12F Ryugu Coral Dragon boss defined');
assert.ok(Object.keys(okDngDef.monsters).length >= 8, '7 Okinawa mobs + 12F boss defined');

// MP zone resolution
const mpOk = Zones.mpZoneFor('dungeon', { dungeonFloor: 6, dungeonId: 'okinawa' });
assert.equal(mpOk, 'dungeon:okinawa');
assert.ok(Zones.isValidMpZone(mpOk));
assert.equal(Zones.mpZoneFor('dungeon', { dungeonFloor: 6, dungeonId: 'dotonbori' }), 'dungeon:dotonbori');
assert.equal(Zones.mpZoneFor('dungeon', { dungeonFloor: 6, dungeonId: 'fushimi' }), 'dungeon:fushimi');
assert.equal(Zones.mpZoneFor('dungeon', { dungeonFloor: 6 }), 'dungeon:6');

// All 12 floors connectivity, loops, unique themes, elevator spawns
const okThemes = new Set();
for (let f = 1; f <= 12; f++) {
  const L = Dng.generateLayout(f, 'okinawa');
  assert.ok(L && L.rooms.length >= 5, `Coral Cave ${f}F must have >= 5 rooms`);
  const seen = new Set(['15,26']);
  const q = [[15, 26]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx; const ny = y + dy; const k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= L.gridSize || ny >= L.gridSize || seen.has(k) || !L.grid[ny * L.gridSize + nx]) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  const carved = L.grid.filter(Boolean).length;
  assert.equal(seen.size, carved, `Coral Cave ${f}F must be 100% connected (${seen.size}/${carved})`);
  assert.ok(L.edges.length >= L.rooms.length, `Coral Cave ${f}F must include a loop edge`);
  if (f === 12) {
    assert.equal(L.type, 'boss');
    assert.ok(L.rooms.some((r) => r.role === 'boss'));
    assert.ok(L.rooms.some((r) => r.role === 'elevator'));
  } else if (f === 4 || f === 8) {
    assert.ok(L.rooms.some((r) => r.role === 'elevator'));
  }
  const th = Dng.themeForFloor(f, 'okinawa');
  okThemes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));

  const via = Dng.spawnPosForFloor(f, { dungeonId: 'okinawa', viaElevator: true });
  if (f === 4 || f === 8 || f === 12) {
    assert.equal(via.room, 'elevator');
    assert.equal(via.x, -22);
    assert.equal(via.z, 20.6);
  }
}
assert.equal(okThemes.size, 12, `All 12 Coral Cave floors must have unique themes (got ${okThemes.size})`);

// Return spawn sits neatly in front of Coral Cave entrance in Okinawa
const okReturn = Ok.spawnFor('dungeon');
const distToCoralEntrance = Math.hypot(
  okReturn.x - Ok.CORAL_DUNGEON_ENTRANCE.x,
  okReturn.z - Ok.CORAL_DUNGEON_ENTRANCE.z
);
assert.ok(distToCoralEntrance >= 3.5 && distToCoralEntrance <= 6.5,
  `Okinawa return spawn distance invalid (${distToCoralEntrance})`);
assert.equal(okReturn.yaw, 0);

// Enter Coral Cave 1F & 12F Boss, verify lantern/boss & switching back to Dotonbori/Shibuya
const dngGroup = new MockObj();
const dngFx = mockEl();
const infoOk1 = Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'okinawa' });
assert.equal(Dng.getActiveDungeonId(), 'okinawa');
assert.equal(infoOk1.floorCount, 12);
assert.equal(infoOk1.biome.id, 'okinawa_reef');
let hasLantern = false;
dngGroup.traverse((o) => { if (o.isPointLight && o.distance === 17) hasLantern = true; });
assert.ok(hasLantern, 'Coral Cave 1F spawns player-following lantern light');

const infoOk12 = Dng.enterFloor(dngGroup, dngFx, 12, { dungeonId: 'okinawa', viaElevator: true });
assert.equal(infoOk12.isBossFloor, true);
assert.equal(infoOk12.spawnRoom, 'elevator');
const updOk12 = Dng.update(0.016, 1.0, { x: -22, z: 20.6 }, null, () => ({ visible: true, x: 100, y: 100 }), {});
assert.ok(updOk12.boss && updOk12.boss.mobId === 'ryugu_coral_dragon', 'Coral Cave 12F spawns Ryugu Coral Dragon boss');

// Learning tie-in: Coral Cave mob kill registers Japanese word in FSRS deck
Rpg.recordKill('sango_slime', okDngDef.monsters.sango_slime);
assert.ok(Object.values(StudyMigrated.profile.fsrsDeck || {}).some((c) => c && c.word === '珊瑚精'),
  'Defeating Coral Cave mob registers its word in FSRS deck');

// Switch back to Dotonbori, Fushimi & Shibuya still intact
assert.equal(Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'dotonbori' }).dungeonId, 'dotonbori');
assert.equal(Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'fushimi' }).dungeonId, 'fushimi');
assert.equal(Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'shibuya' }).dungeonId, 'shibuya');
Dng.clear(dngGroup);

// ---------------------------------------------------------------------------
// 8. MOCK-THREE OKINAWA SCENE BUILD, COLLISION BOUNDS & DRAW-CALL GUARDRAIL
// ---------------------------------------------------------------------------
const okGroup = new MockObj();
const okFx = mockEl();
const entered = Ok.enter(okGroup, okFx);
assert.ok(entered && entered.spawnPos, 'Ok.enter() must return spawnPos');
assert.equal(Ok.isActive(), true);

const stats = Ok.getStats();
assert.ok(stats, 'getStats() populated after enter()');
assert.equal(stats.pedCount, 31, 'Cycle 531: Heiwa + edge strollers (31 peds)');
assert.equal(stats.npcCount, 18);
assert.equal(stats.pedLineCount, 18);
assert.equal(stats.bumpLineCount, 4);
assert.equal(stats.shopCount, 6);
assert.equal(stats.glbBytes, 0, 'Zero new GLB files');
assert.ok(stats.maxTexturePx <= 512, 'Canvas textures <= 512px');
assert.ok(stats.particleCount <= 110, 'Particle budget <= 110');
assert.ok(stats.instancedCount >= 14, `Expected >= 14 instanced meshes, got ${stats.instancedCount}`);
assert.ok(stats.approxDrawCalls <= 150, `Expected <= 150 approx draw calls, got ${stats.approxDrawCalls}`);

// Collision: clamping, shop push-out, deep sea blocked, Shuri gate center & wooden beach pier walkable!
const clampedEast = Ok.resolveCollision(999, 0);
assert.equal(clampedEast.x, meta.bounds.maxX);
const clampedPierTip = Ok.resolveCollision(0, -999);
assert.equal(clampedPierTip.z, meta.bounds.minZ);
const pushedShop = Ok.resolveCollision(-9.6, 17.0); // inside Okinawa Soba shop
assert.ok(pushedShop.x !== -9.6 || pushedShop.z !== 17.0, 'Shop collider pushes player out');
const pushedSea = Ok.resolveCollision(-12.0, -40.0); // deep emerald ocean blocked
assert.ok(pushedSea.x !== -12.0 || pushedSea.z !== -40.0, 'Deep ocean collider blocks player');
const underShuriGate = Ok.resolveCollision(0, -20.0); // center of Shuri red gate walkable
assert.equal(underShuriGate.x, 0);
assert.equal(underShuriGate.z, -20.0);
const onBeachPier = Ok.resolveCollision(0, -40.0); // wooden beach pier over sea walkable!
assert.equal(onBeachPier.x, 0);
assert.equal(onBeachPier.z, -40.0);

Ok.clear(okGroup);
assert.equal(Ok.isActive(), false, 'clear() resets active flag');
assert.equal(okGroup.children.length, 0, 'clear() empties scene group');

console.log('test-okinawa-zone: PASS');
console.log('scene stats:', JSON.stringify(stats));
