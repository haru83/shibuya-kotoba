#!/usr/bin/env node
// Cycle 629: lesson modal deferral cap + overwrite guard. The three
// lesson openers (keigo/anime/diary) deferred only while a dungeon
// quiz owned the encounter dialog, with no attempt cap: a lesson
// opening over another lesson overwrote its body and close callback
// (mode/HUD restore dropped, soft-lock), and a quiz left open queued
// the lesson forever so it could pop up stale after death or a zone
// change. lessonOpenGate now defers on any occupant, caps at
// 40 x 600ms like the dungeon quiz (cycle 604), revalidates the
// caller context on retry, and settles exactly once.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// --- behavior: lessonOpenGate ---
const start = ui.indexOf('function lessonOpenGate(reopen, onClose, opts)');
assert.ok(start > 0, 'gate exists');
const end = ui.indexOf('\n  // 1. MULTI-TURN KEIGO', start);
assert.ok(end > start, 'gate bounded');
const gateSrc = ui.slice(start, end);

function makeWorld() {
  const encounterDialog = { open: false };
  const timers = [];
  const toasts = [];
  const state = { dead: false, mode: 'dialogue' };
  const window = { KotobaGame: { getState: () => state } };
  const setTimeoutStub = (fn, ms) => { timers.push({ fn, ms }); };
  const toast = (m) => toasts.push(m);
  const lessonOpenGate = new Function('encounterDialog', 'setTimeout', 'toast', 'window',
    gateSrc + '\nreturn lessonOpenGate;')(encounterDialog, setTimeoutStub, toast, window);
  return { encounterDialog, timers, toasts, state, lessonOpenGate };
}

{ // dialog free: proceed, no timer
  const w = makeWorld();
  assert.equal(w.lessonOpenGate(() => {}, null, {}), false, 'proceeds when free');
  assert.equal(w.timers.length, 0, 'no defer timer when free');
}
{ // occupied by anything (lesson, not just quiz): defer, attempt+1
  const w = makeWorld();
  w.encounterDialog.open = true;
  let reopened = null;
  assert.equal(w.lessonOpenGate((o) => { reopened = o; }, null, { questTown: 'shibuya' }),
    true, 'defers while occupied');
  assert.equal(w.timers.length, 1, 'one defer timer');
  assert.equal(w.timers[0].ms, 600, '600ms defer');
  w.timers[0].fn();
  assert.equal(reopened._deferAttempt, 1, 'attempt increments');
  assert.equal(reopened.questTown, 'shibuya', 'opts preserved across defer');
}
{ // cap: attempt 40 aborts, settles onDeferAbort once, toast shown
  const w = makeWorld();
  w.encounterDialog.open = true;
  let aborts = 0; let closes = 0;
  const opts = { _deferAttempt: 40, onDeferAbort: () => { aborts += 1; } };
  assert.equal(w.lessonOpenGate(() => {}, () => { closes += 1; }, opts), true, 'cap blocks open');
  assert.equal(aborts, 1, 'onDeferAbort settled once');
  assert.equal(closes, 0, 'onClose not also called');
  assert.equal(w.timers.length, 0, 'no further defer at cap');
  assert.equal(w.toasts.length, 1, 'abort toast shown');
}
{ // cap without onDeferAbort falls back to onClose (ticket lessons)
  const w = makeWorld();
  w.encounterDialog.open = true;
  let closes = 0;
  w.lessonOpenGate(() => {}, () => { closes += 1; }, { _deferAttempt: 40 });
  assert.equal(closes, 1, 'onClose settled at cap');
}
{ // attempt 39 still defers (cap is 40 defers, mirroring cycle 604)
  const w = makeWorld();
  w.encounterDialog.open = true;
  assert.equal(w.lessonOpenGate(() => {}, null, { _deferAttempt: 39 }), true, 'attempt 39 defers');
  assert.equal(w.timers.length, 1, 'timer at attempt 39');
}
{ // stale context on retry: dropped silently, no settle, no open
  const w = makeWorld();
  let settled = 0;
  const opts = { _deferAttempt: 3, isStillValid: () => false,
    onDeferAbort: () => { settled += 1; } };
  assert.equal(w.lessonOpenGate(() => {}, () => { settled += 1; }, opts), true, 'stale retry blocked');
  assert.equal(settled, 0, 'stale drop does not yank mode back');
  assert.equal(w.timers.length, 0, 'stale drop queues nothing');
  assert.equal(w.toasts.length, 0, 'stale drop is silent');
}
{ // died during deferral: dropped even if dialog now free
  const w = makeWorld();
  w.state.dead = true;
  assert.equal(w.lessonOpenGate(() => {}, null, { _deferAttempt: 1 }), true,
    'dead retry blocked');
}
{ // isStillValid throwing counts as stale
  const w = makeWorld();
  const opts = { _deferAttempt: 1, isStillValid: () => { throw new Error('gone'); } };
  assert.equal(w.lessonOpenGate(() => {}, null, opts), true, 'throwing validity blocked');
}
{ // first attempt is not revalidated (caller just validated)
  const w = makeWorld();
  w.state.dead = true;
  assert.equal(w.lessonOpenGate(() => {}, null, { isStillValid: () => false }), false,
    'first attempt proceeds when dialog free');
}

// --- wiring ---
assert.ok(!ui.includes('encounterQuizActive && encounterDialog.open'),
  'no quiz-only unbounded defer remains');
for (const opener of ['openKeigoModal(lesson, onClose, o)',
  'openAnimeModal(quote, onClose, o)', 'openDiaryModal(diary, o)']) {
  assert.ok(ui.includes(opener), 'gate wired: ' + opener);
}
assert.equal(ui.split('if (onClose) onClose(); return;').length - 1, 2,
  'null lesson/quote settles onClose instead of dropping it');
assert.ok(ui.includes('_lessonOpenGate: lessonOpenGate'), 'QA surface exposed');
assert.equal(game.split("isStillValid: () => state.mode === 'dialogue', // cycle 629").length - 1, 5,
  'all 5 ticket lessons revalidate');
assert.ok(game.includes('onDeferAbort: () => restore(true)'), 'venue abort is heal-free');
assert.ok(game.includes('onDeferAbort: () => onDone(true)'), 'NPC abort skips talk heal');
assert.ok(game.includes('if (!aborted && Study && Study.addNpcAffinity)'),
  'NPC heal gated on not aborted');
assert.ok(en.includes('"다른 창이 열려 있어 열지 못했어요. 다시 눌러 주세요."'),
  'en entry for abort toast');

console.log('test-lesson-defer-cap: OK');
