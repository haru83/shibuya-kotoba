#!/usr/bin/env node
// Cycle 702: study-ui confirm arms expired in the handler at 6s
// and render labels checked the expiry, but nothing re-rendered
// at expiry, so a 정말 label stayed on screen indefinitely (701
// fixed the render condition, not the on-screen label). Every
// study-ui arm now schedules an in-place label restore at expiry.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Helper: restores only if the same button still shows the armed
// label, maps stale armed captures back to the unarmed form.
assert.ok(ui.includes('function scheduleConfirmArmLabelRestore('),
  'label restore helper exists');
assert.ok(ui.includes('btn.isConnected && btn.innerHTML === armedHtml'),
  'restore only touches the still-armed button');
assert.ok(ui.includes(".replace('정말 보호권 구매', '스트릭 보호권')"),
  'freeze stale label maps back');
assert.ok(ui.includes(".replace('정말 공유', '피드에 공유하기')"),
  'share stale label maps back');
assert.ok(ui.includes('expiryMs || 6100'), 'default expiry just past 6s arm');

// Every arm site schedules a restore: custom delete, writing
// delete/share, freeze, offering, postpone (8s), shop gear /
// costume / forge / bulk buy / sell all / craft / bag quest-
// reserve use (706) = 13 call sites
// (offering covers both currencies through one handler).
const calls = ui.split('scheduleConfirmArmLabelRestore(() =>').length - 1;
assert.equal(calls, 13, `13 arm label restore call sites, got ${calls}`);
assert.ok(ui.includes('btn.innerHTML, 8100)'),
  'postpone label restores at its 8s expiry');
for (const sel of ['.btn-deck-delete', '[data-writing-delete]',
  '#btn-buy-freeze', '.postpone-opt',
  '[data-shop-gear-act="buy"]', '[data-shop-costume-act]',
  '.btn-shop-forge-w', '.btn-shop-buy-pot', '.btn-shop-sell',
  '.btn-craft-recipe'])
  assert.ok(ui.includes(`querySelectorAll("${sel}")`)
    || ui.includes(`querySelector("${sel}")`)
    || ui.includes('querySelectorAll(`' + sel + '`)'),
  `restore lookup for ${sel}`);
console.log('test-confirm-arm-label-restore: PASS');
