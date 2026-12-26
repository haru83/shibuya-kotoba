#!/usr/bin/env node
// Cycle 663: delivery quizzes reveal the answer on a miss and
// could be retried by leaving/re-entering the shop until the
// known answer landed -- then completeQuest paid the full
// quest reward (main delivery included). Failed attempts are
// recorded on the active quest and a full-tier completion
// after any failure downgrades to the decayed tier.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// Behaviour: run the real helpers with stubbed state/save.
const start = quest.indexOf('function noteDeliveryQuizFail(qid) {');
assert.ok(start >= 0, 'noteDeliveryQuizFail present');
const end = quest.indexOf('\n  // --- INVENTORY ---', start);
assert.ok(end > start, 'helper slice bounded');
const src = quest.slice(start, end);
const state = { activeQuests: { m3: { delivered: false, deliveryQuizFails: 0 } } };
let saves = 0;
const api = new Function('state', 'save', 'farmMultForVisits',
  `${src}\nreturn { noteDeliveryQuizFail, deliveryQuizFailCount, deliveryQuizRewardDecision };`)(
  state, () => { saves++; }, (visits) => (visits <= 1 ? 1 : 0.4));

const full = { firstToday: true, tier: 'full', mult: 1, stamps: true, items: true };
const decay = { firstToday: false, tier: 'decay', mult: 0.4, stamps: false, items: false };
const none = { firstToday: false, tier: 'none', mult: 0, stamps: false, items: false };

assert.equal(api.deliveryQuizFailCount('m3'), 0, 'no fails yet');
assert.equal(api.deliveryQuizRewardDecision(full, 0), full, 'first try: full unchanged');
assert.equal(api.noteDeliveryQuizFail('m3'), 1, 'first fail recorded');
assert.equal(api.noteDeliveryQuizFail('m3'), 2, 'second fail recorded');
assert.equal(api.deliveryQuizFailCount('m3'), 2, 'fail count read back');
assert.equal(api.noteDeliveryQuizFail('missing'), 0, 'unknown quest: no-op');
assert.equal(api.deliveryQuizFailCount('missing'), 0, 'unknown quest count 0');
assert.ok(saves >= 2, 'fails persisted via save');

const downgraded = api.deliveryQuizRewardDecision(full, 2);
assert.equal(downgraded.tier, 'decay', 'retry success: decayed tier');
assert.equal(downgraded.mult, 0.4, 'retry success: x0.4');
assert.equal(downgraded.stamps, false, 'retry success: no stamps');
assert.equal(downgraded.items, false, 'retry success: no items');
assert.equal(downgraded.deliveryRetry, true, 'retry flagged for copy');
assert.equal(api.deliveryQuizRewardDecision(decay, 2), decay, 'already decayed: unchanged');
assert.equal(api.deliveryQuizRewardDecision(none, 2), none, 'exhausted: unchanged');
assert.equal(api.deliveryQuizRewardDecision(null, 2), null, 'null decision passes through');

// Persistence: sanitize + accept init carry the counter so a
// reload cannot reset it; a fresh accept starts clean.
for (const token of [
  'deliveryQuizFails: cleanStateCount(q.deliveryQuizFails, 100000)',
  'delivered: false, deliveryQuizFails: 0, startedAt: Date.now()',
  'const deliveryFails = deliveryQuizFailCount(qid); // cycle 663',
  'deliveryQuizRewardDecision(claimSideQuestReward(def), deliveryFails)',
  'noteDeliveryQuizFail,',
  'deliveryQuizFailCount,',
  'deliveryQuizRewardDecision,',
]) {
  assert.ok(quest.includes(token), `quest wiring: ${token}`);
}
// Fails are captured before the active quest is deleted.
assert.ok(quest.indexOf('const deliveryFails = deliveryQuizFailCount(qid);')
  < quest.indexOf('delete state.activeQuests[qid];', quest.indexOf('function completeQuest')),
  'fails captured before delete');

// Wiring: game records fails and tells the player.
for (const token of [
  'window.KotobaRpg.noteDeliveryQuizFail(pendingDel.id); // cycle 663',
  'window.KotobaRpg.deliveryQuizFailCount(pendingDel.id) : 0; // cycle 663',
  '재도전 성공이라 완료 보상은 감쇠돼요',
]) {
  assert.ok(game.includes(token), `game wiring: ${token}`);
}
assert.ok(en.includes('A retry success pays a decayed reward.'),
  'en retry copy present');
assert.ok(en.includes('Delivery-quiz retry decay (no Stamps or items)'),
  'en completion copy present');

console.log('test-delivery-quiz-retry-decay: PASS');
