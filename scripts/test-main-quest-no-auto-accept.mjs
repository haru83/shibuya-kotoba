import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const qs = read('game/js/quest-system.js');
const ui = read('game/js/study-ui.js');

// Cycle 563: completing a main must not auto-accept the next main.
// Quests are accepted by talking to the giver NPC (cycle 552);
// auto-accept counted objectives and granted items before the
// intro scene / expression choice.
const start = qs.indexOf('function completeQuest');
const body = qs.slice(start, qs.indexOf('function seedMobDexFromDeck', start));
if (body.includes('state.activeQuests[nextMain.id]')) throw new Error('completeQuest still auto-accepts next main');
if (!body.includes('nextMain = D.QUESTS.find')) throw new Error('nextMain hint missing');
if (!ui.includes('진행 순서 · 의뢰인 대화')) throw new Error('guide still says auto-accept');
if (ui.includes('자동 수주')) throw new Error('stale auto-accept wording in study-ui');
console.log('test-main-quest-no-auto-accept: PASS');
