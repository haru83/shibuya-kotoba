#!/usr/bin/env node
// Cycle 701: the custom-word delete and NG+ two-tap confirms had
// a 600ms dwell (686) but no 6s expiry, unlike every arm added in
// 687-700. Arming, wandering off, and tapping the same button much
// later confirmed in one tap (word deleted / main quest reset).
// Writing delete/share handlers re-armed after 6s but their render
// labels stayed 정말 삭제/공유 forever. All now expire at 6s.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Custom-word delete: stale arm re-arms, label expires.
const del = ui.split("querySelectorAll('.btn-deck-delete')")[1];
assert.ok(del, 'custom delete handler exists');
assert.ok(del.indexOf('performance.now() - customDeleteArmedAt > 6000')
  < del.indexOf('Study.deleteCustomWord(key)'),
  'stale custom-delete arm re-arms before delete');
assert.ok(ui.includes(
  "customDeleteKey === key && performance.now() - customDeleteArmedAt <= 6000 ? '정말 삭제'"),
  'custom delete label expires');

// NG+: stale arm re-arms and the label restores itself.
const ng = ui.split("querySelector('#btn-ngplus')")[1];
assert.ok(ng, 'NG+ handler exists');
assert.ok(ng.indexOf('performance.now() - armedAt > 6000')
  < ng.indexOf('Rpg.startNgPlus()'),
  'stale NG+ arm re-arms before start');
assert.ok(ng.includes('ngBtn.textContent = ngOrigLabel;'),
  'NG+ label restored on expiry');

// Writing delete/share render labels expire with their arms.
assert.ok(ui.includes(
  "writingDeleteArm.id === w.id && performance.now() - writingDeleteArm.at <= 6000 ? '정말 삭제'"),
  'writing delete label expires');
assert.ok(ui.includes(
  "writingShareArm.id === w.id && performance.now() - writingShareArm.at <= 6000 ? '정말 공유 취소'"),
  'writing unshare label expires');
assert.ok(ui.includes(
  "writingShareArm.id === w.id && performance.now() - writingShareArm.at <= 6000 ? '정말 공유'"),
  'writing share label expires');
console.log('test-stale-confirm-arm-expiry: PASS');
