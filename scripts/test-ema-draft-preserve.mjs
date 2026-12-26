#!/usr/bin/env node
// Cycle 717: the ema compose box was the last writing surface
// without a draft. openEmaModal rebuilds the dialog body on every
// open, so closing the shrine dialog (X / backdrop / Esc),
// reloading, or a crash ate a half-written wish; the edited
// nickname was only saved on a hang attempt. Diary (233) and
// board (234) drafts already autosave -- ema must too: save on
// every edit (typing + preset fill), restore text + matching
// preset selection on open, clear on a successful hang, discard
// after 7 days, and persist the nickname as it is typed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');

// Wiring: key, restore, both save sites, clear on hang, nick save.
for (const wiring of [
  "const EMA_DRAFT_KEY = 'kotoba_ema_draft_v1';",
  'const emaDraft = loadEmaDraft();',
  'if (emaDraft) textarea.value = emaDraft.text; // cycle 717',
  "btn.className = 'shrine-ema-btn' + (w.id === selectedPresetId ? ' selected' : '');",
  'clearEmaDraft(); // cycle 717: submitted draft is spent',
  "nickInput.addEventListener('input', () => {",
  'draftRecord: emaDraftRecord, // cycle 717',
]) assert.ok(src.includes(wiring), `wiring: ${wiring}`);
assert.equal(
  src.split('saveEmaDraft(textarea.value, selectedPresetId); // cycle 717').length - 1,
  2, 'draft saved on preset fill and on typing');

// The draft key stays device-local (not in the save export).
const validate = readFileSync(join(root, 'scripts/validate-content.mjs'), 'utf8');
assert.ok(validate.includes("'kotoba_ema_draft_v1', 'kotoba_ema_rate_v1'"),
  'draft key documented device-local in cycle 627 audit');

// Functional check of the pure record/decision core.
const core = src.slice(
  src.indexOf('/*EMA-DRAFT-CORE-START*/'),
  src.indexOf('/*EMA-DRAFT-CORE-END*/'));
const EMA_TEXT_MAX = 60;
const EMA_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const { emaDraftRecord, emaDraftDecision } = new Function(
  'EMA_TEXT_MAX', 'EMA_DRAFT_TTL_MS',
  `${core}; return { emaDraftRecord, emaDraftDecision };`)(
  EMA_TEXT_MAX, EMA_DRAFT_TTL_MS);

const now = 1_800_000_000_000;
assert.equal(emaDraftRecord('', null, now), null, 'empty wish: no draft');
assert.equal(emaDraftRecord('   ', 'exam', now), null, 'blank wish: no draft');
assert.equal(emaDraftRecord('合格しますように', 'exam', NaN), null, 'bad clock: no draft');
const rec = emaDraftRecord('合格しますように', 'exam', now);
assert.deepEqual(rec, { text: '合格しますように', presetId: 'exam', at: now });
assert.equal(emaDraftRecord('x'.repeat(500), null, now).text.length, 120,
  'draft text capped at textarea units');

assert.deepEqual(emaDraftDecision(null, now), { action: 'none' });
assert.deepEqual(emaDraftDecision('{broken', now), { action: 'discard' });
assert.deepEqual(emaDraftDecision(JSON.stringify(rec), now),
  { action: 'restore', text: '合格しますように', presetId: 'exam' });
assert.equal(
  emaDraftDecision(JSON.stringify(rec), now + EMA_DRAFT_TTL_MS + 1).action,
  'discard', 'stale draft discarded');
assert.equal(
  emaDraftDecision(JSON.stringify({ ...rec, at: now + EMA_DRAFT_TTL_MS + 1 }), now).action,
  'discard', 'future-dated draft discarded');
assert.equal(
  emaDraftDecision(JSON.stringify({ text: '  ', presetId: '', at: now }), now).action,
  'discard', 'blank stored draft discarded');

console.log('test-ema-draft-preserve: PASS');
