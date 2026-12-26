// Cycle 623: poodle lucky-star special paid bonus yen on every
// special hit with no daily cap / farmMult, minting yen forever
// against a tanky target. Bounded to 20 paid hits per day.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
let n = 0;
const ok = (cond, msg) => { n++; if (!cond) throw new Error(msg); };

ok(engine.includes('const PET_LUCKY_YEN_HITS_PER_DAY = 20;'), 'cap constant 20');
ok(engine.includes('petLucky: 0'), 'sanitize default petLucky');
ok(engine.includes("'codexQuiz', 'petLucky']"), 'sanitize keeps petLucky');
ok(engine.includes('claimPetLuckyYen,'), 'helper exported');
ok(engine.includes('PET_LUCKY_YEN_HITS_PER_DAY,'), 'cap exported');

// Behaviour: extract claimPetLuckyYen with stubbed slot claim.
const m = engine.match(/function claimPetLuckyYen\([^)]*\) \{[\s\S]*?\n  \}/);
ok(!!m, 'claimPetLuckyYen shipped');
let used = 0;
const PET_LUCKY_YEN_HITS_PER_DAY = 20;
const claimRewardSlot = (kind, cap) => { ok(kind === 'petLucky', 'slot kind'); used++; return used <= cap; };
const rewardSlotCount = () => used;
const claimPetLuckyYen = eval(`(${m[0].replace('function claimPetLuckyYen', 'function')})`);

let r = claimPetLuckyYen(0);
ok(r.tier === 'none' && r.yen === 0 && used === 0, 'zero bonus claims no slot');
r = claimPetLuckyYen(-5);
ok(r.yen === 0 && used === 0, 'negative bonus claims no slot');
r = claimPetLuckyYen(48.9);
ok(r.tier === 'full' && r.yen === 48 && r.left === 19, 'first hit pays floored bonus');
for (let i = 0; i < 19; i++) r = claimPetLuckyYen(72);
ok(r.tier === 'full' && r.yen === 72 && r.left === 0, '20th hit still pays');
r = claimPetLuckyYen(72);
ok(r.tier === 'none' && r.yen === 0 && r.left === 0, '21st hit pays nothing');
r = claimPetLuckyYen(72);
ok(r.yen === 0, 'cap stays exhausted');

// Wiring: game claims before minting; no direct uncapped mint.
ok(game.includes('Study.claimPetLuckyYen(skill.bonusYen)'), 'game claims lucky yen');
ok(game.includes('Study.profile.yen += lucky.yen'), 'game mints claimed amount only');
ok(!game.includes('Study.profile.yen += skill.bonusYen'), 'no uncapped mint remains');
ok(ui.includes('럭키 ¥ 하루 20회'), 'guide states daily cap');

console.log(`test-pet-lucky-yen-cap: ${n} assertions PASS`);
