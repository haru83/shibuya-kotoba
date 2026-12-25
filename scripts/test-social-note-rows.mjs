#!/usr/bin/env node
// Cycle 519 (UI overhaul stage 29): diary feed / board empty,
// loading, error and draft notes become one-line dashed pill
// rows like the quest empty rows. Text and handlers unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
const feed = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
assert.equal((board.match(/quest-empty-row social-note/g) || []).length, 11, 'board social notes');
assert.equal((feed.match(/quest-empty-row social-note/g) || []).length, 9, 'feed social notes');
assert.ok(!board.includes('diary-feed-note'), 'no board plain notes');
assert.ok(!feed.includes('diary-feed-note'), 'no feed plain notes');
assert.ok(board.includes('게시판을 불러오는 중이에요…'), 'board loading text kept');
assert.ok(feed.includes('아직 공유된 일기가 없어요'), 'feed empty text kept');
assert.ok(css.includes('.social-note{'), 'social note css');
console.log('test-social-note-rows: PASS');
