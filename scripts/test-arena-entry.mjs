#!/usr/bin/env node
// Cycle 609: removing the scramble arena marker (cycle 547, user
// feedback) left startCombatArena with no caller, while the special
// guide still told players to start at the removed marker and arena
// rewards stayed advertised. The arena now starts from an explicit
// combat-guide button, only while actually in Shibuya (mode world),
// so it cannot become a free teleport home from elsewhere.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const game = read('game/js/game.js');
const ui = read('game/js/study-ui.js');
const en = read('game/js/locales/en.js');

// --- Behaviour: extracted arenaStartDecision ---
const start = game.indexOf('function arenaStartDecision(');
const end = game.indexOf('/*ARENA-CORE-END*/', start);
assert.ok(start >= 0 && end > start, 'arena decision segment found');
const arenaStartDecision = new Function(`${game.slice(start, end)}; return arenaStartDecision;`)();
assert.equal(arenaStartDecision({ mode: 'world' }), 'start');
assert.equal(arenaStartDecision({ mode: 'world', active: true, remaining: 2 }), 'resume');
assert.equal(arenaStartDecision({ mode: 'world', active: true, remaining: 0 }), 'start',
  'cleared bout can start again');
for (const mode of ['dungeon', 'village', 'shop', 'outskirts', 'phone', 'dialogue']) {
  assert.equal(arenaStartDecision({ mode }), 'blocked-place', `${mode} cannot start arena`);
  assert.equal(arenaStartDecision({ mode, active: true, remaining: 2 }), 'blocked-place',
    `${mode} cannot resume/teleport to arena`);
}
assert.equal(arenaStartDecision({ mode: 'title' }), 'blocked-title');
assert.equal(arenaStartDecision({ mode: 'world', dead: true }), 'blocked-dead');
assert.equal(arenaStartDecision({ mode: 'world', onboarding: true }), 'blocked-onboarding');

// --- Wiring: explicit button, no marker, no teleport ---
const segStart = game.indexOf('function startCombatArena()');
const seg = game.slice(segStart, game.indexOf('// One kill funnel', segStart));
assert.ok(seg.includes("decision === 'blocked-place'"), 'place refusal toast wired');
assert.ok(!seg.includes('returnToWorld()'), 'arena start must not teleport home');
assert.ok(ui.includes('id="btn-start-arena"'), 'combat guide arena button present');
assert.ok(ui.includes('window.KotobaGame.startCombatArena()'), 'button calls startCombatArena');
assert.ok(ui.includes('if (window.KotobaGame.startCombatArena()) rpgDialog.close();'),
  'dialog closes only when the arena actually starts');
assert.ok(!ui.includes('스크램블 아레나 표지에서 시작'), 'stale marker guide text gone');
assert.ok(ui.includes('시부야에서 전투 안내의 시작 버튼으로 시작'), 'guide names the real entry');
assert.ok(en.includes('"전투 아레나 시작"'), 'en start label present');
assert.ok(en.includes('"전투 아레나는 시부야에서 시작할 수 있어요.'), 'en place refusal present');
console.log('test-arena-entry: OK');
