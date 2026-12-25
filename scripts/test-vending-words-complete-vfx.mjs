// Cycle 479: street-vending word set completion reward + celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*VENDING-WORDS-COMPLETE-VFX-CORE-START\*\/([\s\S]*?)\/\*VENDING-WORDS-COMPLETE-VFX-CORE-END\*\//);
assert.ok(m, 'vendingWordsCompleteVfxPlan core present');
const plan = new Function(m[1] + '\nreturn vendingWordsCompleteVfxPlan;')();
assert.equal(plan({}).show, false, 'missing detail quiet');
assert.equal(plan({ collected: 7, total: 8 }).show, false, 'partial set quiet');
assert.equal(plan({ collected: 8, total: 0 }).show, false, 'empty set quiet');
const done = plan({ collected: 8, total: 8 });
assert.ok(done.show && done.grand && done.arrowRain && done.bursts === 3
  && done.color === '#38bdf8', 'completion grand vending blue');
const a = audio.match(/\/\*VENDING-WORDS-COMPLETE-CORE-START\*\/([\s\S]*?)\/\*VENDING-WORDS-COMPLETE-CORE-END\*\//);
assert.ok(a, 'vendingWordsCompletePlan core present');
const splan = new Function(a[1] + '\nreturn vendingWordsCompletePlan;')();
assert.ok(splan(8).grand && splan(8).coins === 8 && splan(8).claps >= 20, 'eight-coin applause');
assert.equal(splan(0).coins, 0, 'no coins for empty set');
for (const token of ['function vendingWordsCompleteSound(total)',
  'vendingWordsComplete: vendingWordsCompleteSound',
  '_vendingWordsCompletePlan: vendingWordsCompletePlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ["window.addEventListener('kotoba:vending-words-complete'",
  'function spawnVendingWordsCompleteVfx(plan)',
  'flushVendingWordsCompleteVfx();']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.ok(engine.includes('function claimVendingWordCompletion(collected, total)'), 'engine claim present');
assert.ok(engine.includes('if (all <= 0 || got < all) return false;'), 'partial set cannot claim');
assert.ok(engine.includes('if (r.menuRewarded) return false;'), 'one-time claim');
assert.equal((engine.match(/kotoba:vending-words-complete/g) || []).length, 1,
  'single dispatch site');
assert.ok(engine.includes('claimVendingWordCompletion,'), 'engine exports claim');
assert.ok(ui.includes('function maybeClaimVendingWords()'), 'ui claim helper');
assert.ok((ui.match(/maybeClaimVendingWords\(\)/g) || []).length >= 3,
  'claim checked on register and on dialog open');
assert.ok(en.includes('"자판기 단어 완성!": "Vending-machine words complete!"'), 'en label');
console.log('test-vending-words-complete-vfx: PASS');
