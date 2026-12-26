#!/usr/bin/env node
// Cycle 582: village hunt/gather quests (10 of 12) had no pill
// destination -- cycle 581 only resolved shop doors. Each village
// now exposes getDungeonEntrance() (Asakusa's SUMIDA const was not
// exported at all), Harajuku exposes its forest exit, Shibuya
// dungeon quests keep guidance inside the outskirts, decode quests
// get a text guide, wrong-town pills name the town once, and
// Sapporo mobs drop the ice shards its gather quest needs (the old
// source, yuki_onna floors 11-20, never spawns in Sapporo 1-10F).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const game = read('game/js/game.js');
const en = read('game/js/locales/en.js');
const rpg = read('game/js/rpg-data.js');
const dungeon = read('game/js/dungeon-system.js');
const outskirts = read('game/js/outskirts-system.js');

const entrances = {
  harajuku: ['MEIJI_DUNGEON_ENTRANCE', -12, -22],
  asakusa: ['SUMIDA_DUNGEON_ENTRANCE', '24.5', '6.0'],
  kyoto: ['FUSHIMI_DUNGEON_ENTRANCE', '0', '-55.0'],
  osaka: ['DOTONBORI_DUNGEON_ENTRANCE', 8.4, -18.8],
  okinawa: ['CORAL_DUNGEON_ENTRANCE', 11.2, -31.8],
  sapporo: ['ICE_DUNGEON_ENTRANCE', 12.2, -26.8],
};
for (const [town, [name, x, z]] of Object.entries(entrances)) {
  const src = read(`game/js/${town}-system.js`);
  assert.ok(src.includes(`const ${name} = { x: ${x}, z: ${z} }`), `${town} entrance const`);
  assert.ok(src.includes('function getDungeonEntrance()'), `${town} getDungeonEntrance`);
  assert.ok(src.includes(`return { x: ${name}.x, z: ${name}.z };`), `${town} entrance coords`);
  assert.ok(src.includes('    getDungeonEntrance,'), `${town} exports getDungeonEntrance`);
}
const harajuku = read('game/js/harajuku-system.js');
assert.ok(harajuku.includes('function getOutskirtsExit()'), 'harajuku forest exit');
assert.ok(harajuku.includes('    getOutskirtsExit,'), 'harajuku exports forest exit');
assert.ok(harajuku.includes('const OUTSKIRTS_EXIT = { x: 0, z: 40 };'), 'harajuku exit coords');

// Village quest coverage: every town quest resolves a destination
// or guide in its own town (ready -> giver door for all 12).
const villageQuests = [...rpg.matchAll(/id: '(v_[a-z_]+)', chain: 'side', repeatable: true, type: '(\w+)', town: '(\w+)'([\s\S]*?)\n    \}/g)]
  .map((m) => ({ id: m[1], type: m[2], town: m[3], body: m[4] }));
assert.equal(villageQuests.length, 12, '12 village quests');
const kinds = { shop: 0, dungeon: 0, outskirts: 0, decode: 0 };
for (const q of villageQuests) {
  assert.ok(q.body.includes('giverShopId:'), `${q.id} giver door when ready`);
  if (/targetShopId:/.test(q.body)) kinds.shop += 1;
  else if (q.body.includes("targetZone: 'dungeon'")) kinds.dungeon += 1;
  else if (q.body.includes("targetZone: 'outskirts'")) kinds.outskirts += 1;
  else if (q.type === 'decode') kinds.decode += 1;
  else assert.fail(`${q.id} has no pill destination kind`);
}
assert.deepEqual(kinds, { shop: 2, dungeon: 8, outskirts: 1, decode: 1 });

// Pill resolution branches in game.js.
assert.ok(game.includes('sys.getDungeonEntrance()'), 'dungeon entrance resolve');
assert.ok(game.includes("name: '던전 입구'"), 'dungeon entrance label');
assert.ok(game.includes('sys.getOutskirtsExit()'), 'forest exit resolve');
assert.ok(game.includes("guideText = '마을 NPC와 대화'"), 'kaiwa decode guide');
assert.ok(game.includes("guideText = '시부야 상점 NPC와 대화'"), 's4 decode guide');
assert.ok(game.includes('`${townKo}에서 진행`'), 'wrong town names destination town');
assert.ok(game.includes('`${townKo} ${tracked.giverName'), 'wrong town report names town');
// Duplicate report line: the old unconditional push is gone and the
// ready line is shifted out whenever a dest/guide replaces it.
assert.ok(!game.includes("} else if (tracked.ready) {\n        parts.push"), 'no duplicate report push');
assert.ok(game.includes('(dest || guideText) && tracked.ready'), 'ready line dedupe with guide');

// Outskirts guidance for Shibuya quests.
assert.ok(outskirts.includes('const DUNGEON_ENTRANCE = { x: 0, z: -50 };'), 'outskirts dungeon coords');
assert.ok(outskirts.includes('const SHIBUYA_GATE = { x: 0, z: 53 };'), 'outskirts return gate coords');
assert.ok(outskirts.includes('    SHIBUYA_GATE,'), 'outskirts exports return gate');
assert.ok(game.includes("state.mode === 'outskirts'"), 'outskirts pill branch');
assert.ok(game.includes('out.DUNGEON_ENTRANCE'), 'outskirts -> dungeon entrance');
assert.ok(game.includes('out.SHIBUYA_GATE'), 'outskirts -> return gate when ready');
assert.ok(game.includes('out.HARAJUKU_GATE'), 'ichigo ready -> harajuku gate');

// Sapporo ice shards: extra drop on its own early-floor mobs,
// rolled on all three dungeon kill paths.
for (const mob of ['yuki_daruma', 'hyoga_golem']) {
  const block = dungeon.match(new RegExp(`${mob}: \\{[\\s\\S]*?\\n    \\}`));
  assert.ok(block, `${mob} def`);
  assert.ok(block[0].includes("extraDropId: 'koori_kakera'"), `${mob} drops ice shards`);
}
assert.ok(dungeon.includes('function rollExtraDrop(def, stats, mob)'), 'extra drop roller');
assert.equal((dungeon.match(/rollExtraDrop\(/g) || []).length, 4, 'roller + 3 kill paths');
assert.ok(rpg.includes("id: 'v_sapporo_koori'"), 'koori quest exists');

for (const key of ['시부야 복귀 게이트', '마을 NPC와 대화', '시부야 상점 NPC와 대화',
  '요요기 숲길에서 채집', '시부야에서 진행']) {
  assert.ok(en.includes(`"${key}":`), `en key ${key}`);
}
console.log('test-quest-pill-dungeon-guide PASS');
