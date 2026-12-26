#!/usr/bin/env node
// Cycle 712: full reading audit of keigo (300) + diaries (300).
// Keigo pronunciations had systematic generation errors: 御礼 read
// おんれい (13x, incl. vocab + quiz answer), ご用意 missing い (8x),
// お送り/お教え prefix collapsed (5x), 来月 らいつき, phantom お/ご
// prefixes not in the text (15x), かふかく insertions, dropped
// syllables/particles, wrong year readings, ご希望通り quiz answer.
// Diary ruby had rendaku misses, verb confusions (通じる/歩む/探る),
// okurigana duplication, missing ruby on 々/100年, and 5 body typos
// the ruby exposed. Quiz reading answers: diaries 277 audited clean.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const keigo = JSON.parse(readFileSync(join(root, 'game/data/keigo.json'), 'utf8'));
const diaries = JSON.parse(readFileSync(join(root, 'game/data/diaries.json'), 'utf8'));
assert.equal(keigo.length, 300); assert.equal(diaries.length, 300);

const pron = keigo.flatMap((e) => e.dialogue.map((d) => d.pronunciation)).join(' ');
for (const bad of ['おんれい', 'かふかく', 'らいつき', 'ごねつやい', 'みもりしょ',
  'うたいかいはじめ', 'おひろうめ', 'いっきゅうはちに', 'いっきゅうろくいち',
  'おとりおこない', 'ごごうい', 'ごじゅんびちゅう', 'おねばりつよさ', 'おねぎらおう',
  'おきねん', 'あとであとで', 'じっしいい', 'しょうしゅうちうち', 'ごじっこう',
  'ごほうしょう', 'おていしゅつ', 'おいやし', 'ごがくしきしゃ', 'おきずな',
  'めいかくないけん', 'とりしまりの', 'ふくすうるーと', 'そうれいなすがと',
  'きれいにてんきがみえます', 'さほうのにっとのっとり',
  'りょうしけんきゅうしょちょう', 'ごきぼうとおり', 'しょせんせいかた',
  'れきじてき', 'せかいかくこく', 'ふためい', 'みっかえいぎょうび',
  'わたしのかたで', 'のできようを', 'シングルルームをひとつ',
  'サークルにゅうかい', 'こうじょうどうとう'])
  assert.ok(!pron.includes(bad), `keigo pron still has ${bad}`);
assert.equal(pron.split('おれいもうしあげます').length - 1, 13, '御礼 おれい x13');
assert.ok(pron.includes('おんしゃ'), '御社 おんしゃ untouched');
assert.equal(pron.split('ごようい').length - 1 >= 8, true, 'ご用意 restored');
for (const good of ['おおくりください', 'おおくりしたい', 'おおしえいただけますか',
  'おおしえいただければ', 'らいげつ', 'いっしつ', 'さんえいぎょうび', 'にめい',
  'ににゅうかい', 'ごねつい', 'みつもりしょ', 'わたしのほうで', 'てきよう',
  'うたかいはじめ', 'おひろめ', 'せんきゅうひゃくはちじゅうにねん',
  'せんきゅうひゃくろくじゅういちねん', 'とりおこない', 'ごういいただきました',
  'じゅんびちゅう', 'ねばりつよさ', 'ねぎらおう', 'きねんいたします',
  'こうじょうとどうとう', 'じっしいたしました', 'しょうしゅうつうち',
  'めいかくなけんかいを', 'とりしまりやくのみなさま',
  'ふくすうきょうきゅうるーと', 'そうれいなすがたと', 'きれいにみえます',
  'さほうにのっとり', 'きょうどうけんきゅうきかんのみなさま',
  'ごきぼうどおりに', 'しょせんせいがた', 'れきしてき', 'せかいかっこく'])
  assert.ok(pron.includes(good), `keigo pron missing ${good}`);
// Quiz answers must be among options; the two fixed reading answers:
for (const e of [...keigo, ...diaries])
  for (const q of e.quiz) assert.ok(q.options.includes(q.answer), `${e.id} answer in options`);
const k143 = keigo.find((e) => e.id === 'keigo-143');
assert.equal(k143.vocab.find((v) => v.word === '御礼').reading, 'おれい');
assert.ok(k143.quiz.some((q) => q.answer === 'おれい'));
const k237 = keigo.find((e) => e.id === 'keigo-237');
assert.ok(k237.quiz.some((q) => q.answer === 'ごきぼうどおりに'));

const reading = Object.fromEntries(diaries.map((e) => [e.id,
  e.contentJp.map((s) => s.ruby ?? s.text).join('')]));
const body = Object.fromEntries(diaries.map((e) => [e.id,
  e.contentJp.map((s) => s.text).join('')]));
const expect = {
  'ld-018': 'おくぶかさ', 'ld-034': 'コートをだしました', 'ld-036': 'つめたいそうめん',
  'ld-042': 'くもりぞら', 'ld-057': 'ぶかつどうをつうじて', 'ld-070': 'みちをあゆんで',
  'ld-077': 'しゃしんをつうじて', 'ld-078': 'しゅみをつうじて',
  'ld-079': 'しょうがいをつうじて', 'ld-081': 'みっつのみせ', 'ld-095': 'にっちゅう',
  'ld-100': 'しょうがいをつうじて', 'ld-110': 'やくだっています',
  'ld-118': 'しごとがえり', 'ld-125': 'ラベンダーばたけ', 'ld-128': 'こころをかよわせる',
  'ld-132': 'なきごえ', 'ld-135': 'ふぜい', 'ld-146': 'おちつかせました',
  'ld-154': 'するどいしつもん', 'ld-159': 'くいはありません', 'ld-160': 'うまれ',
  'ld-170': 'するどいしてき', 'ld-172': 'おもいどおり', 'ld-175': 'なえをうえて',
  'ld-184': 'だんボールばこ', 'ld-204': 'しあがります', 'ld-211': 'にたまご',
  'ld-213': 'しごとがえり', 'ld-219': 'だてまき', 'ld-223': 'つかりました',
  'ld-226': 'ふぜい', 'ld-228': 'さいにんしきしました', 'ld-233': 'かいさいされた',
  'ld-236': 'ふぜい', 'ld-242': 'おちつかせ', 'ld-259': 'しきてん',
  'ld-260': 'ひろびろとした', 'ld-261': 'めばえました', 'ld-264': 'さぐりました',
  'ld-300': 'じんせいひゃくねんじだい',
};
for (const [id, s] of Object.entries(expect))
  assert.ok(reading[id].includes(s), `${id} reading missing ${s}`);
for (const [id, s] of Object.entries({
  'ld-132': '入り乱れる入道雲', 'ld-152': '恐ろしい雰囲気', 'ld-168': '役割を果たした',
  'ld-188': '明るくなりました', 'ld-259': '慣れ親しんだ校舎',
})) assert.ok(body[id].includes(s), `${id} body missing ${s}`);
const vocabOf = (id, w) => diaries.find((e) => e.id === id).vocabulary.find((v) => v.word === w)?.reading;
assert.equal(vocabOf('ld-018', '奥深さ'), 'おくぶかさ');
assert.equal(vocabOf('ld-135', '風情'), 'ふぜい');
assert.equal(vocabOf('ld-172', '思い通り'), 'おもいどおり');
assert.equal(vocabOf('ld-236', '風情'), 'ふぜい');
assert.equal(vocabOf('ld-230', '町並み'), 'まちなみ');
assert.equal(vocabOf('ld-264', '落とし所'), 'おとしどころ');
console.log('test-keigo-diary-reading-audit: PASS');
