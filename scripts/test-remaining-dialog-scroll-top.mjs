#!/usr/bin/env node
// Cycle 719: the dialogs cycle 718 did not cover (daily words,
// shrine ema/omikuji, photo card, dungeon elevator, zone map)
// kept their previous scroll offset too -- scrolling the waka
// collection or the elevator floor list, closing, and reopening
// landed mid-list. Every dialog open is a new surface and starts
// at the top (reset after showModal); omikuji mode switches
// (daily/collection/reread/draw) replace the surface in place and
// reset as well. Same-surface re-renders (ema board refresh,
// daily answer) keep their scroll.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Daily words dialog.
assert.ok(daily.includes(
  'if (!dialog.open) dialog.showModal();\n    body.scrollTop = 0; // cycle 719: new surface, top'),
  'daily dialog opens at top');

// Shrine ema + omikuji share one dialog/body: both opens reset,
// and every omikuji mode switch resets after its render.
assert.equal(
  harajuku.split('body.scrollTop = 0; // cycle 719: new surface, top').length - 1,
  2, 'ema and omikuji opens reset');
assert.equal(
  harajuku.split('body.scrollTop = 0; // cycle 719: mode switch, top').length - 1,
  5, 'toggle/open-book/back-book/draw/reread mode switches reset');
for (const mode of ["mode = mode === 'daily' ? 'collection' : 'daily';",
  "mode = 'reread';"])
  assert.ok(harajuku.includes(mode), `mode switch present: ${mode}`);

// Photo card (body has no id: queried inside the dialog, reset
// also covers the setAttribute fallback), elevator, zone map.
assert.ok(game.includes(
  "if (photoBody) photoBody.scrollTop = 0; // cycle 719: new surface, top"),
  'photo dialog opens at top');
assert.ok(game.indexOf("photoDialog.setAttribute('open', '');")
  < game.indexOf('photoBody.scrollTop = 0'),
  'photo reset runs after the fallback open too');
assert.ok(game.includes(
  'if (!dialog.open) dialog.showModal();\n    body.scrollTop = 0; // cycle 719: new surface, top'),
  'elevator dialog opens at top');
assert.ok(game.includes(
  "if (zoneMapBody) zoneMapBody.scrollTop = 0; // cycle 719: new surface, top"),
  'zone map dialog opens at top');

// No raw showModal anywhere in game js bypasses a scroll reset:
// every showModal line is followed within 6 lines by a reset,
// except the study-ui helper itself (718, resets internally).
for (const [name, src] of [['daily-share.js', daily],
  ['harajuku-system.js', harajuku], ['game.js', game]]) {
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    if (!line.includes('.showModal()')) return;
    const window3 = lines.slice(i, i + 7).join('\n');
    assert.ok(window3.includes('scrollTop = 0'),
      `${name}:${i + 1} showModal without scroll reset: ${line.trim()}`);
  });
}

console.log('test-remaining-dialog-scroll-top: PASS');
