#!/usr/bin/env node
// Cycle 687: single-tap irreversible deletes (writing history,
// board post/answer, diary/comment, ema) fired on one tap next to
// benign buttons with no undo. First tap arms (정말 삭제), second
// tap after the 600ms dwell confirms, arm expires after 6s.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const board = read('game/js/board.js');
const diary = read('game/js/diary-feed.js');
const harajuku = read('game/js/harajuku-system.js');
const study = read('game/js/study-ui.js');

// Behaviour: extract the board helper and drive it with a fake btn.
const helper = board.split('function deleteConfirmArmed(btn, armedLabel) {')[1]
  .split('\n  }\n')[0];
let now = 1000;
const timers = [];
const deleteConfirmArmed = new Function('performance', 'setTimeout',
  'return function deleteConfirmArmed(btn, armedLabel) {' + helper + '\n  };')(
  { now: () => now }, (fn, ms) => { timers.push({ fn, ms }); });
const btn = { dataset: {}, textContent: '내 글 삭제' };
assert.equal(deleteConfirmArmed(btn, '정말 삭제'), false, 'first tap arms only');
assert.equal(btn.textContent, '정말 삭제', 'armed label');
now = 1300;
assert.equal(deleteConfirmArmed(btn, '정말 삭제'), false, 'double-tap swallowed');
now = 1600;
assert.equal(deleteConfirmArmed(btn, '정말 삭제'), true, 'dwell met confirms');
assert.equal(btn.dataset.deleteArmedAt, undefined, 'arm cleared');
// Expiry: arm again, wait past 6s, tap re-arms instead of confirming.
now = 5000;
assert.equal(deleteConfirmArmed(btn, '정말 삭제'), false, 're-arm');
now = 5000 + 6001;
assert.equal(deleteConfirmArmed(btn, '정말 삭제'), false, 'stale arm re-arms');
timers.slice(0, -1).forEach((t) => t.fn());
assert.equal(btn.textContent, '정말 삭제', 'stale timer does not clobber new arm');

// Wirings: every irreversible delete surface is gated.
for (const [name, src, tokens] of [
  ['board', board, ["deleteConfirmArmed(delBtn, '정말 삭제')", "deleteConfirmArmed(del, '정말 삭제')"]],
  ['diary', diary, ["deleteConfirmArmed(delBtn, '정말 삭제')", "deleteConfirmArmed(del, '정말 삭제')"]],
  ['harajuku', harajuku, ["deleteConfirmArmed(delBtn, tKo('정말 삭제'))"]],
  ['study', study, ['writingDeleteArm', 'confirmTapAllowed(writingDeleteArm.at, performance.now())']],
]) for (const token of tokens)
  assert.ok(src.includes(token), name + ' wiring: ' + token);
console.log('test-single-tap-delete-confirm: PASS');
