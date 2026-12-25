#!/usr/bin/env node
// Cycle 311 standalone Node stub test for parameterized multi-dungeon engine +
// Kyoto Fushimi Underground Corridor (후시미 지하 회랑, 15F):
//   - Dungeon definition table (shibuya 20F + fushimi 15F)
//   - Two-dungeon switching (enterFloor shibuya <-> fushimi, bosses, props, beacons, lantern)
//   - Save migration from legacy kotoba_shibuya_rpg_v1 (maps to shibuya, fushimi starts clean,
//     per-dungeon progress & daily farmLog isolation)
//   - Floor connectivity, loops, goal/chest reachability & unique themes across all 15 Fushimi floors
//   - Elevator & return spawn targets (Fushimi 5/10/15 + Kyoto return spawn vs Shibuya 5/10/15/20)
//   - Multiplayer zone strings (dungeon:fushimi vs Shibuya dungeon:<floor>, both MP_ZONE_RE valid)
//   - Learning tie-in (Fushimi mob kill registers Japanese word in FSRS deck)
//   - English i18n coverage for Fushimi dungeon strings
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
const rpgDataSrc = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const kyotoSrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
const outskirtsSrc = readFileSync(join(root, 'game', 'js', 'outskirts-system.js'), 'utf8');
const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');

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

// Seed a LEGACY RPG save (no dungeonProgress field!) BEFORE loading quest-system.js
const legacyRpgSave = {
  version: 2,
  inventory: { onigiri: 5, kotodama_stone: 3 },
  ownedWeapons: ['bokuto', 'take_katana'],
  equippedWeapon: 'take_katana',
  activeQuests: {},
  completedQuests: ['m1_yoyogi_herbs'],
  maxFloorReached: 12,
  unlockedElevators: [1, 5, 10],
  stats: { totalKills: 42, totalGathered: 18, floorsCleared: 12 }
};
storage.set('kotoba_shibuya_rpg_v1', JSON.stringify(legacyRpgSave));

// Load modules
new Function('window', zoneSrc)(globalThis.window);
new Function('window', studySrc)(globalThis.window);
new Function('window', rpgDataSrc)(globalThis.window);
new Function('window', questSrc)(globalThis.window);
new Function('window', dungeonSrc)(globalThis.window);
new Function('window', kyotoSrc)(globalThis.window);
new Function('window', outskirtsSrc)(globalThis.window);

const Zones = globalThis.window.KotobaZones;
const Study = globalThis.window.KotobaStudy;
const Rpg = globalThis.window.KotobaRpg;
const Dng = globalThis.window.ShibuyaDungeon;
const Ky = globalThis.window.ShibuyaKyoto;
const Out = globalThis.window.ShibuyaOutskirts;

// ---------------------------------------------------------------------------
// 1. LEGACY SAVE MIGRATION & PER-DUNGEON PROGRESS ISOLATION
// ---------------------------------------------------------------------------
const shibuyaProg = Rpg.getDungeonProgress('shibuya');
const fushimiProg = Rpg.getDungeonProgress('fushimi');
assert.equal(shibuyaProg.maxFloorReached, 12, 'Legacy maxFloorReached migrated to shibuya');
assert.deepEqual(shibuyaProg.unlockedElevators, [1, 5, 10], 'Legacy unlockedElevators migrated to shibuya');
assert.equal(Rpg.state.maxFloorReached, 12, 'Legacy top-level maxFloorReached preserved');
assert.deepEqual(Rpg.state.unlockedElevators, [1, 5, 10], 'Legacy top-level unlockedElevators preserved');

assert.equal(fushimiProg.maxFloorReached, 0, 'Fushimi starts at floor 0 for legacy save');
assert.deepEqual(fushimiProg.unlockedElevators, [1], 'Fushimi starts with only 1F unlocked');
assert.equal(fushimiProg.bossDefeated, false, 'Fushimi boss starts undefeated');

// Advance Fushimi independently and verify Shibuya is untouched
Rpg.recordFloorReached(6, 'fushimi');
assert.equal(Rpg.unlockElevator(5, 'fushimi'), true, 'Fushimi 5F elevator unlocks');
assert.equal(Rpg.unlockElevator(5, 'fushimi'), false, 'Fushimi 5F elevator unlock is idempotent');
assert.equal(Rpg.getDungeonProgress('fushimi').maxFloorReached, 6);
assert.deepEqual(Rpg.getDungeonProgress('fushimi').unlockedElevators, [1, 5]);
assert.equal(Rpg.getDungeonProgress('shibuya').maxFloorReached, 12, 'Shibuya progress unaffected by Fushimi');
assert.deepEqual(Rpg.getDungeonProgress('shibuya').unlockedElevators, [1, 5, 10], 'Shibuya elevators unaffected by Fushimi');
assert.deepEqual(Rpg.state.unlockedElevators, [1, 5, 10], 'Top-level Shibuya mirror unaffected by Fushimi');

// Daily farmLog isolation (floor visits + chests)
assert.equal(Rpg.isChestClaimedToday(3, 'shibuya'), false);
assert.equal(Rpg.isChestClaimedToday(3, 'fushimi'), false);
Rpg.noteChestOpened(3, 'fushimi');
assert.equal(Rpg.isChestClaimedToday(3, 'fushimi'), true, 'Fushimi 3F chest marked opened');
assert.equal(Rpg.isChestClaimedToday(3, 'shibuya'), false, 'Shibuya 3F chest stays unclaimed');
assert.equal(Rpg.noteFloorVisit(1, 'fushimi'), 1);
assert.equal(Rpg.noteFloorVisit(1, 'shibuya'), 1, 'Shibuya 1F visit count isolated from Fushimi');

// ---------------------------------------------------------------------------
// 2. DUNGEON DEFINITION TABLE
// ---------------------------------------------------------------------------
const shDef = Dng.getDungeonDef('shibuya');
const fuDef = Dng.getDungeonDef('fushimi');
assert.equal(shDef.id, 'shibuya');
assert.equal(shDef.floorCount, 20);
assert.deepEqual(shDef.elevatorFloors, [1, 5, 10, 15, 20]);
assert.equal(fuDef.id, 'fushimi');
assert.equal(fuDef.name.ko, '후시미 지하 회랑');
assert.equal(fuDef.floorCount, 15);
assert.deepEqual(fuDef.elevatorFloors, [1, 5, 10, 15]);
assert.equal(fuDef.boss.finalFloor, 15);
assert.equal(fuDef.boss.finalBossId, 'inari_kitsune');
assert.equal(fuDef.mpZone, 'dungeon:fushimi');
assert.equal(fuDef.entrance.zone, 'kyoto');
assert.ok(fuDef.monsters.inari_kitsune && fuDef.monsters.inari_kitsune.isBoss, 'Fox Deity boss defined');
assert.ok(Object.keys(fuDef.monsters).length >= 7, 'Kyoto-specific mob pool defined');

// ---------------------------------------------------------------------------
// 3. FLOOR CONNECTIVITY, LOOPS, REACHABILITY & UNIQUE THEMES (15 FUSHIMI + 20 SHIBUYA)
// ---------------------------------------------------------------------------
const fuThemes = new Set();
for (let f = 1; f <= 15; f++) {
  const L = Dng.generateLayout(f, 'fushimi');
  assert.ok(L && L.rooms.length >= 5, `Fushimi ${f}F must have >= 5 rooms`);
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
  assert.equal(seen.size, carved, `Fushimi ${f}F carved cells must be 100% connected (${seen.size}/${carved})`);
  assert.ok(L.edges.length >= L.rooms.length, `Fushimi ${f}F must include a loop edge`);
  const goal = L.rooms[L.goalId];
  const chestRoom = L.rooms.find((r) => r.role === 'reward') || goal;
  assert.ok(goal && chestRoom, `Fushimi ${f}F must have goal and chest rooms`);

  if (f === 15) {
    assert.equal(L.type, 'boss', 'Fushimi 15F must be boss floor');
    assert.ok(L.rooms.some((r) => r.role === 'boss'), 'Fushimi 15F must have boss arena room');
    assert.ok(L.rooms.some((r) => r.role === 'elevator'), 'Fushimi 15F must have elevator room');
  } else if (f % 5 === 0) {
    assert.ok(L.rooms.some((r) => r.role === 'elevator'), `Fushimi ${f}F must have elevator room`);
  } else if (f % 5 === 4) {
    assert.equal(L.type, 'rest', `Fushimi ${f}F must be rest floor`);
    assert.ok(L.rooms.some((r) => r.role === 'spring'), `Fushimi ${f}F must have healing spring`);
  } else if (f % 5 === 3) {
    assert.equal(L.type, 'treasure', `Fushimi ${f}F must be treasure floor`);
  }

  const th = Dng.themeForFloor(f, 'fushimi');
  fuThemes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));
}
assert.equal(fuThemes.size, 15, `All 15 Fushimi floors must have unique themes (got ${fuThemes.size})`);

// Layouts differ between Shibuya and Fushimi
const sh1 = Dng.generateLayout(1, 'shibuya');
const fu1 = Dng.generateLayout(1, 'fushimi');
assert.notEqual(sh1.ascii.join('\n'), fu1.ascii.join('\n'), 'Fushimi 1F layout should differ from Shibuya 1F');

// ---------------------------------------------------------------------------
// 4. ELEVATOR & RETURN SPAWN TARGETS
// ---------------------------------------------------------------------------
for (let f = 1; f <= 15; f++) {
  const normal = Dng.spawnPosForFloor(f, { dungeonId: 'fushimi' });
  const via = Dng.spawnPosForFloor(f, { dungeonId: 'fushimi', viaElevator: true });
  assert.equal(normal.room, 'entrance');
  assert.equal(normal.x, 0);
  assert.equal(normal.z, 22);
  if (f % 5 === 0) {
    assert.equal(via.room, 'elevator', `Fushimi ${f}F viaElevator spawns in elevator room`);
    assert.equal(via.x, -22);
    assert.equal(via.z, 20.6);
  } else {
    assert.equal(via.room, 'entrance', `Fushimi non-elevator ${f}F falls back to entrance`);
  }
}

const kyReturn = Ky.spawnFor('dungeon');
const kyNormal = Ky.spawnFor('world');
const kyMeta = Ky.getMetadata();
assert.equal(kyMeta.dungeonImplemented, true, 'Kyoto metadata marks Fushimi dungeon implemented');
assert.ok(kyReturn.x >= kyMeta.bounds.minX && kyReturn.x <= kyMeta.bounds.maxX);
assert.ok(kyReturn.z >= kyMeta.bounds.minZ && kyReturn.z <= kyMeta.bounds.maxZ);
const distToKyEntrance = Math.hypot(
  kyReturn.x - Ky.FUSHIMI_DUNGEON_ENTRANCE.x,
  kyReturn.z - Ky.FUSHIMI_DUNGEON_ENTRANCE.z
);
assert.ok(distToKyEntrance >= 3.5 && distToKyEntrance <= 6.5, `Kyoto return spawn must sit in front of Fushimi entrance (dist=${distToKyEntrance})`);
assert.equal(kyReturn.yaw, 0, 'Kyoto return spawn faces south away from entrance');
assert.equal(kyNormal.x, 0);
assert.equal(kyNormal.z, 40);

// Shibuya outskirts return spawn stays untouched
const outReturn = Out.spawnFor('dungeon');
assert.equal(outReturn.x, 0);
assert.equal(outReturn.z, -45);

// ---------------------------------------------------------------------------
// 5. TWO-DUNGEON SWITCHING (SHIBUYA <-> FUSHIMI) & CYCLE 296-298 FEATURES
// ---------------------------------------------------------------------------
const dngGroup = new MockObj();
const fxLayer = mockEl();

// Enter Fushimi 1F
const infoFu1 = Dng.enterFloor(dngGroup, fxLayer, 1, { dungeonId: 'fushimi' });
assert.equal(Dng.getActiveDungeonId(), 'fushimi');
assert.equal(infoFu1.dungeonId, 'fushimi');
assert.equal(infoFu1.floor, 1);
assert.equal(infoFu1.floorCount, 15);
assert.equal(infoFu1.biome.id, 'fushimi_torii');
assert.ok(infoFu1.objective.includes('후시미 회랑 1F'), 'Objective uses Fushimi corridor label');
let hasLantern = false;
let instCount = 0;
let meshCount = 0;
dngGroup.traverse((o) => {
  if (o.isPointLight && o.distance === 17) hasLantern = true;
  // Cycle 410: hidden telegraph meshes cost no draw call; count visible only.
  if (o.visible === false) return;
  if (o.isInstancedMesh) instCount++;
  else if (o.isMesh) meshCount++;
});
assert.ok(hasLantern, 'Fushimi 1F spawns player-following lantern light');
assert.ok(instCount >= 4, `Fushimi 1F uses instanced floor/walls/props (got ${instCount})`);
assert.ok(instCount + meshCount <= 120, `Fushimi 1F stays well inside draw-call budget (${instCount + meshCount})`);

// Enter Fushimi 15F Boss floor via elevator
const infoFu15 = Dng.enterFloor(dngGroup, fxLayer, 15, { dungeonId: 'fushimi', viaElevator: true });
assert.equal(infoFu15.isBossFloor, true);
assert.equal(infoFu15.spawnRoom, 'elevator');
assert.equal(infoFu15.spawnPos.x, -22);
assert.equal(infoFu15.spawnPos.z, 20.6);
assert.equal(infoFu15.biome.id, 'fushimi_sanctum');
const upd15 = Dng.update(0.016, 1.0, { x: -22, z: 20.6 }, null, () => ({ visible: true, x: 100, y: 100 }), {});
assert.ok(upd15.boss && upd15.boss.mobId === 'inari_kitsune', 'Fushimi 15F spawns Fox Deity boss');

// Switch back to Shibuya 10F via elevator
const infoSh10 = Dng.enterFloor(dngGroup, fxLayer, 10, { dungeonId: 'shibuya', viaElevator: true });
assert.equal(Dng.getActiveDungeonId(), 'shibuya');
assert.equal(infoSh10.floor, 10);
assert.equal(infoSh10.isBossFloor, true);
assert.equal(infoSh10.spawnRoom, 'elevator');
const upd10 = Dng.update(0.016, 1.0, { x: -22, z: 20.6 }, null, () => ({ visible: true, x: 100, y: 100 }), {});
assert.ok(upd10.boss && upd10.boss.mobId === 'tengu', 'Shibuya 10F still spawns Tengu boss');

Dng.clear(dngGroup);
assert.equal(Dng.isActive(), false);

// ---------------------------------------------------------------------------
// 6. MULTIPLAYER ZONE RESOLUTION
// ---------------------------------------------------------------------------
const mpShibuya = Zones.mpZoneFor('dungeon', { dungeonFloor: 5 });
const mpShibuyaExplicit = Zones.mpZoneFor('dungeon', { dungeonFloor: 5, dungeonId: 'shibuya' });
const mpFushimi = Zones.mpZoneFor('dungeon', { dungeonFloor: 7, dungeonId: 'fushimi' });
assert.equal(mpShibuya, 'dungeon:5', 'Shibuya mpZone stays legacy dungeon:<floor>');
assert.equal(mpShibuyaExplicit, 'dungeon:5');
assert.equal(mpFushimi, 'dungeon:fushimi', 'Fushimi mpZone is dungeon:fushimi');
assert.ok(Zones.isValidMpZone(mpShibuya), 'Shibuya mpZone matches MP_ZONE_RE');
assert.ok(Zones.isValidMpZone(mpFushimi), 'Fushimi mpZone matches MP_ZONE_RE');
const planFushimi = Zones.resolveZoneTransition('dungeon', { dungeonId: 'fushimi', dungeonFloor: 3 });
assert.equal(planFushimi.mpZone, 'dungeon:fushimi');

// ---------------------------------------------------------------------------
// 7. LEARNING TIE-IN (FUSHIMI MOB WORD REGISTRATION)
// ---------------------------------------------------------------------------
Rpg.recordKill('kitsune_ko', fuDef.monsters.kitsune_ko);
const hasKitsuneWord = Object.values(Study.profile.fsrsDeck || {}).some((c) => c && c.word === '子狐');
assert.ok(hasKitsuneWord, 'Defeating Fushimi mob registers its Japanese word in FSRS deck');

// ---------------------------------------------------------------------------
// 8. ENGLISH i18n COVERAGE
// ---------------------------------------------------------------------------
for (const key of [
  '후시미 지하 회랑',
  '후시미 지하 회랑 (15층)',
  '교토 던전 입장',
  '후시미 지하 회랑 엘리베이터',
  '후시미 입구로 올라가기',
  '교토 후시미 입구로 귀환',
  '교토 후시미 도리이 터널 앞(던전 입구)으로 돌아왔습니다.',
  '축하합니다! 교토 후시미 지하 회랑 15층을 모두 제패했습니다!',
  '천본 도리이 지하길',
  '여우불 등롱 회랑',
  '이나리 오쿠노인 신역',
  '15층 수호신 이나리 대여우신'
]) {
  assert.ok(enSrc.includes(JSON.stringify(key) + ':'), `Missing en.js translation: ${key}`);
}

console.log('test-fushimi-dungeon: PASS');
