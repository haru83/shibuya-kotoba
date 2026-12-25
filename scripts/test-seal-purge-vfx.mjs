// Cycle 438: seal purge completion celebration wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*SEAL-PURGE-VFX-CORE-START\*\/([\s\S]*?)\/\*SEAL-PURGE-VFX-CORE-END\*\//);
assert.ok(m, 'sealPurgeVfxPlan core present');
const plan = new Function(m[1] + '\nreturn sealPurgeVfxPlan;')();
assert.equal(plan({ complete: true, pct: 71, firstToday: true }).show, false);
const clear = plan({ complete: true, pct: 72, firstToday: true });
assert.ok(clear.show && !clear.grand && clear.arrowRain && clear.bursts === 3);
const grand = plan({ complete: true, pct: 95, firstToday: true });
assert.ok(grand.grand && grand.bursts === 4 && grand.circleSize > clear.circleSize);
const repeat = plan({ complete: true, pct: 95, firstToday: false });
assert.ok(repeat.repeat && !repeat.grand && !repeat.arrowRain && repeat.bursts === 2);

const a = audio.match(/\/\*SEAL-PURGE-CORE-START\*\/([\s\S]*?)\/\*SEAL-PURGE-CORE-END\*\//);
assert.ok(a, 'sealPurgePlan core present');
const soundPlan = new Function(a[1] + '\nreturn sealPurgePlan;')();
assert.ok(soundPlan(true, false).claps > soundPlan(false, false).claps);
assert.ok(soundPlan(false, true).claps < soundPlan(false, false).claps);

const completion = game.slice(game.indexOf('if (!state.purge.rewarded'),
  game.indexOf('schedulePurgeReturn();'));
assert.ok(completion.includes('spawnSealPurgeVfx(sealPurgeVfxPlan({'));
assert.ok(completion.includes('firstToday: purgeFull'));
assert.ok(!completion.includes('Sound.parryOk()'), 'parry blip replaced');
assert.equal((completion.match(/claimRewardSlot\('purge'/g) || []).length, 1);
assert.ok(game.includes("'봉인 정화 완료!', 'crit'"));
assert.ok(en.includes('"봉인 정화 완료!": "Seal purified!"'));
console.log('test-seal-purge-vfx: PASS');
