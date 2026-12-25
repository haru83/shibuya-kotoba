#!/usr/bin/env node
// Cycle 366 (G2 NPC life): village pedestrians had no arms and fixed
// heads. The shared pedestrianWalkPose gives deterministic habits
// (swing/phone/coffee/bag/call/photo); every village wires one
// instanced arm pool (+1 draw call, budgets stay <=150).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis;
globalThis.THREE = {
  PlaneGeometry: class {}, DataTexture: class {}, CanvasTexture: class {},
  MeshBasicMaterial: class {}, MeshToonMaterial: class {}, Mesh: class {},
  Color: class {}, Vector3: class {}, Group: class {}, Object3D: class {},
  SRGBColorSpace: 'srgb', RepeatWrapping: 1, NearestFilter: 1,
  RGBAFormat: 1, FrontSide: 0, BackSide: 1
};
eval(readFileSync(join(root, 'game', 'js', 'toon.js'), 'utf8'));
const Toon = globalThis.KotobaToon;
let n = 0;
const ok = (cond, msg) => { n++; if (!cond) throw new Error(msg); };

ok(typeof Toon.pedestrianWalkPose === 'function', 'helper exported');
const kinds = new Set();
for (let i = 0; i < 12; i++) kinds.add(Toon.pedestrianWalkPose(i, 1, 0, 0.4).kind);
ok(kinds.size === 6, `habits=${[...kinds]}`);
// Swing arms oppose the legs.
const swing = Toon.pedestrianWalkPose(0, 1, 0, 0.4);
ok(swing.armLx < 0 && swing.armRx > 0, 'swing arm opposition');
// Phone: right arm bent up, head down. Call: hand to ear.
const phone = Toon.pedestrianWalkPose(1, 1, 0, 0.4);
ok(phone.armRx === -1.0 && phone.headX === 0.42, 'phone pose');
const call = Toon.pedestrianWalkPose(4, 1, 0, 0.4);
ok(call.armRx === -2.3, 'call pose');
// Photo habit raises both arms at some point in its cycle.
let photoMax = 0;
for (let t = 0; t < 8; t += 0.1) {
  const p = Toon.pedestrianWalkPose(5, t, 0, 0);
  photoMax = Math.max(photoMax, -p.armLx, -p.armRx);
}
ok(photoMax > 1.4, `photo arms raise (${photoMax})`);
// Head looks around and body bobs for the plain swing habit.
let headRange = 0, bobMax = 0;
for (let t = 0; t < 12; t += 0.1) {
  const p = Toon.pedestrianWalkPose(0, t, 0, 0.4);
  headRange = Math.max(headRange, Math.abs(p.headY));
  bobMax = Math.max(bobMax, p.bob);
}
ok(headRange > 0.25 && bobMax > 0.03, 'head look + bob');
// Finite on garbage inputs.
for (const args of [[0, NaN, NaN, NaN], [-3, -5, null, 'x'], [99, 1e9, 2, 0]]) {
  const p = Toon.pedestrianWalkPose(...args);
  for (const k of ['armLx', 'armLz', 'armRx', 'armRz', 'headX', 'headY', 'bob']) {
    ok(Number.isFinite(p[k]), `${k} finite for ${args}`);
  }
}
// Wiring in all six villages: arm pool, pose sync, matrix updates.
for (const f of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
  const src = readFileSync(join(root, 'game', 'js', `${f}-system.js`), 'utf8');
  ok(src.includes('const pArm = new THREE.InstancedMesh(G.arm, whiteToon, nP * 2)'),
    `${f} arm pool`);
  ok(src.includes('arm: pArm'), `${f} pedInst arm`);
  ok(src.includes('Toon.pedestrianWalkPose(i, time || 0, p.phase, sw)'),
    `${f} pose wiring`);
  ok(src.includes('syncPedPose(p, i, sw, time)'), `${f} update passes time`);
  ok(src.includes('pedInst.arm.instanceMatrix.needsUpdate = true'),
    `${f} arm matrix update`);
  ok(src.includes('pArm.setColorAt(i * 2, colTmp)'), `${f} arm outfit color`);
}
console.log(`test-pedestrian-arms PASS (${n} assertions)`);
