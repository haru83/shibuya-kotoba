#!/usr/bin/env node
// Cycle 695: the 3-stamp streak-freeze button sat between pet
// feeding and the offering buttons, and repeated taps drained
// stamps with no inventory cap. It now arms first, confirms
// after the 600ms dwell, and expires in 6s (687-694 parity).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');

for (const token of [
  'let streakFreezeArmAt = 0',
  "'정말 보호권 구매'",
  'performance.now() - streakFreezeArmAt <= 6000',
  'performance.now() - streakFreezeArmAt > 6000',
  'confirmTapAllowed(streakFreezeArmAt, performance.now())',
]) assert.ok(study.includes(token), 'study wiring: ' + token);

// The arm gate runs before the stamp spend and clears before it,
// so one confirmed tap cannot immediately re-fire.
const handler = study.split("querySelector('#btn-buy-freeze')")[1];
assert.ok(handler.indexOf('streakFreezeArmAt = performance.now();') <
  handler.indexOf('Study.buyStreakFreeze()'), 'arm before buy');
assert.ok(handler.indexOf('confirmTapAllowed(streakFreezeArmAt') <
  handler.indexOf('Study.buyStreakFreeze()'), 'dwell before buy');
assert.ok(handler.indexOf('streakFreezeArmAt = 0;') <
  handler.indexOf('Study.buyStreakFreeze()'), 'arm clears before buy');

// The guarded spend really is 3 stamps per freeze.
assert.ok(engine.includes('profile.stamps -= STREAK_FREEZE_COST;'),
  'freeze spends stamps');
assert.ok(/STREAK_FREEZE_COST\s*=\s*3/.test(engine), 'freeze costs 3 stamps');
assert.ok(en.includes('"정말 보호권 구매":'), 'en label');
console.log('test-streak-freeze-confirm: PASS');
