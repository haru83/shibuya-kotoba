// Cycle 429: dungeon boss defeat celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*BOSS-DEFEAT-VFX-CORE-START\*\/([\s\S]*?)\/\*BOSS-DEFEAT-VFX-CORE-END\*\//);
assert.ok(m, 'bossDefeatVfxPlan core present');
const plan = new Function(m[1] + '\nreturn bossDefeatVfxPlan;')();
assert.equal(plan({ defeated: false, dungeonId: 'shibuya', floor: 20 }).show, false);
assert.equal(plan({ defeated: true, dungeonId: 'shibuya', floor: 0 }).show, false);
const mid = plan({ defeated: true, dungeonId: 'shibuya', floor: 10, firstToday: true });
assert.ok(mid.show && !mid.final && !mid.grand && mid.arrowRain && mid.bursts === 3);
const final = plan({ defeated: true, dungeonId: 'shibuya', floor: 20, firstToday: true });
assert.ok(final.final && final.grand && final.arrowRain && final.bursts === 4 && final.color === '#e9b44c');
for (const [dungeonId, floor] of [['fushimi',15],['dotonbori',15],['okinawa',12],['sapporo',15],['sumida',10],['meiji',10]]) {
  assert.ok(plan({ defeated: true, dungeonId, floor, firstToday: true }).grand, `${dungeonId} final grand`);
}
const repeat = plan({ defeated: true, dungeonId: 'shibuya', floor: 20, firstToday: false });
assert.ok(repeat.final && repeat.repeat && !repeat.grand && !repeat.arrowRain && repeat.bursts === 2);
const a = audio.match(/\/\*BOSS-DEFEAT-CORE-START\*\/([\s\S]*?)\/\*BOSS-DEFEAT-CORE-END\*\//);
assert.ok(a, 'bossDefeatPlan core present');
const splan = new Function(a[1] + '\nreturn bossDefeatPlan;')();
assert.ok(splan(false, true).claps < splan(false, false).claps);
assert.ok(splan(true, false).claps > splan(false, false).claps && splan(true, false).grand);
for (const token of ['function bossDefeatSound(grand, repeat)', 'bossDefeat: bossDefeatSound', '_bossDefeatPlan: bossDefeatPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnBossDefeatVfx(plan)', "spawnMomentVfx(plan, 'boss-defeat')", 'spawnBossDefeatVfx(bossDefeatVfxPlan({']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((game.match(/spawnBossDefeatVfx\(bossDefeatVfxPlan/g) || []).length, 2, 'dungeon boss + overlord funnel calls (cycle 437)');
assert.ok(!game.includes("if (def.isBoss || def.isGolden) spawnCelebrationVfx('boss')"), 'no duplicate generic boss VFX');
assert.ok(en.includes('"보스 격파!": "Boss defeated!"'));
assert.ok(en.includes('"던전 완전 제패!": "Dungeon conquered!"'));
console.log('test-boss-defeat-vfx: PASS');
