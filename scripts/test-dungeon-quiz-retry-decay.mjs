#!/usr/bin/env node
// Cycle 662: chest/shrine quizzes are one question with the
// answer revealed on a miss; a failed attempt could be retried
// immediately with a rerolled question until a guess landed,
// then paid the full once-per-day reward. Failed attempts are
// now recorded per target in the daily farmLog and a retry
// success pays at the decayed repeat rate.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// Behaviour: run the real helpers with a stubbed farmLog.
const start = quest.indexOf('function dungeonQuizFailKey(kind, floor, dungeonId) {');
assert.ok(start >= 0, 'dungeonQuizFailKey present');
const end = quest.indexOf('\n  // Cycle 360', start);
assert.ok(end > start, 'helper slice bounded');
const src = quest.slice(start, end);
const log = { quizFails: {} };
let saves = 0;
const api = new Function('farmLog', 'farmFloorKey', 'farmMultForVisits', 'window',
  `${src}\nreturn { noteDungeonQuizFail, dungeonQuizFailCount, dungeonQuizRetryMult };`)(
  () => log,
  (floor, dId) => (dId === 'shibuya' ? String(floor) : `${dId}:${floor}`),
  (visits) => (visits <= 1 ? 1 : 0.4),
  { KotobaStudy: { saveProfile: () => { saves++; } } });

assert.equal(api.dungeonQuizFailCount('chest', 3, 'shibuya'), 0, 'no fails yet');
assert.equal(api.dungeonQuizRetryMult(0), 1, 'first try: full rate');
assert.equal(api.noteDungeonQuizFail('chest', 3, 'shibuya'), 1, 'first fail recorded');
assert.equal(api.noteDungeonQuizFail('chest', 3, 'shibuya'), 2, 'second fail recorded');
assert.equal(api.dungeonQuizFailCount('chest', 3, 'shibuya'), 2, 'fail count read back');
assert.equal(api.dungeonQuizRetryMult(2), 0.4, 'retry success: decayed rate');
assert.equal(api.dungeonQuizFailCount('shrine', 3, 'shibuya'), 0, 'shrine tracked separately');
assert.equal(api.dungeonQuizFailCount('chest', 3, 'fushimi'), 0, 'dungeon tracked separately');
assert.equal(api.dungeonQuizFailCount('chest', 4, 'shibuya'), 0, 'floor tracked separately');
assert.ok(saves >= 2, 'fails persisted via saveProfile');

// Persistence: farmLog carries quizFails through init, daily
// reset, profile default and sanitize (reload must not reset).
for (const token of ['quizFails: {}', "'quizFails']", 'log.quizFails = {};']) {
  assert.ok(quest.includes(token), `quest farmLog: ${token}`);
}
assert.ok(engine.includes('quizFails: sanitizeCountMap(raw.quizFails, 256)'),
  'sanitize keeps quizFails');
assert.ok((engine.match(/quizFails: \{\}/g) || []).length >= 2,
  'profile default + sanitize empty carry quizFails');

// Wiring: both surfaces record fails and cap the reward mult.
for (const token of [
  "window.KotobaRpg.noteDungeonQuizFail('chest', quizFloor, dId); // cycle 662",
  "window.KotobaRpg.noteDungeonQuizFail('shrine', quizFloor, dId); // cycle 662",
  "window.KotobaRpg.dungeonQuizFailCount('chest', floor, dId)",
  "window.KotobaRpg.dungeonQuizFailCount('shrine', floor, dId)",
  'const farmMult = Math.min(floorMult, retryMult);',
  '재도전 성공이라 감쇠 보상예요. 전액 보상은 첫 시도 정답만 받아요.',
]) {
  assert.ok(game.includes(token), `game wiring: ${token}`);
}
assert.equal((game.match(/Math\.min\(floorMult, retryMult\)/g) || []).length, 2,
  'chest + shrine both cap by retry mult');
for (const token of ['noteDungeonQuizFail,', 'dungeonQuizFailCount,', 'dungeonQuizRetryMult,']) {
  assert.ok(quest.includes(token), `helper exported: ${token}`);
}
assert.ok(en.includes('A retry success pays a decayed reward.'),
  'en retry copy present');

console.log('test-dungeon-quiz-retry-decay: PASS');
