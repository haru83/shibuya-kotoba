#!/usr/bin/env node
// Cycle 580: the HUD pill follows one tracked quest, but neither
// the board nor the giver NPC card said which one, and an active
// quest talked about at its giver had no next-step button. Guidance
// tapped indoors also read as failure (GPS-blocked toast) even
// though tracking was set.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// Board marks the tracked quest and renames its guide button.
assert.ok(ui.includes('const trackedQuestId = Rpg.getTrackedQuest'), 'board tracked id');
assert.ok(ui.includes("q.id === trackedQuestId ? ' · 추적 중' : ''"), 'board tracked tag');
assert.ok(ui.includes("q.id === trackedQuestId ? '목표 안내' : '추적/이동'"), 'board guide label');

// NPC active card: tracked label + objective guide button + binding.
assert.ok(ui.includes('btn-npc-q-guide'), 'npc guide button');
assert.ok(ui.includes("querySelectorAll('.btn-npc-q-guide')"), 'npc guide binding');
assert.ok(ui.includes("'진행 중 · 추적 중'"), 'npc tracked label');
assert.ok(ui.includes('guideToQuest(b.dataset.qid)'), 'guide routes via guideToQuest');

// Indoor guidance confirms tracking instead of GPS-blocked failure.
assert.ok(ui.includes('추적 중으로 표시했어요. 거리로 나가면 GPS 안내가 시작돼요'), 'indoor tracking toast');
assert.ok(ui.includes("mode580 !== 'world'"), 'indoor guard');

for (const key of ['추적 중', '목표 안내', '진행 중 · 추적 중']) {
  assert.ok(en.includes(`"${key}":`), `en key: ${key}`);
}
console.log('test-quest-tracked-guide PASS');
