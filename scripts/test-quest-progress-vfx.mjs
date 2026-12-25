// Cycle 430: quest clue-found / delivery-success celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*QUEST-PROGRESS-VFX-CORE-START\*\/([\s\S]*?)\/\*QUEST-PROGRESS-VFX-CORE-END\*\//);
assert.ok(m, 'questProgressVfxPlan core present');
const plan = new Function(m[1] + '\nreturn questProgressVfxPlan;')();
assert.equal(plan('bogus').show, false);
assert.equal(plan().show, false);
const clue = plan('clue');
assert.ok(clue.show && !clue.delivery && !clue.arrowRain && clue.bursts === 2);
const delivery = plan('delivery');
assert.ok(delivery.show && delivery.delivery && delivery.arrowRain && delivery.bursts === 3);
assert.ok(delivery.circleSize > clue.circleSize && delivery.color !== clue.color);
const a = audio.match(/\/\*QUEST-PROGRESS-CORE-START\*\/([\s\S]*?)\/\*QUEST-PROGRESS-CORE-END\*\//);
assert.ok(a, 'questProgressPlan core present');
const splan = new Function(a[1] + '\nreturn questProgressPlan;')();
assert.ok(splan(true).claps > splan(false).claps && splan(true).delivery);
assert.ok(splan(false).durationMs < splan(true).durationMs);
for (const token of ['function questProgressSound(delivery)', 'questProgress: questProgressSound', '_questProgressPlan: questProgressPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnQuestProgressVfx(plan)', "spawnMomentVfx(plan, 'quest-progress')",
  "spawnQuestProgressVfx(questProgressVfxPlan('clue'))",
  "spawnQuestProgressVfx(questProgressVfxPlan('delivery'))"]) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((game.match(/spawnQuestProgressVfx\(questProgressVfxPlan/g) || []).length, 2, 'clue+delivery call sites only');
assert.ok(en.includes('"단서 발견!": "Clue found!"'));
assert.ok(en.includes('"배달 성공!": "Delivery complete!"'));
console.log('test-quest-progress-vfx: PASS');
