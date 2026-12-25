// Cycle 352 (G10): review cards are due from 04:00 KST on their due
// day, not at the time of day they were last graded. Learning steps
// keep exact minute times.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../game/js/study-engine.js', import.meta.url), 'utf8');
const core = src.match(/\/\*DUE-DAY-CORE-START\*\/([\s\S]*?)\/\*DUE-DAY-CORE-END\*\//)[1];
// Stub the two engine helpers the core depends on.
const cardNextReviewMs = (c) => c && c.nextReviewAt ? new Date(c.nextReviewAt).getTime() : NaN;
const cardStateOf = (c) => c && c.state ? c.state : (c && c.reps > 0 ? 'review' : 'new');
const { dueDayStartMs, cardDueMs } = new Function('cardNextReviewMs', 'cardStateOf',
  core + '\nreturn { dueDayStartMs, cardDueMs };')(cardNextReviewMs, cardStateOf);

let n = 0; const ok = (c, msg) => { n++; if (!c) { console.error('FAIL', msg); process.exit(1); } };
// KST wall-clock helper: build a UTC ms for a KST date/time.
const kst = (d, h, m = 0) => Date.UTC(2026, 11, d, h - 9, m);

// Graded Mon 23:00 KST, 1-day interval -> stored Tue 23:00, due Tue 04:00.
const tueLate = { state: 'review', reps: 3, nextReviewAt: new Date(kst(29, 23)).toISOString() };
ok(cardDueMs(tueLate) === kst(29, 4), 'evening-graded card due next morning 04:00');
ok(cardDueMs(tueLate) <= kst(29, 9), 'available for Tuesday morning session');
// Already-scheduled card due today 23:00 is available this morning.
const todayLate = { state: 'review', reps: 1, nextReviewAt: new Date(kst(28, 23)).toISOString() };
ok(cardDueMs(todayLate) === kst(28, 4), 'existing save pulled to today 04:00, no migration');
// Early-morning due time is never pushed later.
const early = { state: 'review', reps: 1, nextReviewAt: new Date(kst(29, 2)).toISOString() };
ok(cardDueMs(early) === kst(29, 2), '02:00 due stays 02:00');
// Learning/relearning steps keep exact minute times.
for (const state of ['learning', 'relearning', 'new']) {
  const step = { state, reps: 1, nextReviewAt: new Date(kst(29, 23, 10)).toISOString() };
  ok(cardDueMs(step) === kst(29, 23, 10), `${state} step exact time kept`);
}
// Legacy card without state but with reps counts as review.
const legacy = { reps: 2, nextReviewAt: new Date(kst(29, 21)).toISOString() };
ok(cardDueMs(legacy) === kst(29, 4), 'legacy reps card uses day start');
// dueDayStartMs: same KST date at 04:00, invalid input NaN.
ok(dueDayStartMs(kst(30, 15, 30)) === kst(30, 4), 'day start same date');
ok(Number.isNaN(dueDayStartMs(NaN)), 'NaN stays NaN');
ok(Number.isNaN(cardDueMs({ state: 'review' })), 'missing date NaN');
// Graduate path lands on day start; due paths share cardDueMs.
ok(src.includes('dueDayStartMs(tNow.getTime() + intervalDays * 86400000)'), 'graduate uses day start');
for (const token of ['cardDueMs(item) <= nowMs', 'cardDueMs(item) <= Date.now()',
  'const ms = item.nextReviewAt ? cardDueMs(item) : 0']) {
  ok(src.includes(token), `due path uses cardDueMs: ${token}`);
}
console.log(`test-due-day PASS (${n} assertions)`);
