#!/usr/bin/env node
// Cycle 634: diary feed refresh sequence guard. board.js already
// sequence-guarded its refresh, but the diary feed did not:
// mountFeed refreshes on every writing-tab render, so overlapping
// refreshes could land out of order (older page overwriting a
// newer one), and a load-more in flight during a refresh merged
// its stale page into the fresh list and clobbered the fresh
// cursor/hasMore.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');

// --- behavior: only the current generation applies ---
const start = feed.indexOf('function feedRequestDecision(requestSeq, currentSeq)');
assert.ok(start > 0, 'feedRequestDecision exists');
const end = feed.indexOf('\n  function el(', start);
assert.ok(end > start, 'feedRequestDecision bounded');
const feedRequestDecision = new Function(
  feed.slice(start, end) + '\nreturn feedRequestDecision;'
)();
assert.equal(feedRequestDecision(1, 1), 'apply', 'sole refresh applies');
assert.equal(feedRequestDecision(2, 2), 'apply', 'latest refresh applies');
assert.equal(feedRequestDecision(1, 2), 'drop-stale',
  'older refresh landing after a newer one is dropped');
assert.equal(feedRequestDecision(0, 1), 'drop-stale',
  'load-more from before a refresh is dropped');
assert.equal(feedRequestDecision(3, 3), 'apply',
  'load-more within its own generation applies');

// --- wiring: refresh bumps, load-more captures, all landings gated ---
for (const token of [
  'var feedRefreshSeq = 0;',
  'var seq = ++feedRefreshSeq;',
  'var seq = feedRefreshSeq;'
]) assert.ok(feed.includes(token), 'wired: ' + token);
// refresh then + catch, load-more then + catch: four gated landings.
assert.equal(
  (feed.match(/feedRequestDecision\(seq, feedRefreshSeq\) !== 'apply'/g) || []).length,
  4, 'all four async landings gated');

console.log('test-diary-feed-refresh-seq: PASS');
