#!/usr/bin/env node
// Cycle 576: m1 (and NG+ restart) must not auto-accept; giver names
// must match the shop representative NPC the player actually meets.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const qs = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const data = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
// New player: no active quest, nothing tracked.
assert.ok(qs.includes('activeQuests: {},'), 'default no active quests');
assert.ok(qs.includes('trackedQuestId: null,'), 'default nothing tracked');
assert.ok(!qs.includes("trackedQuestId: 'm1_yoyogi_herbs'"), 'm1 not pre-tracked');
// NG+: no re-accept of first main.
assert.ok(!qs.includes('state.activeQuests[first.id]'), 'NG+ no auto-accept');
assert.ok(qs.includes('라멘집 대장에게 말을 걸어 첫 부탁을 받아보세요'), 'NG+ guidance');
// Giver names == SHOP_REPS names (m8 story title excepted).
for (const bad of ["giverName: '라멘집 대장 (大将)'", "giverName: '도장 사범 (師範)'",
  "giverName: '시부야역 역무원 (駅員)'", "giverName: '시부야 약국',",
  "speaker: '도장 사범'"]) {
  assert.ok(!data.includes(bad), `stale giver name: ${bad}`);
}
for (const good of ["giverName: '라멘집 대장', giverShopId: 'shop_ramen'",
  "giverName: '코토바 도장 사범', giverShopId: 'shop_dojo'",
  "giverName: '시부야역 역무원', giverShopId: 'shop_station'",
  "giverName: '시부야 약국 약사', giverShopId: 'shop_pharmacy'"]) {
  assert.ok(data.includes(good), `giver name: ${good}`);
}
console.log('test-quest-giver-names: PASS');
