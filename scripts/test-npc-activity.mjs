// Cycle 349: village NPC activity diversity (G2).
// Loads the real toon.js helper with a minimal THREE stub and asserts
// role-aware kinds, distinct poses per activity, greeting override,
// and finite values over time.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis;
globalThis.THREE = {
  PlaneGeometry: class {},
  DataTexture: class {},
  CanvasTexture: class {},
  MeshBasicMaterial: class {},
  MeshToonMaterial: class {},
  Mesh: class {},
  Color: class {},
  Vector3: class {},
  Group: class {},
  Object3D: class {},
  SRGBColorSpace: 'srgb',
  RepeatWrapping: 1,
  NearestFilter: 1,
  RGBAFormat: 1,
  FrontSide: 0,
  BackSide: 1
};
const src = readFileSync(join(root, 'game', 'js', 'toon.js'), 'utf8');
eval(src);
const Toon = globalThis.KotobaToon;
let n = 0;
const ok = (cond, msg) => { n++; if (!cond) throw new Error(msg); };

ok(typeof Toon.villageNpcActivityPose === 'function', 'helper exported');
// Generic cycle covers all six activities.
const kinds = new Set();
for (let i = 0; i < 12; i++) kinds.add(Toon.villageNpcActivityKind(i, '주민'));
ok(kinds.size === 6, `generic kinds=${[...kinds]}`);
// Role-aware assignment.
ok(Toon.villageNpcActivityKind(0, '교토 관광객') === 'photo', 'tourist photo');
ok(Toon.villageNpcActivityKind(0, '타코야키 주인') === 'serve', 'food serve');
ok(Toon.villageNpcActivityKind(1, '료칸 오카미') === 'bow', 'okami bow');
ok(Toon.villageNpcActivityKind(0, '다도 선생') === 'read', 'teacher read');
// Each activity produces a distinct arm/head signature at some time.
const sigs = new Set();
for (let i = 0; i < 6; i++) {
  let best = null;
  for (let t = 0; t < 12; t += 0.25) {
    const p = Toon.villageNpcActivityPose(i, '주민', t, i, false);
    const mag = Math.abs(p.armLx) + Math.abs(p.armRx) + Math.abs(p.headX);
    if (!best || mag > best.mag) best = { mag, p };
  }
  sigs.add([best.p.kind, best.p.armLx.toFixed(2), best.p.armRx.toFixed(2), best.p.headX.toFixed(2)].join(':'));
  ok(best.mag > 0.5, `${best.p.kind} pose too weak ${best.mag}`);
}
ok(sigs.size === 6, `distinct signatures=${[...sigs]}`);
// Attending: right arm waves, left arm keeps activity.
const near = Toon.villageNpcActivityPose(0, '타코야키 주인', 1, 0, true);
ok(near.armRz < -1.6, `wave armRz=${near.armRz}`);
ok(Math.abs(near.armLx) > 0.3, 'left arm keeps serve pose');
// Finite over long time / garbage inputs.
for (const t of [0, 10, 1000, -5, NaN]) {
  const p = Toon.villageNpcActivityPose(3, null, t, NaN, false);
  for (const k of ['armLx', 'armLz', 'armRx', 'armRz', 'headX', 'headY', 'bob']) {
    ok(Number.isFinite(p[k]), `${k} finite at t=${t}`);
  }
}
// Cycle 357: road NPC roles map to scene-fitting activities.
ok(Toon.villageNpcActivityKind(0, '벚꽃 사진작가') === 'photo', 'road photographer photo');
ok(Toon.villageNpcActivityKind(1, '강변 낚시꾼') === 'serve', 'road fisher serve');
ok(Toon.villageNpcActivityKind(0, '가도 찻집 주인') === 'serve', 'road teahouse serve');
ok(Toon.villageNpcActivityKind(0, '항구 어부') === 'serve', 'road fisher serve');
ok(Toon.villageNpcActivityKind(0, '눈조각가') === 'serve', 'road sculptor serve');
ok(['read', 'chat'].includes(Toon.villageNpcActivityKind(1, '등대지기')), 'road keeper read/chat');
ok(['read', 'chat'].includes(Toon.villageNpcActivityKind(1, '가도 순례자')), 'road pilgrim read/chat');
// Roads wiring: pose helper drives instanced arm/head parts.
const roads = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
ok(roads.includes('Toon.villageNpcActivityPose(c.slot, c.role, time, c.phase, d < 6.0)'), 'roads pose wiring');
ok(roads.includes('pose.armLx') && roads.includes('pose.headX'), 'roads pose applied to parts');
console.log(`test-npc-activity PASS (${n} assertions)`);
