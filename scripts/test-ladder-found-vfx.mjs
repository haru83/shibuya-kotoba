// Cycle 436: dungeon stair-discovery celebration VFX + sound wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*LADDER-FOUND-VFX-CORE-START\*\/([\s\S]*?)\/\*LADDER-FOUND-VFX-CORE-END\*\//);
assert.ok(m, 'ladderFoundVfxPlan core present');
const plan = new Function(m[1] + '\nreturn ladderFoundVfxPlan;')();
assert.equal(plan(1).show, false, 'no discovery below floor 2');
assert.equal(plan(undefined).show, false);
const shallow = plan(3), deep = plan(10), exit = plan(21);
assert.ok(shallow.show && !shallow.arrowRain && shallow.bursts === 2, 'shallow stair celebrates modestly');
assert.ok(deep.grand && deep.arrowRain && deep.bursts === 3, 'deep floor stair is grand');
assert.ok(exit.exit && exit.grand && exit.arrowRain, 'conquest exit is grand');
assert.ok(deep.circleSize > shallow.circleSize && deep.roseSize > shallow.roseSize);

const a = audio.match(/\/\*LADDER-FOUND-CORE-START\*\/([\s\S]*?)\/\*LADDER-FOUND-CORE-END\*\//);
assert.ok(a, 'ladderFoundPlan core present');
const splan = new Function(a[1] + '\nreturn ladderFoundPlan;')();
assert.ok(splan(10).claps > splan(3).claps && splan(21).grand);
assert.ok(splan(3).claps >= 8, 'even a shallow stair gets applause');

for (const token of [
  'function ladderFoundSound(nextFloor)', 'ladderFound: ladderFoundSound',
  '_ladderFoundPlan: ladderFoundPlan'
]) assert.ok(audio.includes(token), `audio token: ${token}`);

for (const token of [
  'function handleLadderFound(nextFloor)',
  "spawnMomentVfx(plan, 'ladder-found')",
  'if (Sound.ladderFound) Sound.ladderFound(plan.next); else Sound.reward();'
]) assert.ok(game.includes(token), `game token: ${token}`);
assert.equal((game.match(/onLadderFound: handleLadderFound,/g) || []).length, 3,
  'slash/ougi/pet paths share one handler');
assert.ok(!game.includes('층 계단 출현!'), 'soundless ougi toast replaced');
assert.ok(en.includes('"계단 발견!": "Stairs found!"'), 'en floating label');
assert.ok(en.includes('"제패 출구 개방!": "Conquest exit open!"'), 'en exit label');
console.log('test-ladder-found-vfx: PASS');
