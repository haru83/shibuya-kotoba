#!/usr/bin/env node
// Cycle 678: attack/dash had a 100ms input buffer but jump had
// none, so pressing jump a beat before landing was swallowed and
// the hop (with its i-frames) never happened.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const core = game.slice(
  game.indexOf('/*JUMP-BUFFER-CORE-START*/'),
  game.indexOf('/*JUMP-BUFFER-CORE-END*/'));
const { jumpBufferDecision, JUMP_BUFFER_SEC } =
  new Function(`${core}; return { jumpBufferDecision, JUMP_BUFFER_SEC };`)();

assert.ok(JUMP_BUFFER_SEC > 0 && JUMP_BUFFER_SEC <= 0.2, 'buffer window sane');
// No buffer: nothing to do.
assert.equal(jumpBufferDecision(0, true, 0, false, true), 'none');
assert.equal(jumpBufferDecision(-0.01, true, 0, false, true), 'none');
// Airborne above the landing allowance: keep waiting.
assert.equal(jumpBufferDecision(0.1, false, 1.2, false, true), 'wait');
assert.equal(jumpBufferDecision(0.1, false, 0.15, false, true), 'wait');
// Landed, or inside the same 0.14 allowance performJump accepts.
assert.equal(jumpBufferDecision(0.1, true, 0, false, true), 'fire');
assert.equal(jumpBufferDecision(0.1, false, 0.14, false, true), 'fire');
assert.equal(jumpBufferDecision(0.1, false, 0, false, true), 'fire');
// Death or a non-move mode drops the press instead of firing stale.
assert.equal(jumpBufferDecision(0.1, true, 0, true, true), 'drop');
assert.equal(jumpBufferDecision(0.1, true, 0, false, false), 'drop');

// Wiring: airborne press buffers, tick consumes, focus loss and
// death clear, helper exported for tests.
assert.ok(game.includes('inputBuffer: { attack: 0, dash: 0, jump: 0 }'),
  'jump buffer slot exists');
assert.ok(game.includes('if (!fromBuffer) state.inputBuffer.jump = JUMP_BUFFER_SEC;'),
  'airborne press buffers');
assert.ok(game.includes('jumpBufferDecision(state.inputBuffer.jump,'),
  'tick consumes the buffer');
assert.ok(game.includes("if (jumpDecision === 'fire') { state.inputBuffer.jump = 0; performJump(true); }"),
  'landing fires the buffered jump');
assert.ok((game.match(/state\.inputBuffer\.jump = 0;/g) || []).length >= 4,
  'buffer cleared on fire/drop/focus-loss/death');
assert.ok(game.includes('_jumpBufferDecision: jumpBufferDecision'),
  'pure helper exported for tests');
console.log('test-jump-input-buffer: PASS');
