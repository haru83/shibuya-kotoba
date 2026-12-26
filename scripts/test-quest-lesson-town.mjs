import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const rpg = read('game/js/rpg-data.js');
const quest = read('game/js/quest-system.js');
const ui = read('game/js/study-ui.js');
const game = read('game/js/game.js');

// Every conversation objective names its town; none is town-less.
const lessonObjectives = [...rpg.matchAll(/\{ kind: 'lesson'[^}]*\}/g)].map((m) => m[0]);
if (!lessonObjectives.length) throw new Error('no lesson objectives found');
for (const obj of lessonObjectives) {
  if (!/town: '[a-z]+'/.test(obj)) throw new Error(`lesson objective without town: ${obj}`);
}
if (!rpg.includes("{ kind: 'lesson', count: 2, town: 'shibuya' }")) throw new Error('s4 town missing');
if (!rpg.includes("{ kind: 'lesson', count: 2, town: 'okinawa' }")) throw new Error('okinawa town missing');

// Counting requires a matching town; no town (note/codex/diary) = no count.
if ((game.split("questTown: 'shibuya',").length - 1) < 2) throw new Error('venue questTown missing');
for (const needle of [
  'function recordLessonCompleted(lessonKey, town, opts) {',
  'if (!town) return;',
  "o.kind === 'lesson' && o.town === town",
]) {
  if (!quest.includes(needle)) throw new Error(`quest-system missing: ${needle}`);
}

// Only NPC-conversation modals pass a town; diary never records.
if (!ui.includes('recordLessonCompleted(`${completionKind}:${lesson.id}`, opts && opts.questTown, { wrongCount: quizWrongCount })')) {
  throw new Error('keigo modal does not pass questTown');
}
if (!ui.includes('recordLessonCompleted(`quotes:${quote.id}`, opts && opts.questTown, { wrongCount: animeWrongCount })')) {
  throw new Error('anime modal does not pass questTown');
}
if (ui.includes('diaries:${diary.id}`)')) throw new Error('diary still records a lesson completion');
if (!ui.includes('function openAnimeModal(quote, onClose, opts)')) throw new Error('openAnimeModal opts missing');

// Game derives the town from where the NPC stands (village shop
// interiors via shopReturn) and passes it on every NPC lesson path.
for (const needle of [
  'const questTown = cameFromInterior',
  'state.shopReturn.zone',
  'openKeigoModal(npc.customLesson, onDone, npcLessonOpts)',
  'openKeigoModal(lesson, onDone, npcLessonOpts)',
  'openAnimeModal(quote, onDone, npcLessonOpts)',
  'const npcLessonOpts = {',
  "openKeigoModal(lesson, () => restore(false), {",
  "openAnimeModal(q, restore, {",
]) {
  if (!game.includes(needle)) throw new Error(`game missing: ${needle}`);
}
// Ticket kiosks are not town conversations: they pass no questTown.
for (const line of game.split('\n')) {
  if (line.includes('TICKET_LESSON') && line.includes('questTown')) {
    throw new Error(`ticket lesson passes questTown: ${line.trim()}`);
  }
}
console.log(`test-quest-lesson-town: PASS (${lessonObjectives.length} lesson objectives, all town-scoped)`);
