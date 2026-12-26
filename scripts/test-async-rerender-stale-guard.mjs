#!/usr/bin/env node
// Cycle 633: async rerender stale guard. The wardrobe costume-bonus
// load rerendered the shiba tab unconditionally, replacing whatever
// phone tab the player had moved to; the learn-tab data load only
// checked the active tab (not phone visibility) and queued a load
// per visit; the hub dungeon-guide load only checked its local tab,
// so it could overwrite a shop/story/ending surface that had taken
// over the shared RPG dialog (or a newer hub instance).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// --- behavior: phone surface predicate ---
const start = ui.indexOf('function phoneSurfaceOpen(tab)');
assert.ok(start > 0, 'phoneSurfaceOpen exists');
const end = ui.indexOf('\n  let learnDataLoadPending', start);
assert.ok(end > start, 'phoneSurfaceOpen bounded');
let modalStub = null;
let activePhoneTab = 'shiba';
const phoneSurfaceOpen = new Function(
  'document', 'activePhoneTab',
  ui.slice(start, end) + '\nreturn phoneSurfaceOpen;'
)({ getElementById: () => modalStub }, activePhoneTab);
assert.equal(phoneSurfaceOpen('shiba'), false, 'missing modal is not open');
modalStub = { classList: { contains: (c) => c === 'hidden' } };
assert.equal(phoneSurfaceOpen('shiba'), false, 'hidden phone drops rerender');
modalStub = { classList: { contains: () => false } };
assert.equal(phoneSurfaceOpen('shiba'), true, 'visible matching tab rerenders');
assert.equal(phoneSurfaceOpen('learn'), false, 'other tab drops rerender');

// --- wiring: learn + wardrobe callbacks gated, single learn load ---
for (const token of [
  'let learnDataLoadPending = false;',
  'if (!learnDataLoadPending) {',
  'learnDataLoadPending = true;',
  'learnDataLoadPending = false;',
  "if (phoneSurfaceOpen('learn')) renderPhoneTab('learn');",
  "if (phoneSurfaceOpen('shiba')) renderShibaTab();"
]) assert.ok(ui.includes(token), 'wired: ' + token);
assert.ok(!ui.includes('renderShibaTab._costumeBonusLoading = false; renderShibaTab();'),
  'unconditional wardrobe rerender gone');
assert.ok(!ui.includes("if (activePhoneTab === 'learn') renderPhoneTab('learn');"),
  'tab-only learn rerender gone');

// --- wiring: RPG surface generation ---
for (const token of [
  'let rpgSurfaceGeneration = 0;',
  'const hubSurfaceGeneration = rpgSurfaceGeneration;',
  'hubSurfaceGeneration === rpgSurfaceGeneration'
]) assert.ok(ui.includes(token), 'wired: ' + token);
// Title setter + story + ending each bump the generation.
assert.equal((ui.match(/rpgSurfaceGeneration\+\+;/g) || []).length, 3,
  'title/story/ending bump generation');
assert.ok(!ui.includes("if (tab === 'dungeon') render();"),
  'tab-only dungeon guide rerender gone');

console.log('test-async-rerender-stale-guard: PASS');
