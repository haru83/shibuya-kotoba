#!/usr/bin/env node
// Cycle 610: dungeon quiz targets went stale between tap and open.
// The quiz opener defers behind an open dialog / lazy load (cycle
// 604), so a double-queued chest/shrine quiz still opened after the
// first success claimed today's reward -- solving it only earned
// the already-claimed toast. The shrine also lacked the chest's
// stale-target pre-check (cycle 608), and the elevator trusted its
// spawn-time it.unlocked snapshot: a queued seal quiz re-ran the
// 3 questions on an already-unlocked elevator and re-toasted the
// permanent unlock. isStillValid now re-checks claimed/unlocked
// live state, the shrine pre-checks like the chest, the elevator
// checks live progress, and unlock success honours the changed flag.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const game = read('game/js/game.js');
const quest = read('game/js/quest-system.js');
const en = read('game/js/locales/en.js');

// --- Behaviour: extracted unlockElevator changed flag ---
const start = quest.indexOf('function unlockElevator(');
const end = quest.indexOf('function recordDungeonBossDefeated(', start);
assert.ok(start >= 0 && end > start, 'unlockElevator segment found');
const make = new Function(`
  const entries = { shibuya: { unlockedElevators: [1] }, fushimi: { unlockedElevators: [1] } };
  const state = { unlockedElevators: [1] };
  const DUNGEON_LIMITS = { shibuya: { maxFloor: 20 }, fushimi: { maxFloor: 15 } };
  function normalizeDungeonKey(id) { return id || 'shibuya'; }
  function ensureDungeonProgressEntry(id) { return entries[id]; }
  let saves = 0;
  function save() { saves++; }
  ${quest.slice(start, end)}
  return { unlockElevator, entries, state, saves: () => saves };
`);
{
  const { unlockElevator, entries, saves } = make();
  assert.equal(unlockElevator(5, 'shibuya'), true, 'first queued success unlocks');
  assert.equal(unlockElevator(5, 'shibuya'), false,
    'second queued success reports no change (no re-toast)');
  assert.deepEqual(entries.shibuya.unlockedElevators, [1, 5]);
  assert.equal(unlockElevator(5, 'fushimi'), true, 'other dungeon independent');
  assert.equal(unlockElevator(99, 'shibuya'), false, 'out-of-range floor refused');
  assert.equal(saves(), 2, 'save only on actual change');
}

// --- Wiring: live re-checks at tap time and quiz-open time ---
const chestSeg = game.slice(game.indexOf("if (it.kind === 'dungeon_chest')"),
  game.indexOf("if (it.kind === 'dungeon_event_shrine')"));
assert.ok(chestSeg.includes('isChestClaimedToday(quizFloor, dId)),'),
  'chest quiz-open re-checks claimed state');

const shrineSeg = game.slice(game.indexOf("if (it.kind === 'dungeon_event_shrine')"),
  game.indexOf("if (it.kind === 'dungeon_elevator')"));
assert.ok(shrineSeg.indexOf('isEventShrineClaimedToday(quizFloor, dId)')
  < shrineSeg.indexOf('openDungeonQuizModal'),
  'shrine stale target refused before opening the quiz');
assert.ok(shrineSeg.includes('isEventShrineClaimedToday(quizFloor, dId)),'),
  'shrine quiz-open re-checks claimed state');

const elevStart = game.indexOf("if (it.kind === 'dungeon_elevator')");
const elevSeg = game.slice(elevStart,
  game.indexOf("if (it.kind === 'zone_portal'", elevStart));
assert.ok(elevSeg.includes('const elevatorLiveUnlocked = () =>'),
  'elevator live-unlocked helper present');
assert.ok(elevSeg.includes('if (it.unlocked || elevatorLiveUnlocked())'),
  'stale elevator snapshot falls through to live progress');
assert.ok(elevSeg.includes('&& !elevatorLiveUnlocked()'),
  'queued seal quiz does not open once unlocked');
assert.ok(elevSeg.includes("if (!changed) { showToast('이미 해금된 엘리베이터예요.'); return; }"),
  'no-change unlock success does not re-toast permanent unlock');
assert.ok(elevSeg.indexOf('if (!changed)') < elevSeg.indexOf('spawnElevatorUnlockVfx'),
  'unlock VFX only on actual change');
assert.ok(en.includes('"이미 해금된 엘리베이터예요."'), 'en label present');
console.log('test-dungeon-quiz-stale-target: OK');
