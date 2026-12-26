#!/usr/bin/env node
// Cycle 608: a chest quiz queued twice (double-tap during lazy UI
// load, or a second tap while the first quiz defers behind an open
// dialog, cycle 604) paid the chest reward twice — onSuccess only
// re-set the claimed flag via noteChestOpened. The reward now goes
// through an atomic claimChest before paying, like the shrine, and
// a stale interact target cannot reopen a claimed chest.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const quest = read('game/js/quest-system.js');
const game = read('game/js/game.js');
const en = read('game/js/locales/en.js');

// --- Behaviour: extracted claimChest/isChestClaimedToday ---
const start = quest.indexOf('function isChestClaimedToday(');
const end = quest.indexOf('// Cycle 350', start);
assert.ok(start >= 0 && end > start, 'chest claim segment found');
const make = new Function(`
  const log = { chests: {} };
  function farmLog() { return log; }
  function farmFloorKey(floor, dungeonId) { return (dungeonId || 'shibuya') + ':' + floor; }
  const window = { KotobaStudy: { saveProfile() {} } };
  ${quest.slice(start, end)}
  return { claimChest, isChestClaimedToday, noteChestOpened, log };
`);
{
  const { claimChest, isChestClaimedToday } = make();
  assert.equal(isChestClaimedToday(3, 'shibuya'), false);
  assert.equal(claimChest(3, 'shibuya'), true, 'first queued success claims');
  assert.equal(claimChest(3, 'shibuya'), false, 'second queued success refused');
  assert.equal(isChestClaimedToday(3, 'shibuya'), true);
  assert.equal(claimChest(3, 'fushimi'), true, 'other dungeon same floor independent');
  assert.equal(claimChest(4, 'shibuya'), true, 'other floor independent');
}
{
  // Legacy noteChestOpened (older save path) still blocks a claim.
  const { claimChest, noteChestOpened } = make();
  noteChestOpened(5, 'shibuya');
  assert.equal(claimChest(5, 'shibuya'), false, 'noted chest cannot be re-claimed');
}

// --- Wiring: claim before paying, stale target refused ---
const segStart = game.indexOf("if (it.kind === 'dungeon_chest')");
const seg = game.slice(segStart, game.indexOf("if (it.kind === 'dungeon_event_shrine')", segStart));
assert.ok(segStart >= 0 && seg.length > 0, 'chest interact segment found');
assert.ok(seg.includes('isChestClaimedToday(quizFloor, dId)'), 'stale target guard present');
const claimAt = seg.indexOf('claimChest(floor, dId)');
const payAt = seg.indexOf('Study.awardReward');
assert.ok(claimAt >= 0 && payAt > claimAt, 'claim runs before awardReward');
assert.ok(seg.includes("if (!claimed) { showToast('오늘 이 층의 보물상자는 이미 열었습니다.'); return; }"),
  'unclaimed second success pays nothing');
assert.ok(quest.includes('    claimChest,\n'), 'claimChest exported');
assert.ok(en.includes('"오늘 이 층의 보물상자는 이미 열었습니다."'), 'en label present');
console.log('test-chest-claim-once: OK');
