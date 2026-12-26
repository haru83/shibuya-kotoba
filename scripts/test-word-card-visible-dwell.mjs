#!/usr/bin/env node
// Cycle 681: the new-word collect card dwell was a bare setTimeout,
// so a phone call / app switch right after collecting words drained
// the whole queue (1.4s each) unseen. Toast (238), level-up banner
// and defeat chip (239) already freeze dwell while hidden; the word
// card now uses the same registerVisibleDwellTimer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Wiring: dwell registered, pump starts it, no bare timeout hide left.
assert.ok(game.includes('const wordCardDwell = registerVisibleDwellTimer(() => {'),
  'word card dwell registered');
assert.ok(game.includes('wordCardDwell.start(1400);'),
  'pump starts the visible dwell');
const pumpBlock = game.slice(game.indexOf('function pumpWordCard()'),
  game.indexOf('function shouldSuppressWordCard'));
assert.ok(!pumpBlock.includes('setTimeout'),
  'pump no longer hides via bare setTimeout');
assert.ok(game.includes('_wordCardDwell: () => wordCardDwell.snapshot(),'),
  'dwell snapshot exposed');

// Behaviour: extract the dwell timer and drive it with fake clocks.
const toastCore = game.slice(
  game.indexOf('function toastRemainingMs'),
  game.indexOf('function createToastQueue'));
const dwellCore = game.slice(
  game.indexOf('function createVisibleDwellTimer'),
  game.indexOf('const visibleDwellTimers'));
const createVisibleDwellTimer = new Function(
  `${toastCore}; ${dwellCore}; return createVisibleDwellTimer;`)();

let nowMs = 0;
let timers = [];
const hooks = (onExpire, extra = {}) => ({
  onExpire,
  now: () => nowMs,
  setTimer: (fn, ms) => { const t = { fn, ms, cleared: false }; timers.push(t); return t; },
  clearTimer: (t) => { t.cleared = true; },
  ...extra
});

// Card shown, page hidden after 400ms: remaining 1000ms is held,
// the queued next card does not advance while hidden.
let expired = 0;
const dwell = createVisibleDwellTimer(hooks(() => { expired++; }));
dwell.start(1400);
nowMs = 400;
dwell.pause();
assert.equal(dwell.snapshot().pendingDelay, 1000, 'remaining dwell held on hide');
assert.equal(expired, 0, 'card does not expire while hidden');
nowMs = 60000; // long app switch
dwell.resume();
const resumed = timers[timers.length - 1];
assert.equal(resumed.ms, 1000, 'resume keeps the remaining readable beat');
resumed.fn();
assert.equal(expired, 1, 'card advances only after visible dwell elapses');

// Starting while hidden gets the full dwell on return.
timers = [];
const dwell2 = createVisibleDwellTimer(hooks(() => { expired++; }, { startPaused: true }));
dwell2.start(1400);
assert.equal(dwell2.snapshot().pendingDelay, 1400, 'full dwell held while hidden');
assert.equal(timers.length, 0, 'no timer runs while hidden');
dwell2.resume();
assert.equal(timers[timers.length - 1].ms, 1400, 'full dwell on return');

console.log('test-word-card-visible-dwell: PASS');
