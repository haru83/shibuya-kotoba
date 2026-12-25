#!/usr/bin/env node
// Cycle 491 (user feedback, UI overhaul stage 1): Animal Crossing-style
// bag slot grid with hand-drawn SVG art for every item. The bag was
// text-only cards; slots now show illustration + count only, and one
// detail panel carries description/uses/actions for the selection.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const rpg = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');

// Every ITEMS entry has its own illustration (no fallback art in bag).
const itemsBlock = rpg.slice(rpg.indexOf('const ITEMS = {'), rpg.indexOf('const WEAPONS'));
const itemIds = [...itemsBlock.matchAll(/^\s{4}([a-z_0-9]+): \{\n\s+id: '\1',/gm)].map((m) => m[1]);
assert.equal(itemIds.length, 40, `40 items parsed (got ${itemIds.length})`);
const artBlock = ui.slice(ui.indexOf('const ITEM_ART = {'), ui.indexOf('function itemArtHtml'));
for (const id of itemIds) {
  assert.ok(new RegExp(`\\b${id}:`).test(artBlock), `item art exists: ${id}`);
}

// Slot grid + detail panel replace the text-card list.
for (const token of ['class="bag-panel"', 'class="bag-grid"', 'bag-slot-count',
  'bag-selected-label', 'class="bag-detail"', 'data-bag-item', 'bagSelectedId',
  'itemArtHtml(it)', "itemArtHtml(it, 'item-art-lg')"]) {
  assert.ok(ui.includes(token), `bag slot UI token: ${token}`);
}
assert.ok(!ui.includes('const renderRow = (it)'), 'old bag text-card renderer removed');
assert.ok(!ui.includes('bagSection('), 'old bag section renderer removed');
// Actions survive in the detail panel.
for (const token of ['btn-item-use', 'btn-item-tts', 'btn-item-forge', 'btn-goto-shop']) {
  assert.ok(ui.includes(token), `bag action preserved: ${token}`);
}
// Empty slots pad the grid to a full AC-style rectangle (min 20).
assert.ok(ui.includes('bag-slot-empty'), 'empty slot padding present');
assert.ok(ui.includes('Math.max(shownItems.length, 20)'), 'grid pads to at least 20 slots');

// AC-style CSS: cream panel, circular slots, selected ring, night theme.
for (const token of ['.bag-panel', '.bag-grid', '.bag-slot {', 'border-radius: 50%',
  '.bag-slot.selected', '.bag-selected-label', '.bag-detail',
  'body.theme-night .bag-panel']) {
  assert.ok(css.includes(token), `bag CSS token: ${token}`);
}
console.log(`test-bag-slot-grid: PASS (${itemIds.length} item illustrations)`);
