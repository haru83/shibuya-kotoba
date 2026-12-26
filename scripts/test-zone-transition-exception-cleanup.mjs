#!/usr/bin/env node
// Cycle 644: a throw inside a zone transition used to leave the
// transition lock stuck with the fade/train overlay active forever,
// silently no-opping every later door/train transition until reload.
// The runner must always clear the overlay, release the lock, report
// the error, and fire arrival callbacks only on success.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const start = game.indexOf('/*ZONE-TRANSITION-CORE-START*/');
const end = game.indexOf('/*ZONE-TRANSITION-CORE-END*/', start);
assert.ok(start > 0 && end > start, 'transition core bounded');
const factory = new Function(
  game.slice(start, end) + '\nreturn createZoneTransitionRunner;');
const createZoneTransitionRunner = factory();

function harness(onError) {
  const queue = [];
  const errors = [];
  const runner = createZoneTransitionRunner({
    schedule: (fn, ms) => queue.push({ fn, ms }),
    onError: onError || ((err) => errors.push(String(err && err.message)))
  });
  const flush = () => { while (queue.length) queue.shift().fn(); };
  return { runner, queue, errors, flush };
}
function overlay(events, opts = {}) {
  return {
    show: () => { events.push('show'); if (opts.showThrows) throw new Error('show'); },
    clear: () => { events.push('clear'); if (opts.clearThrows) throw new Error('clear'); }
  };
}

// Door fade: mid-step throw still clears overlay and releases lock,
// and a later transition runs.
{
  const { runner, errors, flush } = harness();
  const events = [];
  assert.equal(runner.runDoorFade(() => { throw new Error('build'); }, overlay(events)), true);
  assert.equal(runner.isTransitioning(), true, 'locked during fade');
  assert.equal(runner.runDoorFade(() => events.push('second'), overlay(events)), false,
    'concurrent transition rejected');
  flush();
  assert.deepEqual(events, ['show', 'clear'], 'overlay cleared after throw');
  assert.deepEqual(errors, ['build']);
  assert.equal(runner.isTransitioning(), false, 'lock released');
  assert.equal(runner.runDoorFade(() => events.push('retry'), overlay(events)), true);
  flush();
  assert.deepEqual(events, ['show', 'clear', 'show', 'retry', 'clear'], 'retry works');
}

// Door fade without overlay: throw is reported, lock released.
{
  const { runner, errors } = harness();
  assert.equal(runner.runDoorFade(() => { throw new Error('bare'); }, null), false);
  assert.deepEqual(errors, ['bare']);
  assert.equal(runner.isTransitioning(), false);
  assert.equal(runner.runDoorFade(() => {}, null), true);
}

// Overlay show throw: clear attempted, lock released, mid never runs.
{
  const { runner, errors } = harness();
  const events = [];
  assert.equal(runner.runDoorFade(() => events.push('mid'),
    overlay(events, { showThrows: true })), false);
  assert.deepEqual(events, ['show', 'clear']);
  assert.deepEqual(errors, ['show']);
  assert.equal(runner.isTransitioning(), false);
}

// Train: success fires arrival after overlay clear; mid throw does not.
{
  const { runner, errors, flush } = harness();
  const events = [];
  runner.runTrain(() => events.push('mid'), () => events.push('arrive'),
    { travel: 540, arrive: 480 }, overlay(events));
  flush();
  assert.deepEqual(events, ['show', 'mid', 'clear', 'arrive']);
  assert.equal(runner.isTransitioning(), false);

  events.length = 0;
  runner.runTrain(() => { throw new Error('enter'); }, () => events.push('arrive'),
    { travel: 540, arrive: 480 }, overlay(events));
  flush();
  assert.deepEqual(events, ['show', 'clear'], 'no arrival reward on failure');
  assert.deepEqual(errors, ['enter']);
  assert.equal(runner.isTransitioning(), false, 'lock released for retry');
}

// Train without overlay + arrival throw: lock already released.
{
  const { runner, errors } = harness();
  assert.equal(runner.runTrain(() => {}, () => { throw new Error('vfx'); },
    { travel: 0, arrive: 0 }, null), true);
  assert.deepEqual(errors, ['vfx']);
  assert.equal(runner.isTransitioning(), false);
}

// A throwing error reporter cannot wedge the lock.
{
  const { runner, flush } = harness(() => { throw new Error('toast'); });
  const events = [];
  runner.runDoorFade(() => { throw new Error('mid'); }, overlay(events));
  flush();
  assert.deepEqual(events, ['show', 'clear']);
  assert.equal(runner.isTransitioning(), false);
}

// Wiring: both public transitions go through the runner and the old
// unguarded lock is gone.
for (const token of [
  'const zoneTransitionRunner = createZoneTransitionRunner({',
  'return zoneTransitionRunner.runDoorFade(midFn, doorFade ? {',
  'if (zoneTransitionRunner.isTransitioning()) return;',
  'return zoneTransitionRunner.runTrain(midFn, onArrive, {',
  "showToast('이동 중 문제가 생겼어요. 다시 시도해 주세요.', 4600);"
]) assert.ok(game.includes(token), 'wired: ' + token);
assert.ok(!game.includes('doorTransitioning'), 'old unguarded lock removed');

console.log('test-zone-transition-exception-cleanup: PASS');
