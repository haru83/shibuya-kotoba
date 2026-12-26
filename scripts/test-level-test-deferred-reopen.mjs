#!/usr/bin/env node
// Cycle 632: deferred reopen revalidation. openLevelTest waited on
// deferred datasets then reopened unconditionally, popping over an
// NPC dialogue/shop/map opened meanwhile or over the death modal,
// and double taps queued two reopens. The NPC lesson dataset wait
// in game.js likewise opened after the conversation was left
// (lessonOpenGate only revalidates on deferral retries).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// --- behavior: reopen decision ---
const start = ui.indexOf('function levelTestReopenDecision(s)');
assert.ok(start > 0, 'decision exists');
const end = ui.indexOf('\n  function openLevelTest(deferred)', start);
assert.ok(end > start, 'decision bounded');
const decide = new Function(ui.slice(start, end) + '\nreturn levelTestReopenDecision;')();
assert.equal(decide(null), 'open', 'no state probe still opens');
assert.equal(decide({}), 'open', 'clear surface opens');
assert.equal(decide({ dead: true }), 'drop-silent', 'death drops silently');
assert.equal(decide({ dead: true, encounterOpen: true }), 'drop-silent', 'death wins over occupant');
assert.equal(decide({ encounterOpen: true }), 'drop-toast', 'NPC dialogue occupant blocks');
assert.equal(decide({ rpgOpen: true }), 'drop-toast', 'shop/hub occupant blocks');
assert.equal(decide({ mapOpen: true }), 'drop-toast', 'map occupant blocks');

// --- wiring: single pending load + deferred gate ---
for (const token of [
  'let levelTestLoadPending = false;',
  'if (levelTestLoadPending) return;',
  'levelTestLoadPending = true;',
  'levelTestLoadPending = false;',
  'openLevelTest(true);',
  'if (deferred && levelTestDialog.open) return;',
  'const decision = levelTestReopenDecision({'
]) assert.ok(ui.includes(token), 'wired: ' + token);
assert.ok(!ui.includes("Study.ensureData('grammar', 'idioms', 'keigo').then(() => openLevelTest());"),
  'unconditional level-test reopen gone');
// In-dialog retry still re-renders while open.
assert.ok(ui.includes("addEventListener('click', () => openLevelTest())"),
  'retry button unchanged');

// --- wiring: NPC lesson dataset wait revalidates ---
assert.ok(game.includes('if (state.dead || !npcLessonOpts.isStillValid()) return;'),
  'NPC lesson stale drop wired');
assert.ok(!game.includes('Study.ensureData(need).then(openLesson);'),
  'unconditional NPC lesson open gone');

console.log('test-level-test-deferred-reopen: PASS');
