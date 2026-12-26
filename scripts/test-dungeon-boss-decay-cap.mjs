// Cycle 618: village dungeon final-boss decayed repeats were uncapped
// (x0.4 yen/XP on every re-kill). First clear full, two decayed
// repeats, then no reward; per dungeon+floor.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
globalThis.KotobaStudy = {
  profile: { farmLog: { dateStr: '', floors: {}, chests: {}, sideQuests: {}, outskirts: {}, rareFloors: {}, bosses: {}, events: {}, rooms: {} } },
  saveProfile: () => {}
};
const src = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
try { eval(src); } catch (e) { /* later init may need DOM; exports checked below */ }
const Rpg = globalThis.KotobaRpg;
let n = 0;
const ok = (cond, msg) => { n++; if (!cond) throw new Error(msg); };

ok(Rpg.DUNGEON_BOSS_DECAY_PER_DAY === 2, 'decay cap exported = 2');
const tiers = [0, 1, 2, 3, 9].map((k) => Rpg.bossRewardDecision(k));
ok(tiers[0].tier === 'full' && tiers[0].mult === 1 && tiers[0].stamps && tiers[0].items, 'first full');
ok(tiers[1].tier === 'decay' && tiers[1].mult > 0 && tiers[1].mult < 1 && !tiers[1].stamps && !tiers[1].items, 'repeat 1 decay');
ok(tiers[2].tier === 'decay' && tiers[2].mult === tiers[1].mult, 'repeat 2 decay');
ok(tiers[3].tier === 'none' && tiers[3].mult === 0 && !tiers[3].stamps && !tiers[3].items, 'repeat 3 none');
ok(tiers[4].tier === 'none' && tiers[4].mult === 0, 'repeat 9 none');
ok(Rpg.bossRewardDecision(undefined).tier === 'full', 'undefined first');
ok(Rpg.bossRewardDecision(-3).tier === 'full', 'negative clamped');

// Claim sequence on one boss: full, decay, decay, none, none.
const seq = Array.from({ length: 5 }, () => Rpg.claimBossReward('sapporo', 15));
ok(seq.map((c) => c.tier).join(',') === 'full,decay,decay,none,none', 'claim sequence capped');
ok(seq[3].mult === 0 && seq[4].mult === 0, 'exhausted pays x0');
// A different dungeon boss still starts at full the same day.
ok(Rpg.claimBossReward('fushimi', 15).tier === 'full', 'other dungeon independent');
ok(globalThis.KotobaStudy.profile.farmLog.bosses['sapporo:15'] === 5, 'kills still counted');

// game.js wiring: exhausted note on all boss toasts, x0 scaling kept.
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
ok(game.includes("bossClaim.tier === 'none'"), 'exhausted branch read');
ok((game.match(/\$\{bossRewardNote\}/g) || []).length === 7, 'note on 6 village + generic toasts');
ok(game.includes('오늘 던전 보스 보상은 다 받았어요'), 'exhausted copy');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
ok(en.includes("today's dungeon boss rewards are all claimed"), 'en exhausted copy');

console.log(`test-dungeon-boss-decay-cap: ${n} assertions PASS`);
