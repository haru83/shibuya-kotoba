// Cycle 383: dungeon entry/stairs/elevator VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const m = game.match(/function dungeonTransitionVfxPlan\(opts\) \{[\s\S]*?\n  \}\n  function spawnDungeonTransitionVfx/);
assert.ok(m, 'pure plan function present');
const planFn = new Function(m[0].replace(/\n  function spawnDungeonTransitionVfx$/, '') + '\nreturn dungeonTransitionVfxPlan;')();

const entry = planFn({ floor: 1, accent: 0x7dd3fc });
assert.equal(entry.kind, 'entry');
assert.equal(entry.color, '#7dd3fc');
assert.equal(entry.rose, true);
assert.equal(entry.sector, false);

const stairs = planFn({ fromDungeon: true, floor: 6, accent: 0xffd166 });
assert.equal(stairs.kind, 'stairs');
assert.equal(stairs.floor, 6);
assert.ok(stairs.circleSize < entry.circleSize, 'stairs effect is subtler than entry');

const elevator = planFn({ fromDungeon: true, viaElevator: true, floor: 10, accent: 0x8fc79b });
assert.equal(elevator.kind, 'elevator');
assert.equal(elevator.sector, true);
assert.equal(elevator.rose, false, 'elevator arrival stays light');

const boss = planFn({ fromDungeon: true, floor: 20, isBossFloor: true, accent: 0x7dd3fc });
assert.equal(boss.color, '#ff4d4d');
assert.equal(boss.sector, true);
assert.equal(boss.rose, true);
assert.ok(boss.circleSize > stairs.circleSize);

const fallback = planFn({ floor: 'x', accent: 'nope' });
assert.equal(fallback.floor, 1);
assert.equal(fallback.color, '#7dd3fc');

for (const token of [
  "const fromDungeon = state.mode === 'dungeon' && state.dungeonId === dungeonId",
  'spawnDungeonTransitionVfx(dungeonTransitionVfxPlan({',
  "old.__meta !== 'dungeon-transition'",
  "_dungeonTransitionVfxPlan: dungeonTransitionVfxPlan"
]) assert.ok(game.includes(token), `wiring token: ${token}`);
console.log('test-dungeon-transition-vfx: PASS');
