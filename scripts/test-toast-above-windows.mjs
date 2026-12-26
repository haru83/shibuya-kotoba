import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../game/css/style.css', import.meta.url), 'utf8');
const z = (sel) => {
  const m = css.match(new RegExp(sel.replace('.', '\\.') + ' \\{[^}]*z-index: (\\d+)'));
  if (!m) throw new Error(`no z-index for ${sel}`);
  return Number(m[1]);
};
const windows = ['#title-screen', '.dialogue-overlay', '.overlay-modal', '.phone-overlay'];
const topWindow = Math.max(...windows.map(z));
// controls panel (70) and save-import float (80) are inline rules
for (const n of ['toast-banner', 'word-card', 'levelup-banner']) {
  const v = z('.' + n);
  if (v <= 80 || v <= topWindow) throw new Error(`${n} z=${v} hidden behind windows (top=${topWindow})`);
  if (v >= 999) throw new Error(`${n} z=${v} above quiz celebration`);
}
if (!(z('.toast-banner') > z('.word-card') && z('.word-card') > z('.levelup-banner')))
  throw new Error('notification stacking order broken');
console.log('test-toast-above-windows: PASS');
