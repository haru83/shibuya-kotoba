#!/usr/bin/env node
// Cycle 724: HUD consumables (snack / potion / pet feed) fire on
// pointerdown with no repeat guard once their lazy modules are
// loaded (649 only single-flighted the load window). A double-tap,
// a second finger on the same/neighbouring button, or the pet-menu
// feed tap echoing onto the HUD behind it consumed a second item
// before the first serving's toast/heal was read. One shared
// 450ms window across all three, stamped only on actual
// consumption so failed presses never block the next intent.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Pure core: first press always allowed, repeat inside 450ms
// blocked, at/after 450ms allowed again.
const core = game.match(
  /\/\*HUD-CONSUMABLE-CORE-START\*\/([\s\S]*?)\/\*HUD-CONSUMABLE-CORE-END\*\//);
assert.ok(core, 'hud consumable core block present');
const hudConsumableRepeatAllowed = new Function(
  core[1] + '; return hudConsumableRepeatAllowed;')();
assert.equal(hudConsumableRepeatAllowed(null, 0), true, 'first press');
assert.equal(hudConsumableRepeatAllowed(undefined, 100), true, 'no stamp');
assert.equal(hudConsumableRepeatAllowed(1000, 1000), false, 'same instant');
assert.equal(hudConsumableRepeatAllowed(1000, 1299), false, 'double-tap');
assert.equal(hudConsumableRepeatAllowed(1000, 1449), false, 'inside window');
assert.equal(hudConsumableRepeatAllowed(1000, 1450), true, 'window edge');
assert.equal(hudConsumableRepeatAllowed(1000, 3000), true, 'later press');

// Entry checks in all three consumable actions.
assert.equal(
  game.split('if (hudConsumableRepeatBlocked()) return; // cycle 724')
    .length - 1, 3,
  'entry checks (eatSnack/useQuickPotion/triggerPetFeed)');
// Stamps only where an item is actually spent: cat snack,
// onigiri, potion, pet snack.
assert.equal(
  game.split('stampHudConsumable(); // cycle 724').length - 1, 4,
  'consumption stamps (cat/onigiri/potion/pet)');
// Shared state + QA surface.
assert.ok(game.includes('let hudConsumableLastAt = null;'),
  'shared last-consumption stamp');
assert.ok(game.includes(
  '_hudConsumableRepeatAllowed: hudConsumableRepeatAllowed, // cycle 724'),
  'QA surface export');
// The full-gauge snack press delegates to pet feeding unstamped,
// so the delegate's own check must not see a stamp from eatSnack:
// eatSnack stamps only after removeItem/consumePetSnack succeed.
const eatSnack = game.slice(game.indexOf('function eatSnack()'),
  game.indexOf('function getOwnedHealingList()'));
assert.ok(eatSnack.indexOf('triggerPetFeed();')
  < eatSnack.indexOf("stampHudConsumable(); // cycle 724: onigiri spent"),
  'full-gauge delegation precedes any stamp');

console.log('test-hud-consumable-repeat-guard: PASS');
