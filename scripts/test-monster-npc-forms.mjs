// Cycle 487: village monster NPCs must have species forms, not just names.
import assert from 'node:assert';
import fs from 'node:fs';
globalThis.window = globalThis;
globalThis.THREE = {
  PlaneGeometry: class {}, DataTexture: class {}, CanvasTexture: class {},
  MeshBasicMaterial: class {}, MeshToonMaterial: class {}, Mesh: class {},
  Color: class {}, Vector3: class {}, Group: class {}, Object3D: class {},
  SRGBColorSpace: 'srgb', RepeatWrapping: 1, NearestFilter: 1,
  RGBAFormat: 1, FrontSide: 0, BackSide: 1
};
eval(fs.readFileSync(new URL('../game/js/toon.js', import.meta.url), 'utf8'));
const Toon = globalThis.KotobaToon;
assert.ok(Toon.monsterNpcFormPlan && Toon.monsterNpcPoolCounts && Toon.assignMonsterNpcParts, 'toon exports');

const POOLS = new Set(['leg', 'torso', 'arm', 'hair']);
for (const kind of Toon.MONSTER_NPC_KINDS) {
  const plan = Toon.monsterNpcFormPlan(kind);
  assert.ok(plan.length >= 12, `${kind}: rich form (${plan.length} parts)`);
  for (const p of plan) {
    assert.ok(POOLS.has(p.pool), `${kind}: pool ${p.pool} exists in every village`);
    assert.ok(Number.isFinite(p.color), `${kind}: color`);
    assert.equal(p.pos.length, 3); assert.equal(p.rot.length, 3); assert.equal(p.scale.length, 3);
    assert.ok(p.scale.every((v) => v > 0 && v <= 4), `${kind}: sane scale`);
    assert.ok(p.pos[1] >= 0 && p.pos[1] <= 2.3, `${kind}: height ${p.pos[1]}`);
  }
  // Signature features per species.
  const has = (pool, minY) => plan.some((p) => p.pool === pool && p.pos[1] >= minY);
  if (['tanuki', 'kitsune', 'nekomata', 'manekineko', 'shisa'].includes(kind)) {
    assert.ok(has('torso', 1.8), `${kind}: ears above head`);
  }
  if (kind === 'nekomata') assert.ok(plan.filter((p) => p.pool === 'arm' && p.pos[2] < -0.5).length >= 2, 'nekomata: two tails');
  if (kind === 'manekineko') assert.ok(plan.some((p) => p.pool === 'arm' && p.pos[1] > 1.5), 'manekineko: raised paw');
  if (kind === 'crab' || kind === 'snowcrab') {
    assert.ok(plan.some((p) => Math.abs(p.pos[0]) > 1.1 && p.pos[1] > 0.9), `${kind}: big claws`);
    assert.ok(plan.filter((p) => p.pool === 'arm').length >= 8, `${kind}: many legs`);
  }
  if (kind === 'shisa') assert.ok(plan.length >= 24, 'shisa: mane ring');
  if (kind === 'kijimuna') assert.ok(plan.some((p) => p.pool === 'hair' && p.scale[0] >= 2.5), 'kijimuna: huge red hair');
}
assert.deepEqual(Toon.monsterNpcFormPlan('unknown'), [], 'unknown kind empty');

// Every category:'monster' lesson NPC in villages has a monsterForm,
// and every monsterForm is wired (pool counts + assign + sync).
const villages = ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo'];
let monsterNpcs = 0;
for (const v of villages) {
  const src = fs.readFileSync(new URL(`../game/js/${v}-system.js`, import.meta.url), 'utf8');
  const forms = [...src.matchAll(/monsterForm: '(\w+)'/g)].map((m) => m[1]);
  assert.ok(forms.length >= 1, `${v}: has monster form NPC`);
  for (const f of forms) assert.ok(Toon.MONSTER_NPC_KINDS.includes(f), `${v}: kind ${f}`);
  monsterNpcs += forms.length;
  assert.ok(src.includes('Toon.monsterNpcPoolCounts('), `${v}: pool counts`);
  assert.ok(src.includes('Toon.assignMonsterNpcParts(npcs, npcInst, mCounts, THREE.Color)'), `${v}: assign`);
  assert.ok(src.includes('n.monsterParts'), `${v}: sync`);
  for (const pool of ['leg', 'torso', 'arm', 'hair']) {
    assert.ok(src.includes(`mCounts.${pool}`), `${v}: ${pool} pool expanded`);
  }
}
assert.equal(monsterNpcs, 9, '9 village monster NPCs total');

// Assign simulation: slots appended after human slots, colors painted.
class FakeColor { setHex(h) { this.hex = h; } }
const defs = [{ monsterForm: 'tanuki' }, {}, { monsterForm: 'crab' }];
const counts = Toon.monsterNpcPoolCounts(defs);
const npcInst = {};
for (const pool of Object.keys(counts)) {
  npcInst[pool] = { count: 10 + counts[pool], colors: {}, setColorAt(i, c) { this.colors[i] = c.hex; } };
}
const npcs = defs.map((d) => ({ ...d }));
const assigned = Toon.assignMonsterNpcParts(npcs, npcInst, counts, FakeColor);
const totalParts = Toon.monsterNpcFormPlan('tanuki').length + Toon.monsterNpcFormPlan('crab').length;
assert.equal(assigned, totalParts, 'all parts assigned');
for (const n of npcs) {
  if (!n.monsterForm) continue;
  for (const mp of n.monsterParts) {
    assert.ok(mp.slot >= 10 && mp.slot < npcInst[mp.pool].count, 'slot in appended range');
    assert.equal(npcInst[mp.pool].colors[mp.slot], mp.part.color, 'color painted');
  }
}
console.log(`test-monster-npc-forms: PASS (9 NPCs, ${totalParts} sample parts)`);
