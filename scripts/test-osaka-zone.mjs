#!/usr/bin/env node
// Phase 4 standalone Node stub test for Osaka Dotonbori village (city:osaka),
// Hankyu/Keihan Kyoto -> Osaka unlock quest, shop category rules, Kansai-ben
// comparison quizzes, pedestrian 0-overlap, and Dotonbori Underground Arcade (15F) dungeon.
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

// Seed legacy RPG save (pre-Osaka, only shibuya + fushimi progress) BEFORE loading quest-system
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
    fushimi: { maxFloorReached: 8, unlockedElevators: [1, 5], bossDefeated: false }
  },
  stats: { totalKills: 60, totalGathered: 25, floorsCleared: 14 }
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

const Zones = globalThis.window.KotobaZones;
const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
const Dng = globalThis.window.ShibuyaDungeon;
const Hj = globalThis.window.ShibuyaHarajuku;
const As = globalThis.window.ShibuyaAsakusa;
const Ky = globalThis.window.ShibuyaKyoto;
const Os = globalThis.window.ShibuyaOsaka;

assert.ok(Zones && Study && Rpg && Dng && Hj && As && Ky && Os, 'All modules should mount on window');

// ---------------------------------------------------------------------------
// 1. ZONE REGISTRATION & TRANSITION PLAN
// ---------------------------------------------------------------------------
const osDef = Zones.get('osaka');
assert.ok(osDef, 'osaka zone must be registered');
assert.equal(osDef.mpZone, 'city:osaka');
assert.equal(osDef.townId, 'osaka');
assert.equal(osDef.unlockByDefault, false, 'osaka must be locked by default');
assert.equal(osDef.loader.src, 'js/osaka-system.js');
assert.equal(osDef.loader.global, 'ShibuyaOsaka');
assert.equal(osDef.exitTo.zone, 'kyoto');
assert.equal(osDef.theme.pedVoicePoolId, 'osaka_dotonbori');
assert.equal(osDef.theme.outfitSetId, 'osaka_merchant');
for (const otherId of ['world', 'harajuku', 'asakusa', 'kyoto']) {
  assert.notEqual(osDef.theme.palette.primary, Zones.get(otherId).theme.palette.primary,
    `Osaka palette must be distinct from ${otherId}`);
}

const planToOsaka = Zones.resolveZoneTransition('osaka', {});
assert.equal(planToOsaka.mpZone, 'city:osaka');
assert.equal(planToOsaka.visibleGroupKey, 'osaka');
assert.equal(planToOsaka.hud.minimapLabel, 'OSAKA');

const planToKyoto = Zones.resolveZoneTransition('kyoto', { from: 'osaka' });
assert.equal(planToKyoto.visibleGroupKey, 'kyoto');
assert.ok(planToKyoto.clearTargets.some((c) => c.zoneId === 'osaka' && c.global === 'ShibuyaOsaka'));

// ---------------------------------------------------------------------------
// 2. LEGACY SAVE COMPATIBILITY (old saves keep progress & osaka locked)
// ---------------------------------------------------------------------------
const migratedZones = Zones.sanitizeUnlockedZones(undefined);
assert.ok(migratedZones.includes('world'), 'legacy save keeps world unlocked');
assert.ok(!migratedZones.includes('osaka'), 'legacy save must keep osaka locked');

const legacySave = {
  xp: 7800,
  yen: 48000,
  stamps: 36,
  unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge', 'asakusa', 'kyoto'],
  completed: {
    keigo: ['greeting-boss', 'ryokan-etiquette'],
    zoneLessons: ['as_quest_train_ticket', 'ky_quest_shinkansen_ticket'],
    diaries: [], quotes: [], grammar: [], idioms: [], signs: 8, parries: 4, writings: 3
  }
};
storage.set('kotoba_shibuya_profile_v1', JSON.stringify(legacySave));
new Function('window', studySrc)(globalThis.window);
const StudyMigrated = globalThis.window.KotobaStudy;
assert.equal(StudyMigrated.profile.xp, 7800, 'legacy XP preserved');
assert.equal(StudyMigrated.profile.yen, 48000, 'legacy yen preserved');
assert.equal(StudyMigrated.isZoneUnlocked('kyoto'), true, 'previously unlocked kyoto preserved');
assert.equal(StudyMigrated.isZoneUnlocked('osaka'), false, 'osaka stays locked after legacy migration');

// ---------------------------------------------------------------------------
// 3. HANKYU / KEIHAN UNLOCK QUEST STATE TRANSITIONS
// ---------------------------------------------------------------------------
const beforeStatus = Os.getHankyuQuestStatus(StudyMigrated);
assert.equal(beforeStatus.unlocked, false);
assert.equal(beforeStatus.action, 'hankyu_quest');
assert.equal(beforeStatus.lessonId, 'os_quest_hankyu_ticket');

const unlockRes = Os.completeHankyuUnlock(StudyMigrated);
assert.equal(unlockRes.ok, true);
assert.equal(unlockRes.newlyUnlocked, true);
assert.equal(unlockRes.unlocked, true);
assert.equal(StudyMigrated.isZoneUnlocked('osaka'), true, 'osaka unlocked in save profile');
assert.ok(StudyMigrated.profile.completed.zoneLessons.includes('os_quest_hankyu_ticket'), 'Hankyu quest recorded');
assert.equal(StudyMigrated.profile.townProgress.osaka.unlocked, true);
assert.equal(StudyMigrated.profile.townProgress.osaka.waypointUnlocked, true);

const afterStatus = Os.getHankyuQuestStatus(StudyMigrated);
assert.equal(afterStatus.unlocked, true);
assert.equal(afterStatus.action, 'fast_travel', 'after unlock, kiosk triggers fast_travel');

const repeatUnlock = Os.completeHankyuUnlock(StudyMigrated);
assert.equal(repeatUnlock.newlyUnlocked, false, 'unlock helper is idempotent');

// Kyoto return spawn from Osaka lands neatly in Kyoto Station plaza
const kyFromOsaka = Ky.spawnFor('osaka');
assert.ok(kyFromOsaka.x >= -10 && kyFromOsaka.x <= 10 && kyFromOsaka.z >= 35 && kyFromOsaka.z <= 45,
  'Kyoto spawnFor("osaka") lands at Kyoto Station plaza');

// ---------------------------------------------------------------------------
// 4. SHOP CATEGORY RULE COMPLIANCE (CYCLE 305)
// ---------------------------------------------------------------------------
StudyMigrated.db.wardrobe = wardrobeData;
StudyMigrated.profile.level = 10;
StudyMigrated.profile.yen = 150000;
StudyMigrated.profile.stamps = 80;
StudyMigrated.closeShopSession();

// Menu blocked
assert.equal(Rpg.buyRamenBuff('os_takoyaki_shop').reason, 'shop_required', 'Food order blocked in menu');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', 'Clothing blocked in menu');
assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Item purchase blocked in menu');

// Food shops (os_takoyaki_shop / os_okonomiyaki_shop / os_kushikatsu_shop): food orders ONLY
for (const foodId of ['os_takoyaki_shop', 'os_okonomiyaki_shop', 'os_kushikatsu_shop']) {
  assert.deepEqual(StudyMigrated.getShopCategories(foodId), ['ramen'], `${foodId} registered as food/ramen category`);
  const sess = StudyMigrated.openShopSession(foodId);
  assert.ok(sess && sess.categories.includes('ramen'));
  const mealRes = Rpg.buyRamenBuff(foodId);
  assert.equal(mealRes.ok, true, `${foodId} allows food buff order`);
  assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', `Clothing blocked in ${foodId}`);
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', `Items blocked in ${foodId}`);
  assert.equal(StudyMigrated.buyAvatarGear('gear-weapon-flame').reason, 'shop_required', `Weapon blocked in ${foodId}`);
}

// Market item shop (os_market_shop): items/sell/craft ONLY
assert.deepEqual(StudyMigrated.getShopCategories('os_market_shop'), ['items']);
StudyMigrated.openShopSession('os_market_shop');
assert.equal(Rpg.buyShopItem('onigiri', 1).ok, true, 'os_market_shop allows item purchase');
assert.equal(Rpg.sellMaterial('yakusou', 1).ok, true, 'os_market_shop allows material sale');
assert.equal(Rpg.craftRecipe('craft_kaifuku').ok, true, 'os_market_shop allows workshop crafting');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', 'Clothing blocked in os_market_shop');
assert.equal(Rpg.buyRamenBuff('os_takoyaki_shop').reason, 'shop_required', 'Food order blocked in os_market_shop');

// Clothing boutique (os_fashion_shop): clothing/costumes ONLY
assert.deepEqual(StudyMigrated.getShopCategories('os_fashion_shop'), ['clothing']);
StudyMigrated.openShopSession('os_fashion_shop');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').ok, true, 'os_fashion_shop allows wardrobe purchase');
assert.equal(StudyMigrated.buyAvatarGear('gear-head-beanie').ok, true, 'os_fashion_shop allows clothing gear purchase');
assert.equal(StudyMigrated.buyAvatarGear('gear-weapon-flame').reason, 'shop_required', 'Weapon skin blocked in os_fashion_shop');
assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Item purchase blocked in os_fashion_shop');
assert.equal(Rpg.buyRamenBuff('os_takoyaki_shop').reason, 'shop_required', 'Food order blocked in os_fashion_shop');
StudyMigrated.closeShopSession();

// ---------------------------------------------------------------------------
// 5. PEDESTRIAN POOL 0 OVERLAP (vs Shibuya, Harajuku, Asakusa, AND Kyoto)
// ---------------------------------------------------------------------------
const meta = Os.getMetadata();
const hjMeta = Hj.getMetadata();
const asMeta = As.getMetadata();
const kyMeta = Ky.getMetadata();

assert.equal(meta.dungeonImplemented, true, 'Dotonbori underground dungeon implemented');
assert.ok(meta.pedLines.length >= 18, `Expected >= 18 Osaka ped lines, got ${meta.pedLines.length}`);
assert.ok(meta.bumpLines.length >= 4, `Expected >= 4 Osaka bump lines, got ${meta.bumpLines.length}`);

const shibuyaJp = new Set();
for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
const asakusaJp = new Set([...asMeta.pedLines, ...asMeta.bumpLines].map((l) => l.jp));
const kyotoJp = new Set([...kyMeta.pedLines, ...kyMeta.bumpLines].map((l) => l.jp));
const seenOsakaJp = new Set();

for (const line of [...meta.pedLines, ...meta.bumpLines]) {
  assert.ok(line.id && line.jp && line.pronunciation && line.ko, `Ped line ${line.id} incomplete`);
  assert.ok(line.audio === null || typeof line.audio === 'string', `Ped line ${line.id} audio must be null (TTS fallback) or path`);
  assert.ok(!seenOsakaJp.has(line.jp), `Duplicate Osaka ped line: ${line.jp}`);
  seenOsakaJp.add(line.jp);
  assert.ok(!shibuyaJp.has(line.jp), `Ped line overlaps Shibuya: ${line.jp}`);
  assert.ok(!harajukuJp.has(line.jp), `Ped line overlaps Harajuku: ${line.jp}`);
  assert.ok(!asakusaJp.has(line.jp), `Ped line overlaps Asakusa: ${line.jp}`);
  assert.ok(!kyotoJp.has(line.jp), `Ped line overlaps Kyoto: ${line.jp}`);
  const ruby = StudyMigrated.buildRubyHtml(line.jp, line.pronunciation, false);
  assert.ok(ruby && ruby.includes('<ruby>'), `Ped line ruby alignment failed: ${line.jp}`);
  assert.ok(enSrc.includes(JSON.stringify(line.ko) + ':'), `Missing en.js translation for ped line: ${line.ko}`);
}

// ---------------------------------------------------------------------------
// 6. 15 NPCs, KANSAI-BEN COMPARISON QUIZZES & HANKYU UNLOCK QUEST VALIDITY
// ---------------------------------------------------------------------------
assert.equal(meta.npcs.length, 18, `Expected 18 Osaka NPCs, got ${meta.npcs.length}`);
const dedicatedNpcs = meta.npcs.filter((n) => n.grade === 'C');
assert.equal(dedicatedNpcs.length, 12, `Expected 12 dedicated Kansai-ben NPC lessons, got ${dedicatedNpcs.length}`);

function assertValidCustomLesson(l, expectedSpeaker, expectComparison) {
  assert.ok(l && l.id && l.title && l.completionKind === 'zoneLessons', `Lesson ${l && l.id} invalid`);
  assert.ok(Array.isArray(l.dialogue) && l.dialogue.length >= 3, `Lesson ${l.id} needs >= 3 turns`);
  assert.ok(l.audioFiles === null || (Array.isArray(l.audioFiles) && l.audioFiles.length === l.dialogue.length),
    `Lesson ${l.id} audioFiles must be null (TTS fallback) or match dialogue length`);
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
    if (expectComparison) {
      assert.ok(q.question.includes('표준어'), `Kansai-ben quiz in ${l.id} must be a standard Japanese comparison quiz`);
    }
  }
}

const kansaiCorpusParts = [];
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
    assertValidCustomLesson(npc.customLesson, npc.role, true);
    kansaiCorpusParts.push(npc.customLesson.dialogue.map((d) => d.text).join(' '));
  }
}
const kansaiCorpus = kansaiCorpusParts.join(' ');
for (const kw of ['やん', 'へん', 'ほんま', 'なんでやねん', 'おおきに', 'あかん', 'めっちゃ', 'まけて', '安うして']) {
  assert.ok(kansaiCorpus.includes(kw), `Dedicated Osaka lessons missing key Kansai-ben/bargaining term: ${kw}`);
}

// Validate Hankyu/Keihan Unlock Quest lesson vocabulary coverage
const hq = meta.hankyuQuestLesson;
assertValidCustomLesson(hq, '간사이 전철 역무원', false);
const hqCorpus = hq.dialogue.map((d) => d.text).join(' ');
for (const term of ['切符', '乗り換え', '行き', '準急', '特急']) {
  assert.ok(hqCorpus.includes(term), `Hankyu/Keihan unlock quest dialogue missing required term: ${term}`);
}

// ---------------------------------------------------------------------------
// 7. DOTONBORI UNDERGROUND ARCADE (15F) DUNGEON & SAVE PROGRESS ISOLATION
// ---------------------------------------------------------------------------
const shProg = Rpg.getDungeonProgress('shibuya');
const fuProg = Rpg.getDungeonProgress('fushimi');
const doProg = Rpg.getDungeonProgress('dotonbori');
assert.equal(shProg.maxFloorReached, 14, 'Shibuya progress preserved');
assert.equal(fuProg.maxFloorReached, 8, 'Fushimi progress preserved');
assert.equal(doProg.maxFloorReached, 0, 'Dotonbori starts clean at 0 for legacy save');
assert.deepEqual(doProg.unlockedElevators, [1], 'Dotonbori starts with 1F elevator only');

Rpg.recordFloorReached(10, 'dotonbori');
assert.equal(Rpg.unlockElevator(5, 'dotonbori'), true);
assert.equal(Rpg.unlockElevator(10, 'dotonbori'), true);
assert.equal(Rpg.getDungeonProgress('dotonbori').maxFloorReached, 10);
assert.deepEqual(Rpg.getDungeonProgress('dotonbori').unlockedElevators, [1, 5, 10]);
assert.equal(Rpg.getDungeonProgress('fushimi').maxFloorReached, 8, 'Fushimi unaffected by Dotonbori');
assert.equal(Rpg.getDungeonProgress('shibuya').maxFloorReached, 14, 'Shibuya unaffected by Dotonbori');

// Daily chest isolation
Rpg.noteChestOpened(2, 'dotonbori');
assert.equal(Rpg.isChestClaimedToday(2, 'dotonbori'), true);
assert.equal(Rpg.isChestClaimedToday(2, 'fushimi'), false);
assert.equal(Rpg.isChestClaimedToday(2, 'shibuya'), false);

// Dungeon definition table checks
const doDef = Dng.getDungeonDef('dotonbori');
assert.equal(doDef.id, 'dotonbori');
assert.equal(doDef.name.ko, '도톤보리 지하 상가');
assert.equal(doDef.floorCount, 15);
assert.deepEqual(doDef.elevatorFloors, [1, 5, 10, 15]);
assert.equal(doDef.boss.finalFloor, 15);
assert.equal(doDef.boss.finalBossId, 'oodako_guardian');
assert.equal(doDef.mpZone, 'dungeon:dotonbori');
assert.equal(doDef.entrance.zone, 'osaka');
assert.ok(doDef.monsters.oodako_guardian && doDef.monsters.oodako_guardian.isBoss, '15F Giant Octopus boss defined');
assert.ok(Object.keys(doDef.monsters).length >= 8, '7 Osaka mobs + 15F boss defined');

// MP zone resolution
const mpDo = Zones.mpZoneFor('dungeon', { dungeonFloor: 6, dungeonId: 'dotonbori' });
assert.equal(mpDo, 'dungeon:dotonbori');
assert.ok(Zones.isValidMpZone(mpDo));
assert.equal(Zones.mpZoneFor('dungeon', { dungeonFloor: 6, dungeonId: 'fushimi' }), 'dungeon:fushimi');
assert.equal(Zones.mpZoneFor('dungeon', { dungeonFloor: 6 }), 'dungeon:6');

// All 15 floors connectivity, loops, unique themes, elevator spawns
const doThemes = new Set();
for (let f = 1; f <= 15; f++) {
  const L = Dng.generateLayout(f, 'dotonbori');
  assert.ok(L && L.rooms.length >= 5, `Dotonbori ${f}F must have >= 5 rooms`);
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
  assert.equal(seen.size, carved, `Dotonbori ${f}F must be 100% connected (${seen.size}/${carved})`);
  assert.ok(L.edges.length >= L.rooms.length, `Dotonbori ${f}F must include a loop edge`);
  if (f === 15) {
    assert.equal(L.type, 'boss');
    assert.ok(L.rooms.some((r) => r.role === 'boss'));
    assert.ok(L.rooms.some((r) => r.role === 'elevator'));
  } else if (f % 5 === 0) {
    assert.ok(L.rooms.some((r) => r.role === 'elevator'));
  }
  const th = Dng.themeForFloor(f, 'dotonbori');
  doThemes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));

  const via = Dng.spawnPosForFloor(f, { dungeonId: 'dotonbori', viaElevator: true });
  if (f % 5 === 0) {
    assert.equal(via.room, 'elevator');
    assert.equal(via.x, -22);
    assert.equal(via.z, 20.6);
  }
}
assert.equal(doThemes.size, 15, `All 15 Dotonbori floors must have unique themes (got ${doThemes.size})`);

// Return spawn sits neatly in front of Dotonbori entrance in Osaka
const osReturn = Os.spawnFor('dungeon');
const distToDoEntrance = Math.hypot(
  osReturn.x - Os.DOTONBORI_DUNGEON_ENTRANCE.x,
  osReturn.z - Os.DOTONBORI_DUNGEON_ENTRANCE.z
);
assert.ok(distToDoEntrance >= 3.5 && distToDoEntrance <= 6.5, `Osaka return spawn distance invalid (${distToDoEntrance})`);
assert.equal(osReturn.yaw, 0);

// Enter Dotonbori 1F & 15F Boss, verify lantern/instancing/boss & switching back to Fushimi/Shibuya
const dngGroup = new MockObj();
const dngFx = mockEl();
const infoDo1 = Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'dotonbori' });
assert.equal(Dng.getActiveDungeonId(), 'dotonbori');
assert.equal(infoDo1.floorCount, 15);
assert.equal(infoDo1.biome.id, 'dotonbori_arcade');
let hasLantern = false;
dngGroup.traverse((o) => { if (o.isPointLight && o.distance === 17) hasLantern = true; });
assert.ok(hasLantern, 'Dotonbori 1F spawns player-following lantern light');

const infoDo15 = Dng.enterFloor(dngGroup, dngFx, 15, { dungeonId: 'dotonbori', viaElevator: true });
assert.equal(infoDo15.isBossFloor, true);
assert.equal(infoDo15.spawnRoom, 'elevator');
const updDo15 = Dng.update(0.016, 1.0, { x: -22, z: 20.6 }, null, () => ({ visible: true, x: 100, y: 100 }), {});
assert.ok(updDo15.boss && updDo15.boss.mobId === 'oodako_guardian', 'Dotonbori 15F spawns Giant Octopus Guardian boss');

// Learning tie-in: Dotonbori mob kill registers Japanese word in FSRS deck
Rpg.recordKill('tako_ko', doDef.monsters.tako_ko);
assert.ok(Object.values(StudyMigrated.profile.fsrsDeck || {}).some((c) => c && c.word === '小蛸'),
  'Defeating Dotonbori mob registers its word in FSRS deck');

// Switch to Fushimi & Shibuya still intact
const infoFu1 = Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'fushimi' });
assert.equal(infoFu1.dungeonId, 'fushimi');
const infoSh1 = Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'shibuya' });
assert.equal(infoSh1.dungeonId, 'shibuya');
Dng.clear(dngGroup);

// ---------------------------------------------------------------------------
// 8. MOCK-THREE OSAKA SCENE BUILD, COLLISION BOUNDS & DRAW-CALL GUARDRAIL
// ---------------------------------------------------------------------------
const osGroup = new MockObj();
const osFx = mockEl();
const entered = Os.enter(osGroup, osFx);
assert.ok(entered && entered.spawnPos, 'Os.enter() must return spawnPos');
assert.equal(Os.isActive(), true);

const stats = Os.getStats();
assert.ok(stats, 'getStats() populated after enter()');
assert.equal(stats.pedCount, 24, 'Cycle 458: Kuromon strollers (24 peds)');
assert.equal(stats.npcCount, 18); // cycle 462 Kuromon crab
assert.equal(stats.pedLineCount, 18);
assert.equal(stats.bumpLineCount, 4);
assert.equal(stats.glbBytes, 0, 'Zero new GLB files');
assert.ok(stats.maxTexturePx <= 512, 'Canvas textures <= 512px');
assert.ok(stats.particleCount <= 110, 'Particle budget <= 110');
assert.ok(stats.instancedCount >= 12, `Expected >= 12 instanced meshes, got ${stats.instancedCount}`);
assert.ok(stats.approxDrawCalls <= 150, `Expected <= 150 approx draw calls (Kyoto level), got ${stats.approxDrawCalls}`);

// Collision: clamping, shop push-out, canal water blocked, Ebisubashi bridge walkable!
const clamped = Os.resolveCollision(999, -999);
assert.equal(clamped.x, meta.bounds.maxX);
assert.equal(clamped.z, meta.bounds.minZ);
const pushedShop = Os.resolveCollision(-9.6, 17.0); // inside Takoyaki shop
assert.ok(pushedShop.x !== -9.6 || pushedShop.z !== 17.0, 'Shop collider pushes player out');
const pushedCanal = Os.resolveCollision(-12.0, -26.0); // inside Dotonbori canal water
assert.ok(pushedCanal.x !== -12.0 || pushedCanal.z !== -26.0, 'Canal water collider blocks player');
const onBridge = Os.resolveCollision(0, -26.0); // center of Ebisubashi bridge is walkable!
assert.equal(onBridge.x, 0);
assert.equal(onBridge.z, -26.0);

Os.clear(osGroup);
assert.equal(Os.isActive(), false, 'clear() resets active flag');
assert.equal(osGroup.children.length, 0, 'clear() empties scene group');

console.log('test-osaka-zone: PASS');
console.log('scene stats:', JSON.stringify(stats));
