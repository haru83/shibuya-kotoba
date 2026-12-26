#!/usr/bin/env node
// Cycle 572 (data audit): diary partial-ruby tokens re-split.
// A token whose text mixed kana with kanji but whose ruby covered only
// the kanji part (サッカー部/ぶ, お得/とく, 昼休み/ひるやす) dropped the
// kana from every ruby||text reading string and rendered the ruby over
// the whole token. All 55 occurrences (49 pairs) are now re-split so
// ruby sits only over its kanji; plain text is unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const diaries = json('game/data/diaries.json');
const byId = Object.fromEntries(diaries.map((x) => [x.id, x]));
const reading = (id) => byId[id].contentJp.map((t) => t.ruby || t.text).join('');

const BROKEN = [
  ['え込', 'こ'], ['お店', 'みせ'], ['お得', 'とく'], ['お湯', 'ゆ'],
  ['お腹', 'なか'], ['かからない分', 'ぶん'], ['この頃', 'ごろ'],
  ['こみ上', 'あ'], ['ご褒美', 'ほうび'], ['ち込', 'こ'], ['と思', 'おも'],
  ['まとめ買', 'が'], ['もみじ饅頭', 'まんじゅう'], ['ゆで卵', 'たまご'],
  ['り空', 'ぞら'], ['り続', 'つづ'], ['を踏', 'ふ'],
  ['オリジナル銘々皿', 'めいめいざら'], ['オーダーメイド枕', 'まくら'],
  ['キッチン用品', 'ようひん'], ['キャンプ場', 'じょう'],
  ['クラス全員', 'ぜんいん'], ['クラス対抗', 'たいこう'],
  ['サッカー部', 'ぶ'], ['システム障害', 'しょうがい'], ['タン塩', 'しお'],
  ['チーム一丸', 'いちがん'], ['チーム内', 'ない'],
  ['デジタル時代', 'じだい'], ['パノラマ風景', 'ふうけい'],
  ['ピンク色', 'いろ'], ['ピント調節筋', 'きん'], ['フォローし合', 'あ'],
  ['ブランド品', 'ひん'], ['ラジオ体操', 'たいそう'],
  ['ラベンダー畑', 'はたけ'], ['ラベンダー畑', 'ばたけ'],
  ['リゾート気分', 'きぶん'], ['値引き', 'ねび'], ['宝探し', 'たからさが'],
  ['幸せ', 'しあわ'], ['昼休み', 'ひるやす'], ['疲れ', 'つか'],
  ['自ら', 'みずか'], ['落ち着', 'おちつく'], ['落とし所', 'おとしどこ'],
  ['言い返し', 'いいかえ'], ['買い過ぎて', 'かいすぎ'], ['風合い', 'ふうあ'],
];
const seen = new Set();
for (const d of diaries) {
  for (const t of d.contentJp) seen.add(`${t.text}\0${t.ruby || ''}`);
}
for (const [text, ruby] of BROKEN) {
  assert.ok(!seen.has(`${text}\0${ruby}`), `partial ruby remains: ${text}/${ruby}`);
}

// Reading strings now keep the kana (and drop the duplicated く).
assert.ok(reading('ld-156').startsWith('サッカーぶの'));
assert.ok(reading('ld-104').includes('こころがおちつきます'));
assert.ok(!reading('ld-104').includes('おちつくきます'));
assert.ok(reading('ld-155').includes('ひるやすみまえ'));
assert.ok(reading('ld-164').includes('かからないぶん'));
assert.ok(reading('ld-291').includes('ピントちょうせつきん'));
assert.ok(reading('ld-264').includes('おとしどころ'));
assert.ok(reading('ld-245').includes('いいかえしたい'));
assert.ok(reading('ld-286').includes('かいすぎてしまいます'));

// ld-245 translation and title typos, with en-pack keys renamed to match.
assert.ok(byId['ld-245'].contentKo.startsWith('직장에서 '));
assert.equal(byId['ld-246'].titleKo, '실연의 상처와 시간이라는 약');
assert.equal(byId['ld-247'].titleKo, '안도한 안식의 한때');
assert.equal(byId['ld-269'].titleKo, '워라밸(워크 라이프 밸런스)의 실현');
assert.ok(!byId['ld-237'].contentKo.includes('후 한숨'));
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
for (const key of ['"직장에서 내 책임이 아닌 실수를', '"실연의 상처와 시간이라는 약"',
  '"안도한 안식의 한때"', '"워라밸(워크 라이프 밸런스)의 실현"']) {
  assert.ok(en.includes(key), `en key missing: ${key}`);
}
for (const stale of ['직종에서', '실련의', '후 한숨', '워크 라이브']) {
  assert.ok(!en.includes(stale), `stale en key remains: ${stale}`);
}

// Keigo pronunciation mixed-kana errors.
const keigo = Object.fromEntries(json('game/data/keigo.json').map((x) => [x.id, x]));
const pron = (id) => keigo[id].dialogue.map((d) => d.pronunciation).join('');
assert.ok(pron('keigo-122').includes('ぽんずソース'));
assert.ok(pron('keigo-187').includes('イメージどおりのエレガントなデザイン'));
assert.ok(pron('keigo-229').includes('ヴィラへ'));
assert.ok(pron('keigo-249').includes('えだぶり'));
for (const id of ['keigo-251', 'keigo-257', 'keigo-271']) {
  assert.ok(pron(id).includes('おあつまり'), id);
  assert.ok(!pron(id).includes('おあつまリ'), id);
}
assert.ok(pron('keigo-257').includes('だいはあきのゆうぐれ'));
assert.ok(pron('keigo-289').includes('ヴィンテージウイスキー'));
console.log('test-diary-partial-ruby: PASS');
