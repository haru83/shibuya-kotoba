#!/usr/bin/env node
// Cycle 579 (UI audit P2-3/P2-4): the NPC quest dialogue (cycle 552)
// shipped Korean-only chrome — English players saw 부탁 들어주기 /
// 보고하고 보상 받기 / 의뢰인과의 대화 untranslated, and giver names
// stayed Korean. Board rows for available/done quests showed a
// meaningless 0/N (or N/N) objective count.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const rpg = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');

// English pack carries every NPC quest dialogue string.
for (const key of ['부탁 들어주기', '보고하고 보상 받기', '의뢰인과의 대화',
  '이야기 듣기', '이야기는 여기까지예요.', '의뢰인에게 안내']) {
  assert.ok(en.includes(`"${key}":`), `en key: ${key}`);
  assert.ok(ui.includes(key), `ui uses: ${key}`);
}
// Every quest giver name has an English entry.
const givers = [...new Set([...rpg.matchAll(/giverName: '([^']+)'/g)].map((m) => m[1]))];
assert.ok(givers.length >= 15, `giver count ${givers.length}`);
for (const g of givers) assert.ok(en.includes(`"${g}":`), `en giver: ${g}`);

// Board rows: progress count only for active quests; available rows
// name the giver instead of 0/N.
assert.ok(ui.includes("e.section === 'active' && objs.length ? `${curSum}/${reqSum}` : ''"),
  'progress only on active rows');
assert.ok(ui.includes("e.section === 'available' ? (q.giverName || '') : ''"),
  'available rows name the giver');
assert.ok(!ui.includes("objs.length ? `${doneN}/${objs.length}` : ''].filter"),
  'old unconditional count gone');
for (const key of ['이미 목표를 갖춰 수주 즉시 완료할 수 있어요.', '즉시 완료 가능']) {
  assert.ok(en.includes(`"${key}":`), `en key: ${key}`);
}
// NPC dialogue card parity: TTS, hint, reward/consume preview.
assert.ok(ui.includes('btn-npc-q-tts'), 'npc card tts button');
assert.ok(ui.includes("querySelectorAll('.btn-npc-q-tts')"), 'npc tts binding');
assert.ok(ui.includes('완료 시 모은 재료가 소모돼요.'), 'consume note on npc card');
console.log('test-quest-dialogue-en-board-rows PASS');
