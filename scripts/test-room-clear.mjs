// Cycle 360: G9 dungeon room-clear reward (once per room/floor/day).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
globalThis.KotobaStudy = {
  profile: { farmLog: { dateStr: '', floors: {}, chests: {}, sideQuests: {}, outskirts: {}, rareFloors: {}, bosses: {}, events: {} } },
  saveProfile: () => {}
};
try { eval(readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8')); } catch (e) {}
const Rpg = globalThis.KotobaRpg;
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error(m); };
ok(Rpg && typeof Rpg.claimRoomClear === 'function', 'claim exported');
ok(Rpg.roomClearReward(1, 2).yen === 290, 'floor1 x2 yen');
ok(Rpg.roomClearReward(10, 3).yen === 1110, 'floor10 x3 yen');
ok(Rpg.roomClearReward(0, 0).xp === 4, 'clamped xp');
ok(Rpg.claimRoomClear(3, 'shibuya', 2) === true, 'first claim');
ok(Rpg.claimRoomClear(3, 'shibuya', 2) === false, 'repeat blocked');
ok(Rpg.claimRoomClear(3, 'shibuya', 4) === true, 'per-room key');
ok(Rpg.claimRoomClear(3, 'fushimi', 2) === true, 'per-dungeon key');
ok(Rpg.claimRoomClear(4, 'shibuya', 2) === true, 'per-floor key');
const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
ok(dungeon.includes('function roomClearDecision'), 'pure decision');
ok((dungeon.match(/checkRoomClear\(/g) || []).length >= 4, 'all kill paths wired');
ok(dungeon.includes('inRoom.length < 2'), 'single-mob room no bonus');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
ok((game.match(/onRoomClear: handleDungeonRoomClear/g) || []).length === 3, 'slash/ougi/pet wired');
const study = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
ok(study.includes('rooms: sanitizeCountMap(raw.rooms, 512)'), 'sanitize rooms');
console.log(`test-room-clear PASS (${n} assertions)`);
