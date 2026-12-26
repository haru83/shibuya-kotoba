// Cycle 620: dungeon-floor revisit and outskirts decayed tiers were
// uncapped (x0.4 forever; gather nodes kept paying 1 item), and
// (farmMult || 1) would have turned a 0 multiplier back into full XP.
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
try { eval(readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8')); } catch (e) { /* guide needs D */ }
const src = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
try { eval(src); } catch (e) { /* later init may need DOM; exports checked below */ }
const Rpg = globalThis.KotobaRpg;
let n = 0;
const ok = (cond, msg) => { n++; if (!cond) throw new Error(msg); };

ok(Rpg.DUNGEON_FLOOR_DECAY_VISITS === 4, 'floor decay cap exported = 4');
ok(Rpg.OUTSKIRTS_DECAY_PER_DAY === 5, 'outskirts decay cap exported = 5');
// Floor visits: 1 full, 2-5 decayed, 6+ nothing.
ok(Rpg.farmMultForVisits(0) === 1 && Rpg.farmMultForVisits(1) === 1, 'first visit full');
ok(Rpg.farmMultForVisits(2) > 0 && Rpg.farmMultForVisits(2) < 1, 'visit 2 decayed');
ok(Rpg.farmMultForVisits(5) === Rpg.farmMultForVisits(2), 'visit 5 still decayed');
ok(Rpg.farmMultForVisits(6) === 0 && Rpg.farmMultForVisits(99) === 0, 'visit 6+ exhausted');
// Boss/side-quest decay lookup (visits=2) unchanged.
ok(Rpg.farmMultForVisits(2) === 0.4, 'shared decay rate unchanged');

// Outskirts sequence per species: 5 full, 5 decayed, then 0.
const seq = Array.from({ length: 12 }, () => Rpg.noteOutskirtsFarm('mob', 'slime'));
ok(seq.slice(0, 5).every((m) => m === 1), 'outskirts first 5 full');
ok(seq.slice(5, 10).every((m) => m === 0.4), 'outskirts next 5 decayed');
ok(seq[10] === 0 && seq[11] === 0, 'outskirts exhausted pays x0');
ok(Rpg.noteOutskirtsFarm('mob', 'tanuki') === 1, 'other species independent');
ok(Rpg.noteOutskirtsFarm('node', 'slime') === 1, 'node kind independent');

// Guide read model reflects exhausted state.
const guide = Rpg.getOutskirtsGuide();
const slime = guide.mobs.find((m) => m.mobId === 'slime');
ok(slime.exhausted && !slime.decayed && slime.decayLeft === 0, 'guide exhausted row');
ok(guide.decayPerDay === 5 && guide.exhaustedCount === 1, 'guide decay/exhausted counts');

// Wiring: exhausted gather pays no item; farmMult 0 pays no XP/purified.
const out = readFileSync(join(root, 'game', 'js', 'outskirts-system.js'), 'utf8');
ok(out.includes('const gatherQty = gatherMult === 0 ? 0'), 'exhausted gather qty 0');
ok(out.includes('if (gatherQty > 0 && window.KotobaRpg)'), 'recordGather skipped at qty 0');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
ok(!/\(farmMult \|\| 1\)/.test(game.replace('// (farmMult || 1) turned 0 back into full XP.', '')),
  'no (farmMult || 1) XP resurrection');
ok((game.match(/farmMult === 0 \? 0/g) || []).length >= 5, 'all kill surfaces guard x0');
ok(game.includes('오늘 이 층 보상은 다 받았어요'), 'exhausted floor toast copy');
ok(game.includes('채집 보상은 다 받았어요'), 'exhausted gather toast copy');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
ok(ui.includes('x.exhaustedNext'), 'floor guide exhausted badge');
ok(ui.includes('보상 완료, 내일 다시'), 'forest guide exhausted quota text');

console.log(`test-floor-outskirts-decay-cap: ${n} assertions PASS`);
