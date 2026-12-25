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
assert.equal(D.QUESTS.length, 20, 'quest count 14 -> 20');

const questSrc = read('game/js/quest-system.js');
assert.ok(questSrc.includes('getTownProgress(q.town)'), 'visited gate');
assert.ok(questSrc.includes('!prog.visited'), 'visited required');
assert.ok(questSrc.includes('function questMobDef'), 'mob name helper');
assert.ok(questSrc.includes('getMonsterDef(mobId)'), 'dungeon mob fallback');
assert.ok(questSrc.includes('questsDone: (prog ? prog.questsDone || 0 : 0) + 1'),
  'town questsDone increment');
console.log('test-village-quests: PASS');
