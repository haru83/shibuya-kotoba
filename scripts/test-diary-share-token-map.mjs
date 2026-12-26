#!/usr/bin/env node
// Cycle 639: diary share/unshare token map stale overwrite.
// shareEntry/unshareEntry wrote back the shared-token map
// snapshot taken before the async request, so sharing two
// entries concurrently (or share + unshare) let the later
// write clobber the earlier delete token -- the diary stayed
// public but could never be unshared, and re-sharing
// duplicated it. Writes now reload the map at write time,
// unshare only drops the record it actually deleted, and one
// in-flight operation per entry blocks double-share.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');

const shareAt = feed.indexOf('function shareEntry(entry)');
const unshareAt = feed.indexOf('function unshareEntry(entryId)');
assert.ok(shareAt > 0 && unshareAt > shareAt, 'share/unshare exist in order');
const shareBlock = feed.slice(shareAt, unshareAt);
const unshareBlock = feed.slice(unshareAt, feed.indexOf('function isShared', unshareAt));

// No pre-request snapshot is written back: the map is reloaded
// inside the resolution handler, after the network call.
assert.ok(!shareBlock.includes('var map = sharedMap();\n    if (entry'),
  'share no longer snapshots the map before the request');
const shareWriteAt = shareBlock.indexOf('var map = sharedMap();');
assert.ok(shareWriteAt > shareBlock.indexOf('client.share('),
  'share reloads the map at write time');
assert.ok(!unshareBlock.includes('delete map[entryId];\n      saveJson'),
  'unshare no longer deletes from the pre-request snapshot');
const unshareWriteAt = unshareBlock.indexOf('var map = sharedMap();');
assert.ok(unshareWriteAt > unshareBlock.indexOf('client.deleteDiary('),
  'unshare reloads the map at write time');
assert.ok(unshareBlock.includes('map[entryId].diaryId === rec.diaryId'),
  'unshare only drops the record it actually deleted');

// One in-flight operation per entry, cleared on settle.
assert.ok(feed.includes('var shareInFlight = {};'), 'in-flight map exists');
assert.ok(shareBlock.includes('if (entry && entry.id && shareInFlight[entry.id])'),
  'share joins an in-flight operation for the same entry');
assert.ok(unshareBlock.includes('if (shareInFlight[entryId]) return shareInFlight[entryId];'),
  'unshare joins an in-flight operation for the same entry');
assert.equal((feed.match(/delete shareInFlight\[/g) || []).length, 2,
  'both operations clear their in-flight slot on settle');

console.log('test-diary-share-token-map: PASS');
