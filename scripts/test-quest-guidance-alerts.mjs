#!/usr/bin/env node
// Cycle 553 (play audit): NPC-quest follow-through -- village quest
// guidance must not plant a Shibuya GPS pin / force-return, the board
// is never a turn-in, ready-to-report announces + badges, repeatable
// conversation quests count repeat completions (deduped by lesson),
// and quest objective items are protected from auto-consumption.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const ui = read('game/js/study-ui.js');
const game = read('game/js/game.js');
const qs = read('game/js/quest-system.js');
const engine = read('game/js/study-engine.js');
const data = read('game/js/rpg-data.js');
// Village guidance names the town instead of wrong-zone GPS.
assert.ok(ui.includes('if (q.town) {'), 'village guidance branch');
assert.ok(ui.includes('에게 가서 보고하세요'), 'village report guidance');
// Waypoint: village resolves locally, board never a turn-in.
assert.ok(game.includes('if (tracked.town) return null;'), 'village waypoint null');
assert.ok(!game.includes('퀘스트 게시판에 보고'), 'board turn-in gone');
// Ready alert + tag first + badge.
assert.ok(game.includes('function checkQuestReadyAlerts()'), 'ready alert');
assert.ok(game.includes('updateBuffHud(); checkQuestReadyAlerts();'), 'ready alert ticked');
assert.ok(game.includes('[보고 가능!] ${tracked.title}'), 'ready tag first');
assert.ok(engine.includes('readyQuests'), 'badge counts ready quests');
// Conversation quest counting.
assert.ok(qs.includes('function recordLessonCompleted(lessonKey, town, opts)'), 'lesson key');
assert.ok(qs.includes('lessonKeys'), 'lesson dedupe');
assert.ok(!ui.includes('firstCompletion && window.KotobaRpg) window.KotobaRpg.recordLessonCompleted'),
  'repeat completions count');
// Quest item protection.
assert.ok(qs.includes('function questProtectedItemIds()'), 'protected items');
assert.ok(qs.includes('if (prot.has(it.id)) continue;'), 'pet snack protection');
// Stale guidance gone.
for (const stale of ['스마트폰 빠른 이동으로 던전', '모험 길드에서 보상을 받으세요',
  '상단 퀘스트 바를 탭해 보상 수령', '마크시티 카페에서 시부야역 역무원에게 배달']) {
  assert.ok(!game.includes(stale) && !data.includes(stale), `stale gone: ${stale}`);
}
console.log('test-quest-guidance-alerts: PASS');
