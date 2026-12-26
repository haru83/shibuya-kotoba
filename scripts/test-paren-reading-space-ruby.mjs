// Cycle 624: village lesson rules author parenthetical readings
// with a space (片道 (かたみち) vs 往復 (おうふく), 84 spots). The
// cycle-489 converters only matched the no-space form, so the rule
// rendered index ruby on the word AND the bracketed reading after
// it — the doubled reading the user asked to remove. All three
// render paths (engine annotate, toast, quest prompt) now accept
// the optional space.
import assert from 'node:assert';
import fs from 'node:fs';

const engine = fs.readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
const game = fs.readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
const ui = fs.readFileSync(new URL('../game/js/study-ui.js', import.meta.url), 'utf8');
let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); };

// Engine annotate regex, extracted from source.
const m = engine.match(/const PAREN_READING_RE = (\/.*\/);/);
ok(m, 'engine regex found');
const re = eval(m[1]);
const cases = [
  ['片道 (かたみち) vs 往復 (おうふく)', '片道', 'かたみち'],
  ['何番線 (なんばんせん) · 乗り換え (のりかえ)', '何番線', 'なんばんせん'],
  ['突き当たり (つきあたり)', '突き当たり', 'つきあたり'],
  ['お品書き (おしながき)', 'お品書き', 'おしながき'],
  ['美ら (ちゅら)', '美ら', 'ちゅら'],
  ['自動販売機(じどうはんばいき)도', '自動販売機', 'じどうはんばいき'],
  ['往復(おうふく)은', '往復', 'おうふく'],
];
for (const [input, word, reading] of cases) {
  const hit = re.exec(input);
  ok(hit, `matches ${input}`);
  assert.equal(hit[1], word, `${input} word`); n++;
  assert.equal(hit[2], reading, `${input} reading`); n++;
}
// Korean glosses and pattern glosses stay untouched.
ok(!re.exec('神社 (신사)'), 'korean gloss untouched');
ok(!re.exec('焼きたて (〜たて)'), 'pattern gloss untouched');
ok(!re.exec('お寺 (사찰) vs 神社 (신사)'), 'korean gloss pair untouched');

// Toast + quest-prompt paths carry the same optional space.
ok(game.includes(String.raw`]*?)\s*[(（]([ぁ-んァ-ヶー]+)[)）]/g`), 'toast regex space form');
ok(ui.includes(String.raw`]+)\s*\(([ぁ-んァ-ヶー]+)\)/g`), 'prompt regex space form');

// Behaviour: toast-style replace converts both forms, leaves Korean.
const toastRe = /([おご]?[一-龯㐀-䶿々ヶ][一-龯㐀-䶿々ヶぁ-んァ-ヶー]*?)\s*[(（]([ぁ-んァ-ヶー]+)[)）]/g;
const out = '片道 (かたみち) vs 往復(おうふく) · 神社 (신사)'
  .replace(toastRe, '<ruby>$1<rt>$2</rt></ruby>');
assert.equal(out,
  '<ruby>片道<rt>かたみち</rt></ruby> vs <ruby>往復<rt>おうふく</rt></ruby> · 神社 (신사)');
n++;

console.log(`test-paren-reading-space-ruby: PASS (${n} assertions)`);
