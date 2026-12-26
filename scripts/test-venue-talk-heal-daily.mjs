#!/usr/bin/env node
// Cycle 603: venue keigo modal close healed 30% unconditionally on
// every close (open/close loop = free full heal). It now goes
// through the same dailyTalk gate as NPC dialogue (once per day per
// venue, full HP defers, modal failure does not claim).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const seg = game.slice(game.indexOf('getVenueKeigoLesson'), game.indexOf('openAnimeModal(q'));
assert.ok(seg.includes("Study.addNpcAffinity('venue:' + item.venue, 0,"), 'daily gate keyed per venue');
assert.ok(seg.includes('dailyTalk: true, healWanted: state.hp < state.maxHp'), 'full HP defers');
assert.ok(seg.includes('aff.healAvailable'), 'heal only when available');
assert.ok(seg.includes('restore(true)'), 'modal failure does not claim');
assert.ok(!seg.includes('state.maxHp * 0.3'), 'unconditional 30% heal gone');

console.log('test-venue-talk-heal-daily: OK');
