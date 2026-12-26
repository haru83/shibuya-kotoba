#!/usr/bin/env node
// Cycle 714: the typing-review hint button re-renders the whole
// review tab, so a half-typed reading vanished (input value and
// romaji preview) when the player tapped 힌트. The draft now lives
// on the card state and is restored on re-render.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

assert.ok(study.includes(`value="\${Study.escapeHtml(st.typedDraft || '')}"`),
  'typing input restores draft value');
assert.ok(study.includes('st.typedDraft = input.value; // cycle 714'),
  'draft saved on every input event');
assert.ok(study.includes('syncPreview();'),
  'romaji preview restored after re-render');
// Draft save must be inside the input listener, before submit use.
const inputAt = study.indexOf("input.addEventListener('input'", study.indexOf('Cycle 714'));
assert.ok(inputAt >= 0, 'input listener present');
const block = study.slice(inputAt, inputAt + 300);
assert.ok(block.indexOf('st.typedDraft') >= 0
  && block.indexOf('st.typedDraft') < block.indexOf('syncPreview()'),
  'draft saved in input listener');
// Hint handler still re-renders (draft survives via state, not DOM).
const hintAt = study.indexOf("querySelector('#btn-review-hint')");
assert.ok(hintAt >= 0 && study.slice(hintAt, hintAt + 300).includes('renderReviewTab()'),
  'hint re-render path intact');
console.log('test-review-typing-draft-preserve: PASS');
