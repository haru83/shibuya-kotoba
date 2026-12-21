#!/usr/bin/env node
/* Cycle 23 content validator.
   Fatal (exit 1): simplified-Chinese chars in reading fields, kanji
   left in reading fields, duplicate/missing-answer quiz options.
   Warnings (report only): stored answer-position bias (runtime
   shuffles every path since cycle 23), duplicate headwords/meanings
   (runtime distractor picker excludes both). */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (name) => JSON.parse(readFileSync(join(root, 'game', 'data', name), 'utf8'));

const fatal = [];
const warn = [];

// Simplified-Chinese-only characters (not valid Japanese shinjitai).
const SIMPLIFIED = new Set([...'风这们个为来对开关问间语读听说谢习买钱银铁长门马龙云电车飞饭饮馆员务劳产农医药证认识记讲课试诚译误谁调谈请诺谋谓谦谱']);
const KANJI = /[一-鿿]/;
const READING_KEYS = new Set(['reading', 'exampleReading', 'pronunciation', 'ruby', 'quoteReading']);

function checkReading(value, where) {
  for (const ch of value) {
    if (SIMPLIFIED.has(ch)) fatal.push(`${where}: simplified-Chinese char "${ch}" in reading "${value}"`);
  }
  if (KANJI.test(value)) fatal.push(`${where}: kanji left in reading "${value}"`);
}

function walk(node, path, file) {
  if (Array.isArray(node)) { node.forEach((v, i) => walk(v, `${path}[${i}]`, file)); return; }
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (READING_KEYS.has(k) && typeof v === 'string') checkReading(v, `${file}${path}.${k}`);
      walk(v, `${path}.${k}`, file);
    }
    return;
  }
  if (typeof node === 'string') {
    // Grammar ruby markup [漢字|よみ]: the reading side must be kana.
    for (const m of node.matchAll(/\[([^|\]]+)\|([^\]]+)\]/g)) {
      checkReading(m[2], `${file}${path} ruby`);
    }
  }
}

function checkQuiz(options, answerText, where) {
  if (!Array.isArray(options) || options.length < 3) {
    fatal.push(`${where}: fewer than 3 options`);
    return;
  }
  if (new Set(options).size !== options.length) {
    fatal.push(`${where}: duplicate options ${JSON.stringify(options)}`);
  }
  const hits = options.filter((o) => o === answerText).length;
  if (hits !== 1) fatal.push(`${where}: answer appears ${hits} times in options`);
}

function positionReport(name, positions) {
  const total = positions.reduce((a, b) => a + b, 0);
  if (!total) return;
  const pct0 = Math.round((positions[0] / total) * 100);
  const line = `${name}: stored answer positions [${positions.join(', ')}] (${pct0}% first of ${total})`;
  if (pct0 > 50) warn.push(`${line} — runtime shuffle required (cycle 23: applied on all paths)`);
  else console.log(`  ${line}`);
}

const vocab = load('vocab.json');
const grammar = load('grammar.json');
const idioms = load('idioms.json');
const keigo = load('keigo.json');
const anime = load('anime_quotes.json');
const diaries = load('diaries.json');

for (const [name, data] of [['vocab', vocab], ['grammar', grammar], ['idioms', idioms],
  ['keigo', keigo], ['anime_quotes', anime], ['diaries', diaries]]) {
  walk(data, '', name);
}

// Vocab duplicates
const byWord = new Map();
const byMeaning = new Map();
for (const w of vocab.words) {
  byWord.set(w.word, [...(byWord.get(w.word) || []), w.id]);
  byMeaning.set(w.meaning, [...(byMeaning.get(w.meaning) || []), w.id]);
}
for (const [word, ids] of byWord) {
  if (ids.length > 1) warn.push(`vocab: duplicate headword "${word}" (${ids.join(', ')}) — distractor picker excludes same headword`);
}
for (const [meaning, ids] of byMeaning) {
  if (ids.length > 1) warn.push(`vocab: duplicate meaning "${meaning}" (${ids.join(', ')}) — distractor picker excludes same meaning`);
}
console.log(`vocab: ${vocab.words.length} words, ${[...byWord.values()].filter((v) => v.length > 1).length} duplicate headwords`);

// Quiz integrity + stored answer positions
const gPos = [0, 0, 0, 0];
for (const g of grammar.items) {
  checkQuiz(g.quiz.options, g.quiz.options[g.quiz.answerIndex], `grammar ${g.id}`);
  if (gPos[g.quiz.answerIndex] != null) gPos[g.quiz.answerIndex]++;
}
positionReport('grammar', gPos);

const kPos = [0, 0, 0, 0];
let kTotal = 0;
for (const l of keigo) {
  for (const q of l.quiz || []) {
    checkQuiz(q.options, q.answer, `keigo ${l.id}`);
    const idx = q.options.indexOf(q.answer);
    if (kPos[idx] != null) kPos[idx]++;
    kTotal++;
  }
}
positionReport(`keigo (${kTotal} quizzes)`, kPos);

const aPos = [0, 0, 0, 0];
for (const q of anime.items) {
  checkQuiz(q.quiz.options, q.quiz.options[q.quiz.correctIndex], `anime ${q.id}`);
  if (aPos[q.quiz.correctIndex] != null) aPos[q.quiz.correctIndex]++;
}
positionReport('anime', aPos);

const dPos = [0, 0, 0, 0];
let dTotal = 0;
for (const d of diaries) {
  (d.quiz || []).forEach((q, qi) => {
    checkQuiz(q.options, q.answer, `diary ${d.id} Q${qi + 1}`);
    const idx = q.options.indexOf(q.answer);
    if (dPos[idx] != null) dPos[idx]++;
    dTotal++;
  });
}
positionReport(`diaries (${dTotal} quizzes)`, dPos);

if (warn.length) {
  console.log(`\nWarnings (${warn.length}):`);
  for (const w of warn) console.log(`  ⚠ ${w}`);
}
if (fatal.length) {
  console.error(`\nFATAL (${fatal.length}):`);
  for (const f of fatal) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log('\nvalidate-content: OK (no fatal errors)');
