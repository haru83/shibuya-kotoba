#!/usr/bin/env node
// Cycle 574 (play audit): semantic multi-answer quizzes must stay single-answer.
// Synonym distractors (also correct) were replaced with clearly-wrong options.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
const grammar = byId(json('game/data/grammar.json').items);
const anime = byId(json('game/data/anime_quotes.json').items);
const keigo = byId(json('game/data/keigo.json'));
const diaries = byId(json('game/data/diaries.json'));
const absent = (item, banned) => {
  const quizzes = Array.isArray(item.quiz) ? item.quiz : [item.quiz];
  for (const q of quizzes) {
    assert.equal(new Set(q.options).size, q.options.length, item.id);
    for (const b of banned) assert.ok(!q.options.includes(b), `${item.id}: ${b}`);
  }
};
// Grammar synonym distractors.
absent(grammar['cg-26'], ['としても', 'とすれば', 'としたら']);
absent(grammar['cg-29'], ['とすると']);
absent(grammar['cg-89'], ['謝らないのみならず']);
absent(grammar['cg-93'], ['信頼に値する']);
absent(grammar['cg-74'], ['初心者ならまだしも']);
absent(grammar['cg-75'], ['理由が何であるにしろ']);
absent(grammar['cg-78'], ['先生としたところで']);
absent(grammar['cg-92'], ['一地域だけでなく']);
absent(grammar['cg-96'], ['大怪我にもかかわらず']);
absent(grammar['cg-97'], ['走れるわけがないよ']);
absent(grammar['cg-99'], ['信念を守りきった']);
absent(grammar['cg-17'], ['ない間に']);
absent(grammar['cg-19'], ['間に', 'うちに']);
absent(grammar['cg-35'], ['スマホだけ見ている。', 'スマホのみ見ている。', 'スマホさえ見ている。']);
absent(grammar['cg-70'], ['見て以来']);
absent(grammar['cg-73'], ['怪我をしなかったのに']);
absent(grammar['cg-07'], ['ために', 'だけに']);
absent(grammar['cg-54'], ['おかげで', 'せいで']);
absent(grammar['cg-44'], ['に関して']);
// Anime quote synonyms / original-line recall framing.
absent(anime['aq-village-ok-01'], ['ため']);
absent(anime['aq-village-sp-01'], ['から', 'まで']);
absent(anime['aq-mystic-03'], ['小手先']);
assert.ok(anime['aq-village-ky-01'].quiz.question.includes('원문 대사'));
// Keigo synonyms + the no-correct-answer item.
absent(keigo['keigo-107'], ['本日のうちに']);
absent(keigo['keigo-116'], ['返答', '答弁']);
absent(keigo['keigo-128'], ['織物 (おりもの)', '布地 (ぬのじ)']);
absent(keigo['keigo-254'], ['愚作']);
// Cycle 626: keigo-251's reading quizzes (incl. the cycle-574
// no-correct-answer fix) were unreachable -- dropReadingQuizzes
// removed all three and the lesson could never complete. They are
// meaning questions now; keep them single-answer.
assert.equal(keigo['keigo-251'].quiz[1].answer, '作法に則り');
assert.ok(keigo['keigo-251'].quiz[1].options.includes('作法に則り'));
// Diary alternate readings.
absent(diaries['ld-135'], ['ばいう']);
absent(diaries['ld-236'], ['ばいう']);
absent(diaries['ld-202'], ['ふんべつ']);
absent(diaries['ld-248'], ['だく']);
console.log('test-quiz-single-answer: PASS');
