#!/usr/bin/env node
// Cycle 318 standalone Node stub test for Roads to Villages (마을로 가는 길):
// verifies zone registration (field:<id>), legacy save migration compatibility,
// walking-open rule (ticket quests gate fast travel only), bidirectional portal
// graph & spawns across outskirts/roads/villages, Okinawa port ferry boat & pier
// collision, mock-THREE draw-call budgets (<= 140), and English i18n coverage.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
const roadsSrc = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
const outSrc = readFileSync(join(root, 'game', 'js', 'outskirts-system.js'), 'utf8');
const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
const osSrc = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
const okSrc = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
const spSrc = readFileSync(join(root, 'game', 'js', 'sapporo-system.js'), 'utf8');
const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');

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
    this.visible = true;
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
  constructor() { this.attributes = {}; }
  setAttribute(name, attr) { this.attributes[name] = attr; }
}
const mockCtx = {
  fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', lineJoin: '', font: '', textAlign: '',
  fillRect() {}, strokeRect() {}, clearRect() {}, drawImage() {},
  beginPath() {}, closePath() {}, arc() {}, fill() {}, stroke() {},
  moveTo() {}, lineTo() {}, fillText() {}, save() {}, restore() {}, translate() {}, rotate() {},
  createRadialGradient: () => ({ addColorStop() {} })
};
const mockEl = () => ({
  style: {}, className: '', innerHTML: '', width: 0, height: 0,
  children: [], parentNode: null,
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
  removeChild(c) {
    const idx = this.children.indexOf(c);
    if (idx >= 0) this.children.splice(idx, 1);
    c.parentNode = null;
  },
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
    BufferAttribute: class { constructor(array) { this.array = array; this.needsUpdate = false; } },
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
    makeOutlinedMesh: (geo) => { const m = new MockMesh(geo, {}); m.add(new MockMesh(geo, {})); return m; },
    // Cycle 357: road NPC activity pose (real helper covered by test-npc-activity).
    villageNpcActivityPose: () => ({ kind: 'chat', armLx: -0.5, armLz: 0.4, armRx: -0.5, armRz: -0.4, headX: 0.1, headY: 0.2, bob: 0.01 })
  },
  KotobaRpgData: { ITEMS: {}, MONSTERS: {}, STAMP_SPOTS: [] }
};

// Load modules in browser order
new Function('window', enSrc)(globalThis.window);
new Function('window', zoneSrc)(globalThis.window);
new Function('window', studySrc)(globalThis.window);
new Function('window', roadsSrc)(globalThis.window);
new Function('window', outSrc)(globalThis.window);
new Function('window', asSrc)(globalThis.window);
new Function('window', kySrc)(globalThis.window);
new Function('window', osSrc)(globalThis.window);
new Function('window', okSrc)(globalThis.window);
new Function('window', spSrc)(globalThis.window);

const Zones = globalThis.window.KotobaZones;
const Study = globalThis.window.KotobaStudy;
const Roads = globalThis.window.ShibuyaRoads;
const Out = globalThis.window.ShibuyaOutskirts;
const As = globalThis.window.ShibuyaAsakusa;
const Ky = globalThis.window.ShibuyaKyoto;
const Os = globalThis.window.ShibuyaOsaka;
const Ok = globalThis.window.ShibuyaOkinawa;
const Sp = globalThis.window.ShibuyaSapporo;
const enPack = globalThis.window.KotobaLocales && globalThis.window.KotobaLocales.en;

assert.ok(Zones && Study && Roads && Out && As && Ky && Os && Ok && Sp && enPack, 'All required modules should mount');

// ---------------------------------------------------------------------------
// 1. ROAD ZONE REGISTRATION & MP_ZONE FORMAT
// ---------------------------------------------------------------------------
for (const roadId of ['road_asakusa', 'road_kaido', 'road_okinawa_port', 'road_sapporo_snow']) {
  const def = Zones.get(roadId);
  assert.ok(def, `${roadId} must be registered in KotobaZones`);
  assert.equal(def.kind, 'field', `${roadId} must have kind 'field'`);
  assert.equal(def.playable, true, `${roadId} must be playable`);
  assert.equal(def.sessionPersist, true, `${roadId} must persist session`);
  assert.equal(def.unlockByDefault, true, `${roadId} must be walkable by default`);
  assert.equal(def.townId, 'shibuya', `${roadId} must keep townId 'shibuya' so walking a road does not unlock destination town`);
  assert.equal(def.mpZone, `field:${roadId}`, `${roadId} mpZone must follow field:<id> format`);
  assert.ok(Zones.MP_ZONE_RE.test(def.mpZone), `${roadId} mpZone must match MP_ZONE_RE`);
  assert.equal(def.loader.module, 'roads');
  assert.equal(def.loader.global, 'ShibuyaRoads');
  assert.equal(def.loader.src, 'js/roads-system.js');
  assert.equal(def.group.key, roadId);
  assert.equal(def.group.clear.global, 'ShibuyaRoads');
  assert.equal(def.group.clear.method, 'clear');

  const plan = Zones.resolveZoneTransition(roadId, {});
  assert.ok(plan, `resolveZoneTransition must succeed for ${roadId}`);
  assert.equal(plan.mpZone, `field:${roadId}`);
  assert.equal(plan.visibleGroupKey, roadId);
}

// ---------------------------------------------------------------------------
// 2. LEGACY SAVE MIGRATION COMPATIBILITY
// ---------------------------------------------------------------------------
const legacySave = {
  xp: 1800,
  yen: 6500,
  stamps: 9,
  completed: { keigo: ['greeting-boss'], zoneLessons: [], diaries: [], quotes: [], grammar: [], idioms: [] }
};
storage.set('kotoba_shibuya_profile_v1', JSON.stringify(legacySave));
new Function('window', studySrc)(globalThis.window);
const StudyMigrated = globalThis.window.KotobaStudy;
assert.equal(StudyMigrated.profile.xp, 1800, 'legacy XP preserved');
assert.equal(StudyMigrated.isZoneUnlocked('road_asakusa'), true, 'road_asakusa unlocked on migrated save');
assert.equal(StudyMigrated.isZoneUnlocked('road_kaido'), true, 'road_kaido unlocked on migrated save');
assert.equal(StudyMigrated.isZoneUnlocked('road_okinawa_port'), true, 'road_okinawa_port unlocked on migrated save');
assert.equal(StudyMigrated.isZoneUnlocked('road_sapporo_snow'), true, 'road_sapporo_snow unlocked on migrated save');
for (const lockedTown of ['asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
  assert.equal(StudyMigrated.isZoneUnlocked(lockedTown), false, `legacy save must keep ${lockedTown} locked`);
}

// ---------------------------------------------------------------------------
// 3. WALKING IS ALWAYS OPEN (cycle 337: ticket quests gate fast travel only)
// ---------------------------------------------------------------------------
// Even with every village locked for fast travel, walking roads and the
// ferry boat must allow passage.
for (const townId of ['asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
  assert.equal(StudyMigrated.isZoneUnlocked(townId), false, `${townId} starts fast-travel locked`);
  assert.equal(Roads.evaluateUnlockGate(townId, StudyMigrated).allowed, true,
    `${townId} walking entry must be allowed while fast-travel locked`);
}
assert.equal(Roads.evaluateUnlockGate('outskirts', StudyMigrated).allowed, true);
assert.equal(Roads.evaluateUnlockGate('road_kaido', StudyMigrated).allowed, true);
assert.equal(Roads.evaluateUnlockGate('road_okinawa_port', StudyMigrated).allowed, true);
assert.equal(Roads.evaluateUnlockGate('road_sapporo_snow', StudyMigrated).allowed, true);
for (const edge of Roads.ROAD_CONNECTIONS) {
  assert.equal(edge.requiresUnlock, null, `walking edge ${edge.portalId} must not require unlock`);
}

// Reset study to fresh locked state for scene verification
storage.clear();
new Function('window', studySrc)(globalThis.window);
const StudyLocked = globalThis.window.KotobaStudy;

// ---------------------------------------------------------------------------
// 4. SCENE BUILD, PORTALS, DRAW-CALL BUDGET, COLLISION & BIDIRECTIONAL GRAPH
// ---------------------------------------------------------------------------
const fxLayer = mockEl();
const roadPortalMap = {};
const roadStats = {};

for (const roadId of Roads.ROAD_IDS) {
  const grp = new MockObj();
  const res = Roads.enter(grp, fxLayer, { zoneId: roadId, from: 'outskirts' });
  assert.ok(res && res.spawnPos && Number.isFinite(res.spawnPos.x) && Number.isFinite(res.spawnPos.z),
    `${roadId} enter() must return finite spawnPos`);

  const stats = Roads.getStats();
  roadStats[roadId] = stats;
  // Cycle 340: Polyfork GLB props, per-zone guardrail <= 250KB.
  assert.ok(stats.glbBytes > 0 && stats.glbBytes <= 250000,
    `${roadId} Polyfork GLB bytes (${stats.glbBytes}) must be within 250KB guardrail`);
  assert.ok(stats.glbMounts >= 3, `${roadId} Polyfork mounts (${stats.glbMounts})`);
  assert.ok(stats.maxTexturePx <= 512, `${roadId} textures must be <= 512px`);
  assert.ok(stats.approxDrawCalls <= 140,
    `${roadId} draw calls (${stats.approxDrawCalls}) must stay <= 140 (well below town budgets)`);

  // Cycle 338: road life content (NPC/ped/monster/rest/story).
  assert.equal(stats.npcCount, 2, `${roadId} must have 2 roadside NPCs`);
  assert.equal(stats.pedCount, Roads.ROAD_LIFE[roadId].pedCount, `${roadId} ped density count (cycle 422)`);
  assert.equal(stats.monsterCount, 3, `${roadId} must have 3 monsters`);
  assert.equal(stats.restCount, 1, `${roadId} must have a rest stall`);
  assert.equal(stats.storyCount, 2, `${roadId} must have 2 story spots`);
  const life = Roads.ROAD_LIFE[roadId];
  assert.ok(life && life.pedLines.length >= 4, `${roadId} ped lines`);
  for (const npc of life.npcs) {
    assert.ok(npc.lesson && npc.lesson.dialogue.length === 3 && npc.lesson.quiz.length === 1,
      `${npc.id} custom lesson shape`);
  }
  assert.ok(life.monster.lesson.dialogue.length === 3, `${roadId} monster lesson`);
  const lifeIt = Roads.getLifeInteract();
  assert.equal(lifeIt.filter((i) => i.kind === 'zone_npc').length, 3,
    `${roadId} 2 NPC + 1 monster talk targets`);
  for (const it of lifeIt) {
    const u = Roads.update(0.016, 2.0, { x: it.x, z: it.z }, { x: it.x + 1, z: it.z },
      () => ({ visible: true, x: 100, y: 100 }));
    assert.ok(u.nearest && u.nearest.kind === it.kind,
      `${roadId} nearest at ${it.subLabel} must surface ${it.kind}`);
  }
  const overview = Roads.getMapOverview();
  assert.ok(overview && overview.npcs.length === 3, `${roadId} map overview NPC/monster dots`);

  const portals = Roads.getPortals();
  roadPortalMap[roadId] = portals;
  assert.ok(portals.length >= 2, `${roadId} must have at least 2 portals`);

  // Verify update() detects nearest portal when standing right on it
  const p0 = portals[0];
  const upd = Roads.update(0.016, 1.0, { x: p0.x, z: p0.z }, { x: p0.x + 1, z: p0.z }, () => ({ visible: true, x: 100, y: 100 }));
  assert.ok(upd.nearest && upd.nearest.kind === 'zone_portal' && upd.nearest.portal.id === p0.id,
    `${roadId} update() must surface nearest portal ${p0.id}`);

  // Cycle 337: no portal is gated; badges never show a lock, even
  // with a fully fast-travel-locked profile.
  Roads.refreshUnlockStates(StudyLocked);
  for (const p of portals) {
    assert.equal(p.requiresUnlock, null, `${p.id} must not require unlock for walking`);
    assert.ok(!p.labelEl.innerHTML.includes('🔒'), `${p.id} badge must not show lock`);
  }

  // Verify minimap draw does not throw
  Roads.drawMinimap(mockCtx, 144, 144, { x: res.spawnPos.x, z: res.spawnPos.z }, 0);

  // Verify ocean water collision on Okinawa Port keeps player off deep water
  if (roadId === 'road_okinawa_port') {
    const clamped = Roads.resolveCollision(16, -32);
    assert.ok(clamped.z >= -17.6 || Math.abs(clamped.x) <= 5.2,
      `Okinawa Port water collision must keep player on land/pier, got (${clamped.x}, ${clamped.z})`);
    const onPier = Roads.resolveCollision(0, -40);
    assert.equal(onPier.x, 0);
    assert.equal(onPier.z, -40);
  }

  Roads.clear(grp);
  assert.equal(grp.children.length, 0, `${roadId} clear() must remove all meshes`);
}

// Verify specific portals in each road zone
const asakusaRoadTargets = roadPortalMap.road_asakusa.map((p) => p.targetZone);
assert.ok(asakusaRoadTargets.includes('outskirts'), 'road_asakusa must connect back to outskirts');
assert.ok(asakusaRoadTargets.includes('asakusa'), 'road_asakusa must connect to asakusa');
assert.equal(roadPortalMap.road_asakusa.find((p) => p.targetZone === 'asakusa').requiresUnlock, null);

const kaidoTargets = roadPortalMap.road_kaido.map((p) => p.targetZone);
assert.ok(kaidoTargets.includes('outskirts'), 'road_kaido must connect back to outskirts');
assert.ok(kaidoTargets.includes('kyoto'), 'road_kaido must connect to kyoto');
assert.ok(kaidoTargets.includes('osaka'), 'road_kaido must connect to osaka');
assert.ok(kaidoTargets.includes('road_okinawa_port'), 'road_kaido must connect to road_okinawa_port');
assert.ok(kaidoTargets.includes('road_sapporo_snow'), 'road_kaido must connect to road_sapporo_snow');
assert.equal(roadPortalMap.road_kaido.find((p) => p.targetZone === 'kyoto').requiresUnlock, null);
assert.equal(roadPortalMap.road_kaido.find((p) => p.targetZone === 'osaka').requiresUnlock, null);

const snowRoadTargets = roadPortalMap.road_sapporo_snow.map((p) => p.targetZone);
assert.ok(snowRoadTargets.includes('road_kaido'), 'road_sapporo_snow must connect back to road_kaido');
assert.ok(snowRoadTargets.includes('sapporo'), 'road_sapporo_snow must connect to sapporo');
assert.equal(roadPortalMap.road_sapporo_snow.find((p) => p.targetZone === 'sapporo').requiresUnlock, null);

const portTargets = roadPortalMap.road_okinawa_port.map((p) => p.targetZone);
assert.ok(portTargets.includes('okinawa'), 'road_okinawa_port must connect to okinawa');
assert.ok(portTargets.includes('osaka'), 'road_okinawa_port must connect back to osaka');
assert.ok(portTargets.includes('road_kaido'), 'road_okinawa_port must connect back to road_kaido');
const boatPortal = roadPortalMap.road_okinawa_port.find((p) => p.targetZone === 'okinawa');
assert.equal(boatPortal.isBoat, true, 'Okinawa harbor portal must be the ferry boat');
assert.equal(boatPortal.requiresUnlock, null, 'Okinawa ferry boat is walking route: no unlock gate');
assert.equal(roadPortalMap.road_okinawa_port.find((p) => p.targetZone === 'osaka').requiresUnlock, null,
  'Okinawa port -> Osaka walking gate must be open');

// Verify bidirectional return spawns & exports on outskirts + all 4 villages
assert.ok(Out.ASAKUSA_ROAD_GATE && Out.KAIDO_ROAD_GATE, 'outskirts must expose road gates');
assert.notEqual(Out.spawnFor('road_asakusa').x, Out.spawnFor('shibuya').x, 'outskirts spawnFor(road_asakusa) must land at Asakusa road gate');
assert.notEqual(Out.spawnFor('road_kaido').x, Out.spawnFor('shibuya').x, 'outskirts spawnFor(road_kaido) must land at Kaido road gate');

assert.ok(As.RIVER_ROAD_EXIT && typeof As.spawnFor === 'function', 'asakusa must expose RIVER_ROAD_EXIT and spawnFor');
assert.notEqual(As.spawnFor('road_asakusa').x, As.spawnFor('world').x, 'asakusa spawnFor(road_asakusa) must land at riverbank road exit');

assert.ok(Ky.KAIDO_ROAD_EXIT, 'kyoto must expose KAIDO_ROAD_EXIT');
assert.notEqual(Ky.spawnFor('road_kaido').x, Ky.spawnFor('world').x, 'kyoto spawnFor(road_kaido) must land at kaido exit');

assert.ok(Os.KAIDO_ROAD_EXIT && Os.PORT_ROAD_EXIT, 'osaka must expose KAIDO_ROAD_EXIT and PORT_ROAD_EXIT');
assert.notEqual(Os.spawnFor('road_kaido').x, Os.spawnFor('world').x);
assert.notEqual(Os.spawnFor('road_okinawa_port').x, Os.spawnFor('world').x);

assert.ok(Ok.PIER_BOAT_EXIT, 'okinawa must expose PIER_BOAT_EXIT');
assert.ok(Ok.spawnFor('road_okinawa_port').z < -30, 'okinawa spawnFor(road_okinawa_port) must land on beach pier');

assert.ok(Sp.SNOW_ROAD_EXIT, 'sapporo must expose SNOW_ROAD_EXIT');
assert.notEqual(Sp.spawnFor('road_sapporo_snow').x, Sp.spawnFor('world').x, 'sapporo spawnFor(road_sapporo_snow) must land at snow trail exit');

// Verify every declared connection in ROAD_CONNECTIONS has valid spawns on both ends
for (const edge of Roads.ROAD_CONNECTIONS) {
  assert.ok(edge.from && edge.to && edge.portalId && edge.returnPortalId, 'ROAD_CONNECTIONS edge complete');
  if (Roads.ROAD_IDS.includes(edge.to)) {
    const sp = Roads.spawnFor(edge.to, edge.from);
    assert.ok(Number.isFinite(sp.x) && Number.isFinite(sp.z), `spawnFor(${edge.to}, ${edge.from}) finite`);
  }
  if (Roads.ROAD_IDS.includes(edge.from)) {
    const sp = Roads.spawnFor(edge.from, edge.to);
    assert.ok(Number.isFinite(sp.x) && Number.isFinite(sp.z), `spawnFor(${edge.from}, ${edge.to}) finite`);
  }
}

// ---------------------------------------------------------------------------
// 5. GAME.JS WIRING & ENGLISH I18N COVERAGE
// ---------------------------------------------------------------------------
assert.ok(gameSrc.includes('{ ...o, zoneId: def.id }'), 'game.js enterZone must pass zoneId to zone system');
// Cycle 337: game.js must not block walking portals, must pass walkEntry
// so walking does not grant fast-travel unlock, and camera input must
// cover orbit zones (villages + roads), not only world/outskirts/dungeon.
assert.ok(!gameSrc.includes('it.portal.requiresUnlock'), 'game.js must not enforce walking portal gate');
assert.ok(gameSrc.includes('walkEntry'), 'game.js must separate walking entry from fast-travel unlock');
assert.ok(gameSrc.includes('isOrbitCameraMode'), 'game.js camera input must cover orbit zones incl. roads');
assert.ok(gameSrc.includes('built.spawnYaw + Math.PI'), 'game.js must put camera behind directional spawns');
assert.ok(gameSrc.includes("enterZone('road_asakusa'"), 'game.js must dispatch outskirts -> road_asakusa');
assert.ok(gameSrc.includes("enterZone('road_kaido'"), 'game.js must dispatch outskirts -> road_kaido');

for (const gate of Object.values(Roads.UNLOCK_GATES)) {
  assert.ok(enPack[gate.lockedToast], `Missing English i18n for lockedToast of ${gate.zoneId}`);
  assert.ok(enPack[gate.lockedSubLabel], `Missing English i18n for lockedSubLabel of ${gate.zoneId}`);
}
for (const roadId of Roads.ROAD_IDS) {
  const def = Zones.get(roadId);
  assert.ok(enPack[def.hud.questLabel], `Missing English i18n for ${roadId} questLabel`);
  assert.ok(enPack[def.hud.photoLabel], `Missing English i18n for ${roadId} photoLabel`);
  assert.ok(enPack[def.hud.defaultToast], `Missing English i18n for ${roadId} defaultToast`);
}

// Cycle 342: every Korean string literal in roads-system.js (ROAD_LIFE
// lessons/ped lines/story/rest, gates, signs, map labels) must have an
// exact English pack entry — en is the default locale for non-Korean
// browsers, so a miss renders Korean fallback on the whole road.
{
  const koStrings = new Set();
  for (const m of roadsSrc.matchAll(/'([^'\\\n]*(?:\\.[^'\\\n]*)*)'/g)) {
    if (/[가-힣]/.test(m[1])) koStrings.add(m[1]);
  }
  assert.ok(koStrings.size >= 270, `roads Korean strings extracted (${koStrings.size})`);
  for (const s of koStrings) {
    assert.ok(enPack[s], `Missing English i18n for road string: ${s}`);
  }
  // Template-literal surfaces (monster duel / rest labels + toast).
  for (const key of ['${mDef.name}와 단어 대결', '${rest.label}에서 쉬기',
    '${rest.label}에서 푹 쉬었어요! HP/SP가 회복됐어요.', '쉬면서 HP/SP 회복',
    '몬스터 단어 대결']) {
    assert.ok(enPack[key], `Missing English i18n template: ${key}`);
  }
  // ROAD_LIFE shape: 12 lessons x 3 turns + 16 ped lines are the voice
  // generation set wired in generate_voice_manifest.mjs (kind 'road').
  let turns = 0, ped = 0;
  for (const content of Object.values(Roads.ROAD_LIFE)) {
    ped += content.pedLines.length;
    for (const npc of content.npcs) turns += npc.lesson.dialogue.length;
    turns += content.monster.lesson.dialogue.length;
  }
  assert.equal(turns, 36, 'road lesson dialogue turns');
  assert.equal(ped, 16, 'road ped lines');
  const genSrc = readFileSync(join(root, 'scripts', 'generate_voice_manifest.mjs'), 'utf8');
  assert.ok(genSrc.includes('"road"') && genSrc.includes('ROAD_LIFE'),
    'voice manifest generator must collect road lines');
}

// Cycle 367: G3 kaido branch life — pedestrians walk every branch
// (west Osaka / south-west harbour / north-east snow), not only the
// main north-south lane; branch verges gained cedar/lantern spots in
// the existing instanced pools (draw calls unchanged).
{
  const pose = Roads.pedestrianRoutePose;
  assert.equal(typeof pose, 'function', 'pedestrianRoutePose exported');
  const straight = pose([[0, -44], [0, 44]], 44, 1);
  assert.equal(straight.x, 0); assert.equal(straight.z, 0);
  assert.equal(straight.total, 88); assert.equal(straight.yaw, 0);
  assert.equal(Math.abs(pose([[0, -44], [0, 44]], 44, -1).yaw), Math.PI, 'return leg flips yaw');
  const clamped = pose([[0, 0], [10, 0]], 999, 1);
  assert.equal(clamped.x, 10); assert.equal(clamped.dist, 10);
  const garbage = pose(null, NaN, 0);
  assert.ok(Number.isFinite(garbage.x) && Number.isFinite(garbage.z)
    && Number.isFinite(garbage.yaw), 'garbage route stays finite');
  const bent = pose([[0, 0], [10, 0], [10, 10]], 15, 1);
  assert.equal(bent.x, 10); assert.equal(bent.z, 5); assert.equal(bent.yaw, 0);

  const routes = Roads.ROAD_LIFE.road_kaido.pedRoutes;
  assert.equal(routes.length, 6, 'kaido defines 6 ped routes');
  const flat = routes.flat();
  assert.ok(flat.some(([x]) => x <= -42), 'west Osaka branch route reaches the gate');
  assert.ok(flat.some(([x, z]) => x >= 42 && z < -10), 'north-east snow branch route reaches the gate');
  assert.ok(flat.some(([x, z]) => x <= -40 && z >= 34), 'south-west harbour branch route reaches the gate');
  assert.equal(roadStats.road_kaido.pedRouteCount, 6, 'kaido stats report ped routes');
  assert.ok(roadStats.road_kaido.approxDrawCalls <= 83,
    `kaido draw calls (${roadStats.road_kaido.approxDrawCalls}) after cycle 450 Polyfork mounts`);

  // Live movement: branch pedestrians actually travel their routes.
  const grp = new MockObj();
  Roads.enter(grp, fxLayer, { zoneId: 'road_kaido', from: 'outskirts' });
  const peds = Roads.getLifeChars().filter((c) => c.isPed);
  assert.equal(peds.length, 10, 'kaido ped count (cycle 422)');
  const before = peds.map((p) => ({ x: p.x, z: p.z }));
  for (let s = 0; s < 120; s++) {
    Roads.update(0.1, s * 0.1, { x: 0, z: 40 }, { x: 1, z: 40 },
      () => ({ visible: true, x: 100, y: 100 }));
  }
  peds.forEach((p, i) => {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.yaw),
      `ped ${i} finite after route walk`);
    assert.ok(Math.hypot(p.x - before[i].x, p.z - before[i].z) > 3,
      `ped ${i} travelled along route`);
    assert.ok(p.x >= -55 && p.x <= 55 && p.z >= -56 && p.z <= 56,
      `ped ${i} stays in bounds`);
  });
  assert.ok(peds.some((p) => p.x < -20), 'a ped is out on the west/harbour branches');
  assert.ok(peds.some((p) => p.x > 15 && p.z < -8), 'a ped is out on the snow branch');
  Roads.clear(grp);
}

// Cycle 368: G2/G3 harbour + snow edge life — port pedestrians follow
// the gate forks / harbourfront / pier centre instead of pier-edge
// straight lanes; snow pedestrians reach gate plazas and side edges
// without crossing the blocked creek banks. Edge props reuse the
// existing instanced pools, so draw calls must not grow.
{
  const sampleRoute = (route) => {
    const total = Roads.pedestrianRoutePose(route, 0, 1).total;
    const pts = [];
    for (let d = 0; d <= total; d += 0.5) {
      pts.push(Roads.pedestrianRoutePose(route, d, 1));
    }
    pts.push(Roads.pedestrianRoutePose(route, total, 1));
    return pts;
  };

  const portRoutes = Roads.ROAD_LIFE.road_okinawa_port.pedRoutes;
  assert.equal(portRoutes.length, 6, 'port defines 6 ped routes');
  assert.equal(roadStats.road_okinawa_port.pedRouteCount, 6);
  assert.ok(roadStats.road_okinawa_port.approxDrawCalls <= 81,
    `port draw calls (${roadStats.road_okinawa_port.approxDrawCalls}) after cycle 449 Polyfork mounts`);
  const portPts = portRoutes.flatMap(sampleRoute);
  for (const pt of portPts) {
    // South of the seawall the only walkable ground is the pier
    // (x -5.2..5.2); keep peds near its centre, off the bollards.
    if (pt.z < -17.6) {
      assert.ok(Math.abs(pt.x) <= 2.6, `port ped on pier centre (${pt.x},${pt.z})`);
    }
    assert.ok(pt.x >= -22 && pt.x <= 22 && pt.z >= -45.5 && pt.z <= 54,
      `port ped in bounds (${pt.x},${pt.z})`);
  }
  assert.ok(portPts.some((pt) => pt.x <= -9 && pt.z >= 44), 'port route reaches NW gate fork');
  assert.ok(portPts.some((pt) => pt.x >= 9 && pt.z >= 44), 'port route reaches NE gate fork');
  assert.ok(portPts.some((pt) => Math.abs(pt.x) >= 17 && pt.z > -17 && pt.z < -12),
    'port route walks the harbourfront edges');
  assert.ok(portPts.some((pt) => pt.z <= -38), 'port route reaches the pier end');

  const snowRoutes = Roads.ROAD_LIFE.road_sapporo_snow.pedRoutes;
  assert.equal(snowRoutes.length, 6, 'snow defines 6 ped routes');
  assert.equal(roadStats.road_sapporo_snow.pedRouteCount, 6);
  assert.ok(roadStats.road_sapporo_snow.approxDrawCalls <= 60,
    `snow draw calls (${roadStats.road_sapporo_snow.approxDrawCalls}) after cycle 452 Polyfork mounts`);
  const snowPts = snowRoutes.flatMap(sampleRoute);
  for (const pt of snowPts) {
    // Frozen-creek banks are blocked for |x|>5.2, z -5.8..3.8; only
    // the bridge lanes may cross that band.
    if (pt.z > -5.8 && pt.z < 3.8) {
      assert.ok(Math.abs(pt.x) <= 3.0, `snow ped crosses creek on bridge (${pt.x},${pt.z})`);
    }
    assert.ok(pt.x >= -16 && pt.x <= 16 && pt.z >= -56 && pt.z <= 56,
      `snow ped in bounds (${pt.x},${pt.z})`);
  }
  assert.ok(snowPts.some((pt) => pt.z <= -46), 'snow route reaches north gate plaza');
  assert.ok(snowPts.some((pt) => pt.z >= 46), 'snow route reaches south gate plaza');
  assert.ok(snowPts.some((pt) => pt.x <= -10 && pt.z < -8), 'snow route walks NW side edge');
  assert.ok(snowPts.some((pt) => pt.x >= 10 && pt.z > 6), 'snow route walks SE side edge');

  // Live movement in both zones: peds travel and stay on walkable ground.
  for (const zoneId of ['road_okinawa_port', 'road_sapporo_snow']) {
    const grp = new MockObj();
    Roads.enter(grp, fxLayer, { zoneId, from: 'road_kaido' });
    const peds = Roads.getLifeChars().filter((c) => c.isPed);
    assert.equal(peds.length, 12, `${zoneId} ped count (cycle 422)`);
    const before = peds.map((p) => ({ x: p.x, z: p.z }));
    const maxTravel = peds.map(() => 0);
    for (let step = 0; step < 120; step++) {
      Roads.update(0.1, step * 0.1, { x: 0, z: 40 }, { x: 1, z: 40 },
        () => ({ visible: true, x: 100, y: 100 }));
      peds.forEach((p, i) => {
        maxTravel[i] = Math.max(maxTravel[i],
          Math.hypot(p.x - before[i].x, p.z - before[i].z));
        if (zoneId === 'road_okinawa_port' && p.z < -17.6) {
          assert.ok(Math.abs(p.x) <= 3.0, `live port ped on pier (${p.x},${p.z})`);
        }
        if (zoneId === 'road_sapporo_snow' && p.z > -5.8 && p.z < 3.8) {
          assert.ok(Math.abs(p.x) <= 3.4, `live snow ped on bridge (${p.x},${p.z})`);
        }
      });
    }
    peds.forEach((p, i) => {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z), `${zoneId} ped ${i} finite`);
      assert.ok(maxTravel[i] > 3,
        `${zoneId} ped ${i} travelled`);
    });
    Roads.clear(grp);
  }
}


// Cycle 369: G2/G3 Asakusa riverside edge life — the last road without
// pedRoutes. Peds now reach both gate plazas, the west sakura edge and
// the east waterside lane; gate lanterns/benches/trees reuse existing
// instanced pools, so draw calls must not grow.
{
  const sampleRoute = (route) => {
    const total = Roads.pedestrianRoutePose(route, 0, 1).total;
    const pts = [];
    for (let d = 0; d <= total; d += 0.5) pts.push(Roads.pedestrianRoutePose(route, d, 1));
    pts.push(Roads.pedestrianRoutePose(route, total, 1));
    return pts;
  };
  const routes = Roads.ROAD_LIFE.road_asakusa.pedRoutes;
  assert.equal(routes.length, 6, 'asakusa road defines 6 ped routes');
  assert.equal(roadStats.road_asakusa.pedRouteCount, 6);
  assert.ok(roadStats.road_asakusa.approxDrawCalls <= 58,
    `asakusa road draw calls (${roadStats.road_asakusa.approxDrawCalls}) after cycle 451 Polyfork mounts`);
  const pts = routes.flatMap(sampleRoute);
  for (const pt of pts) {
    assert.ok(pt.x >= -16 && pt.x <= 13.5 && pt.z >= -56 && pt.z <= 56,
      `asakusa ped in bounds (${pt.x},${pt.z})`);
    // East of the promenade centre is the waterside lane; never enter
    // the embankment/railing strip (x>=12.2) even with +-0.4 sway.
    assert.ok(pt.x <= 10.6, `asakusa ped clear of embankment (${pt.x},${pt.z})`);
  }
  assert.ok(pts.some((pt) => pt.z <= -46), 'route reaches north gate plaza');
  assert.ok(pts.some((pt) => pt.z >= 46), 'route reaches south gate plaza');
  assert.ok(pts.some((pt) => pt.x <= -6 && pt.z < -30), 'route walks NW sakura edge');
  assert.ok(pts.some((pt) => pt.x <= -6 && pt.z > 10), 'route walks SW sakura edge');
  assert.ok(pts.some((pt) => pt.x >= 9.5 && pt.z < -30), 'route walks NE waterside lane');
  assert.ok(pts.some((pt) => pt.x >= 9.5 && pt.z > 30), 'route walks SE waterside lane');

  const grp = new MockObj();
  Roads.enter(grp, fxLayer, { zoneId: 'road_asakusa', from: 'outskirts' });
  const peds = Roads.getLifeChars().filter((c) => c.isPed);
  assert.equal(peds.length, 14, 'asakusa road ped count (cycle 422)');
  const before = peds.map((p) => ({ x: p.x, z: p.z }));
  const maxTravel = peds.map(() => 0);
  for (let step = 0; step < 120; step++) {
    Roads.update(0.1, step * 0.1, { x: 0, z: 40 }, { x: 1, z: 40 },
      () => ({ visible: true, x: 100, y: 100 }));
    peds.forEach((p, i) => {
      maxTravel[i] = Math.max(maxTravel[i], Math.hypot(p.x - before[i].x, p.z - before[i].z));
      assert.ok(p.x <= 11.0 && p.x >= -16 && Math.abs(p.z) <= 56,
        `live asakusa ped on promenade (${p.x},${p.z})`);
    });
  }
  peds.forEach((p, i) => {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z), `asakusa ped ${i} finite`);
    assert.ok(maxTravel[i] > 3, `asakusa ped ${i} travelled`);
  });
  Roads.clear(grp);
}

// Cycle 422/435: denser crowds, intermittent bubbles capped to nearest 2.
{
  const grp = new MockObj();
  Roads.enter(grp, fxLayer, { zoneId: 'road_asakusa', from: 'outskirts' });
  const peds = Roads.getLifeChars().filter((c) => c.isPed);
  assert.equal(peds.length, 14, 'asakusa dense crowd');
  const c0 = peds[0];
  peds.forEach((c) => { c.talkT = 4.5; c.bubbleCd = 99; }); // cycle 435 talk window
  for (let s = 0; s < 3; s++) {
    Roads.update(0.016, s, { x: c0.x, z: c0.z }, { x: c0.x + 1, z: c0.z },
      () => ({ visible: true, x: 100, y: 100 }));
  }
  const visible = peds.filter((c) => c.bubbleEl && c.bubbleEl.style.display === 'block');
  assert.ok(visible.length >= 1 && visible.length <= 2,
    `visible ped bubbles capped at 2 (got ${visible.length})`);
  Roads.clear(grp);
}

console.log('test-roads: PASS');
console.log('road scene stats:', JSON.stringify(roadStats));
