#!/usr/bin/env node
// Cycle 521 (UI overhaul stage 31): board compose form becomes a
// one-line pill row; form in the fold, auto-open for drafts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const board = readFileSync(join(root, 'game', 'js', 'board.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
assert.ok(board.includes("el('details', 'board-compose-wrap')"), 'compose fold');
assert.ok(board.includes("'quest-row board-compose-row'"), 'one-line row');
assert.ok(board.includes('boardState.composeOpen || hasDraft'), 'draft auto-open');
assert.ok(board.includes("wrap.addEventListener('toggle'"), 'open state sync');
assert.ok(board.includes('boardState.composeOpen = false'), 'closes after post');
assert.ok(board.includes('board-sentence-input'), 'sentence input kept');
assert.ok(board.includes('board-submit'), 'submit kept');
assert.ok(css.includes('.board-compose-row{'), 'row css');
assert.ok(en.includes('"새 글 쓰기": "Write a post"'), 'en label');
assert.ok(en.includes('"초안 있음": "Draft saved"'), 'en draft tag');
console.log('test-board-compose-row: PASS');
