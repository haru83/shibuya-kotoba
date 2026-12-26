#!/usr/bin/env node
// Cycle 640: comment/answer list load sequence guard. The feed
// and board lists were sequence-guarded (cycles 634 and earlier)
// but the per-card comment/answer lists were not: closing and
// reopening a list queues a second load, so the older response
// could land last and overwrite the fresh list, and a load-more
// still in flight from the previous open merged its stale page
// into the new state and clobbered its cursor.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');

function extract(src, name) {
  const start = src.indexOf(`function ${name}(requestSeq, currentSeq)`);
  assert.ok(start > 0, name + ' exists');
  const end = src.indexOf('\n  }', start);
  assert.ok(end > start, name + ' bounded');
  return new Function(src.slice(start, end + 4) + `\nreturn ${name};`)();
}

for (const [src, name] of [
  [board, 'answerLoadDecision'],
  [feed, 'commentLoadDecision']
]) {
  const decide = extract(src, name);
  assert.equal(decide(1, 1), 'apply', name + ': sole load applies');
  assert.equal(decide(2, 2), 'apply', name + ': latest reopen applies');
  assert.equal(decide(1, 2), 'drop-stale',
    name + ': older load landing after reopen is dropped');
  assert.equal(decide(1, 3), 'drop-stale',
    name + ': load-more from a previous open is dropped');
}

// --- wiring: generation bump per load, state carries it,
// load-more captures it, all four landings gated per file ---
for (const token of [
  'var seq = box._answerLoadSeq = (box._answerLoadSeq || 0) + 1;',
  'seq: seq,',
  'var seq = state.seq;'
]) assert.ok(board.includes(token), 'board wired: ' + token);
assert.equal(
  (board.match(/answerLoadDecision\(seq, box\._answerLoadSeq\) !== 'apply'/g) || []).length,
  4, 'board: load then/catch + load-more then/catch gated');

for (const token of [
  'var seq = box._commentLoadSeq = (box._commentLoadSeq || 0) + 1;',
  'seq: seq,',
  'var seq = state.seq;'
]) assert.ok(feed.includes(token), 'feed wired: ' + token);
assert.equal(
  (feed.match(/commentLoadDecision\(seq, box\._commentLoadSeq\) !== 'apply'/g) || []).length,
  4, 'feed: load then/catch + load-more then/catch gated');

console.log('test-comment-answer-load-seq: PASS');
