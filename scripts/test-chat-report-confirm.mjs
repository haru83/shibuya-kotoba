#!/usr/bin/env node
// Cycle 700: the report button sits beside block on every chat
// line and one tap permanently recorded a report on this device
// (no undo, and the entry evicts older reports from the 50-entry
// list), so a scroll mis-tap filed a report never meant. It now
// arms first (정말 신고, 600ms dwell, 6s expiry, report-key
// keyed), like cycles 686-699.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mp = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

assert.ok(mp.includes("var reportArm = { key: '', at: 0, btn: null };"),
  'arm state declared');

const handler = mp.split("reportBtn.addEventListener('click'")[1];
assert.ok(handler, 'report handler exists');
const reportAt = handler.indexOf('reportPeer(msg, reportBtn)');
assert.ok(reportAt > 0, 'report call exists');
assert.ok(handler.indexOf("reportBtn.textContent = '정말 신고';") < reportAt,
  'arm label before report');
assert.ok(handler.indexOf('reportArm.key !== key') < reportAt,
  'arm keyed by report key');
assert.ok(handler.indexOf('var key = mpReportKey(msg);') < reportAt,
  'key from report key helper');
assert.ok(handler.indexOf('now - reportArm.at > 6000') < reportAt,
  'arm expires in 6s');
assert.ok(handler.indexOf('now - reportArm.at < 600') < reportAt,
  '600ms dwell before report');
// Confirming clears the arm; expiry restores the plain label.
assert.ok(handler.indexOf("reportArm = { key: '', at: 0, btn: null };") < reportAt,
  'arm cleared before report');
assert.ok(handler.includes("reportBtn.textContent = '신고';"),
  'label restored on expiry');
// Arming a different line restores the previous button's label,
// unless that button already filed its report (disabled).
assert.ok(handler.includes('if (reportArm.btn && !reportArm.btn.disabled)'),
  'previous arm label restored when not disabled');
// An already-reported (disabled) button never arms.
assert.ok(handler.indexOf('if (reportBtn.disabled) return;') < reportAt,
  'disabled button does not arm');

assert.ok(en.includes('"정말 신고": "Really Report"'), 'en label');
console.log('test-chat-report-confirm: PASS');
