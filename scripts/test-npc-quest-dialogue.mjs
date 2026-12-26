#!/usr/bin/env node
// Cycle 552 (user feedback): quests are accepted/reported by talking
// to the giver NPC in their shop, Animal Crossing style. The Kotoba
// note quest tab only tracks/guides.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const qs = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const data = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
// Read model + export.
assert.ok(qs.includes('function getNpcQuests(shopId)'), 'getNpcQuests');
assert.ok(qs.includes('getNpcQuests,'), 'getNpcQuests exported');
assert.ok(qs.includes("q.giverShopId === shopId"), 'giver filter');
// Every quest has a giver shop (m8 included) so NPC dialogue covers all.
assert.ok(!data.includes('giverShopId: null'), 'no giver-less quest');
assert.ok(data.includes("giverName: '하치코 수호단장 (코토바 도장)', giverShopId: 'shop_dojo'"), 'm8 giver at dojo');
// NPC panel on all shop surfaces + dialogue actions.
for (const token of ['npcQuestHtml', 'bindNpcQuestActions', 'btn-npc-q-accept',
  'btn-npc-q-complete', 'btn-npc-q-story', '부탁 들어주기', '보고하고 보상 받기',
  '의뢰인과의 대화', 'npc-quest-bubble']) {
  assert.ok(ui.includes(token), `npc quest token: ${token}`);
}
assert.ok((ui.match(/npcQuestHtml\(shop\)/g) || []).length >= 4, 'panel on board/store/display');
assert.ok((ui.match(/bindNpcQuestActions\(render\)/g) || []).length >= 3, 'actions bound on surfaces');
// Note tab: no accept/complete, guidance to giver instead.
assert.ok(!ui.includes('btn-q-accept'), 'note accept gone');
assert.ok(!ui.includes('btn-q-complete'), 'note complete gone');
assert.ok(ui.includes('에게 말을 걸면 부탁을 받을 수 있어요'), 'note guidance');
assert.ok(ui.includes('에게 가서 보고하세요'), 'note report guidance');
// Story scenes play from NPC dialogue.
assert.ok(ui.includes('playEndingScene(q, res.storyTone'), 'ending from NPC report');
for (const token of ['.npc-quest-card {', '.npc-quest-bubble {', 'body.theme-night .npc-quest-card']) {
  assert.ok(css.includes(token), `css token: ${token}`);
}
console.log('test-npc-quest-dialogue: PASS');
