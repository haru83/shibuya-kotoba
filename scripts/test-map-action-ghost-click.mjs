#!/usr/bin/env node
// Cycle 728: the full-map dialog replaces its whole body on every
// render (filter chip, canvas selection, search), yet the travel /
// enter / GPS buttons that close the dialog and move the player
// had no ghost-click guard -- a filter/canvas/row double-tap echo
// could teleport into a shop or to an NPC the player never chose,
// or close the map with an unchosen GPS target (hub 727 parity).
// Every such map action now binds the 450ms + own-pointerdown
// guard (683 parity) against the map render timestamp; filter
// chips, canvas selection, search and row folds stay instant
// (723 precedent).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const validate = readFileSync(join(root, 'scripts/validate-content.mjs'), 'utf8');

// Map slice: from openFullMapModal to the encounter section.
const map = ui.slice(ui.indexOf('function openFullMapModal'),
  ui.indexOf('// Cycle 181'));
assert.ok(map.length > 1000, 'map slice found');
assert.ok(map.includes(
  'const mapGuard = (b) => bindQuizOptionGhostGuard(b, mapRenderedAt); // cycle 728'),
  'map guard helper bound to render timestamp');

// Every dialog-closing action selector is guarded before its effect.
const guarded = [
  ['#btn-map-shop-gps', 'setGpsShop'],
  ['#btn-map-shop-enter', 'enterShop'],
  ['#btn-map-sel-gps', 'setGpsTarget'],
  ['#btn-map-sel-go', 'teleportToNpc'],
  ['.btn-stamp-gps, .btn-stamp-forest', 'setGpsStamp'],
  ['.btn-shop-gps', 'setGpsShop'],
  ['.btn-shop-door', 'teleportToShopDoor'],
  ['.btn-shop-enter', 'enterShop'],
  ['.btn-row-gps', 'setGpsTarget'],
  ['.btn-row-go', 'teleportToNpc'],
];
for (const [sel, effect] of guarded) {
  const at = map.lastIndexOf(sel); // binding site, after HTML templates
  assert.ok(at >= 0, `selector present: ${sel}`);
  const seg = map.slice(at, at + 700);
  const guardAt = seg.indexOf('return; // cycle 728');
  assert.ok(guardAt >= 0, `ghost guard wired: ${sel}`);
  assert.ok(seg.indexOf(effect) > guardAt,
    `guard precedes effect ${effect} for ${sel}`);
}
// Instant surfaces stay instant: no guard on chips/canvas/search.
for (const sel of ["'.map-flt'", "'#full-shibuya-map'",
  "'#map-search-input'"]) {
  const at = map.indexOf(`querySelector(${sel})`);
  const atAll = map.indexOf(`querySelectorAll(${sel})`);
  const pos = at >= 0 ? at : atAll;
  assert.ok(pos >= 0, `instant selector present: ${sel}`);
  assert.ok(!map.slice(pos, pos + 200).includes('mapGuard'),
    `instant surface unguarded: ${sel}`);
}
assert.ok(validate.includes('cycle 728'), 'validate guard present');

console.log('test-map-action-ghost-click: PASS');
