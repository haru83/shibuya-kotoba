// Cycle 486: achievement / daily-words / monster-dex celebration upgrade.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
function planOf(name) {
  const m = game.match(new RegExp('function ' + name + '\\(detail, mode\\) \\{[\\s\\S]*?\\n  \\}\\n  function spawn'));
  assert.ok(m, name + ' present');
  return new Function(m[0].replace(/\n  function spawn$/, '') + '\nreturn ' + name + ';')();
}
const ach = planOf('achievementVfxPlan');
assert.equal(ach({count:1,items:[{tier:1}]},'world').bursts,2);
assert.equal(ach({count:1,items:[{tier:2}]},'world').bursts,3);
const gold = ach({count:1,items:[{tier:3,title:'x'}]},'world');
assert.ok(gold.grand && gold.bursts===4 && gold.label==='칭호 획득!');
assert.equal(ach(null,'world').bursts,0);
const daily = planOf('dailyWordsVfxPlan');
assert.equal(daily({score:3,total:5},'world').bursts,3);
const perf = daily({score:5,total:5},'world');
assert.ok(perf.grand && perf.bursts===4);
assert.equal(daily(null,'world').bursts,0);
const dex = planOf('mobDexVfxPlan');
assert.equal(dex({found:3,total:22},'world').bursts,2);
assert.equal(dex({found:10,total:22},'world').bursts,3);
const done = dex({found:22,total:22},'world');
assert.ok(done.grand && done.bursts===4 && done.label==='몬스터 도감 완성!');
for (const t of ["spawnMomentVfx(plan, 'achievement')","spawnMomentVfx(plan, 'daily-words')",
  "spawnMomentVfx(plan, 'mob-dex')","Sound.legacyTrio('achievement', plan.grand)",
  "Sound.legacyTrio('daily', plan.grand)","Sound.legacyTrio('dex', plan.grand)"])
  assert.ok(game.includes(t), 'wiring '+t);
const a = audio.match(/\/\*LEGACY-TRIO-CORE-START\*\/([\s\S]*?)\/\*LEGACY-TRIO-CORE-END\*\//);
assert.ok(a,'legacyTrioPlan core');
const sp = new Function(a[1]+'\nreturn legacyTrioPlan;')();
assert.ok(sp('achievement',true).claps > sp('achievement',false).claps);
assert.equal(sp('nope',true).known,false);
for (const t of ['function legacyTrioSound(kind, grand)','legacyTrio: legacyTrioSound','_legacyTrioPlan: legacyTrioPlan'])
  assert.ok(audio.includes(t),'audio '+t);
for (const l of ['Achievement unlocked!','Title earned!','Daily words perfect!',
  'Monster registered in the dex!','Monster dex complete!'])
  assert.ok(en.includes(`: "${l}"`),'en '+l);
console.log('test-legacy-trio-vfx: PASS');
