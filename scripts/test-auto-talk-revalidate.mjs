#!/usr/bin/env node
// Cycle 734: delivery auto-talk timers (250ms after quiz settle,
// then 200ms to interact) and the plain map-entry 200ms timer
// fired with no fire-time revalidation. Leaving the shop or
// opening bag/phone in that window teleported the player in the
// wrong coordinate system and opened a remote interior dialogue.
// Leave-and-reenter within the 420ms quiz window also left two
// live closures (duplicate quiz / auto-talk). Each enterShop now
// supersedes prior closures via shopEntrySeq and every timer
// revalidates mode/shop/death/modal at fire time.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// --- pure decision core ---
const core = game.slice(
  game.indexOf('/*AUTO-TALK-CORE-START*/'),
  game.indexOf('/*AUTO-TALK-CORE-END*/'));
assert.ok(core.includes('function autoTalkDecision(now)'), 'core present');
const autoTalkDecision = new Function(`${core}; return autoTalkDecision;`)();
const ok = {
  dead: false, mode: 'interior', shopId: 'shop_ramen',
  expectedShopId: 'shop_ramen', seq: 3, expectedSeq: 3, modalOpen: false
};
assert.equal(autoTalkDecision(ok), true, 'valid state proceeds');
assert.equal(autoTalkDecision({ ...ok, dead: true }), false, 'dead cancels');
assert.equal(autoTalkDecision({ ...ok, mode: 'world' }), false, 'left shop cancels');
assert.equal(autoTalkDecision({ ...ok, mode: 'dialogue' }), false, 'in dialogue cancels');
assert.equal(autoTalkDecision({ ...ok, shopId: 'shop_109' }), false, 'other shop cancels');
assert.equal(autoTalkDecision({ ...ok, shopId: null }), false, 'no shop cancels');
assert.equal(autoTalkDecision({ ...ok, seq: 4 }), false, 'superseded entry cancels');
assert.equal(autoTalkDecision({ ...ok, modalOpen: true }), false, 'open modal cancels');

// --- wiring ---
assert.ok(game.includes('const entrySeq = ++shopEntrySeq;'), 'enterShop supersedes closures');
assert.ok(game.includes('if (entrySeq !== shopEntrySeq) return; // cycle 734'),
  'duplicate delivery quiz closure killed');
assert.ok(game.includes('if (autoTalkStillValid()) setTimeout(maybeAutoTalk, 250);'),
  'startAutoTalk gated');
assert.ok(game.includes('if (!autoTalkStillValid()) return; // cycle 734'),
  'maybeAutoTalk revalidates before teleport');
assert.ok(game.includes('setTimeout(() => { if (autoTalkStillValid()) interactWithNpc(target); }, 200);'),
  'inner interact timer revalidates');
assert.ok(!game.includes('setTimeout(() => interactWithNpc(target), 200);'),
  'unguarded interact timer gone');
assert.ok(game.includes("'dialog[open], .overlay-modal:not(.hidden),'"),
  'modal selector wired');

console.log('test-auto-talk-revalidate: OK');
