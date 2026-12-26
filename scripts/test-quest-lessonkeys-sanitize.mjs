import { readFileSync } from 'node:fs';
const quest = readFileSync(new URL('../game/js/quest-system.js', import.meta.url), 'utf8');

// Cycle 588: sanitizeState must preserve the conversation dedupe set,
// otherwise the same NPC lesson counts again after a reload and a
// 2-NPC conversation quest can be filled by one NPC.
for (const needle of [
  'const lessonKeys = cleanStateIdList(q.lessonKeys, 128);',
  'lessons: Math.max(cleanStateCount(q.lessons, 100000), lessonKeys.length),',
  'lessonKeys,',
  'lessons: 0, lessonKeys: [], visitedShops: {}',
  'if (qState.lessonKeys.includes(lessonKey)) continue;',
]) {
  if (!quest.includes(needle)) throw new Error(`quest-system missing: ${needle}`);
}
console.log('test-quest-lessonkeys-sanitize: PASS');
