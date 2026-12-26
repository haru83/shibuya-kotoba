#!/usr/bin/env node
// Cycle 649: lazy consumable single-flight. ensureRpgThen /
// ensurePetThen queued one .then(retry) per tap, so double-tapping
// the snack/potion/pet-feed HUD buttons while the lazy module was
// still loading consumed two items -- worst case an onigiri, then
// a pet snack once the first retry filled the gauges (cycle 596
// full-gauge feed). Consumable actions now share one pending key;
// the claim clears before the retry runs so the pet->rpg gate
// chain in triggerPetFeed can claim again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const core = game.match(/\/\*LAZY-ACTION-CORE-START\*\/([\s\S]*?)\/\*LAZY-ACTION-CORE-END\*\//);
assert.ok(core, 'lazy action core present');
const { lazyActionDecision } =
  new Function(`${core[1]}; return { lazyActionDecision };`)();

const pending = new Set();
assert.equal(lazyActionDecision(pending, 'hud-consumable'), 'queue');
pending.add('hud-consumable');
assert.equal(lazyActionDecision(pending, 'hud-consumable'), 'busy',
  'second consumable press during load is the same intent');
assert.equal(lazyActionDecision(pending, 'pet-attack'), 'queue',
  'unrelated pet action still queues');
assert.equal(lazyActionDecision(pending, null), 'queue',
  'keyless gates keep legacy behaviour');
pending.delete('hud-consumable');
assert.equal(lazyActionDecision(pending, 'hud-consumable'), 'queue',
  'claim clears before retry so the next press works');

// Wiring: every consumable gate carries the shared key, and both
// loaders clear the claim before invoking the retry (success and
// failure), so triggerPetFeed's pet gate -> rpg gate chain and a
// post-load press are never stuck busy.
for (const token of [
  "ensureRpgThen(eatSnack, false, 'hud-consumable')",
  "ensureRpgThen(useQuickPotion, false, 'hud-consumable')",
  "ensurePetThen(triggerPetFeed, 'hud-consumable')",
  "ensureRpgThen(triggerPetFeed, true, 'hud-consumable')",
  "ensurePetThen(triggerPetCommandAttack, 'pet-attack')",
  "ensurePetThen(triggerPetStudyTalk, 'pet-talk')",
  '_lazyActionDecision: lazyActionDecision,',
]) {
  assert.ok(game.includes(token), `wiring present: ${token}`);
}
assert.equal((game.match(/lazyActionPending\.delete\(key\)/g) || []).length, 4,
  'claim cleared on rpg/pet success and failure');
assert.ok(!game.includes('ensureRpgThen(eatSnack))'),
  'no keyless snack gate remains');
assert.ok(!game.includes('ensurePetThen(triggerPetFeed))'),
  'no keyless pet-feed gate remains');

console.log('test-lazy-consumable-singleflight: PASS');
