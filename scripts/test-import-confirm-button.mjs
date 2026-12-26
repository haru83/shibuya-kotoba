#!/usr/bin/env node
// Cycle 638: save-import confirm belongs to the armed button.
// offerImport relabeled only the button it was handed, but both
// import buttons confirmed on the global pendingImport alone, so
// arming via paste and then tapping "파일 가져오기" (intending the
// file picker) applied the overwrite immediately. Re-arming on the
// same button also captured '정말 덮어쓰기' as dataset.orig, so
// the label stayed stuck after the 8s timeout.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const offerAt = game.indexOf('function offerImport(payload, btn)');
const confirmAt = game.indexOf('function confirmImport(btn)');
assert.ok(offerAt > 0 && confirmAt > offerAt, 'offer/confirm exist in order');
const block = game.slice(game.indexOf('let pendingImport = null;'), confirmAt + 400);

// Armed button is tracked and only that button confirms.
assert.ok(block.includes('let pendingImportBtn = null;'),
  'armed button tracked');
assert.ok(block.includes('pendingImportBtn = btn || null;'),
  'offerImport records the armed button');
assert.ok(block.includes('if (!pendingImport || btn !== pendingImportBtn) return false;'),
  'confirmImport refuses a different button');

// Re-arming never recaptures the armed label as the original.
assert.ok(block.includes('if (btn.dataset.orig == null) btn.dataset.orig = btn.textContent;'),
  'orig label captured only once');
assert.ok(!block.includes("const orig = btn.textContent; btn.textContent = '정말 덮어쓰기'; btn.dataset.orig = orig;"),
  'old unconditional orig capture removed');

// Switching buttons restores the previous label; invalid payloads
// and the timeout clear the armed state and label together.
assert.ok(block.includes('if (pendingImportBtn && pendingImportBtn !== btn)'),
  're-arm on another button restores the previous label');
assert.ok(block.includes('function clearPendingImport()'),
  'shared clear helper exists');
const invalidAt = block.indexOf('if (!valid)');
assert.ok(invalidAt !== -1
  && block.slice(invalidAt, invalidAt + 200).includes('clearPendingImport();'),
  'invalid payload disarms and restores the label');
assert.ok(block.includes('clearPendingImport();\n      setSaveStatus(\'\');'),
  'timeout disarms via the shared helper');

console.log('test-import-confirm-button: PASS');
