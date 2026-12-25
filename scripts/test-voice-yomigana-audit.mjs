// Cycle 457: NPC/pedestrian voice + yomigana audit. Every ped/bump
// line must carry an authored pronunciation whose kana skeleton and
// punctuation match the displayed Japanese, and every voice manifest
// text must exist verbatim in the source lines (TTS source = display).
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const jsDir = join(root, 'game/js');
const pairs = [];
const lineTexts = new Set();
for (const f of readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  const src = readFileSync(join(jsDir, f), 'utf8');
  for (const m of src.matchAll(/(?:text|jp):\s*'([^']*)'\s*,\s*pronunciation:\s*'([^']*)'/g)) {
    pairs.push([f, m[1], m[2]]);
    lineTexts.add(m[1]);
  }
  for (const m of src.matchAll(/jp:\s*'([^']*)'/g)) lineTexts.add(m[1]);
  for (const m of src.matchAll(/(?:reading|poemJp):\s*'([^']*)'/g)) {
    for (const part of m[1].split('\\n')) lineTexts.add(part);
  }
}
assert.ok(pairs.length >= 420, `audited pairs >= 420 (got ${pairs.length})`);
const kana = (s) => [...s].filter((c) => c >= 'ぁ' && c <= 'ヶ' || c === 'ー')
  .map((c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c)).join('');
for (const [file, text, pron] of pairs) {
  const jk = kana(text); const pk = kana(pron);
  let i = 0;
  for (const c of pk) { if (c === jk[i]) i++; }
  assert.equal(i, jk.length, `${file}: kana skeleton mismatch: ${text} / ${pron}`);
  const tp = [...text].filter((c) => '。、！？・…'.includes(c)).join('');
  const pp = [...pron].filter((c) => '。、！？・…'.includes(c)).join('');
  assert.equal(pp, tp, `${file}: punctuation mismatch: ${text} / ${pron}`);
}
// Ped/bump pools in Shibuya + Harajuku must all carry pronunciation.
for (const f of ['shibuya-props.js', 'harajuku-system.js']) {
  const src = readFileSync(join(jsDir, f), 'utf8');
  for (const m of src.matchAll(/\{ id: '((?:chat|bump|hj_ped|hj_bump)_\d+)', jp: '([^']*)'([^}]*)\}/g)) {
    assert.ok(m[3].includes('pronunciation:'), `${f}: ${m[1]} missing pronunciation`);
  }
}
// Voice manifests: TTS source text must match a shipped line verbatim.
let manifestItems = 0;
for (const f of readdirSync(join(root, 'scripts')).filter((x) => x.endsWith('_voices_manifest.json'))) {
  const data = JSON.parse(readFileSync(join(root, 'scripts', f), 'utf8'));
  for (const [fname, item] of Object.entries(data.items || {})) {
    manifestItems++;
    if (item.text) {
      // Waka TTS joins verse lines with newlines; each verse line
      // must exist verbatim in the shipped waka data.
      for (const part of item.text.split('\n').map((x) => x.replace(/、$/, ''))) {
        assert.ok(lineTexts.has(part) || [...lineTexts].some((t) => t.includes(part)),
          `${f}: ${fname} TTS text not in source: ${part}`);
      }
    }
  }
}
assert.ok(manifestItems >= 300, `manifest items audited (got ${manifestItems})`);
console.log('test-voice-yomigana-audit: PASS', JSON.stringify({ pairs: pairs.length, manifestItems }));
