#!/usr/bin/env node
// Cycle 515 (UI overhaul stage 25): map dialog lists (stamps,
// shops, NPCs) were multi-line text rows with members/guide
// always open. One-line pill rows now; detail and GPS/enter
// buttons live in the fold.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
assert.ok(ui.includes('map-row-wrap'), 'map fold rows');
assert.ok(ui.includes('map-head-row'), 'map summary pill row');
assert.ok(!ui.includes('<div class="map-npc-info">'), 'no multi-line map info block');
assert.ok(ui.includes('map-head-row stamp-rally-summary'), 'stamp summary is pill row');
for (const cls of ['btn-stamp-gps', 'btn-shop-enter', 'btn-row-go']) {
  assert.ok(ui.includes(cls), cls + ' kept in fold');
}
assert.ok(css.includes('.map-row'), 'map row css');
console.log('test-map-rows: PASS');
