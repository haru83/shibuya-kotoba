#!/usr/bin/env node
// Cycle 592: reload inside a village shop interior. Village shops
// are not in Study.db.shops (Shibuya only), so session restore used
// to drop the player at world spawn and lose the village return
// point. The snapshot now carries the minimal shop cfg + return.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const core = game.split('/*SESSION-CORE-START*/')[1].split('/*SESSION-CORE-END*/')[0];
assert.ok(core, 'session core markers');

globalThis.window = {
  KotobaZones: {
    isSessionZone: (z) => ['kyoto', 'osaka', 'harajuku'].includes(z),
    get: (z) => (z === 'kyoto' ? { sessionBound: 90 } : null)
  }
};
const { buildSessionSnapshot, sanitizeSession } = new Function(
  'window', core + '\nreturn { buildSessionSnapshot, sanitizeSession };'
)(globalThis.window);

const now = 1766700000000;
const state = {
  mode: 'interior', prevMode: 'kyoto', hp: 80, sp: 50, ougi: 10,
  player: { x: 1.5, z: 3.2, yaw: 0.4 },
  activeShop: { id: 'ky_wagashi', nameKo: '가모가와 화과자점 (교토)', nameJa: '鴨川甘味処', icon: '🍡' },
  shopReturn: { zone: 'kyoto', x: -6.4, z: -7, yaw: -1.2 }
};
const snap = buildSessionSnapshot(state, now);
assert.equal(snap.zone, 'interior');
assert.equal(snap.shopCfg.id, 'ky_wagashi');
assert.equal(snap.shopCfg.nameKo, '가모가와 화과자점 (교토)');
assert.deepEqual(snap.shopReturn, { zone: 'kyoto', x: -6.4, z: -7, yaw: -1.2 });

// Round-trip through JSON + sanitize (the reload path).
const back = sanitizeSession(JSON.parse(JSON.stringify(snap)), now + 1000);
assert.equal(back.shopCfg.id, 'ky_wagashi');
assert.equal(back.shopReturn.zone, 'kyoto');

// Phone/dialogue over the interior keeps the village return.
const over = buildSessionSnapshot({ ...state, mode: 'phone', prevMode: 'interior' }, now);
assert.equal(over.zone, 'interior');
assert.equal(over.shopReturn.zone, 'kyoto');

// Garbage / out-of-bound return points are dropped, not trusted.
for (const bad of [
  { zone: 'dungeon', x: 0, z: 0 }, { zone: 'world', x: 0, z: 0 },
  { zone: 'kyoto', x: 999, z: 0 }, { zone: 'evil', x: 0, z: 0 },
  { zone: 'kyoto', x: 'a', z: 0 }, null
]) {
  const s2 = sanitizeSession({ ...snap, shopReturn: bad }, now);
  assert.equal(s2.shopReturn, null, JSON.stringify(bad));
}
assert.equal(sanitizeSession({ ...snap, shopCfg: { id: 'Bad Id!' } }, now).shopCfg, null);

// Restore branch wiring: village cfg re-enters via enterVillageShop
// and the saved return point overwrites the spawn capture.
assert.ok(game.includes('enterVillageShop(sessionSnap.shopCfg, sessionSnap.shopReturn.zone)'));
assert.ok(game.includes('state.shopReturn = { ...sessionSnap.shopReturn }'));

console.log('test-session-village-shop-restore: PASS');

// Pending-death reload keeps the village dungeon id for retry.
assert.ok(game.includes("dungeonId: (typeof v.dungeonId === 'string'"), 'pending death dungeonId sanitized');
