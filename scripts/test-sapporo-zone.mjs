#!/usr/bin/env node
// Phase 6 standalone Node stub test for Sapporo winter village (city:sapporo),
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

assert.ok(Zones && Study && Rpg && Dng && Roads && Hj && As && Ky && Os && Ok && Sp, 'All modules should mount on window');

// ---------------------------------------------------------------------------
// 1. ZONE REGISTRATION & TRANSITION PLAN (sapporo + road_sapporo_snow)
// ---------------------------------------------------------------------------
const spDef = Zones.get('sapporo');
assert.ok(spDef, 'sapporo zone must be registered');
assert.equal(spDef.mpZone, 'city:sapporo');
assert.equal(spDef.townId, 'sapporo');
assert.equal(spDef.unlockByDefault, false, 'sapporo must be locked by default');
assert.equal(spDef.loader.src, 'js/sapporo-system.js');
assert.equal(spDef.loader.global, 'ShibuyaSapporo');
assert.equal(spDef.exitTo.zone, 'okinawa');
assert.equal(spDef.theme.pedVoicePoolId, 'sapporo_odori');
assert.equal(spDef.theme.outfitSetId, 'sapporo_winter');
for (const otherId of ['world', 'harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa']) {
  assert.notEqual(spDef.theme.palette.primary, Zones.get(otherId).theme.palette.primary,
    `Sapporo palette must be distinct from ${otherId}`);
}

const snowRoadDef = Zones.get('road_sapporo_snow');
assert.ok(snowRoadDef, 'road_sapporo_snow zone must be registered');
assert.equal(snowRoadDef.mpZone, 'field:road_sapporo_snow');
assert.equal(snowRoadDef.unlockByDefault, true);
assert.equal(snowRoadDef.townId, 'shibuya');

const planToSapporo = Zones.resolveZoneTransition('sapporo', {});
assert.equal(planToSapporo.mpZone, 'city:sapporo');
assert.equal(planToSapporo.visibleGroupKey, 'sapporo');
assert.equal(planToSapporo.hud.minimapLabel, 'SAPPORO');

const planToOkinawa = Zones.resolveZoneTransition('okinawa', { from: 'sapporo' });
assert.equal(planToOkinawa.visibleGroupKey, 'okinawa');
assert.ok(planToOkinawa.clearTargets.some((c) => c.zoneId === 'sapporo' && c.global === 'ShibuyaSapporo'));

// ---------------------------------------------------------------------------
// 2. LEGACY SAVE COMPATIBILITY (old saves keep progress & sapporo locked)
// ---------------------------------------------------------------------------
const migratedZones = Zones.sanitizeUnlockedZones(undefined);
assert.ok(migratedZones.includes('world'), 'legacy save keeps world unlocked');
assert.ok(migratedZones.includes('road_sapporo_snow'), 'legacy save unlocks snow road');
assert.ok(!migratedZones.includes('sapporo'), 'legacy save must keep sapporo locked');

const legacySave = {
  xp: 12400,
  yen: 78000,
  stamps: 55,
  unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge', 'asakusa', 'kyoto', 'osaka', 'okinawa'],
  completed: {
    keigo: ['greeting-boss', 'ryokan-etiquette'],
    zoneLessons: ['as_quest_train_ticket', 'ky_quest_shinkansen_ticket', 'os_quest_hankyu_ticket', 'ok_quest_flight_ticket'],
    diaries: [], quotes: [], grammar: [], idioms: [], signs: 10, parries: 5, writings: 4
  }
};
storage.set('kotoba_shibuya_profile_v1', JSON.stringify(legacySave));
new Function('window', studySrc)(globalThis.window);
const StudyMigrated = globalThis.window.KotobaStudy;
assert.equal(StudyMigrated.profile.xp, 12400, 'legacy XP preserved');
assert.equal(StudyMigrated.profile.yen, 78000, 'legacy yen preserved');
assert.equal(StudyMigrated.isZoneUnlocked('okinawa'), true, 'previously unlocked okinawa preserved');
assert.equal(StudyMigrated.isZoneUnlocked('sapporo'), false, 'sapporo stays locked after legacy migration');

// ---------------------------------------------------------------------------
// 3. WALKING OPEN + WINTER AIRPORT FLIGHT (FAST TRAVEL) UNLOCK QUEST
// ---------------------------------------------------------------------------
// Cycle 337: snow road walking is open even while sapporo fast travel
// is locked; the flight quest below gates fast travel only.
const gateLocked = Roads.evaluateUnlockGate('sapporo', StudyMigrated);
assert.equal(gateLocked.allowed, true, 'road_sapporo_snow walking open while fast-travel locked');

const beforeStatus = Sp.getFlightQuestStatus(StudyMigrated);
assert.equal(beforeStatus.unlocked, false);
assert.equal(beforeStatus.action, 'flight_quest');
assert.equal(beforeStatus.lessonId, 'sp_quest_flight_ticket');

const unlockRes = Sp.completeFlightUnlock(StudyMigrated);
assert.equal(unlockRes.ok, true);
assert.equal(unlockRes.newlyUnlocked, true);
assert.equal(unlockRes.unlocked, true);
assert.equal(StudyMigrated.isZoneUnlocked('sapporo'), true, 'sapporo unlocked in save profile');
assert.ok(StudyMigrated.profile.completed.zoneLessons.includes('sp_quest_flight_ticket'), 'Flight quest recorded');
assert.equal(StudyMigrated.profile.townProgress.sapporo.unlocked, true);
assert.equal(StudyMigrated.profile.townProgress.sapporo.waypointUnlocked, true);

const gateUnlocked = Roads.evaluateUnlockGate('sapporo', StudyMigrated);
assert.equal(gateUnlocked.allowed, true, 'road_sapporo_snow gate allows entry once sapporo is unlocked');

const afterStatus = Sp.getFlightQuestStatus(StudyMigrated);
assert.equal(afterStatus.unlocked, true);
assert.equal(afterStatus.action, 'fast_travel', 'after unlock, airport counter triggers fast_travel');

const repeatUnlock = Sp.completeFlightUnlock(StudyMigrated);
assert.equal(repeatUnlock.newlyUnlocked, false, 'unlock helper is idempotent');

// Okinawa return spawn from Sapporo lands neatly in Naha Airport plaza
const okFromSapporo = Ok.spawnFor('sapporo');
assert.ok(okFromSapporo.x >= -10 && okFromSapporo.x <= 10 && okFromSapporo.z >= 35 && okFromSapporo.z <= 45,
  'Okinawa spawnFor("sapporo") lands at Naha Airport plaza');

// Snow road <-> Sapporo bidirectional spawns
assert.ok(Sp.SNOW_ROAD_EXIT, 'sapporo exposes SNOW_ROAD_EXIT');
const spFromRoad = Sp.spawnFor('road_sapporo_snow');
assert.ok(spFromRoad.x < -5 && spFromRoad.z < -15, 'sapporo spawnFor(road_sapporo_snow) lands near west snow road gate');
const roadFromSp = Roads.spawnFor('road_sapporo_snow', 'sapporo');
assert.ok(roadFromSp.z < -40, 'road_sapporo_snow spawnFor(sapporo) lands near north Sapporo gate');

// ---------------------------------------------------------------------------
// 4. SHOP CATEGORY RULE COMPLIANCE (CYCLE 305)
// ---------------------------------------------------------------------------
StudyMigrated.db.wardrobe = wardrobeData;
StudyMigrated.profile.level = 10;
StudyMigrated.profile.yen = 150000;
StudyMigrated.profile.stamps = 80;
StudyMigrated.closeShopSession();

// Menu blocked
assert.equal(Rpg.buyRamenBuff('sp_miso_ramen_shop').reason, 'shop_required', 'Food order blocked in menu');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', 'Clothing blocked in menu');
assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Item purchase blocked in menu');

// Food shops (sp_miso_ramen_shop / sp_jingisukan_shop): food orders ONLY
for (const foodId of ['sp_miso_ramen_shop', 'sp_jingisukan_shop']) {
  assert.deepEqual(StudyMigrated.getShopCategories(foodId), ['ramen'], `${foodId} registered as food/ramen category`);
  const sess = StudyMigrated.openShopSession(foodId);
  assert.ok(sess && sess.categories.includes('ramen'));
  const mealRes = Rpg.buyRamenBuff(foodId);
  assert.equal(mealRes.ok, true, `${foodId} allows food buff order`);
  assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', `Clothing blocked in ${foodId}`);
  assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', `Items blocked in ${foodId}`);
  assert.equal(StudyMigrated.buyAvatarGear('gear-weapon-flame').reason, 'shop_required', `Weapon blocked in ${foodId}`);
}

// Market item shop (sp_snow_market_shop): items/sell/craft ONLY
assert.deepEqual(StudyMigrated.getShopCategories('sp_snow_market_shop'), ['items']);
StudyMigrated.openShopSession('sp_snow_market_shop');
assert.equal(Rpg.buyShopItem('onigiri', 1).ok, true, 'sp_snow_market_shop allows item purchase');
assert.equal(Rpg.sellMaterial('yakusou', 1).ok, true, 'sp_snow_market_shop allows material sale');
assert.equal(Rpg.craftRecipe('craft_kaifuku').ok, true, 'sp_snow_market_shop allows workshop crafting');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').reason, 'shop_required', 'Clothing blocked in sp_snow_market_shop');
assert.equal(Rpg.buyRamenBuff('sp_miso_ramen_shop').reason, 'shop_required', 'Food order blocked in sp_snow_market_shop');

// Winter clothing shop (sp_winter_wear_shop): clothing/costumes ONLY
assert.deepEqual(StudyMigrated.getShopCategories('sp_winter_wear_shop'), ['clothing']);
StudyMigrated.openShopSession('sp_winter_wear_shop');
assert.equal(StudyMigrated.buyWardrobeItem(wardrobeData[1].id, 'yen').ok, true, 'sp_winter_wear_shop allows wardrobe purchase');
assert.equal(StudyMigrated.buyAvatarGear('gear-head-beanie').ok, true, 'sp_winter_wear_shop allows clothing gear purchase');
assert.equal(StudyMigrated.buyAvatarGear('gear-weapon-flame').reason, 'shop_required', 'Weapon skin blocked in sp_winter_wear_shop');
assert.equal(Rpg.buyShopItem('onigiri', 1).reason, 'shop_required', 'Item purchase blocked in sp_winter_wear_shop');
assert.equal(Rpg.buyRamenBuff('sp_miso_ramen_shop').reason, 'shop_required', 'Food order blocked in sp_winter_wear_shop');
StudyMigrated.closeShopSession();

// ---------------------------------------------------------------------------
// 5. PEDESTRIAN POOL 0 OVERLAP (vs Shibuya, Harajuku, Asakusa, Kyoto, Osaka, AND Okinawa)
// ---------------------------------------------------------------------------
const meta = Sp.getMetadata();
const hjMeta = Hj.getMetadata();
const asMeta = As.getMetadata();
const kyMeta = Ky.getMetadata();
const osMeta = Os.getMetadata();
const okMeta = Ok.getMetadata();

assert.equal(meta.dungeonImplemented, true, 'Ice Cave 15F dungeon implemented');
assert.ok(meta.pedLines.length >= 18, `Expected >= 18 Sapporo ped lines, got ${meta.pedLines.length}`);
assert.ok(meta.bumpLines.length >= 4, `Expected >= 4 Sapporo bump lines, got ${meta.bumpLines.length}`);

const shibuyaJp = new Set();
for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
const asakusaJp = new Set([...asMeta.pedLines, ...asMeta.bumpLines].map((l) => l.jp));
const kyotoJp = new Set([...kyMeta.pedLines, ...kyMeta.bumpLines].map((l) => l.jp));
const osakaJp = new Set([...osMeta.pedLines, ...osMeta.bumpLines].map((l) => l.jp));
const okinawaJp = new Set([...okMeta.pedLines, ...okMeta.bumpLines].map((l) => l.jp));
const seenSapporoJp = new Set();

for (const line of [...meta.pedLines, ...meta.bumpLines]) {
  assert.ok(line.id && line.jp && line.pronunciation && line.ko, `Ped line ${line.id} incomplete`);
  assert.equal(line.audio, `assets/audio/sapporo/${line.id}.mp3`, `Ped line ${line.id} audio path mismatch`);
  assert.ok(!seenSapporoJp.has(line.jp), `Duplicate Sapporo ped line: ${line.jp}`);
  seenSapporoJp.add(line.jp);
  assert.ok(!shibuyaJp.has(line.jp), `Ped line overlaps Shibuya: ${line.jp}`);
  assert.ok(!harajukuJp.has(line.jp), `Ped line overlaps Harajuku: ${line.jp}`);
  assert.ok(!asakusaJp.has(line.jp), `Ped line overlaps Asakusa: ${line.jp}`);
  assert.ok(!kyotoJp.has(line.jp), `Ped line overlaps Kyoto: ${line.jp}`);
  assert.ok(!osakaJp.has(line.jp), `Ped line overlaps Osaka: ${line.jp}`);
  assert.ok(!okinawaJp.has(line.jp), `Ped line overlaps Okinawa: ${line.jp}`);
  const ruby = StudyMigrated.buildRubyHtml(line.jp, line.pronunciation, false);
  assert.ok(ruby && ruby.includes('<ruby>'), `Ped line ruby alignment failed: ${line.jp}`);
  assert.ok(enSrc.includes(JSON.stringify(line.ko) + ':'), `Missing en.js translation for ped line: ${line.ko}`);
}

// ---------------------------------------------------------------------------
// 6. 15 NPCs, HOKKAIDO DIALECT & WINTER LESSONS, AND FLIGHT UNLOCK QUEST
// ---------------------------------------------------------------------------
assert.equal(meta.npcs.length, 17, `Expected 17 Sapporo NPCs, got ${meta.npcs.length}`);
const dedicatedNpcs = meta.npcs.filter((n) => n.grade === 'C');
assert.equal(dedicatedNpcs.length, 11, `Expected 11 dedicated Sapporo NPC lessons, got ${dedicatedNpcs.length}`);

function assertValidCustomLesson(l, expectedSpeaker) {
  assert.ok(l && l.id && l.title && l.completionKind === 'zoneLessons', `Lesson ${l && l.id} invalid`);
  assert.ok(Array.isArray(l.dialogue) && l.dialogue.length >= 3, `Lesson ${l.id} needs >= 3 turns`);
  assert.ok(Array.isArray(l.audioFiles) && l.audioFiles.length === l.dialogue.length,
    `Lesson ${l.id} audioFiles must match dialogue length`);
  l.audioFiles.forEach((p, idx) => {
    assert.equal(p, `assets/audio/sapporo/${l.id}_t${idx + 1}.mp3`, `Lesson ${l.id} turn ${idx + 1} audio path mismatch`);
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

const sapporoCorpusParts = [];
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
    sapporoCorpusParts.push(npc.customLesson.dialogue.map((d) => d.text).join(' '));
    if (npc.customLesson.quiz.some((q) => q.question.includes('표준어'))) contrastQuizCount++;
  }
}
const sapporoCorpus = sapporoCorpusParts.join(' ');
for (const kw of ['なまら', 'しばれる', 'したっけ', 'なげる', 'めんこい', 'そだねー', '硬め', '路面凍結']) {
  assert.ok(sapporoCorpus.includes(kw), `Dedicated Sapporo lessons missing key term: ${kw}`);
}
assert.ok(contrastQuizCount >= 6, `Expected >= 6 Hokkaido dialect standard-Japanese contrast quizzes, got ${contrastQuizCount}`);

// Validate Airport Counter Winter Flight Ticket Unlock Quest (4 turns + required terms)
const fq = meta.flightQuestLesson;
assertValidCustomLesson(fq, '공항 카운터 직원');
assert.equal(fq.dialogue.length, 4, 'Flight unlock quest must have 4 turns');
const fqCorpus = fq.dialogue.map((d) => d.text).join(' ');
for (const term of ['新千歳', '雪まつり', '欠航', '遅延', '防寒着', '搭乗口']) {
  assert.ok(fqCorpus.includes(term), `Flight unlock quest dialogue missing required term: ${term}`);
}

// ---------------------------------------------------------------------------
// 7. ICE CAVE / SNOW UNDERGROUND CORRIDOR (15F) DUNGEON & SAVE ISOLATION
// ---------------------------------------------------------------------------
const shProg = Rpg.getDungeonProgress('shibuya');
const okProg = Rpg.getDungeonProgress('okinawa');
const spProg = Rpg.getDungeonProgress('sapporo');
assert.equal(shProg.maxFloorReached, 14, 'Shibuya progress preserved');
assert.equal(okProg.maxFloorReached, 8, 'Okinawa progress preserved');
assert.equal(spProg.maxFloorReached, 0, 'Sapporo Ice Cave starts clean at 0 for legacy save');
assert.deepEqual(spProg.unlockedElevators, [1], 'Sapporo Ice Cave starts with 1F elevator only');

Rpg.recordFloorReached(10, 'sapporo');
assert.equal(Rpg.unlockElevator(5, 'sapporo'), true);
assert.equal(Rpg.unlockElevator(10, 'sapporo'), true);
assert.equal(Rpg.getDungeonProgress('sapporo').maxFloorReached, 10);
assert.deepEqual(Rpg.getDungeonProgress('sapporo').unlockedElevators, [1, 5, 10]);
assert.equal(Rpg.getDungeonProgress('okinawa').maxFloorReached, 8, 'Okinawa unaffected by Sapporo');
assert.equal(Rpg.getDungeonProgress('shibuya').maxFloorReached, 14, 'Shibuya unaffected by Sapporo');

// Daily chest isolation
Rpg.noteChestOpened(3, 'sapporo');
assert.equal(Rpg.isChestClaimedToday(3, 'sapporo'), true);
assert.equal(Rpg.isChestClaimedToday(3, 'okinawa'), false);
assert.equal(Rpg.isChestClaimedToday(3, 'shibuya'), false);

// Dungeon definition table checks
const spDngDef = Dng.getDungeonDef('sapporo');
assert.equal(spDngDef.id, 'sapporo');
assert.equal(spDngDef.name.ko, '빙설 지하 회랑');
assert.equal(spDngDef.floorCount, 15);
assert.deepEqual(spDngDef.elevatorFloors, [1, 5, 10, 15]);
assert.equal(spDngDef.boss.finalFloor, 15);
assert.equal(spDngDef.boss.finalBossId, 'yuki_kami_queen');
assert.equal(spDngDef.mpZone, 'dungeon:sapporo');
assert.equal(spDngDef.entrance.zone, 'sapporo');
assert.ok(spDngDef.monsters.yuki_kami_queen && spDngDef.monsters.yuki_kami_queen.isBoss, '15F Snow Goddess Queen boss defined');
assert.ok(Object.keys(spDngDef.monsters).length >= 8, '7 Sapporo mobs + 15F boss defined');

// MP zone resolution
const mpSp = Zones.mpZoneFor('dungeon', { dungeonFloor: 7, dungeonId: 'sapporo' });
assert.equal(mpSp, 'dungeon:sapporo');
assert.ok(Zones.isValidMpZone(mpSp));
assert.equal(Zones.mpZoneFor('dungeon', { dungeonFloor: 7, dungeonId: 'okinawa' }), 'dungeon:okinawa');
assert.equal(Zones.mpZoneFor('dungeon', { dungeonFloor: 7 }), 'dungeon:7');

// All 15 floors connectivity, loops, unique themes, elevator spawns
const spThemes = new Set();
for (let f = 1; f <= 15; f++) {
  const L = Dng.generateLayout(f, 'sapporo');
  assert.ok(L && L.rooms.length >= 5, `Ice Cave ${f}F must have >= 5 rooms`);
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
  assert.equal(seen.size, carved, `Ice Cave ${f}F must be 100% connected (${seen.size}/${carved})`);
  assert.ok(L.edges.length >= L.rooms.length, `Ice Cave ${f}F must include a loop edge`);
  if (f === 15) {
    assert.equal(L.type, 'boss');
    assert.ok(L.rooms.some((r) => r.role === 'boss'));
    assert.ok(L.rooms.some((r) => r.role === 'elevator'));
  } else if (f === 5 || f === 10) {
    assert.ok(L.rooms.some((r) => r.role === 'elevator'));
  }
  const th = Dng.themeForFloor(f, 'sapporo');
  spThemes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));

  const via = Dng.spawnPosForFloor(f, { dungeonId: 'sapporo', viaElevator: true });
  if (f === 5 || f === 10 || f === 15) {
    assert.equal(via.room, 'elevator');
    assert.equal(via.x, -22);
    assert.equal(via.z, 20.6);
  }
}
assert.equal(spThemes.size, 15, `All 15 Ice Cave floors must have unique themes (got ${spThemes.size})`);

// Return spawn sits neatly in front of Ice Cave entrance in Sapporo
const spReturn = Sp.spawnFor('dungeon');
const distToIceEntrance = Math.hypot(
  spReturn.x - Sp.ICE_DUNGEON_ENTRANCE.x,
  spReturn.z - Sp.ICE_DUNGEON_ENTRANCE.z
);
assert.ok(distToIceEntrance >= 3.5 && distToIceEntrance <= 6.5,
  `Sapporo return spawn distance invalid (${distToIceEntrance})`);
assert.equal(spReturn.yaw, 0);

// Enter Ice Cave 1F & 15F Boss, verify lantern/boss & switching back
const dngGroup = new MockObj();
const dngFx = mockEl();
const infoSp1 = Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'sapporo' });
assert.equal(Dng.getActiveDungeonId(), 'sapporo');
assert.equal(infoSp1.floorCount, 15);
assert.equal(infoSp1.biome.id, 'sapporo_frost');
let hasLantern = false;
dngGroup.traverse((o) => { if (o.isPointLight && o.distance === 17) hasLantern = true; });
assert.ok(hasLantern, 'Ice Cave 1F spawns player-following lantern light');

const infoSp15 = Dng.enterFloor(dngGroup, dngFx, 15, { dungeonId: 'sapporo', viaElevator: true });
assert.equal(infoSp15.isBossFloor, true);
assert.equal(infoSp15.spawnRoom, 'elevator');
const updSp15 = Dng.update(0.016, 1.0, { x: -22, z: 20.6 }, null, () => ({ visible: true, x: 100, y: 100 }), {});
assert.ok(updSp15.boss && updSp15.boss.mobId === 'yuki_kami_queen', 'Ice Cave 15F spawns Snow Goddess Queen boss');

// Learning tie-in: Ice Cave mob kill registers Japanese word in FSRS deck
Rpg.recordKill('yuki_daruma', spDngDef.monsters.yuki_daruma);
assert.ok(Object.values(StudyMigrated.profile.fsrsDeck || {}).some((c) => c && c.word === '雪達磨'),
  'Defeating Ice Cave mob registers its word in FSRS deck');

// Switch back to Okinawa & Shibuya still intact
assert.equal(Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'okinawa' }).dungeonId, 'okinawa');
assert.equal(Dng.enterFloor(dngGroup, dngFx, 1, { dungeonId: 'shibuya' }).dungeonId, 'shibuya');
Dng.clear(dngGroup);

// ---------------------------------------------------------------------------
// 8. MOCK-THREE SAPPORO SCENE BUILD, COLLISION BOUNDS & DRAW-CALL GUARDRAIL
// ---------------------------------------------------------------------------
const spGroup = new MockObj();
const spFx = mockEl();
const entered = Sp.enter(spGroup, spFx);
assert.ok(entered && entered.spawnPos, 'Sp.enter() must return spawnPos');
assert.equal(Sp.isActive(), true);

const stats = Sp.getStats();
assert.ok(stats, 'getStats() populated after enter()');
assert.equal(stats.pedCount, 43, 'Cycle 532+539+548: edge strollers (43 peds)');
assert.equal(stats.npcCount, 17);
assert.equal(stats.pedLineCount, 18);
assert.equal(stats.bumpLineCount, 4);
assert.equal(stats.shopCount, 6);
assert.equal(stats.sculptureCount, 4);
assert.equal(stats.glbBytes, 0, 'Zero new GLB files');
assert.ok(stats.maxTexturePx <= 512, 'Canvas textures <= 512px');
assert.ok(stats.particleCount <= 110, 'Particle budget <= 110');
assert.ok(stats.instancedCount >= 14, `Expected >= 14 instanced meshes, got ${stats.instancedCount}`);
assert.ok(stats.approxDrawCalls <= 150, `Expected <= 150 approx draw calls, got ${stats.approxDrawCalls}`);

// Collision: clamping, shop push-out, Clock Tower push-out, Odori arch center & TV Tower center walkable
const clampedEast = Sp.resolveCollision(999, 0);
assert.equal(clampedEast.x, meta.bounds.maxX);
const pushedShop = Sp.resolveCollision(-9.6, 17.0); // inside Miso Ramen shop
assert.ok(pushedShop.x !== -9.6 || pushedShop.z !== 17.0, 'Shop collider pushes player out');
const pushedClock = Sp.resolveCollision(-19.5, 4.0); // inside Clock Tower
assert.ok(pushedClock.x !== -19.5 || pushedClock.z !== 4.0, 'Clock Tower collider pushes player out');
const underOdoriArch = Sp.resolveCollision(0, 25.0); // center of Odori arch walkable
assert.equal(underOdoriArch.x, 0);
assert.equal(underOdoriArch.z, 25.0);
const underTvTower = Sp.resolveCollision(0, -34.0); // center under TV Tower legs walkable
assert.equal(underTvTower.x, 0);
assert.equal(underTvTower.z, -34.0);

Sp.drawMinimap(mockCtx, 144, 144, { x: 0, z: 0 }, 0);
Sp.clear(spGroup);
assert.equal(Sp.isActive(), false, 'clear() resets active flag');
assert.equal(spGroup.children.length, 0, 'clear() empties scene group');

console.log('test-sapporo-zone: PASS');
console.log('scene stats (draw-call estimate):', JSON.stringify(stats));
