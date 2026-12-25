// Cycle 350: G9 dungeon boss reward repeat-farm decay.
// Loads quest-system.js with minimal stubs; asserts first clear of
// the day pays full and repeats decay without stamps/items, per
// dungeon+floor, and the log survives in the study profile shape.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
globalThis.KotobaStudy = {
  profile: { farmLog: { dateStr: '', floors: {}, chests: {}, sideQuests: {}, outskirts: {}, rareFloors: {}, bosses: {} } },
  saveProfile: () => {}
};
const src = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
try { eval(src); } catch (e) { /* later init may need DOM; exports checked below */ }
const Rpg = globalThis.KotobaRpg;
let n = 0;
const ok = (cond, msg) => { n++; if (!cond) throw new Error(msg); };

ok(Rpg && typeof Rpg.claimBossReward === 'function', 'claimBossReward exported');
ok(typeof Rpg.bossRewardDecision === 'function', 'bossRewardDecision exported');
const d0 = Rpg.bossRewardDecision(0);
ok(d0.firstToday && d0.mult === 1 && d0.stamps && d0.items, 'first full');
const d1 = Rpg.bossRewardDecision(1);
ok(!d1.firstToday && d1.mult < 1 && !d1.stamps && !d1.items, 'repeat decay');
ok(Rpg.bossRewardDecision(undefined).firstToday, 'undefined first');

const c1 = Rpg.claimBossReward('fushimi', 15);
ok(c1.firstToday && c1.mult === 1, 'fushimi first');
const c2 = Rpg.claimBossReward('fushimi', 15);
ok(!c2.firstToday && c2.mult === d1.mult && !c2.items, 'fushimi repeat');
const c3 = Rpg.claimBossReward('sumida', 10);
ok(c3.firstToday, 'other dungeon independent');
const c4 = Rpg.claimBossReward('shibuya', 10);
const c5 = Rpg.claimBossReward('shibuya', 20);
ok(c4.firstToday && c5.firstToday, 'shibuya floors independent');
ok(globalThis.KotobaStudy.profile.farmLog.bosses['fushimi:15'] === 2, 'log counted');

// game.js wiring: all six village boss branches scale by claim (cycle 379 meiji).
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
ok((game.match(/bossClaim\.mult/g) || []).length === 12, 'xp/yen scaled x6');
ok((game.match(/bossClaim\.items/g) || []).length === 6, 'items gated x6');
ok((game.match(/bossClaim\.stamps/g) || []).length === 6, 'stamps gated x6');
// study-engine sanitize keeps bosses.
const study = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
ok(study.includes('bosses: sanitizeCountMap(raw.bosses, 64)'), 'sanitize bosses');

console.log(`test-boss-reward: ${n} assertions PASS`);
