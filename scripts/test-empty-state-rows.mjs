#!/usr/bin/env node
// Cycle 518 (UI overhaul stage 28): remaining empty/loading
// phone-cards (map search, codex state, bookmarks, done/bookmark
// filters, loading) become one-line dashed pill rows like the
// quest empty rows. Text and handlers unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
assert.ok(ui.includes('quest-empty-row map-search-empty'), 'map empty row');
assert.ok(ui.includes('quest-empty-row codex-state-empty'), 'codex empty row');
assert.ok(!ui.includes('phone-card empty-state map-search-empty'), 'no map empty card');
assert.ok(!ui.includes('phone-card codex-state-empty'), 'no codex empty card');
assert.ok(!ui.includes('<div class="phone-card">${ico('), 'no icon empty cards');
// Cycle 522 added 13 more pill empties (deck/costume/bag/forge/
// forest/dungeon/mobdex/achievements/shop).
// Cycle 557 added the hero-wardrobe loading placeholder row.
// Cycle 561 added the quest-talk finished row.
// Cycle 575 added the owned-only wardrobe empty-slot row.
assert.equal((ui.match(/quest-empty-row/g) || []).length, 27, 'empty/loading rows');
assert.ok(ui.includes('학습 자료를 불러오는 중…'), 'loading text kept');
assert.ok(ui.includes('북마크한 항목이 아직 없습니다'), 'bookmark text kept');
console.log('test-empty-state-rows: PASS');
