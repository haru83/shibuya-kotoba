// Cycle 622: chest/shrine/room-clear are once-per-floor-per-day
// claims, but only chest yen obeyed the floor-revisit farmMult.
// Chest XP/stamp/items and shrine/room yen/XP paid in full on an
// exhausted floor. All currency surfaces now scale by farmMult.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
let n = 0;
const ok = (cond, msg) => { n++; if (!cond) throw new Error(msg); };

function extract(name) {
  const m = quest.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`));
  ok(!!m, `${name} shipped`);
  return eval(`(${m[0].replace(`function ${name}`, 'function')})`);
}
const scaleFloorReward = extract('scaleFloorReward');
const chestItemPlan = extract('chestItemPlan');

// Behaviour: full / decayed / exhausted tiers.
let r = scaleFloorReward({ yen: 1000, xp: 25, stamps: 1 }, 1);
ok(r.yen === 1000 && r.xp === 25 && r.stamps === 1 && r.tier === 'full', 'full tier pays all');
r = scaleFloorReward({ yen: 1000, xp: 25, stamps: 1 }, 0.4);
ok(r.yen === 400 && r.xp === 10 && r.stamps === 0 && r.tier === 'decay', 'decayed tier x0.4, no stamp');
r = scaleFloorReward({ yen: 1000, xp: 25, stamps: 1 }, 0);
ok(r.yen === 0 && r.xp === 0 && r.stamps === 0 && r.tier === 'none', 'exhausted floor pays nothing');
r = scaleFloorReward({ yen: 720, xp: 15 }, undefined);
ok(r.yen === 720 && r.xp === 15, 'missing mult defaults full');
r = scaleFloorReward({ yen: 720, xp: 15 }, -1);
ok(r.yen === 0 && r.xp === 0, 'negative mult clamped to 0');
r = scaleFloorReward(null, 1);
ok(r.yen === 0 && r.xp === 0 && r.stamps === 0, 'missing reward pays nothing');

ok(chestItemPlan(true, 1).mainQty === 3 && chestItemPlan(true, 1).bonusQty === 1, 'special full: 3+bonus');
ok(chestItemPlan(false, 1).mainQty === 1 && chestItemPlan(false, 1).bonusQty === 0, 'normal full: 1');
ok(chestItemPlan(true, 0.4).mainQty === 1 && chestItemPlan(true, 0.4).bonusQty === 0, 'decayed: 1, no bonus');
ok(chestItemPlan(true, 0).mainQty === 0 && chestItemPlan(true, 0).bonusQty === 0, 'exhausted: no items');

// Wiring: shrine/room helpers take mult; game passes live farmMult.
ok(quest.includes('function eventShrineReward(floor, mult)'), 'shrine reward takes mult');
ok(quest.includes('function roomClearReward(floor, mobCount, mult)'), 'room reward takes mult');
ok(quest.includes('scaleFloorReward,'), 'helper exported');
ok(quest.includes('chestItemPlan,'), 'item plan exported');
ok(game.includes('roomClearReward(floor, mobCount, farmMult)'), 'room caller passes farmMult');
ok(game.includes('eventShrineReward(floor, farmMult)'), 'shrine caller passes farmMult');
ok(game.includes('scaleFloorReward({ xp: 25, stamps: 1 }, farmMult)'), 'chest xp/stamp scaled');
ok(game.includes('chestItemPlan(!!it.special, farmMult)'), 'chest items scaled');
ok(!game.includes('awardReward({ xp: 25, stamps: 1, yen: yenBonus })'), 'no unscaled chest award remains');
ok((game.match(/오늘 이 층 보상은 다 받았어요/g) || []).length >= 4, 'exhausted toasts on all surfaces');

console.log(`test-chest-shrine-room-decay: ${n} assertions PASS`);
