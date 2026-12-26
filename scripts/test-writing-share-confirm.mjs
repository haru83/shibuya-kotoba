#!/usr/bin/env node
// Cycle 688: writing share/unshare fired on one tap next to
// 듣기/삭제 -- one tap published the diary publicly, one tap
// unshared it (deleting likes/comments). Two-tap arm with the
// 600ms dwell and 6s expiry (687 parity); the armed row stays
// open across the re-render so the confirm button is visible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

for (const token of [
  'let writingShareArm',
  "writingShareArm.id === w.id && performance.now() - writingShareArm.at <= 6000 ? '정말 공유 취소' : '공유 취소'",
  "writingShareArm.id === w.id && performance.now() - writingShareArm.at <= 6000 ? '정말 공유' : '피드에 공유하기'",
  'performance.now() - writingShareArm.at > 6000',
  'confirmTapAllowed(writingShareArm.at, performance.now())',
  "(writingDeleteArm.id === w.id && performance.now() - writingDeleteArm.at <= 6000) || (writingShareArm.id === w.id && performance.now() - writingShareArm.at <= 6000) ? ' open' : ''",
]) assert.ok(study.includes(token), 'study wiring: ' + token);

// The arm gate must run before the share/unshare dispatch.
const handler = study.split('[data-writing-share]')[1];
assert.ok(handler.indexOf('writingShareArm.id !== entry.id') <
  handler.indexOf('feed.unshareEntry'), 'arm before unshare');
assert.ok(handler.indexOf('confirmTapAllowed(writingShareArm.at') <
  handler.indexOf('feed.shareEntry'), 'dwell before share');
for (const token of ['"정말 공유":', '"정말 공유 취소":'])
  assert.ok(en.includes(token), 'en label: ' + token);
console.log('test-writing-share-confirm: PASS');
