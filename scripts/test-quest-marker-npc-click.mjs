import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = read('game/js/game.js');
const ui = read('game/js/study-ui.js');
const interior = read('game/js/interior-system.js');
const need = [
  [game, 'function questTalkFor(it)', 'quest talk gate'],
  [game, 'ui.openNpcQuestModal(shop)', 'NPC tap opens quest talk'],
  [game, "qt.ready ? '報告' : '依頼'", 'context label promises quest talk'],
  [ui, 'function openNpcQuestModal(shop, lazyIntent)', 'focused quest talk modal'],
  [ui, 'openNpcQuestModal,', 'modal exported'],
  [ui, 'refreshMarkers();', 'marker refresh after accept/report'],
  [interior, 'function questMarkHtml(shopId)', 'live marker helper'],
  [interior, 'mark !== (n.questMark || \'\')', 'marker updates without re-entry'],
];
for (const [src, needle, label] of need) {
  if (!src.includes(needle)) throw new Error(`missing ${label}: ${needle}`);
}
// Quest talk must be intercepted before the lesson branch.
const questAt = game.indexOf('ui.openNpcQuestModal(shop)');
const lessonAt = game.indexOf("if (it.refId && (it.type === 'keigo' || it.type === 'anime'))", questAt);
if (!(questAt > 0 && lessonAt > questAt)) throw new Error('quest talk does not precede lesson');
console.log('test-quest-marker-npc-click: PASS');
