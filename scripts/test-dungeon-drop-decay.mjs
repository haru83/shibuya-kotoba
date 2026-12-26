// Cycle 621: dungeon item drops ignored the floor-revisit farmMult
// that yen/XP obeyed, so exhausted floors paid full-rate items.
// Mob/extra/breakable chances now scale by farmMult; golden/wisp
// rares (once per floor per day) stay guaranteed.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
let n = 0;
const ok = (cond, msg) => { n++; if (!cond) throw new Error(msg); };
const near = (a, b) => Math.abs(a - b) < 1e-9;

// Behaviour: eval the pure helper exactly as shipped.
const m = src.match(/function dungeonDropChance\(baseChance, dropMult, mult\) \{[\s\S]*?\n  \}/);
ok(!!m, 'dungeonDropChance shipped');
const dungeonDropChance = eval(`(${m[0].replace('function dungeonDropChance', 'function')})`);
ok(near(dungeonDropChance(0.65, 1, 1), 0.65), 'first visit full rate');
ok(near(dungeonDropChance(0.65, 1, 0.4), 0.26), 'decayed visit x0.4');
ok(dungeonDropChance(0.65, 1, 0) === 0, 'exhausted floor pays no item');
ok(dungeonDropChance(1.0, 1, 0) === 0, 'guaranteed boss drop also exhausted');
ok(near(dungeonDropChance(0.5, 1.6, 1), 0.8), 'dropMult still applies');
ok(dungeonDropChance(0.9, 2, 1) === 1, 'chance capped at 1');
ok(near(dungeonDropChance(0.65, undefined, undefined), 0.65), 'missing mults default full');
ok(dungeonDropChance(0.65, 1, -1) === 0, 'negative mult clamped to 0');
ok(dungeonDropChance(undefined, 1, 1) === 0, 'missing base pays nothing');

// Wiring: every kill surface + extra + breakables scaled, no raw roll left.
ok(!src.includes('dropChance * stats.dropMult'), 'no unscaled mob drop roll remains');
ok((src.match(/rollMobDrop\(m, stats\)/g) || []).length === 2, 'slash+ougi use rollMobDrop');
ok(src.includes('rollMobDrop(targetMob, stats)'), 'pet kill uses rollMobDrop');
ok((src.match(/rollExtraDrop\((?:m|targetMob)\.def, stats, (?:m|targetMob)\)/g) || []).length === 3,
  'extra drop scaled on 3 surfaces');
ok(src.includes("dungeonDropChance(0.12, 1, farmMult)"), 'prop drop scaled');
ok(src.includes("dungeonDropChance(0.44, 1, farmMult)"), 'pot drop scaled');
ok(src.includes('dungeonDropChance(0.42, stats.dropMult, farmMult)'), 'ore drop scaled');
ok(src.includes('const mult = mob.golden ? 1 : farmMult;'), 'golden/wisp exempt (once/day)');
ok(src.includes('dungeonDropChance,'), 'helper exported for audit');

console.log(`test-dungeon-drop-decay: ${n} assertions PASS`);
