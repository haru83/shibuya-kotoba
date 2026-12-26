#!/usr/bin/env node
// Cycle 554 (play audit): dialogue/quiz data errors 1-5 must stay fixed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const diaries = Object.fromEntries(json('game/data/diaries.json').map((x) => [x.id, x]));
const keigo = Object.fromEntries(json('game/data/keigo.json').map((x) => [x.id, x]));
const grammar = Object.fromEntries(json('game/data/grammar.json').items.map((x) => [x.id, x]));
const anime = Object.fromEntries(json('game/data/anime_quotes.json').items.map((x) => [x.id, x]));
const text = (id) => diaries[id].contentJp.map((t) => t.text).join('');
const reading = (id) => diaries[id].contentJp.map((t) => t.ruby || t.text).join('');
// 1. Diary readings.
assert.ok(reading('ld-205').includes('しゅうちゅうして'));
assert.ok(reading('ld-137').includes('つきみだんご'));
assert.ok(reading('ld-249').startsWith('すうかげつ'));
assert.ok(reading('ld-224').includes('さんごしょう'));
assert.equal(diaries['ld-268'].vocabulary.find((v) => v.word === '対面で').reading, 'たいめんで');
// 2. Partial-ruby reading strings.
assert.ok(reading('ld-065').includes('はれわたって'));
assert.ok(reading('ld-101').includes('やすみのひ'));
assert.ok(reading('ld-145').includes('おちつく'));
assert.ok(reading('ld-164').includes('がめんごし'));
assert.ok(reading('ld-199').includes('ひえしょう'));
assert.ok(reading('ld-282').includes('くちこみや'));
// 3. Keigo pronunciation.
const pron = (id) => keigo[id].dialogue.map((d) => d.pronunciation).join('');
assert.ok(pron('keigo-133').includes('のわくに'));
assert.ok(pron('keigo-195').includes('ごたいざいちゅう'));
assert.ok(pron('keigo-202').includes('とりしまりやくの'));
assert.ok(pron('keigo-227').includes('かもにく'));
assert.ok(!pron('keigo-158').includes('エつらん'));
assert.ok(!pron('keigo-224').includes('ハイ'));
// 4. No duplicate-answer options.
for (const id of ['keigo-173', 'keigo-190', 'keigo-289', 'keigo-259', 'keigo-255']) {
  for (const q of keigo[id].quiz) assert.equal(new Set(q.options).size, q.options.length, id);
}
assert.ok(!grammar['cg-85'].quiz.options.includes('宿題を手伝ってくれた'));
assert.ok(!grammar['cg-06'].quiz.options.includes('たまらない'));
assert.ok(!anime['aq-sports-02'].quiz.options.includes('を'));
assert.ok(!anime['aq-pilot-01'].quiz.options.includes('逃げてはいけない'));
assert.ok(!anime['aq-villain-02'].quiz.options.includes('計画の通りに'));
// 5. Diary body text.
assert.ok(text('ld-105').includes('最初は難しかった'));
assert.ok(text('ld-110').includes('日々の小さな変化'));
assert.ok(text('ld-145').includes('初めて') && text('ld-145').includes('自由の良さ'));
assert.ok(text('ld-148').includes('信じなさい'));
assert.ok(text('ld-174').includes('プラモデル作りに'));
assert.ok(text('ld-201').includes('浴びながら'));
assert.ok(text('ld-029').includes('夕焼けの中'));
assert.ok(text('ld-039').includes('桜祭り') && text('ld-039').includes('雪祭り'));
assert.ok(text('ld-245').includes('職場で'));
assert.ok(text('ld-137').includes('供えました'));
console.log('test-dialogue-quiz-data-audit: PASS');
