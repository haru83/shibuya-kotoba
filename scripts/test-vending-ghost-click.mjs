#!/usr/bin/env node
// Cycle 711: vending drink buy / word rows had no ghost-click
// guard. The context button opens the modal on pointerdown, so
// the opening tap's click could buy an unchosen drink (spend yen,
// drink on the spot); a double-tap after buying re-renders the
// list in the same spot and could buy the next drink too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

assert.equal(study.split('bindQuizOptionGhostGuard(b, vendingRenderedAt)').length - 1, 2,
  'vending word/buy wirings');
assert.equal(study.split('if (!ghostGuard(e)) return; // cycle 711').length - 1, 2,
  'cycle 711 guard checks');
assert.ok(study.includes('const vendingRenderedAt = performance.now();'),
  'timestamp captured per render');
for (const sel of ['btn-vending-word', 'btn-vending-buy']) {
  const i = study.indexOf(`querySelectorAll('.${sel}')`);
  assert.ok(i >= 0, sel);
  assert.ok(study.slice(i, i + 260).includes('bindQuizOptionGhostGuard(b, vendingRenderedAt)'),
    `${sel} guard wiring`);
}
console.log('test-vending-ghost-click: PASS');
