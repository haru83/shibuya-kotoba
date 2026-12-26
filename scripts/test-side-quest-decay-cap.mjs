// Cycle 619: same-day side-quest repeats decayed x0.4 forever.
// First completion full, two decayed repeats, then no reward; per quest.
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

ok(Rpg.SIDE_QUEST_DECAY_PER_DAY === 2, 'decay cap exported = 2');
const tiers = [0, 1, 2, 3, 9].map((k) => Rpg.sideQuestRewardDecision(k));
ok(tiers[0].tier === 'full' && tiers[0].mult === 1 && tiers[0].stamps && tiers[0].items, 'first full');
ok(tiers[1].tier === 'decay' && tiers[1].mult > 0 && tiers[1].mult < 1 && !tiers[1].stamps && !tiers[1].items, 'repeat 1 decay');
ok(tiers[2].tier === 'decay' && tiers[2].mult === tiers[1].mult, 'repeat 2 decay');
ok(tiers[3].tier === 'none' && tiers[3].mult === 0 && !tiers[3].stamps && !tiers[3].items, 'repeat 3 none');
ok(tiers[4].tier === 'none' && tiers[4].mult === 0, 'repeat 9 none');
ok(Rpg.sideQuestRewardDecision(undefined).tier === 'full', 'undefined first');
ok(Rpg.sideQuestRewardDecision(-3).tier === 'full', 'negative clamped');

// Claim sequence on one quest: full, decay, decay, none, none.
const def = { id: 'v_asakusa_souvenir', chain: 'side' };
const seq = Array.from({ length: 5 }, () => Rpg.claimSideQuestReward(def));
ok(seq.map((c) => c.tier).join(',') === 'full,decay,decay,none,none', 'claim sequence capped');
ok(seq[3].mult === 0 && seq[4].mult === 0, 'exhausted pays x0');
// A different quest still starts at full the same day.
ok(Rpg.claimSideQuestReward({ id: 'v_kyoto_latte', chain: 'side' }).tier === 'full', 'other quest independent');
// Main quests are never decayed or recorded.
ok(Rpg.claimSideQuestReward({ id: 'm1', chain: 'main' }).tier === 'full', 'main always full');
ok(!globalThis.KotobaStudy.profile.farmLog.sideQuests.m1, 'main not recorded');
ok(globalThis.KotobaStudy.profile.farmLog.sideQuests.v_asakusa_souvenir === 5, 'completions still counted');

// Wiring: preview exhausted state, x0 XP/purification, exhausted copy.
ok(src.includes('exhaustedNext: nextDecision.tier'), 'preview exhausted flag');
ok(src.includes('const paidXp = questRewardExhausted ? 0'), 'exhausted XP floor removed');
ok(src.includes('purified: questRewardExhausted ? 0'), 'exhausted purification removed');
ok(src.includes('오늘 퀘스트 보상은 다 받았어요'), 'exhausted completion copy');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
ok(ui.includes('pv.exhaustedNext'), 'preview exhausted note wired');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
ok(en.includes("today's Quest rewards are all claimed"), 'en exhausted copy');

console.log(`test-side-quest-decay-cap: ${n} assertions PASS`);
