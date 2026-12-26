#!/usr/bin/env node
// Cycle 628: lazy-load retries revalidate the intent. A station /
// airport module load can take seconds; walking away, changing zone,
// or dying in that window used to still fire the queued retry
// (remote train teleport, ticket dialogue over the death modal).
// eatSnack and triggerInteract also lacked the dead/title guard
// that useQuickPotion and triggerPetFeed already had, so a snack
// press (or its lazy retry) consumed the onigiri and healed a
// corpse under the death modal.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// --- behavior: lazyRetryStillHere ---
const start = game.indexOf('function lazyRetryStillHere(retry)');
assert.ok(start > 0, 'helper exists');
const end = game.indexOf('\n  function withUI(fn)', start);
assert.ok(end > start, 'helper bounded');
const helperSrc = game.slice(start, end);

function makeWorld() {
  const state = { dead: false, mode: 'world', player: { x: 10, z: 20 } };
  const toasts = [];
  const showToast = (m) => toasts.push(m);
  const lazyRetryStillHere = new Function('state', 'showToast',
    helperSrc + '\nreturn lazyRetryStillHere;')(state, showToast);
  return { state, toasts, lazyRetryStillHere };
}

{ // still here: retry runs
  const w = makeWorld();
  let ran = 0;
  w.lazyRetryStillHere(() => { ran += 1; })();
  assert.equal(ran, 1, 'retry runs when player stayed');
  assert.equal(w.toasts.length, 0, 'no toast when retry runs');
}
{ // small drift within radius: retry runs
  const w = makeWorld();
  let ran = 0;
  const retry = w.lazyRetryStillHere(() => { ran += 1; });
  w.state.player.x += 13;
  retry();
  assert.equal(ran, 1, 'retry runs within 14m drift');
}
{ // walked away: cancelled with toast
  const w = makeWorld();
  let ran = 0;
  const retry = w.lazyRetryStillHere(() => { ran += 1; });
  w.state.player.x += 30;
  retry();
  assert.equal(ran, 0, 'retry cancelled after walking away');
  assert.equal(w.toasts.length, 1, 'cancel toast shown');
}
{ // zone/mode changed: silently cancelled
  const w = makeWorld();
  let ran = 0;
  const retry = w.lazyRetryStillHere(() => { ran += 1; });
  w.state.mode = 'kyoto';
  retry();
  assert.equal(ran, 0, 'retry cancelled after mode change');
  assert.equal(w.toasts.length, 0, 'mode-change cancel is silent');
}
{ // died during load: cancelled
  const w = makeWorld();
  let ran = 0;
  const retry = w.lazyRetryStillHere(() => { ran += 1; });
  w.state.dead = true;
  retry();
  assert.equal(ran, 0, 'retry cancelled after death');
}
{ // back on title: cancelled
  const w = makeWorld();
  let ran = 0;
  const retry = w.lazyRetryStillHere(() => { ran += 1; });
  w.state.mode = 'title';
  retry();
  assert.equal(ran, 0, 'retry cancelled on title');
}

// --- wiring: guards and wrapped retries ---
const guard = "if (state.dead || state.mode === 'title') return;";
for (const name of ['triggerAsakusaStation', 'triggerKyotoStation',
  'triggerOsakaStation', 'triggerOkinawaAirport', 'triggerSapporoAirport',
  'eatSnack', 'triggerInteract']) {
  const i = game.indexOf(`function ${name}(`);
  assert.ok(i > 0, name + ' exists');
  const head = game.slice(i, i + 700);
  assert.ok(head.includes(guard), name + ' has dead/title guard near top');
}
// 5 goFast wraps + 5 re-trigger wraps + 5 withUI wraps + 1 definition
// (cycle 628) + 16 game.js UI-opener wraps/comments (cycle 631)
// + 1 village-shop lazy-entry wrap (cycle 645).
const wraps = game.split('lazyRetryStillHere').length - 1;
assert.equal(wraps, 33, 'all lazy retries wrapped, got ' + wraps);
assert.ok(!/lazyGateZone\(\w+Def, goFast\)/.test(game),
  'no unwrapped goFast lazy retry remains');
assert.ok(en.includes('"이동해서 취소됐어요. 다시 눌러 주세요."'),
  'en entry for cancel toast');

console.log('test-lazy-retry-stale-guard: OK');
