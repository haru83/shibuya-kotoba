#!/usr/bin/env node
// Cycle 602: stale prevMode='dungeon' (left after closing the phone
// in a dungeon) made the bag treat the surface as a dungeon, so the
// return charm was consumable outside and teleported the player.
// prevMode only counts while a phone/dialogue overlay is open.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Extract and evaluate the helper directly.
const start = ui.indexOf('function liveInDungeon(');
assert.ok(start >= 0, 'helper present');
const end = ui.indexOf('\n  }', start) + 4;
const liveInDungeon = eval(`(${ui.slice(start, end)})`);

assert.equal(liveInDungeon(null), false);
assert.equal(liveInDungeon({ mode: 'dungeon', prevMode: 'world', dungeonId: 'shibuya' }), true);
assert.equal(liveInDungeon({ mode: 'phone', prevMode: 'dungeon', dungeonId: 'fushimi' }), true);
assert.equal(liveInDungeon({ mode: 'dialogue', prevMode: 'dungeon', dungeonId: 'fushimi' }), true);
// The bug: back on the surface, prevMode still says dungeon.
assert.equal(liveInDungeon({ mode: 'world', prevMode: 'dungeon', dungeonId: 'shibuya' }), false);
assert.equal(liveInDungeon({ mode: 'kyoto', prevMode: 'dungeon', dungeonId: 'fushimi' }), false);
assert.equal(liveInDungeon({ mode: 'phone', prevMode: 'world', dungeonId: 'shibuya' }), false);
assert.equal(liveInDungeon({ mode: 'dungeon', prevMode: 'world' }), false, 'dungeonId required');

// Both bag call sites use the helper; no raw prevMode check remains.
assert.ok(ui.includes('const inDungeonNow = liveInDungeon(liveState);'), 'slot state uses helper');
assert.ok(ui.includes('const inDungeon = liveInDungeon(live);'), 'use handler uses helper');
assert.equal((ui.match(/prevMode === 'dungeon'/g) || []).length, 1, 'only helper reads prevMode');

console.log('test-return-charm-stale-prevmode: OK');
