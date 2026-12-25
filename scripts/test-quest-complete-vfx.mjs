// Cycle 416: quest completion VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const data = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');

const m = game.match(/function questCompleteVfxPlan\([^)]*\) \{[\s\S]*?\n  \}\n  let pendingQuestCompleteVfx/);
assert.ok(m, 'questCompleteVfxPlan present');
const plan = new Function(m[0].replace(/\n  let pendingQuestCompleteVfx$/, '') + '\nreturn questCompleteVfxPlan;')();

// Main story: grand gold + arrow rain; ending quest is the largest.
const main = plan({ chain: 'main' });
assert.equal(main.show, true);
assert.equal(main.grand, true);
assert.equal(main.arrowRain, true);
assert.equal(main.color, '#e9b44c');
const ending = plan({ chain: 'main', ending: true });
assert.ok(ending.circleSize > main.circleSize, 'ending larger than main');
assert.ok(ending.roseSize > main.roseSize, 'ending rose larger');
assert.equal(ending.arrowRain, true);
// Side quest: warm amber, no arrow rain.
const side = plan({ chain: 'side' });
assert.equal(side.show, true);
assert.equal(side.grand, false);
assert.equal(side.arrowRain, false);
assert.equal(side.color, '#ffd166');
assert.ok(side.circleSize < main.circleSize, 'side smaller than main');
// Decayed same-day repeat: muted and small, never grand, even main.
for (const chain of ['main', 'side']) {
  const d = plan({ chain, decayed: true, ending: true });
  assert.equal(d.show, true);
  assert.equal(d.grand, false, `${chain} decayed not grand`);
  assert.equal(d.arrowRain, false, `${chain} decayed no arrow rain`);
  assert.equal(d.color, '#adb5bd');
  assert.ok(d.circleSize < side.circleSize, 'decayed smallest');
}
// Unknown / missing chain stays quiet.
for (const detail of [{}, null, { chain: 'daily' }, { chain: 1 }]) {
  assert.equal(plan(detail).show, false);
  assert.equal(plan(detail).arrowRain, false);
}
// Quest data really uses only main/side chains.
const chains = [...data.matchAll(/chain: '(\w+)'/g)].map((x) => x[1]);
assert.ok(chains.includes('main') && chains.includes('side'), 'both chains exist');
assert.ok(chains.every((c) => c === 'main' || c === 'side'), 'no unknown chain');

for (const token of [
  "spawnMomentVfx(plan, 'quest-complete')",
  "window.addEventListener('kotoba:quest-complete'",
  'pendingQuestCompleteVfx = plan',
  "dlg.addEventListener('close', flushQuestCompleteVfx)",
  'flushQuestCompleteVfx();',
  '_questCompleteVfxPlan: questCompleteVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
// Exactly one dispatch site, inside completeQuest's success path,
// after rewards/state save and after both early-return guards.
assert.equal(quest.split("new CustomEvent('kotoba:quest-complete'").length - 1, 1,
  'exactly one dispatch site');
const complete = quest.slice(quest.indexOf('function completeQuest'));
assert.ok(complete.indexOf('진행 중인 퀘스트가 아닙니다') < complete.indexOf('kotoba:quest-complete'),
  'dispatch after not-active guard');
assert.ok(complete.indexOf('목표를 아직 달성하지 못했습니다') < complete.indexOf('kotoba:quest-complete'),
  'dispatch after not-ready guard');
assert.ok(complete.indexOf('save();') < complete.indexOf('kotoba:quest-complete'),
  'dispatch after save');
console.log('test-quest-complete-vfx: PASS');
