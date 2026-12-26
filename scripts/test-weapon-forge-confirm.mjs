#!/usr/bin/env node
// Cycle 692: forging a katana spent up to ¥60,000 plus rare
// materials in one tap, next to equip-only owned weapons.
// Two-tap arm with the 600ms dwell and 6s expiry (689-691
// parity), keyed by weapon id and gated on canCraft so
// equipping an owned weapon stays one tap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

for (const token of [
  'let weaponForgeArm',
  "'정말 제련 & 장착'",
  'weaponForgeArm.id === w.id && performance.now() - weaponForgeArm.at <= 6000',
  'performance.now() - weaponForgeArm.at > 6000',
  'confirmTapAllowed(weaponForgeArm.at, performance.now())',
  'readiness.canCraft',
]) assert.ok(study.includes(token), 'study wiring: ' + token);

// The arm gate must run before the forge dispatch, only when
// the weapon can actually be crafted (owned equip is one tap),
// and the arm clears before dispatch.
const handler = study.split("querySelectorAll('.btn-shop-forge-w')")[1];
assert.ok(handler.indexOf('readiness.canCraft') <
  handler.indexOf('Rpg.craftOrEquipWeapon(b.dataset.wid)'),
  'canCraft gate before forge');
assert.ok(handler.indexOf('weaponForgeArm.id !== b.dataset.wid') <
  handler.indexOf('Rpg.craftOrEquipWeapon(b.dataset.wid)'),
  'weapon-keyed arm before forge');
assert.ok(handler.indexOf('confirmTapAllowed(weaponForgeArm.at') <
  handler.indexOf('Rpg.craftOrEquipWeapon(b.dataset.wid)'),
  'dwell before forge');
assert.ok(handler.indexOf("weaponForgeArm = { id: '', at: 0 };") <
  handler.indexOf('Rpg.craftOrEquipWeapon(b.dataset.wid)'),
  'arm clears before dispatch');
assert.ok(en.includes('"정말 제련 & 장착":'), 'en label');
console.log('test-weapon-forge-confirm: PASS');
