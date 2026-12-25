// Cycle 468: daily postbox letter celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const quest = readFileSync(join(root, 'game/js/quest-system.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*POSTBOX-LETTER-VFX-CORE-START\*\/([\s\S]*?)\/\*POSTBOX-LETTER-VFX-CORE-END\*\//);
assert.ok(m, 'postboxLetterVfxPlan core present');
const plan = new Function(m[1] + '\nreturn postboxLetterVfxPlan;')();
assert.equal(plan({}).show, false, 'already-today / empty stays quiet');
const plain = plan({ opened: true });
assert.ok(plain.show && !plain.grand && !plain.arrowRain && plain.bursts === 2 && plain.color === '#e63946', 'plain letter postbox red');
const oneWord = plan({ opened: true, wordFound: true, postalCollected: 3, postalTotal: 6 });
assert.ok(oneWord.show && !oneWord.grand && oneWord.bursts === 2, 'single word stays regular');
const both = plan({ opened: true, wordFound: true, postalAdded: true, postalCollected: 4, postalTotal: 6 });
assert.ok(both.grand && both.arrowRain && both.bursts === 3 && both.color === '#e9b44c', 'both words grand');
const complete = plan({ opened: true, postalAdded: true, postalCollected: 6, postalTotal: 6 });
assert.ok(complete.grand && complete.postalComplete, 'postal set completion grand');
const a = audio.match(/\/\*POSTBOX-LETTER-CORE-START\*\/([\s\S]*?)\/\*POSTBOX-LETTER-CORE-END\*\//);
assert.ok(a, 'postboxLetterPlan core present');
const splan = new Function(a[1] + '\nreturn postboxLetterPlan;')();
assert.ok(splan(false).claps >= 12 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function postboxLetterSound(grand)', 'postboxLetter: postboxLetterSound', '_postboxLetterPlan: postboxLetterPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnPostboxLetterVfx(detail, prop)', "spawnMomentVfx(plan, 'postbox-letter')",
  'spawnPostboxLetterVfx(res.letter, prop)',
  "const px = typeof plan.x === 'number' ? plan.x : state.player.x;"]) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((game.match(/spawnPostboxLetterVfx\(res\.letter, prop\)/g) || []).length, 1, 'single call site');
assert.ok(quest.includes('letter: { opened: true, wordFound: !!word,'), 'quest exposes letter detail');
assert.ok(en.includes('"편지 도착!": "Letter arrived!"'), 'en letter label');
console.log('test-postbox-letter-vfx: PASS');
