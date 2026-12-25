// Cycle 353 (G10): streak study day rolls over at 04:00 KST, aligned
// with the cycle-352 due-day boundary. 00:00-03:59 belongs to the
// previous study day, so a 23:30 -> 00:30 session is one streak day.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
const core = src.match(/\/\*DUE-DAY-CORE-START\*\/([\s\S]*?)\/\*DUE-DAY-CORE-END\*\//)[1];
const cardNextReviewMs = (c) => c && c.nextReviewAt ? new Date(c.nextReviewAt).getTime() : NaN;
const cardStateOf = (c) => c && c.state ? c.state : 'review';
const { studyDayStartMs } = new Function('cardNextReviewMs', 'cardStateOf',
  core + '\nreturn { studyDayStartMs };')(cardNextReviewMs, cardStateOf);

let n = 0; const ok = (c, msg) => { n++; if (!c) { console.error('FAIL', msg); process.exit(1); } };
const kst = (d, h, m = 0) => Date.UTC(2026, 11, d, h - 9, m);

// Evening and after-midnight belong to the same study day.
ok(studyDayStartMs(kst(28, 23, 30)) === kst(28, 4), '23:30 study day starts same date 04:00');
ok(studyDayStartMs(kst(29, 0, 30)) === kst(28, 4), '00:30 still previous study day');
ok(studyDayStartMs(kst(29, 3, 59)) === kst(28, 4), '03:59 still previous study day');
ok(studyDayStartMs(kst(29, 4, 0)) === kst(29, 4), '04:00 starts the new study day');
ok(studyDayStartMs(kst(29, 9, 0)) === kst(29, 4), 'morning study day same date');
ok(Number.isNaN(studyDayStartMs(NaN)), 'NaN stays NaN');
// Wiring: streak writer + both readers share studyDayStr.
ok(src.includes('const todayStr = studyDayStr(new Date());'), 'evaluateStreakOnActivity uses study day');
ok((src.match(/const today = studyDayStr\(now \|\| new Date\(\)\);\n    const last = profile\.lastStudyDate/g) || []).length === 2,
  'return summary + streak guide use study day');
ok(src.includes('학습일은 새벽 4시에 바뀝니다'), 'guide explains rollover');
console.log(`test-streak-day PASS (${n} assertions)`);
