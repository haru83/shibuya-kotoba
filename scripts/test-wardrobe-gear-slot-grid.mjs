#!/usr/bin/env node
// Cycle 492 (user feedback, UI overhaul stage 2): wardrobe costumes and
// protagonist gear use the bag's Animal Crossing slot grammar — circular
// slots with art only, one detail panel for the selection. Gear art is
// hand-drawn SVG generated from each item's look kind + colors; wardrobe
// slots use the existing mascot art. Long guide text is gone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const gear = readFileSync(join(root, 'game', 'js', 'avatar-gear.js'), 'utf8');
const wardrobe = JSON.parse(readFileSync(join(root, 'game', 'data', 'wardrobe.json'), 'utf8'));

assert.equal(wardrobe.length, 20, '20 wardrobe costumes');
for (const it of wardrobe) assert.ok(it.mascot, `costume art exists: ${it.id}`);

// Every gear look kind has a drawn branch in gearArtHtml (no emoji fallback).
const kinds = [...new Set([...gear.matchAll(/kind: '([a-z]+)'/g)].map((m) => m[1]))];
assert.ok(kinds.length >= 15, `gear kinds parsed (${kinds.length})`);
const artFn = ui.slice(ui.indexOf('function gearArtHtml'), ui.indexOf('function quizTextHtml'));
for (const kind of kinds) {
  if (kind === 'recolor') continue; // slot-shaped fallback branches
  assert.ok(artFn.includes(`kind === '${kind}'`), `gear art branch: ${kind}`);
}
assert.ok(artFn.includes("slot === 'bottom'") && artFn.includes("slot === 'shoes'"),
  'recolor gear drawn per slot shape');
const gearIds = [...gear.matchAll(/item\('(gear-[a-z-]+)'/g)].map((m) => m[1]);
assert.equal(gearIds.length, 56, `56 gear items (got ${gearIds.length})`);

// Slot grid + detail replace text cards for both wardrobe and gear.
for (const token of ['data-costume-item', 'costumeSelectedId', 'costume-slot',
  'data-gear-item', 'gearSelectedId', 'gear-item-slot', 'gear-slot-chip',
  'gearArtHtml(it)', "gearArtHtml(it, 'item-art-lg')", 'slot-badge-on',
  'slot-unowned', 'slot-locked']) {
  assert.ok(ui.includes(token), `wardrobe/gear slot UI token: ${token}`);
}
// Actions survive in the detail panels.
for (const token of ['data-action="equip"', 'data-gear-action="equip"',
  'btn-goto-shop', 'shop-item-bonus']) {
  assert.ok(ui.includes(token), `detail action preserved: ${token}`);
}
// Old long-text surfaces removed.
for (const gone of ['gear-doll', 'costume-guide-summary', 'costume-slot-row',
  '보유 코스튬은 여기서 바로 착용', '보유 장비는 여기서 바로 착용']) {
  assert.ok(!ui.includes(gone), `old text surface removed: ${gone}`);
}
// CSS: slot badges, unowned/locked dimming, gear slot chips, night theme.
for (const token of ['.slot-img', '.slot-badge', '.slot-unowned', '.slot-locked',
  '.gear-slot-row', '.gear-slot-chip-art', 'body.theme-night .gear-slot-chip-art']) {
  assert.ok(css.includes(token), `slot CSS token: ${token}`);
}
console.log(`test-wardrobe-gear-slot-grid: PASS (${wardrobe.length} costumes, ${gearIds.length} gear, ${kinds.length} art kinds)`);
