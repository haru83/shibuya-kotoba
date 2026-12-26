#!/usr/bin/env node
// Cycle 635: social action in-flight guard. Like/help/submit and
// the ema delete already disabled their button while the request
// was in flight, but board post delete / answer accept / answer
// delete and diary delete / comment delete did not: a double-tap
// fired two requests (double toasts, double social-moment VFX on
// accept, answer/comment count decremented twice), and a rejected
// promise was unhandled with no error toast.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');

// Each guarded handler: early-return when disabled, disable before
// the request, re-enable on failure and on catch.
for (const [name, src, btn, call] of [
  ['board post delete', board, 'delBtn', 'client.deletePost('],
  ['board answer accept', board, 'acceptBtn', 'client.acceptAnswer('],
  ['board answer delete', board, 'del', 'client.deleteAnswer('],
  ['diary delete', feed, 'delBtn', 'client.deleteDiary(diary.id'],
  ['diary comment delete', feed, 'del', 'client.deleteComment(']
]) {
  const at = src.indexOf(call);
  assert.ok(at > 0, name + ' call exists');
  const before = src.slice(Math.max(0, at - 700), at);
  assert.ok(before.includes(`if (${btn}.disabled) return;`),
    name + ' early-returns while in flight');
  assert.ok(before.includes(`${btn}.disabled = true;`),
    name + ' disables before the request');
  const after = src.slice(at, at + 1600);
  assert.ok(after.includes(`${btn}.disabled = false;`),
    name + ' re-enables on failure');
  assert.ok(after.includes('}).catch(function () {'),
    name + ' handles rejection');
}

console.log('test-social-action-inflight-guard: PASS');
