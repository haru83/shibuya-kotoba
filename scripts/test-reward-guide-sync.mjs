#!/usr/bin/env node
// Cycle 670: economy guides still promised pre-656-669 rewards
// (daily words always +50 XP/stamp, level test always 3 stamps/
// ¥1,200, sign/chant/codex full reward after wrong picks).
// Guide read models must mirror the decay rules players hit.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const storage = new Map();
const ls = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };
globalThis.localStorage = ls;
globalThis.CustomEvent = class { constructor(t, i) { this.type = t; this.detail = i?.detail; } };
globalThis.window = { localStorage: ls, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
for (const f of ['avatar-gear.js', 'study-engine.js'])
  new Function('window', read(join('game', 'js', f)))(globalThis.window);
const Study = globalThis.window.KotobaStudy;

const stampDaily = Study.getStampGuide().earn.find((r) => r.kind === 'daily-words');
assert.match(stampDaily.note, /전부 첫 시도 정답/, 'stamp guide: daily stamp needs all clean');
assert.doesNotMatch(stampDaily.note, /XP \+50도 함께/, 'stamp guide: no unconditional +50');

const yenField = Study.getYenGuide().earn.find((r) => r.kind === 'field');
assert.match(yenField.note, /영창 ¥320~600/, 'yen guide: chant range');
assert.match(yenField.note, /오답 뒤 완성\/정답은 감쇠 \+5 XP만/, 'yen guide: elimination decay');

const xp = Study.getXpGuide().earn;
const xpDaily = xp.find((r) => r.kind === 'daily-words');
assert.equal(xpDaily.amount, '+10~50', 'xp guide: daily range');
assert.match(xpDaily.note, /스탬프는 전부 ✓일 때만/, 'xp guide: daily stamp condition');
const xpLevel = xp.find((r) => r.kind === 'level-test');
assert.equal(xpLevel.amount, '+5~55', 'xp guide: level-test low tier');
assert.match(xpLevel.note, /40% 미만\/재응시는 \+5/, 'xp guide: level-test gate');
assert.match(xp.find((r) => r.kind === 'lesson').note, /오답 뒤 재도전·짧은 작문/,
  'xp guide: lesson retry/short decay');
assert.match(xp.find((r) => r.kind === 'field').note, /영창 \+10~15/,
  'xp guide: chant xp range');

const daily = Study.getDailyRewardGuide().rows;
const byKind = Object.fromEntries(daily.map((r) => [r.kind, r]));
assert.match(byKind.levelTest.fullReward, /스탬프 1~3 · ¥480~1,200/, 'daily guide: scaled level test');
assert.match(byKind.levelTest.note, /40% 미만은 감쇠 \+5 XP만·전액 슬롯 보존/, 'daily guide: low tier keeps slot');
assert.match(byKind.codexQuiz.note, /오답 뒤 완료는 감쇠 \+5 XP만/, 'daily guide: codex elimination');
assert.match(byKind.sign.note, /첫 시도 정답만 전액/, 'daily guide: sign first-try');
assert.match(byKind.chant.note, /무오답 완성만 전액/, 'daily guide: chant no-wrong');
assert.match(byKind.diary.note, /일본어 8글자 이상/, 'daily guide: writing gate kept');

const engine = read('game/js/study-engine.js');
assert.ok(!engine.includes("note: '하루 1회 · XP +50도 함께'"), 'stale daily promise gone');
assert.ok(!engine.includes("fullReward: 'XP 25+점수×3 · 스탬프 3 · ¥1,200'"), 'stale level-test promise gone');
console.log('test-reward-guide-sync: PASS');
