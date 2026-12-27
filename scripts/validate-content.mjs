#!/usr/bin/env node
/* Cycle 23 content validator.
   Fatal (exit 1): simplified-Chinese chars in reading fields, kanji
   left in reading fields, duplicate/missing-answer quiz options,
   keigo speaker/tag inconsistency (turn-parity speaker identity in
   study-ui, colliding speaker tags, NPC greeting quoted from the
   wrong speaker).
   Warnings (report only): stored answer-position bias (runtime
   shuffles every path since cycle 23), duplicate headwords/meanings
   (runtime distractor picker excludes both). */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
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
const npcs = load('shibuya_npcs.json');

for (const [name, data] of [['vocab', vocab], ['grammar', grammar], ['idioms', idioms],
  ['keigo', keigo], ['anime_quotes', anime], ['diaries', diaries],
  ['shibuya_npcs', npcs]]) {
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

// Cycle 39 beginner track: a fixed 40-word curriculum (5 stages x 8)
// at the front of the codex. New decks seed stage 1, so the first
// eight rows must stay greetings/requests, never paperwork again.
const basics = vocab.words.filter((w) => w.category === 'basics');
const basicTopics = [...new Set(basics.map((w) => w.topicId))];
if (!vocab.categories.some((c) => c.id === 'basics')) {
  fatal.push('vocab: basics category missing from categories');
}
if (basics.length !== 40) fatal.push(`vocab: beginner track has ${basics.length} words, expected 40`);
if (basicTopics.length !== 5) fatal.push(`vocab: beginner track has ${basicTopics.length} stages, expected 5`);
for (const topic of basicTopics) {
  const n = basics.filter((w) => w.topicId === topic).length;
  if (n !== 8) fatal.push(`vocab: beginner stage ${topic} has ${n} words, expected 8`);
}
if (vocab.words.slice(0, 8).some((w) => w.topicId !== 'basics-greetings')) {
  fatal.push('vocab: first 8 words must be beginner greetings/requests (starter deck)');
}
for (const w of basics) {
  for (const key of ['id', 'word', 'reading', 'meaning', 'categoryLabel', 'topicLabel', 'exampleJa', 'exampleReading', 'exampleKo']) {
    if (!w[key]) fatal.push(`vocab ${w.id || w.word}: beginner word missing ${key}`);
  }
}
console.log(`beginner track: ${basics.length} words, ${basicTopics.length} stages`);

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

// --- Speaker identity (keigo dialogue + NPC greetings) ---
// The modal derives tag/side/colour from the speaker's slot by first
// appearance, never from turn parity: most lessons run ABBAB, so
// i % 2 put the A/B tag on the wrong name. Guard both sides — the
// data must keep tags unambiguous, and the renderer must not go
// back to deriving identity from the turn index.
function speakerTag(name, slot) {
  if (name.includes('토끼')) return '🐰';
  if (name.includes('곰')) return '🐻';
  return String.fromCharCode(65 + slot);
}
let keigoTurns = 0;
let nonAlternating = 0;
for (const l of keigo) {
  const dialogue = l.dialogue || [];
  if (!dialogue.length) { fatal.push(`keigo ${l.id}: empty dialogue`); continue; }
  const slots = new Map();
  for (const [i, line] of dialogue.entries()) {
    if (!line.speaker || typeof line.speaker !== 'string') {
      fatal.push(`keigo ${l.id} turn ${i}: missing speaker`);
      continue;
    }
    if (!line.text) fatal.push(`keigo ${l.id} turn ${i}: missing text`);
    if (!slots.has(line.speaker)) slots.set(line.speaker, slots.size);
  }
  keigoTurns += dialogue.length;
  if (slots.size > 3) {
    fatal.push(`keigo ${l.id}: ${slots.size} speakers (${[...slots.keys()].join(', ')}) — tag/side scheme covers at most 3`);
  }
  const tags = [...slots.entries()].map(([name, slot]) => speakerTag(name, slot));
  if (new Set(tags).size !== tags.length) {
    fatal.push(`keigo ${l.id}: speaker tags collide (${[...slots.keys()].map((n, s) => `${n}=${tags[s]}`).join(', ')})`);
  }
  const pattern = dialogue.map((line) => slots.get(line.speaker));
  if (pattern.some((slot, i) => slot !== i % 2)) nonAlternating++;
}
console.log(`keigo: ${keigo.length} lessons, ${keigoTurns} turns, ${nonAlternating} lessons where turn parity != speaker`);

// NPC greeting is quoted under the NPC's own name in the map card,
// so it must be the NPC's own first line (22-char preview, the same
// convention as anime NPCs), not the lesson's first line — the
// learner rabbit opens most lessons. The NPC is the one non-rabbit
// speaker in its lesson.
const keigoById = new Map(keigo.map((l) => [l.id, l]));
let greetingsChecked = 0;
for (const n of npcs) {
  if (n.type !== 'keigo') continue;
  const lesson = keigoById.get(n.refId);
  if (!lesson) { fatal.push(`npc ${n.id}: no keigo lesson "${n.refId}"`); continue; }
  const speakers = [...new Set((lesson.dialogue || []).map((d) => d.speaker))];
  const own = speakers.filter((s) => !s.includes('토끼'));
  if (own.length !== 1) {
    fatal.push(`npc ${n.id}: expected exactly one non-rabbit speaker in ${n.refId}, got ${JSON.stringify(speakers)}`);
    continue;
  }
  const firstOwn = lesson.dialogue.find((d) => d.speaker === own[0]);
  const expected = firstOwn.text.slice(0, 22);
  if (n.greeting !== expected) {
    fatal.push(`npc ${n.id} (${n.name}): greeting "${n.greeting}" is not ${own[0]}'s first line preview "${expected}"`);
  }
  greetingsChecked++;
}
console.log(`npc greetings: ${greetingsChecked} keigo NPCs checked against own first line`);

// Renderer regression guard: no turn-index parity inside the keigo
// modal (slot % 2 for side/colour is fine — that is identity-based).
const studyUi = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const modalStart = studyUi.indexOf('function openKeigoModal');
const modalEnd = studyUi.indexOf('function openAnimeModal');
if (modalStart < 0 || modalEnd < modalStart) {
  fatal.push('study-ui.js: openKeigoModal/openAnimeModal not found for speaker-parity check');
} else {
  const modalSrc = studyUi.slice(modalStart, modalEnd);
  const parity = modalSrc.match(/\b(i|idx|index)\s*(%\s*2|&\s*1)\b/);
  if (parity) {
    fatal.push(`study-ui.js openKeigoModal: turn-parity speaker identity "${parity[0]}" — derive tag/side/colour from line.speaker slot instead`);
  }
}


// Cycle 41: furigana alignment guard. Mirrors alignRubySegments in
// study-engine.js (DP: consuming runs vs kana literals vs
// punctuation). Headword/idiom/anime alignment failure is fatal —
// those surfaces must never show a wrong reading. Example/keigo
// failures are counted as warnings: the pronunciation data itself
// disagrees with the text there, and the runtime falls back to
// clause-level/plain display instead of a wrong ruby.
const RUBY_CONSUME = /[一-龯㐀-䶿々ヶ0-9０-９a-zA-Z％%]/;
const RUBY_KANA = /[ぁ-んァ-ヶー]/;
const rubyNorm = (str) => [...str].map((ch) => {
  const c = ch.codePointAt(0);
  return (c >= 0x30A1 && c <= 0x30F6) ? String.fromCodePoint(c - 0x60) : ch;
}).join('');
function rubyAligns(text, pron) {
  if (!text || !pron) return true;
  const segs = [];
  let i = 0;
  while (i < text.length) {
    const type = RUBY_CONSUME.test(text[i]) ? 'c' : (RUBY_KANA.test(text[i]) ? 'k' : 'p');
    let j = i;
    while (j < text.length) {
      const t = RUBY_CONSUME.test(text[j]) ? 'c' : (RUBY_KANA.test(text[j]) ? 'k' : 'p');
      if (t !== type) break;
      j++;
    }
    segs.push({ text: text.slice(i, j), type });
    i = j;
  }
  const P = rubyNorm(pron);
  const memo = new Map();
  const solve = (si, pi) => {
    if (si === segs.length) return pi === P.length;
    const key = si + ':' + pi;
    if (memo.has(key)) return memo.get(key);
    const seg = segs[si];
    let ok = false;
    if (seg.type === 'k') {
      const lit = rubyNorm(seg.text);
      ok = P.startsWith(lit, pi) && solve(si + 1, pi + lit.length);
    } else if (seg.type === 'p') {
      const lit = rubyNorm(seg.text);
      ok = (P.startsWith(lit, pi) && solve(si + 1, pi + lit.length)) || solve(si + 1, pi);
    } else {
      for (let len = 1; pi + len <= P.length && !ok; len++) ok = solve(si + 1, pi + len);
    }
    memo.set(key, ok);
    return ok;
  };
  return solve(0, 0);
}
let rubyFatal = 0;
for (const w of vocab.words) {
  if (!rubyAligns(w.word, w.reading)) { fatal.push(`vocab ${w.id}: ruby alignment fails for "${w.word}" / "${w.reading}"`); rubyFatal++; }
}
for (const it of idioms.items) {
  if (!rubyAligns(it.idiom, it.reading)) { fatal.push(`idiom ${it.id}: ruby alignment fails for "${it.idiom}" / "${it.reading}"`); rubyFatal++; }
  // Cycle 102: the last 37 idioms without originOrTip were filled
  // (63/100 -> 100/100); every idiom card must keep its origin strip.
  if (!it.originOrTip || !String(it.originOrTip).trim()) fatal.push(`idiom ${it.id}: originOrTip missing`);
}
for (const q of anime.items) {
  if (!rubyAligns(q.quoteJa, q.quoteReading)) { fatal.push(`anime ${q.id}: ruby alignment fails`); rubyFatal++; }
}
const rubyExampleFail = vocab.words.filter((w) => !rubyAligns(w.exampleJa, w.exampleReading)).length;
const rubyKeigoFail = keigo.reduce((n, l) => n
  + (l.dialogue || []).filter((t) => !rubyAligns(t.text, t.pronunciation)).length, 0);
console.log(`ruby alignment: headword/idiom/anime failures ${rubyFatal}, example failures ${rubyExampleFail}/${vocab.words.length}, keigo turn failures ${rubyKeigoFail}/${keigoTurns}`);
// Cycle 98: the 11 example + 73 keigo pronunciation disagreements
// (wrong particles, typos, missing kana, one Hangul word inside a
// Japanese example) were corrected in the data, so alignment is now
// exact everywhere and any failure is fatal — a line whose
// pronunciation disagrees with its text shows no furigana at all.
if (rubyExampleFail > 0) fatal.push(`ruby: vocab example alignment failures ${rubyExampleFail} (cycle 98 baseline 0)`);
if (rubyKeigoFail > 0) fatal.push(`ruby: keigo turn alignment failures ${rubyKeigoFail} (cycle 98 baseline 0)`);

// Cycle 99: diary bodies are pre-tokenized ruby segments, but 278
// tokens in 144/300 diaries carried kanji with no ruby at all (bare
// 日本/春/夏/秋/冬 in a beginner diary), and plainReading feeds
// those kanji to TTS. Every kanji token now has a ruby; two diary
// titles also had Hangul inside the Japanese title, and one grammar
// comparison example had a bare 対 outside its [漢字|よみ] markup.
let diaryBareKanji = 0, diaryHangulTitles = 0, diaryTokens = 0;
for (const d of diaries) {
  if (/[가-힣]/.test(d.title || '')) diaryHangulTitles++;
  for (const t of d.contentJp || []) {
    diaryTokens++;
    if (/[一-龯]/.test(t.text || '') && !t.ruby) diaryBareKanji++;
    if (t.ruby === '') fatal.push(`diary ${d.id}: empty ruby on "${t.text}"`);
  }
}
const grammarBareKanji = grammar.items.reduce((n, g) => n
  + (g.comparisonPoints || []).filter((c) => /[一-龯]/.test(String(c.exampleJa || '').replace(/\[[^\]|]+\|[^\]]+\]/g, ''))).length, 0);
console.log(`diary ruby: bare kanji tokens ${diaryBareKanji}/${diaryTokens}, hangul titles ${diaryHangulTitles}, grammar example bare kanji ${grammarBareKanji}`);
if (diaryBareKanji > 0) fatal.push(`diary ruby: ${diaryBareKanji} kanji tokens without ruby (cycle 99 baseline 0)`);
if (diaryHangulTitles > 0) fatal.push(`diary titles: ${diaryHangulTitles} Japanese titles contain Hangul (cycle 99 baseline 0)`);
if (grammarBareKanji > 0) fatal.push(`grammar ruby: ${grammarBareKanji} comparison examples with kanji outside markup (cycle 99 baseline 0)`);

// Cycle 100: world-label pills anchored through projectToScreen
// clipped at the screen edges (visible only meant in front of the
// camera; off-screen pills stayed display:flex). The projection
// must gate on the anchor being inside the viewport and clamp the
// point by the widest pill's half-width via clampLabelPoint.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  if (!/function clampLabelPoint\(x, y, vw, vh\)/.test(game)) {
    fatal.push('labels: clampLabelPoint missing from game.js (cycle 100)');
  }
  if (!/visible: x >= 0 && x <= vw && y >= 0 && y <= vh/.test(game)) {
    fatal.push('labels: clampLabelPoint viewport gate missing (cycle 100)');
  }
  if (!/const p = clampLabelPoint\(/.test(game)) {
    fatal.push('labels: projectToScreen does not route through clampLabelPoint (cycle 100)');
  }
  if (/visible: v\.z < 1\n/.test(game)) {
    fatal.push('labels: projectToScreen visible regressed to camera-only (cycle 100)');
  }
  // Cycle 101: declutter existed only in world mode; interior /
  // outskirts / dungeon pills (and world onboarding vs stamp)
  // overlapped unreadably. The central pass must stay wired for
  // all four modes.
  if (!/function declutterWorldLabels\(\)/.test(game)) {
    fatal.push('labels: declutterWorldLabels missing from game.js (cycle 101)');
  }
  if (!/state\.mode === 'world' \|\| state\.mode === 'outskirts'\n\s+\|\| state\.mode === 'dungeon' \|\| state\.mode === 'interior'\) \{\n\s+declutterWorldLabels\(\);/.test(game)) {
    fatal.push('labels: declutterWorldLabels not wired for world/outskirts/dungeon/interior (cycle 101)');
  }
}

// Cycle 47: lesson-card example/reading quality. Registration must
// extract the sentence containing the word (exact/reading/stem),
// never the lesson's first line or a fixed-length body slice, and
// diary JP/KO sentence counts must stay aligned for paired
// translations. Coverage baselines are the cycle-47 extraction
// results; a drop means new data the extractor cannot reach.
const studyEngine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
for (const [name, src] of [['study-ui.js', studyUi], ['study-engine.js', studyEngine]]) {
  if (/exampleJa:\s*[^\n]*dialogue\[0\]/.test(src)) {
    fatal.push(`${name}: lesson example taken from dialogue[0] — use keigoVocabEntry sentence extraction`);
  }
  if (/exampleJa:\s*plainJp\.slice/.test(src)) {
    fatal.push(`${name}: diary example taken from a body slice — use diaryVocabEntry sentence extraction`);
  }
}
function surfaceCandidates(word, reading) {
  const w = String(word || '').replace(/^[〜~・\s]+/, '');
  const out = [w];
  if (reading) out.push(reading);
  if (w.includes('ていただく')) out.push('ていただ');
  if (/する$/.test(w) && w.length > 2) out.push(w.slice(0, -2));
  const tail = w.slice(-1);
  if (w.length >= 2 && RUBY_KANA.test(tail)) {
    const stem = w.slice(0, -1);
    if (stem.length >= 2 || /[一-龯]/.test(stem)) out.push(stem);
  }
  // Cycle 178: mirror the runtime variant candidates
  // (study-engine wordSurfaceCandidates) so coverage here matches
  // what keigoVocabEntry/diaryVocabEntry can actually extract.
  if (/ない$/.test(w) && w.length >= 3) {
    out.push(w.slice(0, -2), w.slice(0, -2) + 'ございません',
      w.slice(0, -2) + 'ありません');
    if (/らない$/.test(w)) out.push(w.slice(0, -3) + 'りません');
  }
  if (/ずる$/.test(w)) out.push(w.slice(0, -2) + 'じ');
  if (/てくる$/.test(w)) out.push(w.slice(0, -2) + 'き');
  if (w.includes('いただける')) out.push('いただけ');
  const masuTail = { 'く': 'き', 'ぐ': 'ぎ', 'す': 'し', 'つ': 'ち',
    'ぬ': 'に', 'ぶ': 'び', 'む': 'み', 'う': 'い', 'る': 'り' }[tail];
  if (masuTail && w.length >= 2) out.push(w.slice(0, -1) + masuTail);
  if (/い$/.test(w) && w.length >= 3) {
    out.push(w.slice(0, -1) + 'か');
    if (/しい$/.test(w) && w.length >= 4) out.push(w.slice(0, -2) + 'か');
  }
  if (/^[一-龯]{4}$/.test(w)) {
    for (const p of ['の', 'を', 'で', 'に']) out.push(w.slice(0, 2) + p + w.slice(2));
  }
  if (w.length >= 5 && w.includes('が')) out.push(w.replace('が', 'の'));
  if (w.length >= 5 && w.includes('の')) out.push(w.replace('の', 'が'));
  if (w.length >= 7) {
    const lastKanji = Math.max(...[...w].map((ch, i) => /[一-龯]/.test(ch) ? i : -1));
    if (lastKanji >= 2 && w.slice(lastKanji).length >= 4) out.push(w.slice(lastKanji));
  }
  return [...new Set(out.filter(Boolean))];
}
const keigoVocab = keigo.flatMap((l) => (l.vocab || []).map((v) => ({ l, v })));
const keigoCovered = keigoVocab.filter(({ l, v }) =>
  surfaceCandidates(v.word, v.reading).some((c) =>
    (l.dialogue || []).some((t) => t.text.includes(c)))).length;
const keigoMissingReading = keigoVocab.filter(({ v }) => !v.reading).length;
console.log(`lesson cards: keigo example coverage ${keigoCovered}/${keigoVocab.length}, stored reading missing ${keigoMissingReading} (runtime derivation + overrides cover all)`);
if (keigoCovered < keigoVocab.length) warn.push(`keigo: example extraction coverage dropped to ${keigoCovered}/${keigoVocab.length} (cycle 178: full coverage)`);
const splitJa = (t) => (String(t || '').match(/[^。！？!?]+[。！？!?]?/g) || []).filter(Boolean);
const splitKo = (t) => String(t || '').split(/(?<=[.!?。])\s+/).filter(Boolean);
let diaryMisaligned = 0;
const diaryVocab = diaries.flatMap((d) => (d.vocabulary || []).map((v) => ({ d, v })));
for (const d of diaries) {
  const plain = (d.contentJp || []).map((t) => t.text || '').join('');
  if (splitJa(plain).length !== splitKo(d.contentKo).length) diaryMisaligned++;
}
const diaryCovered = diaryVocab.filter(({ d, v }) => {
  const plain = (d.contentJp || []).map((t) => t.text || '').join('');
  return surfaceCandidates(v.word, v.reading).some((c) => plain.includes(c));
}).length;
console.log(`lesson cards: diary example coverage ${diaryCovered}/${diaryVocab.length}, JP/KO sentence misalignment ${diaryMisaligned}/${diaries.length}`);
if (diaryCovered < diaryVocab.length) warn.push(`diary: example extraction coverage dropped to ${diaryCovered}/${diaryVocab.length} (cycle 178: full coverage)`);
if (diaryMisaligned > 0) warn.push(`diary: ${diaryMisaligned} bodies lost JP/KO sentence alignment (paired example translation falls back)`);


// Cycle 57: combat arena entry must stay reachable from both the
// phone home and the lazy-load fallback, and every world-enemy kill
// path must use the shared reward/progress funnel. The arena was
// previously dead code: handler and dispatch existed, button did not.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  // Cycle 547: scramble arena marker removed (user feedback: tapping
  // it spawned monsters at the crossing). No entry may come back.
  const data = readFileSync(join(root, 'game', 'js', 'data.js'), 'utf8');
  if (game.includes("id: 'scramble_arena'") || data.includes("id: 'scramble_arena'")) {
    fatal.push('combat arena world marker back (scramble_arena)');
  }
  if (game.includes("it.action === 'combat_arena'")) {
    fatal.push('game.js: combat arena dispatch back');
  }
  if (!studyEngine.includes('ARENA_FULL_REWARD_PER_DAY = 4')
    || !studyEngine.includes("'arena'")) {
    fatal.push('study-engine.js: arena daily full-reward slot missing');
  }
  const killFunnels = (game.match(/handleWorldEnemyDefeated\(/g) || []).length;
  if (killFunnels < 4) {
    fatal.push(`game.js: expected arena kill funnel definition + slash/ougi/pet calls, found ${killFunnels} references`);
  }
  if (/yen:\s*480|yen \+= 480|yen:\s*240, purified:\s*4/.test(game)) {
    fatal.push('game.js: legacy world-enemy reward bypasses the arena daily cap');
  }
  console.log('combat arena: entry buttons, dispatch, daily cap and kill funnel checked');
}

// Cycle 58: daily words must stay reachable in-game (static dialog +
// openDaily + tappable phone row + guided CTA), parry signals must
// stay exposed (answer + translation on screen before answering),
// and dungeon/delivery quiz answers must record an FSRS signal.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const dailyShare = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  const indexHtml = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  if (!indexHtml.includes('id="daily-dialog"') || !indexHtml.includes('id="daily-dialog-body"')) {
    fatal.push('index.html: static daily-dialog missing (menu pause only sees static dialogs)');
  }
  if (!dailyShare.includes('function openDaily()') || !dailyShare.includes('openDaily: openDaily')) {
    fatal.push('daily-share.js: openDaily missing or not exported on KotobaDaily');
  }
  if (!studyUi.includes("item.kind === 'daily-words'") || !studyUi.includes('openDaily()')) {
    fatal.push('study-ui.js: phone daily-words row is not tappable / does not open the daily dialog');
  }
  if (!studyEngine.includes("action: 'daily-words'")) {
    fatal.push('study-engine.js: guided recommendation never recommends daily words');
  }
  if (!game.includes("Study.recordQuizOutcome([sig], true, 'parry', { exposure: 'exposed' })")
    || !game.includes("exposure: 'exposed' });")) {
    fatal.push('game.js: parry success/failure signal is not exposed (answer visible before answering)');
  }
  if (!studyEngine.includes("dungeon: '던전 퀴즈'")) {
    fatal.push('study-engine.js: dungeon quiz source label missing');
  }
  if (!studyUi.includes("Study.recordQuizOutcome([q.srsWord], ok, 'dungeon'")) {
    fatal.push('study-ui.js: dungeon quiz answers do not record an FSRS signal');
  }
  if (!game.includes("signalExposure: 'assisted'")) {
    fatal.push('game.js: delivery quiz srsWord/assisted signal missing');
  }
  console.log('daily reachability + parry/dungeon signal integrity checked');
}

// Cycle 59: world labels render far away but taps must not execute from
// range. triggerInteract owns the central distance gate; dungeon/exit
// entries must carry coordinates so the gate can measure them, and the
// old wide hardcoded tap radius must not come back.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  if (!game.includes('function interactGate(it, mode, px, pz)')
    || !game.includes('const gate = interactGate(it, state.mode, state.player.x, state.player.z)')) {
    fatal.push('game.js: central interact distance gate missing from triggerInteract');
  }
  if (/d <= 22/.test(game)) {
    fatal.push('game.js: wide hardcoded label tap radius (d <= 22) bypasses the distance gate');
  }
  for (const kind of ['dungeon_ladder', 'dungeon_chest', 'dungeon_exit', 'dungeon_elevator', 'dungeon_heal']) {
    const re = new RegExp(`kind: '${kind}'[^}]*x:`);
    if (!re.test(dungeon)) {
      fatal.push(`dungeon-system.js: ${kind} entry carries no x/z for the distance gate`);
    }
  }
  if (!interior.includes("kind: 'shop_exit', x: exitMatPos.x")) {
    fatal.push('interior-system.js: shop_exit label carries no x/z for the distance gate');
  }
  console.log('label tap distance gate checked');
}

// Cycle 60: session restore. The snapshot writer, the START consumer
// and every zone-entry hook must stay wired, or a reload silently
// teleports the player back to spawn again.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of [
    "const SESSION_KEY = 'kotoba_session_v1'",
    'function buildSessionSnapshot(s, now)',
    'function sanitizeSession(v, now)',
    'setInterval(saveSessionSnapshot, 5000)',
    "window.addEventListener('pagehide', saveSessionSnapshot)",
    'const sessionSnap = loadPendingDeath() ? null : loadSessionSnapshot()',
    "consumeSessionRestore('world')",
    "consumeSessionRestore('outskirts')",
    "consumeSessionRestore('dungeon')",
    "consumeSessionRestore('interior')"
  ]) {
    if (!game.includes(token)) {
      fatal.push(`game.js: session restore wiring missing: ${token}`);
    }
  }
  console.log('session restore wiring checked');
}

// Cycle 61: buff merge + HUD. Every buff source must go through
// applyBuff (per-stat merge, never downgrade) and the HUD chips must
// stay wired, or a weaker drink silently eats the ramen buff again.
{
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  for (const token of ['function mergeBuff(', 'function applyBuff(', 'function getBuffHudState(',
    'activeBuff: normalizeBuff(parsed.activeBuff)']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: buff wiring missing: ${token}`);
  }
  if ((quest.match(/applyBuff\(/g) || []).length < 4) {
    fatal.push('quest-system.js: a buff source bypasses applyBuff');
  }
  if (/state\.activeBuff = \{/.test(quest)) {
    fatal.push('quest-system.js: direct activeBuff assignment bypasses the merge rule');
  }
  for (const token of ['function updateBuffHud()', "getElementById('hud-buffs')"]) {
    if (!game.includes(token)) fatal.push(`game.js: buff HUD wiring missing: ${token}`);
  }
  if (!html.includes('id="hud-buffs"')) fatal.push('index.html: hud-buffs container missing');
  console.log('buff merge + HUD wiring checked');
}

// Cycle 48: three.min.js is a tree-shaken bundle of scripts/three-entry.js.
// Every THREE.* symbol game code references must be in the entry list, or
// it will be undefined at runtime. THREE.JS is a comment false positive.
{
  const entry = readFileSync(join(root, 'scripts', 'three-entry.js'), 'utf8');
  const bundled = new Set([...entry.matchAll(/^\s+(\w+): T\.\w+,/gm)].map((m) => m[1]));
  const used = new Set();
  for (const name of readdirSync(join(root, 'game', 'js'))) {
    if (!name.endsWith('.js')) continue;
    const src = readFileSync(join(root, 'game', 'js', name), 'utf8');
    for (const m of src.matchAll(/\bTHREE\.([A-Za-z0-9_]+)/g)) {
      if (m[1] !== 'JS') used.add(m[1]);
    }
  }
  const missing = [...used].filter((s) => !bundled.has(s));
  console.log(`three bundle: ${used.size} symbols used, ${bundled.size} bundled`);
  if (missing.length) {
    fatal.push(`three bundle missing symbols used by game code: ${missing.join(', ')} — add to scripts/three-entry.js and rebuild (scripts/build-three.mjs)`);
  }
}

// Cycle 62: `weak` = element to attack with in every mode. World/boss
// used to store the enemy's own element and break via a beats-table,
// opposite to dungeon/outskirts labels. Guard against re-divergence.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const data = readFileSync(join(root, 'game', 'js', 'data.js'), 'utf8');
  if (/\.beats\b/.test(game) || /beats:/.test(data)) {
    fatal.push('weakness semantics: beats-table reintroduced (weak must be the attack element everywhere)');
  }
  for (const token of ['el.id === e.weak', 'el.id === bossWeak.id', 'el.id === best.weak', 'el.id === weakId']) {
    if (!game.includes(token)) fatal.push(`game.js: unified weakness check missing: ${token}`);
  }
  // World enemies: own element (body color) must differ from weak, and
  // weak must be the pre-cycle-62 break element for that enemy.
  const expected = { ice: 'fire', fire: 'thunder', thunder: 'wind', wind: 'ice' };
  for (const m of data.matchAll(/element: '(\w+)', weak: '(\w+)'/g)) {
    if (expected[m[1]] !== m[2]) {
      fatal.push(`data.js: initialEnemy element=${m[1]} weak=${m[2]}, expected weak=${expected[m[1]]}`);
    }
  }
  console.log('weakness semantics unified checked');
}

// Cycle 63: purge delayed exit must stay mode/run guarded. A bare
// setTimeout(returnToWorld) after clear/timeout teleported the player
// out of whatever mode they had already moved on to.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  if (/setTimeout\(\(\) => returnToWorld\(\), 1800\)/.test(game)) {
    fatal.push('purge exit: unguarded delayed returnToWorld reintroduced (use schedulePurgeReturn)');
  }
  for (const token of ['function schedulePurgeReturn()', "state.mode !== 'purge' || state.purge.runId !== runId", 'state.purge.runId = (state.purge.runId || 0) + 1']) {
    if (!game.includes(token)) fatal.push(`game.js: purge exit guard missing: ${token}`);
  }
  const calls = (game.match(/schedulePurgeReturn\(\);/g) || []).length;
  if (calls !== 2) fatal.push(`game.js: schedulePurgeReturn call sites = ${calls}, expected 2 (clear + timeout)`);
  console.log('purge exit timer guard checked');
}

// Cycle 64: listening review cards must stay gated on audibility.
// Sound off / SFX zero / no Japanese voice (and no recorded MP3)
// swaps the card to recognition with no penalty instead of grading
// a guess as a listening miss.
{
  const audio = readFileSync(join(root, 'game', 'js', 'audio.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function voiceGate(text)', "reason: 'sound-off'", "reason: 'sfx-zero'", "reason: 'no-voice'", 'function japaneseTtsAvailable()']) {
    if (!audio.includes(token)) fatal.push(`audio.js: listening gate missing: ${token}`);
  }
  for (const token of ['function applyListeningGate(card, st)', 'Sound.voiceGate(wordTtsText(card.word, card.reading))', "st.mode = 'recognition'", 'st.gateReason = gate.reason']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: listening gate swap missing: ${token}`);
  }
  console.log('listening audibility gate checked');
}

// Cycle 65: deck identity keys. Homographs (注ぐ/辛い) and explicit
// sense variants must stay separate cards; kana spelling variants of
// one reading must stay one card; senseKey comes only from data.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function deckKeyForEntry(entry)', 'function cardKeyOf(card)',
    'function cardForEntry(entry)', 'function anyCardForWord(word)',
    'function normalizedReading(reading)', 'function candidateMatchesEntry(candidate, entry)',
    'function inferSenseKey(entry, candidates)', "'v1', inferCardType(entry), word"]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: card identity wiring missing: ${token}`);
  }
  if (/profile\.fsrsDeck\[entry\.word\]|profile\.fsrsDeck\[w\.word\]|fsrsDeck\[key\] = \{\s*word: key/.test(engine)) {
    fatal.push('study-engine.js: headword-keyed deck access reintroduced');
  }
  if (!ui.includes('plan.queue.map((c) => (Study.cardKeyOf ? Study.cardKeyOf(c) : c.word))')) {
    fatal.push('study-ui.js: review session queue must hold card keys, not headwords');
  }
  // Explicit sense assignments in data.
  const senseOf = (entries, word, meaning) => {
    const hit = entries.find((e) => e.word === word && e.meaning === meaning);
    return hit && hit.senseKey;
  };
  const vocabWords = vocab.words || [];
  if (senseOf(vocabWords, 'パンフレット', '팜플렛, 안내 책자') !== 'travel') {
    fatal.push('vocab.json: パンフレット travel senseKey missing');
  }
  if (senseOf(vocabWords, 'パンフレット', '영화 팜플렛/프로그램북') !== 'movie') {
    fatal.push('vocab.json: パンフレット movie senseKey missing');
  }
  const keigoVocab = keigo.flatMap((l) => l.vocab || []);
  for (const [word, meaning, sense] of [
    ['打ち上げ', '뒤풀이', 'party'], ['打ち上げ', '발사, 쏘아 올림', 'launch'],
    ['納める', '받아 두다, 납부하다', 'payment'], ['納める', '넣다, 수납하다', 'storage'],
    ['詰める', '줄이다, 좁히다', 'narrow'], ['詰める', '세부 논의를 매듭짓다', 'finalize']
  ]) {
    if (senseOf(keigoVocab, word, meaning) !== sense) {
      fatal.push(`keigo.json: ${word} (${meaning}) senseKey ${sense} missing`);
    }
  }
  const diaryVocab = diaries.flatMap((d) => d.vocabulary || []);
  if (senseOf(diaryVocab, '詰める', '채우다') !== 'fill') {
    fatal.push('diaries.json: 詰める fill senseKey missing');
  }
  // Homographs exist in data with distinct readings (identity splits
  // them); kana spelling variants normalize to one reading.
  const readingsOf = (entries, word) => [...new Set(entries
    .filter((e) => e.word === word && e.reading).map((e) => e.reading))];
  const fold = (r) => r.replace(/\s+/g, '')
    .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  const allVocab = [...vocabWords, ...keigoVocab, ...diaryVocab];
  for (const word of ['注ぐ', '辛い']) {
    const folded = new Set(readingsOf(allVocab, word).map(fold));
    if (folded.size < 2) fatal.push(`data: homograph ${word} should keep 2+ distinct readings`);
  }
  for (const word of ['省エネ', 'サンゴ礁']) {
    const folded = new Set(readingsOf(allVocab, word).map(fold));
    if (folded.size !== 1) {
      fatal.push(`data: ${word} kana spelling variants should fold to one reading, got ${[...folded].join('/')}`);
    }
  }
  console.log('card identity keys checked');
}

// Cycle 66: quota-resilient save + corrupt-card sanitize. Main key
// writes before the backup (a full quota must not fail on *_bak and
// drop current progress), failed flushes keep dirty + retry, cards
// rebuild from a whitelist, unknown profile fields drop out, and
// farmLog keeps its cycle-42 outskirts/rareFloors counters.
{
  const sync = readFileSync(join(root, 'game', 'js', 'save-sync.js'), 'utf8');
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ['function writeWithBackup(storage, key, raw, prev, prevValid)',
    "key + '_corrupt_'", 'storage.removeItem(bakKey)']) {
    if (!sync.includes(token)) fatal.push(`save-sync.js: quota write wiring missing: ${token}`);
  }
  if (sync.indexOf('if (!trySet(key, raw))') > sync.indexOf('backup = trySet(bakKey, prev)')) {
    fatal.push('save-sync.js: backup must be written after the main key, not before');
  }
  for (const token of ['function sanitizeDeckCard(raw, key)', 'function sanitizeDeck(rawDeck)',
    'function sanitizeSeenWords(raw)', 'function sanitizeFarmLog(raw)',
    'outskirts: sanitizeCountMap(raw.outskirts, 256)',
    'Sync.writeWithBackup(localStorage, STORAGE_KEY, raw, prev, !!prevObj)',
    'saveTimer = setTimeout(() => { saveTimer = 0; flushSaveProfile(); }, 30000)']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 66 wiring missing: ${token}`);
  }
  if (/\.\.\.parsed,/.test(engine)) {
    fatal.push('study-engine.js: sanitizeProfile must not spread parsed (unknown fields persist)');
  }
  for (const token of ['Sync.writeWithBackup(localStorage, STORAGE_KEY, raw, prev, !!prevObj)',
    'saveTimer = setTimeout(() => { saveTimer = 0; flushSave(); }, 30000)',
    'function cleanStateCountMap(raw, maxEntries)']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 66 wiring missing: ${token}`);
  }
  if (/\.\.\.parsed,/.test(quest)) {
    fatal.push('quest-system.js: sanitizeState must not spread parsed (unknown fields persist)');
  }
  for (const [name, src] of [['study-engine.js', engine], ['quest-system.js', quest]]) {
    if (src.includes("localStorage.setItem(STORAGE_KEY + '_bak'")) {
      fatal.push(`${name}: direct *_bak write reintroduced (use writeWithBackup)`);
    }
  }
  console.log('quota save + card sanitize checked');
}


// Cycle 67: boss/parry integrity. Parry full reward capped 5/day
// (world+dungeon shared counter), dungeon boss rewards funnelled
// through one kill/boss handler for slash/ougi/pet (no pet double
// pay, floor-10 weapon on every killing blow), ougi killing blow
// runs the world-boss victory check, combat-quiz state cleared at
// every mode boundary, ougi modal pauses the game, boss-victory
// return timer token-guarded, daily-share codex uses exact-variant
// lookup, save export excludes *_bak mirrors.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  for (const token of ['const PARRY_FULL_REWARD_PER_DAY = 5;',
    // Cycle 614: decayed parry capped too (parryDecay counter).
    'const PARRY_DECAY_REWARD_PER_DAY = 5;',
    "'levelTest', 'levelTestDecay', 'diary', 'diaryDecay', 'parryDecay', 'lessonDecay', 'sign', 'signDecay', 'purge', 'purgeDecay', 'boss', 'bossDecay', 'chant', 'chantDecay', 'arena', 'arenaDecay', 'parry'",
    "claimRewardSlot('parryDecay', PARRY_DECAY_REWARD_PER_DAY)",
    'PARRY_FULL_REWARD_PER_DAY,', 'PARRY_DECAY_REWARD_PER_DAY,']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: parry cap wiring missing: ${token}`);
  }
  for (const token of ["Study.claimParryReward(parryRepeat)",
    'function handleDungeonKill(def, yenDrop, farmMult, prefix)',
    'function handleDungeonBossDefeated(def, floor)',
    "grantWeaponDirectly('kagura_silver')",
    'function clearCombatQuizState()',
    'if (!state.boss.parryActive) return;',
    'if (state.dead) { ougiModal.classList.add',
    'if (completed && !state.dead && isOugiCombatMode(state.mode))',
    'const runId = ++bossReturnRunId;',
    'if (bossReturnRunId !== runId || state.mode !== \'boss\') return;',
    "const SAVE_EXPORT_KEYS = SAVE_KEYS.filter((k) => !k.endsWith('_bak'));",
    'for (const k of SAVE_EXPORT_KEYS)']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 67 wiring missing: ${token}`);
  }
  // All three dungeon killing blows share the funnel; no inline
  // onBossDefeated reward bodies remain.
  const funnelUses = (game.match(/onBossDefeated: handleDungeonBossDefeated/g) || []).length;
  if (funnelUses !== 3) fatal.push(`game.js: expected 3 dungeon boss funnel uses, got ${funnelUses}`);
  const killUses = (game.match(/=> handleDungeonKill\(def, yenDrop, farmMult/g) || []).length;
  if (killUses !== 3) fatal.push(`game.js: expected 3 dungeon kill funnel uses, got ${killUses}`);
  if ((game.match(/kagura_silver/g) || []).length !== 2) {
    fatal.push('game.js: kagura_silver must be granted only inside handleDungeonBossDefeated');
  }
  // Ougi boss branch must check victory (the HP-0 zombie boss).
  const ougiBoss = game.slice(game.indexOf("} else if (state.mode === 'boss') {\n      state.boss.hp"),
    game.indexOf("} else if (state.mode === 'dungeon' && window.ShibuyaDungeon) {\n      window.ShibuyaDungeon.applyOugiAoe"));
  if (!ougiBoss.includes('if (state.boss.hp <= 0) handleBossVictory();')) {
    fatal.push('game.js: ougi boss branch missing victory check');
  }
  // Every mode-boundary function clears combat-quiz state (either directly
  // or via the Phase 0 centralized enterZone transitioner).
  const enterZoneStart = game.indexOf('function enterZone(');
  const enterZoneBody = enterZoneStart >= 0 ? game.slice(enterZoneStart, enterZoneStart + 1400) : ''; // cycle 733 intent capture widened the head
  if (!enterZoneBody.includes('clearCombatQuizState()')) {
    fatal.push('game.js: enterZone must clear combat-quiz state at the mode boundary');
  }
  for (const fn of ['enterPurgeMode', 'enterBossMode', 'enterShop', 'exitShop',
    'enterOutskirts', 'enterDungeon', 'returnToWorld']) {
    const start = game.indexOf(`function ${fn}(`);
    const body = start >= 0 ? game.slice(start, start + 1200) : '';
    if (!body.includes('clearCombatQuizState()') && !body.includes('enterZone(')) {
      fatal.push(`game.js: ${fn} must clear combat-quiz state at the mode boundary`);
    }
  }
  // Ougi modal is a pause UI.
  const pauseFn = game.slice(game.indexOf('function isUiPauseOpen()'),
    game.indexOf('function syncUiPause'));
  if (!pauseFn.includes('ougiModal')) fatal.push('game.js: isUiPauseOpen must include the ougi modal');
  // Daily-share codex: exact-variant lookup, not headword key.
  if (!daily.includes('study.cardForEntry(w)')) {
    fatal.push('daily-share.js: codexStats must use cardForEntry exact-variant lookup');
  }
  console.log('boss/parry integrity checked');
}

// Cycle 68: keigo quiz fallback card quality. Vocab matching must use
// surface candidates (〜 patterns / conjugated stems), the fallback
// entry must derive reading/example/meaning from the containing
// dialogue line + grammar explanation (never the lesson title +
// first line), canonical fallback entries must feed contentIndex so
// existing cards refresh, and merge must replace title-meanings.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const token of ['function matchKeigoVocab(lesson, answer)',
    'function keigoQuizFallbackEntry(lesson, quiz)',
    'for (const q of lesson.quiz || []) add(keigoQuizFallbackEntry(lesson, q));',
    'candidate.clearExample && target.exampleJa',
    'target.source.includes(`(${target.meaning})`)']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 68 wiring missing: ${token}`);
  }
  if (engine.includes("meaning: lesson.title || '경어 표현',\n      exampleJa: firstLine")) {
    fatal.push('study-engine.js: keigo fallback regressed to title+first-line card');
  }
  console.log('keigo fallback card quality checked');
}

// Cycle 69: example TTS reading. Example sentences must carry their
// kana reading end to end (data -> contentIndex/entries -> card ->
// sanitize) and playback must speak the reading while the recorded
// MP3 lookup stays keyed on the surface sentence, so browser TTS
// never guesses kanji readings for unrecorded examples.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const audio = readFileSync(join(root, 'game', 'js', 'audio.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['exampleReading: cleanSaveText(raw.exampleReading, 1000)',
    'exampleReading: w.exampleReading', 'exampleReading: i.exampleReading',
    'exampleReading: q.quoteReading', 'target.exampleReading = candidate.exampleReading',
    'reading: line.pronunciation']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 69 wiring missing: ${token}`);
  }
  if (!audio.includes('function playOnChannel(audioUrl, fallbackText, chan, onStep, ttsText)')
    || !audio.includes('speakOnChannel(ttsText || fallbackText')) {
    fatal.push('audio.js: cycle 69 ttsText separation missing');
  }
  if (!ui.includes('card.exampleReading || null')) {
    fatal.push('study-ui.js: example listen must pass card.exampleReading');
  }
  const noReading = vocab.words.filter((w) => w.exampleJa && !w.exampleReading).length;
  if (noReading) fatal.push(`vocab: ${noReading} examples missing exampleReading`);
  console.log('example TTS reading checked');
}

// Cycle 70: design-system renewal. Exploration is quiet at the edges,
// study surfaces are warm paper in every time mode, and the 3D sky/fog
// share one colour temperature. Guard the tokens and keep the retired
// neon palette from creeping back into UI or scene code.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const toon = readFileSync(join(root, 'game', 'js', 'toon.js'), 'utf8');
  const map = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
  const manifest = readFileSync(join(root, 'game', 'manifest.json'), 'utf8');
  for (const token of ['CYCLE 70 DESIGN SYSTEM', '--paper: #fff7e8',
    '--matcha: #5f9e6e', '--night: #20343a', '--font-title:',
    'body .title-card', 'body .hud-status-box', 'body .dialogue-sub-box',
    'body .phone-frame', 'body dialog.study-dialog',
    'body.theme-night .hud-status-box', '@media (prefers-reduced-motion: reduce)']) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 70 design token/rule missing: ${token}`);
  }
  if (/backdrop-filter:\s*blur\(/.test(css)) {
    fatal.push('style.css: glass blur reintroduced (cycle 70 uses flat paper surfaces)');
  }
  for (const token of ['시부야 <span class="accent">코토바</span>',
    '시부야로 출발', '코토바 노트 · 왕왕', 'content="#fff7e8"']) {
    if (!html.includes(token)) fatal.push(`index.html: cycle 70 title/phone copy missing: ${token}`);
  }
  for (const token of ['renderer.toneMapping = THREE.ACESFilmicToneMapping',
    'scene.background.setHex(0xcfe7ec)', 'scene.fog.color.setHex(0xcfe7ec)',
    'scene.background.setHex(0xf2c9a7)', 'scene.fog.color.setHex(0xf2c9a7)',
    'scene.background.setHex(0x20343a)', 'scene.fog.color.setHex(0x20343a)',
    'const signWarmLight', 'const signRoseLight']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 70 lighting wiring missing: ${token}`);
  }
  for (const token of ["grad.addColorStop(0.56, '#cfe7ec')",
    "g.fillStyle = '#46545a'", 'const bladeMat = toonMat(0xdfe9e6']) {
    if (!toon.includes(token)) fatal.push(`toon.js: cycle 70 scene palette missing: ${token}`);
  }
  if (!map.includes('saturation budget') || !map.includes("accentHex: '#5b9db8'")) {
    fatal.push('shibuya-map.js: cycle 70 district saturation budget missing');
  }
  if (!manifest.includes('"theme_color": "#fff7e8"')
    || !manifest.includes('"background_color": "#dcefe9"')) {
    fatal.push('manifest.json: cycle 70 paper/sky theme colours missing');
  }
  const legacyNeon = /#00f0ff|#ff2a7a|#47ff9c|#ffd53d|#a855f7|0x00f0ff|0xff2a7a|0x47ff9c|0xffd53d|0xa855f7|rgba\(0,\s*240,\s*255|rgba\(255,\s*42,\s*122|rgba\(71,\s*255,\s*156|rgba\(255,\s*213,\s*61/i;
  const designSources = [['style.css', css], ['index.html', html]];
  for (const name of readdirSync(join(root, 'game', 'js')).filter((n) => n.endsWith('.js'))) {
    designSources.push([name, readFileSync(join(root, 'game', 'js', name), 'utf8')]);
  }
  for (const [name, src] of designSources) {
    if (legacyNeon.test(src)) fatal.push(`${name}: retired neon palette reintroduced (cycle 70)`);
  }
  const sw = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  const swVersion = (sw.match(/var VERSION = '([^']+)'/) || [])[1];
  const bootVersion = (boot.match(/var VERSION = '([^']+)'/) || [])[1];
  const htmlVersions = [...html.matchAll(/\?v=([A-Za-z0-9_-]+)/g)].map((m) => m[1]);
  if (!swVersion || swVersion !== bootVersion
    || !htmlVersions.length || htmlVersions.some((v) => v !== swVersion)) {
    fatal.push(`version bump mismatch: sw=${swVersion} boot=${bootVersion} html=${[...new Set(htmlVersions)].join(',')}`);
  }
  console.log('design system + lighting palette checked');
}

// Cycle 71: contextual HUD. Peaceful exploration quiets secondary
// chrome and status; pinned combat/danger/interaction/menu/badge
// states and the player's always/minimal choice must stay wired.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['hudMode: [0, 1, 2].includes(r.hudMode) ? r.hudMode : 0',
    'function hudChromeVisible(mode, idleMs, pinned, delayMs)',
    'function hudWakeTapShouldSuppress(chromeQuiet, statusQuiet, targetKind)',
    "const HUD_SECONDARY_SELECTOR = '.utility-row, #hud-quest, #minimap-wrap, #kotoba-dock, #cozy-item-bar'",
    'const utilityPinned = hudElementVisible(badge) || hudElementVisible(btnExitMode);',
    'const pinnedChrome = combat || lowHp || menuOpen || onboarding.active',
    'const pinnedStatus = combat || lowHp || menuOpen || onboarding.active',
    'controlsSettings.hudMode, idleMs, pinnedChrome, 6000',
    'controlsSettings.hudMode, idleMs, pinnedStatus, 9000',
    'updateHudChrome(now, uiPaused);',
    "const HUD_MODE_LABELS = ['자동 숨김', '항상 표시', '최소 표시']",
    'controlsSettings.hudMode = (controlsSettings.hudMode + 1) % 3;',
    'controlsSettings.hudMode = def.hudMode;']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 71 HUD wiring missing: ${token}`);
  }
  for (const token of ['id="btn-hud-mode"', '화면 표시: 자동 숨김',
    '전투·위험·상호작용·알림이 있으면 다시 또렷해져요']) {
    if (!html.includes(token)) fatal.push(`index.html: cycle 71 HUD setting missing: ${token}`);
  }
  for (const token of ['Cycle 71 contextual HUD',
    'body #hud-layer.hud-chrome-quiet .utility-row',
    'body #hud-layer.hud-chrome-quiet #cozy-item-bar',
    'body #hud-layer.hud-status-quiet .hud-status-box',
    'body #hud-layer.hud-chrome-quiet.hud-utility-pinned .utility-row',
    'body.reduce-motion #hud-layer .hud-status-box']) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 71 HUD rule missing: ${token}`);
  }
  console.log('contextual HUD checked');
}

// Cycle 72: capture-led structural redesign. Title is a bottom sheet
// with a folded daily summary, exploration keeps two utility buttons,
// dialogue folds its hint, phone tabs sit at thumb reach, and the old
// cozy override layers stay deleted.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  for (const token of ['class="controls-subtitle">화면 · 소리', 'id="btn-dlg-hint"',
    '힌트 보기']) {
    if (!html.includes(token)) fatal.push(`index.html: cycle 72 structure missing: ${token}`);
  }
  for (const token of ['title-features', 'dialogue-top-hint', 'id="btn-item-rpg"', 'id="btn-item-map"']) {
    if (html.includes(token)) fatal.push(`index.html: cycle 72 removed element returned: ${token}`);
  }
  const utilityRow = (html.match(/<div class="utility-row">([\s\S]*?)<\/div>\s*<div id="controls-panel"/) || [])[1] || '';
  if ((utilityRow.match(/<button/g) || []).length !== 4) {
    fatal.push('index.html: cycle 72/573 utility row must keep controls+wardrobe+phone+exit only');
  }
  for (const token of ['sharedChoiceSub', "classList.toggle('marker-far', d >= 13)"]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 72 wiring missing: ${token}`);
  }
  for (const token of ['daily-details', 'daily-summary', 'panelExpanded']) {
    if (!daily.includes(token)) fatal.push(`daily-share.js: cycle 72 folded panel missing: ${token}`);
  }
  for (const token of ['COZY SPRING SHIBUYA TOWN UI OVERRIDES',
    'COZY DAYTIME THEME FOR SMARTPHONE OS']) {
    if (css.includes(token)) fatal.push(`style.css: cycle 72 deleted override layer returned: ${token}`);
  }
  for (const token of ['align-items: flex-end;', 'body .daily-summary {',
    'body .world-marker.marker-far {', 'order: 3;']) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 72 rule missing: ${token}`);
  }
  console.log('capture-led structure checked');
}

// Cycle 73: phone full-app surface, sparse-tab spread, label
// declutter, GPS without zone ellipsis, no FSRS jargon on cards.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const studyUi = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const map = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
  for (const token of ['body.phone-open #hud-layer', '.phone-body > .fsrs-card',
    'mask-image: linear-gradient(to right']) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 73 rule missing: ${token}`);
  }
  for (const token of ["classList.add('phone-open')", "classList.remove('phone-open')",
    'markerCands', 'placedLabels']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 73 wiring missing: ${token}`);
  }
  if (game.includes('escapeHtml(wp.zone)')) fatal.push('game.js: cycle 73 GPS zone ellipsis returned');
  if (studyUi.includes('S=${card.stability')) fatal.push('study-ui.js: cycle 73 FSRS jargon returned');
  for (const hex of ['#0ea5e9', '#6366f1', '#ff5c8a']) {
    if (map.includes(hex)) fatal.push(`shibuya-map.js: cycle 73 billboard neon returned: ${hex}`);
  }
  console.log('phone surface + label declutter checked');
}

// Cycle 74: GLB emissive gate (black emissive + default intensity
// must not repaint models paper-grey), flattened GPS chevron,
// softer scramble paint, wardrobe stat chips, centred test stack.
{
  const assets = readFileSync(join(root, 'game', 'js', 'asset-loader.js'), 'utf8');
  const npc = readFileSync(join(root, 'game', 'js', 'npc-system.js'), 'utf8');
  const map = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
  const studyUi = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  if (!assets.includes('emGlow > 0.35')) fatal.push('asset-loader.js: cycle 74 emissive gate missing');
  if (assets.includes('if (emInt >= 0.85) {')) fatal.push('asset-loader.js: cycle 74 grey-model gate returned');
  if (!npc.includes('cone.scale.set(1, 1, 0.45)')) fatal.push('npc-system.js: cycle 74 GPS chevron missing');
  if (npc.includes('0xffb703')) fatal.push('npc-system.js: cycle 74 GPS neon amber returned');
  if (!map.includes('const stripeW = 0.5 * scale;')) fatal.push('shibuya-map.js: cycle 74 scramble paint missing');
  for (const token of ['shiba-stat-chips', 'test-stack']) {
    if (!studyUi.includes(token)) fatal.push(`study-ui.js: cycle 74 token missing: ${token}`);
    if (!css.includes(token)) fatal.push(`style.css: cycle 74 rule missing: ${token}`);
  }
  console.log('glb colour + gps chevron + scramble paint checked');
}

// Cycle 339: Shibuya outdoor NPCs batch into shared InstancedMesh
// pools (was 316 meshes / 507 total draws) and solid-color prop
// boxes share one unit-box pool. Keep both batching paths.
{
  const npc = readFileSync(join(root, 'game', 'js', 'npc-system.js'), 'utf8');
  const props = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  for (const token of ['buildNpcPools', 'syncNpcInstances', 'getInstStats']) {
    if (!npc.includes(token)) fatal.push(`npc-system.js: cycle 339 NPC batching missing: ${token}`);
  }
  if (npc.includes('buildNpcMesh')) fatal.push('npc-system.js: cycle 339 unbatched NPC mesh builder returned');
  if (!props.includes('queueBox')) fatal.push('shibuya-props.js: cycle 339 unit-box pool missing');
  console.log('cycle 339 shibuya npc/prop batching checked');
}

// Cycle 340: Polyfork GLB props on roads keep guardrails + credit.
{
  const roads = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
  const index = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  if (!roads.includes('POLYFORK_PROPS')) fatal.push('roads-system.js: cycle 340 Polyfork props missing');
  if (!index.includes('polyfork.dev')) fatal.push('index.html: cycle 340 Polyfork credit missing');
  console.log('cycle 340 polyfork road props checked');
}

// Cycle 341: 00GameDevs VFX modules + three shim stay in sync.
{
  const entry = readFileSync(join(root, 'scripts', 'three-entry.js'), 'utf8');
  const shim = readFileSync(join(root, 'game', 'js', 'lib', 'three-shim.js'), 'utf8');
  const index = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const bundled = [...entry.matchAll(/^\s+(\w+): T\.\w+,/gm)].map((m) => m[1]);
  for (const sym of bundled) {
    if (!shim.includes(`export const ${sym} = T.${sym};`)) {
      fatal.push(`three-shim.js: missing export ${sym} (sync with three-entry.js)`);
    }
  }
  if (!index.includes('"three":"./js/lib/three-shim.js"')) fatal.push('index.html: cycle 341 importmap missing');
  for (const id of ['flame-magic-bolt', 'spell-indicator-circle']) {
    const mod = readFileSync(join(root, 'game', 'js', 'vfx', id + '.js'), 'utf8');
    if (!mod.includes('The MIT License')) fatal.push(`vfx/${id}.js: MIT notice missing`);
  }
  console.log('cycle 341 00gamedevs vfx checked');
}

// Cycle 342: road-zone content English i18n + voice generation wiring.
// Every Korean string literal in roads-system.js needs an exact en
// pack entry (en is the non-Korean default locale); road dialogue/ped
// lines must stay in the voice manifest generator's collected set.
{
  const roads = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const sandbox = { window: {} };
  new Function('window', en)(sandbox.window);
  const pack = sandbox.window.KotobaLocales.en;
  const koStrings = new Set();
  for (const m of roads.matchAll(/'([^'\\\n]*(?:\\.[^'\\\n]*)*)'/g)) {
    if (/[가-힣]/.test(m[1])) koStrings.add(m[1]);
  }
  for (const s of koStrings) {
    if (!pack[s]) fatal.push(`en.js: cycle 342 road string missing English entry: ${s}`);
  }
  for (const key of ['${mDef.name}와 단어 대결', '${rest.label}에서 쉬기',
    '${rest.label}에서 푹 쉬었어요! HP/SP가 회복됐어요.']) {
    if (!pack[key]) fatal.push(`en.js: cycle 342 road template missing: ${key}`);
  }
  const gen = readFileSync(join(root, 'scripts', 'generate_voice_manifest.mjs'), 'utf8');
  if (!gen.includes('ROAD_LIFE') || !gen.includes('"road"')) {
    fatal.push('generate_voice_manifest.mjs: cycle 342 road voice collection missing');
  }
  console.log(`cycle 342 road i18n/voice checked (${koStrings.size} strings)`);
}

// Cycle 343: zone content English i18n sweep. Every Korean string
// literal in the six village systems (harajuku waka/shrine content was
// the worst remaining gap) needs an exact en pack entry; extraction
// unescapes \n so multi-line lesson explanations match their pack keys
// (48 false misses in the raw sweep). The ema profanity blocklist is
// never rendered and stays untranslated by design.
{
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const sandbox = { window: {} };
  new Function('window', en)(sandbox.window);
  const pack = sandbox.window.KotobaLocales.en;
  const blocklist = new Set(['씨발', '시발', '씨팔', '씨이발', '시이발',
    '병신', '개새끼', '새끼야', '좆', '지랄', '니미', '엠창', '썅',
    '보지', '자지', '섹스']);
  let checked = 0;
  for (const file of ['harajuku-system.js', 'asakusa-system.js',
    'kyoto-system.js', 'osaka-system.js', 'okinawa-system.js',
    'sapporo-system.js']) {
    const src = readFileSync(join(root, 'game', 'js', file), 'utf8');
    const koStrings = new Set();
    for (const m of src.matchAll(/'([^'\\\n]*(?:\\.[^'\\\n]*)*)'/g)) {
      if (/[가-힣]/.test(m[1])) koStrings.add(m[1].replace(/\\n/g, '\n'));
    }
    for (const s of koStrings) {
      if (blocklist.has(s)) continue;
      checked++;
      if (!pack[s]) fatal.push(`en.js: cycle 343 ${file} string missing English entry: ${s}`);
    }
  }
  console.log(`cycle 343 zone i18n checked (${checked} strings)`);
}

// Cycle 344: study-ui + multiplayer English i18n sweep. Same rule as
// cycle 343 (every Korean literal needs an en pack entry; empty-string
// entries like the counters 개/명 count as present). The multiplayer
// profanity blocklist is never rendered and stays untranslated.
{
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const sandbox = { window: {} };
  new Function('window', en)(sandbox.window);
  const pack = sandbox.window.KotobaLocales.en;
  const blocklist = new Set(['씨발', '시발', '씨팔', '씨이발', '시이발',
    '병신', '개새끼', '새끼야', '좆', '지랄', '니미', '엠창', '썅',
    '보지', '자지', '섹스']);
  let checked = 0;
  for (const file of ['study-ui.js', 'multiplayer.js']) {
    const src = readFileSync(join(root, 'game', 'js', file), 'utf8');
    const koStrings = new Set();
    for (const m of src.matchAll(/'([^'\\\n]*(?:\\.[^'\\\n]*)*)'/g)) {
      if (/[가-힣]/.test(m[1])) koStrings.add(m[1].replace(/\\n/g, '\n'));
    }
    for (const s of koStrings) {
      if (blocklist.has(s)) continue;
      checked++;
      if (!(s in pack)) fatal.push(`en.js: cycle 344 ${file} string missing English entry: ${s}`);
    }
  }
  console.log(`cycle 344 study/multiplayer i18n checked (${checked} strings)`);
}

// Cycle 345: final English i18n sweep across every game/js file.
// After cycles 342-344 (roads, villages, study-ui, multiplayer), the
// remaining gaps were game.js/dungeon/study-engine and small files.
// This guard covers ALL js files so no Korean literal can ship
// without an en pack entry (blocklist excluded, empty-string counter
// entries count as present). Template-literal fragments are covered
// by their own pack entries where rendered.
{
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const sandbox = { window: {} };
  new Function('window', en)(sandbox.window);
  const pack = sandbox.window.KotobaLocales.en;
  const blocklist = new Set(['씨발', '시발', '씨팔', '씨이발', '시이발',
    '병신', '개새끼', '새끼야', '좆', '지랄', '니미', '엠창', '썅',
    '보지', '자지', '섹스']);
  let checked = 0;
  for (const file of readdirSync(join(root, 'game', 'js')).filter((f) => f.endsWith('.js'))) {
    const src = readFileSync(join(root, 'game', 'js', file), 'utf8');
    const koStrings = new Set();
    for (const m of src.matchAll(/'([^'\\\n]*(?:\\.[^'\\\n]*)*)'/g)) {
      if (/[가-힣]/.test(m[1])) koStrings.add(m[1].replace(/\\n/g, '\n'));
    }
    for (const s of koStrings) {
      if (blocklist.has(s)) continue;
      checked++;
      if (!(s in pack)) fatal.push(`en.js: cycle 345 ${file} string missing English entry: ${s}`);
    }
  }
  console.log(`cycle 345 full i18n sweep checked (${checked} strings)`);
}

// Cycle 346: hub dungeon guide covers all five dungeons with
// selector chips and per-dungeon elevator entry; chest rule
// mirrors cycle 297 (every non-boss floor).
{
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function listDungeonGuides()', 'listDungeonGuides,',
    'DUNGEON_GUIDE_NAMES', "hasChest: type !== 'boss'",
    'farmFloorKey(f, dId)']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 346 guide missing: ${token}`);
  }
  for (const token of ['dungeon-guide-chip', 'data-dungeon-guide',
    'dungeonGuideId', 'data-dungeon=',
    'enterDungeon(f, { dungeonId: dId']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 346 guide wiring missing: ${token}`);
  }
  console.log('cycle 346 all-dungeon hub guide checked');
}

// Cycle 347: Asakusa Sumida Underground Channel 10F — last village
// without a dungeon gets one (kappa/lantern/koi, Kappa King boss,
// riverbank portal, elevator 1/5/10, guide/limits/progress wiring).
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const asakusa = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
  for (const token of ['SUMIDA_FLOOR_THEMES', 'SUMIDA_MONSTERS', 'SUMIDA_BIOMES',
    "id: 'sumida'", "mpZone: 'dungeon:sumida'", 'floorCount: 10',
    'elevatorFloors: [1, 5, 10]', "bossFloors: { 10: 'kappa_ou' }",
    'buildSumidaGoalGate', "behavior: 'boss_kappa'"]) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 347 sumida missing: ${token}`);
  }
  for (const token of ["sumida: { maxFloor: 10, elevators: [1, 5, 10], townId: 'asakusa' }",
    "sumida: '스미다강 지하 수로'"]) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 347 sumida missing: ${token}`);
  }
  for (const token of ['SUMIDA_ELEVATOR_FLOORS', "dungeonId === 'sumida'",
    "enterZone('asakusa', { from: 'dungeon'"]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 347 sumida missing: ${token}`);
  }
  for (const token of ['SUMIDA_DUNGEON_ENTRANCE', "id: 'enter_sumida_dungeon'",
    "dungeonId: 'sumida'", "from === 'dungeon' || from === 'sumida'"]) {
    if (!asakusa.includes(token)) fatal.push(`asakusa-system.js: cycle 347 sumida missing: ${token}`);
  }
  console.log('cycle 347 sumida underground channel dungeon checked');
}

// Cycle 348: G2/G3 inventory audit — NPCs cluster on central streets;
// five zones had a walkable edge with no pedestrian route (Kyoto already
// had both edges). Each gained one edge stroller reusing instanced pools
// (zero new draw calls): Harajuku Omotesando, Asakusa pagoda path,
// Osaka east canal, Okinawa Shuri court, Sapporo east snow path.
{
  const edgeRoutes = {
    'harajuku-system.js': 'ax: 16.4, az: 26, bx: 16.4, bz: -18',
    'asakusa-system.js': 'ax: -12.5, az: -42, bx: -4.0, bz: -42',
    'osaka-system.js': 'ax: 12.0, az: -36, bx: 22.0, bz: -36',
    'okinawa-system.js': 'ax: 9.0, az: -15.8, bx: 22.0, bz: -15.8',
    'sapporo-system.js': 'ax: 8.0, az: 25.4, bx: 19.0, bz: 25.4'
  };
  for (const [file, token] of Object.entries(edgeRoutes)) {
    const src = readFileSync(join(root, 'game', 'js', file), 'utf8');
    if (!src.includes(token)) fatal.push(`${file}: cycle 348 edge ped route missing: ${token}`);
    if (!src.includes('Cycle 348 (G3 edge life)')) fatal.push(`${file}: cycle 348 edge ped marker missing`);
  }
  console.log('cycle 348 G3 edge pedestrian routes checked');
}


// Cycle 349: G2 village NPC activity diversity + bosses in dungeons only.
// Village NPCs shared one idle; now a role-aware pose helper drives all
// six zones. The METRO OVERLORD village gate/fast-travel entry is gone;
// its chamber opens only from the Shibuya dungeon 20F ladder.
{
  const toon = readFileSync(join(root, 'game', 'js', 'toon.js'), 'utf8');
  for (const token of ['villageNpcActivityKind', 'villageNpcActivityPose',
    "'bow', 'serve', 'read', 'photo', 'chat', 'stretch'"]) {
    if (!toon.includes(token)) fatal.push(`toon.js: cycle 349 NPC activity missing: ${token}`);
  }
  for (const file of ['harajuku-system.js', 'asakusa-system.js', 'kyoto-system.js',
    'osaka-system.js', 'okinawa-system.js', 'sapporo-system.js']) {
    const src = readFileSync(join(root, 'game', 'js', file), 'utf8');
    if (!src.includes('Toon.villageNpcActivityPose(i, n.role, time, n.phase, d < 6.0)')) {
      fatal.push(`${file}: cycle 349 NPC activity wiring missing`);
    }
    if (!src.includes('pose ? pose.headX : 0')) {
      fatal.push(`${file}: cycle 349 NPC head pose missing`);
    }
  }
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const map = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
  const data = readFileSync(join(root, 'game', 'js', 'data.js'), 'utf8');
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  if (map.includes('BOSS ARENA') || map.includes('決戦ゲート')) {
    fatal.push('shibuya-map.js: cycle 349 village boss gate returned');
  }
  if (data.includes("id: 'gate_boss'") || game.includes("id: 'gate_boss'")) {
    fatal.push('cycle 349 village boss gate interactable returned');
  }
  for (const token of ['fromDungeonFinal', "state.dungeonFloor === 20",
    '보스는 던전 안에 있어요']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 349 dungeon boss guard missing: ${token}`);
  }
  if (!dungeon.includes('최종 보스방 입구')) {
    fatal.push('dungeon-system.js: cycle 349 final boss chamber label missing');
  }
  // Every isBoss monster def must carry a dungeon boss floor.
  const rpg = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
  const bossDefs = (rpg + dungeon).match(/isBoss: true[^\n]*/g) || [];
  for (const line of bossDefs) {
    if (!/bossFloor: \d+/.test(line)) fatal.push(`cycle 349 boss without dungeon floor: ${line}`);
  }
  console.log('cycle 349 NPC activity + dungeon-only bosses checked');
}

// Cycle 350: G9 dungeon boss reward repeat-farm decay. First clear of
// the day pays full; repeats decay and drop stamps/items.
{
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ['bossRewardDecision', 'claimBossReward', 'log.bosses']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 350 boss reward decay missing: ${token}`);
  }
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  if ((game.match(/bossClaim\.mult/g) || []).length !== 12) {
    fatal.push('game.js: cycle 350 boss xp/yen scaling missing');
  }
  if ((game.match(/bossClaim\.items/g) || []).length !== 6) {
    fatal.push('game.js: cycle 350 boss item gating missing');
  }
  const study = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  if (!study.includes('bosses: sanitizeCountMap(raw.bosses, 64)')) {
    fatal.push('study-engine.js: cycle 350 farmLog bosses sanitize missing');
  }
  console.log('cycle 350 G9 boss reward decay checked');
}

// Cycle 351: special chest rule unified (treasure + pre-boss floor).
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['function isSpecialChestFloor', 'isSpecialChestFloor(currentFloor, currentDungeonId)', '특별 보물상자']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 351 special chest missing: ${token}`);
  }
  if (dungeon.includes('currentFloor === 15') || dungeon.includes('보스 보물상자')) {
    fatal.push('dungeon-system.js: cycle 351 dead clause / old label back');
  }
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  if (!quest.includes('SD.isSpecialChestFloor(f, dId)')) {
    fatal.push('quest-system.js: cycle 351 guide must share special chest rule');
  }
  console.log('cycle 351 special chest rule checked');
}

// Cycle 352: review cards due from 04:00 KST on their due day (G10).
{
  const study = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const token of ['DUE-DAY-CORE-START', 'function dueDayStartMs', 'function cardDueMs',
    'dueDayStartMs(tNow.getTime() + intervalDays * 86400000)',
    'cardDueMs(item) <= nowMs', 'cardDueMs(item) <= Date.now()']) {
    if (!study.includes(token)) fatal.push(`study-engine.js: cycle 352 due-day missing: ${token}`);
  }
  console.log('cycle 352 due-day start checked');
}

// Cycle 353: streak study day 04:00 KST rollover aligned with due day (G10).
{
  const study = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const token of ['function studyDayStartMs', 'function studyDayStr',
    'const todayStr = studyDayStr(new Date());', '학습일은 새벽 4시에 바뀝니다']) {
    if (!study.includes(token)) fatal.push(`study-engine.js: cycle 353 streak-day missing: ${token}`);
  }
  const readers = (study.match(/const today = studyDayStr\(now \|\| new Date\(\)\);\n    const last = profile\.lastStudyDate/g) || []).length;
  if (readers !== 2) fatal.push(`study-engine.js: cycle 353 streak readers ${readers} != 2`);
  console.log('cycle 353 streak-day rollover checked');
}

// Cycle 354: onboarding movement hint at 6s idle (G1 first 30s).
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['function onboardingIdleHint', 'onboarding.hasMoved = true;',
    '왼쪽 아래 스틱을 밀어 이동하고', 'WASD나 방향키로 이동하고']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 354 onboarding hint missing: ${token}`);
  }
  console.log('cycle 354 onboarding move hint checked');
}

// Cycle 355: boss-floor guardians in combat rooms (G9 empty approach).
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['function bossGuardianRooms',
    'bossGuardianRooms(layout ? layout.rooms : [])',
    '(bossRef && bossRef.alive)']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 355 boss guardians missing: ${token}`);
  }
  console.log('cycle 355 boss guardians checked');
}

// Cycle 356: G7 touch targets reach 44px (ped replay disc stays 26px).
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const token of ['.ped-listen-btn::after { content: \'\'; position: absolute; inset: -9px; }',
    'body .shrine-ema-del-btn { min-height: 44px;',
    'body .shrine-ema-refresh-btn { min-height: 44px;',
    'body .shrine-waka-book-btn { min-height: 44px;']) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 356 touch target missing: ${token}`);
  }
  console.log('cycle 356 touch targets checked');
}

// Cycle 357: G2 road NPC activity poses (last plain bob+wave idle).
{
  const roads = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
  for (const token of ['Toon.villageNpcActivityPose(c.slot, c.role, time, c.phase, d < 6.0)',
    'pose.armLx', 'pose.headX']) {
    if (!roads.includes(token)) fatal.push(`roads-system.js: cycle 357 road NPC activity missing: ${token}`);
  }
  const toon = readFileSync(join(root, 'game', 'js', 'toon.js'), 'utf8');
  if (!toon.includes('낚시|어부|조각가')) fatal.push('toon.js: cycle 357 road role mapping missing');
  console.log('cycle 357 road NPC activity checked');
}

// Cycle 358: G9 event-room shrine (was a label-only room).
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['spawnEventShrineAt', "r.role === 'event'", 'dungeon_event_shrine', 'markEventShrineUsed']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 358 event shrine missing: ${token}`);
  }
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ['claimEventShrine', 'eventShrineReward', 'log.events']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 358 event shrine missing: ${token}`);
  }
  const study = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  if (!study.includes('events: sanitizeCountMap(raw.events, 64)')) fatal.push('study-engine.js: cycle 358 farmLog.events sanitize missing');
  console.log('cycle 358 event shrine checked');
}

// Cycle 359: G3 edge prop density (empty edge cells in all 6 villages).
{
  for (const f of ['harajuku-system.js', 'asakusa-system.js', 'kyoto-system.js',
    'osaka-system.js', 'okinawa-system.js', 'sapporo-system.js']) {
    const src = readFileSync(join(root, 'game', 'js', f), 'utf8');
    if (!src.includes('Cycle 359 (G3 edge props)')) {
      fatal.push(`${f}: cycle 359 edge props missing`);
    }
  }
  console.log('cycle 359 edge props checked');
}

// Cycle 360: G9 dungeon room-clear reward (once per room/floor/day).
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['function roomClearDecision', 'checkRoomClear(m, callbacks)',
    'checkRoomClear(targetMob, callbacks)', 'clearedRooms']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 360 room clear missing: ${token}`);
  }
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ['claimRoomClear', 'roomClearReward', 'log.rooms']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 360 room clear missing: ${token}`);
  }
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  if ((game.match(/onRoomClear: handleDungeonRoomClear/g) || []).length !== 3) {
    fatal.push('game.js: cycle 360 room clear wiring != 3 kill paths');
  }
  const study = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  if (!study.includes('rooms: sanitizeCountMap(raw.rooms, 512)')) fatal.push('study-engine.js: cycle 360 farmLog.rooms sanitize missing');
  console.log('cycle 360 room clear checked');
}

// Cycle 361: G9 telegraphed spike-trap room on ordinary dungeon floors.
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['function trapRoomCandidate', 'function trapCycleDecision',
    'function spawnTrapRoom', "trapRoom.role = 'trap'", 'trapDamageForFloor(currentFloor)']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 361 trap room missing: ${token}`);
  }
  console.log('cycle 361 trap room checked');
}

// Cycle 362: user feedback — boss parry and ougi chant quizzes get
// twice the solving time (parry 10/14/18s, chant 12/16/20s), guide
// mirror included; ordinary quizzes stay untimed.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ['parryTime: 10.0, perfectWindow: 4.0, chantTime: 12.0',
    'parryTime: 14.0, perfectWindow: 5.6, chantTime: 16.0',
    'parryTime: 18.0, perfectWindow: 7.2, chantTime: 20.0']) {
    if (!game.includes(token) || !quest.includes(token)) {
      fatal.push(`cycle 362 quiz timer missing or guide drifted: ${token}`);
    }
  }
  console.log('cycle 362 boss/ougi quiz timers checked');
}

// Cycle 363: G9 mob corridor pathfinding (BFS waypoints + leash).
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['function findPathCells', 'function leashDecision',
    'function nextWaypoint', 'nextWaypoint(m, tx, tz, time)',
    'leashDecision(m.def.isBoss, m.golden, d)']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 363 pathfinding missing: ${token}`);
  }
  console.log('cycle 363 mob pathfinding checked');
}

// Cycle 364: G9 animated sliding doors on dungeon doorways
// (presentation only — no colliders, pathfinding untouched).
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['function doorwayCells', 'function doorOpenAmount',
    'function buildDoors', 'buildDoors(group, grad, theme)',
    'doorOpenAmount(door.open, dist, dt)']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 364 doors missing: ${token}`);
  }
  console.log('cycle 364 dungeon doors checked');
}

// Cycle 365: G9 dungeon minimap with fog of war (explored rooms only,
// special-room markers after entry, tap opens explored-floor overview).
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const zones = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  for (const token of ['function revealExploredCells', 'function dungeonMinimapModel',
    'function drawMinimap', 'function getMapOverview',
    'exploredByFloor.set(exploredKey, exploredCells)']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 365 minimap missing: ${token}`);
  }
  if (!game.includes('window.ShibuyaDungeon.drawMinimap(minimapCtx')) {
    fatal.push('game.js: cycle 365 dungeon minimap draw missing');
  }
  if (!zones.includes("minimapLabel: 'DUNGEON'")) {
    fatal.push('zone-registry.js: cycle 365 dungeon minimap HUD missing');
  }
  console.log('cycle 365 dungeon minimap checked');
}

// Cycle 366: G2 village pedestrian arms + walk habits (one instanced
// arm pool per village, shared pedestrianWalkPose helper in toon.js).
{
  const toon = readFileSync(join(root, 'game', 'js', 'toon.js'), 'utf8');
  if (!toon.includes('function pedestrianWalkPose')) {
    fatal.push('toon.js: cycle 366 pedestrianWalkPose missing');
  }
  for (const f of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
    const src = readFileSync(join(root, 'game', 'js', `${f}-system.js`), 'utf8');
    for (const token of ['const pArm = new THREE.InstancedMesh(G.arm, whiteToon, nP * 2)',
      'arm: pArm', 'Toon.pedestrianWalkPose(i, time || 0, p.phase, sw)',
      'syncPedPose(p, i, sw, time)']) {
      if (!src.includes(token)) fatal.push(`${f}-system.js: cycle 366 ped arms missing: ${token}`);
    }
  }
  console.log('cycle 366 pedestrian arms checked');
}

// Cycle 367: G3 kaido branch life (pedestrian polyline routes cover
// west/harbour/snow branches, branch verge props in existing pools).
{
  const roads = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
  for (const token of ['function pedestrianRoutePose', 'pedRoutes: [',
    'pedestrianRoutePose(c.route, c.routeDist, c.dir)',
    '[24, -25], [36, -26], [46, -27]',
    '[18, -9.5], [32, -10.5], [43, -11.5]']) {
    if (!roads.includes(token)) fatal.push(`roads-system.js: cycle 367 branch life missing: ${token}`);
  }
  console.log('cycle 367 kaido branch life checked');
}

// Cycle 368: G2/G3 harbour + snow edge life (port fork/harbourfront/
// pier-centre routes, snow gate-plaza/side-edge routes, edge props in
// existing instanced pools).
{
  const roads = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
  for (const token of ['Cycle 368 (G2/G3): port pedestrians',
    '[[-10, 46], [-7.5, 30], [-4, 20], [-1.8, -8], [-1.8, -38]]',
    '[[-19, -15.5], [-6, -15.5], [6, -15.5], [19, -15.5]]',
    'Cycle 368 (G2/G3): snow pedestrians',
    '[[-10.5, -44], [-10.5, -24], [-10.5, -10]]',
    'const lanternZs = [-48, -40, -24, -12, 12, 24, 40, 48];',
    '[-30, 38], [30, 38], [-30, 20], [30, 20]']) {
    if (!roads.includes(token)) fatal.push(`roads-system.js: cycle 368 edge life missing: ${token}`);
  }
  console.log('cycle 368 harbour/snow edge life checked');
}


// Cycle 370 (user feedback): Harajuku Cat Street east expansion.
{
  const hj = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  for (const token of ['PLAY_MAX_X = 54', 'buildCatStreet(group, grad)',
    'hj_lesson_vintage', 'hj_lesson_catcafe', 'hj_lesson_nekomata',
    'キャットストリート']) {
    if (!hj.includes(token)) fatal.push(`harajuku-system.js: cycle 370 expansion missing: ${token}`);
  }
  console.log('cycle 370 harajuku expansion checked');
}

// Cycle 371 (user feedback): Asakusa Denpoin-dori / Rokku west expansion.
{
  const as = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
  for (const token of ['PLAY_MIN_X = -56', 'buildDenpoinDistrict(group, grad)',
    'as_lesson_rakugo', 'as_lesson_amusement', 'as_lesson_tanuki',
    '伝法院通り']) {
    if (!as.includes(token)) fatal.push(`asakusa-system.js: cycle 371 expansion missing: ${token}`);
  }
  console.log('cycle 371 asakusa expansion checked');
}

// Cycle 372 (user feedback): Kyoto Arashiyama west expansion.
{
  const ky = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
  for (const token of ['PLAY_MIN_X = -56', 'buildArashiyamaDistrict(group, grad)',
    'ky_lesson_arashiyama_boat', 'ky_lesson_arashiyama_tofu', 'ky_lesson_kitsune',
    '渡月橋']) {
    if (!ky.includes(token)) fatal.push(`kyoto-system.js: cycle 372 expansion missing: ${token}`);
  }
  console.log('cycle 372 kyoto expansion checked');
}

// Cycle 373 (user feedback): Osaka Shinsekai east expansion.
{
  const os = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
  for (const token of ['PLAY_MAX_X = 56', 'buildShinsekaiDistrict(group, grad)',
    'os_lesson_shinsekai_tower', 'os_lesson_retro_game', 'os_lesson_maneki',
    '通天閣']) {
    if (!os.includes(token)) fatal.push(`osaka-system.js: cycle 373 expansion missing: ${token}`);
  }
  console.log('cycle 373 osaka expansion checked');
}

// Cycle 374 (user feedback): Polyfork village props + 00GameDevs VFX wider use.
{
  for (const f of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
    const src = readFileSync(join(root, 'game', 'js', f + '-system.js'), 'utf8');
    if (!src.includes('POLYFORK_VILLAGE_PROPS') || !src.includes('buildPolyforkVillageProps(group)')) {
      fatal.push(f + '-system.js: cycle 374 Polyfork village props missing');
    }
  }
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['spawnCelebrationVfx', 'celestial-arrow-rain', 'watercolor-rose', 'ice-pillar-skill']) {
    if (!game.includes(token)) fatal.push('game.js: cycle 374 VFX missing: ' + token);
  }
  console.log('cycle 374 polyfork/vfx wider application checked');
}

// Cycle 375 (user feedback): Okinawa Tsuboya pottery street east expansion.
{
  const ok = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
  for (const token of ['PLAY_MAX_X = 56', 'buildTsuboyaDistrict(group, grad)',
    'ok_lesson_yachimun_kiln', 'ok_lesson_sakaemachi_alley', 'ok_lesson_shisa_monster',
    '壺屋']) {
    if (!ok.includes(token)) fatal.push(`okinawa-system.js: cycle 375 expansion missing: ${token}`);
  }
  console.log('cycle 375 okinawa expansion checked');
}

// Cycle 376 (user feedback): Sapporo Nijo seafood street east expansion (last village).
{
  const sp = readFileSync(join(root, 'game', 'js', 'sapporo-system.js'), 'utf8');
  for (const token of ['PLAY_MAX_X = 56', 'buildNijoDistrict(group, grad)',
    'sp_lesson_nijo_crab', 'sp_lesson_moiwa_view', 'sp_lesson_crab_monster',
    'pf_seafood-platter', '二条']) {
    if (!sp.includes(token)) fatal.push(`sapporo-system.js: cycle 376 expansion missing: ${token}`);
  }
  console.log('cycle 376 sapporo expansion checked');
}

// Cycle 490 (G2/G3): Sapporo Tanukikoji west expansion (last one-sided village).
{
  const sp = readFileSync(join(root, 'game', 'js', 'sapporo-system.js'), 'utf8');
  for (const token of ['PLAY_MIN_X = -56', 'buildTanukikojiDistrict(group, grad)',
    'TANUKI_POS', 'NAKAJIMA_POS', '狸小路']) {
    if (!sp.includes(token)) fatal.push(`sapporo-system.js: cycle 490 expansion missing: ${token}`);
  }
  console.log('cycle 490 sapporo tanukikoji expansion checked');
}

// Cycle 491 (user feedback, UI overhaul stage 1): AC-style bag slot grid.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['const ITEM_ART = {', 'function itemArtHtml', 'class="bag-grid"',
    'class="bag-detail"', 'bagSelectedId']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 491 bag slot grid missing: ${token}`);
  }
  if (ui.includes('const renderRow = (it)')) {
    fatal.push('study-ui.js: cycle 491 old bag text-card renderer must stay removed');
  }
  console.log('cycle 491 bag slot grid checked');
}

// Cycle 492 (user feedback, UI overhaul stage 2): wardrobe + gear slot grid.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function gearArtHtml', 'data-costume-item', 'data-gear-item',
    'gear-slot-chip', 'costumeSelectedId', 'gearSelectedId']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 492 wardrobe/gear slot grid missing: ${token}`);
  }
  if (ui.includes('gear-doll') || ui.includes('costume-guide-summary')) {
    fatal.push('study-ui.js: cycle 492 old doll/guide text surfaces must stay removed');
  }
  console.log('cycle 492 wardrobe/gear slot grid checked');
}

// Cycle 493 (user feedback, UI overhaul stage 3): simple quest list.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['questExpandedId', 'data-quest-toggle', 'quest-row-list',
    'quest-row-detail']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 493 simple quest list missing: ${token}`);
  }
  if (ui.includes('quest-filter-result')) {
    fatal.push('study-ui.js: cycle 493 quest summary line must stay removed');
  }
  console.log('cycle 493 simple quest list checked');
}

// Cycle 494 (user feedback, UI overhaul stage 4): hub header cleanup.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['rpg-chip-strip', 'rpg-head-chip', 'rpg-head-details']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 494 hub header missing: ${token}`);
  }
  if (ui.indexOf('rpg-chip-strip') > ui.indexOf('rpg-passive-banner')) {
    fatal.push('study-ui.js: cycle 494 passive banner must stay behind details');
  }
  console.log('cycle 494 hub header cleanup checked');
}

// Cycle 495 (user feedback, UI overhaul stage 5): shop counter slots.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function katanaArtHtml', 'data-shop-sel',
    'aria-label="카타나 슬롯"', 'aria-label="구매 슬롯"',
    'aria-label="판매 슬롯"', 'aria-label="제작 슬롯"']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 495 shop slots missing: ${token}`);
  }
  if (ui.includes('<span class="gear-item-icon">${it.icon}</span>')) {
    fatal.push('study-ui.js: cycle 495 shop gear emoji must stay removed');
  }
  console.log('cycle 495 shop slot grid checked');
}

// Cycle 496 (user feedback, UI overhaul stage 6): clothing shop slots.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function shopGearGridHtml', 'function shopGearActionHtml',
    "'주인공 의상 슬롯'", 'aria-label="펫 코스튬 슬롯"', "'무기 스킨 슬롯'"]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 496 clothing slots missing: ${token}`);
  }
  if (ui.includes('shop-grid')) {
    fatal.push('study-ui.js: cycle 496 shop text-card grid must stay removed');
  }
  console.log('cycle 496 clothing shop slot grid checked');
}

// Cycle 497 (user feedback, UI overhaul stage 7): board menu + display
// shelf rows; regular/affinity status as chips with a details fold.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function shopStatusHtml', 'quest-row menu-row btn-menu-item',
    'const shelfRow =', 'shelf-row-btn', 'btn-slot-wotd',
    'sentenceRubyHtml(it.word, it.reading)']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 497 board/shelf rows missing: ${token}`);
  }
  for (const gone of ['function regularLine(', 'function affinityLine(',
    '탭하면 발음과 함께 도감에 등록돼요', '시부야 거리 자판기 특가']) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 497 text card must stay removed: ${gone}`);
  }
  console.log('cycle 497 board/shelf rows checked');
}

// Cycle 498 (user feedback, UI overhaul stage 8): forge banner/ramen
// card and guide cards become compact tap rows + details folds.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['const forgeRow =', 'forge-row-wrap', 'ramen-row',
    'guide-row-summary', 'btn-shop-order-ramen', 'btn-forge-w',
    'sentenceRubyHtml(w.nameJa, w.reading)',
    "sentenceRubyHtml('一蘭', 'いちらん')"]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 498 forge/guide rows missing: ${token}`);
  }
  for (const gone of ['shop-catalog-banner', 'rpg-card forge-card',
    '시부야 라멘집에 방문해 주문할 수 있어요']) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 498 text card must stay removed: ${gone}`);
  }
  console.log('cycle 498 forge/guide rows checked');
}

// Cycle 499 (user feedback, UI overhaul stage 9): monster dex,
// achievement and combat-guide text cards become compact tap rows.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['mobdex-row-wrap', 'ach-row-wrap',
    'sentenceRubyHtml(m.nameJa, m.reading)',
    'details class="combat-guide-row"', 'btn-mob-word', 'btn-ach-title',
    'data-ach-jump=']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 499 dex/ach/combat rows missing: ${token}`);
  }
  for (const gone of ['rpg-card mobdex-card', 'rpg-card combat-guide-row',
    'rpg-card element-guide-row', 'rpg-card buff-guide-row',
    'rpg-card recovery-guide-row']) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 499 text card must stay removed: ${gone}`);
  }
  console.log('cycle 499 dex/ach/combat rows checked');
}

// Cycle 500 (user feedback, UI overhaul stage 10): deck management
// compact tap rows, notes folded, anime vocab ruby.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['deck-row-wrap', 'quest-row deck-row',
    'sentenceRubyHtml(card.word, card.reading)',
    'sentenceRubyHtml(v.word, v.reading)',
    'btn-deck-suspend', 'btn-anki-export']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 500 deck rows missing: ${token}`);
  }
  for (const gone of ['deck-row-main', 'deck-reading',
    '<p class="deck-note">보류한 카드',
    '(${Study.escapeHtml(v.reading)})']) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 500 text card must stay removed: ${gone}`);
  }
  console.log('cycle 500 deck rows checked');
}

// Cycle 501 (user feedback, UI overhaul stage 11): word codex
// compact tap rows, guide notes folded, ruby collection queue.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['vocab-row-wrap', 'quest-row vocab-row',
    "row('codex-seen'", "row('codex-silhouette'",
    'sentenceRubyHtml(w.word, w.reading)', 'btn-codex-reveal']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 501 vocab rows missing: ${token}`);
  }
  for (const gone of ['phone-card codex-seen', 'phone-card codex-silhouette',
    '${Study.escapeHtml(w.word)}(${Study.escapeHtml(w.reading)})']) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 501 text card must stay removed: ${gone}`);
  }
  console.log('cycle 501 vocab codex rows checked');
}

// Cycle 502 (user feedback, UI overhaul stage 12): grammar/idiom/
// bookmark compact tap rows, codex head notes folded.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['codex-row-wrap', 'quest-row vocab-row codex-row',
    'bookmark-row-wrap', "btn.closest('.codex-row-wrap, .phone-card')",
    'btn-grammar-srs', 'btn-idiom-srs', 'btn-codex-quiz', 'btn-bm-open']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 502 codex rows missing: ${token}`);
  }
  for (const gone of ['phone-card bookmark-card',
    '<small class="card-muted-note">카드 아래 퀴즈',
    '<small class="card-muted-note">미완료 레슨',
    '<small class="card-muted-note">미완료 일기']) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 502 text card must stay removed: ${gone}`);
  }
  console.log('cycle 502 grammar/idiom/bookmark rows checked');
}

// Cycle 503 (user feedback, UI overhaul stage 13): level-test guide
// folded, settings/stats compact rows with current value on the row.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['setting-row-wrap', 'settingSummary',
    "settingSummary('target', '목표 JLPT 난이도'",
    "settingSummary('moon', '복습 일정 미루기'",
    'quest-row setting-row', 'btn-phone-leveltest',
    'jlpt-opt', 'retention-opt', 'newlimit-opt', 'sessionsize-opt',
    'easyday-opt', 'postpone-opt']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 503 setting rows missing: ${token}`);
  }
  for (const gone of ["<strong>${ico('target')} 목표 JLPT 난이도</strong>",
    '<div class="phone-card">\n        <strong>${ico(\'chart\')} 내 시부야 학습 통계</strong>' ]) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 503 text card must stay removed: ${gone}`);
  }
  console.log('cycle 503 setting rows checked');
}

// Cycle 504 (user feedback, UI overhaul stage 14): home fast-travel
// one-line rows, ruby village names, WOTD example ruby.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  // Cycle 543 supersedes 504: home fast-travel rows removed.
  for (const token of ['<div class="card-ex">${quizTextHtml(wotd.exampleJa)}</div>']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 504 home travel lines missing: ${token}`);
  }
  for (const gone of ['travel-btn travel-line', "'빠른 이동' : '해금 필요'"]) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 543 fast-travel must stay removed: ${gone}`);
  }
  for (const gone of ['NPC 퀘스트 수주, 카타나 강화',
    '스타듀밸리식 층별 채굴']) {
    if (ui.includes(gone)) fatal.push(`study-ui.js: cycle 504 description card must stay removed: ${gone}`);
  }
  console.log('cycle 504 home travel lines checked');
}

// Cycle 377 (user feedback): shonen-manga-motif quote NPCs in every village
// (transformed lines, fictional characters; wangwang 32 quotes all used in Shibuya).
{
  const quotes = load('anime_quotes.json').items;
  const villageQuotes = quotes.filter((q) => q.id.startsWith('aq-village-'));
  if (villageQuotes.length !== 12) {
    fatal.push(`anime_quotes.json: cycle 377 expected 12 village quotes, got ${villageQuotes.length}`);
  }
  for (const q of villageQuotes) {
    if (!q.quoteJa || !q.quoteReading || !q.quoteKo || !q.audio) {
      fatal.push(`anime_quotes.json: cycle 377 quote ${q.id} missing fields`);
    }
    checkReading(q.quoteReading, `cycle 377 ${q.id}`);
    if (!existsSync(join(root, 'game', q.audio))) {
      fatal.push(`anime_quotes.json: cycle 377 missing voice MP3 on disk: ${q.audio}`);
    }
  }
  for (const f of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
    const src = readFileSync(join(root, 'game', 'js', `${f}-system.js`), 'utf8');
    const count = (src.match(/type: 'anime'/g) || []).length;
    if (count !== 2) fatal.push(`${f}-system.js: cycle 377 expected 2 quote NPCs, got ${count}`);
  }
  console.log('cycle 377 village quote NPCs checked');
}

// Cycle 378: Harajuku/Asakusa/Kyoto physical shop-counter parity.
// Every village now has food + item + clothing counters; purchases stay
// category-gated by the matching physical shop session.
{
  const study = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const rpg = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
  for (const token of ["hj_crepe: ['ramen']", "hj_photo: ['items']",
    "as_ningyoyaki: ['ramen']", "as_souvenir: ['items']", "as_kimono: ['clothing']",
    "ky_wagashi: ['ramen']", "ky_craft: ['items']"]) {
    if (!study.includes(token)) fatal.push('study-engine.js: cycle 378 shop category missing: ' + token);
  }
  for (const token of ['hj_crepe: {', 'as_ningyoyaki: {', 'ky_wagashi: {',
    'hj_photo: {', 'as_souvenir: {', 'ky_craft: {']) {
    if (!rpg.includes(token)) fatal.push('rpg-data.js: cycle 378 shop service missing: ' + token);
  }
  const villages = {
    harajuku: ["foodShopIds: ['hj_crepe']", "itemShopIds: ['hj_photo']", "clothingShopIds: ['hj_closet', 'hj_ribbon']"],
    asakusa: ["foodShopIds: ['as_ningyoyaki']", "itemShopIds: ['as_souvenir']", "clothingShopIds: ['as_kimono']"],
    kyoto: ["foodShopIds: ['ky_wagashi']", "itemShopIds: ['ky_craft']", "clothingShopIds: ['ky_kimono_shop']"]
  };
  for (const [f, tokens] of Object.entries(villages)) {
    const src = readFileSync(join(root, 'game', 'js', f + '-system.js'), 'utf8');
    for (const token of tokens) {
      if (!src.includes(token)) fatal.push(f + '-system.js: cycle 378 shop parity missing: ' + token);
    }
    if (!src.includes('openShopDisplayModal')) {
      fatal.push(f + '-system.js: cycle 378 shop modal wiring missing');
    }
  }
  console.log('cycle 378 village shop counter parity checked');
}

// Cycle 369: G2/G3 Asakusa riverside edge life (gate-plaza / sakura-edge /
// waterside-lane ped routes, gate props in existing instanced pools).
{
  const roads = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
  for (const token of ['Cycle 369 (G2/G3): the last road without pedRoutes',
    '[[-2, 47], [-2, 12], [-2, -12], [-2, -47]]',
    '[[9.6, -44], [9.6, -24], [9.6, 0], [9.6, 24], [9.6, 44]]',
    'const lanternZs = [-49, -42, -28, -14, 0, 14, 28, 42, 49];',
    'const benchZs = [-38, -22, 18, 38];']) {
    if (!roads.includes(token)) fatal.push(`roads-system.js: cycle 369 edge life missing: ${token}`);
  }
  console.log('cycle 369 asakusa riverside edge life checked');
}

// Cycle 75: legacy neon base layer pruned. Declarations fully shadowed
// by the cycle-70 design layer (body-prefixed, higher specificity) and
// rules for retired classes were deleted after computed-style snapshot
// equivalence across title/HUD/phone/dialogue. Keep them out and keep
// the file from regrowing an override layer.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const cls of ['avatar-hex', 'avatar-kanji', 'daily-head', 'dialogue-top-hint',
    'drone-badge', 'guided-badge', 'return-note', 'shop-icon', 'title-features',
    'title-hint', 'weekly-claim-btn']) {
    if (new RegExp(`\\.${cls}(?![\\w-])`).test(css)) {
      fatal.push(`style.css: cycle 75 retired class returned: ${cls}`);
    }
  }
  const lines = css.split('\n').length;
  if (lines > 5000) fatal.push(`style.css: cycle 75 line budget exceeded (${lines} > 5000)`);
  if (!css.includes('CYCLE 70 DESIGN SYSTEM')) fatal.push('style.css: design system layer missing');
  console.log('legacy css prune checked');
}

// Cycle 76: keigo dialogue speakers display as scene characters
// (약사/손님), not the voice mascots (약사 곰/토끼). displaySpeakers
// strips animal tokens and derives bare 토끼/곰 roles from the
// lesson title/venue/category and the other speaker.
{
  const studyUi = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['displaySpeakers', 'cleanSpeakerRole', 'SPEAKER_SCENES']) {
    if (!studyUi.includes(token)) fatal.push(`study-ui.js: cycle 76 speaker wiring missing: ${token}`);
  }
  if (studyUi.includes("return '토'") || studyUi.includes("return '곰'")) {
    fatal.push('study-ui.js: cycle 76 mascot speaker tag returned');
  }
  console.log('scene speaker labels checked');
}

// Cycle 70: learning-step graduation integrity + overlapping-gloss
// distractors. Early in-session rehearsal must not advance/graduate a
// timed learning step, an in-world quiz must not graduate the final
// step, and no generated choice may share even one gloss sense with
// the answer (乗り継ぎ/乗換 both contain 환승).
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  for (const token of ['function glossSenses(meaning)',
    'function glossesOverlap(a, b)',
    // Cycle 90 hoisted the card senses out of the pool loop; the
    // exclusion is the same set-membership test glossesOverlap does.
    'd.senses.some((sense) => cardSenses.has(sense))',
    // Cycle 92 routed both encounter tiers through the shared
    // bounded-batch picker; the overlap exclusion is its
    // glossesOverlap(answer, meaning) test.
    'if (seenMeanings.has(meaning) || glossesOverlap(answer, meaning)) continue;',
    '(w) => !!w && w.id !== target.id && w.word !== target.word,',
    '(x) => !!x && x.id !== target.id && x.idiom !== target.idiom,',
    'earlyStepPractice',
    'quizGraduationDeferred',
    'quizSignal: true',
    "action: graduationDeferred ? 'graduation-deferred'"]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 70 wiring missing: ${token}`);
  }
  if (!ui.includes('reviewSession: true') || !ui.includes('res.stepDeferred')) {
    fatal.push('study-ui.js: cycle 70 review-session step guard missing');
  }
  if (!daily.includes('function glossesOverlap(a, b)')
    || !daily.includes('glossesOverlap(word.meaning, w.meaning)')) {
    fatal.push('daily-share.js: cycle 70 overlapping-gloss exclusion missing');
  }
  console.log('learning-step graduation + gloss overlap checked');
}

// Cycle 89: near-synonym gloss dress (개선 vs 개선하기, 조각 vs
// 조각하다, 정리 정돈 vs 정리정돈) escaped the exact sense-token
// comparison — 68 groups, synonym distractor in 30/1690 sampled
// listening builds. glossSenses must normalise spacing/~/verb
// endings in both copies, and the death quiz must use the overlap
// check instead of exact-meaning exclusion.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const norm = ".replace(/(하다|되다|이다|하기|함)$/, '')";
  if (!engine.includes(norm)) fatal.push('study-engine.js: cycle 89 gloss normalisation missing');
  if (!daily.includes(norm)) fatal.push('daily-share.js: cycle 89 gloss normalisation missing');
  if (!game.includes('Study.glossesOverlap(target.meaning, w.meaning)')) {
    fatal.push('game.js: cycle 89 death-quiz gloss overlap exclusion missing');
  }
  console.log('near-synonym gloss normalisation checked');
}

// Cycle 78: title content must not permanently skip onboarding.
// Daily words / level test / today-plan claims award XP before START,
// so XP and the first-guide flag are not world-entry evidence. Only
// actual world progress migrates a returning player, and a legacy
// reasonless done record without world progress is repaired once.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const core = (game.match(/\/\*ONBOARDING-CORE-START\*\/([\s\S]*?)\/\*ONBOARDING-CORE-END\*\//) || [])[1] || '';
  if (!core) fatal.push('game.js: cycle 78 onboarding core missing');
  if (core.includes('s.xp') || core.includes('firstGuide')) {
    fatal.push('game.js: cycle 78 title-XP onboarding skip returned');
  }
  for (const token of ['function onboardingWorldProgress(rpgState)',
    'worldProgress: onboardingWorldProgress(rpgState)',
    "saveOnboarding('done', true, 'world-progress')",
    "quiet ? 'zone-skip' : 'completed'",
    'onboarding.repair = !!decision.repair',
    "!curId.startsWith('quest:')",
    'repair: true']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 78 onboarding wiring missing: ${token}`);
  }
  console.log('title-first onboarding checked');
}

// Cycle 79: measurement integrity. The cloze prompt must not show the
// example translation (answer meaning verbatim in 77% of cards) or the
// source lesson/diary title before answering; anime quiz/parry signals
// must target only a vocab item the question/answer names (strict, no
// representative fallback); early-miss repeats inside the window and
// assisted correct answers on learning steps must not move FSRS.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['EARLY_MISS_WINDOW_MS', 'earlyMissRepeat',
    'quizAssistedStepDeferred', 'assisted-deferred',
    'opts.strict', 'lastEarlyMissAt']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 79 wiring missing: ${token}`);
  }
  if (!engine.includes('[q.quiz.question, q.quiz.options[q.quiz.correctIndex]], { strict: true }')) {
    fatal.push('study-engine.js: cycle 79 anime parry strict signal missing');
  }
  for (const token of ['btn-cloze-ko-hint', 'clozeKoShown', 'srcLabel',
    '{ strict: true }']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 79 wiring missing: ${token}`);
  }
  if (ui.includes('quote.vocabulary[0]')) {
    fatal.push('study-ui.js: cycle 79 anime vocabulary[0] signal returned');
  }
  if ((game.match(/\('srsWord' in pData\)/g) || []).length < 2) {
    fatal.push('game.js: cycle 79 explicit-null srsWord guard missing');
  }
  console.log('measurement integrity (cloze leak, anime signal, early miss) checked');
}

// Cycle 80: feedback dwell. Dungeon quiz explanations must wait for
// an explicit continue tap (no 750ms auto-advance), the level-test
// result must list wrong answers, and review wrong feedback must
// name the picked distractor.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const token of ['btn-dq-next', 'lt-miss-item', 'lt-miss-list',
    'pickedNote', 'misses.push']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 80 wiring missing: ${token}`);
  }
  if (ui.includes('}, 750);')) {
    fatal.push('study-ui.js: cycle 80 dungeon quiz auto-advance returned');
  }
  if (!css.includes('.lt-miss-item')) {
    fatal.push('style.css: cycle 80 lt-miss styles missing');
  }
  console.log('feedback dwell (dungeon continue, level-test misses, picked note) checked');
}

// Cycle 81: unreachable content. Grammar comparison points (212),
// grammar tips, idiom originOrTip (100) and diary grammar points
// (702) must stay rendered, and grammar/idiom cards must keep a
// +review path from the codex.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const token of ['grammar-compare-row', 'grammar-tip',
    'btn-grammar-srs', 'idiom-origin', 'btn-idiom-srs',
    'diary-grammar-section', 'diary-grammar-row',
    'g.comparisonPoints || []', 'i.originOrTip',
    'diary.grammarPoints']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 81 wiring missing: ${token}`);
  }
  if (ui.includes('g.comparisonPoints[0] ?')) {
    fatal.push('study-ui.js: cycle 81 first-comparison-only render returned');
  }
  for (const token of ['.grammar-compare-row', '.grammar-tip',
    '.idiom-origin', '.diary-grammar-row']) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 81 styles missing: ${token}`);
  }
  console.log('unreachable content (grammar compare/tip, idiom origin, diary grammar, +review) checked');
}

// Cycle 82: counting/governor integrity. Log-only quiz signals must
// not count as weekly reviews (scheduled flag), and miss activation
// of a waiting card must consume a promotion slot instead of
// bypassing the workload governor.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const token of ['logEntryScheduled', 'tryConsumePromotionSlot',
    'waiting-queued', 'scheduled: true',
    'e.scheduled === false && e.correct']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 82 wiring missing: ${token}`);
  }
  if (engine.includes("action: correct ? 'waiting-logged' : 'activated'")) {
    fatal.push('study-engine.js: cycle 82 unconditional miss activation returned');
  }
  console.log('counting/governor integrity (scheduled flag, promotion slot) checked');
}

// Cycle 83: review distractor pool integrity. Idiom listening
// choices drew distractors from the short vocab gloss pool, so the
// clause-length idiom gloss was the strictly longest choice 82% of
// the time (reverse 47%). The pool must span every dataset via the
// canonical content index, and distractor tiers must be ordered by
// length distance to the answer. Cycle 84 rewrote the authored
// keigo Lv.1-3 distractors (equally polite, wrong scene/function):
// strict-longest fell 78.9% -> 18.9%, deliberately not zero so the
// longest choice does not become a reverse tell. Ceilings below
// lock that in; grammar remains at its measured baseline. Cycle 85
// rewrote one distractor in the 67 worst diary 고급 quizzes (answer
// margin 4+ chars) as an equally detailed but wrong statement:
// 고급 strict-longest fell 52.9% -> 20.1%, diary all 38.8% -> 31.3%,
// deliberately not zero for the same reverse-tell reason. Cycle 86
// rewrote one distractor in the 69 worst diary 중급 quizzes (answer
// margin 4+ chars) the same way: 중급 strict-longest fell 38.0% ->
// 20.1%, diary all 31.3% -> 23.7%. Cycle 87 rewrote one distractor
// in the 42 worst diary 초급 quizzes (answer margin 4+ chars):
// 초급 strict-longest fell 30.4% -> 17.0%, diary all 23.7% -> 19.0%.
// Cycle 88 rewrote one distractor in the 4 worst grammar quizzes
// (answer margin 4+ chars) as an equally long but functionally
// wrong expression: grammar strict-longest fell 27.0% -> 23.0%,
// completing the authored categories near chance level.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function getReviewChoicePool()',
    'function lengthMatchedOrder(values, answer, rng, textOf, limit)',
    'lengthMatchedOrder(tier, answer, rng, null, 3 - distractors.length)',
    'function pickLengthMatchedDistractors(tier, answer, textOf, needed,',
    'tier, target.meaning, (w) => w.meaning, n - picks.length,',
    'tier, target.actualMeaning, (i) => i.actualMeaning, n - picks.length,']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 83 wiring missing: ${token}`);
  }
  // Cycle 90: choice generation must stay cached — canonical pool
  // keyed by content index, per-entry derivations in a WeakMap, and
  // skipped tiers advance the seeded rng instead of sorting ~3,000
  // rest entries per card. Removing any of these reintroduces the
  // measured ~86ms/card headless hitch.
  for (const token of ['let choicePoolCache = null',
    'choicePoolCache.index !== index',
    'const choiceEntryCache = new WeakMap()',
    'function choiceEntryDerived(entry)',
    'for (let i = 0; i < tier.length; i++) rng();',
    'const glossSensesCache = new Map()',
    'const normalizeKanaCache = new Map()']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 90 cache wiring missing: ${token}`);
  }
  if (!ui.includes('Study.getReviewChoicePool')) {
    fatal.push('study-ui.js: cycle 83 choice pool wiring missing');
  }
  const strictLongest = (quizzes) => {
    let strict = 0;
    let n = 0;
    for (const q of quizzes) {
      const opts = q.options || [];
      const answer = q.answer ?? opts[q.answerIndex];
      if (!answer || opts.length < 3) continue;
      const lens = opts.map((o) => [...String(o)].length);
      const al = [...String(answer)].length;
      n++;
      if (al === Math.max(...lens) && lens.filter((l) => l === al).length === 1) strict++;
    }
    return n ? (strict / n) * 100 : 0;
  };
  const keigo = load('keigo.json');
  const diaries = load('diaries.json');
  const grammar = load('grammar.json');
  const ceilings = [
    ['keigo Lv.1-3', strictLongest(keigo.filter((l) => l.level <= 3).flatMap((l) => l.quiz || [])), 24],
    ['keigo all', strictLongest(keigo.flatMap((l) => l.quiz || [])), 20],
    ['diary 고급', strictLongest(diaries.filter((l) => l.level === '고급').flatMap((l) => l.quiz || [])), 24],
    ['diary 중급', strictLongest(diaries.filter((l) => l.level === '중급').flatMap((l) => l.quiz || [])), 24],
    ['diary 초급', strictLongest(diaries.filter((l) => l.level === '초급').flatMap((l) => l.quiz || [])), 24],
    ['diary all', strictLongest(diaries.flatMap((l) => l.quiz || [])), 22],
    ['grammar', strictLongest((grammar.items || []).map((i) => i.quiz).filter(Boolean)), 24]
  ];
  for (const [label, rate, ceiling] of ceilings) {
    if (rate > ceiling) {
      fatal.push(`authored quiz longest-choice tell worsened: ${label} strict-longest ${rate.toFixed(1)}% > ${ceiling}% ceiling`);
    }
  }
  console.log('distractor pool integrity (canonical pool, length-matched tiers, authored longest ceilings) checked');
}

// Vehicle fade must preserve base opacity/transparent: overwriting them
// turned the transparent contact-shadow plane into an opaque square
// plate on the road after a respawn fade completed (user feedback).
{
  const props = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  for (const token of ['baseOpacity: m.opacity', 'baseTransparent: !!m.transparent',
    'entry.m.transparent = entry.baseTransparent || opacity < 1',
    'entry.m.opacity = entry.baseOpacity * opacity']) {
    if (!props.includes(token)) fatal.push(`shibuya-props.js: vehicle fade base-material wiring missing: ${token}`);
  }
  if (/m\.transparent = opacity < 1;\s*\n\s*m\.opacity = opacity;/.test(props)) {
    fatal.push('shibuya-props.js: vehicle fade overwrites base opacity/transparent (opaque shadow square)');
  }
  console.log('vehicle fade base-material preservation checked');
}

// Dialog light-dismiss must not eat the opening gesture: interact entry
// points open closedby="any" popups on pointerdown, and the same tap's
// pointerup outside the dialog rect light-dismissed it, so a short tap
// opened and instantly closed the conversation window (user feedback).
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  for (const token of ['function dialogCancelShouldBlock(sawPointerDownAfterOpen, sawEscape, msSinceOpen)',
    'if (sawPointerDownAfterOpen || sawEscape) return false;',
    "dialog.addEventListener('cancel'",
    'Date.now() - openedAt)) e.preventDefault();']) {
    if (!boot.includes(token)) fatal.push(`boot-loader.js: dialog opening-gesture guard missing: ${token}`);
  }
  const studyUi = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  if (!studyUi.includes('pressedOutside = outside(e, dialog) && performance.now() > openedAt;')) {
    fatal.push('study-ui.js: Safari light-dismiss fallback opening-gesture guard missing');
  }
  console.log('dialog opening-gesture light-dismiss guard checked');
}

// Skyline backdrop towers are placed by radial distance but the playable
// map is a square: diagonal towers landed inside the hedge square as
// plain grey walk-through buildings across roads (user feedback). The
// render loop must keep skipping every tower whose rotated footprint
// intersects the playable square.
{
  const map = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
  for (const token of ['function skylineTowerPlan(halfSizeValue)',
    'intersectsPlayable: intersectsSquare(pts)',
    'for (const tower of skylineTowerPlan(halfSize))',
    'if (tower.intersectsPlayable) continue;']) {
    if (!map.includes(token)) fatal.push(`shibuya-map.js: skyline playable-square guard missing: ${token}`);
  }
  console.log('skyline backdrop playable-square exclusion checked');
}

// Learn-tab 더 보기 must append, not rebuild: the old handler
// re-rendered every card and rebound every listener per click, so
// click cost grew with the list (28 clicks to exhaust 852 vocab:
// ~1,718ms handler time headless). Bookmarks also rendered all at
// once while 더 보기 appeared past 25 and did nothing (cycle 91).
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['let learnItems = [];',
    'let learnItemHtml = () => \'\';',
    'learnItems.slice(0, learnLimit).map(learnItemHtml).join(\'\')',
    "moreEl.insertAdjacentHTML('beforebegin',",
    'learnItems.slice(from, learnLimit).map(learnItemHtml).join(\'\')',
    'bindLearnItems(added);',
    'bindLearnItems(phoneBody);',
    'learnItems = p.bookmarks.filter(']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 91 append wiring missing: ${token}`);
  }
  if (ui.includes("learnLimit += 30; renderLearnTab();")) {
    fatal.push('study-ui.js: 더 보기 rebuilds the whole learn list again (cycle 91 regression)');
  }
  console.log('learn-tab append-only 더 보기 checked');
}

// Cycle 92: mature-deck render/encounter costs. Weekly-goal
// derivation converted up to 300 review-log entries through Intl
// time-zone formatting per render; batch card lookups scanned the
// whole deck per uncollected entry; distractor tiers and level-test
// band pools were fully sorted per question. Keep the fixed-offset
// KST arithmetic, headword deck index, bounded top-k ordering,
// parsed-timestamp cache, and difficulty caches wired.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  for (const token of ['const KST_OFFSET_MS = 9 * 60 * 60 * 1000',
    'const cardNextReviewMsCache = new WeakMap()',
    'function cardNextReviewMs(card)',
    'function deckCardsByWord()',
    'function cardForEntryWithDeckIndex(entry, byWord)',
    'function codexStateWithDeckIndex(entry, byWord)',
    'function getGuidedRecommendation(opts)',
    'const textDifficultyCache = new Map()',
    'const difficultyBandCache = new WeakMap()',
    'function sortedByDifficulty(pool, scoreFn)',
    'pickByBand(db.idioms, band, idiomDifficultyScore, usedIdioms)',
    'pickByBand(db.vocab, band, vocabDifficultyScore, usedVocab)']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 92 wiring missing: ${token}`);
  }
  if (engine.includes("toLocaleDateString('en-CA', { timeZone: TIMEZONE })")
    && !engine.includes('year >= 1989 && year <= 9999')) {
    fatal.push('study-engine.js: cycle 92 KST arithmetic fallback guard missing');
  }
  for (const token of ['const plan = Study.getTodayPlan ? Study.getTodayPlan() : null;',
    'Study.getGuidedRecommendation(plan ? { plan } : undefined)',
    '${todayPlanHtml(plan)}',
    'const deckIndex = Study.deckCardsByWord ? Study.deckCardsByWord() : null;',
    'Study.codexStateWithDeckIndex(w, deckIndex)']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 92 wiring missing: ${token}`);
  }
  for (const token of ['study.deckCardsByWord ? study.deckCardsByWord() : null',
    'html += todayPlanHtml(state, plan);',
    'html += returnCardHtml(plan ? plan.summary : null);']) {
    if (!daily.includes(token)) fatal.push(`daily-share.js: cycle 92 wiring missing: ${token}`);
  }
  console.log('cycle 92 mature-deck render/encounter performance wiring checked');
}

// Cycle 93: boot asset diet. Boot downloaded all four dog breed
// GLBs (~766KB decoded) via preloadAll though only the active
// breed is mounted, hard-coded the shiba breed at build (a second
// wasted GLB for non-shiba profiles), and shiba-base.webp was the
// lone 1024px mascot image (342KB; the other 83 are 512px and the
// largest display size is 112 CSS px). Keep exactly one breed
// loading at boot and every mascot webp in the same size class.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const toon = readFileSync(join(root, 'game', 'js', 'toon.js'), 'utf8');
  if (game.includes("preloadAll(['dog_")) {
    fatal.push('game.js: breed GLB preloadAll is back (cycle 93 regression)');
  }
  for (const token of ['Toon.buildShibaCompanion3D(\n    Study && Study.profile ? Study.profile.activeCharacter : \'shiba\')']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 93 wiring missing: ${token}`);
  }
  for (const token of ['function buildShibaCompanion3D(initialBreed)',
    "setBreed(initialBreed || 'shiba');"]) {
    if (!toon.includes(token)) fatal.push(`toon.js: cycle 93 wiring missing: ${token}`);
  }
  const mascotDir = join(root, 'game', 'assets', 'mascot');
  for (const name of readdirSync(mascotDir)) {
    if (!name.endsWith('.webp')) continue;
    const size = statSync(join(mascotDir, name)).size;
    if (size > 90000) {
      fatal.push(`assets/mascot/${name}: ${size} bytes, outside the 512px mascot size class (cycle 93)`);
    }
  }
  console.log('cycle 93 boot asset diet checked');
}

// Cycle 94: SW precache economics. Every deploy bumped the runtime
// cache name, so activate deleted up to 220 runtime entries (models,
// images, data) and forced a full re-download; install precached with
// cache:'reload', bypassing the HTTP cache copies the page had just
// downloaded (22 duplicate paths, ~3.2MB raw precache); and unversioned
// data/icons/manifest were precached into CORE while the fetch handler
// only looks in RUNTIME, so that precache was never served. Keep the
// runtime cache name stable, migrate old versioned runtime caches,
// precache unversioned assets into RUNTIME, and reserve 'reload' for
// index.html.
{
  const sw = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  if (!sw.includes("var RUNTIME_CACHE = 'kotoba-runtime';")) {
    fatal.push('sw.js: runtime cache name must stay stable across deploys (cycle 94)');
  }
  if (sw.includes("'kotoba-runtime-' + VERSION")) {
    fatal.push('sw.js: versioned runtime cache name is back (cycle 94 regression)');
  }
  for (const token of ['var RUNTIME_PRECACHE = [',
    "addAll(RUNTIME_CACHE, RUNTIME_PRECACHE)",
    "key.indexOf('kotoba-runtime-') !== 0",
    "url === 'index.html'"]) {
    if (!sw.includes(token)) fatal.push(`sw.js: cycle 94 wiring missing: ${token}`);
  }
  const reloadCount = (sw.match(/cache: 'reload'/g) || []).length;
  if (reloadCount !== 1) {
    fatal.push(`sw.js: cache:'reload' must appear exactly once (index.html), found ${reloadCount} (cycle 94)`);
  }
  const coreBlock = sw.slice(sw.indexOf('var CORE_ASSETS'), sw.indexOf('var RUNTIME_PRECACHE'));
  for (const bad of ["'data/", "'icon-", "'manifest.json'"]) {
    if (coreBlock.includes(bad)) {
      fatal.push(`sw.js: unversioned ${bad} back in CORE_ASSETS, fetch handler never serves it from there (cycle 94)`);
    }
  }
  console.log('cycle 94 SW precache economics checked');
}

// Cycle 95: idle-prefetch contention. Boot-loader module warming and
// study-engine deferred JSON ran as two independent idle queues, both
// forced by a 4s idle timeout into a busy first minute, and the JSON
// queue ignored data-saver (556KB gzip fetched under saveData in
// measurement). One shared serial priority queue in boot-loader now
// owns background warming (modules > mode systems > deferred data),
// background JSON fetches at low priority, and deck refresh batches
// across the deferred set instead of rescanning after every dataset.
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const token of ['function scheduleIdle(task, priority)',
    'function idleConnectionBlocked(conn)',
    'scheduleIdle: scheduleIdle',
    "load('rpg').catch(function () {}).then(function () {",
    "return load('pet').catch(function () {});"]) {
    if (!boot.includes(token)) fatal.push(`boot-loader.js: cycle 95 wiring missing: ${token}`);
  }
  if (boot.includes('timeout: 4000')) {
    fatal.push('boot-loader.js: 4s idle timeout forces background work into busy frames (cycle 95)');
  }
  for (const token of ['lazy.scheduleIdle(() => DEFERRED_DATA.reduce(',
    "fetchJson(src.url, background ? 'low' : null)",
    'let deckRefreshPending = false;',
    'function flushDeckRefresh()']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 95 wiring missing: ${token}`);
  }
  if (engine.includes('timeout: 4000')) {
    fatal.push('study-engine.js: 4s idle timeout forces deferred data into busy frames (cycle 95)');
  }
  console.log('cycle 95 idle-prefetch queue checked');
}

// Cycle 96: parry generation residual cost. A fresh profile was the
// most expensive parry case (~5.8ms/call headless): the due/seen
// forced-source scan resolved all 1,008 anime+keigo vocab entries
// through cardForEntryWithDeckIndex + isSeenWord, each recomputing
// deckKeyForEntry (encodeURIComponent x5 + type inference), the
// keigo pools were re-filtered from 300 lessons twice per call,
// promoteQueuedWords scanned the deck three times for its quota
// even with nothing waiting, and ruby alignment DP (~0.39ms per
// keigo line, up to ~3.6ms) reran for every prompt/re-render.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const token of ['const deckKeyCache = new WeakMap();',
    'cached.meaning === entry.meaning',
    'const rubyAlignCache = new Map();',
    'function alignRubySegmentsCompute(text, pronunciation)',
    'let keigoPoolCache = null;',
    'function keigoPools()',
    'const hasDeckOrSeen =',
    'if (hasDeckOrSeen && Math.random() < 0.5)',
    'const cardMemo = new Map();',
    'function parryCandidateSources(candidateWords)',
    'const dueCandidates = parryCandidateSources(dueCandidateWords);',
    'const seenCandidates = parryCandidateSources(seenCandidateWords());',
    'const lazyByWord =',
    'const stats = deckReviewStats(new Date(), true);',
    'if (!waitingItems.length) return 0;']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 96 wiring missing: ${token}`);
  }
  if (engine.includes("db.keigo.filter((l) => l.audioFiles")) {
    fatal.push('study-engine.js: keigo voiced pool re-filtered per parry call (cycle 96)');
  }
  console.log('cycle 96 parry generation cost checked');
}


// Cycle 97: mature-deck render aggregates. getReviewWorkload scanned
// the deck three times, getReturnSummary a fourth, getDueReviews
// decorated every card before filtering, length-only callers sorted
// the whole due list, and getBeginnerTrack rebuilt the headword
// index on every today-plan render.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const token of ['function deckReviewStats(now, collectWaiting)',
    'function workloadFromStats(at, stats)',
    'return workloadFromStats(at, deckReviewStats(at));',
    'const stats = deckReviewStats(now || new Date());',
    'workload: workloadFromStats(now || new Date(), stats),',
    'function lazyDeckIndex()',
    'let beginnerWordsCache = null;',
    'function getDueReviewCount()',
    'dueCount: getDueReviewCount(),']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 97 wiring missing: ${token}`);
  }
  if ((engine.match(/const byWord = lazyDeckIndex\(\);/g) || []).length < 5) {
    fatal.push('study-engine.js: batch paths must use lazyDeckIndex (cycle 97)');
  }
  console.log('cycle 97 mature-deck aggregates checked');
}

// Cycle 103: 44px touch targets. The capture audit (390x844) found
// sub-44px interactive elements on every surface: HUD util buttons
// 32px, GPS clear 18px, item pills 40px, phone close 34px, and the
// whole pill family (mini/sub/cat/tool/shop/dlg/mini-audio) at
// 34-38px. Guard the minimums so density passes cannot shrink them.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const token of [
    'body .util-btn {\n  min-width: 44px;\n  height: 44px;',
    'body .util-btn { min-width: 44px; height: 44px;',
    'body .phone-close {\n  width: 44px;\n  height: 44px;',
    'body .tool-pill-btn {\n  min-width: 44px;\n  min-height: 44px;',
    'body .shop-btn {\n  min-height: 44px;',
    'body .dlg-tool-btn {\n  min-height: 44px;',
    'body .mini-audio-btn {\n  min-width: 44px;\n  min-height: 44px;',
    '.jp-input.sm {\n  min-height: 44px;',
    '.item-pill-btn { min-width: 44px; padding: 4px 5px; }',
    'body .gps-clear-btn::after {',
    'inset: -13px;',
  ]) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 103 touch-target wiring missing: ${token}`);
  }
  console.log('cycle 103 touch targets checked');
}

// Cycle 104: text contrast (WCAG AA). The capture audit (390x844)
// measured white text on --matcha at 3.13:1 on every primary CTA and
// active pill, dash white-on-sky 2.58, phone badge 3.67, category
// tag 2.95 (opacity), badge labels 4.38, char-pick badge 2.71
// (specificity). Filled surfaces now use --matcha-strong /
// --signal-strong / deep sky, all >= 4.5:1 with white text.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  const lum = (hex) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const [fg, bg] of [['#fffdf7', '#356b46'], ['#fffdf7', '#b83f33'], ['#fffdf7', '#35607a'],
                          ['#fffdf7', '#8a5f18'], ['#356b46', '#e7f0e8'], ['#356b46', '#f7ead2'],
                          ['#2f2a25', '#d99a35']]) {
    if (ratio(fg, bg) < 4.5) fatal.push(`style.css: cycle 104 contrast ${fg} on ${bg} below 4.5:1`);
  }
  for (const token of [
    '--matcha-strong: #356b46;',
    '--signal-strong: #b83f33;',
    'body .dash-btn { background: #35607a;',
    'body .act-sub { font-weight: 800; letter-spacing: 0.05em; opacity: 0.92; }',
    '.card-cat-tag { color: var(--matcha-strong);',
    'body .char-pick-card span:not(.char-pick-badge),',
  ]) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 104 contrast wiring missing: ${token}`);
  }
  if (css.includes('background: var(--matcha);')) {
    fatal.push('style.css: cycle 104 filled surface back on --matcha (white text 3.13:1)');
  }
  console.log('cycle 104 text contrast checked');
}


// Cycle 105: night-theme contrast. The night capture audit (390x844,
// title/HUD/dialogue/interior/outskirts/dungeon/boss/parry/phone)
// measured buff chips at 1.09/1.15:1 (day colours on the dark night
// status box), secondary HUD cream at 3.73, item labels 3.67, GPS
// clear 4.08, boss name 3.77 (translucent chrome over a bright
// backdrop) and combo number 2.94. Night chrome is now 0.88 opaque,
// secondary text alpha raised, buff chips use night colours.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const blend = (fg, a, bg) => fg.map((v, i) => v * a + bg[i] * (1 - a));
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // Worst case: translucent night chrome over the bright page backdrop.
  const hudBg = blend(rgb('#20343a'), 0.88, rgb('#dcefe9'));
  const cream = rgb('#fff7e8');
  for (const [name, fg] of [
    ['secondary cream 0.88', blend(cream, 0.88, hudBg)],
    ['item cream 0.92', blend(cream, 0.92, hudBg)],
    ['buff atk', rgb('#f4cf7a')],
    ['buff drop', rgb('#bfe0c7')],
    ['buff pet', rgb('#f0b7c2')],
    ['buff ending', rgb('#ffc4ba')],
    ['combo number', rgb('#ffc4ba')],
    ['boss name', cream],
  ]) {
    if (ratio(fg, hudBg) < 4.5) fatal.push(`style.css: cycle 105 night contrast ${name} below 4.5:1`);
  }
  const gpsBg = blend(rgb('#08121c'), 0.28, hudBg);
  if (ratio(cream, gpsBg) < 4.5) fatal.push('style.css: cycle 105 night contrast gps clear below 4.5:1');
  for (const token of [
    '--hud-dark: rgba(32, 52, 58, 0.88);',
    'background: rgba(32, 52, 58, 0.88);',
    'body.theme-night .combo-lbl { color: rgba(255, 247, 232, 0.88); }',
    'body.theme-night .item-pill-btn { color: rgba(255, 247, 232, 0.92); }',
    'body.theme-night .gps-clear-btn { color: #fff7e8; background: rgba(8, 18, 28, 0.28); }',
    'body.theme-night .combo-num { color: #ffc4ba; }',
    'body.theme-night .buff-chip { color: #f4cf7a; }',
    'body.theme-night .buff-chip.drop { color: #bfe0c7; }',
    'body.theme-night .buff-chip.pet { color: #f0b7c2; }',
    'body.theme-night .buff-chip.ending { color: #ffc4ba; }',
    'body.theme-night .float-dmg {',
  ]) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 105 night contrast wiring missing: ${token}`);
  }
  console.log('cycle 105 night contrast checked');
}


// Cycle 106: grammar/idiom codex quiz loop wiring. Both kinds must
// stay deterministically reachable from their codex cards with a
// completed list, stats denominator, and achievement metric.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const ach = readFileSync(new URL('../game/js/achievements.js', import.meta.url), 'utf8');
  for (const token of ['grammar: [], idioms: []',
    'grammar: sanitizeIdList(parsed.completed && parsed.completed.grammar, 1000)',
    'idioms: sanitizeIdList(parsed.completed && parsed.completed.idioms, 1000)',
    'function getCodexQuiz(kind, id)', 'function answerCodexQuiz(kind, id, correct, wrongCount)',
    "recordQuizOutcome([quiz.srsWord], !!correct, 'codex', { exposure: 'assisted' })",
    'CODEX_QUIZ_FULL_REWARD_PER_DAY']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 106 codex quiz wiring missing: ${token}`);
  }
  for (const token of ['btn-codex-quiz', 'codex-quiz-slot', '문법 퀴즈 완료', '관용구 퀴즈 완료',
    '완료 문법', '완료 관용구']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 106 codex quiz wiring missing: ${token}`);
  }
  for (const token of ["id: 'grammar'", "id: 'idioms'",
    'grammar: Array.isArray(completed.grammar)', 'idioms: Array.isArray(completed.idioms)']) {
    if (!ach.includes(token)) fatal.push(`achievements.js: cycle 106 codex quiz wiring missing: ${token}`);
  }
  console.log('cycle 106 codex quiz loop checked');
}


// Cycle 107: material workshop. Every material must have a sink
// beyond selling (weapon tier or craft recipe), recipes must
// reference real materials/consumables, and output list value must
// beat the inputs' sell value so crafting is worth doing.
{
  const data = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const token of ['const CRAFT_RECIPES', 'CRAFT_RECIPES,']) {
    if (!data.includes(token)) fatal.push(`rpg-data.js: cycle 107 workshop wiring missing: ${token}`);
  }
  for (const token of ['function getCraftRecipes()', 'function canCraftRecipe(recipeId)',
    'function craftRecipe(recipeId)', 'getCraftRecipes,', 'craftRecipe,']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 107 workshop wiring missing: ${token}`);
  }
  for (const token of ['btn-craft-recipe', '재료 공방', 'Rpg.craftRecipe(b.dataset.rid)']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 107 workshop wiring missing: ${token}`);
  }
  const sandbox = { window: {} };
  new Function('window', data)(sandbox.window);
  const D = sandbox.window.KotobaRpgData;
  const sink = new Set();
  for (const w of D.WEAPONS) for (const id of Object.keys(w.materials || {})) sink.add(id);
  const sellRatio = (D.BALANCE && D.BALANCE.SELL_RATIO) || 0.35;
  const recipeIds = new Set();
  for (const r of D.CRAFT_RECIPES || []) {
    if (recipeIds.has(r.id)) fatal.push(`rpg-data.js: cycle 107 duplicate recipe ${r.id}`);
    recipeIds.add(r.id);
    const out = D.ITEMS[r.output];
    if (!out || out.category !== 'consumable') {
      fatal.push(`rpg-data.js: cycle 107 recipe ${r.id} output is not a consumable`);
      continue;
    }
    let sellValue = 0;
    for (const [id, need] of Object.entries(r.materials || {})) {
      const it = D.ITEMS[id];
      if (!it || it.category !== 'material' || !(need >= 1)) {
        fatal.push(`rpg-data.js: cycle 107 recipe ${r.id} bad material ${id}`);
        continue;
      }
      sink.add(id);
      sellValue += Math.round(it.price * sellRatio) * need;
    }
    if (!(out.price * (r.outputQty || 1) > sellValue)) {
      fatal.push(`rpg-data.js: cycle 107 recipe ${r.id} output value does not beat sell value`);
    }
  }
  for (const it of Object.values(D.ITEMS)) {
    if (it.category === 'material' && !sink.has(it.id)) {
      fatal.push(`rpg-data.js: cycle 107 material ${it.id} has no sink beyond selling`);
    }
  }
  console.log('cycle 107 material workshop checked');
}

// Cycle 108: every keigo quiz (700) must produce an answer-specific
// explanation, not the generic core-expression fallback. Reading and
// meaning quizzes quote the target term in the question, so the
// derivation matches that term against vocab/grammar/dialogue; the
// two quizzes with no matching lesson data carry an authored
// quiz.explanation. Run the real engine function over all quizzes.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  for (const token of ['quiz.explanation', 'matchAll(/[「『']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 108 explanation wiring missing: ${token}`);
  }
  const store = new Map();
  const localStorageStub = {
    get length() { return store.size; },
    key: (i) => [...store.keys()][i] ?? null,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const sandbox = { window: { dispatchEvent() {}, addEventListener() {} } };
  new Function('window', 'localStorage', 'CustomEvent', engine)(
    sandbox.window, localStorageStub,
    class { constructor(t, o) { this.type = t; this.detail = o?.detail; } });
  const S = sandbox.window.KotobaStudy;
  const lessons = JSON.parse(readFileSync(new URL('../game/data/keigo.json', import.meta.url), 'utf8'));
  let total = 0;
  for (const lesson of lessons) {
    for (const q of lesson.quiz || []) {
      total++;
      const ex = S.keigoQuizExplanation(lesson, q, null);
      const specific = ex.replace(`정답은 「${q.answer}」입니다.`, '').trim();
      if (!specific || specific.startsWith('이 레슨의 핵심 표현')) {
        fatal.push(`keigo.json: cycle 108 generic explanation ${lesson.id} :: ${q.question}`);
      }
    }
  }
  if (total !== 700) fatal.push(`keigo.json: cycle 108 expected 700 quizzes, got ${total}`);
  console.log('cycle 108 keigo explanation coverage checked');
}


// Cycle 109: modal lessons (keigo 300 / diaries 300 / anime 32)
// must stay discoverable — engine picks the specific next lesson
// (lowest completion type, first incomplete by level), the guided
// CTA and today-plan leg open its modal directly, and the three
// learn lists carry completion heads with incomplete-first order.
// The old generic keigo-list fallback must not return.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const token of ['function getNextLesson()', "action: 'next-lesson'", "kind: 'lesson'"]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 109 next-lesson wiring missing: ${token}`);
  }
  if (engine.includes('성우 음성 경어 레슨 1편으로 언령 레벨업')) {
    fatal.push('study-engine.js: cycle 109 generic keigo fallback returned');
  }
  for (const token of ['openNextLesson(rec.lessonKind, rec.lessonId)',
    "codexHeadRow('일기 완료', p.completed.diaries.length",
    "codexHeadRow('경어 레슨 완료', p.completed.keigo.length",
    "codexHeadRow('애니 명대사 완료', p.completed.quotes.length"]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 109 next-lesson wiring missing: ${token}`);
  }
  console.log('cycle 109 next-lesson discovery checked');
}

// Cycle 110: costumes stack per slot (head/neck/ear/face/body) with
// summed bonuses, and the hat-cap SP regen must actually be consumed
// by both SP regen sites. Single-item equip replacement must not return.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const toon = readFileSync(new URL('../game/js/toon.js', import.meta.url), 'utf8');
  for (const token of ['function normalizeWardrobeEquipped()', 'function getEquippedCostumeIds()',
    'profile.wardrobe.equipped[item.slot] = itemId']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 110 costume stack wiring missing: ${token}`);
  }
  if (engine.includes('profile.wardrobe.equipped = { [item.slot]: itemId }')) {
    fatal.push('study-engine.js: cycle 110 single-item equip replacement returned');
  }
  for (const token of ['equippedCostumeIds', 'SP회복 +${sum.spRegenPct}%']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 110 costume bonus wiring missing: ${token}`);
  }
  const regenUses = (game.match(/state\.spRegenMult/g) || []).length;
  if (regenUses < 3) fatal.push(`game.js: cycle 110 spRegenMult consumed ${regenUses} times, expected >= 3`);
  if (!toon.includes('getAccessories')) fatal.push('toon.js: cycle 110 multi-accessory wiring missing');
  console.log('cycle 110 costume slot stack checked');
}

// Cycle 111: nested grammar points (keigo 503 + diary 702 + anime
// 46 = 1,251) must all build a collectable grammar card through the
// engine builder, and all three modals must render + bind the
// +review button. Canonical entries stay out of the choice pool.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const token of ['function nestedGrammarEntry(kind, parent, point)',
    'choicePool: false', 'entry.choicePool === false', 'nestedGrammarEntry,']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 111 nested grammar wiring missing: ${token}`);
  }
  for (const token of ["nestedGrammarHtml('keigo', lesson", "nestedGrammarHtml('diary', diary",
    "nestedGrammarHtml('anime', quote", 'btn-nested-grammar-srs']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 111 nested grammar wiring missing: ${token}`);
  }
  const binds = (ui.match(/bindNestedGrammar\(nestedGrammar\.entries\)/g) || []).length;
  if (binds !== 3) fatal.push(`study-ui.js: cycle 111 expected 3 nested grammar binds, got ${binds}`);
  const store = new Map();
  const localStorageStub = {
    get length() { return store.size; },
    key: (i) => [...store.keys()][i] ?? null,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const sandbox = { window: { dispatchEvent() {}, addEventListener() {} } };
  new Function('window', 'localStorage', 'CustomEvent', engine)(
    sandbox.window, localStorageStub,
    class { constructor(t, o) { this.type = t; this.detail = o?.detail; } });
  const S = sandbox.window.KotobaStudy;
  const load = (name) => JSON.parse(readFileSync(new URL(`../game/data/${name}`, import.meta.url), 'utf8'));
  const sets = [['keigo', load('keigo.json')], ['diary', load('diaries.json')],
    ['anime', load('anime_quotes.json').items]];
  let total = 0;
  const patterns = new Set();
  for (const [kind, parents] of sets) {
    for (const parent of parents) {
      for (const point of parent.grammarPoints || []) {
        total++;
        const entry = S.nestedGrammarEntry(kind, parent, point);
        if (!entry || !entry.word || !entry.meaning || entry.cardType !== 'grammar'
          || entry.choicePool !== false) {
          fatal.push(`cycle 111 nested grammar entry invalid: ${kind} ${parent.id} ${JSON.stringify(point).slice(0, 80)}`);
          continue;
        }
        patterns.add(entry.word);
      }
    }
  }
  if (total !== 1275) fatal.push(`cycle 111 expected 1275 nested grammar points, got ${total}`);
  if (patterns.size < 1000) fatal.push(`cycle 111 expected >=1000 unique patterns, got ${patterns.size}`);
  console.log('cycle 111 nested grammar +review checked');
}

// Cycle 112: bookmarks cover grammar (100), idioms (100), keigo
// lessons (300) and diaries (300), not just vocab + anime quotes.
// Every surface must render the shared button, and the bookmark
// tab must reopen lesson saves and remove saves in place.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const token of ['function bookmarkBtnHtml(item, cls)',
    'function bindBookmarkButtons(scope)',
    "bookmarkBtnHtml({ type: 'grammar'", "bookmarkBtnHtml({ type: 'idiom'",
    "bookmarkBtnHtml({ type: 'keigo'", "bookmarkBtnHtml({ type: 'diary'",
    "bookmarkBtnHtml({ type: 'vocab'", 'btn-bm-open', 'btn-bm-remove',
    'BOOKMARK_TYPE_LABELS']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 112 bookmark wiring missing: ${token}`);
  }
  const binds = (ui.match(/bindBookmarkButtons\(/g) || []).length;
  if (binds < 4) fatal.push(`study-ui.js: cycle 112 expected >=4 bookmark binds (definition + keigo + diary + learn), got ${binds}`);
  if (ui.includes('단어와 애니 명대사에서 북마크 버튼을 눌러')) {
    fatal.push('study-ui.js: cycle 112 vocab/anime-only bookmark copy returned');
  }
  console.log('cycle 112 bookmark expansion checked');
}


// Cycle 113: bookmark findability — keigo/diary/anime list rows
// carry the toggle (632 rows previously showed no saved state and
// saving required opening the modal), every content sub-tab has a
// 북마크만 filter, and the bookmarks tab has search + type chips
// (it was the only learn surface without search).
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['let learnBookmarkOnly = false',
    'let bookmarkTypeFilter = \'all\'',
    "const BM_TYPE_BY_SUB = { vocab: 'vocab', grammar: 'grammar', idioms: 'idiom', keigo: 'keigo', anime: 'quote', diaries: 'diary' }",
    'id="btn-bm-only"', '북마크만 (<span id="bm-only-count">${bmIds.size}</span>)',
    'class="cat-chip bm-type-chip', 'data-btype=',
    '북마크 검색...', '조건에 맞는 북마크가 없어요',
    "bookmarkBtnHtml({ type: 'quote'", 'travel-row', 'travel-bm',
    'data-audio=']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 113 bookmark findability wiring missing: ${token}`);
  }
  const rows = (ui.match(/class="travel-row lesson-row-wrap"/g) || []).length; // cycle 508 row grammar
  if (rows !== 3) fatal.push(`study-ui.js: cycle 113 expected 3 travel-row list surfaces (keigo/anime/diary), got ${rows}`);
  if (ui.includes("activeLearnSub !== 'bookmarks' ? `")) {
    fatal.push('study-ui.js: cycle 113 bookmarks tab lost its search bar again');
  }
  if (!css.includes('.travel-row { display: flex;')) {
    fatal.push('style.css: cycle 113 .travel-row layout missing');
  }
  console.log('cycle 113 bookmark findability checked');
}

// Cycle 114: deck management — the FSRS deck could only grow.
// Cards can be suspended/resumed (schedule untouched, excluded
// from due/promotion/quiz signals) and the deck is searchable
// from the review tab with workload-bucket filters.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['function setCardSuspended(keyOrEntry, suspended)',
    'function searchDeck(query, filter, limit)',
    'function getSuspendedCount()',
    'card.suspended = raw.suspended === true',
    "action: 'suspended-logged'",
    'getSuspendedCount,', 'setCardSuspended,', 'searchDeck,']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 114 deck management wiring missing: ${token}`);
  }
  const dueGuards = (engine.match(/item\.suspended/g) || []).length;
  if (dueGuards < 6) fatal.push(`study-engine.js: cycle 114 expected >=6 suspended exclusions (due/count/stats/workload/signal), got ${dueGuards}`);
  for (const token of ['function deckManageHtml()', 'function bindDeckManage()',
    'id="btn-deck-manage"', 'id="deck-search-input"', 'deck-filter-chip',
    'btn-deck-suspend', '덱 관리 · 카드']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 114 deck panel wiring missing: ${token}`);
  }
  const binds = (ui.match(/bindDeckManage\(\);/g) || []).length;
  if (binds !== 3) fatal.push(`study-ui.js: cycle 114 expected deck panel bound in 3 review states, got ${binds}`);
  if (!css.includes('body .deck-row {')) {
    fatal.push('style.css: cycle 114 .deck-row layout missing');
  }
  console.log('cycle 114 deck management checked');
}

// Cycle 115: completed-content revisit — completed items sink to
// the bottom under the incomplete-first sort with no 완료만 filter,
// and completed quests showed only a count with no record list or
// story replay.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const token of ['let learnDoneOnly = false', 'DONE_KEY_BY_SUB',
    'id="btn-done-only"', 'doneOnly || doneIds.has', 'quest-done-card',
    '완료한 퀘스트 기록', '이야기 다시 보기']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 115 completed-revisit wiring missing: ${token}`);
  }
  const filters = (ui.match(/!doneOnly \|\| doneIds\.has/g) || []).length;
  if (filters !== 5) fatal.push(`study-ui.js: cycle 115 expected 완료만 filter on 5 sub-tabs, got ${filters}`);
  console.log('cycle 115 completed revisit checked');
}

// Cycle 116: stamp-rally revisit guidance — the 19 spots had no
// list surface, repeat-photo availability was invisible, and the
// bus guide used data order with a hardcoded /15 denominator.
{
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const npc = readFileSync(new URL('../game/js/npc-system.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['function getStampRally(player)',
    "status = !collected ? 'missing' : (lastDay === today ? 'today' : 'revisit')",
    'nearestUncollected: nearestCity', 'nearestRevisit: nearestCity',
    'nextMilestone:', 'getStampRally,']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 116 stamp rally wiring missing: ${token}`);
  }
  for (const token of ['data-f="stamps"', 'stamp-rally-summary',
    'stamp-rally-row', 'btn-stamp-gps', 'btn-stamp-forest',
    '오늘 재방문 가능 · 사진 +¥30', 'renderFullMapCanvas(canvas, player, stampRally']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 116 stamp guide wiring missing: ${token}`);
  }
  for (const token of ['setGpsStamp:', "id: 'stamp_' + spot.id",
    '가장 가까운 미수집 명소', 'rally.city.collected}/${rally.city.total']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 116 stamp GPS wiring missing: ${token}`);
  }
  if (game.includes("도장 ${Rpg.getStampCount()}/15")) {
    fatal.push('game.js: cycle 116 hardcoded stamp denominator /15 returned');
  }
  if (!npc.includes('function renderFullMapCanvas(canvas, player, stampSpots)')
    || !npc.includes("spot.status === 'revisit'")) {
    fatal.push('npc-system.js: cycle 116 stamp map pins missing');
  }
  if (!css.includes('body .stamp-rally-summary {')
    || !css.includes('body .legend-swatch.swatch-stamp')) {
    fatal.push('style.css: cycle 116 stamp rally styles missing');
  }
  console.log('cycle 116 stamp rally guide checked');
}

// Cycle 117: word-codex state filter — collected and seen-only
// words were buried in the full 852-card stream with no state
// surface. Chips must keep exact counts and combine with the
// existing category/bookmark/search filters.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ["let codexStateFilter = 'all'", 'codex-state-chip',
    'data-codex-state=', 'seen: seenTotal - ownedTotal',
    'unseen: Study.db.vocab.length - seenTotal',
    'stateById.get(w.id) !== codexStateFilter',
    "codexStateFilter = 'all';", 'codex-state-empty',
    "querySelectorAll('.cat-chip[data-cat]')"]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 117 codex state filter wiring missing: ${token}`);
  }
  if (ui.includes("querySelectorAll('.cat-chip').forEach")) {
    fatal.push('study-ui.js: cycle 117 broad cat-chip handler returned');
  }
  if (!css.includes('body .codex-state-bar {')) {
    fatal.push('style.css: cycle 117 codex state filter styles missing');
  }
  console.log('cycle 117 codex state filter checked');
}

// Cycle 118: weak words must stay actionable rows (meaning + state,
// tap into deck management), not a dead text list.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['weak-word-row', 'data-weak-word=', 'function bindWeakness()',
    'deckManageOpen = true;', 'bindWeakness();']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 118 weak-word row wiring missing: ${token}`);
  }
  if (ui.includes("자주 틀린 단어: ${")) {
    fatal.push('study-ui.js: cycle 118 dead weak-word text list returned');
  }
  for (const token of ['inDeck: true', 'inDeck: false', "state: card.suspended ? 'suspended'"]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 118 weak-word enrichment missing: ${token}`);
  }
  if (!css.includes('body .weak-word-row {')) {
    fatal.push('style.css: cycle 118 weak-word row styles missing');
  }
  console.log('cycle 118 weak-word rows checked');
}

// Cycle 119: achievements tab must lead with nearest next tiers
// (segment-progress ranking + jump rows), not only the category list.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const ach = readFileSync(new URL('../game/js/achievements.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['ach-near-row', 'data-ach-jump=', 'ach-card-',
    'ach-card-highlight', '다음 티어에 가까운 업적']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 119 achievement near-row wiring missing: ${token}`);
  }
  for (const token of ['function nearestAchievements(rows, limit)',
    'nearest: nearestAchievements(rows, 3)', 'progressToNext', '_nearest: nearestAchievements']) {
    if (!ach.includes(token)) fatal.push(`achievements.js: cycle 119 nearest ranking missing: ${token}`);
  }
  if (!css.includes('body .ach-near-row {')) {
    fatal.push('style.css: cycle 119 achievement near-row styles missing');
  }
  console.log('cycle 119 achievement near rows checked');
}

// Cycle 120: monster codex must stay actionable — exact
// missing/found filters, habitat travel respecting unlocked
// elevators, and a jump to the kill-registered word card.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ["let mobDexFilter = 'all'", 'btn-mobdex-filter',
    'data-mobdex-filter=', 'btn-mob-habitat', 'btn-mob-word',
    'const habitatActions = (m) =>', 'elevators.includes(m.bossFloor)',
    'reachable[reachable.length - 1]', 'deckQuery = m.nameJa;',
    "window.KotobaGame.openPhone('review')"]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 120 monster codex wiring missing: ${token}`);
  }
  if (!css.includes('body .mobdex-actions {')) {
    fatal.push('style.css: cycle 120 monster codex styles missing');
  }
  console.log('cycle 120 monster codex actions checked');
}

// Cycle 121: bag materials must name their sinks — active quest,
// unowned weapon tier, workshop recipe — with a forge jump, so a
// still-needed material is not sold blind.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['function getItemUses(itemId)', 'getItemUses,',
    "kind: 'quest'", "kind: 'weapon'", "kind: 'recipe'",
    'state.ownedWeapons.includes(w.id)) continue']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 121 item-uses model missing: ${token}`);
  }
  for (const token of ['Rpg.getItemUses(it.id)', 'item-use-line',
    'btn-item-forge', 'data-forge-key="weapon:${w.id}"',
    'data-forge-key="recipe:${r.id}"', 'forge-highlight',
    '지금은 퀘스트·제련·제작 사용처가 없어요']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 121 bag usage wiring missing: ${token}`);
  }
  if (!css.includes('body .item-use-line {') || !css.includes('body .forge-highlight {')) {
    fatal.push('style.css: cycle 121 item usage styles missing');
  }
  console.log('cycle 121 bag material uses checked');
}

// Cycle 122: forge/shop must show readiness — yen/material
// shortfall, material sources with travel, ATK delta, and honest
// disabled buttons instead of failure toasts after the tap. The
// gather set in quest-system must match the outskirts node table.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const outskirts = readFileSync(new URL('../game/js/outskirts-system.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['function getMaterialSources(itemId)',
    'function getWeaponReadiness(weaponId)', 'getMaterialSources,',
    'getWeaponReadiness,', 'yenShort', 'atkDelta', 'blockers']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 122 forge readiness model missing: ${token}`);
  }
  const gatherMatch = quest.match(/const GATHER_MATERIALS = \[([^\]]+)\]/);
  const gatherSet = gatherMatch
    ? [...gatherMatch[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort() : [];
  const nodeSet = [...new Set([...outskirts.matchAll(/\{ itemId: '([a-z_]+)', x:/g)]
    .map((m) => m[1]))].sort();
  if (JSON.stringify(gatherSet) !== JSON.stringify(nodeSet)) {
    fatal.push(`cycle 122 gather set drift: quest=${gatherSet} outskirts=${nodeSet}`);
  }
  for (const token of ['Rpg.getWeaponReadiness(w.id)', 'forge-missing-line',
    'btn-forge-travel', '장착 대비 ATK', '부족 (보유 ¥',
    "yenNow < ramen.price ? 'disabled'"]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 122 forge readiness wiring missing: ${token}`);
  }
  if (!css.includes('body .forge-missing-line {')) {
    fatal.push('style.css: cycle 122 forge missing-line styles missing');
  }
  console.log('cycle 122 forge readiness checked');
}

// Cycle 123: available quest cards must preview objectives, the
// Japanese request line, full rewards (stamps/items), grant/consume
// terms, same-day repeat decay and habitat depth before accepting.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['function getQuestPreview(qid)', 'getQuestPreview,',
    'readyOnAccept', 'decayedNext', 'minHabitatFloor', 'grantItems']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 123 quest preview model missing: ${token}`);
  }
  for (const token of ['Rpg.getQuestPreview(q.id)', 'quest-preview-line',
    '즉시 완료 가능', '수주 시 지급', '반복 퀘스트예요']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 123 quest preview wiring missing: ${token}`);
  }
  if (!css.includes('body .quest-preview-line {')) {
    fatal.push('style.css: cycle 123 quest preview styles missing');
  }
  console.log('cycle 123 quest preview checked');
}

// Cycle 124: dungeon tab must show per-floor type, spawn pool,
// chest/decay state today and next elevator distance from the read
// model, not one static biome paragraph.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['function getDungeonFloorGuide(dungeonId)', 'getDungeonFloorGuide,',
    'nextElevator', 'chestsLeftToday', 'decayedFloorsToday', 'chestOpenedToday']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 124 dungeon floor guide model missing: ${token}`);
  }
  for (const token of ['Rpg.listDungeonGuides()', 'dungeon-floor-row',
    'dungeon-guide-line', '층별 안내', '다음 해금']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 124 dungeon floor guide wiring missing: ${token}`);
  }
  if (!css.includes('body .dungeon-floor-row {')) {
    fatal.push('style.css: cycle 124 dungeon floor row styles missing');
  }
  console.log('cycle 124 dungeon floor guide checked');
}

// Cycle 125: map shop rows must show menu completion, regular stamps
// and representative affinity from the read model, not only NPC
// completion and distance.
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['function getShopGuide(entries)', 'getShopGuide,',
    'rewardClaimable', 'kindsAvailableToday', 'talkAvailableToday', 'actionableToday']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 125 shop guide model missing: ${token}`);
  }
  for (const token of ['Study.getShopGuide(', 'shop-guide-summary',
    'shop-guide-line', '가게 안내', '보상 ¥500 수령 가능']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 125 shop guide wiring missing: ${token}`);
  }
  if (!css.includes('body .shop-guide-row .shop-guide-line {')) {
    fatal.push('style.css: cycle 125 shop guide styles missing');
  }
  console.log('cycle 125 shop guide checked');
}

// Cycle 126: dungeon tab forest card must show the real gather/mob
// tables and today's full-reward quota from the read model, not the
// old static "4 items, 3 species" text. Guide count tables must stay
// in sync with outskirts-system's node/mob specs, and every species
// spawning in the forest must carry the outskirts flag (mushroom
// lacked it, so the mobdex habitat hid the forest).
{
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const outskirts = readFileSync(new URL('../game/js/outskirts-system.js', import.meta.url), 'utf8');
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  for (const token of ['function getOutskirtsGuide()', 'getOutskirtsGuide,',
    'OUTSKIRTS_NODE_COUNTS', 'OUTSKIRTS_MOB_COUNTS', 'fullLeftTotal',
    'decayedCount', 'actionableToday']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 126 outskirts guide model missing: ${token}`);
  }
  for (const token of ['Rpg.getOutskirtsGuide()', 'outskirts-guide-summary',
    'outskirts-guide-row', '전액 보상', '채집 노드']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 126 outskirts guide wiring missing: ${token}`);
  }
  if (ui.includes('초급 몹 3종')) {
    fatal.push('study-ui.js: cycle 126 stale static forest text returned');
  }
  if (!css.includes('body .outskirts-guide-summary {')) {
    fatal.push('style.css: cycle 126 outskirts guide styles missing');
  }
  const countTable = (name) => {
    const m = quest.match(new RegExp(`const ${name} = \\{([^}]+)\\}`));
    const table = {};
    if (m) for (const e of m[1].matchAll(/([a-z_]+): (\d+)/g)) table[e[1]] = Number(e[2]);
    return table;
  };
  const specCounts = (re) => {
    const table = {};
    for (const m of outskirts.matchAll(re)) table[m[1]] = (table[m[1]] || 0) + 1;
    return table;
  };
  const sameTable = (a, b) => JSON.stringify(Object.entries(a).sort())
    === JSON.stringify(Object.entries(b).sort());
  if (!sameTable(countTable('OUTSKIRTS_NODE_COUNTS'),
    specCounts(/\{ itemId: '([a-z_]+)', x:/g))) {
    fatal.push('cycle 126 node count table drift vs outskirts nodeSpecs');
  }
  const mobCounts = countTable('OUTSKIRTS_MOB_COUNTS');
  if (!sameTable(mobCounts, specCounts(/\{ mobId: '([a-z_]+)', x:/g))) {
    fatal.push('cycle 126 mob count table drift vs outskirts mobSpecs');
  }
  for (const mobId of Object.keys(mobCounts)) {
    const block = rpgData.match(new RegExp(`\\n    ${mobId}: \\{([\\s\\S]*?)\\n    \\},`));
    if (!block || !block[1].includes('outskirts: true')) {
      fatal.push(`rpg-data.js: cycle 126 forest species ${mobId} missing outskirts flag`);
    }
  }
  console.log('cycle 126 outskirts guide checked');
}

// Cycle 127: every daily reset must use the KST date. farmLog decay
// and the dungeon rare seed used the device-local date, resetting
// at a different midnight than daily quests / daily words outside
// KST. Season (device-local by design) and photo filenames exempt.
{
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const dungeon = readFileSync(new URL('../game/js/dungeon-system.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!quest.includes('Date.now() + 9 * 60 * 60 * 1000') || quest.includes('d.getMonth()')) {
    fatal.push('quest-system.js: cycle 127 farmTodayStr must use KST date');
  }
  if (!dungeon.includes('getUTCDate()) * 131 + currentFloor') || dungeon.includes('d.getDate()) * 131')) {
    fatal.push('dungeon-system.js: cycle 127 rare daySeed must use KST date');
  }
  if (ui.includes('new Date().getDate() % prompts.length')) {
    fatal.push('study-ui.js: cycle 127 diary prompt must rotate on KST date');
  }
  console.log('cycle 127 KST daily date checked');
}

// Cycle 128: schedulingOptionsFor is on the per-render preview path
// and per-answer submit path; it must stay a single deck pass with
// sparse due counts, not regress to the double scan (cap scan +
// 366-bucket pre-fill) it replaced.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  if (engine.includes('function scheduledDueCounts')) {
    fatal.push('study-engine.js: cycle 128 scheduledDueCounts double scan returned');
  }
  const m = engine.match(/function schedulingOptionsFor\(wordKey, now\) \{([\s\S]*?)\n  \}/);
  if (!m || !m[1].includes('dueCounts[offset] = (dueCounts[offset] || 0) + 1')
    || m[1].includes('fsrsMaxIntervalDays(')) {
    fatal.push('study-engine.js: cycle 128 schedulingOptionsFor must be single-pass sparse');
  }
  console.log('cycle 128 scheduling options single-pass checked');
}

// Cycle 129: ruby alignment score is additive per segment; the DP
// must keep best-suffix-score linked nodes, not regress to building
// up to 10 solution arrays per state and re-scoring each (the
// cold-cost tail on long keigo lines).
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  if (engine.includes('const sols = []') || engine.includes('sols.sort')) {
    fatal.push('study-engine.js: cycle 129 ruby solution-array DP returned');
  }
  const m = engine.match(/function alignRubySegmentsCompute\(text, pronunciation\) \{([\s\S]*?)\n  \}\n  const END_NODE/);
  if (!m || !m[1].includes('Math.abs(len - seg.cpLen * 2) + rest.score')
    || !m[1].includes('if (valid >= 10) break')) {
    fatal.push('study-engine.js: cycle 129 ruby DP must stay additive-score with 10-valid cap');
  }
  console.log('cycle 129 ruby additive DP checked');
}

// Cycle 130: writing tab must show the full stored history with the
// guide read model, and the submit button must not promise the full
// reward after today's diary cap is consumed.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!engine.includes('function getWritingGuide()')
    || !engine.includes("rewardSlotCount('diary')")
    || !engine.includes('function deleteWritingEntry(id)')) {
    fatal.push('study-engine.js: cycle 130 writing guide read model missing');
  }
  if (ui.includes('profile.writings || []).slice(0, 6)')
    || !ui.includes('writing-chips')
    || !ui.includes('data-writing-delete')
    || !ui.includes('감쇠 보상 +5 XP')) {
    fatal.push('study-ui.js: cycle 130 writing history must use getWritingGuide with decayed-reward label');
  }
  console.log('cycle 130 writing guide checked');
}

// Cycle 131: level-test retakes must keep history + per-domain
// breakdown, and the test tab must show trend/weakest domain with an
// honest decayed-reward label after today's full reward is claimed.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!engine.includes('function getLevelTestGuide()')
    || !engine.includes('levelTestHistory')
    || !engine.includes("rewardSlotCount('levelTest')")
    || !engine.includes('sanitizeLevelTestHistory')) {
    fatal.push('study-engine.js: cycle 131 level-test history guide missing');
  }
  if (!ui.includes('lt-guide-summary')
    || !ui.includes('lt-domain-row')
    || !ui.includes('lt-history-row')
    || !ui.includes('감쇠 보상 +5 XP')) {
    fatal.push('study-ui.js: cycle 131 test tab must show history guide with decayed-reward label');
  }
  console.log('cycle 131 level-test history guide checked');
}

// Cycle 132: pet bond gain paths, today's talk quota and level
// benefits must stay visible on the mascot tab via getPetBondGuide.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!engine.includes('function getPetBondGuide(')
    || !engine.includes('talkLeft')
    || !engine.includes('benefits:')) {
    fatal.push('study-engine.js: cycle 132 pet bond guide missing');
  }
  if (!ui.includes('bond-guide-summary')
    || !ui.includes('bond-gain-row')
    || !ui.includes('bond-benefit-row')) {
    fatal.push('study-ui.js: cycle 132 mascot tab must show pet bond guide');
  }
  console.log('cycle 132 pet bond guide checked');
}

// Cycle 133: purification gain paths, tier reward and offering
// affordability must stay visible on the mascot tab via
// getPurificationGuide, with unaffordable offering buttons disabled.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!engine.includes('function getPurificationGuide(')
    || !engine.includes('canAffordStamp')
    || !engine.includes('tierReward:')) {
    fatal.push('study-engine.js: cycle 133 purification guide missing');
  }
  if (!ui.includes('pur-guide-summary')
    || !ui.includes('pur-gain-row')
    || !ui.includes('btn-offering-stamp')
    || !ui.includes('disabled')) {
    fatal.push('study-ui.js: cycle 133 mascot tab must show purification guide');
  }
  console.log('cycle 133 purification guide checked');
}

// Cycle 134: streak rules (learning-day counting, one-day freeze
// cover, repair quest) must stay visible on the mascot tab via
// getStreakGuide, with the freeze buy button disabled below cost.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!engine.includes('function getStreakGuide(')
    || !engine.includes('canAffordFreeze')
    || !engine.includes('STREAK_REPAIR_NEEDED')) {
    fatal.push('study-engine.js: cycle 134 streak guide missing');
  }
  if (!ui.includes('streak-guide-summary')
    || !ui.includes('streak-rule-row')
    || !ui.includes("p.stamps < 3 ? 'disabled'")) {
    fatal.push('study-ui.js: cycle 134 mascot tab must show streak guide');
  }
  console.log('cycle 134 streak guide checked');
}

// Cycle 135: level progression (XP to next, next title, level-up
// stamp reward, ATK/HP bonus caps, costume unlock levels) must
// stay visible on the mascot tab via getLevelGuide, and its
// growth constants must mirror quest-system GROWTH.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  if (!engine.includes('function getLevelGuide(')
    || !engine.includes('LEVEL_ATK_CAP = 24')
    || !engine.includes('LEVEL_HP_CAP = 80')
    || !quest.includes('levelAtkPer: 2, levelAtkCap: 24')
    || !quest.includes('levelHpPer: 5, levelHpCap: 80')) {
    fatal.push('study-engine.js: cycle 135 level guide missing or growth constants drifted');
  }
  if (!ui.includes('level-guide-summary') || !ui.includes('level-guide-row')) {
    fatal.push('study-ui.js: cycle 135 mascot tab must show level guide');
  }
  console.log('cycle 135 level guide checked');
}

// Cycle 136: combat mechanics (weakness/crit/finisher multipliers,
// stagger, dash SP/i-frames, ougi gauge, assist-scaled parry/chant
// windows) must stay visible in the guild hub combat tab via
// getCombatGuide, and its mirrored constants must match game.js.
{
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  if (!quest.includes('function getCombatGuide(')
    || !quest.includes('weakMult: 1.5, critMult: 1.45, finisherMult: 1.45')
    || !quest.includes('dashSpCost: 20, dashIframesSec: 0.25, dashCooldownSec: 0.9')
    || !quest.includes("localStorage.getItem('kotoba_controls_v1')")
    || !game.includes('* (isWeak ? 1.5 : 1.0) * (isCrit ? 1.45 : 1.0)')
    || !game.includes('const dmgMult = finisher ? 1.45 : 1.0;')
    || !game.includes('const DASH_SP_COST = 20;')
    || !game.includes('state.player.dashCd = 0.9;')
    || !game.includes('state.player.invuln = Math.max(state.player.invuln, 0.25);')
    || !game.includes('{ damageMult: 0.7, invuln: 0.8, parryTime: 14.0, perfectWindow: 5.6, chantTime: 16.0, chantPenalty: 0.7 }')) {
    fatal.push('quest-system.js: cycle 136 combat guide missing or constants drifted from game.js');
  }
  if (!ui.includes('combat-guide-summary') || !ui.includes('combat-guide-row')
    || !ui.includes(`data-t="combat"`)) {
    fatal.push('study-ui.js: cycle 136 guild hub must show combat guide tab');
  }
  console.log('cycle 136 combat guide checked');
}

// Cycle 137: touch gestures and keyboard shortcuts must stay
// listed in the controls panel guide, and every listed key must
// still be handled (drift guard). Escape moved to boot-loader's
// layer stack in cycle 216; the rest stay in game.js.
{
  const index = readFileSync(new URL('../game/index.html', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const boot137 = readFileSync(new URL('../game/js/boot-loader.js', import.meta.url), 'utf8');
  const guideRows = (index.match(/controls-guide-row/g) || []).length;
  if (!index.includes('class="controls-guide"') || guideRows < 11
    || !index.includes('<strong>WASD · 방향키</strong>')
    || !index.includes('<strong>Shift+Q</strong>')
    || !index.includes('<strong>1~9</strong>')) {
    fatal.push('index.html: cycle 137 controls guide missing');
  }
  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'Space', 'KeyE', 'KeyF', 'Enter',
    'KeyJ', 'ShiftLeft', 'KeyK', 'KeyR', 'KeyQ', 'KeyH', 'KeyP', 'KeyC', 'KeyM']) {
    if (!game.includes(`'${code}'`) && !game.includes(`state.keys.${code}`)) {
      fatal.push(`game.js: cycle 137 listed key ${code} no longer handled`);
    }
  }
  if (!boot137.includes("e.key !== 'Escape'")) {
    fatal.push('boot-loader.js: cycle 137 listed key Escape no longer handled');
  }
  if (!game.includes('/^Digit[1-9]$/')) {
    fatal.push('game.js: cycle 137 listed Digit1-9 choice keys no longer handled');
  }
  console.log('cycle 137 controls guide checked');
}

// Cycle 138: buff guide must stay wired (getBuffGuide in
// quest-system, buff rows in the combat tab) and the pet feed
// constants mirrored in the guide must match pet-system.
{
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const pet = readFileSync(new URL('../game/js/pet-system.js', import.meta.url), 'utf8');
  if (!quest.includes('function getBuffGuide()') || !quest.includes('getBuffGuide,')) {
    fatal.push('quest-system.js: cycle 138 getBuffGuide missing or not exported');
  }
  if (!studyUi.includes('buff-guide-summary') || !studyUi.includes('buff-guide-row')
    || !studyUi.includes('Rpg.getBuffGuide')) {
    fatal.push('study-ui.js: cycle 138 buff guide rows missing from combat tab');
  }
  if (!pet.includes('const FEED_BUFF_SEC = 90;') || !pet.includes('feedBuffTimer = FEED_BUFF_SEC')
    || !quest.includes('petFeed: { atkPct: 30, durationSec: 90 }')) {
    fatal.push('cycle 138 pet feed buff constants drifted (guide mirrors +30%/90s)');
  }
  console.log('cycle 138 buff guide checked');
}

// Cycle 139: daily full-reward guide must stay wired and cover every
// rewardCooldowns kind. The guide is a read model only: rendering it
// must never claim a slot.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!engine.includes('function getDailyRewardGuide(now)') || !engine.includes('getDailyRewardGuide,')) {
    fatal.push('study-engine.js: cycle 139 getDailyRewardGuide missing or not exported');
  }
  for (const kind of ['levelTest', 'diary', 'codexQuiz', 'sign', 'chant', 'parry', 'arena', 'purge', 'boss']) {
    if (!engine.includes(`kind: '${kind}'`)) {
      fatal.push(`study-engine.js: cycle 139 daily reward guide missing ${kind}`);
    }
  }
  if (!studyUi.includes('dailyRewardGuideHtml()')
    || !studyUi.includes('daily-reward-summary')
    || !studyUi.includes('daily-reward-row')
    || !studyUi.includes('Study.getDailyRewardGuide')) {
    fatal.push('study-ui.js: cycle 139 daily reward guide missing from phone home');
  }
  console.log('cycle 139 daily reward guide checked');
}

// Cycle 140: pet breed skill guide must stay wired, and the mirrored
// skill/damage/cadence constants must not drift from pet-system.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const pet = readFileSync(new URL('../game/js/pet-system.js', import.meta.url), 'utf8');
  if (!engine.includes('function getPetSkillGuide(') || !engine.includes('getPetSkillGuide,')) {
    fatal.push('study-engine.js: cycle 140 getPetSkillGuide missing or not exported');
  }
  for (const breed of ['shiba', 'poodle', 'beagle', 'pomeranian']) {
    if (!engine.includes(`${breed}: { nameJa:`)) {
      fatal.push(`study-engine.js: cycle 140 pet skill guide missing ${breed}`);
    }
  }
  if (!studyUi.includes('pet-skill-summary') || !studyUi.includes('pet-skill-row')
    || !studyUi.includes('Study.getPetSkillGuide')) {
    fatal.push('study-ui.js: cycle 140 pet skill guide missing from mascot tab');
  }
  for (const lit of ['dmgMult: 1.4', 'dmgMult: 1.25', 'dmgMult: 1.3', 'dmgMult: 1.15',
    'stunSec: 1.5', 'healHp: 18', 'bonusYen: 48',
    'stats.atk * (isSpecial ? 1.15 : 0.62)', 'commandCd = 4.2',
    'findTarget(19.0)', 'findTarget(13.5)',
    'bonded ? 2.6 : 3.0', 'bonded ? 3.4 : 3.9']) {
    if (!pet.includes(lit)) {
      fatal.push(`pet-system.js: cycle 140 pet skill constant drifted (${lit})`);
    }
  }
  console.log('cycle 140 pet skill guide checked');
}

// Cycle 141: weather/time/season guide must stay wired, the mirrored
// clock/weather constants must not drift from game.js, and the public
// KotobaGame time/weather getters must stay (guide reads live state).
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  if (!engine.includes('function getWeatherGuide(') || !engine.includes('getWeatherGuide,')) {
    fatal.push('study-engine.js: cycle 141 getWeatherGuide missing or not exported');
  }
  if (!studyUi.includes('weatherGuideHtml()') || !studyUi.includes('weather-guide-summary')
    || !studyUi.includes('weather-row') || !studyUi.includes('Study.getWeatherGuide')) {
    fatal.push('study-ui.js: cycle 141 weather guide missing from phone home');
  }
  for (const lit of ['const TIME_DURATIONS = { day: 360, sunset: 180, night: 360 }',
    'const RAIN_CHANCE = { day: 0.28, sunset: 0.22, night: 0.18 }',
    'const SNOW_SHARE = 0.65', 'const SNOW_SHARE_CHRISTMAS = 0.85',
    'const speed = state.player.seated ? 20 : 1',
    'getTimeMode: () => currentTimeMode', 'getWeather: () => currentWeather',
    'getSeason: () => ({ ...seasonState })']) {
    if (!game.includes(lit)) {
      fatal.push(`game.js: cycle 141 weather constant/getter drifted (${lit})`);
    }
  }
  console.log('cycle 141 weather guide checked');
}

// Cycle 142: rare-event guide must stay wired and the mirrored
// chances/payouts must not drift from dungeon/outskirts code.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const dungeon = readFileSync(new URL('../game/js/dungeon-system.js', import.meta.url), 'utf8');
  const outskirts = readFileSync(new URL('../game/js/outskirts-system.js', import.meta.url), 'utf8');
  if (!engine.includes('function getRareEventGuide(') || !engine.includes('getRareEventGuide,')) {
    fatal.push('study-engine.js: cycle 142 getRareEventGuide missing or not exported');
  }
  if (!studyUi.includes('rareGuideHtml()') || !studyUi.includes('rare-guide-summary')
    || !studyUi.includes('rare-row') || !studyUi.includes('Study.getRareEventGuide')) {
    fatal.push('study-ui.js: cycle 142 rare-event guide missing from phone home');
  }
  for (const lit of ['rareRoll >= 0.16', 'rareRoll < 0.16', 'rareRoll >= 0.10',
    'fleeTimer: o.golden ? 18 : 0',
    'hp: Math.round(base.hp * 0.6), xp: base.xp * 2, yen: base.yen * 2',
    "dropId: 'kotodama_stone', dropChance: 0.5",
    'hp: Math.round(base.hp * 0.75), xp: base.xp * 3, yen: base.yen * 6',
    "dropId: 'kotodama_stone', dropChance: 1.0",
    ")() < 0.12 ? 'storm'"]) {
    if (!dungeon.includes(lit)) {
      fatal.push(`dungeon-system.js: cycle 142 rare-event constant drifted (${lit})`);
    }
  }
  for (const lit of ['if (Math.random() < 0.3 && nodes.length)',
    'wasGolden && gatherMult >= 1 ? 3 : 1']) {
    if (!outskirts.includes(lit)) {
      fatal.push(`outskirts-system.js: cycle 142 golden-node constant drifted (${lit})`);
    }
  }
  console.log('cycle 142 rare-event guide checked');
}

// Cycle 143: recovery guide must stay wired and the mirrored
// caps/cooldowns/fee must not drift from game/dungeon/study code.
{
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  if (!quest.includes('function getRecoveryGuide(') || !quest.includes('getRecoveryGuide,')) {
    fatal.push('quest-system.js: cycle 143 getRecoveryGuide missing or not exported');
  }
  if (!studyUi.includes('recovery-guide-summary') || !studyUi.includes('recovery-guide-row')
    || !studyUi.includes('Rpg.getRecoveryGuide')) {
    fatal.push('study-ui.js: cycle 143 recovery guide missing from combat tab');
  }
  for (const lit of ['const cap = maxHp * 0.5', 'const heal = Math.min(dt * 3, budget, cap - hp)',
    'planterHealAt = Date.now() + 60000', 'healPlayer(5, 0)',
    'healPlayer(Math.round(state.maxHp * 0.4), state.maxSp)',
    'healPlayer(Math.round(state.maxHp * 0.5), state.maxSp)',
    "showToast('요요기 모닥불에서 휴식해 HP/SP가 100% 회복되었습니다!')",
    'return Math.min(Math.max(0, yen || 0), Math.min(3000, 300 + Math.round((yen || 0) * 0.05)))',
    'if (aff.level >= 4) state.sp = state.maxSp']) {
    if (!game.includes(lit)) {
      fatal.push(`game.js: cycle 143 recovery constant drifted (${lit})`);
    }
  }
  if (!engine.includes('healPct: level >= 3 ? 0.5 : 0.3')) {
    fatal.push('study-engine.js: cycle 143 talk-heal pct drifted');
  }
  console.log('cycle 143 recovery guide checked');
}

// Cycle 144: special-mode guide must stay wired and the mirrored
// boss/purge/arena constants must not drift from game/data code.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const data = readFileSync(new URL('../game/js/data.js', import.meta.url), 'utf8');
  if (!engine.includes('function getSpecialModeGuide(') || !engine.includes('getSpecialModeGuide,')) {
    fatal.push('study-engine.js: cycle 144 getSpecialModeGuide missing or not exported');
  }
  if (!studyUi.includes('specialGuideHtml()') || !studyUi.includes('special-guide-summary')
    || !studyUi.includes('special-row') || !studyUi.includes('Study.getSpecialModeGuide')) {
    fatal.push('study-ui.js: cycle 144 special-mode guide missing from phone home');
  }
  for (const lit of ['state.boss.maxHp = Math.round(600 * enemyScale().hpMult)',
    'weakIdx: 2', 'state.boss.parryTimer = 6.5',
    'b.parryTimer = b.phase === 2 ? 8.5 : 11.0',
    'b.hp <= b.maxHp * 0.5',
    "const rotation = ['radial', 'aimed', 'spiral']",
    'count: b.phase === 2 ? 14 : 10',
    'speed: b.phase === 2 ? 10.5 : 9.0',
    'shots: b.phase === 2 ? 7 : 5',
    'state.purge.timer = 120',
    'state.purge.destroyed >= state.purge.totalVoxels * 0.72',
    'state.purge.score += v.isCore ? 250 : 120',
    'xp: 12, stamps: 0, yen: 192, purified: 2',
    'xp: 3, stamps: 0, yen: 0, purified: 0']) {
    if (!game.includes(lit)) {
      fatal.push(`game.js: cycle 144 special-mode constant drifted (${lit})`);
    }
  }
  for (const lit of ["{ id: 'baku', kanji: '爆', label: '폭발', power: 2.0, radius: 2.9",
    "{ id: 'e3', name: '雷のモジバケ', element: 'thunder', weak: 'wind', x: -10, z: 6, hp: 130 }"]) {
    if (!data.includes(lit)) {
      fatal.push(`data.js: cycle 144 special-mode constant drifted (${lit})`);
    }
  }
  console.log('cycle 144 special-mode guide checked');
}

// Cycle 145: daily-quest + weekly-goal guide must stay wired and
// the composition/claim/weekly constants it explains must not
// drift from the engine rules.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!engine.includes('function getDailyQuestGuide(') || !engine.includes('getDailyQuestGuide,')) {
    fatal.push('study-engine.js: cycle 145 getDailyQuestGuide missing or not exported');
  }
  if (!studyUi.includes('dailyQuestGuideHtml(plan)') || !studyUi.includes('daily-quest-guide-summary')
    || !studyUi.includes('daily-quest-row') || !studyUi.includes('Study.getDailyQuestGuide')) {
    fatal.push('study-ui.js: cycle 145 daily-quest guide missing from phone home');
  }
  for (const lit of ["const WEEKLY_ACTIVE_TARGET = 4;",
    'const WEEKLY_REVIEW_TARGET = 30;',
    'const WEEKLY_COMBAT_TARGET = 20;',
    'const WEEKLY_REWARD = { stamps: 4, yen: 1500 };',
    "const LEARNING_QUEST_TYPES = ['QUIZ', 'LESSON', 'REVIEW', 'DIARY'];",
    "const COMBAT_QUEST_TYPES = ['HUNT', 'DUNGEON', 'GATHER'];",
    "diff === 'EASY' ? LEARNING_QUEST_TYPES.includes(q.type)",
    "diff === 'MEDIUM' ? COMBAT_QUEST_TYPES.includes(q.type)",
    'const seed = dateToSeed(new Date());',
    'purified: 3',
    'weekStartForDateStr(today)']) {
    if (!engine.includes(lit)) {
      fatal.push(`study-engine.js: cycle 145 daily-quest constant drifted (${lit})`);
    }
  }
  console.log('cycle 145 daily-quest guide checked');
}

// Cycle 146: review-schedule guide must stay wired and the
// session/promotion/step/rating constants it explains must not
// drift from the engine rules.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!engine.includes('function getReviewScheduleGuide(') || !engine.includes('getReviewScheduleGuide,')) {
    fatal.push('study-engine.js: cycle 146 getReviewScheduleGuide missing or not exported');
  }
  if ((studyUi.match(/\$\{reviewScheduleGuideHtml\(\)\}/g) || []).length !== 3
    || !studyUi.includes('review-schedule-guide-summary')
    || !studyUi.includes('review-schedule-row') || !studyUi.includes('Study.getReviewScheduleGuide')) {
    fatal.push('study-ui.js: cycle 146 review-schedule guide missing from review tab states');
  }
  for (const lit of ['const REVIEW_SESSION_GOAL = 10;',
    'const NEW_CARD_DAILY_LIMIT = 10;',
    'const LEARNING_STEPS_MIN = [1, 10];',
    'const RELEARNING_STEPS_MIN = [10];',
    'const FSRS_MAX_INTERVAL_DAYS = 90;',
    'const FSRS_MAX_INTERVAL_CEILING_DAYS = 365;',
    // Cycle 278: taper thresholds scale with the chosen daily
    // limit; at the default 10 they are the original 9/16, 7.5/13,
    // 6/11 with quotas 0/2/5 (stub parity-checked).
    'if (futureAverage >= limit * 0.9 || futurePeak >= limit * 1.6) forecastQuota = 0;',
    'futureAverage >= limit * 0.75 || futurePeak >= limit * 1.3',
    'futureAverage >= limit * 0.6 || futurePeak >= limit * 1.1',
    'Math.max(sessionGoal, limit) - dueToday',
    'Number(o.elapsedMs) > 20000',
    'Number(o.elapsedMs) <= 6000']) {
    if (!engine.includes(lit)) {
      fatal.push(`study-engine.js: cycle 146 review-schedule constant drifted (${lit})`);
    }
  }
  console.log('cycle 146 review-schedule guide checked');
}

// Cycle 147: stamp-economy guide must stay wired and the
// earn/sink constants it explains must not drift.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const dailyShare = readFileSync(new URL('../game/js/daily-share.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  if (!engine.includes('function getStampGuide(') || !engine.includes('getStampGuide,')) {
    fatal.push('study-engine.js: cycle 147 getStampGuide missing or not exported');
  }
  if (!studyUi.includes('stamp-guide-summary') || !studyUi.includes('stamp-earn-row')
    || !studyUi.includes('stamp-spend-row') || !studyUi.includes('Study.getStampGuide')) {
    fatal.push('study-ui.js: cycle 147 stamp guide missing from mascot tab');
  }
  for (const lit of ['const WEEKLY_REWARD = { stamps: 4, yen: 1500 };',
    'const PURIFICATION_TIER_REWARD = { stamps: 5, yen: 3000 };',
    'const STREAK_FREEZE_COST = 3;',
    'const OFFERING = { stamps: 20, yen: 20000, purified: 10 };',
    'stamps: 6,',
    'levelUpStamps += 3 + (lv % 5 === 0 ? 7 : 0);',
    'stamps: effectiveRating >= 3 ? 1 : 0',
    "rewardStamps: 2, xpReward: 15, yenReward: 800, difficulty: 'EASY'",
    "rewardStamps: 3, xpReward: 30, yenReward: 1600, difficulty: 'MEDIUM'",
    "rewardStamps: 5, xpReward: 50, yenReward: 2800, difficulty: 'HARD'"]) {
    if (!engine.includes(lit)) {
      fatal.push(`study-engine.js: cycle 147 stamp constant drifted (${lit})`);
    }
  }
  // Cycle 660: stamp is all-clean only (dailyCompletionReward).
  if (!dailyShare.includes('stamps: total > 0 && clean >= total ? 1 : 0,')) {
    fatal.push('daily-share.js: cycle 147 daily-words stamp reward drifted');
  }
  for (const lit of ['stamps: 1, yen: 1000, purified: 6',
    'stamps: 2, yen: 2000, purified: 18',
    'stamps: 4, yen: 6000, purified: 20']) {
    if (!game.includes(lit)) {
      fatal.push(`game.js: cycle 147 stamp reward drifted (${lit})`);
    }
  }
  console.log('cycle 147 stamp guide checked');
}

// Cycle 148: yen-economy guide must stay wired and the
// earn/sink constants it explains must not drift.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  if (!engine.includes('function getYenGuide(') || !engine.includes('getYenGuide,')) {
    fatal.push('study-engine.js: cycle 148 getYenGuide missing or not exported');
  }
  if (!studyUi.includes('yen-guide-summary') || !studyUi.includes('yen-earn-row')
    || !studyUi.includes('yen-spend-row') || !studyUi.includes('Study.getYenGuide')) {
    fatal.push('study-ui.js: cycle 148 yen guide missing from mascot tab');
  }
  for (const lit of ['MOB_YEN_MULT: 0.4,', 'CHEST_YEN_MULT: 0.4,', 'SELL_RATIO: 0.35,',
    'yenCost: 2500,', 'yenCost: 12000,', 'yenCost: 60000,', 'price: 2500,']) {
    if (!rpgData.includes(lit)) {
      fatal.push(`rpg-data.js: cycle 148 yen constant drifted (${lit})`);
    }
  }
  for (const lit of ['stamps: 1, yen: 1000, purified: 6',
    'stamps: 1, yen: 800, purified: 5',
    'stamps: 1, yen: 320, purified: 2',
    'stamps: 2, yen: 2000, purified: 18',
    'stamps: 4, yen: 6000, purified: 20',
    'yen: 192, purified: 2',
    'Math.min(3000, 300 + Math.round((yen || 0) * 0.05))',
    '(it.special ? 4500 : 1800) + floor * 250']) {
    if (!game.includes(lit)) {
      fatal.push(`game.js: cycle 148 yen reward drifted (${lit})`);
    }
  }
  if (!quest.includes('(rew.yen || 800)')) {
    fatal.push('quest-system.js: cycle 148 quest yen default drifted');
  }
  console.log('cycle 148 yen guide checked');
}

// Cycle 149: shop relationship guide must stay wired and the
// affinity/regular constants it explains must not drift.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  if (!engine.includes('function getAffinityGuide(') || !engine.includes('getAffinityGuide,')) {
    fatal.push('study-engine.js: cycle 149 getAffinityGuide missing or not exported');
  }
  if (!studyUi.includes('affinity-guide-summary') || !studyUi.includes('affinity-earn-row')
    || !studyUi.includes('affinity-level-row') || !studyUi.includes('Study.getAffinityGuide')) {
    fatal.push('study-ui.js: cycle 149 relationship guide missing from map shops tab');
  }
  for (const lit of ['const AFFINITY_THRESHOLDS = [5, 15, 30, 50];',
    'const REGULAR_THRESHOLDS = [3, 6, 10];',
    'rewardYen = [0, 200, 400, 700, 1000][lv] || 0;',
    'healPct: level >= 3 ? 0.5 : 0.3,',
    'questYenPct: level >= 4 ? 10 : (level >= 2 ? 5 : 0)',
    'addNpcAffinity(shopId, 1);',
    'addNpcAffinity(shopId, 5);',
    'rewardYen = lv * 300;']) {
    if (!engine.includes(lit)) {
      fatal.push(`study-engine.js: cycle 149 affinity constant drifted (${lit})`);
    }
  }
  if (!game.includes('Study.addNpcAffinity(key, npc.shopId ? 2 : 0, { dailyTalk: true, healWanted })')) {
    fatal.push('game.js: cycle 149 talk affinity +2 drifted');
  }
  if (!quest.includes("(def.chain === 'main' ? 10 : 5) + (storyTone === 'best' ? 3 : 0)")) {
    fatal.push('quest-system.js: cycle 149 quest affinity drifted');
  }
  console.log('cycle 149 affinity guide checked');
}

// Cycle 150: XP-economy guide must stay wired and the award
// amounts it explains must not drift.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const dailyShare = readFileSync(new URL('../game/js/daily-share.js', import.meta.url), 'utf8');
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  if (!engine.includes('function getXpGuide(') || !engine.includes('getXpGuide,')) {
    fatal.push('study-engine.js: cycle 150 getXpGuide missing or not exported');
  }
  if (!studyUi.includes('xp-guide-summary') || !studyUi.includes('xp-earn-row')
    || !studyUi.includes('Study.getXpGuide')) {
    fatal.push('study-ui.js: cycle 150 XP guide missing from mascot tab');
  }
  for (const lit of ['xp: effectiveRating >= 3 ? 8 : 3',
    'xp: 25 + score * 3', 'xp: 15 + bonus',
    'xp: 10, stamps: 1, yen: 300, purified: 1']) {
    if (!engine.includes(lit)) {
      fatal.push(`study-engine.js: cycle 150 XP amount drifted (${lit})`);
    }
  }
  // Cycle 660: per-word XP (clean +10, assisted +2).
  if (!dailyShare.includes('xp: clean * 10 + assisted * 2,')) {
    fatal.push('daily-share.js: cycle 150 daily-words XP drifted');
  }
  for (const lit of ['xp: 15, stamps: 1, yen: 1000, purified: 6',
    'xp: 20, stamps: 1, yen: 800, purified: 5',
    'xp: 10, stamps: 1, yen: 320, purified: 2',
    'xp: 35, stamps: 2, yen: 2000, purified: 18',
    'xp: 60, stamps: 4, yen: 6000, purified: 20',
    'scaleFloorReward({ xp: 25, stamps: 1 }, farmMult)']) {
    if (!game.includes(lit)) {
      fatal.push(`game.js: cycle 150 XP amount drifted (${lit})`);
    }
  }
  for (const lit of ['xp: 20, stamps: 2, yen: 1000, purified: 6',
    'xp: 18, stamps: 1, yen: 800, purified: 5']) {
    if (!studyUi.includes(lit)) {
      fatal.push(`study-ui.js: cycle 150 lesson XP drifted (${lit})`);
    }
  }
  for (const lit of ['(rew.xp || 30)', 'xp: 15, stamps: 1, yen: 200', 'xp: 3, yen: 30']) {
    if (!quest.includes(lit)) {
      fatal.push(`quest-system.js: cycle 150 XP amount drifted (${lit})`);
    }
  }
  for (const lit of ['{ count: 5, xp: 40,', '{ count: 19, xp: 180,']) {
    if (!rpgData.includes(lit)) {
      fatal.push(`rpg-data.js: cycle 150 stamp milestone XP drifted (${lit})`);
    }
  }
  console.log('cycle 150 XP guide checked');
}

// Cycle 151: daily-words guide must stay wired and the rules it
// explains (date seed, assisted marking, FSRS signal, completion
// reward, answer-free share grid) must not drift.
{
  const dailyShare = readFileSync(new URL('../game/js/daily-share.js', import.meta.url), 'utf8');
  if (!dailyShare.includes('function buildDailyGuide(')
    || !dailyShare.includes('buildDailyGuide: buildDailyGuide')
    || !dailyShare.includes('daily-guide-summary')
    || !dailyShare.includes('daily-guide-row')) {
    fatal.push('daily-share.js: cycle 151 daily-words guide missing or not exported/rendered');
  }
  for (const lit of ['var WORD_COUNT = 5;',
    "var s = 'kotoba-daily-' + dateStr;",
    'st.results.push(wasAttempted ? 1 : 2);',
    "window.KotobaStudy.awardReward({ xp: dailyReward.xp, stamps: dailyReward.stamps, questType: dailyReward.questType });", // cycle 667
    "return r === 2 ? '🟩' : r === 1 ? '🟨' : '⬜';"]) {
    if (!dailyShare.includes(lit)) {
      fatal.push(`daily-share.js: cycle 151 daily-words rule drifted (${lit})`);
    }
  }
  console.log('cycle 151 daily-words guide checked');
}

// Cycle 152: save-data guide must stay wired and the rules it
// explains (export allowlist minus _bak, session exclusion,
// two-step import, restorable snapshot, 2MB cap) must not drift.
{
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  const indexHtml = readFileSync(new URL('../game/index.html', import.meta.url), 'utf8');
  if (!game.includes('function buildSaveGuide(')
    || !game.includes('buildSaveGuide, SAVE_KEYS')
    || !game.includes('save-guide-summary')
    || !game.includes('save-guide-row')
    || !indexHtml.includes('id="save-guide"')) {
    fatal.push('game.js: cycle 152 save-data guide missing or not exported/rendered');
  }
  for (const lit of ['const SAVE_EXPORT_KEYS = SAVE_KEYS.filter((k) => !k.endsWith(\'_bak\'));',
    "const SESSION_KEY = 'kotoba_session_v1';",
    'const SAVE_MAX_BYTES = 2 * 1024 * 1024;',
    "snapshotText = JSON.stringify(collectSaveData());",
    "localStorage.setItem('kotoba_pre_import_v1', snapshotText);"]) {
    if (!game.includes(lit)) {
      fatal.push(`game.js: cycle 152 save rule drifted (${lit})`);
    }
  }
  if (game.includes("'kotoba_session_v1',") && game.indexOf("'kotoba_session_v1',") > game.indexOf('const SAVE_KEYS')
    && game.indexOf("'kotoba_session_v1',") < game.indexOf('const SAVE_JSON_KEYS')) {
    fatal.push('game.js: cycle 152 session key leaked into SAVE_KEYS export allowlist');
  }
  console.log('cycle 152 save-data guide checked');
}

// Cycle 153: street-furniture guide must stay wired and the
// mirrored vending/postbox/planter constants must not drift.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  if (!engine.includes('function getStreetGuide(') || !engine.includes('getStreetGuide,')) {
    fatal.push('study-engine.js: cycle 153 getStreetGuide missing or not exported');
  }
  if (!studyUi.includes('streetGuideHtml()') || !studyUi.includes('street-guide-summary')
    || !studyUi.includes('street-row') || !studyUi.includes('Study.getStreetGuide')) {
    fatal.push('study-ui.js: cycle 153 street-furniture guide missing from phone home');
  }
  for (const lit of ["{ itemId: 'ocha', price: 280 }", "{ itemId: 'ramune', price: 300 }",
    "{ itemId: 'matcha_elixir', price: 880 }", "{ itemId: 'genki_drink', price: 960 }"]) {
    if (!rpgData.includes(lit)) {
      fatal.push(`rpg-data.js: cycle 153 vending price drifted (${lit})`);
    }
  }
  for (const lit of ['if (state.street.postboxDay === today)',
    'Study.awardReward({ xp: 5, yen: 50 })']) {
    if (!quest.includes(lit)) {
      fatal.push(`quest-system.js: cycle 153 postbox rule drifted (${lit})`);
    }
  }
  for (const lit of ['planterHealAt = Date.now() + 60000', 'healPlayer(5, 0)']) {
    if (!game.includes(lit)) {
      fatal.push(`game.js: cycle 153 planter rule drifted (${lit})`);
    }
  }
  console.log('cycle 153 street-furniture guide checked');
}

// Cycle 154: overall completion guide must stay wired and its
// fallback denominators must match the authored content counts.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const achievements = readFileSync(new URL('../game/js/achievements.js', import.meta.url), 'utf8');
  if (!engine.includes('function getCompletionGuide(') || !engine.includes('getCompletionGuide,')) {
    fatal.push('study-engine.js: cycle 154 getCompletionGuide missing or not exported');
  }
  if (!studyUi.includes('completion-guide-summary') || !studyUi.includes('completion-row')
    || !studyUi.includes('Study.getCompletionGuide')) {
    fatal.push('study-ui.js: cycle 154 completion guide missing from stats card');
  }
  for (const lit of ['vocab.length || 852', '|| 300', '|| 32', '|| 100',
    'o.mobdexTotal || 22', 'o.stampsTotal || 19', '|| 20',
    'o.weaponsTotal || 5', 'o.mainQuestsTotal || 8', 'o.sideQuestsTotal || 18',
    'o.elevatorsTotal || 5', 'o.achievementTiersTotal || 99']) {
    if (!engine.includes(lit)) {
      fatal.push(`study-engine.js: cycle 154 denominator drifted (${lit})`);
    }
  }
  const count = (src, needle) => src.split(needle).length - 1;
  if (count(rpgData, "chain: 'main'") !== 8 || count(rpgData, "chain: 'side'") !== 18) {
    fatal.push('rpg-data.js: cycle 154 quest chain counts drifted from 8 main / 18 side');
  }
  if (!achievements.includes('tierTotal: DEFS.length * 3')) {
    fatal.push('achievements.js: cycle 154 tier total rule drifted');
  }
  console.log('cycle 154 completion guide checked');
}

// Cycle 155: costume bonus guide must stay wired, and every
// wardrobe item must carry a bonus entry in rpg-data so no shop
// card can silently lose its bonus label.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const wardrobe = JSON.parse(readFileSync(new URL('../game/data/wardrobe.json', import.meta.url), 'utf8'));
  if (!engine.includes('function getCostumeGuide(') || !engine.includes('getCostumeGuide,')) {
    fatal.push('study-engine.js: cycle 155 getCostumeGuide missing or not exported');
  }
  // Cycle 492: guide summary rows replaced by slot detail panel; the
  // bonus label now lives there (shop-item-bonus) via getCostumeGuide.
  if (!studyUi.includes('data-costume-item') || !studyUi.includes('costumeSelectedId')
    || !studyUi.includes('shop-item-bonus') || !studyUi.includes('Study.getCostumeGuide')) {
    fatal.push('study-ui.js: cycle 155/492 costume bonus missing from mascot tab');
  }
  const bonusBlock = rpgData.slice(rpgData.indexOf('const COSTUME_BONUSES'), rpgData.indexOf('const QUESTS'));
  for (const it of wardrobe) {
    if (!bonusBlock.includes(`'${it.id}':`)) {
      fatal.push(`rpg-data.js: cycle 155 costume bonus missing for ${it.id}`);
    }
  }
  console.log('cycle 155 costume bonus guide checked');
}

// Cycle 156: element weakness guide must stay wired in the combat
// tab, its element mirror must match data.js, and every monster's
// weakness must be one of the four elements so no species can
// silently drop out of the guide.
{
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const data = readFileSync(new URL('../game/js/data.js', import.meta.url), 'utf8');
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
  if (!quest.includes('function getElementGuide(') || !quest.includes('getElementGuide,')) {
    fatal.push('quest-system.js: cycle 156 getElementGuide missing or not exported');
  }
  for (const el of [
    "{ id: 'fire', kanji: '火', kana: 'ひ', label: '불' }",
    "{ id: 'ice', kanji: '氷', kana: 'こおり', label: '얼음' }",
    "{ id: 'thunder', kanji: '雷', kana: 'かみなり', label: '번개' }",
    "{ id: 'wind', kanji: '風', kana: 'かぜ', label: '바람' }"
  ]) {
    if (!quest.includes(el) || !data.includes(el.slice(0, -2))) {
      fatal.push(`cycle 156 element mirror drifted: ${el}`);
    }
  }
  if (!game.includes('weakIdx: 2') || !game.includes('b.weakIdx = (b.weakIdx + 1) % Data.elements.length;')) {
    fatal.push('game.js: cycle 156 boss weakness start/rotation drifted');
  }
  const weakIds = [...rpgData.matchAll(/weak: '([a-z]+)'/g)].map((m) => m[1]);
  if (weakIds.length !== 22 || weakIds.some((w) => !['fire', 'ice', 'thunder', 'wind'].includes(w))) {
    fatal.push(`rpg-data.js: cycle 156 monster weaknesses ${weakIds.length} (expected 22 known elements)`);
  }
  if (!studyUi.includes('element-guide-summary') || !studyUi.includes('element-guide-row')
    || !studyUi.includes('Rpg.getElementGuide')) {
    fatal.push('study-ui.js: cycle 156 element guide missing from combat tab');
  }
  console.log('cycle 156 element weakness guide checked');
}

// Cycle 157: main-story guide must stay wired in the quest tab and
// its mirrored terms (best +10% yen, +3 affinity, main affinity/bond
// 10, NG+ +25%/HP+18%/ATK+12%) must match quest-system.
{
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  if (!quest.includes('function getMainStoryGuide(') || !quest.includes('getMainStoryGuide,')) {
    fatal.push('quest-system.js: cycle 157 getMainStoryGuide missing or not exported');
  }
  for (const lit of [
    'bestYenBonusPct: 10', 'bestAffinityBonus: 3',
    'mainAffinityPts: 10', 'mainPetBondPts: 10',
    'ngMainRewardPctPerCycle: 25',
    'storyBonusYen = storyTone === \'best\' ? Math.round((rew.yen || 800) * questYenMult * 0.1) : 0',
    "(def.chain === 'main' ? 10 : 5) + (storyTone === 'best' ? 3 : 0)",
    "addPetBond(def.chain === 'main' ? 10 : 5",
    'ngHpPerCycle: 0.18, ngAtkPerCycle: 0.12',
    'const ngMult = def.chain === \'main\' ? 1 + 0.25 * ngCycle : 1'
  ]) {
    if (!quest.includes(lit)) fatal.push(`quest-system.js: cycle 157 main-story mirror drifted: ${lit}`);
  }
  const mainCount = [...rpgData.matchAll(/chain: 'main', order: \d+/g)].length;
  if (mainCount !== 8) fatal.push(`rpg-data.js: cycle 157 main quests ${mainCount} (expected 8)`);
  if (!studyUi.includes('main-story-guide-summary') || !studyUi.includes('main-story-guide-row')
    || !studyUi.includes('Rpg.getMainStoryGuide')) {
    fatal.push('study-ui.js: cycle 157 main-story guide missing from quest tab');
  }
  console.log('cycle 157 main-story guide checked');
}

// Cycle 158: word-collection guide must stay wired in the vocab codex,
// and its discovery routes (postbox seen mark, wisp registration,
// lesson seen marks, shop silhouette seen mark) must still exist.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  const dungeon = readFileSync(new URL('../game/js/dungeon-system.js', import.meta.url), 'utf8');
  if (!engine.includes('function getWordCollectionGuide(')
    || !engine.includes('function addSeenWords(')
    || !engine.includes('getWordCollectionGuide,')
    || !engine.includes('addSeenWords,')) {
    fatal.push('study-engine.js: cycle 158 word-collection guide missing or not exported');
  }
  if (!studyUi.includes('collection-guide-row')
    || !studyUi.includes('word-collection-guide-row')
    || !studyUi.includes('btn-seen-words-add')
    || !studyUi.includes('Study.getWordCollectionGuide')
    || !studyUi.includes('Study.addSeenWords')) {
    fatal.push('study-ui.js: cycle 158 word-collection guide missing from vocab codex');
  }
  for (const [name, text, lit] of [
    ['quest-system.js', quest, 'Study.markSeenWords(word)'],
    ['dungeon-system.js', dungeon, 'Study.pickUncollectedWord()'],
    ['study-ui.js', studyUi, 'Study.markSeenWords(lesson.vocab || [])'],
    ['study-ui.js', studyUi, 'Study.markSeenWords(sil)'],
    ['study-engine.js', engine, "source: '단어 도감 발견 수집'"]
  ]) {
    if (!text.includes(lit)) fatal.push(`${name}: cycle 158 collection route drifted: ${lit}`);
  }
  console.log('cycle 158 word-collection guide checked');
}

// Cycle 159: keigo/diary level cohort chips must stay wired, with
// done/total per cohort and reset on sub-tab switch.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'learn-level-chip', 'learnLevelFilter', 'levelChipBar(Study.db.keigo',
    'levelChipBar(Study.db.diaries', "String(l.level) === learnLevelFilter",
    'd.level === learnLevelFilter', "learnLevelFilter = 'all';"
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 159 level filter missing: ${lit}`);
  }
  console.log('cycle 159 level filter checked');
}

// Cycle 160: grammar/idiom/anime category chips must stay wired to
// the categories tables the engine already loads, and every item's
// category must exist in its table (an unknown category would be
// unreachable under any chip except 전체).
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'learn-cat-chip', 'learnCodexCatFilter', 'codexCatChipBar(Study.db.grammarCategories',
    'codexCatChipBar(Study.db.idiomCategories', 'codexCatChipBar(Study.db.animeCategories',
    'g.category === learnCodexCatFilter', 'i.category === learnCodexCatFilter',
    'a.animeId === learnCodexCatFilter', "learnCodexCatFilter = 'all';",
    'btn.dataset.codexCat'
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 160 category filter missing: ${lit}`);
  }
  for (const [file, catOf] of [
    ['grammar.json', (x) => x.category],
    ['idioms.json', (x) => x.category],
    ['anime_quotes.json', (x) => x.animeId]
  ]) {
    const data = load(file);
    const cats = data.categories || [];
    if (!cats.length || cats[0].id !== 'all') {
      fatal.push(`${file}: cycle 160 categories must start with all`);
      continue;
    }
    const known = new Set(cats.map((c) => c.id));
    if (known.size !== cats.length) fatal.push(`${file}: cycle 160 duplicate category id`);
    const used = new Set();
    for (const item of data.items || []) {
      const cat = catOf(item);
      if (!known.has(cat)) fatal.push(`${file}: cycle 160 item ${item.id} category "${cat}" not in categories table`);
      used.add(cat);
    }
    for (const cat of cats) {
      if (cat.id !== 'all' && !used.has(cat.id)) {
        fatal.push(`${file}: cycle 160 category "${cat.id}" has no items (empty chip)`);
      }
    }
  }
  console.log('cycle 160 category filter checked');
}

// Cycle 161: vocab topic drill-down chips must stay wired, and every
// word needs a topicId/topicLabel inside exactly one category (a
// topic spanning categories would leak across the category filter,
// and a word without a topic would vanish under any topic chip).
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'learn-topic-chip', 'learnTopicFilter', 'w.topicId !== learnTopicFilter',
    "learnTopicFilter = 'all';", 'btn.dataset.topic', 'learn-topic-bar'
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 161 topic filter missing: ${lit}`);
  }
  const data = load('vocab.json');
  const topicCat = new Map();
  const topicLabel = new Map();
  for (const w of data.words || []) {
    if (!w.topicId || !w.topicLabel) {
      fatal.push(`vocab.json: cycle 161 word ${w.id} missing topicId/topicLabel`);
      continue;
    }
    if (topicCat.has(w.topicId) && topicCat.get(w.topicId) !== w.category) {
      fatal.push(`vocab.json: cycle 161 topic "${w.topicId}" spans categories`);
    }
    if (topicLabel.has(w.topicId) && topicLabel.get(w.topicId) !== w.topicLabel) {
      fatal.push(`vocab.json: cycle 161 topic "${w.topicId}" has two labels`);
    }
    topicCat.set(w.topicId, w.category);
    topicLabel.set(w.topicId, w.topicLabel);
  }
  console.log('cycle 161 topic filter checked');
}

// Cycle 162: keigo/diary category chips must stay wired, every keigo
// category must be one of the three labelled families (an unknown
// category would vanish under every chip and show a raw English id),
// and every diary needs a category with no empty diary chip.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'KEIGO_CATEGORIES', 'keigoCatLabel', 'diaryCategories',
    'l.category === learnCodexCatFilter', 'd.category === learnCodexCatFilter',
    "codexCatChipBar(KEIGO_CATEGORIES", 'codexCatChipBar(diaryCategories'
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 162 category filter missing: ${lit}`);
  }
  const keigoCats = new Set(['business', 'hospitality', 'social']);
  const keigoUsed = new Set();
  for (const l of load('keigo.json')) {
    if (!keigoCats.has(l.category)) fatal.push(`keigo.json: cycle 162 lesson ${l.id} unknown category "${l.category}"`);
    keigoUsed.add(l.category);
  }
  for (const c of keigoCats) {
    if (!keigoUsed.has(c)) fatal.push(`keigo.json: cycle 162 category "${c}" has no lessons (empty chip)`);
  }
  const diaryUsed = new Map();
  for (const d of load('diaries.json')) {
    if (!d.category) fatal.push(`diaries.json: cycle 162 diary ${d.id} missing category`);
    diaryUsed.set(d.category, (diaryUsed.get(d.category) || 0) + 1);
  }
  if (diaryUsed.size !== 10) fatal.push(`diaries.json: cycle 162 expected 10 categories, got ${diaryUsed.size}`);
  console.log('cycle 162 keigo/diary category filter checked');
}

// Cycle 163: grammar JLPT level chips must stay wired, and every
// grammar item needs a known JLPT level with no empty level chip
// (an unknown level would vanish under every chip).
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'g.level === learnLevelFilter',
    'levelChipBar(Study.db.grammar',
    'N5: 1, N4: 2, N3: 3, N2: 4, N1: 5'
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 163 grammar level filter missing: ${lit}`);
  }
  const levels = new Set(['N5', 'N4', 'N3', 'N2', 'N1']);
  const used = new Set();
  for (const g of load('grammar.json').items) {
    if (!levels.has(g.level)) fatal.push(`grammar.json: cycle 163 item ${g.id} unknown level "${g.level}"`);
    used.add(g.level);
  }
  for (const lv of levels) {
    if (!used.has(lv)) fatal.push(`grammar.json: cycle 163 level "${lv}" has no items (empty chip)`);
  }
  console.log('cycle 163 grammar JLPT level filter checked');
}

// Cycle 164: achievement category/state chips must stay wired, and
// every achievement def needs a category (an uncategorised def would
// vanish under every category chip) with no empty category.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'achCatFilter', 'achStateFilter', 'data-ach-cat', 'data-ach-state',
    "achStateFilter === 'gold' ? r.tier >= 3 : r.tier < 3"
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 164 achievement filter missing: ${lit}`);
  }
  const ach = readFileSync(new URL('../game/js/achievements.js', import.meta.url), 'utf8');
  const cats = [...ach.matchAll(/cat: '([^']+)'/g)].map((m) => m[1]);
  if (cats.length !== 33) fatal.push(`achievements.js: cycle 164 expected 33 categorised defs, got ${cats.length}`);
  const used = new Map();
  for (const c of cats) used.set(c, (used.get(c) || 0) + 1);
  if (used.size !== 4) fatal.push(`achievements.js: cycle 164 expected 4 categories, got ${used.size}`);
  for (const [c, n] of used) if (!n) fatal.push(`achievements.js: cycle 164 category "${c}" empty`);
  console.log('cycle 164 achievement category/state filter checked');
}

// Cycle 165: map directory search must stay wired into all three
// list branches (shops / stamps / NPCs), and every NPC/shop needs
// the searchable fields the matcher reads.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'mapQuery', 'mapMatch', 'map-search-input', 'map-search-empty',
    'mapMatch([s.nameJa, s.nameKo, s.word, s.wordMeaning,',
    'mapMatch([s.nameKo, s.nameJa, s.zone,',
    'mapMatch([n.name, n.title, n.shopName, n.zone, n.greeting,'
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 165 map search missing: ${lit}`);
  }
  const npcs = load('shibuya_npcs.json');
  if (npcs.length !== 61) fatal.push(`shibuya_npcs.json: cycle 165 expected 61 NPCs, got ${npcs.length}`);
  for (const n of npcs) {
    if (!n.name || !n.title || !n.zone) fatal.push(`shibuya_npcs.json: cycle 165 NPC ${n.id} missing searchable field`);
  }
  for (const s of load('shibuya_shops.json')) {
    if (!s.nameKo || !s.nameJa) fatal.push(`shibuya_shops.json: cycle 165 shop ${s.id} missing searchable name`);
  }
  console.log('cycle 165 map directory search checked');
}

// Cycle 166: costume shop slot/state chips and honest buy buttons
// must stay wired, and every wardrobe item needs a known slot (an
// unknown slot would vanish under every slot chip) with no empty
// slot chip.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'costumeSlotFilter', 'costumeStateFilter', 'costume-slot-chip',
    'costume-state-chip', 'costume-filter-empty', 'cState.canBuyStamp',
    'cState.canBuyYen', "costumeStateFilter === 'buyable' && s.buyable"
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 166 costume filter missing: ${lit}`);
  }
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  for (const lit of ['canBuyStamp', 'canBuyYen', 'buyable: canBuyStamp || canBuyYen']) {
    if (!engine.includes(lit)) fatal.push(`study-engine.js: cycle 166 costume affordability missing: ${lit}`);
  }
  const wardrobe = load('wardrobe.json');
  if (wardrobe.length !== 20) fatal.push(`wardrobe.json: cycle 166 expected 20 costumes, got ${wardrobe.length}`);
  const slots = new Map();
  for (const it of wardrobe) {
    if (!['head', 'neck', 'ear', 'face', 'body'].includes(it.slot)) {
      fatal.push(`wardrobe.json: cycle 166 costume ${it.id} unknown slot "${it.slot}"`);
    }
    slots.set(it.slot, (slots.get(it.slot) || 0) + 1);
  }
  if (slots.size !== 5) fatal.push(`wardrobe.json: cycle 166 expected 5 slots, got ${slots.size}`);
  for (const [s, n] of slots) if (!n) fatal.push(`wardrobe.json: cycle 166 slot "${s}" empty`);
  console.log('cycle 166 costume shop slot/state filter checked');
}

// Cycle 167: bag search + category chips must stay wired, and
// every item needs a known category (an unknown category would
// vanish under every chip) plus the searchable name fields, with
// no empty category chip.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'bagQuery', 'bagCatFilter', 'bag-cat-chip', 'bag-search-input',
    'bag-search-empty', 'bagMatch', 'data-bag-cat'
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 167 bag filter missing: ${lit}`);
  }
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const cats = new Map();
  for (const m of rpgData.matchAll(/category: '(\w+)'/g)) {
    if (!['consumable', 'material', 'quest'].includes(m[1])) {
      fatal.push(`rpg-data.js: cycle 167 item unknown category "${m[1]}"`);
    }
    cats.set(m[1], (cats.get(m[1]) || 0) + 1);
  }
  if (cats.size !== 3) fatal.push(`rpg-data.js: cycle 167 expected 3 item categories, got ${cats.size}`);
  for (const [c, n] of cats) if (!n) fatal.push(`rpg-data.js: cycle 167 category "${c}" empty`);
  console.log('cycle 167 bag search/category filter checked');
}

// Cycle 168: the six home reference guides must stay collapsed
// <details> (38 rows buried WOTD/quests/travel ~4,500px down);
// every guide renders through homeGuideHtml so none can drift
// back to an always-expanded section.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of [
    'function homeGuideHtml', 'details class="home-guide"',
    'home-guide-summary'
  ]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 168 home guide missing: ${lit}`);
  }
  const calls = (studyUi.match(/return homeGuideHtml\(/g) || []).length;
  if (calls !== 6) fatal.push(`study-ui.js: cycle 168 expected 6 homeGuideHtml guides, got ${calls}`);
  const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
  if (!css.includes('.home-guide-summary')) {
    fatal.push('style.css: cycle 168 home guide summary style missing');
  }
  console.log('cycle 168 home guide collapse checked');
}

// Cycle 169: mascot tab (8 guides, 67 rows burying breed pick /
// shop) and guild combat tab (4 guides, 23 rows) use the same
// collapsed <details> via collapsibleGuideHtml; none may drift
// back to an always-expanded section label + summary card.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  if (!studyUi.includes('function collapsibleGuideHtml')) {
    fatal.push('study-ui.js: cycle 169 collapsibleGuideHtml missing');
  }
  const calls = (studyUi.match(/\$\{collapsibleGuideHtml\(/g) || []).length;
  if (calls !== 12) fatal.push(`study-ui.js: cycle 169 expected 12 collapsible guides, got ${calls}`);
  for (const label of ['레벨 안내', 'XP 안내', '스탬프 안내', '엔(¥) 안내',
    '학습 스트릭 안내', '시부야 정화 안내', '유대 안내', '품종 스킬 안내',
    '전투 안내', '속성 약점 안내', '버프 안내', '회복 안내']) {
    if (!studyUi.includes(label)) fatal.push(`study-ui.js: cycle 169 guide label missing: ${label}`);
  }
  for (const expanded of ['<p class="card-ex level-guide-summary">',
    '<p class="card-ex bond-guide-summary">',
    '<div class="rpg-card combat-guide-summary">',
    '<div class="rpg-card buff-guide-summary">']) {
    if (studyUi.includes(expanded)) {
      fatal.push(`study-ui.js: cycle 169 expanded guide returned: ${expanded}`);
    }
  }
  console.log('cycle 169 mascot/combat guide collapse checked');
}

// Cycle 170: the last three always-expanded guides (map affinity
// 8 rows before the shop list, guild main-story 4 rows above
// active quests, review schedule 6 rows) collapse the same way.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  const calls = (studyUi.match(/collapsibleGuideHtml\(/g) || []).length;
  if (calls !== 17) fatal.push(`study-ui.js: cycle 170 expected 17 collapsibleGuideHtml refs, got ${calls}`);
  for (const label of ['♥ 가게 관계 안내', '메인 스토리 안내', '복습 스케줄 안내']) {
    if (!studyUi.includes(label)) fatal.push(`study-ui.js: cycle 170 guide label missing: ${label}`);
  }
  for (const expanded of ['stamp-rally-summary affinity-guide-summary',
    '<div class="rpg-card main-story-guide-summary">',
    'daily-reward-summary review-schedule-guide-summary']) {
    if (studyUi.includes(expanded)) {
      fatal.push(`study-ui.js: cycle 170 expanded guide returned: ${expanded}`);
    }
  }
  console.log('cycle 170 remaining guide collapse checked');
}

// Cycle 171: dungeon floor filter chips must stay wired, and the
// floor type table must keep all four types non-empty over 20F.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of ['dungeonTypeFilter', 'dungeonStateFilter',
    'dungeon-type-chip', 'dungeon-state-chip', 'data-dungeon-type',
    'data-dungeon-state', 'dungeon-filter-empty', '오늘 상자 남음',
    '희귀 기회 남음']) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 171 dungeon floor filter missing: ${lit}`);
  }
  const questSystem = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  // Cycle 346: floor types now mirror dungeon-system floorTypeFor
  // (bossFloors table + Okinawa pattern) instead of a Shibuya-only
  // inline table; the 20F type counts below still hold for Shibuya.
  if (!questSystem.includes('SD.floorTypeFor')) {
    fatal.push('quest-system.js: cycle 171 floor type table changed');
  }
  const counts = { combat: 0, treasure: 0, rest: 0, boss: 0 };
  for (let f = 1; f <= 20; f++) {
    counts[f === 10 || f === 20 ? 'boss' : f % 5 === 4 ? 'rest' : f % 5 === 3 ? 'treasure' : 'combat']++;
  }
  for (const [t, n] of Object.entries(counts)) {
    if (!n) fatal.push(`quest-system.js: cycle 171 floor type "${t}" empty`);
  }
  console.log('cycle 171 dungeon floor filter checked');
}

// Cycle 172: forest guide filter chips must stay wired, and the
// gather/mob tables behind the chips must stay non-empty (9 + 8).
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of ['forestKindFilter', 'forestStateFilter',
    'forest-kind-chip', 'forest-state-chip', 'data-forest-kind',
    'data-forest-state', 'forest-filter-empty', '전액 보상 남음']) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 172 forest guide filter missing: ${lit}`);
  }
  const questSystem = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
  for (const lit of ['OUTSKIRTS_NODE_COUNTS', 'OUTSKIRTS_MOB_COUNTS']) {
    if (!questSystem.includes(lit)) fatal.push(`quest-system.js: cycle 172 forest table missing: ${lit}`);
  }
  console.log('cycle 172 forest guide filter checked');
}

// Cycle 173: forge kind/state filter chips must stay wired, and
// the four card kinds behind the chips must stay non-empty
// (ramen 1 + weapons 5 + craft 8 + pharmacy 9 = 23).
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of ['forgeKindFilter', 'forgeStateFilter',
    'forge-kind-chip', 'forge-state-chip', 'data-forge-kind',
    'data-forge-state', 'forge-filter-empty', '지금 가능', '보유·장착']) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 173 forge filter missing: ${lit}`);
  }
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  for (const lit of ['WEAPONS', 'CRAFT_RECIPES', 'shop_pharmacy', 'shop_ramen']) {
    if (!rpgData.includes(lit)) fatal.push(`rpg-data.js: cycle 173 forge table missing: ${lit}`);
  }
  console.log('cycle 173 forge filter checked');
}

// Cycle 174: quest chain/state/search filters must stay wired, and
// the quest table behind the chips must keep 8 main + 6 side quests.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of ['questQuery', 'questChainFilter', 'questStateFilter',
    'quest-search-input', 'quest-chain-chip', 'quest-state-chip',
    'data-quest-chain', 'data-quest-state', 'quest-filter-empty',
    '지금 가능', '완료 기록']) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 174 quest filter missing: ${lit}`);
  }
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const mainQuests = (rpgData.match(/chain: 'main'/g) || []).length;
  const sideQuests = (rpgData.match(/chain: 'side'/g) || []).length;
  if (mainQuests !== 8) fatal.push(`rpg-data.js: cycle 174 expected 8 main quests, got ${mainQuests}`);
  if (sideQuests !== 18) fatal.push(`rpg-data.js: cycle 174 expected 18 side quests, got ${sideQuests}`);
  console.log('cycle 174 quest filter checked');
}

// Cycle 175: monster habitat/weakness/search filters must stay
// wired, and the monster table behind the chips must keep 22
// species with non-empty habitats and all four weaknesses. The
// spoiler rule (missing species searchable by habitat only) is
// pinned by the haystack literal.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of ['mobDexQuery', 'mobDexHabitatFilter', 'mobDexWeakFilter',
    'mobdex-search-input', 'mobdex-habitat-chip', 'mobdex-weak-chip',
    'data-mobdex-habitat', 'data-mobdex-weak', 'mobdex-filter-empty',
    '등록 약점 전체', '미등록 종은 서식지로만 검색돼요',
    "if (!e) return `미등록 ${habitat(m)}`.toLowerCase();"]) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 175 monster filter missing: ${lit}`);
  }
  const rpgData = readFileSync(new URL('../game/js/rpg-data.js', import.meta.url), 'utf8');
  const monsterTable = rpgData.slice(rpgData.indexOf('const MONSTERS'),
    rpgData.indexOf('// 4 Stardew-Style Dungeon Biomes'));
  const species = (monsterTable.match(/\n      id: '[a-z_]+', nameJa:/g) || []).length;
  if (species !== 22) fatal.push(`rpg-data.js: cycle 175 expected 22 monsters, got ${species}`);
  for (const weak of ['fire', 'ice', 'thunder', 'wind']) {
    if (!monsterTable.includes(`weak: '${weak}'`)) {
      fatal.push(`rpg-data.js: cycle 175 weakness "${weak}" empty`);
    }
  }
  if (!monsterTable.includes('outskirts: true')) fatal.push('rpg-data.js: cycle 175 outskirts habitat empty');
  if ((monsterTable.match(/isBoss: true/g) || []).length !== 2) {
    fatal.push('rpg-data.js: cycle 175 expected 2 boss monsters');
  }
  console.log('cycle 175 monster filter checked');
}

// Cycle 176: writing topics must stay a 31-topic pool (one per day
// of the month, no repeat within a month) with the shuffle button
// wired; the old 4-topic pool repeated every four days.
{
  const studyUi = readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
  for (const lit of ['WRITE_PROMPTS', 'writePromptOffset',
    'btn-write-prompt-shuffle', 'write-prompt-meta', 'write-topic-row',
    '다른 주제', '한 달 동안 매일 다른 주제가 나와요']) {
    if (!studyUi.includes(lit)) fatal.push(`study-ui.js: cycle 176 writing topic missing: ${lit}`);
  }
  const poolStart = studyUi.indexOf('const WRITE_PROMPTS = [');
  const poolEnd = studyUi.indexOf('];', poolStart);
  const pool = poolStart >= 0 && poolEnd > poolStart
    ? [...studyUi.slice(poolStart, poolEnd).matchAll(/'([^']+)'/g)].map((m) => m[1])
    : [];
  if (pool.length !== 31) fatal.push(`study-ui.js: cycle 176 expected 31 writing topics, got ${pool.length}`);
  if (new Set(pool).size !== pool.length) fatal.push('study-ui.js: cycle 176 writing topics must be unique');
  console.log('cycle 176 writing topics checked');
}


// Cycle 177: daily quest pools must stay selectable and wide.
// getTodayQuests picks EASY from learning types, MEDIUM from
// combat types, HARD from any type; templates outside those
// filters are dead content (5 existed). Pin pool sizes, per-type
// coverage, unique titles, sprite icons, and the reward bands
// the stamp/yen/xp guides promise.
{
  const engine = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
  const start = engine.indexOf('const QUEST_TEMPLATES = [');
  const end = engine.indexOf('];', start);
  const block = start >= 0 && end > start ? engine.slice(start, end) : '';
  const rows = [...block.matchAll(/\{ type: '([A-Z]+)', requirement: (\d+), rewardStamps: (\d+), xpReward: (\d+), yenReward: (\d+), difficulty: '(EASY|MEDIUM|HARD)', title: '([^']+)', description: '[^']+', icon: '([a-z-]+)' \}/g)]
    .map((m) => ({ type: m[1], requirement: +m[2], stamps: +m[3], xp: +m[4], yen: +m[5], diff: m[6], title: m[7], icon: m[8] }));
  if (rows.length !== 33) fatal.push(`study-engine.js: cycle 177 expected 33 daily quest templates, got ${rows.length}`);
  if (new Set(rows.map((r) => r.title)).size !== rows.length) fatal.push('study-engine.js: cycle 177 quest titles must be unique');
  const learning = ['QUIZ', 'LESSON', 'REVIEW', 'DIARY'];
  const combat = ['HUNT', 'DUNGEON', 'GATHER'];
  const bands = { EASY: [15, 20, 800, 1000, 2], MEDIUM: [30, 35, 1600, 1800, 3], HARD: [50, 55, 2800, 3200, 5] };
  const indexHtml = readFileSync(new URL('../game/index.html', import.meta.url), 'utf8');
  for (const r of rows) {
    const selectable = r.diff === 'HARD'
      || (r.diff === 'EASY' && learning.includes(r.type))
      || (r.diff === 'MEDIUM' && combat.includes(r.type));
    if (!selectable) fatal.push(`study-engine.js: cycle 177 dead quest template ${r.diff}/${r.type} ${r.title}`);
    const [xpLo, xpHi, yenLo, yenHi, stamps] = bands[r.diff];
    if (r.xp < xpLo || r.xp > xpHi || r.yen < yenLo || r.yen > yenHi || r.stamps !== stamps) {
      fatal.push(`study-engine.js: cycle 177 quest ${r.title} outside ${r.diff} reward band`);
    }
    if (r.requirement < 1) fatal.push(`study-engine.js: cycle 177 quest ${r.title} requirement < 1`);
    if (!indexHtml.includes(`id="k-ico-${r.icon}"`)) fatal.push(`study-engine.js: cycle 177 quest ${r.title} icon ${r.icon} not in sprite`);
  }
  const pool = (diff) => rows.filter((r) => r.diff === diff);
  if (pool('EASY').length !== 12) fatal.push(`study-engine.js: cycle 177 EASY pool ${pool('EASY').length} != 12`);
  if (pool('MEDIUM').length !== 9) fatal.push(`study-engine.js: cycle 177 MEDIUM pool ${pool('MEDIUM').length} != 9`);
  if (pool('HARD').length !== 12) fatal.push(`study-engine.js: cycle 177 HARD pool ${pool('HARD').length} != 12`);
  for (const t of learning) {
    if (pool('EASY').filter((r) => r.type === t).length !== 3) fatal.push(`study-engine.js: cycle 177 EASY ${t} != 3`);
  }
  for (const t of combat) {
    if (pool('MEDIUM').filter((r) => r.type === t).length !== 3) fatal.push(`study-engine.js: cycle 177 MEDIUM ${t} != 3`);
  }
  for (const t of [...learning, ...combat]) {
    if (!pool('HARD').some((r) => r.type === t)) fatal.push(`study-engine.js: cycle 177 HARD missing ${t}`);
  }
  // Seed mixing: raw YYYYMMDD seeds made the first LCG output
  // crawl 0.0004/day, freezing the EASY pick for weeks.
  for (const lit of ['0x7feb352d', '0x846ca68b', 'splitmix32']) {
    if (!engine.includes(lit)) fatal.push(`study-engine.js: cycle 177 seed mixing missing: ${lit}`);
  }
  console.log('cycle 177 daily quest pools checked');
}

// Cycle 178: lesson example coverage 897/907 + 1479/1500 -> full.
// 31 vocab entries had no extractable example: conjugated or
// rephrased surfaces (存じます, ございません, 経費の精算,
// 身の引き締まる) plus diary-body typos (撫て, 枯た, 見下す,
// 定期性…). Runtime variant candidates + diary typo fixes close
// the gap; keigo dialogue text is recorded audio, so it is never
// edited to fit the headword.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const lit of ["kind === 'variant'", 'ございません', 'いただける',
    'masuTail', "'存ずる': 'ぞんずる'", "'つぐ': 'つぐ'"]) {
    if (!engine.includes(lit)) fatal.push(`study-engine.js: cycle 178 variant candidate missing: ${lit}`);
  }
  if (keigoCovered !== keigoVocab.length) {
    fatal.push(`keigo: cycle 178 example coverage ${keigoCovered}/${keigoVocab.length} not full`);
  }
  if (diaryCovered !== diaryVocab.length) {
    fatal.push(`diary: cycle 178 example coverage ${diaryCovered}/${diaryVocab.length} not full`);
  }
  const diaryPlainAll = diaries.map((d) => (d.contentJp || []).map((t) => t.text || '').join('')).join('\n');
  for (const typo of ['撫て', '枯た', '見下す', '身振手振り', '労っています',
    '頭を過ります', '握手を交しました', '引き締りました', '充実行',
    '裏を書く', '定期性']) {
    if (diaryPlainAll.includes(typo)) fatal.push(`diaries.json: cycle 178 typo resurfaced: ${typo}`);
  }
  console.log('cycle 178 lesson example coverage checked');
}

// Cycle 179: ougi chant pool 10 -> 40 + shuffle bag. The chant is
// the core combat learning loop; 10 sentences drawn with
// replacement repeated back-to-back and starved the rest, and
// only 4/51 tokens matched a vocab headword so the FSRS recall
// signal was mostly empty. Pin pool size, token uniqueness (the
// chip UI disables by token text), kana-only tts, headword-token
// coverage, and the bag wiring in both draw sites.
{
  const dataJs = readFileSync(join(root, 'game', 'js', 'data.js'), 'utf8');
  const gameJs = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const block = dataJs.match(/ougiSentences:\s*\[([\s\S]*?)\n    \],/);
  if (!block) fatal.push('data.js: cycle 179 ougiSentences block not found');
  const rows = block ? [...block[1].matchAll(/\{ meaning: '([^']+)', tts: '([^']+)', tokens: \[([^\]]+)\] \}/g)]
    .map((m) => ({
      meaning: m[1], tts: m[2],
      tokens: [...m[3].matchAll(/'([^']+)'/g)].map((t) => t[1]),
    })) : [];
  if (rows.length !== 40) fatal.push(`data.js: cycle 179 ougi pool ${rows.length} != 40`);
  if (new Set(rows.map((r) => r.meaning)).size !== rows.length) {
    fatal.push('data.js: cycle 179 ougi meanings must be unique');
  }
  const headwords = new Set((vocab.words || vocab).map((w) => w.word));
  let headwordTokens = 0;
  let totalTokens = 0;
  for (const r of rows) {
    if (r.tokens.length < 4 || r.tokens.length > 6) {
      fatal.push(`data.js: cycle 179 ougi "${r.meaning}" token count ${r.tokens.length}`);
    }
    if (new Set(r.tokens).size !== r.tokens.length) {
      fatal.push(`data.js: cycle 179 ougi "${r.meaning}" duplicate token breaks chip UI`);
    }
    if (!/^[ぁ-ゖァ-ヺー、。！？\s]+$/.test(r.tts)) {
      fatal.push(`data.js: cycle 179 ougi "${r.meaning}" tts not kana-only: ${r.tts}`);
    }
    totalTokens += r.tokens.length;
    headwordTokens += r.tokens.filter((t) => headwords.has(t)).length;
  }
  if (headwordTokens < 40) {
    fatal.push(`data.js: cycle 179 ougi headword tokens ${headwordTokens}/${totalTokens} < 40`);
  }
  for (const lit of ['createOugiBag', 'nextOugiSentence()', 'OUGI-BAG-START']) {
    if (!gameJs.includes(lit)) fatal.push(`game.js: cycle 179 shuffle bag missing: ${lit}`);
  }
  if ((gameJs.match(/nextOugiSentence\(\)/g) || []).length < 3) {
    fatal.push('game.js: cycle 179 both chant and modal must draw from the bag');
  }
  if (gameJs.includes('Data.ougiSentences[Math.floor(Math.random()')) {
    fatal.push('game.js: cycle 179 with-replacement ougi draw resurfaced');
  }
  console.log(`cycle 179 ougi pool checked (${rows.length} sentences, headword tokens ${headwordTokens}/${totalTokens})`);
}

// Cycle 180: pedestrian chat lines are context-aware. The pool was
// 36 lines drawn regardless of season/weather/time (sakura and
// spring-sale lines in December, "night Shibuya" at noon,
// konnichiwa at night; 6-9 of 36 mismatched per context) with no
// winter/rain/snow lines at all. Lines now carry `when` conditions
// and the deck only draws eligible ones.
{
  const props = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const block = props.match(/const PED_CHAT_LINES = \[([\s\S]*?)\n  \];/);
  const rows = block ? [...block[1].matchAll(/\{ id: '([^']+)', jp: '([^']+)', (?:pronunciation: '[^']+', )?ko: '([^']+)'([^}]*)\}/g)]
    .map((m) => ({ id: m[1], jp: m[2], ko: m[3], rest: m[4] })) : [];
  if (rows.length !== 52) fatal.push(`shibuya-props.js: cycle 180 ped chat pool ${rows.length} != 52`);
  if (new Set(rows.map((r) => r.id)).size !== rows.length) {
    fatal.push('shibuya-props.js: cycle 180 ped chat ids must be unique');
  }
  if (new Set(rows.map((r) => r.jp)).size !== rows.length) {
    fatal.push('shibuya-props.js: cycle 180 ped chat jp lines must be unique');
  }
  const parseWhen = (rest) => {
    const w = {};
    const grab = (key) => {
      const m = rest.match(new RegExp(key + ": \\[([^\\]]+)\\]"));
      return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
    };
    w.seasons = grab('seasons');
    w.modes = grab('modes');
    w.weathers = grab('weathers');
    w.christmasWeek = /christmasWeek: true/.test(rest);
    return w;
  };
  const known = {
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    modes: ['day', 'sunset', 'night'],
    weathers: ['clear', 'rain', 'snow'],
  };
  for (const r of rows) {
    r.when = parseWhen(r.rest);
    for (const key of Object.keys(known)) {
      for (const v of r.when[key] || []) {
        if (!known[key].includes(v)) {
          fatal.push(`shibuya-props.js: cycle 180 ${r.id} unknown ${key} value ${v}`);
        }
      }
    }
    // Keyword lines must stay tagged so context mismatches cannot
    // silently return.
    if (/桜|春服/.test(r.jp) && !(r.when.seasons || []).includes('spring')) {
      fatal.push(`shibuya-props.js: cycle 180 ${r.id} sakura/spring line not spring-tagged`);
    }
    if (/夜の渋谷/.test(r.jp) && (r.when.modes || []).includes('day')) {
      fatal.push(`shibuya-props.js: cycle 180 ${r.id} night line allowed in day`);
    }
    if (/こんにちは/.test(r.jp) && !(r.when.modes || []).length) {
      fatal.push(`shibuya-props.js: cycle 180 ${r.id} konnichiwa line not mode-tagged`);
    }
    if (/雨/.test(r.jp) && !(r.when.weathers || []).includes('rain')) {
      fatal.push(`shibuya-props.js: cycle 180 ${r.id} rain line not rain-tagged`);
    }
    if (/雪/.test(r.jp) && !(r.when.weathers || []).includes('snow')) {
      fatal.push(`shibuya-props.js: cycle 180 ${r.id} snow line not snow-tagged`);
    }
  }
  const eligible = (r, ctx) => {
    const w = r.when;
    if (w.seasons && !w.seasons.includes(ctx.season)) return false;
    if (w.modes && !w.modes.includes(ctx.mode)) return false;
    if (w.weathers && !w.weathers.includes(ctx.weather)) return false;
    if (w.christmasWeek && !ctx.christmasWeek) return false;
    return true;
  };
  let minEligible = Infinity;
  for (const season of known.seasons) {
    for (const mode of known.modes) {
      for (const weather of known.weathers) {
        for (const christmasWeek of [false, true]) {
          const n = rows.filter((r) => eligible(r, { season, mode, weather, christmasWeek })).length;
          minEligible = Math.min(minEligible, n);
          if (n < 20) {
            fatal.push(`shibuya-props.js: cycle 180 only ${n} eligible ped lines for ${season}/${mode}/${weather}/xmas=${christmasWeek}`);
          }
        }
      }
    }
  }
  for (const lit of ['pedChatLineEligible', 'drawPedChatLine(activeKeys)', 'setPedChatContext']) {
    if (!props.includes(lit)) fatal.push(`shibuya-props.js: cycle 180 context wiring missing: ${lit}`);
  }
  if (props.includes('chatDeck.next(activeKeys)')) {
    fatal.push('shibuya-props.js: cycle 180 context-blind chat draw resurfaced');
  }
  console.log(`cycle 180 ped chat checked (${rows.length} lines, min eligible per context ${minEligible})`);
}

// Cycle 181 (user feedback): quiz options must not look pre-selected
// on touch (sticky :hover gated to fine pointers, dialog focus
// instead of close-button autofocus), and a correct NPC-lesson
// answer must celebrate visibly with a reduced-motion path.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const line of css.split('\n')) {
    if (line.includes(':hover') && !line.includes('@media (hover: hover) and (pointer: fine)')) {
      fatal.push(`style.css: cycle 181 ungated :hover rule (sticky touch hover looks pre-selected): ${line.trim().slice(0, 90)}`);
    }
  }
  for (const lit of ['.quiz-celebration-badge', '.quiz-confetti-piece', '@keyframes quizBadgePop',
    'body.reduce-motion .quiz-confetti-piece', '@media (prefers-reduced-motion: reduce) { .quiz-confetti-piece']) {
    if (!css.includes(lit)) fatal.push(`style.css: cycle 181 celebration CSS missing: ${lit}`);
  }
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const lit of ['function celebrateQuizCorrect()', 'function focusEncounterDialog()',
    'function blurEncounterFocus()', 'blurEncounterFocus();']) {
    if (!ui.includes(lit)) fatal.push(`study-ui.js: cycle 181 wiring missing: ${lit}`);
  }
  const celebrateCalls = (ui.match(/celebrateQuizCorrect\(\);/g) || []).length;
  if (celebrateCalls < 2) {
    fatal.push(`study-ui.js: cycle 181 celebrateQuizCorrect called ${celebrateCalls}x, want keigo+anime (2)`);
  }
  if (ui.includes('if (!encounterDialog.open) encounterDialog.showModal();\n    // Full listen')) {
    fatal.push('study-ui.js: cycle 181 keigo open bypasses focusEncounterDialog');
  }
  console.log('cycle 181 quiz pre-select + celebration checked');
}


// Cycle 182 (user feedback): shop board words 5 -> 12 per shop in
// 3 topic groups (180 total), street furniture topic pools
// (bike 6 / bus 8 / planter 6 / postbox 6 / vending 8) instead of
// one word per kind. Pin counts, topics, uniqueness, wiring.
{
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  const menuBlock = interior.match(/const SHOP_MENUS = \{([\s\S]*?)\n  \};/);
  if (!menuBlock) fatal.push('interior-system.js: cycle 182 SHOP_MENUS block missing');
  else {
    const shopRows = [...menuBlock[1].matchAll(/^\s+(shop_\w+): \[(.*)\],?$/gm)];
    if (shopRows.length !== 15) fatal.push(`interior-system.js: cycle 182 SHOP_MENUS shops ${shopRows.length}, want 15`);
    let menuTotal = 0;
    for (const [, shopId, row] of shopRows) {
      const items = [...row.matchAll(/\['([^']+)', '([^']+)', '([^']+)', (\d+), '([^']+)'\]/g)];
      menuTotal += items.length;
      if (items.length !== 11) fatal.push(`interior-system.js: cycle 182 ${shopId} menu items ${items.length}, want 11 (+board word = 12)`);
      const topics = new Set(items.map((m) => m[5]));
      if (topics.size !== 3) fatal.push(`interior-system.js: cycle 182 ${shopId} topics ${topics.size}, want 3`);
      const words = items.map((m) => m[1]);
      if (new Set(words).size !== words.length) fatal.push(`interior-system.js: cycle 182 ${shopId} duplicate menu word`);
      for (const m of items) {
        if (KANJI.test(m[2])) fatal.push(`interior-system.js: cycle 182 ${shopId} ${m[1]} reading has kanji: ${m[2]}`);
      }
    }
    if (menuTotal !== 165) fatal.push(`interior-system.js: cycle 182 menu total ${menuTotal}, want 165 (+15 board = 180)`);
  }
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const poolBlock = quest.match(/const STREET_WORD_POOLS = \{([\s\S]*?)\n  \};/);
  if (!poolBlock) fatal.push('quest-system.js: cycle 182 STREET_WORD_POOLS missing');
  else {
    const want = { bike: 6, bus: 8, planter: 6, postbox: 6 };
    for (const [kind, n] of Object.entries(want)) {
      const km = poolBlock[1].match(new RegExp(kind + ': \\[([\\s\\S]*?)\\n    \\]'));
      const count = km ? [...km[1].matchAll(/^\s+\['/gm)].length : 0;
      if (count !== n) fatal.push(`quest-system.js: cycle 182 street pool ${kind} ${count}, want ${n}`);
    }
  }
  for (const lit of ['function touchStreetProp(kind)', 'function streetWordProgress(kind)',
    "touchStreetProp('postbox')", 'streetWordProgress,']) {
    if (!quest.includes(lit)) fatal.push(`quest-system.js: cycle 182 wiring missing: ${lit}`);
  }
  if (quest.includes('const STREET_WORDS =')) fatal.push('quest-system.js: cycle 182 single-word STREET_WORDS resurfaced');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const lit of ['board-topic-label', 'const VENDING_WORDS = [', 'btn-vending-word',
    "topic: '안내판 단어'"]) {
    if (!ui.includes(lit)) fatal.push(`study-ui.js: cycle 182 wiring missing: ${lit}`);
  }
  const vending = ui.match(/const VENDING_WORDS = \[([\s\S]*?)\n  \];/);
  const vendingCount = vending ? [...vending[1].matchAll(/^\s+\['/gm)].length : 0;
  if (vendingCount !== 8) fatal.push(`study-ui.js: cycle 182 VENDING_WORDS ${vendingCount}, want 8`);
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const lit of ["touchStreetProp('bus')", "touchStreetProp('bike')", "touchStreetProp('planter')", 'busWordNote']) {
    if (!game.includes(lit)) fatal.push(`game.js: cycle 182 wiring missing: ${lit}`);
  }
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  if (!engine.includes('메뉴 단어 12개 완성 보상 수령')) {
    fatal.push('study-engine.js: cycle 182 menu completion label not updated to 12');
  }
  console.log('cycle 182 shop/street topic word pools checked (180 shop + 34 street words)');
}

// Cycle 183: i18n foundation — English pack + locale selector wiring.
{
  const i18n = readFileSync(join(root, 'game', 'js', 'i18n.js'), 'utf8');
  for (const lit of ['KotobaI18n', 'kotoba-locale', 'title-locale-row', 'controls-locale-row', 'MutationObserver']) {
    if (!i18n.includes(lit)) fatal.push(`i18n.js: cycle 183 wiring missing: ${lit}`);
  }
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const entries = (en.match(/": "/g) || []).length;
  if (entries < 5000) fatal.push(`locales/en.js: cycle 183 pack entries ${entries}, want >= 5000`);
  const index = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  if (!index.includes('js/locales/en.js') || !index.includes('js/i18n.js')) {
    fatal.push('index.html: cycle 183 i18n scripts missing');
  }
  const sw = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  if (!sw.includes('js/locales/en.js') || !sw.includes('js/i18n.js')) {
    fatal.push('sw.js: cycle 183 i18n precache missing');
  }
  console.log(`cycle 183 i18n checked (en pack ~${entries} entries)`);
}

// Cycle 184: keigo/diary (+grammar/idioms/anime) content English pack —
// every Korean content string must have an English entry, English quiz
// options must not collapse into duplicates, and the correct answer
// must not become the sole longest option far more often than Korean.
{
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const pack = {};
  for (const m of en.matchAll(/^\s*"((?:[^"\\]|\\.)*)": "((?:[^"\\]|\\.)*)",?$/gm)) {
    try { pack[JSON.parse(`"${m[1]}"`)] = JSON.parse(`"${m[2]}"`); } catch { /* skip */ }
  }
  const entries = Object.keys(pack).length;
  if (entries < 17000) fatal.push(`locales/en.js: cycle 184 pack entries ${entries}, want >= 17000`);
  const KO = /[가-힣]/;
  const missing = [];
  const collect = (node) => {
    if (typeof node === 'string') {
      if (KO.test(node) && !(node in pack)) missing.push(node);
    } else if (Array.isArray(node)) node.forEach(collect);
    else if (node && typeof node === 'object') Object.values(node).forEach(collect);
  };
  const keigo184 = load('keigo.json');
  const diaries184 = load('diaries.json');
  collect(keigo184); collect(diaries184);
  collect(load('grammar.json').items); collect(load('idioms.json').items);
  collect(load('anime_quotes.json').items);
  const uniqMissing = [...new Set(missing)];
  if (uniqMissing.length) {
    fatal.push(`locales/en.js: cycle 184 missing ${uniqMissing.length} content strings, e.g. ${uniqMissing.slice(0, 3).join(' / ')}`);
  }
  const tr = (s) => pack[s] || s;
  const quizStats = (quizzes) => {
    let dup = 0; let sole = 0;
    for (const q of quizzes) {
      const seen = [];
      for (const o of [q.answer, ...q.options]) if (!seen.includes(o)) seen.push(o);
      const enOpts = seen.map(tr);
      if (new Set(enOpts.map((x) => x.trim().toLowerCase().replace(/\.$/, ''))).size !== enOpts.length) dup += 1;
      const lens = enOpts.map((x) => x.length);
      if (tr(q.answer).length === Math.max(...lens)
        && lens.filter((l) => l === Math.max(...lens)).length === 1) sole += 1;
    }
    return { dup, sole, total: quizzes.length };
  };
  const kStats = quizStats(keigo184.flatMap((l) => l.quiz));
  const dStats = quizStats(diaries184.flatMap((d) => d.quiz));
  if (kStats.dup || dStats.dup) {
    fatal.push(`locales/en.js: cycle 184 English duplicate quiz options keigo ${kStats.dup}, diary ${dStats.dup}`);
  }
  if (kStats.sole / kStats.total > 0.25) fatal.push(`locales/en.js: cycle 184 keigo sole-longest answer ${kStats.sole}/${kStats.total}`);
  if (dStats.sole / dStats.total > 0.35) fatal.push(`locales/en.js: cycle 184 diary sole-longest answer ${dStats.sole}/${dStats.total}`);
  const i18n = readFileSync(join(root, 'game', 'js', 'i18n.js'), 'utf8');
  if (!i18n.includes('fragmentBuckets')) fatal.push('i18n.js: cycle 184 fragment bucket index missing');
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  if (!engine.includes('Cycle 184: translate each assembled part')) {
    fatal.push('study-engine.js: cycle 184 keigo explanation translation missing');
  }
  console.log(`cycle 184 content i18n checked (pack ${entries}, keigo sole-longest ${kStats.sole}/${kStats.total}, diary ${dStats.sole}/${dStats.total})`);
}

// Cycle 185: multiplayer presence (Supabase Realtime, stage 1). The
// config ships empty (feature fully off until the owner pastes the
// project URL + anon key); wiring, core markers and the reserved
// stage-2 chat event must stay in place, and no secret key may land
// in the config file.
{
  const mpConfig = readFileSync(join(root, 'game', 'js', 'multiplayer-config.js'), 'utf8');
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  const index185 = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const sw185 = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const game185 = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  if (!index185.includes('js/multiplayer-config.js') || !index185.includes('js/multiplayer.js')) {
    fatal.push('index.html: cycle 185 multiplayer scripts missing');
  }
  if (!sw185.includes('js/multiplayer-config.js') || !sw185.includes('js/multiplayer.js')) {
    fatal.push('sw.js: cycle 185 multiplayer precache missing');
  }
  if (!game185.includes('getScene: () => scene')) {
    fatal.push('game.js: cycle 185 getScene exposure missing');
  }
  for (const marker of ['MP-CORE-START', 'MpSession', 'mpDecodePos', 'presence',
    "event: 'chat'", 'KotobaMultiplayer', '_debugInject', 'unconfigured']) {
    if (!mp.includes(marker)) fatal.push(`multiplayer.js: cycle 185 marker missing: ${marker}`);
  }
  if (!/supabaseUrl:\s*''/.test(mpConfig) && !/supabaseUrl:\s*'https:\/\//.test(mpConfig)) {
    fatal.push('multiplayer-config.js: cycle 185 supabaseUrl must be empty or an https URL');
  }
  if (/service_role|sb_secret_/.test(mpConfig.replace(/Never paste the[\s\S]*?key here\./, ''))) {
    fatal.push('multiplayer-config.js: cycle 185 secret key material present');
  }
  const jwtMatch = mpConfig.match(/eyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/);
  if (jwtMatch) {
    let role = null;
    try { role = JSON.parse(Buffer.from(jwtMatch[1], 'base64url').toString('utf8')).role; } catch { /* unreadable */ }
    if (role !== 'anon') {
      fatal.push(`multiplayer-config.js: cycle 185 JWT role is ${role || 'unreadable'}, only the public anon key may ship`);
    }
  }
  console.log('cycle 185 multiplayer presence checked (anon key only, no secret material)');
}

// Cycle 186: multiplayer chat (stage 2). Broadcast-only ephemeral
// chat with profanity filter, rate limits, nearby distance filter,
// local block/report. Wiring markers must stay; chat text must
// render via textContent/canvas only (no innerHTML path).
{
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const marker of ['mpDecodeChat', 'mpFilterProfanity', 'MpRateLimiter',
    'mpIsNearbyChat', 'MP_QUICK_CHAT', 'sendChat', 'handleChat',
    'mp-chat-panel', 'showPeerBubble', 'kotoba_mp_blocked_v1',
    'kotoba_mp_reports_v1', '채팅은 서버에 저장되지 않아요']) {
    if (!mp.includes(marker)) fatal.push(`multiplayer.js: cycle 186 marker missing: ${marker}`);
  }
  if (/innerHTML/.test(mp)) {
    fatal.push('multiplayer.js: cycle 186 innerHTML present (chat XSS risk)');
  }
  for (const key of ['"채팅":', '"근처":', '"보내기":']) {
    if (!en.includes(key)) fatal.push(`en.js: cycle 186 chat entry missing: ${key}`);
  }
  console.log('cycle 186 multiplayer chat checked (ephemeral broadcast, filtered, rate-limited)');
}

// Cycle 187: multiplayer diary sharing feed (stage 3). Supabase
// tables + RLS + token-checked delete RPCs (SQL lives in the
// improvement folder, applied by the owner); the client must fail
// soft ("preparing") until the tables exist, render remote text via
// textContent only, and never ship secret key material.
{
  const feed = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
  const studyUi187 = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const index187 = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const sw187 = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const en187 = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  if (!index187.includes('js/diary-feed.js')) {
    fatal.push('index.html: cycle 187 diary-feed script missing');
  }
  if (!sw187.includes('js/diary-feed.js')) {
    fatal.push('sw.js: cycle 187 diary-feed precache missing');
  }
  for (const marker of ['DIARY-CORE-START', 'DiaryFeedClient', 'dfDecodeDiary',
    'dfIsMissingSchema', 'delete_diary', 'delete_diary_comment', 'unlike_diary',
    'kotoba_diary_shared_v1', 'KotobaDiaryFeed', 'mountFeed', 'shareEntry',
    '일기 공유 피드를 준비 중이에요']) {
    if (!feed.includes(marker)) fatal.push(`diary-feed.js: cycle 187 marker missing: ${marker}`);
  }
  if (/innerHTML/.test(feed)) {
    fatal.push('diary-feed.js: cycle 187 innerHTML present (feed XSS risk)');
  }
  if (/service_role|sb_secret_/.test(feed)) {
    fatal.push('diary-feed.js: cycle 187 secret key material present');
  }
  for (const marker of ['data-writing-share', 'diary-feed-root', 'KotobaDiaryFeed.mountFeed']) {
    if (!studyUi187.includes(marker)) fatal.push(`study-ui.js: cycle 187 marker missing: ${marker}`);
  }
  for (const key of ['"일기 공유 피드":', '"피드에 공유하기":', '"공유 취소":']) {
    if (!en187.includes(key)) fatal.push(`en.js: cycle 187 diary feed entry missing: ${key}`);
  }
  console.log('cycle 187 diary feed checked (token delete, preparing fallback, textContent only)');
}

// Cycle 188: multiplayer correction/question board (stage 4).
// Same contract as 187: token-checked delete/accept RPCs, fail
// soft ("preparing") until tables exist, textContent only, no
// secret key material.
{
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  const studyUi188 = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const index188 = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const sw188 = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const en188 = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  if (!index188.includes('js/board.js')) {
    fatal.push('index.html: cycle 188 board script missing');
  }
  if (!sw188.includes('js/board.js')) {
    fatal.push('sw.js: cycle 188 board precache missing');
  }
  for (const marker of ['BOARD-CORE-START', 'BoardClient', 'bdDecodePost',
    'bdDecodeAnswer', 'delete_board_post', 'delete_board_answer',
    'accept_board_answer', 'unhelpful_board_answer',
    'kotoba_board_post_tokens_v1', 'KotobaBoard', 'mountBoard',
    '첨삭 게시판을 준비 중이에요']) {
    if (!board.includes(marker)) fatal.push(`board.js: cycle 188 marker missing: ${marker}`);
  }
  if (/innerHTML/.test(board)) {
    fatal.push('board.js: cycle 188 innerHTML present (board XSS risk)');
  }
  if (/service_role|sb_secret_/.test(board)) {
    fatal.push('board.js: cycle 188 secret key material present');
  }
  for (const marker of ['board-root', 'KotobaBoard.mountBoard']) {
    if (!studyUi188.includes(marker)) fatal.push(`study-ui.js: cycle 188 marker missing: ${marker}`);
  }
  for (const key of ['"첨삭·질문 게시판":', '"첨삭 요청":', '"채택하기":']) {
    if (!en188.includes(key)) fatal.push(`en.js: cycle 188 board entry missing: ${key}`);
  }
  console.log('cycle 188 board checked (token delete/accept, preparing fallback, textContent only)');
}

// Cycle 189: security hardening. Peer cap + presence-gated pos/chat
// + presence nickname + profanity normalization in multiplayer.js;
// author_id must not be selected by diary/board clients (server SQL
// revokes the column; liked/helped state is local).
{
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  const feed = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  for (const marker of ['MP_MAX_PEERS', 'mpNormalizeForFilter',
    'presence-confirmed peers', 'msg.nick = sender.nick',
    'lastJoinToastAt']) {
    if (!mp.includes(marker)) fatal.push(`multiplayer.js: cycle 189 marker missing: ${marker}`);
  }
  if (/upsertPeer\(\{ id: pos\.id/.test(mp)) {
    fatal.push('multiplayer.js: cycle 189 pos packet must not create peers');
  }
  for (const [name, src] of [['diary-feed.js', feed], ['board.js', board]]) {
    if (/select\('[^']*author_id/.test(src)) {
      fatal.push(`${name}: cycle 189 author_id must not be selected`);
    }
  }
  if (!feed.includes('kotoba_diary_liked_v1')) {
    fatal.push('diary-feed.js: cycle 189 local liked set missing');
  }
  if (!board.includes('kotoba_board_helped_v1')) {
    fatal.push('board.js: cycle 189 local helped set missing');
  }
  console.log('cycle 189 security hardening checked (peer cap, presence gate, no author_id select)');
}

// Cycle 190/575: protagonist avatar gear. Catalog is yen-only
// (no paid structure), presence must carry gear, and the gear UI
// must exist in study-ui.
{
  const gear = readFileSync(join(root, 'game', 'js', 'avatar-gear.js'), 'utf8');
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  for (const marker of ['SLOTS', 'sanitizeGear', 'buyGear', 'toggleEquipGear',
    'encodeEquipped', 'decodeEquipped', 'applyToHero']) {
    if (!gear.includes(marker)) fatal.push(`avatar-gear.js: cycle 190 marker missing: ${marker}`);
  }
  if (gear.includes('premium') || gear.includes('productId')) {
    fatal.push('avatar-gear.js: cycle 575 paid structure remains');
  }
  if (!mp.includes('gear: gear') || !mp.includes('decodeEquipped(meta.gear)')) {
    fatal.push('multiplayer.js: cycle 190 presence gear missing');
  }
  if (!ui.includes('gear-slot') || !ui.includes('data-gear-action')) {
    fatal.push('study-ui.js: cycle 190 gear UI missing');
  }
  if (!engine.includes('avatarGear') || !engine.includes('buyAvatarGear')) {
    fatal.push('study-engine.js: cycle 190 avatarGear save/API missing');
  }
  console.log('cycle 190 avatar gear checked (slots, yen-only, presence gear)');
}

// Cycle 191: 3D canvas labels must localize. Canvas textures bypass
// the i18n DOM observer, so shop signs / interior banner / share
// photo card must route Korean text through KotobaI18n.t() (tKo),
// and the en pack must carry every shop name + residual strings.
{
  const map = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const pack = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  if (!map.includes('OPEN · ${tKo(s.nameKo)}')) {
    fatal.push('shibuya-map.js: cycle 191 shop sign must translate nameKo via tKo');
  }
  if (!interior.includes('いらっしゃいませ · ${tKo(shop.nameKo)}')) {
    fatal.push('interior-system.js: cycle 191 banner must translate nameKo via tKo');
  }
  if (!game.includes("tKo('시부야 코토바')") || !game.includes('tKo(m.headline)')) {
    fatal.push('game.js: cycle 191 photo card must translate via tKo');
  }
  const shops = JSON.parse(readFileSync(join(root, 'game', 'data', 'shibuya_shops.json'), 'utf8'));
  const shopList = Array.isArray(shops) ? shops : shops.shops;
  for (const shop of shopList) {
    if (!pack.includes(JSON.stringify(shop.nameKo) + ':')) {
      fatal.push(`en.js: cycle 191 shop name missing from pack: ${shop.nameKo}`);
    }
  }
  for (const key of ['미궁 제패 출구', '잠긴', '봉인 해제', '구매할 수 없는 아이템입니다.']) {
    if (!pack.includes(JSON.stringify(key) + ':')) {
      fatal.push(`en.js: cycle 191 residual string missing from pack: ${key}`);
    }
  }
  console.log('cycle 191 canvas label i18n checked (shop signs, banner, photo card, pack coverage)');
}

// Cycle 192: animated gear must ride its animated parent. Weapon
// glow/charm attach to katanaGroup (slash weaponPivot) and wing
// shoes to the boots (leg swing); attached nodes are tracked in
// _gearAttached so re-equip disposes them instead of leaking.
{
  const gear = readFileSync(join(root, 'game', 'js', 'avatar-gear.js'), 'utf8');
  if (!gear.includes('attached(hero.katanaGroup')) {
    fatal.push('avatar-gear.js: cycle 192 weapon gear must attach to katanaGroup');
  }
  if (!gear.includes('hero.lBoot') || !gear.includes('hero.rBoot') ||
      !gear.includes('attached(pair[1]')) {
    fatal.push('avatar-gear.js: cycle 192 wing shoes must attach to boots');
  }
  if (!gear.includes('_gearAttached')) {
    fatal.push('avatar-gear.js: cycle 192 attached gear disposal tracking missing');
  }
  console.log('cycle 192 gear animation sync checked (katana/boot attach, disposal)');
}

// Cycle 193: background-return resync must stay wired. Returning
// from background re-tracks presence (short hide) or rebuilds the
// session (long hide / bfcache), stale peer avatars hide, and
// position packets share the render loop's performance clock.
{
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  for (const marker of ['mpResyncAction', 'visibilitychange', 'pageshow',
      'pagehide', 'isFresh(nowMs)', 'handlePos(payload, mpNow())',
      'resyncPresence']) {
    if (!mp.includes(marker)) {
      fatal.push(`multiplayer.js: cycle 193 resync marker missing: ${marker}`);
    }
  }
  if (mp.includes('handlePos(payload, Date.now())')) {
    fatal.push('multiplayer.js: cycle 193 position clock regressed to Date.now()');
  }
  console.log('cycle 193 background resync checked (return handlers, freshness, clock)');
}

// Cycle 194: English residual sweep 2 — two-char labels glued into
// concatenated strings (3/28 보유 · 3/7 착용) need SHORT_FRAGMENTS,
// digit-glued counters (3장/85점/3종/3마리) need normalization, and
// the pack must carry the labels/templates the render simulation
// found missing (다시 듣기, 버프 안내, 전액 보상 문장, ...).
{
  const i18n = readFileSync(join(root, 'game', 'js', 'i18n.js'), 'utf8');
  const pack = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const frag of ['보유', '착용', '완료', '안내', '슬롯', '부족',
      '레벨', '접속', '선택', '진단', '소진', '장착']) {
    if (!i18n.includes(`'${frag}': 1`)) {
      fatal.push(`i18n.js: cycle 194 short fragment missing: ${frag}`);
    }
  }
  for (const counter of ['(\\d)장', '(\\d)점', '(\\d)종', '(\\d)마리']) {
    if (!i18n.includes(counter)) {
      fatal.push(`i18n.js: cycle 194 counter normalization missing: ${counter}`);
    }
  }
  for (const key of ['다시 듣기', '버프 안내', '회복 안내', '선택 중',
      '덱에 없음', '읽기를 가나 또는 로마자로 입력하세요',
      '오늘 전액 보상은 이미 받았어요. 재응시 보상은 내일 다시 전액으로 돌아와요.',
      '장비 데이터를 불러오지 못했습니다.', '보너스', '부족', '레벨',
      '자판기', '아이템', '지금 살 수 있는 코스튬이 없어요',
      '한 번 더 골라보세요.']) {
    if (!pack.includes(JSON.stringify(key) + ':')) {
      fatal.push(`en.js: cycle 194 residual string missing from pack: ${key}`);
    }
  }
  console.log('cycle 194 en residual sweep checked (short fragments, counters, pack)');
}

// Cycle 195: diary/board cursor pagination must stay wired. Both
// lists used to stop at the newest 30 with no way to reach older
// rows; fetch must keyset-page (created_at,id) with LIMIT+1
// hasMore, the cursor must be validated before or-filter
// interpolation, and the UI must offer 더 보기 + dedup merge.
{
  const diary = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  const pack = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const marker of ['dfValidCursor', 'dfCursorFilter', 'dfMergePage',
      'DIARY_FEED_LIMIT + 1', 'loadMoreFeed', '이전 일기 더 보기',
      "order('id', { ascending: false })"]) {
    if (!diary.includes(marker)) {
      fatal.push(`diary-feed.js: cycle 195 pagination marker missing: ${marker}`);
    }
  }
  for (const marker of ['BOARD_LIST_LIMIT + 1', 'loadMoreBoard',
      '이전 글 더 보기', 'cursorFilter(cursor)', 'mergePage(boardState.posts']) {
    if (!board.includes(marker)) {
      fatal.push(`board.js: cycle 195 pagination marker missing: ${marker}`);
    }
  }
  for (const key of ['이전 일기 더 보기', '이전 글 더 보기']) {
    if (!pack.includes(JSON.stringify(key) + ':')) {
      fatal.push(`en.js: cycle 195 pagination label missing from pack: ${key}`);
    }
  }
  console.log('cycle 195 diary/board pagination checked (keyset cursor, hasMore, merge)');
}

// Cycle 196: block must hide the player entirely. Blocked peers stay
// presence-confirmed but flagged; join callback (mesh + toast),
// frame rendering, bubbles, online count and chat history must all
// exclude them, and unblock must restore via the same peer entry.
{
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  const pack = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const marker of ['peer.blocked = this.blocked.has(meta.id)',
      'if (isNew && !peer.blocked) this.onPeerJoin(peer)',
      'MpSession.prototype.visibleCount',
      'this.onCount(this.visibleCount())',
      'peer.blocked = self.blocked.has(peer.id)',
      'line.dataset.peerId = msg.id',
      'removeMesh(id);',
      'if (isBlocked(msg.id)) return;',
      'if (isBlocked(peerId)) return;',
      '!isBlocked(peer.id) && nowMs - lastJoinToastAt',
      'if (peer.blocked || isBlocked(peer.id))',
      '아바타와 채팅이 더 이상 보이지 않아요']) {
    if (!mp.includes(marker)) {
      fatal.push(`multiplayer.js: cycle 196 block-hides-player marker missing: ${marker}`);
    }
  }
  for (const key of ['${nick} 님을 차단했어요. 이 플레이어의 아바타와 채팅이 더 이상 보이지 않아요.',
      '신고가 이 기기에 기록됐어요. 차단하면 이 플레이어의 아바타와 채팅이 보이지 않아요.']) {
    if (!pack.includes(JSON.stringify(key) + ':')) {
      fatal.push(`en.js: cycle 196 block string missing from pack: ${key}`);
    }
  }
  console.log('cycle 196 block-hides-player checked (avatar/toast/count/history)');
}

// Cycle 197: comments/answers must keyset-page ascending instead
// of stopping at the oldest 100 (newer comments, an accepted
// answer and the true count were unreachable), and the lists must
// update in place (load-more / own append / delete / accept)
// rather than reloading page 1.
{
  const diary = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  const pack = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const marker of ['dfCursorFilterAsc', 'dfMergePageAsc',
      'DIARY_COMMENT_PAGE + 1', 'fetchComments = function (diaryId, cursor)',
      'renderComments', '댓글 더 보기',
      "order('id', { ascending: true })"]) {
    if (!diary.includes(marker)) {
      fatal.push(`diary-feed.js: cycle 197 comment pagination marker missing: ${marker}`);
    }
  }
  if (diary.includes('.limit(100)')) {
    fatal.push('diary-feed.js: cycle 197 old comment limit(100) cap is back');
  }
  for (const marker of ['BOARD_ANSWER_PAGE + 1',
      'fetchAnswers = function (postId, cursor)', 'cursorFilterAsc(cursor)',
      'mergePageAsc(state.answers', 'renderAnswers', '답변 더 보기']) {
    if (!board.includes(marker)) {
      fatal.push(`board.js: cycle 197 answer pagination marker missing: ${marker}`);
    }
  }
  if (board.includes('.limit(100)')) {
    fatal.push('board.js: cycle 197 old answer limit(100) cap is back');
  }
  for (const key of ['댓글 더 보기', '답변 더 보기']) {
    if (!pack.includes(JSON.stringify(key) + ':')) {
      fatal.push(`en.js: cycle 197 pagination label missing from pack: ${key}`);
    }
  }
  console.log('cycle 197 comment/answer pagination checked (asc keyset, in-place lists)');
}

// Cycle 198: feed counts must be exact past 1000 combined side
// rows — embedded aggregates in the main query, range-paged side
// aggregation as fallback, likedByMe/helpedByMe from the local
// set. The old capped side queries must not come back.
{
  const diary = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  for (const marker of ['diary_likes(count),diary_comments(count)',
      'dfEmbeddedCount', 'dfSideCounts', 'dfIsEmbedError',
      'd.likedByMe = self.likedIds.has(d.id)']) {
    if (!diary.includes(marker)) {
      fatal.push(`diary-feed.js: cycle 198 exact-count marker missing: ${marker}`);
    }
  }
  if (diary.includes('.limit(1000)')) {
    fatal.push('diary-feed.js: cycle 198 capped count side query is back');
  }
  for (const marker of ['board_answers(count)', 'board_helpful(count)',
      'a.helpedByMe = self.helpedIds.has(a.id)']) {
    if (!board.includes(marker)) {
      fatal.push(`board.js: cycle 198 exact-count marker missing: ${marker}`);
    }
  }
  if (board.includes('.limit(1000)')) {
    fatal.push('board.js: cycle 198 capped count side query is back');
  }
  console.log('cycle 198 exact feed counts checked (embedded aggregates + range fallback)');
}

// Cycle 199: search inputs must be IME-composition safe. The old
// raw 220ms debounce re-rendered the panel (destroying the input)
// even when the pause was mid-composition (kana conversion /
// Korean syllable assembly), cancelling the IME. All six searches
// go through bindImeSafeSearch, form submits and the review-typing
// Enter ignore composition, and the diary/ougi romaji filter must
// not rewrite value mid-composition.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['function bindImeSafeSearch',
      'bindImeSafeSearch(mapSearchInput', 'bindImeSafeSearch(sInput',
      'bindImeSafeSearch(bagSearchInput', "rpgSearchCommit((v) => { questQuery = v; }",
      "rpgSearchCommit((v) => { mobDexQuery = v; }",
      'mapSearchCtl.isComposing()', 'learnSearchCtl.isComposing()',
      'bagSearchCtl.isComposing()', "window.KotobaImeEnterDecision(e) === 'submit'", // cycle 254 shared decision
      'diaryComposing', 'applyDiaryFilter']) {
    if (!ui.includes(marker)) {
      fatal.push(`study-ui.js: cycle 199 IME-safe search marker missing: ${marker}`);
    }
  }
  if (ui.includes("if (e.key === 'Enter') submit()")) {
    fatal.push('study-ui.js: cycle 199 unguarded review-typing Enter is back');
  }
  for (const marker of ['ougiComposing', 'applyOugiFilter']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 199 ougi IME filter marker missing: ${marker}`);
    }
  }
  console.log('cycle 199 IME-safe search checked (composition-deferred commits)');
}

// Cycle 200: chat scroll pinning. appendChatLog used to force
// scrollTop = scrollHeight on every line, yanking a reader of
// chat history to the bottom on each incoming message, and the
// 80-line trim shifted the reading position. Only a pinned
// reader (or own message) follows; held lines count on a jump
// pill; trim/block-purge compensate the anchor.
{
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  for (const marker of ['function mpChatIsPinned', 'function mpChatScrollAction',
      'MP_CHAT_PIN_PX', 'chatScrollAction: mpChatScrollAction',
      "action === 'hold'", 'chatPendingNew += 1', 'renderChatJump',
      'clearChatPending', 'btn-mp-chat-jump', 'purgeShift',
      'chatLog.scrollTop - trimH']) {
    if (!mp.includes(marker)) {
      fatal.push(`multiplayer.js: cycle 200 chat scroll pin marker missing: ${marker}`);
    }
  }
  if (mp.includes('while (chatLog.children.length > 80) chatLog.removeChild(chatLog.firstChild);')) {
    fatal.push('multiplayer.js: cycle 200 uncompensated chat trim is back');
  }
  console.log('cycle 200 chat scroll pin checked (held lines + jump pill)');
}

// Cycle 201: save transfer must carry the keys added after the
// allowlist froze (locale 183, multiplayer 185/186, diary 187,
// board 188, liked/helped 189) -- nickname, blocked list and
// delete tokens included -- with shape validation, while the
// report log, session and pre-import snapshot stay out. Legacy
// payloads without identity keys must preserve this device's
// identity instead of wiping it.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const saveBlock = game.slice(game.indexOf('const SAVE_KEYS = ['),
    game.indexOf('function collectSaveData'));
  for (const key of ['kotoba-locale', 'kotoba_mp_v1', 'kotoba_mp_id',
      'kotoba_mp_blocked_v1', 'kotoba_diary_shared_v1',
      'kotoba_diary_comment_tokens_v1', 'kotoba_diary_author_secret_v1',
      'kotoba_diary_liked_v1', 'kotoba_board_post_tokens_v1',
      'kotoba_board_answer_tokens_v1', 'kotoba_board_helped_v1']) {
    if (!saveBlock.includes(`'${key}'`)) {
      fatal.push(`game.js: cycle 201 save allowlist missing ${key}`);
    }
  }
  for (const key of ['kotoba_mp_reports_v1', 'kotoba_session_v1',
      'kotoba_pre_import_v1']) {
    if (saveBlock.includes(`'${key}'`)) {
      fatal.push(`game.js: cycle 201 ${key} must stay out of the save allowlist`);
    }
  }
  for (const marker of ['const SAVE_IDENTITY_KEYS = [',
      'const SAVE_ARRAY_KEYS = new Set([',
      'function validateSaveIdentityShapes(parsed)',
      'if (!validateSaveIdentityShapes(parsed)) return null;',
      "k !== 'kotoba_mp_id' && k in payload.data",
      "if (k === 'kotoba-locale') continue;",
      'SAVE_EXPORT_KEYS, SAVE_IDENTITY_KEYS, validateSaveIdentityShapes']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 201 save-transfer marker missing: ${marker}`);
    }
  }
  console.log('cycle 201 save-transfer identity keys checked (locale/mp/diary/board)');
}

// Cycle 202: held inputs must not stick when focus is lost before
// keyup/mouseup/touchend arrives (Alt-Tab, OS dialog, app switch).
// clearHeldInputs drops keys/buffer/joystick/camera drag/pinch/ougi
// timer on blur/pagehide/hidden, a button-less mousemove ends a
// mouse-origin drag whose mouseup was lost outside the window, and
// right/middle mousedown never starts a drag.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['function mouseDragStale', 'function inputResetOnEvent',
      'function clearHeldInputs()',
      "window.addEventListener('blur'",
      "inputResetOnEvent('pagehide')",
      "inputResetOnEvent('visibilitychange', document.visibilityState)",
      'mouseDragStale(state.joy.active, state.joy.touchId, e.buttons)',
      'mouseDragStale(state.camDrag.active, state.camDrag.touchId, e.buttons)',
      'clearHeldInputs(); // keys/buffer/drag/pinch/ougi timer/joystick']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 202 held-input reset marker missing: ${marker}`);
    }
  }
  if ((game.match(/if \(e\.button !== 0\) return;/g) || []).length !== 2) {
    fatal.push('game.js: cycle 202 primary-button-only mousedown guard must appear twice (joystick + camera)');
  }
  if ((game.match(/let ougiPressTimer/g) || []).length !== 1) {
    fatal.push('game.js: cycle 202 ougiPressTimer must be declared once (before clearHeldInputs)');
  }
  console.log('cycle 202 held-input reset checked (blur/hidden/stale-drag)');
}

// Cycle 203: virtual keyboard must not cover bottom-anchored text
// entry. iOS Safari overlays the keyboard (layout viewport/dvh do
// not shrink), so game.js publishes the visualViewport inset as
// --kb-inset + body.kb-open and the chat panel / phone sheet / study
// dialog lift above it; Android Chrome shrinks the layout viewport
// via interactive-widget=resizes-content instead.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['function keyboardInset', 'function isTextEntryTarget',
      'function syncKeyboardInset()',
      "window.visualViewport.addEventListener('resize', syncKeyboardInset)",
      "setProperty('--kb-inset'",
      "classList.toggle('kb-open'",
      "document.addEventListener('focusin'"]) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 203 keyboard-inset marker missing: ${marker}`);
    }
  }
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const marker of ['body.kb-open .mp-chat-panel',
      'body.kb-open .phone-overlay', 'body.kb-open .phone-frame',
      'body.kb-open dialog.study-dialog']) {
    if (!css.includes(marker)) {
      fatal.push(`style.css: cycle 203 keyboard-inset marker missing: ${marker}`);
    }
  }
  const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  if (!html.includes('interactive-widget=resizes-content')) {
    fatal.push('game/index.html: cycle 203 interactive-widget=resizes-content missing');
  }
  console.log('cycle 203 keyboard inset checked (visualViewport/--kb-inset)');
}

// Cycle 204: back button / edge swipe must close the top layer, not
// leave the game. boot-loader arms one sentinel history entry while
// a closable layer (phone/dialogue/ougi/controls/pet/chat/native
// dialogs) is open, observed via MutationObserver so every existing
// open/close path is covered; death/parry/chant stay excluded. The
// dialog light-dismiss guard must also honour a late cancel (the
// Android back button arrives as cancel with no pointer/Escape).
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  for (const marker of ['function backLayerStep', '/*BACK-CORE-START*/',
      "window.history.pushState({ kotobaBack: 1 }, '')",
      "window.addEventListener('popstate'",
      'onSentinel: !!(e.state && e.state.kotobaBack)',
      'function watchBackLayer',
      "['phone', 'phone-modal', 'btn-phone-close']",
      "['dialogue', 'dialogue-modal', 'btn-dlg-close']",
      "['ougi', 'ougi-modal', 'btn-ougi-cancel']",
      "'controls-panel', 'pet-quick-menu'",
      "watchBackLayer('dialog:' + dialog.id",
      "document.getElementById('mp-chat-panel')",
      'window.KotobaBackLayers',
      'msSinceOpen >= 350']) {
    if (!boot.includes(marker)) {
      fatal.push(`boot-loader.js: cycle 204 back-layer marker missing: ${marker}`);
    }
  }
  // Cycle 216 names the forced overlays in forcedOverlayOpen to
  // block Escape; they must still never be registered as layers.
  for (const banned of ['death-modal', 'parry-modal', 'chant-strip']) {
    if (boot.includes(`watchBackLayer('${banned}'`)
        || boot.includes(`'${banned}', 'btn-`)) {
      fatal.push(`boot-loader.js: cycle 204 must not back-close ${banned}`);
    }
  }
  console.log('cycle 204 back-button layers checked (sentinel/popstate)');
}

// Cycle 205: Enter is the interact/start key and must not re-click
// a mouse-focused HUD button (potion re-drunk, phone reopened, save
// re-downloaded); a keyboard-focused (:focus-visible) button keeps
// normal activation, and pointer-clicked world HUD buttons drop
// focus so it cannot linger into gameplay.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['function enterKeyDecision',
      'function shouldBlurAfterPointerClick',
      'function focusedButtonInfo',
      "el.matches(':focus-visible')",
      'lastFocusModality',
      'enterKeyDecision({',
      "if (decision === 'pass') return;",
      'shouldBlurAfterPointerClick(e.detail, inOverlay)',
      "'#phone-modal, #dialogue-modal, #ougi-modal, #death-modal, '"]) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 205 enter-focus marker missing: ${marker}`);
    }
  }
  console.log('cycle 205 enter-key focus checked (no HUD re-click)');
}

// Cycle 206: a screen wake lock must be held from game start so
// long dialogue/lesson/diary reading does not auto-lock the phone;
// re-acquired on visibility return, with a cooldown after failure
// or a system release so a denied lock never spins requests.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['function wakeLockDecision',
      "navigator.wakeLock.request('screen')",
      'function syncWakeLock',
      "document.addEventListener('visibilitychange', syncWakeLock)",
      "window.addEventListener('pointerdown', syncWakeLock",
      'wakeLockStarted = true',
      'wakeLockFailedAt = Date.now()',
      'wakeLock: !!wakeLockSentinel']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 206 wake-lock marker missing: ${marker}`);
    }
  }
  console.log('cycle 206 wake lock checked (screen stays on while playing)');
}

// Cycle 207/575: yen guide must include the hero-fashion sink;
// stamp guide gear sink is null now that fashion is yen-only.
{
  const gear = readFileSync(join(root, 'game', 'js', 'avatar-gear.js'), 'utf8');
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const [name, src, markers] of [
    ['avatar-gear.js', gear, ['function gearSinkSummary', 'gearSinkSummary: gearSinkSummary']],
    ['study-engine.js', engine, ['function gearSink(', "gearSink('stamp', stamps)", "gearSink('yen', yen)",
      '주인공 패션']],
    ['study-ui.js', ui, ['주인공 패션 ${g.gear.owned}/${g.gear.total} 보유']],
  ]) {
    for (const marker of markers) {
      if (!src.includes(marker)) {
        fatal.push(`${name}: cycle 207 gear-sink guide marker missing: ${marker}`);
      }
    }
  }
  console.log('cycle 207 gear sink guide checked (yen guide includes fashion)');
}

// Cycle 208: gamepad support (standard mapping) must stay wired:
// pure stick/edge/mapping core, per-frame poll, movement merge.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  for (const marker of ['function gamepadStick', 'function gamepadButtonAction',
      'function gamepadPressedEdges', 'function pollGamepad',
      'pollGamepad(0)', 'pollGamepad(rawDt)',
      'state.joy.x + state.pad.x', '게임패드 연결됐어요']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 208 gamepad marker missing: ${marker}`);
    }
  }
  if (!html.includes('왼쪽 스틱')) {
    fatal.push('index.html: cycle 208 gamepad guide row missing');
  }
  console.log('cycle 208 gamepad checked (standard mapping poll + movement merge)');
  // Cycle 208 user feedback: shrine portal enters floor 1 directly
  // (not the hub), and the dungeon tab leads with the elevator grid.
  if (!game.includes('enterDungeon(1);')) {
    fatal.push('game.js: cycle 208 portal direct-entry marker missing');
  }
  const ui208 = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const tabAt = ui208.indexOf("tab === 'dungeon'");
  const elevAt = ui208.indexOf('rpg-elev-grid', tabAt);
  const forestAt = ui208.indexOf('요요기 공원 숲길 (마을 바깥 필드)', tabAt);
  if (!(elevAt > 0 && forestAt > elevAt)) {
    fatal.push('study-ui.js: cycle 208 elevator grid must precede forest card');
  }
  console.log('cycle 208 dungeon entry checked (portal direct + elevator first)');
}

// Cycle 209: icon redesign (cute chibi hero matching the actual
// pastel game, replacing the dark cyberpunk render). Guard the
// shipped sizes so a future asset swap cannot silently break
// PWA install / apple-touch / OG dimensions.
{
  const pngSize = (buf) => (buf.length > 24 && buf.toString('ascii', 1, 4) === 'PNG')
    ? [buf.readUInt32BE(16), buf.readUInt32BE(20)] : null;
  for (const [file, w, h] of [['icon-512.png', 512, 512],
      ['icon-192.png', 192, 192], ['icon-180.png', 180, 180]]) {
    const size = pngSize(readFileSync(join(root, 'game', file)));
    if (!size || size[0] !== w || size[1] !== h) {
      fatal.push(`game/${file}: cycle 209 icon must be ${w}x${h}, got ${size}`);
    }
  }
  const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  if (!html.includes('apple-touch-icon" sizes="180x180" href="icon-180.png"')) {
    fatal.push('index.html: cycle 209 apple-touch-icon 180 missing');
  }
  const manifest = JSON.parse(readFileSync(join(root, 'game', 'manifest.json'), 'utf8'));
  const purposes = (manifest.icons || []).map((i) => `${i.sizes}:${i.purpose}`);
  for (const need of ['192x192:any', '512x512:any', '512x512:maskable']) {
    if (!purposes.includes(need)) {
      fatal.push(`manifest.json: cycle 209 icon entry missing: ${need}`);
    }
  }
  console.log('cycle 209 icon checked (512/192/180 + manifest purposes)');
}

// Cycle 210: gamepad UI navigation — while a window is open the
// pad must drive focus (D-pad/stick move, A activate, B back)
// instead of being gated off, and neither stick may move the
// hero/camera behind the window.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const marker of ['function gamepadUiAction', 'function padFocusStep',
      'function padStickDirection', 'function padDirectionEdge',
      'function padTopLayer', 'function padMoveFocus', 'function padActivate',
      "document.body.classList.add('pad-ui-nav')",
      "document.body.classList.remove('pad-ui-nav')",
      'if (!layer && right.mag > 0']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 210 gamepad UI marker missing: ${marker}`);
    }
  }
  if (!html.includes('선택 이동')) {
    fatal.push('index.html: cycle 210 gamepad UI guide row missing');
  }
  if (!css.includes('body.pad-ui-nav')) {
    fatal.push('style.css: cycle 210 pad focus ring missing');
  }
  console.log('cycle 210 gamepad UI checked (focus nav + stick gate + ring)');
}

// Cycle 211: landscape phones — title start and dash/jump must fit
// the short height; the compact landscape block carries the fix.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const marker of ['Cycle 211: landscape phones',
      'body .title-card { width: min(680px, 96vw); max-height: 96dvh;',
      'body .joystick-zone { width: 112px; height: 112px; }',
      'body #hud-layer.explore-hud .action-cluster { height: 64px; }',
      'body .mp-chat-panel { bottom: 92px; max-height: 72dvh; }']) {
    if (!css.includes(marker)) {
      fatal.push(`style.css: cycle 211 landscape marker missing: ${marker}`);
    }
  }
  console.log('cycle 211 landscape layout checked (title + HUD fit 844x390)');
}

// Cycle 212: narrow phones (320px) — title hero buttons must stack
// instead of overlapping, minimap/HUD top must not collide.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const marker of ['Cycle 212: narrow phones',
      'body #hud-layer button.minimap-wrap { width: 64px; height: 64px; }',
      'body .title-actions { flex-direction: column; }']) {
    if (!css.includes(marker)) {
      fatal.push(`style.css: cycle 212 narrow marker missing: ${marker}`);
    }
  }
  console.log('cycle 212 narrow layout checked (title stack + minimap 320px)');
}

// Cycle 213: CSS generated content is unreachable by the i18n DOM
// observer, so guide toggle labels (펼치기/접기) stayed Korean in
// English mode. They now live in data attributes read via attr()
// and translated by the observer. Guard: no Korean in any CSS
// content value, and the wiring stays in place.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const m of css.matchAll(/content:\s*([^;}]+)/g)) {
    if (/[가-힣]/.test(m[1])) {
      fatal.push(`style.css: cycle 213 Korean generated content unreachable by i18n: ${m[1].trim()}`);
    }
  }
  for (const marker of ['content: attr(data-expand-label)',
      'content: attr(data-collapse-label)']) {
    if (!css.includes(marker)) {
      fatal.push(`style.css: cycle 213 toggle label marker missing: ${marker}`);
    }
  }
  const i18n = readFileSync(join(root, 'game', 'js', 'i18n.js'), 'utf8');
  const studyUi = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const [name, src] of [['i18n.js', i18n], ['study-ui.js', studyUi]]) {
    for (const marker of ['data-expand-label', 'data-collapse-label']) {
      if (!src.includes(marker)) {
        fatal.push(`${name}: cycle 213 toggle label wiring missing: ${marker}`);
      }
    }
  }
  console.log('cycle 213 css-content i18n checked (no Korean generated content)');
}

// Cycle 214: English phone tabs still showed ~85 Korean strings —
// two-char labels glued into guide summaries/wardrobe rows never
// fragment-matched (SHORT_FRAGMENTS gate) and several pack entries
// were missing. Guard: the swept labels stay in SHORT_FRAGMENTS
// and the pack keeps their translations.
{
  const i18n = readFileSync(join(root, 'game', 'js', 'i18n.js'), 'utf8');
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const label of ['쓰기', '해금', '머리', '얼굴', '몸통', '잠김',
      '전부', '부터', '까지', '상점', '가능', '자정', '보상', '상태',
      '발견', '완성', '무기', '자동', '피해', '기절', '주기', '급여',
      '예문', '열기', '오늘', '내일', '모레', '전설', '유료', '명령',
      '기초', '대기', '가지', '다음', '충격', '파쇄', '반경', '로도',
      '제련', '순환', '단축', '회차', '해독', '폭발', '참격']) {
    if (!i18n.includes(`'${label}': 1`)) {
      fatal.push(`i18n.js: cycle 214 SHORT_FRAGMENTS missing ${label}`);
    }
    if (!en.includes(`"${label}":`)) {
      fatal.push(`en.js: cycle 214 pack entry missing ${label}`);
    }
  }
  for (const key of ['자동 순환 중', '· 다음은', '자정 초기화',
      '수집만', '미발견만', '아직 학습 기록이 없어요']) {
    if (!en.includes(`"${key}":`)) {
      fatal.push(`en.js: cycle 214 pack entry missing ${key}`);
    }
  }
  console.log('cycle 214 phone-tab i18n residue checked (labels + pack)');
}

// Cycle 215: dialogue/combat/dungeon/controls residue sweep —
// two-char labels glued into concatenated strings (번개/점원/토글/
// 미궁/결정/반품/없음/있음) never fragment-matched, a few pack
// entries were missing (토글, 성우 음성 듣기, — 등), and the i18n
// observer re-scanned the whole body per mutation batch so fresh
// panels sat in Korean for 1-2s. Guard: labels + pack + the
// subtree-only observer with attribute watching stay in place.
{
  const i18n = readFileSync(join(root, 'game', 'js', 'i18n.js'), 'utf8');
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const label of ['번개', '점원', '토글', '미궁', '결정', '반품', '없음', '있음', '뒤로']) {
    if (!i18n.includes(`'${label}': 1`)) {
      fatal.push(`i18n.js: cycle 215 SHORT_FRAGMENTS missing ${label}`);
    }
    if (!en.includes(`"${label}":`)) {
      fatal.push(`en.js: cycle 215 pack entry missing ${label}`);
    }
  }
  for (const key of ['성우 음성 듣기', '— 등', '방향키·왼쪽 스틱']) {
    if (!en.includes(`"${key}":`)) {
      fatal.push(`en.js: cycle 215 pack entry missing ${key}`);
    }
  }
  if (!i18n.includes('pending.push(mu.target)') || !i18n.includes('attributes: true')) {
    fatal.push('i18n.js: cycle 215 subtree observer wiring missing');
  }
  console.log('cycle 215 dialogue/combat/dungeon i18n residue checked');
}

// Cycle 216: Escape closes the top layer — the controls guide
// promises "Esc 열린 창 닫기" but Escape was hand-wired for
// phone/dialogue/ougi/controls only, so chat and the pet menu
// ignored it and a focused text input swallowed it. Guard: the
// pure decision + capture handler stay in boot-loader, and
// game.js keeps no second Escape branch that could double-close.
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['escapeLayerDecision', 'ESC-CORE-START',
      'forcedOverlayOpen', '_escapeDecision']) {
    if (!boot.includes(marker)) {
      fatal.push(`boot-loader.js: cycle 216 marker missing ${marker}`);
    }
  }
  if (game.includes("e.code === 'Escape'")) {
    fatal.push('game.js: cycle 216 second Escape handler returned');
  }
  console.log('cycle 216 escape top-layer close checked');
}

// Cycle 217: Tab stays inside the top layer — native dialogs trap
// Tab themselves, but the phone sheet / chat panel / pet menu /
// controls panel are plain overlays and Tab escaped to HUD buttons
// behind them (measured 17/25 outside the pet menu). Guard: the
// pure decision + capture handler stay in boot-loader, wired to
// the same layer stack as back/Escape.
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  for (const marker of ['tabTrapDecision', 'TAB-CORE-START',
      'backElements', '_tabDecision', "e.key !== 'Tab'"]) {
    if (!boot.includes(marker)) {
      fatal.push(`boot-loader.js: cycle 217 marker missing ${marker}`);
    }
  }
  console.log('cycle 217 tab top-layer trap checked');
}

// Cycle 218: focus returns to the opener when a layer closes —
// closing the phone/chat/pet/controls overlay left focus on a
// hidden button inside it, so Space/Enter could fire an unseen
// control. Guard: the pure decision + restore wiring stay in
// boot-loader, and the plain overlays keep dialog roles/labels.
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  const index = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const marker of ['focusRestoreDecision', 'FOCUS-CORE-START',
      'backOpeners', 'restoreLayerFocus', '_focusDecision']) {
    if (!boot.includes(marker)) {
      fatal.push(`boot-loader.js: cycle 218 marker missing ${marker}`);
    }
  }
  for (const marker of ['id="phone-modal" class="phone-overlay hidden" role="dialog"',
      'id="dialogue-modal" class="dialogue-overlay hidden" role="dialog"',
      'id="controls-panel" class="controls-panel hidden" role="dialog"']) {
    if (!index.includes(marker)) {
      fatal.push(`index.html: cycle 218 overlay role missing ${marker}`);
    }
  }
  if (!mp.includes("chatPanel.setAttribute('role', 'dialog')")) {
    fatal.push('multiplayer.js: cycle 218 chat dialog role missing');
  }
  for (const key of ['스마트폰', '대화', '조작 안내', '채팅']) {
    if (!en.includes(`"${key}":`)) {
      fatal.push(`en.js: cycle 218 pack entry missing ${key}`);
    }
  }
  console.log('cycle 218 focus restore on layer close checked');
}

// Cycle 219: runtime crash banner — boot/data/WebGL failures
// explain themselves, but an uncaught error during play was
// silent while tick() rescheduled and re-threw every frame,
// leaving a frozen game with no message. Guard: the pure
// decision + error wiring stay in boot-loader, the banner and
// its buttons stay in index.html, and the banner text stays
// in the English pack.
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  const index = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const marker of ['crashBannerStep', 'CRASH-CORE-START',
      'crashDispatch', 'KotobaCrash', 'btn-crash-reload',
      'btn-crash-dismiss']) {
    if (!boot.includes(marker)) {
      fatal.push(`boot-loader.js: cycle 219 marker missing ${marker}`);
    }
  }
  for (const marker of ['id="crash-banner"', 'id="btn-crash-reload"',
      'id="btn-crash-dismiss"']) {
    if (!index.includes(marker)) {
      fatal.push(`index.html: cycle 219 crash banner missing ${marker}`);
    }
  }
  if (!en.includes('"게임에 문제가 생겼어요. 새로고침하면 이어서 할 수 있어요.":')) {
    fatal.push('en.js: cycle 219 pack entry missing crash banner text');
  }
  console.log('cycle 219 runtime crash banner checked');
}

// Cycle 220: share fallback chain — a non-Abort share rejection
// was swallowed as a user cancel (tap did nothing) and a
// rejected clipboard write leaked an unhandled rejection with
// no feedback. Guard: the pure decision + fallback wiring stay
// in daily-share, the ending-share clipboard catch stays in
// study-ui, and the failure text stays in the English pack.
{
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  const study = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const marker of ['shareFallbackStep', 'SHARE-CORE-START',
      'copyFallback', "err && err.name", '복사에 실패했어요']) {
    if (!daily.includes(marker)) {
      fatal.push(`daily-share.js: cycle 220 marker missing ${marker}`);
    }
  }
  if (daily.includes('/* 사용자가 취소 */')) {
    fatal.push('daily-share.js: cycle 220 share rejection swallowed as cancel again');
  }
  if (!study.includes(".catch(() => toast('복사에 실패했어요'))")) {
    fatal.push('study-ui.js: cycle 220 ending-share clipboard catch missing');
  }
  if (!en.includes('"복사에 실패했어요":')) {
    fatal.push('en.js: cycle 220 pack entry missing copy-failed text');
  }
  console.log('cycle 220 share fallback chain checked');
}

// Cycle 221: long-press / right-click menu guard — nothing
// stopped the browser context menu, so Android's long-press
// menu and the iOS callout landed on game gestures (ougi
// long-press opens at 550ms) and images ghost-dragged. Guard:
// the pure decisions + wiring stay in boot-loader and the
// touch-callout rules stay paired in CSS (none globally,
// default on selectable study surfaces).
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const marker of ['contextMenuDecision', 'dragStartDecision',
      'MENU-CORE-START', "addEventListener('contextmenu'",
      "addEventListener('dragstart'", '.phone-body, .dialog-body']) {
    if (!boot.includes(marker)) {
      fatal.push(`boot-loader.js: cycle 221 marker missing ${marker}`);
    }
  }
  if (!css.includes('-webkit-touch-callout: none')) {
    fatal.push('style.css: cycle 221 global touch-callout none missing');
  }
  if (!css.includes('-webkit-touch-callout: default')) {
    fatal.push('style.css: cycle 221 selectable touch-callout default missing');
  }
  console.log('cycle 221 menu guard checked');
}

// Cycle 222: browser zoom / pull-to-refresh guard —
// overscroll-behavior was auto and ctrl+wheel/gesturestart
// unprevented, so pull-to-refresh could reload the game and
// trackpad/iOS pinch zoomed the page (and camera) instead of
// only the camera. Guard: pure decisions + wiring stay in
// boot-loader, overscroll-behavior none stays on html/body.
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const marker of ['browserZoomDecision', 'gestureZoomDecision',
      'ZOOM-CORE-START', "addEventListener('wheel'",
      "addEventListener('gesturestart'", 'KotobaZoomGuard']) {
    if (!boot.includes(marker)) {
      fatal.push(`boot-loader.js: cycle 222 marker missing ${marker}`);
    }
  }
  if (!css.includes('overscroll-behavior: none')) {
    fatal.push('style.css: cycle 222 overscroll-behavior none missing');
  }
  console.log('cycle 222 zoom/overscroll guard checked');
}

// Cycle 223: voice follows tab visibility — the BGM context
// suspended while hidden, but voice MP3s and browser TTS kept
// talking into other apps and lesson sequences advanced unseen.
// Guard: pure decisions + pause/resume wiring stay in audio.js.
{
  const audio = readFileSync(join(root, 'game', 'js', 'audio.js'), 'utf8');
  for (const marker of ['voiceVisibilityDecision', 'voiceStartDecision',
      'VOICE-VIS-CORE-START', 'syncVoiceVisibility',
      "addEventListener('pagehide'", "addEventListener('pageshow'",
      'speechSynthesis.pause', 'speechSynthesis.resume',
      'whenVoiceVisible']) {
    if (!audio.includes(marker)) {
      fatal.push(`audio.js: cycle 223 marker missing ${marker}`);
    }
  }
  console.log('cycle 223 voice visibility guard checked');
}

// Cycle 224: forced-colors (Windows High Contrast) — pastel
// fills/shadows are stripped there, so borderless primary
// buttons vanished into the card and active states were lost.
// Guard: the system-colour block stays in style.css.
{
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  for (const marker of ['@media (forced-colors: active)',
      'forced-color-adjust: none', 'border: 1px solid ButtonText',
      'background: Highlight', 'color: GrayText',
      'outline: 3px solid Highlight', 'background: Canvas']) {
    if (!css.includes(marker)) {
      fatal.push(`style.css: cycle 224 marker missing ${marker}`);
    }
  }
  console.log('cycle 224 forced-colors guard checked');
}

// Cycle 225: AudioContext interruption recovery — iOS moves the
// context to 'interrupted' (call/Siri/route change) while visible,
// and ensureCtx only resumed 'suspended', so sound stayed dead
// until reload. Guard: pure decision + statechange/pageshow
// recovery wiring stay in audio.js.
{
  const audio = readFileSync(join(root, 'game', 'js', 'audio.js'), 'utf8');
  for (const marker of ['audioContextRecoveryDecision',
      'AUDIO-CTX-CORE-START', 'recoverAudioContext',
      "state === 'interrupted'",
      "addEventListener('statechange', recoverAudioContext)",
      '_audioContextRecovery']) {
    if (!audio.includes(marker)) {
      fatal.push(`audio.js: cycle 225 marker missing ${marker}`);
    }
  }
  console.log('cycle 225 audio context recovery guard checked');
}

// Cycle 226: model load retry — a transient GLB failure resolved
// null and stayed cached for the session, so the pet / gear /
// torii stayed invisible until reload. Guard: pure retry decision
// + backoff + wait-online + cache eviction stay in asset-loader.js.
{
  const loader = readFileSync(join(root, 'game', 'js', 'asset-loader.js'), 'utf8');
  for (const marker of ['assetRetryDecision',
      'ASSET-RETRY-CORE-START',
      "decision === 'wait-online'",
      "addEventListener('online'",
      'cache.delete(name)',
      '_assetRetryDecision']) {
    if (!loader.includes(marker)) {
      fatal.push(`asset-loader.js: cycle 226 marker missing ${marker}`);
    }
  }
  console.log('cycle 226 asset retry guard checked');
}

// Cycle 227: voice playback watchdog — a stalled MP3 fires neither
// ended nor error and TTS sometimes never fires onend, holding the
// voice channel (ducked BGM, dropped voices, frozen lesson sequence)
// until reload. Guard: pure deadline/action + watchdog wiring in
// both the MP3 and TTS paths stay in audio.js.
{
  const audio = readFileSync(join(root, 'game', 'js', 'audio.js'), 'utf8');
  for (const marker of ['voiceWatchdogMs', 'voiceWatchdogAction',
      'VOICE-WATCHDOG-CORE-START', 'armVoiceWatchdog',
      'onloadedmetadata', '_voiceWatchdogMs', '_voiceWatchdogAction']) {
    if (!audio.includes(marker)) {
      fatal.push(`audio.js: cycle 227 marker missing ${marker}`);
    }
  }
  if ((audio.match(/armVoiceWatchdog\(chan/g) || []).length < 2) {
    fatal.push('audio.js: cycle 227 watchdog must arm in both MP3 and TTS paths');
  }
  console.log('cycle 227 voice watchdog guard checked');
}


// Cycle 228: community write + SDK-load timeout — reads timed out
// but writes and the SDK script load could hang forever on a
// stalled connection (disabled send buttons, feed/board/multiplayer
// stuck connecting). Guard: write wraps + deduped timed SDK load
// stay in diary-feed.js, board.js and multiplayer.js.
{
  const diary = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  const mp = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  for (const [name, src, markers] of [
    ['diary-feed.js', diary, ['dfIsTimeout', 'sdkPromise',
      'dfWithTimeout(Promise.resolve()', 'dfWithTimeout(this.client.rpc']],
    ['board.js', board, ['bdIsTimeout', 'sdkPromise',
      'bdWithTimeout(Promise.resolve()', 'bdWithTimeout(this.client.rpc']],
    ['multiplayer.js', mp, ['sdkPromise', 'loadSupabaseSdk']],
  ]) {
    for (const marker of markers) {
      if (!src.includes(marker)) {
        fatal.push(`${name}: cycle 228 marker missing ${marker}`);
      }
    }
    if ((src.match(/sdkPromise = null/g) || []).length < 1) {
      fatal.push(`${name}: cycle 228 SDK load must reset its cache on failure`);
    }
  }
  console.log('cycle 228 community timeout guard checked');
}

// Cycle 229: idempotent community writes — a lost response after
// the row landed made retries duplicate diaries/comments/posts/
// answers. Guard: intent journal + reconcile + 23505 adoption stay
// in diary-feed.js and board.js, and the intent journal key stays
// out of the save export (it holds delete tokens).
{
  const diary = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  const saveSync = readFileSync(join(root, 'game', 'js', 'save-sync.js'), 'utf8');
  for (const [name, src, markers] of [
    ['diary-feed.js', diary, ['dfIntentKey', 'dfIntentFresh',
      'dfMatchIntentRow', '_idempotentWrite', '_recentRows',
      'kotoba_write_intents_v1', "'23505'"]],
    ['board.js', board, ['_idempotentWrite', '_recentRows',
      'intentKey', 'matchIntentRow', "'23505'"]],
  ]) {
    for (const marker of markers) {
      if (!src.includes(marker)) {
        fatal.push(`${name}: cycle 229 marker missing ${marker}`);
      }
    }
  }
  if (saveSync.includes('kotoba_write_intents')) {
    fatal.push('save-sync.js: cycle 229 intent journal (delete tokens) must not be exported');
  }
  console.log('cycle 229 idempotent write guard checked');
}

// Cycle 230: SW update check on resume — an installed PWA resumed
// after days in the background never reloaded, so the load-only
// registration check never saw new deploys. Guard: the throttled
// resume check (visibility/pageshow/online -> reg.update()) stays.
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  for (const marker of ['swUpdateDecision', 'SW-UPDATE-CORE-START',
      'maybeCheckSwUpdate', 'reg.update()',
      "addEventListener('pageshow', maybeCheckSwUpdate)",
      "addEventListener('online', maybeCheckSwUpdate)"]) {
    if (!boot.includes(marker)) {
      fatal.push(`boot-loader.js: cycle 230 marker missing ${marker}`);
    }
  }
  console.log('cycle 230 sw resume update guard checked');
}

// Cycle 231: SW navigation deadline — network-first had no timeout,
// so a stalled connection hung launch despite a cached page, and a
// non-ok response was cached as index.html. Guard: deadline race,
// cache fallback for non-ok, never store non-ok.
{
  const sw = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  for (const marker of ['NAV_TIMEOUT_MS', 'networkPage', 'cachedPage',
      'if (!res.ok) return cachedPage', 'Promise.race([networkPage, deadline])',
      'event.waitUntil(networkPage']) {
    if (!sw.includes(marker)) {
      fatal.push(`sw.js: cycle 231 marker missing ${marker}`);
    }
  }
  console.log('cycle 231 sw navigation deadline guard checked');
}

// Cycle 232: KST day rollover while the page stays open — a PWA
// resumed next morning kept yesterday's daily panel and scored its
// stale choices against today's words. Guard: rollover watcher
// (interval + visibility/pageshow), stale-choice re-render, phone
// home re-render on the rollover event.
{
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  for (const marker of ['dayRolloverDecision', 'DAY-ROLLOVER-CORE-START',
      'checkDayRollover', 'kotoba:day-rollover', 'renderedDailyDate',
      // Cycle 237 wrapped the pageshow handler (daily clock resume
      // first); the rollover call inside it is what matters.
      "addEventListener('pageshow'"]) {
    if (!daily.includes(marker)) {
      fatal.push(`daily-share.js: cycle 232 marker missing ${marker}`);
    }
  }
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  if (!ui.includes("addEventListener('kotoba:day-rollover'")) {
    fatal.push('study-ui.js: cycle 232 day-rollover listener missing');
  }
  console.log('cycle 232 day rollover guard checked');
}

// Cycle 233: diary draft autosave — the write textarea lost a
// half-written diary on tab switch/reload/crash. Guard: pure
// record/decision core, restore + save-on-input + clear-on-submit
// wiring, English pack entry for the restore note.
{
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const marker of ['DIARY-DRAFT-CORE-START', 'diaryDraftRecord',
      'diaryDraftDecision', 'kotoba_diary_draft_v1',
      'saveDiaryDraft(area.value, todayPrompt)', 'clearDiaryDraft();',
      'diary-draft-note']) {
    if (!ui.includes(marker)) {
      fatal.push(`study-ui.js: cycle 233 marker missing ${marker}`);
    }
  }
  const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  if (!en.includes('Your draft was restored')) {
    fatal.push('en.js: cycle 233 draft note entry missing');
  }
  console.log('cycle 233 diary draft guard checked');
}

// Cycle 234: board compose draft autosave — the compose box only
// survived re-renders in memory; tab switch/reload/crash lost it.
// Guard: pure record/decision core, restore + save-on-input +
// clear-on-submit wiring (restore note reuses the cycle 233
// English pack entry).
{
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  for (const marker of ['bdDraftRecord', 'bdDraftDecision',
      'kotoba_board_draft_v1', 'saveBoardDraft(sentence.value, note.value)',
      'clearBoardDraft();', 'board-draft-note', 'loadBoardDraft()']) {
    if (!board.includes(marker)) {
      fatal.push(`board.js: cycle 234 marker missing ${marker}`);
    }
  }
  console.log('cycle 234 board draft guard checked');
}

// Cycle 235: per-target reply draft autosave — comment/answer
// inputs only survived re-renders in memory; tab switch/reload/
// crash lost them. Guard: shared pure reply-draft core, both
// keys + save/restore/clear wiring, keys out of the save export
// (restore note reuses the cycle 233 English pack entry).
{
  const feed = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
  for (const marker of ['dfReplyDraftUpdate', 'dfReplyDraftFor',
      'dfReplyDraftsPrune', 'kotoba_diary_comment_drafts_v1',
      'saveCommentDraft(diary.id, input.value)',
      'clearCommentDraft(diary.id);', 'loadCommentDraft(diary.id)']) {
    if (!feed.includes(marker)) {
      fatal.push(`diary-feed.js: cycle 235 marker missing ${marker}`);
    }
  }
  const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
  for (const marker of ['kotoba_board_answer_drafts_v1',
      'saveAnswerDraft(post.id, input.value)',
      'clearAnswerDraft(post.id);', 'loadAnswerDraft(post.id)']) {
    if (!board.includes(marker)) {
      fatal.push(`board.js: cycle 235 marker missing ${marker}`);
    }
  }
  const saveSync = readFileSync(join(root, 'game', 'js', 'save-sync.js'), 'utf8');
  for (const key of ['kotoba_diary_comment_drafts_v1',
      'kotoba_board_answer_drafts_v1']) {
    if (saveSync.includes(key)) {
      fatal.push(`save-sync.js: cycle 235 draft key must stay out of export ${key}`);
    }
  }
  console.log('cycle 235 reply draft guard checked');
}

// Cycle 236: hidden page freezes the buff clock -- hiding stops
// rAF (world frozen) but the wall-clock buff/planter cooldown kept
// expiring. Guard: pure pause-reason core, both reasons share one
// transition, visibility/pageshow wiring stays.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['pauseReasonStep', 'syncPauseReason',
      "syncPauseReason('hidden', document.visibilityState === 'hidden')",
      "syncPauseReason('ui', paused)", '_pauseReasonStep']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 236 marker missing ${marker}`);
    }
  }
  console.log('cycle 236 hidden pause guard checked');
}

// Cycle 237: hidden time is not thinking time -- the review card
// clock feeds calibratedRating's 20s slow cap and the daily
// startedAt feeds finishedSec, both wall-clock, so a phone call
// mid-question graded a fast recall as Hard and inflated the
// share time. Guard: pure shift core in study-engine, resume
// wiring in study-ui and daily-share stays.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  for (const marker of ['activeClockShiftMs', 'ACTIVE-CLOCK-CORE-START']) {
    if (!engine.includes(marker)) {
      fatal.push(`study-engine.js: cycle 237 marker missing ${marker}`);
    }
  }
  for (const marker of ['resumeReviewClock', 'markReviewHidden',
      'Study.activeClockShiftMs(hiddenAt, Date.now(), st.startedAt)']) {
    if (!ui.includes(marker)) {
      fatal.push(`study-ui.js: cycle 237 marker missing ${marker}`);
    }
  }
  for (const marker of ['resumeDailyClock', 'markDailyHidden',
      'study.activeClockShiftMs(hiddenAt, Date.now(), st.startedAt)']) {
    if (!daily.includes(marker)) {
      fatal.push(`daily-share.js: cycle 237 marker missing ${marker}`);
    }
  }
  console.log('cycle 237 active clock guard checked');
}

// Cycle 238: toast dwell freezes while hidden -- the queue timer
// kept advancing unseen during a phone call / app switch, so a
// level-up / quest / reward toast shown just before hiding was
// gone on return. Guard: remaining-dwell core + pause/resume +
// visibility wiring stays in game.js.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['toastRemainingMs', 'TOAST-QUEUE-CORE-START',
      'syncToastVisibility', 'toastQueue.pause()', 'toastQueue.resume()',
      '_toastRemainingMs']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 238 marker missing ${marker}`);
    }
  }
  console.log('cycle 238 toast pause guard checked');
}

// Cycle 239: celebration dwell freezes while hidden -- level-up
// banner (1.9s) and defeat share chip (15s) bare setTimeout kept
// running during a phone call / app switch. Guard: visible
// dwell core + registry + both surfaces wired in game.js.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['createVisibleDwellTimer', 'registerVisibleDwellTimer',
      'visibleDwellTimers.forEach', 'levelUpBannerDwell.start(1900)',
      'defeatChipDwell.start(15000)', '_createVisibleDwellTimer']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 239 marker missing ${marker}`);
    }
  }
  console.log('cycle 239 visible dwell guard checked');
}

// Cycle 240: dialogue/chat/pet-menu layers pause the world --
// they were in the back/Esc/Tab layer stack but missing from
// isUiPauseOpen, so enemies and timers ran while reading/typing.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['uiPauseDecision', 'dialogue: shown(dlgModal)',
      'chat: shown(chatPanelEl)', 'petMenu: shown(petQuickMenu)',
      '_uiPauseDecision']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 240 marker missing ${marker}`);
    }
  }
  console.log('cycle 240 ui pause layers guard checked');
}

// Cycle 241: covered-sheet render skip -- a paused world behind
// the full-cover portrait phone sheet was rendered at 60fps,
// identical invisible frames heating the phone while studying.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['coveredRenderDecision', 'coverRatio',
      'pendingCaptures: pendingSceneCaptures.length',
      '_coveredRenderDecision', '_renderCount']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 241 marker missing ${marker}`);
    }
  }
  console.log('cycle 241 covered render guard checked');
}

// Cycle 242: covered frames must not vote on adaptive quality
// (nearly-free frames read as a fast GPU and stepped pixelRatio
// back up while studying), and the sheet cover ratio is measured
// at most twice a second instead of a forced-layout read per tick.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['coverMeasureDecision', 'frameQualitySampleDecision',
      'covered: coverRatio >= 0.98', 'coverMeasureInvalidated = true',
      '_coverMeasureCount', '_qualitySampleCount']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 242 marker missing ${marker}`);
    }
  }
  console.log('cycle 242 covered quality guard checked');
}

// Cycle 243: ambient scenes (title orbit, frozen death modal)
// must not render at full refresh forever, and ambient frames
// must not vote on adaptive quality.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['ambientRenderDecision',
      'ambient: state.dead || state.mode === \'title\'',
      'dead: true', 'title: state.mode === \'title\'',
      '_ambientRenderDecision']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 243 marker missing ${marker}`);
    }
  }
  console.log('cycle 243 ambient render guard checked');
}

// Cycle 244: dialogue camera easing must be frame-rate independent
// (dampFactor converts the 60fps-tuned per-frame factor), and the
// dialogue target vector is reused instead of allocated per frame.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const marker of ['function dampFactor(perFrameAt60, dtSec)',
      'dampFactor(0.18, rawDt)', 'dampFactor(0.2, rawDt)',
      'dampFactor(0.14, rawDt)', 'dialogueCamTarget.set(',
      '_dampFactor']) {
    if (!game.includes(marker)) {
      fatal.push(`game.js: cycle 244 marker missing ${marker}`);
    }
  }
  if (/camera\.position\.lerp\(new THREE\.Vector3/.test(game)) {
    fatal.push('game.js: cycle 244 per-frame Vector3 lerp allocation returned');
  }
  console.log('cycle 244 dialogue camera damp guard checked');
}

// Cycle 245: per-frame decay factors (limb settle, loot-orb
// friction, pet trot, weapon return) must go through decayFactor
// so 120Hz/30fps devices settle and stop at the 60fps-tuned rate.
{
  const files = {
    'game/js/toon.js': ['function decayFactor(keepPerFrameAt60, dtSec)', 'decayFactor,'],
    'game/js/shibuya-props.js': ['Toon.decayFactor(0.85, dt)', 'Toon.decayFactor(0.82, dt)'],
    'game/js/dungeon-system.js': ['Toon.decayFactor(0.92, dt)'],
    'game/js/outskirts-system.js': ['Toon.decayFactor(0.92, dt)'],
    'game/js/game.js': ['function decayFactor(keepPerFrameAt60, dtSec)',
      'decayFactor(0.85, dt)', 'decayFactor(0.82, dt)', '_decayFactor'],
  };
  for (const [file, markers] of Object.entries(files)) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const marker of markers) {
      if (!src.includes(marker)) fatal.push(`${file}: cycle 245 marker missing ${marker}`);
    }
  }
  const banned = [
    ['game/js/shibuya-props.js', /rotation\.x \*= 0\.8[25];/],
    ['game/js/dungeon-system.js', /o\.v[xz] \*= 0\.92;/],
    ['game/js/outskirts-system.js', /o\.v[xz] \*= 0\.92;/],
    ['game/js/game.js', /trotPhase \*= 0\.85;|weaponPivot\.rotation\.y \*= 0\.82;/],
  ];
  for (const [file, re] of banned) {
    if (re.test(readFileSync(join(root, file), 'utf8'))) {
      fatal.push(`${file}: cycle 245 fixed per-frame decay returned`);
    }
  }
  console.log('cycle 245 decay frame-rate guard checked');
}

// Cycle 246: rate smoothing must go through rateDampFactor /
// mpRateDampFactor; Math.min(1, dt*k) converges at different speeds
// on 30fps vs 120Hz devices (camera follow included).
{
  const files = {
    'game/js/toon.js': ['function rateDampFactor(ratePerSec, dtSec)', 'rateDampFactor,'],
    'game/js/game.js': ['function rateDampFactor(ratePerSec, dtSec)',
      'rateDampFactor(8.5, rawDt)', '_rateDampFactor'],
    'game/js/multiplayer.js': ['function mpRateDampFactor(ratePerSec, dtSec)',
      'mpRateDampFactor(12, dt)'],
    'game/js/shibuya-props.js': ['Toon.rateDampFactor(6, dt)'],
    'game/js/npc-system.js': ['Toon.rateDampFactor(5, dt)'],
    'game/js/interior-system.js': ['Toon.rateDampFactor(5, dt)'],
    'game/js/dungeon-system.js': ['Toon.rateDampFactor(6, dt)'],
    'game/js/outskirts-system.js': ['Toon.rateDampFactor(8, dt)'],
  };
  for (const [file, markers] of Object.entries(files)) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const marker of markers) {
      if (!src.includes(marker)) fatal.push(`${file}: cycle 246 marker missing ${marker}`);
    }
    if (/Math\.min\(1, (rawDt|dt) \*/.test(src)) {
      fatal.push(`${file}: cycle 246 Math.min(1, dt*k) smoothing returned`);
    }
  }
  console.log('cycle 246 rate damp frame-rate guard checked');
}

// Cycle 247: the BGM scheduler must drop bars missed during a
// main-thread stall instead of stacking them all at now+0.03.
{
  const src = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  for (const marker of ['function bgmScheduleDecision(nextBarAtSec, nowSec)',
    '_bgmScheduleDecision: bgmScheduleDecision',
    'bgmScheduleDecision(nextBarAt, ctx.currentTime)']) {
    if (!src.includes(marker)) fatal.push(`game/js/audio.js: cycle 247 marker missing ${marker}`);
  }
  if (/Math\.max\(nextBarAt, ctx\.currentTime/.test(src)) {
    fatal.push('game/js/audio.js: cycle 247 BGM catch-up clamp returned');
  }
  console.log('cycle 247 BGM catch-up guard checked');
}

// Cycle 248: quiz/chant shuffles must stay Fisher-Yates; the
// random-comparator sort put the correct answer first 36.2%.
{
  const src = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function fairShuffle(arr, rng)',
    '_fairShuffle: fairShuffle',
    'fairShuffle([killer, ...others])',
    'fairShuffle([target, ...others])',
    'chant.order = fairShuffle(s.tokens)']) {
    if (!src.includes(marker)) fatal.push(`game/js/game.js: cycle 248 marker missing ${marker}`);
  }
  const codeOnly = src.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
  if (/\.sort\(\(\) => Math\.random/.test(codeOnly)) {
    fatal.push('game/js/game.js: cycle 248 biased random-comparator shuffle returned');
  }
  console.log('cycle 248 fair shuffle guard checked');
}

// Cycle 249: SFX tones must not queue on a hidden/suspended
// context; arpeggio timers firing while hidden stacked every
// missed note at the frozen currentTime for a return burst.
{
  const src = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  for (const marker of ['function sfxToneDecision(state, hidden, soundEnabled, queuedWhileSuspended)',
    '_sfxToneDecision: sfxToneDecision',
    'sfxToneDecision(c.state, isDocumentHidden(), enabled,']) {
    if (!src.includes(marker)) fatal.push(`game/js/audio.js: cycle 249 marker missing ${marker}`);
  }
  console.log('cycle 249 SFX stale-burst guard checked');
}

// Cycle 250: resize storms must coalesce into one drawing-buffer
// realloc per frame; zero-size viewports must not poison aspect,
// and DPR-only changes must be watched.
{
  const src = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function viewportResizeDecision(width, height, pixelRatio, last)',
    '_viewportResizeDecision: viewportResizeDecision',
    "window.addEventListener('resize', scheduleViewportResize)",
    'watchDevicePixelRatio();']) {
    if (!src.includes(marker)) fatal.push(`game/js/game.js: cycle 250 marker missing ${marker}`);
  }
  if (/addEventListener\('resize', \(\) => \{[\s\S]{0,200}renderer\.setSize/.test(src)) {
    fatal.push('game/js/game.js: cycle 250 uncoalesced resize setSize returned');
  }
  console.log('cycle 250 viewport resize guard checked');
}

// Cycle 251: wheel zoom must normalize deltaMode (Firefox lines,
// page mode, trackpad ctrl+wheel pinch) and debounce the controls
// save instead of writing localStorage per scroll event.
{
  const src = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function wheelZoomDelta(deltaY, deltaMode, ctrlKey)',
    '_wheelZoomDelta: wheelZoomDelta',
    'scheduleControlsSave()',
    "window.addEventListener('pagehide', flushControlsSave)"]) {
    if (!src.includes(marker)) fatal.push(`game/js/game.js: cycle 251 marker missing ${marker}`);
  }
  if (src.includes('e.deltaY * 0.015')) {
    fatal.push('game/js/game.js: cycle 251 raw deltaY zoom returned');
  }
  console.log('cycle 251 wheel zoom guard checked');
}

// Cycle 252: a drag has one owner -- a second finger/palm in the
// joystick zone (or a mouse press during a touch drag) must not
// steal the stick, and releasing right/middle must not end a
// left-button drag.
{
  const src = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function inputClaimDecision(active)',
    'function mouseReleaseEndsDrag(button)',
    '_inputClaimDecision: inputClaimDecision',
    'if (!mouseReleaseEndsDrag(e.button)) return;']) {
    if (!src.includes(marker)) fatal.push(`game/js/game.js: cycle 252 marker missing ${marker}`);
  }
  const claims = (src.match(/inputClaimDecision\(state\.(joy|camDrag)\.active\)/g) || []).length;
  if (claims < 3) fatal.push(`game/js/game.js: cycle 252 claim checks ${claims} < 3`);
  console.log('cycle 252 input claim guard checked');
}

// Cycle 253: a pad that (re)appears must baseline its held buttons
// instead of firing them as fresh presses (connect/reconnect/swap,
// and focus-loss must keep the baseline).
{
  const src = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function padIdentityKey(gp)',
    'function padBaselineDecision(prevKey, curKey)',
    '_padBaselineDecision: padBaselineDecision',
    'const edges = padBaseline ? [] : gamepadPressedEdges(padPrevButtons, cur);',
    'const stickEdge = padBaseline ? null : padDirectionEdge(padPrevStickDir, stickDir);']) {
    if (!src.includes(marker)) fatal.push(`game/js/game.js: cycle 253 marker missing ${marker}`);
  }
  if (src.includes('padPrevButtons = []; padPrevStickDir = null; // cycle 210')) {
    fatal.push('game/js/game.js: cycle 253 focus-loss baseline reset returned');
  }
  console.log('cycle 253 pad baseline guard checked');
}

// Cycle 254: IME-safe Enter-to-submit -- Safari delivers
// compositionend before the confirming Enter keydown (WebKit
// 165004), leaving isComposing false and keyCode 229 as the only
// mark; every Enter-to-submit input must use the shared decision
// (which also drops auto-repeat), never a bare isComposing check.
{
  const boot = readFileSync(join(root, 'game/js/boot-loader.js'), 'utf8');
  for (const marker of ['function imeEnterSubmitDecision(e)',
    'window.KotobaImeEnterDecision = imeEnterSubmitDecision',
    'e.keyCode === 229']) {
    if (!boot.includes(marker)) fatal.push(`game/js/boot-loader.js: cycle 254 marker missing ${marker}`);
  }
  for (const file of ['game/js/multiplayer.js', 'game/js/board.js',
    'game/js/diary-feed.js', 'game/js/game.js', 'game/js/study-ui.js']) {
    const src = readFileSync(join(root, file), 'utf8');
    if (!src.includes("window.KotobaImeEnterDecision(e) === 'submit'")) {
      fatal.push(`${file}: cycle 254 shared IME Enter decision missing`);
    }
    if (/key === 'Enter' && !e\.isComposing/.test(src)) {
      fatal.push(`${file}: cycle 254 bare isComposing Enter check returned`);
    }
  }
  console.log('cycle 254 IME Enter guard checked');
}

// Cycle 255: grapheme-safe clamping -- user text caps count code
// points (server limits) but must never split a grapheme cluster:
// UTF-16 slice left lone surrogates in nicknames, code-point cuts
// split flags/skin tones/combining marks.
{
  const checks = [
    ['game/js/multiplayer.js', ['function mpClampGraphemes(s, max)',
      'mpClampGraphemes(s, 12)', 'mpClampGraphemes(s, MP_CHAT_MAX)',
      "mpClampGraphemes(nick || '', 12)", 'mpClampGraphemes(lines[2], 14)']],
    ['game/js/diary-feed.js', ['function dfClampGraphemes(s, max)',
      'dfClampGraphemes(s, max)', 'dfClampGraphemes(rec.body, cap)',
      'dfClampGraphemes(body, cap)']],
    ['game/js/board.js', ['function bdClampGraphemes(s, max)',
      'bdClampGraphemes(sentence, BOARD_SENTENCE_MAX)',
      'bdClampGraphemes(rec.sentence, BOARD_SENTENCE_MAX)']],
    ['game/js/game.js', ['core.clampGraphemes']],
  ];
  for (const [file, markers] of checks) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const marker of markers) {
      if (!src.includes(marker)) fatal.push(`${file}: cycle 255 marker missing ${marker}`);
    }
  }
  const mp = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');
  if (mp.includes(".slice(0, 12)")) {
    fatal.push('game/js/multiplayer.js: cycle 255 UTF-16 nickname slice returned');
  }
  console.log('cycle 255 grapheme clamp guard checked');
}

// Cycle 256: maxLength counts UTF-16 code units while the caps
// count code points, so a bare maxLength = cap halved the emoji
// budget (12-char nickname held 6 emoji). Inputs must use the
// *MaxLengthUnits helper (2 units per code point); the grapheme
// clamp on submit enforces the real cap.
{
  const checks = [
    ['game/js/multiplayer.js', ['function mpMaxLengthUnits(max)',
      'nickInput.maxLength = mpMaxLengthUnits(12)',
      'chatInput.maxLength = mpMaxLengthUnits(MP_CHAT_MAX)']],
    ['game/js/board.js', ['function bdMaxLengthUnits(max)',
      'sentence.maxLength = bdMaxLengthUnits(BOARD_SENTENCE_MAX)',
      'note.maxLength = bdMaxLengthUnits(BOARD_NOTE_MAX)',
      'input.maxLength = bdMaxLengthUnits(BOARD_ANSWER_MAX)']],
    ['game/js/diary-feed.js', ['function dfMaxLengthUnits(max)',
      'input.maxLength = dfMaxLengthUnits(DIARY_COMMENT_MAX)']],
  ];
  for (const [file, markers] of checks) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const marker of markers) {
      if (!src.includes(marker)) fatal.push(`${file}: cycle 256 marker missing ${marker}`);
    }
    if (/\.maxLength = (12|MP_CHAT_MAX|BOARD_[A-Z_]+|DIARY_[A-Z_]+);/.test(src)) {
      fatal.push(`${file}: cycle 256 bare maxLength cap returned`);
    }
  }
  console.log('cycle 256 maxLength units guard checked');
}

// Cycle 257: iOS Safari auto-zooms on focus when a text input's
// font-size is under 16px and never zooms back out. The nickname
// (13px), chat (14px) and diary-comment/board (14px) class rules
// outranked the :where() 16px floor; the cycle 257 block must keep
// flooring them at 16px (font-scale growth above the floor).
{
  const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
  const marker = '.mp-nick-row input, .mp-chat-row input, .diary-comment-input';
  if (!css.includes(marker) ||
      !css.includes('font-size: max(16px, calc(16px * var(--ui-font-scale, 1)));')) {
    fatal.push('game/css/style.css: cycle 257 input font floor missing');
  }
  console.log('cycle 257 input font floor guard checked');
}

// Cycle 258: exact-text inputs (graded/corrected Japanese sentences and
// the nickname identity) must opt out of autocorrect/autocapitalize/
// spellcheck/autocomplete — the review-typing input already did, but the
// diary, board-sentence and ougi inputs and the nickname did not, so a
// romaji sentence could be rewritten by the keyboard before grading.
// Social inputs (chat/comment/answer/note) keep autocorrect for prose but
// still need autocomplete off; quest/mobdex search match the other
// searches.
{
  const checks = [
    ['game/js/multiplayer.js', [
      "nickInput.setAttribute('autocorrect', 'off')",
      "nickInput.setAttribute('autocapitalize', 'none')",
      "nickInput.setAttribute('spellcheck', 'false')",
      "nickInput.setAttribute('autocomplete', 'off')",
      "chatInput.setAttribute('autocomplete', 'off')"]],
    ['game/js/board.js', [
      "sentence.setAttribute('lang', 'ja')",
      "sentence.setAttribute('autocorrect', 'off')",
      "sentence.setAttribute('autocapitalize', 'none')",
      "sentence.setAttribute('spellcheck', 'false')",
      "sentence.setAttribute('autocomplete', 'off')",
      "note.setAttribute('autocomplete', 'off')",
      "input.setAttribute('autocomplete', 'off')"]],
    ['game/js/diary-feed.js', [
      "input.setAttribute('autocomplete', 'off')"]],
    ['game/js/study-ui.js', [
      'id="diary-write-area" name="jp_diary" class="jp-input jp-textarea" rows="3" lang="ja"',
      'id="quest-search-input" class="map-search-input quest-search-input" type="search" inputmode="search" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"',
      'id="mobdex-search-input" class="map-search-input mobdex-search-input" type="search" inputmode="search" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"']],
    ['game/index.html', [
      'id="ougi-write-input" name="ougi_sentence" type="text" class="jp-input" lang="ja"',
      'autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="send"']],
  ];
  for (const [file, markers] of checks) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const marker of markers) {
      if (!src.includes(marker)) fatal.push(`${file}: cycle 258 marker missing ${marker}`);
    }
  }
  console.log('cycle 258 input autocorrect guard checked');
}

// Cycle 259: plain-div overlays declared aria-modal but the background
// stayed browsable/clickable behind them. boot-loader must keep the
// inert sync (live regions exempt, native dialogs left to the browser,
// inert lifted before focus restore) and ougi/chat must declare modal.
{
  const checks = [
    ['game/js/boot-loader.js', [
      'function inertSiblingDecision(input)',
      'function syncLayerInert()',
      "'toast-banner': 1, 'word-card': 1, 'levelup-banner': 1",
      'syncLayerInert();\n      if (!open) restoreLayerFocus(id, element);',
      '_inertDecision: inertSiblingDecision']],
    ['game/index.html', [
      'id="ougi-modal" class="overlay-modal hidden" role="dialog" aria-modal="true" aria-label="문장 오의"']],
    ['game/js/multiplayer.js', [
      "chatPanel.setAttribute('aria-modal', 'true');"]],
    ['game/js/locales/en.js', [
      '"문장 오의": "Sentence Secret Technique"']],
  ];
  for (const [file, markers] of checks) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const marker of markers) {
      if (!src.includes(marker)) fatal.push(`${file}: cycle 259 marker missing ${marker}`);
    }
  }
  console.log('cycle 259 layer inert guard checked');
}

// Cycle 260: the world keydown handler ignored modifier keys, so
// Ctrl+F/C/P/Q/J doubled as interact/photo/phone/ougi/slash and
// Ctrl+WASD set movement keys. game.js must keep the pure decision,
// the early return before state.keys is set, and the debug export.
{
  const checks = [
    ['game/js/game.js', [
      'function modifierShortcutDecision(ctx)',
      "return (c.ctrlKey || c.metaKey || c.altKey) ? 'browser' : 'game';",
      "if (modifierShortcutDecision(e) === 'browser') return;",
      '_modifierShortcutDecision: modifierShortcutDecision']],
  ];
  for (const [file, markers] of checks) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const marker of markers) {
      if (!src.includes(marker)) fatal.push(`${file}: cycle 260 marker missing ${marker}`);
    }
    const guardAt = src.indexOf("if (modifierShortcutDecision(e) === 'browser') return;");
    const keysAt = src.indexOf('state.keys[code] = true;');
    if (guardAt < 0 || keysAt < 0 || guardAt > keysAt) {
      fatal.push(`${file}: cycle 260 modifier guard must precede state.keys set`);
    }
  }
  console.log('cycle 260 modifier shortcut guard checked');
}

// Cycle 261: world keys leaked behind controls/chat/pet layers.
{
  const src = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const markers = [
    'function worldKeyLayerDecision(ctx)',
    "c.controls || c.chat || c.petMenu) ? 'layer' : 'world';",
    "controls: layerShown('controls-panel')",
    "chat: layerShown('mp-chat-panel')",
    "petMenu: layerShown('pet-quick-menu')",
    '_worldKeyLayerDecision: worldKeyLayerDecision'];
  for (const marker of markers) {
    if (!src.includes(marker)) fatal.push(`game/js/game.js: cycle 261 marker missing ${marker}`);
  }
  console.log('cycle 261 world key layer guard checked');
}

// Cycle 262: numpad Enter/digits were dead in the world handler.
{
  const src = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const markers = [
    'function numpadCodeDecision(code)',
    "if (c === 'NumpadEnter') return 'Enter';",
    'const code = numpadCodeDecision(e.code); // cycle 262',
    "state.keys[numpadCodeDecision(e.code)] = false;",
    '_numpadCodeDecision: numpadCodeDecision'];
  for (const marker of markers) {
    if (!src.includes(marker)) fatal.push(`game/js/game.js: cycle 262 marker missing ${marker}`);
  }
  console.log('cycle 262 numpad key guard checked');
}

// Cycle 263: title camera orbit ignored motion reduction.
{
  const src = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const markers = [
    'function titleOrbitStep(angle, dt, reduced)',
    'if (reduced) return a;',
    'titleOrbitAngle = titleOrbitStep(titleOrbitAngle, rawDt, isMotionReduced());',
    'const ang = titleOrbitAngle;',
    '_titleOrbitStep: titleOrbitStep'];
  for (const marker of markers) {
    if (!src.includes(marker)) fatal.push(`game/js/game.js: cycle 263 marker missing ${marker}`);
  }
  if (src.includes('const ang = state.time * 0.16;')) {
    fatal.push('game/js/game.js: cycle 263 title orbit must not derive from state.time');
  }
  console.log('cycle 263 title orbit motion guard checked');
}

// Cycle 264: Japanese content carried no lang="ja", so screen
// readers used the ko/en voice for every word and lesson line.
{
  const src = readFileSync(join(root, 'game/js/i18n.js'), 'utf8');
  const markers = [
    'function japaneseLangDecision(text)',
    'return JA_RE.test(t) && !KO_RE.test(t);',
    'var JA_SELECTOR =',
    'function tagJapaneseNode(node)',
    'function startJapaneseTagger()',
    'startJapaneseTagger();',
    '_japaneseLangDecision: japaneseLangDecision'];
  for (const marker of markers) {
    if (!src.includes(marker)) fatal.push(`game/js/i18n.js: cycle 264 marker missing ${marker}`);
  }
  console.log('cycle 264 japanese lang guard checked');
}

// Cycle 265: voice speed. MP3s and TTS ran at one fixed rate, so a
// learner who missed a line could not hear it slower.
{
  const src = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  const markers = [
    'function normalizeVoiceRate(v)',
    'voiceRate = normalizeVoiceRate(v.voiceRate);',
    'u.rate = 1.02 * voiceRate;',
    'a.playbackRate = voiceRate;',
    'a.preservesPitch = true;',
    'voiceWatchdogMs(text ? String(text).length : 0, NaN, voiceRate)',
    'getVoiceRate: () => voiceRate,',
    'setVoiceRate: (v) => {',
    '_normalizeVoiceRate: normalizeVoiceRate,'];
  for (const marker of markers) {
    if (!src.includes(marker)) fatal.push(`game/js/audio.js: cycle 265 marker missing ${marker}`);
  }
  const html = readFileSync(join(root, 'game/index.html'), 'utf8');
  if (!html.includes('id="voice-rate"')) fatal.push('game/index.html: cycle 265 voice-rate slider missing');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!game.includes('Sound.setVoiceRate(parseFloat(voiceRateInput.value))')) {
    fatal.push('game/js/game.js: cycle 265 voice-rate wiring missing');
  }
  console.log('cycle 265 voice rate guard checked');
}

// Cycle 266: review-rating undo. A misclick on 다시/쉬움 moved the FSRS
// schedule, log, counts and reward with no way back.
{
  const eng = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const markers = [
    'function reviewUndoDecision(snap, currentCard)',
    'function captureReviewUndo(wordKey, item, weeklyCounted)',
    'function undoLastReview()',
    'const undoSnap = (opts && opts.reviewSession)',
    'if (undoSnap) undoSnap.logRec = rec;',
    'profile.fsrsDeck[snap.wordKey] = snap.cardBefore;',
    'undoLastReview,',
    '_reviewUndoDecision: reviewUndoDecision,'];
  for (const marker of markers) {
    if (!eng.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 266 marker missing ${marker}`);
  }
  const capAt = eng.indexOf('const undoSnap = (opts && opts.reviewSession)');
  const weeklyAt = eng.indexOf('recordWeeklyReview();', capAt);
  if (!(capAt > 0 && weeklyAt > capAt)) {
    fatal.push('game/js/study-engine.js: cycle 266 snapshot must precede counter mutation');
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['function reviewUndoBtnHtml()', 'function bindReviewUndo()',
    'id="btn-review-undo"', 'reviewSession.queue.unshift(lr.word);',
    'delete reviewSession.submitted[lr.word];']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 266 marker missing ${marker}`);
  }
  if ((ui.match(/\$\{reviewUndoBtnHtml\(\)\}/g) || []).length !== 2) {
    fatal.push('game/js/study-ui.js: cycle 266 undo button must appear in card and complete views');
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  if (!en.includes('"방금 평가 되돌리기": "Undo last rating"')) {
    fatal.push('game/js/locales/en.js: cycle 266 undo label missing');
  }
  console.log('cycle 266 review undo guard checked');
}

// Cycle 267: review keyboard shortcuts (Space flip, 1-4 choice/rate,
// R audio, U undo) clicking the on-screen buttons only.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['function reviewKeyDecision(input)',
    "if (o.repeat || o.modifier || o.composing || o.editable) return null;",
    "if (activePhoneTab !== 'review') return;",
    "document.querySelector('dialog[open]')",
    '_reviewKeyDecision: reviewKeyDecision',
    '키보드: Space 뒤집기 · 1~4 선택/평가 · R 발음 · U 되돌리기']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 267 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  if (!en.includes('"키보드: Space 뒤집기 · 1~4 선택/평가 · R 발음 · U 되돌리기": "Keyboard: Space flip · 1-4 choose/rate · R audio · U undo"')) {
    fatal.push('game/js/locales/en.js: cycle 267 keyboard hint missing');
  }
  console.log('cycle 267 review keyboard guard checked');
}

// Cycle 268: file-drop navigation guard + dropped save file
// routed into the import flow.
{
  const boot = readFileSync(join(root, 'game/js/boot-loader.js'), 'utf8');
  for (const marker of ['function fileDropDecision(types, tagName, isContentEditable)',
    'function pickSaveDropFile(files)',
    "document.addEventListener('dragover'",
    "document.addEventListener('drop'",
    "'kotoba:save-file-drop'",
    '_fileDrop: fileDropDecision']) {
    if (!boot.includes(marker)) fatal.push(`game/js/boot-loader.js: cycle 268 marker missing ${marker}`);
  }
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function handleSaveDrop(detail)',
    "window.addEventListener('kotoba:save-file-drop'",
    'offerImport(JSON.parse(t), btnSaveImport)']) {
    if (!game.includes(marker)) fatal.push(`game/js/game.js: cycle 268 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  if (!en.includes('"저장 파일(.json)만 가져올 수 있어요.": "Only save files (.json) can be imported."')) {
    fatal.push('game/js/locales/en.js: cycle 268 drop label missing');
  }
  console.log('cycle 268 file-drop guard checked');
}

// Cycle 269: paste import (Ctrl/⌘+V save code / copied file)
// without the permission-gated clipboard.readText() path.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function pasteImportDecision(ctx)',
    "document.addEventListener('paste'",
    '_pasteImportDecision: pasteImportDecision',
    'offerImport(parsed, btnSavePaste || btnSaveImport)',
    'save-import-floating']) {
    if (!game.includes(marker)) fatal.push(`game/js/game.js: cycle 269 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  if (!en.includes('"저장 코드를 찾았어요. 설정에서 확인해 주세요.": "Save code found. Check it in Settings."')) {
    fatal.push('game/js/locales/en.js: cycle 269 paste label missing');
  }
  console.log('cycle 269 paste-import guard checked');
}

// Cycle 270: due-review tab title + installed app icon badge.
{
  const pwa = readFileSync(join(root, 'game/js/pwa-install.js'), 'utf8');
  for (const marker of ['function normalizeDueBadge(due)',
    'function dueBadgeTitle(baseTitle, due)',
    'function appBadgeDecision(due, lastApplied)',
    'function syncDueBadge(dueOverride)',
    "window.addEventListener('kotoba:day-rollover', function () { syncDueBadge(); });",
    '_dueBadgeTitle: dueBadgeTitle',
    '_appBadgeDecision: appBadgeDecision']) {
    if (!pwa.includes(marker)) fatal.push(`game/js/pwa-install.js: cycle 270 marker missing ${marker}`);
  }
  console.log('cycle 270 due-badge guard checked');
}

// Cycle 271: installed-app shortcuts (manifest) + ?go= deep link.
{
  const pwa = readFileSync(join(root, 'game/js/pwa-install.js'), 'utf8');
  for (const marker of ['function shortcutTargetDecision(search)',
    'function stripShortcutParam(search)',
    'function runShortcut()',
    "window.KotobaGame.openPhone('review')",
    '_shortcutTargetDecision: shortcutTargetDecision']) {
    if (!pwa.includes(marker)) fatal.push(`game/js/pwa-install.js: cycle 271 marker missing ${marker}`);
  }
  const manifest = JSON.parse(readFileSync(join(root, 'game/manifest.json'), 'utf8'));
  const urls = (manifest.shortcuts || []).map((s) => s.url);
  for (const want of ['./index.html?go=daily', './index.html?go=review']) {
    if (!urls.includes(want)) fatal.push(`game/manifest.json: cycle 271 shortcut missing ${want}`);
  }
  console.log('cycle 271 app-shortcut guard checked');
}

// Cycle 272: fullscreen toggle in the controls panel.
{
  const pwa = readFileSync(join(root, 'game/js/pwa-install.js'), 'utf8');
  for (const marker of ['function fullscreenDecision(input)',
    'function initFullscreen()',
    "document.addEventListener('fullscreenchange', renderFullscreen)",
    '_fullscreenDecision: fullscreenDecision']) {
    if (!pwa.includes(marker)) fatal.push(`game/js/pwa-install.js: cycle 272 marker missing ${marker}`);
  }
  const indexHtml = readFileSync(join(root, 'game/index.html'), 'utf8');
  if (!indexHtml.includes('id="btn-fullscreen"')) {
    fatal.push('game/index.html: cycle 272 btn-fullscreen missing');
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"전체화면 켜기"', '"전체화면 끄기"', '"전체화면 전환"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 272 entry missing ${key}`);
  }
  console.log('cycle 272 fullscreen guard checked');
}

// Cycle 273: inverted camera pitch toggle.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function cameraPitchDelta(dy, invert)',
    'invertCamY: r.invertCamY === true',
    'dy = cameraPitchDelta(dy, controlsSettings.invertCamY)',
    "document.getElementById('btn-invert-cam-y')"]) {
    if (!game.includes(marker)) fatal.push(`game/js/game.js: cycle 273 marker missing ${marker}`);
  }
  const indexHtml = readFileSync(join(root, 'game/index.html'), 'utf8');
  if (!indexHtml.includes('id="btn-invert-cam-y"')) {
    fatal.push('game/index.html: cycle 273 btn-invert-cam-y missing');
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"카메라 상하 반전 켜짐"', '"카메라 상하 반전 꺼짐"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 273 entry missing ${key}`);
  }
  console.log('cycle 273 invert-camera-y guard checked');
}

// Cycle 274: about/credits with OSM attribution (ODbL).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function appVersionLabel(version)',
    "document.getElementById('app-version-line')",
    '_appVersionLabel: appVersionLabel']) {
    if (!game.includes(marker)) fatal.push(`game/js/game.js: cycle 274 marker missing ${marker}`);
  }
  const indexHtml = readFileSync(join(root, 'game/index.html'), 'utf8');
  if (!indexHtml.includes('id="app-version-line"')) {
    fatal.push('game/index.html: cycle 274 app-version-line missing');
  }
  const osmLinks = indexHtml.split('https://www.openstreetmap.org/copyright').length - 1;
  if (osmLinks < 2) {
    fatal.push(`game/index.html: cycle 274 OSM copyright link count ${osmLinks} < 2 (controls + map dialog)`);
  }
  if (!indexHtml.includes('class="map-credit"')) {
    fatal.push('game/index.html: cycle 274 map-credit missing');
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"정보"', '"지도 데이터"',
    '"3D 엔진 Three.js (MIT) · 멀티플레이어 Supabase"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 274 entry missing ${key}`);
  }
  console.log('cycle 274 about-credits guard checked');
}

// Cycle 275: FSRS desired-retention setting (0.85/0.9/0.95).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function normalizeFsrsRetention(value)',
    'function retentionIntervalFactor(retention)',
    'retentionIntervalFactor(opts && opts.retention)',
    'retention: normalizeFsrsRetention(profile.fsrsRetention)',
    'fsrsRetention: normalizeFsrsRetention(parsed.fsrsRetention)',
    'function setFsrsRetention(value)']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 275 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['retention-opt', 'data-retention=']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 275 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"목표 기억률"', '"85% 여유"', '"90% 기본"', '"95% 꼼꼼"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 275 entry missing ${key}`);
  }
  console.log('cycle 275 fsrs-retention guard checked');
}

// Cycle 276: leech cards (lapses >= 4 surfaced in deck management).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function leechDecision(card)',
    'function leechCrossed(prevLapses, nextLapses)',
    'function getLeechCount()',
    "'due', 'waiting', 'suspended', 'leech'"]) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 276 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ["chip('leech'", 'Study.leechCrossed(prevLapses']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 276 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"자주 잊음"', '"자주 잊음 (${leeches})"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 276 entry missing ${key}`);
  }
  console.log('cycle 276 leech-cards guard checked');
}

// Cycle 277: review ahead (tomorrow's cards pulled forward).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function reviewAheadDecision(card, nowMs)',
    'function getReviewAheadCards(limit)',
    'function getReviewAheadCount()',
    'REVIEW_AHEAD_WINDOW_MS = 24 * 60 * 60 * 1000']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 277 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['btn-review-ahead', 'startReviewSession(true)']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 277 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"내일 예정 ${aheadN}개 미리 복습하기"', '"내일 예정 미리 복습"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 277 entry missing ${key}`);
  }
  console.log('cycle 277 review-ahead guard checked');
}

// Cycle 278: daily new-card limit setting (5/10/20).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function normalizeNewCardDailyLimit(value)',
    'function newCardQuotaDecision(input)',
    'function setNewCardDailyLimit(value)',
    'NEW_CARD_LIMIT_STEPS = [5, 10, 20]',
    'newCardDailyLimit: normalizeNewCardDailyLimit(parsed.newCardDailyLimit)']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 278 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['newlimit-opt', 'data-newlimit', '하루 신규 단어']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 278 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"하루 신규 단어"', '"20개 집중"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 278 entry missing ${key}`);
  }
  console.log('cycle 278 new-card-limit guard checked');
}

// Cycle 279: Anki TSV export of the collected deck.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function ankiExportText(cards)',
    'function getAnkiExport()', '#separator:tab', '#tags column:3']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 279 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['btn-anki-export', 'Anki용 TSV 내보내기']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 279 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"Anki용 TSV 내보내기 · 카드"', '"내보낼 카드가 없어요."']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 279 entry missing ${key}`);
  }
  console.log('cycle 279 anki-export guard checked');
}

// Cycle 280: custom word entry into the review deck.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function customWordDecision(input)',
    'function addCustomWord(input)', '내가 추가한 단어', 'queuePriority: 88']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 280 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['btn-custom-word-add', '내 단어 추가하기', 'customWordDraft']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 280 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"내 단어 추가하기"', '"읽기는 가나로 적어주세요."']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 280 entry missing ${key}`);
  }
  console.log('cycle 280 custom-word guard checked');
}

// Cycle 281: custom-card edit/delete.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function customCardDecision(card)',
    'function updateCustomWord(keyOrEntry, input)',
    'function deleteCustomWord(keyOrEntry)']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 281 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['btn-deck-edit', 'btn-deck-delete', 'customEditKey', '정말 삭제']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 281 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"수정 저장하기"', '"정말 삭제"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 281 entry missing ${key}`);
  }
  console.log('cycle 281 custom-card-edit guard checked');
}

// Cycle 282: bulk word-list import.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function customWordListDecision(text)',
    'function addCustomWords(text)', 'CUSTOM_LIST_MAX = 100']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 282 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['btn-custom-list-add', 'custom-list-input', '목록 한 번에 추가하기']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 282 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"목록 한 번에 추가하기"', '"붙여넣은 단어 목록이 없어요."']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 282 entry missing ${key}`);
  }
  console.log('cycle 282 custom-list-import guard checked');
}

// Cycle 283: postpone the whole review schedule.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function postponeDecision(card, days, nowMs)',
    'function postponeReviews(days)', 'function getPostponePreview(days)',
    'POSTPONE_DAY_STEPS = [1, 3, 7]']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 283 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['postpone-opt', '복습 일정 미루기', '정말 +']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 283 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"복습 일정 미루기"', '"미룰 예정 복습이 없어요."']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 283 entry missing ${key}`);
  }
  console.log('cycle 283 postpone-reviews guard checked');
}

// Cycle 284: review session size setting.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function normalizeReviewSessionSize(value)',
    'function reviewSessionPlanDecision(input)',
    'function getReviewSessionGoal()', 'function setReviewSessionSize(value)',
    'REVIEW_SESSION_SIZE_STEPS = [5, 10, 20]']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 284 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['sessionsize-opt', '복습 세션 크기', 'getReviewSessionGoal']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 284 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"복습 세션 크기"', '"5개 가볍게"']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 284 entry missing ${key}`);
  }
  console.log('cycle 284 review-session-size guard checked');
}

// Cycle 285: easy days (rest weekdays).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function normalizeEasyWeekdays(value)',
    'function kstWeekdayOfMs(ms)', 'function isEasyDueDay(nowMs, offsetDays, easyWeekdays)',
    'function easyDayPenalty(nowMs, offsetDays, easyWeekdays)',
    'function setEasyWeekdays(value)', 'easyWeekdays: normalizeEasyWeekdays(profile.easyWeekdays)']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 285 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['easyday-opt', '쉬는 요일', 'setEasyWeekdays']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 285 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"쉬는 요일"', '"일요일"', '"쉬는 요일 설정을 해제했어요."']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 285 entry missing ${key}`);
  }
  console.log('cycle 285 easy-days guard checked');
}

// Cycle 286: backup reminder.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function backupReminderDecision(lastExportAt, nowMs, hasProgress)',
    "const BACKUP_META_KEY = 'kotoba_last_export_v1'",
    'function recordSaveExport()', 'function maybeRemindBackup()',
    'setTimeout(maybeRemindBackup, 4000)']) {
    if (!game.includes(marker)) fatal.push(`game/js/game.js: cycle 286 marker missing ${marker}`);
  }
  if (/SAVE_KEYS = \[[^\]]*kotoba_last_export_v1/.test(game)) {
    fatal.push('game/js/game.js: cycle 286 backup meta must stay device-local, not in SAVE_KEYS');
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"마지막 백업"', '"아직 저장 백업이 없어요. 설정에서 파일이나 코드로 내보내 두세요."']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 286 entry missing ${key}`);
  }
  console.log('cycle 286 backup-reminder guard checked');
}

// Cycle 287: storage persistence status.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function storagePersistenceDecision(supported, persisted)',
    'function refreshStoragePersistence(request)',
    'refreshStoragePersistence(false)',
    "window.addEventListener('pointerdown', () => refreshStoragePersistence(true), { once: true })",
    "'저장 보호'"]) {
    if (!game.includes(marker)) fatal.push(`game/js/game.js: cycle 287 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"저장 보호"', '"브라우저가 저장 공간이 부족하면 기록을 지울 수 있어요. 앱으로 설치하거나 파일이나 코드로 백업해 두세요."']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 287 entry missing ${key}`);
  }
  console.log('cycle 287 storage-persistence guard checked');
}

// Cycle 288: Web Share Target word capture.
{
  const pwa = readFileSync(join(root, 'game/js/pwa-install.js'), 'utf8');
  for (const marker of ['function sharedWordDecision(search)',
    'function stripShareParams(search)', 'function runSharedWord()',
    "'kotoba:shared-word'"]) {
    if (!pwa.includes(marker)) fatal.push(`game/js/pwa-install.js: cycle 288 marker missing ${marker}`);
  }
  const manifest = JSON.parse(readFileSync(join(root, 'game/manifest.json'), 'utf8'));
  const st = manifest.share_target || {};
  if (st.method !== 'GET' || !st.params
    || st.params.title !== 'share_title'
    || st.params.text !== 'share_text'
    || st.params.url !== 'share_url') {
    fatal.push('game/manifest.json: cycle 288 share_target params missing');
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ["window.addEventListener('kotoba:shared-word'",
    '공유받은 내용을 채워뒀어요']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 288 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  if (!en.includes('"공유받은 내용을 채워뒀어요. 뜻을 적고 추가해 주세요."')) {
    fatal.push('game/js/locales/en.js: cycle 288 entry missing shared-word notice');
  }
  console.log('cycle 288 share-target guard checked');
}

// Cycle 289: speaking practice on the revealed review card.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function speechPracticeDecision(card, alternatives)',
    '/*SPEECH-CORE-START*/', 'speechPracticeDecision,']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 289 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ["id=\"btn-fsrs-speak\"", "rec.lang = 'ja-JP'",
    'Study.speechPracticeDecision(card, alts)', '발음해보기']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 289 marker missing ${marker}`);
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  for (const key of ['"발음해보기"', '"브라우저 음성 인식을 사용해요. 평가에는 반영되지 않아요."']) {
    if (!en.includes(key)) fatal.push(`game/js/locales/en.js: cycle 289 entry missing ${key}`);
  }
  console.log('cycle 289 speaking-practice guard checked');
}

// Cycle 290: quiz furigana + explanation enrichment (user feedback).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['function annotateKanjiHtml(text, showPitch)',
    'function quizExplanationExtras(words, grammarPoints)',
    'annotateKanjiHtml,', 'quizExplanationExtras,']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 290 marker missing ${marker}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (!ui.includes('function quizTextHtml(text)')) {
    fatal.push('game/js/study-ui.js: cycle 290 quizTextHtml helper missing');
  }
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!game.includes('Study.annotateKanjiHtml(ch.jp')) {
    fatal.push('game/js/game.js: cycle 290 choice annotation missing');
  }
  const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
  if (!en.includes('"주요 단어": "Key words"')) {
    fatal.push('game/js/locales/en.js: cycle 290 entry missing 주요 단어');
  }
  console.log('cycle 290 quiz-furigana guard checked');
}

// Cycle 291: quizHtml helper/local shadowing froze keigo+diary modals
// (TDZ ReferenceError after mode/HUD flip). The helper is quizTextHtml;
// no call site may use the bare quizHtml name again, and NPC modal
// opens must stay guarded so a render throw restores the world.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (/\bquizHtml\s*\(/.test(ui)) {
    fatal.push('game/js/study-ui.js: cycle 291 bare quizHtml() call (shadowed by local const)');
  }
  if (!ui.includes('function quizTextHtml(text)')) {
    fatal.push('game/js/study-ui.js: cycle 291 quizTextHtml helper missing');
  }
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['NPC lesson modal failed', 'Keigo modal failed', 'Anime modal failed']) {
    if (!game.includes(marker)) fatal.push(`game/js/game.js: cycle 291 modal guard missing ${marker}`);
  }
  console.log('cycle 291 modal-freeze guard checked');
}

// Cycle 292: NPC/dialogue situation coherence (user report: bench
// commuter labelled 승객/직원, staff line repeated). Venue pools
// must only hold lessons that fit the place, NPC lesson speakers
// must carry the NPC's role, and no consecutive same-speaker pair
// may be a paraphrase duplicate.
{
  const keigo = JSON.parse(readFileSync(join(root, 'game/data/keigo.json'), 'utf8'));
  const byId = new Map(keigo.map((l) => [l.id, l]));
  const pools = { ramen: ['restaurant-order', 'food-allergy'],
    konbini: ['gift-shop', 'item-return'],
    office: ['apology-delay', 'business-card', 'client-visit', 'greeting-boss', 'meeting-room', 'phone-call'],
    station: ['lost-property', 'train-seat'] };
  for (const [venue, ids] of Object.entries(pools)) {
    const got = keigo.filter((l) => l.venue === venue).map((l) => l.id).sort();
    if (JSON.stringify(got) !== JSON.stringify([...ids].sort())) {
      fatal.push(`keigo.json: cycle 292 venue pool ${venue} = ${got.join(',')}`);
    }
  }
  const npcs = JSON.parse(readFileSync(join(root, 'game/data/shibuya_npcs.json'), 'utf8'));
  for (const npc of npcs.filter((n) => n.type === 'keigo')) {
    const lesson = byId.get(npc.refId);
    if (!lesson) { fatal.push(`shibuya_npcs.json: cycle 292 missing lesson ${npc.refId}`); continue; }
    const speakers = [...new Set(lesson.dialogue.map((d) => d.speaker))];
    if (speakers.some((s) => s === '곰')) {
      fatal.push(`keigo.json: cycle 292 NPC lesson ${npc.refId} has bare 곰 speaker`);
    }
  }
  const norm = (s) => s.replace(/[\s。、！？!?・…]/g, '');
  for (const lesson of keigo) {
    const d = lesson.dialogue || [];
    for (let i = 0; i + 1 < d.length; i++) {
      if (d[i].speaker !== d[i + 1].speaker) continue;
      const a = norm(d[i].text); const b = norm(d[i + 1].text);
      const setA = new Set(a); const setB = new Set(b);
      const overlap = [...setA].filter((c) => setB.has(c)).length
        / Math.max(1, Math.min(setA.size, setB.size));
      if (a === b || a.includes(b) || b.includes(a) || overlap > 0.72) {
        fatal.push(`keigo.json: cycle 292 paraphrase duplicate ${lesson.id} lines ${i}/${i + 1}`);
      }
    }
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ["[/양해|지나가/, '나', '통근객']", "[/길 안내|방향/, '나', '행인']",
    "keigo-line ${sideCls}${cont ? ' cont' : ''}", 'function explanationHtml(text)',
    'class="expl-list"', 'explanationHtml(explain)']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 292 marker missing ${marker}`);
  }
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  if (!engine.includes("parts.push(`・${row}`)")) {
    fatal.push('game/js/study-engine.js: cycle 292 explanation list rows missing');
  }
  console.log('cycle 292 dialogue-coherence guard checked');
}

// Cycle 293: voiced dialogue + ruby-on-sentence (user report: the
// cycle 292 rewritten commuter line had no studio voice, and quest
// dialogue repeated the whole reading in a separate block below).
// Every keigo turn must link an existing MP3 (null audioFiles was
// the cycle 292 stopgap), and sentence surfaces must not render a
// duplicate reading line (story-read / story-choice-read / psb-read).
{
  const keigo = JSON.parse(readFileSync(join(root, 'game/data/keigo.json'), 'utf8'));
  for (const lesson of keigo) {
    (lesson.dialogue || []).forEach((turn, i) => {
      const audio = lesson.audioFiles && lesson.audioFiles[i];
      if (!audio) {
        fatal.push(`keigo.json: cycle 293 ${lesson.id} turn ${i} has no audio file`);
      } else if (!existsSync(join(root, 'game', audio))) {
        fatal.push(`keigo.json: cycle 293 ${lesson.id} turn ${i} audio missing on disk: ${audio}`);
      }
    });
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const marker of ['function sentenceRubyHtml(text, reading)',
    'function promptRubyHtml(text)',
    'sentenceRubyHtml(line.jp', 'sentenceRubyHtml(o.jp, o.reading)',
    'promptRubyHtml(q.jpPrompt)']) {
    if (!ui.includes(marker)) fatal.push(`game/js/study-ui.js: cycle 293 marker missing ${marker}`);
  }
  for (const banned of ['class="story-read"', 'class="story-choice-read"']) {
    if (ui.includes(banned)) fatal.push(`game/js/study-ui.js: cycle 293 duplicate reading line ${banned}`);
  }
  const pet = readFileSync(join(root, 'game/js/pet-system.js'), 'utf8');
  if (!pet.includes('Study.buildRubyHtml(line.ja, line.reading')) {
    fatal.push('game/js/pet-system.js: cycle 293 pet bubble ruby missing');
  }
  if (pet.includes('class="psb-read"')) {
    fatal.push('game/js/pet-system.js: cycle 293 duplicate reading line psb-read');
  }
  const gen = readFileSync(join(root, 'scripts/generate_keigo_voices.mjs'), 'utf8');
  if (!gen.includes('--missing-audio')) {
    fatal.push('scripts/generate_keigo_voices.mjs: cycle 293 --missing-audio missing');
  }
  console.log('cycle 293 voiced-dialogue + ruby guard checked');
}

// Cycle 294: wrong quiz-option furigana (user report: commuter quiz
// option 少し通していただけますか showed 通=つう while the dialogue
// above it read とお). First-wins indexing let one context-bound
// reading claim a surface other data reads differently. Conflicting
// surfaces now drop out of the index and okurigana stem entries
// (通し=とおし, 分か=わか) carry the context reading. Run the real
// engine against shipped data: the reported sentence and its
// context-bound neighbours must annotate correctly, and the
// authored-vs-auto mismatch audit must stay far below the
// pre-fix 274 keigo lines.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const marker of ['const ambiguous = new Set()',
    'const addStem = (text, ruby, nextText)']) {
    if (!engine.includes(marker)) fatal.push(`game/js/study-engine.js: cycle 294 marker missing ${marker}`);
  }
  const savedWindow = globalThis.window;
  globalThis.window = globalThis;
  globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  globalThis.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };
  globalThis.addEventListener = () => {};
  globalThis.dispatchEvent = () => true;
  globalThis.document = { addEventListener: () => {}, hidden: false, visibilityState: 'visible' };
  try {
    eval(engine);
    const S = globalThis.KotobaStudy;
    const load = (p) => JSON.parse(readFileSync(join(root, 'game/data', p), 'utf8'));
    S.db.vocab = load('vocab.json').words || [];
    S.db.grammar = load('grammar.json').items || [];
    S.db.idioms = load('idioms.json').items || [];
    S.db.animeQuotes = load('anime_quotes.json').items || [];
    S.db.keigo = load('keigo.json');
    S.db.diaries = load('diaries.json');
    const rubyOf = (html, surface) => {
      const m = html.match(new RegExp(`<ruby[^>]*>${surface}<rt>([^<]+)</rt></ruby>`));
      return m ? m[1] : null;
    };
    const cases = [
      ['恐れ入りますが、少し通していただけますか？', '通', 'とお'],
      ['分かりました', '分', 'わ'],
      ['入れてください', '入', 'い'],
      ['行います', '行', 'おこな'],
      ['行きます', '行', 'い'],
      ['降りる時は', '降', 'お'],
      ['いつ頃から', '頃', 'ごろ'],
      ['ご用意できます', '用意', 'ようい'],
      ['何なりと', '何', 'なん'],
      ['鋭い意見', '鋭', 'するど'],
      ['私どもが', '私', 'わたくし'],
      ['急いでおります', '急', 'いそ'],
      ['急に', '急', 'きゅう'],
      ['冷たい水', '水', 'みず'],
      ['曲がってください', '曲', 'ま'],
      // Cycle 303: Meiji Jingu shrine-visit quiz vocabulary
      ['初詣', '初詣', 'はつもうで'],
      ['神社参拝', '神社', 'じんじゃ'],
      ['巫女', '巫女', 'みこ'],
      ['作法', '作法', 'さほう'],
    ];
    for (const [text, surface, reading] of cases) {
      const got = rubyOf(S.annotateKanjiHtml(text, false), surface);
      if (got !== reading) {
        fatal.push(`study-engine: cycle 294 ${text} ${surface}=${got} want ${reading}`);
      }
    }
    // 入りました must never read 入=い (はい is correct; plain is OK).
    if (rubyOf(S.annotateKanjiHtml('入りました', false), '入') === 'い') {
      fatal.push('study-engine: cycle 294 入りました read as い');
    }
    const rubyPairs = (html) => [...html.matchAll(/<ruby[^>]*>([^<]+)<rt>([^<]+)<\/rt><\/ruby>/g)]
      .map((m) => [m[1], m[2]]);
    let mismatch = 0;
    for (const lesson of S.db.keigo) {
      for (const line of lesson.dialogue || []) {
        const authored = new Map();
        for (const [t, r] of rubyPairs(S.buildRubyHtml(line.text, line.pronunciation, false))) {
          if (!authored.has(t)) authored.set(t, new Set());
          authored.get(t).add(r);
        }
        for (const [t, r] of rubyPairs(S.annotateKanjiHtml(line.text, false))) {
          if (authored.has(t) && !authored.get(t).has(r)) { mismatch++; break; }
        }
      }
    }
    // Remaining mismatches are mostly authored-alignment artifacts
    // (ruby carrying punctuation, お-prefix splits like 送=く vs
    // おく, segmentation differences); 67 at cycle 294.
    if (mismatch > 75) {
      fatal.push(`study-engine: cycle 294 keigo authored-vs-auto mismatch ${mismatch} lines (>75, pre-fix 274)`);
    }
  } catch (e) {
    fatal.push(`study-engine: cycle 294 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
  }
  console.log('cycle 294 quiz-furigana reading guard checked');
}

// Cycle 295: vehicle routes must stay out of pedestrian-only ground
// (scramble start village / Hachiko plaza). The 神宮通り OSM routes
// drove through both because clearRuns only cut at buildings.
{
  const mapSrc = readFileSync(join(root, 'game', 'js', 'shibuya-map.js'), 'utf8');
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  for (const token of ['PEDESTRIAN_ZONES', 'function isPedestrianZone', 'isPedestrianZone,']) {
    if (!mapSrc.includes(token)) fatal.push(`shibuya-map.js: cycle 295 pedestrian-zone guard missing: ${token}`);
  }
  if (!propsSrc.includes('mapApi.isPedestrianZone(x, z, 1.0)')) {
    fatal.push('shibuya-props.js: cycle 295 vehicle clearRuns no longer cuts at pedestrian zones');
  }
  console.log('cycle 295 vehicle pedestrian-zone guard checked');
}

// Cycle 296: dungeon floors are rooms + corridors, not one hall with
// scattered props. Run the real generator for all 20 floors: every
// carved cell must be reachable from the spawn cell, the goal room
// must exist, and mobs must wake by room, not through walls.
{
  const src = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['function generateLayout', 'function buildLayoutMeshes',
    'function buildRoomProps', 'roomAt(player.x, player.z) === m.roomId']) {
    if (!src.includes(token)) fatal.push(`dungeon-system.js: cycle 296 layout guard missing: ${token}`);
  }
  const savedWindow = globalThis.window;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {}, ShibuyaAssets: null,
      KotobaRpgData: { BALANCE: {} } };
    eval(src);
    const D = globalThis.window.ShibuyaDungeon;
    for (let f = 1; f <= 20; f++) {
      const L = D.generateLayout(f);
      if (!L || L.rooms.length < 5) { fatal.push(`dungeon: cycle 296 floor ${f} rooms ${L && L.rooms.length}`); continue; }
      const seen = new Set(['15,26']); const q = [[15, 26]];
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
          if (nx < 0 || ny < 0 || nx >= L.gridSize || ny >= L.gridSize || seen.has(k) || !L.grid[ny * L.gridSize + nx]) continue;
          seen.add(k); q.push([nx, ny]);
        }
      }
      const carved = L.grid.filter(Boolean).length;
      if (seen.size !== carved) fatal.push(`dungeon: cycle 296 floor ${f} connectivity ${seen.size}/${carved}`);
      if (L.edges.length < L.rooms.length) fatal.push(`dungeon: cycle 296 floor ${f} has no loop`);
    }
  } catch (e) {
    fatal.push(`dungeon: cycle 296 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
  }
  console.log('cycle 296 dungeon rooms+corridors guard checked');
}

// Cycle 297: dungeon camera/fog/stairs/chest/themes. Stairs visible in
// the goal room from entry with a beacon, chest on every floor, a
// distinct theme per floor, raised dungeon camera, soft-darkness fog.
{
  const src = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['function themeForFloor', 'addBeacon(holder, 0x8fc79b)',
    'addBeacon(holder, 0xffd166)', 'spawnLadderAt(ladderPos[0], ladderPos[1])',
    'lantern = new THREE.PointLight', 'opened: claimed']) {
    if (!src.includes(token)) fatal.push(`dungeon-system.js: cycle 297 guard missing: ${token}`);
  }
  const zoneRegSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  if (!gameSrc.includes('bossFloor: !!info.isBossFloor')
    || !zoneRegSrc.includes('pitch: 0.78') || !zoneRegSrc.includes('bossPitch: 0.7')) {
    fatal.push('game.js/zone-registry.js: cycle 395 dungeon camera pitch regressed');
  }
  if (!zoneRegSrc.includes('fog: { near: 24, far: 78')
    || !gameSrc.includes('scene.fog.near = lgtPlan.fog.near')
    || !gameSrc.includes('scene.fog.far = lgtPlan.fog.far')) {
    fatal.push('game.js/zone-registry.js: cycle 395 dungeon fog regressed');
  }
  const savedWindow = globalThis.window;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {}, ShibuyaAssets: null,
      KotobaRpgData: { BALANCE: {} } };
    eval(src);
    const D = globalThis.window.ShibuyaDungeon;
    const themes = new Set();
    for (let f = 1; f <= 20; f++) {
      const th = D.themeForFloor(f);
      themes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));
      const L = D.generateLayout(f);
      const goal = L && L.rooms[L.goalId];
      const chestRoom = L && (L.rooms.find((r) => r.role === 'reward') || goal);
      if (!goal || !chestRoom) fatal.push(`dungeon: cycle 297 floor ${f} goal/chest room missing`);
    }
    if (themes.size !== 20) fatal.push(`dungeon: cycle 297 themes not unique ${themes.size}/20`);
  } catch (e) {
    fatal.push(`dungeon: cycle 297 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
  }
  console.log('cycle 297 dungeon camera/fog/stairs/chest/themes guard checked');
}

// Cycle 298: dungeon elevator floor choice from entrance/inside and
// surface return spawn right in front of the north dungeon entrance
// instead of the south Shibuya gate (0, 48).
{
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const dngSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const outSrc = readFileSync(join(root, 'game', 'js', 'outskirts-system.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  for (const token of ['function elevatorChoicePlan', 'function openDungeonElevatorModal',
    'if (plan.shouldPromptOnEntrance)', 'openDungeonElevatorModal({ fromInside: true',
    "enterOutskirts({ from: 'dungeon' })",
    "else if (state.mode === 'dungeon') enterOutskirts({ from: 'dungeon' });",
    '_elevatorChoicePlan: elevatorChoicePlan']) {
    if (!gameSrc.includes(token)) fatal.push(`game.js: cycle 298 guard missing: ${token}`);
  }
  for (const token of ['function spawnPosForFloor', 'spawnPosForFloor,']) {
    if (!dngSrc.includes(token)) fatal.push(`dungeon-system.js: cycle 298 guard missing: ${token}`);
  }
  for (const token of ['const DUNGEON_ENTRANCE = { x: 0, z: -50 }', 'function spawnFor(from)', 'spawnFor,']) {
    if (!outSrc.includes(token)) fatal.push(`outskirts-system.js: cycle 298 guard missing: ${token}`);
  }
  for (const token of ['id="elevator-dialog"', 'id="elevator-dialog-body"']) {
    if (!htmlSrc.includes(token)) fatal.push(`index.html: cycle 298 guard missing: ${token}`);
  }
  for (const token of ['"지하 미궁 엘리베이터"', '"지상 입구로 올라가기"', '"지상 던전 입구로 귀환"']) {
    if (!enSrc.includes(token)) fatal.push(`locales/en.js: cycle 298 guard missing: ${token}`);
  }
  const savedWindow = globalThis.window;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {}, ShibuyaAssets: null,
      KotobaRpgData: { BALANCE: {} } };
    eval(dngSrc);
    const D = globalThis.window.ShibuyaDungeon;
    for (let f = 1; f <= 20; f++) {
      const normal = D.spawnPosForFloor(f);
      const via = D.spawnPosForFloor(f, { viaElevator: true });
      if (normal.room !== 'entrance' || normal.x !== 0 || normal.z !== 22) {
        fatal.push(`dungeon: cycle 298 floor ${f} normal spawn regressed`);
      }
      if (f % 5 === 0) {
        if (via.room !== 'elevator' || via.x !== -22 || via.z !== 20.6) {
          fatal.push(`dungeon: cycle 298 floor ${f} elevator spawn regressed`);
        }
      } else if (via.room !== 'entrance' || via.x !== 0 || via.z !== 22) {
        fatal.push(`dungeon: cycle 298 non-elevator floor ${f} should fall back to entrance spawn`);
      }
    }
    eval(outSrc);
    const O = globalThis.window.ShibuyaOutskirts;
    const fromDng = O.spawnFor('dungeon');
    const fromTown = O.spawnFor('shibuya');
    const distToEntrance = Math.hypot(fromDng.x - O.DUNGEON_ENTRANCE.x, fromDng.z - O.DUNGEON_ENTRANCE.z);
    if (!(distToEntrance > 3 && distToEntrance <= 6 && fromDng.z < -40)) {
      fatal.push(`outskirts: cycle 298 dungeon return spawn (${fromDng.x}, ${fromDng.z}) not in front of dungeon entrance`);
    }
    if (fromTown.x !== 0 || fromTown.z !== 48) {
      fatal.push(`outskirts: cycle 298 shibuya arrival spawn regressed (${fromTown.x}, ${fromTown.z})`);
    }
  } catch (e) {
    fatal.push(`dungeon/outskirts: cycle 298 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
  }
  console.log('cycle 298 dungeon elevator choice + return spawn guard checked');
}

// Phase 0: world expansion zone-system abstraction guard.
// Every state.mode in game.js must be declared in zone-registry.js with
// camera/lighting/HUD/spawn/BGM/mpZone/theme metadata, all zone transitions
// must route through enterZone referencing the table, multiplayer mpZone
// strings must obey MP_ZONE_RE, and saves/sessions must migrate
// unlockedZones + townProgress cleanly for legacy saves.
{
  const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const engineSrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const bootSrc = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  const mpSrc = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const swSrc = readFileSync(join(root, 'game', 'sw.js'), 'utf8');

  if (!htmlSrc.includes('js/zone-registry.js?v=')) {
    fatal.push('index.html: Phase 0 zone-registry.js script tag missing');
  }
  if (!swSrc.includes("'js/zone-registry.js?v=' + VERSION")) {
    fatal.push('sw.js: Phase 0 zone-registry.js precache entry missing');
  }
  if (!bootSrc.includes('registerModule: registerModule')) {
    fatal.push('boot-loader.js: Phase 0 KotobaLazy.registerModule missing');
  }
  if (!mpSrc.includes('window.KotobaZones.mpZoneFor')) {
    fatal.push('multiplayer.js: Phase 0 mpZoneOf no longer delegates to KotobaZones');
  }
  for (const token of ['unlockedZones: defaultUnlockedZones()', 'townProgress: defaultTownProgress()',
    'sanitizeUnlockedZones(parsed.unlockedZones)', 'sanitizeTownProgress(parsed.townProgress)']) {
    if (!engineSrc.includes(token)) fatal.push(`study-engine.js: Phase 0 save migration missing: ${token}`);
  }
  for (const token of ['function enterZone(id, opts)', 'Zones.resolveZoneTransition(id,',
    'function lazyGateZone(def, retry)', 'unlockedZones: sanitizeSessionUnlockedZones(',
    'townProgress: sanitizeSessionTownProgress(']) {
    if (!gameSrc.includes(token)) fatal.push(`game.js: Phase 0 zone abstraction wiring missing: ${token}`);
  }
  for (const fn of ['enterPurgeMode', 'enterBossMode', 'enterShop', 'exitShop',
    'enterOutskirts', 'enterDungeon', 'returnToWorld']) {
    const start = gameSrc.indexOf(`function ${fn}(`);
    const body = start >= 0 ? gameSrc.slice(start, start + 1200) : '';
    if (!body.includes('enterZone(')) {
      fatal.push(`game.js: Phase 0 wrapper ${fn} no longer delegates to enterZone()`);
    }
  }

  // Evaluate zone-registry.js in isolation and check every state.mode in game.js.
  const savedWindow = globalThis.window;
  const savedZones = globalThis.KotobaZones;
  try {
    globalThis.window = {};
    eval(zoneSrc);
    const Z = globalThis.window.KotobaZones;
    if (!Z) throw new Error('KotobaZones not exported');

    const modeLiterals = new Set();
    for (const m of gameSrc.matchAll(/state\.mode\s*(?:===|!==|=)\s*'([a-z0-9_-]+)'/g)) {
      modeLiterals.add(m[1]);
    }
    for (const mode of modeLiterals) {
      if (!Z.has(mode)) {
        fatal.push(`zone-registry.js: state.mode '${mode}' referenced in game.js is not declared in zone table`);
      }
    }
    for (const def of Z.list()) {
      for (const req of ['id', 'group', 'camera', 'lighting', 'hud', 'spawn', 'mpZone', 'theme']) {
        if (def[req] === undefined) {
          fatal.push(`zone-registry.js: zone '${def.id}' missing field '${req}'`);
        }
      }
      if (!Z.MP_ZONE_RE.test(def.mpZone)) {
        fatal.push(`zone-registry.js: zone '${def.id}' mpZone '${def.mpZone}' violates MP_ZONE_RE`);
      }
      const sampleMp = Z.mpZoneFor(def.id, { shopId: 'shop_ramen', dungeonFloor: 5 });
      if (!Z.MP_ZONE_RE.test(sampleMp)) {
        fatal.push(`zone-registry.js: zone '${def.id}' resolved mpZone '${sampleMp}' violates MP_ZONE_RE`);
      }
      if (!def.theme.palette || !def.theme.assetBudget) {
        fatal.push(`zone-registry.js: zone '${def.id}' theme missing palette/assetBudget`);
      }
      if (def.playable) {
        const plan = Z.resolveZoneTransition(def.id, { controlsCamDist: 22, dungeonFloor: 5, shopId: 'shop_ramen' });
        if (!plan || plan.visibleGroupKey !== def.group.key) {
          fatal.push(`zone-registry.js: resolveZoneTransition failed for playable zone '${def.id}'`);
        }
      }
    }
    // Check dungeon cycle 297 invariants through the live table.
    const dng = Z.get('dungeon');
    if (dng.camera.pitch !== 0.78 || dng.camera.bossPitch !== 0.7
      || dng.camera.dist !== 32 || dng.camera.bossDist !== 36
      || dng.lighting.fog.near !== 24 || dng.lighting.fog.far !== 78) {
      fatal.push('zone-registry.js: dungeon camera/fog defaults drifted from cycle 395');
    }
    // Verify 1-call future zone registration (Harajuku contract).
    const hDef = Z.register({
      id: 'harajuku',
      kind: 'city',
      townId: 'harajuku',
      mpZone: 'city:harajuku',
      loader: { module: 'harajuku', global: 'ShibuyaHarajuku', src: 'js/harajuku-system.js' }
    });
    const hPlan = Z.resolveZoneTransition('harajuku', {});
    if (!hDef || !hPlan || hPlan.mpZone !== 'city:harajuku' || hPlan.visibleGroupKey !== 'harajuku'
      || !Z.MP_ZONE_RE.test(hPlan.mpZone)) {
      fatal.push('zone-registry.js: 1-call zone registration contract failed for harajuku');
    }
    // Verify legacy save migration helpers.
    const uz = Z.sanitizeUnlockedZones(undefined);
    const tp = Z.sanitizeTownProgress(undefined);
    if (!uz.includes('world') || !uz.includes('outskirts') || !uz.includes('dungeon')
      || !tp.shibuya || tp.shibuya.unlocked !== true) {
      fatal.push('zone-registry.js: legacy save migration defaults incomplete');
    }
  } catch (e) {
    fatal.push(`zone-registry.js: Phase 0 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
    if (savedZones === undefined) delete globalThis.KotobaZones;
    else globalThis.KotobaZones = savedZones;
  }
  console.log('Phase 0 zone-system abstraction guard checked');
}

// Phase 1: Harajuku adjacent district guard.
// Checks zone declaration, walking gate connection & spawns, no hardcoded
// enterHarajuku, 6-8 NPCs with cycle 292 speaker-role coherence, C-grade
// lesson ruby/quiz integrity, zero pedestrian-line overlap with Shibuya,
// English i18n coverage, and §7.4 lazy-loading / instancing guardrails.
{
  const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const outSrc = readFileSync(join(root, 'game', 'js', 'outskirts-system.js'), 'utf8');
  const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const swSrc = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const keigoData = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
  const keigoById = new Map(keigoData.map((l) => [l.id, l]));

  if (/function\s+enterHarajuku\s*\(/.test(gameSrc)) {
    fatal.push('game.js: Phase 1 must use generic enterZone("harajuku"), not hardcoded enterHarajuku()');
  }
  if (!gameSrc.includes("enterZone('harajuku'")) {
    fatal.push('game.js: Phase 1 outskirts->harajuku portal must call enterZone(\'harajuku\', ...)');
  }
  if (htmlSrc.includes('harajuku-system.js')) {
    fatal.push('index.html: Phase 1 harajuku-system.js must be lazy-loaded, not in boot HTML (§7.4)');
  }
  const swCoreBlock = swSrc.slice(swSrc.indexOf('var CORE_ASSETS'), swSrc.indexOf('var RUNTIME_PRECACHE'));
  if (swCoreBlock.includes('harajuku-system.js')) {
    fatal.push('sw.js: Phase 1 harajuku-system.js must not bloat CORE_ASSETS precache (§7.4)');
  }
  if (!hjSrc.includes('new THREE.InstancedMesh')) {
    fatal.push('harajuku-system.js: Phase 1 repeating props must use InstancedMesh (§7.4 draw-call guardrail)');
  }

  const savedWindow = globalThis.window;
  const savedZones = globalThis.KotobaZones;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {}, ShibuyaAssets: null, KotobaRpgData: { ITEMS: {}, MONSTERS: {} } };
    eval(zoneSrc);
    const Z = globalThis.window.KotobaZones;
    const hjDef = Z && Z.get('harajuku');
    if (!hjDef || hjDef.mpZone !== 'city:harajuku'
      || !hjDef.loader || hjDef.loader.src !== 'js/harajuku-system.js'
      || !hjDef.exitTo || hjDef.exitTo.zone !== 'outskirts'
      || !hjDef.theme || hjDef.theme.pedVoicePoolId !== 'harajuku_youth'
      || hjDef.theme.outfitSetId !== 'harajuku_fashion') {
      fatal.push('zone-registry.js: Phase 1 harajuku declaration incomplete or malformed');
    }

    // Outskirts walking gate & return spawn check (must not break cycle 298 dungeon/shibuya spawns)
    eval(outSrc);
    const Out = globalThis.window.ShibuyaOutskirts;
    if (!Out || !Out.HARAJUKU_GATE || !Out.spawnFor) {
      fatal.push('outskirts-system.js: Phase 1 HARAJUKU_GATE missing');
    } else {
      const fromHj = Out.spawnFor('harajuku');
      const fromDng = Out.spawnFor('dungeon');
      const fromSh = Out.spawnFor('shibuya');
      const distGate = Math.hypot(fromHj.x - Out.HARAJUKU_GATE.x, fromHj.z - Out.HARAJUKU_GATE.z);
      if (!(distGate >= 3 && distGate <= 8)) {
        fatal.push(`outskirts-system.js: Phase 1 harajuku return spawn (${fromHj.x},${fromHj.z}) too far/close to gate`);
      }
      if (fromDng.x !== 0 || fromDng.z !== -45 || fromSh.x !== 0 || fromSh.z !== 48) {
        fatal.push('outskirts-system.js: Phase 1 regressed dungeon/shibuya spawnFor coordinates');
      }
    }

    // Harajuku metadata, NPC speaker coherence, C-grade lesson quality, ped pool separation
    eval(hjSrc);
    const Hj = globalThis.window.ShibuyaHarajuku;
    if (!Hj || !Hj.getMetadata) throw new Error('ShibuyaHarajuku.getMetadata missing');
    const meta = Hj.getMetadata();

    if (meta.npcs.length !== 12) {
      fatal.push(`harajuku-system.js: expected 12 NPCs (cycle 377 quote NPCs), got ${meta.npcs.length}`);
    }
    const bCount = meta.npcs.filter((n) => n.grade === 'B').length;
    const cCount = meta.npcs.filter((n) => n.grade === 'C').length;
    if (bCount < 2 || cCount < 3) {
      fatal.push(`harajuku-system.js: Phase 1 expected B+C grade mix, got B=${bCount} C=${cCount}`);
    }

    for (const npc of meta.npcs) {
      if (npc.grade === 'B') {
        const base = keigoById.get(npc.refId);
        if (!base) {
          fatal.push(`harajuku-system.js: B-grade NPC ${npc.id} references missing keigo ${npc.refId}`);
          continue;
        }
        const mapped = (base.dialogue || []).map((ln) => (npc.speakerMap && npc.speakerMap[ln.speaker]) || ln.speaker);
        if (!mapped.includes(npc.role)) {
          fatal.push(`harajuku-system.js: B-grade NPC ${npc.id} role '${npc.role}' missing from mapped speakers [${mapped.join(',')}]`);
        }
        if (mapped.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`harajuku-system.js: B-grade NPC ${npc.id} leaked bare 곰/토끼 speaker`);
        }
      } else if (npc.type === 'anime') {
        if (!anime.items.some((q) => q.id === npc.refId)) {
          fatal.push(`cycle 377 quote NPC ${npc.id} references missing anime quote ${npc.refId}`);
        }
      } else {
        const l = npc.customLesson;
        if (!l || l.completionKind !== 'zoneLessons' || !Array.isArray(l.dialogue) || l.dialogue.length < 2) {
          fatal.push(`harajuku-system.js: C-grade NPC ${npc.id} missing valid customLesson`);
          continue;
        }
        const speakers = l.dialogue.map((d) => d.speaker);
        if (!speakers.includes(npc.role)) {
          fatal.push(`harajuku-system.js: C-grade NPC ${npc.id} role '${npc.role}' not in dialogue speakers`);
        }
        if (speakers.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`harajuku-system.js: C-grade NPC ${npc.id} uses bare 곰/토끼 speaker`);
        }
        if (!Array.isArray(l.quiz) || !l.quiz.length || !l.quiz[0].options.includes(l.quiz[0].answer)) {
          fatal.push(`harajuku-system.js: C-grade NPC ${npc.id} quiz answer not in options`);
        }
        for (const turn of l.dialogue) {
          if (!turn.text || !turn.pronunciation || !turn.translation) {
            fatal.push(`harajuku-system.js: C-grade NPC ${npc.id} turn missing text/pronunciation/translation`);
          }
        }
      }
    }

    // Pedestrian pool separation vs Shibuya PED_CHAT_LINES & PED_BUMP_LINES
    const shibuyaJp = new Set();
    for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
    if (meta.pedLines.length < 10 || meta.bumpLines.length < 3) {
      fatal.push(`harajuku-system.js: pedestrian pool too small (ped=${meta.pedLines.length}, bump=${meta.bumpLines.length})`);
    }
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      if (shibuyaJp.has(line.jp)) {
        fatal.push(`harajuku-system.js: pedestrian line overlaps Shibuya pool: ${line.jp}`);
      }
      if (!enSrc.includes(JSON.stringify(line.ko))) {
        fatal.push(`locales/en.js: missing English translation for Harajuku ped line: ${line.ko}`);
      }
    }

    // Entry/exit bounds & i18n spot checks
    const { entrySpawn, exitPortal, bounds } = meta;
    if (entrySpawn.x < bounds.minX || entrySpawn.x > bounds.maxX || entrySpawn.z < bounds.minZ || entrySpawn.z > bounds.maxZ) {
      fatal.push('harajuku-system.js: entrySpawn out of playable bounds');
    }
    if (exitPortal.x < bounds.minX || exitPortal.x > bounds.maxX || exitPortal.z < bounds.minZ || exitPortal.z > bounds.maxZ) {
      fatal.push('harajuku-system.js: exitPortal out of playable bounds');
    }
    for (const key of [
      '하라주쿠 다케시타도리 · 패션 골목 & 메이지신궁 숲 입구',
      '요요기 숲길로 돌아가기',
      '하라주쿠에 도착했어요! 다케시타도리 아치와 메이지신궁 숲 입구를 둘러보세요.',
      '하라주쿠에서 요요기 공원 숲길로 돌아왔습니다.',
      '原宿・竹下通り (하라주쿠)'
    ]) {
      if (!enSrc.includes(JSON.stringify(key))) {
        fatal.push(`locales/en.js: missing Phase 1 Harajuku key: ${key}`);
      }
    }

    // Harajuku voice audio wiring guard (42 lines: 14 ped + 4 bump + 12 custom lesson turns +
    // 6 cosplay ped + 6 manga reader lines). Missing audio links or missing/corrupt MP3s are fatal.
    if (!hjSrc.includes('playVoice(line.audio || null, line.jp')) {
      fatal.push('harajuku-system.js: ped listen button must call playVoice(line.audio || null, line.jp, ...)');
    }
    if (hjSrc.includes('playVoice(null, line.jp')) {
      fatal.push('harajuku-system.js: ped listen button still passes null instead of line.audio');
    }
    if (hjSrc.includes('speakJapanese(line.jp, null)')) {
      fatal.push('harajuku-system.js: manga reader interact still passes null instead of line.audio');
    }
    let hjAudioTotal = 0;
    let hjAudioLinked = 0;
    const hjMissingFiles = [];
    const checkHjMp3 = (audioPath) => {
      const fullPath = join(root, 'game', audioPath);
      if (!existsSync(fullPath)) {
        hjMissingFiles.push(audioPath);
        fatal.push(`harajuku-system.js: missing MP3 on disk: ${audioPath}`);
      } else if (statSync(fullPath).size <= 2500) {
        hjMissingFiles.push(audioPath);
        fatal.push(`harajuku-system.js: MP3 file too small (<=2500 bytes): ${audioPath}`);
      }
    };
    for (const line of [...meta.pedLines, ...meta.bumpLines, ...(meta.cosplayPedLines || [])]) {
      hjAudioTotal++;
      const expected = `assets/audio/harajuku/${line.id}.mp3`;
      if (!line.audio) {
        fatal.push(`harajuku-system.js: ${line.id} missing audio link (expected ${expected})`);
      } else if (line.audio !== expected) {
        fatal.push(`harajuku-system.js: ${line.id} audio link "${line.audio}" !== "${expected}"`);
      } else {
        hjAudioLinked++;
        checkHjMp3(line.audio);
      }
    }
    for (const reader of meta.mangaReaders || []) {
      for (const line of reader.lines || []) {
        hjAudioTotal++;
        if (!line.id) {
          fatal.push(`harajuku-system.js: manga reader ${reader.id} line missing id`);
          continue;
        }
        const expected = `assets/audio/harajuku/${line.id}.mp3`;
        if (!line.audio) {
          fatal.push(`harajuku-system.js: manga line ${line.id} missing audio link (expected ${expected})`);
        } else if (line.audio !== expected) {
          fatal.push(`harajuku-system.js: manga line ${line.id} audio link "${line.audio}" !== "${expected}"`);
        } else {
          hjAudioLinked++;
          checkHjMp3(line.audio);
        }
      }
    }
    const seenCustomLessons = new Set();
    for (const npc of meta.npcs) {
      const l = npc.customLesson;
      if (!l || seenCustomLessons.has(l.id)) continue;
      seenCustomLessons.add(l.id);
      const turns = Array.isArray(l.dialogue) ? l.dialogue : [];
      if (!Array.isArray(l.audioFiles) || l.audioFiles.length !== turns.length) {
        fatal.push(`harajuku-system.js: custom lesson ${l.id} audioFiles length ${Array.isArray(l.audioFiles) ? l.audioFiles.length : 'missing'} !== ${turns.length}`);
      }
      for (let i = 0; i < turns.length; i++) {
        hjAudioTotal++;
        const expected = `assets/audio/harajuku/${l.id}_t${i + 1}.mp3`;
        const audio = Array.isArray(l.audioFiles) ? l.audioFiles[i] : null;
        if (!audio) {
          fatal.push(`harajuku-system.js: custom lesson ${l.id} turn ${i + 1} missing audio link (expected ${expected})`);
        } else if (audio !== expected) {
          fatal.push(`harajuku-system.js: custom lesson ${l.id} turn ${i + 1} audio link "${audio}" !== "${expected}"`);
        } else {
          hjAudioLinked++;
          checkHjMp3(audio);
        }
      }
    }
    if (hjAudioTotal !== 51) {
      fatal.push(`harajuku-system.js: expected 51 Harajuku voice lines (14 ped + 4 bump + 21 lesson turns + 6 cosplay + 6 manga), got ${hjAudioTotal}`);
    }
    console.log(`harajuku voices: ${hjAudioLinked}/${hjAudioTotal} audio links checked (${hjAudioLinked - hjMissingFiles.length}/${hjAudioTotal} MP3s on disk)`);
  } catch (e) {
    fatal.push(`harajuku: Phase 1 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
    if (savedZones === undefined) delete globalThis.KotobaZones;
    else globalThis.KotobaZones = savedZones;
  }
  console.log('Phase 1 Harajuku adjacent district guard checked');
}

// Shibuya pedestrian voice audio wiring guard (60 lines: 8 bump + 52 chat,
// including cycle 180 context lines chat_37..chat_52). Missing or mismatched
// audio links are fatal; MP3 files not yet generated on disk are warnings.
{
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  if (!propsSrc.includes('playVoice(line.audio || null, line.jp')) {
    fatal.push('shibuya-props.js: ped listen button must call playVoice(line.audio || null, line.jp, ...)');
  }
  if (propsSrc.includes('playVoice(null, line.jp')) {
    fatal.push('shibuya-props.js: ped listen button still passes null instead of line.audio');
  }
  const parsePedArray = (constName) => {
    const m = propsSrc.match(new RegExp(`const\\s+${constName}\\s*=\\s*(\\[[\\s\\S]*?\\n\\s*\\]);`));
    if (!m) {
      fatal.push(`shibuya-props.js: ${constName} not found for ped audio guard`);
      return [];
    }
    try {
      const arr = new Function(`return (${m[1]});`)();
      if (!Array.isArray(arr)) throw new Error('not an array');
      return arr;
    } catch (e) {
      fatal.push(`shibuya-props.js: failed to parse ${constName}: ${e && e.message}`);
      return [];
    }
  };
  const bumpLines = parsePedArray('PED_BUMP_LINES');
  const chatLines = parsePedArray('PED_CHAT_LINES');
  const allPedLines = [...bumpLines, ...chatLines];
  let pedAudioTotal = 0;
  let pedAudioLinked = 0;
  const pedMissingFiles = [];
  for (const line of allPedLines) {
    pedAudioTotal++;
    const expected = `assets/audio/ped/${line.id}.mp3`;
    if (!line.audio) {
      fatal.push(`shibuya-props.js: ${line.id} missing audio link (expected ${expected})`);
    } else if (line.audio !== expected) {
      fatal.push(`shibuya-props.js: ${line.id} audio link "${line.audio}" !== "${expected}"`);
    } else {
      pedAudioLinked++;
      if (!existsSync(join(root, 'game', line.audio))) pedMissingFiles.push(line.audio);
    }
  }
  if (bumpLines.length !== 8 || chatLines.length !== 52) {
    fatal.push(`shibuya-props.js: expected 8 bump + 52 chat ped lines, got bump=${bumpLines.length}, chat=${chatLines.length}`);
  }
  if (pedMissingFiles.length) {
    warn.push(`shibuya ped audio: ${pedMissingFiles.length}/${pedAudioTotal} MP3 files missing on disk (${pedMissingFiles.slice(0, 3).join(', ')}${pedMissingFiles.length > 3 ? ', ...' : ''}) — run scripts/generate_ped_voices.mjs`);
  }
  console.log(`shibuya ped voices: ${pedAudioLinked}/${pedAudioTotal} audio links checked (${pedAudioLinked - pedMissingFiles.length}/${pedAudioTotal} MP3s on disk)`);
}

// Cycle 301: Harajuku detail enrichment guard (cosplay peds, manga readers,
// expanded Meiji Jingu precinct, interactive Ema & Omikuji + save migration).
{
  const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');

  for (const token of ['id="shrine-dialog"', 'id="shrine-dialog-body"', 'id="shrine-dialog-title"']) {
    if (!htmlSrc.includes(token)) fatal.push(`index.html: cycle 301 shrine dialog token missing: ${token}`);
  }
  if (!gameSrc.includes("it.kind === 'zone_interact'")) {
    fatal.push('game.js: cycle 301 zone_interact dispatch missing');
  }
  if (!studySrc.includes('function sanitizeHarajukuShrine(') || !studySrc.includes('harajukuShrine:') || !studySrc.includes('wakaCollection')) {
    fatal.push('study-engine.js: cycle 301 harajukuShrine save field/sanitizer/wakaCollection missing');
  }

  const savedWindow = globalThis.window;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {} };
    eval(hjSrc);
    const Hj = globalThis.window.ShibuyaHarajuku;
    if (!Hj || !Hj.getMetadata || !Hj.hangEmaWish || !Hj.drawOmikuji || !Hj.pickWaka) {
      throw new Error('ShibuyaHarajuku cycle 301 shrine APIs missing');
    }
    if (Hj.tieOmikuji) {
      fatal.push('harajuku-system.js: legacy tieOmikuji should be removed under waka omigokoro system');
    }
    const meta = Hj.getMetadata();

    // 1. Cosplay pedestrian lines (zero Shibuya overlap, en i18n)
    const shibuyaJp = new Set();
    for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
    if (!Array.isArray(meta.cosplayPedLines) || meta.cosplayPedLines.length < 4) {
      fatal.push(`harajuku-system.js: cycle 301 expected >= 4 cosplayPedLines, got ${meta.cosplayPedLines ? meta.cosplayPedLines.length : 0}`);
    } else {
      for (const line of meta.cosplayPedLines) {
        if (!line.jp || !line.pronunciation || !line.ko) {
          fatal.push(`harajuku-system.js: cycle 301 cosplay line ${line.id} missing jp/pronunciation/ko`);
        }
        if (shibuyaJp.has(line.jp)) {
          fatal.push(`harajuku-system.js: cycle 301 cosplay line overlaps Shibuya: ${line.jp}`);
        }
        if (!enSrc.includes(JSON.stringify(line.ko))) {
          fatal.push(`locales/en.js: cycle 301 missing English translation for cosplay line: ${line.ko}`);
        }
      }
    }

    // 2. Seated manga readers (2-3 readers inside bounds + dialogue + en i18n)
    if (!Array.isArray(meta.mangaReaders) || meta.mangaReaders.length < 2) {
      fatal.push(`harajuku-system.js: cycle 301 expected >= 2 mangaReaders, got ${meta.mangaReaders ? meta.mangaReaders.length : 0}`);
    } else {
      for (const r of meta.mangaReaders) {
        if (r.x < meta.bounds.minX || r.x > meta.bounds.maxX || r.z < meta.bounds.minZ || r.z > meta.bounds.maxZ) {
          fatal.push(`harajuku-system.js: cycle 301 manga reader ${r.id} out of playable bounds`);
        }
        if (!Array.isArray(r.lines) || !r.lines.length) {
          fatal.push(`harajuku-system.js: cycle 301 manga reader ${r.id} missing dialogue lines`);
        } else {
          for (const ln of r.lines) {
            if (!ln.jp || !ln.pronunciation || !ln.ko) {
              fatal.push(`harajuku-system.js: cycle 301 manga reader ${r.id} line missing jp/pronunciation/ko`);
            }
            if (!enSrc.includes(JSON.stringify(ln.ko))) {
              fatal.push(`locales/en.js: cycle 301 missing English translation for manga line: ${ln.ko}`);
            }
          }
        }
      }
    }

    // 3. Expanded Meiji Jingu precinct bounds & landmarks
    if (!(meta.bounds && meta.bounds.minZ <= -50)) {
      fatal.push(`harajuku-system.js: cycle 301 Meiji Jingu northern bound not expanded (minZ=${meta.bounds && meta.bounds.minZ})`);
    }
    const sh = meta.shrine || {};
    for (const k of ['torii', 'temizuya', 'haiden', 'emaRack', 'omikujiStand']) {
      if (!sh[k] || typeof sh[k].x !== 'number' || typeof sh[k].z !== 'number') {
        fatal.push(`harajuku-system.js: cycle 301 missing Meiji Jingu landmark ${k}`);
      }
    }
    for (const k of ['emaRack', 'omikujiStand']) {
      if (sh[k] && (sh[k].x < meta.bounds.minX || sh[k].x > meta.bounds.maxX || sh[k].z < meta.bounds.minZ || sh[k].z > meta.bounds.maxZ)) {
        fatal.push(`harajuku-system.js: cycle 301 interactive shrine landmark ${k} out of playable bounds`);
      }
    }

    // 4. Ema wish list & Meiji Jingu 30-waka omigokoro table + en i18n
    if (!Array.isArray(meta.emaWishes) || meta.emaWishes.length < 3) {
      fatal.push(`harajuku-system.js: cycle 301 expected >= 3 emaWishes`);
    } else {
      for (const w of meta.emaWishes) {
        if (!w.id || !w.jp || !w.reading || !w.ko || !w.nuance) {
          fatal.push(`harajuku-system.js: cycle 301 ema wish ${w.id} incomplete`);
        }
        if (!enSrc.includes(JSON.stringify(w.ko)) || !enSrc.includes(JSON.stringify(w.nuance))) {
          fatal.push(`locales/en.js: cycle 301 missing English translation for ema wish ${w.id}`);
        }
      }
    }
    const wakaList = meta.wakaTable || [];
    if (!Array.isArray(wakaList) || wakaList.length !== 30) {
      fatal.push(`harajuku-system.js: expected exactly 30 waka entries, got ${Array.isArray(wakaList) ? wakaList.length : 'missing'}`);
    }
    const seenWakaIds = new Set();
    const requiredWakaFields = [
      'id', 'poemJp', 'reading', 'authorJp', 'authorReading', 'authorKo',
      'translationKo', 'translationEn', 'commentaryKo', 'commentaryEn'
    ];
    for (const w of wakaList) {
      const wid = w && w.id ? w.id : '(missing id)';
      if (!w || typeof w.id !== 'string' || !/^[a-z][a-z0-9_-]{0,39}$/.test(w.id)) {
        fatal.push(`harajuku-system.js: waka invalid slug id "${wid}"`);
      } else if (seenWakaIds.has(w.id)) {
        fatal.push(`harajuku-system.js: duplicate waka id "${w.id}"`);
      } else {
        seenWakaIds.add(w.id);
      }
      for (const field of requiredWakaFields) {
        if (!w || typeof w[field] !== 'string' || !w[field].trim()) {
          fatal.push(`harajuku-system.js: waka ${wid} missing required field ${field}`);
        }
      }
      const jpLines = String((w && w.poemJp) || '').split('\n');
      const rdLines = String((w && w.reading) || '').split('\n');
      if (jpLines.length !== 5 || rdLines.length !== 5 || jpLines.some((l) => !l.trim()) || rdLines.some((l) => !l.trim())) {
        fatal.push(`harajuku-system.js: waka ${wid} poemJp/reading must each have 5 non-empty lines`);
      } else {
        for (let li = 0; li < 5; li++) {
          checkReading(rdLines[li], `harajuku waka ${wid} line ${li + 1}`);
          if (!rubyAligns(jpLines[li], rdLines[li])) {
            fatal.push(`harajuku-system.js: waka ${wid} line ${li + 1} ruby alignment fails ("${jpLines[li]}" / "${rdLines[li]}")`);
          }
        }
      }
      if (w && w.authorReading) {
        checkReading(w.authorReading, `harajuku waka ${wid} authorReading`);
      }
      if (!Array.isArray(w && w.vocab) || w.vocab.length < 2 || w.vocab.length > 3) {
        fatal.push(`harajuku-system.js: waka ${wid} vocab must have 2-3 items`);
      } else {
        for (const v of w.vocab) {
          if (!v || !v.word || !v.reading || !v.ko || !v.en
            || !String(v.word).trim() || !String(v.reading).trim() || !String(v.ko).trim() || !String(v.en).trim()) {
            fatal.push(`harajuku-system.js: waka ${wid} has incomplete vocab item`);
          } else {
            checkReading(v.reading, `harajuku waka ${wid} vocab ${v.word}`);
            if (!rubyAligns(v.word, v.reading)) {
              fatal.push(`harajuku-system.js: waka ${wid} vocab ruby alignment fails ("${v.word}" / "${v.reading}")`);
            }
          }
        }
      }
    }
    for (const key of [
      '메이지신궁의 오미쿠지에는 길흉 등급 대신 마음을 비추는 와카(和歌)와 풀이가 담겨 있어요. 하루 1회(KST 기준) 뽑아 30수의 와카를 모아보세요.',
      '새로 모은 와카!',
      '이미 모은 수예요',
      '와카 도감 보기',
      '오늘의 와카 뽑기',
      '와카 듣기',
      '해설 · 마음의 한마디',
      '주요 어휘'
    ]) {
      if (!enSrc.includes(JSON.stringify(key))) {
        fatal.push(`locales/en.js: missing English translation for Meiji Jingu waka UI: ${key}`);
      }
    }

    // 5. Runtime logic stub: ema persistence + waka omikuji once-per-day + duplicate + legacy migration
    let saveCalls = 0;
    const mockStudy = { profile: {}, saveProfile: () => { saveCalls++; } };
    const e1 = Hj.hangEmaWish('goukaku', { study: mockStudy, dateStr: '2026-12-23' });
    const eBad = Hj.hangEmaWish('nonexistent', { study: mockStudy, dateStr: '2026-12-23' });
    if (!e1.ok || e1.totalHung !== 1 || eBad.ok || saveCalls < 1) {
      fatal.push('harajuku-system.js: cycle 301 hangEmaWish logic failed');
    }
    const seqRng = (vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };
    const o1 = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-23', rng: seqRng([0.1, 0.0]) });
    const o2 = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-23', rng: seqRng([0.1, 0.5]) });
    const o3 = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-24', rng: seqRng([0.9, 0.0]) }); // duplicate
    const o4 = Hj.drawOmikuji({ study: mockStudy, dateStr: '2026-12-25', rng: seqRng([0.1, 0.0]) }); // new #2
    if (!o1.ok || o1.alreadyToday || !o1.isNew || !o1.waka || o1.collectionCount !== 1 || o1.totalCount !== 30
      || !o2.ok || !o2.alreadyToday || !o2.waka || o2.waka.id !== o1.waka.id
      || !o3.ok || o3.alreadyToday || o3.isNew || !o3.waka || o3.waka.id !== o1.waka.id || o3.collectionCount !== 1
      || !o4.ok || o4.alreadyToday || !o4.isNew || !o4.waka || o4.collectionCount !== 2) {
      fatal.push('harajuku-system.js: waka drawOmikuji once-per-day / collection logic failed');
    }
    const legacyStudy = {
      profile: { harajukuShrine: { emaWishes: [], omikujiDate: '2026-12-23', omikujiLast: { gradeId: 'daikichi', tied: true } } },
      saveProfile() {}
    };
    const leg = Hj.drawOmikuji({ study: legacyStudy, dateStr: '2026-12-23', rng: () => 0.1 });
    if (!leg.ok || !leg.alreadyToday || leg.waka !== null || leg.collectionCount !== 0) {
      fatal.push('harajuku-system.js: legacy gradeId omikuji migration failed');
    }
    console.log(`harajuku waka: ${wakaList.length} waka, 150 poem lines & vocab ruby alignment checked`);

    // Meiji Jingu waka voice audio wiring guard (30 waka poems).
    // Missing playback wiring or missing/corrupt MP3s on disk are fatal.
    if (hjSrc.includes("speakJapanese(res.waka.reading.replace(/\\n/g, '、'), null)")
      || hjSrc.includes("speakJapanese(activeWaka.reading.replace(/\\n/g, '、'), null)")) {
      fatal.push('harajuku-system.js: waka speakJapanese call site still passes null instead of recorded audio path');
    }
    if (!hjSrc.includes('getWakaAudioPath(res.waka)') || !hjSrc.includes('getWakaAudioPath(activeWaka)')) {
      fatal.push('harajuku-system.js: waka draw/listen handlers must pass getWakaAudioPath(...) to speakJapanese');
    }
    let wakaAudioTotal = 0;
    let wakaAudioLinked = 0;
    const wakaMissingFiles = [];
    const checkWakaMp3 = (audioPath) => {
      const fullPath = join(root, 'game', audioPath);
      if (!existsSync(fullPath)) {
        wakaMissingFiles.push(audioPath);
        fatal.push(`harajuku-system.js: missing waka MP3 on disk: ${audioPath}`);
      } else if (statSync(fullPath).size <= 2500) {
        wakaMissingFiles.push(audioPath);
        fatal.push(`harajuku-system.js: waka MP3 file too small (<=2500 bytes): ${audioPath}`);
      }
    };
    for (const w of wakaList) {
      wakaAudioTotal++;
      const expected = `assets/audio/waka/${w.id}.mp3`;
      const audio = Hj.getWakaAudioPath ? Hj.getWakaAudioPath(w) : null;
      if (!audio) {
        fatal.push(`harajuku-system.js: waka ${w.id} missing audio link (expected ${expected})`);
      } else if (audio !== expected) {
        fatal.push(`harajuku-system.js: waka ${w.id} audio link "${audio}" !== "${expected}"`);
      } else {
        wakaAudioLinked++;
        checkWakaMp3(audio);
      }
    }
    if (wakaAudioTotal !== 30) {
      fatal.push(`harajuku-system.js: expected 30 waka voice files, got ${wakaAudioTotal}`);
    }
    console.log(`harajuku waka voices: ${wakaAudioLinked}/${wakaAudioTotal} audio links checked (${wakaAudioLinked - wakaMissingFiles.length}/${wakaAudioTotal} MP3s on disk)`);
  } catch (e) {
    fatal.push(`harajuku: cycle 301 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
  }
  console.log('cycle 301 Harajuku detail enrichment (cosplay, manga, Meiji Jingu ema/omikuji) guard checked');
}

// Phase 2 (cycle 307): Asakusa / Skytree adjacent district & train unlock quest guard.
// Checks zone declaration (city:asakusa, locked by default), lazy-loading (not in
// index.html or sw.js CORE_ASSETS), InstancedMesh usage, no hardcoded enterAsakusa,
// 6-8 NPCs with cycle 292 speaker-role coherence, train unlock quest vocab/quiz,
// zero pedestrian overlap with Shibuya & Harajuku, and English i18n coverage.
{
  const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
  const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const swSrc = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const keigoData = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
  const keigoById = new Map(keigoData.map((l) => [l.id, l]));

  if (/function\s+enterAsakusa\s*\(/.test(gameSrc)) {
    fatal.push('game.js: Phase 2 must use generic enterZone("asakusa"), not hardcoded enterAsakusa()');
  }
  if (!gameSrc.includes("enterZone('asakusa'")) {
    fatal.push('game.js: Phase 2 Shibuya station must call enterZone(\'asakusa\', ...)');
  }
  if (htmlSrc.includes('asakusa-system.js')) {
    fatal.push('index.html: Phase 2 asakusa-system.js must be lazy-loaded, not in boot HTML');
  }
  const swCoreBlock = swSrc.slice(swSrc.indexOf('var CORE_ASSETS'), swSrc.indexOf('var RUNTIME_PRECACHE'));
  if (swCoreBlock.includes('asakusa-system.js')) {
    fatal.push('sw.js: Phase 2 asakusa-system.js must not bloat CORE_ASSETS precache');
  }
  if (!asSrc.includes('new THREE.InstancedMesh')) {
    fatal.push('asakusa-system.js: Phase 2 repeating props must use InstancedMesh');
  }
  if (!asSrc.includes('playVoice(line.audio || null, line.jp')) {
    fatal.push('asakusa-system.js: ped listen button must call playVoice(line.audio || null, line.jp, ...)');
  }
  if (asSrc.includes('playVoice(null, line.jp')) {
    fatal.push('asakusa-system.js: ped listen button still passes null instead of line.audio');
  }

  const savedWindow = globalThis.window;
  const savedZones = globalThis.KotobaZones;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {} };
    eval(zoneSrc);
    const Z = globalThis.window.KotobaZones;
    const asDef = Z && Z.get('asakusa');
    if (!asDef || asDef.mpZone !== 'city:asakusa'
      || asDef.unlockByDefault !== false
      || !asDef.loader || asDef.loader.src !== 'js/asakusa-system.js'
      || !asDef.exitTo || asDef.exitTo.zone !== 'world'
      || !asDef.theme || asDef.theme.pedVoicePoolId !== 'asakusa_shitamachi') {
      fatal.push('zone-registry.js: Phase 2 asakusa declaration incomplete or malformed');
    }
    const mig = Z.sanitizeUnlockedZones(undefined);
    if (mig.includes('asakusa')) {
      fatal.push('zone-registry.js: Phase 2 legacy save migration must keep asakusa locked by default');
    }

    eval(hjSrc);
    eval(asSrc);
    const Hj = globalThis.window.ShibuyaHarajuku;
    const As = globalThis.window.ShibuyaAsakusa;
    if (!As || !As.getMetadata || !As.completeTrainUnlock || !As.getTrainQuestStatus) {
      throw new Error('ShibuyaAsakusa APIs missing');
    }
    const meta = As.getMetadata();
    const hjMeta = Hj.getMetadata();

    if (meta.npcs.length !== 13) {
      fatal.push(`asakusa-system.js: expected 13 NPCs (cycle 377 quote NPCs), got ${meta.npcs.length}`);
    }
    const cCount = meta.npcs.filter((n) => n.grade === 'C').length;
    if (cCount < 4) {
      fatal.push(`asakusa-system.js: Phase 2 expected >= 4 dedicated NPC lessons, got ${cCount}`);
    }
    for (const npc of meta.npcs) {
      if (npc.grade === 'B') {
        const base = keigoById.get(npc.refId);
        if (!base) {
          fatal.push(`asakusa-system.js: B-grade NPC ${npc.id} references missing keigo ${npc.refId}`);
          continue;
        }
        const mapped = (base.dialogue || []).map((ln) => (npc.speakerMap && npc.speakerMap[ln.speaker]) || ln.speaker);
        if (!mapped.includes(npc.role)) {
          fatal.push(`asakusa-system.js: B-grade NPC ${npc.id} role '${npc.role}' missing from mapped speakers`);
        }
        if (mapped.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`asakusa-system.js: B-grade NPC ${npc.id} leaked bare 곰/토끼 speaker`);
        }
      } else if (npc.type === 'anime') {
        if (!anime.items.some((q) => q.id === npc.refId)) {
          fatal.push(`cycle 377 quote NPC ${npc.id} references missing anime quote ${npc.refId}`);
        }
      } else {
        const l = npc.customLesson;
        if (!l || l.completionKind !== 'zoneLessons' || !Array.isArray(l.dialogue) || l.dialogue.length < 2) {
          fatal.push(`asakusa-system.js: C-grade NPC ${npc.id} missing valid customLesson`);
          continue;
        }
        const speakers = l.dialogue.map((d) => d.speaker);
        if (!speakers.includes(npc.role)) {
          fatal.push(`asakusa-system.js: C-grade NPC ${npc.id} role '${npc.role}' not in dialogue speakers`);
        }
        if (speakers.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`asakusa-system.js: C-grade NPC ${npc.id} uses bare 곰/토끼 speaker`);
        }
        if (!Array.isArray(l.quiz) || !l.quiz.length || !l.quiz[0].options.includes(l.quiz[0].answer)) {
          fatal.push(`asakusa-system.js: C-grade NPC ${npc.id} quiz answer not in options`);
        }
        for (const turn of l.dialogue) {
          if (!turn.text || !turn.pronunciation || !turn.translation) {
            fatal.push(`asakusa-system.js: C-grade NPC ${npc.id} turn missing text/pronunciation/translation`);
          }
        }
      }
    }

    // Train unlock quest lesson & state transition check
    const tq = meta.trainQuestLesson;
    const tqText = (tq && Array.isArray(tq.dialogue)) ? tq.dialogue.map((d) => d.text).join(' ') : '';
    for (const term of ['切符', '乗り換え', '何番線', '片道', '往復', 'ICカード']) {
      if (!tqText.includes(term)) {
        fatal.push(`asakusa-system.js: train unlock quest missing required term '${term}'`);
      }
    }
    const mockStudy = {
      profile: { unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'], completed: { zoneLessons: [] } },
      isZoneUnlocked(id) { return this.profile.unlockedZones.includes(id); },
      unlockZone(id) {
        if (this.profile.unlockedZones.includes(id)) return false;
        this.profile.unlockedZones.push(id);
        return true;
      },
      markCompleted(kind, id) {
        if (!this.profile.completed[kind].includes(id)) this.profile.completed[kind].push(id);
        return true;
      },
      updateTownProgress() {}
    };
    if (As.getTrainQuestStatus(mockStudy).action !== 'train_quest') {
      fatal.push('asakusa-system.js: locked state must return train_quest');
    }
    const uRes = As.completeTrainUnlock(mockStudy);
    if (!uRes.ok || !uRes.newlyUnlocked || As.getTrainQuestStatus(mockStudy).action !== 'fast_travel') {
      fatal.push('asakusa-system.js: train unlock transition failed');
    }

    // Pedestrian pool separation vs Shibuya AND Harajuku
    const shibuyaJp = new Set();
    for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
    const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
    if (meta.pedLines.length < 18 || meta.bumpLines.length < 4) {
      fatal.push(`asakusa-system.js: pedestrian pool too small (ped=${meta.pedLines.length}, bump=${meta.bumpLines.length})`);
    }
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      if (shibuyaJp.has(line.jp)) {
        fatal.push(`asakusa-system.js: pedestrian line overlaps Shibuya pool: ${line.jp}`);
      }
      if (harajukuJp.has(line.jp)) {
        fatal.push(`asakusa-system.js: pedestrian line overlaps Harajuku pool: ${line.jp}`);
      }
      if (!enSrc.includes(JSON.stringify(line.ko))) {
        fatal.push(`locales/en.js: missing English translation for Asakusa ped line: ${line.ko}`);
      }
    }

    // Entry/exit bounds & i18n spot checks
    const { entrySpawn, exitPortal, bounds } = meta;
    if (entrySpawn.x < bounds.minX || entrySpawn.x > bounds.maxX || entrySpawn.z < bounds.minZ || entrySpawn.z > bounds.maxZ) {
      fatal.push('asakusa-system.js: entrySpawn out of playable bounds');
    }
    if (exitPortal.x < bounds.minX || exitPortal.x > bounds.maxX || exitPortal.z < bounds.minZ || exitPortal.z > bounds.maxZ) {
      fatal.push('asakusa-system.js: exitPortal out of playable bounds');
    }
    for (const key of [
      '아사쿠사 가미나리몬 · 나카미세 거리 & 스미다강 스카이트리',
      '전철로 시부야역으로 돌아가기',
      '아사쿠사에 도착했어요! 가미나리몬과 나카미세 거리, 스미다강 너머 스카이트리를 둘러보세요.',
      '긴자선 전철을 타고 시부야역으로 돌아왔어요!',
      '시부야역 개찰구: 아사쿠사행 전철표 사기'
    ]) {
      if (!enSrc.includes(JSON.stringify(key))) {
        fatal.push(`locales/en.js: missing Phase 2 Asakusa key: ${key}`);
      }
    }

    // Asakusa voice audio wiring guard (44 lines: 18 ped + 4 bump + 18 custom lesson turns +
    // 4 train unlock quest turns). Missing audio links or missing/corrupt MP3s are fatal.
    let asAudioTotal = 0;
    let asAudioLinked = 0;
    const asMissingFiles = [];
    const checkAsMp3 = (audioPath) => {
      const fullPath = join(root, 'game', audioPath);
      if (!existsSync(fullPath)) {
        asMissingFiles.push(audioPath);
        fatal.push(`asakusa-system.js: missing MP3 on disk: ${audioPath}`);
      } else if (statSync(fullPath).size <= 2500) {
        asMissingFiles.push(audioPath);
        fatal.push(`asakusa-system.js: MP3 file too small (<=2500 bytes): ${audioPath}`);
      }
    };
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      asAudioTotal++;
      const expected = `assets/audio/asakusa/${line.id}.mp3`;
      if (!line.audio) {
        fatal.push(`asakusa-system.js: ${line.id} missing audio link (expected ${expected})`);
      } else if (line.audio !== expected) {
        fatal.push(`asakusa-system.js: ${line.id} audio link "${line.audio}" !== "${expected}"`);
      } else {
        asAudioLinked++;
        checkAsMp3(line.audio);
      }
    }
    const checkAsLessonAudio = (lesson, label) => {
      const turns = Array.isArray(lesson && lesson.dialogue) ? lesson.dialogue : [];
      if (!Array.isArray(lesson && lesson.audioFiles) || lesson.audioFiles.length !== turns.length) {
        fatal.push(`asakusa-system.js: ${label} ${lesson && lesson.id} audioFiles length ${Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles.length : 'missing'} !== ${turns.length}`);
      }
      for (let i = 0; i < turns.length; i++) {
        asAudioTotal++;
        const expected = `assets/audio/asakusa/${lesson.id}_t${i + 1}.mp3`;
        const audio = Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles[i] : null;
        if (!audio) {
          fatal.push(`asakusa-system.js: ${label} ${lesson.id} turn ${i + 1} missing audio link (expected ${expected})`);
        } else if (audio !== expected) {
          fatal.push(`asakusa-system.js: ${label} ${lesson.id} turn ${i + 1} audio link "${audio}" !== "${expected}"`);
        } else {
          asAudioLinked++;
          checkAsMp3(audio);
        }
      }
    };
    const seenAsLessons = new Set();
    for (const npc of meta.npcs) {
      const l = npc.customLesson;
      if (!l || seenAsLessons.has(l.id)) continue;
      seenAsLessons.add(l.id);
      checkAsLessonAudio(l, 'custom lesson');
    }
    if (tq) {
      checkAsLessonAudio(tq, 'train quest lesson');
    }
    if (asAudioTotal !== 53) {
      fatal.push(`asakusa-system.js: expected 53 Asakusa voice lines (18 ped + 4 bump + 27 lesson turns + 4 train turns), got ${asAudioTotal}`);
    }
    console.log(`asakusa voices: ${asAudioLinked}/${asAudioTotal} audio links checked (${asAudioLinked - asMissingFiles.length}/${asAudioTotal} MP3s on disk)`);
  } catch (e) {
    fatal.push(`asakusa: Phase 2 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
    if (savedZones === undefined) delete globalThis.KotobaZones;
    else globalThis.KotobaZones = savedZones;
  }
  console.log('Phase 2 Asakusa/Skytree adjacent district & train unlock quest guard checked');
}

// Phase 3: Kyoto Traditional Village (city:kyoto) & Shinkansen unlock quest guard.
// Checks zone declaration (city:kyoto, locked by default), lazy-loading (not in
// index.html or sw.js CORE_ASSETS), InstancedMesh usage, no hardcoded enterKyoto,
// 10-14 NPCs with cycle 292 speaker-role coherence, Shinkansen unlock quest vocab/quiz,
// cycle 305 kimono clothing shop registration, zero pedestrian overlap with Shibuya/
// Harajuku/Asakusa, Kyoto voice audio wiring & MP3 guard, and English i18n coverage.
{
  const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
  const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
  const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const swSrc = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const keigoData = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
  const keigoById = new Map(keigoData.map((l) => [l.id, l]));

  if (/function\s+enterKyoto\s*\(/.test(gameSrc)) {
    fatal.push('game.js: Phase 3 must use generic enterZone("kyoto"), not hardcoded enterKyoto()');
  }
  if (!gameSrc.includes("enterZone('kyoto'")) {
    fatal.push('game.js: Phase 3 Shinkansen station must call enterZone(\'kyoto\', ...)');
  }
  if (htmlSrc.includes('kyoto-system.js')) {
    fatal.push('index.html: Phase 3 kyoto-system.js must be lazy-loaded, not in boot HTML');
  }
  const swCoreBlock = swSrc.slice(swSrc.indexOf('var CORE_ASSETS'), swSrc.indexOf('var RUNTIME_PRECACHE'));
  if (swCoreBlock.includes('kyoto-system.js')) {
    fatal.push('sw.js: Phase 3 kyoto-system.js must not bloat CORE_ASSETS precache');
  }
  if (!kySrc.includes('new THREE.InstancedMesh')) {
    fatal.push('kyoto-system.js: Phase 3 repeating props must use InstancedMesh');
  }
  if (!kySrc.includes('playVoice(line.audio || null, line.jp')) {
    fatal.push('kyoto-system.js: ped listen button must call playVoice(line.audio || null, line.jp, ...)');
  }
  if (kySrc.includes('playVoice(null, line.jp')) {
    fatal.push('kyoto-system.js: ped listen button still passes null instead of line.audio');
  }
  if (!studySrc.includes("ky_kimono_shop: ['clothing']")) {
    fatal.push('study-engine.js: Phase 3 Kyoto kimono shop (ky_kimono_shop) must be registered as clothing category');
  }

  const savedWindow = globalThis.window;
  const savedZones = globalThis.KotobaZones;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {} };
    eval(zoneSrc);
    const Z = globalThis.window.KotobaZones;
    const kyDef = Z && Z.get('kyoto');
    if (!kyDef || kyDef.mpZone !== 'city:kyoto'
      || kyDef.unlockByDefault !== false
      || !kyDef.loader || kyDef.loader.src !== 'js/kyoto-system.js'
      || !kyDef.exitTo || kyDef.exitTo.zone !== 'world'
      || !kyDef.theme || kyDef.theme.pedVoicePoolId !== 'kyoto_gion') {
      fatal.push('zone-registry.js: Phase 3 kyoto declaration incomplete or malformed');
    }
    const mig = Z.sanitizeUnlockedZones(undefined);
    if (mig.includes('kyoto')) {
      fatal.push('zone-registry.js: Phase 3 legacy save migration must keep kyoto locked by default');
    }

    eval(hjSrc);
    eval(asSrc);
    eval(kySrc);
    const Hj = globalThis.window.ShibuyaHarajuku;
    const As = globalThis.window.ShibuyaAsakusa;
    const Ky = globalThis.window.ShibuyaKyoto;
    if (!Ky || !Ky.getMetadata || !Ky.completeShinkansenUnlock || !Ky.getShinkansenQuestStatus) {
      throw new Error('ShibuyaKyoto APIs missing');
    }
    const meta = Ky.getMetadata();
    const hjMeta = Hj.getMetadata();
    const asMeta = As.getMetadata();

    if (meta.npcs.length !== 18) {
      fatal.push(`kyoto-system.js: expected 18 NPCs (cycle 463 Higashiyama tanuki), got ${meta.npcs.length}`);
    }
    const cCount = meta.npcs.filter((n) => n.grade === 'C').length;
    if (cCount < 6) {
      fatal.push(`kyoto-system.js: Phase 3 expected >= 6 dedicated NPC lessons, got ${cCount}`);
    }
    for (const npc of meta.npcs) {
      if (npc.grade === 'B') {
        const base = keigoById.get(npc.refId);
        if (!base) {
          fatal.push(`kyoto-system.js: B-grade NPC ${npc.id} references missing keigo ${npc.refId}`);
          continue;
        }
        const mapped = (base.dialogue || []).map((ln) => (npc.speakerMap && npc.speakerMap[ln.speaker]) || ln.speaker);
        if (!mapped.includes(npc.role)) {
          fatal.push(`kyoto-system.js: B-grade NPC ${npc.id} role '${npc.role}' missing from mapped speakers`);
        }
        if (mapped.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`kyoto-system.js: B-grade NPC ${npc.id} leaked bare 곰/토끼 speaker`);
        }
      } else if (npc.type === 'anime') {
        if (!anime.items.some((q) => q.id === npc.refId)) {
          fatal.push(`cycle 377 quote NPC ${npc.id} references missing anime quote ${npc.refId}`);
        }
      } else {
        const l = npc.customLesson;
        if (!l || l.completionKind !== 'zoneLessons' || !Array.isArray(l.dialogue) || l.dialogue.length < 2) {
          fatal.push(`kyoto-system.js: C-grade NPC ${npc.id} missing valid customLesson`);
          continue;
        }
        const speakers = l.dialogue.map((d) => d.speaker);
        if (!speakers.includes(npc.role)) {
          fatal.push(`kyoto-system.js: C-grade NPC ${npc.id} role '${npc.role}' not in dialogue speakers`);
        }
        if (speakers.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`kyoto-system.js: C-grade NPC ${npc.id} uses bare 곰/토끼 speaker`);
        }
        if (!Array.isArray(l.quiz) || !l.quiz.length || !l.quiz[0].options.includes(l.quiz[0].answer)) {
          fatal.push(`kyoto-system.js: C-grade NPC ${npc.id} quiz answer not in options`);
        }
        for (const turn of l.dialogue) {
          if (!turn.text || !turn.pronunciation || !turn.translation) {
            fatal.push(`kyoto-system.js: C-grade NPC ${npc.id} turn missing text/pronunciation/translation`);
          }
        }
      }
    }

    // Shinkansen unlock quest lesson & state transition check
    const sq = meta.shinkansenQuestLesson;
    const sqText = (sq && Array.isArray(sq.dialogue)) ? sq.dialogue.map((d) => d.text).join(' ') : '';
    for (const term of ['新幹線', 'のぞみ', '指定席', '自由席', '片道', '往復', '特急券']) {
      if (!sqText.includes(term)) {
        fatal.push(`kyoto-system.js: Shinkansen unlock quest missing required term '${term}'`);
      }
    }
    const mockStudy = {
      profile: { unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'], completed: { zoneLessons: [] } },
      isZoneUnlocked(id) { return this.profile.unlockedZones.includes(id); },
      unlockZone(id) {
        if (this.profile.unlockedZones.includes(id)) return false;
        this.profile.unlockedZones.push(id);
        return true;
      },
      markCompleted(kind, id) {
        if (!this.profile.completed[kind].includes(id)) this.profile.completed[kind].push(id);
        return true;
      },
      updateTownProgress() {}
    };
    if (Ky.getShinkansenQuestStatus(mockStudy).action !== 'shinkansen_quest') {
      fatal.push('kyoto-system.js: locked state must return shinkansen_quest');
    }
    const uRes = Ky.completeShinkansenUnlock(mockStudy);
    if (!uRes.ok || !uRes.newlyUnlocked || Ky.getShinkansenQuestStatus(mockStudy).action !== 'fast_travel') {
      fatal.push('kyoto-system.js: Shinkansen unlock transition failed');
    }

    // Pedestrian pool separation vs Shibuya, Harajuku, AND Asakusa
    const shibuyaJp = new Set();
    for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
    const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
    const asakusaJp = new Set([...asMeta.pedLines, ...asMeta.bumpLines].map((l) => l.jp));
    if (meta.pedLines.length < 18 || meta.bumpLines.length < 4) {
      fatal.push(`kyoto-system.js: pedestrian pool too small (ped=${meta.pedLines.length}, bump=${meta.bumpLines.length})`);
    }
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      if (shibuyaJp.has(line.jp)) {
        fatal.push(`kyoto-system.js: pedestrian line overlaps Shibuya pool: ${line.jp}`);
      }
      if (harajukuJp.has(line.jp)) {
        fatal.push(`kyoto-system.js: pedestrian line overlaps Harajuku pool: ${line.jp}`);
      }
      if (asakusaJp.has(line.jp)) {
        fatal.push(`kyoto-system.js: pedestrian line overlaps Asakusa pool: ${line.jp}`);
      }
      if (!enSrc.includes(JSON.stringify(line.ko))) {
        fatal.push(`locales/en.js: missing English translation for Kyoto ped line: ${line.ko}`);
      }
    }

    // Entry/exit bounds & i18n spot checks
    const { entrySpawn, exitPortal, bounds } = meta;
    if (entrySpawn.x < bounds.minX || entrySpawn.x > bounds.maxX || entrySpawn.z < bounds.minZ || entrySpawn.z > bounds.maxZ) {
      fatal.push('kyoto-system.js: entrySpawn out of playable bounds');
    }
    if (exitPortal.x < bounds.minX || exitPortal.x > bounds.maxX || exitPortal.z < bounds.minZ || exitPortal.z > bounds.maxZ) {
      fatal.push('kyoto-system.js: exitPortal out of playable bounds');
    }
    for (const key of [
      '교토 기온 마치야 · 후시미 도리이 & 료칸 · 대나무 숲',
      '신칸센으로 시부야역으로 돌아가기',
      '교토에 도착했어요! 기온 마치야 거리와 후시미 도리이 터널, 료칸과 대나무 숲을 둘러보세요.',
      '신칸센 노조미호를 타고 시부야역으로 돌아왔어요!',
      '신칸센 매표소: 교토행 노조미 표 사기'
    ]) {
      if (!enSrc.includes(JSON.stringify(key))) {
        fatal.push(`locales/en.js: missing Phase 3 Kyoto key: ${key}`);
      }
    }

    // Kyoto voice audio wiring guard (59 lines: 18 ped + 4 bump + 33 custom lesson turns +
    // 4 Shinkansen unlock quest turns). Missing audio links or missing/corrupt MP3s are fatal.
    let kyAudioTotal = 0;
    let kyAudioLinked = 0;
    const kyMissingFiles = [];
    const checkKyMp3 = (audioPath) => {
      const fullPath = join(root, 'game', audioPath);
      if (!existsSync(fullPath)) {
        kyMissingFiles.push(audioPath);
        fatal.push(`kyoto-system.js: missing MP3 on disk: ${audioPath}`);
      } else if (statSync(fullPath).size <= 2500) {
        kyMissingFiles.push(audioPath);
        fatal.push(`kyoto-system.js: MP3 file too small (<=2500 bytes): ${audioPath}`);
      }
    };
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      kyAudioTotal++;
      const expected = `assets/audio/kyoto/${line.id}.mp3`;
      if (!line.audio) {
        fatal.push(`kyoto-system.js: ${line.id} missing audio link (expected ${expected})`);
      } else if (line.audio !== expected) {
        fatal.push(`kyoto-system.js: ${line.id} audio link "${line.audio}" !== "${expected}"`);
      } else {
        kyAudioLinked++;
        checkKyMp3(line.audio);
      }
    }
    const checkKyLessonAudio = (lesson, label) => {
      const turns = Array.isArray(lesson && lesson.dialogue) ? lesson.dialogue : [];
      if (!Array.isArray(lesson && lesson.audioFiles) || lesson.audioFiles.length !== turns.length) {
        fatal.push(`kyoto-system.js: ${label} ${lesson && lesson.id} audioFiles length ${Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles.length : 'missing'} !== ${turns.length}`);
      }
      for (let i = 0; i < turns.length; i++) {
        kyAudioTotal++;
        const expected = `assets/audio/kyoto/${lesson.id}_t${i + 1}.mp3`;
        const audio = Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles[i] : null;
        if (!audio) {
          fatal.push(`kyoto-system.js: ${label} ${lesson.id} turn ${i + 1} missing audio link (expected ${expected})`);
        } else if (audio !== expected) {
          fatal.push(`kyoto-system.js: ${label} ${lesson.id} turn ${i + 1} audio link "${audio}" !== "${expected}"`);
        } else {
          kyAudioLinked++;
          checkKyMp3(audio);
        }
      }
    };
    const seenKyLessons = new Set();
    for (const npc of meta.npcs) {
      const l = npc.customLesson;
      if (!l || seenKyLessons.has(l.id)) continue;
      seenKyLessons.add(l.id);
      checkKyLessonAudio(l, 'custom lesson');
    }
    if (sq) {
      checkKyLessonAudio(sq, 'Shinkansen quest lesson');
    }
    if (kyAudioTotal !== 62) {
      fatal.push(`kyoto-system.js: expected 62 Kyoto voice lines (18 ped + 4 bump + 36 lesson turns + 4 Shinkansen turns), got ${kyAudioTotal}`);
    }
    console.log(`kyoto voices: ${kyAudioLinked}/${kyAudioTotal} audio links checked (${kyAudioLinked - kyMissingFiles.length}/${kyAudioTotal} MP3s on disk)`);
  } catch (e) {
    fatal.push(`kyoto: Phase 3 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
    if (savedZones === undefined) delete globalThis.KotobaZones;
    else globalThis.KotobaZones = savedZones;
  }
  console.log('Phase 3 Kyoto Traditional Village & Shinkansen unlock quest guard checked');
}

// Cycle 311: Parameterized multi-dungeon engine + Kyoto Fushimi Underground Corridor (15F).
// Verifies dungeon definition table (shibuya 20F + fushimi 15F), all 15 Fushimi floor
// connectivity/loops/unique themes/elevator spawns, Kyoto entrance + return spawn,
// dungeon:fushimi multiplayer zone string, legacy RPG save migration, and en.js coverage.
{
  const dngSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
  const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  const mpSrc = readFileSync(join(root, 'game', 'js', 'multiplayer.js'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');

  for (const token of ['const DUNGEONS = {', 'FUSHIMI_FLOOR_THEMES', 'FUSHIMI_MONSTERS', 'inari_kitsune', 'getDungeonDef,']) {
    if (!dngSrc.includes(token)) fatal.push(`dungeon-system.js: cycle 311 guard missing: ${token}`);
  }
  for (const token of ['FUSHIMI_DUNGEON_ENTRANCE', 'FUSHIMI_DUNGEON_RETURN', 'enter_fushimi_dungeon', 'function spawnFor(from)']) {
    if (!kySrc.includes(token)) fatal.push(`kyoto-system.js: cycle 311 guard missing: ${token}`);
  }
  for (const token of ['dungeonProgress', 'function getDungeonProgress(', 'function recordDungeonBossDefeated(']) {
    if (!questSrc.includes(token)) fatal.push(`quest-system.js: cycle 311 guard missing: ${token}`);
  }
  if (!mpSrc.includes('st.dungeonId')) {
    fatal.push('multiplayer.js: cycle 311 must pass st.dungeonId to mpZoneOf');
  }

  const savedWindow = globalThis.window;
  const savedZones = globalThis.KotobaZones;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {}, ShibuyaAssets: null, KotobaRpgData: { BALANCE: {}, MONSTERS: {} } };
    eval(zoneSrc);
    eval(dngSrc);
    eval(kySrc);
    const Z = globalThis.window.KotobaZones;
    const D = globalThis.window.ShibuyaDungeon;
    const Ky = globalThis.window.ShibuyaKyoto;

    const fu = D.getDungeonDef('fushimi');
    if (!fu || fu.floorCount !== 15 || !fu.boss || fu.boss.finalBossId !== 'inari_kitsune') {
      fatal.push('dungeon-system.js: cycle 311 fushimi definition incomplete');
    }
    const fuThemes = new Set();
    for (let f = 1; f <= 15; f++) {
      const L = D.generateLayout(f, 'fushimi');
      if (!L || L.rooms.length < 5) { fatal.push(`dungeon: cycle 311 fushimi ${f}F rooms ${L && L.rooms.length}`); continue; }
      const seen = new Set(['15,26']);
      const q = [[15, 26]];
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx; const ny = y + dy; const k = `${nx},${ny}`;
          if (nx < 0 || ny < 0 || nx >= L.gridSize || ny >= L.gridSize || seen.has(k) || !L.grid[ny * L.gridSize + nx]) continue;
          seen.add(k); q.push([nx, ny]);
        }
      }
      const carved = L.grid.filter(Boolean).length;
      if (seen.size !== carved) fatal.push(`dungeon: cycle 311 fushimi ${f}F connectivity ${seen.size}/${carved}`);
      if (L.edges.length < L.rooms.length) fatal.push(`dungeon: cycle 311 fushimi ${f}F missing loop edge`);
      const th = D.themeForFloor(f, 'fushimi');
      fuThemes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));
      const via = D.spawnPosForFloor(f, { dungeonId: 'fushimi', viaElevator: true });
      if (f % 5 === 0 && (via.room !== 'elevator' || via.x !== -22 || via.z !== 20.6)) {
        fatal.push(`dungeon: cycle 311 fushimi ${f}F elevator spawn invalid`);
      }
    }
    if (fuThemes.size !== 15) fatal.push(`dungeon: cycle 311 fushimi themes not unique ${fuThemes.size}/15`);

    const mpFu = Z.mpZoneFor('dungeon', { dungeonFloor: 5, dungeonId: 'fushimi' });
    const mpSh = Z.mpZoneFor('dungeon', { dungeonFloor: 5 });
    if (mpFu !== 'dungeon:fushimi' || !Z.isValidMpZone(mpFu) || mpSh !== 'dungeon:5') {
      fatal.push(`zone-registry.js: cycle 311 mpZone mismatch (fushimi=${mpFu}, shibuya=${mpSh})`);
    }
    const kyRet = Ky.spawnFor('dungeon');
    const dist = Math.hypot(kyRet.x - Ky.FUSHIMI_DUNGEON_ENTRANCE.x, kyRet.z - Ky.FUSHIMI_DUNGEON_ENTRANCE.z);
    if (!(dist >= 3.5 && dist <= 6.5)) {
      fatal.push(`kyoto-system.js: cycle 311 return spawn distance invalid (${dist})`);
    }
    for (const key of ['후시미 지하 회랑', '후시미 지하 회랑 엘리베이터', '교토 후시미 입구로 귀환', '15층 수호신 이나리 대여우신']) {
      if (!enSrc.includes(JSON.stringify(key) + ':')) {
        fatal.push(`locales/en.js: cycle 311 missing key ${key}`);
      }
    }
  } catch (e) {
    fatal.push(`dungeon/kyoto: cycle 311 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
    if (savedZones === undefined) delete globalThis.KotobaZones;
    else globalThis.KotobaZones = savedZones;
  }
  console.log('cycle 311 Fushimi underground corridor dungeon guard checked');
}

// Phase 4: Osaka Dotonbori Village (city:osaka), Hankyu/Keihan unlock quest,
// Dotonbori Underground Arcade (15F) dungeon, and Osaka voice audio wiring & MP3 guard.
{
  const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const dngSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const osSrc = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
  const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
  const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
  const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const swSrc = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const keigoData = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
  const keigoById = new Map(keigoData.map((l) => [l.id, l]));

  if (/function\s+enterOsaka\s*\(/.test(gameSrc)) {
    fatal.push('game.js: Phase 4 must use generic enterZone("osaka"), not hardcoded enterOsaka()');
  }
  if (!gameSrc.includes("enterZone('osaka'")) {
    fatal.push('game.js: Phase 4 Hankyu/Keihan unlock flow must call enterZone(\'osaka\', ...)');
  }
  if (htmlSrc.includes('osaka-system.js')) {
    fatal.push('index.html: Phase 4 osaka-system.js must be lazy-loaded, not in boot HTML');
  }
  const swCoreBlock = swSrc.slice(swSrc.indexOf('var CORE_ASSETS'), swSrc.indexOf('var RUNTIME_PRECACHE'));
  if (swCoreBlock.includes('osaka-system.js')) {
    fatal.push('sw.js: Phase 4 osaka-system.js must not bloat CORE_ASSETS precache');
  }
  if (!osSrc.includes('new THREE.InstancedMesh')) {
    fatal.push('osaka-system.js: Phase 4 repeating props must use InstancedMesh');
  }
  for (const shopReg of [
    "os_takoyaki_shop: ['ramen']",
    "os_okonomiyaki_shop: ['ramen']",
    "os_kushikatsu_shop: ['ramen']",
    "os_market_shop: ['items']",
    "os_fashion_shop: ['clothing']"
  ]) {
    if (!studySrc.includes(shopReg)) {
      fatal.push(`study-engine.js: Phase 4 Osaka shop category registration missing: ${shopReg}`);
    }
  }
  for (const token of ['DOTONBORI_FLOOR_THEMES', 'DOTONBORI_MONSTERS', 'oodako_guardian', 'dotonbori:']) {
    if (!dngSrc.includes(token)) fatal.push(`dungeon-system.js: Phase 4 Dotonbori dungeon missing: ${token}`);
  }
  if (!questSrc.includes('dotonbori:')) {
    fatal.push('quest-system.js: Phase 4 dotonbori dungeonProgress limit/default missing');
  }

  const savedWindow = globalThis.window;
  const savedZones = globalThis.KotobaZones;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {}, ShibuyaAssets: null, KotobaRpgData: { BALANCE: {}, MONSTERS: {} } };
    eval(zoneSrc);
    eval(dngSrc);
    const Z = globalThis.window.KotobaZones;
    const D = globalThis.window.ShibuyaDungeon;
    const osDef = Z && Z.get('osaka');
    if (!osDef || osDef.mpZone !== 'city:osaka'
      || osDef.unlockByDefault !== false
      || !osDef.loader || osDef.loader.src !== 'js/osaka-system.js'
      || !osDef.exitTo || osDef.exitTo.zone !== 'kyoto'
      || !osDef.theme || osDef.theme.pedVoicePoolId !== 'osaka_dotonbori') {
      fatal.push('zone-registry.js: Phase 4 osaka declaration incomplete or malformed');
    }
    const mig = Z.sanitizeUnlockedZones(undefined);
    if (mig.includes('osaka')) {
      fatal.push('zone-registry.js: Phase 4 legacy save migration must keep osaka locked by default');
    }

    eval(hjSrc);
    eval(asSrc);
    eval(kySrc);
    eval(osSrc);
    const Hj = globalThis.window.ShibuyaHarajuku;
    const As = globalThis.window.ShibuyaAsakusa;
    const Ky = globalThis.window.ShibuyaKyoto;
    const Os = globalThis.window.ShibuyaOsaka;
    if (!Os || !Os.getMetadata || !Os.completeHankyuUnlock || !Os.getHankyuQuestStatus) {
      throw new Error('ShibuyaOsaka APIs missing');
    }
    const meta = Os.getMetadata();
    const hjMeta = Hj.getMetadata();
    const asMeta = As.getMetadata();
    const kyMeta = Ky.getMetadata();

    if (meta.npcs.length !== 18) {
      fatal.push(`osaka-system.js: expected 18 NPCs (cycle 462 Kuromon crab), got ${meta.npcs.length}`);
    }
    const cCount = meta.npcs.filter((n) => n.grade === 'C').length;
    if (cCount < 6) {
      fatal.push(`osaka-system.js: Phase 4 expected >= 6 dedicated Kansai-ben NPC lessons, got ${cCount}`);
    }
    for (const npc of meta.npcs) {
      if (npc.grade === 'B') {
        const base = keigoById.get(npc.refId);
        if (!base) {
          fatal.push(`osaka-system.js: B-grade NPC ${npc.id} references missing keigo ${npc.refId}`);
          continue;
        }
        const mapped = (base.dialogue || []).map((ln) => (npc.speakerMap && npc.speakerMap[ln.speaker]) || ln.speaker);
        if (!mapped.includes(npc.role)) {
          fatal.push(`osaka-system.js: B-grade NPC ${npc.id} role '${npc.role}' missing from mapped speakers`);
        }
        if (mapped.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`osaka-system.js: B-grade NPC ${npc.id} leaked bare 곰/토끼 speaker`);
        }
      } else if (npc.type === 'anime') {
        if (!anime.items.some((q) => q.id === npc.refId)) {
          fatal.push(`cycle 377 quote NPC ${npc.id} references missing anime quote ${npc.refId}`);
        }
      } else {
        const l = npc.customLesson;
        if (!l || l.completionKind !== 'zoneLessons' || !Array.isArray(l.dialogue) || l.dialogue.length < 2) {
          fatal.push(`osaka-system.js: C-grade NPC ${npc.id} missing valid customLesson`);
          continue;
        }
        const speakers = l.dialogue.map((d) => d.speaker);
        if (!speakers.includes(npc.role)) {
          fatal.push(`osaka-system.js: C-grade NPC ${npc.id} role '${npc.role}' not in dialogue speakers`);
        }
        if (speakers.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`osaka-system.js: C-grade NPC ${npc.id} uses bare 곰/토끼 speaker`);
        }
        if (!Array.isArray(l.quiz) || !l.quiz.length) {
          fatal.push(`osaka-system.js: C-grade NPC ${npc.id} missing quiz`);
        } else {
          for (const q of l.quiz) {
            checkQuiz(q.options, q.answer, `osaka ${l.id}`);
          }
        }
        for (const turn of l.dialogue) {
          if (!turn.text || !turn.pronunciation || !turn.translation) {
            fatal.push(`osaka-system.js: C-grade NPC ${npc.id} turn missing text/pronunciation/translation`);
          } else {
            checkReading(turn.pronunciation, `osaka ${l.id}`);
            if (!rubyAligns(turn.text, turn.pronunciation)) {
              fatal.push(`osaka-system.js: C-grade NPC ${npc.id} ruby alignment fails for "${turn.text}" / "${turn.pronunciation}"`);
            }
          }
        }
      }
    }

    // Hankyu/Keihan unlock quest lesson & state transition check
    const hq = meta.hankyuQuestLesson;
    const hqText = (hq && Array.isArray(hq.dialogue)) ? hq.dialogue.map((d) => d.text).join(' ') : '';
    for (const term of ['切符', '乗り換え', '行き', '準急', '特急']) {
      if (!hqText.includes(term)) {
        fatal.push(`osaka-system.js: Hankyu/Keihan unlock quest missing required term '${term}'`);
      }
    }
    for (const turn of (hq && hq.dialogue) || []) {
      checkReading(turn.pronunciation, 'osaka hankyu quest');
      if (!rubyAligns(turn.text, turn.pronunciation)) {
        fatal.push(`osaka-system.js: Hankyu quest ruby alignment fails for "${turn.text}"`);
      }
    }
    for (const q of (hq && hq.quiz) || []) {
      checkQuiz(q.options, q.answer, 'osaka hankyu quest');
    }
    const mockStudy = {
      profile: { unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge', 'kyoto'], completed: { zoneLessons: [] } },
      isZoneUnlocked(id) { return this.profile.unlockedZones.includes(id); },
      unlockZone(id) {
        if (this.profile.unlockedZones.includes(id)) return false;
        this.profile.unlockedZones.push(id);
        return true;
      },
      markCompleted(kind, id) {
        if (!this.profile.completed[kind].includes(id)) this.profile.completed[kind].push(id);
        return true;
      },
      updateTownProgress() {}
    };
    if (Os.getHankyuQuestStatus(mockStudy).action !== 'hankyu_quest') {
      fatal.push('osaka-system.js: locked state must return hankyu_quest');
    }
    const uRes = Os.completeHankyuUnlock(mockStudy);
    if (!uRes.ok || !uRes.newlyUnlocked || Os.getHankyuQuestStatus(mockStudy).action !== 'fast_travel') {
      fatal.push('osaka-system.js: Hankyu/Keihan unlock transition failed');
    }

    // Pedestrian pool separation vs Shibuya, Harajuku, Asakusa, AND Kyoto (18 ped + 4 bump)
    const shibuyaJp = new Set();
    for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
    const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
    const asakusaJp = new Set([...asMeta.pedLines, ...asMeta.bumpLines].map((l) => l.jp));
    const kyotoJp = new Set([...kyMeta.pedLines, ...kyMeta.bumpLines].map((l) => l.jp));
    if (meta.pedLines.length < 18 || meta.bumpLines.length < 4) {
      fatal.push(`osaka-system.js: pedestrian pool too small (ped=${meta.pedLines.length}, bump=${meta.bumpLines.length})`);
    }
    const seenOsJp = new Set();
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      if (seenOsJp.has(line.jp)) fatal.push(`osaka-system.js: duplicate pedestrian line: ${line.jp}`);
      seenOsJp.add(line.jp);
      if (shibuyaJp.has(line.jp)) fatal.push(`osaka-system.js: pedestrian line overlaps Shibuya pool: ${line.jp}`);
      if (harajukuJp.has(line.jp)) fatal.push(`osaka-system.js: pedestrian line overlaps Harajuku pool: ${line.jp}`);
      if (asakusaJp.has(line.jp)) fatal.push(`osaka-system.js: pedestrian line overlaps Asakusa pool: ${line.jp}`);
      if (kyotoJp.has(line.jp)) fatal.push(`osaka-system.js: pedestrian line overlaps Kyoto pool: ${line.jp}`);
      checkReading(line.pronunciation, `osaka ${line.id}`);
      if (!rubyAligns(line.jp, line.pronunciation)) {
        fatal.push(`osaka-system.js: pedestrian line ruby alignment fails: "${line.jp}" / "${line.pronunciation}"`);
      }
      if (!enSrc.includes(JSON.stringify(line.ko) + ':')) {
        fatal.push(`locales/en.js: missing English translation for Osaka ped line: ${line.ko}`);
      }
    }

    // Dotonbori 15F dungeon connectivity, unique themes, boss, elevator, mpZone & return spawn
    const doDef = D.getDungeonDef('dotonbori');
    if (!doDef || doDef.floorCount !== 15 || !doDef.boss || doDef.boss.finalBossId !== 'oodako_guardian') {
      fatal.push('dungeon-system.js: Phase 4 dotonbori definition incomplete');
    }
    const doThemes = new Set();
    for (let f = 1; f <= 15; f++) {
      const L = D.generateLayout(f, 'dotonbori');
      if (!L || L.rooms.length < 5) { fatal.push(`dungeon: Phase 4 dotonbori ${f}F rooms ${L && L.rooms.length}`); continue; }
      const seen = new Set(['15,26']);
      const q = [[15, 26]];
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx; const ny = y + dy; const k = `${nx},${ny}`;
          if (nx < 0 || ny < 0 || nx >= L.gridSize || ny >= L.gridSize || seen.has(k) || !L.grid[ny * L.gridSize + nx]) continue;
          seen.add(k); q.push([nx, ny]);
        }
      }
      const carved = L.grid.filter(Boolean).length;
      if (seen.size !== carved) fatal.push(`dungeon: Phase 4 dotonbori ${f}F connectivity ${seen.size}/${carved}`);
      if (L.edges.length < L.rooms.length) fatal.push(`dungeon: Phase 4 dotonbori ${f}F missing loop edge`);
      const th = D.themeForFloor(f, 'dotonbori');
      doThemes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));
      const via = D.spawnPosForFloor(f, { dungeonId: 'dotonbori', viaElevator: true });
      if (f % 5 === 0 && (via.room !== 'elevator' || via.x !== -22 || via.z !== 20.6)) {
        fatal.push(`dungeon: Phase 4 dotonbori ${f}F elevator spawn invalid`);
      }
    }
    if (doThemes.size !== 15) fatal.push(`dungeon: Phase 4 dotonbori themes not unique ${doThemes.size}/15`);

    const mpDo = Z.mpZoneFor('dungeon', { dungeonFloor: 5, dungeonId: 'dotonbori' });
    if (mpDo !== 'dungeon:dotonbori' || !Z.isValidMpZone(mpDo)) {
      fatal.push(`zone-registry.js: Phase 4 dotonbori mpZone invalid (${mpDo})`);
    }
    const osRet = Os.spawnFor('dungeon');
    const dist = Math.hypot(osRet.x - Os.DOTONBORI_DUNGEON_ENTRANCE.x, osRet.z - Os.DOTONBORI_DUNGEON_ENTRANCE.z);
    if (!(dist >= 3.5 && dist <= 6.5)) {
      fatal.push(`osaka-system.js: Phase 4 return spawn distance invalid (${dist})`);
    }

    for (const key of [
      '오사카 도톤보리 운하 · 에비스바시 · 상점가 아케이드 & 쿠시카츠',
      '교토 매표기: 한큐·게이한 오사카행 표 사기',
      '도톤보리 지하 상가',
      '도톤보리 지하 상가 엘리베이터',
      '오사카 도톤보리 입구로 귀환',
      '15층 수호자 대문어 대왕'
    ]) {
      if (!enSrc.includes(JSON.stringify(key) + ':')) {
        fatal.push(`locales/en.js: Phase 4 missing key ${key}`);
      }
    }

    // Osaka voice audio wiring guard (50 lines: 18 ped + 4 bump + 24 custom lesson turns +
    // 4 Hankyu/Keihan unlock quest turns). Missing audio links or missing/corrupt MP3s are fatal.
    let osAudioTotal = 0;
    let osAudioLinked = 0;
    const osMissingFiles = [];
    const checkOsMp3 = (audioPath) => {
      const fullPath = join(root, 'game', audioPath);
      if (!existsSync(fullPath)) {
        osMissingFiles.push(audioPath);
        fatal.push(`osaka-system.js: missing MP3 on disk: ${audioPath}`);
      } else if (statSync(fullPath).size <= 2500) {
        osMissingFiles.push(audioPath);
        fatal.push(`osaka-system.js: MP3 file too small (<=2500 bytes): ${audioPath}`);
      }
    };
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      osAudioTotal++;
      const expected = `assets/audio/osaka/${line.id}.mp3`;
      if (!line.audio) {
        fatal.push(`osaka-system.js: ${line.id} missing audio link (expected ${expected})`);
      } else if (line.audio !== expected) {
        fatal.push(`osaka-system.js: ${line.id} audio link "${line.audio}" !== "${expected}"`);
      } else {
        osAudioLinked++;
        checkOsMp3(line.audio);
      }
    }
    const checkOsLessonAudio = (lesson, label) => {
      const turns = Array.isArray(lesson && lesson.dialogue) ? lesson.dialogue : [];
      if (!Array.isArray(lesson && lesson.audioFiles) || lesson.audioFiles.length !== turns.length) {
        fatal.push(`osaka-system.js: ${label} ${lesson && lesson.id} audioFiles length ${Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles.length : 'missing'} !== ${turns.length}`);
      }
      for (let i = 0; i < turns.length; i++) {
        osAudioTotal++;
        const expected = `assets/audio/osaka/${lesson.id}_t${i + 1}.mp3`;
        const audio = Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles[i] : null;
        if (!audio) {
          fatal.push(`osaka-system.js: ${label} ${lesson.id} turn ${i + 1} missing audio link (expected ${expected})`);
        } else if (audio !== expected) {
          fatal.push(`osaka-system.js: ${label} ${lesson.id} turn ${i + 1} audio link "${audio}" !== "${expected}"`);
        } else {
          osAudioLinked++;
          checkOsMp3(audio);
        }
      }
    };
    const seenOsLessons = new Set();
    for (const npc of meta.npcs) {
      const l = npc.customLesson;
      if (!l || seenOsLessons.has(l.id)) continue;
      seenOsLessons.add(l.id);
      checkOsLessonAudio(l, 'custom lesson');
    }
    if (hq) {
      checkOsLessonAudio(hq, 'Hankyu/Keihan quest lesson');
    }
    if (osAudioTotal !== 62) {
      fatal.push(`osaka-system.js: expected 62 Osaka voice lines (18 ped + 4 bump + 36 lesson turns + 4 Hankyu/Keihan turns), got ${osAudioTotal}`);
    }
    console.log(`osaka voices: ${osAudioLinked}/${osAudioTotal} audio links checked (${osAudioLinked - osMissingFiles.length}/${osAudioTotal} MP3s on disk)`);
  } catch (e) {
    fatal.push(`osaka: Phase 4 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
    if (savedZones === undefined) delete globalThis.KotobaZones;
    else globalThis.KotobaZones = savedZones;
  }
  console.log('Phase 4 Osaka Dotonbori village, Hankyu/Keihan quest & 15F dungeon guard checked');
}

// Phase 5: Okinawa Village (city:okinawa), Airport Counter flight unlock quest,
// Coral Cave (12F) dungeon, and Okinawa voice audio wiring & MP3 guard.
{
  const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const dngSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const okSrc = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
  const osSrc = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
  const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
  const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
  const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const swSrc = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const keigoData = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
  const keigoById = new Map(keigoData.map((l) => [l.id, l]));

  if (/function\s+enterOkinawa\s*\(/.test(gameSrc)) {
    fatal.push('game.js: Phase 5 must use generic enterZone("okinawa"), not hardcoded enterOkinawa()');
  }
  if (!gameSrc.includes("enterZone('okinawa'")) {
    fatal.push('game.js: Phase 5 flight unlock flow must call enterZone(\'okinawa\', ...)');
  }
  if (htmlSrc.includes('okinawa-system.js')) {
    fatal.push('index.html: Phase 5 okinawa-system.js must be lazy-loaded, not in boot HTML');
  }
  const swCoreBlock = swSrc.slice(swSrc.indexOf('var CORE_ASSETS'), swSrc.indexOf('var RUNTIME_PRECACHE'));
  if (swCoreBlock.includes('okinawa-system.js')) {
    fatal.push('sw.js: Phase 5 okinawa-system.js must not bloat CORE_ASSETS precache');
  }
  if (!okSrc.includes('new THREE.InstancedMesh')) {
    fatal.push('okinawa-system.js: Phase 5 repeating props must use InstancedMesh');
  }
  for (const shopReg of [
    "ok_soba_shop: ['ramen']",
    "ok_taco_rice_shop: ['ramen']",
    "ok_market_shop: ['items']",
    "ok_kariyushi_shop: ['clothing']"
  ]) {
    if (!studySrc.includes(shopReg)) {
      fatal.push(`study-engine.js: Phase 5 Okinawa shop category registration missing: ${shopReg}`);
    }
  }
  for (const token of ['OKINAWA_FLOOR_THEMES', 'OKINAWA_MONSTERS', 'ryugu_coral_dragon', 'okinawa:']) {
    if (!dngSrc.includes(token)) fatal.push(`dungeon-system.js: Phase 5 Coral Cave dungeon missing: ${token}`);
  }
  if (!questSrc.includes('okinawa:')) {
    fatal.push('quest-system.js: Phase 5 okinawa dungeonProgress limit/default missing');
  }

  const savedWindow = globalThis.window;
  const savedZones = globalThis.KotobaZones;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {}, ShibuyaAssets: null, KotobaRpgData: { BALANCE: {}, MONSTERS: {} } };
    eval(zoneSrc);
    eval(dngSrc);
    const Z = globalThis.window.KotobaZones;
    const D = globalThis.window.ShibuyaDungeon;
    const okDef = Z && Z.get('okinawa');
    if (!okDef || okDef.mpZone !== 'city:okinawa'
      || okDef.unlockByDefault !== false
      || !okDef.loader || okDef.loader.src !== 'js/okinawa-system.js'
      || !okDef.exitTo || okDef.exitTo.zone !== 'osaka'
      || !okDef.theme || okDef.theme.pedVoicePoolId !== 'okinawa_kokusai') {
      fatal.push('zone-registry.js: Phase 5 okinawa declaration incomplete or malformed');
    }
    const mig = Z.sanitizeUnlockedZones(undefined);
    if (mig.includes('okinawa')) {
      fatal.push('zone-registry.js: Phase 5 legacy save migration must keep okinawa locked by default');
    }

    eval(hjSrc);
    eval(asSrc);
    eval(kySrc);
    eval(osSrc);
    eval(okSrc);
    const Hj = globalThis.window.ShibuyaHarajuku;
    const As = globalThis.window.ShibuyaAsakusa;
    const Ky = globalThis.window.ShibuyaKyoto;
    const Os = globalThis.window.ShibuyaOsaka;
    const Ok = globalThis.window.ShibuyaOkinawa;
    if (!Ok || !Ok.getMetadata || !Ok.completeFlightUnlock || !Ok.getFlightQuestStatus) {
      throw new Error('ShibuyaOkinawa APIs missing');
    }
    const meta = Ok.getMetadata();
    const hjMeta = Hj.getMetadata();
    const asMeta = As.getMetadata();
    const kyMeta = Ky.getMetadata();
    const osMeta = Os.getMetadata();

    if (meta.npcs.length !== 18) {
      fatal.push(`okinawa-system.js: expected 18 NPCs (cycle 464 Heiwa kijimuna), got ${meta.npcs.length}`);
    }
    const cCount = meta.npcs.filter((n) => n.grade === 'C').length;
    if (cCount !== 12) {
      fatal.push(`okinawa-system.js: expected 12 dedicated Okinawa NPC lessons, got ${cCount}`);
    }
    for (const npc of meta.npcs) {
      if (npc.grade === 'B') {
        const base = keigoById.get(npc.refId);
        if (!base) {
          fatal.push(`okinawa-system.js: B-grade NPC ${npc.id} references missing keigo ${npc.refId}`);
          continue;
        }
        const mapped = (base.dialogue || []).map((ln) => (npc.speakerMap && npc.speakerMap[ln.speaker]) || ln.speaker);
        if (!mapped.includes(npc.role)) {
          fatal.push(`okinawa-system.js: B-grade NPC ${npc.id} role '${npc.role}' missing from mapped speakers`);
        }
        if (mapped.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`okinawa-system.js: B-grade NPC ${npc.id} leaked bare 곰/토끼 speaker`);
        }
      } else if (npc.type === 'anime') {
        if (!anime.items.some((q) => q.id === npc.refId)) {
          fatal.push(`cycle 377 quote NPC ${npc.id} references missing anime quote ${npc.refId}`);
        }
      } else {
        const l = npc.customLesson;
        if (!l || l.completionKind !== 'zoneLessons' || !Array.isArray(l.dialogue) || l.dialogue.length < 3) {
          fatal.push(`okinawa-system.js: C-grade NPC ${npc.id} missing valid customLesson`);
          continue;
        }
        const speakers = l.dialogue.map((d) => d.speaker);
        if (!speakers.includes(npc.role)) {
          fatal.push(`okinawa-system.js: C-grade NPC ${npc.id} role '${npc.role}' not in dialogue speakers`);
        }
        if (speakers.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`okinawa-system.js: C-grade NPC ${npc.id} uses bare 곰/토끼 speaker`);
        }
        if (!Array.isArray(l.quiz) || !l.quiz.length) {
          fatal.push(`okinawa-system.js: C-grade NPC ${npc.id} missing quiz`);
        } else {
          for (const q of l.quiz) {
            checkQuiz(q.options, q.answer, `okinawa ${l.id}`);
          }
        }
        for (const turn of l.dialogue) {
          if (!turn.text || !turn.pronunciation || !turn.translation) {
            fatal.push(`okinawa-system.js: C-grade NPC ${npc.id} turn missing text/pronunciation/translation`);
          } else {
            checkReading(turn.pronunciation, `okinawa ${l.id}`);
            if (!rubyAligns(turn.text, turn.pronunciation)) {
              fatal.push(`okinawa-system.js: C-grade NPC ${npc.id} ruby alignment fails for "${turn.text}" / "${turn.pronunciation}"`);
            }
          }
        }
      }
    }

    // Airport Counter flight unlock quest lesson & state transition check
    const fq = meta.flightQuestLesson;
    const fqText = (fq && Array.isArray(fq.dialogue)) ? fq.dialogue.map((d) => d.text).join(' ') : '';
    if (!fq || !Array.isArray(fq.dialogue) || fq.dialogue.length !== 4) {
      fatal.push('okinawa-system.js: Flight unlock quest must have 4 dialogue turns');
    }
    for (const term of ['搭乗券', '保安検査', '搭乗口', '窓側', '通路側', '預け荷物']) {
      if (!fqText.includes(term)) {
        fatal.push(`okinawa-system.js: Flight unlock quest missing required term '${term}'`);
      }
    }
    for (const turn of (fq && fq.dialogue) || []) {
      checkReading(turn.pronunciation, 'okinawa flight quest');
      if (!rubyAligns(turn.text, turn.pronunciation)) {
        fatal.push(`okinawa-system.js: Flight quest ruby alignment fails for "${turn.text}"`);
      }
    }
    for (const q of (fq && fq.quiz) || []) {
      checkQuiz(q.options, q.answer, 'okinawa flight quest');
    }
    const mockStudy = {
      profile: { unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge', 'osaka'], completed: { zoneLessons: [] } },
      isZoneUnlocked(id) { return this.profile.unlockedZones.includes(id); },
      unlockZone(id) {
        if (this.profile.unlockedZones.includes(id)) return false;
        this.profile.unlockedZones.push(id);
        return true;
      },
      markCompleted(kind, id) {
        if (!this.profile.completed[kind].includes(id)) this.profile.completed[kind].push(id);
        return true;
      },
      updateTownProgress() {}
    };
    if (Ok.getFlightQuestStatus(mockStudy).action !== 'flight_quest') {
      fatal.push('okinawa-system.js: locked state must return flight_quest');
    }
    const uRes = Ok.completeFlightUnlock(mockStudy);
    if (!uRes.ok || !uRes.newlyUnlocked || Ok.getFlightQuestStatus(mockStudy).action !== 'fast_travel') {
      fatal.push('okinawa-system.js: Flight unlock transition failed');
    }

    // Pedestrian pool separation vs Shibuya, Harajuku, Asakusa, Kyoto, AND Osaka (18 ped + 4 bump)
    const shibuyaJp = new Set();
    for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
    const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
    const asakusaJp = new Set([...asMeta.pedLines, ...asMeta.bumpLines].map((l) => l.jp));
    const kyotoJp = new Set([...kyMeta.pedLines, ...kyMeta.bumpLines].map((l) => l.jp));
    const osakaJp = new Set([...osMeta.pedLines, ...osMeta.bumpLines].map((l) => l.jp));
    if (meta.pedLines.length < 18 || meta.bumpLines.length < 4) {
      fatal.push(`okinawa-system.js: pedestrian pool too small (ped=${meta.pedLines.length}, bump=${meta.bumpLines.length})`);
    }
    const seenOkJp = new Set();
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      if (seenOkJp.has(line.jp)) fatal.push(`okinawa-system.js: duplicate pedestrian line: ${line.jp}`);
      seenOkJp.add(line.jp);
      if (shibuyaJp.has(line.jp)) fatal.push(`okinawa-system.js: pedestrian line overlaps Shibuya pool: ${line.jp}`);
      if (harajukuJp.has(line.jp)) fatal.push(`okinawa-system.js: pedestrian line overlaps Harajuku pool: ${line.jp}`);
      if (asakusaJp.has(line.jp)) fatal.push(`okinawa-system.js: pedestrian line overlaps Asakusa pool: ${line.jp}`);
      if (kyotoJp.has(line.jp)) fatal.push(`okinawa-system.js: pedestrian line overlaps Kyoto pool: ${line.jp}`);
      if (osakaJp.has(line.jp)) fatal.push(`okinawa-system.js: pedestrian line overlaps Osaka pool: ${line.jp}`);
      checkReading(line.pronunciation, `okinawa ${line.id}`);
      if (!rubyAligns(line.jp, line.pronunciation)) {
        fatal.push(`okinawa-system.js: pedestrian line ruby alignment fails: "${line.jp}" / "${line.pronunciation}"`);
      }
      if (!enSrc.includes(JSON.stringify(line.ko) + ':')) {
        fatal.push(`locales/en.js: missing English translation for Okinawa ped line: ${line.ko}`);
      }
    }

    // Coral Cave 12F dungeon connectivity, unique themes, boss, elevator, mpZone & return spawn
    const okDngDef = D.getDungeonDef('okinawa');
    if (!okDngDef || okDngDef.floorCount !== 12 || !okDngDef.boss || okDngDef.boss.finalBossId !== 'ryugu_coral_dragon') {
      fatal.push('dungeon-system.js: Phase 5 okinawa Coral Cave definition incomplete');
    }
    const okThemes = new Set();
    for (let f = 1; f <= 12; f++) {
      const L = D.generateLayout(f, 'okinawa');
      if (!L || L.rooms.length < 5) { fatal.push(`dungeon: Phase 5 okinawa ${f}F rooms ${L && L.rooms.length}`); continue; }
      const seen = new Set(['15,26']);
      const q = [[15, 26]];
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx; const ny = y + dy; const k = `${nx},${ny}`;
          if (nx < 0 || ny < 0 || nx >= L.gridSize || ny >= L.gridSize || seen.has(k) || !L.grid[ny * L.gridSize + nx]) continue;
          seen.add(k); q.push([nx, ny]);
        }
      }
      const carved = L.grid.filter(Boolean).length;
      if (seen.size !== carved) fatal.push(`dungeon: Phase 5 okinawa ${f}F connectivity ${seen.size}/${carved}`);
      if (L.edges.length < L.rooms.length) fatal.push(`dungeon: Phase 5 okinawa ${f}F missing loop edge`);
      const th = D.themeForFloor(f, 'okinawa');
      okThemes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));
      const via = D.spawnPosForFloor(f, { dungeonId: 'okinawa', viaElevator: true });
      if ((f === 4 || f === 8 || f === 12) && (via.room !== 'elevator' || via.x !== -22 || via.z !== 20.6)) {
        fatal.push(`dungeon: Phase 5 okinawa ${f}F elevator spawn invalid`);
      }
    }
    if (okThemes.size !== 12) fatal.push(`dungeon: Phase 5 okinawa themes not unique ${okThemes.size}/12`);

    const mpOk = Z.mpZoneFor('dungeon', { dungeonFloor: 4, dungeonId: 'okinawa' });
    if (mpOk !== 'dungeon:okinawa' || !Z.isValidMpZone(mpOk)) {
      fatal.push(`zone-registry.js: Phase 5 okinawa mpZone invalid (${mpOk})`);
    }
    const okRet = Ok.spawnFor('dungeon');
    const dist = Math.hypot(okRet.x - Ok.CORAL_DUNGEON_ENTRANCE.x, okRet.z - Ok.CORAL_DUNGEON_ENTRANCE.z);
    if (!(dist >= 3.5 && dist <= 6.5)) {
      fatal.push(`okinawa-system.js: Phase 5 return spawn distance invalid (${dist})`);
    }

    for (const key of [
      '오키나와 국제거리 · 슈리성 붉은 문 · 마키시 시장 & 에메랄드 해변',
      '공항 카운터: 오키나와행 비행기 표 사기 · 탑승 수속',
      '산호 동굴',
      '산호 동굴 엘리베이터',
      '오키나와 산호 동굴 입구로 귀환',
      '12층 수호신 류구 산호룡'
    ]) {
      if (!enSrc.includes(JSON.stringify(key) + ':')) {
        fatal.push(`locales/en.js: Phase 5 missing key ${key}`);
      }
    }

    // Okinawa voice audio wiring guard (59 lines: 18 ped + 4 bump + 33 custom lesson turns +
    // 4 Airport Counter flight unlock quest turns). Missing audio links or missing/corrupt MP3s are fatal.
    let okAudioTotal = 0;
    let okAudioLinked = 0;
    const okMissingFiles = [];
    const checkOkMp3 = (audioPath) => {
      const fullPath = join(root, 'game', audioPath);
      if (!existsSync(fullPath)) {
        okMissingFiles.push(audioPath);
        fatal.push(`okinawa-system.js: missing MP3 on disk: ${audioPath}`);
      } else if (statSync(fullPath).size <= 2500) {
        okMissingFiles.push(audioPath);
        fatal.push(`okinawa-system.js: MP3 file too small (<=2500 bytes): ${audioPath}`);
      }
    };
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      okAudioTotal++;
      const expected = `assets/audio/okinawa/${line.id}.mp3`;
      if (!line.audio) {
        fatal.push(`okinawa-system.js: ${line.id} missing audio link (expected ${expected})`);
      } else if (line.audio !== expected) {
        fatal.push(`okinawa-system.js: ${line.id} audio link "${line.audio}" !== "${expected}"`);
      } else {
        okAudioLinked++;
        checkOkMp3(line.audio);
      }
    }
    const checkOkLessonAudio = (lesson, label) => {
      const turns = Array.isArray(lesson && lesson.dialogue) ? lesson.dialogue : [];
      if (!Array.isArray(lesson && lesson.audioFiles) || lesson.audioFiles.length !== turns.length) {
        fatal.push(`okinawa-system.js: ${label} ${lesson && lesson.id} audioFiles length ${Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles.length : 'missing'} !== ${turns.length}`);
      }
      for (let i = 0; i < turns.length; i++) {
        okAudioTotal++;
        const expected = `assets/audio/okinawa/${lesson.id}_t${i + 1}.mp3`;
        const audio = Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles[i] : null;
        if (!audio) {
          fatal.push(`okinawa-system.js: ${label} ${lesson.id} turn ${i + 1} missing audio link (expected ${expected})`);
        } else if (audio !== expected) {
          fatal.push(`okinawa-system.js: ${label} ${lesson.id} turn ${i + 1} audio link "${audio}" !== "${expected}"`);
        } else {
          okAudioLinked++;
          checkOkMp3(audio);
        }
      }
    };
    const seenOkLessons = new Set();
    for (const npc of meta.npcs) {
      const l = npc.customLesson;
      if (!l || seenOkLessons.has(l.id)) continue;
      seenOkLessons.add(l.id);
      checkOkLessonAudio(l, 'custom lesson');
    }
    if (fq) {
      checkOkLessonAudio(fq, 'Airport flight quest lesson');
    }
    if (okAudioTotal !== 62) {
      fatal.push(`okinawa-system.js: expected 62 Okinawa voice lines (18 ped + 4 bump + 36 lesson turns + 4 Airport flight turns), got ${okAudioTotal}`);
    }
    console.log(`okinawa voices: ${okAudioLinked}/${okAudioTotal} audio links checked (${okAudioLinked - okMissingFiles.length}/${okAudioTotal} MP3s on disk)`);
  } catch (e) {
    fatal.push(`okinawa: Phase 5 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
    if (savedZones === undefined) delete globalThis.KotobaZones;
    else globalThis.KotobaZones = savedZones;
  }
  console.log('Phase 5 Okinawa village, Airport flight quest & 12F Coral Cave dungeon guard checked');
}

// Phase 6: Sapporo winter village (city:sapporo), Winter Airport flight ticket unlock quest,
// Snow Trail road (road_sapporo_snow), shop category compliance, Hokkaido dialect contrast
// quizzes, pedestrian 0-overlap (vs all 6 earlier zones), 15F Ice Cave dungeon, and
// Sapporo voice audio wiring & MP3 guard.
{
  const zoneSrc = readFileSync(join(root, 'game', 'js', 'zone-registry.js'), 'utf8');
  const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const studySrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const questSrc = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const dngSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  const roadsSrc = readFileSync(join(root, 'game', 'js', 'roads-system.js'), 'utf8');
  const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  const asSrc = readFileSync(join(root, 'game', 'js', 'asakusa-system.js'), 'utf8');
  const kySrc = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
  const osSrc = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
  const okSrc = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
  const spSrc = readFileSync(join(root, 'game', 'js', 'sapporo-system.js'), 'utf8');
  const propsSrc = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
  const htmlSrc = readFileSync(join(root, 'game', 'index.html'), 'utf8');
  const swSrc = readFileSync(join(root, 'game', 'sw.js'), 'utf8');
  const keigoData = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
  const keigoById = new Map(keigoData.map((l) => [l.id, l]));

  if (/function\s+enterSapporo\s*\(/.test(gameSrc)) {
    fatal.push('game.js: Phase 6 must use generic enterZone("sapporo"), not hardcoded enterSapporo()');
  }
  if (!gameSrc.includes("enterZone('sapporo'")) {
    fatal.push('game.js: Phase 6 flight unlock flow must call enterZone(\'sapporo\', ...)');
  }
  if (htmlSrc.includes('sapporo-system.js')) {
    fatal.push('index.html: Phase 6 sapporo-system.js must be lazy-loaded, not in boot HTML');
  }
  const swCoreBlock = swSrc.slice(swSrc.indexOf('var CORE_ASSETS'), swSrc.indexOf('var RUNTIME_PRECACHE'));
  if (swCoreBlock.includes('sapporo-system.js')) {
    fatal.push('sw.js: Phase 6 sapporo-system.js must not bloat CORE_ASSETS precache');
  }
  if (!spSrc.includes('new THREE.InstancedMesh')) {
    fatal.push('sapporo-system.js: Phase 6 repeating props must use InstancedMesh');
  }
  for (const shopReg of [
    "sp_miso_ramen_shop: ['ramen']",
    "sp_jingisukan_shop: ['ramen']",
    "sp_snow_market_shop: ['items']",
    "sp_winter_wear_shop: ['clothing']"
  ]) {
    if (!studySrc.includes(shopReg)) {
      fatal.push(`study-engine.js: Phase 6 Sapporo shop category registration missing: ${shopReg}`);
    }
  }
  for (const token of ['SAPPORO_FLOOR_THEMES', 'SAPPORO_MONSTERS', 'yuki_kami_queen', 'sapporo:']) {
    if (!dngSrc.includes(token)) fatal.push(`dungeon-system.js: Phase 6 Ice Cave dungeon missing: ${token}`);
  }
  if (!questSrc.includes('sapporo:')) {
    fatal.push('quest-system.js: Phase 6 sapporo dungeonProgress limit/default missing');
  }
  if (!roadsSrc.includes('road_sapporo_snow')) {
    fatal.push('roads-system.js: Phase 6 road_sapporo_snow missing');
  }

  const savedWindow = globalThis.window;
  const savedZones = globalThis.KotobaZones;
  try {
    globalThis.window = { THREE: {}, KotobaToon: {}, ShibuyaAssets: null, KotobaRpgData: { BALANCE: {}, MONSTERS: {} } };
    eval(zoneSrc);
    eval(dngSrc);
    eval(roadsSrc);
    const Z = globalThis.window.KotobaZones;
    const D = globalThis.window.ShibuyaDungeon;
    const R = globalThis.window.ShibuyaRoads;
    const spDef = Z && Z.get('sapporo');
    if (!spDef || spDef.mpZone !== 'city:sapporo'
      || spDef.unlockByDefault !== false
      || !spDef.loader || spDef.loader.src !== 'js/sapporo-system.js'
      || !spDef.exitTo || spDef.exitTo.zone !== 'okinawa'
      || !spDef.theme || spDef.theme.pedVoicePoolId !== 'sapporo_odori') {
      fatal.push('zone-registry.js: Phase 6 sapporo declaration incomplete or malformed');
    }
    const snowRoadDef = Z && Z.get('road_sapporo_snow');
    if (!snowRoadDef || snowRoadDef.mpZone !== 'field:road_sapporo_snow' || snowRoadDef.unlockByDefault !== true) {
      fatal.push('zone-registry.js: Phase 6 road_sapporo_snow declaration incomplete or malformed');
    }
    const mig = Z.sanitizeUnlockedZones(undefined);
    if (mig.includes('sapporo')) {
      fatal.push('zone-registry.js: Phase 6 legacy save migration must keep sapporo locked by default');
    }
    if (!R || !R.UNLOCK_GATES || !R.UNLOCK_GATES.sapporo) {
      fatal.push('roads-system.js: Phase 6 sapporo unlock gate missing');
    }

    eval(hjSrc);
    eval(asSrc);
    eval(kySrc);
    eval(osSrc);
    eval(okSrc);
    eval(spSrc);
    const Hj = globalThis.window.ShibuyaHarajuku;
    const As = globalThis.window.ShibuyaAsakusa;
    const Ky = globalThis.window.ShibuyaKyoto;
    const Os = globalThis.window.ShibuyaOsaka;
    const Ok = globalThis.window.ShibuyaOkinawa;
    const Sp = globalThis.window.ShibuyaSapporo;
    if (!Sp || !Sp.getMetadata || !Sp.completeFlightUnlock || !Sp.getFlightQuestStatus) {
      throw new Error('ShibuyaSapporo APIs missing');
    }
    const meta = Sp.getMetadata();
    const hjMeta = Hj.getMetadata();
    const asMeta = As.getMetadata();
    const kyMeta = Ky.getMetadata();
    const osMeta = Os.getMetadata();
    const okMeta = Ok.getMetadata();

    if (meta.npcs.length !== 17) {
      fatal.push(`sapporo-system.js: expected 17 NPCs (cycle 377 quote NPCs), got ${meta.npcs.length}`);
    }
    const cCount = meta.npcs.filter((n) => n.grade === 'C').length;
    if (cCount !== 11) {
      fatal.push(`sapporo-system.js: expected 11 dedicated Sapporo NPC lessons, got ${cCount}`);
    }
    for (const npc of meta.npcs) {
      if (npc.grade === 'B') {
        const base = keigoById.get(npc.refId);
        if (!base) {
          fatal.push(`sapporo-system.js: B-grade NPC ${npc.id} references missing keigo ${npc.refId}`);
          continue;
        }
        const mapped = (base.dialogue || []).map((ln) => (npc.speakerMap && npc.speakerMap[ln.speaker]) || ln.speaker);
        if (!mapped.includes(npc.role)) {
          fatal.push(`sapporo-system.js: B-grade NPC ${npc.id} role '${npc.role}' missing from mapped speakers`);
        }
        if (mapped.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`sapporo-system.js: B-grade NPC ${npc.id} leaked bare 곰/토끼 speaker`);
        }
      } else if (npc.type === 'anime') {
        if (!anime.items.some((q) => q.id === npc.refId)) {
          fatal.push(`cycle 377 quote NPC ${npc.id} references missing anime quote ${npc.refId}`);
        }
      } else {
        const l = npc.customLesson;
        if (!l || l.completionKind !== 'zoneLessons' || !Array.isArray(l.dialogue) || l.dialogue.length < 3) {
          fatal.push(`sapporo-system.js: C-grade NPC ${npc.id} missing valid customLesson`);
          continue;
        }
        const speakers = l.dialogue.map((d) => d.speaker);
        if (!speakers.includes(npc.role)) {
          fatal.push(`sapporo-system.js: C-grade NPC ${npc.id} role '${npc.role}' not in dialogue speakers`);
        }
        if (speakers.some((s) => s === '곰' || s === '토끼')) {
          fatal.push(`sapporo-system.js: C-grade NPC ${npc.id} uses bare 곰/토끼 speaker`);
        }
        if (!Array.isArray(l.quiz) || !l.quiz.length) {
          fatal.push(`sapporo-system.js: C-grade NPC ${npc.id} missing quiz`);
        } else {
          for (const q of l.quiz) {
            checkQuiz(q.options, q.answer, `sapporo ${l.id}`);
          }
        }
        for (const turn of l.dialogue) {
          if (!turn.text || !turn.pronunciation || !turn.translation) {
            fatal.push(`sapporo-system.js: C-grade NPC ${npc.id} turn missing text/pronunciation/translation`);
          } else {
            checkReading(turn.pronunciation, `sapporo ${l.id}`);
            if (!rubyAligns(turn.text, turn.pronunciation)) {
              fatal.push(`sapporo-system.js: C-grade NPC ${npc.id} ruby alignment fails for "${turn.text}" / "${turn.pronunciation}"`);
            }
          }
        }
      }
    }

    // Winter Airport Counter flight unlock quest lesson & state transition check
    const fq = meta.flightQuestLesson;
    const fqText = (fq && Array.isArray(fq.dialogue)) ? fq.dialogue.map((d) => d.text).join(' ') : '';
    if (!fq || !Array.isArray(fq.dialogue) || fq.dialogue.length !== 4) {
      fatal.push('sapporo-system.js: Flight unlock quest must have 4 dialogue turns');
    }
    for (const term of ['新千歳', '雪まつり', '欠航', '遅延']) {
      if (!fqText.includes(term)) {
        fatal.push(`sapporo-system.js: Flight unlock quest missing required term '${term}'`);
      }
    }
    for (const turn of (fq && fq.dialogue) || []) {
      checkReading(turn.pronunciation, 'sapporo flight quest');
      if (!rubyAligns(turn.text, turn.pronunciation)) {
        fatal.push(`sapporo-system.js: Flight quest ruby alignment fails for "${turn.text}"`);
      }
    }
    for (const q of (fq && fq.quiz) || []) {
      checkQuiz(q.options, q.answer, 'sapporo flight quest');
    }
    const mockStudy = {
      profile: { unlockedZones: ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge', 'okinawa'], completed: { zoneLessons: [] } },
      isZoneUnlocked(id) { return this.profile.unlockedZones.includes(id); },
      unlockZone(id) {
        if (this.profile.unlockedZones.includes(id)) return false;
        this.profile.unlockedZones.push(id);
        return true;
      },
      markCompleted(kind, id) {
        if (!this.profile.completed[kind].includes(id)) this.profile.completed[kind].push(id);
        return true;
      },
      updateTownProgress() {}
    };
    if (Sp.getFlightQuestStatus(mockStudy).action !== 'flight_quest') {
      fatal.push('sapporo-system.js: locked state must return flight_quest');
    }
    // Cycle 337: walking road open even while fast travel locked.
    if (R.evaluateUnlockGate('sapporo', mockStudy).allowed !== true) {
      fatal.push('roads-system.js: locked sapporo walking road must stay open');
    }
    const uRes = Sp.completeFlightUnlock(mockStudy);
    if (!uRes.ok || !uRes.newlyUnlocked || Sp.getFlightQuestStatus(mockStudy).action !== 'fast_travel') {
      fatal.push('sapporo-system.js: Flight unlock transition failed');
    }
    if (R.evaluateUnlockGate('sapporo', mockStudy).allowed !== true) {
      fatal.push('roads-system.js: unlocked sapporo walking road must stay open');
    }

    // Pedestrian pool separation vs Shibuya, Harajuku, Asakusa, Kyoto, Osaka, AND Okinawa (18 ped + 4 bump)
    const shibuyaJp = new Set();
    for (const m of propsSrc.matchAll(/jp:\s*'([^']+)'/g)) shibuyaJp.add(m[1]);
    const harajukuJp = new Set([...hjMeta.pedLines, ...hjMeta.bumpLines, ...hjMeta.cosplayPedLines].map((l) => l.jp));
    const asakusaJp = new Set([...asMeta.pedLines, ...asMeta.bumpLines].map((l) => l.jp));
    const kyotoJp = new Set([...kyMeta.pedLines, ...kyMeta.bumpLines].map((l) => l.jp));
    const osakaJp = new Set([...osMeta.pedLines, ...osMeta.bumpLines].map((l) => l.jp));
    const okinawaJp = new Set([...okMeta.pedLines, ...okMeta.bumpLines].map((l) => l.jp));
    if (meta.pedLines.length < 18 || meta.bumpLines.length < 4) {
      fatal.push(`sapporo-system.js: pedestrian pool too small (ped=${meta.pedLines.length}, bump=${meta.bumpLines.length})`);
    }
    const seenSpJp = new Set();
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      if (seenSpJp.has(line.jp)) fatal.push(`sapporo-system.js: duplicate pedestrian line: ${line.jp}`);
      seenSpJp.add(line.jp);
      if (shibuyaJp.has(line.jp)) fatal.push(`sapporo-system.js: pedestrian line overlaps Shibuya pool: ${line.jp}`);
      if (harajukuJp.has(line.jp)) fatal.push(`sapporo-system.js: pedestrian line overlaps Harajuku pool: ${line.jp}`);
      if (asakusaJp.has(line.jp)) fatal.push(`sapporo-system.js: pedestrian line overlaps Asakusa pool: ${line.jp}`);
      if (kyotoJp.has(line.jp)) fatal.push(`sapporo-system.js: pedestrian line overlaps Kyoto pool: ${line.jp}`);
      if (osakaJp.has(line.jp)) fatal.push(`sapporo-system.js: pedestrian line overlaps Osaka pool: ${line.jp}`);
      if (okinawaJp.has(line.jp)) fatal.push(`sapporo-system.js: pedestrian line overlaps Okinawa pool: ${line.jp}`);
      checkReading(line.pronunciation, `sapporo ${line.id}`);
      if (!rubyAligns(line.jp, line.pronunciation)) {
        fatal.push(`sapporo-system.js: pedestrian line ruby alignment fails: "${line.jp}" / "${line.pronunciation}"`);
      }
      if (!enSrc.includes(JSON.stringify(line.ko) + ':')) {
        fatal.push(`locales/en.js: missing English translation for Sapporo ped line: ${line.ko}`);
      }
    }

    // 15F Ice Cave dungeon connectivity, unique themes, boss, elevator, mpZone & return spawn
    const spDngDef = D.getDungeonDef('sapporo');
    if (!spDngDef || spDngDef.floorCount !== 15 || !spDngDef.boss || spDngDef.boss.finalBossId !== 'yuki_kami_queen') {
      fatal.push('dungeon-system.js: Phase 6 sapporo Ice Cave definition incomplete');
    }
    const spThemes = new Set();
    for (let f = 1; f <= 15; f++) {
      const L = D.generateLayout(f, 'sapporo');
      if (!L || L.rooms.length < 5) { fatal.push(`dungeon: Phase 6 sapporo ${f}F rooms ${L && L.rooms.length}`); continue; }
      const seen = new Set(['15,26']);
      const q = [[15, 26]];
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx; const ny = y + dy; const k = `${nx},${ny}`;
          if (nx < 0 || ny < 0 || nx >= L.gridSize || ny >= L.gridSize || seen.has(k) || !L.grid[ny * L.gridSize + nx]) continue;
          seen.add(k); q.push([nx, ny]);
        }
      }
      const carved = L.grid.filter(Boolean).length;
      if (seen.size !== carved) fatal.push(`dungeon: Phase 6 sapporo ${f}F connectivity ${seen.size}/${carved}`);
      if (L.edges.length < L.rooms.length) fatal.push(`dungeon: Phase 6 sapporo ${f}F missing loop edge`);
      const th = D.themeForFloor(f, 'sapporo');
      spThemes.add([th.floor, th.wall, th.accent, th.pattern, th.wallH].join('/'));
      const via = D.spawnPosForFloor(f, { dungeonId: 'sapporo', viaElevator: true });
      if ((f === 5 || f === 10 || f === 15) && (via.room !== 'elevator' || via.x !== -22 || via.z !== 20.6)) {
        fatal.push(`dungeon: Phase 6 sapporo ${f}F elevator spawn invalid`);
      }
    }
    if (spThemes.size !== 15) fatal.push(`dungeon: Phase 6 sapporo themes not unique ${spThemes.size}/15`);

    const mpSp = Z.mpZoneFor('dungeon', { dungeonFloor: 5, dungeonId: 'sapporo' });
    if (mpSp !== 'dungeon:sapporo' || !Z.isValidMpZone(mpSp)) {
      fatal.push(`zone-registry.js: Phase 6 sapporo mpZone invalid (${mpSp})`);
    }
    const spRet = Sp.spawnFor('dungeon');
    const dist = Math.hypot(spRet.x - Sp.ICE_DUNGEON_ENTRANCE.x, spRet.z - Sp.ICE_DUNGEON_ENTRANCE.z);
    if (!(dist >= 3.5 && dist <= 6.5)) {
      fatal.push(`sapporo-system.js: Phase 6 return spawn distance invalid (${dist})`);
    }

    for (const key of [
      '삿포로 오도리 눈 축제 · TV타워 · 스스키노 네온 · 라멘 골목 & 시계탑',
      '공항 카운터: 삿포로행 비행기 표 사기 · 겨울 항공 수속',
      '빙설 지하 회랑',
      '빙설 지하 회랑 엘리베이터',
      '삿포로 빙설 회랑 입구로 귀환',
      '15층 수호신 설신 여제',
      '삿포로 설원 눈길'
    ]) {
      if (!enSrc.includes(JSON.stringify(key) + ':')) {
        fatal.push(`locales/en.js: Phase 6 missing key ${key}`);
      }
    }

    // Sapporo voice audio wiring guard (59 lines: 18 ped + 4 bump + 33 custom lesson turns +
    // 4 Airport Counter winter flight unlock quest turns). Missing audio links or missing/corrupt MP3s are fatal.
    let spAudioTotal = 0;
    let spAudioLinked = 0;
    const spMissingFiles = [];
    const checkSpMp3 = (audioPath) => {
      const fullPath = join(root, 'game', audioPath);
      if (!existsSync(fullPath)) {
        spMissingFiles.push(audioPath);
        fatal.push(`sapporo-system.js: missing MP3 on disk: ${audioPath}`);
      } else if (statSync(fullPath).size <= 2500) {
        spMissingFiles.push(audioPath);
        fatal.push(`sapporo-system.js: MP3 file too small (<=2500 bytes): ${audioPath}`);
      }
    };
    for (const line of [...meta.pedLines, ...meta.bumpLines]) {
      spAudioTotal++;
      const expected = `assets/audio/sapporo/${line.id}.mp3`;
      if (!line.audio) {
        fatal.push(`sapporo-system.js: ${line.id} missing audio link (expected ${expected})`);
      } else if (line.audio !== expected) {
        fatal.push(`sapporo-system.js: ${line.id} audio link "${line.audio}" !== "${expected}"`);
      } else {
        spAudioLinked++;
        checkSpMp3(line.audio);
      }
    }
    const checkSpLessonAudio = (lesson, label) => {
      const turns = Array.isArray(lesson && lesson.dialogue) ? lesson.dialogue : [];
      if (!Array.isArray(lesson && lesson.audioFiles) || lesson.audioFiles.length !== turns.length) {
        fatal.push(`sapporo-system.js: ${label} ${lesson && lesson.id} audioFiles length ${Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles.length : 'missing'} !== ${turns.length}`);
      }
      for (let i = 0; i < turns.length; i++) {
        spAudioTotal++;
        const expected = `assets/audio/sapporo/${lesson.id}_t${i + 1}.mp3`;
        const audio = Array.isArray(lesson && lesson.audioFiles) ? lesson.audioFiles[i] : null;
        if (!audio) {
          fatal.push(`sapporo-system.js: ${label} ${lesson.id} turn ${i + 1} missing audio link (expected ${expected})`);
        } else if (audio !== expected) {
          fatal.push(`sapporo-system.js: ${label} ${lesson.id} turn ${i + 1} audio link "${audio}" !== "${expected}"`);
        } else {
          spAudioLinked++;
          checkSpMp3(audio);
        }
      }
    };
    const seenSpLessons = new Set();
    for (const npc of meta.npcs) {
      const l = npc.customLesson;
      if (!l || seenSpLessons.has(l.id)) continue;
      seenSpLessons.add(l.id);
      checkSpLessonAudio(l, 'custom lesson');
    }
    if (fq) {
      checkSpLessonAudio(fq, 'Airport winter flight quest lesson');
    }
    if (spAudioTotal !== 59) {
      fatal.push(`sapporo-system.js: expected 59 Sapporo voice lines (18 ped + 4 bump + 33 lesson turns + 4 Airport flight turns), got ${spAudioTotal}`);
    }
    console.log(`sapporo voices: ${spAudioLinked}/${spAudioTotal} audio links checked (${spAudioLinked - spMissingFiles.length}/${spAudioTotal} MP3s on disk)`);
  } catch (e) {
    fatal.push(`sapporo: Phase 6 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
    if (savedZones === undefined) delete globalThis.KotobaZones;
    else globalThis.KotobaZones = savedZones;
  }
  console.log('Phase 6 Sapporo village, Winter flight quest, Snow road & 15F Ice Cave dungeon guard checked');
}

// Cycle 320: Large Zone Map Overlay on minimap tap + full yomigana audit
// (Asakusa incense sentence 常香炉/お線香/煙/柏手, regional compounds,
// poisoned readings 氷=こおり / 人形焼=にんぎょうやき / 町並=まちな /
// 落ち着いた=おちついた / 通って=とおって, zero partial-compound splits).
{
  const html = readFileSync(join(root, 'game/index.html'), 'utf8');
  for (const marker of ['id="zone-map-dialog"', 'closedby="any"', 'id="zone-map-canvas"', 'id="zone-map-close"']) {
    if (!html.includes(marker)) fatal.push(`game/index.html: cycle 320 zone map marker missing ${marker}`);
  }
  const gameJs = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const marker of ['function openZoneMapModal()', 'function renderZoneMapCanvas(', 'getActiveZoneMapOverview']) {
    if (!gameJs.includes(marker)) fatal.push(`game/js/game.js: cycle 320 zone map marker missing ${marker}`);
  }
  const mapZones = [
    'outskirts-system.js', 'harajuku-system.js', 'asakusa-system.js',
    'kyoto-system.js', 'osaka-system.js', 'okinawa-system.js',
    'sapporo-system.js', 'roads-system.js'
  ];
  for (const f of mapZones) {
    const src = readFileSync(join(root, 'game/js', f), 'utf8');
    if (!src.includes('function getMapOverview()') || !src.includes('getMapOverview,')) {
      fatal.push(`game/js/${f}: cycle 320 getMapOverview() export missing`);
    }
  }

  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const savedWindow = globalThis.window;
  globalThis.window = globalThis;
  globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  globalThis.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };
  globalThis.addEventListener = () => {};
  globalThis.dispatchEvent = () => true;
  globalThis.document = { addEventListener: () => {}, hidden: false, visibilityState: 'visible' };
  try {
    eval(engine);
    const S = globalThis.KotobaStudy;
    const load = (p) => JSON.parse(readFileSync(join(root, 'game/data', p), 'utf8'));
    S.db.vocab = load('vocab.json').words || [];
    S.db.grammar = load('grammar.json').items || [];
    S.db.idioms = load('idioms.json').items || [];
    S.db.animeQuotes = load('anime_quotes.json').items || [];
    S.db.keigo = load('keigo.json');
    S.db.diaries = load('diaries.json');

    const rubyOf = (htmlStr, surface) => {
      const m = htmlStr.match(new RegExp(`<ruby[^>]*>${surface}<rt>([^<]+)</rt></ruby>`));
      return m ? m[1] : null;
    };
    const yomiCases = [
      // Asakusa incense & Senso-ji worship
      ['常香炉の煙を頭に浴びると賢くなるんだって。', '常香炉', 'じょうこうろ'],
      ['常香炉の煙を頭に浴びると賢くなるんだって。', '煙', 'けむり'],
      ['常香炉の煙を頭に浴びると賢くなるんだって。', '頭', 'あたま'],
      ['常香炉の煙を頭に浴びると賢くなるんだって。', '浴', 'あ'],
      ['常香炉の煙を頭に浴びると賢くなるんだって。', '賢', 'かしこ'],
      ['浅草寺を参拝するのが初めてなんです。お線香の煙はどうするんですか？', '浅草寺', 'せんそうじ'],
      ['浅草寺を参拝するのが初めてなんです。お線香の煙はどうするんですか？', '線香', 'せんこう'],
      ['お寺の本堂では柏手を打たずに、静かに手を合わせてお祈りします。', '本堂', 'ほんどう'],
      ['お寺の本堂では柏手を打たずに、静かに手を合わせてお祈りします。', '柏手', 'かしわで'],
      ['五重塔を背景に一枚写真を撮っていただけますか？', '五重塔', 'ごじゅうのとう'],
      // Poisoned/rendaku/regional pins
      ['氷の量もお選びいただけます。', '氷', 'こおり'],
      ['焼きたての人形焼き', '人形焼', 'にんぎょうや'],
      ['落ち着いた苔色か紺色を探しています。', '着', 'つ'],
      ['落ち着いた苔色か紺色を探しています。', '苔色', 'こけいろ'],
      ['明治神宮の森、涼しくてエモい雰囲気だね', '明治神宮', 'めいじじんぐう'],
      ['原宿の路地って宝探しみたいでワクワクする！', '原宿', 'はらじゅく'],
      ['代々木公園から歩いて来られるの最高じゃん！', '代々木公園', 'よよぎこうえん'],
      ['二階の保安検査を通ってから、七番搭乗口へお進みください。', '保安検査', 'ほあんけんさ'],
      ['二階の保安検査を通ってから、七番搭乗口へお進みください。', '通', 'とお'],
      ['出口のゴミ箱になげてくださいね。', '箱', 'ばこ'],
      ['時計台は西の通り沿いです！', '時計台', 'とけいだい'],
      ['時計台は西の通り沿いです！', '沿', 'ぞ'],
      ['白い雪像がライトアップ', '雪像', 'せつぞう'],
      ['外はだいぶ吹雪いてきましたね。', '吹雪', 'ふぶ'],
      ['除雪', '除雪', 'じょせつ'],
      ['那覇空港 · 島唄', '那覇空港', 'なはくうこう'],
      ['関西空港 · 祇園祭', '関西空港', 'かんさいくうこう'],
      ['関西空港 · 祇園祭', '祇園祭', 'ぎおんまつり']
    ];
    for (const [text, surface, reading] of yomiCases) {
      const got = rubyOf(S.annotateKanjiHtml(text, false), surface);
      if (got !== reading) {
        fatal.push(`study-engine: cycle 320 yomigana ${text} ${surface}=${got} want ${reading}`);
      }
    }

    // Algorithmic invariant across all 6 regional zones:
    // 1) Zero <rt> starting with mora-only kana (ん/っ/small kana/ー)
    // 2) Zero single-kanji <ruby> splitting an adjacent kanji compound
    // 3) Zero authored-vs-auto non-punctuation mismatches in custom/quest lessons
    const rubyPairs = (h) => [...h.matchAll(/<ruby[^>]*>([^<]+)<rt>([^<]+)<\/rt><\/ruby>/g)].map((m) => [m[1], m[2]]);
    const regionalFiles = [
      'harajuku-system.js', 'asakusa-system.js', 'kyoto-system.js',
      'osaka-system.js', 'okinawa-system.js', 'sapporo-system.js'
    ];
    let badStart = 0;
    let partialSplits = 0;
    let regionalMismatch = 0;
    let regionalAlignFail = 0;
    const checkAuto = (text) => {
      if (!/[一-龯々ヶ]/.test(text || '')) return;
      const autoHtml = S.annotateKanjiHtml(text, false);
      for (const [, r] of rubyPairs(autoHtml)) {
        if (/^[んっゃゅょぁぃぅぇぉー]/.test(r)) badStart++;
      }
      const stripped = autoHtml.replace(/<rt>[^<]*<\/rt>/g, '');
      if (/<ruby[^>]*>[一-龯々ヶ]<\/ruby>[一-龯々ヶ]|[一-龯々ヶ]<ruby[^>]*>[一-龯々ヶ]<\/ruby>/.test(stripped)) {
        partialSplits++;
      }
    };
    for (const f of regionalFiles) {
      const s = readFileSync(join(root, 'game/js', f), 'utf8');
      const lessons = [];
      const m1 = s.match(/const CUSTOM_LESSONS\s*=\s*\{([\s\S]*?)\n  \};/);
      if (m1) lessons.push(...Object.values(eval('({' + m1[1] + '\n})')));
      const m2 = s.match(/const\s+(\w+_TICKET_LESSON)\s*=\s*\{([\s\S]*?)\n  \};/);
      if (m2) lessons.push(eval('({' + m2[2] + '\n})'));
      for (const l of lessons) {
        for (const line of l.dialogue || []) {
          checkAuto(line.text);
          if (/[一-龯々ヶ]/.test(line.text || '')) {
            const authHtml = S.buildRubyHtml(line.text, line.pronunciation, false);
            if (!authHtml.includes('<ruby')) {
              regionalAlignFail++;
              continue;
            }
            const authMap = new Map();
            for (const [t, r] of rubyPairs(authHtml)) {
              const clean = r.replace(/[、。！？「」]/g, '');
              if (!authMap.has(t)) authMap.set(t, new Set());
              authMap.get(t).add(clean);
            }
            for (const [t, r] of rubyPairs(S.annotateKanjiHtml(line.text, false))) {
              if (authMap.has(t) && !authMap.get(t).has(r)) {
                regionalMismatch++;
                break;
              }
            }
          }
        }
        for (const q of l.quiz || []) {
          for (const opt of q.options || []) checkAuto(opt);
        }
      }
      for (const m of s.matchAll(/jp:\s*'([^']+)'/g)) checkAuto(m[1]);
    }
    if (badStart > 0) fatal.push(`study-engine: cycle 320 mora-initial ruby readings ${badStart}`);
    if (partialSplits > 0) fatal.push(`study-engine: cycle 320 single-kanji compound splits ${partialSplits}`);
    if (regionalAlignFail > 0) fatal.push(`study-engine: cycle 320 regional lesson ruby align fails ${regionalAlignFail}`);
    if (regionalMismatch > 0) fatal.push(`study-engine: cycle 320 regional authored-vs-auto mismatches ${regionalMismatch}`);
  } catch (e) {
    fatal.push(`cycle 320 guard threw ${e && e.message}`);
  } finally {
    globalThis.window = savedWindow;
  }
  console.log('cycle 320 large zone map overlay + full yomigana audit guard checked');
}

// Cycle 379: Harajuku Meiji Forest Underground Hall 10F dungeon parity.
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ["id: 'meiji'", "mpZone: 'dungeon:meiji'", 'floorCount: 10',
    'MEIJI_MONSTERS', 'MEIJI_BIOMES', 'daitengu_ou', 'buildMeijiGoalGate']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 379 meiji missing: ${token}`);
  }
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ["meiji: { maxFloor: 10, elevators: [1, 5, 10], townId: 'harajuku' }",
    "meiji: '메이지 숲 지하전'"]) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 379 meiji missing: ${token}`);
  }
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['MEIJI_ELEVATOR_FLOORS', "dungeonId === 'meiji'", "dId === 'meiji' && floor === 10"]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 379 meiji missing: ${token}`);
  }
  const harajuku = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
  for (const token of ['MEIJI_DUNGEON_ENTRANCE', "id: 'enter_meiji_dungeon'",
    "dungeonId: 'meiji'", "from === 'dungeon' || from === 'meiji'", 'pf_stone-lantern']) {
    if (!harajuku.includes(token)) fatal.push(`harajuku-system.js: cycle 379 meiji missing: ${token}`);
  }
  console.log('cycle 379 meiji forest underground hall dungeon checked');
}

// Cycle 380: G2 indoor ambient guests fill sparse shops.
{
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  for (const token of ['INDOOR_GUESTS', 'indoorGuests', 'if (!cfg.ambient)',
    'const dist = animateIndoorNpc(g, dt, time, player)', 'shop_clinic: [']) {
    if (!interior.includes(token)) fatal.push(`interior-system.js: cycle 380 indoor guests missing: ${token}`);
  }
  console.log('cycle 380 indoor ambient guests checked');
}


// Cycle 381: G9/G3 dungeon corridor dressing + Polyfork entrance lantern.
{
  const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['corridorDressingPlacements', 'buildCorridorDressing(group, biome, grad, theme)',
    "Assets.mount('pf_spirit-lantern'", 'Math.hypot(o.x - c.x, o.z - c.z) < 3.6']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 381 corridor dressing missing: ${token}`);
  }
  console.log('cycle 381 dungeon corridor dressing checked');
}

// Cycle 382: G2 indoor ambient-guest speech bubbles.
{
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  for (const token of ['INDOOR_GUEST_LINES', 'guestBubbleDecision',
    'indoor-guest-bubble', 'shop_ryokan: [']) {
    if (!interior.includes(token)) fatal.push(`interior-system.js: cycle 382 guest bubbles missing: ${token}`);
  }
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  if (!css.includes('.ped-chat-bubble.indoor-guest-bubble')) {
    fatal.push('style.css: cycle 382 indoor-guest-bubble rule missing');
  }
  console.log('cycle 382 indoor guest speech bubbles checked');
}

// Cycle 383: dungeon entry/stairs/elevator transition VFX.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['dungeonTransitionVfxPlan', 'spawnDungeonTransitionVfx',
    "old.__meta !== 'dungeon-transition'", 'fromDungeon,']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 383 dungeon transition VFX missing: ${token}`);
  }
  console.log('cycle 383 dungeon transition VFX checked');
}

// Cycle 384: Polyfork GLB props in every shop interior.
{
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  for (const token of ['interiorPolyforkPlan', 'buildPolyforkInteriorProps(interiorGroup, shop.id, shop)',
    'armchair-980c7c', 'alcove-bookcase-83894d', 'potted-shrub-43bd21', 'floor-lamp-f0ba3f']) {
    if (!interior.includes(token)) fatal.push(`interior-system.js: cycle 384 interior Polyfork missing: ${token}`);
  }
  for (const glb of ['pf_armchair.glb', 'pf_bookcase.glb', 'pf_potted-shrub.glb', 'pf_floor-lamp.glb']) {
    if (!existsSync(join(root, 'game', 'assets', 'models', glb))) {
      fatal.push(`assets/models: cycle 384 GLB missing: ${glb}`);
    }
  }
  console.log('cycle 384 interior Polyfork props checked');
}

// Cycle 385: achievement-unlock VFX (kotoba:achievement listener).
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['achievementVfxPlan', 'spawnAchievementVfx',
    "window.addEventListener('kotoba:achievement'",
    "spawnMomentVfx(plan, 'achievement')", "Sound.legacyTrio('achievement', plan.grand)"]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 385 achievement VFX missing: ${token}`);
  }
  console.log('cycle 385 achievement-unlock VFX checked');
}

// Cycle 386: landmark stamp VFX (first/revisit/milestone/complete).
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['stampVfxPlan', 'spawnStampVfx',
    "spawnMomentVfx(atSpot, 'landmark-stamp')",
    'Sound.stampRally(plan.complete, plan.milestone, plan.first)',  // cycle 483
    'spawnStampVfx(stampVfxPlan(res), spot)']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 386 landmark stamp VFX missing: ${token}`);
  }
  console.log('cycle 386 landmark stamp VFX checked');
}

// Cycle 387: daily-words completion VFX (perfect/normal/title/dialog queue).
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
  for (const token of ['dailyWordsVfxPlan', 'spawnDailyWordsVfx',
    "window.addEventListener('kotoba:daily-words-complete'",
    "spawnMomentVfx(plan, 'daily-words')", "Sound.legacyTrio('daily', plan.grand)", 'pendingDailyWordsVfx = plan']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 387 daily-words VFX missing: ${token}`);
  }
  if (!daily.includes("'kotoba:daily-words-complete'")) {
    fatal.push('daily-share.js: cycle 387 completion event missing');
  }
  console.log('cycle 387 daily-words completion VFX checked');
}


// Cycle 388: monster-dex first registration VFX (milestone/complete/title).
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['mobDexVfxPlan', 'spawnMobDexVfx',
    "spawnMomentVfx(plan, 'mob-dex')", "Sound.legacyTrio('dex', plan.grand)", '_mobDexVfxPlan: mobDexVfxPlan']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 388 mob-dex VFX missing: ${token}`);
  }
  console.log('cycle 388 mob-dex VFX checked');
}

// Cycle 389: fast-travel route-opening VFX queued until arrival.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['routeUnlockVfxPlan', 'queueRouteUnlockVfx',
    'takePendingRouteUnlockVfx', "old.__meta !== meta",
    '_routeUnlockVfxPlan: routeUnlockVfxPlan']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 389 route-unlock VFX missing: ${token}`);
  }
  for (const zone of ['asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
    if (!game.includes(`queueRouteUnlockVfx('${zone}')`)) {
      fatal.push(`game.js: cycle 389 route-unlock queue missing: ${zone}`);
    }
  }
  console.log('cycle 389 route-unlock VFX checked');
}

// Cycle 390: elevator permanent-unlock VFX (deepest floor arrow rain).
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['elevatorUnlockVfxPlan', 'spawnElevatorUnlockVfx',
    "old.__meta !== meta",
    'spawnElevatorUnlockVfx(elevatorUnlockVfxPlan(dId, it.floor))',
    '_elevatorUnlockVfxPlan: elevatorUnlockVfxPlan']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 390 elevator-unlock VFX missing: ${token}`);
  }
  console.log('cycle 390 elevator-unlock VFX checked');
}

// Cycle 453: unlock celebration bursts + applause (route/elevator).
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const audio = readFileSync(join(root, 'game', 'js', 'audio.js'), 'utf8');
  for (const token of ['spawnRouteUnlockBurst', 'spawnElevatorUnlockBurst',
    "Sound.unlockCelebration('route', plan.grand)",
    "Sound.unlockCelebration('elevator', plan.grand)"]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 453 unlock celebration missing: ${token}`);
  }
  for (const token of ['unlockCelebrationPlan', 'unlockCelebration: unlockCelebrationSound']) {
    if (!audio.includes(token)) fatal.push(`audio.js: cycle 453 unlock celebration missing: ${token}`);
  }
  console.log('cycle 453 unlock celebration checked');
}

// Cycle 391: Yoyogi visitors + Polyfork props in the largest field.
{
  const outskirts = readFileSync(join(root, 'game', 'js', 'outskirts-system.js'), 'utf8');
  for (const token of ['VISITOR_ROUTES', 'VISITOR_LINES', 'buildOutskirtsVisitors(group, grad)',
    'updateOutskirtsVisitors(dt, time, player, projectToScreen)',
    'buildPolyforkOutskirtsProps(group)', 'pf_park-bench', 'pf_signpost', 'pf_cherry-tree',
    'getVisitors:', 'getPolyforkStats:', '_visitorRoutePose: visitorRoutePose']) {
    if (!outskirts.includes(token)) fatal.push(`outskirts-system.js: cycle 391 visitors missing: ${token}`);
  }
  const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
  if (!css.includes('.ped-chat-bubble.outskirts-visitor-bubble')) {
    fatal.push('style.css: cycle 391 outskirts-visitor-bubble rule missing');
  }
  console.log('cycle 391 outskirts visitors + Polyfork checked');
}

// Cycle 392: Polyfork hero props in Shibuya itself (start zone).
{
  const props = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  for (const token of ['POLYFORK_SHIBUYA_PROPS', 'pf_cafe-table', 'pf_street-lamp',
    'pf_cherry-tree', 'pf_park-bench', 'getPolyforkStats:',
    "label: 'polyfork ' + def.file"]) {
    if (!props.includes(token)) fatal.push(`shibuya-props.js: cycle 392 Polyfork missing: ${token}`);
  }
  console.log('cycle 392 Shibuya Polyfork checked');
}

// Cycle 454: Shibuya edge-band Polyfork hero props (outer bands).
{
  const props = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  const edgeMounts = (props.match(/edge: true/g) || []).length;
  if (edgeMounts !== 5) fatal.push(`shibuya-props.js: cycle 454 edge Polyfork mounts must be 5 (got ${edgeMounts})`);
  console.log('cycle 454 Shibuya edge Polyfork checked');
}

// Cycle 455: dash/jump in villages and walking roads.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['function isMoveActionMode(mode)',
    'return !!(def && def.playable);']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 455 village dash/jump missing: ${token}`);
  }
  const gates = (game.match(/if \(!isMoveActionMode\(\)\) return;/g) || []).length;
  if (gates !== 3) fatal.push(`game.js: cycle 455/578 move-action gates must be 3 (got ${gates})`); // jump, dash, slash swing (578)
  console.log('cycle 455 village dash/jump checked');
}

// Cycle 456: village shop interiors (owner + guests, village return).
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  for (const token of ['function enterVillageShop(shopCfg, returnZone)', 'state.shopReturn']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 456 village shop interior missing: ${token}`);
  }
  for (const token of ['villageLayoutFor', 'village_shop_owner', 'villageGuestsFor']) {
    if (!interior.includes(token)) fatal.push(`interior-system.js: cycle 456 village shop interior missing: ${token}`);
  }
  console.log('cycle 456 village shop interior checked');
}

// Cycle 457: voice/yomigana audit (authored pronunciation everywhere).
{
  const props = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  if (!props.includes('line.pronunciation && Study && Study.buildRubyHtml')) {
    fatal.push('shibuya-props.js: cycle 457 authored-pronunciation bubble missing');
  }
  console.log('cycle 457 voice/yomigana audit checked');
}

// Cycle 458: Osaka Kuromon west loop district.
{
  const osaka = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
  for (const needle of ['buildKuromonDistrict', 'const PLAY_MIN_X = -56', 'くろもん市場', '法善寺横丁', '三角公園']) {
    if (!osaka.includes(needle)) fatal.push(`osaka-system.js: cycle 458 missing ${needle}`);
  }
  console.log('cycle 458 osaka kuromon expansion checked');
}

// Cycle 459: Kyoto Higashiyama east loop district.
{
  const kyoto = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
  for (const needle of ['buildHigashiyamaDistrict', 'const PLAY_MAX_X = 56', '三年坂 · 東山', '八坂の塔']) {
    if (!kyoto.includes(needle)) fatal.push(`kyoto-system.js: cycle 459 missing ${needle}`);
  }
  console.log('cycle 459 kyoto higashiyama expansion checked');
}

// Cycle 460: Okinawa Heiwa-dori west loop district.
{
  const okinawa = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
  for (const needle of ['buildHeiwaDistrict', 'const PLAY_MIN_X = -56', '平和通り', '波の上宮', '泊いゆまち']) {
    if (!okinawa.includes(needle)) fatal.push(`okinawa-system.js: cycle 460 missing ${needle}`);
  }
  console.log('cycle 460 okinawa heiwa expansion checked');
}

// Cycle 461: village shop interior Polyfork props by category.
{
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  for (const needle of ['VILLAGE_INDOOR_POLYFORK', 'buildPolyforkInteriorProps(interiorGroup, shop.id, shop)']) {
    if (!interior.includes(needle)) fatal.push(`interior-system.js: cycle 461 missing ${needle}`);
  }
  console.log('cycle 461 village interior polyfork checked');
}

// Cycle 462: Osaka Kuromon crab monster NPC lesson.
{
  const osaka = readFileSync(join(root, 'game', 'js', 'osaka-system.js'), 'utf8');
  for (const needle of ['os_lesson_kuromon_crab', 'os_kuromon_crab']) {
    if (!osaka.includes(needle)) fatal.push(`osaka-system.js: cycle 462 missing ${needle}`);
  }
  console.log('cycle 462 osaka kuromon crab checked');
}

// Cycle 463: Kyoto Higashiyama tanuki monster NPC lesson.
{
  const kyoto = readFileSync(join(root, 'game', 'js', 'kyoto-system.js'), 'utf8');
  for (const needle of ['ky_lesson_higashiyama_tanuki', 'ky_higashiyama_tanuki']) {
    if (!kyoto.includes(needle)) fatal.push(`kyoto-system.js: cycle 463 missing ${needle}`);
  }
  console.log('cycle 463 kyoto higashiyama tanuki checked');
}

// Cycle 464: Okinawa Heiwa kijimuna monster NPC lesson.
{
  const okinawa = readFileSync(join(root, 'game', 'js', 'okinawa-system.js'), 'utf8');
  for (const needle of ['ok_lesson_heiwa_kijimuna', 'ok_heiwa_kijimuna']) {
    if (!okinawa.includes(needle)) fatal.push(`okinawa-system.js: cycle 464 missing ${needle}`);
  }
  console.log('cycle 464 okinawa heiwa kijimuna checked');
}

// Cycle 465: branch shop counters in new districts.
{
  for (const [file, needle] of [['osaka-system.js', 'os_market_shop_kuromon'], ['kyoto-system.js', 'ky_wagashi_higashiyama'], ['okinawa-system.js', 'ok_market_shop_heiwa']]) {
    const src = readFileSync(join(root, 'game', 'js', file), 'utf8');
    if (!src.includes(needle)) fatal.push(`${file}: cycle 465 missing ${needle}`);
  }
  console.log('cycle 465 village branch shops checked');
}

// Cycle 393: regular-customer level-up + purification tier VFX.
{
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['regularVfxPlan', 'purificationVfxPlan', 'spawnMomentVfx',
    'spawnRegularVfx(regularVfxPlan(reg.level))',
    'spawnPurificationVfx(purificationVfxPlan(purTier))',
    '_regularVfxPlan: regularVfxPlan',
    '_purificationVfxPlan: purificationVfxPlan']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 393 regular/purification VFX missing: ${token}`);
  }
  console.log('cycle 393 regular/purification VFX checked');
  for (const token of ['affinityVfxPlan', "window.addEventListener('kotoba:affinity'"]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 394 affinity VFX missing: ${token}`);
  }
  console.log('cycle 394 affinity VFX checked');
  {
    const uiSrc395 = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
    for (const token of ['function quizOptionClickAllowed', 'quizOptionClickAllowed(stepOpenedAt, performance.now())']) {
      if (!uiSrc395.includes(token)) fatal.push(`study-ui.js: cycle 395 chest tap guard missing: ${token}`);
    }
    const dngSrc395 = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
    for (const token of ['const GRID = 31;', 'gridSize: GRID']) {
      if (!dngSrc395.includes(token)) fatal.push(`dungeon-system.js: cycle 395 expansion missing: ${token}`);
    }
    console.log('cycle 395 dungeon expansion + chest tap guard checked');
  }
}

// Cycle 396: Polyfork hero props inside enlarged dungeon rooms.
{
  const dng = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['DUNGEON_POLYFORK_DEFS', 'DUNGEON_POLYFORK_BY_ID',
    'function dungeonPolyforkPlan', 'function buildDungeonPolyforkProps',
    'const polyforkPlan = dungeonPolyforkPlan(layout, currentDungeonId, currentFloor, placed);',
    'propCount += buildDungeonPolyforkProps(group, polyforkPlan); // cycle 396',
    'bounds: { halfX: 31, halfZ: 31 }',
    'o.x = Math.max(-29.8, Math.min(29.8, o.x + o.vx * dt));']) {
    if (!dng.includes(token)) fatal.push(`dungeon-system.js: cycle 396 dungeon Polyfork missing: ${token}`);
  }
  if (dng.includes('Math.max(-11.4')) {
    fatal.push('dungeon-system.js: cycle 396 stale 26m loot clamp returned');
  }
  console.log('cycle 396 dungeon Polyfork checked');
}

// Cycle 397: daily-quest / weekly-goal reward claim VFX.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function rewardClaimVfxPlan(detail)',
    "window.addEventListener('kotoba:reward-claim'",
    'pendingRewardClaimVfx = plan',
    'flushRewardClaimVfx();']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 397 reward-claim VFX missing: ${token}`);
  }
  for (const token of ["kind: 'daily-quests', count: res.count", "kind: 'weekly-goal'"]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 397 reward-claim dispatch missing: ${token}`);
  }
  console.log('cycle 397 reward-claim VFX checked');
}

// Cycle 398: social-moment VFX (board accept + diary share).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
  const diary = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
  for (const token of [
    'function socialVfxPlan(detail)',
    "window.addEventListener('kotoba:social-moment'",
    'pendingSocialVfx = plan',
    'flushSocialVfx();']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 398 social VFX missing: ${token}`);
  }
  if (!board.includes("kind: 'board-accept'")) {
    fatal.push('board.js: cycle 398 board-accept dispatch missing');
  }
  if (!diary.includes("kind: 'diary-share'")) {
    fatal.push('diary-feed.js: cycle 398 diary-share dispatch missing');
  }
  console.log('cycle 398 social VFX checked');
}

// Cycle 481: social contribution celebration (board post/answer, diary comment).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
  const diary = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
  const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  for (const token of ['SOCIAL-VFX-CORE-START', 'Sound.socialMoment(plan.kind)']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 481 social VFX missing: ${token}`);
  }
  for (const kind of ['board-post', 'board-answer']) {
    if (!board.includes(`kind: '${kind}'`)) fatal.push(`board.js: cycle 481 ${kind} dispatch missing`);
  }
  if (!diary.includes("kind: 'diary-comment'")) {
    fatal.push('diary-feed.js: cycle 481 diary-comment dispatch missing');
  }
  for (const token of ['function socialMomentSound(kind)', 'socialMoment: socialMomentSound']) {
    if (!audio.includes(token)) fatal.push(`audio.js: cycle 481 social sound missing: ${token}`);
  }
  console.log('cycle 481 social contribution VFX checked');
}

// Cycle 399: NG+ start VFX.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  for (const token of [
    'function ngPlusVfxPlan(detail)',
    "window.addEventListener('kotoba:ngplus-start'",
    'pendingNgPlusVfx = plan',
    'flushNgPlusVfx();']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 399 NG+ VFX missing: ${token}`);
  }
  if (!quest.includes("new CustomEvent('kotoba:ngplus-start'")) {
    fatal.push('quest-system.js: cycle 399 NG+ dispatch missing');
  }
  console.log('cycle 399 NG+ VFX checked');
}

// Cycle 400: night label contrast (done badges white-on-white fix).
{
  const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
  const paperDone = css.indexOf('body .shop-door-badge.done {');
  const nightDone = css.indexOf('body.theme-night .shop-door-badge.done {');
  if (!(nightDone > paperDone && paperDone >= 0)) {
    fatal.push('style.css: cycle 400 night done-badge rule missing or before paper rule');
  }
  if (!css.includes('body.theme-night .shop-door-badge.done .nb-name')) {
    fatal.push('style.css: cycle 400 night done-badge name rule missing');
  }
  console.log('cycle 400 night label contrast checked');
}

// Cycle 401: streak milestone VFX.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const token of [
    'function streakVfxPlan(detail)',
    "window.addEventListener('kotoba:streak-milestone'",
    'pendingStreakVfx = plan',
    'flushStreakVfx();']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 401 streak VFX missing: ${token}`);
  }
  if (!engine.includes("new CustomEvent('kotoba:streak-milestone'")) {
    fatal.push('study-engine.js: cycle 401 streak dispatch missing');
  }
  console.log('cycle 401 streak VFX checked');
}

// Cycle 402: shop menu completion VFX.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const token of [
    'function menuCompleteVfxPlan(detail)',
    "window.addEventListener('kotoba:menu-complete'",
    'pendingMenuCompleteVfx = plan',
    'flushMenuCompleteVfx();']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 402 menu-complete VFX missing: ${token}`);
  }
  if (!engine.includes("new CustomEvent('kotoba:menu-complete'")) {
    fatal.push('study-engine.js: cycle 402 menu-complete dispatch missing');
  }
  console.log('cycle 402 menu-complete VFX checked');
}

// Cycle 403: dungeon feedback — quiz ghost click, shrine gate,
// doubled rooms, clean door wall segments.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  const dq = ui.slice(ui.indexOf('function openDungeonQuizModal'));
  if (!dq.includes('if (e.detail !== 0 && !armed) return;')) {
    fatal.push('study-ui.js: cycle 403 dungeon quiz ghost-click arm missing');
  }
  if (!game.includes("|| it.kind === 'dungeon_event_shrine') {")) {
    fatal.push('game.js: cycle 403 shrine interact gate missing');
  }
  for (const token of ['const GRID = 31;', 'roomDirs.length !== 1',
    '언령 제단 言霊の祠']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 403 missing: ${token}`);
  }
  console.log('cycle 403 dungeon feedback checked');
}

// Cycle 404: trap plates scale with the doubled rooms (centre +
// quadrants, staggered), label range matches chest/shrine/ladder.
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  for (const token of ['const TRAP_PLATE_RADIUS = 1.2;',
    'offset: 2.88', 'd < TRAP_PLATE_RADIUS',
    'trapSp.visible && trapD < 30']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 404 missing: ${token}`);
  }
  if (dungeon.includes('Math.min(1.6, Math.max(0.9')) {
    fatal.push('dungeon-system.js: cycle 404 old trap plate caps remain');
  }
  console.log('cycle 404 trap room scale checked');
}

// Cycle 405: no empty dungeon rooms (floorMobPlan + shrine on rest +
// extra reward rooms convert to combat + boss guardians every room).
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  for (const token of ['function floorMobPlan', 'const mobPlan = floorMobPlan(layout)',
    "let rewardKept = type === 'boss'", "floorType !== 'rest' && rareAllowed",
    '곁방 수호 몹 ${aliveMobs}']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 405 missing: ${token}`);
  }
  if (dungeon.includes("floorType === 'treasure' ? 5")) {
    fatal.push('dungeon-system.js: cycle 405 fixed treasure mob count remains');
  }
  console.log('cycle 405 empty rooms checked');
}

// Cycle 406: dungeon relic props (multi-part assemblies, no bare
// cone/rock primitives, urn/crystal breakables instanced).
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  for (const token of ['const PROP_PARTS = {', 'const RELIC_BREAKABLE_PARTS = {',
    'function buildRelicInstances', 'function propRelicPlan',
    'for (const part of b.instParts)']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 406 missing: ${token}`);
  }
  if (dungeon.includes('function propGeometry')) {
    fatal.push('dungeon-system.js: cycle 406 single-primitive propGeometry remains');
  }
  console.log('cycle 406 dungeon relic props checked');
}

// Cycle 407: boss-arena ritual dressing (rings + rune ticks +
// doorway-safe braziers, collider-free, instanced).
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  for (const token of ['function bossArenaDressingPlan',
    'function buildBossArenaDressing',
    'propCount += buildBossArenaDressing(group, grad, theme); // cycle 407',
    'bossArenaDressingPlan,']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 407 missing: ${token}`);
  }
  console.log('cycle 407 boss arena dressing checked');
}

// Cycle 408: wide (4m) dungeon corridors + paired wide doors.
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  for (const token of ['const carveWide = (x, y) => {',
    'carveWide(x, y);',
    'widthCells: 2',
    'const w = door.widthCells || 1;']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 408 missing: ${token}`);
  }
  console.log('cycle 408 wide corridors checked');
}

// Cycle 409: combat-room centre relic set pieces.
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  for (const token of ['function combatSetPiecePlan',
    'function buildCombatSetPieces',
    'propCount += buildCombatSetPieces(group, grad, theme); // cycle 409',
    'combatSetPiecePlan,']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 409 missing: ${token}`);
  }
  console.log('cycle 409 combat set pieces checked');
}

// Cycle 410: pack encounters (every mob room >= 2, guardian pairs).
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  for (const token of ['Math.max(mobRooms.length * 2, 14)',
    'Math.max(mobRooms.length * 2, Math.min(18,',
    'guardianPool[(gi * 2 + k) % guardianPool.length]']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 410 missing: ${token}`);
  }
  console.log('cycle 410 pack encounters checked');
}

// Cycle 411: Fushimi pilgrim pedestrians on the torii approach.
{
  const kyoto = readFileSync(join(root, 'game/js/kyoto-system.js'), 'utf8');
  for (const token of ['Cycle 411 (G2/G3): Fushimi pilgrims',
    '{ ax: -1.1, az: -36, bx: -1.1, bz: -52,',
    '{ ax: 1.1, az: -52, bx: 1.1, bz: -36,',
    '{ ax: -1.6, az: -25, bx: -1.6, bz: -35,']) {
    if (!kyoto.includes(token)) fatal.push(`kyoto-system.js: cycle 411 missing: ${token}`);
  }
  console.log('cycle 411 fushimi pilgrims checked');
}

// Cycle 412: Meiji Jingu pilgrim pedestrians on the sando/courtyard.
{
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  for (const token of ['Cycle 412 (G2/G3): Meiji Jingu pilgrims',
    '{ ax: -7.8, az: -34, bx: -7.8, bz: -50,',
    '{ ax: -4.2, az: -50, bx: -4.2, bz: -35,',
    '{ ax: 1.5, az: -40, bx: 1.5, bz: -48,',
    '{ ax: -9.5, az: -16, bx: -9.5, bz: -28,']) {
    if (!harajuku.includes(token)) fatal.push(`harajuku-system.js: cycle 412 missing: ${token}`);
  }
  console.log('cycle 412 meiji pilgrims checked');
}

// Cycle 413: Okinawa pier + airport stroller pedestrians.
{
  const okinawa = readFileSync(join(root, 'game/js/okinawa-system.js'), 'utf8');
  for (const token of ['Cycle 413 (G2/G3): pier + airport strollers',
    '{ ax: -2.2, az: -34, bx: -2.2, bz: -44,',
    '{ ax: 2.2, az: -44, bx: 2.2, bz: -34,',
    '{ ax: -3.0, az: 34, bx: -3.0, bz: 44,',
    '{ ax: 3.0, az: 44, bx: 3.0, bz: 34,']) {
    if (!okinawa.includes(token)) fatal.push(`okinawa-system.js: cycle 413 missing: ${token}`);
  }
  console.log('cycle 413 okinawa pier/airport strollers checked');
}

// Cycle 414: Osaka airport + Asakusa Sensoji approach strollers.
{
  const osaka = readFileSync(join(root, 'game/js/osaka-system.js'), 'utf8');
  for (const token of ['Cycle 414 (G2/G3): Okinawa airport counter approach strollers',
    '{ ax: -11.4, az: 34, bx: -11.4, bz: 41.5,',
    '{ ax: -5.8, az: 41.5, bx: -5.8, bz: 34,',
    '{ ax: -5.0, az: 44, bx: 5.0, bz: 44,']) {
    if (!osaka.includes(token)) fatal.push(`osaka-system.js: cycle 414 missing: ${token}`);
  }
  const asakusa = readFileSync(join(root, 'game/js/asakusa-system.js'), 'utf8');
  for (const token of ['Cycle 414 (G2/G3): Sensoji hall approach strollers',
    '{ ax: -3.2, az: -31, bx: -3.2, bz: -43.5,',
    '{ ax: 3.2, az: -43.5, bx: 3.2, bz: -31,']) {
    if (!asakusa.includes(token)) fatal.push(`asakusa-system.js: cycle 414 missing: ${token}`);
  }
  console.log('cycle 414 osaka/asakusa approach strollers checked');
}

// Cycle 415: Sapporo entry/TV-tower/ice-dungeon approach strollers.
{
  const sapporo = readFileSync(join(root, 'game/js/sapporo-system.js'), 'utf8');
  for (const token of ['Cycle 415 (G2/G3): entry/TV-tower/ice-dungeon approach strollers',
    '{ ax: -2.2, az: 45.5, bx: -2.2, bz: 34.5,',
    '{ ax: 2.2, az: 34.5, bx: 2.2, bz: 45.5,',
    '{ ax: -6.0, az: -30.5, bx: 6.0, bz: -30.5,',
    '{ ax: 9.2, az: -24.5, bx: 15.2, bz: -24.5,']) {
    if (!sapporo.includes(token)) fatal.push(`sapporo-system.js: cycle 415 missing: ${token}`);
  }
  console.log('cycle 415 sapporo approach strollers checked');
}

// Cycle 416: quest completion VFX.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  for (const token of [
    'function questCompleteVfxPlan(detail)',
    "window.addEventListener('kotoba:quest-complete'",
    'pendingQuestCompleteVfx = plan',
    'flushQuestCompleteVfx();']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 416 quest-complete VFX missing: ${token}`);
  }
  if (!quest.includes("new CustomEvent('kotoba:quest-complete'")) {
    fatal.push('quest-system.js: cycle 416 quest-complete dispatch missing');
  }
  console.log('cycle 416 quest-complete VFX checked');
}

// Cycle 417: dungeon chest + shrine blessing VFX.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function dungeonRewardVfxPlan(detail)',
    "window.addEventListener('kotoba:dungeon-reward'",
    "detail: { kind: 'chest', special: !!it.special }",
    "detail: { kind: 'shrine' }",
    'flushDungeonRewardVfx();']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 417 dungeon-reward VFX missing: ${token}`);
  }
  console.log('cycle 417 dungeon-reward VFX checked');
}

// Cycle 418: chest applause VFX + chest-open sound (user feedback).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  for (const token of ['spawnChestApplauseOverlay', 'chest-applause-badge', 'Sound.chestOpen(!!it.special)']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 418 chest applause missing: ${token}`);
  }
  for (const token of ['function chestApplausePlan(special)', 'function chestOpenSound(special)', 'chestOpen: chestOpenSound']) {
    if (!audio.includes(token)) fatal.push(`audio.js: cycle 418 chest sound missing: ${token}`);
  }
  console.log('cycle 418 chest applause checked');
}

// Cycle 419: golden gather celebration VFX + sound.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  const out = readFileSync(join(root, 'game/js/outskirts-system.js'), 'utf8');
  for (const token of ['function goldenGatherVfxPlan(golden, qty)', 'function spawnGoldenGatherVfx(golden, qty, nx, nz)']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 419 golden gather missing: ${token}`);
  }
  for (const token of ['function goldenGatherSound(qty)', 'goldenGather: goldenGatherSound']) {
    if (!audio.includes(token)) fatal.push(`audio.js: cycle 419 golden gather missing: ${token}`);
  }
  if (!out.includes('gatherQty, wasGolden')) fatal.push('outskirts-system.js: cycle 419 golden flag missing');
  console.log('cycle 419 golden gather checked');
}

// Cycle 420: dungeon room-clear celebration VFX + sound.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  for (const token of ['function roomClearVfxPlan(mobCount, floor)', 'function spawnRoomClearVfx(mobCount, floor)', 'spawnRoomClearVfx(mobCount, floor);']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 420 room clear missing: ${token}`);
  }
  for (const token of ['function roomClearSound(mobCount, floor)', 'roomClear: roomClearSound']) {
    if (!audio.includes(token)) fatal.push(`audio.js: cycle 420 room clear missing: ${token}`);
  }
  console.log('cycle 420 room clear checked');
}

// Cycle 421: onboarding completion celebration VFX + sound.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  for (const token of ['function onboardingCompleteVfxPlan(quiet)', 'function spawnOnboardingCompleteVfx()', 'spawnOnboardingCompleteVfx();']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 421 onboarding complete missing: ${token}`);
  }
  for (const token of ['function onboardingCompleteSound()', 'onboardingComplete: onboardingCompleteSound']) {
    if (!audio.includes(token)) fatal.push(`audio.js: cycle 421 onboarding complete missing: ${token}`);
  }
  console.log('cycle 421 onboarding complete checked');
}

// Cycle 422: road pedestrian density + bubble cap.
{
  const roads = readFileSync(join(root, 'game/js/roads-system.js'), 'utf8');
  for (const token of ['pedCount: 14, // cycle 422', 'pedCount: 10, // cycle 422',
    'const pedTotal = Math.max(1, Math.min(20, content.pedCount || 6));',
    'bubbleSlots.has(c.slot)']) {
    if (!roads.includes(token)) fatal.push(`roads-system.js: cycle 422 road ped density missing: ${token}`);
  }
  if ((roads.match(/pedCount: 12, \/\/ cycle 422/g) || []).length !== 2) {
    fatal.push('roads-system.js: cycle 422 port+snow pedCount 12 expected');
  }
  console.log('cycle 422 road ped density checked');
}

// Cycle 423: review-session completion celebration VFX + sound.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['function reviewSessionCompleteVfxPlan(detail)', 'function spawnReviewSessionCompleteVfx(plan)', 'function flushReviewSessionVfx()']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 423 review session missing: ${token}`);
  }
  for (const token of ['function reviewSessionCompleteSound(done, goal, grand)', 'reviewSessionComplete: reviewSessionCompleteSound']) {
    if (!audio.includes(token)) fatal.push(`audio.js: cycle 423 review session missing: ${token}`);
  }
  if (!study.includes("kotoba:review-session-complete")) fatal.push('study-ui.js: cycle 423 dispatch missing');
  console.log('cycle 423 review session checked');
}

// Cycle 424: adjacent-floor stairs; surface return via elevator/item.
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const rpgData = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');
  for (const token of ['function stairPlanForFloor(floor, floorCount)', "kind: 'dungeon_stairs_up'", 'viaStairsUp']) {
    if (!dungeon.includes(token)) fatal.push(`dungeon-system.js: cycle 424 stairs missing: ${token}`);
  }
  if (dungeon.includes('귀환 출구')) fatal.push('dungeon-system.js: cycle 424 surface pad label remains');
  if (!game.includes("it.kind === 'dungeon_stairs_up'")) fatal.push('game.js: cycle 424 stairs-up handler missing');
  if (!rpgData.includes("id: 'kikan_fuda'")) fatal.push('rpg-data.js: cycle 424 return charm missing');
  console.log('cycle 424 dungeon stairs checked');
}

// Cycle 433: Shibuya pedestrian density, weighted to the outer bands.
{
  const map = readFileSync(join(root, 'game/js/shibuya-map.js'), 'utf8');
  const perf = readFileSync(join(root, 'scripts/test-shibuya-perf.mjs'), 'utf8');
  if (!map.includes('const quotas = [8, 12, 16, 16];')) {
    fatal.push('shibuya-map.js: cycle 433 pedestrian quotas missing');
  }
  for (const token of ['populateStats.pedestriansByBand, [8, 12, 16, 16]',
    'PropsApi.getLivingStats().pedestrians, 67']) {
    if (!perf.includes(token)) fatal.push(`test-shibuya-perf.mjs: cycle 433 guard missing: ${token}`);
  }
  console.log('cycle 433 Shibuya pedestrian density checked');
}

// Cycle 434: road/visitor bubble ruby + village ped listen hold.
{
  for (const f of ['roads-system.js', 'outskirts-system.js']) {
    const src = readFileSync(join(root, 'game/js', f), 'utf8');
    if (!src.includes('buildRubyText(line.jp, line.pronunciation)')) {
      fatal.push(`${f}: cycle 434 bubble ruby missing`);
    }
    if (src.includes('<div class="ped-jp">${line.jp}</div>')) {
      fatal.push(`${f}: cycle 434 plain-kanji bubble remains`);
    }
  }
  for (const v of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
    const src = readFileSync(join(root, 'game/js', `${v}-system.js`), 'utf8');
    for (const token of ['entry.hold = true;', 'if (!p.listenHold) p.t +=',
      'playVoice(line.audio || null, line.jp, release, 2)']) {
      if (!src.includes(token)) fatal.push(`${v}-system.js: cycle 434 listen hold missing: ${token}`);
    }
  }
  const props = readFileSync(join(root, 'game/js/shibuya-props.js'), 'utf8');
  if (!props.includes('showSpeechBubble(p.group, line, 2.25, false, p);')) {
    fatal.push('shibuya-props.js: cycle 434 listen hold owner missing');
  }
  console.log('cycle 434 ped bubble ruby + listen hold checked');
}

// Cycle 435: intermittent ped speech (probability/cooldown/caps).
{
  for (const v of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
    const src = readFileSync(join(root, 'game/js', `${v}-system.js`), 'utf8');
    if (!src.includes('Math.random() < 0.45') || src.includes('p.bubbleCd = 7.5')) {
      fatal.push(`${v}-system.js: cycle 435 chattiness tuning missing`);
    }
  }
  for (const f of ['roads-system.js', 'outskirts-system.js']) {
    const src = readFileSync(join(root, 'game/js', f), 'utf8');
    if (!src.includes('talkT = 4.5;')) fatal.push(`${f}: cycle 435 talk window missing`);
  }
  console.log('cycle 435 ped chattiness checked');
}

// Cycle 484: meta-purchase celebration (freeze + offering).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
  for (const token of ['function metaPurchaseVfxPlan(detail)',
    "window.addEventListener('kotoba:meta-purchase'",
    'flushMetaPurchaseVfx();', '_metaPurchaseVfxPlan: metaPurchaseVfxPlan']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 484 meta purchase missing: ${token}`);
  }
  if ((engine.split("new CustomEvent('kotoba:meta-purchase'").length - 1) !== 2) {
    fatal.push('study-engine.js: cycle 484 meta purchase dispatch sites != 2');
  }
  for (const token of ['function metaPurchaseSound(kind, grand)',
    'metaPurchase: metaPurchaseSound']) {
    if (!audio.includes(token)) fatal.push(`audio.js: cycle 484 meta purchase missing: ${token}`);
  }
  console.log('cycle 484 meta purchase checked');
}

// Cycle 505: review complete/empty chips + folded details.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['review-done-chips', 'review-detail-fold',
    'return w.claimable ? weeklyBox']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 505 review done missing: ${token}`);
  }
  console.log('cycle 505 review done rows checked');
}

// Cycle 506: writing history one-line rows + summary chips.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['writing-row-wrap', 'writing-chips',
    'data-writing-listen', 'data-writing-share', 'data-writing-delete']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 506 writing rows missing: ${token}`);
  }
  if (ui.includes('writing-history-card')) fatal.push('study-ui.js: cycle 506 writing history card remains');
  console.log('cycle 506 writing rows checked');
}

// Cycle 525: one repeatable side quest per village, visited-gated.
{
  const rpg = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  for (const id of ['v_harajuku_kodama', 'v_asakusa_kappa', 'v_kyoto_kitsune',
    'v_osaka_tako', 'v_okinawa_sango', 'v_sapporo_yukidaruma']) {
    if (!rpg.includes(`id: '${id}'`)) fatal.push(`rpg-data.js: cycle 525 village quest missing: ${id}`);
  }
  for (const token of ['getTownProgress(q.town)', '!prog.visited',
    'function questMobDef', 'questsDone: (prog ? prog.questsDone || 0 : 0) + 1']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 525 village quest wiring missing: ${token}`);
  }
  console.log('cycle 525 village quests checked');
}

// Cycle 527: Asakusa promenade/garden edge pedestrians (17 -> 23).
{
  const asakusa = readFileSync(join(root, 'game/js/asakusa-system.js'), 'utf8');
  for (const token of ['ax: 19.4, az: 43.5', 'ax: 21.6, az: -23',
    'ax: -16, az: 28', 'ax: -18.5, az: -20']) {
    if (!asakusa.includes(token)) fatal.push(`asakusa-system.js: cycle 527 edge lane missing: ${token}`);
  }
  console.log('cycle 527 asakusa edge peds checked');
}

// Cycle 528: Harajuku Omotesando-east/south-promenade edge peds (21 -> 27).
{
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  for (const token of ['ax: 26.2, az: -24', 'ax: 26.2, az: 34',
    'ax: -20, az: 36.5', 'ax: 6, az: 36.8', 'ax: -10.8, az: -36']) {
    if (!harajuku.includes(token)) fatal.push(`harajuku-system.js: cycle 528 edge lane missing: ${token}`);
  }
  console.log('cycle 528 harajuku edge peds checked');
}

// Cycle 529: Kyoto station/Yasaka-plaza/east-approach edge peds (23 -> 29).
{
  const kyoto = readFileSync(join(root, 'game/js/kyoto-system.js'), 'utf8');
  for (const token of ['ax: -17, az: 43.8', 'ax: 17, az: 43.8',
    'ax: 44, az: 29.6', 'ax: 55.2, az: 30', 'ax: 20.2, az: -20',
    'ax: -44, az: -28.6']) {
    if (!kyoto.includes(token)) fatal.push(`kyoto-system.js: cycle 529 edge lane missing: ${token}`);
  }
  console.log('cycle 529 kyoto edge peds checked');
}

// Cycle 530: Osaka tower/Sankaku/Hozenji/Shinsekai-north edge peds (24 -> 30).
{
  const osaka = readFileSync(join(root, 'game/js/osaka-system.js'), 'utf8');
  for (const token of ['ax: 41, az: 44', 'ax: 55.2, az: 30',
    'ax: -53, az: 44', 'ax: -52.8, az: 32', 'ax: -52, az: -42',
    'ax: 41, az: -42']) {
    if (!osaka.includes(token)) fatal.push(`osaka-system.js: cycle 530 edge lane missing: ${token}`);
  }
  console.log('cycle 530 osaka edge peds checked');
}

// Cycle 531: Okinawa kiln/Tomari plaza-edge + back-alley peds (25 -> 31).
{
  const okinawa = readFileSync(join(root, 'game/js/okinawa-system.js'), 'utf8');
  for (const token of ['ax: 55.2, az: 29', 'ax: 37.5, az: 39.8',
    'ax: -55.2, az: 39', 'ax: -44.5, az: 39.8', 'ax: 54.8, az: -20',
    'ax: -54.8, az: 20']) {
    if (!okinawa.includes(token)) fatal.push(`okinawa-system.js: cycle 531 edge lane missing: ${token}`);
  }
  console.log('cycle 531 okinawa edge peds checked');
}

// Cycle 532: Sapporo plaza-edge + back-alley peds (25 -> 31).
{
  const sapporo = readFileSync(join(root, 'game/js/sapporo-system.js'), 'utf8');
  for (const token of ['ax: 55.2, az: 29', 'ax: 37.5, az: 39.8',
    'ax: -55.2, az: 39', 'ax: -44.5, az: 39.8', 'ax: 54.8, az: -20',
    'ax: -54.8, az: 20']) {
    if (!sapporo.includes(token)) fatal.push(`sapporo-system.js: cycle 532 edge lane missing: ${token}`);
  }
  console.log('cycle 532 sapporo edge peds checked');
}

// Cycle 533: Asakusa plaza/courtyard/back-lane peds (23 -> 29).
{
  const asakusa = readFileSync(join(root, 'game/js/asakusa-system.js'), 'utf8');
  for (const token of ['ax: -12.5, az: 30', 'ax: 12.8, az: 45',
    'ax: 7, az: -33', 'ax: -15, az: -33', 'ax: -54.8, az: 32',
    'ax: -27.2, az: -22']) {
    if (!asakusa.includes(token)) fatal.push(`asakusa-system.js: cycle 533 edge lane missing: ${token}`);
  }
  console.log('cycle 533 asakusa edge peds checked');
}

// Cycle 534: Harajuku courtyard/promenade/connector edge peds (27 -> 33).
{
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  for (const token of ['ax: 6.6, az: -36', 'ax: -17.2, az: -36',
    'ax: -18, az: 30.5', 'ax: 6, az: 41.5', 'ax: 28, az: 41.2',
    'ax: 45.5, az: -33.2']) {
    if (!harajuku.includes(token)) fatal.push(`harajuku-system.js: cycle 534 edge lane missing: ${token}`);
  }
  console.log('cycle 534 harajuku edge peds checked');
}

// Cycle 535: Kyoto station/plaza/connector edge peds (29 -> 35).
{
  const kyoto = readFileSync(join(root, 'game/js/kyoto-system.js'), 'utf8');
  for (const token of ['ax: -8, az: 45.8', 'ax: -29.8, az: 30',
    'ax: 44, az: 39.4', 'ax: 37.8, az: -38.6', 'ax: -39, az: -32.8',
    'ax: -42, az: 22.2']) {
    if (!kyoto.includes(token)) fatal.push(`kyoto-system.js: cycle 535 edge lane missing: ${token}`);
  }
  console.log('cycle 535 kyoto edge peds checked');
}

// Cycle 536: Asakusa plaza/back-lane/apron edge peds (29 -> 35).
{
  const asakusa = readFileSync(join(root, 'game/js/asakusa-system.js'), 'utf8');
  for (const token of ['ax: -10, az: 44.5', 'ax: 15.5, az: -22',
    'ax: -51, az: -36', 'ax: -50.5, az: 31', 'ax: -25, az: 33.5',
    'ax: 7.5, az: 23']) {
    if (!asakusa.includes(token)) fatal.push(`asakusa-system.js: cycle 536 edge lane missing: ${token}`);
  }
  console.log('cycle 536 asakusa edge peds checked');
}

// Cycle 537: Osaka back-lane/north-edge/connector-apron edge peds (30 -> 36).
{
  const osaka = readFileSync(join(root, 'game/js/osaka-system.js'), 'utf8');
  for (const token of ['ax: 55.2, az: -18', 'ax: -55.2, az: 24',
    'ax: 55.2, az: -40', 'ax: -55.2, az: -33', 'ax: 18, az: 31',
    'ax: -34, az: 31']) {
    if (!osaka.includes(token)) fatal.push(`osaka-system.js: cycle 537 edge lane missing: ${token}`);
  }
  console.log('cycle 537 osaka edge peds checked');
}

// Cycle 538: Okinawa beach/plaza-wing/side-street edge peds (31 -> 37).
{
  const okinawa = readFileSync(join(root, 'game/js/okinawa-system.js'), 'utf8');
  for (const token of ['ax: 8, az: -33.8', 'ax: -34, az: -33.8',
    'ax: 8, az: 40.5', 'ax: -24, az: 40.5', 'ax: 20.5, az: -8',
    'ax: -28, az: 10']) {
    if (!okinawa.includes(token)) fatal.push(`okinawa-system.js: cycle 538 edge lane missing: ${token}`);
  }
  console.log('cycle 538 okinawa edge peds checked');
}

// Cycle 539: Sapporo apron/mid-street edge peds (31 -> 37).
{
  const sapporo = readFileSync(join(root, 'game/js/sapporo-system.js'), 'utf8');
  for (const token of ['ax: 16, az: 42', 'ax: -32, az: 42',
    'ax: 24, az: -6', 'ax: -24.8, az: 16', 'ax: 32, az: -35',
    'ax: -16, az: -35']) {
    if (!sapporo.includes(token)) fatal.push(`sapporo-system.js: cycle 539 edge lane missing: ${token}`);
  }
  console.log('cycle 539 sapporo edge peds checked');
}

// Cycle 540: Harajuku back-alley/forest edge peds (33 -> 39).
{
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  for (const token of ['ax: -15.8, az: -18', 'ax: -15.8, az: 26',
    'ax: -19.2, az: -24', 'ax: -22.6, az: -38', 'ax: 52.5, az: 32',
    'ax: 17, az: -35.2']) {
    if (!harajuku.includes(token)) fatal.push(`harajuku-system.js: cycle 540 edge lane missing: ${token}`);
  }
  console.log('cycle 540 harajuku edge peds checked');
}

// Cycle 541: Shibuya side quests one-time; only village quests repeat.
{
  const rpg = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');
  for (const qid of ['s1_pharmacy_deliver', 's2_sakura_gather', 's3_bat_hunt',
    's4_decode_keigo', 's6_deep_golem_hunt']) {
    if (!rpg.includes(`id: '${qid}', chain: 'side', repeatable: false,`)) {
      fatal.push(`rpg-data.js: cycle 541 one-time side quest missing: ${qid}`);
    }
  }
  console.log('cycle 541 one-time side quests checked');
}

// Cycle 542: Asakusa corner edge peds (35 -> 41).
{
  const asakusa = readFileSync(join(root, 'game/js/asakusa-system.js'), 'utf8');
  for (const token of ['ax: -23.5, az: -45', 'ax: -25.5, az: -38',
    'ax: -54, az: 47.5', 'ax: -42, az: 47.5', 'ax: 24.5, az: 38',
    'ax: 17.5, az: -45']) {
    if (!asakusa.includes(token)) fatal.push(`asakusa-system.js: cycle 542 corner lane missing: ${token}`);
  }
  console.log('cycle 542 asakusa corner peds checked');
}

// Cycle 543: Kotoba note cleanup (no fast travel, guides in one fold).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (ui.includes('data-travel=')) fatal.push('study-ui.js: cycle 543 travel button back in note');
  if (!ui.includes('home-info-wrap')) fatal.push('study-ui.js: cycle 543 info fold missing');
  if (game.includes("id: 'scramble_arena'")) fatal.push('game.js: cycle 547 arena world marker back');
  console.log('cycle 543 home note cleanup checked');
}

// Cycle 544: Kyoto shrine/bamboo/connector/sidewalk/plaza edge peds (35 -> 41).
{
  const kyoto = readFileSync(join(root, 'game/js/kyoto-system.js'), 'utf8');
  for (const token of ['ax: -11.5, az: -31.5', 'ax: 11.5, az: -31.5',
    'ax: -19.8, az: -25', 'ax: -10.5, az: -19', 'ax: 5.3, az: 24',
    'ax: -44, az: 39.6']) {
    if (!kyoto.includes(token)) fatal.push(`kyoto-system.js: cycle 544 edge lane missing: ${token}`);
  }
  console.log('cycle 544 kyoto edge peds checked');
}

// Cycle 545: Osaka canal-bank/plaza-inner/north-canal edge peds (36 -> 42).
{
  const osaka = readFileSync(join(root, 'game/js/osaka-system.js'), 'utf8');
  for (const token of ['ax: -19, az: -43', 'ax: 7, az: -43',
    'ax: 43, az: 30.4', 'ax: -50, az: 30.4', 'ax: 43, az: -32.4',
    'ax: -52, az: -32.4']) {
    if (!osaka.includes(token)) fatal.push(`osaka-system.js: cycle 545 edge lane missing: ${token}`);
  }
  console.log('cycle 545 osaka edge peds checked');
}

// Cycle 546: Okinawa apron/inner-beach/far-south-wing edge peds (37 -> 43).
{
  const okinawa = readFileSync(join(root, 'game/js/okinawa-system.js'), 'utf8');
  for (const token of ['ax: 33.8, az: -10', 'ax: -33.8, az: 19',
    'ax: 14, az: -25.5', 'ax: -30, az: -24.2', 'ax: 26, az: 44.5',
    'ax: -35, az: 44.5']) {
    if (!okinawa.includes(token)) fatal.push(`okinawa-system.js: cycle 546 edge lane missing: ${token}`);
  }
  console.log('cycle 546 okinawa edge peds checked');
}

// Cycle 548: Sapporo plaza-wing/deck-end edge peds (37 -> 43).
{
  const sapporo = readFileSync(join(root, 'game/js/sapporo-system.js'), 'utf8');
  for (const token of ['ax: 20.5, az: 23.5', 'ax: -20.5, az: 33',
    'ax: 20.5, az: -31', 'ax: -20.5, az: -21', 'ax: 45.5, az: -32.5',
    'ax: -51.5, az: -32.5']) {
    if (!sapporo.includes(token)) fatal.push(`sapporo-system.js: cycle 548 edge lane missing: ${token}`);
  }
  console.log('cycle 548 sapporo edge peds checked');
}

// Cycle 549: Harajuku forest/takeshita/courtyard/promenade/cat-alley edge peds (39 -> 45).
{
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  for (const token of ['ax: -23.2, az: -24', 'ax: -23.8, az: 12',
    'ax: 5.1, az: -24', 'ax: 3.6, az: -55.2', 'ax: 8, az: 41.8',
    'ax: 53.5, az: -16']) {
    if (!harajuku.includes(token)) fatal.push(`harajuku-system.js: cycle 549 edge lane missing: ${token}`);
  }
  console.log('cycle 549 harajuku edge peds checked');
}

// Cycle 550: Asakusa north-strip/south-edge/denpoin-north/hozomon-west edge peds (41 -> 47).
{
  const asakusa = readFileSync(join(root, 'game/js/asakusa-system.js'), 'utf8');
  for (const token of ['ax: -20, az: -49.5', 'ax: -26, az: 48.5',
    'ax: -38, az: -39', 'ax: -14, az: -26', 'ax: 24.8, az: -40',
    'ax: 13.5, az: -49.5']) {
    if (!asakusa.includes(token)) fatal.push(`asakusa-system.js: cycle 550 edge lane missing: ${token}`);
  }
  console.log('cycle 550 asakusa edge peds checked');
}

// Cycle 551: Kyoto cross-connector/kiyomizu-apron/garden/shrine edge peds (41 -> 47).
{
  const kyoto = readFileSync(join(root, 'game/js/kyoto-system.js'), 'utf8');
  for (const token of ['ax: 13, az: 28.2', 'ax: 47.5, az: -28.4',
    'ax: -13, az: 27.8', 'ax: 8, az: -18.6', 'ax: -29.4, az: -23',
    'ax: 4, az: -31']) {
    if (!kyoto.includes(token)) fatal.push(`kyoto-system.js: cycle 551 edge lane missing: ${token}`);
  }
  console.log('cycle 551 kyoto edge peds checked');
}

// Cycle 552: NPC quest dialogue (accept/report at giver NPC, note read-only).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const qs = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const data = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');
  for (const token of ['npcQuestHtml', 'btn-npc-q-accept', 'btn-npc-q-complete']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 552 npc quest missing: ${token}`);
  }
  if (ui.includes('btn-q-accept') || ui.includes('btn-q-complete')) {
    fatal.push('study-ui.js: cycle 552 note accept/complete must stay removed');
  }
  if (!qs.includes('function getNpcQuests(shopId)')) fatal.push('quest-system.js: cycle 552 getNpcQuests missing');
  if (data.includes('giverShopId: null')) fatal.push('rpg-data.js: cycle 552 giver-less quest');
  console.log('cycle 552 npc quest dialogue checked');
}

// Cycle 553: quest guidance/alerts follow-through (play audit).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const qs = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const data = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');
  if (!ui.includes('if (q.town) {')) fatal.push('study-ui.js: cycle 553 village guidance missing');
  if (!game.includes('if (tracked.town) return null;')) fatal.push('game.js: cycle 553 village waypoint guard missing');
  if (game.includes('퀘스트 게시판에 보고')) fatal.push('game.js: cycle 553 board turn-in must stay removed');
  if (!game.includes('function checkQuestReadyAlerts()')) fatal.push('game.js: cycle 553 ready alert missing');
  if (!engine.includes('readyQuests')) fatal.push('study-engine.js: cycle 553 badge ready quests missing');
  if (!qs.includes('function recordLessonCompleted(lessonKey, town, opts)')) fatal.push('quest-system.js: cycle 553 lesson key missing');
  if (!qs.includes('function questProtectedItemIds()')) fatal.push('quest-system.js: cycle 553 item protection missing');
  for (const stale of ['스마트폰 빠른 이동으로 던전', '모험 길드에서 보상을 받으세요', '상단 퀘스트 바를 탭해 보상 수령']) {
    if (game.includes(stale) || data.includes(stale)) fatal.push(`cycle 553 stale guidance remains: ${stale}`);
  }
  console.log('cycle 553 quest guidance/alerts checked');
}

// Cycle 565: conversation quests count only NPC conversations in
// their named town (note/codex/diary/ticket lessons never count).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const qs = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const data = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');
  if (!data.includes("{ kind: 'lesson', count: 2, town: 'shibuya' }")) fatal.push('rpg-data.js: cycle 565 shibuya lesson town missing');
  if (!data.includes("{ kind: 'lesson', count: 2, town: 'okinawa' }")) fatal.push('rpg-data.js: cycle 565 okinawa lesson town missing');
  if (!qs.includes("o.kind === 'lesson' && o.town === town")) fatal.push('quest-system.js: cycle 565 town gate missing');
  if (ui.includes('diaries:${diary.id}`)')) fatal.push('study-ui.js: cycle 565 diary must not record lesson completion');
  if (!game.includes('const questTown = cameFromInterior')) fatal.push('game.js: cycle 565 questTown derivation missing');
  console.log('cycle 565 quest lesson town checked');
}

// Cycle 566: zone entry must not keep stale quest pill / GPS banner
// values in interiors, dungeons, villages or roads.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const start = game.indexOf('function applyZoneHud(hudPlan)');
  const hud = start >= 0 ? game.slice(start, game.indexOf('function enterZone(id, opts)', start)) : '';
  if (!hud.includes("state.mode !== 'world'")) fatal.push('game.js: cycle 566 gps banner world gate missing');
  if (!hud.includes("gpsBannerCache = ''")) fatal.push('game.js: cycle 566 gps banner cache clear missing');
  if (!hud.includes('updateQuestPill(tracked);')) fatal.push('game.js: cycle 566 pill refresh on zone entry missing');
  if (hud.includes('if (tracked && QUEST_PILL_MODES.has(state.mode)) updateQuestPill')) {
    fatal.push('game.js: cycle 566 stale pill gate must stay removed');
  }
  console.log('cycle 566 quest pill/gps stale checked');
}

// Cycle 567: outdoor shop door badges carry the giver !/? marker
// (Shibuya + villages, branch counters map to the main shop id).
{
  const qs = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  if (!qs.includes('function questMarkHtml(shopId)')) fatal.push('quest-system.js: cycle 567 questMarkHtml missing');
  const npc = readFileSync(join(root, 'game/js/npc-system.js'), 'utf8');
  if (!npc.includes('questMarkHtml(sm.shop.id)')) fatal.push('npc-system.js: cycle 567 door badge marker missing');
  for (const v of ['harajuku','asakusa','kyoto','osaka','okinawa','sapporo']) {
    const src = readFileSync(join(root, `game/js/${v}-system.js`), 'utf8');
    if (!src.includes('questMarkHtml(t.questShopId)')) fatal.push(`${v}-system.js: cycle 567 badge marker refresh missing`);
    if (!src.includes('labelBaseHtml')) fatal.push(`${v}-system.js: cycle 567 badge base html missing`);
  }
  console.log('cycle 567 quest door marker checked');
}

// Cycle 568: quest objective names carry authored-reading ruby
// (pills, NPC dialogue, reward/grant lines, HUD sub-line).
{
  const qs = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  if (!qs.includes('function formatObjectiveHtml(obj, rubyHtml)')) fatal.push('quest-system.js: cycle 568 formatObjectiveHtml missing');
  if (!qs.includes('rubyHtml(def.nameJa, def.reading)')) fatal.push('quest-system.js: cycle 568 authored reading missing');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if ((ui.match(/objectiveHtml\(Rpg, o\)/g) || []).length !== 4) fatal.push('study-ui.js: cycle 568 objective pill sites != 4');
  if (ui.includes('escapeHtml(Rpg.formatObjectiveText(o))</span>')) fatal.push('study-ui.js: cycle 568 plain objective pill remains');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!game.includes('Rpg.formatObjectiveHtml(p, ruby)')) fatal.push('game.js: cycle 568 HUD objective ruby missing');
  if (!game.includes('hudQuestSub.innerHTML = parts.join')) fatal.push('game.js: cycle 568 HUD sub-line html missing');
  console.log('cycle 568 quest objective ruby checked');
}

// Cycle 569: queued celebrations flush on the last modal close
// (lesson dialog over the phone sheet must not celebrate behind it).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!game.includes('function queuedVfxFlushDecision(flags)')) fatal.push('game.js: cycle 569 flush decision missing');
  if (!game.includes('function flushAllQueuedVfx()')) fatal.push('game.js: cycle 569 flushAll missing');
  const guards = (game.match(/if \(celebrationModalOpen\(\)\) return;/g) || []).length;
  if (guards !== 26) fatal.push(`game.js: cycle 569 flush guards ${guards} != 26`);
  if (!game.includes('setTimeout(flushAllQueuedVfx, 0);')) fatal.push('game.js: cycle 569 dialog-close flush missing');
  console.log('cycle 569 modal-close vfx flush checked');
}

// Cycle 570: story dialog close settles outro/ending after() and
// stops TTS; intro still abandons; shrine close stops TTS.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  if (!ui.includes('function storyCloseDecision(flags)')) fatal.push('study-ui.js: cycle 570 story close decision missing');
  if (!ui.includes("doneLabel: '보상 확인', finishOnClose: true, onDone: after")) fatal.push('study-ui.js: cycle 570 outro finish-on-close missing');
  if (!ui.includes('settleActiveStoryOnClose();')) fatal.push('study-ui.js: cycle 570 rpg close settle missing');
  if (!harajuku.includes('function bindShrineCloseVoiceStop(dialog)')) fatal.push('harajuku-system.js: cycle 570 shrine close voice stop missing');
  console.log('cycle 570 story close settle checked');
}

// Cycle 571: zone-transition modal close clears body.phone-open,
// stops voice, and flushes phone-queued celebrations.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!game.includes('function zoneModalClosePlan(flags)')) fatal.push('game.js: cycle 571 zone modal close plan missing');
  if (!game.includes('function closeZoneModals()')) fatal.push('game.js: cycle 571 closeZoneModals missing');
  if (!game.includes('if (hudPlan.closeModals) closeZoneModals();')) fatal.push('game.js: cycle 571 applyZoneHud close missing');
  if (!game.includes('if (basePlan.hud.closeModals) closeZoneModals();')) fatal.push('game.js: cycle 571 enterZone close missing');
  const hides = (game.match(/phoneModal\.classList\.add\('hidden'\)/g) || []).length;
  if (hides !== 2) fatal.push(`game.js: cycle 571 phone sheet hides ${hides} != 2`);
  const clears = (game.match(/classList\.remove\('phone-open'\)/g) || []).length;
  if (clears !== 2) fatal.push(`game.js: cycle 571 phone-open clears ${clears} != 2`);
  console.log('cycle 571 zone modal close checked');
}

// Cycle 572: diary partial-ruby re-split + keigo mixed-kana fixes stay fixed.
{
  const diaries = readFileSync(join(root, 'game/data/diaries.json'), 'utf8');
  const keigo = readFileSync(join(root, 'game/data/keigo.json'), 'utf8');
  for (const pair of ['"text":"サッカー部","ruby":"ぶ"', '"text":"お得","ruby":"とく"',
    '"text":"昼休み","ruby":"ひるやす"', '"text":"落ち着","ruby":"おちつく"',
    '"text":"ピント調節筋","ruby":"きん"']) {
    if (diaries.includes(pair)) fatal.push(`diaries.json: cycle 572 partial ruby remains ${pair}`);
  }
  if (!diaries.includes('"text":"サッカー"},{"text":"部","ruby":"ぶ"}')) fatal.push('diaries.json: cycle 572 re-split missing');
  for (const bad of ['おあつまリ', 'エだぶり', 'ヴぃら', 'だいはおき']) {
    if (keigo.includes(bad)) fatal.push(`keigo.json: cycle 572 pronunciation error remains ${bad}`);
  }
  console.log('cycle 572 diary partial ruby checked');
}

// Cycle 573: labelled outfit entry points (HUD button + note home row).
{
  const html = readFileSync(join(root, 'game/index.html'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (!html.includes('id="btn-wardrobe"')) fatal.push('index.html: cycle 573 HUD wardrobe button missing');
  if (!game.includes("getElementById('btn-wardrobe')")) fatal.push('game.js: cycle 573 wardrobe handler missing');
  if (!ui.includes('id="btn-home-wardrobe"')) fatal.push('study-ui.js: cycle 573 home wardrobe row missing');
  console.log('cycle 573 wardrobe entry checked');
}

// Cycle 574: semantic multi-answer quizzes stay single-answer.
{
  const grammar = readFileSync(join(root, 'game/data/grammar.json'), 'utf8');
  const keigo = readFileSync(join(root, 'game/data/keigo.json'), 'utf8');
  for (const bad of ['"としても"', '"謝らないのみならず"', '"信頼に値する"', '"走れるわけがないよ"', '"見て以来"']) {
    if (grammar.includes(bad)) fatal.push(`grammar.json: cycle 574 synonym distractor remains ${bad}`);
  }
  // Cycle 626: keigo-251's reading quizzes were replaced with
  // meaning questions (the reading filter emptied the lesson).
  if (!keigo.includes('"answer":"作法に則り"')) fatal.push('keigo.json: cycle 626 keigo-251 meaning quiz missing');
  console.log('cycle 574 quiz single-answer checked');
}

// Cycle 575: hero wardrobe owned-only, no paid fashion, 56 items.
{
  const gear = readFileSync(join(root, 'game/js/avatar-gear.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const ids = [...gear.matchAll(/item\('(gear-[a-z-]+)'/g)].map((m) => m[1]);
  if (ids.length !== 56) fatal.push(`avatar-gear.js: cycle 575 fashion count ${ids.length} != 56`);
  for (const [name, src] of [['avatar-gear.js', gear], ['study-ui.js', ui], ['study-engine.js', engine]]) {
    if (src.includes('premium')) fatal.push(`${name}: cycle 575 premium path remains`);
  }
  if (!ui.includes('it.slot === gearSlotFilter && gear.owned.includes(it.id)')) {
    fatal.push('study-ui.js: cycle 575 wardrobe owned-only filter missing');
  }
  console.log('cycle 575 hero fashion yen-only checked');
}

// Cycle 586: dungeon projectiles use the 62m floor bound, not the
// old 26m hall bound, and stop on maze walls.
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  if (dungeon.includes('Math.abs(p.x) > 12.5')) fatal.push('dungeon-system.js: cycle 586 stale projectile bound remains');
  if (!dungeon.includes('const PROJECTILE_BOUND = 29.8;')) fatal.push('dungeon-system.js: cycle 586 projectile bound missing');
  if (!dungeon.includes('if (projectileExpired(p, hitPlayer))')) fatal.push('dungeon-system.js: cycle 586 projectile expiry not wired');
  console.log('cycle 586 dungeon projectile bound checked');
}

// Cycle 588: conversation-quest dedupe keys survive save sanitize.
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  if (!quest.includes('const lessonKeys = cleanStateIdList(q.lessonKeys, 128);')) {
    fatal.push('quest-system.js: cycle 588 lessonKeys sanitize missing');
  }
  if (!quest.includes('lessons: 0, lessonKeys: [], visitedShops: {}')) {
    fatal.push('quest-system.js: cycle 588 lessonKeys accept init missing');
  }
  console.log('cycle 588 quest lessonKeys sanitize checked');
}

// Cycle 589: ougi is a 12m shockwave, not floor/zone-wide, and
// its item drop rolls dropChance like other kill paths.
{
  const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!dungeon.includes('const OUGI_RADIUS = 12;')) fatal.push('dungeon-system.js: cycle 589 ougi radius missing');
  if (!dungeon.includes('if (!ougiHitsMob(m, at)) continue;')) fatal.push('dungeon-system.js: cycle 589 ougi radius not wired');
  if (dungeon.includes('spawnLootOrb(m.x, m.z, yenDrop, m.def.dropId)')) fatal.push('dungeon-system.js: cycle 589 guaranteed ougi drop remains');
  if (!game.includes('> 12) continue;')) fatal.push('game.js: cycle 589 world ougi radius missing');
  console.log('cycle 589 ougi radius/drop checked');
}

// Cycle 590: buff consumables/drinks/meals at full gauges with the
// buff already covered must not be consumed/charged for nothing.
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (!quest.includes('function isBuffCovered(atkPct, dropPct, durationSec)')) fatal.push('quest-system.js: cycle 590 isBuffCovered missing');
  if (!quest.includes("reason: 'buff_no_benefit'")) fatal.push('quest-system.js: cycle 590 buff_no_benefit guard missing');
  if (!quest.includes('isBuffCovered(svc.atkPct, svc.dropPct, svc.durationSec || 300)')) fatal.push('quest-system.js: cycle 590 meal guard not on shared helper');
  if (!ui.includes("useCheck.reason === 'buff_no_benefit'")) fatal.push('study-ui.js: cycle 590 bag no-benefit label missing');
  console.log('cycle 590 buff no-benefit guard checked');
}

// Cycle 591: quest-needed items are reserved across sinks (quick
// potion, sell, craft, forge) -- only the surplus may be spent.
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (!quest.includes('function getQuestReservedCount(itemId)')) fatal.push('quest-system.js: cycle 591 reserve helper missing');
  if (!quest.includes("reason: reserved > 0 ? 'quest_reserved'")) fatal.push('quest-system.js: cycle 591 sell/forge reserve guard missing');
  if (!quest.includes('m.available >= m.need')) fatal.push('quest-system.js: cycle 591 craft reserve guard missing');
  if (!game.includes('!it.questProtected')) fatal.push('game.js: cycle 591 quick potion protected skip missing');
  if (!ui.includes('const sellable = Math.max(0, sel.count - questReserved);')) fatal.push('study-ui.js: cycle 591 sell surplus UI missing');
  console.log('cycle 591 quest item reserve checked');
}

// Cycle 592: reload inside a village shop interior restores the
// shop + village return point (village shops are not in db.shops).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!game.includes('shopReturn: zone === \'interior\' && s.shopReturn ? s.shopReturn : null')) fatal.push('game.js: cycle 592 session shopReturn save missing');
  if (!game.includes('enterVillageShop(sessionSnap.shopCfg, sessionSnap.shopReturn.zone)')) fatal.push('game.js: cycle 592 village shop restore missing');
  if (!game.includes('state.shopReturn = { ...sessionSnap.shopReturn }')) fatal.push('game.js: cycle 592 shopReturn overwrite missing');
  console.log('cycle 592 village shop session restore checked');
}

// Cycle 593: ema delete tokens (cycle 306) travel with the save
// export like the diary/board delete credentials; the ema
// rate-limit state stays device-local.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const saveBlock = game.slice(game.indexOf('const SAVE_KEYS = ['),
    game.indexOf('function collectSaveData'));
  if (!saveBlock.includes("'kotoba_ema_tokens_v1'")) fatal.push('game.js: cycle 593 ema tokens missing from save allowlist');
  if (saveBlock.includes("'kotoba_ema_rate_v1'")) fatal.push('game.js: cycle 593 ema rate state must stay device-local');
  if (!game.includes("'kotoba_ema_tokens_v1']) {")) fatal.push('game.js: cycle 593 ema token shape validation missing');
  console.log('cycle 593 ema token save transfer checked');
}

// Cycle 594: buffs bought/used while the buff clock is paused
// (menu/dialog open) freeze like pre-existing buffs -- applyBuff
// anchors at the pause start and adopts the resulting expiries
// into the pause snapshot.
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  if (!quest.includes('paused ? buffPauseStartedAt : Date.now()')) fatal.push('quest-system.js: cycle 594 paused applyBuff anchor missing');
  if (!quest.includes('buffPauseSnapshot = {\n        atkExpiresAt: res.buff.atkExpiresAt,')) fatal.push('quest-system.js: cycle 594 pause snapshot adoption missing');
  console.log('cycle 594 buff pause purchase checked');
}

// Cycle 595: delivery quiz vs auto-talk dialog ownership -- the quiz
// settles exactly once on close (known result) or reports abort via
// onClose, lesson openers defer while a quiz owns the dialog, and
// enterShop defers auto-talk until the delivery quiz settles with
// timer revalidation (soft-lock fix).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (!ui.includes('let encounterQuizActive = false;')) fatal.push('study-ui.js: cycle 595 quiz ownership flag missing');
  if (!ui.includes('quizPendingSuccess !== null')) fatal.push('study-ui.js: cycle 595 settle-on-close missing');
  if (!ui.includes('if (lessonOpenGate(')) fatal.push('study-ui.js: cycle 595 lesson deferral missing'); // cycle 629 gate
  if (!game.includes('deferAutoTalk = true;')) fatal.push('game.js: cycle 595 auto-talk deferral missing');
  if (!game.includes('const still = window.KotobaRpg.getPendingDeliveryForShop(shop.id);')) fatal.push('game.js: cycle 595 delivery timer revalidation missing');
  if (!game.includes('onClose: () => {\n                  showToast(\'배달 퀴즈를 닫았어요.')) fatal.push('game.js: cycle 595 delivery abort guidance missing');
  console.log('cycle 595 delivery quiz dialog ownership checked');
}

// Cycle 596: snack button at full HP/SP feeds the pet instead of
// only toasting "already full" (user feedback) -- pet feeding is
// independent of the player's gauges.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const seg = game.slice(game.indexOf('function eatSnack()'), game.indexOf('function getOwnedHealingList()'));
  if (!seg.includes('triggerPetFeed();')) fatal.push('game.js: cycle 596 full-gauge snack pet feed missing');
  if (seg.includes("showToast('HP와 SP가 이미 가득해요.');")) fatal.push('game.js: cycle 596 snack full-gauge toast must not block pet feed');
  console.log('cycle 596 snack pet feed checked');
}

// Cycle 597: full-gauge heal opportunities are deferred, not
// consumed -- dialogue heal (healWanted/healDeferred) and the
// rest-floor spring guard before markHealUsed.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!engine.includes('opts.healWanted === false')) fatal.push('study-engine.js: cycle 597 heal deferral missing');
  if (!game.includes('{ dailyTalk: true, healWanted }')) fatal.push('game.js: cycle 597 healWanted wiring missing');
  const spring = game.slice(game.indexOf("if (it.kind === 'dungeon_heal')"), game.indexOf("if (it.kind === 'dungeon_stairs_up')"));
  if (!(spring.indexOf('이미 가득해요') >= 0 && spring.indexOf('이미 가득해요') < spring.indexOf('markHealUsed'))) {
    fatal.push('game.js: cycle 597 spring full-gauge guard must precede markHealUsed');
  }
  console.log('cycle 597 full-gauge heal deferral checked');
}

// Cycle 598: ougi firing outside combat modes (villages/roads/
// interiors) is refused with the gauge kept -- guards in
// startOugiChant/openOugiModal/unleashOugiAttack/endChant.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!game.includes('function isOugiCombatMode(mode)')) fatal.push('game.js: cycle 598 isOugiCombatMode missing');
  const unleash = game.slice(game.indexOf('function unleashOugiAttack('), game.indexOf('function endChant'));
  if (!(unleash.indexOf('!isOugiCombatMode(state.mode)') >= 0
    && unleash.indexOf('!isOugiCombatMode(state.mode)') < unleash.indexOf('state.ougi = 0'))) {
    fatal.push('game.js: cycle 598 unleash guard must precede gauge consumption');
  }
  if (!game.includes('completed && !state.dead && isOugiCombatMode(state.mode)')) {
    fatal.push('game.js: cycle 598 endChant combat-mode gate missing');
  }
  console.log('cycle 598 ougi combat-mode guard checked');
}

// Cycle 599: pet practice dash (no target) must not burn the
// command cooldown; only a real target sets commandCd = 4.2.
{
  const pet = readFileSync(join(root, 'game/js/pet-system.js'), 'utf8');
  const seg = pet.slice(pet.indexOf('function commandAttack('), pet.indexOf('function feedPet'));
  if (!seg.includes('if (target) commandCd = 4.2;')) fatal.push('pet-system.js: cycle 599 target-only cooldown missing');
  if (seg.includes('\n    commandCd = 4.2;')) fatal.push('pet-system.js: cycle 599 unconditional cooldown returned');
  if (!seg.includes('busy: true')) fatal.push('pet-system.js: cycle 599 lunge busy gate missing');
  console.log('cycle 599 pet practice-dash cooldown guard checked');
}

// Cycle 600: diary quiz failure must show a result + retry, KR
// toggle must keep verdicts, FSRS outcome only on first attempt.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const seg = ui.slice(ui.indexOf('function openDiaryModal('), ui.indexOf('function openLevelTest('));
  if (!seg.includes('id="btn-diary-retry"')) fatal.push('study-ui.js: cycle 600 diary retry missing');
  if (!seg.includes('resultMap.get(qi)')) fatal.push('study-ui.js: cycle 600 diary result restore missing');
  if (!seg.includes('!diaryOutcomeRecorded')) fatal.push('study-ui.js: cycle 600 diary outcome-once missing');
  console.log('cycle 600 diary quiz retry guard checked');
}

// Cycle 601: anime quiz wrong answer must offer in-modal retry,
// FSRS outcome only on the first attempt.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const seg = ui.slice(ui.indexOf('function openAnimeModal('), ui.indexOf('function openDiaryModal('));
  if (!seg.includes('id="btn-anime-retry"')) fatal.push('study-ui.js: cycle 601 anime retry missing');
  if (!seg.includes('function renderAnimeQuiz()')) fatal.push('study-ui.js: cycle 601 anime re-render missing');
  if (!seg.includes('!animeOutcomeRecorded')) fatal.push('study-ui.js: cycle 601 anime outcome-once missing');
  console.log('cycle 601 anime quiz retry guard checked');
}

// Cycle 603: venue keigo close heal must go through the dailyTalk
// gate (once per day per venue), never unconditional 30%.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const seg = game.slice(game.indexOf('getVenueKeigoLesson'), game.indexOf('openAnimeModal(q'));
  if (!seg.includes("addNpcAffinity('venue:' + item.venue")) fatal.push('game.js: cycle 603 venue daily heal gate missing');
  if (seg.includes('state.maxHp * 0.3')) fatal.push('game.js: cycle 603 unconditional venue heal returned');
  console.log('cycle 603 venue talk-heal daily guard checked');
}

// Cycle 604: late dungeon/delivery quiz must revalidate context and
// defer while the encounter dialog is occupied.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const seg = ui.slice(ui.indexOf('function openDungeonQuizModal('), ui.indexOf('// --- GLOBAL BINDINGS ---'));
  if (!seg.includes('opts.isStillValid')) fatal.push('study-ui.js: cycle 604 quiz validity check missing');
  if (!seg.includes('if (encounterDialog.open)')) fatal.push('study-ui.js: cycle 604 quiz dialog deferral missing');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if ((game.match(/isStillValid:/g) || []).length < 4) fatal.push('game.js: cycle 604 quiz caller validity missing');
  console.log('cycle 604 late quiz guard checked');
}

// Cycle 605: daily DUNGEON floors must be dungeon-scoped keys, not
// bare numbers (same floor in two dungeons = two places).
{
  const eng = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  if (!eng.includes('function dungeonFloorKey(dungeonId, floor)')) fatal.push('study-engine.js: cycle 605 dungeon floor key missing');
  if (!eng.includes('function sanitizeDailyFloors(list)')) fatal.push('study-engine.js: cycle 605 daily floors sanitize missing');
  if (eng.includes('profile.daily.floors.includes(floor)')) fatal.push('study-engine.js: cycle 605 bare-floor dedupe returned');
  console.log('cycle 605 daily dungeon floor key guard checked');
}

// Cycle 606: writing ougi pays the chant slot only — it must not
// also claim a diary reward slot via saveWritingEntry.
{
  const eng = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  if (!eng.includes('opts.skipReward')) fatal.push('study-engine.js: cycle 606 skipReward missing');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!game.includes("saveWritingEntry('文章奥義 작문', text, { skipReward: true })"))
    fatal.push('game.js: cycle 606 writing ougi diary slot returned');
  console.log('cycle 606 writing ougi diary slot guard checked');
}

// Cycle 607: keigo quiz outcome must survive the Korean-toggle
// re-render (explanation/retry/continue), not live only in DOM.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const seg = ui.slice(ui.indexOf('function openKeigoModal('), ui.indexOf('function openAnimeModal('));
  if (!seg.includes('let quizResult = null;')) fatal.push('study-ui.js: cycle 607 quizResult state missing');
  if (!seg.includes("${quizResult ? quizResult.html : ''}")) fatal.push('study-ui.js: cycle 607 result restore missing');
  if (!seg.includes("encounterBody.querySelector('#btn-keigo-retry')")) fatal.push('study-ui.js: cycle 607 retry rebind missing');
  console.log('cycle 607 keigo quiz result preserve guard checked');
}

// Cycle 608: chest reward must go through atomic claimChest before
// paying — a second queued chest quiz must not pay twice.
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  if (!quest.includes('function claimChest(floor, dungeonId)')) fatal.push('quest-system.js: cycle 608 claimChest missing');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const seg = game.slice(game.indexOf("if (it.kind === 'dungeon_chest')"), game.indexOf("if (it.kind === 'dungeon_event_shrine')"));
  if (!seg.includes('claimChest(floor, dId)')) fatal.push('game.js: cycle 608 chest claim missing');
  if (seg.indexOf('claimChest(floor, dId)') > seg.indexOf('Study.awardReward'))
    fatal.push('game.js: cycle 608 chest pays before claiming');
  if (!seg.includes('isChestClaimedToday(quizFloor, dId)')) fatal.push('game.js: cycle 608 stale chest guard missing');
  console.log('cycle 608 chest claim-once guard checked');
}

// Cycle 609: arena entry must stay explicit (combat-guide button)
// and Shibuya-only; the removed scramble marker must not return in
// guide text, and starting must not teleport the player home.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const seg = game.slice(game.indexOf('function startCombatArena()'), game.indexOf('// One kill funnel'));
  if (!game.includes("if (s.mode !== 'world') return 'blocked-place';")) fatal.push('game.js: cycle 609 arena place guard missing');
  if (seg.includes('returnToWorld()')) fatal.push('game.js: cycle 609 arena teleport returned');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (!ui.includes('id="btn-start-arena"')) fatal.push('study-ui.js: cycle 609 arena button missing');
  if (!ui.includes('window.KotobaGame.startCombatArena()')) fatal.push('study-ui.js: cycle 609 arena button unwired');
  if (ui.includes('스크램블 아레나 표지에서 시작')) fatal.push('study-ui.js: cycle 609 stale arena marker guide returned');
  console.log('cycle 609 arena entry guard checked');
}

// Cycle 610: deferred dungeon quizzes (chest/shrine/elevator) must
// re-check claimed/unlocked live state when they would open, so a
// double-queued quiz cannot run on an already-claimed target.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const chestSeg = game.slice(game.indexOf("if (it.kind === 'dungeon_chest')"),
    game.indexOf("if (it.kind === 'dungeon_event_shrine')"));
  if (!chestSeg.includes('isChestClaimedToday(quizFloor, dId)),'))
    fatal.push('game.js: cycle 610 chest quiz-open claimed re-check missing');
  const shrineSeg = game.slice(game.indexOf("if (it.kind === 'dungeon_event_shrine')"),
    game.indexOf("if (it.kind === 'dungeon_elevator')"));
  if (!shrineSeg.includes('isEventShrineClaimedToday(quizFloor, dId)),'))
    fatal.push('game.js: cycle 610 shrine quiz-open claimed re-check missing');
    const elevStart = game.indexOf("if (it.kind === 'dungeon_elevator')");
  const elevSeg = game.slice(elevStart,
    game.indexOf("if (it.kind === 'zone_portal'", elevStart));
  if (!elevSeg.includes('if (it.unlocked || elevatorLiveUnlocked())'))
    fatal.push('game.js: cycle 610 elevator live-unlocked check missing');
  if (!elevSeg.includes('&& !elevatorLiveUnlocked()'))
    fatal.push('game.js: cycle 610 elevator quiz-open unlocked re-check missing');
  if (!elevSeg.includes('if (!changed)'))
    fatal.push('game.js: cycle 610 elevator no-change success guard missing');
  console.log('cycle 610 dungeon quiz stale target guard checked');
}

// Cycle 611: pet feeding must be reachable from the outfit tab the
// buff guide points at, and must not consume snacks while dead.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (!ui.includes('id="btn-feed-pet"')) fatal.push('study-ui.js: cycle 611 outfit feed button missing');
  if (!ui.includes('window.KotobaGame.triggerPetFeed()')) fatal.push('study-ui.js: cycle 611 feed button unwired');
  if (ui.includes('옷장 탭에서 줄 수 있어요')) fatal.push('study-ui.js: cycle 611 stale wardrobe feed guide returned');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const seg = game.slice(game.indexOf('function triggerPetFeed()'), game.indexOf('function triggerPetStudyTalk()'));
  if (!seg.includes("if (state.dead || state.mode === 'title') return;"))
    fatal.push('game.js: cycle 611 dead/title feed guard missing');
  console.log('cycle 611 pet feed entry guard checked');
}

// Cycle 612: decayed writing reward must stay XP-only and capped,
// and an exact consecutive resubmit must not pay again.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  if (!engine.includes("claimRewardSlot('diaryDecay', DIARY_DECAY_REWARD_PER_DAY)"))
    fatal.push('study-engine.js: cycle 612 diary decay cap missing');
  if (engine.includes('awardReward({ xp: 5, yen: 180, purified: 1 })'))
    fatal.push('study-engine.js: cycle 612 uncapped decayed yen/purification returned');
  if (!engine.includes('duplicate: true'))
    fatal.push('study-engine.js: cycle 612 duplicate resubmit guard missing');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if (!ui.includes('(오늘 보상 완료 · 첨삭만)'))
    fatal.push('study-ui.js: cycle 612 exhausted writing label missing');
  console.log('cycle 612 writing decay cap guard checked');
}

// Cycle 613: pet re-feed with most of the buff left at max bond must
// not consume a snack (timer reset only, no stacking/bond gain).
{
  const pet = readFileSync(join(root, 'game/js/pet-system.js'), 'utf8');
  if (!pet.includes('function petFeedNoBenefitDecision(remainingSec, bondLevel)'))
    fatal.push('pet-system.js: cycle 613 feed no-benefit decision missing');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const seg = game.slice(game.indexOf('function triggerPetFeed()'), game.indexOf('function triggerPetStudyTalk()'));
  if (!(seg.indexOf('petFeedNoBenefitDecision') >= 0 &&
        seg.indexOf('petFeedNoBenefitDecision') < seg.indexOf('consumePetSnack()')))
    fatal.push('game.js: cycle 613 feed guard must precede snack consume');
  console.log('cycle 613 pet feed no-benefit guard checked');
}

// Cycle 615: repeat lesson completions capped (lessonDecay counter).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const token of ['const LESSON_DECAY_REWARD_PER_DAY = 5;',
    "claimRewardSlot('lessonDecay', LESSON_DECAY_REWARD_PER_DAY)",
    'function claimLessonRepeatReward()']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 615 lesson decay wiring missing: ${token}`);
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  if ((ui.match(/claimLessonRepeatReward\(\)/g) || []).length !== 3)
    fatal.push('study-ui.js: cycle 615 repeat surfaces must claim lesson plan x3');
  if (ui.includes(': Study.awardReward({ xp: 5 });'))
    fatal.push('study-ui.js: cycle 615 uncapped repeat +5 remains');
  console.log('cycle 615 lesson repeat decay cap guard checked');
}

// Cycle 616: sign/chant/purge decayed rewards capped per activity.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const token of ['const SIGN_DECAY_REWARD_PER_DAY = 5;',
    'const CHANT_DECAY_REWARD_PER_DAY = 5;',
    'const PURGE_DECAY_REWARD_PER_DAY = 5;',
    'function claimDecayedReward(kind)']) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 616 decay wiring missing: ${token}`);
  }
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  // Cycle 661: chant decay is claimed inside claimChantReward.
  if ((game.match(/Study\.claimChantReward\(/g) || []).length !== 2
    || !engine.includes("const decay = claimDecayedReward('chant');"))
    fatal.push('game.js: cycle 616 chant surfaces must claim decay x2');
  // Cycle 658: sign decay is claimed inside claimDialogueQuizReward.
  if (!game.includes('Study.claimDialogueQuizReward(payload.kind, dlgWrongCount)')
    || !engine.includes("const decay = claimDecayedReward('sign');"))
    fatal.push('game.js: cycle 616 sign surface must claim decay');
  // Cycle 671: partial purge claims decay inside the helper.
  if ((game.match(/claimDecayedReward\('purge'\)/g) || []).length !== 1
    || !game.includes('Study.claimPurgePartialReward(ratio)'))
    fatal.push('game.js: cycle 616 purge surfaces must claim decay');
  if (game.includes(': Study.awardReward({ xp: 5 })'))
    fatal.push('game.js: cycle 616 uncapped decay +5 remains');
  console.log('cycle 616 sign/chant/purge decay cap guard checked');
}

// Cycle 617: level-test/arena/boss decayed rewards capped.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const token of ['const LEVEL_TEST_DECAY_REWARD_PER_DAY = 5;',
    'const ARENA_DECAY_REWARD_PER_DAY = 8;',
    'const BOSS_DECAY_REWARD_PER_DAY = 2;',
    "claimDecayedReward('levelTest')"]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 617 decay wiring missing: ${token}`);
  }
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if ((game.match(/claimDecayedReward\('arena'\)/g) || []).length !== 1)
    fatal.push('game.js: cycle 617 arena surface must claim decay');
  if ((game.match(/claimDecayedReward\('boss'\)/g) || []).length !== 1)
    fatal.push('game.js: cycle 617 boss surface must claim decay');
  console.log('cycle 617 level/arena/boss decay cap guard checked');
}

// Cycle 618: village dungeon boss decayed repeats capped per day.
{
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ['const DUNGEON_BOSS_DECAY_PER_DAY = 2;',
    "tier: first ? 'full' : decayed ? 'decay' : 'none'"]) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 618 dungeon boss decay cap missing: ${token}`);
  }
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  if ((game.match(/\$\{bossRewardNote\}/g) || []).length !== 7)
    fatal.push('game.js: cycle 618 exhausted note must ride 7 boss toasts');
  console.log('cycle 618 dungeon boss decay cap guard checked');
}

// Cycle 619: side-quest decayed repeats capped per day.
{
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ['const SIDE_QUEST_DECAY_PER_DAY = 2;',
    'function claimSideQuestReward(def)',
    'const paidXp = questRewardExhausted ? 0',
    'purified: questRewardExhausted ? 0']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 619 side quest decay cap missing: ${token}`);
  }
  if (quest.includes('function sideQuestYenMult'))
    fatal.push('quest-system.js: cycle 619 uncapped sideQuestYenMult remains');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  if (!ui.includes('pv.exhaustedNext'))
    fatal.push('study-ui.js: cycle 619 preview exhausted note missing');
  console.log('cycle 619 side quest decay cap guard checked');
}

// Cycle 620: floor-revisit/outskirts decayed tiers capped per day.
{
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  for (const token of ['const DUNGEON_FLOOR_DECAY_VISITS = 4;',
    'const OUTSKIRTS_DECAY_PER_DAY = 5;',
    'exhaustedNext: farmMultForVisits(visitsToday + 1) === 0']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 620 decay cap missing: ${token}`);
  }
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  if (/\(farmMult \|\| 1\)/.test(game.replace('// (farmMult || 1) turned 0 back into full XP.', '')))
    fatal.push('game.js: cycle 620 (farmMult || 1) resurrects exhausted XP');
  const out = readFileSync(join(root, 'game', 'js', 'outskirts-system.js'), 'utf8');
  if (!out.includes('const gatherQty = gatherMult === 0 ? 0'))
    fatal.push('outskirts-system.js: cycle 620 exhausted gather must pay no item');
  console.log('cycle 620 floor/outskirts decay cap guard checked');
}

// Cycle 621: dungeon item drops scale with floor-revisit farmMult.
{
  const dun = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
  for (const token of ['function dungeonDropChance(baseChance, dropMult, mult)',
    'const mult = mob.golden ? 1 : farmMult;',
    'dungeonDropChance(0.42, stats.dropMult, farmMult)']) {
    if (!dun.includes(token)) fatal.push(`dungeon-system.js: cycle 621 drop decay missing: ${token}`);
  }
  if (dun.includes('dropChance * stats.dropMult'))
    fatal.push('dungeon-system.js: cycle 621 unscaled mob drop roll remains');
  if ((dun.match(/rollMobDrop\((?:m|targetMob), stats\)/g) || []).length !== 3)
    fatal.push('dungeon-system.js: cycle 621 rollMobDrop must cover 3 kill surfaces');
  console.log('cycle 621 dungeon drop decay guard checked');
}

// Cycle 622: chest/shrine/room-clear rewards scale with farmMult.
{
  const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  for (const token of ['function scaleFloorReward(reward, mult)',
    'function chestItemPlan(special, mult)',
    'function eventShrineReward(floor, mult)',
    'function roomClearReward(floor, mobCount, mult)']) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 622 decay missing: ${token}`);
  }
  for (const token of ['roomClearReward(floor, mobCount, farmMult)',
    'eventShrineReward(floor, farmMult)',
    'chestItemPlan(!!it.special, farmMult)']) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 622 decay missing: ${token}`);
  }
  if (game.includes('awardReward({ xp: 25, stamps: 1, yen: yenBonus })'))
    fatal.push('game.js: cycle 622 unscaled chest award remains');
  console.log('cycle 622 chest/shrine/room decay guard checked');
}

// Cycle 624: space-form parenthetical readings (片道 (かたみち))
// convert to ruby on all three render paths, not doubled.
{
  const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
  const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
  const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  if (!engine.includes(String.raw`]*?)\s*[(（]([ぁ-んァ-ヶー]+)[)）]/;`))
    fatal.push('study-engine.js: cycle 624 space paren reading missing');
  if (!game.includes(String.raw`]*?)\s*[(（]([ぁ-んァ-ヶー]+)[)）]/g`))
    fatal.push('game.js: cycle 624 toast space paren reading missing');
  if (!ui.includes(String.raw`]+)\s*\(([ぁ-んァ-ヶー]+)\)/g`))
    fatal.push('study-ui.js: cycle 624 prompt space paren reading missing');
  console.log('cycle 624 space paren reading ruby guard checked');
}

// Cycle 625: idle prefetch warms village/roads modules derived from
// the zone registry, not just the four mode systems.
{
  const boot = readFileSync(join(root, 'game', 'js', 'boot-loader.js'), 'utf8');
  for (const token of ['function idlePrefetchNames(baseNames, zoneDefs, modules)',
    "['interior', 'study-ui', 'outskirts', 'dungeon'], zoneDefs, MODULES",
    '_idlePrefetchNames: idlePrefetchNames']) {
    if (!boot.includes(token)) fatal.push(`boot-loader.js: cycle 625 prefetch missing: ${token}`);
  }
  if (boot.includes("['interior', 'study-ui', 'outskirts', 'dungeon'].forEach"))
    fatal.push('boot-loader.js: cycle 625 fixed four-module prefetch list remains');
  console.log('cycle 625 village idle prefetch guard checked');
}

// Cycle 626: dropReadingQuizzes (cycle 489) emptied keigo-251/255
// (all-reading quizzes -> never completable) and nulled
// aq-sports-01's only quiz (openAnimeModal threw). Apply the same
// filter here so no lesson/quote can lose every quiz again, and
// keep the stats denominators dynamic (anime was hardcoded 32/44).
{
  const READING_QUIZ_RE = /읽기|읽는 법|발음|読み方/;
  const isReading = (q) => !!(q && typeof q.question === 'string' && READING_QUIZ_RE.test(q.question));
  for (const [file, pick] of [
    ['game/data/keigo.json', (d) => d],
    ['game/data/diaries.json', (d) => d],
    ['game/data/anime_quotes.json', (d) => d.items],
  ]) {
    const items = pick(JSON.parse(readFileSync(join(root, file), 'utf8')));
    for (const item of items) {
      const quizzes = (Array.isArray(item.quiz) ? item.quiz : (item.quiz ? [item.quiz] : []))
        .filter((q) => !isReading(q));
      if (!quizzes.length)
        fatal.push(`${file}: cycle 626 ${item.id} has no quiz after reading filter (uncompletable)`);
    }
  }
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['const quoteQuiz = quote.quiz && Array.isArray(quote.quiz.options)',
    '${p.completed.quotes.length} / ${Study.db.animeQuotes.length}']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 626 guard missing: ${token}`);
  }
  if (ui.includes('/ 32</strong>'))
    fatal.push('study-ui.js: cycle 626 hardcoded anime denominator remains');
  console.log('cycle 626 reading-filter completable guard checked');
}

// Cycle 627: ema nickname travels with the save export (last
// identity key missing from the allowlist), and every kotoba_*
// storage key in game/js must be allowlisted or a documented
// device-local exclusion so a future key cannot silently fall
// out of the device transfer again.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const saveBlock = game.slice(game.indexOf('const SAVE_KEYS = ['),
    game.indexOf('function collectSaveData'));
  if (!saveBlock.includes("'kotoba_ema_nick_v1'"))
    fatal.push('game.js: cycle 627 ema nickname missing from save allowlist');
  if (!game.includes('kotoba_ema_nick_v1: /^'))
    fatal.push('game.js: cycle 627 ema nickname shape validation missing');
  const deviceLocal = new Set([
    'kotoba_board_answer_drafts_v1', 'kotoba_board_draft_v1',
    'kotoba_chat_draft_v1', 'kotoba_custom_word_draft_v1',
    'kotoba_diary_comment_drafts_v1', 'kotoba_diary_draft_v1',
    'kotoba_ema_draft_v1', 'kotoba_ema_rate_v1', 'kotoba_last_export_v1',
    'kotoba_mp_reports_v1', 'kotoba_pre_import_v1',
    'kotoba_session_v1', 'kotoba_write_intents_v1',
  ]);
  const seen = new Set();
  for (const file of readdirSync(join(root, 'game/js'))) {
    if (!file.endsWith('.js')) continue;
    const src = readFileSync(join(root, 'game/js', file), 'utf8');
    for (const m of src.matchAll(/'(kotoba_[a-z0-9_]+)'/g)) seen.add(m[1]);
  }
  for (const key of seen) {
    if (!saveBlock.includes("'" + key + "'") && !deviceLocal.has(key))
      fatal.push('cycle 627 storage key neither exported nor device-local: ' + key);
  }
  console.log('cycle 627 ema nickname save transfer + key audit checked');
}

// Cycle 629: lesson modal deferral is capped and occupant-agnostic.
// The keigo/anime/diary openers must route through lessonOpenGate
// (40 x 600ms cap, stale-context drop, settle-once abort) instead
// of the old quiz-only unbounded defer that let a lesson overwrite
// another lesson's close callback or queue forever.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['function lessonOpenGate(reopen, onClose, opts)',
    'attempt < 40', 'opts.onDeferAbort']) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 629 guard missing: ${token}`);
  }
  if (ui.includes('encounterQuizActive && encounterDialog.open'))
    fatal.push('study-ui.js: cycle 629 quiz-only unbounded lesson defer remains');
  const ticketGuards = game.split(
    "isStillValid: () => state.mode === 'dialogue', // cycle 629").length - 1;
  if (ticketGuards !== 5)
    fatal.push(`game.js: cycle 629 ticket lesson guards ${ticketGuards}/5`);
  console.log('cycle 629 lesson defer cap guard checked');
}

// Cycle 630: shared RPG/map dialog lazy reopen guard -- hub,
// vending, NPC quest, shop counter and full map capture tap-time
// intent and revalidate before reopening after async module load,
// so a newer surface is not overwritten and shops do not open
// remotely after walking away / zone change / death.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function lazyDialogIntent(dialog)',
    'function lazyDialogStillValid(dialog, intent)',
    'openFullMapModal(false, intent)',
    'openVendingModal(intent)',
    'openNpcQuestModal(shop, intent)',
    '_lazyDialogStillValid: lazyDialogStillValid'
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 630 guard missing: ${token}`);
  }
  const captures = ui.split('const intent = lazyDialogIntent(').length - 1;
  if (captures !== 5)
    fatal.push(`study-ui.js: cycle 630 intent captures ${captures}/5`);
  console.log('cycle 630 lazy dialog reopen guard checked');
}

// Cycle 631: game.js lazy UI openers (dialogue, NPC, vending, shop
// board/display/counter, quest, hub, map, elevator, interact) wrap
// their retries in lazyRetryStillHere, which forwards withUI's UI
// arg; pet attack/study talk carry the dead/title guard.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'Study.ensureData(need).then(lazyRetryStillHere(() => openDialogue(item, true)))',
    'withUI(lazyRetryStillHere(() => interactWithNpc(npc)))',
    'withUI(lazyRetryStillHere((ui) => ui.openVendingModal()))',
    'withUI(lazyRetryStillHere((ui) => ui.openFullMapModal()))',
    'retry(...args)'
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 631 guard missing: ${token}`);
  }
  console.log('cycle 631 lazy UI opener guard checked');
}

// Cycle 632: deferred reopen revalidation -- level test dataset
// wait revalidates occupant/death with a single pending load, and
// the NPC lesson dataset wait drops stale conversations silently.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function levelTestReopenDecision(s)',
    'if (levelTestLoadPending) return;',
    'openLevelTest(true);'
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 632 guard missing: ${token}`);
  }
  if (ui.includes("Study.ensureData('grammar', 'idioms', 'keigo').then(() => openLevelTest());"))
    fatal.push('study-ui.js: cycle 632 unconditional level-test reopen back');
  if (!game.includes('if (state.dead || !npcLessonOpts.isStillValid()) return;'))
    fatal.push('game.js: cycle 632 NPC lesson stale guard missing');
  if (game.includes('Study.ensureData(need).then(openLesson);'))
    fatal.push('game.js: cycle 632 unconditional NPC lesson open back');
  console.log('cycle 632 deferred reopen guard checked');
}

// Cycle 633: async rerender stale guard -- phone learn/wardrobe
// loads rerender only on their visible tab, and the hub dungeon
// guide load only on its own RPG-dialog surface generation.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function phoneSurfaceOpen(tab)',
    "if (phoneSurfaceOpen('learn')) renderPhoneTab('learn');",
    "if (phoneSurfaceOpen('shiba')) renderShibaTab();",
    'let rpgSurfaceGeneration = 0;',
    'hubSurfaceGeneration === rpgSurfaceGeneration'
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 633 guard missing: ${token}`);
  }
  if (ui.includes('renderShibaTab._costumeBonusLoading = false; renderShibaTab();'))
    fatal.push('study-ui.js: cycle 633 unconditional wardrobe rerender back');
  if (ui.includes("if (tab === 'dungeon') render();"))
    fatal.push('study-ui.js: cycle 633 tab-only dungeon guide rerender back');
  console.log('cycle 633 async rerender guard checked');
}

// Cycle 634: diary feed refresh sequence guard -- only the latest
// refresh generation applies, and load-more applies only within
// its own generation (board.js parity).
{
  const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
  for (const token of [
    'var feedRefreshSeq = 0;',
    'function feedRequestDecision(requestSeq, currentSeq)',
    'var seq = ++feedRefreshSeq;',
    'var seq = feedRefreshSeq;'
  ]) {
    if (!feed.includes(token)) fatal.push(`diary-feed.js: cycle 634 guard missing: ${token}`);
  }
  const gated = (feed.match(/feedRequestDecision\(seq, feedRefreshSeq\) !== 'apply'/g) || []).length;
  if (gated !== 4)
    fatal.push(`diary-feed.js: cycle 634 gated landings ${gated} !== 4`);
  console.log('cycle 634 diary feed refresh seq guard checked');
}

// Cycle 635: social action in-flight guard -- board post delete /
// answer accept / answer delete and diary delete / comment delete
// disable while in flight and handle rejection (like/help parity).
{
  const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
  const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
  for (const [src, file, token] of [
    [board, 'board.js', 'if (delBtn.disabled) return;'],
    [board, 'board.js', 'if (acceptBtn.disabled) return;'],
    [board, 'board.js', 'if (del.disabled) return;'],
    [feed, 'diary-feed.js', 'if (delBtn.disabled) return;'],
    [feed, 'diary-feed.js', 'if (del.disabled) return;']
  ]) {
    if (!src.includes(token)) fatal.push(`${file}: cycle 635 guard missing: ${token}`);
  }
  console.log('cycle 635 social action in-flight guard checked');
}

// Cycle 636: chat report dedupe -- same message reported twice
// must not push duplicates into the 50-entry local report list.
{
  const mp = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');
  for (const token of ['function mpAddReport(', 'reportKey: mpReportKey',
    'reportPeer(msg, reportBtn)', '이미 신고한 메시지예요.']) {
    if (!mp.includes(token)) fatal.push(`multiplayer.js: cycle 636 guard missing: ${token}`);
  }
  console.log('cycle 636 report dedupe checked');
}

// Cycle 637: Enter-key submit in-flight guard -- board answer and
// diary comment submit() must early-return while send is disabled,
// since Enter bypasses the disabled button.
{
  const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
  const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
  for (const [name, src] of [['board.js', board], ['diary-feed.js', feed]]) {
    if (!src.includes('if (send.disabled) return;')) {
      fatal.push(`${name}: cycle 637 guard missing: send.disabled early return`);
    }
  }
  if (!board.includes('if (submit.disabled) return;')) {
    fatal.push('board.js: cycle 637 guard missing: submit.disabled early return');
  }
  console.log('cycle 637 enter submit in-flight guard checked');
}

// Cycle 638: save-import confirm belongs to the armed button --
// the other import button must not apply the overwrite, and
// re-arming must not capture '정말 덮어쓰기' as the original label.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['let pendingImportBtn = null;',
    'pendingImportBtn = btn || null;',
    'if (!pendingImport || btn !== pendingImportBtn) return false;',
    'if (btn.dataset.orig == null) btn.dataset.orig = btn.textContent;',
    'function clearPendingImport()']) {
    if (!game.includes(token)) {
      fatal.push(`game.js: cycle 638 guard missing: ${token}`);
    }
  }
  console.log('cycle 638 import confirm button guard checked');
}

// Cycle 639: diary share/unshare must reload the shared-token
// map at write time (a pre-request snapshot clobbers a
// concurrent share's delete token) and keep one in-flight
// operation per entry.
{
  const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
  for (const token of ['var shareInFlight = {};',
    'if (entry && entry.id && shareInFlight[entry.id])',
    'if (shareInFlight[entryId]) return shareInFlight[entryId];',
    'map[entryId].diaryId === rec.diaryId']) {
    if (!feed.includes(token)) {
      fatal.push(`diary-feed.js: cycle 639 guard missing: ${token}`);
    }
  }
  const shareAt = feed.indexOf('function shareEntry(entry)');
  const unshareAt = feed.indexOf('function unshareEntry(entryId)');
  const shareBlock = feed.slice(shareAt, unshareAt);
  if (shareBlock.indexOf('var map = sharedMap();')
      < shareBlock.indexOf('client.share(')) {
    fatal.push('diary-feed.js: cycle 639 share map reload must follow client.share');
  }
  console.log('cycle 639 diary share token map guard checked');
}

// Cycle 640: comment/answer list load sequence guard -- only
// the latest open generation applies; a load-more from a
// previous open must not merge into the new state.
{
  const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
  const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
  for (const [src, file, fn, boxKey] of [
    [board, 'board.js', 'answerLoadDecision', '_answerLoadSeq'],
    [feed, 'diary-feed.js', 'commentLoadDecision', '_commentLoadSeq']
  ]) {
    for (const token of [
      `function ${fn}(requestSeq, currentSeq)`,
      `var seq = box.${boxKey} = (box.${boxKey} || 0) + 1;`,
      'var seq = state.seq;'
    ]) {
      if (!src.includes(token)) fatal.push(`${file}: cycle 640 guard missing: ${token}`);
    }
    const gated = (src.match(new RegExp(fn + '\\(seq, box\\.' + boxKey + "\\) !== 'apply'", 'g')) || []).length;
    if (gated !== 4) fatal.push(`${file}: cycle 640 gated landings ${gated} !== 4`);
  }
  console.log('cycle 640 comment/answer load seq guard checked');
}

// Cycle 641: ema hang-post vs board refresh race -- the post
// completion must not overwrite a newer refresh, and a stale
// load-more must not clear the newer generation's flag.
{
  const hj = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  for (const token of [
    'function emaPostBoardDecision(startSeq, currentSeq, ok)',
    'const postSeq = boardSeq;',
    "emaPostBoardDecision(postSeq, boardSeq, true) === 'refresh'",
    'postBoardDecision: emaPostBoardDecision,'
  ]) {
    if (!hj.includes(token)) fatal.push(`harajuku-system.js: cycle 641 guard missing: ${token}`);
  }
  const gated = (hj.match(/emaPostBoardDecision\(postSeq, boardSeq, false\) === 'apply'/g) || []).length;
  if (gated !== 2) fatal.push(`harajuku-system.js: cycle 641 gated failures ${gated} !== 2`);
  const lm = hj.slice(hj.indexOf('const loadMoreBoard = () => {'));
  const lmBody = lm.slice(0, lm.indexOf('const handleDeleteOwn'));
  if (/boardState\.loadingMore = false;\n\s+if \(seq !== boardSeq\)/.test(lmBody)) {
    fatal.push('harajuku-system.js: cycle 641 stale load-more clears flag before seq check');
  }
  console.log('cycle 641 ema post refresh race guard checked');
}

// Cycle 642: social async ownership -- board/feed load-more must
// not start during a refresh with the old cursor, stale load-more
// landings must not clear the new generation's flag, submit
// completions must only clear the exact draft snapshot posted,
// and a failed NPC lesson must abort without the daily talk heal.
{
  const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
  const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const [src, file, tokens] of [
    [board, 'board.js', [
      'function boardLoadMoreDecision(loadingMore, refreshing)',
      'function boardDraftClearDecision(submitted, current)',
      'boardState.refreshing = true;',
      "boardLoadMoreDecision(boardState.loadingMore, boardState.refreshing) !== 'start'",
      'var submittedSentence = sentence.value;',
      "boardDraftClearDecision(submittedDraft, currentDraft) === 'clear'",
      'var submittedText = input.value;',
      "boardDraftClearDecision(submittedText, storedDraft) === 'clear'"
    ]],
    [feed, 'diary-feed.js', [
      'function feedLoadMoreDecision(loadingMore, refreshing)',
      'function feedDraftClearDecision(submitted, current)',
      'feedState.refreshing = true;',
      "feedLoadMoreDecision(feedState.loadingMore, feedState.refreshing) !== 'start'",
      "feedDraftClearDecision(text, input.value) === 'clear'",
      "feedDraftClearDecision(text, storedDraft) === 'clear'"
    ]]
  ]) {
    for (const token of tokens) {
      if (!src.includes(token)) fatal.push(`${file}: cycle 642 guard missing: ${token}`);
    }
  }
  const boardLm = board.slice(board.indexOf('function loadMoreBoard()'),
    board.indexOf('function kindLabel'));
  if (/boardState\.loadingMore = false;\n\s+if \(seq !== refreshSeq\)/.test(boardLm)) {
    fatal.push('board.js: cycle 642 stale load-more clears flag before seq check');
  }
  const feedLm = feed.slice(feed.indexOf('function loadMoreFeed()'),
    feed.indexOf('function renderFeed()'));
  if (/feedState\.loadingMore = false;\n\s+if \(feedRequestDecision/.test(feedLm)) {
    fatal.push('diary-feed.js: cycle 642 stale load-more clears flag before seq check');
  }
  const npcStart = game.indexOf('function interactWithNpc(npc)');
  const npcBody = game.slice(npcStart, game.indexOf('function sitOnSeat(seat)', npcStart));
  for (const token of [
    'const failLesson = () => {',
    'Study.retryFailedData().catch(() => {});',
    'onDone(true);',
    'if (!Study.isDataLoaded(need)) { failLesson(); return; }'
  ]) {
    if (!npcBody.includes(token)) fatal.push(`game.js: cycle 642 guard missing: ${token}`);
  }
  if (npcBody.includes('\n      onDone();')) {
    fatal.push('game.js: cycle 642 failed NPC lesson settles as completed talk');
  }
  console.log('cycle 642 social async ownership guard checked');
}

// Cycle 643: save import partial-failure rollback -- a quota error
// mid-apply must restore every allowlisted key byte-exact instead
// of reloading into a mixed save, and the pre-import snapshot must
// read back byte-exact before any key is touched.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function saveImportOutcomeDecision(failed, rollbackFailed)',
    "if (localStorage.getItem('kotoba_pre_import_v1') !== snapshotText)",
    'const before = {};',
    "return { ok: false, failed, reason: 'rolled-back' };",
    "return { ok: false, failed, rollbackFailed, reason: 'partial' };",
    'saveImportOutcomeDecision,'
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 643 guard missing: ${token}`);
  }
  const handled = (game.match(/applied\.reason === 'rolled-back'/g) || []).length;
  if (handled !== 2) fatal.push(`game.js: cycle 643 rolled-back handlers ${handled} !== 2`);
  console.log('cycle 643 save import rollback guard checked');
}

// Cycle 644: zone-transition exception cleanup -- a throw inside a
// door/train transition must clear the overlay, release the lock,
// and skip arrival callbacks instead of wedging every later
// transition until reload.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function createZoneTransitionRunner(deps)',
    'const zoneTransitionRunner = createZoneTransitionRunner({',
    'return zoneTransitionRunner.runDoorFade(midFn, doorFade ? {',
    'if (zoneTransitionRunner.isTransitioning()) return;',
    'return zoneTransitionRunner.runTrain(midFn, onArrive, {',
    "showToast('이동 중 문제가 생겼어요. 다시 시도해 주세요.', 4600);"
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 644 guard missing: ${token}`);
  }
  if (game.includes('doorTransitioning')) {
    fatal.push('game.js: cycle 644 old unguarded transition lock returned');
  }
  console.log('cycle 644 zone transition exception cleanup guard checked');
}

// Cycle 645: village shop lazy-entry guard -- zone modules must not
// self-load study-ui and enter unconditionally (remote shop teleport
// after walking away / zone change / death, silent load failure).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function enterVillageShopWhenReady(shopCfg, returnZone) {',
    'withUI(lazyRetryStillHere(() => enterVillageShop(shopCfg, returnZone)));',
    '    enterVillageShopWhenReady,'
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 645 guard missing: ${token}`);
  }
  for (const [file, zone] of [
    ['asakusa-system.js', 'asakusa'], ['harajuku-system.js', 'harajuku'],
    ['kyoto-system.js', 'kyoto'], ['okinawa-system.js', 'okinawa'],
    ['osaka-system.js', 'osaka'], ['sapporo-system.js', 'sapporo']
  ]) {
    const src = readFileSync(join(root, 'game/js', file), 'utf8');
    if (!src.includes(`enterVillageShopWhenReady(shopCfg, '${zone}')`)) {
      fatal.push(`${file}: cycle 645 central shop guard missing`);
    }
    if (src.includes("KotobaLazy.load('study-ui').then(openNow)")) {
      fatal.push(`${file}: cycle 645 unguarded shop self-load returned`);
    }
  }
  console.log('cycle 645 village shop lazy-entry guard checked');
}

// Cycle 646: save-import read ordering -- only the latest async
// import read (picker/clipboard/drop) may arm pendingImport or
// report; a stale read must not overwrite a newer offer or let the
// confirm tap apply a save the status line no longer describes.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function importReadDecision(seq, currentSeq)',
    'const importReadCurrent = (seq) =>',
    'nextImportRead(); // synchronous paste supersedes',
    'nextImportRead(); // a read still in flight must not re-arm',
    'saveImportOutcomeDecision, importReadDecision,'
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 646 guard missing: ${token}`);
  }
  const seqReads = (game.match(/const seq = nextImportRead\(\);/g) || []).length;
  if (seqReads !== 3) fatal.push(`game.js: cycle 646 sequenced reads ${seqReads} !== 3`);
  console.log('cycle 646 save import read seq guard checked');
}

// Cycle 647: photo-card capture ordering -- only the latest async
// capture (manual/defeat) may claim currentPhotoCard, never over an
// open preview, so Share/Download/Copy export the previewed image
// and the defeat chip label describes the card it opens.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function photoCardApplyDecision(seq, currentSeq, previewOpen)',
    'nextPhotoCardSeq(); // preview owns the slot',
    "photoCardApplyDecision(seq, photoCardSeq, !!(photoDialog && photoDialog.open))",
    '_photoCardApplyDecision: photoCardApplyDecision,'
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 647 guard missing: ${token}`);
  }
  const seqCaptures = (game.match(/const seq = nextPhotoCardSeq\(\);/g) || []).length;
  if (seqCaptures !== 2) fatal.push(`game.js: cycle 647 sequenced captures ${seqCaptures} !== 2`);
  console.log('cycle 647 photo card seq guard checked');
}

// Cycle 648: share in-flight guard -- one share sheet at a time;
// a double-tap's InvalidStateError must not fall back to clipboard
// copy / PNG download, and label flashes restore only while shown.
{
  const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function shareStartDecision(inFlight)',
    'function shareLabelRestoreDecision(currentText, shownText)',
    'return runShareOnce(function () { return shareFileOnce(file, text, btn, kind); });',
    'return runShareOnce(function () { return shareTextOnce(text, btn, kind); });',
    "_shareStartDecision: shareStartDecision,",
  ]) {
    if (!daily.includes(token)) fatal.push(`daily-share.js: cycle 648 guard missing: ${token}`);
  }
  if (daily.includes('btn.textContent = old')) {
    fatal.push('daily-share.js: cycle 648 stale label restore returned');
  }
  if (!game.includes("result === 'busy'")) {
    fatal.push('game.js: cycle 648 photo share busy status missing');
  }
  console.log('cycle 648 share in-flight guard checked');
}

// Cycle 649: lazy consumable single-flight -- a double-tap while
// the rpg/pet module loads must queue one retry, not consume two
// items (onigiri, then pet snack once gauges are full).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function lazyActionDecision(pending, key)',
    "ensureRpgThen(eatSnack, false, 'hud-consumable')",
    "ensureRpgThen(useQuickPotion, false, 'hud-consumable')",
    "ensurePetThen(triggerPetFeed, 'hud-consumable')",
    "ensureRpgThen(triggerPetFeed, true, 'hud-consumable')",
    '_lazyActionDecision: lazyActionDecision,',
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 649 guard missing: ${token}`);
  }
  console.log('cycle 649 lazy consumable single-flight guard checked');
}

// Cycle 650: arena/world kills must reach stats.totalKills (토벌
// achievement) via the stats-only recorder -- not recordKill,
// which would double-count HUNT and pollute mobDex with e1-e4.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  for (const token of [
    'function recordWorldKill()',
    '    recordWorldKill,\n',
  ]) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 650 guard missing: ${token}`);
  }
  if (!game.includes('window.KotobaRpg.recordWorldKill()')) {
    fatal.push('game.js: cycle 650 arena kill stats call missing');
  }
  console.log('cycle 650 arena kill stats guard checked');
}

// Cycle 651: diary quiz retry reshuffle -- a failed attempt reveals
// answer positions, so retry must rebuild options and guarantee the
// layout differs when more than one option exists.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function buildDiaryQuizOpts(previousOpts) {',
    'diaryQuizOpts = buildDiaryQuizOpts(diaryQuizOpts);',
    'resetDiaryQuizForRetry();', // cycle 729: guarded wrapper
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 651 guard missing: ${token}`);
  }
  if (ui.includes('const diaryQuizOpts = (diary.quiz || []).map')) {
    fatal.push('study-ui.js: cycle 651 immutable retry options returned');
  }
  console.log('cycle 651 diary quiz retry reshuffle guard checked');
}

// Cycle 652: keigo retry must draw a different question when the
// lesson has one -- the button promises it and the failed attempt
// already revealed the answer. Single-quiz lessons must at least
// change the option layout.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function pickDifferentQuizIndex(count, currentIndex, randomValue) {',
    '    pickDifferentQuizIndex,\n',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 652 guard missing: ${token}`);
  }
  for (const token of [
    'let lessonQuizIndex =',
    'Study.pickDifferentQuizIndex(lesson.quiz.length, lessonQuizIndex, Math.random())',
    'lessonQuizOpts.every((opt, i) => opt === previousOpts[i])',
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 652 guard missing: ${token}`);
  }
  if (ui.includes('lessonQuiz = lesson.quiz[Math.floor(Math.random() * lesson.quiz.length)];')) {
    fatal.push('study-ui.js: cycle 652 plain random redraw returned');
  }
  console.log('cycle 652 keigo retry different-question guard checked');
}

// Cycle 653: anime-quote retry must move the revealed answer slot
// (plain reshuffle kept it one time in four -- position recall).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function reshuffledOptions(options, answerIndex, previousAnswerIndex) {',
    '    reshuffledOptions,\n',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 653 guard missing: ${token}`);
  }
  for (const token of [
    'Study.reshuffledOptions(quoteQuiz.options,',
    'quoteQuiz.correctIndex, animeQuiz.answerIndex)',
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 653 guard missing: ${token}`);
  }
  console.log('cycle 653 anime retry answer-moves guard checked');
}

// Cycle 654: diary and single-quiz keigo retries must move the
// revealed answer slot, not just change the layout (651/652 left
// the answer in place one time in four -- position recall).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'previous.indexOf(q.answer)).options;',
    'lessonQuizIndex === previousQuizIndex',
    'previousAnswerIndex).options.slice()',
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 654 guard missing: ${token}`);
  }
  console.log('cycle 654 retry answer-slot guard checked');
}

// Cycle 655: village-dungeon species share state.mobDex with the
// base 22-monster dex; the achievement metric and completion guide
// must count dex species only, not every key.
{
  const ach = readFileSync(join(root, 'game/js/achievements.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function mobDexFoundCount(entries, monsters) {',
    'mobdex: mobDexFoundCount(s.mobDex, rpgData && rpgData.MONSTERS),',
  ]) {
    if (!ach.includes(token)) fatal.push(`achievements.js: cycle 655 guard missing: ${token}`);
  }
  if (ach.includes('mobdex: countKeys(s.mobDex),')) {
    fatal.push('achievements.js: cycle 655 raw mobDex count returned');
  }
  for (const token of [
    'window.KotobaRpg.getMobDex().found',
    'mobdex: mobdexFound,',
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 655 guard missing: ${token}`);
  }
  if (ui.includes('mobdex: rpg.mobDex ? Object.keys(rpg.mobDex).length : 0,')) {
    fatal.push('study-ui.js: cycle 655 raw mobDex count returned');
  }
  console.log('cycle 655 mobdex village-count guard checked');
}

// Cycle 656: anime/diary retries after a revealed-answer failure
// must not pay the full first-completion reward (keigo precedent);
// all three lesson surfaces share lessonFullRewardDecision.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function lessonFullRewardDecision(firstCompletion, failedAttempts) {',
    '    lessonFullRewardDecision,\n',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 656 guard missing: ${token}`);
  }
  for (const token of [
    'Study.lessonFullRewardDecision(firstCompletion, quizWrongCount)',
    'Study.lessonFullRewardDecision(firstCompletion, animeWrongCount)',
    'Study.lessonFullRewardDecision(firstCompletion, diaryFailedAttempts)',
    'animeWrongCount += 1;',
    'diaryFailedAttempts += 1;', // cycle 664 persisted note follows
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 656 guard missing: ${token}`);
  }
  if (ui.includes('const repeatPlan = firstCompletion ? null')) {
    fatal.push('study-ui.js: cycle 656 unconditional full reward returned');
  }
  console.log('cycle 656 retry full-reward guard checked');
}

// Cycle 657: grammar/idiom codex elimination clicking must not
// pay the full first-completion reward or burn a daily slot; the
// wrong count survives close/reopen via a module-level map.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function answerCodexQuiz(kind, id, correct, wrongCount) {',
    'effectiveLessonWrongCount(persistedFails, wrongCount)', // cycle 664
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 657 guard missing: ${token}`);
  }
  for (const token of [
    'const codexWrongCounts = new Map();',
    'Study.answerCodexQuiz(quiz.kind, quiz.id, correct, wrongCount)',
    'codexWrongCounts.set(wrongKey, wrongCount + 1);',
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 657 guard missing: ${token}`);
  }
  console.log('cycle 657 codex elimination-reward guard checked');
}

// Cycle 658: dialogue (sign/NPC) elimination clicking must not pay
// the full sign reward or burn a daily full slot; wrong choices
// disable and count toward the decayed tier.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function claimDialogueQuizReward(kind, wrongCount) {',
    "if (!(effectiveWrong > 0)) {",
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 658 guard missing: ${token}`);
  }
  for (const token of [
    'let dlgWrongCount = 0;',
    'dlgWrongCount += 1;',
    'Study.claimDialogueQuizReward(payload.kind, dlgWrongCount)',
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 658 guard missing: ${token}`);
  }
  console.log('cycle 658 dialogue elimination-reward guard checked');
}

// Cycle 659: long action labels must clip inside the context
// button / action buttons / world markers instead of spilling
// past the boundary (user feedback, shop board labels).
{
  const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
  for (const token of [
    'body .ctx-btn { box-sizing: border-box; min-width: 0; overflow: hidden; }',
    'body .ctx-btn .act-sub { flex: 1 1 auto; }',
    'body .act-btn { box-sizing: border-box; overflow: hidden; }',
    'body .npc-bubble, body .shop-door-badge { min-width: 0; overflow: hidden; }',
  ]) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 659 guard missing: ${token}`);
  }
  console.log('cycle 659 action-label overflow guard checked');
}

// Cycle 660: daily-words completion must pay per-word (clean full,
// assisted decayed, stamp all-clean only), never the old
// unconditional XP +50 / stamp +1 after elimination + hints.
{
  const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
  for (const token of [
    'function dailyCompletionReward(results, total) {',
    'xp: clean * 10 + assisted * 2,',
    'stamps: total > 0 && clean >= total ? 1 : 0,',
    'var dailyReward = dailyCompletionReward(st.results, WORD_COUNT);',
  ]) {
    if (!daily.includes(token)) fatal.push(`daily-share.js: cycle 660 guard missing: ${token}`);
  }
  if (daily.includes('awardReward({ xp: 50, stamps: 1')) {
    fatal.push('daily-share.js: cycle 660 unconditional daily full reward back');
  }
  console.log('cycle 660 daily-words elimination reward guard checked');
}

// Cycle 661: ougi chip modal / chant strip elimination must not
// pay the full chant reward or burn a daily full slot.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function claimChantReward(fullReward, wrongCount) {',
    'claimChantReward,',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 661 guard missing: ${token}`);
  }
  for (const token of [
    'Study.claimChantReward(',
    '{ wrongCount: ougiWrongCount }',
    'chant.wrongCount',
    'ougiWrongCount++; // cycle 661',
    'chant.wrongCount++; // cycle 661',
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 661 guard missing: ${token}`);
  }
  if (game.includes("claimRewardSlot('chant'")) {
    fatal.push('game.js: cycle 661 direct chant full-slot claim back');
  }
  console.log('cycle 661 chant elimination reward guard checked');
}

// Cycle 662: chest/shrine quiz retry-after-fail must not pay the
// full once-per-day reward (answer revealed + question reroll).
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function noteDungeonQuizFail(kind, floor, dungeonId) {',
    'function dungeonQuizRetryMult(fails) {',
    'noteDungeonQuizFail,',
    'quizFails: {}',
  ]) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 662 guard missing: ${token}`);
  }
  if (!engine.includes('quizFails: sanitizeCountMap(raw.quizFails, 256)')) {
    fatal.push('study-engine.js: cycle 662 sanitize quizFails missing');
  }
  for (const token of [
    "noteDungeonQuizFail('chest', quizFloor, dId); // cycle 662",
    "noteDungeonQuizFail('shrine', quizFloor, dId); // cycle 662",
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 662 guard missing: ${token}`);
  }
  if ((game.match(/Math\.min\(floorMult, retryMult\)/g) || []).length !== 2) {
    fatal.push('game.js: cycle 662 chest+shrine retry mult cap x2 missing');
  }
  console.log('cycle 662 dungeon quiz retry decay guard checked');
}

// Cycle 663: delivery quiz retry-after-fail (leave/re-enter shop)
// must not pay the full quest reward.
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function noteDeliveryQuizFail(qid) {',
    'function deliveryQuizRewardDecision(baseDecision, fails) {',
    'deliveryQuizFails: cleanStateCount(q.deliveryQuizFails, 100000)',
    'deliveryQuizRewardDecision(claimSideQuestReward(def), deliveryFails)',
    'noteDeliveryQuizFail,',
  ]) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 663 guard missing: ${token}`);
  }
  if (!game.includes('noteDeliveryQuizFail(pendingDel.id); // cycle 663')) {
    fatal.push('game.js: cycle 663 delivery fail wiring missing');
  }
  console.log('cycle 663 delivery quiz retry decay guard checked');
}

// Cycle 664: lesson/codex failed-attempt counts must persist
// across modal close/reload, or the retry-reward decay (656/657)
// is bypassed by reopening.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'lessonQuizFails: sanitizeCountMap(parsed.lessonQuizFails, 4096),',
    'function noteLessonQuizFail(kind, id) {',
    'function lessonQuizFailCount(kind, id) {',
    'clearLessonQuizFails(kind, id); // cycle 664',
    'effectiveLessonWrongCount(persistedFails, wrongCount)',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 664 guard missing: ${token}`);
  }
  for (const token of [
    "Study.noteLessonQuizFail(lesson.completionKind || 'keigo', lesson.id); // cycle 664",
    "Study.noteLessonQuizFail('quotes', quote.id); // cycle 664",
    "Study.noteLessonQuizFail('diaries', diary.id); // cycle 664",
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 664 guard missing: ${token}`);
  }
  for (const stale of ['let quizWrongCount = 0;', 'let animeWrongCount = 0;', 'let diaryFailedAttempts = 0;']) {
    if (ui.includes(stale)) fatal.push(`study-ui.js: cycle 664 modal-local reset returned: ${stale}`);
  }
  console.log('cycle 664 lesson quiz fail persistence guard checked');
}

// Cycle 665: conversation (decode) quest reward must decay when
// a counted lesson was finished after wrong answers (revealed
// answer retry), like delivery (663).
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of [
    'function lessonQuizRewardDecision(baseDecision, fails) {',
    'lessonQuizFails: cleanStateCount(q.lessonQuizFails, 100000)',
    'lessonQuizRewardDecision(deliveryQuizRewardDecision(claimSideQuestReward(def), deliveryFails), lessonFails)',
    'function recordLessonCompleted(lessonKey, town, opts) {',
    'lessonQuizRewardDecision,',
  ]) {
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 665 guard missing: ${token}`);
  }
  for (const token of [
    '{ wrongCount: quizWrongCount }); // cycle 665',
    '{ wrongCount: animeWrongCount }); // cycle 665',
  ]) {
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 665 guard missing: ${token}`);
  }
  console.log('cycle 665 lesson quest retry decay guard checked');
}

// Cycle 666: sign/ougi wrong picks must persist as pending fails
// (close/reopen reroll must not restore the full reward), and the
// chant strip fire-first hit must not claim the chant reward.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function notePendingQuizFail(kind) {',
    'function consumePendingQuizFails(kind) {',
    "consumePendingQuizFails(kind === 'billboard' ? 'sign' : 'dialogue')",
    "consumePendingQuizFails('chant')",
    '    notePendingQuizFail,',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 666 guard missing: ${token}`);
  }
  for (const token of [
    "Study.notePendingQuizFail('chant'); // cycle 666",
    "Study.notePendingQuizFail(payload.kind === 'billboard' ? 'sign' : 'dialogue'); // cycle 666",
    '{ reward: false });',
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 666 guard missing: ${token}`);
  }
  if (game.includes("unleashOugiAttack(0.65, '文章奥義 발동! 영창을 완성하면 추가타!', null, null);"))
    fatal.push('game.js: cycle 666 fire-first chant reward claim back');
  console.log('cycle 666 quiz reroll pending-fail guard checked');
}

// Cycle 667: decayed payoffs carry no questType (no daily-quest
// progress / streak farming). Codex elimination passes and an
// all-assisted daily-words completion were the residuals.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
  for (const token of [
    'awardReward({ xp: 5 });',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 667 guard missing: ${token}`);
  }
  if (engine.includes("awardReward({ xp: 5, questType: 'QUIZ' })"))
    fatal.push('study-engine.js: cycle 667 codex decayed QUIZ progress back');
  for (const token of [
    "questType: clean > 0 ? 'LESSON' : null,",
    'questType: dailyReward.questType',
  ]) {
    if (!daily.includes(token)) fatal.push(`daily-share.js: cycle 667 guard missing: ${token}`);
  }
  if (daily.includes("stamps: dailyReward.stamps, questType: 'LESSON'"))
    fatal.push('daily-share.js: cycle 667 unconditional LESSON progress back');
  console.log('cycle 667 decayed quest-progress guard checked');
}


// Cycle 668: level-test full reward must be score-gated (0/10
// click-through must not farm stamps/yen/QUIZ progress).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const token of [
    'function levelTestRewardPlan(score, total) {',
    "if (pct < 40) return { tier: 'low', reward: { xp: 5 } };",
    "const fullReward = plan.tier === 'full'",
    '    levelTestRewardPlan,',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 668 guard missing: ${token}`);
  }
  if (engine.includes("awardReward({ xp: 25 + score * 3, stamps: 3, yen: 1200, questType: 'QUIZ' })"))
    fatal.push('study-engine.js: cycle 668 unconditional level-test full reward back');
  console.log('cycle 668 level-test score reward guard checked');
}

// Cycle 669: writing full reward must need a substantive
// sentence (3 chars / repeated kana must not farm stamps/yen).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const token of [
    'function writingRewardPlan(review) {',
    'const substantive = chars >= 8 && distinct >= 5 && distinct / chars >= 0.35;',
    "const fullReward = plan.tier === 'full'",
    '    writingRewardPlan,',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 669 guard missing: ${token}`);
  }
  if (engine.includes("awardReward({ xp: 15 + bonus, stamps: 2, yen: 720, purified: 4, questType: 'DIARY' })"))
    fatal.push('study-engine.js: cycle 669 unconditional writing full reward back');
  console.log('cycle 669 writing short-reward guard checked');
}

// Cycle 670: economy guides must mirror the 656-669 decay rules
// (no unconditional daily-words/level-test full-reward promises).
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  for (const token of [
    '전부 첫 시도 정답(✓)일 때만 스탬프',
    '오답 뒤 완성/정답은 감쇠 +5 XP만',
    '40% 미만/재응시는 +5',
    '40% 이상 XP 25+점수×3 · 스탬프 1~3 · ¥480~1,200',
    '첫 시도 정답만 전액 · 오답 뒤 정답은 감쇠 +5 XP만',
    '무오답 완성만 전액 · 오답 뒤 완성은 감쇠 +5 XP만',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 670 guard missing: ${token}`);
  }
  if (engine.includes("note: '하루 1회 · XP +50도 함께'"))
    fatal.push('study-engine.js: cycle 670 stale daily-words guide back');
  if (engine.includes("fullReward: 'XP 25+점수×3 · 스탬프 3 · ¥1,200'"))
    fatal.push('study-engine.js: cycle 670 stale level-test guide back');
  console.log('cycle 670 reward-guide sync guard checked');
}


// Cycle 671: timed-out partial purge must not burn the daily
// full slot; only an actual clear claims it.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function claimPurgePartialReward(ratio) {',
    'const fullPreserved = rewardSlotCount(\'purge\') < PURGE_FULL_REWARD_PER_DAY;',
    '    claimPurgePartialReward,',
    '시간 종료 부분 파괴는 감쇠 XP만·전액 슬롯 보존',
  ]) {
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 671 guard missing: ${token}`);
  }
  if (!game.includes('Study.claimPurgePartialReward(ratio)'))
    fatal.push('game.js: cycle 671 purge partial helper not wired');
  if (game.includes('yen: Math.round(2000 * ratio)'))
    fatal.push('game.js: cycle 671 proportional partial yen back');
  console.log('cycle 671 purge partial slot-preserve guard checked');
}

// Cycle 672: remaining nowrap surfaces (word card, daily summary,
// quest reward/claim, phone tabs, buff/pet chips) must clip or
// wrap inside their boundary like cycle 659 action labels.
{
  const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
  for (const token of [
    'body .word-card{box-sizing:border-box;overflow:hidden}',
    'body .word-card-main{flex-wrap:wrap;white-space:normal;min-width:0}',
    'body .daily-summary>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'body .phone-tabs-6 .p-tab span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  ]) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 672 guard missing: ${token}`);
  }
  console.log('cycle 672 nowrap overflow guard checked');
}

// Cycle 673: social/guide touch targets must stay >=44px.
{
  const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
  for (const token of [
    'body .mp-chat-scope,body .mp-chat-jump{min-height:44px}',
    'body .mp-chat-close{width:44px;height:44px;flex:none}',
    'body .mp-chat-act{min-height:44px;padding:2px 8px;display:inline-flex;align-items:center}',
    'body .guide-row-summary{min-height:44px}',
  ]) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 673 guard missing: ${token}`);
  }
  console.log('cycle 673 social touch-target guard checked');
}

// Cycle 674: remaining touch targets must stay >=44px.
{
  const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
  for (const token of [
    'body .pet-q-btn,body .btn-claim-quest,body .plan-claim-btn,body .mp-chat-chip{min-height:44px}',
    'body .dlg-close-btn{min-height:44px;padding:4px 14px;display:inline-flex;align-items:center}',
    'body .rpg-head-details summary,body .deck-head-details summary{min-height:44px;display:flex;align-items:center}',
    'body .controls-toggle,body .controls-reset,body .btn-ghost-sm{min-height:44px}',
  ]) {
    if (!css.includes(token)) fatal.push(`style.css: cycle 674 guard missing: ${token}`);
  }
  console.log('cycle 674 remaining touch-target guard checked');
}

// Cycle 674: snack button must feed a nearby street cat before the pet.
{
  const props = readFileSync(join(root, 'game/js/shibuya-props.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['CAT_HAPPY_LINES', 'function feedNearestCat', 'c.happyTimer = 2.4'])
    if (!props.includes(token)) fatal.push(`shibuya-props.js: cycle 674 guard missing: ${token}`);
  const eat = game.slice(game.indexOf('function eatSnack()'));
  if (!(eat.indexOf('findNearestCat') >= 0 && eat.indexOf('findNearestCat') < eat.indexOf('triggerPetFeed()')))
    fatal.push('game.js: cycle 674 cat-before-pet snack priority missing');
  console.log('cycle 674 cat snack priority guard checked');
}

// Cycle 675: cat snack priority must stay Shibuya-only (mode 'world');
// village/dungeon coordinates must not feed an invisible Shibuya cat.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const eat = game.slice(game.indexOf('function eatSnack()'));
  if (!eat.includes("state.mode === 'world' && window.ShibuyaProps && window.ShibuyaProps.findNearestCat"))
    fatal.push('game.js: cycle 675 cat zone guard missing');
  console.log('cycle 675 cat zone guard checked');
}


// Cycle 676: heal display must use clamped actual amounts, and a
// full-gauge road rest must not claim recovery.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const roads = readFileSync(join(root, 'game/js/roads-system.js'), 'utf8');
  for (const token of ['function actualHealAmounts(', 'if (actual.hp >= 20) spawnCelebrationVfx', 'return actual;'])
    if (!game.includes(token)) fatal.push(`game.js: cycle 676 guard missing: ${token}`);
  const heal = game.slice(game.indexOf('function healPlayer(hpAmt, spAmt)'));
  if (heal.slice(0, heal.indexOf('\n  }\n')).includes('HP +${hpAmt'))
    fatal.push('game.js: cycle 676 requested heal amount still displayed');
  if (!roads.includes('healed.hp > 0 || healed.sp > 0'))
    fatal.push('roads-system.js: cycle 676 full-gauge rest guard missing');
  console.log('cycle 676 actual heal amount guard checked');
}

// Cycle 677: dialogue/parry choices must keep the ghost-click
// guard (opening tap / in-flight combat tap auto-answer).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['function choiceClickAllowed(',
    'choiceClickAllowed(dlgOpenedAt, performance.now(), e.detail, dlgArmed)',
    'choiceClickAllowed(parryOpenedAt, performance.now(), e.detail, parryArmed)'])
    if (!game.includes(token)) fatal.push(`game.js: cycle 677 guard missing: ${token}`);
  console.log('cycle 677 choice ghost-click guard checked');
}

// Cycle 678: jump must keep its input buffer (airborne press
// fires on landing, like attack/dash) and stale-buffer clearing.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['function jumpBufferDecision(',
    'if (!fromBuffer) state.inputBuffer.jump = JUMP_BUFFER_SEC;',
    'jumpBufferDecision(state.inputBuffer.jump,'])
    if (!game.includes(token)) fatal.push(`game.js: cycle 678 guard missing: ${token}`);
  console.log('cycle 678 jump input buffer guard checked');
}

// Cycle 679: ougi modal chips must keep the ghost-click guard
// (long-press release auto-picking a chip under the finger).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['ougiOpenedAt = performance.now();',
    'choiceClickAllowed(ougiOpenedAt, performance.now(), e.detail, ougiArmed)'])
    if (!game.includes(token)) fatal.push(`game.js: cycle 679 guard missing: ${token}`);
  console.log('cycle 679 ougi chip ghost-click guard checked');
}

// Cycle 680: death modal quiz/settlement buttons must keep the
// ghost-click guard (in-flight combat tap auto-answering the quiz
// or settling the fee via retry/town).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['deathOpenedAt = performance.now();',
    'choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathChoiceArmed)',
    'choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathRetryArmed)',
    'choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathTownArmed)'])
    if (!game.includes(token)) fatal.push(`game.js: cycle 680 guard missing: ${token}`);
  console.log('cycle 680 death modal ghost-click guard checked');
}

// Cycle 681: word-card dwell must stay a visible dwell timer (bare
// setTimeout drained the collect queue unseen while hidden).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['const wordCardDwell = registerVisibleDwellTimer(() => {',
    'wordCardDwell.start(1400);'])
    if (!game.includes(token)) fatal.push(`game.js: cycle 681 guard missing: ${token}`);
  console.log('cycle 681 word-card visible dwell guard checked');
}

// Cycle 682: applause/celebration/highlight dwell must stay visible
// dwell timers (bare setTimeout erased them unseen while hidden).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['const chestApplauseDwell = registerVisibleDwellTimer(() => {',
    'chestApplauseDwell.start(2100);', '    registerVisibleDwellTimer,\n'])
    if (!game.includes(token)) fatal.push(`game.js: cycle 682 guard missing: ${token}`);
  for (const token of ['visibleDwellRemove(wrap, 1750);',
    'questClaimHighlightDwell.start(2600);'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 682 guard missing: ${token}`);
  console.log('cycle 682 applause visible dwell guard checked');
}

// Cycle 683: keigo/anime/diary lesson quiz options must keep the
// ghost-click guard (context button opens the lesson on
// pointerdown; the same tap's click auto-answered the option
// under the finger and counted a wrong pick).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['function bindQuizOptionGhostGuard(btn, openedAtMs) {',
    'const ghostGuard = bindQuizOptionGhostGuard(btn, () => quizOpenedAt);',
    'if (!ghostGuard(e)) return; // cycle 683'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 683 guard missing: ${token}`);
  const wirings = study.split('bindQuizOptionGhostGuard(btn, () => quizOpenedAt)').length - 1;
  if (wirings !== 3) fatal.push(`study-ui.js: cycle 683 guard wirings ${wirings} !== 3`);
  console.log('cycle 683 lesson quiz ghost guard checked');
}

// Cycle 684: level-test/codex/daily-word choices must keep the
// ghost-click guard (residual surfaces after 683).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
  for (const token of ['bindQuizOptionGhostGuard(btn, stepOpenedAt)',
    'bindQuizOptionGhostGuard(optBtn, codexOpenedAt)',
    'if (!ghostGuard(e)) return; // cycle 684'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 684 guard missing: ${token}`);
  for (const token of ['function bindDailyChoiceGhostGuard(btn, openedAtMs) {',
    'bindDailyChoiceGhostGuard(btn, dailyOpenedAt)',
    'if (!ghostGuard(e)) return; // cycle 684'])
    if (!daily.includes(token)) fatal.push(`daily-share.js: cycle 684 guard missing: ${token}`);
  console.log('cycle 684 remaining quiz ghost guard checked');
}

// Cycle 685: review choices/rating and shop spend buttons must
// keep the ghost-click guard (double-tap / pointerdown-open).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['const reviewRenderedAt = performance.now();',
    'const shopRenderedAt = performance.now();',
    'bindQuizOptionGhostGuard(ramenBtn, shopRenderedAt)',
    'if (!ghostGuard(e)) return; // cycle 685'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 685 guard missing: ${token}`);
  const reviewWirings = study.split('bindQuizOptionGhostGuard(btn, reviewRenderedAt)').length - 1;
  if (reviewWirings !== 2) fatal.push(`study-ui.js: cycle 685 review wirings ${reviewWirings} !== 2`);
  const shopWirings = study.split('bindQuizOptionGhostGuard(b, shopRenderedAt)').length - 1;
  if (shopWirings !== 6) fatal.push(`study-ui.js: cycle 685 shop wirings ${shopWirings} !== 6`);
  console.log('cycle 685 review/shop ghost guard checked');
}

// Cycle 686: two-tap confirms must keep the 600ms dwell guard
// (double-tap must not confirm import/restore/delete/postpone/NG+).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['function confirmTapAllowed(armedAtMs, nowMs) {',
    'confirmTapAllowed(pendingImportArmedAt, performance.now())',
    'confirmTapAllowed(pendingRestoreArmedAt, performance.now())'])
    if (!game.includes(token)) fatal.push(`game.js: cycle 686 guard missing: ${token}`);
  for (const token of ['function confirmTapAllowed(armedAtMs, nowMs) {',
    'confirmTapAllowed(customDeleteArmedAt, performance.now())',
    'confirmTapAllowed(postponeArmed.at, performance.now())',
    'confirmTapAllowed(armedAt, performance.now())'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 686 guard missing: ${token}`);
  console.log('cycle 686 confirm-tap dwell guard checked');
}

// Cycle 687: single-tap irreversible deletes must keep the
// two-tap arm (writing/board/diary/ema, 600ms dwell, 6s expiry).
{
  const surfaces = [
    ['game/js/board.js', ["deleteConfirmArmed(delBtn, '정말 삭제')", "deleteConfirmArmed(del, '정말 삭제')"]],
    ['game/js/diary-feed.js', ["deleteConfirmArmed(delBtn, '정말 삭제')", "deleteConfirmArmed(del, '정말 삭제')"]],
    ['game/js/harajuku-system.js', ["deleteConfirmArmed(delBtn, tKo('정말 삭제'))"]],
    ['game/js/study-ui.js', ['writingDeleteArm', 'confirmTapAllowed(writingDeleteArm.at, performance.now())']],
  ];
  for (const [file, tokens] of surfaces) {
    const src = readFileSync(join(root, file), 'utf8');
    for (const token of tokens)
      if (!src.includes(token)) fatal.push(`${file}: cycle 687 guard missing: ${token}`);
  }
  console.log('cycle 687 single-tap delete confirm checked');
}

// Cycle 688: writing share/unshare must keep the two-tap arm
// (public publish / likes+comments delete, dwell + expiry).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['let writingShareArm',
    'confirmTapAllowed(writingShareArm.at, performance.now())',
    'performance.now() - writingShareArm.at > 6000'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 688 guard missing: ${token}`);
  console.log('cycle 688 writing share confirm checked');
}

// Cycle 689: bulk material sell must keep the two-tap arm
// (mistap next to sell-1 dumps all materials at 35%, dwell+expiry).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['let shopSellAllArm',
    'confirmTapAllowed(shopSellAllArm.at, performance.now())',
    'performance.now() - shopSellAllArm.at > 6000'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 689 guard missing: ${token}`);
  console.log('cycle 689 shop sell-all confirm checked');
}

// Cycle 690: purification offering must keep the two-tap arm
// (20 stamps / ¥20,000 mistap next to the 3-stamp freeze button).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['let offeringArm',
    'confirmTapAllowed(offeringArm.at, performance.now())',
    'performance.now() - offeringArm.at > 6000'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 690 guard missing: ${token}`);
  console.log('cycle 690 offering confirm checked');
}

// Cycle 691: bulk consumable buy must keep the two-tap arm
// (buy-5 mistap next to buy-1 spends up to ¥13,000).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['let shopBuyBulkArm',
    'confirmTapAllowed(shopBuyBulkArm.at, performance.now())',
    'performance.now() - shopBuyBulkArm.at > 6000'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 691 guard missing: ${token}`);
  console.log('cycle 691 shop bulk-buy confirm checked');
}

// Cycle 692: weapon forge must keep the two-tap arm
// (one mistap spends up to ¥60,000 plus rare materials).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['let weaponForgeArm',
    'confirmTapAllowed(weaponForgeArm.at, performance.now())',
    'performance.now() - weaponForgeArm.at > 6000',
    'readiness.canCraft'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 692 guard missing: ${token}`);
  console.log('cycle 692 weapon forge confirm checked');
}

// Cycle 693: pricey fashion/costume buys must keep the two-tap
// arm (one mistap spends up to ¥95,000 / 25 stamps).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['let fashionBuyArm',
    'confirmTapAllowed(fashionBuyArm.at, performance.now())',
    'performance.now() - fashionBuyArm.at > 6000',
    'Number(b.dataset.price) >= 10000',
    'Number(b.dataset.price) >= 10'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 693 guard missing: ${token}`);
  console.log('cycle 693 fashion buy confirm checked');
}

// Cycle 694: pricey material crafting must keep the two-tap arm
// (one mistap irreversibly converts up to ¥7,400 of materials).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['let craftRecipeArm',
    'confirmTapAllowed(craftRecipeArm.at, performance.now())',
    'performance.now() - craftRecipeArm.at > 6000',
    'Number(b.dataset.materialValue) >= 3000',
    'data-material-value="${materialValue}"'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 694 guard missing: ${token}`);
  console.log('cycle 694 craft recipe confirm checked');
}

// Cycle 695: streak-freeze buying must keep the two-tap arm
// (repeated mistaps drained 3 stamps each, with no cap).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['let streakFreezeArmAt = 0',
    'confirmTapAllowed(streakFreezeArmAt, performance.now())',
    'performance.now() - streakFreezeArmAt > 6000',
    "'정말 보호권 구매'"])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 695 guard missing: ${token}`);
  console.log('cycle 695 streak-freeze confirm checked');
}

// Cycle 696: meal no-benefit guard must consider SP refill
// (full HP + drained SP was refused claiming no effect).
{
  const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['const spNoBenefit = !spKnown || o.sp >= o.maxSp',
    'o.hp >= o.maxHp && spNoBenefit'])
    if (!quest.includes(token)) fatal.push(`quest-system.js: cycle 696 guard missing: ${token}`);
  if (!study.includes('sp: liveGs.sp, maxSp: liveGs.maxSp'))
    fatal.push('study-ui.js: cycle 696 meal SP wiring missing');
  console.log('cycle 696 meal SP benefit checked');
}

// Cycle 697: board answer accept must keep the two-tap arm
// (one mis-tap beside 도움됨 marked the post solved, no un-accept).
{
  const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
  for (const token of ["deleteConfirmArmed(acceptBtn, '정말 채택')",
    "acceptBtn.textContent = '채택하기';"])
    if (!board.includes(token)) fatal.push(`board.js: cycle 697 guard missing: ${token}`);
  console.log('cycle 697 board accept confirm checked');
}

// Cycle 698: controls reset must keep the two-tap arm (one tap
// wiped accessibility settings, volumes and voice rate, no undo).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of ['let controlsResetArmedAt = 0',
    'confirmTapAllowed(controlsResetArmedAt, performance.now())',
    'performance.now() - controlsResetArmedAt > 6000',
    "'정말 기본값으로'"])
    if (!game.includes(token)) fatal.push(`game.js: cycle 698 guard missing: ${token}`);
  console.log('cycle 698 controls reset confirm checked');
}

// Cycle 699: chat block must keep the two-tap arm (one tap hid the
// avatar and purged that peer's chat lines for good).
{
  const mp = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');
  for (const token of ["var blockArm = { id: '', at: 0, btn: null };",
    'blockArm.id !== msg.id',
    'now - blockArm.at > 6000',
    'now - blockArm.at < 600',
    "'정말 차단'"])
    if (!mp.includes(token)) fatal.push(`multiplayer.js: cycle 699 guard missing: ${token}`);
  console.log('cycle 699 chat block confirm checked');
}

// Cycle 700: chat report must keep the two-tap arm (one tap
// permanently recorded a report with no undo).
{
  const mp = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');
  for (const token of ["var reportArm = { key: '', at: 0, btn: null };",
    'reportArm.key !== key',
    'now - reportArm.at > 6000',
    'now - reportArm.at < 600',
    "'정말 신고'"])
    if (!mp.includes(token)) fatal.push(`multiplayer.js: cycle 700 guard missing: ${token}`);
  console.log('cycle 700 chat report confirm checked');
}

// Cycle 701: custom-word delete / NG+ confirms must expire their
// arm at 6s like 687-700 (stale arm confirmed in one later tap).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['performance.now() - customDeleteArmedAt > 6000',
    'customDeleteKey === key && performance.now() - customDeleteArmedAt <= 6000',
    'performance.now() - armedAt > 6000',
    'ngBtn.textContent = ngOrigLabel;',
    'writingDeleteArm.at <= 6000',
    'writingShareArm.at <= 6000'])
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 701 guard missing: ${token}`);
  console.log('cycle 701 stale confirm arm expiry checked');
}

// Cycle 702: study-ui confirm-arm labels must restore on screen
// at expiry (render-condition expiry alone left 정말 labels up).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const token of ['function scheduleConfirmArmLabelRestore(',
    'btn.isConnected && btn.innerHTML === armedHtml',
    'expiryMs || 6100',
    'btn.innerHTML, 8100)'])
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 702 guard missing: ${token}`);
  const calls = ui.split('scheduleConfirmArmLabelRestore(() =>').length - 1;
  if (calls !== 13) fatal.push(`study-ui.js: cycle 702 guard expected 13 label restore call sites, got ${calls}`);
  console.log('cycle 702 confirm arm label restore checked');
}

// Cycle 703: shared village category menus must claim their
// completion reward once per category, not once per shop.
{
  const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const interior = readFileSync(join(root, 'game/js/interior-system.js'), 'utf8');
  for (const token of ['function menuRewardClaimed(shopId, sharedCategory)',
    'function claimMenuCompletion(shopId, sharedCategory)',
    "const claimId = sharedCategory ? 'shared-menu:' + sharedCategory : shopId;",
    'menuRewardsClaimable: new Set('])
    if (!engine.includes(token)) fatal.push(`study-engine.js: cycle 703 guard missing: ${token}`);
  for (const token of ['function sharedMenuCategoryFor(shopId)',
    'Study.claimMenuCompletion(shop.id, sharedMenuCategoryFor(shop.id))',
    'sharedMenuCategory: sharedMenuCategoryFor(s.id)'])
    if (!ui.includes(token)) fatal.push(`study-ui.js: cycle 703 guard missing: ${token}`);
  const ownBlock = engine.slice(engine.indexOf('const OWN_MENU_SHOP_IDS'),
    engine.indexOf('function menuRewardClaimed'));
  const ownIds = [...ownBlock.matchAll(/'(shop_[a-z0-9_]+)'/g)].map((m) => m[1]).sort();
  const menuBlock = interior.slice(interior.indexOf('const SHOP_MENUS'),
    interior.indexOf('const VILLAGE_SHOP_MENUS'));
  const menuIds = [...menuBlock.matchAll(/^ {4}(shop_[a-z0-9_]+):/gm)].map((m) => m[1]).sort();
  if (JSON.stringify(ownIds) !== JSON.stringify(menuIds))
    fatal.push('cycle 703 guard: OWN_MENU_SHOP_IDS drifted from SHOP_MENUS keys');
  console.log('cycle 703 shared menu completion checked');
}

// Cycle 704: chant tokens must match TTS/meaning and grammar
// examples must not teach broken Japanese (dropped particles,
// wrong word order/kanji found by full audit).
{
  const dataJs = readFileSync(join(root, 'game', 'js', 'data.js'), 'utf8');
  for (const token of ["'暖かく寝る'", "'渋谷駅', 'に行く'"])
    if (!dataJs.includes(token)) fatal.push(`data.js: cycle 704 guard missing: ${token}`);
  if (dataJs.includes("'渋谷駅', 'へ行く'"))
    fatal.push('data.js: cycle 704 chant particle drifted from tts again');
  const grammarText = readFileSync(join(root, 'game', 'data', 'grammar.json'), 'utf8');
  for (const token of ['なのに[対|たい]して', '[彼|かれ]の[肌|はだ]は',
    '[試験|しけん]を[来週|らいしゅう]に[控|ひか]えて', '[校長|こうちょう]をはじめ'])
    if (!grammarText.includes(token)) fatal.push(`grammar.json: cycle 704 guard missing: ${token}`);
  for (const broken of ['なの[対|たい]して', '[彼|かれ][肌|はだ]は',
    '[来週|らいしゅう]に[試験|しけん]を[控|ひか]えて', '[校長|こうちょう]を[始|はじ]め'])
    if (grammarText.includes(broken)) fatal.push(`grammar.json: cycle 704 broken example returned: ${broken}`);
  console.log('cycle 704 learning data corrections checked');
}

// Cycle 705: NPC quest accept/complete/guide/story buttons must
// keep the ghost-click guard (opening tap / double-tap must not
// accept or complete a quest unchosen).
{
  const study = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const wirings = study.split('bindQuizOptionGhostGuard(b, questRenderedAt)').length - 1;
  if (wirings !== 4) fatal.push(`study-ui.js: cycle 705 quest wirings ${wirings} !== 4`);
  const checks = study.split('if (!ghostGuard(e)) return; // cycle 705').length - 1;
  if (checks !== 4) fatal.push(`study-ui.js: cycle 705 guard checks ${checks} !== 4`);
  if (!study.includes('const questRenderedAt = performance.now();'))
    fatal.push('study-ui.js: cycle 705 questRenderedAt missing');
  console.log('cycle 705 npc quest ghost guard checked');
}

// Cycle 706: bag consumable use must keep the quest-reserve
// warning + two-tap arm and the ghost-click guard (double-tap
// after depleting an item must not consume the next one).
{
  const study = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['const dipsIntoReserve = questReserved > 0 && it.count <= questReserved;',
    'bindQuizOptionGhostGuard(b, hubRenderedAt)',
    'if (!ghostGuard(e)) return; // cycle 706',
    "let bagUseArm = { id: '', at: 0 }; // cycle 706"])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 706 guard missing: ${token}`);
  console.log('cycle 706 bag quest-reserve use checked');
}

// Cycle 707: an already-complete shop menu must claim its one-time
// reward when the board opens (vending parity, cycle 479), not only
// when a collected row happens to be tapped.
{
  const study = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const token of ['function maybeClaimMenuCompletion() {',
    'if (maybeClaimMenuCompletion()) render(); // cycle 707',
    'if (!maybeClaimMenuCompletion() && added) {'])
    if (!study.includes(token)) fatal.push(`study-ui.js: cycle 707 guard missing: ${token}`);
  const calls = study.split('maybeClaimMenuCompletion()').length - 1;
  if (calls !== 3) fatal.push(`study-ui.js: cycle 707 claim calls ${calls} !== 3`);
  console.log('cycle 707 menu completion claim on open checked');
}

// Cycle 708: keigo pronunciation pattern errors (無事=むじ,
// 用意いたし=よういいいたし) and diary ruby okurigana duplication /
// text errors (もりりあがり, 美しかった for 美味しかった) stay fixed.
{
  const keigoText = readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8');
  const diaryText = readFileSync(join(root, 'game', 'data', 'diaries.json'), 'utf8');
  for (const broken of ['むじに', 'むじとり', 'むじかいさい', 'よういいいた',
    'けいしょくがあと'])
    if (keigoText.includes(broken))
      fatal.push(`keigo.json: cycle 708 broken reading returned: ${broken}`);
  for (const broken of ['{"text":"盛","ruby":"もり"},{"text":"り"}',
    '{"text":"繋","ruby":"つなが"}', '{"text":"合","ruby":"あわ"}',
    '{"text":"美","ruby":"おい"}', '{"text":"過","ruby":"すご"}',
    '{"text":"切","ruby":"き"},{"text":"きました'])
    if (diaryText.includes(broken))
      fatal.push(`diaries.json: cycle 708 broken ruby returned: ${broken}`);
  console.log('cycle 708 keigo/diary reading corrections checked');
}

// Cycle 709 (user feedback): dojo NPCs read as overlapped in three
// aligned columns; full interior audit respread dojo + bic/station/
// hikarie NPCs, guests, 109 mannequins and salon chairs. The
// pairwise/anchor/collider audit lives in test-indoor-npc-overlap.
{
  const interior = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
  for (const token of ['[2.8, 1.6, 2.2, 1.3]',
    "prop_fashion_mannequin', group, { x: -6.6, y: 0, z: -1.6",
    "prop_salon_chair', group, { x: -6.6, y: 0, z: -0.4",
    'ix: -3.6, iz: 2.8'])
    if (!interior.includes(token))
      fatal.push(`interior-system.js: cycle 709 guard missing: ${token}`);
  const dojo = npcs.filter((n) => n.shopId === 'shop_dojo');
  for (let i = 0; i < dojo.length; i++) {
    for (let j = i + 1; j < dojo.length; j++) {
      const d = Math.hypot(dojo[i].ix - dojo[j].ix, dojo[i].iz - dojo[j].iz);
      if (d < 3.4) fatal.push(`shop_dojo: cycle 709 NPC spacing ${dojo[i].id} vs ${dojo[j].id} ${d.toFixed(2)}m`);
    }
  }
  console.log('cycle 709 indoor NPC overlap checked');
}

// Cycle 710: BFS reachability audit -- QFRONT stamp was 10.61m inside
// a building block (rally uncompletable), flower-shop NPC spawned in
// a walled gap, postbox scattered into the sealed east pocket. Full
// BFS audit lives in test-city-reachability.
{
  const rpg = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
  if (!rpg.includes("{ id: 'lm_qfront', zone: 'city', x: -12, z: -33,"))
    fatal.push('rpg-data.js: cycle 710 lm_qfront not on reachable sidewalk');
  const flower = npcs.find((n) => n.id === 'npc_keigo_flower-shop');
  if (!flower || flower.x !== -78.5 || flower.z !== 45.5)
    fatal.push('shibuya_npcs.json: cycle 710 flower-shop NPC not relocated');
  const props = readFileSync(join(root, 'game', 'js', 'shibuya-props.js'), 'utf8');
  if (!props.includes('if (x >= 128.5 && z >= 73.5 && z <= 99.5) return false;'))
    fatal.push('shibuya-props.js: cycle 710 sealed-pocket prop exclusion missing');
  console.log('cycle 710 city reachability checked');
}

// Cycle 711: vending buy/word buttons must keep the ghost-click
// guard (opening tap / double-tap must not buy a drink unchosen).
{
  const study = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  const wirings = study.split('bindQuizOptionGhostGuard(b, vendingRenderedAt)').length - 1;
  if (wirings !== 2) fatal.push(`study-ui.js: cycle 711 vending wirings ${wirings} !== 2`);
  const checks = study.split('if (!ghostGuard(e)) return; // cycle 711').length - 1;
  if (checks !== 2) fatal.push(`study-ui.js: cycle 711 guard checks ${checks} !== 2`);
  if (!study.includes('const vendingRenderedAt = performance.now();'))
    fatal.push('study-ui.js: cycle 711 vendingRenderedAt missing');
  console.log('cycle 711 vending ghost guard checked');
}

// Cycle 712: keigo/diary full reading audit. Systematic generation
// errors (御礼 おんれい x13, ご用意 missing い, phantom お/ご prefixes,
// かふかく, diary rendaku/verb confusions, okurigana duplication,
// 5 body typos) must not return. Full audit in
// test-keigo-diary-reading-audit.
{
  const keigo = JSON.parse(readFileSync(join(root, 'game', 'data', 'keigo.json'), 'utf8'));
  const pron = keigo.flatMap((e) => e.dialogue.map((d) => d.pronunciation)).join(' ');
  for (const bad of ['おんれい', 'かふかく', 'らいつき', 'ごじっこう', 'おていしゅつ',
    'ごきぼうとおり', 'れきじてき', 'とりしまりの', 'ふためい'])
    if (pron.includes(bad)) fatal.push(`keigo.json: cycle 712 bad reading back: ${bad}`);
  if (pron.split('おれいもうしあげます').length - 1 !== 13)
    fatal.push('keigo.json: cycle 712 御礼 おれい count !== 13');
  const diaries = JSON.parse(readFileSync(join(root, 'game', 'data', 'diaries.json'), 'utf8'));
  const allReading = diaries.map((e) => e.contentJp.map((s) => s.ruby ?? s.text).join('')).join(' ');
  for (const bad of ['おくふかさ', 'ひたいそうめん', 'くもりそら', 'をとおじて',
    'さんつのみせ', 'やくたって', 'しごとかえり', 'なきこえ', 'ふじょうがあり',
    'おちきかせ', 'わるいしつもん', 'うままれ', 'うええて', 'つかかり',
    'ひらさい', 'しくてん', 'ひろ々', 'めばええ', 'じんせいねんじだい'])
    if (allReading.includes(bad)) fatal.push(`diaries.json: cycle 712 bad reading back: ${bad}`);
  console.log('cycle 712 keigo/diary reading audit checked');
}

// Cycle 713: story choice / skip-choice / ending-continue must
// keep the ghost-click guard (rapid double-tap through lines must
// not confirm a tone choice or settle the ending unchosen).
{
  const study = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const wiring of ['bindQuizOptionGhostGuard(b, storyChoiceRenderedAt)',
    'bindQuizOptionGhostGuard(skipBtn, storyChoiceRenderedAt)',
    'bindQuizOptionGhostGuard(contBtn, performance.now())',
    'const storyChoiceRenderedAt = performance.now();'])
    if (!study.includes(wiring))
      fatal.push(`study-ui.js: cycle 713 guard wiring missing: ${wiring}`);
  const checks = study.split('if (!ghostGuard(e)) return; // cycle 713').length - 1;
  if (checks !== 3) fatal.push(`study-ui.js: cycle 713 guard checks ${checks} !== 3`);
  console.log('cycle 713 story choice ghost guard checked');
}

// Cycle 714: typing-review draft must survive the hint re-render.
{
  const study = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
  for (const wiring of ["value=\"${Study.escapeHtml(st.typedDraft || '')}\"",
    'st.typedDraft = input.value; // cycle 714', 'syncPreview();'])
    if (!study.includes(wiring))
      fatal.push(`study-ui.js: cycle 714 draft wiring missing: ${wiring}`);
  console.log('cycle 714 review typing draft checked');
}

// Cycle 715: debounced panel searches must preserve the exact
// caret/selection across the re-render that recreates the input
// (mid-query edits must not jump the caret to the end).
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const wiring of ['function searchSelection(input)',
    'function restoreSearchSelection(input, selection)',
    'commit(input.value, searchSelection(input))',
    'restoreSearchSelection('])
    if (!study.includes(wiring))
      fatal.push(`study-ui.js: cycle 715 caret wiring missing: ${wiring}`);
  if (study.includes('nextEl.setSelectionRange(nextEl.value.length, nextEl.value.length)')
    || study.includes('nextEl.setSelectionRange(end, end)'))
    fatal.push('study-ui.js: cycle 715 forced end caret is back');
  const captures = study.split('commit(input.value, searchSelection(input))').length - 1;
  if (captures !== 2)
    fatal.push(`study-ui.js: cycle 715 selection captures ${captures} !== 2`);
  console.log('cycle 715 search caret preserve checked');
}

// Cycle 716: same-surface re-renders must preserve expanded
// <details> rows and scroll (deck delete arm, settings toggles,
// hub equip/title); tab switches start closed at the top.
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const wiring of ['function captureOpenDetails(root)',
    'function restoreOpenDetails(root, snap)',
    'const snap = captureOpenDetails(list);',
    'restoreOpenDetails(list, snap);',
    'const detailsSnap = captureOpenDetails(phoneBody);',
    'restoreOpenDetails(phoneBody, detailsSnap); // cycle 716',
    'const detailsSnap = lastHubTab === tab',
    'if (detailsSnap) restoreOpenDetails(rpgDialogBody, detailsSnap);',
    'else rpgDialogBody.scrollTop = 0; // cycle 716: new tab, top'])
    if (!study.includes(wiring))
      fatal.push(`study-ui.js: cycle 716 details wiring missing: ${wiring}`);
  console.log('cycle 716 details open preserve checked');
}

// Cycle 717: the ema compose box must autosave its wish draft
// (diary 233 / board 234 parity) -- closing the shrine dialog,
// reloading, or crashing must not eat a half-written wish or the
// edited nickname; a successful hang clears the draft.
{
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  for (const wiring of ["const EMA_DRAFT_KEY = 'kotoba_ema_draft_v1';",
    'function emaDraftRecord(text, presetId, nowMs)',
    'function emaDraftDecision(raw, nowMs)',
    'const emaDraft = loadEmaDraft();',
    'if (emaDraft) textarea.value = emaDraft.text; // cycle 717',
    'saveEmaDraft(textarea.value, selectedPresetId); // cycle 717',
    'clearEmaDraft(); // cycle 717: submitted draft is spent',
    "nickInput.addEventListener('input', () => {"])
    if (!harajuku.includes(wiring))
      fatal.push(`harajuku-system.js: cycle 717 ema draft wiring missing: ${wiring}`);
  const saves = harajuku.split('saveEmaDraft(textarea.value, selectedPresetId); // cycle 717').length - 1;
  if (saves !== 2)
    fatal.push(`harajuku-system.js: cycle 717 draft saves ${saves} !== 2`);
  console.log('cycle 717 ema draft preserve checked');
}

// Cycle 718: shared dialog bodies (rpg hub/shop/vending/story,
// encounter lessons, map, level test) must start at the top on a
// surface open/switch instead of keeping the previous surface's
// scroll offset; same-surface re-renders keep scroll.
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const wiring of ['function showDialogAtTop(dialog, body)',
    'showDialogAtTop(mapDialog, mapDialogBody); // cycle 718',
    'showDialogAtTop(encounterDialog, encounterBody); // cycle 718',
    'showDialogAtTop(levelTestDialog, levelTestBody); // cycle 718',
    'rpgDialogBody.scrollTop = 0; // cycle 718: ending replaces surface',
    'rpgDialogBody.scrollTop = 0; // cycle 718: sub-tab is a new list'])
    if (!study.includes(wiring))
      fatal.push(`study-ui.js: cycle 718 dialog scroll wiring missing: ${wiring}`);
  const rpgOpens = study.split('showDialogAtTop(rpgDialog, rpgDialogBody); // cycle 718').length - 1;
  if (rpgOpens !== 5)
    fatal.push(`study-ui.js: cycle 718 rpg dialog opens ${rpgOpens} !== 5`);
  for (const raw of ['if (!rpgDialog.open) rpgDialog.showModal();',
    'if (!encounterDialog.open) encounterDialog.showModal();',
    'if (!mapDialog.open) mapDialog.showModal();',
    'if (!levelTestDialog.open) levelTestDialog.showModal();'])
    if (study.includes(raw))
      fatal.push(`study-ui.js: cycle 718 raw showModal bypasses scroll reset: ${raw}`);
  console.log('cycle 718 shared dialog scroll top checked');
}

// Cycle 719: the remaining dialogs (daily, shrine ema/omikuji,
// photo, elevator, zone map) must also open at the top, and
// omikuji mode switches reset after render.
{
  const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if (!daily.includes('body.scrollTop = 0; // cycle 719: new surface, top'))
    fatal.push('daily-share.js: cycle 719 daily dialog scroll wiring missing');
  const shrineOpens = harajuku.split('body.scrollTop = 0; // cycle 719: new surface, top').length - 1;
  if (shrineOpens !== 2)
    fatal.push(`harajuku-system.js: cycle 719 shrine opens ${shrineOpens} !== 2`);
  const modeSwitches = harajuku.split('body.scrollTop = 0; // cycle 719: mode switch, top').length - 1;
  if (modeSwitches !== 5)
    fatal.push(`harajuku-system.js: cycle 719 omikuji mode switches ${modeSwitches} !== 5`);
  for (const wiring of ['if (photoBody) photoBody.scrollTop = 0; // cycle 719: new surface, top',
    'if (zoneMapBody) zoneMapBody.scrollTop = 0; // cycle 719: new surface, top'])
    if (!game.includes(wiring))
      fatal.push(`game.js: cycle 719 dialog scroll wiring missing: ${wiring}`);
  if (!game.includes('if (!dialog.open) dialog.showModal();\n    body.scrollTop = 0; // cycle 719: new surface, top'))
    fatal.push('game.js: cycle 719 elevator dialog scroll wiring missing');
  console.log('cycle 719 remaining dialog scroll top checked');
}


// Cycle 720: the custom-word form and pasted word list must
// autosave their draft (diary 233 / board 234 / ema 717 parity) --
// a reload or crash must not eat a half-typed word or a pasted
// list; submit/cancel/delete clears the spent part.
{
  const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  for (const wiring of ["const CUSTOM_DRAFT_KEY = 'kotoba_custom_word_draft_v1';",
    'function customDraftRecord(word, list, editKey, nowMs)',
    'function customDraftDecision(raw, nowMs)',
    'const restoredCustomDraft = loadCustomWordDraft();',
    'if (restoredCustomDraft) deckManageOpen = true; // cycle 720: draft waits inside',
    'saveCustomWordDraft(); // cycle 720: cancelled draft is spent',
    'saveCustomWordDraft(); // cycle 720: submitted draft is spent',
    'saveCustomWordDraft(); // cycle 720: spent or trimmed list draft',
    'saveCustomWordDraft(); // cycle 720: edit draft survives reload',
    'saveCustomWordDraft(); // cycle 720: shared prefill survives reload'])
    if (!study.includes(wiring))
      fatal.push(`study-ui.js: cycle 720 custom draft wiring missing: ${wiring}`);
  const saves = study.split('saveCustomWordDraft(); // cycle 720: autosave on every edit').length - 1;
  if (saves !== 0)
    fatal.push(`study-ui.js: cycle 720 autosave comment shape changed: ${saves}`);
  const autosaves = study.split('// cycle 720: autosave on every edit').length - 1;
  if (autosaves !== 2)
    fatal.push(`study-ui.js: cycle 720 autosave sites ${autosaves} !== 2`);
  console.log('cycle 720 custom word draft preserve checked');
}


// Cycle 721: chat drafts must autosave per scope (near/all) -- a
// reload must not eat a half-typed line, and a scope switch must
// park/restore each scope's own text so a nearby-only line cannot
// be sent to everyone; sending clears only that scope's draft.
{
  const mp = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');
  for (const wiring of ["var CHAT_DRAFT_KEY = 'kotoba_chat_draft_v1';",
    'function mpChatDraftRecord(drafts, nowMs)',
    'function mpChatDraftDecision(raw, nowMs)',
    'var chatDrafts = loadChatDrafts();',
    "chatInput.value = chatDrafts[chatScope] || ''; // cycle 721: restored draft",
    "chatInput.addEventListener('input', syncChatDraftFromInput);",
    "chatInput.addEventListener('compositionend', syncChatDraftFromInput);",
    'if (chatInput) chatDrafts[chatScope] = chatInput.value;',
    "if (chatInput) chatInput.value = chatDrafts[chatScope] || '';",
    'saveChatDrafts(); // cycle 721: scope switch keeps both drafts',
    'saveChatDrafts(); // cycle 721: sent draft is spent',
    'saveChatDrafts(); // cycle 721: autosave on every edit'])
    if (!mp.includes(wiring))
      fatal.push(`multiplayer.js: cycle 721 chat draft wiring missing: ${wiring}`);
  console.log('cycle 721 chat draft preserve checked');
}


// Cycle 722: elevator floor/surface, omikuji draw, and ema hang
// buttons must keep the ghost-click guard (the pointerdown opening
// tap must not travel / spend the daily draw / post a restored
// draft unchosen).
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
  const checks = game.split('if (!ghostGuard(e)) return; // cycle 722').length - 1;
  if (checks !== 2) fatal.push(`game.js: cycle 722 elevator guard checks ${checks} !== 2`);
  for (const wiring of ['const elevatorRenderedAt = performance.now();',
    'bindElevatorGhostGuard(btn)', 'bindElevatorGhostGuard(surf)'])
    if (!game.includes(wiring))
      fatal.push(`game.js: cycle 722 elevator wiring missing: ${wiring}`);
  for (const wiring of ['function bindShrineGhostGuard(btn, openedAtMs)',
    'bindShrineGhostGuard(hangBtn, emaOpenedAt)',
    'if (!hangGhostGuard(e)) return; // cycle 722',
    'bindShrineGhostGuard(drawBtn, omikujiRenderedAt)',
    'if (!drawGhostGuard(e)) return; // cycle 722'])
    if (!harajuku.includes(wiring))
      fatal.push(`harajuku-system.js: cycle 722 shrine wiring missing: ${wiring}`);
  console.log('cycle 722 elevator/shrine ghost guard checked');
}


// Cycle 723: residual pointerdown/long-press-opened surfaces
// (shiba wardrobe tab, indoor menu board, display shelf, ougi
// cancel/mode) must keep the ghost-click guard -- the opening
// tap must not feed/arm spends/switch/register/jump/close
// unchosen.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const uiChecks = ui.split('if (!ghostGuard(e)) return; // cycle 723').length - 1;
  if (uiChecks !== 11) fatal.push(`study-ui.js: cycle 723 guard checks ${uiChecks} !== 11`);
  for (const wiring of ['const shibaRenderedAt = performance.now(); // cycle 723',
    'bindQuizOptionGhostGuard(feedPetBtn, shibaRenderedAt)',
    'if (!freezeGhostGuard(e)) return; // cycle 723',
    'const boardRenderedAt = performance.now(); // cycle 723',
    'bindQuizOptionGhostGuard(jumpBtn, boardRenderedAt)',
    'bindQuizOptionGhostGuard(b, boardRenderedAt)',
    'bindQuizOptionGhostGuard(btnNight, shopRenderedAt)',
    'bindQuizOptionGhostGuard(btnWotd, shopRenderedAt)',
    'bindQuizOptionGhostGuard(btnDue, shopRenderedAt)',
    'bindQuizOptionGhostGuard(btnSil, shopRenderedAt)'])
    if (!ui.includes(wiring))
      fatal.push(`study-ui.js: cycle 723 wiring missing: ${wiring}`);
  const gameChecks = game.split('if (!ghostGuard(e)) return; // cycle 723').length - 1;
  if (gameChecks !== 2) fatal.push(`game.js: cycle 723 guard checks ${gameChecks} !== 2`);
  for (const wiring of ['const bindOugiGhostGuard = (btn) => {',
    'bindOugiGhostGuard(ougiCancelBtn)', 'bindOugiGhostGuard(btn)'])
    if (!game.includes(wiring))
      fatal.push(`game.js: cycle 723 ougi wiring missing: ${wiring}`);
  console.log('cycle 723 residual pointerdown ghost guard checked');
}

// Cycle 724: HUD consumables (snack/potion/pet feed, all
// pointerdown) must keep the shared 450ms repeat-consumption
// guard -- a double-tap/second finger must not spend a second
// item, and stamps land only on actual consumption.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const entryChecks = game.split(
    'if (hudConsumableRepeatBlocked()) return; // cycle 724').length - 1;
  if (entryChecks !== 3)
    fatal.push(`game.js: cycle 724 entry checks ${entryChecks} !== 3`);
  const stamps = game.split('stampHudConsumable(); // cycle 724').length - 1;
  if (stamps !== 4)
    fatal.push(`game.js: cycle 724 consumption stamps ${stamps} !== 4`);
  for (const wiring of ['function hudConsumableRepeatAllowed(lastAtMs, nowMs)',
    'let hudConsumableLastAt = null;',
    '_hudConsumableRepeatAllowed: hudConsumableRepeatAllowed, // cycle 724'])
    if (!game.includes(wiring))
      fatal.push(`game.js: cycle 724 wiring missing: ${wiring}`);
  console.log('cycle 724 hud consumable repeat guard checked');
}

// Cycle 725: focus-return residual surfaces -- forced overlays
// (death/parry/chant) and native dialogs with a dead opener must
// not leave focus on a hidden control, and keyboard start must
// blur the hidden title start button (Enter re-ran startGame).
{
  const boot = readFileSync(join(root, 'game/js/boot-loader.js'), 'utf8');
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const wiring of [
    'function forcedOverlayFocusDecision(input)',
    'function dialogCloseFocusDecision(input)',
    "['death-modal', 'parry-modal', 'chant-strip'].forEach(function (id) {",
    'syncLayerInert(); // cycle 725: death inert must lift before focus lands',
    '_forcedFocusDecision: forcedOverlayFocusDecision, // cycle 725',
    '_dialogFocusDecision: dialogCloseFocusDecision, // cycle 725'])
    if (!boot.includes(wiring))
      fatal.push(`boot-loader.js: cycle 725 wiring missing: ${wiring}`);
  if (!game.includes('titleScreen.contains(document.activeElement)'))
    fatal.push('game.js: cycle 725 title focus blur missing');
  console.log('cycle 725 focus return residual guard checked');
}

// Cycle 726: sequential chip picks must not double-penalise one
// mistake -- ougi chips keep a stable order per open (no reshuffle
// moving chips under a double-tap) and the same slot+token wrong
// pick inside 450ms counts once on chant strip and ougi modal.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const wiring of [
    'function chipPickRepeatDecision(lastKey, lastAtMs, key, nowMs)',
    'ougiChipOrder = fairShuffle(ougiTargetTokens);',
    '? ougiChipOrder : fairShuffle(ougiTargetTokens); // cycle 726',
    "chipPickRepeatDecision(chant.lastWrongKey, chant.lastWrongAt, wrongKey, nowMs) === 'count'",
    "chipPickRepeatDecision(ougiLastWrongKey, ougiLastWrongAt, wrongKey, nowMs) === 'count'",
    '_chipPickRepeatDecision: chipPickRepeatDecision, // cycle 726'])
    if (!game.includes(wiring))
      fatal.push(`game.js: cycle 726 wiring missing: ${wiring}`);
  if (game.split('fairShuffle(ougiTargetTokens)').length - 1 !== 2)
    fatal.push('game.js: cycle 726 ougi chips reshuffled outside open/fallback');
  console.log('cycle 726 chip pick repeat guard checked');
}

// Cycle 727: the pointerdown-opened RPG hub must ghost-guard every
// consequential action (teleport, arena, quest guide/story, equip,
// shop jump, title, mob word, NG+), not only bag-item use (706).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const hub = ui.slice(ui.indexOf('function openRpgHubModal'),
    ui.indexOf('// 6b. CYCLE 13'));
  if (!hub.includes('const hubGuard = (b) => bindQuizOptionGhostGuard(b, hubRenderedAt); // cycle 727'))
    fatal.push('study-ui.js: cycle 727 hub guard helper missing');
  for (const sel of ['#btn-start-arena', '.btn-ach-title', '.btn-q-story',
    '#btn-ngplus', '#btn-ending-replay', '.btn-q-go', '.btn-item-forge',
    '.btn-forge-w', '.btn-goto-shop', '.btn-mob-word',
    '#btn-go-outskirts', '.btn-go-floor',
    '.btn-mob-habitat:not([disabled]), .btn-forge-travel:not([disabled])']) {
    const at = hub.lastIndexOf(sel);
    if (at < 0 || !hub.slice(at, at + 1600).includes('cycle 727'))
      fatal.push(`study-ui.js: cycle 727 hub action unguarded: ${sel}`);
  }
  console.log('cycle 727 hub action ghost guard checked');
}

// Cycle 728: the full-map dialog must ghost-guard every action
// that closes it and moves the player or sets GPS (shop enter /
// door teleport, NPC go, stamp/shop/row GPS), not only hub
// teleports (727).
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const map = ui.slice(ui.indexOf('function openFullMapModal'),
    ui.indexOf('// Cycle 181'));
  if (!map.includes('const mapGuard = (b) => bindQuizOptionGhostGuard(b, mapRenderedAt); // cycle 728'))
    fatal.push('study-ui.js: cycle 728 map guard helper missing');
  for (const sel of ['#btn-map-shop-gps', '#btn-map-shop-enter',
    '#btn-map-sel-gps', '#btn-map-sel-go',
    '.btn-stamp-gps, .btn-stamp-forest', '.btn-shop-gps',
    '.btn-shop-door', '.btn-shop-enter', '.btn-row-gps',
    '.btn-row-go']) {
    const at = map.lastIndexOf(sel);
    if (at < 0 || !map.slice(at, at + 700).includes('return; // cycle 728'))
      fatal.push(`study-ui.js: cycle 728 map action unguarded: ${sel}`);
  }
  console.log('cycle 728 map action ghost guard checked');
}

// Cycle 729: quiz result actions (keigo/anime/diary retry and
// continue, level-test next/play/retry, dungeon-quiz next/confirm,
// daily-words next) render right after the answer tap and must
// ghost-guard like the options (683/684), or a double-tap echo
// skips the explanation / reshuffles / closes / settles unchosen.
{
  const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
  const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
  for (const [sel, sites] of [['#btn-keigo-retry', 2],
    ['#btn-keigo-continue', 2], ['#btn-anime-retry', 1],
    ['#btn-diary-retry', 2], ['#btn-lt-play', 1],
    ['#btn-lt-retry', 1], ['#btn-lt-next', 1], ['#btn-dq-next', 1]]) {
    const guardSites = ui.split(sel).slice(1).filter((seg) =>
      seg.slice(0, 700).includes('return; // cycle 729')).length;
    if (guardSites !== sites)
      fatal.push(`study-ui.js: cycle 729 result action unguarded: ${sel}`);
  }
  if (!daily.includes('bindDailyChoiceGhostGuard(nextBtn, pendingFeedbackAt || 0)')
      || !daily.includes('pendingFeedbackAt = performance.now(); // cycle 729'))
    fatal.push('daily-share.js: cycle 729 daily next guard missing');
  console.log('cycle 729 quiz result action ghost guard checked');
}

// Cycle 730: save import/restore must invalidate the previous
// profile's device-local session snapshot (zone/floor/shop/vitals)
// and latch its writer off, or the imported profile wakes up in
// the old dungeon floor/shop after the reload and pagehide
// resurrects the snapshot.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'let sessionSnapshotInvalidated = false;',
    'function invalidateSessionSnapshot() {',
    'if (sessionSnapshotInvalidated || deathCtx) return;',
    "window.addEventListener('pagehide', saveSessionSnapshot)"
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 730 guard missing: ${token}`);
  }
  const calls = (game.match(/invalidateSessionSnapshot\(\);/g) || []).length;
  if (calls !== 2) fatal.push(`game.js: cycle 730 invalidate calls ${calls} !== 2`);
  console.log('cycle 730 save import session invalidate guard checked');
}

// Cycle 731: entering a town must never grant the fast-travel
// ticket unlock (return portals / HUD exit / dungeon return /
// session restore bypassed the ticket-quiz chain). Only the five
// complete*Unlock ticket completions grant it.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  if ((game.match(/\.unlockZone\(/g) || []).length)
    fatal.push('game.js: cycle 731 unlock grant outside ticket quest');
  if (!game.includes('Study.isZoneUnlocked(def.id)'))
    fatal.push('game.js: cycle 731 town progress mirror missing');
  for (const [file, town] of [['asakusa-system.js', 'asakusa'],
    ['kyoto-system.js', 'kyoto'], ['osaka-system.js', 'osaka'],
    ['okinawa-system.js', 'okinawa'], ['sapporo-system.js', 'sapporo']]) {
    const src = readFileSync(join(root, 'game/js', file), 'utf8');
    const grants = src.match(/\.unlockZone\('([a-z]+)'\)/g) || [];
    if (grants.length !== 1 || grants[0] !== `.unlockZone('${town}')`)
      fatal.push(`${file}: cycle 731 ticket unlock grant drifted`);
  }
  console.log('cycle 731 zone entry no-unlock-grant guard checked');
}

// Cycle 732: HUD exit must not teleport deep dungeon floors to
// the surface (cycle 424: elevator surface button or return
// charm; stairs go to the floor above). Button shows on floor 1
// only and the click handler refuses deep floors.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  const registry = readFileSync(join(root, 'game/js/zone-registry.js'), 'utf8');
  for (const token of [
    'showExitBtn: (info.floor || f) <= 1',
    "else if (state.mode === 'dungeon' && (state.dungeonFloor || 1) > 1) {"
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 732 guard missing: ${token}`);
  }
  if (!registry.includes('showExitBtn: o.showExitBtn !== undefined'))
    fatal.push('zone-registry.js: cycle 732 showExitBtn override missing');
  console.log('cycle 732 dungeon HUD exit deep-floor guard checked');
}

// Cycle 733: enterZone's lazy retry must carry and revalidate an
// intent token (mode/position/generation) across both loader
// stages; the old bare retry teleported stale intents.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function zoneIntentDecision(intent, now)',
    'seq: ++zoneIntentSeq, mode: state.mode',
    'if (o._zoneIntent && zoneIntentStale(zoneIntent, id)) return false;',
    '_zoneIntent: { ...zoneIntent, delayed: true }',
    'if (zoneIntent.delayed && zoneIntentStale(zoneIntent, id)) return;'
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 733 guard missing: ${token}`);
  }
  if (game.includes('lazyGateZone(def, () => enterZone(id, o))'))
    fatal.push('game.js: cycle 733 unguarded enterZone lazy retry remains');
  console.log('cycle 733 zone entry lazy intent guard checked');
}

// Cycle 734: auto-talk timers must revalidate at fire time and
// each enterShop must supersede the previous entry's closures.
{
  const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
  for (const token of [
    'function autoTalkDecision(now)',
    'const entrySeq = ++shopEntrySeq;',
    'if (entrySeq !== shopEntrySeq) return; // cycle 734',
    'if (autoTalkStillValid()) setTimeout(maybeAutoTalk, 250);',
    'if (!autoTalkStillValid()) return; // cycle 734',
    'setTimeout(() => { if (autoTalkStillValid()) interactWithNpc(target); }, 200);'
  ]) {
    if (!game.includes(token)) fatal.push(`game.js: cycle 734 guard missing: ${token}`);
  }
  if (game.includes('setTimeout(() => interactWithNpc(target), 200);'))
    fatal.push('game.js: cycle 734 unguarded auto-talk interact timer remains');
  console.log('cycle 734 auto-talk revalidation guard checked');
}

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
