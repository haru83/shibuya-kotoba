#!/usr/bin/env node
// Cycle 665: conversation (decode) quests count lesson
// completions. A lesson finished after a revealed-answer retry
// paid its own reward decayed (cycles 656/664), but the quest
// itself still paid full (s4 / repeatable Okinawa). The wrong
// count of each counted lesson is recorded on the active quest
// and a full-tier completion after any wrong answer downgrades
// to the decayed tier, like delivery (cycle 663).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// Behaviour: run the real helpers with stubbed state/save.
const start = quest.indexOf('function lessonQuestQuizFailCount(qid) {');
assert.ok(start >= 0, 'lessonQuestQuizFailCount present');
const end = quest.indexOf('\n  // --- INVENTORY ---', start);
assert.ok(end > start, 'helper slice bounded');
const src = quest.slice(start, end);
const state = { activeQuests: { s4: { lessons: 2, lessonQuizFails: 3 } } };
const api = new Function('state', 'farmMultForVisits',
  `${src}\nreturn { lessonQuestQuizFailCount, lessonQuizRewardDecision };`)(
  state, (visits) => (visits <= 1 ? 1 : 0.4));

const full = { firstToday: true, tier: 'full', mult: 1, stamps: true, items: true };
const decay = { firstToday: false, tier: 'decay', mult: 0.4, stamps: false, items: false };
const none = { firstToday: false, tier: 'none', mult: 0, stamps: false, items: false };

assert.equal(api.lessonQuestQuizFailCount('s4'), 3, 'recorded wrongs read back');
assert.equal(api.lessonQuestQuizFailCount('missing'), 0, 'unknown quest count 0');
assert.equal(api.lessonQuizRewardDecision(full, 0), full, 'clean lessons: full unchanged');
const downgraded = api.lessonQuizRewardDecision(full, 3);
assert.equal(downgraded.tier, 'decay', 'retry lessons: decayed tier');
assert.equal(downgraded.mult, 0.4, 'retry lessons: x0.4');
assert.equal(downgraded.stamps, false, 'retry lessons: no stamps');
assert.equal(downgraded.items, false, 'retry lessons: no items');
assert.equal(downgraded.lessonRetry, true, 'retry flagged for copy');
assert.equal(api.lessonQuizRewardDecision(decay, 3), decay, 'already decayed: unchanged');
assert.equal(api.lessonQuizRewardDecision(none, 3), none, 'exhausted: unchanged');
assert.equal(api.lessonQuizRewardDecision(null, 3), null, 'null decision passes through');

// Persistence: sanitize + accept init carry the counter so a
// reload cannot reset it; a fresh accept starts clean.
for (const token of [
  'lessonQuizFails: cleanStateCount(q.lessonQuizFails, 100000)',
  'lessonQuizFails: 0, delivered: false, deliveryQuizFails: 0, startedAt: Date.now()',
  'const lessonFails = lessonQuestQuizFailCount(qid); // cycle 665',
  'lessonQuizRewardDecision(deliveryQuizRewardDecision(claimSideQuestReward(def), deliveryFails), lessonFails)',
  'function recordLessonCompleted(lessonKey, town, opts) {',
  'qState.lessonQuizFails = (Number(qState.lessonQuizFails) || 0) + wrong;',
  'lessonQuestQuizFailCount,',
  'lessonQuizRewardDecision,',
]) {
  assert.ok(quest.includes(token), `quest wiring: ${token}`);
}
// Fails are captured before the active quest is deleted, and the
// wrong count is only recorded for a lesson that actually counts
// (after the lessonKeys dedupe continue).
assert.ok(quest.indexOf('const lessonFails = lessonQuestQuizFailCount(qid);')
  < quest.indexOf('delete state.activeQuests[qid];', quest.indexOf('function completeQuest')),
  'fails captured before delete');
assert.ok(quest.indexOf('qState.lessonKeys.includes(lessonKey)) continue;')
  < quest.indexOf('qState.lessonQuizFails = (Number(qState.lessonQuizFails) || 0) + wrong;'),
  'dedupe-skip lessons do not taint');

// Wiring: both lesson surfaces pass their (persisted-seeded)
// wrong count, and the completion copy names the decay.
for (const token of [
  '{ wrongCount: quizWrongCount }); // cycle 665',
  '{ wrongCount: animeWrongCount }); // cycle 665',
]) {
  assert.ok(ui.includes(token), `ui wiring: ${token}`);
}
assert.ok(quest.includes('회화 퀴즈 재도전 감쇠(스탬프·아이템 없음)'),
  'completion copy present');
assert.ok(en.includes('Conversation-quiz retry decay (no Stamps or items)'),
  'en completion copy present');

console.log('test-lesson-quest-retry-decay: PASS');
