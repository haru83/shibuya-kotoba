#!/usr/bin/env node
// Cycle 694: pricey workshop recipes irreversibly converted up
// to ¥7,400 of rare materials in one tap. Recipes whose input
// list value is ¥3,000+ arm first, confirm after the 600ms
// dwell, expire in 6s, and are keyed by recipe id. Cheaper
// recipes stay one tap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const dataSrc = readFileSync(join(root, 'game/js/rpg-data.js'), 'utf8');

for (const token of [
  'let craftRecipeArm',
  "'정말 제작하기'",
  'craftRecipeArm.id === sel.id',
  'performance.now() - craftRecipeArm.at <= 6000',
  'performance.now() - craftRecipeArm.at > 6000',
  'confirmTapAllowed(craftRecipeArm.at, performance.now())',
  'Number(b.dataset.materialValue) >= 3000',
  'data-material-value="${materialValue}"',
  '((m.item && m.item.price) || 0) * (m.need || 0)',
]) assert.ok(study.includes(token), 'study wiring: ' + token);

// The arm gate runs before the irreversible craft dispatch and
// clears before it, so a confirmed tap cannot re-fire.
const handler = study.split("querySelectorAll('.btn-craft-recipe')")[1];
assert.ok(handler.indexOf('Number(b.dataset.materialValue) >= 3000') <
  handler.indexOf('Rpg.craftRecipe(b.dataset.rid)'), 'arm before craft');
assert.ok(handler.indexOf("craftRecipeArm = { id: '', at: 0 };") <
  handler.indexOf('Rpg.craftRecipe(b.dataset.rid)'), 'arm clears before craft');
assert.ok(handler.includes('craftRecipeArm.id !== b.dataset.rid'),
  'arm keyed by recipe');

// The guarded material values really exist in the catalog: the
// priciest recipe converts ¥7,400 of inputs, six of eight recipes
// clear the ¥3,000 arm threshold, and the two cheap ones do not.
const sandbox = { window: {} };
vm.runInNewContext(dataSrc, sandbox);
const D = sandbox.window.KotobaRpgData;
const values = D.CRAFT_RECIPES.map((r) => ({
  id: r.id,
  value: Object.entries(r.materials).reduce(
    (sum, [id, need]) => sum + D.ITEMS[id].price * need, 0),
}));
assert.equal(Math.max(...values.map((v) => v.value)), 7400);
assert.equal(values.filter((v) => v.value >= 3000).length, 6);
assert.equal(values.filter((v) => v.value < 3000).length, 2);
assert.ok(en.includes('"정말 제작하기":'), 'en label');
console.log('test-craft-recipe-confirm: PASS');
