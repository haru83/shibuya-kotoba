#!/usr/bin/env node
// Cycle 642: social async completions must not clobber newer state.
// A load-more started during a refresh captured the new refresh
// generation with the old cursor and could merge a stale page into
// the refreshed board/feed. A submit completion also cleared the
// whole draft even when the user had typed the next post, answer,
// or comment while the request was in flight. An NPC lesson whose
// dataset failed to load (or whose modal threw) likewise settled
// as a completed talk, burning the daily heal/affinity.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
const feed = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

function extract(src, name) {
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start > 0, `${name} exists`);
  const end = src.indexOf('\n  }', start);
  assert.ok(end > start, `${name} bounded`);
  return new Function(src.slice(start, end + 4) + `\nreturn ${name};`)();
}

for (const [src, loadMoreName, draftName] of [
  [board, 'boardLoadMoreDecision', 'boardDraftClearDecision'],
  [feed, 'feedLoadMoreDecision', 'feedDraftClearDecision']
]) {
  const loadMoreDecision = extract(src, loadMoreName);
  assert.equal(loadMoreDecision(false, false), 'start');
  assert.equal(loadMoreDecision(true, false), 'blocked');
  assert.equal(loadMoreDecision(false, true), 'blocked',
    'refresh in flight blocks load-more with the old cursor');
  assert.equal(loadMoreDecision(true, true), 'blocked');

  const draftClearDecision = extract(src, draftName);
  assert.equal(draftClearDecision('submitted', 'submitted'), 'clear');
  assert.equal(draftClearDecision('submitted', 'submitted + next'), 'preserve');
  assert.equal(draftClearDecision('submitted', ''), 'preserve',
    'a draft deliberately emptied during submit is not the snapshot');
}

// Refresh state is tracked and load-more checks it before starting.
for (const token of [
  'refreshing: false',
  'boardState.refreshing = true;',
  'boardState.refreshing = false;',
  "boardLoadMoreDecision(boardState.loadingMore, boardState.refreshing) !== 'start'",
  'boardState.loadingMore || boardState.refreshing'
]) assert.ok(board.includes(token), 'board wired: ' + token);
for (const token of [
  'refreshing: false',
  'refreshing: true',
  'feedState.refreshing = true;',
  "feedLoadMoreDecision(feedState.loadingMore, feedState.refreshing) !== 'start'",
  'feedState.loadingMore || feedState.refreshing'
]) assert.ok(feed.includes(token), 'feed wired: ' + token);

// A stale top-level load-more must return before clearing the flag
// owned by the refreshed generation.
function assertSeqBeforeClear(src, startToken, endToken, seqToken, clearToken, label) {
  const start = src.indexOf(startToken);
  assert.ok(start > 0, label + ' exists');
  const body = src.slice(start, src.indexOf(endToken, start));
  const seqAt = body.indexOf(seqToken);
  const clearAt = body.indexOf(clearToken);
  assert.ok(seqAt > 0 && clearAt > seqAt,
    label + ' checks generation before clearing loadingMore');
  assert.ok(!new RegExp(clearToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
    '\\n\\s+' + seqToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(body),
    label + ' has no clear-before-check landing');
}
assertSeqBeforeClear(board, 'function loadMoreBoard()', 'function kindLabel',
  'if (seq !== refreshSeq) return;', 'boardState.loadingMore = false;',
  'board load-more');
assertSeqBeforeClear(feed, 'function loadMoreFeed()', 'function renderFeed()',
  "if (feedRequestDecision(seq, feedRefreshSeq) !== 'apply') return;",
  'feedState.loadingMore = false;', 'feed load-more');

// Submit paths snapshot first and only clear an unchanged draft.
for (const token of [
  'var submittedKind = boardState.composeKind;',
  'var submittedSentence = sentence.value;',
  'var submittedNote = note.value;',
  'kind: submittedKind,',
  'sentence: submittedSentence,',
  'note: submittedNote',
  "boardDraftClearDecision(submittedDraft, currentDraft) === 'clear'",
  "boardDraftClearDecision(submittedDraft, storedDraftKey) === 'clear'",
  'var submittedText = input.value;',
  'return client.answer(post.id, submittedText);',
  "boardDraftClearDecision(submittedText, input.value) === 'clear'",
  "boardDraftClearDecision(submittedText, storedDraft) === 'clear'"
]) assert.ok(board.includes(token), 'board submit wired: ' + token);
for (const token of [
  'var text = input.value;',
  'return client.comment(diary.id, text);',
  "feedDraftClearDecision(text, input.value) === 'clear'",
  "feedDraftClearDecision(text, storedDraft) === 'clear'"
]) assert.ok(feed.includes(token), 'feed submit wired: ' + token);

// NPC lesson dataset/render failure aborts without burning the
// daily talk heal/affinity and retries the failed dataset.
{
  const start = game.indexOf('function interactWithNpc(npc)');
  const body = game.slice(start, game.indexOf('function sitOnSeat(seat)', start));
  for (const token of [
    'const failLesson = () => {',
    'Study.retryFailedData().catch(() => {});',
    'onDone(true);',
    'failLesson();',
    'if (!Study.isDataLoaded(need)) { failLesson(); return; }'
  ]) assert.ok(body.includes(token), 'NPC lesson failure wired: ' + token);
  assert.ok(!body.includes('\n      onDone();'),
    'missing/failed NPC lesson must not settle as a completed talk');
}

console.log('test-social-async-ownership: PASS');
