#!/usr/bin/env node
// Cycle 713: story expression choices had no ghost-click guard.
// The choice renders right after the last 다음/답하기 (or 스킵)
// tap in the same dialog spot, so a rapid double-tap through the
// lines confirmed a choice (or 그냥 진행하기) under the finger --
// recording a tone flag and registering its word, with no way
// back. The ending stats continue button had the same path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

assert.ok(study.includes('const storyChoiceRenderedAt = performance.now();'),
  'choice render timestamp captured');
assert.equal(study.split('bindQuizOptionGhostGuard(b, storyChoiceRenderedAt)').length - 1, 1,
  'story choice wiring');
assert.equal(study.split('bindQuizOptionGhostGuard(skipBtn, storyChoiceRenderedAt)').length - 1, 1,
  'story skip-choice wiring');
assert.equal(study.split('bindQuizOptionGhostGuard(contBtn, performance.now())').length - 1, 1,
  'ending continue wiring');
assert.equal(study.split('if (!ghostGuard(e)) return; // cycle 713').length - 1, 3,
  'cycle 713 guard checks');
// Guard must sit before choose()/settle() in each handler.
const choiceAt = study.indexOf("querySelectorAll('.story-choice')");
assert.ok(choiceAt >= 0, 'story choice selector');
const choiceBlock = study.slice(choiceAt, choiceAt + 700);
assert.ok(choiceBlock.indexOf('ghostGuard(e)') < choiceBlock.indexOf('choose('),
  'choice guard precedes choose');
const contAt = study.indexOf("querySelector('#ending-continue')");
assert.ok(contAt >= 0, 'ending continue selector');
const contBlock = study.slice(contAt, contAt + 600);
assert.ok(contBlock.indexOf('ghostGuard(e)') < contBlock.indexOf('settle()'),
  'ending guard precedes settle');
console.log('test-story-choice-ghost-click: PASS');
