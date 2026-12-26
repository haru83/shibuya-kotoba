// Cycle 569: queued celebrations flush on the LAST modal close,
// not the first. A lesson opened from the phone learn tab stacks
// the encounter dialog over the phone sheet; closing the lesson
// used to play the diary/codex/deck/quest celebration behind the
// still-open phone (heard, never seen).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

const m = game.match(/\/\*MODAL-FLUSH-CORE-START\*\/([\s\S]*?)\/\*MODAL-FLUSH-CORE-END\*\//);
assert.ok(m, 'queuedVfxFlushDecision core present');
const decide = new Function(m[1] + '\nreturn queuedVfxFlushDecision;')();
assert.equal(decide({ dialogOpen: false, phoneOpen: false }), 'flush');
assert.equal(decide({ dialogOpen: true, phoneOpen: false }), 'defer');
assert.equal(decide({ dialogOpen: false, phoneOpen: true }), 'defer',
  'phone still open under a closed lesson dialog defers');
assert.equal(decide({ dialogOpen: true, phoneOpen: true }), 'defer');
assert.equal(decide({}), 'flush');
assert.equal(decide(null), 'flush');

// Every queued-celebration flush carries the defer guard, and the
// guard runs before the pending plan is consumed (deferral must
// not drop the celebration).
const flushNames = [...game.matchAll(/function (flush(?!All)\w+Vfx)\(\) \{/g)]
  .map((x) => x[1]);
assert.equal(flushNames.length, 26, '26 queued flush functions');
for (const name of flushNames) {
  const start = game.indexOf(`function ${name}() {`);
  const body = game.slice(start, game.indexOf('\n  }', start));
  const guard = body.indexOf('if (celebrationModalOpen()) return;');
  assert.ok(guard >= 0, `${name} defers while a modal remains`);
  assert.ok(guard < body.indexOf('= null;'),
    `${name} guard precedes pending consumption`);
}

// flushAllQueuedVfx covers every flush (including the six the old
// closePhone list omitted: meal/omikuji/ema/time-word/consumable/
// level-test), and closePhone routes through it.
const allStart = game.indexOf('function flushAllQueuedVfx() {');
const allBody = game.slice(allStart, game.indexOf('\n  }', allStart));
for (const name of flushNames) {
  assert.ok(allBody.includes(`${name}();`), `flushAll covers ${name}`);
}
const phoneStart = game.indexOf('function closePhone() {');
const phoneBody = game.slice(phoneStart,
  game.indexOf('function openPhone(tab) {', phoneStart));
assert.ok(phoneBody.includes('flushAllQueuedVfx();'),
  'closePhone flushes through flushAllQueuedVfx');
assert.ok(!/    flush(?!All)\w+Vfx\(\);/.test(phoneBody),
  'closePhone keeps no partial flush list');

// Any native dialog close re-attempts the flush a tick later, so
// close handlers that restore mode/HUD or open the next layer
// (phone, zone) run first and the guard sees the final stack.
assert.ok(game.includes("document.addEventListener('close', (e) => {"),
  'dialog close listener registered');
assert.ok(game.includes("e.target.tagName === 'DIALOG'"),
  'only native dialog closes retrigger');
assert.ok(game.includes('setTimeout(flushAllQueuedVfx, 0);'),
  'flush deferred past close handlers');

// Reproduction anchor: phone learn rows open the lesson dialog
// without closing the phone first (the stacked-modal path).
assert.ok(ui.includes("learnQueryAll(scope, '.btn-open-diary')"),
  'phone diary row binding present');
assert.ok(ui.includes('if (d) openDiaryModal(d);'),
  'diary lesson opens over the phone sheet');

console.log('test-modal-close-vfx-flush: PASS');
