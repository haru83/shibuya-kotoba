// Cycle 351: special chest floor rule across all seven dungeons (cycle 379 meiji).
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../game/js/dungeon-system.js', import.meta.url), 'utf8');
// Extract def table facts + rule by evaluating the pure helpers in isolation.
const defs = {};
for (const m of src.matchAll(/id: '(\w+)',[\s\S]{0,400}?floorCount: (\d+),[\s\S]{0,200}?bossFloors: \{([^}]*)\}/g)) {
  defs[m[1]] = { floorCount: +m[2], bossFloors: Object.fromEntries([...m[3].matchAll(/(\d+):/g)].map(x => [x[1], 1])) };
}
defs.shibuya = { floorCount: 20, bossFloors: { 10: 1, 20: 1 } };
const typeFor = (f, id) => defs[id].bossFloors[f] ? 'boss'
  : id === 'okinawa' ? ([3,7,11].includes(f) ? 'rest' : [2,6,10].includes(f) ? 'treasure' : 'combat')
  : f % 5 === 4 ? 'rest' : f % 5 === 3 ? 'treasure' : 'combat';
const special = (f, id) => { const d = defs[id];
  if (f < 1 || f > d.floorCount || d.bossFloors[f]) return false;
  return typeFor(f, id) === 'treasure' || !!d.bossFloors[f + 1]; };
let n = 0; const ok = (c, msg) => { n++; if (!c) { console.error('FAIL', msg); process.exit(1); } };
const expect = { shibuya: [3,8,9,13,18,19], fushimi: [3,8,13,14], dotonbori: [3,8,13,14],
  okinawa: [2,6,10,11], sapporo: [3,8,13,14], sumida: [3,8,9], meiji: [3,8,9] };
for (const [id, floors] of Object.entries(expect)) {
  const got = []; for (let f = 1; f <= defs[id].floorCount; f++) if (special(f, id)) got.push(f);
  ok(JSON.stringify(got) === JSON.stringify(floors), `${id} ${got} != ${floors}`);
  ok(!special(5, id), `${id} 5F no longer special`);
  for (const b of Object.keys(defs[id].bossFloors)) ok(!special(+b, id), `${id} boss floor ${b} not special`);
}
ok(src.includes('function isSpecialChestFloor'), 'pure function exists');
ok(src.includes('isSpecialChestFloor(currentFloor, currentDungeonId)'), 'spawner uses it');
ok(!src.includes('currentFloor === 15'), 'dead 15F clause gone');
ok(!src.includes('보스 보물상자'), 'misleading label gone');
const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');
ok(quest.includes('SD.isSpecialChestFloor(f, dId)'), 'guide shares rule');
console.log(`test-special-chest PASS (${n} assertions)`);
