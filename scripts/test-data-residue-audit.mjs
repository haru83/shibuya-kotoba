#!/usr/bin/env node
// Cycle 577 (play audit): keigo lesson titles mistranslated the dialogue
// (condolence visits for birthday/consultation lessons, simplified-Chinese
// and katakana residue), and Korean prose fields carried kanji/kana/English
// residue. Guard the fixed strings and the residue classes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
const keigo = byId(json('game/data/keigo.json'));
const diaries = byId(json('game/data/diaries.json'));
const anime = byId(json('game/data/anime_quotes.json').items);
const grammar = byId(json('game/data/grammar.json').items);

// Titles now match their dialogues.
assert.equal(keigo['keigo-203'].title, '해외 특허 침해 소송 최종 합의');
assert.equal(keigo['keigo-142'].title, '이웃 어르신 환갑 잔치 축하 인사');
assert.equal(keigo['keigo-144'].title, '지도 교수님 연구실 방문 인사 및 상담');
assert.equal(keigo['keigo-145'].title, '마을 자치회 일제 청소 행사 협조 요청');
assert.equal(keigo['keigo-248'].title, '국제 과학 학술지 창간 50주년 기념호 발간 인사');
assert.equal(keigo['keigo-216'].title, '세관 수출입 통관 심사');
assert.equal(keigo['keigo-103'].title, '해외 바이어 방문 안내');
for (const item of Object.values(keigo)) {
  assert.ok(!/[讼]/.test(item.title), `${item.id} simplified residue`);
  assert.ok(!/[ァ-ヶ]/.test(item.title), `${item.id} katakana in Korean title`);
}
// Script residue in Japanese fields.
assert.ok(!/[가-힣]/.test(anime['aq-rival-01'].quoteReading), 'aq-rival-01 reading hangul');
assert.equal(anime['aq-mystic-04'].characterJa, '森の守護者');
assert.equal(anime['aq-pilot-03'].animeTitleJa, '苦悩する少年');
// Korean prose residue.
const all = ['game/data/keigo.json', 'game/data/diaries.json', 'game/data/anime_quotes.json',
  'game/data/grammar.json', 'game/data/idioms.json', 'game/js/locales/en.js'].map(read).join('\n');
for (const banned of ['소讼', '시ガー', '조개 청소', '체함 전용', '세용실', '체음실', '입재 기념',
  '이원회 인사', '인삿말', '례법 도슨트', '브렌딩', '비엔나레', '보호지침(GDPR)', '국제관세청',
  '차도(茶道)', '한옥/료칸', '후보絞り', '공을奏함', '효휴', '대吟醸', '유志 인원', '심사官',
  '라움 스태프', '캐스틴', '배공 배우', '선공위원장', '메존 디렉터', '콘시어지', '오츄겐',
  '仲間와 함께', '가레산스い', 'brewed된', '全면적', '부정적 파결', '작은 미천이나', '차잎',
  '〜こそ〜ば', 'Patent Infringement 讼', 'candidates 絞り', '全面的 negation']) {
  assert.ok(!all.includes(banned), `residue remains: ${banned}`);
}
// cg-28 teaches 〜ばこそ, a form that exists.
assert.equal(grammar['cg-28'].title, '〜さえ〜ば vs 〜ばこそ');
assert.equal(grammar['cg-28'].comparisonPoints[1].pattern, '〜ばこそ');
// Diary fixes landed.
assert.ok(JSON.stringify(diaries['ld-080']).includes('동료와 함께'));
assert.ok(!JSON.stringify(diaries['ld-230']).includes('brewed'));
console.log('test-data-residue-audit PASS');
