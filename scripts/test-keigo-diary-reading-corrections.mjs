#!/usr/bin/env node
// Cycle 708: keigo pronunciation pattern errors (無事 read むじ,
// 用意いたし read よういいいたし, an inserted があ in keigo-182)
// and diary ruby okurigana duplication (盛り上がり read もりりあがり,
// 繋がります read つなががります, 組み合わせ read あわわせ) plus
// diary text errors the ruby exposed (美しかった for 美味しかった,
// 切きました for 切りました, 過しました for 過ごしました,
// 増して read ふして). Correct forms must stay, broken forms absent.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const keigo = JSON.parse(
  readFileSync(join(root, 'game/data/keigo.json'), 'utf8'));
const diaries = JSON.parse(
  readFileSync(join(root, 'game/data/diaries.json'), 'utf8'));

// Keigo: every 無事 in dialogue text is pronounced ぶじ, every
// 用意いたし is よういいたし (no extra い), keigo-182 has no があ.
let buji = 0;
for (const lesson of keigo) {
  for (const line of lesson.dialogue) {
    assert.ok(!/むじ(に|とり|かいさい)/.test(line.pronunciation),
      `${lesson.id}: 無事 must not be read むじ`);
    assert.ok(!line.pronunciation.includes('よういいいた'),
      `${lesson.id}: 用意いたし must not gain an extra い`);
    if (line.text.includes('無事')) {
      assert.ok(line.pronunciation.includes('ぶじ'),
        `${lesson.id}: 無事 pronounced ぶじ`);
      buji += 1;
    }
  }
}
assert.ok(buji >= 12, `expected 12+ 無事 lines, saw ${buji}`);
const k182 = keigo.find((l) => l.id === 'keigo-182');
assert.ok(k182.dialogue[2].pronunciation.includes('けいしょくとおのみもの'),
  'keigo-182 軽食とお飲み物 without inserted があ');

// Diaries: reconstructed text/reading must not carry the broken forms.
const byId = new Map(diaries.map((l) => [l.id, l]));
const text = (id) => byId.get(id).contentJp.map((s) => s.text).join('');
const reading = (id) => byId.get(id).contentJp
  .map((s) => s.ruby || s.text).join('');
assert.ok(reading('ld-018').includes('くみあわせが'), 'ld-018 組み合わせ');
assert.ok(reading('ld-018').includes('ましてしまいました'), 'ld-018 増して');
assert.ok(text('ld-111').includes('切りました'), 'ld-111 切りました text');
assert.ok(reading('ld-111').includes('きりました'), 'ld-111 切りました reading');
for (const id of ['ld-002', 'ld-111', 'ld-175']) {
  assert.ok(text(id).includes('美味しかったです'), `${id} 美味しかった text`);
}
for (const id of ['ld-120', 'ld-179', 'ld-266']) {
  assert.ok(reading(id).includes('もりあが'), `${id} 盛り上がり reading`);
  assert.ok(!reading(id).includes('もりりあが'), `${id} no もりり duplication`);
}
for (const id of ['ld-113', 'ld-120']) {
  assert.ok(text(id).includes('過ごしました'), `${id} 過ごしました text`);
}
assert.ok(text('ld-146').includes('過ごしている'), 'ld-146 過ごしている text');
assert.ok(reading('ld-149').includes('つながります'), 'ld-149 繋がります');
assert.ok(!reading('ld-149').includes('つなががります'),
  'ld-149 no つながが duplication');

console.log('test-keigo-diary-reading-corrections: PASS');
