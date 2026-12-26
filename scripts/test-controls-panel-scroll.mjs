import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../game/css/style.css',import.meta.url),'utf8');
const ui=readFileSync(new URL('../game/js/study-ui.js',import.meta.url),'utf8');
if(!/body \.controls-panel \{[^}]*position: fixed;[^}]*max-height: calc\(100dvh - 88px\); overflow-y: auto;/.test(css)) throw new Error('controls panel not scrollable fixed');
if(ui.includes('공격 +20% · 드롭 +15% (5분)${yenNow')) throw new Error('shop buff label hardcoded');
if(!ui.includes('ramen.title')||!ui.includes('ramen.atkPct')||!ui.includes('ramen.dropPct')) throw new Error('ramen row not data-driven');
console.log('test-controls-panel-scroll: PASS');
