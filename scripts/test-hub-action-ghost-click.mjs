#!/usr/bin/env node
// Cycle 727: the RPG hub opens on pointerdown (HUD bag/RPG pills,
// quest-board marker) and every render replaces the whole dialog
// body, yet only bag-item use carried the ghost-click guard
// (cycle 706). The opening tap -- or a tab/filter/row-expand
// double-tap echo -- could land on an unguarded consequential
// action rendered under the finger: dungeon-floor / outskirts /
// habitat teleport, arena start, quest guide or story, weapon
// equip, shop jump, title equip, mob-word register, NG+ arm.
// Every such hub action now binds the 450ms + own-pointerdown
// guard (683 parity) against the hub render timestamp; tabs,
// filter chips, bag slots and row toggles stay instant
// (723 precedent).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const validate = readFileSync(join(root, 'scripts/validate-content.mjs'), 'utf8');

// Hub slice: from openRpgHubModal to the vending section.
const hub = ui.slice(ui.indexOf('function openRpgHubModal'),
  ui.indexOf('// 6b. CYCLE 13'));
assert.ok(hub.length > 1000, 'hub slice found');
assert.ok(hub.includes(
  'const hubGuard = (b) => bindQuizOptionGhostGuard(b, hubRenderedAt); // cycle 727'),
  'hub guard helper bound to render timestamp');

// Every consequential action selector is guarded before its effect.
const guarded = [
  ["#btn-start-arena", 'startCombatArena'],
  ['.btn-ach-title', 'equipTitle'],
  ['.btn-q-story', 'playIntroThen'],
  ['#btn-ngplus', 'startNgPlus'],
  ['#btn-ending-replay', 'playEndingScene'],
  ['.btn-q-go', 'guideToQuest'],
  ['.btn-item-forge', "tab = 'forge'"],
  ['.btn-forge-w', 'craftOrEquipWeapon'],
  ['.btn-goto-shop', 'navigateToShop'],
  ['.btn-mob-habitat:not([disabled]), .btn-forge-travel:not([disabled])',
    'enterDungeon'],
  ['.btn-mob-word', 'registerWord'],
  ['#btn-go-outskirts', 'enterOutskirts'],
  ['.btn-go-floor', 'enterDungeon'],
];
for (const [sel, effect] of guarded) {
  const at = hub.lastIndexOf(sel); // binding site, after HTML templates
  assert.ok(at >= 0, `selector present: ${sel}`);
  const seg = hub.slice(at, at + 1600);
  const guardAt = Math.min(...['if (!ghostGuard(e)) return; // cycle 727',
    'ngGhostGuard(e)', 'endingGhostGuard(e)']
    .map((g) => seg.indexOf(g)).filter((i) => i >= 0));
  assert.ok(guardAt >= 0, `ghost guard wired: ${sel}`);
  assert.ok(seg.indexOf(effect) > guardAt,
    `guard precedes effect ${effect} for ${sel}`);
}
// Bag use keeps its cycle 706 guard on the same timestamp.
assert.ok(hub.includes(
  'const ghostGuard = bindQuizOptionGhostGuard(b, hubRenderedAt);'),
  'bag use guard retained');
// Instant surfaces stay instant: no guard on tabs/chips/slots/toggles.
for (const sel of ["'.rpg-tab'", "'.bag-cat-chip'",
  "'.bag-slot[data-bag-item]'", "'[data-quest-toggle]'",
  "'.dungeon-guide-chip'"]) {
  const at = hub.indexOf(`querySelectorAll(${sel})`);
  assert.ok(at >= 0, `instant selector present: ${sel}`);
  assert.ok(!hub.slice(at, at + 160).includes('hubGuard'),
    `instant surface unguarded: ${sel}`);
}
// The hub really is pointerdown-opened (the ghost source).
assert.ok(ui.includes("btnItemBag.addEventListener('pointerdown'"),
  'bag pill opens hub on pointerdown');
assert.ok(ui.includes("btnItemRpg.addEventListener('pointerdown'"),
  'RPG pill opens hub on pointerdown');
assert.ok(validate.includes('cycle 727'), 'validate guard present');

console.log('test-hub-action-ghost-click: PASS');
