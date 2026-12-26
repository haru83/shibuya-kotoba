#!/usr/bin/env node
// Cycle 716: same-surface re-renders recreated every <details>
// row closed. Arming a deck custom-word delete hid the 정말 삭제
// button inside the closed row, one easy-weekday toggle closed
// the settings row (multi-toggle = reopen + re-scroll per day),
// and hub equip/title taps closed the row being acted on; the
// height shrink also clamped scroll. Open rows + scroll must be
// captured before the innerHTML swap and restored after, while
// tab switches (body cleared first / hub lastHubTab) start fresh.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Helper shape: stable key, duplicate occurrence index, scroll.
for (const wiring of [
  'function detailsOpenKey(el)',
  "if (el.id) return '#' + el.id;",
  "el.querySelector(':scope > summary')",
  'function captureOpenDetails(root)',
  'function restoreOpenDetails(root, snap)',
  "open.add(base + '#' + idx)",
  'if (snap.open.has(base + \'#\' + idx)) el.open = true;',
  'if (snap.scrollTop) root.scrollTop = snap.scrollTop;',
]) assert.ok(study.includes(wiring), `helper wiring: ${wiring}`);

// Deck list refresh preserves the expanded row + phone scroll.
for (const wiring of [
  'const snap = captureOpenDetails(list);',
  'restoreOpenDetails(list, snap);',
  'phoneBody.scrollTop = scrollTop;',
]) assert.ok(study.includes(wiring), `deck wiring: ${wiring}`);

// Settings tab captures before render, restores after innerHTML.
assert.ok(study.includes(
  'const detailsSnap = captureOpenDetails(phoneBody);'),
  'settings capture');
assert.ok(study.includes(
  'restoreOpenDetails(phoneBody, detailsSnap); // cycle 716'),
  'settings restore');

// Hub: same-tab rerenders preserve, tab switch resets scroll.
for (const wiring of [
  'let lastHubTab = null; // cycle 716',
  'const detailsSnap = lastHubTab === tab',
  '? captureOpenDetails(rpgDialogBody) : null;',
  'if (detailsSnap) restoreOpenDetails(rpgDialogBody, detailsSnap);',
  'else rpgDialogBody.scrollTop = 0; // cycle 716: new tab, top',
]) assert.ok(study.includes(wiring), `hub wiring: ${wiring}`);

// Functional check of the key/restore logic on a fake DOM.
const helperSrc = study.slice(
  study.indexOf('function detailsOpenKey(el)'),
  study.indexOf('function bindImeSafeSearch'));
const fakeDetails = (id, cls, title, open) => ({
  id, className: cls, open,
  querySelector: () => ({
    textContent: title,
    querySelector: () => ({ textContent: title }),
  }),
});
const fakeRoot = (rows, scrollTop) => ({
  scrollTop,
  querySelectorAll: () => rows,
});
const { captureOpenDetails, restoreOpenDetails } =
  new Function(`${helperSrc}; return { captureOpenDetails, restoreOpenDetails };`)();

// Duplicate 자세히 rows: only the second one was open.
const before = fakeRoot([
  fakeDetails('', 'rpg-head-details', '자세히', false),
  fakeDetails('', 'rpg-head-details', '자세히', true),
  fakeDetails('ach-card-x', 'ach-row-wrap', '업적', true),
  fakeDetails('', 'setting-row-wrap', '쉬는 요일', true),
], 420);
const snap = captureOpenDetails(before);
const after = fakeRoot([
  fakeDetails('', 'rpg-head-details', '자세히', false),
  fakeDetails('', 'rpg-head-details', '자세히', false),
  fakeDetails('ach-card-x', 'ach-row-wrap', '업적', false),
  fakeDetails('', 'setting-row-wrap', '쉬는 요일', false),
], 0);
restoreOpenDetails(after, snap);
assert.deepEqual(after.querySelectorAll().map((r) => r.open),
  [false, true, true, true], 'exact rows reopened');
assert.equal(after.scrollTop, 420, 'scroll restored');

// Null snapshot (new surface) is a no-op.
restoreOpenDetails(after, null);
assert.equal(captureOpenDetails(null), null);

console.log('test-details-open-preserve: PASS');
