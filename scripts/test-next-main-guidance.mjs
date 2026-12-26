#!/usr/bin/env node
// Cycle 578 (UI audit P1-1/P1-2): with dialogue-only quest accept
// (cycle 576), a new player had no pointer to the first giver and
// the one-shot first-guide flag was spent on an empty toast.
// The pill/GPS now guide to the next main giver; village/road/
// interior slash swings instead of silently doing nothing; the
// snack is not consumed at full HP/SP.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const rpg = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// Next-main guidance wiring.
assert.ok(game.includes('function nextMainQuest()'), 'nextMainQuest helper');
assert.ok(game.includes("q.chain === 'main' && q.giverShopId"), 'main giver filter');
assert.ok(game.includes('if (!tracked && !next) return; // do not spend the one-shot flag'),
  'first-guide flag not spent empty');
assert.ok(game.includes('[새 부탁] ${next.giverName'), 'pill guidance');
assert.ok(game.includes('에게 말 걸기'), 'waypoint guidance label');
assert.ok(game.includes('nextMainQuest()) updateQuestPill(tracked)'), 'tick refresh');
// Accepting stays dialogue-only: guidance never accepts a quest.
assert.ok(!/nextMainQuest\(\)[^;]*acceptQuest/.test(game), 'guidance must not auto-accept');

// Slash swings wherever the player can move.
assert.ok(game.includes('if (!isMoveActionMode()) return;'), 'slash move-mode gate');
assert.ok(!game.includes("state.mode !== 'world' && state.mode !== 'boss' && state.mode !== 'outskirts' && state.mode !== 'dungeon') return;"),
  'old silent slash guard gone');

// Snack full guard + actual heal in toast.
assert.ok(game.includes('state.hp >= state.maxHp && state.sp >= state.maxSp'), 'snack full guard');
assert.ok(game.includes('HP +${snackHealHp}'), 'snack actual heal toast');

// Stale hint + costume unequip label.
assert.ok(rpg.includes('오키나와 거리 NPC들에게'), 'okinawa hint street NPCs');
assert.ok(!rpg.includes('상점 안팎 NPC'), 'stale hint gone');
assert.ok(ui.includes("착용 중 ${ico('check')} · 해제"), 'shop costume unequip label');

// English pack carries the new guidance strings.
for (const key of ['[새 부탁] ${next.giverName', 'HP와 SP가 이미 가득해요.',
  '오키나와 거리 NPC들에게 말을 걸고']) {
  assert.ok(en.includes(key), `en key: ${key}`);
}
console.log('test-next-main-guidance PASS');
