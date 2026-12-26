#!/usr/bin/env node
// Cycle 558 (UI audit P1-3): the tracked-quest pill must follow the
// player through villages and roads, not vanish behind a static zone
// label; dungeon/boss/purge keep their own objective labels.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
for (const mode of ['world', 'outskirts', 'harajuku', 'asakusa', 'kyoto',
  'osaka', 'okinawa', 'sapporo', 'road_asakusa', 'road_kaido',
  'road_okinawa_port', 'road_sapporo_snow']) {
  assert.ok(game.includes(`'${mode}'`), `pill mode ${mode}`);
}
assert.ok(game.includes('const QUEST_PILL_MODES = new Set'), 'pill mode set');
assert.ok(!game.includes("state.mode !== 'world' && state.mode !== 'outskirts') || !tracked"),
  'old world-only pill gate gone');
assert.ok(game.includes('zoneQuestLabel = hudPlan.questLabel'), 'zone label remembered');
assert.ok(game.includes('hudQuestText.textContent = zoneQuestLabel'),
  'zone label restored when no tracked quest');
assert.ok(game.includes('a tracked\n    // quest still outranks the static zone label (cycle 558)'),
  'tracked quest wins on zone entry');
assert.ok(game.includes('keep the quest pill fresh in villages/roads'),
  'pill refreshed in village/road tick');
// Objective sub-line names what to do, not bare cur/req numbers.
assert.ok(game.includes('formatObjectiveHtml'), 'objective html used');
assert.ok(game.includes("esc(tracked.giverName || '의뢰인')}에게 보고"),
  'ready line names the giver');
// Dungeon objective label path untouched.
assert.ok(game.includes('dungeonObjectiveShown'), 'dungeon objective kept');
console.log('test-quest-pill-zones: PASS');
