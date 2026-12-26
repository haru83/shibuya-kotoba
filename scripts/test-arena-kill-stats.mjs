#!/usr/bin/env node
// Cycle 650: arena/world kills never reached stats.totalKills, so
// the 모지바케 토벌 achievement ignored every arena bout. The arena
// mojibake (e1-e4) are not dex monsters and HUNT progress already
// comes from awardReward questType, so recordKill would double-
// count HUNT and pollute mobDex; a stats-only recorder is used.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Behaviour: extract recordWorldKill and run it against a stub state.
const fn = quest.match(/function recordWorldKill\(\) \{([\s\S]*?)\n  \}/);
assert.ok(fn, 'recordWorldKill present');
let saves = 0;
const state = { stats: { totalKills: 41 } };
const save = () => { saves += 1; };
const recordWorldKill = new Function('state', 'save',
  `return function recordWorldKill() {${fn[1]}};`)(state, save);
assert.equal(recordWorldKill(), 42, 'increments totalKills');
assert.equal(recordWorldKill(), 43, 'accumulates');
assert.equal(saves, 2, 'persists each kill');
assert.ok(!fn[1].includes('recordCombatProgress'),
  'no HUNT double-count (awardReward questType owns it)');
assert.ok(!fn[1].includes('mobDex'), 'no dex pollution from e1-e4');
assert.ok(!fn[1].includes('registerWord'), 'no word registration');

// Wiring: exported, called once in the world-kill funnel after the
// onboarding early-return, with a lazy-load fallback.
assert.ok(quest.includes('    recordWorldKill,\n'), 'exported');
assert.equal((game.match(/recordWorldKill\(\)/g) || []).length, 2,
  'direct call + lazy fallback call');
const funnel = game.slice(game.indexOf('function handleWorldEnemyDefeated'));
assert.ok(funnel.indexOf("advanceOnboarding('kill')") <
  funnel.indexOf('recordWorldKill()'),
  'onboarding kill excluded from stats');
assert.ok(!funnel.slice(0, funnel.indexOf('const full ='))
  .includes('Rpg.recordKill'),
  'funnel does not use full recordKill');

console.log('test-arena-kill-stats: PASS');
