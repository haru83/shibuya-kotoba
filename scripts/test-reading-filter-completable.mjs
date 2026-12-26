// Cycle 626: dropReadingQuizzes (cycle 489, user feedback: no
// kanji-reading quizzes) silently emptied keigo-251/255 (all three
// quizzes were reading questions -> lesson never completable,
// markCompleted lives in the quiz handler) and nulled aq-sports-01's
// only quiz (openAnimeModal threw on quote.quiz.options, so the NPC
// talk always failed). Those quizzes are now meaning/expression
// questions, the modal guards a quiz-less quote, and the stats
// denominators derive from loaded data (anime was hardcoded 32 vs
// actual 44). This test applies the real filter to the real data.
import assert from 'node:assert';
import fs from 'node:fs';

let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); };

const READING_QUIZ_RE = /읽기|읽는 법|발음|読み方/;
const isReading = (q) => !!(q && typeof q.question === 'string' && READING_QUIZ_RE.test(q.question));
function dropReadingQuizzes(items) {
  for (const item of items || []) {
    if (!item) continue;
    if (Array.isArray(item.quiz)) item.quiz = item.quiz.filter((q) => !isReading(q));
    else if (isReading(item.quiz)) item.quiz = null;
  }
  return items;
}
const load = (f) => JSON.parse(fs.readFileSync(new URL(`../game/data/${f}`, import.meta.url), 'utf8'));

for (const [file, pick] of [
  ['keigo.json', (d) => d],
  ['diaries.json', (d) => d],
  ['anime_quotes.json', (d) => d.items],
]) {
  const items = dropReadingQuizzes(pick(load(file)));
  ok(items.length > 0, `${file} has items`);
  for (const item of items) {
    const quizzes = Array.isArray(item.quiz) ? item.quiz : (item.quiz ? [item.quiz] : []);
    ok(quizzes.length >= 1, `${file} ${item.id} keeps >=1 quiz after reading filter`);
    for (const q of quizzes) {
      ok(!isReading(q), `${file} ${item.id} quiz is not a reading question`);
      ok(Array.isArray(q.options) && q.options.length >= 2, `${file} ${item.id} quiz has options`);
      ok(new Set(q.options).size === q.options.length, `${file} ${item.id} options unique`);
      if ('answer' in q) ok(q.options.includes(q.answer), `${file} ${item.id} answer in options`);
      if ('correctIndex' in q) {
        ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < q.options.length,
          `${file} ${item.id} correctIndex in range`);
      }
    }
  }
}

// The three formerly-broken items specifically.
const keigo = dropReadingQuizzes(load('keigo.json'));
for (const id of ['keigo-251', 'keigo-255']) {
  const item = keigo.find((x) => x.id === id);
  ok(item && item.quiz.length === 3, `${id} has 3 completable quizzes`);
}
const anime = dropReadingQuizzes(load('anime_quotes.json').items);
const sports = anime.find((x) => x.id === 'aq-sports-01');
ok(sports && sports.quiz && sports.quiz.options.length === 4, 'aq-sports-01 quiz survives filter');
ok(anime.length === 44, 'anime quotes total is 44 (stats denominator source)');

// Wiring: modal null guard + dynamic stats denominators.
const ui = fs.readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
ok(ui.includes('const quoteQuiz = quote.quiz && Array.isArray(quote.quiz.options)'),
  'openAnimeModal guards quiz-less quote');
ok(!ui.includes('quote.quiz.options') || ui.split('quote.quiz.options').length <= 2,
  'no unguarded quote.quiz.options dereference');
ok(ui.includes('${p.completed.quotes.length} / ${Study.db.animeQuotes.length}'),
  'anime stats denominator dynamic');
ok(ui.includes('${p.completed.keigo.length} / ${Study.db.keigo.length}'),
  'keigo stats denominator dynamic');
ok(ui.includes('${p.completed.diaries.length} / ${Study.db.diaries.length}'),
  'diary stats denominator dynamic');
ok(!ui.includes('/ 32</strong>'), 'hardcoded anime denominator gone');

console.log(`test-reading-filter-completable: ${n} assertions PASS`);
