#!/usr/bin/env node
// Standalone Node stub test for playtest Bug 1 (field healing items visibility/use)
// and Bug 2 (outskirts hill colliders for player/mobs + mob spawn rejection/resampling).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rpgDataSrc = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const outskirtsSrc = readFileSync(join(root, 'game', 'js', 'outskirts-system.js'), 'utf8');
const indexHtml = readFileSync(join(root, 'game', 'index.html'), 'utf8');
const styleCss = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const studyUiSrc = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');

// Minimal THREE + Toon + DOM + localStorage mock (same convention as test-harajuku-shrine.mjs)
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
    if (i >= 0) { this.children.splice(i, 1); item.parent = null; }
  }
  clone() { return new MockObj(); }
  updateMatrix() {}
  traverse(fn) { fn(this); for (const c of this.children) if (c && c.traverse) c.traverse(fn); }
}
class MockMesh extends MockObj {
  constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; this.isMesh = true; }
  clone() { return new MockMesh(this.geometry, this.material); }
}
class MockPoints extends MockObj {
  constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; this.isPoints = true; }
}
class MockInstancedMesh extends MockObj {
  constructor(geo, mat, count) {
    super(); this.geometry = geo; this.material = mat; this.count = count;
    this.isInstancedMesh = true; this.instanceMatrix = { needsUpdate: false };
    this.instanceColor = { needsUpdate: false };
  }
  setMatrixAt() {}
  setColorAt() {}
}
class MockGeo {
  setAttribute() {}
}
const mockCtx = {
  fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', lineJoin: '', font: '', textAlign: '',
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
  classList: { toggle() {}, add() {}, remove() {} }
});

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  key: (i) => Array.from(store.keys())[i] ?? null,
  get length() { return store.size; }
};
globalThis.document = { createElement: () => mockEl() };
globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
globalThis.window = {
  localStorage: globalThis.localStorage,
  dispatchEvent() {},
  addEventListener() {},
  THREE: {
    Group: MockObj,
    Object3D: MockObj,
    Mesh: MockMesh,
    Points: MockPoints,
    InstancedMesh: MockInstancedMesh,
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
    MeshToonMaterial: class { clone() { return this; } },
    MeshBasicMaterial: class {
      constructor(opts) { Object.assign(this, opts); this.color = { setHex() {} }; }
      clone() { return new this.constructor(this); }
    },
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
    rateDampFactor: (rate, dt) => 1 - Math.exp(-rate * dt),
    decayFactor: (base, dt) => Math.pow(base, dt * 60)
  },
  KotobaData: {
    elements: [
      { id: 'fire', kanji: '火' },
      { id: 'water', kanji: '水' },
      { id: 'wind', kanji: '風' },
      { id: 'thunder', kanji: '雷' }
    ]
  }
};

// Load rpg-data -> quest-system -> outskirts-system
eval(rpgDataSrc);
eval(questSrc);
eval(outskirtsSrc);

const Rpg = globalThis.window.KotobaRpg;
const Outskirts = globalThis.window.ShibuyaOutskirts;
assert.ok(Rpg, 'KotobaRpg should mount on window');
assert.ok(Outskirts, 'ShibuyaOutskirts should mount on window');

// =========================================================================
// BUG 1: Field healing items visibility, usability, heal + decrement
// =========================================================================
{
  // Add a material + buff consumable on top of starter inventory (onigiri: 3, kaifuku_yaku: 1)
  Rpg.addItem('yakusou', 2);
  Rpg.addItem('matcha_elixir', 1);

  // Owned healing items appear in inventory list & field healing list; materials excluded from healing list.
  const fullHpList = Rpg.getFieldHealingItems({ hp: 100, maxHp: 100 });
  const ids = fullHpList.map((it) => it.id);
  assert.ok(ids.includes('onigiri'), 'Owned onigiri should appear in field healing items');
  assert.ok(ids.includes('kaifuku_yaku'), 'Owned kaifuku_yaku should appear in field healing items');
  assert.ok(ids.includes('matcha_elixir'), 'Owned matcha_elixir should appear in field healing items');
  assert.ok(!ids.includes('yakusou'), 'Material yakusou must not appear in field healing items');

  // When HP is full, pure healing items are disabled and rejected without decrementing count.
  const onigiriFull = fullHpList.find((it) => it.id === 'onigiri');
  const potionFull = fullHpList.find((it) => it.id === 'kaifuku_yaku');
  const elixirFull = fullHpList.find((it) => it.id === 'matcha_elixir');
  assert.equal(onigiriFull.usable, false, 'Pure-heal onigiri must be disabled when HP is full');
  assert.equal(onigiriFull.disabledReason, 'hp_full');
  assert.equal(potionFull.usable, false, 'Pure-heal kaifuku_yaku must be disabled when HP is full');
  assert.equal(elixirFull.usable, true, 'Buff consumable matcha_elixir stays usable at full HP for its buff');

  const blockedUse = Rpg.useConsumable('kaifuku_yaku', { hp: 100, maxHp: 100 });
  assert.equal(blockedUse.ok, false, 'Using pure heal at full HP must be rejected');
  assert.equal(blockedUse.reason, 'hp_full');
  assert.equal(Rpg.getItemCount('kaifuku_yaku'), 1, 'Rejected use must not decrement count');

  // When HP is low, healing items are enabled; using one heals HP and decrements count.
  let hp = 35;
  const maxHp = 100;
  const lowHpList = Rpg.getFieldHealingItems({ hp, maxHp });
  assert.equal(lowHpList.find((it) => it.id === 'kaifuku_yaku').usable, true);
  assert.equal(lowHpList.find((it) => it.id === 'onigiri').usable, true);

  const used = Rpg.useConsumable('kaifuku_yaku', { hp, maxHp });
  assert.equal(used.ok, true, 'Using owned kaifuku_yaku at low HP must succeed');
  assert.equal(used.healHp, 95);
  assert.equal(used.healedHp, 65, 'healedHp clamps to missing HP');
  hp = Math.min(maxHp, hp + used.healHp);
  assert.equal(hp, 100);
  assert.equal(used.remaining, 0);
  assert.equal(Rpg.getItemCount('kaifuku_yaku'), 0, 'Count must decrement to 0');

  // When count is 0, cannot be used and no longer appears in owned list.
  const afterList = Rpg.getFieldHealingItems({ hp: 50, maxHp });
  assert.ok(!afterList.some((it) => it.id === 'kaifuku_yaku'), 'Depleted item leaves owned list');
  const emptyCheck = Rpg.canUseConsumable('kaifuku_yaku', 50, maxHp);
  assert.equal(emptyCheck.ok, false);
  assert.equal(emptyCheck.reason, 'empty');
  const emptyUse = Rpg.useConsumable('kaifuku_yaku', { hp: 50, maxHp });
  assert.equal(emptyUse.ok, false);
  assert.equal(Rpg.getItemCount('kaifuku_yaku'), 0);

  // Legacy battle / no-opts call still works and decrements.
  const beforeOnigiri = Rpg.getItemCount('onigiri');
  const legacyUse = Rpg.useConsumable('onigiri');
  assert.equal(legacyUse.ok, true, 'Legacy battle useConsumable(id) without opts still works');
  assert.equal(Rpg.getItemCount('onigiri'), beforeOnigiri - 1);

  // HUD & UI wiring checks: item bar is not hidden in combat/field modes, bag button exists, bag UI checks canUseConsumable.
  assert.ok(!styleCss.includes('#hud-layer:not(.explore-hud) .cozy-item-bar'),
    'style.css must not hide entire .cozy-item-bar in outskirts/dungeon combat modes');
  assert.ok(indexHtml.includes('id="btn-item-potion"') && indexHtml.includes('id="btn-item-bag"'),
    'index.html must include quick potion and bag buttons in #cozy-item-bar');
  assert.ok(studyUiSrc.includes('Rpg.canUseConsumable') && studyUiSrc.includes('HP·SP 가득'),
    'study-ui.js bag tab must disable healing buttons when HP is full');
}

// =========================================================================
// BUG 2: Outskirts hills block player & mobs; mob spawns reject/resample hills
// =========================================================================
{
  const group = new MockObj();
  const fxLayer = mockEl();
  Outskirts.enter(group, fxLayer);

  const hillocks = Outskirts.getHillocks();
  const colliders = Outskirts.getColliders();
  const mobs = Outskirts.getMobs();

  assert.equal(hillocks.length, 7, 'Expected 7 outskirts hillocks');
  assert.equal(mobs.length, 19, 'Expected 19 outskirts mobs');

  // 1. Every hillock has a matching full-size elliptical collider
  for (const h of hillocks) {
    const match = colliders.find((c) => c.kind === 'ellipse' && c.x === h.x && c.z === h.z && c.rx === h.rx && c.rz === h.rz);
    assert.ok(match, `Hillock at (${h.x},${h.z}) must have a full elliptical collider (${h.rx}x${h.rz})`);

    // Center and 80% slope (which the old 0.72 circle missed!) must both be blocked for player & mob.
    assert.equal(Outskirts.isPointBlocked(h.x, h.z, 0.55, colliders), true, `Hill center (${h.x},${h.z}) must block player`);
    assert.equal(Outskirts.isPointBlocked(h.x + h.rx * 0.8, h.z, 0.55, colliders), true, `Hill 80% slope must block player`);
    assert.equal(Outskirts.isPointBlocked(h.x, h.z + h.rz * 0.8, 0.72, colliders), true, `Hill 80% slope must block mob`);
  }

  // 2. Player movement into a hill is pushed outside the hill ellipse (+ player radius)
  const testHill = hillocks[3]; // [49, -12, rx=10, rz=10]
  const playerRadius = 0.55;
  const fromPlayer = { x: testHill.x - testHill.rx - 2, z: testHill.z };
  const steppedPlayer = Outskirts.moveEntityWithCollision(
    fromPlayer.x, fromPlayer.z, testHill.x, testHill.z, playerRadius, colliders
  );
  assert.equal(
    Outskirts.isInsideCollider(steppedPlayer.x, steppedPlayer.z, Outskirts.makeHillCollider(testHill.x, testHill.z, testHill.rx, testHill.rz), playerRadius - 0.01),
    false,
    'Player walking into hill must remain outside hill collider'
  );
  // Even exact center pushout must eject outside hill
  const ejectedCenter = Outskirts.resolveOutskirtsCollision(testHill.x, testHill.z, playerRadius, colliders);
  assert.equal(
    Outskirts.isInsideCollider(ejectedCenter.x, ejectedCenter.z, Outskirts.makeHillCollider(testHill.x, testHill.z, testHill.rx, testHill.rz), playerRadius - 0.01),
    false,
    'Entity at exact hill center must be pushed outside hill'
  );

  // 3. Mob movement cannot enter or dash/pass through a hill
  const singleHill = [Outskirts.makeHillCollider(0, 0, 10, 8)];
  const mobRadius = 0.72;
  // Mob starts west of hill and tries to walk/dash straight through to the east side
  const mobStep = Outskirts.moveEntityWithCollision(-12, 0, 12, 0, mobRadius, singleHill);
  assert.equal(
    Outskirts.isInsideCollider(mobStep.x, mobStep.z, singleHill[0], mobRadius - 0.01),
    false,
    'Mob cannot end inside hill'
  );
  assert.ok(mobStep.x < 0, `Mob dashing straight at hill center must be blocked on approach side, got x=${mobStep.x}`);

  // Mob attempting diagonal move into hill slope slides outside
  const mobDiag = Outskirts.moveEntityWithCollision(-12, 4, -2, 2, mobRadius, singleHill);
  assert.equal(
    Outskirts.isInsideCollider(mobDiag.x, mobDiag.z, singleHill[0], mobRadius - 0.01),
    false,
    'Mob diagonal step into hill must stay outside hill'
  );

  // 4. Mob spawn rejection & resampling
  for (const h of hillocks) {
    const resCenter = Outskirts.findSafeSpawnPos(h.x, h.z, mobRadius, colliders);
    assert.equal(resCenter.resampled, true, `Spawn at hill center (${h.x},${h.z}) must be rejected & resampled`);
    assert.equal(Outskirts.isPointBlocked(resCenter.x, resCenter.z, mobRadius, colliders), false,
      `Resampled spawn (${resCenter.x.toFixed(2)},${resCenter.z.toFixed(2)}) must not be blocked`);

    const slopeX = h.x - h.rx * 0.85;
    const resSlope = Outskirts.findSafeSpawnPos(slopeX, h.z, mobRadius, colliders);
    assert.equal(resSlope.resampled, true, `Spawn on hill slope (${slopeX.toFixed(1)},${h.z}) must be rejected & resampled`);
    assert.equal(Outskirts.isPointBlocked(resSlope.x, resSlope.z, mobRadius, colliders), false,
      'Resampled slope spawn must not be blocked');
  }

  // Solid boulder spawn is also rejected & resampled
  const boulderSpawn = Outskirts.findSafeSpawnPos(-14, 22, mobRadius, colliders);
  assert.equal(boulderSpawn.resampled, true, 'Boulder spawn must be rejected & resampled');
  assert.equal(Outskirts.isPointBlocked(boulderSpawn.x, boulderSpawn.z, mobRadius, colliders), false);

  // Open meadow point is accepted as-is without resampling
  const openSpawn = Outskirts.findSafeSpawnPos(-8, 24, mobRadius, colliders);
  assert.equal(openSpawn.resampled, false, 'Open meadow spawn should not be resampled');
  assert.equal(openSpawn.x, -8);
  assert.equal(openSpawn.z, 24);

  // 5. All 19 actual outskirts mobs spawned by enter() are strictly outside every hill & solid collider
  for (const m of mobs) {
    assert.equal(
      Outskirts.isPointBlocked(m.x, m.z, m.radius, colliders),
      false,
      `Live outskirts mob ${m.id} (${m.mobId}) at (${m.x.toFixed(2)},${m.z.toFixed(2)}) must not overlap any hill or solid`
    );
  }
}

console.log('test-playtest-bugs: PASS (Bug 1 field healing + Bug 2 outskirts hill collision & spawn rejection)');
