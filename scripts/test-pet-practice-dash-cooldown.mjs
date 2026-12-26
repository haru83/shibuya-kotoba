#!/usr/bin/env node
// Cycle 599: pet command attack with no target (peaceful village /
// road / interior, or combat with nothing in range) performed a
// practice dash but still burned the full 4.2s command cooldown, so
// entering combat right after left the command unavailable. Only a
// real target hit starts the cooldown now; the lunge animation
// itself gates repeat practice dashes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');

function loadPet() {
  const window = {
    THREE: { Vector3: class { constructor(x, y, z) { this.x = x; this.y = y; this.z = z; } } },
    KotobaStudy: { profile: { activeCharacter: 'shiba' }, getPetBond: () => ({ level: 1 }) },
    KotobaRpg: { getComputedStats: () => ({ atk: 20 }) }
  };
  const ctx = vm.createContext({ window, console, fetch: () => Promise.reject(new Error('offline')) });
  vm.runInContext(read('game/js/pet-system.js'), ctx);
  return window.ShibuyaPet;
}

const petPos = { x: 0, y: 0, z: 0, yaw: 0 };
const player = { x: 0, z: 0, yaw: 0 };

// No target: practice dash succeeds, cooldown stays 0, and a second
// command during the dash is busy (not a fake cooldown).
{
  const pet = loadPet();
  const res = pet.commandAttack(petPos, player, { findTarget: () => null, onPlayfulBurst() {} });
  assert.equal(res.ok, true, 'practice dash ok');
  assert.equal(res.hasTarget, false, 'practice dash has no target');
  assert.equal(pet.getState().commandCd, 0, 'practice dash burns no cooldown');
  const again = pet.commandAttack(petPos, player, { findTarget: () => null });
  assert.equal(again.ok, false, 'repeat during lunge refused');
  assert.equal(again.busy, true, 'repeat during lunge is busy, not cooldown');
  assert.equal(again.cooldown, 0, 'busy refusal reports no cooldown');
}

// Real target: cooldown starts, immediate repeat reports it.
{
  const pet = loadPet();
  const target = { mode: 'world', x: 3, z: 0 };
  const res = pet.commandAttack(petPos, player, { findTarget: () => target, onHitTarget() {} });
  assert.equal(res.ok, true, 'target attack ok');
  assert.equal(res.hasTarget, true, 'target attack has target');
  assert.equal(pet.getState().commandCd, 4.2, 'target attack starts 4.2s cooldown');
  const again = pet.commandAttack(petPos, player, { findTarget: () => target });
  assert.equal(again.ok, false, 'repeat during cooldown refused');
  assert.ok(again.cooldown > 0, 'cooldown refusal reports remaining time');
}

// Wiring: game toast distinguishes busy from cooldown, en shipped.
const game = read('game/js/game.js');
assert.ok(game.includes('res.busy'), 'game.js busy toast branch present');
assert.ok(game.includes('왕왕이가 대시 중이에요.'), 'game.js busy toast text present');
const en = read('game/js/locales/en.js');
assert.ok(en.includes('"왕왕이가 대시 중이에요."'), 'en translation for busy toast');

console.log('test-pet-practice-dash-cooldown: OK');
