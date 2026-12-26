#!/usr/bin/env node
// Cycle 731: entering a town must never grant the fast-travel
// (ticket quest) unlock. enterZone used to unlock every non-walk
// entry, so return portals, the HUD exit button, dungeon returns
// and session restore bypassed the whole ticket-quiz chain (walk
// to Kyoto, refresh, fast travel unlocked). The ticket quest
// grants the unlock itself in complete*Unlock on quiz pass.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// enterZone body grants nothing; town progress mirrors only an
// existing unlock, visited always recorded.
const start = game.indexOf('function enterZone(id, opts)');
const end = game.indexOf('function enterShop(', start);
assert.ok(start > 0 && end > start, 'enterZone bounded');
const enterZone = game.slice(start, end);
assert.ok(!enterZone.includes('unlockZone('),
  'enterZone must not grant fast-travel unlock');
assert.ok(enterZone.includes('Study.isZoneUnlocked(def.id)'),
  'town progress mirrors existing unlock');
assert.ok(enterZone.includes('{ visited: true }'),
  'walking entry still records visited');

// The only unlock grants in game.js-adjacent systems are the five
// ticket-quest completions, each tied to its own town.
for (const [file, town] of [
  ['asakusa-system.js', 'asakusa'],
  ['kyoto-system.js', 'kyoto'],
  ['osaka-system.js', 'osaka'],
  ['okinawa-system.js', 'okinawa'],
  ['sapporo-system.js', 'sapporo']
]) {
  const src = readFileSync(join(root, 'game/js', file), 'utf8');
  const grants = src.match(/\.unlockZone\('([a-z]+)'\)/g) || [];
  assert.deepEqual(grants, [`.unlockZone('${town}')`],
    file + ' grants only its ticket unlock');
}
assert.ok(!(game.match(/\.unlockZone\(/g) || []).length,
  'game.js contains no unlock grant at all');

// Bypass paths still exist as movement (walking/returning stays
// open); they just no longer unlock.
for (const token of [
  "enterZone(sessionSnap.zone)",
  "enterZone('kyoto', { from: 'dungeon'",
  "runTrainTransition('to_kyoto_from_osaka'",
  'walkEntry: true'
]) assert.ok(game.includes(token), 'movement path kept: ' + token);

console.log('test-zone-entry-no-unlock-grant: PASS');
