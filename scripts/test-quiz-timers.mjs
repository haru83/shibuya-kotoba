#!/usr/bin/env node
// Cycle 362 (user feedback): boss parry quizzes and ougi chant quizzes
// get twice the solving time. Ordinary quizzes are untimed and unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
const quest = readFileSync(join(root, 'game', 'js', 'quest-system.js'), 'utf8');

const expected = [
  { parryTime: 10.0, perfectWindow: 4.0, chantTime: 12.0 },
  { parryTime: 14.0, perfectWindow: 5.6, chantTime: 16.0 },
  { parryTime: 18.0, perfectWindow: 7.2, chantTime: 20.0 }
];

function profiles(src, label) {
  const rows = [...src.matchAll(/parryTime: ([\d.]+), perfectWindow: ([\d.]+), chantTime: ([\d.]+)/g)]
    .map((m) => ({ parryTime: Number(m[1]), perfectWindow: Number(m[2]), chantTime: Number(m[3]) }));
  assert.deepEqual(rows, expected, `${label} boss/ougi quiz timers doubled`);
  return rows;
}

profiles(game, 'game.js');
profiles(quest, 'quest-system.js guide mirror');
assert.ok(game.includes('state.boss.parryCountdown = assist.parryTime'),
  'boss parry countdown uses profile');
assert.ok(game.includes('state.boss.parryPerfectWindow = assist.perfectWindow'),
  'boss perfect window uses profile');
assert.ok(game.includes('chant.maxTime = combatAssistProfile(controlsSettings.combatAssist).chantTime'),
  'ougi chant countdown uses profile');
assert.ok(game.includes('maxTime: 12.0'), 'chant default matches standard profile');
console.log('test-quiz-timers PASS (boss parry 10/14/18s, ougi chant 12/16/20s)');
