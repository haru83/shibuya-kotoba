#!/usr/bin/env node
// Cycle 676: heal floating text/VFX report the clamped amount
// actually restored (ramen 999 / rest 9999 used to display
// HP +9999; SP-only heals displayed HP +0), and a full-gauge
// road rest no longer claims recovery.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const roads = readFileSync(join(root, 'game/js/roads-system.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const core = game.slice(
  game.indexOf('/*ACTUAL-HEAL-CORE-START*/'),
  game.indexOf('/*ACTUAL-HEAL-CORE-END*/'));
const actualHealAmounts = new Function(`${core}; return actualHealAmounts;`)();

// Full heal requests clamp to the missing gauge only.
assert.deepEqual(actualHealAmounts(70, 100, 40, 80, 9999, 9999), { hp: 30, sp: 40 });
// Full gauges restore nothing.
assert.deepEqual(actualHealAmounts(100, 100, 80, 80, 999, 999), { hp: 0, sp: 0 });
// SP-only heal reports no HP.
assert.deepEqual(actualHealAmounts(50, 100, 10, 80, 0, 80), { hp: 0, sp: 70 });
// Ordinary partial heal is unchanged; junk amounts are safe.
assert.deepEqual(actualHealAmounts(50, 100, 10, 80, 45, 60), { hp: 45, sp: 60 });
assert.deepEqual(actualHealAmounts(50, 100, 10, 80, -5, NaN), { hp: 0, sp: 0 });

// healPlayer displays actual amounts and returns them.
const heal = game.slice(game.indexOf('function healPlayer(hpAmt, spAmt)'));
const healBody = heal.slice(0, heal.indexOf('\n  }\n'));
assert.ok(healBody.includes('actualHealAmounts(state.hp, state.maxHp'),
  'healPlayer clamps via actualHealAmounts');
assert.ok(healBody.includes('if (actual.hp >= 20) spawnCelebrationVfx'),
  'celebration VFX gated on actual HP restored');
assert.ok(!healBody.includes('HP +${hpAmt'),
  'requested amount no longer displayed');
assert.ok(healBody.includes('return actual;'), 'actual amounts returned');
assert.ok(game.includes('_actualHealAmounts: actualHealAmounts'),
  'pure helper exported for tests');

// Road rest branches its toast on the actual restored amount.
assert.ok(roads.includes('healed.hp > 0 || healed.sp > 0'),
  'rest toast branches on actual heal');
assert.ok(roads.includes('HP와 SP가 이미 가득해요'),
  'full-gauge rest says already full');
assert.ok(en.includes('${rest.label}에서 쉬었지만 HP와 SP가 이미 가득해요.'),
  'en translation for full-gauge rest');
console.log('test-actual-heal-amounts: PASS');
