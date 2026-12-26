#!/usr/bin/env node
// Cycle 648: share in-flight guard. The Web Share API allows one
// sheet at a time; daily result/invite/ending share buttons never
// disable, so a double-tap made the second navigator.share()
// reject with InvalidStateError, which the fallback chain treated
// as a real failure -- copying to the clipboard (shareText) or
// downloading the PNG (shareFile) while the first sheet was still
// open. shareText/shareFile now run through one central
// runShareOnce gate ('busy' for overlaps, no duplicate trackShare),
// InvalidStateError never falls back, and button-label flashes
// restore only while their message is still showing instead of
// writing a stale label over a re-rendered button.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const core = daily.match(/\/\*SHARE-CORE-START\*\/([\s\S]*?)\/\*SHARE-CORE-END\*\//);
assert.ok(core, 'share core present');
const { shareFallbackStep, shareStartDecision, shareLabelRestoreDecision } =
  new Function(`${core[1]}; return { shareFallbackStep, shareStartDecision, shareLabelRestoreDecision };`)();

assert.equal(shareStartDecision(false), 'start');
assert.equal(shareStartDecision(true), 'busy');
assert.equal(shareLabelRestoreDecision('공유 완료!', '공유 완료!'), 'restore');
assert.equal(shareLabelRestoreDecision('기록 공유하기', '공유 완료!'), 'keep',
  'a relabeled button keeps its current label');
assert.equal(shareFallbackStep('share-error', true, true, 'InvalidStateError'), 'cancelled',
  'sheet already open must not fall back to clipboard');
assert.equal(shareFallbackStep('share-error', true, true, 'AbortError'), 'cancelled');
assert.equal(shareFallbackStep('share-error', true, true, 'NotAllowedError'), 'clipboard',
  'real failures still fall back');

// Both entry points go through the single gate; tracking happens
// inside the guarded body so a busy overlap is not double-counted.
assert.ok(daily.includes(
  'return runShareOnce(function () { return shareFileOnce(file, text, btn, kind); });'),
  'shareFile guarded');
assert.ok(daily.includes(
  'return runShareOnce(function () { return shareTextOnce(text, btn, kind); });'),
  'shareText guarded');
assert.equal((daily.match(/trackShare\(kind \|\|/g) || []).length, 2,
  'trackShare only inside guarded bodies');
assert.ok(daily.includes("err.name === 'AbortError' || err.name === 'InvalidStateError'"),
  'shareFile InvalidStateError does not download');
assert.ok(!daily.includes('btn.textContent = old'),
  'no unconditional stale-label restore remains');
assert.equal((daily.match(/flashShareLabel\(/g) || []).length, 4,
  'download/share/toast flashes share one helper (def + 3 calls)');
assert.ok(daily.includes('_shareStartDecision: shareStartDecision,'),
  'QA surface exports the decision');

// Photo caller reports busy honestly instead of claiming a PNG save.
assert.ok(game.includes("result === 'busy' ? '이미 공유 중이에요."),
  'photo share busy status');
assert.ok(en.includes('"이미 공유 중이에요. 공유 창을 닫은 뒤 다시 눌러 주세요.":'),
  'en pack entry for busy status');

console.log('test-share-inflight-guard: PASS');
