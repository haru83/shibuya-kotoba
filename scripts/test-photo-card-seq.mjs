#!/usr/bin/env node
// Cycle 647: photo-card capture ordering. Defeat cards encode async
// (scene copy + PNG blob) and landed unconditionally in
// currentPhotoCard: a slow earlier defeat card could replace a newer
// card, or land while a preview was open so Share/Download/Copy
// exported a different image than the one on screen, and the chip
// label no longer described the card it opened. Only the latest
// capture may claim the slot, never over an open preview; opening a
// preview invalidates pending captures, and the action buttons
// snapshot the card they act on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const core = game.match(/\/\*PHOTO-CARD-START\*\/([\s\S]*?)\/\*PHOTO-CARD-END\*\//);
assert.ok(core, 'photo-card core present');
const photoCardApplyDecision = new Function(
  'window', `${core[1]}; return photoCardApplyDecision;`)({});
assert.equal(photoCardApplyDecision(3, 3, false), 'apply');
assert.equal(photoCardApplyDecision(2, 3, false), 'stale', 'earlier capture is stale');
assert.equal(photoCardApplyDecision(4, 3, false), 'stale');
assert.equal(photoCardApplyDecision(0, 0, false), 'stale', 'no capture never applies');
assert.equal(photoCardApplyDecision(null, 1, false), 'stale');
assert.equal(photoCardApplyDecision(3, 3, true), 'preview-open',
  'latest capture still must not overwrite an open preview');
assert.equal(photoCardApplyDecision('2', 2, false), 'apply');

// Both capture paths take a sequence; defeat revalidates with the
// preview state, manual revalidates before opening/toasting.
assert.equal((game.match(/const seq = nextPhotoCardSeq\(\);/g) || []).length, 2,
  'manual + defeat captures capture a sequence');
assert.ok(game.includes(
  "if (photoCardApplyDecision(seq, photoCardSeq, !!(photoDialog && photoDialog.open)) !== 'apply') return;"),
  'defeat card revalidates sequence + preview before claiming slot/chip');
assert.ok(game.includes(
  "if (photoCardApplyDecision(seq, photoCardSeq, false) !== 'apply') return;\n      openPhotoPreview(card);"),
  'manual card revalidates before opening preview');
assert.ok(game.includes('nextPhotoCardSeq(); // preview owns the slot'),
  'opening a preview invalidates pending captures');

// Action buttons snapshot the card; no live-slot reads mid-await.
assert.equal((game.match(/const card = currentPhotoCard;/g) || []).length, 3,
  'share/download/copy snapshot the card');
assert.ok(!game.includes('currentPhotoCard.file, currentPhotoCard.text'),
  'share does not mix file/text across slot changes');
assert.ok(game.includes('await navigator.clipboard.writeText(card.text);'),
  'copy uses the snapshot text');
assert.ok(game.includes('_photoCardApplyDecision: photoCardApplyDecision,'),
  'QA surface exports the decision');

console.log('test-photo-card-seq: PASS');
