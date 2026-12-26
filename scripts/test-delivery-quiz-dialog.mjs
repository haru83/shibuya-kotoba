#!/usr/bin/env node
// Cycle 595: entering a delivery destination via the map "go to NPC"
// auto-talk soft-locked the game -- auto-talk opened the encounter
// dialog at +200ms, the delivery quiz overwrote it at +420ms and
// dropped the dialogue close callback (mode/HUD restore), leaving
// mode='dialogue' with HUD hidden until reload. Closing the quiz
// after answering but before the confirm tap also dropped the
// result while SRS was already recorded. The quiz now owns the
// dialog until it settles exactly once on close (known result) or
// reports abort via onClose; lesson openers defer while a quiz is
// active; enterShop defers auto-talk until the quiz settles and
// revalidates place/quest when its timer fires.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const game = read('game/js/game.js');
const ui = read('game/js/study-ui.js');

// --- study-ui: quiz ownership + settle-once ---
assert.ok(ui.includes('let encounterQuizActive = false;'), 'ownership flag');
// Cycle 629: the quiz-only defer became lessonOpenGate (any
// occupant, capped); all three openers route through it.
assert.equal(
  ui.split('if (lessonOpenGate(').length - 1, 3,
  'keigo/anime/diary openers defer while the dialog is occupied');
assert.ok(ui.includes('encounterQuizActive = true;'), 'quiz claims ownership');
assert.ok(ui.includes('encounterQuizActive = false;'), 'close releases ownership');
assert.ok(ui.includes('let quizSettled = false;'), 'settle-once guard');
assert.ok(ui.includes('quizPendingSuccess !== null'), 'close settles known result');
assert.ok(ui.includes('opts.onClose();'), 'close before answering reports abort');
assert.ok(
  ui.includes('quizPendingSuccess = (passedCount + (ok ? 1 : 0)) >= Math.ceil(questions.length * 0.66);'),
  'result known at final answer, before confirm tap');
// Confirm tap only closes; settlement is the single close path.
assert.ok(!ui.includes('if (success && opts && opts.onSuccess) opts.onSuccess(passedCount, questions.length);'),
  'no second settle path on confirm tap');

// --- game: sequencing + revalidation ---
assert.ok(game.includes('deferAutoTalk = true;'), 'auto-talk deferred for delivery quiz');
assert.ok(game.includes('if (!deferAutoTalk) maybeAutoTalk();'), 'auto-talk runs immediately only without delivery');
assert.ok(game.includes('const still = window.KotobaRpg.getPendingDeliveryForShop(shop.id);'),
  'timer revalidates pending delivery');
assert.ok(game.includes("state.mode !== 'interior' || !state.activeShop || state.activeShop.id !== shop.id"),
  'timer revalidates place');
assert.ok(game.includes("const dlg = document.getElementById('encounter-dialog');"),
  'timer waits out a dialog the player opened meanwhile');
assert.ok(game.includes('if (window.KotobaRpg.markDelivered(pendingDel.id))'),
  'success toast only when delivery actually marked');
for (const cb of ['onSuccess:', 'onFail:', 'onClose:']) {
  const seg = game.slice(game.indexOf(cb, game.indexOf('openDeliveryQuiz')));
  assert.ok(seg.slice(0, 600).includes('startAutoTalk();'), `${cb} resumes deferred auto-talk`);
}
// Quiz timer is scheduled before auto-talk would have fired, and
// auto-talk itself is gated behind the deferral flag.
assert.ok(game.indexOf('setTimeout(() => openDeliveryQuiz(0), 420);')
  < game.indexOf('const maybeAutoTalk = () => {'), 'quiz scheduled ahead of auto-talk definition');

console.log('test-delivery-quiz-dialog: OK');
