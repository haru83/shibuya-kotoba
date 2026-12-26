#!/usr/bin/env node
// Cycle 720: input-draft audit follow-up. Diary (233), board
// compose/answers (234/235), diary comments, ema (717), and review
// typing (714) already preserve drafts, but the custom-word form
// and the pasted word list (280/282) only survived re-renders in
// memory -- a reload, crash, or tab close ate a half-typed word
// or a whole pasted list of up to 100+ words. Both must autosave
// to one device-local record (with the edit target, so a restored
// edit stays an edit), restore on load with the deck manager open,
// clear the spent part on submit/cancel/delete, and expire in
// 7 days.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Wiring: key, restore, autosave sites, clear/save transitions.
for (const wiring of [
  "const CUSTOM_DRAFT_KEY = 'kotoba_custom_word_draft_v1';",
  'const restoredCustomDraft = loadCustomWordDraft();',
  'let customWordDraft = restoredCustomDraft ? restoredCustomDraft.word',
  'let customEditKey = restoredCustomDraft ? restoredCustomDraft.editKey : \'\';',
  'let customListDraft = restoredCustomDraft ? restoredCustomDraft.list : \'\';',
  'if (restoredCustomDraft) deckManageOpen = true; // cycle 720: draft waits inside',
  'saveCustomWordDraft(); // cycle 720: cancelled draft is spent',
  'saveCustomWordDraft(); // cycle 720: submitted draft is spent',
  'saveCustomWordDraft(); // cycle 720: spent or trimmed list draft',
  'saveCustomWordDraft(); // cycle 720: edit draft survives reload',
  "saveCustomWordDraft(); // cycle 720: deleted card's draft is spent",
  'saveCustomWordDraft(); // cycle 720: shared prefill survives reload',
]) assert.ok(src.includes(wiring), `wiring: ${wiring}`);
assert.equal(
  src.split('// cycle 720: autosave on every edit').length - 1, 2,
  'autosave wired for the word fields and the pasted list');
assert.equal(
  src.split("addEventListener('compositionend', save").length - 1, 2,
  'IME composition end also autosaves');

// The draft key stays device-local (not in the save export).
const validate = readFileSync(join(root, 'scripts/validate-content.mjs'), 'utf8');
assert.ok(validate.includes("'kotoba_custom_word_draft_v1',"),
  'draft key documented device-local in cycle 627 audit');

// Functional check of the pure record/decision core.
const core = src.slice(
  src.indexOf('/*CUSTOM-DRAFT-CORE-START*/'),
  src.indexOf('/*CUSTOM-DRAFT-CORE-END*/'));
const { customDraftRecord, customDraftDecision, CUSTOM_DRAFT_TTL_MS } =
  new Function(`${core}; return { customDraftRecord, customDraftDecision, CUSTOM_DRAFT_TTL_MS };`)();

const now = 1_800_000_000_000;
const blank = { word: '', reading: '', meaning: '', exampleJa: '' };
assert.equal(customDraftRecord(blank, '', '', now), null, 'empty: no draft');
assert.equal(customDraftRecord({ ...blank, word: '  ' }, ' \n ', '', now), null,
  'blank-only: no draft');
assert.equal(customDraftRecord({ ...blank, word: '駅' }, '', '', NaN), null,
  'bad clock: no draft');

const rec = customDraftRecord(
  { word: '図書館', reading: 'としょかん', meaning: '도서관', exampleJa: '' },
  '駅,역\n学校,학교', '', now);
assert.deepEqual(rec, { word: '図書館', reading: 'としょかん',
  meaning: '도서관', exampleJa: '', list: '駅,역\n学校,학교',
  editKey: '', at: now });
assert.equal(
  customDraftRecord(blank, 'x'.repeat(50000), '', now).list.length, 20000,
  'pasted list capped');
assert.equal(
  customDraftRecord({ ...blank, word: 'x'.repeat(500) }, '', '', now).word.length,
  100, 'word capped');
assert.equal(customDraftRecord(null, '駅,역', 42, now).editKey, '',
  'non-string editKey dropped');
assert.ok(customDraftRecord(blank, '', 'some-key', now) === null,
  'editKey alone is not a draft');

assert.deepEqual(customDraftDecision(null, now), { action: 'none' });
assert.deepEqual(customDraftDecision('{broken', now), { action: 'discard' });
assert.deepEqual(customDraftDecision(JSON.stringify(rec), now),
  { action: 'restore',
    word: { word: '図書館', reading: 'としょかん', meaning: '도서관', exampleJa: '' },
    list: '駅,역\n学校,학교', editKey: '' });
const editRec = customDraftRecord(
  { word: '駅', reading: 'えき', meaning: '역 (수정 중)', exampleJa: '' },
  '', 'custom:駅', now);
assert.equal(customDraftDecision(JSON.stringify(editRec), now).editKey,
  'custom:駅', 'edit target restored with the draft');
assert.equal(
  customDraftDecision(JSON.stringify(rec), now + CUSTOM_DRAFT_TTL_MS + 1).action,
  'discard', 'stale draft discarded');
assert.equal(
  customDraftDecision(JSON.stringify({ ...rec, at: now + CUSTOM_DRAFT_TTL_MS + 1 }), now).action,
  'discard', 'future-dated draft discarded');
assert.equal(
  customDraftDecision(JSON.stringify({ word: ' ', list: '', at: now }), now).action,
  'discard', 'blank stored draft discarded');
assert.equal(
  customDraftDecision(JSON.stringify({ word: 7, list: null, at: now }), now).action,
  'discard', 'wrong-typed stored draft discarded');

console.log('test-custom-word-draft-preserve: PASS');
