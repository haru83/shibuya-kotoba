#!/usr/bin/env node
// Cycle 705: NPC quest accept/complete/guide/story buttons had no
// ghost-click guard. The context button opens the shop on
// pointerdown, so the opening tap's click could accept a quest
// (no abandon path) or complete one and consume its materials;
// a double-tap after completing could accept the next quest
// rendered in the same spot.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

assert.equal(study.split('bindQuizOptionGhostGuard(b, questRenderedAt)').length - 1, 4,
  'accept/guide/story/complete wirings');
assert.equal(study.split('if (!ghostGuard(e)) return; // cycle 705').length - 1, 4,
  'cycle 705 guard checks');
assert.ok(study.includes('const questRenderedAt = performance.now();'),
  'timestamp captured per bind/render');
// Each guarded selector is immediately followed by its guard wiring.
for (const sel of ['btn-npc-q-accept', 'btn-npc-q-guide', 'btn-npc-q-story', 'btn-npc-q-complete']) {
  const i = study.indexOf(`querySelectorAll('.${sel}')`);
  assert.ok(i >= 0, sel);
  assert.ok(study.slice(i, i + 220).includes('bindQuizOptionGhostGuard(b, questRenderedAt)'),
    `${sel} guard wiring`);
}
console.log('test-npc-quest-ghost-click: PASS');
