#!/usr/bin/env node
// Cycle 509 (UI overhaul stage 19): diary feed and board posts were
// full text cards with policy notes always shown. They now use the
// one-line pill row grammar; full text, actions and comments/answers
// live in the expanded detail, policy notes fold under 자세히.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const feed = readFileSync(join(root, 'game', 'js', 'diary-feed.js'), 'utf8');
const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
for (const [src, row] of [[feed, 'diary-row'], [board, 'board-row']]) {
  assert.ok(src.includes(`quest-row social-row ${row}`), `social row: ${row}`);
  assert.ok(src.includes('social-policy-fold'), `policy fold: ${row}`);
  assert.ok(src.includes('forge-row-detail social-row-detail'), `detail: ${row}`);
  assert.ok(!src.includes("'phone-card diary-feed-card'"), `old card gone: ${row}`);
}
assert.ok(board.includes("box.closest('.board-post-card')"), 'accept in-place kept');
assert.ok(css.includes('.social-row{'), 'social row css');
console.log('test-social-rows: PASS');
