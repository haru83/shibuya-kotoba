#!/usr/bin/env node
// Cycle 733: enterZone's own lazy retry was the one retry not
// revalidated. Callers were guarded (628 station triggers, 631 UI
// openers, 645 village shops), but the rpg/module loader stages
// inside enterZone could still take seconds: walking away,
// entering another zone, or dying in that window teleported the
// player into the queued zone (death modal over the new zone,
// death context pointing at the old one, village-shop interior
// stage bypassing the 645 guard). An intent token (mode,
// position, generation) is captured at the first call, threaded
// through both loader stages without recapture, and revalidated
// on retry re-entry and after the door fade.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// --- behavior: zoneIntentDecision ---
const start = game.indexOf('/*ZONE-INTENT-CORE-START*/');
const end = game.indexOf('/*ZONE-INTENT-CORE-END*/');
assert.ok(start > 0 && end > start, 'decision core bounded');
const decide = new Function(
  game.slice(start, end) + '\nreturn zoneIntentDecision;')();
const intent = { seq: 3, mode: 'world', x: 10, z: 20 };
const now = { dead: false, mode: 'world', x: 10, z: 20, seq: 3 };
assert.equal(decide(null, now), 'proceed', 'no intent proceeds');
assert.equal(decide(intent, now), 'proceed', 'still here proceeds');
assert.equal(decide(intent, { ...now, x: 23 }), 'proceed',
  'drift within 14m proceeds');
assert.equal(decide(intent, { ...now, x: 25 }), 'moved',
  'walked away is moved');
assert.equal(decide(intent, { ...now, mode: 'kyoto' }), 'cancel',
  'zone change cancels');
assert.equal(decide(intent, { ...now, mode: 'phone' }), 'cancel',
  'opening phone cancels');
assert.equal(decide(intent, { ...now, dead: true }), 'cancel',
  'death cancels');
assert.equal(decide(intent, { ...now, mode: 'title' }), 'cancel',
  'title cancels');
assert.equal(decide(intent, { ...now, seq: 4 }), 'cancel',
  'newer enterZone supersedes');

// --- wiring ---
assert.ok(game.includes('seq: ++zoneIntentSeq, mode: state.mode'),
  'intent captured at first enterZone call');
assert.ok(game.includes('if (o._zoneIntent && zoneIntentStale(zoneIntent, id)) return false;'),
  'retry re-entry revalidates before queueing next loader stage');
assert.ok(game.includes('_zoneIntent: { ...zoneIntent, delayed: true }'),
  'intent threaded through loader stages without recapture');
assert.ok(game.includes('if (zoneIntent.delayed && zoneIntentStale(zoneIntent, id)) return;'),
  'delayed intent revalidates after door fade');
assert.ok(game.includes('pendingSessionRestore.zone === id'),
  'cancelled restore entry drops queued session position');
// The old unguarded retry must be gone.
assert.ok(!game.includes('lazyGateZone(def, () => enterZone(id, o))'),
  'no unguarded enterZone lazy retry remains');

console.log('test-zone-entry-lazy-intent: PASS');
