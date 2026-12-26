#!/usr/bin/env node
// Cycle 725: focus-return residual surfaces. Cycle 218 restored
// focus for the layer stack, but (a) forced overlays (death /
// parry / chant) are not layers, so resolving one kept focus on
// its hidden retry/choice/chip; (b) native dialogs trusted the
// browser restore, which silently fails when the opener was
// re-rendered away or its layer closed meanwhile; (c) keyboard
// start left focus on the hidden title start button, and Enter
// in the world re-clicked it, re-running startGame.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const boot = readFileSync(join(root, 'game/js/boot-loader.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const core = boot.match(
  /\/\*FOCUS-RETURN-CORE-START\*\/([\s\S]*?)\/\*FOCUS-RETURN-CORE-END\*\//);
assert.ok(core, 'focus-return core block present');
const { forced, dialog } = new Function(core[1]
  + '; return { forced: forcedOverlayFocusDecision,'
  + ' dialog: dialogCloseFocusDecision };')();

// Forced overlay close: focus inside -> next layer or blur;
// focus lost (death inert) -> next layer only; focus deliberately
// moved outside is never yanked.
assert.equal(forced({ focusInside: true, focusLost: false, nextLayerFocusable: true }), 'next-layer');
assert.equal(forced({ focusInside: true, focusLost: false, nextLayerFocusable: false }), 'blur');
assert.equal(forced({ focusInside: false, focusLost: true, nextLayerFocusable: true }), 'next-layer');
assert.equal(forced({ focusInside: false, focusLost: true, nextLayerFocusable: false }), 'none');
assert.equal(forced({ focusInside: false, focusLost: false, nextLayerFocusable: true }), 'none');
assert.equal(forced(null), 'none');

// Dialog close: only when native restore failed (lost/hidden)
// and no new surface took over the stack meanwhile.
assert.equal(dialog({ stackChanged: false, focusLost: true, focusHidden: false, nextLayerFocusable: true }), 'next-layer');
assert.equal(dialog({ stackChanged: false, focusLost: false, focusHidden: true, nextLayerFocusable: true }), 'next-layer');
assert.equal(dialog({ stackChanged: false, focusLost: false, focusHidden: true, nextLayerFocusable: false }), 'blur');
assert.equal(dialog({ stackChanged: false, focusLost: true, focusHidden: false, nextLayerFocusable: false }), 'none');
assert.equal(dialog({ stackChanged: false, focusLost: false, focusHidden: false, nextLayerFocusable: true }), 'none');
assert.equal(dialog({ stackChanged: true, focusLost: true, focusHidden: false, nextLayerFocusable: true }), 'none');
assert.equal(dialog(null), 'none');

// Wiring: all three forced overlays watched, inert lifted before
// focus lands, every closedby dialog gets the close fallback,
// QA exports present.
assert.ok(boot.includes(
  "['death-modal', 'parry-modal', 'chant-strip'].forEach(function (id) {"),
  'forced overlays watched');
assert.ok(boot.includes(
  'syncLayerInert(); // cycle 725: death inert must lift before focus lands'),
  'inert lift before forced focus restore');
assert.equal(
  boot.split("dialog.addEventListener('close', function () {").length - 1, 1,
  'dialog close fallback registered once for all closedby dialogs');
assert.ok(boot.includes(
  "document.querySelectorAll('dialog[closedby=\"any\"]').forEach(function (dialog) {"),
  'dialog fallback covers every closedby dialog');
for (const wiring of [
  '_forcedFocusDecision: forcedOverlayFocusDecision, // cycle 725',
  '_dialogFocusDecision: dialogCloseFocusDecision, // cycle 725'])
  assert.ok(boot.includes(wiring), `QA export: ${wiring}`);
// Nothing focuses into a forced overlay on open (Space/Enter mash
// must not resolve death/parry unseen): the watcher returns on open.
assert.ok(boot.includes('      if (open) return;\n      syncLayerInert();'),
  'forced watcher acts on close only');

// Title start blurs any focus inside the title screen.
const start = game.slice(game.indexOf('function startGame()'),
  game.indexOf('function interactWithNpc'));
assert.ok(start.includes("titleScreen.classList.add('hidden');"),
  'start hides title');
assert.ok(start.indexOf('titleScreen.contains(document.activeElement)')
  > start.indexOf("titleScreen.classList.add('hidden');"),
  'title focus blurred after hiding');

console.log('test-focus-return-residual: PASS');
