// Cycle 418: chest applause plan + sound/VFX wiring (user feedback).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const m = audio.match(/\/\*CHEST-APPLAUSE-CORE-START\*\/([\s\S]*?)\/\*CHEST-APPLAUSE-CORE-END\*\//);
assert.ok(m, 'chestApplausePlan core present');
const plan = new Function(m[1] + '\nreturn chestApplausePlan;')();
const plain = plan(false), special = plan(true);
assert.ok(plain.claps >= 20, 'plain chest gets a crowd of claps');
assert.ok(special.claps > plain.claps, 'special chest claps more');
assert.ok(plain.durationMs >= 1400 && special.durationMs > plain.durationMs);
assert.ok(plain.coins >= 6 && special.coins > plain.coins);
assert.ok(plain.creakMs >= 300, 'lid creak is audible-length');

for (const token of [
  'function noiseBurst(', "filt.type = 'bandpass'",
  'function chestOpenSound(special)', 'chestOpen: chestOpenSound',
  '_chestApplausePlan: chestApplausePlan'
]) assert.ok(audio.includes(token), `audio token: ${token}`);

for (const token of [
  'function spawnChestApplauseOverlay(plan)',
  'chest-applause-badge', '짝짝짝!',
  "spawnMomentVfx(plan, 'dungeon-reward-' + i)",
  'if (Sound.chestOpen) Sound.chestOpen(!!it.special); else Sound.levelUp();'
]) assert.ok(game.includes(token), `game token: ${token}`);

// Sound fires only on chest success, after rewards are granted.
const chest = game.slice(game.indexOf("잠긴 보물상자 퀴즈"));
assert.ok(chest.indexOf('markChestOpened') < chest.indexOf('Sound.chestOpen'),
  'chest sound after markChestOpened');
assert.ok(chest.indexOf('Sound.chestOpen') < chest.indexOf('kotoba:dungeon-reward'),
  'chest sound before/with VFX dispatch');
console.log('test-chest-applause: PASS');
