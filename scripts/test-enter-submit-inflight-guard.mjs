#!/usr/bin/env node
// Cycle 637: Enter-key submit in-flight guard. Board answers and
// diary comments submit from both the send button and the input's
// Enter keydown, but submit() never checked send.disabled -- the
// disabled button only blocks clicks, so a double Enter (or Enter
// right after tapping send) posted the same answer/comment twice
// while the first request was in flight, double-counting too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');

for (const [name, src, call] of [
  ['board answer', board, 'client.answer(post.id, submittedText)'],
  ['diary comment', feed, 'client.comment(diary.id, text)']
]) {
  const at = src.indexOf(call);
  assert.ok(at > 0, name + ' call exists');
  const before = src.slice(Math.max(0, at - 700), at);
  // submit() early-returns while a send is in flight, before the
  // empty check and before disabling/sending again.
  const guard = before.indexOf('if (send.disabled) return;');
  assert.ok(guard !== -1, name + ' submit guards on send.disabled');
  assert.ok(guard < before.indexOf('send.disabled = true;'),
    name + ' guard precedes the in-flight disable');
  // Both entry points still route through submit().
  assert.ok(src.includes("send.addEventListener('click', submit);"),
    name + ' click routes through submit');
  assert.ok(src.includes("KotobaImeEnterDecision(e) === 'submit') { e.preventDefault(); submit(); }"),
    name + ' Enter routes through submit');
}

// Board compose parity: programmatic re-click while in flight.
{
  const at = board.indexOf('client.createPost({');
  assert.ok(at > 0, 'board compose call exists');
  const before = board.slice(Math.max(0, at - 500), at);
  assert.ok(before.includes('if (submit.disabled) return;'),
    'board compose guards on submit.disabled');
}

console.log('test-enter-submit-inflight-guard: PASS');
