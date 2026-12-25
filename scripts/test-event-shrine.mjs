// Cycle 358: G9 dungeon event-room shrine once-per-day blessing.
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
try { eval(readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8')); } catch (e) {}
const Rpg = globalThis.KotobaRpg;
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error(m); };
ok(Rpg && typeof Rpg.claimEventShrine === 'function', 'claim exported');
ok(Rpg.eventShrineReward(1).yen === 720, 'floor1 yen');
ok(Rpg.eventShrineReward(10).yen === 1800, 'floor10 yen');
ok(Rpg.eventShrineReward(0).healPct === 0.3, 'heal pct');
ok(!Rpg.isEventShrineClaimedToday(3, 'shibuya'), 'not claimed yet');
ok(Rpg.claimEventShrine(3, 'shibuya') === true, 'first claim');
ok(Rpg.claimEventShrine(3, 'shibuya') === false, 'repeat blocked');
ok(Rpg.isEventShrineClaimedToday(3, 'shibuya'), 'claimed read');
ok(Rpg.claimEventShrine(3, 'fushimi') === true, 'per-dungeon key');
ok(Rpg.claimEventShrine(4, 'shibuya') === true, 'per-floor key');
const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
ok(dungeon.includes("r.role === 'event'"), 'event room spawn');
ok(dungeon.includes('dungeon_event_shrine'), 'interact kind');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
ok(game.includes("it.kind === 'dungeon_event_shrine'"), 'game handler');
console.log(`test-event-shrine PASS (${n} assertions)`);
