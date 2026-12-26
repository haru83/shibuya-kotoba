#!/usr/bin/env node
// Cycle 722: elevator floor/surface buttons, the once-a-day
// omikuji draw, and the ema hang button had no ghost-click guard.
// The context button opens these dialogs on pointerdown, so the
// opening tap's click could travel to an unchosen (boss) floor,
// spend the daily draw, or post a restored ema draft (717) to the
// shared board before the player chose anything.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');

// Elevator: timestamp per open, guard wired on floor + surface.
assert.ok(game.includes('const elevatorRenderedAt = performance.now();'),
  'elevator timestamp captured per open');
assert.ok(game.includes('const bindElevatorGhostGuard = (btn) => {'),
  'elevator guard definition');
assert.equal(game.split('bindElevatorGhostGuard(').length - 1, 2,
  'elevator floor/surface wirings');
assert.equal(game.split('if (!ghostGuard(e)) return; // cycle 722').length - 1, 2,
  'cycle 722 elevator guard checks');
const floorAt = game.indexOf("querySelectorAll('.elevator-floor-btn')");
assert.ok(floorAt >= 0, 'elevator floor buttons');
assert.ok(game.slice(floorAt, floorAt + 320)
  .includes('const ghostGuard = bindElevatorGhostGuard(btn);'),
  'floor button guard wiring');
const surfAt = game.indexOf("querySelector('.elevator-surface-btn')");
assert.ok(surfAt >= 0, 'elevator surface button');
assert.ok(game.slice(surfAt, surfAt + 320)
  .includes('const ghostGuard = bindElevatorGhostGuard(surf);'),
  'surface button guard wiring');
// The guard reuses the 677 choice core (450ms + own pointerdown).
assert.ok(game.includes(
  'armed = choiceClickAllowed(elevatorRenderedAt, performance.now(), 1, true);'),
  'elevator arm uses choiceClickAllowed');

// Shrine: shared helper, ema hang + omikuji draw wirings.
assert.ok(harajuku.includes('function bindShrineGhostGuard(btn, openedAtMs)'),
  'shrine guard helper');
assert.ok(harajuku.includes('performance.now() - openedAtMs >= 450'),
  'shrine guard 450ms window');
assert.ok(harajuku.includes('const emaOpenedAt = performance.now(); // cycle 722'),
  'ema open timestamp');
assert.ok(harajuku.includes('bindShrineGhostGuard(hangBtn, emaOpenedAt)'),
  'ema hang guard wiring');
assert.ok(harajuku.includes('if (!hangGhostGuard(e)) return; // cycle 722'),
  'ema hang guard check');
assert.ok(harajuku.includes('const omikujiRenderedAt = performance.now(); // cycle 722'),
  'omikuji render timestamp');
assert.ok(harajuku.includes('bindShrineGhostGuard(drawBtn, omikujiRenderedAt)'),
  'omikuji draw guard wiring');
assert.ok(harajuku.includes('if (!drawGhostGuard(e)) return; // cycle 722'),
  'omikuji draw guard check');

console.log('test-elevator-shrine-ghost-click: PASS');
