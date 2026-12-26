#!/usr/bin/env node
// Cycle 630: shared RPG/map dialog lazy reopen guard. Hub, vending,
// NPC quest, shop counter and full-map openers load modules async
// and reopened unconditionally: a newer surface in the same dialog
// was overwritten (shop session swapped), or the shop/vending/map
// opened remotely after walking away, changing zone, or dying.
// lazyDialogIntent/lazyDialogStillValid revalidate tap-time context.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

const start = ui.indexOf('function lazyDialogIntent(dialog)');
assert.ok(start > 0, 'intent helper exists');
const end = ui.indexOf('\n  if (rpgDialog) {', start);
assert.ok(end > start, 'helpers bounded');
const src = ui.slice(start, end);

function makeWorld() {
  const dialog = { open: false };
  const toasts = [];
  const state = { dead: false, mode: 'interior', player: { x: 10, z: 20 } };
  const window = { KotobaGame: { getState: () => state } };
  const toast = (m) => toasts.push(m);
  const api = new Function('window', 'toast',
    src + '\nreturn { lazyDialogIntent, lazyDialogStillValid };')(window, toast);
  return { dialog, toasts, state, ...api };
}

{ // unchanged context: valid, silent
  const w = makeWorld();
  const intent = w.lazyDialogIntent(w.dialog);
  assert.equal(w.lazyDialogStillValid(w.dialog, intent), true);
  assert.equal(w.toasts.length, 0);
}
{ // newer surface opened meanwhile: drop + toast
  const w = makeWorld();
  const intent = w.lazyDialogIntent(w.dialog);
  w.dialog.open = true;
  assert.equal(w.lazyDialogStillValid(w.dialog, intent), false, 'occupant wins');
  assert.equal(w.toasts.length, 1);
}
{ // board -> counter jump: dialog already open at tap, replace allowed
  const w = makeWorld();
  w.dialog.open = true;
  const intent = w.lazyDialogIntent(w.dialog);
  assert.equal(w.lazyDialogStillValid(w.dialog, intent), true);
}
{ // walked away >14m: drop
  const w = makeWorld();
  const intent = w.lazyDialogIntent(w.dialog);
  w.state.player.x += 15;
  assert.equal(w.lazyDialogStillValid(w.dialog, intent), false, 'remote open blocked');
  assert.equal(w.toasts.length, 1);
}
{ // small drift within 14m: valid
  const w = makeWorld();
  const intent = w.lazyDialogIntent(w.dialog);
  w.state.player.x += 5; w.state.player.z += 5;
  assert.equal(w.lazyDialogStillValid(w.dialog, intent), true);
}
{ // zone/mode change: drop
  const w = makeWorld();
  const intent = w.lazyDialogIntent(w.dialog);
  w.state.mode = 'kyoto';
  assert.equal(w.lazyDialogStillValid(w.dialog, intent), false);
}
{ // died / title meanwhile: drop silently
  const w = makeWorld();
  const intent = w.lazyDialogIntent(w.dialog);
  w.state.dead = true;
  assert.equal(w.lazyDialogStillValid(w.dialog, intent), false);
  assert.equal(w.toasts.length, 0);
  const w2 = makeWorld();
  const i2 = w2.lazyDialogIntent(w2.dialog);
  w2.state.mode = 'title';
  assert.equal(w2.lazyDialogStillValid(w2.dialog, i2), false);
}
{ // no intent (direct open): valid
  const w = makeWorld();
  w.dialog.open = true;
  assert.equal(w.lazyDialogStillValid(w.dialog, null), true);
}

// --- wiring: all five lazy openers capture + revalidate ---
for (const token of [
  'openFullMapModal(false, intent)',
  'openFullMapModal(true, intent)',
  '_lazyIntent: intent',
  'openVendingModal(intent)',
  'openNpcQuestModal(shop, intent)',
  'lazyDialogStillValid(mapDialog, lazyIntent)',
  '_lazyDialogStillValid: lazyDialogStillValid'
]) assert.ok(ui.includes(token), 'wired: ' + token);
assert.equal(ui.split('_lazyIntent: intent').length - 1, 2,
  'hub + shop counter thread intent through opts');
assert.equal(ui.split('const intent = lazyDialogIntent(').length - 1, 5,
  'five lazy openers capture intent');
assert.ok(!ui.includes(".then(() => openVendingModal())"), 'no unguarded vending reopen');
assert.ok(!ui.includes(".then(() => openNpcQuestModal(shop))"), 'no unguarded npc reopen');
assert.ok(!ui.includes(".then(() => openFullMapModal())"), 'no unguarded map reopen');

console.log('test-lazy-dialog-reopen-guard: PASS');
