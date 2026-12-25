// Cycle 417: dungeon chest + shrine blessing VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const m = game.match(/function dungeonRewardVfxPlan\([^)]*\) \{[\s\S]*?\n  \}\n  let pendingDungeonRewardVfx/);
assert.ok(m, 'dungeonRewardVfxPlan present');
const plan = new Function(m[0].replace(/\n  let pendingDungeonRewardVfx$/, '') + '\nreturn dungeonRewardVfxPlan;')();

// Special chest: grand gold + arrow rain, largest.
const special = plan({ kind: 'chest', special: true });
assert.equal(special.show, true);
assert.equal(special.grand, true);
assert.equal(special.arrowRain, true);
assert.equal(special.color, '#e9b44c');
// Plain chest: warm amber, no arrow rain, smaller than special.
const plain = plan({ kind: 'chest' });
assert.equal(plain.show, true);
assert.equal(plain.grand, true);
assert.equal(plain.arrowRain, true);
assert.equal(plain.applause, true);
assert.ok(plain.confetti >= 48 && special.confetti > plain.confetti);
assert.ok(plain.bursts >= 3 && special.bursts > plain.bursts);
assert.equal(plain.color, '#ffd166');
assert.ok(plain.circleSize < special.circleSize, 'plain smaller than special');
assert.equal(plan({ kind: 'chest', special: false }).applause, true);
// Shrine blessing: teal heal, no arrow rain.
const shrine = plan({ kind: 'shrine' });
assert.equal(shrine.show, true);
assert.equal(shrine.grand, false);
assert.equal(shrine.arrowRain, false);
assert.equal(shrine.color, '#2ec4b6');
// Unknown / missing kind stays quiet.
for (const detail of [{}, null, { kind: 'fountain' }, { kind: 1 }]) {
  assert.equal(plan(detail).show, false);
  assert.equal(plan(detail).arrowRain, false);
}

for (const token of [
  "spawnMomentVfx(plan, 'dungeon-reward')",
  "window.addEventListener('kotoba:dungeon-reward'",
  'pendingDungeonRewardVfx = plan',
  "dlg.addEventListener('close', flushDungeonRewardVfx)",
  'flushDungeonRewardVfx();',
  '_dungeonRewardVfxPlan: dungeonRewardVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
// Exactly two dispatch sites: chest success (with special flag) and
// shrine success (after the already-claimed guard).
assert.equal(game.split("new CustomEvent('kotoba:dungeon-reward'").length - 1, 2,
  'exactly two dispatch sites');
assert.ok(game.includes("detail: { kind: 'chest', special: !!it.special }"),
  'chest dispatch carries special flag');
assert.ok(game.includes("detail: { kind: 'shrine' }"), 'shrine dispatch present');
const shrineBlock = game.slice(game.indexOf("title: '언령 제단 축복 퀴즈'"));
assert.ok(shrineBlock.indexOf('오늘 이 층의 축복은 이미 받았습니다')
  < shrineBlock.indexOf('kotoba:dungeon-reward'),
  'shrine dispatch after already-claimed guard');
const chestBlock = game.slice(game.indexOf("it.kind === 'dungeon_chest'"));
assert.ok(chestBlock.indexOf('markChestOpened') < chestBlock.indexOf('kotoba:dungeon-reward'),
  'chest dispatch after markChestOpened');
console.log('test-dungeon-reward-vfx: PASS');
