import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = read('game/js/game.js');
const interior = read('game/js/interior-system.js');
const npcs = JSON.parse(read('game/data/shibuya_npcs.json'));
const rpg = read('game/js/rpg-data.js');

// One designated giver per shop: first keigo (staff-role) NPC, else first.
for (const needle of [
  "const questGiverCfg = shopNpcs.find((n) => n.type === 'keigo') || shopNpcs[0];",
  'const isQuestGiver = cfg === questGiverCfg;',
  "const questMark = isQuestGiver ? questMarkHtml(shop.id) : '';",
  "const mark = n.isQuestGiver ? questMarkHtml(n.shopId) : '';",
  '{ ...cfg, isQuestGiver,',
]) {
  if (!interior.includes(needle)) throw new Error(`interior missing: ${needle}`);
}
// Quest talk gates only the giver; other NPC lessons stay reachable.
if (!game.includes('if (!it.isQuestGiver) return null;')) {
  throw new Error('questTalkFor does not gate on isQuestGiver');
}
const gateAt = game.indexOf('if (!it.isQuestGiver) return null;');
const talkAt = game.indexOf('function questTalkFor(it)');
if (!(talkAt > 0 && gateAt > talkAt && gateAt - talkAt < 800)) {
  throw new Error('isQuestGiver gate is not inside questTalkFor');
}
// Every Shibuya giver shop in quest data has indoor NPCs, so exactly
// one of them can carry the marker (village shops use the lone owner).
const giverShops = [...new Set([...rpg.matchAll(/giverShopId: '([^']+)'/g)].map((m) => m[1]))];
const shibuyaGivers = giverShops.filter((id) => id.startsWith('shop_'));
if (!shibuyaGivers.length) throw new Error('no Shibuya giver shops found');
for (const shopId of shibuyaGivers) {
  const members = npcs.filter((n) => n.shopId === shopId);
  if (!members.length) throw new Error(`${shopId}: giver shop has no indoor NPC`);
  const giver = members.find((n) => n.type === 'keigo') || members[0];
  if (!giver) throw new Error(`${shopId}: no designated giver`);
}
console.log(`test-quest-giver-single-npc: PASS (${shibuyaGivers.length} Shibuya giver shops)`);
