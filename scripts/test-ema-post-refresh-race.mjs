#!/usr/bin/env node
// Cycle 641: ema hang-post vs board refresh race. The shared
// board refresh/load-more were sequence-guarded, but the
// fire-and-forget post after hanging an ema was not: refreshing
// while the post was in flight let the post completion force
// status/items over the newer fetch (or force offline on
// failure), and the newer fetch landing last then dropped the
// just-hung ema from the board until the next refresh. A stale
// load-more also cleared loadingMore before its seq check,
// unblocking a duplicate load-more of the newer generation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');

const start = src.indexOf('function emaPostBoardDecision(startSeq, currentSeq, ok)');
assert.ok(start > 0, 'emaPostBoardDecision exists');
const end = src.indexOf('\n  }', start);
assert.ok(end > start, 'emaPostBoardDecision bounded');
const decide = new Function(
  src.slice(start, end + 4) + '\nreturn emaPostBoardDecision;')();

assert.equal(decide(3, 3, true), 'apply', 'no refresh meanwhile: success applies');
assert.equal(decide(3, 3, false), 'apply', 'no refresh meanwhile: failure applies');
assert.equal(decide(3, 4, true), 'refresh',
  'refresh meanwhile: success refetches instead of overwriting');
assert.equal(decide(3, 4, false), 'keep',
  'refresh meanwhile: failure keeps the newer board state');
assert.equal(decide(3, 6, true), 'refresh', 'multiple refreshes: still refetch');
assert.equal(decide(3, 6, false), 'keep', 'multiple refreshes: still keep');

// --- wiring: seq captured at post start, all three landings
// gated, token/remoteId persisted before the board decision ---
for (const token of [
  'const postSeq = boardSeq;',
  "emaPostBoardDecision(postSeq, boardSeq, true) === 'refresh'",
  'postBoardDecision: emaPostBoardDecision,'
]) assert.ok(src.includes(token), 'wired: ' + token);
assert.equal(
  (src.match(/emaPostBoardDecision\(postSeq, boardSeq, false\) === 'apply'/g) || []).length,
  2, 'failure then + catch gated');
assert.ok(
  src.indexOf('emaSaveOwnToken(postRes.item.id, authorToken);')
    < src.indexOf("emaPostBoardDecision(postSeq, boardSeq, true)"),
  'own token saved even when the board refetches');

// --- stale load-more must not clear the newer generation flag:
// both load-more landings check seq before loadingMore = false ---
const loadMore = src.slice(src.indexOf('const loadMoreBoard = () => {'));
const loadMoreBody = loadMore.slice(0, loadMore.indexOf('const handleDeleteOwn'));
assert.equal(
  (loadMoreBody.match(/if \(seq !== boardSeq\) return;\n\s+boardState\.loadingMore = false;/g) || []).length,
  2, 'load-more then/catch check seq before clearing loadingMore');
assert.ok(!/boardState\.loadingMore = false;\n\s+if \(seq !== boardSeq\)/.test(loadMoreBody),
  'no clear-before-check remains in load-more');

console.log('test-ema-post-refresh-race: PASS');
