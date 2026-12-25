#!/usr/bin/env node
// Cycle 341/374: vendored 00GameDevs VFX modules (MIT) run against the
// game's tree-shaken three@0.178.0 bundle (modules target 0.187.0).
// Verifies SHA-256 vs catalog, symbol coverage in the bundle, and
// create/update/finish/dispose lifecycle with real THREE classes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const MODULES = [
  { id: 'flame-magic-bolt', bytes: 107727, sha256: '4bd82d94c43745e06895501ad53d233e78f7c628e32f136578a56b2df38b2791', opts: { size: 1, speed: 1.4 } },
  { id: 'spell-indicator-circle', bytes: 16279, sha256: '1f4d1f287ce9887e7656198541edaf4dee4680588b49ec9a34ef7b7fd4b7644a', opts: { color: '#e9b44c', size: 3.2, warningDuration: 1.2 } },
  // Cycle 374 wider application (heal/level-up/boss/ice/telegraph)
  { id: 'ice-pillar-skill', bytes: 50602, sha256: '29ed6e82bcce0f5da95cc974675916b13b9bd51475de49ee9757b7af76465522', opts: { size: 1, speed: 1 } },
  { id: 'watercolor-rose', bytes: 41383, sha256: '4105966c8e35cd80b3ea7137af1b86a1f74114548deb02fe6e41db2f3f705ce9', opts: { color: '#7fd08c', size: 1, speed: 1 } },
  { id: 'celestial-arrow-rain', bytes: 85415, sha256: '6a455fe32828e6b91a478af6822ec13be824b2db5368f280448504bff1876278', opts: { size: 1, speed: 1 } },
  { id: 'spell-indicator-sector', bytes: 16295, sha256: 'aa0f1fe63d5c62986837583f5909b7bc153b7797accccc4352a0b772cd91a7fa', opts: { color: '#ff4d4d', size: 3, length: 7, width: 3.4, warningDuration: 1.0 } }
];

// Load the real game bundle (window.THREE + window.GLTFLoader).
globalThis.window = { innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {} };
globalThis.self = globalThis.window;
globalThis.document = {
  createElement: () => ({
    style: {}, width: 0, height: 0,
    getContext: () => new Proxy({}, { get: (t, k) => {
      if (k === 'canvas') return {};
      if (k === 'createLinearGradient' || k === 'createRadialGradient') {
        return () => ({ addColorStop() {} });
      }
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (k === 'measureText') return () => ({ width: 10 });
      return () => ({ width: 10 });
    } })
  })
};
vm.runInThisContext(readFileSync(join(root, 'game', 'js', 'lib', 'three.min.js'), 'utf8'));
const THREE = globalThis.window.THREE;
assert.ok(THREE && THREE.Group && THREE.ShaderMaterial, 'bundle exposes VFX symbols');
globalThis.__VFX_THREE = THREE;

for (const m of MODULES) {
  const src = readFileSync(join(root, 'game', 'js', 'vfx', m.id + '.js'));
  assert.equal(src.length, m.bytes, `${m.id} byte size`);
  assert.equal(createHash('sha256').update(src).digest('hex'), m.sha256, `${m.id} sha256 vs catalog`);
  assert.ok(src.toString('utf8').includes('The MIT License'), `${m.id} MIT notice preserved`);

  // Symbol audit: every three.X / THREE.X the module touches must
  // exist in the game bundle.
  const text = src.toString('utf8');
  const syms = new Set([
    ...[...text.matchAll(/\bthree\.([A-Z][A-Za-z0-9]*)/g)].map((x) => x[1]),
    ...[...text.matchAll(/\bTHREE\.([A-Z][A-Za-z0-9]*)/g)].map((x) => x[1])
  ]);
  for (const sym of syms) {
    assert.ok(THREE[sym] !== undefined, `${m.id} needs THREE.${sym} in bundle`);
  }

  // Runtime: transform only the import/export lines (module bytes
  // on disk stay pristine) and drive the lifecycle.
  const code = text
    .replace(/import \* as THREE from "three";/, 'const THREE = globalThis.__VFX_THREE;')
    .replace(/export const defaultOptions/g, 'const defaultOptions')
    .replace(/export default function createVFX/, 'function createVFX')
    .replace(/export \{[^}]+\};?/g, '');
  const factory = new Function(code + '\nreturn createVFX;')();
  const fx = factory(m.opts);
  assert.ok(fx && fx.group && fx.group.isGroup, `${m.id} group created`);
  for (let i = 0; i < 10; i++) fx.update(1 / 60);
  let meshes = 0, nodes = 0;
  fx.group.traverse((o) => { nodes++; if (o.isMesh || o.isPoints || o.isInstancedMesh || o.geometry) meshes++; });
  assert.ok(meshes > 0, `${m.id} builds renderable children (${meshes})`);
  let steps = 0;
  while (!fx.finished && steps < 600) { fx.update(1 / 60); steps++; }
  assert.ok(fx.finished, `${m.id} finishes (${steps} steps)`);
  fx.dispose();
  console.log(`${m.id}: PASS meshes=${meshes} steps=${steps} symbols=${syms.size}`);
}
console.log('test-vfx: PASS');
