#!/usr/bin/env node
// Cycle 522 (UI overhaul stage 32): remaining empty/loading text
// cards become dashed pill rows (quest-empty-row).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
for (const cls of ['deck-empty', 'costume-filter-empty', 'bag-search-empty',
  'forge-filter-empty', 'forest-filter-empty', 'dungeon-filter-empty',
  'mobdex-filter-empty', 'shop-empty-row']) {
  assert.ok(ui.includes(`quest-empty-row ${cls}`), `${cls} pill row`);
}
assert.ok(ui.includes('업적을 불러오는 중이에요'), 'achievements loading kept');
assert.ok(!/rpg-card[^"]*empty/.test(ui), 'no rpg-card empty states left');
assert.ok(!ui.includes('<p class="deck-empty">'), 'no plain deck-empty paragraph');
assert.equal((ui.match(/shop-empty-row/g) || []).length, 4, 'four shop empties');
console.log('test-empty-pill-rows: PASS');
