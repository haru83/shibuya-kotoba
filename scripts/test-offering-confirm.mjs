#!/usr/bin/env node
// Cycle 690: the purification offering buttons (20 stamps /
// ¥20,000) sat next to the 3-stamp streak-freeze button and one
// mistap spent the endgame sink irreversibly. Two-tap arm with
// the 600ms dwell and 6s expiry (687-689 parity); the freeze
// purchase stays one tap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

for (const token of [
  'let offeringArm',
  "'정말 공물'",
  "'정말 공물 (¥20,000)'",
  'performance.now() - offeringArm.at > 6000',
  'confirmTapAllowed(offeringArm.at, performance.now())',
]) assert.ok(study.includes(token), 'study wiring: ' + token);

// The arm gate must run before the offering dispatch, keyed by
// currency so arming stamps cannot confirm the yen offering.
const handler = study.split("'#btn-offering-stamp'")[1];
assert.ok(handler.indexOf('offeringArm.currency !== cur') <
  handler.indexOf('Study.buyPurificationOffering(cur)'),
  'currency arm before offering');
assert.ok(handler.indexOf('confirmTapAllowed(offeringArm.at') <
  handler.indexOf('Study.buyPurificationOffering(cur)'),
  'dwell before offering');
for (const token of ['"정말 공물 (":', '"정말 공물 (¥20,000)":'])
  assert.ok(en.includes(token), 'en label: ' + token);
console.log('test-offering-confirm: PASS');
