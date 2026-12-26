#!/usr/bin/env node
// Cycle 631: game.js lazy UI openers revalidate intent. Cycle 630
// guarded study-ui's own lazy reopens, but when study-ui itself was
// the lazy module, game.js called the opener only after load, so the
// intent was captured post-load and always valid: NPC talk, vending,
// shop board/display/counter, NPC quest, guild hub and full map
// could open remotely after walking away / zone change / death, and
// openDialogue's deferred-dataset + lazy-UI re-entries popped the
// dialogue over whatever surface (or death modal) was current.
// lazyRetryStillHere (cycle 628) now wraps those retries, and it
// forwards args so withUI's loaded UI module reaches the opener.
// Pet command attack / study talk also lacked the dead/title guard
// triggerPetFeed already had.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// --- behavior: arg forwarding + stale drop ---
const start = game.indexOf('function lazyRetryStillHere(retry)');
assert.ok(start > 0, 'helper exists');
const end = game.indexOf('\n  function withUI(fn)', start);
assert.ok(end > start, 'helper bounded');
const helperSrc = game.slice(start, end);

function makeWorld() {
  const state = { dead: false, mode: 'interior', player: { x: 10, z: 20 } };
  const toasts = [];
  const lazyRetryStillHere = new Function('state', 'showToast',
    helperSrc + '\nreturn lazyRetryStillHere;')(state, (m) => toasts.push(m));
  return { state, toasts, lazyRetryStillHere };
}

{ // withUI passes the loaded UI module through the guard
  const w = makeWorld();
  const ui = { openVendingModal() {} };
  let got = null;
  w.lazyRetryStillHere((u) => { got = u; })(ui);
  assert.equal(got, ui, 'ui arg forwarded');
}
{ // walked away: opener dropped with toast, ui never used
  const w = makeWorld();
  let ran = 0;
  const retry = w.lazyRetryStillHere(() => { ran += 1; });
  w.state.player.x += 15;
  retry({});
  assert.equal(ran, 0, 'remote open blocked');
  assert.equal(w.toasts.length, 1);
}
{ // mode change / death: dropped
  const w = makeWorld();
  let ran = 0;
  const retry = w.lazyRetryStillHere(() => { ran += 1; });
  w.state.mode = 'kyoto';
  retry({});
  assert.equal(ran, 0, 'zone change blocks');
  const w2 = makeWorld();
  const retry2 = w2.lazyRetryStillHere(() => { ran += 1; });
  w2.state.dead = true;
  retry2({});
  assert.equal(ran, 0, 'death blocks');
  assert.equal(w2.toasts.length, 0, 'death drop is silent');
}

// --- wiring: every game.js lazy opener wrapped ---
for (const token of [
  'Study.ensureData(need).then(lazyRetryStillHere(() => openDialogue(item, true)))',
  'withUI(lazyRetryStillHere(() => openDialogue(item, true)))',
  'withUI(lazyRetryStillHere(() => interactWithNpc(npc)))',
  'withUI(lazyRetryStillHere((ui) => ui.openVendingModal()))',
  'ui.openShopBoardModal(shop)',
  'ui.openShopDisplayModal(shop, { night })',
  'ui.openNpcQuestModal(shop)',
  'ui.openShopDisplayModal(shop, { shopOnly: true })',
  "ui.openRpgHubModal('quests')",
  'withUI(lazyRetryStillHere((ui) => ui.openFullMapModal()))',
  'ensureRpgThen(lazyRetryStillHere(() => openDungeonElevatorModal(opts)), true)',
  'lazyGateZone(dZone, lazyRetryStillHere(() => openDungeonElevatorModal(opts)))',
  'retry(...args)'
]) assert.ok(game.includes(token), 'wired: ' + token);
assert.equal(
  game.split('ensureRpgThen(lazyRetryStillHere(() => triggerInteract(it))))').length - 1, 2,
  'street-prop + stamp-spot interact retries wrapped');
assert.equal(
  game.split('ensureRpgThen(lazyRetryStillHere(() => triggerInteract(it)), true)').length - 1, 1,
  'portal interact retry wrapped');
// No unguarded withUI opener remains (dungeon quiz carries
// isStillValid, phone render checks mode === phone).
for (const bad of [
  'withUI(() => openDialogue',
  'withUI(() => interactWithNpc',
  'withUI((ui) => ui.openVendingModal())',
  'withUI((ui) => ui.openFullMapModal())',
  "withUI((ui) => ui.openRpgHubModal('quests'))"
]) assert.ok(!game.includes(bad), 'unguarded opener gone: ' + bad);
// Pet attack / study talk dead/title guards.
const atk = game.indexOf('function triggerPetCommandAttack()');
assert.ok(game.slice(atk, atk + 400).includes("if (state.dead || state.mode === 'title') return;"),
  'pet attack dead/title guard');
const talk = game.indexOf('function triggerPetStudyTalk()');
assert.ok(game.slice(talk, talk + 200).includes("if (state.dead || state.mode === 'title') return;"),
  'pet study talk dead/title guard');

console.log('test-lazy-ui-opener-guard: PASS');
