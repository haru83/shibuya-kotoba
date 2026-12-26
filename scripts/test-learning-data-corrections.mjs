#!/usr/bin/env node
// Cycle 704: chant tokens must match their TTS/meaning, and grammar
// example sentences must not teach broken Japanese. Two chant rows
// disagreed with their audio (missing 暖かく, へ vs に), and four
// grammar examples dropped a particle / used the wrong word order
// or kanji (なの対して, 彼肌は, 来週に試験を控えて, 校長を始め).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataJs = readFileSync(join(root, 'game/js/data.js'), 'utf8');
const grammar = JSON.parse(
  readFileSync(join(root, 'game/data/grammar.json'), 'utf8'));

// Chant rows: tokens joined must carry every word the TTS reads.
assert.ok(dataJs.includes(
  "tts: 'かぜをひかないようにあたたかくねる', tokens: ['風邪', 'を', '引かない', 'ように', '暖かく寝る']"),
  'chant keeps 暖かく in tokens to match tts/meaning');
assert.ok(dataJs.includes(
  "tts: 'でんしゃにのってしぶやえきにいく', tokens: ['電車', 'に', '乗って', '渋谷駅', 'に行く']"),
  'chant particle matches tts (駅に, not 駅へ)');
assert.ok(!dataJs.includes("'渋谷駅', 'へ行く'"),
  'stale へ行く chant token gone');

// Grammar examples: exact corrected sentences, broken forms absent.
const examples = new Map();
for (const item of grammar.items) {
  for (const point of item.comparisonPoints || []) {
    examples.set(`${item.id}:${point.pattern}`, point.exampleJa);
  }
}
assert.equal(examples.get('cg-40:〜に対して'),
  '[兄|あに]が[社交的|しゃこうてき]なのに[対|たい]して、[弟|おとうと]は[内向的|ないこうてき]だ。',
  'cg-40 keeps に in なのに対して');
assert.equal(examples.get('cg-64:〜まるで〜ようだ'),
  '[彼|かれ]の[肌|はだ]は、まるで[雪|ゆき]のように[白|しろ]い。',
  'cg-64 keeps possessive の');
assert.equal(examples.get('cg-71:〜を控えて'),
  '[試験|しけん]を[来週|らいしゅう]に[控|ひか]えて、[毎日|まいにち][遅|おそ]くまで[勉強|べんきょう]している。',
  'cg-71 uses [event]を[time]に控えて order');
assert.equal(examples.get('cg-94:〜をはじめ(として)'),
  '[校長|こうちょう]をはじめ、[多|おお]くの[来賓|らいひん]が[出席|しゅっせき]した。',
  'cg-94 writes をはじめ in kana, not を始め');

console.log('test-learning-data-corrections: PASS');
