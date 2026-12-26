#!/usr/bin/env node
// Cycle 613: re-feeding only resets the 90s feed-buff timer (no
// stacking), so feeding again with most of the buff left while bond
// is already Lv.6 max consumed a snack for a few seconds of
// extension and no bond gain. petFeedNoBenefitDecision blocks that
// case before consumePetSnack; bond farming below max and real
// extensions stay allowed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
globalThis.window = { THREE: {}, addEventListener() {}, dispatchEvent() {} };
new Function('window', read('game/js/pet-system.js'))(globalThis.window);
const Pet = globalThis.window.ShibuyaPet;
assert.ok(Pet && Pet.petFeedNoBenefitDecision, 'helper exported');
const decide = Pet.petFeedNoBenefitDecision;

// Maxed bond + most of buff left: blocked, snack preserved.
assert.equal(decide(90, 6).blocked, true);
assert.equal(decide(60, 6).blocked, true);
assert.equal(decide(89.2, 6).remainingSec, 90);
assert.equal(decide(89.2, 6).extensionSec, 1);
// Real extension (under 60s left) at max bond: allowed.
assert.equal(decide(59.9, 6).blocked, false);
assert.equal(decide(0, 6).blocked, false);
// Bond below max: feeding still gains +3pt, always allowed.
assert.equal(decide(90, 5).blocked, false);
assert.equal(decide(90, 1).blocked, false);
// Garbage input never blocks.
assert.equal(decide(undefined, 6).blocked, false);
assert.equal(decide(90, undefined).blocked, false);
assert.equal(decide(-5, 6).blocked, false);

// Wiring: guard runs before the snack is consumed.
{
  const game = read('game/js/game.js');
  const seg = game.slice(game.indexOf('function triggerPetFeed()'),
    game.indexOf('function triggerPetStudyTalk()'));
  const guardAt = seg.indexOf('petFeedNoBenefitDecision');
  const consumeAt = seg.indexOf('consumePetSnack()');
  assert.ok(guardAt >= 0 && consumeAt > guardAt, 'guard precedes consume');
  assert.ok(seg.includes('간식은 아껴 두세요'), 'blocked toast explains');
  const en = read('game/js/locales/en.js');
  assert.ok(en.includes('Save the snack!'), 'en toast present');
}
console.log('test-pet-feed-no-benefit: PASS');
