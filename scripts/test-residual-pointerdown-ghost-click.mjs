#!/usr/bin/env node
// Cycle 723: residual pointerdown/long-press-opened surfaces had
// no ghost-click guard (685 shop spend, 705 quest, 711 vending,
// 713 story, 722 elevator/shrine covered the rest).
// - Pet quick-menu wardrobe button opens the shiba phone tab on
//   pointerdown: the opening tap's click could feed the pet
//   (snack consumed, phone closed), arm the streak-freeze /
//   offering two-tap spends so the first real tap confirms,
//   switch mascot, or toggle equipped gear/costume unchosen.
// - Indoor menu board prop opens on pointerdown: the opening
//   tap could register an unchosen menu word (with TTS) or jump
//   to the shop counter.
// - Display shelf prop opens on pointerdown: the opening tap
//   could register the slot word, jump to review, or reveal the
//   silhouette unchosen.
// - Ougi modal opens mid long-press (679 guarded chips): the
//   release click could hit cancel/mode under the finger.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Shiba tab: timestamp per render, 7 consequential wirings
// (char pick, feed, freeze, offering loop, gear equip, costume
// equip = 6 bind sites; offering loop binds both buttons).
assert.ok(ui.includes('const shibaRenderedAt = performance.now(); // cycle 723'),
  'shiba timestamp captured per render');
for (const wiring of [
  'bindQuizOptionGhostGuard(btn, shibaRenderedAt)',
  'bindQuizOptionGhostGuard(feedPetBtn, shibaRenderedAt)',
  'bindQuizOptionGhostGuard(btnBuyFreeze, shibaRenderedAt)',
]) assert.ok(ui.includes(wiring), 'shiba wiring: ' + wiring);
assert.equal(ui.split('bindQuizOptionGhostGuard(btn, shibaRenderedAt)').length - 1, 4,
  'shiba btn wirings (char/offering/gear/costume)');
assert.ok(ui.includes('if (!freezeGhostGuard(e)) return; // cycle 723'),
  'freeze guard check');

// Menu board: timestamp per render, jump + menu-row wirings.
assert.ok(ui.includes('const boardRenderedAt = performance.now(); // cycle 723'),
  'board timestamp captured per render');
assert.ok(ui.includes('bindQuizOptionGhostGuard(jumpBtn, boardRenderedAt)'),
  'board jump wiring');
assert.ok(ui.includes('bindQuizOptionGhostGuard(b, boardRenderedAt)'),
  'board menu-row wiring');

// Display shelf: reuse shopRenderedAt (685) for the 4 slot buttons.
for (const v of ['btnNight', 'btnWotd', 'btnDue', 'btnSil'])
  assert.ok(ui.includes(`bindQuizOptionGhostGuard(${v}, shopRenderedAt)`),
    'shelf wiring: ' + v);
assert.ok(ui.includes('if (btnWotd && wotd)'), 'wotd condition kept');
assert.ok(ui.includes('if (btnSil && sil)'), 'sil condition kept');

// Total study-ui cycle 723 checks: 5 shiba + 2 board + 4 shelf.
assert.equal(ui.split('if (!ghostGuard(e)) return; // cycle 723').length - 1, 11,
  'study-ui cycle 723 guard checks');

// Ougi cancel/mode: helper reusing 677 choiceClickAllowed.
assert.ok(game.includes('const bindOugiGhostGuard = (btn) => {'),
  'ougi guard definition');
assert.ok(game.includes(
  'armed = choiceClickAllowed(ougiOpenedAt, performance.now(), 1, true);'),
  'ougi arm uses choiceClickAllowed');
assert.equal(game.split('bindOugiGhostGuard(').length - 1, 2,
  'ougi cancel/mode wirings');
assert.equal(game.split('if (!ghostGuard(e)) return; // cycle 723').length - 1, 2,
  'game cycle 723 guard checks');

console.log('test-residual-pointerdown-ghost-click: PASS');
