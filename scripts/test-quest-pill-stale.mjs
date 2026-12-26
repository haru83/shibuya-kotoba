#!/usr/bin/env node
// Cycle 566: entering an interior/dungeon (or any zone) must not keep
// the previous quest pill sub-line or the stale world GPS banner.
// The banner distance only refreshes in the Shibuya world update, and
// applyZoneHud used to refresh the pill only when a zone label arrived
// together with a tracked quest.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Isolate applyZoneHud so the assertions bind to the zone-entry funnel.
const start = game.indexOf('function applyZoneHud(hudPlan)');
assert.ok(start >= 0, 'applyZoneHud exists');
const end = game.indexOf('function enterZone(id, opts)', start);
assert.ok(end > start, 'applyZoneHud body bounded');
const hud = game.slice(start, end);

// GPS banner hidden outside the world (dungeon/village/road/interior),
// cache cleared so the return to the world rewrites it fresh. The
// waypoint itself is not cleared here.
assert.ok(hud.includes("state.mode !== 'world'"), 'gps banner gated on world mode');
assert.ok(hud.includes("gpsBanner.classList.add('hidden')"), 'gps banner hidden on zone entry');
assert.ok(hud.includes("gpsBannerCache = ''"), 'gps banner cache cleared on hide');
assert.ok(!hud.includes('setWaypoint(null)'), 'waypoint kept across zones');

// Pill refreshed unconditionally on zone entry (not only with a label
// plus a tracked quest): updateQuestPill hides the sub-line outside
// pill modes and restores label/tracked quest inside them.
assert.ok(hud.includes('updateQuestPill(tracked);'), 'pill refreshed on every zone entry');
assert.ok(!hud.includes('if (tracked && QUEST_PILL_MODES.has(state.mode)) updateQuestPill'),
  'old label+tracked-only pill gate gone');
assert.ok(hud.includes('zoneQuestLabel = hudPlan.questLabel'), 'zone label still remembered');

// The sub-line hide itself lives in updateQuestPill's non-pill branch.
const pillStart = game.indexOf('function updateQuestPill(tracked)');
const pill = game.slice(pillStart, game.indexOf('function checkQuestReadyAlerts', pillStart));
assert.ok(pill.includes('!QUEST_PILL_MODES.has(state.mode) || !tracked'),
  'non-pill modes take the hide branch');
assert.ok(pill.includes("hudQuestSub.classList.add('hidden')"), 'sub-line hidden outside pill modes');
// Interior/dungeon/boss/purge stay outside the pill modes (own labels).
for (const mode of ['interior', 'dungeon', 'boss', 'purge']) {
  const setLine = game.match(/const QUEST_PILL_MODES = new Set\(\[[\s\S]*?\]\)/)[0];
  assert.ok(!setLine.includes(`'${mode}'`), `${mode} not a pill mode`);
}
console.log('test-quest-pill-stale: PASS');
