#!/usr/bin/env node
// Cycle 655: village-dungeon monsters (48 species outside the base
// 22-monster dex) land in state.mobDex via recordKill, and both the
// 생태 조사 achievement metric and the completion guide counted
// every key -- village kills alone unlocked the gold tier/title
// and showed 22/22 while the dex tab showed the real count.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ach = readFileSync(join(root, 'game/js/achievements.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const rpgData = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');

// Behaviour: extract the pure counter.
const start = ach.indexOf('/*MOBDEX-COUNT-CORE-START*/');
const end = ach.indexOf('/*MOBDEX-COUNT-CORE-END*/', start);
assert.ok(start >= 0 && end > start, 'mobDexFoundCount core present');
const mobDexFoundCount = new Function(
  `${ach.slice(start, end)}\nreturn mobDexFoundCount;`)();

// Real roster: 22 dex species from rpg-data MONSTERS keys.
const monstersStart = rpgData.indexOf('const MONSTERS = {');
const monstersBlock = rpgData.slice(monstersStart,
  rpgData.indexOf('\n  };', monstersStart));
const dexIds = [...new Set(
  [...monstersBlock.matchAll(/^\s{4}([a-z0-9_]+): \{/gm)].map((m) => m[1]))];
assert.equal(dexIds.length, 22, `dex roster parsed (${dexIds.length})`);
const monsters = Object.fromEntries(dexIds.map((id) => [id, {}]));

// Village-only kills: 22 village species, zero dex species.
const village = ['kitsune_ko', 'tako_ko', 'sango_slime', 'yuki_daruma',
  'kappa_ko', 'mori_kodama'];
for (const id of village) {
  assert.ok(!monsters[id], `${id} is not a dex species`);
}
const villageOnly = Object.fromEntries(
  Array.from({ length: 22 }, (_, i) => [`village_mob_${i}`, { kills: 1 }]));
village.forEach((id) => { villageOnly[id] = { kills: 3 }; });
assert.equal(mobDexFoundCount(villageOnly, monsters), 0,
  'village-only kills count 0 toward the dex');

// Mixed: only dex species count.
const mixed = { ...villageOnly };
dexIds.slice(0, 5).forEach((id) => { mixed[id] = { kills: 1 }; });
assert.equal(mobDexFoundCount(mixed, monsters), 5, 'mixed counts dex only');
const full = { ...villageOnly };
dexIds.forEach((id) => { full[id] = { kills: 1 }; });
assert.equal(mobDexFoundCount(full, monsters), dexIds.length,
  'full dex counts every species');

// Fallbacks: no roster yet -> raw count; garbage -> 0.
assert.equal(mobDexFoundCount(mixed, null), Object.keys(mixed).length,
  'no roster falls back to raw count');
assert.equal(mobDexFoundCount(mixed, {}), Object.keys(mixed).length,
  'empty roster falls back to raw count');
assert.equal(mobDexFoundCount(null, monsters), 0, 'null entries');
assert.equal(mobDexFoundCount([], monsters), 0, 'array entries');
assert.equal(mobDexFoundCount(undefined, undefined), 0, 'both missing');

// Wiring: achievement metric and completion guide both filter.
assert.ok(ach.includes(
  'mobdex: mobDexFoundCount(s.mobDex, rpgData && rpgData.MONSTERS),'),
  'achievement metric filtered');
assert.ok(!ach.includes('mobdex: countKeys(s.mobDex),'),
  'raw achievement count gone');
assert.ok(ui.includes('window.KotobaRpg.getMobDex().found'),
  'completion guide uses live dex count');
assert.ok(ui.includes('mobdex: mobdexFound,'), 'completion guide filtered');
assert.ok(!ui.includes(
  'mobdex: rpg.mobDex ? Object.keys(rpg.mobDex).length : 0,'),
  'raw completion count gone');

console.log('test-mobdex-village-count: PASS');
