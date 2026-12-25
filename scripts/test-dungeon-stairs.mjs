// Cycle 424: adjacent-floor stairs both ways; surface return via
// elevator or return-charm item only (user feedback: 5F had elevator
// + down stair + surface pad but no stair back to 4F).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeon = readFileSync(join(root, 'game/js/dungeon-system.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const rpgData = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const m = dungeon.match(/\/\*STAIR-PLAN-CORE-START\*\/([\s\S]*?)\/\*STAIR-PLAN-CORE-END\*\//);
assert.ok(m, 'stairPlanForFloor core present');
const plan = new Function(m[1] + '\nreturn stairPlanForFloor;')();
// Every dungeon: shibuya 20, fushimi/dotonbori/sapporo 15,
// okinawa 12, sumida/meiji 10 = 97 floors.
const dungeons = { shibuya: 20, fushimi: 15, dotonbori: 15, sapporo: 15, okinawa: 12, sumida: 10, meiji: 10 };
let floors = 0;
for (const [id, count] of Object.entries(dungeons)) {
  for (let f = 1; f <= count; f++) {
    floors++;
    const p = plan(f, count);
    if (f === 1) assert.deepEqual(p.up, { kind: 'surface', targetFloor: 0 }, `${id} 1F up=surface`);
    else assert.deepEqual(p.up, { kind: 'floor', targetFloor: f - 1 }, `${id} ${f}F up=${f - 1}F`);
    if (f === count) assert.equal(p.down.kind, 'final', `${id} ${f}F down=final`);
    else assert.deepEqual(p.down, { kind: 'floor', targetFloor: f + 1 }, `${id} ${f}F down=${f + 1}F`);
    // Round trip: down from f then up from f+1 returns to f.
    if (f < count) assert.equal(plan(p.down.targetFloor, count).up.targetFloor, f, `${id} ${f}<->${f + 1} round trip`);
  }
}
assert.equal(floors, 97, '97 floors audited');
// The reported case: shibuya 5F.
assert.equal(plan(5, 20).up.targetFloor, 4, '5F up stair to 4F');
assert.equal(plan(5, 20).down.targetFloor, 6, '5F down stair to 6F');
// Wiring: no surface pad on deep floors.
assert.ok(!dungeon.includes('귀환 출구'), 'surface-return pad labels removed');
for (const token of ['stairPlanForFloor(currentFloor, dDef.floorCount)', "kind: 'dungeon_stairs_up'", 'viaStairsUp', 'stairPlanForFloor,']) {
  assert.ok(dungeon.includes(token), `dungeon token: ${token}`);
}
for (const token of ["it.kind === 'dungeon_stairs_up'", 'viaStairsUp: true', '지상 귀환은 엘리베이터나 귀환의 부적']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
// Elevator surface return already exists and stays.
assert.ok(game.includes('elevator-surface-btn'), 'elevator surface return kept');
// Return-charm portal item.
assert.ok(rpgData.includes("id: 'kikan_fuda'"), 'return charm item defined');
assert.ok(rpgData.includes("effect: 'dungeon_return'"), 'return charm effect');
assert.equal((rpgData.match(/'kikan_fuda'\]/g) || []).length, 7, 'sold in all 7 item shops');
assert.ok(quest.includes("it.effect === 'dungeon_return' && !(opts && opts.inDungeon)"), 'not consumed outside dungeon');
assert.ok(study.includes("res.effect === 'dungeon_return'"), 'bag use returns to surface');
console.log('test-dungeon-stairs: PASS (97 floors)');
