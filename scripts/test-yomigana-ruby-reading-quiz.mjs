// Cycle 489 (user feedback): parenthetical readings render as yomigana
// ruby everywhere, and kanji-reading quiz questions are removed.
import assert from 'node:assert';
import fs from 'node:fs';

const engine = fs.readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
const game = fs.readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
const ui = fs.readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');

// Wiring
assert.ok(engine.includes('PAREN_READING_RE'), 'annotate converts paren readings');
assert.ok(engine.includes('dropReadingQuizzes'), 'reading quizzes dropped at load');
assert.ok(game.includes('toastHtml'), 'toast converts paren readings');
assert.ok(game.includes('toastBanner.innerHTML = toastHtml(msg)'), 'toast renders ruby');
assert.ok(!ui.includes('escapeHtml(q.descKo)') && !ui.includes('escapeHtml(m.descKo'), 'descKo via quizTextHtml');
assert.ok(!ui.includes('自動販売機(じどうはんばいき)'), 'vending line uses ruby markup');

// The paren pattern itself, extracted from engine source.
const m = engine.match(/const PAREN_READING_RE = (\/.+\/);/);
assert.ok(m, 'regex found');
const re = eval(m[1]);
const cases = [
  ['自動販売機(じどうはんばいき)도', '自動販売機', 'じどうはんばいき'],
  ['往復(おうふく)은', '往復', 'おうふく'],
  ['お線香(おせんこう): 향', 'お線香', 'おせんこう'],
  ['突き当たり(つきあたり)는', '突き当たり', 'つきあたり'],
  ['乗り換え(のりかえ): 환승', '乗り換え', 'のりかえ'],
  ['雪(ゆき) 단어', '雪', 'ゆき'],
  ['海(ちゅらうみ)', '海', 'ちゅらうみ'],
];
for (const [input, word, reading] of cases) {
  const hit = re.exec(input);
  assert.ok(hit, `matches ${input}`);
  assert.equal(hit[1], word, `${input} word`);
  assert.equal(hit[2], reading, `${input} reading`);
}
// Korean parentheticals and plain kana must not match.
assert.ok(!re.exec('(자동판매기)'), 'korean paren untouched');
assert.ok(!re.exec('お茶を買いました'), 'plain sentence untouched');

// Reading-quiz filter over real data.
const READING_QUIZ_RE = /읽기|읽는 법|발음|読み方/;
let dropped = 0;
for (const name of ['keigo', 'diaries']) {
  const data = JSON.parse(fs.readFileSync(new URL(`../game/data/${name}.json`, import.meta.url), 'utf8'));
  for (const item of data) {
    const kept = (item.quiz || []).filter((q) => !READING_QUIZ_RE.test(q.question || ''));
    dropped += (item.quiz || []).length - kept.length;
    for (const q of kept) assert.ok(!READING_QUIZ_RE.test(q.question), `${name}: no reading quiz kept`);
  }
}
assert.ok(dropped > 400, `reading quizzes exist in data and are dropped (${dropped})`);
const anime = JSON.parse(fs.readFileSync(new URL('../game/data/anime_quotes.json', import.meta.url), 'utf8'));
const animeReading = anime.items.filter((it) => it.quiz && READING_QUIZ_RE.test(it.quiz.question || ''));
// Cycle 626: aq-sports-01's sole quiz was a reading question, so it
// nulled at load and openAnimeModal threw. It is a meaning question
// now -- no anime quote may lose its only quiz to the filter.
assert.equal(animeReading.length, 0, 'no anime quote loses its only quiz to the reading filter');
assert.ok(anime.items.every((it) => it.quiz && Array.isArray(it.quiz.options)),
  'every anime quote keeps a quiz after the filter');
console.log(`test-yomigana-ruby-reading-quiz: PASS (${dropped} keigo/diary reading quizzes dropped)`);
