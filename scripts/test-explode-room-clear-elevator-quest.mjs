// Cycle 587: self-destruct room-clear + m4 elevator objective.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let n = 0; const ok = (c, m) => { n++; if (!c) throw new Error(m); };
const dungeon = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const boom = dungeon.indexOf("'爆発!'");
ok(boom > 0, 'explode path exists');
ok(dungeon.slice(boom, boom + 500).includes('checkRoomClear(m, callbacks)'), 'explode clears room');
const data = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
ok(data.includes("kind: 'floor', floor: 5, elevator: true"), 'm4 elevator objective');
const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');
ok(quest.includes('state.unlockedElevators.includes(obj.floor)'), 'unlock required');
ok(quest.includes('엘리베이터 봉인 해제하기'), 'seal guidance text');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
ok(en.includes('Break the seal on the Dungeon Floor'), 'en synced');
console.log(`test-explode-room-clear-elevator-quest PASS (${n} assertions)`);
