// Cycle 482: quest-accept celebration VFX + applause.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*QUEST-ACCEPT-VFX-CORE-START\*\/([\s\S]*?)\/\*QUEST-ACCEPT-VFX-CORE-END\*\//);
assert.ok(m, 'questAcceptVfxPlan core present');
const plan = new Function(m[1] + '\nreturn questAcceptVfxPlan;')();

const main = plan({ chain: 'main' });
assert.ok(main.show && main.grand && main.arrowRain && main.bursts === 3, 'main grand');
assert.equal(main.color, '#e9b44c');
const side = plan({ chain: 'side' });
assert.ok(side.show && !side.grand && !side.arrowRain && side.bursts === 2, 'side amber');
const repeat = plan({ chain: 'side', repeat: true });
assert.ok(repeat.show && repeat.bursts === 1 && !repeat.arrowRain, 'repeat muted');
assert.ok(repeat.circleSize < side.circleSize, 'repeat smaller');
assert.equal(plan({ chain: 'nope' }).show, false);
assert.equal(plan({}).show, false);
assert.equal(plan(null).show, false);

for (const token of [
  "spawnMomentVfx(plan, 'quest-accept')",
  "window.addEventListener('kotoba:quest-accept'",
  'pendingQuestAcceptVfx = plan',
  'flushQuestAcceptVfx();',
  '_questAcceptVfxPlan: questAcceptVfxPlan',
  'Sound.questAccept(plan.chain, plan.grand)'
]) assert.ok(game.includes(token), `game wiring: ${token}`);

// Single dispatch site, in manual acceptQuest after save; the
// auto-accept in completeQuest must not dispatch.
assert.equal(quest.split("new CustomEvent('kotoba:quest-accept'").length - 1, 1,
  'one accept dispatch site');
assert.ok(quest.indexOf('function acceptQuest') <
  quest.indexOf("new CustomEvent('kotoba:quest-accept'") &&
  quest.indexOf("new CustomEvent('kotoba:quest-accept'") <
  quest.indexOf('function completeQuest'), 'dispatch inside acceptQuest');

const a = audio.match(/\/\*QUEST-ACCEPT-CORE-START\*\/([\s\S]*?)\/\*QUEST-ACCEPT-CORE-END\*\//);
assert.ok(a, 'questAcceptPlan core present');
const splan = new Function(a[1] + '\nreturn questAcceptPlan;')();
assert.ok(splan('main', true).claps > splan('side', false).claps, 'grand more applause');
assert.equal(splan('nope', false).known, false);
for (const token of ['function questAcceptSound(chain, grand)',
  'questAccept: questAcceptSound', '_questAcceptPlan: questAcceptPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const label of ['Main quest accepted!', 'Quest accepted!']) {
  assert.ok(en.includes(`: "${label}"`), 'en label: ' + label);
}
console.log('test-quest-accept-vfx: PASS');
