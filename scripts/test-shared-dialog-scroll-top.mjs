#!/usr/bin/env node
// Cycle 718: shared dialog bodies kept the previous surface's
// scroll offset. Scrolling a long shop list, closing, then opening
// the vending machine / a lesson / the map / the level test landed
// mid-list with the header off-screen; only hub tab (716) and
// phone tab (557) switches reset. A surface open must start at
// the top (reset after showModal -- a closed dialog has no layout
// and a scrollTop write there can be dropped), while same-surface
// re-renders (buy, equip, answer) keep their scroll.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Helper: show first, then reset.
const helper = src.slice(
  src.indexOf('function showDialogAtTop(dialog, body) {'),
  src.indexOf('function showDialogAtTop(dialog, body) {') + 220);
assert.ok(helper.includes('if (dialog && !dialog.open) dialog.showModal();'),
  'helper shows the dialog');
assert.ok(
  helper.indexOf('dialog.showModal()') < helper.indexOf('body.scrollTop = 0'),
  'scroll reset happens after showModal');

// Every shared-surface open routes through the helper.
for (const wiring of [
  'showDialogAtTop(mapDialog, mapDialogBody); // cycle 718',
  'showDialogAtTop(encounterDialog, encounterBody); // cycle 718',
  'showDialogAtTop(levelTestDialog, levelTestBody); // cycle 718',
]) assert.ok(src.includes(wiring), `wiring: ${wiring}`);
assert.equal(
  src.split('showDialogAtTop(rpgDialog, rpgDialogBody); // cycle 718').length - 1,
  5, 'hub/vending/npc-quest/board/shop opens all reset');
assert.ok(!src.includes('if (!rpgDialog.open) rpgDialog.showModal();'),
  'no raw rpg showModal left');
assert.ok(!src.includes('if (!encounterDialog.open) encounterDialog.showModal();'),
  'no raw encounter showModal left');
assert.ok(!src.includes('if (!mapDialog.open) mapDialog.showModal();'),
  'no raw map showModal left');
assert.ok(!src.includes('if (!levelTestDialog.open) levelTestDialog.showModal();'),
  'no raw level-test showModal left');

// In-place surface replacements (story/ending) and shop tab
// switches are new surfaces too.
assert.equal(
  src.split('rpgDialogBody.scrollTop = 0; // cycle 718: story replaces surface').length - 1,
  2, 'story line + choice reset');
assert.ok(src.includes(
  'rpgDialogBody.scrollTop = 0; // cycle 718: ending replaces surface'));
assert.equal(
  src.split('render(); rpgDialogBody.scrollTop = 0; }); // cycle 718').length - 1,
  2, 'shop view-tab switches reset');
assert.ok(src.includes(
  'rpgDialogBody.scrollTop = 0; // cycle 718: sub-tab is a new list'));

// Functional check of the helper core.
const core = src.slice(
  src.indexOf('/*DIALOG-TOP-CORE-START*/'),
  src.indexOf('/*DIALOG-TOP-CORE-END*/'));
if (core) {
  const { showDialogAtTop } = new Function(
    `${core}; return { showDialogAtTop };`)();
  const body = { scrollTop: 480 };
  let shown = 0;
  const dialog = { open: false, showModal() { shown++; this.open = true; } };
  showDialogAtTop(dialog, body);
  assert.equal(shown, 1, 'closed dialog is shown');
  assert.equal(body.scrollTop, 0, 'scroll reset on open');
  body.scrollTop = 300;
  showDialogAtTop(dialog, body);
  assert.equal(shown, 1, 'already-open surface switch does not re-show');
  assert.equal(body.scrollTop, 0, 'surface switch still resets');
  showDialogAtTop(null, null); // must not throw
}

console.log('test-shared-dialog-scroll-top: PASS');
