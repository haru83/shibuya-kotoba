#!/usr/bin/env node
// Cycle 525: one repeatable side quest per village (previously all
// 14 quests were Shibuya-centric). Village quests appear after the
// town is visited (walking entry counts), target each village
// dungeon's signature mob, and feed town questsDone on completion.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(read('game/js/rpg-data.js'), sandbox);
const D = sandbox.window.KotobaRpgData;
assert.ok(D && Array.isArray(D.QUESTS), 'rpg data loads');

const expected = {
  harajuku: ['v_harajuku_kodama', 'mori_kodama', 'hj_crepe'],
  asakusa: ['v_asakusa_kappa', 'kappa_ko', 'as_ningyoyaki'],
  kyoto: ['v_kyoto_kitsune', 'kitsune_ko', 'ky_wagashi'],
  osaka: ['v_osaka_tako', 'tako_ko', 'os_takoyaki_shop'],
  okinawa: ['v_okinawa_sango', 'sango_slime', 'ok_soba_shop'],
  sapporo: ['v_sapporo_yukidaruma', 'yuki_daruma', 'sp_miso_ramen_shop']
};
const dungeonSrc = read('game/js/dungeon-system.js');
const en = read('game/js/locales/en.js');
for (const [town, [qid, mobId, shopId]] of Object.entries(expected)) {
  const q = D.QUESTS.find((x) => x.id === qid);
  assert.ok(q, qid + ' exists');
  assert.equal(q.town, town, qid + ' town');
  assert.equal(q.chain, 'side', qid + ' side');
  assert.equal(q.repeatable, true, qid + ' repeatable');
  assert.equal(q.giverShopId, shopId, qid + ' giver shop');
  assert.deepEqual(
    JSON.parse(JSON.stringify(q.objectives)),
    [{ kind: 'kill', mobId, count: 3 }],
    qid + ' objective'
  );
  assert.ok(dungeonSrc.includes(`id: '${mobId}'`), mobId + ' defined in dungeon-system');
  assert.ok(D.SHOP_SERVICES[shopId], shopId + ' shop service exists');
  for (const key of [q.title, q.giverName, q.descKo, q.hintKo]) {
    assert.ok(en.includes(JSON.stringify(key)), 'en entry: ' + key);
  }
  for (const itemId of Object.keys(q.rewards.items || {})) {
    assert.ok(D.ITEMS[itemId], qid + ' reward item ' + itemId);
  }
}
assert.equal(D.QUESTS.length, 26, 'quest count 20 -> 26 (cycle 526 second village quests)');
// Cycle 526: second quest per village, varied types.
const second = {
  harajuku: ['v_harajuku_ichigo', 'gather'],
  asakusa: ['v_asakusa_souvenir', 'find_npc'],
  kyoto: ['v_kyoto_latte', 'deliver'],
  osaka: ['v_osaka_ginsuna', 'gather'],
  okinawa: ['v_okinawa_kaiwa', 'decode'],
  sapporo: ['v_sapporo_koori', 'gather']
};
for (const [town, [qid, type]] of Object.entries(second)) {
  const q = D.QUESTS.find((x) => x.id === qid);
  assert.ok(q, qid + ' exists');
  assert.equal(q.town, town, qid + ' town');
  assert.equal(q.type, type, qid + ' type');
  assert.equal(q.chain, 'side', qid + ' side');
  assert.equal(q.repeatable, true, qid + ' repeatable');
  assert.ok(D.SHOP_SERVICES[q.giverShopId], qid + ' giver shop exists');
  if (q.targetShopId) assert.ok(D.SHOP_SERVICES[q.targetShopId], qid + ' target shop exists');
  for (const obj of q.objectives) {
    if (obj.itemId) assert.ok(D.ITEMS[obj.itemId], qid + ' objective item ' + obj.itemId);
  }
  for (const key of [q.title, q.descKo, q.hintKo]) {
    assert.ok(en.includes(JSON.stringify(key)), 'en entry: ' + key);
  }
  for (const itemId of Object.keys(q.rewards.items || {})) {
    assert.ok(D.ITEMS[itemId], qid + ' reward item ' + itemId);
  }
}
assert.ok(read('game/js/quest-system.js').includes('실전 회화 완료 ${obj.cur}/${obj.req}'), 'generic lesson label');

const questSrc = read('game/js/quest-system.js');
assert.ok(questSrc.includes('getTownProgress(q.town)'), 'visited gate');
assert.ok(questSrc.includes('!prog.visited'), 'visited required');
assert.ok(questSrc.includes('function questMobDef'), 'mob name helper');
assert.ok(questSrc.includes('getMonsterDef(mobId)'), 'dungeon mob fallback');
assert.ok(questSrc.includes('questsDone: (prog ? prog.questsDone || 0 : 0) + 1'),
  'town questsDone increment');
// Cycle 541 (user feedback): repeatable quests are exactly the 12
// village side quests. Main + Shibuya side quests are one-time, so
// getAvailableQuests/acceptQuest hide/refuse them after completion
// (e.g. s1_pharmacy_deliver no longer reappears on the board).
const repeatable = D.QUESTS.filter((q) => q.repeatable);
assert.equal(repeatable.length, 12, 'only village quests repeatable');
assert.ok(repeatable.every((q) => q.town), 'repeatable quests all village (town set)');
for (const qid of ['s1_pharmacy_deliver', 's2_sakura_gather', 's3_bat_hunt',
  's4_decode_keigo', 's5_find_fashion', 's6_deep_golem_hunt']) {
  const q = D.QUESTS.find((x) => x.id === qid);
  assert.ok(q && !q.repeatable, qid + ' one-time');
}
assert.ok(D.QUESTS.filter((q) => q.chain === 'main').every((q) => !q.repeatable),
  'main quests one-time');
assert.ok(questSrc.includes('if (!q.repeatable && state.completedQuests.includes(q.id)) return false;'),
  'available list hides completed one-time quests');
assert.ok(questSrc.includes("if (!def.repeatable && state.completedQuests.includes(qid)) return { ok: false, msg: '이미 완료한 퀘스트입니다.' };"),
  'accept refuses completed one-time quests');
console.log('test-village-quests: PASS');
