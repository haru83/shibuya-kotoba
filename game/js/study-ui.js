(function () {
  const Study = window.KotobaStudy;
  const Sound = window.KotobaSound;
  const ico = (name, cls) => (window.KotobaIcon ? window.KotobaIcon(name, cls) : '');

  // Cycle 602: prevMode is only the live zone while a phone/dialogue
  // overlay is open. After closing it stays stale, so a bag opened
  // directly on the surface must not inherit "dungeon" from it —
  // the return charm was consumable (and teleported) outside.
  function liveInDungeon(live) {
    if (!live || !live.dungeonId) return false;
    if (live.mode === 'dungeon') return true;
    return (live.mode === 'phone' || live.mode === 'dialogue')
      && live.prevMode === 'dungeon';
  }

  // Word-pronunciation buttons must speak the word only (its kana
  // reading when present), never the example sentence. Example
  // listening is a separate, explicitly labelled action.
  // Cycle 290: quiz questions/options/explanations get furigana on
  // their kanji (engine index), not just the headword prompt.
  // Cycle 291 (user freeze report): named quizTextHtml, NOT quizHtml
  // — keigo/diary render() already declare a local `const quizHtml`
  // string, which shadowed the helper in TDZ and threw on open,
  // leaving mode='dialogue' with the HUD hidden (frozen screen).

  // Cycle 491 (user feedback, UI overhaul stage 1): hand-drawn item
  // art. The bag was text-only cards — every item now has its own
  // flat, thick-outline SVG illustration (Animal Crossing-style
  // slot icons), drawn here instead of generated raster assets so
  // it stays crisp at any size and ships with zero extra bytes.
  const ART_INK = '#5b4636';
  const artMushroom = (cap, spot) => `<path d="M14 34c0-11 8-19 18-19s18 8 18 19c0 3-2 4-5 4H19c-3 0-5-1-5-4z" fill="${cap}"/><circle cx="25" cy="26" r="3.4" fill="${spot}"/><circle cx="38" cy="23" r="2.6" fill="${spot}"/><path d="M26 38h12l2 13c0 3-3 5-8 5s-8-2-8-5z" fill="#f7ead2"/>`;
  const artFeather = (body, barb) => `<path d="M46 10c4 14-4 30-20 38l-8 4 2-9C24 28 34 16 46 10z" fill="${body}"/><path d="M44 14C36 26 28 38 20 50" fill="none" stroke="${barb}" stroke-width="3" stroke-linecap="round"/><path d="M36 24l-9 1M31 33l-9 1M26 42l-8 1" stroke="${barb}" stroke-width="2.6" stroke-linecap="round"/>`;
  const artLeaf = (body, vein) => `<path d="M50 12C34 14 18 26 15 48c20-2 34-16 35-36z" fill="${body}"/><path d="M18 46C27 34 37 24 47 15" fill="none" stroke="${vein}" stroke-width="3" stroke-linecap="round"/>`;
  const artFlame = (outer, inner) => `<path d="M32 8c3 9 13 14 13 26a13 13 0 1 1-26 0c0-7 4-11 7-16 1 4 3 6 5 7-1-6 0-12 1-17z" fill="${outer}"/><path d="M32 30c2 4 6 6 6 11a6 6 0 1 1-12 0c0-4 3-7 6-11z" fill="${inner}"/>`;
  const artBottle = (body, liquid, cap) => `<rect x="27" y="8" width="10" height="8" rx="2" fill="${cap}"/><path d="M27 16h10l5 8v26a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6V24z" fill="${body}"/><path d="M22 34h20v16a6 6 0 0 1-6 6h-8a6 6 0 0 1-6-6z" fill="${liquid}"/><circle cx="29" cy="42" r="2.4" fill="#fff" opacity=".65"/><circle cx="36" cy="48" r="1.8" fill="#fff" opacity=".65"/>`;
  const ITEM_ART = {
    yakusou: `<path d="M32 56V30" stroke="#3e8e5a" stroke-width="4" stroke-linecap="round"/><path d="M32 38C22 38 15 31 14 20c11 0 18 7 18 18z" fill="#57b368"/><path d="M32 30c0-11 7-18 18-18 0 11-7 18-18 18z" fill="#7cc98a"/><path d="M32 48c-8 0-13-5-14-12 8 0 13 5 14 12z" fill="#3e8e5a"/>`,
    kinoko: artMushroom('#b56545', '#f7ead2'),
    sakura_ha: `<path d="M32 12c6 8 6 16 0 24-6-8-6-16 0-24z" fill="#f9b8c9"/><path d="M14 24c9 2 14 8 16 16-9-2-14-8-16-16z" fill="#f48fb1"/><path d="M50 24c-9 2-14 8-16 16 9-2 14-8 16-16z" fill="#f48fb1"/><circle cx="32" cy="42" r="5" fill="#f6c453"/><path d="M32 47v9" stroke="#3e8e5a" stroke-width="3.4" stroke-linecap="round"/>`,
    take: `<rect x="20" y="12" width="9" height="42" rx="4" fill="#57b368"/><rect x="36" y="18" width="9" height="36" rx="4" fill="#7cc98a"/><path d="M20 26h9M20 40h9M36 32h9M36 45h9" stroke="#3e8e5a" stroke-width="3"/><path d="M29 16c6-6 13-7 19-4-4 6-11 8-19 4z" fill="#3e8e5a"/>`,
    sumi_drop: `<path d="M32 8c6 12 14 20 14 30a14 14 0 1 1-28 0c0-10 8-18 14-30z" fill="#2e3448"/><ellipse cx="26" cy="38" rx="4" ry="7" fill="#7c8db5" opacity=".8"/>`,
    kami_hane: artFeather('#fdf6e3', '#d9c9a3'),
    hikaru_kinoko: `<circle cx="32" cy="32" r="24" fill="#bde8ff" opacity=".55"/>${artMushroom('#38b6d3', '#e6f7ff')}`,
    koshi_scroll: `<rect x="18" y="14" width="28" height="36" rx="3" fill="#f3e2bb"/><rect x="14" y="10" width="36" height="8" rx="4" fill="#b56545"/><rect x="14" y="46" width="36" height="8" rx="4" fill="#b56545"/><path d="M25 26h14M25 33h14M25 40h9" stroke="#8a6a4a" stroke-width="3" stroke-linecap="round"/>`,
    kotodama_stone: `<path d="M32 8l16 16-16 32L16 24z" fill="#7cc4e8"/><path d="M16 24h32M32 8l-7 16 7 32 7-32z" fill="none" stroke="#e6f7ff" stroke-width="3" stroke-linejoin="round"/>`,
    kitsunebi_orb: `${artFlame('#5aa9e6', '#cdeffd')}<circle cx="32" cy="42" r="6" fill="#2f7fc4"/>`,
    oni_horn: `<path d="M22 54c-2-18 4-34 22-44-2 18-8 34-22 44z" fill="#e8dcc3"/><path d="M30 40c4-2 8-6 11-11M26 48c4-1 8-4 11-8" stroke="#c9b48c" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="23" cy="53" rx="7" ry="4" fill="#b56545"/>`,
    tengu_feather: artFeather('#d9534f', '#a83a36'),
    onigiri: `<path d="M32 10l20 34a5 5 0 0 1-4 8H16a5 5 0 0 1-4-8z" fill="#fffaf0"/><rect x="24" y="36" width="16" height="16" rx="2" fill="#2e4a3a"/><circle cx="32" cy="30" r="4" fill="#e2607a"/>`,
    kaifuku_yaku: `${artBottle('#dff3e4', '#57b368', '#b56545')}<path d="M32 36v12M26 42h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
    matcha_elixir: `<path d="M14 28h36c0 13-8 22-18 22S14 41 14 28z" fill="#3e6b4f"/><ellipse cx="32" cy="28" rx="18" ry="5" fill="#8fce6e"/><path d="M26 20c0-4 4-4 4-8M38 20c0-4 4-4 4-8" stroke="#b9d9c3" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="24" y="50" width="16" height="5" rx="2" fill="#2e4a3a"/>`,
    donguri: `<path d="M20 30h24c0 12-5 22-12 26C25 52 20 42 20 30z" fill="#c98a4b"/><path d="M16 30a16 10 0 0 1 32 0z" fill="#7a4a2b"/><path d="M32 20c0-5 3-8 8-9" stroke="#5b4636" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
    momiji: `<path d="M32 8l5 12 11-7-4 12 13-2-9 9 11 6-13 3 5 11-12-6-3 12-4-12-12 6 5-11-13-3 11-6-9-9 13 2-4-12 11 7z" fill="#e2603f"/><path d="M32 40v16" stroke="#8a4a2b" stroke-width="3.4" stroke-linecap="round"/>`,
    ichigo: `<path d="M32 56C20 46 15 36 18 27c2-6 8-8 14-8s12 2 14 8c3 9-2 19-14 29z" fill="#e23e57"/><path d="M20 20c4-6 9-8 12-8s8 2 12 8c-5 2-8 2-12-1-4 3-7 3-12 1z" fill="#3e8e5a"/><circle cx="26" cy="34" r="1.8" fill="#ffd9de"/><circle cx="38" cy="34" r="1.8" fill="#ffd9de"/><circle cx="32" cy="43" r="1.8" fill="#ffd9de"/>`,
    kuri: `<path d="M32 14c11 0 18 9 18 20 0 12-8 20-18 20S14 46 14 34c0-11 7-20 18-20z" fill="#8a4a2b"/><path d="M20 22c-3 8-2 18 4 26M44 22c3 8 2 18-4 26" stroke="#6e3820" stroke-width="3" fill="none"/><ellipse cx="32" cy="16" rx="8" ry="5" fill="#d9b48c"/>`,
    hachimitsu: `<rect x="24" y="10" width="16" height="7" rx="3" fill="#b56545"/><path d="M20 24c0-4 5-7 12-7s12 3 12 7v24a7 7 0 0 1-7 7H27a7 7 0 0 1-7-7z" fill="#f6b73c"/><path d="M20 34c5 4 8-2 12 1s7 3 12-1v14a7 7 0 0 1-7 7H27a7 7 0 0 1-7-7z" fill="#e8890c"/><circle cx="32" cy="42" r="5" fill="#fff3d6"/>`,
    taiyaki: `<path d="M10 32c8-11 20-16 30-12l12-8c1 8 1 12 0 20l-12-8c-10 4-22-1-30 8z" fill="#e0a458" transform="rotate(180 32 32)"/><circle cx="22" cy="29" r="2.6" fill="#5b4636"/><path d="M32 22c4 6 4 14 0 20M42 24c3 5 3 11 0 16" stroke="#b97a35" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    dango: `<path d="M32 8v48" stroke="#c98a4b" stroke-width="3.4" stroke-linecap="round"/><circle cx="32" cy="18" r="9" fill="#f9b8c9"/><circle cx="32" cy="33" r="9" fill="#fffaf0"/><circle cx="32" cy="48" r="9" fill="#8fce6e"/>`,
    ramune: `<path d="M27 8h10l3 10c4 4 6 8 6 13v19a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V31c0-5 2-9 6-13z" fill="#bde8ff"/><path d="M18 38h28v12a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#38b6d3"/><circle cx="32" cy="24" r="4.5" fill="#e6f7ff"/><circle cx="27" cy="46" r="2" fill="#fff" opacity=".7"/><circle cx="37" cy="50" r="1.6" fill="#fff" opacity=".7"/>`,
    ocha: `<path d="M16 26h28v14a10 10 0 0 1-10 10h-8A10 10 0 0 1 16 40z" fill="#fdf6e3"/><path d="M44 30h3a7 7 0 0 1 0 14h-4" fill="none" stroke="#d9c9a3" stroke-width="4"/><ellipse cx="30" cy="26" rx="14" ry="4" fill="#8fce6e"/><path d="M25 18c0-4 4-4 4-8M35 18c0-4 4-4 4-8" stroke="#b9d9c3" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    genki_drink: `<rect x="21" y="10" width="22" height="44" rx="5" fill="#38b6d3"/><rect x="21" y="10" width="22" height="8" rx="4" fill="#c7d3dd"/><path d="M35 24l-9 13h6l-3 11 10-14h-6z" fill="#f6c453"/>`,
    kikan_fuda: `<rect x="21" y="8" width="22" height="48" rx="4" fill="#fdf6e3"/><rect x="21" y="8" width="22" height="10" rx="4" fill="#d9534f"/><path d="M27 30h10M32 24v18M27 48h10" stroke="#5b4636" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="13" r="2.4" fill="#fff"/>`,
    omamori: `<path d="M24 18h16l4 10v20a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8V28z" fill="#e2607a"/><path d="M24 18c0-6 16-6 16 0" fill="none" stroke="#b56545" stroke-width="3.4"/><path d="M20 30h24" stroke="#f6c453" stroke-width="4"/><circle cx="32" cy="42" r="5" fill="#fdf6e3"/>`,
    kappa_no_sara: `<ellipse cx="32" cy="38" rx="20" ry="9" fill="#7cc98a"/><ellipse cx="32" cy="34" rx="15" ry="6" fill="#bde8ff"/><path d="M24 32c3-3 13-3 16 0" stroke="#e6f7ff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 14v8M24 18l4 6M40 18l-4 6" stroke="#3e8e5a" stroke-width="3.4" stroke-linecap="round"/>`,
    karasu_hane: artFeather('#333a4d', '#59637d'),
    kodama_no_eda: `<path d="M18 54C26 40 36 28 48 16" stroke="#7a4a2b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M34 34c-8 1-14-3-16-11 8-1 14 3 16 11z" fill="#57b368"/><path d="M42 24c1-8 6-13 14-14-1 8-6 13-14 14z" fill="#7cc98a"/><circle cx="28" cy="42" r="4" fill="#fdf6e3"/>`,
    koori_kakera: `<path d="M32 6l12 22-6 28H26L20 28z" fill="#bde8ff"/><path d="M20 28h24M32 6l-4 22 4 28" fill="none" stroke="#e6f7ff" stroke-width="3" stroke-linejoin="round"/>`,
    kaminari_ishi: `<path d="M18 50l-4-22 12-14h16l10 16-6 20z" fill="#8b93a7"/><path d="M36 20l-10 15h7l-4 13 12-16h-7z" fill="#f6c453"/>`,
    hi_no_tane: `${artFlame('#f2762e', '#f6c453')}<ellipse cx="32" cy="50" rx="7" ry="5" fill="#7a4a2b"/>`,
    washi: `<rect x="16" y="10" width="32" height="44" rx="3" fill="#fdf6e3"/><path d="M16 22c10-5 22 5 32 0M16 42c10-5 22 5 32 0" stroke="#e8dcc3" stroke-width="3" fill="none"/><circle cx="40" cy="46" r="4" fill="#d9534f"/>`,
    suzu: `<circle cx="32" cy="38" r="17" fill="#f6c453"/><path d="M17 42h30" stroke="#d99a26" stroke-width="4"/><circle cx="32" cy="50" r="3.4" fill="#8a5a1e"/><rect x="26" y="12" width="12" height="9" rx="3" fill="#d99a26"/><path d="M32 12V7" stroke="#b56545" stroke-width="3.4" stroke-linecap="round"/><path d="M20 30a14 14 0 0 1 7-7" stroke="#fff3d6" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
    kumo_no_ito: `<rect x="24" y="12" width="16" height="40" rx="4" fill="#d9c9a3"/><path d="M24 20h16M24 28h16M24 36h16M24 44h16" stroke="#fdf6e3" stroke-width="4"/><path d="M40 16c8 2 10 8 6 13" stroke="#fdf6e3" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    gin_no_suna: `<path d="M24 22h16l6 26a6 6 0 0 1-6 7H24a6 6 0 0 1-6-7z" fill="#aeb9c9"/><path d="M24 22c0-7 16-7 16 0" fill="none" stroke="#7c8db5" stroke-width="3.4"/><path d="M18 34h28" stroke="#e6edf7" stroke-width="4"/><path d="M32 40l1.6 3.4L37 45l-3.4 1.6L32 50l-1.6-3.4L27 45l3.4-1.6z" fill="#fff"/>`,
    hoshi_no_kakera: `<path d="M32 8l6 15 16 2-12 11 3 16-13-8-13 8 3-16L10 25l16-2z" fill="#f6c453"/><path d="M32 18l3 8 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1z" fill="#f9d976"/>`,
    delivery_latte: `<path d="M18 20h28l-3 34a5 5 0 0 1-5 4H26a5 5 0 0 1-5-4z" fill="#fdf6e3"/><rect x="16" y="12" width="32" height="9" rx="4" fill="#b56545"/><path d="M20 34h24l-1.4 16H21.4z" fill="#8fce6e"/><path d="M32 38c3 3 3 7 0 10-3-3-3-7 0-10z" fill="#fdf6e3"/>`,
    delivery_prescription: `<rect x="18" y="10" width="28" height="44" rx="4" fill="#fdf6e3"/><rect x="18" y="10" width="28" height="12" rx="4" fill="#57b368"/><path d="M32 26v14M25 33h14" stroke="#e23e57" stroke-width="4.4" stroke-linecap="round"/><path d="M25 47h14" stroke="#d9c9a3" stroke-width="3.2" stroke-linecap="round"/>`
  };
  function itemArtHtml(it, cls) {
    const inner = ITEM_ART[it && it.id]
      || `<circle cx="32" cy="32" r="17" fill="#f6c453"/><path d="M32 22l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff3d6"/>`;
    return `<svg class="item-art ${cls || ''}" viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false"><g stroke="${ART_INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  }

  // Cycle 492 (UI overhaul stage 2): avatar gear gets the same
  // hand-drawn flat SVG treatment as bag items, generated from each
  // item's look kind + colors so all 28 gear pieces have real art
  // instead of an emoji. Wardrobe costumes already ship mascot art.
  function gearArtHtml(it, cls) {
    const look = (it && it.look) || {};
    const c = '#' + ((look.color || 0x94a3b8) >>> 0).toString(16).padStart(6, '0');
    const a = '#' + ((look.accent || 0xffffff) >>> 0).toString(16).padStart(6, '0');
    const kind = look.kind || 'recolor';
    const slot = (it && it.slot) || '';
    let inner;
    if (kind === 'cap') inner = `<path d="M14 40a18 16 0 0 1 36 0z" fill="${c}"/><path d="M10 40h44a4 4 0 0 1-4 6H14a4 4 0 0 1-4-6z" fill="${a}"/><circle cx="32" cy="23" r="4" fill="${a}"/>`;
    else if (kind === 'beanie') inner = `<path d="M15 38a17 15 0 0 1 34 0z" fill="${c}"/><rect x="13" y="38" width="38" height="9" rx="4" fill="${a}"/><circle cx="32" cy="18" r="6" fill="${a}"/><path d="M24 34c3-3 6-3 8 0 2-3 5-3 8 0" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    else if (kind === 'horns') inner = `<path d="M20 46C14 34 14 20 22 10c2 12 6 20 12 24z" fill="${c}"/><path d="M44 46c6-12 6-26-2-36-2 12-6 20-12 24z" fill="${c}"/><path d="M18 44h28l-3 10H21z" fill="${a}"/>`;
    else if (kind === 'crown') inner = `<path d="M14 48l-3-26 13 10 8-16 8 16 13-10-3 26z" fill="${c}"/><rect x="14" y="48" width="36" height="7" rx="3" fill="${a}"/><circle cx="32" cy="40" r="4" fill="${a}"/><circle cx="21" cy="44" r="3" fill="${a}"/><circle cx="43" cy="44" r="3" fill="${a}"/>`;
    else if (kind === 'glasses') inner = `<circle cx="21" cy="34" r="10" fill="${a}" opacity=".55"/><circle cx="43" cy="34" r="10" fill="${a}" opacity=".55"/><path d="M31 32h2M11 30L6 24M53 30l5-6" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    else if (kind === 'shades') inner = `<path d="M8 26h20l-3 16a5 5 0 0 1-5 4h-4a5 5 0 0 1-5-4z" fill="${c}"/><path d="M36 26h20l-3 16a5 5 0 0 1-5 4h-4a5 5 0 0 1-5-4z" fill="${c}"/><path d="M28 29h8" stroke="${c}" stroke-width="4"/><path d="M14 32l6-3M42 32l6-3" stroke="${a}" stroke-width="3.4" stroke-linecap="round"/>`;
    else if (kind === 'mask') inner = `<path d="M16 12l10 8h12l10-8-2 22c-2 12-8 18-16 18S18 46 16 34z" fill="${c}"/><path d="M20 16l6 5-7 2zM44 16l-6 5 7 2z" fill="${a}"/><ellipse cx="24" cy="34" rx="4" ry="3" fill="#333"/><ellipse cx="40" cy="34" rx="4" ry="3" fill="#333"/><path d="M28 46h8l-4 5z" fill="${a}"/>`;
    else if (kind === 'starmask') inner = `<path d="M32 8l6 15 16 2-12 11 3 16-13-8-13 8 3-16L10 25l16-2z" fill="${c}"/><ellipse cx="25" cy="34" rx="3.6" ry="2.6" fill="#7a5a1e"/><ellipse cx="39" cy="34" rx="3.6" ry="2.6" fill="#7a5a1e"/>`;
    else if (kind === 'skirt') inner = `<rect x="20" y="12" width="24" height="9" rx="3" fill="${a}"/><path d="M20 21h24l7 32H13z" fill="${c}"/><path d="M26 24l-3 26M38 24l3 26" stroke="${a}" stroke-width="3"/>`;
    else if (kind === 'wingshoes') inner = `<path d="M12 44h24l14 6a4 4 0 0 1-2 8H14a4 4 0 0 1-4-4v-6a4 4 0 0 1 2-4z" fill="${c}"/><path d="M10 58h44" stroke="${a}" stroke-width="5" stroke-linecap="round"/><path d="M22 40C16 30 16 18 24 10c1 10 4 16 10 20z" fill="${a}"/><path d="M30 42c-3-10 0-20 8-26 0 10 2 17 7 22z" fill="${a}" opacity=".75"/>`;
    else if (kind === 'backpack') inner = `<rect x="17" y="16" width="30" height="38" rx="11" fill="${c}"/><rect x="24" y="34" width="16" height="14" rx="5" fill="${a}"/><path d="M25 16a7 7 0 0 1 14 0" fill="none" stroke="${a}" stroke-width="4"/><circle cx="32" cy="27" r="3.4" fill="${a}"/>`;
    else if (kind === 'cape') inner = `<path d="M24 10h16l8 44c-10-5-22-5-32 0z" fill="${c}"/><path d="M32 14v34" stroke="${a}" stroke-width="3.4"/><circle cx="32" cy="16" r="5" fill="${a}"/>`;
    else if (kind === 'wings') inner = `<path d="M30 30C18 26 8 16 8 6c12 2 22 10 24 20z" fill="${c}"/><path d="M34 30c12-4 22-14 22-24-12 2-22 10-24 20z" fill="${c}"/><path d="M28 40c-9-2-16-8-18-16 9 2 16 7 18 14z" fill="${a}"/><path d="M36 40c9-2 16-8 18-16-9 2-16 7-18 14z" fill="${a}"/><circle cx="32" cy="40" r="6" fill="${a}"/>`;
    else if (kind === 'jetpack') inner = `<rect x="18" y="12" width="11" height="32" rx="5" fill="${c}"/><rect x="35" y="12" width="11" height="32" rx="5" fill="${c}"/><path d="M23 46c-3 6-2 10 0 13 3-3 4-7 1-13zM40 46c-3 6-2 10 1 13 2-3 3-7 0-13z" fill="${a}"/><rect x="27" y="20" width="10" height="16" rx="3" fill="${a}"/>`;
    else if (kind === 'charm') inner = `<path d="M32 6v10" stroke="${a}" stroke-width="3.4" stroke-linecap="round"/><circle cx="32" cy="36" r="19" fill="${a}"/><path d="M32 22c4 5 4 10 0 15-4-5-4-10 0-15z" fill="${c}"/><path d="M20 30c6 1 9 5 10 10-6-1-9-5-10-10zM44 30c-6 1-9 5-10 10 6-1 9-5 10-10z" fill="${c}"/><circle cx="32" cy="42" r="3.4" fill="#f6c453"/>`;
    else if (kind === 'blade') inner = `<path d="M46 6c3 14-4 30-20 42l-6-6C32 28 40 16 46 6z" fill="${c}"/><path d="M18 44l-8 10a4 4 0 0 0 6 6l10-9z" fill="${a}"/><path d="M14 40l10 10" stroke="#5b4636" stroke-width="5" stroke-linecap="round"/>`;
    else if (slot === 'bottom') inner = `<path d="M20 10h24l3 44H36l-4-30-4 30H17z" fill="${c}"/><rect x="20" y="10" width="24" height="8" fill="${a}"/><path d="M24 26h6M34 26h6" stroke="${a}" stroke-width="3.2" stroke-linecap="round"/>`;
    else if (slot === 'shoes') inner = `<path d="M8 42h20l14 7a4 4 0 0 1-2 8H10a4 4 0 0 1-4-4v-7a4 4 0 0 1 2-4z" fill="${c}"/><path d="M8 57h36" stroke="${a}" stroke-width="5" stroke-linecap="round"/><path d="M16 42l4-9M24 42l4-9" stroke="${a}" stroke-width="3.4" stroke-linecap="round"/>`;
    else inner = `<path d="M24 12a8 6 0 0 0 16 0l12 8-6 10-4-3v27H22V27l-4 3-6-10z" fill="${c}"/><path d="M22 44h20" stroke="${a}" stroke-width="4"/><circle cx="32" cy="32" r="5" fill="${a}"/>`;
    return `<svg class="item-art ${cls || ''}" viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false"><g stroke="${ART_INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  }

  // Cycle 495 (UI overhaul stage 5): katana art for the forge slots,
  // blade tinted by each weapon's own color/glow.
  function katanaArtHtml(w, cls) {
    const c = '#' + (((w && w.color) || 0xc68642) >>> 0).toString(16).padStart(6, '0');
    const g = '#' + (((w && w.glowColor) || 0xffd166) >>> 0).toString(16).padStart(6, '0');
    const inner = `<path d="M48 4c4 16-4 34-22 48l-7-7C33 32 42 18 48 4z" fill="${c}"/><path d="M44 12c-4 12-12 24-22 34" stroke="${g}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M17 45l-9 11a4.5 4.5 0 0 0 7 7l11-10z" fill="#5b4636"/><path d="M12 41l11 11" stroke="#f6c453" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="14" r="3" fill="${g}"/>`;
    return `<svg class="item-art ${cls || ''}" viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false"><g stroke="${ART_INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  }

  // Cycle 568: quest objective pills show item/mob names with
  // authored-reading ruby instead of plain kanji.
  function objectiveHtml(Rpg, o) {
    return Rpg.formatObjectiveHtml
      ? Rpg.formatObjectiveHtml(o, sentenceRubyHtml)
      : Study.escapeHtml(Rpg.formatObjectiveText(o));
  }
  function quizTextHtml(text) {
    return Study.annotateKanjiHtml
      ? Study.annotateKanjiHtml(text, Study.profile.pitchAccentOn)
      : Study.escapeHtml(text);
  }
  // Cycle 293 (user report): quest story lines showed the sentence
  // plain, then the whole reading again in a separate block below.
  // Put the reading on the sentence itself as ruby (exact authored
  // reading via buildRubyHtml alignment), like keigo dialogue.
  function sentenceRubyHtml(text, reading) {
    if (reading && Study.buildRubyHtml) {
      const html = Study.buildRubyHtml(text, reading, Study.profile.pitchAccentOn);
      // Alignment can fail on a partial reading; fall back to the
      // index annotator so kanji still get furigana.
      if (html.includes('<ruby') || !/[一-龯㐀-䶿々ヶ]/.test(String(text || ''))) return html;
    }
    return quizTextHtml(text);
  }
  // Quest-board jpPrompt carries inline parenthetical readings
  // (代々木公園(よよぎこうえん)); render those as ruby on the word
  // instead of a bracketed second reading in the sentence.
  function promptRubyHtml(text) {
    const str = String(text == null ? '' : text);
    const re = /([一-龯㐀-䶿々ヶぁ-んァ-ヶー]+)\s*\(([ぁ-んァ-ヶー]+)\)/g;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(str)) !== null) {
      out += quizTextHtml(str.slice(last, m.index));
      out += sentenceRubyHtml(m[1], m[2]);
      last = m.index + m[0].length;
    }
    out += quizTextHtml(str.slice(last));
    return out;
  }
  // Cycle 292: explanation list rendering. quizExplanationExtras
  // emits structured lines (section title, then ・ items); render
  // them as a heading + list instead of one running line. Plain
  // explanation text before the first section stays inline.
  const EXPL_SECTIONS = ['주요 단어', '문법 포인트', 'Key words', 'Grammar Point'];
  function explanationHtml(text) {
    const lines = String(text == null ? '' : text).split('\n');
    if (!lines.some((l) => EXPL_SECTIONS.includes(l.trim()))) {
      return quizTextHtml(text);
    }
    let html = '';
    let inList = false;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (EXPL_SECTIONS.includes(line)) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<div class="expl-head">${quizTextHtml(line)}</div>`;
      } else if (line.startsWith('・')) {
        if (!inList) { html += '<ul class="expl-list">'; inList = true; }
        html += `<li>${quizTextHtml(line.slice(1))}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<div class="expl-body">${quizTextHtml(line)}</div>`;
      }
    }
    if (inList) html += '</ul>';
    return html;
  }
  function wordTtsText(word, reading) {
    return (reading && /[ぁ-んァ-ヶー]/.test(reading)) ? reading : (word || reading || '');
  }

  /*DIARY-DRAFT-CORE-START*/
  // Cycle 233: the diary textarea had no draft at all — switching
  // phone tabs re-renders phoneBody, so a half-written diary was
  // lost on tab switch, phone close, reload, or a crash (the board
  // compose box at least survives re-renders in memory). Autosave
  // the draft to localStorage on every edit and restore it on the
  // next render; a successful submit clears it. The key stays out
  // of the save export, like the community write intents.
  const DIARY_DRAFT_KEY = 'kotoba_diary_draft_v1';
  const DIARY_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const DIARY_DRAFT_MAX = 2000;
  function diaryDraftRecord(text, prompt, nowMs) {
    const body = typeof text === 'string' ? text.slice(0, DIARY_DRAFT_MAX) : '';
    if (!body.trim() || !isFinite(nowMs)) return null;
    return {
      text: body,
      prompt: typeof prompt === 'string' ? prompt.slice(0, 200) : '',
      at: nowMs,
    };
  }
  function diaryDraftDecision(raw, nowMs) {
    if (!raw) return { action: 'none' };
    let rec = null;
    try { rec = JSON.parse(raw); } catch (e) { return { action: 'discard' }; }
    if (!rec || typeof rec.text !== 'string' || !rec.text.trim()
        || !isFinite(rec.at) || !isFinite(nowMs)
        || nowMs - rec.at > DIARY_DRAFT_TTL_MS || rec.at - nowMs > DIARY_DRAFT_TTL_MS) {
      return { action: 'discard' };
    }
    return {
      action: 'restore',
      text: rec.text.slice(0, DIARY_DRAFT_MAX),
      prompt: typeof rec.prompt === 'string' ? rec.prompt : '',
    };
  }
  /*DIARY-DRAFT-CORE-END*/
  function saveDiaryDraft(text, prompt) {
    try {
      const rec = diaryDraftRecord(text, prompt, Date.now());
      if (rec) localStorage.setItem(DIARY_DRAFT_KEY, JSON.stringify(rec));
      else localStorage.removeItem(DIARY_DRAFT_KEY);
    } catch (e) { /* private mode / quota: draft is best-effort */ }
  }
  function clearDiaryDraft() {
    try { localStorage.removeItem(DIARY_DRAFT_KEY); } catch (e) {}
  }

  /*CUSTOM-DRAFT-CORE-START*/
  // Cycle 720: the custom-word form and the pasted word list
  // (cycles 280/282) only survived re-renders in memory -- a
  // reload, crash, or accidental tab close ate a half-typed word
  // or a whole pasted list (up to 100+ words). Diary (233), board
  // (234), and ema (717) drafts already autosave; this surface
  // does too. One device-local record holds both drafts plus the
  // edit target, so a restored edit stays an edit instead of
  // turning into a duplicate add. The key stays out of the save
  // export, like the other compose drafts (cycle 627 audit).
  const CUSTOM_DRAFT_KEY = 'kotoba_custom_word_draft_v1';
  const CUSTOM_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const CUSTOM_DRAFT_CAPS = { word: 100, reading: 100, meaning: 200,
    exampleJa: 500, list: 20000, editKey: 200 };
  function customDraftField(value, cap) {
    return typeof value === 'string' ? value.slice(0, cap) : '';
  }
  function customDraftRecord(word, list, editKey, nowMs) {
    if (!isFinite(nowMs)) return null;
    const w = word && typeof word === 'object' ? word : {};
    const rec = {
      word: customDraftField(w.word, CUSTOM_DRAFT_CAPS.word),
      reading: customDraftField(w.reading, CUSTOM_DRAFT_CAPS.reading),
      meaning: customDraftField(w.meaning, CUSTOM_DRAFT_CAPS.meaning),
      exampleJa: customDraftField(w.exampleJa, CUSTOM_DRAFT_CAPS.exampleJa),
      list: customDraftField(list, CUSTOM_DRAFT_CAPS.list),
      editKey: customDraftField(editKey, CUSTOM_DRAFT_CAPS.editKey),
      at: nowMs,
    };
    if (!rec.word.trim() && !rec.reading.trim() && !rec.meaning.trim()
        && !rec.exampleJa.trim() && !rec.list.trim()) return null;
    return rec;
  }
  function customDraftDecision(raw, nowMs) {
    if (!raw) return { action: 'none' };
    let rec = null;
    try { rec = JSON.parse(raw); } catch (e) { return { action: 'discard' }; }
    if (!rec || typeof rec !== 'object' || !isFinite(rec.at)
        || !isFinite(nowMs)
        || nowMs - rec.at > CUSTOM_DRAFT_TTL_MS
        || rec.at - nowMs > CUSTOM_DRAFT_TTL_MS) {
      return { action: 'discard' };
    }
    const clean = customDraftRecord(rec, rec.list, rec.editKey, rec.at);
    if (!clean) return { action: 'discard' };
    return { action: 'restore', word: { word: clean.word,
      reading: clean.reading, meaning: clean.meaning,
      exampleJa: clean.exampleJa }, list: clean.list,
      editKey: clean.editKey };
  }
  /*CUSTOM-DRAFT-CORE-END*/
  function saveCustomWordDraft() {
    try {
      const rec = customDraftRecord(customWordDraft, customListDraft,
        customEditKey, Date.now());
      if (rec) localStorage.setItem(CUSTOM_DRAFT_KEY, JSON.stringify(rec));
      else localStorage.removeItem(CUSTOM_DRAFT_KEY);
    } catch (e) { /* private mode / quota: draft is best-effort */ }
  }
  function loadCustomWordDraft() {
    let raw = null;
    try { raw = localStorage.getItem(CUSTOM_DRAFT_KEY); } catch (e) {}
    const decision = customDraftDecision(raw, Date.now());
    if (decision.action === 'discard') {
      try { localStorage.removeItem(CUSTOM_DRAFT_KEY); } catch (e) {}
    }
    return decision.action === 'restore' ? decision : null;
  }

  // Cycle 111: nested grammar points (keigo/diary/anime modals) get
  // the same +review path vocab chips already had. The engine
  // builder owns the card shape; owned patterns (same pattern met
  // in another lesson) render disabled as 복습 중.
  function nestedGrammarHtml(kind, parent, titleHtml, rowClass) {
    const entries = (parent.grammarPoints || [])
      .map((point) => Study.nestedGrammarEntry
        ? Study.nestedGrammarEntry(kind, parent, point) : null);
    const html = entries.map((entry, gi) => {
      if (!entry) return '';
      const owned = !!(Study.cardForEntry && Study.cardForEntry(entry));
      return `
        <div class="enc-mini-card${rowClass ? ` ${rowClass}` : ''}">
          <div class="enc-mini-head">
            <strong>${titleHtml(entry, parent.grammarPoints[gi])}</strong>
            <button type="button" class="mini-pill-btn btn-nested-grammar-srs" data-gi="${gi}" ${owned ? 'disabled' : ''}>${owned ? '복습 중' : '+복습'}</button>
          </div>
          <p>${Study.escapeHtml(parent.grammarPoints[gi].explanation || '')}</p>
        </div>`;
    }).join('');
    return { html, entries };
  }
  function bindNestedGrammar(entries) {
    encounterBody.querySelectorAll('.btn-nested-grammar-srs').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = entries[Number(btn.dataset.gi)];
        if (!entry) return;
        const added = Study.registerWord(entry);
        btn.textContent = added ? '✓ 등록됨' : '복습 중';
        btn.disabled = true;
        Sound.ui();
      });
    });
  }

  // Cycle 112: bookmarks used to exist only for vocab cards and the
  // anime modal — grammar (100), idioms (100), keigo lessons (300)
  // and diaries (300) had no save path at all. One shared button
  // shape (data attributes carry the snapshot, like the vocab card)
  // so every surface toggles through the same engine call, and the
  // bookmark tab can reopen lesson-type saves.
  const BOOKMARK_TYPE_LABELS = {
    vocab: '단어', grammar: '문법', idiom: '관용구',
    keigo: '경어', diary: '일기', quote: '애니 명대사'
  };
  function bookmarkBtnHtml(item, cls) {
    const saved = Study.isBookmarked(item.type, item.id);
    return `<button type="button"${item.btnId ? ` id="${Study.escapeHtml(item.btnId)}"` : ''} class="${cls || 'mini-pill-btn'} btn-bm ${saved ? 'active' : ''}" data-type="${Study.escapeHtml(item.type)}" data-id="${Study.escapeHtml(item.id)}" data-title="${Study.escapeHtml(item.title || '')}" data-reading="${Study.escapeHtml(item.reading || '')}" data-sub="${Study.escapeHtml(item.sub || '')}" data-ex="${Study.escapeHtml(item.exampleJa || '')}" data-audio="${Study.escapeHtml(item.audio || '')}" aria-label="북마크 토글" aria-pressed="${saved}">${ico('bookmark')}${cls && cls.includes('tool-pill') ? ' 북마크' : ''}</button>`;
  }
  function bindBookmarkButtons(scope) {
    const roots = Array.isArray(scope) ? scope : [scope];
    const buttons = [];
    for (const root of roots) {
      if (!root) continue;
      if (root.matches && root.matches('.btn-bm')) buttons.push(root);
      if (root.querySelectorAll) root.querySelectorAll('.btn-bm').forEach((el) => buttons.push(el));
    }
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const saved = Study.toggleBookmark({
          type: btn.dataset.type, id: btn.dataset.id, title: btn.dataset.title,
          reading: btn.dataset.reading || '', sub: btn.dataset.sub,
          exampleJa: btn.dataset.ex,
          ...(btn.dataset.audio ? { audio: btn.dataset.audio } : {})
        });
        btn.classList.toggle('active', saved);
        btn.setAttribute('aria-pressed', String(saved));
        Sound.ui();
      });
    });
  }

  // Speaker identity for dialogue lines: slot by first appearance of
  // line.speaker, never by turn parity — most keigo lessons run
  // ABBAB, so i % 2 flipped the A/B tag, side and colour against
  // the printed name.
  //
  // Display names are the scene's characters, not the voice mascots
  // (user feedback 2026-12-21): a pharmacy lesson shows 약사/손님,
  // not 약사 곰/토끼. Most data names already carry the role
  // (약사 곰, 곰 부장님, 토끼 사원) so stripping the animal token
  // recovers it; bare 토끼/곰 (97/300 lessons) derives the role
  // from the other speaker, then title/venue/category. Voice
  // casting (rabbit/bear fixed voices) is unchanged.
  function speakerSlots(dialogue) {
    const slots = new Map();
    for (const line of dialogue || []) {
      const name = (line && line.speaker) || '';
      if (!slots.has(name)) slots.set(name, slots.size);
    }
    return slots;
  }
  function cleanSpeakerRole(name) {
    let s = String(name || '').trim();
    const paren = s.match(/^(?:토끼|곰)\s*\((.+)\)$/);
    if (paren) return paren[1].trim();
    s = s.replace(/\s*\((?:토끼|곰)\)\s*$/, '');
    s = s.replace(/^(?:토끼|곰)\s+/, '').replace(/\s+(?:토끼|곰)$/, '');
    s = s.trim();
    return (s === '토끼' || s === '곰') ? '' : s;
  }
  // [title pattern, learner-side role, counterpart role]
  // Cycle 292: scene patterns are situation-first. The old table
  // labelled a bench commuter 승객/직원 (venue=station) and a
  // passerby 역무원 (길 안내 matched 역), a resident 승객 (지역
  // matched 역), an airport passenger 투숙객 (체크인 matched the
  // hotel scene first) and a ferry passenger 관람객 (티켓 matched
  // the cinema scene). Specific situations now win over venue and
  // generic keywords, and 역 only matches as a station word.
  const SPEAKER_SCENES = [
    [/양해|지나가/, '나', '통근객'],
    [/길 안내|방향/, '나', '행인'],
    [/지역 행사|주민회/, '주민', '주민회 회장'],
    [/관광 안내|관광 가이드/, '관광객', '가이드'],
    [/봉사/, '참가자', '봉사 담당'],
    [/취미 소개/, '나', '동호인'],
    [/초대.*거절|거절.*초대/, '나', '선배'],
    [/회의실/, '사원', '총무 직원'],
    [/분실물/, '승객', '역무원'],
    [/동호회/, '회원', '회장'],
    [/멘토링|연장자/, '후배', '선배'],
    [/경비 정산/, '사원', '경리'],
    [/어른께/, '나', '할아버지'],
    [/공항|항공|비행|승무원/, '승객', '객실 승무원'],
    [/페리|배편|선박/, '승객', '직원'],
    [/약국|약사/, '손님', '약사'],
    [/병원|진료|의사|치과/, '환자', '의사'],
    [/호텔|료칸|숙박|체크인|체크아웃|콘시어지|프론트/, '투숙객', '호텔 직원'],
    [/영화|극장|공연|티켓|매표/, '관람객', '매표원'],
    [/미용|헤어|네일/, '손님', '미용사'],
    [/사진관|사진/, '손님', '사진사'],
    [/도서관|사서/, '이용객', '사서'],
    [/면접/, '지원자', '면접관'],
    [/학교|수업|선생|교수|강의|학원/, '학생', '선생님'],
    [/식당|라멘|카페|레스토랑|주문|메뉴/, '손님', '점원'],
    [/편의점|마트|상점|가게|쇼핑|계산|백화점/, '손님', '점원'],
    [/택시|버스|기사/, '승객', '기사'],
    [/(^|[^지])역($|[^사])|전철|기차|환승/, '승객', '역무원'],
    [/은행|계좌|송금/, '고객', '은행원'],
    [/우체국|택배|배송|소포/, '고객', '직원'],
    [/렌터카|렌트|자동차/, '고객', '직원'],
    [/스파|온천|마사지|사우나/, '손님', '직원'],
    [/결혼|신랑|신부|하객/, '하객', '신랑'],
    [/부동산|집|이사|계약.*방|방.*계약/, '고객', '부동산 직원']
  ];
  const SPEAKER_VENUES = {
    office: ['사원', '상사'],
    konbini: ['손님', '점원'],
    station: ['승객', '역무원'],
    ramen: ['손님', '점원']
  };
  function counterpartRole(otherRole) {
    if (!otherRole) return '';
    if (/면접관/.test(otherRole)) return '지원자';
    if (/선생|교수|강사/.test(otherRole)) return '학생';
    if (/부장|임원|선배|동료|담당|상사|사장|이사|회장|팀장|과장|차장|대리|사원|신입/.test(otherRole)) return '사원';
    if (/고객|투숙객|관람객|승객|손님|환자|학생|지원자|학부모/.test(otherRole)) return '직원';
    if (/직원|점원|약사|미용사|기사|접수|매표원|사진사|사서|콘시어지|지배인|점장|나카이|승무원|역무원|은행원|경리|안내/.test(otherRole)) return '손님';
    if (/이웃/.test(otherRole)) return '이웃';
    if (/할아버지|할머니/.test(otherRole)) return '손님';
    return '';
  }
  // Map raw speaker name -> scene character label for one lesson.
  function displaySpeakers(lesson) {
    const dialogue = (lesson && lesson.dialogue) || [];
    const names = [...speakerSlots(dialogue).keys()];
    const labels = new Map();
    for (const name of names) {
      const role = cleanSpeakerRole(name);
      if (role) labels.set(name, role);
    }
    for (const name of names) {
      if (labels.has(name)) continue;
      const isLearner = name.includes('토끼');
      const other = names.find((n) => n !== name && labels.has(n));
      const title = String((lesson && lesson.title) || '');
      const scene = SPEAKER_SCENES.find(([re]) => re.test(title));
      const pair = scene ? [scene[1], scene[2]]
        : SPEAKER_VENUES[lesson && lesson.venue]
        || (lesson && lesson.category === 'business' ? ['사원', '상사']
          : lesson && lesson.category === 'hospitality' ? ['손님', '직원']
          : ['나', '상대방']);
      // Scene title wins (병원 -> 환자, not generic 손님); the other
      // speaker's role breaks ties the title cannot (부장님 -> 사원).
      let label = scene ? (isLearner ? pair[0] : pair[1])
        : other ? counterpartRole(labels.get(other)) : '';
      if (!label || (other && label === labels.get(other))) {
        label = isLearner ? pair[0] : pair[1];
      }
      labels.set(name, label);
    }
    return labels;
  }
  function speakerTag(label, slot) {
    // Cycle 184: initial from the translated role in English mode
    // (사/부 -> E/M), Korean mode keeps the Korean initial.
    const shown = (window.KotobaI18n && window.KotobaI18n.locale !== 'ko')
      ? window.KotobaI18n.t(String(label || '')) : String(label || '');
    const first = shown.trim().charAt(0);
    return first || String.fromCharCode(65 + slot);
  }

  function setGaugeRatio(el, pct) {
    if (!el) return;
    const clamped = Math.max(0, Math.min(1, (Number(pct) || 0) / 100));
    el.style.setProperty('--p', clamped.toFixed(4));
  }

  // Cycle 199: IME composition guard for search inputs. Every
  // debounced search re-renders its whole panel (destroying the
  // input) 220ms after the last keystroke; pausing mid-composition
  // (Japanese kana conversion / Korean syllable assembly) let the
  // timer fire, which cancelled the composition and dropped the
  // candidate window. Commit is now deferred until compositionend,
  // and form submits during composition are ignored by callers via
  // isComposing(). Non-IME typing keeps the exact old debounce.
  // Cycle 715: debounced searches re-render and recreate the
  // input. Restoring focus with the caret forced to the end made
  // mid-query edits jump: the next keystrokes landed at the end
  // instead of where the player was editing. Capture and restore
  // the exact selection (clamped to the recreated value).
  function searchSelection(input) {
    try {
      return {
        start: input.selectionStart,
        end: input.selectionEnd,
        direction: input.selectionDirection || 'none'
      };
    } catch (e) { return null; }
  }
  function restoreSearchSelection(input, selection) {
    if (!input) return;
    input.focus();
    const len = input.value.length;
    const clamp = (n) => Math.max(0, Math.min(len,
      Number.isFinite(n) ? n : len));
    const start = clamp(selection && selection.start);
    const end = Math.max(start, clamp(selection && selection.end));
    try {
      input.setSelectionRange(start, end,
        (selection && selection.direction) || 'none');
    } catch (e) {
      try { input.setSelectionRange(start, end); } catch (e2) {}
    }
  }
  // Cycle 716: same-surface re-renders recreated every <details>
  // row closed. Arming a deck custom-word delete hid the 정말 삭제
  // button inside the now-closed row, toggling one easy weekday
  // closed the settings row (multi-toggle meant reopening and
  // re-scrolling per day), and hub equip/title taps closed the
  // forge/achievement row being acted on; the height shrink also
  // clamped scroll. Capture open rows (id, else class + summary
  // title + occurrence among duplicates) and scroll before the
  // innerHTML swap, restore after. Tab switches clear the body
  // first (cycle 557), so their capture is empty by construction.
  function detailsOpenKey(el) {
    if (el.id) return '#' + el.id;
    const summary = el.querySelector(':scope > summary');
    const strong = summary && summary.querySelector('strong');
    const label = ((strong || summary || {}).textContent || '')
      .trim().replace(/\s+/g, ' ');
    return (el.className || '') + '|' + label;
  }
  function captureOpenDetails(root) {
    if (!root || !root.querySelectorAll) return null;
    const seen = new Map();
    const open = new Set();
    root.querySelectorAll('details').forEach((el) => {
      const base = detailsOpenKey(el);
      const idx = seen.get(base) || 0;
      seen.set(base, idx + 1);
      if (el.open) open.add(base + '#' + idx);
    });
    return { open, scrollTop: root.scrollTop || 0 };
  }
  function restoreOpenDetails(root, snap) {
    if (!root || !snap) return;
    const seen = new Map();
    root.querySelectorAll('details').forEach((el) => {
      const base = detailsOpenKey(el);
      const idx = seen.get(base) || 0;
      seen.set(base, idx + 1);
      if (snap.open.has(base + '#' + idx)) el.open = true;
    });
    if (snap.scrollTop) root.scrollTop = snap.scrollTop;
  }
  function bindImeSafeSearch(input, commit, delay) {
    if (!input || typeof commit !== 'function') return null;
    const wait = typeof delay === 'number' ? delay : 220;
    let timer = null;
    let composing = false;
    let pending = false;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        pending = false;
        commit(input.value, searchSelection(input)); // cycle 715
      }, wait);
    };
    input.addEventListener('compositionstart', () => {
      composing = true;
      clearTimeout(timer);
      timer = null;
    });
    input.addEventListener('compositionend', () => {
      composing = false;
      if (pending) { pending = false; schedule(); }
    });
    input.addEventListener('input', (e) => {
      if (composing || (e && e.isComposing)) {
        pending = true;
        clearTimeout(timer);
        timer = null;
        return;
      }
      schedule();
    });
    return {
      isComposing: () => composing,
      flush: () => {
        clearTimeout(timer);
        timer = null;
        if (!composing) { pending = false; commit(input.value, searchSelection(input)); } // cycle 715
      }
    };
  }

  const phoneBody = document.getElementById('phone-body');
  const phoneProgFill = document.getElementById('phone-prog-fill');
  const phoneProgPct = document.getElementById('phone-prog-pct');
  const levelTestDialog = document.getElementById('level-test-dialog');
  const levelTestBody = document.getElementById('level-test-body');
  const encounterDialog = document.getElementById('encounter-dialog');
  const encounterTitle = document.getElementById('encounter-title');
  const encounterBody = document.getElementById('encounter-body');
  const mapDialog = document.getElementById('map-dialog');
  const mapDialogBody = document.getElementById('map-dialog-body');
  const rpgDialog = document.getElementById('rpg-dialog');
  const rpgDialogBody = document.getElementById('rpg-dialog-body');
  // Cycle 718: the shared dialog bodies (rpg hub/shop/vending/
  // story, encounter lessons, map, level test) kept the previous
  // surface's scroll offset -- scrolling a long shop list, closing,
  // then opening the vending machine (or a lesson, or the map)
  // landed mid-list with the header and first rows off-screen.
  // Only the hub tab switch (716) and phone tab switch (557) reset.
  // A surface open is a new surface: show, then scroll to top
  // (after showModal, since a closed dialog has no layout and a
  // scrollTop write there can be dropped). Same-surface re-renders
  // (buy, equip, answer) never call this, so their scroll stays.
  /*DIALOG-TOP-CORE-START*/
  function showDialogAtTop(dialog, body) {
    if (dialog && !dialog.open) dialog.showModal();
    if (body) body.scrollTop = 0; // cycle 718: new surface, top
  }
  /*DIALOG-TOP-CORE-END*/
  // Cycle 555 (play audit): the shared RPG dialog title follows the
  // surface (shop name / vending / guild hub), not always Shibuya guild.
  // Cycle 633: every RPG-dialog surface bumps this generation, so an
  // async rerender queued by an older surface (hub dungeon guide)
  // cannot overwrite the shop/story/ending that replaced it.
  let rpgSurfaceGeneration = 0;
  function setRpgDialogTitle(text) {
    rpgSurfaceGeneration++;
    const el = document.getElementById('rpg-dialog-title');
    if (el) el.innerHTML = `${ico('sword')} ${Study ? Study.escapeHtml(text) : text}`;
  }
  // Cycle 630: the RPG/map dialogs are shared surfaces whose lazy
  // openers (hub, vending, NPC quest, shop counter, full map) load
  // modules async and then reopen unconditionally. By the time the
  // load resolved the player could have opened another surface in
  // the same dialog (overwritten, shop session swapped), walked
  // away or changed zone (shop/vending opened remotely), or died.
  // Capture intent at tap time and revalidate on reopen, mirroring
  // cycle 628's lazyRetryStillHere: a dialog that was closed at tap
  // time and is open now belongs to a newer surface; mode/position
  // drift (>14m) or death/title drops the stale reopen. A dialog
  // already open at tap time (board -> counter jump) may replace.
  function lazyDialogIntent(dialog) {
    let st = null;
    try {
      st = window.KotobaGame && window.KotobaGame.getState
        ? window.KotobaGame.getState() : null;
    } catch (e) { /* state probe is best-effort */ }
    return {
      wasOpen: !!(dialog && dialog.open),
      mode: st ? st.mode : null,
      x: st && st.player ? st.player.x : null,
      z: st && st.player ? st.player.z : null
    };
  }
  function lazyDialogStillValid(dialog, intent) {
    if (!intent) return true;
    if (dialog && dialog.open && !intent.wasOpen) {
      toast('다른 창이 열려 있어 열지 못했어요. 다시 눌러 주세요.');
      return false;
    }
    let st = null;
    try {
      st = window.KotobaGame && window.KotobaGame.getState
        ? window.KotobaGame.getState() : null;
    } catch (e) { /* state probe is best-effort */ }
    if (!st) return true;
    if (st.dead || st.mode === 'title') return false;
    if (intent.mode && st.mode !== intent.mode) {
      toast('이동해서 취소됐어요. 다시 눌러 주세요.');
      return false;
    }
    if (intent.x !== null && st.player
      && Math.hypot(st.player.x - intent.x, st.player.z - intent.z) > 14) {
      toast('이동해서 취소됐어요. 다시 눌러 주세요.');
      return false;
    }
    return true;
  }
  if (rpgDialog) {
    rpgDialog.addEventListener('close', () => {
      // Cycle 570: closing the RPG/shop/story dialog stops its TTS
      // (encounter/level-test/phone/dialogue already did), and a
      // story scene abandoned mid-way settles per storyCloseDecision.
      if (Sound && Sound.stopVoice) Sound.stopVoice();
      settleActiveStoryOnClose();
      if (Study && Study.closeShopSession) Study.closeShopSession();
    });
  }

  // Cycle 703: shops without their own interior menu share the
  // village category menu, so their completion reward claims once
  // per category (engine menuRewardClaimed), not once per shop.
  function sharedMenuCategoryFor(shopId) {
    const interiors = window.ShibuyaInteriors;
    if (!interiors || !interiors.SHOP_MENUS || interiors.SHOP_MENUS[shopId]) return null;
    const cats = Study && Study.getShopCategories ? Study.getShopCategories(shopId) : [];
    return cats[0] || 'items';
  }

  function shopCategoryLabelsFor(shopId) {
    if (!Study || !Study.getShopCategories || !Study.getShopCategoryInfo) return [];
    return Study.getShopCategories(shopId)
      .map((cat) => {
        const info = Study.getShopCategoryInfo(cat);
        return info ? info.label : '';
      })
      .filter(Boolean);
  }

  function navigateToShop(shopId, fromModal) {
    if (!Study || !Study.db || !Array.isArray(Study.db.shops)) {
      toast('상점 위치 정보를 불러오는 중이에요.');
      return;
    }
    const shop = Study.db.shops.find((s) => s.id === shopId);
    if (!shop) {
      toast('지도에서 해당 상점 위치를 확인해 보세요.');
      return;
    }
    Sound.ui();
    if (fromModal === 'phone' && window.KotobaGame && window.KotobaGame.closePhone) {
      window.KotobaGame.closePhone();
    } else if (fromModal === 'rpg' && rpgDialog && rpgDialog.open) {
      rpgDialog.close();
    }
    if (window.KotobaGame && window.KotobaGame.setGpsShop) {
      window.KotobaGame.setGpsShop(shop);
    } else {
      toast(`${shop.nameKo}으로 이동해 보세요!`);
    }
  }

  let activePhoneTab = 'home';
  // Cycle 633: async phone rerenders (learn data, wardrobe bonuses)
  // must land only while that tab is still the visible surface;
  // otherwise they replaced the review/write tab the player had
  // already moved to (tab highlight and body disagreed).
  function phoneSurfaceOpen(tab) {
    const modal = document.getElementById('phone-modal');
    return !!(modal && !modal.classList.contains('hidden')
      && activePhoneTab === tab);
  }
  let learnDataLoadPending = false;
  // Cycle 283: armed postpone confirmation (survives tab re-renders).
  let postponeArmed = { days: 0, until: 0, at: 0 }; // cycle 686: at
  let activeLearnSub = 'vocab';
  let learnFilterCat = 'all';
  let learnQuery = '';
  let learnLimit = 25;
  let learnBookmarkOnly = false; // cycle 113: 북마크만 filter per learn sub-tab
  let learnDoneOnly = false; // cycle 115: 완료만 filter (completed revisit)
  let codexStateFilter = 'all'; // cycle 117: all/collected/seen/unseen
  let learnLevelFilter = 'all'; // cycle 159: keigo Lv / diary difficulty cohort
  let learnCodexCatFilter = 'all'; // cycle 160/162: grammar/idiom/anime + keigo/diary category
  // Cycle 657: wrong picks per codex quiz item, kept across
  // close/reopen and list re-renders so elimination cannot reset
  // the count and reclaim the full first-completion reward.
  const codexWrongCounts = new Map();
  let learnTopicFilter = 'all'; // cycle 161: vocab topic drill-down within a category
  let bookmarkTypeFilter = 'all'; // cycle 113: bookmarks tab type chips
  let codexRevealAll = false; // cycle 8: silhouette codex vs study list
  let reviewFlipped = false;
  // Cycle 15 review session: a bounded set (goal 10) instead of the raw
  // due avalanche. rating-1 cards requeue at the session tail (max 2
  // requeues); their FSRS lapse is submitted once, re-answers only
  // graduate the card inside the session.
  let reviewSession = null;
  let deckManageOpen = false; // cycle 114: deck search/suspend panel
  let deckQuery = '';
  let deckFilter = 'all';
  // Cycle 720: restore the autosaved custom-word/list draft.
  const restoredCustomDraft = loadCustomWordDraft();
  let customWordDraft = restoredCustomDraft ? restoredCustomDraft.word
    : { word: '', reading: '', meaning: '', exampleJa: '' }; // cycle 280
  let customEditKey = restoredCustomDraft ? restoredCustomDraft.editKey : ''; // cycle 281: deck key being edited, '' = adding
  let customDeleteKey = ''; // cycle 281: two-step delete arm
  let customDeleteArmedAt = 0; // cycle 686
  let customListDraft = restoredCustomDraft ? restoredCustomDraft.list : ''; // cycle 282: pasted word list, survives re-renders
  if (restoredCustomDraft) deckManageOpen = true; // cycle 720: draft waits inside
  let sharedWordNotice = false; // cycle 288: share-target prefill awaiting a meaning
  let activeSpeechRecognition = null; // cycle 289: one live recognizer at a time
  let mobDexFilter = 'all'; // cycle 120: all/missing/found monster codex
  let achCatFilter = 'all'; // cycle 164: achievement category chips
  let achStateFilter = 'all'; // cycle 164: all/gold/progress achievement state
  let costumeSlotFilter = 'all'; // cycle 166: costume shop slot chips
  let gearSlotFilter = 'head'; // cycle 190: avatar gear slot
  let costumeStateFilter = 'all'; // cycle 166: all/owned/equipped/buyable/locked
  let bagQuery = ''; // cycle 167: bag search text
  let bagCatFilter = 'all'; // cycle 167: all/consumable/material/quest bag chips
  let bagSelectedId = null; // cycle 491: slot-grid selection (detail panel)
  let costumeSelectedId = null; // cycle 492: wardrobe slot selection
  let gearSelectedId = null; // cycle 492: gear slot selection
  let questExpandedId = '__auto__'; // cycle 493: simple quest list expansion
  let dungeonGuideId = 'shibuya'; // cycle 346: selected dungeon in hub guide
  let dungeonTypeFilter = 'all'; // cycle 171: all/combat/treasure/rest/boss floor chips
  let dungeonStateFilter = 'all'; // cycle 171: all/chest/rare/decayed/unreached floor state
  let forestKindFilter = 'all'; // cycle 172: all/gather/mob forest guide chips
  let forestStateFilter = 'all'; // cycle 172: all/full/decayed forest quota state
  let forgeKindFilter = 'all'; // cycle 173: all/ramen/weapon/craft/pharmacy forge chips
  let forgeStateFilter = 'all'; // cycle 173: all/ready/owned/blocked forge state
  let questQuery = ''; // cycle 174: quest board search text
  let questChainFilter = 'all'; // cycle 174: all/main/side quest chips
  let questStateFilter = 'all'; // cycle 174: all/ready/active/available/done quest state
  let mobDexQuery = ''; // cycle 175: monster codex search text
  let mobDexHabitatFilter = 'all'; // cycle 175: all/outskirts/dungeon/boss habitat chips
  let mobDexWeakFilter = 'all'; // cycle 175: registered-only weakness chips (spoiler-safe)
  let writePromptOffset = 0; // cycle 176: writing-topic shuffle offset
  let writingDeleteArm = { id: '', at: 0 }; // cycle 687: two-tap writing delete
  let writingShareArm = { id: '', at: 0 }; // cycle 688: two-tap share/unshare
  let shopSellAllArm = { id: '', qty: 0, at: 0 }; // cycle 689: two-tap bulk sell
  let offeringArm = { currency: '', at: 0 }; // cycle 690: two-tap offering
  let shopBuyBulkArm = { id: '', qty: 0, at: 0 }; // cycle 691: two-tap bulk buy
  let weaponForgeArm = { id: '', at: 0 }; // cycle 692: two-tap weapon forge
  let fashionBuyArm = { key: '', at: 0 }; // cycle 693: two-tap pricey fashion/costume buy
  let craftRecipeArm = { id: '', at: 0 }; // cycle 694: two-tap pricey material craft
  let streakFreezeArmAt = 0; // cycle 695: two-tap streak-freeze buy
  let bagUseArm = { id: '', at: 0 }; // cycle 706: two-tap quest-reserved bag use
  // Cycle 702: study-ui arms expire in the handler at 6s and the
  // render label checks the expiry, but nothing re-renders at
  // expiry, so a 정말 label stayed on screen indefinitely (701
  // fixed the render condition, not the on-screen label; board /
  // diary / chat arms already restore via timer). Restore the
  // unarmed label in place at expiry -- no rerender, so scroll and
  // typing are untouched. A captured stale armed label is mapped
  // back to its unarmed form.
  function scheduleConfirmArmLabelRestore(findBtn, restoreHtml, expiryMs) {
    const btn = findBtn ? findBtn() : null;
    if (!btn) return;
    const armedHtml = btn.innerHTML;
    const restore = String(restoreHtml == null ? armedHtml : restoreHtml)
      .replace('정말 보호권 구매', '스트릭 보호권')
      .replace(/정말 \+(\d+)일 미룰까요\?/, '+$1일 미루기')
      .replace('정말 공유 취소', '공유 취소')
      .replace('정말 공유', '피드에 공유하기')
      .replace('정말 구매 ', '')
      .replace('정말 퀘스트용 사용', '사용하기') // cycle 706
      .replace('정말 ', '');
    if (restore === armedHtml) return;
    setTimeout(() => {
      if (btn.isConnected && btn.innerHTML === armedHtml) {
        btn.innerHTML = restore; // cycle 702
      }
    }, expiryMs || 6100);
  }
  // Cycle 26 per-card mode state. Reset whenever the head card changes
  // or a rating is submitted, so a requeued card gets a fresh mode.
  let reviewCardState = null;
  // Cycle 237: hidden time is not thinking time. The card clock
  // (startedAt -> answeredAt/rating) feeds calibratedRating's 20s
  // slow cap, so answering after a phone call graded a fast recall
  // as Hard. Shift both stamps forward by the hidden span on
  // resume; shifting answeredAt too keeps an already-answered
  // card's elapsed unchanged.
  let reviewHiddenAt = document.hidden ? Date.now() : 0;
  function markReviewHidden() {
    if (!reviewHiddenAt) reviewHiddenAt = Date.now();
  }
  function resumeReviewClock() {
    if (!reviewHiddenAt) return;
    const hiddenAt = reviewHiddenAt;
    reviewHiddenAt = 0;
    const st = reviewCardState;
    if (!st || !Study.activeClockShiftMs) return;
    const shift = Study.activeClockShiftMs(hiddenAt, Date.now(), st.startedAt);
    if (shift > 0) {
      st.startedAt += shift;
      if (st.answeredAt) st.answeredAt += shift;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') markReviewHidden();
    else resumeReviewClock();
  });
  window.addEventListener('pagehide', markReviewHidden);
  window.addEventListener('pageshow', () => {
    if (document.visibilityState !== 'hidden') resumeReviewClock();
  });
  // Cycle 267: review keyboard shortcuts. A desktop review session
  // was mouse-only — every card meant hunting the flip button, the
  // choice, then the rating row — while Anki-style Space/1-4 flow
  // is the muscle memory learners bring. The handler only clicks
  // the buttons already on screen, so rating caps, hint recording
  // and undo all keep their existing paths. Pure decision first:
  // repeats, browser modifiers, IME composition and editable
  // focus (typing mode) never fire; Space/Enter on a focused
  // button stays native so it cannot double-activate.
  function reviewKeyDecision(input) {
    const o = input || {};
    if (o.repeat || o.modifier || o.composing || o.editable) return null;
    const code = String(o.code || '');
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    if (digit) {
      const n = Number(digit[1]);
      if (o.choiceCount > 0) return n <= o.choiceCount ? 'choice:' + (n - 1) : null;
      if (o.hasRating) return n <= 4 ? 'rate:' + n : null;
      return null;
    }
    if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
      if (o.buttonFocus) return null;
      return o.hasFlip ? 'flip' : null;
    }
    if (code === 'KeyR') return o.hasAudio ? 'audio' : null;
    if (code === 'KeyU') return o.hasUndo ? 'undo' : null;
    return null;
  }
  document.addEventListener('keydown', (e) => {
    if (activePhoneTab !== 'review') return;
    const modal = document.getElementById('phone-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    if (document.querySelector('dialog[open]')) return;
    const t = e.target;
    const editable = !!(t && (t.isContentEditable
      || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '')));
    const flipBtn = phoneBody.querySelector('#btn-fsrs-flip');
    const choices = phoneBody.querySelectorAll('.review-choice');
    const audioBtn = phoneBody.querySelector('#btn-fsrs-audio');
    const undoBtn = phoneBody.querySelector('#btn-review-undo');
    const action = reviewKeyDecision({
      code: e.code, repeat: e.repeat,
      modifier: e.ctrlKey || e.metaKey || e.altKey,
      composing: e.isComposing || e.keyCode === 229,
      editable,
      buttonFocus: !!(t && /^(BUTTON|A)$/.test(t.tagName || '')),
      hasFlip: !!flipBtn, choiceCount: choices.length,
      hasRating: !!phoneBody.querySelector('.fsrs-rate'),
      hasAudio: !!audioBtn, hasUndo: !!undoBtn
    });
    if (!action) return;
    e.preventDefault();
    if (action === 'flip') flipBtn.click();
    else if (action === 'audio') audioBtn.click();
    else if (action === 'undo') undoBtn.click();
    else if (action.startsWith('choice:')) {
      const btn = choices[Number(action.slice(7))];
      if (btn) btn.click();
    } else if (action.startsWith('rate:')) {
      const btn = phoneBody.querySelector(
        '.fsrs-rate[data-r="' + action.slice(5) + '"]');
      if (btn && !btn.disabled) btn.click();
    }
  });
  // Cycle 64: a listening card the player cannot hear (sound off,
  // SFX volume zero, or no Japanese voice and no recorded MP3 for
  // this word) would be graded on a guess. Swap it to recognition
  // with no penalty and say why; once swapped it stays swapped for
  // this card even if sound comes back mid-card.
  function applyListeningGate(card, st) {
    if (!st || st.mode !== 'listening' || st.answered) return st;
    const gate = Sound.voiceGate ? Sound.voiceGate(wordTtsText(card.word, card.reading)) : null;
    if (gate && !gate.audible) {
      st.mode = 'recognition';
      st.choices = [];
      st.answer = '';
      st.played = false;
      st.gateReason = gate.reason;
    }
    return st;
  }
  function ensureReviewCardState(card) {
    const cardKey = Study.cardKeyOf ? Study.cardKeyOf(card) : card.word;
    if (reviewCardState && reviewCardState.cardKey === cardKey
      && reviewCardState.reps === (card.reps || 0)) {
      return applyListeningGate(card, reviewCardState);
    }
    const planned = reviewSession && reviewSession.modesByWord
      ? reviewSession.modesByWord[cardKey] : null;
    const mode = planned
      || (Study.chooseReviewMode ? Study.chooseReviewMode(card) : 'recognition');
    // Cycle 83: full canonical pool (idioms, lesson vocab, deck) so
    // same-type, length-matched distractors exist for every card kind.
    const pool = Study.getReviewChoicePool
      ? Study.getReviewChoicePool()
      : ((Study.db && Study.db.vocab) || []).concat(Study.getAllDeckWords());
    const built = (mode === 'listening' || mode === 'cloze' || mode === 'reverse')
      && Study.buildReviewChoices
      ? Study.buildReviewChoices(card, mode, pool) : { choices: [], answer: '' };
    reviewCardState = {
      word: card.word, cardKey, reps: card.reps || 0, mode,
      choices: built.choices, answer: built.answer,
      startedAt: Date.now(), answered: false, correct: false,
      hintUsed: false, picked: '', played: false, gateReason: '',
      clozeKoShown: false
    };
    return applyListeningGate(card, reviewCardState);
  }
  function weaknessHtml() {
    if (!Study.getReviewWeakness) return '';
    const w = Study.getReviewWeakness();
    if (!w.total) return '';
    const chips = w.modes.map((m) =>
      `<span class="weak-chip">${Study.escapeHtml(m.label)} ${m.accuracy}% (${m.correct}/${m.seen})</span>`).join('');
    // Cycle 118: weak words are actionable rows — meaning, miss
    // count/accuracy and schedule state, tap to open the card in
    // deck management (suspend/resume, next review) instead of a
    // dead text list the player cannot act on.
    const weakState = { due: '오늘 예정', waiting: '대기 중', suspended: '보류 중', scheduled: '예정됨' };
    const weak = w.weakWords.length
      ? `<div class="weak-words"><span class="weak-words-label">자주 틀린 단어</span>${w.weakWords.map((x) => `
        <button type="button" class="weak-word-row" data-weak-word="${Study.escapeHtml(x.word)}" ${x.inDeck ? '' : 'disabled'} aria-label="${Study.escapeHtml(x.word)} 덱 관리에서 보기">
          <span class="weak-word-main"><strong>${Study.escapeHtml(x.word)}</strong>${x.reading && x.reading !== x.word ? `<span class="weak-word-reading">${Study.escapeHtml(x.reading)}</span>` : ''}<span class="weak-word-meaning">${Study.escapeHtml(x.meaning || '')}</span></span>
          <span class="weak-word-meta">${x.misses}회 틀림 · 정답률 ${x.accuracy}% · ${x.inDeck ? (weakState[x.state] || '') : '덱에 없음'}</span>
        </button>`).join('')}</div>` : '';
    const tip = w.weakestMode && w.weakestMode.accuracy < 80
      ? `<div class="weak-tip">가장 약한 모드는 ${Study.escapeHtml(w.weakestMode.label)}예요. 다음 세션에 집중 배정해 둘게요.</div>` : '';
    return `<details class="deck-head-details review-detail-fold"><summary>답안 기록 ${w.total}개 · 정답률 ${w.accuracy}%</summary><div class="weakness-box"><div class="weak-chips">${chips}</div>${weak}${tip}</div></details>`;
  }
  // Cycle 118: tapping a weak word opens deck management filtered
  // to that card, so the player can check its schedule or park it.
  function bindWeakness() {
    phoneBody.querySelectorAll('.weak-word-row:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => {
        deckQuery = btn.dataset.weakWord || '';
        deckFilter = 'all';
        deckManageOpen = true;
        Sound.ui();
        renderReviewTab();
        const panel = phoneBody.querySelector('.deck-manage');
        if (panel) panel.scrollIntoView({ block: 'start' });
      });
    });
  }
  function weeklyGoalHtml() {
    if (!Study.getWeeklyGoal) return '';
    const w = Study.getWeeklyGoal();
    const dots = Array.from({ length: w.activeTarget }, (_, i) =>
      `<span class="weekly-dot${i < w.activeCount ? ' on' : ''}"></span>`).join('');
    const pct = Math.min(100, Math.round((w.reviews / w.reviewTarget) * 100));
    const combatPct = Math.min(100, Math.round(((w.combat || 0) / (w.combatTarget || 20)) * 100));
    const weeklyBox = `<div class="weekly-goal-box">
      <div class="weekly-goal-head"><strong>이번 주 목표</strong><span>${w.weekStart.slice(5)} ~ ${w.weekEnd.slice(5)} · ${w.daysLeft}일 남음</span></div>
      <div class="weekly-goal-row"><span>활동일 ${w.activeCount}/${w.activeTarget}일</span><span class="weekly-dots">${dots}</span></div>
      <div class="weekly-goal-row"><span>복습 ${w.reviews}/${w.reviewTarget}개</span><span class="weekly-bar"><span style="width:${pct}%"></span></span></div>
      <div class="weekly-goal-row"><span>전투·탐험 ${w.combat || 0}/${w.combatTarget || 20}회</span><span class="weekly-bar"><span style="width:${combatPct}%"></span></span></div>
      ${w.claimable
        ? `<button type="button" id="btn-weekly-claim" class="btn-primary-sm" style="margin-top:8px">주간 보상 받기 (스탬프 ${w.reward.stamps} · ¥${w.reward.yen.toLocaleString()})</button>`
        : w.claimed ? '<div class="weak-tip">이번 주 보상 수령 완료. 다음 주에 또 만나요!</div>' : ''}
    </div>`;
    // Cycle 505: claimable stays one-tap visible; otherwise fold.
    return w.claimable ? weeklyBox
      : `<details class="deck-head-details review-detail-fold"><summary>이번 주 목표 · 복습 ${w.reviews}/${w.reviewTarget}개</summary>${weeklyBox}</details>`;
  }
  // Cycle 36 today-plan checklist (phone home): the same plan the
  // title shows — review session, daily words, daily quests, weekly
  // goal — with tap-to-go rows and one-tap reward claims, so home
  // answers "what do I do today" without hunting through tabs.
  // Cycle 109: open the specific next modal lesson the engine
  // picked (guided CTA / today-plan leg), not just its list tab.
  function openNextLesson(kind, id) {
    const next = (kind && id) ? { kind, id }
      : (Study.getNextLesson ? Study.getNextLesson() : null);
    if (!next) return false;
    if (next.kind === 'diary') {
      const d = (Study.db.diaries || []).find((x) => x.id === next.id);
      if (d) { openDiaryModal(d); return true; }
    } else if (next.kind === 'keigo') {
      const l = (Study.db.keigo || []).find((x) => x.id === next.id);
      if (l) { openKeigoModal(l); return true; }
    } else if (next.kind === 'anime') {
      const a = (Study.db.animeQuotes || []).find((x) => x.id === next.id);
      if (a) { openAnimeModal(a); return true; }
    }
    return false;
  }

  function todayPlanHtml(planInput) {
    if (!planInput && !Study.getTodayPlan) return '';
    const plan = planInput || Study.getTodayPlan();
    const pct = plan.totalCount
      ? Math.round((plan.doneCount / plan.totalCount) * 100) : 100;
    const head = plan.allDone
      ? `${ico('trophy')} 오늘 할 일 완료!`
      : `${ico('check')} 오늘 할 일 ${plan.doneCount}/${plan.totalCount}`
        + (plan.estMinutes ? ` · 약 ${plan.estMinutes}분` : '');
    const rows = plan.items.map((item) => {
      const mark = item.state === 'done' ? ico('check')
        : item.state === 'claimable' ? ico('gift') : ico(item.icon || 'target');
      const claimBtn = item.kind === 'quests' && item.claimableCount > 0
        ? `<button type="button" class="plan-claim-btn" id="plan-claim-quests">보상 받기</button>`
        : item.kind === 'weekly' && item.state === 'claimable'
          ? `<button type="button" class="plan-claim-btn" id="btn-weekly-claim">보상 받기</button>`
          : '';
      // Cycle 58: daily-words row opens the daily panel in-game; it
      // used to be display-only and the panel lived on the title.
      const tappable = (['review', 'repair', 'level-test', 'quests', 'beginner', 'lesson'].includes(item.kind)
        && item.state !== 'done') || item.kind === 'daily-words';
      // Cycle 513 (UI overhaul stage 23): plan rows are one line
      // (Animal Crossing style). The detail line under every label
      // mostly repeated the counts in the label; tapping a row
      // already opens the tab that holds the full info, so the
      // detail rides in the aria-label. The weekly row is not
      // tappable, so its leg breakdown stays reachable in a fold.
      const inner = `<span class="plan-mark">${mark}</span>
        <span class="plan-text"><span class="plan-label">${Study.escapeHtml(item.label)}</span></span>${claimBtn}`
        + (tappable && !claimBtn ? '<span class="plan-chevron" aria-hidden="true">›</span>' : '');
      const cls = `plan-row${item.state === 'done' ? ' done' : ''}${item.daily ? '' : ' weekly'}`;
      const aria = ` aria-label="${Study.escapeHtml(item.label)} · ${Study.escapeHtml(item.detail)}"`;
      if (tappable && !claimBtn) {
        return `<button type="button" class="${cls} plan-row-btn" data-plan-kind="${item.kind}"${aria}>${inner}</button>`;
      }
      if (item.kind === 'weekly' && !claimBtn) {
        return `<details class="plan-row-wrap"><summary class="${cls}">${inner}<span class="plan-chevron" aria-hidden="true">▾</span></summary>`
          + `<div class="plan-detail">${Study.escapeHtml(item.detail)}</div></details>`;
      }
      return `<div class="${cls}"${aria}>${inner}</div>`;
    }).join('');
    return `<div class="today-plan phone-plan">
      <div class="today-plan-head"><span>${head}</span></div>
      <div class="today-plan-bar"><span style="width:${pct}%"></span></div>
      ${rows}
    </div>`;
  }
  // Cycle 168: home reference guides collapse. Six guides (38
  // rows) sat between the today plan and WOTD/quests/travel,
  // burying actionable content ~4,500px down a 5,369px home.
  // Each guide is now a <details> whose summary keeps the label
  // and the live summary numbers visible; rows expand on tap.
  // Cycle 169: same collapse for the mascot tab (8 guides, 67
  // rows burying breed pick at 3,941px / shop at 4,673px of a
  // 5,880px tab) and the guild combat tab (4 guides, 23 rows,
  // 3,306px). Summary numbers stay visible while collapsed.
  function collapsibleGuideHtml(icon, label, summaryCls, summaryHtml, bodyHtml) {
    // Cycle 507 (UI overhaul stage 17): guide summaries stay one
    // line while closed (Animal Crossing style). A second summary
    // line after <br> (mascot guides) or a trailing card-ex note
    // (combat guides) moves into the fold instead of always
    // showing under the label.
    let head = String(summaryHtml || '');
    let note = '';
    const brAt = head.indexOf('<br>');
    const noteAt = head.indexOf('<div class="card-ex">');
    const cutAt = brAt >= 0 && (noteAt < 0 || brAt < noteAt) ? brAt : noteAt;
    if (cutAt >= 0) {
      note = head.slice(cutAt + (cutAt === brAt ? 4 : 0)).trim();
      head = head.slice(0, cutAt).trim();
    }
    const body = note
      ? `<div class="guide-note-row">${note}</div>${bodyHtml}`
      : bodyHtml;
    return `
      <details class="home-guide">
        <summary class="home-guide-summary">
          <span class="phone-section-label" data-expand-label="펼치기 ▾" data-collapse-label="접기 ▴">${icon ? ico(icon) + ' ' : ''}${label}</span>
          <span class="daily-reward-summary ${summaryCls}">${head}</span>
        </summary>
        ${body}
      </details>`;
  }
  // Cycle 520 (UI overhaul stage 30): guide rows inside the home
  // and review-schedule folds were two-line text rows (head +
  // always-open detail). One-line pill rows now; the detail lives
  // in the row fold, opened only when wanted.
  function guideRowHtml(cls, headHtml, tagHtml, detailHtml) {
    return `
      <details class="guide-row-wrap">
        <summary class="quest-row guide-row daily-reward-row ${cls}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${headHtml}</strong></span>${tagHtml || ''}<span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
        <div class="forge-row-detail guide-row-detail"><div class="daily-reward-detail">${detailHtml}</div></div>
      </details>`;
  }
  function homeGuideHtml(icon, label, summaryCls, summaryHtml, cardCls, rows) {
    return collapsibleGuideHtml(icon, label, summaryCls, summaryHtml,
      `<div class="phone-card daily-reward-guide ${cardCls}">${rows}</div>`);
  }
  // Cycle 139: today's remaining full-reward slots. The caps used
  // to reveal themselves only in the payoff toast after the player
  // had already spent the attempt; home now shows what is left and
  // what the decayed payoff will be before choosing an activity.
  function dailyRewardGuideHtml() {
    if (!Study.getDailyRewardGuide) return '';
    const guide = Study.getDailyRewardGuide();
    const rows = guide.rows.map((row) => guideRowHtml(
      row.exhausted ? 'exhausted' : '',
      `${Study.escapeHtml(row.group)} · ${Study.escapeHtml(row.label)}`,
      `<span class="mini-tag${row.exhausted ? '' : ' gold'}">${row.exhausted ? '전액 소진' : `전액 ${row.left}/${row.cap}회 남음`}</span>`,
      `전액 ${Study.escapeHtml(row.fullReward)} · 이후 ${Study.escapeHtml(row.decayedReward)}${row.note ? `<br>${Study.escapeHtml(row.note)}` : ''}`)).join('');
    return homeGuideHtml('gift', '오늘 전액 보상', '',
      `<strong>전액 보상 ${guide.totalLeft}/${guide.totalCap}회 남음</strong><span>활동 ${guide.availableCount}종 가능 · ${guide.exhaustedCount}종 소진 · KST 자정 초기화</span>`,
      '', rows);
  }
  // Cycle 141: weather/time/season rules. Durations, pause rules,
  // precipitation chances and snow share lived in game.js only.
  function weatherGuideHtml() {
    if (!Study.getWeatherGuide) return '';
    const g = Study.getWeatherGuide();
    const modeLabel = { day: '낮 朝', sunset: '노을 夕方', night: '밤 夜' };
    const weatherLabel = { clear: '맑음', rain: '비 雨', snow: '눈 雪' };
    const seasonLabel = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
    const chanceText = (m) => g.season === 'winter'
      ? `강수 ${m.precipPct}% (눈 ${m.snowPct}% · 비 ${m.rainPct}%)`
      : `비 ${m.rainPct}%`;
    const rows = [
      { head: '시간 순환', detail: g.modes.map((m) => `${modeLabel[m.mode]} ${m.minutes}분`).join(' → ')
        + ` 순서로 흘러요 · 시간 버튼으로 고정/자동 전환 · 벤치에 앉으면 ${g.seatedSpeed}배 빨리 흘러요` },
      { head: '시간이 멈추는 때', detail: '퀴즈·전투·대화·메뉴·미궁·타이틀에서는 시계가 멈춰요 · 거리·숲길·실내에서만 흘러요' },
      { head: '날씨 확률', detail: '시간대가 바뀔 때마다 다시 굴려요 · '
        + g.modes.map((m) => `${modeLabel[m.mode]} ${chanceText(m)}`).join(' · ') },
      { head: '눈과 계절', detail: `계절은 기기 날짜 기준 (봄 3~5월 · 여름 6~8월 · 가을 9~11월 · 겨울 12~2월) · 겨울 강수의 ${g.snowSharePct}%는 눈${g.christmasWeek ? ' (크리스마스 주간 12/20~26)' : ' · 크리스마스 주간(12/20~26)엔 85%'} · 그 외 계절엔 눈이 없어요` },
      { head: '시즌 단어', detail: g.words.map((w) => `${w.word}(${w.reading}) ${w.when}`).join(' · ')
        + ' — 처음 만날 때 복습 덱에 등록돼요' },
      { head: '시작 시간대', detail: '기기 시각 6~16시 낮 · 16~19시 노을 · 그 외 밤으로 시작해요 (고정한 시간대는 저장돼요)' },
    ].map((row) => guideRowHtml('weather-row',
      Study.escapeHtml(row.head), '', Study.escapeHtml(row.detail))).join('');
    return homeGuideHtml('sun', '날씨·시간·계절', 'weather-guide-summary',
      `<strong>지금 ${modeLabel[g.mode]} · ${weatherLabel[g.weather]} · ${seasonLabel[g.season]}${g.christmasWeek ? ' · 크리스마스 주간' : ''}</strong><span>${g.auto ? `자동 순환 중 · 다음은 ${modeLabel[g.nextMode]}` : '시간대 고정 중 · 시간 버튼으로 자동 순환 복귀'}</span>`,
      'weather-guide', rows);
  }
  // Cycle 142: rare-event chances. Golden/wisp/storm/golden-node
  // odds and payouts lived in dungeon/outskirts code only.
  function rareGuideHtml() {
    if (!Study.getRareEventGuide) return '';
    const g = Study.getRareEventGuide();
    const rows = [
      { head: `황금 몬스터 ${g.golden.chancePct}%`,
        detail: `미궁 전투·보물층 입장 시 굴려요 · 체력 ×${g.golden.hpMult} · XP ×${g.golden.xpMult} · ¥ ×${g.golden.yenMult} · 언령석 확정 드롭 · ${g.fleeSec}초 안에 잡지 않으면 도망가요 (방향 힌트+소리로 알려줘요)` },
      { head: `언령 위습 言霊ウィスプ ${g.wisp.chancePct}%`,
        detail: `같은 굴림의 다음 구간이에요 · 잡으면 아직 수집 안 한 단어 1개 확정 등록 · 체력 ×${g.wisp.hpMult} · XP·¥ ×${g.wisp.xpMult} · 언령석 ${g.wisp.stoneChancePct}% · 수집할 단어가 없으면 황금 몬스터로 바뀌어요 · ${g.fleeSec}초 제한` },
      { head: `언령 폭풍 ${g.storm.chancePct}%`,
        detail: `미궁 전투·보물층에서 따로 굴려요 · 그 층의 ¥ 드롭 ×${g.storm.yenMult} · 황금/위습과 겹칠 수 있어요` },
      { head: `황금 채집 ${g.goldenNode.chancePct}%`,
        detail: `요요기 숲길 입장마다 채집 노드 1개가 황금으로 빛나요 · 전액 보상 구간이면 수확 ×${g.goldenNode.qtyMult}개, 같은 아이템 반복 감쇠 중이면 ×1개예요` },
      { head: '굴림 규칙',
        detail: '미궁 굴림은 날짜(KST)+층으로 고정돼요 · 나갔다 들어와도 다시 굴리지 않고, 황금/위습 기회는 층마다 하루 1번만 써요 · 보스층·휴식층에는 나오지 않아요' },
    ].map((row) => guideRowHtml('rare-row',
      Study.escapeHtml(row.head), '', Study.escapeHtml(row.detail))).join('');
    return homeGuideHtml('star', '희귀 이벤트', 'rare-guide-summary',
      `<strong>오늘 미궁 희귀 기회 ${g.unclaimedCount}/${g.eligibleFloors.length}층 남음</strong><span>${g.claimedCount ? `사용한 층: ${g.claimedFloors.map((f) => f + 'F').join(' · ')}` : '아직 사용한 층이 없어요'} · KST 자정 초기화</span>`,
      'rare-guide', rows);
  }
  // Cycle 144: special-mode rules. Boss/purge/arena demands and
  // payoffs lived in game code only; home now explains them and
  // shows today's remaining full-reward slots before entry.
  function specialGuideHtml() {
    if (!Study.getSpecialModeGuide) return '';
    let ngCycle = 0;
    try {
      const scale = window.KotobaRpg && window.KotobaRpg.getEnemyScale
        ? window.KotobaRpg.getEnemyScale() : null;
      if (scale) ngCycle = scale.cycle || 0;
    } catch (e) { ngCycle = 0; }
    const g = Study.getSpecialModeGuide({ ngCycle });
    const todayText = (t) => t.exhausted
      ? '오늘 전액 보상 소진 · 감쇠 보상'
      : `오늘 전액 ${t.left}/${t.cap}회 남음`;
    const rows = [
      { head: `던전 최종 보스 ${g.boss.name} · 체력 ${g.boss.hp.toLocaleString()}`,
        detail: `시부야 지하 미궁 20층에서 언령대마왕을 격파한 뒤 최종 보스방으로 입장 · 약점은 ${g.boss.startWeak}부터 시작해 그로기가 끝날 때마다 바뀌어요 · 패턴은 ${g.boss.patterns.map((p) => `${p.label} ${p.shots[0]}발`).join(' → ')} 순환 · 체력 ${g.boss.phase2AtPct}% 이하 페이즈 2 (탄막 ${g.boss.patterns[0].shots[1]}발·주기 단축)${g.boss.ngCycle ? ` · ${g.boss.ngCycle + 1}회차라 체력 +${g.boss.ngHpPctPerCycle * g.boss.ngCycle}%` : ` · 회차가 오르면 체력 +${g.boss.ngHpPctPerCycle}%/회차`}` },
      { head: '보스 경어 패링',
        detail: `입장 ${g.boss.parryFirstSec}초 뒤 첫 패링, 이후 ${g.boss.parryIntervalSec[0]}초마다 (페이즈 2는 ${g.boss.parryIntervalSec[1]}초) · 정답이면 최대 체력의 ${g.boss.parryDamagePct.perfect}%(PERFECT)/${g.boss.parryDamagePct.good}%(GOOD) 피해 + 그로기 ${g.boss.parryStaggerSec.perfect}초/${g.boss.parryStaggerSec.good}초 · 그로기 중 피해 ×1.8` },
      { head: `던전 최종 보스 보상 · ${todayText(g.boss.today)}`,
        detail: `전액 ${g.boss.fullReward} · 같은 날 재격파는 ${g.boss.decayedReward}이고 패링 보상도 처음부터 감쇠돼요` },
      { head: `지하철 봉인 정화 · ${g.purge.timerSec}초 안에 ${g.purge.clearPct}% 파괴`,
        detail: `시부야역 봉인 입구에서 입장 · 복셀 ${g.purge.totalVoxels}개 중 ${g.purge.clearVoxels}개를 부수면 완료 · 코어 ${g.purge.coreScore}점/일반 ${g.purge.normalScore}점 · 무기 슬롯 ${g.purge.slots.map((s) => `${s.kanji} ${s.label} 반경 ${s.radius}`).join(' · ')}` },
      { head: `봉인 정화 보상 · ${todayText(g.purge.today)}`,
        detail: `전액 ${g.purge.fullReward} · 이후 ${g.purge.decayedReward} · ${g.purge.partialNote}` },
      { head: `스크램블 전투 아레나 · 모지바케 ${g.arena.enemies}체`,
        detail: `시부야에서 전투 안내의 시작 버튼으로 시작 · 체력 ${g.arena.enemyHp.join('/')} · 약점 속성으로 BREAK를 노려요 · ${g.arena.resumeNote} · ${g.arena.blockNote}` },
      { head: `아레나 보상 · ${todayText(g.arena.today)}`,
        detail: `전액 1체당 ${g.arena.fullPerKill} (하루 ${g.arena.today.cap}체 = 한 판 분량) · 이후 1체당 ${g.arena.decayedPerKill} · 반복 연습도 일일 퀘스트 사냥 진행은 올라요` },
    ].map((row) => guideRowHtml('special-row',
      Study.escapeHtml(row.head), '', Study.escapeHtml(row.detail))).join('');
    const leftModes = [g.boss, g.purge, g.arena].filter((m) => !m.today.exhausted).length;
    return homeGuideHtml('sword', '특수 모드', 'special-guide-summary',
      `<strong>오늘 전액 보상 남은 모드 ${leftModes}/3종</strong><span>보스 ${g.boss.today.left}/${g.boss.today.cap} · 봉인 ${g.purge.today.left}/${g.purge.today.cap} · 아레나 ${g.arena.today.left}/${g.arena.today.cap}체 · KST 자정 초기화</span>`,
      'special-guide', rows);
  }
  // Cycle 153: street-furniture rules. Vending 40% pricing, the
  // once-a-day postbox letter, bus-stop landmark GPS, planter
  // heal cooldown and first-touch words lived in game/quest code.
  function streetGuideHtml() {
    if (!Study.getStreetGuide) return '';
    let street = {};
    try {
      if (window.KotobaRpg && window.KotobaRpg.state && window.KotobaRpg.state.street) {
        street = window.KotobaRpg.state.street;
      } else {
        const raw = localStorage.getItem('kotoba_shibuya_rpg_v1');
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && parsed.street) street = parsed.street;
      }
    } catch (e) { street = {}; }
    const g = Study.getStreetGuide(street);
    const rows = g.rows.map((row) => guideRowHtml('street-row',
      Study.escapeHtml(row.head), '', Study.escapeHtml(row.detail))).join('');
    return homeGuideHtml('city', '거리 가구 안내', 'street-guide-summary',
      `<strong>${g.postbox.doneToday ? '오늘 우체통 편지 확인 완료' : '오늘 우체통 편지 확인 가능'}</strong><span>자판기 누적 ${g.vending.buys}회 · 편지는 KST 자정 초기화</span>`,
      'street-guide', rows);
  }
  // Cycle 145: daily-quest + weekly-goal rules. Composition,
  // shared per-type progress, claim expiry and the weekly legs
  // lived in engine code; home now explains them above the list.
  function dailyQuestGuideHtml(plan) {
    if (!Study.getDailyQuestGuide) return '';
    const g = Study.getDailyQuestGuide(plan
      ? { quests: plan.quests, weekly: plan.weekly } : undefined);
    const w = g.weekly;
    const rewardText = (r) => `+${r.xp} XP · 스탬프 ${r.stamps} · ¥${r.yen.toLocaleString()} · 정화 +${r.purified}`;
    const legText = (label, leg, unit) => `${label} ${Math.min(leg.value, leg.target)}/${leg.target}${unit}${leg.done ? ' 완료' : ` (${leg.left}${unit} 남음)`}`;
    const rows = [
      { head: '오늘 구성 · EASY 학습 / MEDIUM 전투·탐험 / HARD 무작위',
        detail: `${g.seedNote} · 오늘은 ${g.quests.map((q) => `${q.difficulty} 「${q.title}」 ${q.current}/${q.requirement}`).join(' · ')}` },
      { head: `오늘 보상 합계 ${rewardText(g.totalReward)}`,
        detail: g.claimableCount
          ? `지금 수령 가능한 퀘스트 ${g.claimableCount}개 · 아직 받지 않은 보상 ${rewardText(g.remainingReward)} · 수령할 때마다 정화 +3이 함께 올라요`
          : `아직 받지 않은 보상 ${rewardText(g.remainingReward)} · 수령할 때마다 정화 +3이 함께 올라요` },
      { head: '진행도 공유', detail: g.sharedProgressNote },
      { head: '수령과 만료', detail: g.claimNote },
      { head: `주간 목표 ${w.legsDone}/3 · ${w.weekStart} ~ ${w.weekEnd} (남은 기간 ${w.daysLeft}일)`,
        detail: `${legText('활동일', w.active, '일')} · ${legText('복습', w.reviews, '개')} · ${legText('전투·탐험', w.combat, '회')} · ${g.weeklyNote}` },
      { head: w.claimed ? '주간 보상 수령 완료' : w.claimable ? '주간 보상 지금 수령 가능' : '주간 보상',
        detail: `세 목표를 모두 채우면 스탬프 ${w.reward.stamps} · ¥${w.reward.yen.toLocaleString()}를 한 번 수령해요. 주가 바뀌면 진행도와 미수령 보상은 초기화돼요` },
    ].map((row) => guideRowHtml('daily-quest-row',
      Study.escapeHtml(row.head), '', Study.escapeHtml(row.detail))).join('');
    return homeGuideHtml('list', '일일 퀘스트 · 주간 목표 안내', 'daily-quest-guide-summary',
      `<strong>오늘 퀘스트 완료 ${g.doneCount}/${g.total} · 수령 가능 ${g.claimableCount}개</strong><span>수령 완료 ${g.claimedCount}개 · 주간 목표 ${w.legsDone}/3 달성 · KST 자정/월요일 초기화</span>`,
      'daily-quest-guide', rows);
  }
  function bindTodayPlan(rerender) {
    phoneBody.querySelectorAll('[data-plan-kind]').forEach((row) => {
      row.addEventListener('click', () => {
        const kind = row.dataset.planKind;
        Sound.ui();
        if (kind === 'review' || kind === 'repair') renderPhoneTab('review');
        else if (kind === 'beginner') {
          activeLearnSub = 'vocab';
          learnFilterCat = 'basics'; learnTopicFilter = 'all';
          learnQuery = '';
          learnLimit = 25;
          renderPhoneTab('learn');
        }
        else if (kind === 'lesson') { openNextLesson(); }
        else if (kind === 'level-test') { window.KotobaGame.closePhone(); openLevelTest(); }
        else if (kind === 'daily-words') {
          window.KotobaGame.closePhone();
          if (window.KotobaDaily && window.KotobaDaily.openDaily) window.KotobaDaily.openDaily();
        }
        else if (kind === 'quests') {
          const anchor = phoneBody.querySelector('.quest-list');
          if (anchor && anchor.scrollIntoView) {
            anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      });
    });
    const questClaimBtn = phoneBody.querySelector('#plan-claim-quests');
    if (questClaimBtn && Study.claimClaimableQuests) {
      questClaimBtn.addEventListener('click', () => {
        const res = Study.claimClaimableQuests();
        if (res) {
          Sound.reward();
          toast(`일일 퀘스트 보상 ${res.count}개 수령! (+${res.xp} XP, 스탬프 +${res.stamps})`);
          window.dispatchEvent(new CustomEvent('kotoba:reward-claim', { detail: { kind: 'daily-quests', count: res.count } }));
        }
        rerender();
      });
    }
    bindWeeklyClaim(rerender);
  }
  function bindWeeklyClaim(rerender) {
    const btn = phoneBody.querySelector('#btn-weekly-claim');
    if (!btn || !Study.claimWeeklyGoalReward) return;
    btn.addEventListener('click', () => {
      const res = Study.claimWeeklyGoalReward();
      if (res) {
        Sound.reward();
        toast(`주간 목표 달성! 스탬프 ${res.goal.reward.stamps}개 · ¥${res.goal.reward.yen.toLocaleString()} 받았어요.`);
        window.dispatchEvent(new CustomEvent('kotoba:reward-claim', { detail: { kind: 'weekly-goal' } }));
      }
      rerender();
    });
  }
  function startReviewSession(ahead) {
    const goal = (Study && Study.getReviewSessionGoal ? Study.getReviewSessionGoal() : Study && Study.REVIEW_SESSION_GOAL) || 10;
    // Cycle 277: review-ahead session pulls tomorrow's cards
    // (due within 24h) forward once today's due cards are done.
    const due = ahead && Study.getReviewAheadCards
      ? Study.getReviewAheadCards(goal)
      : Study.getDueReviews();
    // Cycle 27: weak words/mode are pulled into the session plan
    // (each capped at 40%) instead of waiting for rotation luck.
    const plan = Study.planReviewSession
      ? Study.planReviewSession(due, goal)
      : { queue: due.slice(0, goal), modesByWord: {}, focusMode: null, focusCount: 0, weakCount: 0 };
    const queue = plan.queue.map((c) => (Study.cardKeyOf ? Study.cardKeyOf(c) : c.word));
    reviewSession = {
      queue, goal: queue.length, done: 0, ahead: !!ahead,
      submitted: {}, requeues: {}, complete: false,
      modesByWord: plan.modesByWord || {},
      focusMode: plan.focusMode || null,
      focusCount: plan.focusCount || 0,
      weakCount: plan.weakCount || 0
    };
    reviewFlipped = false;
    reviewCardState = null;
    // Cycle 423: starting another session cancels any queued
    // completion celebration from the previous one.
    window.dispatchEvent(new CustomEvent('kotoba:review-session-cancel'));
    return reviewSession;
  }
  let onEncounterCloseCb = null;
  // Cycle 595: a dungeon/delivery quiz owns the encounter dialog
  // until it settles. Lesson openers arriving late (async data load)
  // used to overwrite the quiz body and its close callback, losing
  // the quiz result -- and, for NPC dialogue, the mode/HUD restore
  // callback, soft-locking movement until reload.
  let encounterQuizActive = false;

  // --- Safari fallback for <dialog closedby="any"> (Modern Web Guidance) ---
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      let openedAt = 0;
      // Same opening-gesture guard as boot-loader's cancel handler:
      // popups open on pointerdown, so a press that started before the
      // dialog opened must never count as a backdrop dismissal.
      new MutationObserver(() => { if (dialog.open) { openedAt = performance.now(); pressedOutside = false; } })
        .observe(dialog, { attributes: true, attributeFilter: ['open'] });
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog) && performance.now() > openedAt;
      });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    });
  }

  function toast(msg) {
    if (window.KotobaGame && window.KotobaGame.showToast) window.KotobaGame.showToast(msg);
  }

  function applyRewardFeedback(res, msg) {
    if (window.KotobaGame && window.KotobaGame.handleStudyReward) {
      window.KotobaGame.handleStudyReward(res, msg);
    } else if (msg) {
      toast(msg);
    }
  }

  // Cycle 43: the title profile card is owned by boot-loader.js
  // (always loaded, renders before study-ui lazy-loads). study-ui
  // used to register an identical kotoba:profile-updated handler,
  // so every save re-rendered the card (avatar innerHTML +
  // getDueReviews) twice. Removed; boot-loader is the single owner.

  // --- ENCOUNTER DIALOG LIFECYCLE ---
  if (encounterDialog) {
    encounterDialog.addEventListener('close', () => {
      Sound.stopVoice();
      encounterDialog.returnValue = '';
      encounterQuizActive = false;
      if (onEncounterCloseCb) {
        const cb = onEncounterCloseCb;
        onEncounterCloseCb = null;
        cb();
      }
    });
  }

  if (levelTestDialog) {
    levelTestDialog.addEventListener('close', () => {
      Sound.stopVoice();
      levelTestDialog.returnValue = '';
    });
  }

  if (mapDialog) {
    mapDialog.addEventListener('close', () => {
      mapDialog.returnValue = '';
    });
  }

  // =========================================================================
  // INTERACTIVE FULL SHIBUYA OSM MAP & 15-SHOP / 55-NPC GPS DIRECTORY (<dialog>)
  // =========================================================================
  function openFullMapModal(allowMissingRpg, lazyIntent) {
    if (lazyIntent && !lazyDialogStillValid(mapDialog, lazyIntent)) return;
    if (!mapDialog || !window.ShibuyaNpcs) return;
    // Cycle 116: the stamp-rally tab needs rpg data/state. Load it
    // on demand like the RPG hub; if loading fails, still open the
    // shop/NPC map instead of dead-ending the minimap button.
    // Cycle 125: the shop guide also needs interior menu data.
    if (!allowMissingRpg && (!window.KotobaRpg || !window.KotobaRpgData || !window.ShibuyaInteriors)
      && window.KotobaLazy) {
      toast('불러오는 중…');
      const intent = lazyDialogIntent(mapDialog);
      Promise.all([window.KotobaLazy.load('rpg'), window.KotobaLazy.load('interior')])
        .then(() => openFullMapModal(false, intent))
        .catch(() => openFullMapModal(true, intent));
      return;
    }
    const npcsApi = window.ShibuyaNpcs;
    let filter = 'shops';
    let selectedNpc = null;
    let selectedShop = null;
    // Cycle 165: the map directory (15 shops / 19 stamps / 61 NPCs)
    // had filter chips but no search, so finding one NPC meant
    // scrolling the whole list or knowing its chip. One query
    // narrows whichever tab is open and survives chip switches.
    let mapQuery = '';
    const mapQ = () => mapQuery.trim().toLowerCase();
    const mapMatch = (fields) => {
      const q = mapQ();
      if (!q) return true;
      return fields.some((f) => f && String(f).toLowerCase().includes(q));
    };

    function render() {
      // Cycle 728: every map render replaces the whole dialog body
      // (filter chip, canvas selection, search), yet the travel /
      // enter / GPS buttons that close the dialog and move the
      // player had no ghost-click guard -- a filter/canvas/row
      // double-tap echo could teleport into a shop or to an NPC
      // the player never chose (hub 727 parity). Guard them all
      // against the render timestamp; chips, canvas, search and
      // row folds stay instant (723 precedent).
      const mapRenderedAt = performance.now(); // cycle 728
      const mapGuard = (b) => bindQuizOptionGhostGuard(b, mapRenderedAt); // cycle 728
      const player = window.KotobaGame ? window.KotobaGame.getState().player : { x: 0, z: 0 };
      const allNpcs = npcsApi.getAll();
      const allShops = npcsApi.getShops ? npcsApi.getShops() : [];
      const stats = npcsApi.refreshCompletionStates(Study);
      const stampRally = window.KotobaRpg && window.KotobaRpg.getStampRally
        ? window.KotobaRpg.getStampRally(player) : null;

      let selHtml = `<div class="map-legend"><span>${ico('home')} 가게 입구 (${allShops.length})</span><span><i class="legend-swatch swatch-keigo"></i> 경어 NPC</span><span><i class="legend-swatch swatch-anime"></i> 애니 NPC</span><span><i class="legend-swatch swatch-done"></i> 완료 (${stats.done}/${stats.total})</span>${stampRally ? `<span><i class="legend-swatch swatch-stamp"></i> 명소 도장 (${stampRally.collected}/${stampRally.total})</span>` : ''}<span><i class="legend-swatch swatch-me"></i> 나</span></div>`;
      if (selectedShop) {
        const members = allNpcs.filter((n) => n.shopId === selectedShop.id);
        const doneInShop = members.filter((n) => n.completed).length;
        selHtml = `
          <div class="map-selected-card">
            <div>
              <strong>${ico('door')} ${Study.escapeHtml(selectedShop.nameKo)} <small>${Study.escapeHtml(selectedShop.zone)}</small></strong>
              <div class="card-kr">${Study.escapeHtml(selectedShop.nameJa)} (실내 NPC ${members.length}명, ${doneInShop}/${members.length} 완료)</div>
              <div class="card-ex">${members.slice(0, 3).map((m) => Study.escapeHtml(m.name)).join(', ')}</div>
            </div>
            <div class="map-sel-actions">
              <button type="button" id="btn-map-shop-gps" class="tool-pill-btn active">${ico('compass')} 문 앞 GPS</button>
              <button type="button" id="btn-map-shop-enter" class="btn-claim-quest">${ico('door')} 바로 입장</button>
            </div>
          </div>
        `;
      } else if (selectedNpc) {
        const locTxt = selectedNpc.shopName ? `${ico('home')} ${Study.escapeHtml(selectedNpc.shopName)}` : Study.escapeHtml(selectedNpc.zone);
        selHtml = `
          <div class="map-selected-card">
            <div>
              <strong>${ico(selectedNpc.type === 'anime' ? 'film' : 'chat')} ${Study.escapeHtml(selectedNpc.name)} <small>${locTxt}</small></strong>
              <div class="card-kr">${Study.escapeHtml(selectedNpc.title)}</div>
              <div class="card-ex">「${Study.escapeHtml(selectedNpc.greeting)}…」</div>
            </div>
            <div class="map-sel-actions">
              <button type="button" id="btn-map-sel-gps" class="tool-pill-btn active">${ico('compass')} GPS 길안내</button>
              <button type="button" id="btn-map-sel-go" class="btn-claim-quest">${selectedNpc.shopId ? `${ico('door')} 입장 및 대화` : `${ico('bolt')} 이동 및 대화`}</button>
            </div>
          </div>
        `;
      }

      let listHtml = '';
      if (filter === 'stamps' && stampRally) {
        // Cycle 116: stamp spots had no list surface — missing spots,
        // today's repeat-photo spots, and visited-today spots were
        // indistinguishable without walking to each world label.
        // Sort actionable first (missing, then revisit-available),
        // city by distance inside each status, forest spots after
        // city spots of the same status.
        const statusOrder = { missing: 0, revisit: 1, today: 2 };
        const statusLabel = {
          missing: '미수집 · 첫 방문 단어 등록',
          revisit: '오늘 재방문 가능 · 사진 +¥30',
          today: '오늘 방문 완료 · 내일 재방문 보상'
        };
        const sortedStamps = stampRally.spots
          .filter((s) => mapMatch([s.nameJa, s.nameKo, s.word, s.wordMeaning,
            s.zone === 'city' ? '시부야' : '요요기 숲길', statusLabel[s.status]]))
          .sort((a, b) =>
          statusOrder[a.status] - statusOrder[b.status]
          || (a.zone === b.zone ? 0 : a.zone === 'city' ? -1 : 1)
          || (a.dist === null ? Infinity : a.dist) - (b.dist === null ? Infinity : b.dist)
          || a.nameJa.localeCompare(b.nameJa));
        const milestoneText = stampRally.nextMilestone
          ? `다음 마일스톤 ${stampRally.nextMilestone.count}곳까지 ${stampRally.nextMilestone.remaining}곳`
          : '모든 마일스톤 달성';
        // Cycle 515 (UI overhaul stage 25): map lists were multi-line
        // text rows (name/members/guide always open). One-line pill
        // rows now; detail and action buttons live in the fold.
        listHtml = `
          <details class="map-head-wrap"><summary class="quest-row map-head-row stamp-rally-summary"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('pin')} 명소 도장 ${stampRally.collected}/${stampRally.total}</strong></span><span class="mini-tag">${stampRally.missing}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary><div class="forge-row-detail map-row-detail"><div class="card-ex">시부야 ${stampRally.city.collected}/${stampRally.city.total} · 요요기 숲길 ${stampRally.outskirts.collected}/${stampRally.outskirts.total} · 미수집 ${stampRally.missing}곳 · 오늘 재방문 가능 ${stampRally.revisitAvailable}곳 · ${milestoneText}</div></div></details>
          ${sortedStamps.map((s) => `
          <details class="map-row-wrap" data-status="${s.status}" data-zone="${s.zone}">
            <summary class="quest-row map-row map-npc-row stamp-rally-row ${s.status === 'today' ? 'done' : ''}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${s.status === 'today' ? ico('check', 'ico-ok') : ico('pin')} ${Study.escapeHtml(s.nameJa)}</strong><span>${Study.escapeHtml(s.nameKo)}</span></span><span class="mini-tag">${s.dist !== null ? `${s.dist}m` : '요요기 숲길'}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
            <div class="forge-row-detail map-row-detail"><div class="card-ex">${statusLabel[s.status]} · 단어 ${Study.escapeHtml(s.word)} (${Study.escapeHtml(s.wordMeaning)})</div>
            <div class="map-npc-btns">
              ${s.zone === 'city'
                ? `<button type="button" class="mini-pill-btn btn-stamp-gps" data-sid="${s.id}" title="명소 GPS 길안내" aria-label="${Study.escapeHtml(s.nameKo)} GPS 길안내">${ico('compass')} GPS</button>`
                : `<button type="button" class="mini-pill-btn btn-stamp-forest" data-sid="${s.id}" title="요요기 숲길 출구 GPS" aria-label="${Study.escapeHtml(s.nameKo)} 요요기 숲길 출구 GPS">${ico('compass')} 숲길 GPS</button>`}
            </div></div>
          </details>`).join('')}`;
      } else if (filter === 'shops' && allShops.length) {
        // Cycle 125: shop rows hid menu completion, regular stamps and
        // representative affinity — the three reasons to revisit a
        // shop. Surface them per row (claimable reward first, then
        // anything still actionable today, distance inside each tier).
        const interiors = window.ShibuyaInteriors;
        const guide = Study.getShopGuide && interiors ? Study.getShopGuide(allShops.map((s) => {
          const layout = interiors.getIndoorLayout(s.id);
          const menu = interiors.getShopMenu(s.id) || [];
          const seenWords = new Set();
          return {
            id: s.id,
            sharedMenuCategory: sharedMenuCategoryFor(s.id),
            // Board word duplicates the first village menu row for
            // items/ramen; count unique words only (cycle 703).
            menuWords: (layout && layout.word ? [layout.word] : [])
              .concat(menu.map(([word, reading, meaning]) => ({ word, reading, meaning })))
              .filter((w) => {
                const key = w.word + '|' + (w.reading || '');
                if (seenWords.has(key)) return false;
                seenWords.add(key);
                return true;
              })
          };
        })) : null;
        const guideById = {};
        if (guide) guide.shops.forEach((g) => { guideById[g.id] = g; });
        const kindLabel = { board: '안내판', display: '진열대', seat: '좌석' };
        const guideLine = (g) => {
          if (!g) return '';
          const menu = g.menu.rewardClaimable
            ? `메뉴 ${g.menu.collected}/${g.menu.total} 완성 · 보상 ¥500 수령 가능`
            : g.menu.complete
              ? `메뉴 ${g.menu.collected}/${g.menu.total} 완성`
              : `메뉴 ${g.menu.collected}/${g.menu.total} · 남은 ${g.menu.missing.map((w) => w.word).join('·')}`;
          const regular = g.regular.nextAt === null
            ? `단골 Lv.${g.regular.level} 최고${g.regular.kindsAvailableToday.length ? '' : ' · 오늘 소품 완료'}`
            : `단골 Lv.${g.regular.level} (다음까지 ${g.regular.nextRemaining}회 · 오늘 ${g.regular.kindsAvailableToday.length ? g.regular.kindsAvailableToday.map((k) => kindLabel[k]).join('·') + ' 가능' : '소품 완료'})`;
          const affinity = g.affinity.nextAt === null
            ? `호감도 Lv.${g.affinity.level} ${g.affinity.title} 최고 · 회복 ${Math.round(g.affinity.healPct * 100)}%${g.affinity.questYenPct ? ` · 의뢰 ¥+${g.affinity.questYenPct}%` : ''}`
            : `호감도 Lv.${g.affinity.level} ${g.affinity.title} (다음까지 ${g.affinity.nextRemaining}pt${g.affinity.talkAvailableToday ? ' · 오늘 대화 가능' : ''})`;
          return `<span class="shop-guide-line">${Study.escapeHtml(menu)} | ${Study.escapeHtml(regular)} | ${Study.escapeHtml(affinity)}</span>`;
        };
        const sortedShops = allShops
          .map((s) => {
            const members = allNpcs.filter((n) => n.shopId === s.id);
            const doneCount = members.filter((n) => n.completed).length;
            const g = guideById[s.id] || null;
            return {
              ...s,
              shopRoleLabels: shopCategoryLabelsFor(s.id),
              members,
              doneCount,
              guide: g,
              allDone: members.length > 0 && doneCount === members.length
                && !(g && g.actionableToday),
              dist: Math.round(Math.hypot(s.doorX - player.x, s.doorZ - player.z))
            };
          })
          .filter((s) => mapMatch([s.nameKo, s.nameJa, s.zone, ...(s.shopRoleLabels || []),
            ...s.members.map((m) => m.name)]))
          .sort((a, b) => {
            const tier = (s) => (s.guide && s.guide.menu.rewardClaimable ? 0
              : s.guide && s.guide.actionableToday ? 1 : 2);
            return tier(a) - tier(b) || a.dist - b.dist;
          });

        const summaryHtml = guide ? `
          <details class="map-head-wrap"><summary class="quest-row map-head-row shop-guide-summary"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('door')} 가게 안내 ${guide.summary.total}곳</strong></span><span class="mini-tag gold">${guide.summary.menuCollected}/${guide.summary.menuTotal}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary><div class="forge-row-detail map-row-detail"><div class="card-ex">메뉴 완성 ${guide.summary.menusComplete}곳${guide.summary.menuRewardsClaimable ? ` · 보상 수령 가능 ${guide.summary.menuRewardsClaimable}곳` : ''} · 단골 최고 ${guide.summary.regularMaxed}곳 · 호감도 최고 ${guide.summary.affinityMaxed}곳 · 오늘 할 일 있는 가게 ${guide.summary.actionableToday}곳</div></div></details>` : '';
        // Cycle 149: rows show affinity/regular levels but not how
        // either axis is earned or what levels pay. Relationship
        // guide under the summary: today's remaining talk/heal/prop
        // chances, earn paths, and per-level rewards/benefits.
        const rel = Study.getAffinityGuide ? Study.getAffinityGuide(allShops.map((s) => s.id)) : null;
        // Cycle 170: collapsed — 8 earn/level rows sat between the
        // search box and the first shop row (1,069px down).
        const relHtml = rel ? collapsibleGuideHtml(null, '♥ 가게 관계 안내', 'affinity-guide-summary',
          `<strong>호감도 합계 ${rel.summary.totalPts}pt · 대화 ${rel.summary.totalTalks}회</strong><span>Lv.2 이상 ${rel.summary.level2Plus}곳 · 최고 ${rel.summary.maxed}곳 · 단골 최고 ${rel.summary.regularMaxed}곳${rel.summary.closest ? ` · 다음 레벨까지 가장 가까운 가게 ${rel.summary.closest.nextRemaining}pt` : ''}</span><span>오늘 대화 가능 ${rel.summary.talkAvailableToday}곳 · 대화 회복 가능 ${rel.summary.healAvailableToday}곳 · 단골 소품 가능 ${rel.summary.kindsAvailableToday}회 (종류마다 하루 1회, 단골 레벨 ${rel.regularThresholds.join('/')}회)</span>`,
          `${rel.earn.map((x) => `<div class="affinity-earn-row"><span class="bond-row-main">${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>${Study.escapeHtml(x.amount)}</strong></div>`).join('')}
          ${rel.levels.map((x) => `<div class="affinity-level-row"><span class="bond-row-main">호감도 Lv.${x.level} ${Study.escapeHtml(x.title)} (${x.at}pt · 달성 ${x.shopsReached}곳) <span>(${Study.escapeHtml(x.benefit)})</span></span><strong>¥${x.rewardYen.toLocaleString()}</strong></div>`).join('')}`) : '';
        listHtml = summaryHtml + (mapQ() ? '' : relHtml) + sortedShops.map((s) => `
          <details class="map-row-wrap" data-shop="${s.id}">
            <summary class="quest-row map-row map-npc-row shop-guide-row ${s.allDone ? 'done' : ''}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${s.allDone ? ico('check', 'ico-ok') : ico('door')} ${Study.escapeHtml(s.nameKo)}</strong></span>${s.shopRoleLabels && s.shopRoleLabels.length ? `<span class="mini-tag gold">${Study.escapeHtml(s.shopRoleLabels.join(' · '))}</span>` : ''}<span class="mini-tag">${s.doneCount}/${s.members.length} · ${s.dist}m</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
            <div class="forge-row-detail map-row-detail">
              <div class="card-ex">${Study.escapeHtml(s.nameJa)} — ${s.members.slice(0, 3).map((m) => Study.escapeHtml(m.name)).join(', ')}</div>
              ${guideLine(s.guide)}
            <div class="map-npc-btns">
              <button type="button" class="mini-pill-btn btn-shop-gps" data-sid="${s.id}" title="가게 문 앞 GPS" aria-label="가게 문 앞 GPS">${ico('compass')}</button>
              <button type="button" class="mini-pill-btn btn-shop-door" data-sid="${s.id}" title="가게 문 앞으로 이동" aria-label="가게 문 앞으로 이동">${ico('walk')}</button>
              <button type="button" class="mini-pill-btn btn-shop-enter" data-sid="${s.id}" title="가게 안으로 바로 입장" aria-label="가게 안으로 바로 입장">${ico('door')}</button>
            </div></div>
          </details>
        `).join('');
      } else {
        const filtered = allNpcs
          .map((n) => ({ ...n, dist: Math.round(Math.hypot(n.x - player.x, n.z - player.z)) }))
          .filter((n) => {
            if (filter === 'todo' && n.completed) return false;
            if (filter === 'keigo' && n.type !== 'keigo') return false;
            if (filter === 'anime' && n.type !== 'anime') return false;
            return mapMatch([n.name, n.title, n.shopName, n.zone, n.greeting,
              n.type === 'anime' ? '애니' : '경어', n.completed ? '완료' : '미완료']);
          })
          .sort((a, b) => a.dist - b.dist);

        listHtml = filtered.map((n) => `
          <details class="map-row-wrap">
            <summary class="quest-row map-row map-npc-row ${n.completed ? 'done' : ''}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${n.completed ? ico('check', 'ico-ok') : ico(n.type === 'anime' ? 'film' : 'chat')} ${Study.escapeHtml(n.name)}</strong></span><span class="mini-tag">${n.shopName ? Study.escapeHtml(n.shopName) : Study.escapeHtml(n.zone)} · ${n.dist}m</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
            <div class="forge-row-detail map-row-detail"><div class="card-ex">${Study.escapeHtml(n.title)}</div>
            <div class="map-npc-btns">
              <button type="button" class="mini-pill-btn btn-row-gps" data-nid="${n.id}" title="GPS 길안내" aria-label="GPS 길안내">${ico('compass')}</button>
              <button type="button" class="mini-pill-btn btn-row-go" data-nid="${n.id}" title="${n.shopId ? '가게 입장 및 대화' : '즉시 이동 후 대화'}" aria-label="${n.shopId ? '가게 입장 및 대화' : '즉시 이동 후 대화'}">${n.shopId ? ico('door') : ico('bolt')}</button>
            </div></div>
          </details>
        `).join('');
      }

      const mapRowCount = (listHtml.match(/class="map-npc-row/g) || []).length;
      if (mapQ() && mapRowCount === 0) {
        listHtml += `<div class="quest-empty-row map-search-empty">${ico('search')} "${Study.escapeHtml(mapQuery.trim())}" 검색 결과가 없어요. 다른 이름·장소로 찾아보거나 위 탭을 바꿔 보세요.</div>`;
      }

      mapDialogBody.innerHTML = `
        <div class="map-canvas-wrap">
          <canvas id="full-shibuya-map" width="520" height="520"></canvas>
        </div>
        ${selHtml}
        <div class="sub-pill-bar">
          <button type="button" class="sub-pill map-flt ${filter === 'shops' ? 'active' : ''}" data-f="shops">${ico('home')} 가게 (${allShops.length})</button>
          ${stampRally ? `<button type="button" class="sub-pill map-flt ${filter === 'stamps' ? 'active' : ''}" data-f="stamps">${ico('pin')} 명소 도장 (${stampRally.collected}/${stampRally.total})</button>` : ''}
          <button type="button" class="sub-pill map-flt ${filter === 'all' ? 'active' : ''}" data-f="all">전체 NPC (${allNpcs.length})</button>
          <button type="button" class="sub-pill map-flt ${filter === 'todo' ? 'active' : ''}" data-f="todo">미완료 (${allNpcs.length - stats.done})</button>
          <button type="button" class="sub-pill map-flt ${filter === 'keigo' ? 'active' : ''}" data-f="keigo">${ico('mic')} 경어</button>
          <button type="button" class="sub-pill map-flt ${filter === 'anime' ? 'active' : ''}" data-f="anime">${ico('film')} 애니</button>
        </div>
        <search>
          <form class="map-search-form" id="map-search-form">
            <label for="map-search-input" class="visually-hidden">지도 목록 검색</label>
            <input id="map-search-input" name="q" type="search" class="jp-input sm" placeholder="이름·가게·장소·단어 검색..." value="${Study.escapeHtml(mapQuery)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
          </form>
        </search>
        ${mapQ() ? `<p class="card-ex map-search-result">"${Study.escapeHtml(mapQuery.trim())}" 검색 결과 ${mapRowCount}개 · 탭을 바꿔도 검색어는 유지돼요</p>` : ''}
        <div class="map-npc-list">${listHtml}</div>
      `;

      const canvas = mapDialogBody.querySelector('#full-shibuya-map');
      npcsApi.renderFullMapCanvas(canvas, player, stampRally ? stampRally.spots : []);
      canvas.addEventListener('click', (e) => {
        const hitShop = npcsApi.findShopAtMapClick ? npcsApi.findShopAtMapClick(canvas, e.clientX, e.clientY) : null;
        if (hitShop) {
          selectedShop = hitShop;
          selectedNpc = null;
          Sound.ui();
          render();
          return;
        }
        const hitNpc = npcsApi.findNpcAtMapClick(canvas, e.clientX, e.clientY);
        if (hitNpc) {
          selectedNpc = hitNpc;
          selectedShop = null;
          Sound.ui();
          render();
        }
      });

      if (selectedShop) {
        const shopGpsBtn = mapDialogBody.querySelector('#btn-map-shop-gps');
        const shopGpsGuard = mapGuard(shopGpsBtn); // cycle 728
        shopGpsBtn.addEventListener('click', (e) => {
          if (!shopGpsGuard(e)) return; // cycle 728
          window.KotobaGame.setGpsShop(selectedShop);
          mapDialog.close();
        });
        const shopEnterBtn = mapDialogBody.querySelector('#btn-map-shop-enter');
        const shopEnterGuard = mapGuard(shopEnterBtn); // cycle 728
        shopEnterBtn.addEventListener('click', (e) => {
          if (!shopEnterGuard(e)) return; // cycle 728
          const target = selectedShop;
          mapDialog.close();
          window.KotobaGame.enterShop(target);
        });
      } else if (selectedNpc) {
        const selGpsBtn = mapDialogBody.querySelector('#btn-map-sel-gps');
        const selGpsGuard = mapGuard(selGpsBtn); // cycle 728
        selGpsBtn.addEventListener('click', (e) => {
          if (!selGpsGuard(e)) return; // cycle 728
          window.KotobaGame.setGpsTarget(selectedNpc);
          mapDialog.close();
        });
        const selGoBtn = mapDialogBody.querySelector('#btn-map-sel-go');
        const selGoGuard = mapGuard(selGoBtn); // cycle 728
        selGoBtn.addEventListener('click', (e) => {
          if (!selGoGuard(e)) return; // cycle 728
          const target = selectedNpc;
          mapDialog.close();
          window.KotobaGame.teleportToNpc(target, true);
        });
      }

      mapDialogBody.querySelectorAll('.map-flt').forEach((b) => {
        b.addEventListener('click', () => { filter = b.dataset.f; Sound.ui(); render(); });
      });

      const mapSearchInput = mapDialogBody.querySelector('#map-search-input');
      const mapSearchForm = mapDialogBody.querySelector('#map-search-form');
      const mapSearchCtl = bindImeSafeSearch(mapSearchInput, (value, selection) => {
        mapQuery = value;
        render();
        restoreSearchSelection(
          mapDialogBody.querySelector('#map-search-input'), selection); // cycle 715
      });
      if (mapSearchForm) mapSearchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (mapSearchCtl && mapSearchCtl.isComposing()) return;
        const selection = searchSelection(mapSearchInput); // cycle 715
        mapQuery = mapSearchInput.value;
        render();
        restoreSearchSelection(
          mapDialogBody.querySelector('#map-search-input'), selection); // cycle 715
      });

      mapDialogBody.querySelectorAll('.btn-stamp-gps, .btn-stamp-forest').forEach((b) => {
        const ghostGuard = mapGuard(b); // cycle 728
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 728
          if (window.KotobaGame && window.KotobaGame.setGpsStamp
            && window.KotobaGame.setGpsStamp(b.dataset.sid)) {
            mapDialog.close();
          }
        });
      });

      mapDialogBody.querySelectorAll('.btn-shop-gps').forEach((b) => {
        const ghostGuard = mapGuard(b); // cycle 728
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 728
          const s = allShops.find((x) => x.id === b.dataset.sid);
          if (s) { window.KotobaGame.setGpsShop(s); mapDialog.close(); }
        });
      });

      mapDialogBody.querySelectorAll('.btn-shop-door').forEach((b) => {
        const ghostGuard = mapGuard(b); // cycle 728
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 728
          const s = allShops.find((x) => x.id === b.dataset.sid);
          if (s) { mapDialog.close(); window.KotobaGame.teleportToShopDoor(s); }
        });
      });

      mapDialogBody.querySelectorAll('.btn-shop-enter').forEach((b) => {
        const ghostGuard = mapGuard(b); // cycle 728
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 728
          const s = allShops.find((x) => x.id === b.dataset.sid);
          if (s) { mapDialog.close(); window.KotobaGame.enterShop(s); }
        });
      });

      mapDialogBody.querySelectorAll('.btn-row-gps').forEach((b) => {
        const ghostGuard = mapGuard(b); // cycle 728
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 728
          const npc = allNpcs.find((x) => x.id === b.dataset.nid);
          if (npc) {
            window.KotobaGame.setGpsTarget(npc);
            mapDialog.close();
          }
        });
      });

      mapDialogBody.querySelectorAll('.btn-row-go').forEach((b) => {
        const ghostGuard = mapGuard(b); // cycle 728
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 728
          const npc = allNpcs.find((x) => x.id === b.dataset.nid);
          if (npc) {
            mapDialog.close();
            window.KotobaGame.teleportToNpc(npc, true);
          }
        });
      });
    }

    render();
    showDialogAtTop(mapDialog, mapDialogBody); // cycle 718
  }

  // =========================================================================

  // Cycle 181 (user feedback): a correct NPC-lesson quiz answer used
  // to be only a pale-green button + small result line. Celebrate
  // unmistakably: confetti burst + big badge pop (clap), removed
  // after the animation; reduced motion gets a quiet badge fade
  // (CSS) and no confetti pieces at all.
  // Cycle 682: celebration/highlight removal used bare setTimeout,
  // so hiding the page right after a correct answer (or tapping
  // the claim CTA) erased them unseen. Reuse game.js visible
  // dwell (freezes while hidden); fall back if not loaded yet.
  let quizCelebrationEl = null;
  let quizCelebrationDwell = null;
  function visibleDwellRemove(el, ms) {
    const reg = window.KotobaGame && window.KotobaGame.registerVisibleDwellTimer;
    if (reg) {
      if (!quizCelebrationDwell) quizCelebrationDwell = reg(() => {
        if (quizCelebrationEl) { quizCelebrationEl.remove(); quizCelebrationEl = null; }
      });
      quizCelebrationEl = el;
      quizCelebrationDwell.start(ms);
    } else setTimeout(() => el.remove(), ms);
  }
  let questClaimHighlightDwell = null;
  function celebrateQuizCorrect() {
    document.querySelectorAll('.quiz-celebration').forEach((el) => el.remove());
    const reduced = document.body.classList.contains('reduce-motion')
      || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const wrap = document.createElement('div');
    wrap.className = 'quiz-celebration';
    wrap.setAttribute('aria-hidden', 'true');
    if (!reduced) {
      const colors = ['#e8a2b4', '#f4cf7a', '#8fc79b', '#7fb3c8', '#f2a49a', '#b7a6e8'];
      for (let i = 0; i < 36; i++) {
        const piece = document.createElement('span');
        piece.className = 'quiz-confetti-piece';
        const angle = (i / 36) * Math.PI * 2 + (i % 5) * 0.13;
        const dist = 110 + (i % 7) * 26;
        piece.style.setProperty('--cx', `${Math.round(Math.cos(angle) * dist)}px`);
        piece.style.setProperty('--cy', `${Math.round(Math.sin(angle) * dist * 0.82 + 90)}px`);
        piece.style.setProperty('--cr', `${(i * 67) % 540 - 270}deg`);
        piece.style.background = colors[i % colors.length];
        piece.style.animationDelay = `${(i % 6) * 24}ms`;
        if (i % 3 === 0) piece.style.borderRadius = '50%';
        wrap.appendChild(piece);
      }
    }
    const badge = document.createElement('div');
    badge.className = 'quiz-celebration-badge';
    badge.innerHTML = `${ico('trophy')} 👏 정답!`;
    wrap.appendChild(badge);
    // A modal <dialog> lives in the top layer: a body-level overlay
    // renders UNDER it, so host the celebration inside the dialog.
    (encounterDialog && encounterDialog.open ? encounterDialog : document.body).appendChild(wrap);
    visibleDwellRemove(wrap, 1750);
  }

  // Cycle 181 (user feedback): a quiz option looked pre-selected.
  // Nothing sets a selected class before answering; the culprits
  // are sticky touch :hover (now gated to fine pointers in CSS)
  // and focus residue — showModal autofocuses the close button
  // (orange focus ring), and re-renders can leave focus on a
  // removed/tapped control. Focus the dialog itself on open and
  // blur any in-dialog focus before re-rendering quiz options.
  function focusEncounterDialog() {
    if (!encounterDialog) return;
    showDialogAtTop(encounterDialog, encounterBody); // cycle 718
    encounterDialog.setAttribute('tabindex', '-1');
    encounterDialog.focus({ preventScroll: true });
  }
  function blurEncounterFocus() {
    const ae = document.activeElement;
    if (ae && encounterBody && encounterBody.contains(ae) && ae.blur) ae.blur();
  }

  // Cycle 629: lesson openers deferred only while a dungeon quiz
  // owned the dialog, with no attempt cap. A second lesson (or a
  // deferred lesson landing after the quiz closed and another
  // lesson opened) overwrote the open lesson body and its close
  // callback, dropping the mode/HUD restore (soft-lock); a quiz
  // left open queued the lesson forever, so it could pop up stale
  // after death or a zone change. Gate all three openers on any
  // occupant, cap the deferral like the dungeon quiz (cycle 604:
  // 40 x 600ms), revalidate the caller's context on each retry,
  // and settle exactly once: on cap via onDeferAbort/onClose
  // (caller still owns the mode), on stale context silently (the
  // context already transitioned, restoring would yank it back).
  function lessonOpenGate(reopen, onClose, opts) {
    const attempt = (opts && Number(opts._deferAttempt)) || 0;
    if (attempt > 0) {
      let stale = false;
      try {
        const st = window.KotobaGame && window.KotobaGame.getState
          ? window.KotobaGame.getState() : null;
        if (st && st.dead) stale = true;
      } catch (e) { /* state probe is best-effort */ }
      if (!stale && opts && typeof opts.isStillValid === 'function') {
        try { stale = !opts.isStillValid(); } catch (e) { stale = true; }
      }
      if (stale) return true;
    }
    if (!encounterDialog.open) return false;
    if (attempt < 40) {
      setTimeout(() => reopen({ ...(opts || {}), _deferAttempt: attempt + 1 }), 600);
      return true;
    }
    toast('다른 창이 열려 있어 열지 못했어요. 다시 눌러 주세요.');
    const cb = (opts && opts.onDeferAbort) || onClose;
    if (cb) cb();
    return true;
  }

  // 1. MULTI-TURN KEIGO CONVERSATION MODAL (Gemini TTS voices)
  // =========================================================================
  function openKeigoModal(lesson, onClose, opts) {
    if (!lesson || !encounterDialog) { if (onClose) onClose(); return; }
    if (lessonOpenGate((o) => openKeigoModal(lesson, onClose, o), onClose, opts)) return;
    // Cycle 9 codex: lesson vocab is on screen -> "seen" (discovered),
    // even before the quiz collects it into the FSRS deck.
    if (Study.markSeenWords) Study.markSeenWords(lesson.vocab || []);
    onEncounterCloseCb = onClose || null;
    encounterTitle.innerHTML = `${ico('chat')} ${Study.escapeHtml(lesson.title)}`;

    const showPitch = Study.profile.pitchAccentOn;
    let showKr = false;
    let quizAnswered = false;
    let playingLine = -1;
    // Cycle 23: any quiz in the lesson (not just quiz[0]), options
    // shuffled once per open so re-renders keep the same order.
    let lessonQuizIndex = (lesson.quiz && lesson.quiz.length)
      ? Math.floor(Math.random() * lesson.quiz.length) : -1;
    let lessonQuiz = lessonQuizIndex >= 0 ? lesson.quiz[lessonQuizIndex] : null;
    let lessonQuizOpts = lessonQuiz && Study.shuffledOptions
      ? Study.shuffledOptions(lessonQuiz.options, lessonQuiz.options.indexOf(lessonQuiz.answer)).options
      : (lessonQuiz ? lessonQuiz.options : []);
    // Cycle 30: one attempt per question, then explanation. Guessing
    // until correct taught nothing; a retry draws a fresh question
    // and completes for reduced reward.
    // Cycle 664: seed from persisted fails so close/reopen (or
    // reload) after a revealed answer cannot reset the decay.
    let quizWrongCount = Study.lessonQuizFailCount
      ? Study.lessonQuizFailCount(lesson.completionKind || 'keigo', lesson.id) : 0;
    // Cycle 607: quiz outcome lived only in the DOM, so the Korean
    // toggle re-render wiped explanation/retry/continue while the
    // options stayed disabled (diary cycle 600 fixed its surface;
    // keigo was the residual). Preserve result + chosen index.
    let quizResult = null;
    let quizOpenedAt = performance.now(); // cycle 683 ghost guard
    // Full-listen is the default (user feedback 2026-12-21): opening the
    // conversation plays every turn in order, not just the first line.
    // seqItems/playAll live outside render() so the play-all button and
    // the opening autoplay share one path, and re-renders (Korean toggle,
    // quiz retry) never retrigger playback.
    const seqItems = (lesson.dialogue || []).map((line, i) => ({
      text: line.text,
      audio: lesson.audioFiles ? lesson.audioFiles[i] : null
    }));
    function playAll() {
      Sound.playSequence(seqItems, (step) => {
        playingLine = step;
        encounterBody.querySelectorAll('.keigo-line').forEach((el) => {
          el.classList.toggle('speaking', Number(el.dataset.lineIdx) === step);
        });
      }, () => {
        // Preemption (per-line tap, quiz answer, close) skips onStep(-1),
        // so clear the highlight here too.
        playingLine = -1;
        encounterBody.querySelectorAll('.keigo-line.speaking')
          .forEach((el) => el.classList.remove('speaking'));
      });
    }
    function redrawQuiz() {
      quizOpenedAt = performance.now(); // cycle 683: retry restarts window
      quizAnswered = false;
      quizResult = null;
      // Cycle 652: guarantee a different question when the lesson
      // has one; the failed attempt already revealed this answer,
      // so a repeat turned the retry into position recall. A
      // single-quiz lesson keeps its question but must not keep
      // the exact option layout either. Cycle 654: layout-only
      // still left the revealed answer in its slot one time in
      // four on those 100 single-quiz lessons, so a same-question
      // redraw goes through reshuffledOptions (cycle 653), which
      // guarantees the answer slot moves.
      const previousOpts = lessonQuizOpts;
      const previousQuizIndex = lessonQuizIndex;
      const previousAnswerIndex = lessonQuiz
        ? previousOpts.indexOf(lessonQuiz.answer) : -1;
      lessonQuizIndex = Study.pickDifferentQuizIndex
        ? Study.pickDifferentQuizIndex(lesson.quiz.length, lessonQuizIndex, Math.random())
        : (lessonQuizIndex + 1) % lesson.quiz.length;
      lessonQuiz = lesson.quiz[lessonQuizIndex];
      const answerIndex = lessonQuiz.options.indexOf(lessonQuiz.answer);
      lessonQuizOpts = (lessonQuizIndex === previousQuizIndex
        && Study.reshuffledOptions)
        ? Study.reshuffledOptions(lessonQuiz.options, answerIndex,
            previousAnswerIndex).options.slice()
        : Study.shuffledOptions
          ? Study.shuffledOptions(lessonQuiz.options, answerIndex).options.slice()
          : lessonQuiz.options.slice();
      if (lessonQuizOpts.length > 1
        && lessonQuizOpts.every((opt, i) => opt === previousOpts[i])) {
        const last = lessonQuizOpts.length - 1;
        [lessonQuizOpts[0], lessonQuizOpts[last]] =
          [lessonQuizOpts[last], lessonQuizOpts[0]];
      }
      render();
    }

    function render() {
      const hasStudioAudio = seqItems.some((x) => !!x.audio);

      const slots = speakerSlots(lesson.dialogue);
      const speakerLabels = displaySpeakers(lesson);
      const dialogueHtml = (lesson.dialogue || []).map((line, i) => {
        const slot = slots.get(line.speaker || '') || 0;
        const sideCls = slot % 2 === 0 ? 'left' : 'right';
        const tagCls = String.fromCharCode(97 + slot);
        const activeCls = playingLine === i ? ' speaking' : '';
        const speakerLabel = speakerLabels.get(line.speaker || '') || line.speaker || '';
        // Cycle 292: a speaker continuing for a second line is one
        // turn, not the same person starting to talk again — drop
        // the repeated name header on continuation lines.
        const prev = i > 0 ? lesson.dialogue[i - 1] : null;
        const cont = prev && (prev.speaker || '') === (line.speaker || '');
        return `
          <div class="keigo-line ${sideCls}${cont ? ' cont' : ''}${activeCls}" data-line-idx="${i}">
            <div class="k-line-head">
              ${cont ? '<span class="k-speaker"></span>' : `<span class="k-speaker"><span class="speaker-tag ${tagCls}">${Study.escapeHtml(speakerTag(speakerLabel, slot))}</span> ${Study.escapeHtml(speakerLabel)}</span>`}
              <button type="button" class="mini-pill-btn btn-play-line" data-idx="${i}" aria-label="대사 듣기">${ico('volume')}</button>
            </div>
            <div class="k-jp">${Study.buildRubyHtml(line.text, line.pronunciation, showPitch)}</div>
            ${showKr ? `<div class="k-kr">${Study.escapeHtml(line.translation)}</div>` : ''}
          </div>
        `;
      }).join('');

      const nestedGrammar = nestedGrammarHtml('keigo', lesson,
        (entry) => Study.escapeHtml(entry.word));
      const grammarHtml = nestedGrammar.html;

      // Cycle 47: derived readings/examples come from the engine so
      // the chip, TTS and the registered card all agree.
      const vocabEntries = (lesson.vocab || []).map((v) =>
        Study.keigoVocabEntry ? Study.keigoVocabEntry(lesson, v) : v);
      const vocabHtml = vocabEntries.map((v, vi) => `
        <div class="enc-vocab-chip">
          <span><strong>${sentenceRubyHtml(v.word, v.reading)}</strong> — ${Study.escapeHtml(v.meaning)}</span>
          <button type="button" class="mini-pill-btn btn-say-word" data-text="${Study.escapeHtml(wordTtsText(v.word, v.reading))}" aria-label="단어 발음 듣기">${ico('volume')}</button>
          <button type="button" class="mini-pill-btn btn-add-srs" data-vi="${vi}">+복습</button>
        </div>
      `).join('');

      const q = lessonQuiz;
      const quizHtml = q ? `
        <section class="enc-section">
          <h2 class="enc-sec-title">${ico('target')} 실전 확인 퀴즈</h2>
          <p class="enc-q-prompt">${quizTextHtml(q.question)}</p>
          <div class="enc-q-opts">
            ${lessonQuizOpts.map((opt, idx) => `
              <button type="button" class="enc-opt-btn${quizResult && opt === q.answer ? ' correct' : ''}${quizResult && quizResult.chosenIdx === idx && !quizResult.ok ? ' wrong' : ''}" data-opt-idx="${idx}" ${quizAnswered ? 'disabled' : ''}>${quizTextHtml(opt)}</button>
            `).join('')}
          </div>
          <div id="keigo-quiz-result" class="enc-q-result" aria-live="polite">${quizResult ? quizResult.html : ''}</div>
        </section>
      ` : '';

      blurEncounterFocus();
      encounterBody.innerHTML = `
        <div class="enc-toolbar">
          <span class="enc-badge">${hasStudioAudio ? `${ico('mic')} AI 성우 음성` : `${ico('volume')} TTS 음성`}</span>
          <button type="button" id="btn-keigo-playall" class="tool-pill-btn">${ico('play')} 전체 듣기</button>
          <button type="button" id="btn-keigo-kr" class="tool-pill-btn ${showKr ? 'active' : ''}">한국어</button>
          ${bookmarkBtnHtml({ type: 'keigo', id: lesson.id, btnId: 'btn-keigo-bm',
            title: lesson.title,
            sub: `Lv.${lesson.level} / ${lesson.category} / 대화 ${(lesson.dialogue || []).length}문장`,
            exampleJa: seqItems.length ? seqItems[0].text : '' }, 'tool-pill-btn')}
        </div>
        <div class="keigo-chat">${dialogueHtml}</div>
        <section class="enc-section">
          <h2 class="enc-sec-title">${ico('book')} 핵심 문법 & 어휘</h2>
          ${grammarHtml}
          <div class="enc-vocab-list">${vocabHtml}</div>
        </section>
        ${quizHtml}
      `;

      encounterBody.querySelector('#btn-keigo-playall').addEventListener('click', playAll);
      bindBookmarkButtons(encounterBody);

      encounterBody.querySelector('#btn-keigo-kr').addEventListener('click', () => {
        showKr = !showKr;
        render();
      });

      encounterBody.querySelectorAll('.btn-play-line').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          const item = seqItems[i];
          if (item) Sound.playVoice(item.audio, item.text, null, 0);
        });
      });

      encounterBody.querySelectorAll('.btn-say-word').forEach((btn) => {
        btn.addEventListener('click', () => Sound.speakJP(btn.dataset.text, null, 0));
      });

      encounterBody.querySelectorAll('.btn-add-srs').forEach((btn) => {
        btn.addEventListener('click', () => {
          const added = Study.registerWord(vocabEntries[Number(btn.dataset.vi)]);
          btn.textContent = added ? '✓ 등록됨' : '이미 있음';
          btn.disabled = true;
          Sound.ui();
        });
      });
      bindNestedGrammar(nestedGrammar.entries);

      if (quizResult) {
        // Cycle 729: result actions render right after the answer
        // tap (or a KR-toggle re-render), so a double-tap echo could
        // retry/continue before the explanation is read. Same
        // 450ms + own-pointerdown guard as the options (683).
        const retryBtn = encounterBody.querySelector('#btn-keigo-retry');
        if (retryBtn) {
          const retryGuard = bindQuizOptionGhostGuard(retryBtn, performance.now());
          retryBtn.addEventListener('click', (e) => {
            if (!retryGuard(e)) return; // cycle 729
            redrawQuiz();
          });
        }
        const keigoContBtn = encounterBody.querySelector('#btn-keigo-continue');
        if (keigoContBtn && opts && typeof opts.onContinue === 'function') {
          const contGuard = bindQuizOptionGhostGuard(keigoContBtn, performance.now());
          keigoContBtn.addEventListener('click', (e) => {
            if (!contGuard(e)) return; // cycle 729
            onEncounterCloseCb = null;
            if (encounterDialog && encounterDialog.open) encounterDialog.close();
            opts.onContinue();
          });
        }
      }
      if (q) {
        encounterBody.querySelectorAll('.enc-opt-btn').forEach((btn) => {
          const ghostGuard = bindQuizOptionGhostGuard(btn, () => quizOpenedAt);
          btn.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 683
            if (quizAnswered) return;
            // Answering means skipping the rest of the full-listen
            // autoplay; don't let dialogue run over the result.
            Sound.stopVoice();
            const chosen = lessonQuizOpts[Number(btn.dataset.optIdx)];
            const ok = chosen === q.answer;
            const resEl = encounterBody.querySelector('#keigo-quiz-result');
            const explain = Study.keigoQuizExplanation
              ? Study.keigoQuizExplanation(lesson, q, ok ? null : chosen) : '';
            quizAnswered = true;
            encounterBody.querySelectorAll('.enc-opt-btn').forEach((b) => {
              b.disabled = true;
              if (lessonQuizOpts[Number(b.dataset.optIdx)] === q.answer) b.classList.add('correct');
            });
            // Cycle 32: quiz outcome feeds FSRS + weakness log.
            if (Study.recordQuizOutcome && Study.keigoQuizSrsWord) {
              const sig = Study.keigoQuizSrsWord(lesson, q);
              if (sig) Study.recordQuizOutcome([sig], ok, 'keigo', { exposure: 'exposed' });
            }
            if (ok) {
              btn.classList.add('correct');
              Sound.parryOk();
              celebrateQuizCorrect();
              // Auto-register lesson vocab into FSRS deck!
              vocabEntries.forEach((v) => Study.registerWord(v));
              // Cycle 30: full reward only for a first completion on
              // the first try; repeats/retry completions get XP only
              // (reopening a finished lesson farmed ¥1,000 + stamps).
              const completionKind = lesson.completionKind || 'keigo';
              const firstCompletion = Study.markCompleted(completionKind, lesson.id);
              const fullReward = Study.lessonFullRewardDecision
                ? Study.lessonFullRewardDecision(firstCompletion, quizWrongCount)
                : (firstCompletion && quizWrongCount === 0);
              if (window.KotobaRpg) window.KotobaRpg.recordLessonCompleted(`${completionKind}:${lesson.id}`, opts && opts.questTown, { wrongCount: quizWrongCount }); // cycle 665
              const repeatPlan = fullReward ? null : Study.claimLessonRepeatReward();
              const r = fullReward
                ? Study.awardReward({ xp: 20, stamps: 2, yen: 1000, purified: 6, questType: 'LESSON' })
                : Study.awardReward(repeatPlan.reward);
              if (resEl) {
                const continueBtnHtml = (opts && opts.continueLabel && typeof opts.onContinue === 'function')
                  ? `<div style="margin-top:10px;"><button type="button" class="tool-pill-btn primary-cta-btn" id="btn-keigo-continue">${Study.escapeHtml(opts.continueLabel)}</button></div>`
                  : '';
                quizResult = { ok: true, chosenIdx: Number(btn.dataset.optIdx),
                  html: `<div class="res-ok">${ico('check')} 정답입니다! ${explanationHtml(explain)}${fullReward ? ` (+20 XP, 스탬프 +2, 단어 ${lesson.vocab ? lesson.vocab.length : 0}개 복습 덱 등록)` : repeatPlan.tier === 'decay' ? ' (+5 XP)' : ' (오늘 반복 보상은 다 받았어요)'}</div>${continueBtnHtml}` };
                resEl.innerHTML = quizResult.html;
                const keigoContBtn = resEl.querySelector('#btn-keigo-continue');
                if (keigoContBtn) {
                  const contGuard = bindQuizOptionGhostGuard(keigoContBtn, performance.now()); // cycle 729
                  keigoContBtn.addEventListener('click', (e) => {
                    if (!contGuard(e)) return; // cycle 729
                    onEncounterCloseCb = null;
                    if (encounterDialog && encounterDialog.open) encounterDialog.close();
                    opts.onContinue();
                  });
                }
              }
              if (opts && typeof opts.onQuizPass === 'function') {
                opts.onQuizPass({ lesson, firstCompletion });
              }
              const lessonKindLabel = completionKind === 'zoneLessons' ? '회화' : '경어';
              applyRewardFeedback(r, fullReward
                ? `${lessonKindLabel} 「${lesson.title}」 완료! (+20 XP, 스탬프 +2)`
                : repeatPlan.tier === 'decay'
                  ? `${lessonKindLabel} 「${lesson.title}」 복습 완료 (+5 XP)`
                  : `${lessonKindLabel} 「${lesson.title}」 복습 완료 (오늘 반복 보상은 다 받았어요)`);
            } else {
              quizWrongCount += 1;
              if (Study.noteLessonQuizFail) {
                Study.noteLessonQuizFail(lesson.completionKind || 'keigo', lesson.id); // cycle 664
              }
              btn.classList.add('wrong');
              Sound.hit();
              if (resEl) {
                quizResult = { ok: false, chosenIdx: Number(btn.dataset.optIdx),
                  html: `<div class="res-bad">${ico('x')} 아쉬워요! ${explanationHtml(explain)}</div><button type="button" class="tool-pill-btn" id="btn-keigo-retry">다른 문제로 다시 도전</button>` };
                resEl.innerHTML = quizResult.html;
                const retryBtn = resEl.querySelector('#btn-keigo-retry');
                if (retryBtn) {
                  const retryGuard = bindQuizOptionGhostGuard(retryBtn, performance.now()); // cycle 729
                  retryBtn.addEventListener('click', (e) => {
                    if (!retryGuard(e)) return; // cycle 729
                    redrawQuiz();
                  });
                }
              }
            }
          });
        });
      }
    }

    render();
    focusEncounterDialog();
    // Full listen by default: every turn plays in order on open
    // (recorded Gemini TTS MP3s, TTS fallback per line). Closing the
    // dialog stops the sequence via the encounter close handler.
    playAll();
  }

  // =========================================================================
  // 2. ANIME QUOTE ENCOUNTER MODAL (Gemini 3.1 Flash TTS .m4a!)
  // =========================================================================
  function openAnimeModal(quote, onClose, opts) {
    if (!quote || !encounterDialog) { if (onClose) onClose(); return; }
    if (lessonOpenGate((o) => openAnimeModal(quote, onClose, o), onClose, opts)) return;
    if (Study.markSeenWords) Study.markSeenWords(quote.vocabulary || []);
    onEncounterCloseCb = onClose || null;
    encounterTitle.innerHTML = `${ico('film')} ${Study.escapeHtml(quote.animeTitleKo)} <small>(${Study.escapeHtml(quote.characterKo)})</small>`;

    const showPitch = Study.profile.pitchAccentOn;
    let answered = false;
    let quizOpenedAt = performance.now(); // cycle 683 ghost guard
    // Cycle 601: a wrong answer used to dead-end the modal (all
    // options disabled, no retry — close and reopen the NPC was the
    // only path). Retry reshuffles in place; the FSRS outcome signal
    // fires only on the first attempt so retrying cannot farm it.
    let animeOutcomeRecorded = false;
    // Cycle 656: a failed attempt reveals the answer, so a retry
    // pass must not pay the full first-completion reward.
    let animeWrongCount = Study.lessonQuizFailCount
      ? Study.lessonQuizFailCount('quotes', quote.id) : 0; // cycle 664
    // Cycle 23: stored correctIndex is 0 in 30/32 quotes — shuffle.
    const quoteQuiz = quote.quiz && Array.isArray(quote.quiz.options)
      ? quote.quiz : { options: [], correctIndex: 0, explanation: '' };
    let animeQuiz = Study.shuffledOptions
      ? Study.shuffledOptions(quoteQuiz.options, quoteQuiz.correctIndex)
      : { options: quoteQuiz.options, answerIndex: quoteQuiz.correctIndex };

    const vocabHtml = (quote.vocabulary || []).map((v) => `
      <div class="enc-vocab-chip">
        <span><strong>${sentenceRubyHtml(v.word, v.reading)}</strong> — ${Study.escapeHtml(v.meaning)} ${v.jlptLevel ? `<em class="mini-tag">${v.jlptLevel}</em>` : ''}</span>
        <button type="button" class="mini-pill-btn btn-say-word" data-text="${Study.escapeHtml(wordTtsText(v.word, v.reading))}" aria-label="단어 발음 듣기">${ico('volume')}</button>
      </div>
    `).join('');

    const nestedGrammar = nestedGrammarHtml('anime', quote,
      (entry, g) => `${Study.escapeHtml(g.pattern)} — ${Study.escapeHtml(g.meaning)}`);
    const grammarHtml = nestedGrammar.html;

    encounterBody.innerHTML = `
      <div class="anime-quote-hero">
        <div class="anime-persona-tag">${Study.escapeHtml(quote.animeTitleJa)} / ${Study.escapeHtml(quote.tag)}</div>
        <div class="anime-line-jp">${Study.buildRubyHtml(quote.quoteJa, quote.quoteReading, showPitch)}</div>
        <div class="anime-line-kr">${Study.escapeHtml(quote.quoteKo)}</div>
        <p class="anime-context">${Study.escapeHtml(quote.sceneContext)}</p>
        <div class="enc-toolbar">
          <button type="button" id="btn-anime-voice" class="btn-primary-sm">${ico('mic')} 성우 연기 듣기</button>
          <button type="button" id="btn-anime-bm" class="tool-pill-btn ${Study.isBookmarked('quote', quote.id) ? 'active' : ''}">${ico('bookmark')} 북마크</button>
        </div>
      </div>

      <section class="enc-section">
        <h2 class="enc-sec-title">${ico('book')} 핵심 어휘 & 문법</h2>
        <div class="enc-vocab-list">${vocabHtml}</div>
        ${grammarHtml}
      </section>

      <section class="enc-section">
        <h2 class="enc-sec-title">${ico('bolt')} 명대사 확인 퀴즈</h2>
        <p class="enc-q-prompt">${quizTextHtml(quoteQuiz.question)}</p>
        <div class="enc-q-opts" id="anime-quiz-opts"></div>
        <div id="anime-quiz-res" class="enc-q-result" aria-live="polite"></div>
      </section>
    `;

    encounterBody.querySelector('#btn-anime-voice').addEventListener('click', () => {
      Sound.playVoice(quote.audio, quote.quoteJa, null, 0);
    });

    encounterBody.querySelectorAll('.btn-say-word').forEach((btn) => {
      btn.addEventListener('click', () => Sound.speakJP(btn.dataset.text, null, 0));
    });

    bindNestedGrammar(nestedGrammar.entries);

    encounterBody.querySelector('#btn-anime-bm').addEventListener('click', (e) => {
      const saved = Study.toggleBookmark({
        type: 'quote', id: quote.id, title: quote.quoteJa, sub: quote.quoteKo,
        reading: quote.quoteReading, exampleJa: quote.quoteJa, audio: quote.audio
      });
      e.currentTarget.classList.toggle('active', saved);
      Sound.ui();
    });

    function renderAnimeQuiz() {
      const optsEl = encounterBody.querySelector('#anime-quiz-opts');
      optsEl.innerHTML = animeQuiz.options.map((opt, idx) =>
        `<button type="button" class="enc-opt-btn" data-idx="${idx}">${quizTextHtml(opt)}</button>`).join('');
      optsEl.querySelectorAll('.enc-opt-btn').forEach((btn) => {
      const ghostGuard = bindQuizOptionGhostGuard(btn, () => quizOpenedAt);
      btn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 683
        if (answered) return;
        const idx = Number(btn.dataset.idx);
        const resEl = encounterBody.querySelector('#anime-quiz-res');
        // Cycle 32: outcome signal on the tested vocab item.
        // Cycle 79: this used to always signal vocabulary[0], which
        // is unrelated to the question in 23/32 quotes — a miss
        // lapsed/activated a word the quiz never tested, while a
        // correct answer only logged. Signal only a vocab entry the
        // question/answer actually names; otherwise no signal.
        if (!animeOutcomeRecorded && Study.recordQuizOutcome && Study.pickQuizSignalWord) {
          animeOutcomeRecorded = true;
          const entries = (quote.vocabulary || []).map((v) => ({
            word: v.word, reading: v.reading, meaning: v.meaning, senseKey: v.senseKey,
            exampleJa: quote.quoteJa, exampleKo: quote.quoteKo,
            source: `애니 명대사 (${quote.animeTitleKo})`, audio: quote.audio
          }));
          const sig = Study.pickQuizSignalWord(entries,
            [quoteQuiz.question, animeQuiz.options[animeQuiz.answerIndex]],
            { strict: true });
          if (sig) {
            Study.recordQuizOutcome([sig],
              idx === animeQuiz.answerIndex, 'anime', { exposure: 'exposed' });
          }
        }
        if (idx === animeQuiz.answerIndex) {
          answered = true;
          btn.classList.add('correct');
          Sound.parryOk();
          celebrateQuizCorrect();
          (quote.vocabulary || []).forEach((v) => Study.registerWord({
            word: v.word, reading: v.reading, meaning: v.meaning, senseKey: v.senseKey,
            exampleJa: quote.quoteJa, exampleKo: quote.quoteKo,
            source: `애니 명대사 (${quote.animeTitleKo})`, audio: quote.audio
          }));
          // Cycle 30: full reward only on first completion; repeats
          // farmed ¥800 + a stamp by reopening a finished quote.
          const firstCompletion = Study.markCompleted('quotes', quote.id);
          if (window.KotobaRpg) window.KotobaRpg.recordLessonCompleted(`quotes:${quote.id}`, opts && opts.questTown, { wrongCount: animeWrongCount }); // cycle 665
          const fullReward = Study.lessonFullRewardDecision
            ? Study.lessonFullRewardDecision(firstCompletion, animeWrongCount)
            : (firstCompletion && animeWrongCount === 0);
          const repeatPlan = fullReward ? null : Study.claimLessonRepeatReward();
          const r = fullReward
            ? Study.awardReward({ xp: 18, stamps: 1, yen: 800, purified: 5, questType: 'LESSON' })
            : Study.awardReward(repeatPlan.reward);
          resEl.innerHTML = `<div class="res-ok">${ico('check')} 정답! ${explanationHtml(`${quoteQuiz.explanation} ${Study.quizExplanationExtras ? Study.quizExplanationExtras(quote.vocabulary, quote.grammarPoints) : ''}`)}${fullReward ? ' (+18 XP, 스탬프 +1)' : repeatPlan.tier === 'decay' ? ' (+5 XP)' : ' (오늘 반복 보상은 다 받았어요)'}</div>`;
          applyRewardFeedback(r, fullReward
            ? `${quote.animeTitleKo} 명대사 정복! (+18 XP)`
            : repeatPlan.tier === 'decay'
              ? `${quote.animeTitleKo} 명대사 복습 완료 (+5 XP)`
              : `${quote.animeTitleKo} 명대사 복습 완료 (오늘 반복 보상은 다 받았어요)`);
          encounterBody.querySelectorAll('.enc-opt-btn').forEach((b) => { b.disabled = true; });
        } else {
          // Cycle 30: show the explanation on a wrong answer too
          // (it existed but was correct-only), highlight the answer,
          // and end the question instead of unlimited guessing.
          answered = true;
          animeWrongCount += 1;
          if (Study.noteLessonQuizFail) Study.noteLessonQuizFail('quotes', quote.id); // cycle 664
          btn.classList.add('wrong');
          Sound.hit();
          encounterBody.querySelectorAll('.enc-opt-btn').forEach((b) => {
            b.disabled = true;
            if (Number(b.dataset.idx) === animeQuiz.answerIndex) b.classList.add('correct');
          });
          resEl.innerHTML = `<div class="res-bad">${ico('x')} 오답! 정답은 「${quizTextHtml(animeQuiz.options[animeQuiz.answerIndex])}」입니다. ${explanationHtml(`${quoteQuiz.explanation || ''} ${Study.quizExplanationExtras ? Study.quizExplanationExtras(quote.vocabulary, quote.grammarPoints) : ''}`)}</div><button type="button" id="btn-anime-retry" class="tool-pill-btn">다시 도전</button>`;
          const retryBtn = resEl.querySelector('#btn-anime-retry');
          const retryGuard = retryBtn
            ? bindQuizOptionGhostGuard(retryBtn, performance.now()) : null; // cycle 729
          if (retryBtn) retryBtn.addEventListener('click', (e) => {
            if (!retryGuard(e)) return; // cycle 729
            quizOpenedAt = performance.now(); // cycle 683
            answered = false;
            // Cycle 653: the failed attempt revealed the answer
            // slot; guarantee it moves on retry.
            animeQuiz = Study.reshuffledOptions
              ? Study.reshuffledOptions(quoteQuiz.options,
                  quoteQuiz.correctIndex, animeQuiz.answerIndex)
              : Study.shuffledOptions
                ? Study.shuffledOptions(quoteQuiz.options, quoteQuiz.correctIndex)
                : { options: quoteQuiz.options, answerIndex: quoteQuiz.correctIndex };
            resEl.innerHTML = '';
            renderAnimeQuiz();
            Sound.ui();
          });
        }
      });
      });
    }
    renderAnimeQuiz();

    focusEncounterDialog();
    Sound.playVoice(quote.audio, quote.quoteJa, null, 0);
  }

  // =========================================================================
  // 3. LEARNING DIARY READING MODAL (300 Diaries!)
  // =========================================================================
  function openDiaryModal(diary, opts) {
    if (!diary || !encounterDialog) return;
    if (lessonOpenGate((o) => openDiaryModal(diary, o), null, opts)) return;
    if (Study.markSeenWords) Study.markSeenWords(diary.vocabulary || []);
    onEncounterCloseCb = null;
    encounterTitle.innerHTML = `${ico('book')} ${Study.escapeHtml(diary.title)} <small>(${Study.escapeHtml(diary.titleKo)})</small>`;

    const showPitch = Study.profile.pitchAccentOn;
    let showKr = false;
    let score = 0;
    const answeredSet = new Set();
    const correctSet = new Set();
    // Cycle 600: KR-toggle re-render used to erase per-question
    // verdicts/explanations, and a failed diary quiz dead-ended with
    // every option disabled and no result or retry. Keep the chosen
    // option + result HTML per question and offer an in-modal retry.
    const chosenMap = new Map();
    const resultMap = new Map();
    let diaryOutcomeRecorded = false;
    // Cycle 656: a failed attempt reveals every answer, so a
    // retry pass must not pay the full first-completion reward.
    let diaryFailedAttempts = Study.lessonQuizFailCount
      ? Study.lessonQuizFailCount('diaries', diary.id) : 0; // cycle 664
    let diaryFinalHtml = '';
    let quizOpenedAt = performance.now(); // cycle 683 ghost guard
    const plainJp = (diary.contentJp || []).map((s) => s.text).join('');
    const plainReading = (diary.contentJp || []).map((s) => s.ruby || s.text).join('');
    // Cycle 23: 32/900 stored diary questions have duplicate options
    // and the answer sits first in 604/900. Dedupe, top up from other
    // diary questions' options, and shuffle — once per open so the
    // KR-toggle re-render keeps the same order. Cycle 651: a retry
    // rebuilds options; the failed attempt revealed every answer
    // position, so an identical layout became position recall.
    function buildDiaryQuizOpts(previousOpts) {
      return (diary.quiz || []).map((q, qi) => {
        const opts = [];
        const seen = new Set();
        for (const opt of [q.answer, ...(q.options || [])]) {
          if (opt != null && !seen.has(opt)) { seen.add(opt); opts.push(opt); }
        }
        if (opts.length < 4) {
          const pool = [];
          (Study.db.diaries || []).forEach((d) => (d.quiz || []).forEach((oq) => {
            (oq.options || []).forEach((opt) => { if (!seen.has(opt)) pool.push(opt); });
          }));
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          for (const opt of pool) {
            if (opts.length >= 4) break;
            if (!seen.has(opt)) { seen.add(opt); opts.push(opt); }
          }
        }
        const previous = previousOpts && previousOpts[qi];
        // Cycle 654: the cycle-651 layout guarantee still left each
        // revealed answer in its slot one time in four (900 diary
        // questions), so a retry reshuffles through
        // reshuffledOptions (cycle 653), which guarantees every
        // answer slot moves. The manual shuffle below stays as the
        // no-helper fallback (first open has no previous layout).
        if (previous && Study.reshuffledOptions) {
          return Study.reshuffledOptions(opts, opts.indexOf(q.answer),
            previous.indexOf(q.answer)).options;
        }
        for (let i = opts.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [opts[i], opts[j]] = [opts[j], opts[i]];
        }
        if (previous && opts.length > 1
          && opts.every((opt, idx) => opt === previous[idx])) {
          [opts[0], opts[opts.length - 1]] = [opts[opts.length - 1], opts[0]];
        }
        return opts;
      });
    }
    let diaryQuizOpts = buildDiaryQuizOpts(null);
    function resetDiaryQuizForRetry() {
      quizOpenedAt = performance.now(); // cycle 683
      score = 0;
      answeredSet.clear();
      correctSet.clear();
      chosenMap.clear();
      resultMap.clear();
      diaryFinalHtml = '';
      diaryQuizOpts = buildDiaryQuizOpts(diaryQuizOpts);
      render();
    }

    function render() {
      const bodyHtml = Study.renderRubySegmentsHtml(diary.contentJp, showPitch);
      const nestedGrammar = nestedGrammarHtml('diary', diary,
        (entry) => Study.escapeHtml(entry.word), 'diary-grammar-row');
      const quizHtml = (diary.quiz || []).map((q, qi) => `
        <div class="diary-q-block">
          <p class="enc-q-prompt">Q${qi + 1}. ${quizTextHtml(q.question)}</p>
          <div class="enc-q-opts">
            ${diaryQuizOpts[qi].map((opt) => `<button type="button" class="enc-opt-btn diary-opt${answeredSet.has(qi) && opt === q.answer ? ' correct' : ''}${answeredSet.has(qi) && chosenMap.get(qi) === opt && opt !== q.answer ? ' wrong' : ''}" data-qi="${qi}" data-opt="${Study.escapeHtml(opt)}" ${answeredSet.has(qi) ? 'disabled' : ''}>${quizTextHtml(opt)}</button>`).join('')}
          </div>
          <div id="dq-res-${qi}" class="enc-q-result" aria-live="polite">${resultMap.get(qi) || ''}</div>
        </div>
      `).join('');

      encounterBody.innerHTML = `
        <div class="enc-toolbar">
          <span class="enc-badge">${Study.escapeHtml(diary.category)} / ${Study.escapeHtml(diary.level)}</span>
          <button type="button" id="btn-diary-tts" class="tool-pill-btn">${ico('volume')} 듣기</button>
          <button type="button" id="btn-diary-kr" class="tool-pill-btn ${showKr ? 'active' : ''}">한국어</button>
          ${bookmarkBtnHtml({ type: 'diary', id: diary.id, btnId: 'btn-diary-bm',
            title: diary.title,
            sub: `${diary.titleKo} / ${diary.category} / ${diary.level}`,
            exampleJa: diary.contentJp && diary.contentJp[0] ? diary.contentJp[0].text : '' }, 'tool-pill-btn')}
        </div>
        <article class="diary-article">
          <div class="diary-jp">${bodyHtml}</div>
          ${showKr ? `<div class="diary-kr">${Study.escapeHtml(diary.contentKo)}</div>` : ''}
        </article>
        <section class="enc-section">
          <h2 class="enc-sec-title">${ico('book')} 어휘 (${(diary.vocabulary || []).length})</h2>
          <div class="enc-vocab-list">
            ${(diary.vocabulary || []).map((v) => `<div class="enc-vocab-chip"><span><strong>${Study.escapeHtml(v.word)}</strong> (${Study.escapeHtml(v.reading || '')}) — ${Study.escapeHtml(v.meaning)}</span><button type="button" class="mini-pill-btn btn-say-word" data-text="${Study.escapeHtml(wordTtsText(v.word, v.reading))}" aria-label="단어 발음 듣기">${ico('volume')}</button></div>`).join('')}
          </div>
        </section>
        ${(diary.grammarPoints || []).length ? `
        <section class="enc-section diary-grammar-section">
          <h2 class="enc-sec-title">${ico('book')} 문법 포인트 (${diary.grammarPoints.length})</h2>
          ${nestedGrammar.html}
        </section>` : ''}
        <section class="enc-section">
          <h2 class="enc-sec-title">${ico('target')} 독해 확인 퀴즈</h2>
          ${quizHtml}
          <div id="diary-final-result" aria-live="polite">${diaryFinalHtml}</div>
        </section>
      `;

      encounterBody.querySelector('#btn-diary-tts').addEventListener('click', () => Sound.speakJP(plainJp, null, 0, plainReading));
      encounterBody.querySelectorAll('.btn-say-word').forEach((btn) => {
        btn.addEventListener('click', () => Sound.speakJP(btn.dataset.text, null, 0));
      });
      encounterBody.querySelector('#btn-diary-kr').addEventListener('click', () => { showKr = !showKr; render(); });
      const diaryRetryBtn = encounterBody.querySelector('#btn-diary-retry');
      if (diaryRetryBtn) {
        const diaryRetryGuard = bindQuizOptionGhostGuard(diaryRetryBtn, performance.now()); // cycle 729
        diaryRetryBtn.addEventListener('click', (e) => {
          if (!diaryRetryGuard(e)) return; // cycle 729
          resetDiaryQuizForRetry();
        });
      }
      bindBookmarkButtons(encounterBody);
      bindNestedGrammar(nestedGrammar.entries);

      encounterBody.querySelectorAll('.diary-opt').forEach((btn) => {
        const ghostGuard = bindQuizOptionGhostGuard(btn, () => quizOpenedAt);
        btn.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 683
          const qi = Number(btn.dataset.qi);
          if (answeredSet.has(qi)) return;
          const q = diary.quiz[qi];
          const ok = btn.dataset.opt === q.answer;
          const resEl = encounterBody.querySelector(`#dq-res-${qi}`);
          answeredSet.add(qi);
          chosenMap.set(qi, btn.dataset.opt);
          if (ok) {
            correctSet.add(qi);
            score++;
            btn.classList.add('correct');
            Sound.parryOk();
            resEl.innerHTML = `<div class="res-ok">${ico('check')} 정답! ${explanationHtml(`${q.explanation || ''} ${Study.quizExplanationExtras ? Study.quizExplanationExtras(diary.vocabulary, diary.grammarPoints) : ''}`)}</div>`;
          } else {
            btn.classList.add('wrong');
            Sound.hit();
            resEl.innerHTML = `<div class="res-bad">${ico('x')} 정답: ${quizTextHtml(q.answer)} — ${explanationHtml(`${q.explanation || ''} ${Study.quizExplanationExtras ? Study.quizExplanationExtras(diary.vocabulary, diary.grammarPoints) : ''}`)}</div>`;
          }
          resultMap.set(qi, resEl.innerHTML);
          encounterBody.querySelectorAll(`.diary-opt[data-qi="${qi}"]`).forEach((b) => {
            b.disabled = true;
            if (b.dataset.opt === q.answer) b.classList.add('correct');
          });

          if (answeredSet.size === diary.quiz.length) {
            const passed = score >= Math.ceil(diary.quiz.length * 0.6);
            // Cycle 32/37: diary outcome signal — one tested item only
            // (the vocab a quiz answer names; on failure, a missed
            // question's answer), not the first 3 vocab entries. The
            // rest still registers into the deck without a schedule
            // signal, so a failed diary's vocab is not lost.
            if (Study.recordQuizOutcome && !diaryOutcomeRecorded) {
              diaryOutcomeRecorded = true;
              const sigWords = (diary.vocabulary || []).map((v) =>
                Study.diaryVocabEntry ? Study.diaryVocabEntry(diary, v) : v);
              const targets = (diary.quiz || [])
                .filter((qq, qqi) => passed || !correctSet.has(qqi))
                .map((qq) => qq.answer);
              const sig = Study.pickQuizSignalWord
                ? Study.pickQuizSignalWord(sigWords, targets) : sigWords[0];
              if (sig) {
                Study.recordQuizOutcome([sig], passed, 'diary',
                  { activateWaiting: false, lapseNotDue: false, exposure: 'exposed' });
              }
              if (!passed) {
                sigWords.filter((w) => !sig || (Study.deckKeyForEntry
                  ? Study.deckKeyForEntry(w) !== Study.deckKeyForEntry(sig)
                  : w.word !== sig.word))
                  .forEach((w) => Study.registerWord(w));
              }
            }
            if (!passed) {
              diaryFailedAttempts += 1;
              if (Study.noteLessonQuizFail) Study.noteLessonQuizFail('diaries', diary.id); // cycle 664
            }
            diaryFinalHtml = passed
              ? `<div class="res-ok">${ico('check')} 합격! ${score}/${diary.quiz.length}</div>`
              : `<div class="res-bad">${ico('x')} 불합격 (${score}/${diary.quiz.length}) — 본문을 다시 읽고 도전해 보세요.</div><button type="button" id="btn-diary-retry" class="tool-pill-btn">다시 도전</button>`;
            const diaryFinalEl = encounterBody.querySelector('#diary-final-result');
            if (diaryFinalEl) {
              diaryFinalEl.innerHTML = diaryFinalHtml;
              const retryBtn = diaryFinalEl.querySelector('#btn-diary-retry');
              if (retryBtn) {
                const retryGuard = bindQuizOptionGhostGuard(retryBtn, performance.now()); // cycle 729
                retryBtn.addEventListener('click', (e) => {
                  if (!retryGuard(e)) return; // cycle 729
                  resetDiaryQuizForRetry();
                });
              }
            }
            if (passed) {
              (diary.vocabulary || []).forEach((v) => Study.registerWord(
                Study.diaryVocabEntry ? Study.diaryVocabEntry(diary, v) : v));
              // Cycle 30: full reward only on first completion;
              // repeats farmed ¥600 + a stamp per reopen.
              const firstCompletion = Study.markCompleted('diaries', diary.id);
              // Cycle 565: diary reading is not an NPC conversation,
              // so it never counts toward a conversation quest.
              const fullReward = Study.lessonFullRewardDecision
                ? Study.lessonFullRewardDecision(firstCompletion, diaryFailedAttempts)
                : (firstCompletion && diaryFailedAttempts === 0);
              const repeatPlan = fullReward ? null : Study.claimLessonRepeatReward();
              const r = fullReward
                ? Study.awardReward({ xp: 15 + (score === diary.quiz.length ? 5 : 0), stamps: 1, yen: 600, purified: 4, questType: 'LESSON' })
                : Study.awardReward(repeatPlan.reward);
              applyRewardFeedback(r, fullReward
                ? `일기 「${diary.titleKo}」 완료! (${score}/${diary.quiz.length})`
                : repeatPlan.tier === 'decay'
                  ? `일기 「${diary.titleKo}」 복습 완료 (+5 XP)`
                  : `일기 「${diary.titleKo}」 복습 완료 (오늘 반복 보상은 다 받았어요)`);
              // Cycle 477: celebrate first completion only.
              if (firstCompletion) {
                window.dispatchEvent(new CustomEvent('kotoba:diary-complete', {
                  detail: {
                    firstCompletion: true,
                    perfect: score === diary.quiz.length,
                    completedCount: (Study.profile && Study.profile.completed
                      && Study.profile.completed.diaries
                      ? Study.profile.completed.diaries.length : 0),
                    totalDiaries: (Study.db && Study.db.diaries
                      ? Study.db.diaries.length : 0)
                  }
                }));
              }
            }
          }
        });
      });
    }

    render();
    focusEncounterDialog();
  }

  // =========================================================================
  // 4. 1-MINUTE DIAGNOSTIC LEVEL TEST (<dialog>)
  // =========================================================================
  // Cycle 632: the deferred-dataset reopen was unconditional, so
  // the level test could pop over an NPC dialogue / shop / map the
  // player opened while questions loaded, or over the death modal;
  // double taps also queued two reopens. Revalidate on the deferred
  // landing and keep a single pending load. The in-dialog retry
  // button calls openLevelTest() while already open and must keep
  // re-rendering, so only deferred landings are gated.
  let levelTestLoadPending = false;
  function levelTestReopenDecision(s) {
    if (!s) return 'open';
    if (s.dead) return 'drop-silent';
    if (s.encounterOpen || s.rpgOpen || s.mapOpen) return 'drop-toast';
    return 'open';
  }
  function openLevelTest(deferred) {
    if (!levelTestDialog || !Study) return;
    if (deferred && levelTestDialog.open) return;
    if (!Study.db.loaded) {
      toast('학습 데이터를 불러오는 중입니다. 잠시 후 다시 시도하세요!');
      return;
    }
    // Level test draws from grammar/idioms/keigo too (deferred datasets).
    if (Study.ensureData && !Study.db.allLoaded) {
      if (levelTestLoadPending) return;
      levelTestLoadPending = true;
      toast('테스트 문제를 불러오는 중…');
      Study.ensureData('grammar', 'idioms', 'keigo').then(() => {
        levelTestLoadPending = false;
        openLevelTest(true);
      });
      return;
    }
    if (deferred) {
      let st = null;
      try {
        st = window.KotobaGame && window.KotobaGame.getState
          ? window.KotobaGame.getState() : null;
      } catch (e) { /* state probe is best-effort */ }
      const decision = levelTestReopenDecision({
        dead: !!(st && st.dead),
        encounterOpen: !!(encounterDialog && encounterDialog.open),
        rpgOpen: !!(rpgDialog && rpgDialog.open),
        mapOpen: !!(mapDialog && mapDialog.open)
      });
      if (decision === 'drop-silent') return;
      if (decision === 'drop-toast') {
        toast('다른 창이 열려 있어 열지 못했어요. 다시 눌러 주세요.');
        return;
      }
    }
    const questions = Study.generateLevelTest();
    let idx = 0;
    let score = 0;
    const detail = []; // cycle 28: per-question domain/band for weighted grading
    const misses = []; // cycle 80: wrong answers for the result review list
    let locked = false;

    function renderStep() {
      if (idx >= questions.length) {
        const res = Study.gradeLevelTest(score, questions.length, detail);
        // Cycle 431: level-test completion celebration. The result
        // dialog covers the world, so game.js queues VFX + applause
        // and plays it at the player on close.
        window.dispatchEvent(new CustomEvent('kotoba:level-test-complete', {
          detail: {
            pct: res.weightedPct,
            jlpt: res.jlpt,
            fullReward: !res.rewardNote
          }
        }));
        applyRewardFeedback(res.reward, `레벨 테스트 완료! 추천 난이도: ${res.jlpt}`);
        levelTestBody.innerHTML = `
          <div class="lt-result-card">
            <div class="lt-avatar">${Study.renderShibaAvatarHtml(96)}</div>
            <div class="lt-rank">${ico('trophy')} ${Study.escapeHtml(res.rank)}</div>
            <div class="lt-score">${res.score} / ${res.total} (${res.pct}%)</div>
            <p class="lt-comment">${Study.escapeHtml(res.comment)}</p>
            ${res.breakdown ? `<div class="lt-breakdown">${Object.entries(res.breakdown).map(([dom, b]) => `<span class="lt-breakdown-chip">${Study.escapeHtml({ keigo: '경어', grammar: '문법', idiom: '관용구', vocab: '단어' }[dom] || dom)} ${b.correct}/${b.total}</span>`).join('')}</div>` : ''}
            ${res.tip ? `<p class="lt-tip">${Study.escapeHtml(res.tip)}</p>` : ''}
            ${misses.length ? `<div class="lt-miss-list"><div class="lt-miss-head">틀린 문제 ${misses.length}개 — 다시 보기</div>${misses.map((m) => `<div class="lt-miss-item"><div class="lt-miss-q">${quizTextHtml(m.prompt)}</div><div class="lt-miss-line"><span class="lt-miss-picked">${ico('x')} ${quizTextHtml(m.picked)}</span><span class="lt-miss-answer">${ico('check')} ${quizTextHtml(m.answer)}</span></div>${m.explanation ? `<div class="lt-miss-exp">${explanationHtml(m.explanation)}</div>` : ''}</div>`).join('')}</div>` : `<p class="lt-tip">틀린 문제가 없어요. 완벽해요!</p>`}
            <div class="lt-reward-pill">보상: +${res.reward.xp} XP, ${ico('paw')} +${res.reward.stamps}, +¥${res.reward.yen.toLocaleString()}</div>
            ${res.rewardNote ? `<p class="lt-tip">${Study.escapeHtml(res.rewardNote)}</p>` : ''}
            <div class="lt-actions">
              <button type="button" id="btn-lt-play" class="btn-primary-sm">${ico('city')} 시부야로 출격하기</button>
              <button type="button" id="btn-lt-retry" class="tool-pill-btn">다시 테스트</button>
            </div>
          </div>
        `;
        const ltPlayBtn = levelTestBody.querySelector('#btn-lt-play');
        const ltPlayGuard = bindQuizOptionGhostGuard(ltPlayBtn, performance.now()); // cycle 729
        ltPlayBtn.addEventListener('click', (e) => {
          if (!ltPlayGuard(e)) return; // cycle 729
          levelTestDialog.close();
          if (window.KotobaGame && window.KotobaGame.getState().mode === 'title') {
            window.KotobaGame.startGame();
          }
        });
        const ltRetryBtn = levelTestBody.querySelector('#btn-lt-retry');
        const ltRetryGuard = bindQuizOptionGhostGuard(ltRetryBtn, performance.now()); // cycle 729
        ltRetryBtn.addEventListener('click', (e) => {
          if (!ltRetryGuard(e)) return; // cycle 729
          openLevelTest();
        });
        return;
      }

      const q = questions[idx];
      locked = false;
      const stepOpenedAt = performance.now();
      // Cycle 9 codex: a vocab quiz prompt counts as meeting the word.
      if (q.word && Study.markSeenWords) Study.markSeenWords(q.srsWord || q.word);
      levelTestBody.innerHTML = `
        <div class="lt-progress-row">
          <span class="enc-badge">${Study.escapeHtml(q.category)}</span>
          <span class="lt-step-num">${idx + 1} / ${questions.length}</span>
        </div>
        <div class="lt-bar-track"><div class="lt-bar-fill" style="--p:${((idx + 1) / questions.length).toFixed(4)}"></div></div>
        <div class="lt-prompt">${q.promptHtml}</div>
        ${q.sub ? `<div class="lt-sub">${Study.escapeHtml(q.sub)}</div>` : ''}
        <div class="enc-q-opts">
          ${q.options.map((opt, oi) => `<button type="button" class="enc-opt-btn lt-opt" data-oi="${oi}">${quizTextHtml(opt)}</button>`).join('')}
        </div>
        <div id="lt-exp" class="enc-q-result" aria-live="polite"></div>
      `;

      levelTestBody.querySelectorAll('.lt-opt').forEach((btn) => {
        // Cycle 684: level-test options only had the 450ms time
        // guard, so a held opening/next tap released over an option
        // after the window still auto-answered it. Require the
        // option's own fresh pointerdown, like the lesson quizzes.
        const ghostGuard = bindQuizOptionGhostGuard(btn, stepOpenedAt);
        btn.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 684
          if (locked) return;
          locked = true;
          const oi = Number(btn.dataset.oi);
          const ok = oi === q.answerIndex;
          detail.push({ domain: q.domain, band: q.band, correct: ok });
          if (!ok) {
            // Cycle 80: the result card showed only score/breakdown,
            // so the player never saw which items to study. Keep the
            // prompt (tags stripped), the picked option, the answer
            // and the explanation for the review list.
            const promptText = String(q.promptHtml || '')
              .replace(/<rt>[^<]*<\/rt>/g, '').replace(/<[^>]+>/g, '')
              .replace(/&#39;/g, "'").replace(/&quot;/g, '"')
              .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
            misses.push({ category: q.category, prompt: promptText,
              picked: q.options[oi], answer: q.options[q.answerIndex],
              explanation: q.explanation || '' });
          }
          // Cycle 32: each test answer is a recall signal.
          if (q.srsWord && Study.recordQuizOutcome) {
            Study.recordQuizOutcome([q.srsWord], ok, 'leveltest');
          }
          if (ok) { score++; btn.classList.add('correct'); Sound.parryOk(); }
          else {
            btn.classList.add('wrong');
            const corrBtn = levelTestBody.querySelector(`.lt-opt[data-oi="${q.answerIndex}"]`);
            if (corrBtn) corrBtn.classList.add('correct');
            Sound.hit();
          }
          const expEl = levelTestBody.querySelector('#lt-exp');
          expEl.innerHTML = `
            <div class="${ok ? 'res-ok' : 'res-bad'}">${ok ? `${ico('check')} 정답!` : `${ico('x')} 오답!`} ${explanationHtml(q.explanation)}</div>
            <button type="button" id="btn-lt-next" class="btn-primary-sm" style="margin-top:8px">${idx + 1 < questions.length ? `다음 문제 ${ico('chevron')}` : `${ico('trophy')} 결과 보기`}</button>
          `;
          const ltNextBtn = expEl.querySelector('#btn-lt-next');
          const ltNextGuard = bindQuizOptionGhostGuard(ltNextBtn, performance.now()); // cycle 729
          ltNextBtn.addEventListener('click', (e) => {
            if (!ltNextGuard(e)) return; // cycle 729
            idx++;
            renderStep();
          });
        });
      });
    }

    renderStep();
    showDialogAtTop(levelTestDialog, levelTestBody); // cycle 718
  }

  // =========================================================================
  // 5. KOTOBA OS 4.0 SMARTPHONE TABS
  // =========================================================================
  // Cycle 232: phone left open across KST midnight showed
  // yesterday's today-plan/quests. Re-render only the home tab
  // (review/write hold in-progress input and must not reset).
  window.addEventListener('kotoba:day-rollover', function () {
    var modal = document.getElementById('phone-modal');
    if (modal && !modal.classList.contains('hidden')
        && activePhoneTab === 'home') renderPhoneTab('home');
  });

  function renderPhoneTab(tab) {
    activePhoneTab = tab || 'home';
    document.querySelectorAll('.p-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === activePhoneTab));
    // Cycle 38: gauge shows current purification tier progress.
    const pur = Study.getPurification ? Study.getPurification() : null;
    setGaugeRatio(phoneProgFill, pur ? pur.progress : Study.profile.purifiedPct);
    if (phoneProgPct) phoneProgPct.textContent = pur ? pur.label : Study.profile.purifiedPct + '%';
    phoneBody.innerHTML = '';
    // Cycle 557: tab switches kept the old scroll offset, so opening
    // the wardrobe tab could land mid-page on the pet costumes with
    // the hero wardrobe scrolled off the top (user: "펫 옷장만 보여").
    phoneBody.scrollTop = 0;

    if (activePhoneTab === 'home') renderHomeTab();
    else if (activePhoneTab === 'review') { startReviewSession(); renderReviewTab(); }
    else if (activePhoneTab === 'learn') {
      // Learn tab lists every dataset; deferred ones may still be loading.
      if (Study.ensureData && !Study.db.allLoaded) {
        phoneBody.innerHTML = '<div class="quest-empty-row">학습 자료를 불러오는 중…</div>';
        if (!learnDataLoadPending) {
          learnDataLoadPending = true;
          Study.ensureData('grammar', 'idioms', 'anime', 'keigo', 'diaries').then(() => {
            learnDataLoadPending = false;
            if (phoneSurfaceOpen('learn')) renderPhoneTab('learn');
          });
        }
      } else {
        renderLearnTab();
      }
    }
    else if (activePhoneTab === 'write') renderWriteTab();
    else if (activePhoneTab === 'shiba') renderShibaTab();
    else if (activePhoneTab === 'test') renderTestSettingsTab();
  }

  // Cycle 556 (UI audit P1-2): one guidance path for a quest, shared
  // by the quest board and the note home ready rows. Guidance leads
  // to the giver NPC (accept/report happen in dialogue, cycle 552);
  // village givers are named by town instead of a Shibuya GPS pin
  // (cycle 553).
  function guideToQuest(qid) {
    const Rpg = window.KotobaRpg;
    if (!Rpg || !window.KotobaGame) return;
    const q = Rpg.getQuestDef(qid);
    Rpg.setTrackedQuest(qid);
    if (!q) return;
    if (q.town) {
      const townKo = { harajuku: '하라주쿠', asakusa: '아사쿠사', kyoto: '교토', osaka: '오사카', okinawa: '오키나와', sapporo: '삿포로' }[q.town] || q.town;
      const activeQ = Rpg.getActiveQuests().find((x) => x.id === q.id);
      // Cycle 562: say whether the giver is in the town the player
      // is standing in or across the map; guidance itself never
      // moves the player (see gpsGuidanceBlocked in game.js).
      const mode = window.KotobaGame.getState ? window.KotobaGame.getState().mode : null;
      const here = mode === q.town;
      toast(activeQ && activeQ.ready
        ? here ? `이 마을의 ${q.giverName || '의뢰인'}에게 가서 보고하세요`
          : `${townKo}로 가서 ${q.giverName || '의뢰인'}에게 보고하세요`
        : activeQ ? `추적 시작: ${q.hintKo || q.descKo}`
        : here ? `이 마을의 ${q.giverName || '의뢰인'}에게 말을 걸면 부탁을 받을 수 있어요`
          : `${townKo}로 가서 ${q.giverName || '의뢰인'}에게 말을 걸면 부탁을 받을 수 있어요`);
      return;
    }
    const isActive = Rpg.getActiveQuests().some((x) => x.id === q.id && !x.ready);
    // Cycle 580: guidance tapped inside a shop (NPC card / guild)
    // set tracking but then hit the GPS-blocked toast, which read
    // as failure. Tracking is the real effect indoors; the quest
    // waypoint syncs once the player is back on Shibuya streets.
    const mode580 = window.KotobaGame.getState ? window.KotobaGame.getState().mode : null;
    if (isActive && mode580 && mode580 !== 'world') {
      toast(`추적 중으로 표시했어요. 거리로 나가면 GPS 안내가 시작돼요: ${q.hintKo || q.descKo}`);
      return;
    }
    if (!isActive && q.giverShopId && Study && Study.db && Study.db.shops) {
      const giver = Study.db.shops.find((x) => x.id === q.giverShopId);
      if (giver) { window.KotobaGame.setGpsShop(giver); return; }
      toast(`${q.giverName || '의뢰인'}에게 가서 이야기해 보세요`);
      return;
    }
    if (q.targetZone === 'outskirts' || q.targetZone === 'dungeon') {
      if (window.KotobaGame.setGpsGate) window.KotobaGame.setGpsGate(q.targetZone);
      else toast(`추적 시작: ${q.hintKo || q.descKo}`);
    }
    else if (q.targetShopId && Study && Study.db && Study.db.shops) {
      const shop = Study.db.shops.find((x) => x.id === q.targetShopId);
      if (shop) window.KotobaGame.setGpsShop(shop);
      else toast(`추적 시작: ${q.hintKo || q.descKo}`);
    } else {
      toast(`추적 시작: ${q.hintKo || q.descKo}`);
    }
  }

  // --- TAB 1: HOME (Guided CTA + Today Plan + WOTD + Daily Quests;
  // Cycle 543 user feedback: fast-travel section removed from the
  // note, guide info grouped under one 안내 fold) ---
  function renderHomeTab() {
    const p = Study.profile;
    // Cycle 92: compute the today plan once and share it with the
    // guided CTA, word-of-the-day beginner leg, quest list, and
    // checklist — each used to recompute due/weekly/beginner legs
    // inside the same render.
    const plan = Study.getTodayPlan ? Study.getTodayPlan() : null;
    const rec = Study.getGuidedRecommendation(plan ? { plan } : undefined);
    const wotd = Study.getWordOfTheDay(plan ? plan.beginner : undefined);
    // Cycle 9 codex: word of the day is displayed here -> seen.
    if (wotd && Study.markSeenWords) Study.markSeenWords(wotd);
    const quests = plan ? plan.quests : Study.getTodayQuests();

    // Cycle 510 (UI overhaul stage 20): home word-of-the-day,
    // streak-repair banner and daily quests were the last always-
    // expanded text cards on home. One-line pill rows now; example,
    // actions and quest descriptions live in the fold. Claim stays
    // one tap in the summary row.
    const wotdHtml = wotd ? `
      <details class="home-wotd-wrap">
        <summary class="quest-row home-wotd-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${Study.buildRubyHtml(wotd.word, wotd.reading, p.pitchAccentOn)}</strong><span>${Study.escapeHtml(wotd.meaning)}</span></span><span class="mini-tag gold">${ico('star')} 오늘의 단어</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
        <div class="forge-row-detail home-row-detail">
          <div class="card-ex">${quizTextHtml(wotd.exampleJa)}</div>
          <div class="card-ex">${Study.escapeHtml(wotd.exampleKo)}</div>
          <button type="button" class="mini-pill-btn" id="btn-wotd-speak" aria-label="발음 듣기">${ico('volume')}</button>
          <button type="button" id="btn-wotd-srs" class="mini-pill-btn">+ FSRS 복습 덱에 추가</button>
        </div>
      </details>
    ` : '';

    const questsHtml = quests.map((q) => `
      <details class="home-quest-wrap">
        <summary class="quest-row home-quest-row ${q.done ? 'done' : ''}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico(q.icon || 'target')} ${Study.escapeHtml(q.title)}</strong><span>${q.current}/${q.requirement}</span></span><span class="quest-diff ${q.difficulty.toLowerCase()}">${q.difficulty}</span>${q.claimed
          ? `<span class="quest-claimed">완료 ${ico('check')}</span>`
          : q.done
            ? `<button type="button" class="btn-claim-quest" data-qid="${q.id}">${ico('paw')} +${q.rewardStamps} 수령</button>`
            : `<span class="quest-rew">${ico('paw')} +${q.rewardStamps}</span>`
        }<span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
        <div class="forge-row-detail home-row-detail"><div class="quest-desc">${Study.escapeHtml(q.description)} (${q.current}/${q.requirement})</div></div>
      </details>
    `).join('');

    // Cycle 556 (UI audit P1-2): the note badge counts quests ready
    // to report (cycle 553), but home never showed them and no phone
    // tab leads to the quest board -- the badge was a dead end.
    // Ready quests sit at the top of home as one-line rows; tapping
    // closes the note and guides to the giver (report stays in NPC
    // dialogue, the note only tracks).
    const readyQuests = (window.KotobaRpg && window.KotobaRpg.getActiveQuests)
      ? window.KotobaRpg.getActiveQuests().filter((q) => q.ready) : [];
    const readyHtml = readyQuests.map((q) => `
      <button type="button" class="quest-row ready home-ready-row" data-ready-qid="${q.id}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>? ${Study.escapeHtml(q.title)}</strong><span>${Study.escapeHtml(q.giverName || '의뢰인')}에게 보고 · 눌러서 안내</span></span><span class="mini-tag gold">보고 가능</span><span class="quest-row-chevron" aria-hidden="true">›</span></button>
    `).join('');

    phoneBody.innerHTML = `
      ${readyHtml}
      <button type="button" id="btn-home-wardrobe" class="quest-row home-wardrobe-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>🧍 주인공 착장 바꾸기</strong><span>옷·장비 착용/해제 · 펫 코스튬도 여기</span></span><span class="mini-tag gold">착장</span><span class="quest-row-chevron" aria-hidden="true">›</span></button>
      <button type="button" id="btn-guided-cta" class="guided-hero-btn guided-next-row">
        <span class="guided-next-label">다음 추천</span>
        <strong class="guided-cta-row"><span>${Study.escapeHtml(rec.title)}</span>${ico('chevron')}</strong>
      </button>

      ${todayPlanHtml(plan)}

      ${p.brokenStreak ? `
        <details class="home-repair-wrap">
          <summary class="quest-row home-repair-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('flame')} ${p.brokenStreak.previousDays}일 스트릭 복구 퀘스트</strong><span>${p.brokenStreak.repairedCount}/${p.brokenStreak.needed}</span></span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
          <div class="forge-row-detail home-row-detail"><p>오늘 단어 복습 ${p.brokenStreak.needed}개 완료 시 복구 (${p.brokenStreak.repairedCount}/${p.brokenStreak.needed})</p></div>
        </details>
      ` : ''}

      ${wotdHtml}

      <div class="phone-section-label">${ico('list')} 오늘의 일일 퀘스트</div>
      <div class="quest-list">${questsHtml}</div>

      <details class="home-info-wrap">
        <summary class="quest-row home-info-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('book')} 안내</strong></span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
        <div class="home-info-detail">
          ${dailyRewardGuideHtml()}
          ${weatherGuideHtml()}
          ${rareGuideHtml()}
          ${specialGuideHtml()}
          ${streetGuideHtml()}
          ${dailyQuestGuideHtml(plan)}
        </div>
      </details>

    `;

    bindTodayPlan(renderHomeTab);
    // Cycle 573: outfit entry on note home (user could not find the
    // wardrobe behind the tab alone).
    phoneBody.querySelector('#btn-home-wardrobe').addEventListener('click', () => {
      Sound.ui();
      renderPhoneTab('shiba');
    });
    phoneBody.querySelectorAll('[data-ready-qid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (window.KotobaGame && window.KotobaGame.closePhone) window.KotobaGame.closePhone();
        guideToQuest(btn.dataset.readyQid);
      });
    });
    phoneBody.querySelector('#btn-guided-cta').addEventListener('click', () => {
      if (rec.action === 'review') renderPhoneTab('review');
      else if (rec.action === 'learn-basics') {
        activeLearnSub = 'vocab';
        learnFilterCat = 'basics'; learnTopicFilter = 'all';
        learnQuery = '';
        learnLimit = 25;
        renderPhoneTab('learn');
      }
      else if (rec.action === 'level-test') { window.KotobaGame.closePhone(); openLevelTest(); }
      else if (rec.action === 'daily-words') {
        window.KotobaGame.closePhone();
        if (window.KotobaDaily && window.KotobaDaily.openDaily) window.KotobaDaily.openDaily();
      }
      else if (rec.action === 'next-lesson') { openNextLesson(rec.lessonKind, rec.lessonId); }
      else if (rec.action === 'learn-keigo') { activeLearnSub = 'keigo'; renderPhoneTab('learn'); }
      else if (rec.action === 'home') {
        // Cycle 34: the claimable-quest CTA used to do nothing.
        // Scroll the quest list to the claim button and highlight
        // it so the next tap is obvious.
        const claimBtns = Array.from(phoneBody.querySelectorAll('.btn-claim-quest'));
        const target = claimBtns.find((b) => b.dataset.qid === rec.questId) || claimBtns[0];
        const anchor = target || phoneBody.querySelector('.quest-list');
        if (anchor && anchor.scrollIntoView) {
          anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        claimBtns.forEach((b) => b.classList.add('quest-claim-highlight'));
        const clearHighlight = () => claimBtns.forEach((b) => b.classList.remove('quest-claim-highlight'));
        const reg = window.KotobaGame && window.KotobaGame.registerVisibleDwellTimer;
        if (reg) {
          if (!questClaimHighlightDwell) questClaimHighlightDwell = reg(() => { if (questClaimHighlightDwell._clear) questClaimHighlightDwell._clear(); });
          questClaimHighlightDwell._clear = clearHighlight;
          questClaimHighlightDwell.start(2600);
        } else setTimeout(clearHighlight, 2600);
        if (target && target.focus) target.focus({ preventScroll: true });
      } else {
        // Unknown/future action: never leave the CTA dead.
        renderPhoneTab('home');
      }
    });

    if (wotd) {
      phoneBody.querySelector('#btn-wotd-speak').addEventListener('click', () => Sound.speakJP(wordTtsText(wotd.word, wotd.reading)));
      phoneBody.querySelector('#btn-wotd-srs').addEventListener('click', (e) => {
        Study.registerWord({
          word: wotd.word, reading: wotd.reading, meaning: wotd.meaning, senseKey: wotd.senseKey,
          exampleJa: wotd.exampleJa, exampleKo: wotd.exampleKo, source: '오늘의 단어',
          categoryLabel: wotd.categoryLabel, topicLabel: wotd.topicLabel
        });
        e.currentTarget.textContent = '✓ 복습 덱 등록됨';
        e.currentTarget.disabled = true;
        Sound.reward();
      });
    }

    phoneBody.querySelectorAll('.btn-claim-quest').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        // Cycle 510: claim button sits in the summary row; claiming
        // must not toggle the fold.
        e.preventDefault();
        e.stopPropagation();
        const res = Study.claimQuestReward(btn.dataset.qid);
        if (res) {
          Sound.reward();
          applyRewardFeedback(res, `퀘스트 보상 수령! (+${res.xp} XP, 스탬프 +${res.stamps})`);
          renderHomeTab();
        }
      });
    });

  }


  // Cycle 114: deck management. The deck could only grow — every
  // registered card kept coming due, and there was no way to find
  // one card (with its schedule state) among hundreds or to park a
  // card the player already knows / does not want yet. The panel
  // searches the player's own deck and suspends/resumes in place;
  // suspending the session's head card also drops it from the queue.
  function deckStateLabel(card) {
    if (card.suspended) return '보류 중';
    if (card.queueState === 'waiting') return '대기 중';
    const ms = card.nextReviewAt ? new Date(card.nextReviewAt).getTime() : NaN;
    if (!card.nextReviewAt || ms <= Date.now()) return '오늘 예정';
    return Study.formatNextReview ? Study.formatNextReview(card) : '예정';
  }
  // Cycle 522 (UI overhaul stage 32): remaining empty/loading
  // text cards (deck, costume, bag, forge, forest, dungeon,
  // mobdex, achievements, shop) become dashed pill rows like
  // the quest/social empties; wording and handlers unchanged.
  function deckListHtml() {
    if (!Study.searchDeck) return '';
    const { total, cards } = Study.searchDeck(deckQuery, deckFilter, 30);
    if (!cards.length) {
      return `<div class="quest-empty-row deck-empty">${deckQuery
        ? '검색 결과가 없어요. 다른 단어로 찾아보세요.'
        : '이 조건의 카드가 없어요.'}</div>`;
    }
    // Cycle 500 (UI overhaul stage 10): one-line tap rows like the
    // dex/quest lists; reps/leech/example and actions in the fold.
    const rows = cards.map((card) => {
      const key = Study.cardKeyOf ? Study.cardKeyOf(card) : card.word;
      const state = deckStateLabel(card);
      const leech = Study.leechDecision && Study.leechDecision(card).leech;
      return `<details class="deck-row-wrap${card.suspended ? ' suspended' : ''}">
        <summary class="quest-row deck-row${state === '오늘 예정' ? ' ready' : ''}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${sentenceRubyHtml(card.word, card.reading)}</strong><span>${Study.escapeHtml(card.meaning || '')}</span></span>${leech ? '<span class="mini-tag">자주 잊음</span>' : ''}<span class="mini-tag${state === '오늘 예정' ? ' gold' : ''}">${Study.escapeHtml(state)}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
        <div class="forge-row-detail"><div class="card-ex">복습 ${card.reps || 0}회${leech ? ` · 망각 ${Study.leechDecision(card).lapses}회` : ''}${card.exampleJa ? ` · ${quizTextHtml(card.exampleJa)}` : ''}</div>
        <div class="rpg-btn-row">${Study.customCardDecision && Study.customCardDecision(card) ? `<button type="button" class="mini-pill-btn btn-deck-edit" data-key="${Study.escapeHtml(key)}">수정</button><button type="button" class="mini-pill-btn btn-deck-delete" data-key="${Study.escapeHtml(key)}">${customDeleteKey === key && performance.now() - customDeleteArmedAt <= 6000 ? '정말 삭제' : '삭제'}</button>` : ''}<button type="button" class="mini-pill-btn btn-deck-suspend" data-key="${Study.escapeHtml(key)}" aria-pressed="${!!card.suspended}">${card.suspended ? '재개' : '보류'}</button></div></div>
      </details>`;
    }).join('');
    return rows + (total > cards.length
      ? `<div class="quest-empty-row deck-empty">${total}개 중 ${cards.length}개 표시 중이에요. 검색으로 좁혀보세요.</div>` : '');
  }
  function deckManageHtml() {
    const total = Study.getAllDeckWords().length;
    const suspended = Study.getSuspendedCount ? Study.getSuspendedCount() : 0;
    const leeches = Study.getLeechCount ? Study.getLeechCount() : 0;
    const chip = (id, label) => `<button type="button" class="cat-chip deck-filter-chip ${deckFilter === id ? 'active' : ''}" data-dfilter="${id}" aria-pressed="${deckFilter === id}">${label}</button>`;
    // Cycle 524 (UI overhaul stage 34): deck manager header was
    // a phone-card with a full-width tool button; one-line pill
    // row now (title + count tags + chevron), handler kept.
    return `<div class="deck-manage">
      <button type="button" id="btn-deck-manage" class="quest-row deck-manage-row${deckManageOpen ? ' active' : ''}" aria-expanded="${deckManageOpen}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>덱 관리</strong></span><span class="mini-tag">카드 ${total}장</span>${suspended ? `<span class="mini-tag">보류 ${suspended}장</span>` : ''}<span class="quest-row-chevron" aria-hidden="true">${deckManageOpen ? '▴' : '▾'}</span></button>
      ${deckManageOpen ? `
      <details class="deck-head-details"><summary>자세히</summary><div class="card-ex">보류한 카드는 복습·승격에서 빠지고, 재개하면 일정 그대로 돌아와요.${leeches ? ' 자주 잊는 카드는 잠시 보류하거나 예문을 다시 보고 돌아오는 것도 방법이에요.' : ''} 게임 밖에서 만난 단어도 직접 넣을 수 있어요. 단어와 뜻은 필수, 읽기는 가나로 적어주세요. 내가 넣은 단어는 목록에서 수정·삭제할 수 있어요. 단어 목록을 한 줄에 하나씩 붙여넣어 한 번에 넣을 수도 있어요. 탭·쉼표로 나눠 단어, 읽기(가나), 뜻, 예문 순서로 적거나 단어와 뜻만 적어주세요. 한 번에 100개까지예요. 모은 카드를 Anki에서 가져올 수 있는 파일로 내보낼 수 있어요. 보류·자주 잊는 카드는 태그로 표시돼요.</div></details>
      <search>
        <label for="deck-search-input" class="visually-hidden">복습 덱 검색</label>
        <input id="deck-search-input" name="q" type="search" class="jp-input sm" placeholder="단어·읽기·뜻 검색..." value="${Study.escapeHtml(deckQuery)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
      </search>
      <div class="cat-chip-bar">${chip('all', '전체')}${chip('due', '오늘 예정')}${chip('waiting', '대기 중')}${chip('suspended', `보류 중 (${suspended})`)}${leeches ? chip('leech', `자주 잊음 (${leeches})`) : ''}</div>
      <div id="deck-list">${deckListHtml()}</div>
      ${sharedWordNotice ? '<p class="deck-note">공유받은 내용을 채워뒀어요. 뜻을 적고 추가해 주세요.</p>' : ''}
      <div class="custom-word-form">
        <label class="visually-hidden" for="custom-word-input">추가할 일본어 단어</label>
        <input id="custom-word-input" type="text" class="jp-input sm" placeholder="단어 (예: 図書館)" value="${Study.escapeHtml(customWordDraft.word)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" lang="ja" enterkeyhint="next" ${customEditKey ? 'readonly' : ''}>
        <label class="visually-hidden" for="custom-reading-input">읽기 (가나, 선택)</label>
        <input id="custom-reading-input" type="text" class="jp-input sm" placeholder="읽기 가나 (선택, 예: としょかん)" value="${Study.escapeHtml(customWordDraft.reading)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" lang="ja" enterkeyhint="next">
        <label class="visually-hidden" for="custom-meaning-input">뜻</label>
        <input id="custom-meaning-input" type="text" class="jp-input sm" placeholder="뜻 (예: 도서관)" value="${Study.escapeHtml(customWordDraft.meaning)}" autocomplete="off" enterkeyhint="next">
        <label class="visually-hidden" for="custom-example-input">예문 (선택)</label>
        <input id="custom-example-input" type="text" class="jp-input sm" placeholder="예문 (선택)" value="${Study.escapeHtml(customWordDraft.exampleJa)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" lang="ja" enterkeyhint="done">
        <button type="button" id="btn-custom-word-add" class="tool-pill-btn">${customEditKey ? '수정 저장하기' : '내 단어 추가하기'}</button>
        ${customEditKey ? '<button type="button" id="btn-custom-word-cancel" class="tool-pill-btn">수정 취소</button>' : ''}
      </div>
      <div class="custom-word-form">
        <label class="visually-hidden" for="custom-list-input">단어 목록 붙여넣기</label>
        <textarea id="custom-list-input" class="jp-input sm custom-list-input" rows="4" placeholder="図書館,としょかん,도서관&#10;駅,역" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false">${Study.escapeHtml(customListDraft)}</textarea>
        <button type="button" id="btn-custom-list-add" class="tool-pill-btn">목록 한 번에 추가하기</button>
      </div>
      <button type="button" id="btn-anki-export" class="tool-pill-btn" ${total ? '' : 'disabled'}>Anki용 TSV 내보내기 · 카드 ${total}장</button>` : ''}
    </div>`;
  }
  function bindDeckManage() {
    const toggle = phoneBody.querySelector('#btn-deck-manage');
    if (!toggle) return;
    toggle.addEventListener('click', () => {
      deckManageOpen = !deckManageOpen;
      Sound.ui();
      renderReviewTab();
    });
    if (!deckManageOpen) return;
    let refreshList = () => {
      const list = phoneBody.querySelector('#deck-list');
      if (list) {
        // Cycle 716: keep the expanded row (and its 정말 삭제 arm
        // button) open across the list swap; scroll lives on
        // phoneBody, not the list, so preserve it separately.
        const snap = captureOpenDetails(list);
        const scrollTop = phoneBody.scrollTop;
        list.innerHTML = deckListHtml();
        restoreOpenDetails(list, snap);
        phoneBody.scrollTop = scrollTop;
      }
      bindDeckRows();
    };
    const bindDeckRows = () => {
      phoneBody.querySelectorAll('.btn-deck-suspend').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.key;
          const card = Study.profile.fsrsDeck[key];
          if (!card || !Study.setCardSuspended) return;
          const next = !card.suspended;
          Study.setCardSuspended(key, next);
          Sound.ui();
          toast(next
            ? `「${card.word}」 보류했어요. 복습에서 빠져요.`
            : `「${card.word}」 재개했어요.`);
          // Suspending a queued card removes it from this session;
          // the head card changing needs a fresh card state.
          if (next && reviewSession && reviewSession.queue.includes(key)) {
            const wasHead = reviewSession.queue[0] === key;
            reviewSession.queue = reviewSession.queue.filter((k) => k !== key);
            if (wasHead) { reviewFlipped = false; reviewCardState = null; }
            if (!reviewSession.queue.length && reviewSession.goal > 0) {
              reviewSession.complete = true;
            }
            renderReviewTab();
            return;
          }
          refreshList();
          const head = phoneBody.querySelector('#btn-deck-manage');
          if (head) {
            const suspended = Study.getSuspendedCount ? Study.getSuspendedCount() : 0;
            head.textContent = `덱 관리 · 카드 ${Study.getAllDeckWords().length}장${suspended ? ` · 보류 ${suspended}장` : ''} 접기`;
          }
        });
      });
    };
    const bindCustomRows = () => {
      phoneBody.querySelectorAll('.btn-deck-edit').forEach((btn) => {
        btn.addEventListener('click', () => {
          const card = Study.profile.fsrsDeck[btn.dataset.key];
          if (!card) return;
          customEditKey = btn.dataset.key;
          customDeleteKey = '';
          customWordDraft = { word: card.word, reading: card.reading || '',
            meaning: card.meaning || '', exampleJa: card.exampleJa || '' };
          saveCustomWordDraft(); // cycle 720: edit draft survives reload
          Sound.ui();
          renderReviewTab();
          const el = phoneBody.querySelector('#custom-meaning-input');
          if (el) el.focus();
        });
      });
      phoneBody.querySelectorAll('.btn-deck-delete').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.key;
          // Cycle 701: this arm had no expiry, so arming, wandering
          // off, and tapping 삭제 much later deleted in one tap.
          if (customDeleteKey !== key
            || performance.now() - customDeleteArmedAt > 6000) {
            customDeleteKey = key;
            customDeleteArmedAt = performance.now(); // cycle 686
            Sound.ui();
            refreshList();
            scheduleConfirmArmLabelRestore(() =>
              [...phoneBody.querySelectorAll(".btn-deck-delete")]
                .find((x) => x.dataset.key === key), btn.innerHTML);
            return;
          }
          if (!confirmTapAllowed(customDeleteArmedAt, performance.now())) return; // cycle 686
          customDeleteKey = '';
          const res = Study.deleteCustomWord ? Study.deleteCustomWord(key) : null;
          if (!res || !res.ok) { toast('삭제하지 못했어요.'); return; }
          if (customEditKey === key) {
            customEditKey = '';
            customWordDraft = { word: '', reading: '', meaning: '', exampleJa: '' };
            saveCustomWordDraft(); // cycle 720: deleted card's draft is spent
            sharedWordNotice = false;
          }
          if (reviewSession && reviewSession.queue.includes(key)) {
            const wasHead = reviewSession.queue[0] === key;
            reviewSession.queue = reviewSession.queue.filter((k) => k !== key);
            if (wasHead) { reviewFlipped = false; reviewCardState = null; }
            if (!reviewSession.queue.length && reviewSession.goal > 0) {
              reviewSession.complete = true;
            }
          }
          Sound.ui();
          toast(`「${res.word}」 삭제했어요.`);
          renderReviewTab();
        });
      });
    };
    const origRefresh = refreshList;
    refreshList = () => { origRefresh(); bindCustomRows(); };
    bindDeckRows();
    bindCustomRows();
    const ankiBtn = phoneBody.querySelector('#btn-anki-export');
    if (ankiBtn) ankiBtn.addEventListener('click', () => {
      if (!Study.getAnkiExport) return;
      const out = Study.getAnkiExport();
      if (!out.count) { toast('내보낼 카드가 없어요.'); return; }
      const blob = new Blob(['\ufeff' + out.text],
        { type: 'text/tab-separated-values;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'shibuya-kotoba-anki-'
        + new Date().toISOString().slice(0, 10) + '.tsv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      Sound.ui();
      toast(`카드 ${out.count}장을 내보냈어요. Anki에서 파일 가져오기로 열어보세요.`);
    });
    // Cycle 280: custom word form. Draft survives panel re-renders;
    // validation lives in the engine (customWordDecision).
    const customFields = [['#custom-word-input', 'word'],
      ['#custom-reading-input', 'reading'],
      ['#custom-meaning-input', 'meaning'],
      ['#custom-example-input', 'exampleJa']];
    for (const [sel, field] of customFields) {
      const el = phoneBody.querySelector(sel);
      if (!el) continue;
      const saveField = () => { // cycle 720: autosave on every edit
        customWordDraft[field] = el.value;
        saveCustomWordDraft();
      };
      el.addEventListener('input', saveField);
      el.addEventListener('compositionend', saveField);
    }
    const cancelBtn = phoneBody.querySelector('#btn-custom-word-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', () => {
      customEditKey = '';
      customWordDraft = { word: '', reading: '', meaning: '', exampleJa: '' };
      saveCustomWordDraft(); // cycle 720: cancelled draft is spent
      Sound.ui();
      renderReviewTab();
    });
    const customBtn = phoneBody.querySelector('#btn-custom-word-add');
    if (customBtn) customBtn.addEventListener('click', () => {
      if (!Study.addCustomWord) return;
      const res = customEditKey && Study.updateCustomWord
        ? Study.updateCustomWord(customEditKey, { ...customWordDraft })
        : Study.addCustomWord({ ...customWordDraft });
      if (!res.ok) {
        const messages = {
          'word-empty': '추가할 단어를 적어주세요.',
          'word-no-japanese': '일본어 단어를 적어주세요.',
          'word-too-long': '단어가 너무 길어요.',
          'reading-not-kana': '읽기는 가나로 적어주세요.',
          'meaning-empty': '뜻을 적어주세요.',
          'meaning-too-long': '뜻이 너무 길어요.',
          'example-too-long': '예문이 너무 길어요.',
          'duplicate': '같은 단어·읽기 카드가 이미 있어요.',
          'not-custom': '게임 단어는 수정할 수 없어요.',
          'not-found': '카드를 찾지 못했어요.',
        };
        toast(messages[res.error] || '단어를 추가하지 못했어요.');
        return;
      }
      const wasEdit = !!customEditKey;
      customEditKey = '';
      customWordDraft = { word: '', reading: '', meaning: '', exampleJa: '' };
      saveCustomWordDraft(); // cycle 720: submitted draft is spent
      Sound.ui();
      toast(wasEdit ? `「${res.word}」 수정했어요.` : res.added
        ? `「${res.word}」 덱에 넣었어요. 승격 순서대로 복습에 나와요.`
        : `「${res.word}」 이미 덱에 있는 단어예요.`);
      deckQuery = res.word;
      deckFilter = 'all';
      renderReviewTab();
    });
    // Cycle 282: bulk list import; draft survives re-renders and
    // is kept when some lines were invalid so they can be fixed.
    const listEl = phoneBody.querySelector('#custom-list-input');
    if (listEl) {
      const saveList = () => { // cycle 720: autosave on every edit
        customListDraft = listEl.value;
        saveCustomWordDraft();
      };
      listEl.addEventListener('input', saveList);
      listEl.addEventListener('compositionend', saveList);
    }
    const listBtn = phoneBody.querySelector('#btn-custom-list-add');
    if (listBtn) listBtn.addEventListener('click', () => {
      if (!Study.addCustomWords) return;
      const res = Study.addCustomWords(customListDraft);
      if (!res.total) { toast('붙여넣은 단어 목록이 없어요.'); return; }
      if (!res.ok) { toast('넣을 수 있는 단어가 없어요. 단어와 뜻을 확인해주세요.'); return; }
      Sound.ui();
      const parts = [`새 단어 ${res.added}개 추가`];
      if (res.merged) parts.push(`이미 있던 단어 ${res.merged}개`);
      if (res.duplicates) parts.push(`목록 안 중복 ${res.duplicates}개`);
      if (res.invalid.length) parts.push(`못 넣은 줄 ${res.invalid.length}개 (${res.invalid.map((x) => x.line).join(', ')}번째 줄)`);
      if (res.overflow) parts.push(`100개를 넘어 ${res.overflow}개는 다음에 넣어주세요`);
      toast(parts.join(' · ') + '예요.');
      if (!res.invalid.length && !res.overflow) customListDraft = '';
      saveCustomWordDraft(); // cycle 720: spent or trimmed list draft
      deckFilter = 'all';
      renderReviewTab();
    });
    const input = phoneBody.querySelector('#deck-search-input');
    bindImeSafeSearch(input, (value) => {
      deckQuery = value;
      refreshList();
    }, 0);
    phoneBody.querySelectorAll('.deck-filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        deckFilter = btn.dataset.dfilter;
        Sound.ui();
        renderReviewTab();
      });
    });
  }

  // Cycle 146: review-schedule rules. Promotion taper, learning
  // steps, interval cap and rating caps lived in engine code;
  // the review tab now explains them under the deck manager.
  function reviewScheduleGuideHtml() {
    if (!Study.getReviewScheduleGuide) return '';
    const g = Study.getReviewScheduleGuide();
    const dayLabel = ['오늘', '내일', '모레', '3일 뒤', '4일 뒤', '5일 뒤', '6일 뒤'];
    const rows = [
      { head: `오늘 세션 목표 ${g.sessionGoal}개 · 오늘 예정 ${g.dueToday}개`,
        detail: `세션은 한 번에 ${g.sessionGoal}개까지예요. 예정이 더 남아도 오늘은 여기까지 해도 되고, 한 세션 더 할 수도 있어요` },
      { head: `새 카드 승격 오늘 ${g.promotedToday}/${g.newCardDailyLimit}개 · 지금 ${g.promotionQuota}개 더 가능`,
        detail: `대기 중 ${g.waitingCount}개 · ${g.promotionNote}` },
      { head: `앞으로 7일 예정 ${g.forecastTotal}개`,
        detail: g.forecast.map((c, i) => `${dayLabel[i]} ${c}개`).join(' · ')
          + ` · 다음 주 하루 평균 ${g.futureAverage}개, 가장 많은 날 ${g.futurePeak}개` },
      { head: `학습 단계 ${g.learningStepsMin.join('분 → ')}분 · 재학습 ${g.relearningStepsMin.join('분')}분`,
        detail: g.stepNote },
      { head: `간격 상한 ${g.maxIntervalDays}일 (복습 중 ${g.activeReviewCards}장)`,
        detail: g.intervalNote },
      { head: '평가 상한 · 오답 다시 / 힌트·느린 정답 어려움 / 빠른 정답만 쉬움',
        detail: g.ratingNote },
    ].map((row) => guideRowHtml('review-schedule-row',
      Study.escapeHtml(row.head), '', Study.escapeHtml(row.detail))).join('');
    // Cycle 170: collapsed like the home/mascot/combat guides;
    // summary numbers stay visible, 6 rule rows expand on tap.
    return collapsibleGuideHtml('repeat', '복습 스케줄 안내', 'review-schedule-guide-summary',
      `<strong>오늘 예정 ${g.dueToday}개 · 대기 ${g.waitingCount}개 · 승격 가능 ${g.promotionQuota}개</strong><span>복습 중 ${g.activeReviewCards}장${g.suspendedCount ? ` · 보류 ${g.suspendedCount}장` : ''} · 앞으로 7일 ${g.forecastTotal}개</span>`,
      `<div class="phone-card daily-reward-guide review-schedule-guide">${rows}</div>`);
  }

  // Cycle 266: undo the last rating (misclick recovery). The engine
  // restores the card/log/counts/reward; here the session queue rolls
  // back so the same card is presented again. submitted[] is cleared
  // because the engine already subtracted the reward — re-rating nets
  // exactly one reward, so rate→undo→rate cannot farm.
  // Cycle 277: offer review-ahead when nothing is due but cards
  // come due within the next 24h.
  function reviewAheadBtnHtml() {
    const count = Study.getReviewAheadCount ? Study.getReviewAheadCount() : 0;
    if (!count) return '';
    const aheadN = Math.min(count, (Study && Study.getReviewSessionGoal ? Study.getReviewSessionGoal() : 10) || 10);
    return `<button type="button" id="btn-review-ahead" class="tool-pill-btn" style="margin-top:8px">내일 예정 ${aheadN}개 미리 복습하기</button>`;
  }
  function bindReviewAhead() {
    const btn = phoneBody.querySelector('#btn-review-ahead');
    if (!btn) return;
    btn.addEventListener('click', () => {
      Sound.ui();
      startReviewSession(true);
      renderReviewTab();
    });
  }
  function reviewUndoBtnHtml() {
    const lr = reviewSession && reviewSession.lastRated;
    if (!lr || !lr.undoable) return '';
    return '<button type="button" id="btn-review-undo" class="mini-pill-btn" style="margin-top:8px;align-self:flex-start">↩ 방금 평가 되돌리기</button>';
  }
  function bindReviewUndo() {
    const btn = phoneBody.querySelector('#btn-review-undo');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const lr = reviewSession && reviewSession.lastRated;
      if (!lr) return;
      const res = Study.undoLastReview ? Study.undoLastReview() : null;
      reviewSession.lastRated = null;
      if (!res || !res.ok) {
        toast('이미 다음 기록이 쌓여 되돌릴 수 없어요.');
        renderReviewTab();
        return;
      }
      if (lr.requeued) {
        const idx = reviewSession.queue.lastIndexOf(lr.word);
        if (idx >= 0) reviewSession.queue.splice(idx, 1);
        if (reviewSession.requeues[lr.word] > 0) reviewSession.requeues[lr.word]--;
      } else if (lr.countedDone) {
        reviewSession.done = Math.max(0, reviewSession.done - 1);
      }
      delete reviewSession.submitted[lr.word];
      reviewSession.queue.unshift(lr.word);
      reviewSession.complete = false;
      // Cycle 423: undoing the final rating cancels the queued
      // completion celebration before the phone closes.
      window.dispatchEvent(new CustomEvent('kotoba:review-session-cancel'));
      reviewFlipped = false;
      reviewCardState = null;
      Sound.ui();
      toast('평가를 되돌렸어요. 다시 평가해 주세요.');
      renderReviewTab();
    });
  }

  // --- TAB 2: FSRS-4.5 REVIEW SESSION (cycle 15: bounded session) ---
  function renderReviewTab() {
    // Cycle 685: choices/rating buttons render under the finger
    // that just rated/flipped/answered; guard them like quizzes.
    const reviewRenderedAt = performance.now();
    if (activeSpeechRecognition) { try { activeSpeechRecognition.abort(); } catch (e) {} activeSpeechRecognition = null; }
    if (!reviewSession) startReviewSession();
    const allCount = Study.getAllDeckWords().length;
    const waiting = Study.getWaitingCount ? Study.getWaitingCount() : 0;

    if (reviewSession.complete) {
      const moreDue = Study.getDueReviewCount();
      phoneBody.innerHTML = `
        <div class="review-done">
          <div class="quest-row done review-done-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>오늘의 복습 세션 완료!</strong></span><span class="mini-tag gold">${reviewSession.done}/${reviewSession.goal}</span></div>
          <div class="review-done-chips"><span class="mini-tag">${moreDue > 0 ? `남은 복습 ${moreDue}개` : '예정 복습 완료'}</span>${waiting > 0 ? `<span class="mini-tag">새 단어 대기 ${waiting}개</span>` : ''}${reviewSession.bondResult ? `<span class="mini-tag gold">♥ 유대 +${reviewSession.bondResult.gained}pt · Lv.${reviewSession.bondResult.level}</span>` : ''}</div>
          <details class="deck-head-details review-detail-fold"><summary>자세히</summary><p>${moreDue > 0
            ? '아직 복습이 남아 있지만, 오늘 세션은 여기까지 해도 충분해요. 내일 또 만나요!'
            : '예정된 복습을 모두 마쳤어요. 시부야를 탐험하며 새 단어를 모아보세요!'}${waiting > 0 ? '대기 단어는 여유가 생기면 중요한 것부터 승격돼요.' : ''}</p></details>
          <button type="button" id="btn-review-done" class="btn-primary-sm" style="margin-top:10px">오늘은 여기까지</button>
          ${moreDue > 0 ? '<button type="button" id="btn-review-more" class="tool-pill-btn" style="margin-top:8px">한 세션 더 하기</button>' : reviewAheadBtnHtml()}
          ${reviewUndoBtnHtml()}
          ${weeklyGoalHtml()}
          ${weaknessHtml()}
        </div>
        ${deckManageHtml()}
        ${reviewScheduleGuideHtml()}
      `;
      bindWeeklyClaim(renderReviewTab);
      bindDeckManage();
      bindWeakness();
      bindReviewUndo();
      bindReviewAhead();
      phoneBody.querySelector('#btn-review-done').addEventListener('click', () => {
        Sound.ui();
        if (window.KotobaGame && window.KotobaGame.closePhone) window.KotobaGame.closePhone();
        else renderPhoneTab('home');
      });
      const moreBtn = phoneBody.querySelector('#btn-review-more');
      if (moreBtn) moreBtn.addEventListener('click', () => {
        Sound.ui();
        startReviewSession();
        renderReviewTab();
      });
      return;
    }

    if (!reviewSession.queue.length) {
      if (reviewSession.goal > 0) {
        reviewSession.complete = true;
        renderReviewTab();
        return;
      }
      const beginner = Study.getBeginnerTrack ? Study.getBeginnerTrack() : null;
      const seedLabel = beginner && !beginner.complete
        ? `+ 입문 기초 다음 ${Math.min(5, beginner.remaining)}개 복습 덱에 추가`
        : '+ 추천 단어 5개 복습 덱에 추가';
      phoneBody.innerHTML = `
        <div class="review-done">
          <div class="quest-row done review-done-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>오늘 예정된 FSRS 복습 완료!</strong></span><span class="mini-tag gold">완료</span></div>
          <div class="review-done-chips"><span class="mini-tag">복습 덱 ${allCount}개</span>${waiting > 0 ? `<span class="mini-tag">새 단어 대기 ${waiting}개</span>` : ''}</div>
          <details class="deck-head-details review-detail-fold"><summary>자세히</summary><p>시부야 간판을 해독하거나 경어/애니 레슨을 클리어하면 새 단어가 자동 등록돼요.${waiting > 0 ? '대기 단어는 여유가 생기면 중요한 것부터 승격돼요.' : ''}</p></details>
          <button type="button" id="btn-seed-more" class="btn-primary-sm" style="margin-top:10px">${seedLabel}</button>
          ${reviewAheadBtnHtml()}
          ${weeklyGoalHtml()}
          ${weaknessHtml()}
        </div>
        ${deckManageHtml()}
        ${reviewScheduleGuideHtml()}
      `;
      bindWeeklyClaim(renderReviewTab);
      bindDeckManage();
      bindWeakness();
      bindReviewAhead();
      phoneBody.querySelector('#btn-seed-more').addEventListener('click', () => {
        let added = 0;
        // Cycle 39: finish the beginner curriculum in order before
        // falling back to the first uncollected codex words.
        if (Study.addBeginnerWords) added = Study.addBeginnerWords(5).added;
        if (!added) {
          const byWord = Study.deckCardsByWord ? Study.deckCardsByWord() : null;
          for (const w of Study.db.vocab) {
            if (added >= 5) break;
            const owned = byWord && Study.cardForEntryWithDeckIndex
              ? Study.cardForEntryWithDeckIndex(w, byWord)
              : (Study.cardForEntry ? Study.cardForEntry(w) : Study.profile.fsrsDeck[w.word]);
            if (!owned) {
              Study.registerWord({
                word: w.word, reading: w.reading, meaning: w.meaning, senseKey: w.senseKey,
                exampleJa: w.exampleJa, exampleKo: w.exampleKo, source: w.categoryLabel,
                categoryLabel: w.categoryLabel, topicLabel: w.topicLabel, silent: true
              });
              added++;
            }
          }
        }
        Sound.reward();
        const dueNow = Study.getDueReviewCount();
        const waitingNow = Study.getWaitingCount ? Study.getWaitingCount() : 0;
        toast(`새 단어 ${added}개 등록! 오늘 복습 ${dueNow}개${waitingNow > 0 ? ` · 대기 ${waitingNow}개 (여유 생기면 승격)` : ''}`);
        startReviewSession();
        renderReviewTab();
      });
      return;
    }

    const card = Study.profile.fsrsDeck[reviewSession.queue[0]];
    if (!card) {
      reviewSession.queue.shift();
      renderReviewTab();
      return;
    }
    const previews = Study.getFSRSPreviewIntervals(card);
    const p = Study.profile;
    const pct = reviewSession.goal > 0
      ? Math.round((reviewSession.done / reviewSession.goal) * 100) : 0;
    const st = ensureReviewCardState(card);
    const modeLabel = (Study.REVIEW_MODE_LABELS || {})[st.mode] || st.mode;
    const revealed = reviewFlipped || st.answered;
    const elapsedMs = st.answeredAt ? st.answeredAt - st.startedAt : Date.now() - st.startedAt;
    const ratingCap = (st.answered || st.hintUsed) && Study.calibratedRating
      ? Study.calibratedRating({ rating: 4, mode: st.mode,
          correct: st.answered ? st.correct : undefined, elapsedMs, hintUsed: st.hintUsed })
      : 4;

    let promptHtml = '';
    if (!st.answered) {
      if (st.mode === 'listening') {
        promptHtml = `<div class="fsrs-prompt">소리를 듣고 뜻을 고르세요</div>
          <div class="review-choices">${st.choices.map((c) =>
            `<button type="button" class="review-choice" data-choice="${Study.escapeHtml(c)}">${Study.escapeHtml(c)}</button>`).join('')}</div>`;
      } else if (st.mode === 'cloze') {
        // Cycle 79: the example translation used to sit under the
        // blank before answering — it contains the answer meaning
        // verbatim in 77% of cloze-feasible cards, turning recall
        // into translation matching while FSRS graded it as cloze.
        // It is now a hint: opening it sets hintUsed, so the rating
        // cap applies. The revealed panel still shows it in full.
        promptHtml = `<div class="fsrs-cloze">${Study.escapeHtml(Study.clozeExample(card))}</div>
          ${card.exampleKo && st.clozeKoShown ? `<div class="fsrs-ex"><span>${Study.escapeHtml(card.exampleKo)}</span></div>` : ''}
          ${card.exampleKo && !st.clozeKoShown ? '<button type="button" id="btn-cloze-ko-hint" class="mini-pill-btn" style="margin-top:8px">예문 번역 힌트</button>' : ''}
          <div class="fsrs-prompt">빈칸에 들어갈 단어를 고르세요</div>
          <div class="review-choices">${st.choices.map((c) =>
            `<button type="button" class="review-choice" data-choice="${Study.escapeHtml(c)}">${Study.escapeHtml(c)}</button>`).join('')}</div>`;
      } else if (st.mode === 'reverse') {
        promptHtml = `<div class="fsrs-meaning big">${Study.escapeHtml(card.meaning)}</div>
          <div class="fsrs-prompt">이 뜻의 일본어 단어를 고르세요</div>
          <div class="review-choices">${st.choices.map((c) =>
            `<button type="button" class="review-choice" data-choice="${Study.escapeHtml(c)}">${Study.escapeHtml(c)}</button>`).join('')}</div>`;
      } else if (st.mode === 'typing') {
        promptHtml = `<div class="fsrs-meaning big">${Study.escapeHtml(card.meaning)}</div>
          <div class="fsrs-prompt">읽기를 가나 또는 로마자로 입력하세요${st.hintUsed && card.reading ? ` · 힌트: ${Study.escapeHtml(card.reading[0])}…` : ''}</div>
          <div class="review-type-row">
            <input id="review-type-input" class="jp-input" type="text" lang="ja" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" placeholder="예: tennyuutodoke 또는 てんにゅうとどけ" value="${Study.escapeHtml(st.typedDraft || '')}">
            <button type="button" id="btn-review-type-check" class="btn-primary-sm">확인</button>
          </div>
          <div id="review-type-preview" class="fsrs-prompt" aria-live="polite"></div>
          ${st.hintUsed ? '' : '<button type="button" id="btn-review-hint" class="mini-pill-btn" style="margin-top:8px">힌트 (첫 글자)</button>'}`;
      }
      if (st.mode !== 'recognition') {
        promptHtml += '<button type="button" id="btn-review-giveup" class="mini-pill-btn" style="margin-top:10px">모르겠어요</button>';
      }
    }

    // Cycle 80: wrong feedback named only the answer. The picked
    // distractor is the confusion to unlearn, so name it too — with
    // its gloss when the pick is a Japanese word (cloze/reverse).
    let pickedNote = '';
    if (st.answered && !st.correct && st.picked) {
      let gloss = '';
      if (st.mode === 'cloze' || st.mode === 'reverse') {
        const pool = [...(Study.db.vocab || []), ...(Study.db.idioms || [])];
        const hit = pool.find((w) => w.word === st.picked)
          || Study.getAllDeckWords().find((c) => c.word === st.picked);
        if (hit && hit.meaning) gloss = ` (${hit.meaning})`;
      }
      pickedNote = ` 고른 답은 「${Study.escapeHtml(st.picked)}${Study.escapeHtml(gloss)}」였어요.`;
    }
    const feedbackHtml = st.answered ? `
      <div class="review-feedback ${st.correct ? 'ok' : 'bad'}">${st.correct
        ? '정답이에요!'
        : `아쉬워요. 정답은 「${Study.escapeHtml(st.mode === 'typing' ? (card.reading || card.word) : st.answer)}」예요.${pickedNote}`}</div>` : '';

    const showWord = st.mode === 'recognition' || revealed;
    // Cycle 79: source labels carry the lesson/diary title in
    // parentheses ("학습 일기 (전철 통근)"), and the title contains
    // the card meaning verbatim for 12.7% of diary vocab and 8.9%
    // of keigo vocab — in listening mode it named the answer before
    // the sound played. Show only the source kind until revealed.
    const srcLabel = revealed
      ? (card.source || '시부야')
      : String(card.source || '시부야').replace(/\s*\([^)]*\)\s*$/, '') || '시부야';
    const speechSupported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    phoneBody.innerHTML = `
      <div class="review-meta-row">
        <span class="enc-badge">${reviewSession.ahead ? '내일 예정 미리 복습' : '오늘의 복습 세션'}</span>
        <span class="review-count">진행: <strong>${reviewSession.done} / ${reviewSession.goal}</strong> · 세션 남은 카드 ${reviewSession.queue.length}</span>
      </div>
      ${(reviewSession.focusMode && reviewSession.focusCount > 0) || reviewSession.weakCount > 0
        ? `<div class="review-focus-note">약점 집중${reviewSession.focusMode && reviewSession.focusCount > 0 ? ` · ${Study.escapeHtml(reviewSession.focusMode.label)} ${reviewSession.focusCount}개` : ''}${reviewSession.weakCount > 0 ? ` · 자주 틀린 단어 ${reviewSession.weakCount}개` : ''}</div>` : ''}
      <div class="lt-bar-track"><div class="lt-bar-fill" style="--p:${(pct / 100).toFixed(4)}"></div></div>
      ${reviewUndoBtnHtml()}

      <div class="fsrs-card">
        <div class="fsrs-src"><span>${Study.escapeHtml(srcLabel)}</span><span class="fsrs-mode-badge">${Study.escapeHtml((Study.CARD_TYPE_LABELS || {})[Study.cardTypeOf ? Study.cardTypeOf(card) : 'vocab'] || '단어')}${card.state === 'learning' ? ' · 학습 중' : card.state === 'relearning' ? ' · 재학습' : ''}</span><span class="fsrs-mode-badge">${Study.escapeHtml(modeLabel)}</span></div>
        ${showWord ? `<div class="fsrs-word">${Study.buildRubyHtml(card.word, revealed ? card.reading : '', p.pitchAccentOn)}</div>` : ''}
        ${!revealed && st.mode !== 'listening' && st.mode !== 'recognition' ? '' : `<button type="button" id="btn-fsrs-audio" class="mini-pill-btn">${ico('volume')} ${st.mode === 'listening' ? '다시 듣기' : '발음 듣기'}</button>`}
        ${revealed && card.exampleJa ? `<button type="button" id="btn-fsrs-example" class="mini-pill-btn">${ico('volume')} 예문 듣기</button>` : ''}
        ${st.gateReason ? `<div class="review-calib-note">${st.gateReason === 'sound-off' ? '소리가 꺼져 있어 듣기 대신 단어 보기로 바꿨어요. 벌점은 없어요.' : st.gateReason === 'sfx-zero' ? '효과음 볼륨이 0이라 듣기 대신 단어 보기로 바꿨어요. 벌점은 없어요.' : '일본어 음성을 재생할 수 없어 듣기 대신 단어 보기로 바꿨어요. 벌점은 없어요.'}</div>` : ''}
        ${promptHtml}
        ${feedbackHtml}
        ${revealed ? `
          <div class="fsrs-answer">
            <div class="fsrs-reading">${Study.escapeHtml(card.reading)}</div>
            <div class="fsrs-meaning">${Study.escapeHtml(card.meaning)}</div>
            ${card.exampleJa ? `<div class="fsrs-ex">${card.exampleReading && Study.buildRubyHtml ? Study.buildRubyHtml(card.exampleJa, card.exampleReading, p.pitchAccentOn) : Study.escapeHtml(card.exampleJa)}<br><span>${Study.escapeHtml(card.exampleKo || '')}</span></div>` : ''}
          </div>
          ${speechSupported ? `<div class="review-speak-row"><button type="button" id="btn-fsrs-speak" class="mini-pill-btn">${ico('mic')} 발음해보기</button><span id="fsrs-speak-result" class="review-calib-note" aria-live="polite">브라우저 음성 인식을 사용해요. 평가에는 반영되지 않아요.</span></div>` : ''}
          <div class="fsrs-rating-grid">
            ${[1, 2, 3, 4].map((r) => `<button type="button" class="fsrs-rate r${r}${st.answered && r === ratingCap ? ' suggested' : ''}" data-r="${r}" ${r > ratingCap ? 'disabled' : ''}>${['', '다시', '어려움', '알맞음', '쉬움'][r]}<span>${previews[r]}</span></button>`).join('')}
          </div>
          ${(st.answered || st.hintUsed) && ratingCap < 4 ? '<div class="review-calib-note">답안 결과에 맞춰 평가 상한이 조정됐어요.</div>' : ''}
        ` : (st.mode === 'recognition' ? `
          <button type="button" id="btn-fsrs-flip" class="btn-primary-sm" style="margin-top:14px">${ico('eye')} 뜻 & 예문 확인하기</button>
        ` : '')}
        <div class="review-calib-note">키보드: Space 뒤집기 · 1~4 선택/평가 · R 발음 · U 되돌리기</div>
      </div>
      ${deckManageHtml()}
        ${reviewScheduleGuideHtml()}
    `;
    bindDeckManage();
    bindReviewUndo();

    const audioBtn = phoneBody.querySelector('#btn-fsrs-audio');
    if (audioBtn) audioBtn.addEventListener('click', () => {
      // Cycle 37: pre-flip pronunciation in recognition is a hint —
      // record it so the rating cap applies instead of a free Easy.
      if (st.mode === 'recognition' && !revealed) st.hintUsed = true;
      // Pronunciation = the word only. card.audio/exampleJa are the
      // example sentence recording, kept for the 예문 듣기 button.
      Sound.speakJP(wordTtsText(card.word, card.reading), null, 0);
    });
    if (st.mode === 'listening' && !st.answered && !st.played) {
      st.played = true;
      Sound.speakJP(wordTtsText(card.word, card.reading), null, 0);
    }
    const fsrsExampleBtn = phoneBody.querySelector('#btn-fsrs-example');
    if (fsrsExampleBtn) fsrsExampleBtn.addEventListener('click', () => {
      Sound.playVoice(card.audio || null, card.exampleJa, null, 0,
        card.exampleReading || null);
    });
    const fsrsSpeakBtn = phoneBody.querySelector('#btn-fsrs-speak');
    if (fsrsSpeakBtn) fsrsSpeakBtn.addEventListener('click', () => {
      const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
      const resultEl = phoneBody.querySelector('#fsrs-speak-result');
      if (!Ctor || !resultEl) return;
      const rec = new Ctor();
      activeSpeechRecognition = rec;
      rec.lang = 'ja-JP';
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      fsrsSpeakBtn.disabled = true;
      resultEl.textContent = '듣는 중… 단어를 말해 보세요.';
      let settled = false;
      const finish = (text) => {
        if (settled) return; settled = true;
        if (activeSpeechRecognition === rec) activeSpeechRecognition = null;
        if (resultEl.isConnected) resultEl.textContent = text;
        if (fsrsSpeakBtn.isConnected) fsrsSpeakBtn.disabled = false;
      };
      rec.onresult = (event) => {
        const alts = [];
        const first = event.results && event.results[0];
        if (first) for (let i = 0; i < first.length; i++) alts.push(first[i].transcript);
        const decision = Study.speechPracticeDecision
          ? Study.speechPracticeDecision(card, alts) : { verdict: 'miss', heard: alts[0] || '' };
        if (decision.verdict === 'match') { Sound.parryOk(); finish(`잘 들렸어요! 「${decision.heard}」`); }
        else if (decision.verdict === 'close') finish(`거의 맞았어요. 들린 말: 「${decision.heard}」`);
        else finish(`다르게 들렸어요: 「${decision.heard}」 다시 해보세요.`);
      };
      rec.onerror = (event) => {
        const err = event && event.error;
        finish(err === 'not-allowed' || err === 'service-not-allowed'
          ? '마이크 권한이 필요해요.'
          : err === 'no-speech' ? '소리가 들리지 않았어요. 다시 해보세요.'
          : '음성 인식을 시작하지 못했어요.');
      };
      rec.onend = () => finish('소리가 들리지 않았어요. 다시 해보세요.');
      try { rec.start(); } catch (e) { finish('음성 인식을 시작하지 못했어요.'); }
    });

    const answerWith = (correct, picked) => {
      st.answered = true;
      st.correct = !!correct;
      st.picked = picked || '';
      st.answeredAt = Date.now();
      if (st.correct) Sound.parryOk(); else Sound.ui();
      renderReviewTab();
    };
    phoneBody.querySelectorAll('.review-choice').forEach((btn) => {
      const ghostGuard = bindQuizOptionGhostGuard(btn, reviewRenderedAt);
      btn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 685
        answerWith(btn.dataset.choice === st.answer, btn.dataset.choice);
      });
    });
    const typeCheck = phoneBody.querySelector('#btn-review-type-check');
    if (typeCheck) {
      const input = phoneBody.querySelector('#review-type-input');
      const submit = () => {
        const val = input ? input.value : '';
        if (!val.trim()) { toast('읽기를 입력해 주세요.'); return; }
        answerWith(Study.checkTypedAnswer(card, val), val);
      };
      typeCheck.addEventListener('click', submit);
      if (input) {
        input.addEventListener('keydown', (e) => { if (window.KotobaImeEnterDecision && window.KotobaImeEnterDecision(e) === 'submit') submit(); });
        // Cycle 53: live romaji->kana preview so the player sees
        // what will be graded before submitting.
        // Cycle 714: the hint button re-renders the whole tab, so
        // a half-typed reading used to vanish. Keep the draft on
        // the card state and restore value + preview on re-render.
        const preview = phoneBody.querySelector('#review-type-preview');
        const syncPreview = () => {
          if (!preview || !Study.romajiToKana) return;
          const converted = Study.romajiToKana(input.value.trim());
          preview.textContent = converted && converted !== input.value.trim()
            ? `→ ${converted}` : '';
        };
        input.addEventListener('input', () => {
          st.typedDraft = input.value; // cycle 714
          syncPreview();
        });
        syncPreview();
        input.focus();
        if (input.value) { try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) {} } // cycle 714
      }
    }
    const hintBtn = phoneBody.querySelector('#btn-review-hint');
    if (hintBtn) hintBtn.addEventListener('click', () => {
      st.hintUsed = true;
      Sound.ui();
      renderReviewTab();
    });
    const clozeKoHintBtn = phoneBody.querySelector('#btn-cloze-ko-hint');
    if (clozeKoHintBtn) clozeKoHintBtn.addEventListener('click', () => {
      st.hintUsed = true;
      st.clozeKoShown = true;
      Sound.ui();
      renderReviewTab();
    });
    const giveUpBtn = phoneBody.querySelector('#btn-review-giveup');
    if (giveUpBtn) giveUpBtn.addEventListener('click', () => {
      st.hintUsed = true;
      answerWith(false, '');
    });

    if (!revealed && st.mode === 'recognition') {
      phoneBody.querySelector('#btn-fsrs-flip').addEventListener('click', () => {
        reviewFlipped = true;
        Sound.ui();
        renderReviewTab();
      });
    } else if (revealed) {
      phoneBody.querySelectorAll('.fsrs-rate').forEach((btn) => {
        const ghostGuard = bindQuizOptionGhostGuard(btn, reviewRenderedAt);
        btn.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 685
          const rating = Number(btn.dataset.r);
          const word = Study.cardKeyOf ? Study.cardKeyOf(card) : card.word;
          const answerElapsed = st.answeredAt
            ? st.answeredAt - st.startedAt : Date.now() - st.startedAt;
          const effective = Study.calibratedRating
            ? Study.calibratedRating({ rating, mode: st.mode,
                correct: st.answered ? st.correct : undefined,
                elapsedMs: answerElapsed, hintUsed: st.hintUsed })
            : rating;
          // Cycle 35: learning/relearning steps submit on every
          // requeue so the step transition (and graduation) is
          // recorded; reward and weekly counting stay first-submit
          // only so requeues cannot farm them.
          const firstSubmit = !reviewSession.submitted[word];
          const prevLapses = card.lapses || 0;
          const res = Study.submitReview(word, rating, {
            mode: st.mode,
            correct: st.answered ? st.correct : undefined,
            elapsedMs: answerElapsed, hintUsed: st.hintUsed,
            reward: firstSubmit ? undefined : false,
            weekly: firstSubmit,
            reviewSession: true
          });
          reviewSession.submitted[word] = true;
          // A requeued card re-enters without its planned mode, so
          // chooseReviewMode can scaffold it instead of repeating the
          // exact question whose answer was just revealed.
          if (reviewSession.modesByWord) delete reviewSession.modesByWord[word];
          reviewSession.queue.shift();
          let requeued = false;
          let deferredStep = false;
          const inSteps = res && res.item
            && (res.item.state === 'learning' || res.item.state === 'relearning');
          // Cycle 41 + 70: a learning step only requeues inside the
          // session when at least 3 other cards separate the repeats,
          // and that early repeat is practice only — it cannot advance
          // or graduate the card before nextReviewAt. With a short
          // queue, defer without the rehearsal instead; today-plan and
          // the phone badge surface it again when due.
          if (inSteps && !(res && res.stepDeferred)
            && (reviewSession.requeues[word] || 0) < 3
            && reviewSession.queue.length >= 3) {
            reviewSession.requeues[word] = (reviewSession.requeues[word] || 0) + 1;
            reviewSession.queue.push(word);
            requeued = true;
          } else {
            if (inSteps) deferredStep = true;
            reviewSession.done++;
          }
          reviewSession.lastRated = (res && res.undoable)
            ? { word, requeued, countedDone: !requeued, undoable: true }
            : null;
          reviewFlipped = false;
          reviewCardState = null;
          if (!reviewSession.queue.length) {
            reviewSession.complete = true;
            Sound.levelUp();
            // Cycle 423: review-session completion celebration.
            // The phone modal covers the world, so game.js queues
            // VFX + applause and plays it at the player on close.
            window.dispatchEvent(new CustomEvent('kotoba:review-session-complete', {
              detail: {
                done: reviewSession.done,
                goal: reviewSession.goal,
                ahead: !!reviewSession.ahead,
                remainingDue: Study.getDueReviewCount ? Study.getDueReviewCount() : 0
              }
            }));
            // Cycle 16: finishing a review session grows the pet bond
            // (+5, once per session — the bondAwarded flag is the cap).
            if (!reviewSession.bondAwarded && Study.addPetBond) {
              reviewSession.bondAwarded = true;
              reviewSession.bondResult = Study.addPetBond(5, { kind: 'review' });
            }
          } else if (effective >= 3) {
            Sound.parryOk();
          } else {
            Sound.ui();
          }
          if (res && res.reward) {
            applyRewardFeedback(res.reward, requeued
              ? '학습 단계 — 이 세션 뒤에서 한 번 더 만나요.'
              : deferredStep
                ? `학습 단계 — ${Study.formatNextReview ? Study.formatNextReview(res.item) : '잠시 후'}에 다시 만나요. (+${res.reward.xp} XP)`
                : `복습 완료! 다음 복습: ${Study.formatNextReview ? Study.formatNextReview(res.item) : res.item.intervalDays + '일 후'} (+${res.reward.xp} XP)`);
          } else if (requeued) {
            toast('학습 단계 — 이 세션 뒤에서 한 번 더 만나요.');
          } else if (res && res.item && Study.formatNextReview) {
            toast(`다음 복습: ${Study.formatNextReview(res.item)}`);
          }
          if (res && res.item && Study.leechCrossed
              && Study.leechCrossed(prevLapses, res.item.lapses)) {
            toast(`「${res.item.word}」 자주 잊는 카드예요. 덱 관리에서 보류하거나 예문을 다시 볼 수 있어요.`);
          }
          renderReviewTab();
        });
      });
    }
  }

  // --- TAB 3: LEARN CODEX (852 Vocab, 100 Grammar, 100 Idioms, 300 Keigo, 32 Anime, 300 Diaries, Bookmarks) ---
  function renderLearnTab() {
    if (!Study.db.loaded) {
      phoneBody.innerHTML = `<div class="quest-empty-row">학습 데이터베이스 로딩 중...</div>`;
      return;
    }

    const subs = [
      { id: 'vocab', label: `단어(${Study.db.vocab.length})` },
      { id: 'grammar', label: `문법(${Study.db.grammar.length})` },
      { id: 'idioms', label: `관용구(${Study.db.idioms.length})` },
      { id: 'keigo', label: `경어(${Study.db.keigo.length})` },
      { id: 'anime', label: `애니(${Study.db.animeQuotes.length})` },
      { id: 'diaries', label: `일기(${Study.db.diaries.length})` },
      { id: 'bookmarks', label: `${ico('bookmark')} (${Study.profile.bookmarks.length})` }
    ];

    const subBar = `<div class="sub-pill-bar">${subs.map((s) => `<button type="button" class="sub-pill ${activeLearnSub === s.id ? 'active' : ''}" data-sub="${s.id}">${s.label}</button>`).join('')}</div>`;
    // Cycle 113: the bookmarks tab was the only learn surface with
    // no search at all, and no sub-tab could show bookmarked items
    // only — with six bookmark types (cycle 112) a saved item was
    // findable only by scrolling. Search now covers bookmarks too;
    // every content sub-tab gets a 북마크만 chip with its count, and
    // the bookmarks tab gets type chips.
    const searchBar = `
      <search>
        <form class="learn-search-form" id="learn-search-form">
          <label for="learn-search-input" class="visually-hidden">학습 항목 검색</label>
          <input id="learn-search-input" name="q" type="search" class="jp-input sm" placeholder="${activeLearnSub === 'bookmarks' ? '북마크 검색...' : '일본어/한국어 검색...'}" value="${Study.escapeHtml(learnQuery)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
        </form>
      </search>
    `;
    const BM_TYPE_BY_SUB = { vocab: 'vocab', grammar: 'grammar', idioms: 'idiom', keigo: 'keigo', anime: 'quote', diaries: 'diary' };
    const bmType = BM_TYPE_BY_SUB[activeLearnSub] || null;
    const bmIds = new Set(bmType
      ? Study.profile.bookmarks.filter((b) => b.type === bmType).map((b) => b.id)
      : []);
    const bmOnly = !!(bmType && learnBookmarkOnly);
    // Cycle 115: completed items sink to the bottom under the
    // incomplete-first sort (cycle 109), so revisiting a completed
    // lesson/quiz meant scrolling past every incomplete one or
    // searching its exact title. 완료만 shows only completed items
    // on the five sub-tabs that track completion.
    const DONE_KEY_BY_SUB = { grammar: 'grammar', idioms: 'idioms', keigo: 'keigo', anime: 'quotes', diaries: 'diaries' };
    const doneKey = DONE_KEY_BY_SUB[activeLearnSub] || null;
    const doneIds = new Set(doneKey ? (Study.profile.completed[doneKey] || []) : []);
    const doneOnly = !!(doneKey && learnDoneOnly);
    let filterBar = '';
    if (bmType) {
      filterBar = `<div class="cat-chip-bar"><button type="button" id="btn-bm-only" class="cat-chip ${bmOnly ? 'active' : ''}" data-btype="${bmType}" aria-pressed="${bmOnly}">${ico('bookmark')} 북마크만 (<span id="bm-only-count">${bmIds.size}</span>)</button>${doneKey ? `<button type="button" id="btn-done-only" class="cat-chip ${doneOnly ? 'active' : ''}" aria-pressed="${doneOnly}">${ico('check')} 완료만 (${doneIds.size})</button>` : ''}</div>`;
    } else if (activeLearnSub === 'bookmarks' && Study.profile.bookmarks.length) {
      const typeCounts = {};
      for (const b of Study.profile.bookmarks) typeCounts[b.type] = (typeCounts[b.type] || 0) + 1;
      const chip = (id, label, n) => `<button type="button" class="cat-chip bm-type-chip ${bookmarkTypeFilter === id ? 'active' : ''}" data-btype="${id}" aria-pressed="${bookmarkTypeFilter === id}">${label} (${n})</button>`;
      filterBar = `<div class="cat-chip-bar">${chip('all', '전체', Study.profile.bookmarks.length)}${Object.keys(BOOKMARK_TYPE_LABELS).filter((t) => typeCounts[t]).map((t) => chip(t, BOOKMARK_TYPE_LABELS[t], typeCounts[t])).join('')}</div>`;
    }

    const p = Study.profile;
    const qLower = learnQuery.trim().toLowerCase();
    // Cycle 91: branches only describe the list (head html + items +
    // per-item html). The full render slices [0, learnLimit); the
    // 더 보기 button appends the next slice to the existing DOM
    // instead of rebuilding every card and rebinding every listener
    // (click cost grew with the list: ~89ms headless at 145 cards).
    let listHeadHtml = '';
    let learnItems = [];
    let learnItemHtml = () => '';
    // Cycle 92: one headword index for every owned/codex lookup in
    // this render (852 vocab counts + per-card owned checks used to
    // scan the whole deck per uncollected entry).
    const deckIndex = Study.deckCardsByWord ? Study.deckCardsByWord() : null;
    const cardForLearnEntry = (entry) => (deckIndex && Study.cardForEntryWithDeckIndex
      ? Study.cardForEntryWithDeckIndex(entry, deckIndex)
      : (Study.cardForEntry ? Study.cardForEntry(entry) : null));
    // Cycle 159: keigo (Lv.1-10 x 30) and diaries (초급/중급/고급)
    // sorted incomplete-first, so one level cohort — including its
    // completed lessons, which sink below every incomplete lesson —
    // could only be found by scrolling the 300-row stream. Level
    // chips show done/total per cohort and combine with search,
    // 북마크만 and 완료만.
    const levelChipBar = (items, levelOf, doneSet, labelOf) => {
      const cohorts = new Map();
      for (const item of items) {
        const key = String(levelOf(item));
        const c = cohorts.get(key) || { total: 0, done: 0 };
        c.total++;
        if (doneSet.has(item.id)) c.done++;
        cohorts.set(key, c);
      }
      const chip = (key, label, done, total) => `<button type="button" class="cat-chip learn-level-chip ${learnLevelFilter === key ? 'active' : ''}" data-level="${Study.escapeHtml(key)}" aria-pressed="${learnLevelFilter === key}">${Study.escapeHtml(label)} ${done}/${total}</button>`;
      const allDone = [...cohorts.values()].reduce((s, c) => s + c.done, 0);
      // Cycle 163: JLPT cohorts sort easiest-first (N5 -> N1).
      const order = { '초급': 1, '중급': 2, '고급': 3, N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
      const entries = [...cohorts.entries()].sort((a, b) =>
        ((Number(a[0]) || order[a[0]] || 99) - (Number(b[0]) || order[b[0]] || 99)));
      return `<div class="cat-chip-bar learn-level-bar" aria-label="레벨 필터">${chip('all', '전체 레벨', allDone, items.length)}${entries.map(([key, c]) => chip(key, labelOf(key), c.done, c.total)).join('')}</div>`;
    };
    // Cycle 160: grammar/idiom/anime JSON has carried a categories
    // table since the data was authored (grammar 7, idioms 4, anime
    // archetypes 8) and the engine loads it into db.*Categories, but
    // no surface ever rendered it — only vocab got category chips.
    // The 100-card grammar/idiom streams (each card carries every
    // comparison point / origin strip) and the 32 anime quotes could
    // only be narrowed by exact search. Chips show done/total per
    // category in data order and combine with search, 북마크만 and
    // 완료만, like the cycle 159 level chips.
    const codexCatChipBar = (categories, items, catOf, doneSet) => {
      if (!categories || !categories.length) return '';
      const counts = new Map();
      for (const item of items) {
        const key = String(catOf(item));
        const c = counts.get(key) || { total: 0, done: 0 };
        c.total++;
        if (doneSet.has(item.id)) c.done++;
        counts.set(key, c);
      }
      const allDone = [...counts.values()].reduce((s, c) => s + c.done, 0);
      const chip = (key, label, done, total) => `<button type="button" class="cat-chip learn-cat-chip ${learnCodexCatFilter === key ? 'active' : ''}" data-codex-cat="${Study.escapeHtml(key)}" aria-pressed="${learnCodexCatFilter === key}">${Study.escapeHtml(label)} ${done}/${total}</button>`;
      return `<div class="cat-chip-bar learn-cat-bar" aria-label="카테고리 필터">${categories.map((cat) => {
        if (cat.id === 'all') return chip('all', '전체 카테고리', allDone, items.length);
        const c = counts.get(cat.id) || { total: 0, done: 0 };
        return chip(cat.id, cat.label, c.done, c.total);
      }).join('')}</div>`;
    };

    // Cycle 512 (UI overhaul stage 22): grammar/idiom/keigo/anime/
    // diary codex heads were always-expanded text cards above the
    // rows. One-line pill row like the vocab head; progress bar and
    // explanation in the fold.
    const codexHeadRow = (label, done, total, detail) => {
      const pctDone = Math.round(done / Math.max(1, total) * 100);
      return `<details class="vocab-head-wrap codex-head-wrap">
          <summary class="quest-row vocab-head-row codex-head-row${done >= total && total > 0 ? ' done' : ' available'}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${label} ${done} / ${total}</strong></span><span class="mini-tag gold">${pctDone}%</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
          <div class="forge-row-detail vocab-head-detail">
            <div class="codex-bar"><span style="width:${pctDone}%"></span></div>
            <div class="card-ex">${detail}</div>
          </div>
        </details>`;
    };

    if (activeLearnSub === 'vocab') {
      // Cycle 9 three-stage codex: unseen (silhouette) -> seen (word +
      // reading only, meaning/example/TTS locked) -> collected (full card).
      // Only the explicit study toggle reveals everything; search no longer
      // does, and meaning search cannot confirm an uncollected word
      // (Study.matchesCodexSearch).
      const deck = p.fsrsDeck || {};
      // A bookmarked word's meaning already shows in the bookmarks
      // tab, so 북마크만 renders its full card (with the toggle to
      // unsave) instead of a silhouette with no bookmark button.
      const reveal = codexRevealAll || bmOnly;
      const catCounts = {};
      const stateById = new Map();
      let ownedTotal = 0;
      let seenTotal = 0; // seen-or-collected, for the discovery bar
      for (const w of Study.db.vocab) {
        const st = deckIndex && Study.codexStateWithDeckIndex
          ? Study.codexStateWithDeckIndex(w, deckIndex)
          : (Study.codexState ? Study.codexState(w)
            : (deck[w.word] ? 'collected'
              : (Study.isSeenWord && Study.isSeenWord(w) ? 'seen' : 'unseen')));
        stateById.set(w.id, st);
        const c = catCounts[w.category] || (catCounts[w.category] = { owned: 0, total: 0 });
        c.total++;
        if (st === 'collected') { c.owned++; ownedTotal++; }
        if (st !== 'unseen') seenTotal++;
      }
      const catBar = `<div class="cat-chip-bar">${Study.db.vocabCategories.map((c) => {
        const n = c.id === 'all' ? { owned: ownedTotal, total: Study.db.vocab.length } : (catCounts[c.id] || { owned: 0, total: 0 });
        return `<button type="button" class="cat-chip ${learnFilterCat === c.id ? 'active' : ''}" data-cat="${c.id}">${Study.escapeHtml(c.label)} ${n.owned}/${n.total}</button>`;
      }).join('')}</div>`;
      // Cycle 161: every vocab word also carries a topic (105 topics,
      // ~8 words each, e.g. travel splits into 공항 & 탑승수속/기차 &
      // 지하철/...) but no surface rendered topicLabel as a filter, so
      // a category stream (travel 81 cards) could only be narrowed by
      // exact search or state. Topic chips appear once a category is
      // chosen, in data order with collected/total per topic, and
      // combine with state/bookmark/search like the other chip bars.
      let topicBar = '';
      if (learnFilterCat !== 'all') {
        const topics = new Map();
        for (const w of Study.db.vocab) {
          if (w.category !== learnFilterCat || !w.topicId) continue;
          const t = topics.get(w.topicId) || { label: w.topicLabel || w.topicId, owned: 0, total: 0 };
          t.total++;
          if (stateById.get(w.id) === 'collected') t.owned++;
          topics.set(w.topicId, t);
        }
        if (topics.size > 1) {
          const catN = catCounts[learnFilterCat] || { owned: 0, total: 0 };
          const tChip = (id, label, owned, total) => `<button type="button" class="cat-chip learn-topic-chip ${learnTopicFilter === id ? 'active' : ''}" data-topic="${Study.escapeHtml(id)}" aria-pressed="${learnTopicFilter === id}">${Study.escapeHtml(label)} ${owned}/${total}</button>`;
          topicBar = `<div class="cat-chip-bar learn-topic-bar" aria-label="주제 필터">${tChip('all', '전체 주제', catN.owned, catN.total)}${[...topics.entries()].map(([id, t]) => tChip(id, t.label, t.owned, t.total)).join('')}</div>`;
        }
      }
      // Cycle 117: collected words were indistinguishable from the
      // 852-card stream, and seen-only words (the actionable next
      // collection queue) had no surface at all. State chips use the
      // exact three-stage counts already computed for the codex head
      // and combine with category, bookmark and search filters.
      const stateCounts = {
        all: Study.db.vocab.length,
        collected: ownedTotal,
        seen: seenTotal - ownedTotal,
        unseen: Study.db.vocab.length - seenTotal,
      };
      const stateChip = (id, label) => `<button type="button" class="cat-chip codex-state-chip ${codexStateFilter === id ? 'active' : ''}" data-codex-state="${id}" aria-pressed="${codexStateFilter === id}">${label} (${stateCounts[id]})</button>`;
      const stateBar = `<div class="cat-chip-bar codex-state-bar" aria-label="단어 도감 상태 필터">${stateChip('all', '전체 상태')}${stateChip('collected', '수집만')}${stateChip('seen', '발견만')}${stateChip('unseen', '미발견만')}</div>`;
      const filtered = Study.db.vocab.filter((w) => {
        if (bmOnly && !bmIds.has(w.id)) return false;
        if (codexStateFilter !== 'all' && stateById.get(w.id) !== codexStateFilter) return false;
        if (learnFilterCat !== 'all' && w.category !== learnFilterCat) return false;
        if (learnTopicFilter !== 'all' && w.topicId !== learnTopicFilter) return false;
        return Study.matchesCodexSearch ? Study.matchesCodexSearch(w, qLower, reveal) : true;
      });
      const pct = (n) => Math.round(n / Math.max(1, Study.db.vocab.length) * 100);
      // Cycle 511 (UI overhaul stage 21): codex head, beginner
      // track and collection guide were always-expanded text
      // cards above the word rows. One-line pill rows now;
      // bars, explanations and actions in the fold.
      const codexHead = `<details class="vocab-head-wrap">
          <summary class="quest-row vocab-head-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>단어 도감 수집 ${ownedTotal} / ${Study.db.vocab.length} · 발견 ${seenTotal}</strong></span><span class="mini-tag gold">${pct(ownedTotal)}%</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
          <div class="forge-row-detail vocab-head-detail">
            <div class="codex-bar"><span class="codex-bar-seen" style="width:${pct(seenTotal)}%"></span><span style="width:${pct(ownedTotal)}%"></span></div>
            <div class="card-ex">${codexRevealAll ? '학습 모드: 전체 단어가 보입니다.' : '게임에서 만난 단어는 발견 단계로 열리고, +복습으로 수집하면 뜻·예문이 열립니다.'}</div>
            <div class="rpg-btn-row"><button type="button" class="mini-pill-btn" id="btn-codex-reveal">${codexRevealAll ? '도감 보기' : '전체 보기(학습)'}</button></div>
          </div>
        </details>`;
      const beginner = Study.getBeginnerTrack ? Study.getBeginnerTrack() : null;
      const beginnerCard = beginner && beginner.total > 0 ? `
        <details class="vocab-head-wrap beginner-track-wrap">
          <summary class="quest-row vocab-head-row beginner-track-row${beginner.complete ? ' done' : ' available'}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>입문 기초 ${beginner.collected}/${beginner.total}개 · ${beginner.stage}/${beginner.stageTotal}단계</strong><span>${beginner.complete ? '완성' : Study.escapeHtml(beginner.nextTopicLabel)}</span></span><span class="mini-tag gold">${beginner.percent}%</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
          <div class="forge-row-detail vocab-head-detail">
            <div class="codex-bar"><span style="width:${beginner.percent}%"></span></div>
            <div class="card-ex">${beginner.complete
              ? '인사·질문·장소·핵심 동사·필수품을 모두 수집했어요. 이제 여행·음식 카테고리로 넓혀 보세요.'
              : `다음은 <strong>${Study.escapeHtml(beginner.nextTopicLabel)}</strong> · ${beginner.nextWords.map((w) => sentenceRubyHtml(w.word, w.reading)).join(' · ')}`}</div>
            ${beginner.complete ? '' : `<button type="button" id="btn-beginner-add" class="btn-primary-sm" style="margin-top:8px">다음 기초 단어 ${Math.min(5, beginner.remaining)}개 복습 덱에 추가</button>`}
          </div>
        </details>` : '';
      // Cycle 158: state counts alone did not say which seen words to
      // convert next, which category is closest to complete, or where
      // discoveries come from. The guide queues seen words oldest-first
      // and offers one silent batch registration (promotion limits in
      // the engine still govern how many become due today).
      const collectionGuide = Study.getWordCollectionGuide ? Study.getWordCollectionGuide() : null;
      const collectionGuideHtml = collectionGuide && collectionGuide.total ? `
        <details class="vocab-head-wrap collection-guide-wrap">
          <summary class="quest-row vocab-head-row collection-guide-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>단어 수집 안내</strong><span>수집 ${collectionGuide.collected}개 · 발견만 ${collectionGuide.seenOnly}개 · 미발견 ${collectionGuide.unseen}개</span></span><span class="mini-tag gold">${collectionGuide.collected}/${collectionGuide.total}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
          <div class="forge-row-detail vocab-head-detail">
            <div class="card-ex">${collectionGuide.nearestCategory ? `완성에 가장 가까운 카테고리는 <strong>${Study.escapeHtml(collectionGuide.nearestCategory.label)}</strong> ${collectionGuide.nearestCategory.collected}/${collectionGuide.nearestCategory.total}개로 ${collectionGuide.nearestCategory.remaining}개 남았어요.` : '모든 카테고리를 완성했어요.'}</div>
            ${collectionGuide.nextSeen.length ? `<div class="card-ex">다음 수집 대기: ${collectionGuide.nextSeen.map((w) => sentenceRubyHtml(w.word, w.reading)).join(' · ')}</div>
            <button type="button" id="btn-seen-words-add" class="btn-primary-sm" style="margin-top:8px">발견한 단어 다음 ${collectionGuide.nextSeen.length}개 복습 덱에 추가</button>` : ''}
            <details class="deck-head-details"><summary>단어 발견 경로 ${collectionGuide.rows.length}가지</summary>
            ${collectionGuide.rows.map((r) => `<div class="word-collection-guide-row" style="margin-top:10px"><strong>${Study.escapeHtml(r.head)}</strong><div class="card-ex">${Study.escapeHtml(r.detail)}</div></div>`).join('')}</details>
          </div>
        </details>` : '';
      const hasOtherFilter = !!qLower || learnFilterCat !== 'all' || learnTopicFilter !== 'all' || bmOnly;
      const stateEmpty = !filtered.length ? `<div class="quest-empty-row codex-state-empty">${hasOtherFilter
        ? '조건에 맞는 단어가 없어요. 검색어나 필터를 바꿔 보세요.'
        : codexStateFilter === 'collected'
        ? '아직 수집한 단어가 없어요. 발견한 단어의 +복습을 누르면 여기에 모여요.'
        : codexStateFilter === 'seen'
          ? '발견만 한 단어가 없어요. 게임에서 새 단어를 만나면 여기에 모여요.'
          : codexStateFilter === 'unseen'
            ? '아직 만나지 못한 단어가 없어요. 도감을 전부 발견했어요.'
            : '조건에 맞는 단어가 없어요. 검색어나 필터를 바꿔 보세요.'}</div>` : '';
      listHeadHtml = codexHead + beginnerCard + collectionGuideHtml + stateBar + catBar + topicBar + stateEmpty;
      learnItems = filtered;
      // Cycle 501 (UI overhaul stage 11): one-line tap rows like the
      // deck/dex lists; example and actions in the fold. Seen and
      // silhouette stages keep their locks (no meaning leak).
      learnItemHtml = (w) => {
        const codexSt = stateById.get(w.id);
        const owned = codexSt === 'collected';
        const seen = codexSt === 'seen';
        const row = (cls, title, sub, tag, detail) => `
          <details class="vocab-row-wrap ${cls}">
            <summary class="quest-row vocab-row${owned ? ' done' : seen ? ' available' : ''}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${title}</strong><span>${sub}</span></span><span class="mini-tag${owned ? ' gold' : ''}">${tag}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
            <div class="forge-row-detail">${detail}</div>
          </details>`;
        if (seen && !reveal) {
          return row('codex-seen', Study.buildRubyHtml(w.word, w.reading, p.pitchAccentOn),
            Study.escapeHtml(w.categoryLabel), '발견',
            `<div class="card-ex codex-hint">뜻과 예문은 수집하면 열려요. +복습으로 복습 덱에 넣으세요.</div>
             <div class="rpg-btn-row"><button type="button" class="mini-pill-btn btn-srs-quick" data-wid="${w.id}">+복습</button></div>`);
        }
        if (!owned && !reveal) {
          const hint = (w.reading || '').slice(0, 1);
          return row('codex-silhouette', '？？？',
            `「${Study.escapeHtml(hint)}…」로 시작 · ${Study.escapeHtml(w.categoryLabel)}`, '미발견',
            `<div class="card-ex codex-hint">아직 만나지 못한 단어예요.</div>
             <div class="rpg-btn-row"><button type="button" class="mini-pill-btn btn-srs-quick" data-wid="${w.id}">+복습</button></div>`);
        }
        return row('codex-collected', Study.buildRubyHtml(w.word, w.reading, p.pitchAccentOn),
          `${Study.escapeHtml(w.meaning)} · ${Study.escapeHtml(w.categoryLabel)}${w.topicLabel ? ` · ${Study.escapeHtml(w.topicLabel)}` : ''}`,
          owned ? '수집' : seen ? '발견' : '미수집',
          `<div class="card-ex">${Study.escapeHtml(w.exampleJa)}<br>${Study.escapeHtml(w.exampleKo)}</div>
           <div class="rpg-btn-row">
             <button type="button" class="mini-pill-btn btn-say" data-text="${Study.escapeHtml(wordTtsText(w.word, w.reading))}" aria-label="발음 듣기">${ico('volume')}</button>
             <button type="button" class="mini-pill-btn btn-srs-quick" data-wid="${w.id}">+복습</button>
             ${bookmarkBtnHtml({ type: 'vocab', id: w.id, title: w.word,
               reading: w.reading || '', sub: w.meaning, exampleJa: w.exampleJa || '' })}
           </div>`);
      };
    } else if (activeLearnSub === 'grammar') {
      // Cycle 81: the card rendered only summary/coreDifference and
      // the FIRST comparison example. The 212 comparison points
      // (pattern/meaning/connection/nuance/example), the tip, and a
      // +review path existed in data/engine but were unreachable
      // from the codex. Render every point; register with the same
      // identity the sign quiz uses so the two paths dedupe.
      // Cycle 163: every grammar item carries a JLPT level
      // (N5 1 / N4 18 / N3 30 / N2 44 / N1 7) shown only as a card
      // tag, while keigo/diary got level chips in cycle 159 and the
      // profile already stores a target JLPT level that narrows the
      // sign quiz. Level chips reuse learnLevelFilter and combine
      // with category/search/북마크만/완료만; the target level chip
      // is marked 목표.
      const filtered = Study.db.grammar.filter((g) => (!bmOnly || bmIds.has(g.id)) && (!doneOnly || doneIds.has(g.id)) && (learnLevelFilter === 'all' || g.level === learnLevelFilter) && (learnCodexCatFilter === 'all' || g.category === learnCodexCatFilter) && (!qLower
        || (g.level || '').toLowerCase().includes(qLower)
        || g.title.toLowerCase().includes(qLower)
        || g.summary.toLowerCase().includes(qLower)
        || (g.categoryLabel || '').includes(qLower)
        || (g.tip || '').toLowerCase().includes(qLower)
        || (g.comparisonPoints || []).some((c) => (c.pattern || '').includes(qLower)
          || (c.meaning || '').toLowerCase().includes(qLower))));
      learnItems = filtered;
      listHeadHtml = codexHeadRow('문법 퀴즈 완료', (p.completed.grammar || []).length, Study.db.grammar.length, `카드 아래 퀴즈를 맞히면 완료로 기록돼요. 첫 완료 보상 하루 ${Study.CODEX_QUIZ_FULL_REWARD_PER_DAY || 5}회까지 전액. 카테고리·JLPT 레벨 칩으로 한 분류만 모아 볼 수 있어요.`)
        + codexCatChipBar(Study.db.grammarCategories, Study.db.grammar, (g) => g.category, doneIds)
        + levelChipBar(Study.db.grammar, (g) => g.level, doneIds, (key) => (key === p.jlptLevel ? `${key} 목표` : key));
      learnItemHtml = (g) => {
        const done = (p.completed.grammar || []).includes(g.id);
        const owned = !!cardForLearnEntry({
          word: g.title, reading: g.level, meaning: g.summary, cardType: 'grammar'
        });
        const compareHtml = (g.comparisonPoints || []).map((c) => `
          <div class="grammar-compare-row">
            <div class="grammar-compare-head"><strong>${Study.escapeHtml(c.pattern)}</strong><span>${Study.escapeHtml(c.meaning)}</span></div>
            ${c.connection ? `<div class="grammar-compare-meta">접속: ${Study.escapeHtml(c.connection)}</div>` : ''}
            ${c.keyNuance ? `<div class="grammar-compare-meta">${Study.escapeHtml(c.keyNuance)}</div>` : ''}
            ${c.exampleJa ? `<div class="card-ex card-ex-strong">${Study.parseMonoRubyHtml(c.exampleJa, p.pitchAccentOn)}</div>` : ''}
            ${c.exampleKo ? `<div class="card-ex">${Study.escapeHtml(c.exampleKo)}</div>` : ''}
          </div>`).join('');
        // Cycle 502 (UI overhaul stage 12): compact tap row;
        // comparison points, tip, actions and quiz in the fold.
        return `
        <details class="vocab-row-wrap codex-row-wrap">
          <summary class="quest-row vocab-row codex-row${done ? ' done' : ' available'}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${Study.escapeHtml(g.title)} ${done ? `<span class="codex-done-mark">${ico('check', 'ico-ok')}</span>` : ''}</strong><span>${Study.escapeHtml(g.summary)} · ${Study.escapeHtml(g.categoryLabel || '')}</span></span><span class="mini-tag${done ? ' gold' : ''}">${g.level}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
          <div class="forge-row-detail">
            <div class="card-ex">${Study.escapeHtml(g.coreDifference)}</div>
            ${compareHtml}
            ${g.tip ? `<div class="grammar-tip">${Study.escapeHtml(String(g.tip).replace(/^💡\s*/, ''))}</div>` : ''}
            <div class="rpg-btn-row">
              <button type="button" class="mini-pill-btn btn-grammar-srs" data-gid="${g.id}" ${owned ? 'disabled' : ''}>${owned ? '복습 중' : '+복습'}</button>
              <button type="button" class="mini-pill-btn btn-codex-quiz" data-kind="grammar" data-qid="${g.id}">${done ? '퀴즈 다시' : '퀴즈'}</button>
              ${bookmarkBtnHtml({ type: 'grammar', id: g.id, title: g.title,
                reading: g.level, sub: g.summary,
                exampleJa: (g.comparisonPoints || [])[0]
                  ? String(g.comparisonPoints[0].exampleJa || '').replace(/\[([^|]+)\|[^\]]+\]/g, '$1') : '' })}
            </div>
            <div class="codex-quiz-slot" data-kind="grammar" data-qid="${g.id}"></div>
          </div>
        </details>`;
      };
    } else if (activeLearnSub === 'idioms') {
      // Cycle 81/102: originOrTip (100/100) renders on every card,
      // with a +review path using the sign-quiz identity.
      const filtered = Study.db.idioms.filter((i) => (!bmOnly || bmIds.has(i.id)) && (!doneOnly || doneIds.has(i.id)) && (learnCodexCatFilter === 'all' || i.category === learnCodexCatFilter) && (!qLower
        || i.idiom.includes(qLower)
        || i.actualMeaning.toLowerCase().includes(qLower)
        || (i.literalMeaning || '').toLowerCase().includes(qLower)
        || (i.originOrTip || '').toLowerCase().includes(qLower)
        || (i.categoryLabel || '').includes(qLower)));
      learnItems = filtered;
      listHeadHtml = codexHeadRow('관용구 퀴즈 완료', (p.completed.idioms || []).length, Study.db.idioms.length, `카드 아래 퀴즈를 맞히면 완료로 기록돼요. 첫 완료 보상 하루 ${Study.CODEX_QUIZ_FULL_REWARD_PER_DAY || 5}회까지 전액. 카테고리 칩으로 한 분류만 모아 볼 수 있어요.`)
        + codexCatChipBar(Study.db.idiomCategories, Study.db.idioms, (i) => i.category, doneIds);
      learnItemHtml = (i) => {
        const done = (p.completed.idioms || []).includes(i.id);
        const owned = !!cardForLearnEntry({
          word: i.idiom, reading: i.reading, meaning: i.actualMeaning, cardType: 'idiom'
        });
        return `
        <details class="vocab-row-wrap codex-row-wrap">
          <summary class="quest-row vocab-row codex-row${done ? ' done' : ' available'}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${Study.buildRubyHtml(i.idiom, i.reading, p.pitchAccentOn)} ${done ? `<span class="codex-done-mark">${ico('check', 'ico-ok')}</span>` : ''}</strong><span>${Study.escapeHtml(i.actualMeaning)} · ${Study.escapeHtml(i.categoryLabel || '')}</span></span><span class="mini-tag${done ? ' gold' : ''}">${done ? '완료' : '관용구'}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
          <div class="forge-row-detail">
            <div class="card-kr">${Study.escapeHtml(i.actualMeaning)} <small class="card-muted-note">(직역: ${Study.escapeHtml(i.literalMeaning)})</small></div>
            ${i.originOrTip ? `<div class="idiom-origin">${Study.escapeHtml(i.originOrTip)}</div>` : ''}
            <div class="card-ex">${Study.escapeHtml(i.exampleJa)} — ${Study.escapeHtml(i.exampleKo)}</div>
            <div class="rpg-btn-row">
              <button type="button" class="mini-pill-btn btn-say" data-text="${Study.escapeHtml(wordTtsText(i.idiom, i.reading))}" aria-label="발음 듣기">${ico('volume')}</button>
              <button type="button" class="mini-pill-btn btn-idiom-srs" data-iid="${i.id}" ${owned ? 'disabled' : ''}>${owned ? '복습 중' : '+복습'}</button>
              <button type="button" class="mini-pill-btn btn-codex-quiz" data-kind="idioms" data-qid="${i.id}">${done ? '퀴즈 다시' : '퀴즈'}</button>
              ${bookmarkBtnHtml({ type: 'idiom', id: i.id, title: i.idiom,
                reading: i.reading || '', sub: i.actualMeaning, exampleJa: i.exampleJa || '' })}
            </div>
            <div class="codex-quiz-slot" data-kind="idioms" data-qid="${i.id}"></div>
          </div>
        </details>`;
      };
    } else if (activeLearnSub === 'keigo') {
      // Cycle 162: keigo lessons also carry a category (business 115 /
      // hospitality 101 / social 84) and diaries ten topic categories
      // of 30, but cycle 159 only added level chips, so one scene
      // family could only be found by scrolling or exact search and
      // per-category progress was invisible. Category chips reuse
      // learnCodexCatFilter (reset on sub-tab switch) and combine
      // with level/search/북마크만/완료만.
      const KEIGO_CATEGORIES = [
        { id: 'all', label: '전체 카테고리' },
        { id: 'business', label: '비즈니스' },
        { id: 'hospitality', label: '접객' },
        { id: 'social', label: '사회' },
      ];
      const keigoCatLabel = (id) => (KEIGO_CATEGORIES.find((c) => c.id === id) || {}).label || id;
      const filtered = Study.db.keigo.filter((l) => (!bmOnly || bmIds.has(l.id)) && (!doneOnly || doneIds.has(l.id)) && (learnLevelFilter === 'all' || String(l.level) === learnLevelFilter) && (learnCodexCatFilter === 'all' || l.category === learnCodexCatFilter) && (!qLower || l.title.toLowerCase().includes(qLower) || l.category.includes(qLower) || keigoCatLabel(l.category).includes(qLower)));
      // Cycle 109: completion head + incomplete first (by level),
      // like the grammar/idiom codex heads from cycle 106.
      learnItems = filtered.slice().sort((a, b) =>
        ((p.completed.keigo.includes(a.id) ? 1 : 0) - (p.completed.keigo.includes(b.id) ? 1 : 0))
        || ((a.level || 0) - (b.level || 0)));
      listHeadHtml = codexHeadRow('경어 레슨 완료', p.completed.keigo.length, Study.db.keigo.length, '미완료 레슨이 레벨 순으로 먼저 보여요. 레벨·카테고리 칩으로 한 단계나 한 장면만 모아 볼 수 있어요.')
        + levelChipBar(Study.db.keigo, (l) => l.level, doneIds, (key) => `Lv.${key}`)
        + codexCatChipBar(KEIGO_CATEGORIES, Study.db.keigo, (l) => l.category, doneIds);
      learnItemHtml = (l) => {
        const done = p.completed.keigo.includes(l.id);
        // Cycle 113: the row itself carries the bookmark toggle
        // (sibling button — nested buttons are invalid), so saving
        // no longer requires opening the modal first and saved
        // state is visible while scanning the list.
        // Cycle 508 (UI overhaul stage 18): lesson lists join the
        // one-line pill rows; detail opens in the modal on tap.
        return `
          <div class="travel-row lesson-row-wrap">
            <button type="button" class="quest-row lesson-row btn-open-keigo ${done ? 'done' : 'available'}" data-kid="${l.id}">
              <span class="quest-row-dot" aria-hidden="true"></span>
              <span class="quest-row-main"><strong>${ico('chat')} ${Study.escapeHtml(l.title)} ${l.audioFiles ? ico('mic', 'ico-accent') : ''} ${done ? ico('check', 'ico-ok') : ''}</strong><span>${keigoCatLabel(l.category)} · 대화 ${(l.dialogue || []).length}문장</span></span>
              <span class="mini-tag${done ? ' gold' : ''}">Lv.${l.level}</span><span class="quest-row-chevron" aria-hidden="true">›</span>
            </button>
            ${bookmarkBtnHtml({ type: 'keigo', id: l.id, title: l.title,
              sub: `Lv.${l.level} / ${keigoCatLabel(l.category)} / 대화 ${(l.dialogue || []).length}문장`,
              exampleJa: ((l.dialogue || []).find(Boolean) || {}).text || '' }, 'mini-pill-btn travel-bm')}
          </div>
        `;
      };
    } else if (activeLearnSub === 'anime') {
      const filtered = Study.db.animeQuotes.filter((a) => (!bmOnly || bmIds.has(a.id)) && (!doneOnly || doneIds.has(a.id)) && (learnCodexCatFilter === 'all' || a.animeId === learnCodexCatFilter) && (!qLower || a.quoteJa.includes(qLower) || a.quoteKo.includes(qLower) || a.animeTitleKo.includes(qLower)));
      learnItems = filtered.slice().sort((a, b) =>
        (p.completed.quotes.includes(a.id) ? 1 : 0) - (p.completed.quotes.includes(b.id) ? 1 : 0));
      listHeadHtml = codexHeadRow('애니 명대사 완료', p.completed.quotes.length, Study.db.animeQuotes.length, '미완료 명대사가 먼저 보여요. 캐릭터 유형 칩으로 한 유형만 모아 볼 수 있어요.')
        + codexCatChipBar(Study.db.animeCategories, Study.db.animeQuotes, (a) => a.animeId, doneIds);
      learnItemHtml = (a) => {
        const done = p.completed.quotes.includes(a.id);
        return `
          <div class="travel-row lesson-row-wrap">
            <button type="button" class="quest-row lesson-row btn-open-anime ${done ? 'done' : 'available'}" data-aid="${a.id}">
              <span class="quest-row-dot" aria-hidden="true"></span>
              <span class="quest-row-main"><strong>${ico('film')} ${sentenceRubyHtml(a.quoteJa, a.quoteReading)} ${done ? ico('check', 'ico-ok') : ''}</strong><span>[${Study.escapeHtml(a.animeTitleKo)}] ${Study.escapeHtml(a.quoteKo)}</span></span>
              <span class="mini-tag${done ? ' gold' : ''}">${ico('mic')} ${done ? '완료' : '명대사'}</span><span class="quest-row-chevron" aria-hidden="true">›</span>
            </button>
            ${bookmarkBtnHtml({ type: 'quote', id: a.id, title: a.quoteJa,
              reading: a.quoteReading || '', sub: a.quoteKo, exampleJa: a.quoteJa, audio: a.audio || '' }, 'mini-pill-btn travel-bm')}
          </div>
        `;
      };
    } else if (activeLearnSub === 'diaries') {
      // Cycle 162: diary topic categories (일상/음식/여행/... 10 x 30)
      // in data order, same chip bar as keigo above.
      const diaryCategories = [{ id: 'all', label: '전체 카테고리' },
        ...[...new Set(Study.db.diaries.map((d) => d.category))].map((id) => ({ id, label: id }))];
      const filtered = Study.db.diaries.filter((d) => (!bmOnly || bmIds.has(d.id)) && (!doneOnly || doneIds.has(d.id)) && (learnLevelFilter === 'all' || d.level === learnLevelFilter) && (learnCodexCatFilter === 'all' || d.category === learnCodexCatFilter) && (!qLower || d.title.includes(qLower) || d.titleKo.toLowerCase().includes(qLower) || d.category.includes(qLower)));
      learnItems = filtered.slice().sort((a, b) =>
        ((p.completed.diaries.includes(a.id) ? 1 : 0) - (p.completed.diaries.includes(b.id) ? 1 : 0))
        || ((a.numLevel || 0) - (b.numLevel || 0)));
      listHeadHtml = codexHeadRow('일기 완료', p.completed.diaries.length, Study.db.diaries.length, '미완료 일기가 먼저 보여요. 난이도·카테고리 칩으로 한 단계나 한 주제만 모아 볼 수 있어요.')
        + levelChipBar(Study.db.diaries, (d) => d.level, doneIds, (key) => key)
        + codexCatChipBar(diaryCategories, Study.db.diaries, (d) => d.category, doneIds);
      learnItemHtml = (d) => {
        const done = p.completed.diaries.includes(d.id);
        return `
          <div class="travel-row lesson-row-wrap">
            <button type="button" class="quest-row lesson-row btn-open-diary ${done ? 'done' : 'available'}" data-did="${d.id}">
              <span class="quest-row-dot" aria-hidden="true"></span>
              <span class="quest-row-main"><strong>${ico('book')} ${quizTextHtml(d.title)} ${done ? ico('check', 'ico-ok') : ''}</strong><span>${Study.escapeHtml(d.titleKo)} · ${Study.escapeHtml(d.category)} · 퀴즈 ${(d.quiz || []).length}문제</span></span>
              <span class="mini-tag${done ? ' gold' : ''}">${Study.escapeHtml(d.level)}</span><span class="quest-row-chevron" aria-hidden="true">›</span>
            </button>
            ${bookmarkBtnHtml({ type: 'diary', id: d.id, title: d.title,
              sub: `${d.titleKo} / ${d.category} / ${d.level}`,
              exampleJa: d.contentJp && d.contentJp[0] ? d.contentJp[0].text : '' }, 'mini-pill-btn travel-bm')}
          </div>
        `;
      };
    } else if (activeLearnSub === 'bookmarks') {
      // Cycle 91: bookmarks paginate like every other sub-tab. Before,
      // all bookmarks rendered at once while 더 보기 still appeared
      // past 25 and clicking it re-rendered the identical list.
      learnItems = p.bookmarks.filter((b) =>
        (bookmarkTypeFilter === 'all' || b.type === bookmarkTypeFilter)
        && (!qLower || [b.title, b.sub, b.exampleJa, b.reading, BOOKMARK_TYPE_LABELS[b.type] || b.type]
          .some((v) => String(v || '').toLowerCase().includes(qLower))));
      listHeadHtml = !p.bookmarks.length
        ? `<div class="quest-empty-row">${ico('bookmark')} 북마크한 항목이 아직 없습니다. 단어·문법·관용구 카드와 경어·일기·애니 명대사에서 북마크 버튼을 눌러 저장해 보세요.</div>`
        : (!learnItems.length
          ? `<div class="quest-empty-row">${ico('bookmark')} 조건에 맞는 북마크가 없어요. 검색어나 종류 필터를 바꿔 보세요.</div>`
          : '');
      learnItemHtml = (b) => {
        const canOpen = b.type === 'keigo' || b.type === 'diary' || b.type === 'quote';
        return `
        <details class="vocab-row-wrap codex-row-wrap bookmark-row-wrap">
          <summary class="quest-row vocab-row codex-row bookmark-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${Study.escapeHtml(b.title)}</strong><span>${Study.escapeHtml(b.sub)}</span></span><span class="mini-tag">${Study.escapeHtml(BOOKMARK_TYPE_LABELS[b.type] || b.type)}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
          <div class="forge-row-detail">
            ${b.exampleJa ? `<div class="card-ex">${Study.escapeHtml(b.exampleJa)}</div>` : ''}
            <div class="rpg-btn-row">
              <button type="button" class="mini-pill-btn btn-say" data-text="${Study.escapeHtml((b.type === 'vocab' || b.type === 'idiom') ? wordTtsText(b.title, b.reading) : (b.exampleJa || b.title))}" data-audio="${Study.escapeHtml(b.type === 'quote' ? (b.audio || '') : '')}" aria-label="발음 듣기">${ico('volume')}</button>
              ${canOpen ? `<button type="button" class="mini-pill-btn btn-bm-open" data-type="${Study.escapeHtml(b.type)}" data-id="${Study.escapeHtml(b.id)}">열기</button>` : ''}
              <button type="button" class="mini-pill-btn btn-bm-remove" data-type="${Study.escapeHtml(b.type)}" data-id="${Study.escapeHtml(b.id)}" aria-label="북마크 삭제">${ico('x')}</button>
            </div>
          </div>
        </details>
      `;
      };
    }

    if (doneOnly && !learnItems.length) {
      listHeadHtml += `<div class="quest-empty-row">${ico('check')} ${learnLevelFilter !== 'all' || learnCodexCatFilter !== 'all' ? '이 범위에서 완료한 항목이 아직 없어요. 전체 범위로 바꾸면 다른 완료 항목을 볼 수 있어요.' : '완료한 항목이 아직 없어요. 완료하면 여기서 다시 볼 수 있어요.'}</div>`;
    }
    if (bmOnly && !learnItems.length) {
      listHeadHtml += `<div class="quest-empty-row">${ico('bookmark')} ${learnCodexCatFilter !== 'all' || learnLevelFilter !== 'all' ? '이 범위에서 북마크한 항목이 없어요. 전체 범위로 바꾸면 다른 북마크를 볼 수 있어요.' : '북마크한 항목이 아직 없어요. 목록의 북마크 버튼으로 저장하면 여기 모아 보여요.'}</div>`;
    }
    const totalMatched = learnItems.length;
    const listHtml = listHeadHtml + learnItems.slice(0, learnLimit).map(learnItemHtml).join('');

    const moreBtn = totalMatched > learnLimit ? `<button type="button" id="btn-learn-more" class="tool-pill-btn" style="width:100%">더 보기 (${learnLimit} / ${totalMatched})</button>` : '';

    phoneBody.innerHTML = subBar + searchBar + filterBar + listHtml + moreBtn;

    phoneBody.querySelectorAll('.sub-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLearnSub = btn.dataset.sub;
        learnFilterCat = 'all';
        learnBookmarkOnly = false;
        learnDoneOnly = false;
        codexStateFilter = 'all';
        learnLevelFilter = 'all';
        learnCodexCatFilter = 'all';
        learnTopicFilter = 'all';
        bookmarkTypeFilter = 'all';
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    const doneOnlyBtn = phoneBody.querySelector('#btn-done-only');
    if (doneOnlyBtn) doneOnlyBtn.addEventListener('click', () => {
      learnDoneOnly = !learnDoneOnly;
      learnLimit = 25;
      Sound.ui();
      renderLearnTab();
    });
    const bmOnlyBtn = phoneBody.querySelector('#btn-bm-only');
    if (bmOnlyBtn) bmOnlyBtn.addEventListener('click', () => {
      learnBookmarkOnly = !learnBookmarkOnly;
      learnLimit = 25;
      Sound.ui();
      renderLearnTab();
    });
    phoneBody.querySelectorAll('.bm-type-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        bookmarkTypeFilter = btn.dataset.btype;
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    phoneBody.querySelectorAll('.codex-state-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        codexStateFilter = btn.dataset.codexState || 'all';
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    phoneBody.querySelectorAll('.learn-level-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        learnLevelFilter = btn.dataset.level || 'all';
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    phoneBody.querySelectorAll('.learn-topic-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        learnTopicFilter = btn.dataset.topic || 'all';
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    phoneBody.querySelectorAll('.learn-cat-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        learnCodexCatFilter = btn.dataset.codexCat || 'all';
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    const revealBtn = phoneBody.querySelector('#btn-codex-reveal');
    if (revealBtn) revealBtn.addEventListener('click', () => { codexRevealAll = !codexRevealAll; Sound.ui(); renderLearnTab(); });

    const beginnerBtn = phoneBody.querySelector('#btn-beginner-add');
    if (beginnerBtn && Study.addBeginnerWords) {
      beginnerBtn.addEventListener('click', () => {
        const res = Study.addBeginnerWords(5);
        Sound.reward();
        toast(res.added
          ? `입문 기초 ${res.added}개 등록! ${res.track.collected}/${res.track.total}개 · 오늘 복습 ${res.dueCount}개${res.waitingCount ? ` · 대기 ${res.waitingCount}개` : ''}`
          : '입문 기초 단어를 모두 수집했어요.');
        learnFilterCat = 'basics'; learnTopicFilter = 'all';
        renderLearnTab();
      });
    }

    const seenWordsBtn = phoneBody.querySelector('#btn-seen-words-add');
    if (seenWordsBtn && Study.addSeenWords) {
      seenWordsBtn.addEventListener('click', () => {
        const res = Study.addSeenWords(5);
        Sound.reward();
        toast(res.added
          ? `발견한 단어 ${res.added}개 등록! 수집 ${res.guide.collected}/${res.guide.total}개 · 오늘 복습 ${res.dueCount}개${res.waitingCount ? ` · 대기 ${res.waitingCount}개` : ''}`
          : '발견만 한 단어가 없어요.');
        renderLearnTab();
      });
    }

    // Only category chips carry data-cat. The broader .cat-chip
    // selector also caught bookmark/done/state chips and overwrote
    // the category with undefined after their own handlers ran.
    phoneBody.querySelectorAll('.cat-chip[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        learnFilterCat = btn.dataset.cat;
        learnTopicFilter = 'all'; // topics belong to one category
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    const sInput = phoneBody.querySelector('#learn-search-input');
    const sForm = phoneBody.querySelector('#learn-search-form');
    const learnSearchCtl = bindImeSafeSearch(sInput, (value, selection) => {
      learnQuery = value;
      learnLimit = 25;
      renderLearnTab();
      restoreSearchSelection(
        phoneBody.querySelector('#learn-search-input'), selection); // cycle 715
    });
    if (sForm) sForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (learnSearchCtl && learnSearchCtl.isComposing()) return;
      const selection = searchSelection(sInput); // cycle 715
      learnQuery = sInput.value; learnLimit = 25; renderLearnTab();
      restoreSearchSelection(
        phoneBody.querySelector('#learn-search-input'), selection); // cycle 715
    });

    // Item buttons bind per scope: the full render binds phoneBody,
    // 더 보기 binds only the appended nodes (top-level buttons like
    // keigo/anime/diary rows match themselves, hence the matches()).
    function learnQueryAll(scope, sel) {
      const out = [];
      for (const root of (Array.isArray(scope) ? scope : [scope])) {
        if (root.matches && root.matches(sel)) out.push(root);
        root.querySelectorAll(sel).forEach((el) => out.push(el));
      }
      return out;
    }
    function bindLearnItems(scope) {
    learnQueryAll(scope, '.btn-say').forEach((btn) => {
      btn.addEventListener('click', () => Sound.playVoice(btn.dataset.audio || null, btn.dataset.text, null, 0));
    });

    learnQueryAll(scope, '.btn-srs-quick').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = Study.db.vocab.find((x) => x.id === btn.dataset.wid);
        if (!w) return;
        const added = Study.registerWord({
          word: w.word, reading: w.reading, meaning: w.meaning, senseKey: w.senseKey,
          exampleJa: w.exampleJa, exampleKo: w.exampleKo, source: w.categoryLabel,
          categoryLabel: w.categoryLabel, topicLabel: w.topicLabel
        });
        Sound.ui();
        // Collecting unlocks the card (seen -> collected): re-render so
        // meaning/example appear immediately instead of a bare checkmark.
        if (added) renderLearnTab();
        else { btn.textContent = '있음'; btn.disabled = true; }
      });
    });

    // Cycle 81: grammar/idiom +review from the codex. Entry shape
    // mirrors the sign-quiz srsWord so collecting here and meeting
    // the same item on a billboard land on one card.
    learnQueryAll(scope, '.btn-grammar-srs').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = Study.db.grammar.find((x) => x.id === btn.dataset.gid);
        if (!g) return;
        const first = (g.comparisonPoints || [])[0];
        const added = Study.registerWord({
          word: g.title, reading: g.level, meaning: g.summary,
          exampleJa: first ? first.exampleJa.replace(/\[([^|]+)\|[^\]]+\]/g, '$1') : '',
          exampleReading: first ? first.exampleJa.replace(/\[([^|]+)\|([^\]]+)\]/g, '$2') : '',
          exampleKo: first ? first.exampleKo : '',
          source: '헷갈리는 문법', cardType: 'grammar',
          categoryLabel: g.categoryLabel || ''
        });
        Sound.ui();
        btn.textContent = added ? '✓ 등록됨' : '복습 중';
        btn.disabled = true;
      });
    });

    learnQueryAll(scope, '.btn-idiom-srs').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Study.db.idioms.find((x) => x.id === btn.dataset.iid);
        if (!i) return;
        const added = Study.registerWord({
          word: i.idiom, reading: i.reading, meaning: i.actualMeaning,
          exampleJa: i.exampleJa, exampleReading: i.exampleReading || '',
          exampleKo: i.exampleKo,
          source: `관용구 (${i.categoryLabel})`, cardType: 'idiom',
          categoryLabel: i.categoryLabel || ''
        });
        Sound.ui();
        btn.textContent = added ? '✓ 등록됨' : '복습 중';
        btn.disabled = true;
      });
    });


    // Cycle 106: codex quiz loop for grammar/idioms. Wrong picks
    // show the hint and disable only that option; the correct pick
    // records completion + assisted FSRS signal via the engine.
    learnQueryAll(scope, '.btn-codex-quiz').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.codex-row-wrap, .phone-card');
        const slot = card && card.querySelector('.codex-quiz-slot');
        if (!slot || !Study.getCodexQuiz) return;
        if (slot.dataset.open === '1') { slot.innerHTML = ''; slot.dataset.open = ''; return; }
        const quiz = Study.getCodexQuiz(btn.dataset.kind, btn.dataset.qid);
        if (!quiz) return;
        slot.dataset.open = '1';
        slot.innerHTML = `<div class="codex-quiz-box">
          <div class="codex-quiz-q">${quiz.questionHtml}</div>
          <div class="codex-quiz-opts">${quiz.options.map((opt, idx) =>
            `<button type="button" class="dlg-choice-btn codex-quiz-opt" data-idx="${idx}"><span class="c-jp">${quizTextHtml(opt)}</span></button>`).join('')}</div>
          <div class="codex-quiz-feedback" role="status" aria-live="polite"></div>
        </div>`;
        Sound.ui();
        // Grammar cards are tall: bring the opened quiz into view.
        slot.scrollIntoView({ block: 'nearest' });
        // Cycle 684: codex options had no ghost guard at all; the
        // opening tap plus scrollIntoView could shift an option
        // under the finger and a release/retap counted a wrong
        // pick (persisted fail + decayed reward, cycle 664).
        const codexOpenedAt = performance.now();
        slot.querySelectorAll('.codex-quiz-opt').forEach((optBtn) => {
          const ghostGuard = bindQuizOptionGhostGuard(optBtn, codexOpenedAt);
          optBtn.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 684
            const idx = Number(optBtn.dataset.idx);
            const correct = idx === quiz.answerIndex;
            const fb = slot.querySelector('.codex-quiz-feedback');
            const wrongKey = `${quiz.kind}:${quiz.id}`;
            const wrongCount = codexWrongCounts.get(wrongKey) || 0;
            const res = Study.answerCodexQuiz(quiz.kind, quiz.id, correct, wrongCount);
            if (!correct) {
              codexWrongCounts.set(wrongKey, wrongCount + 1);
              optBtn.disabled = true;
              optBtn.classList.add('codex-quiz-wrong');
              Sound.ui();
              if (fb) fb.innerHTML = `오답이에요. 힌트: ${quizTextHtml(quiz.hint)}`;
              return;
            }
            codexWrongCounts.delete(wrongKey);
            slot.querySelectorAll('.codex-quiz-opt').forEach((b) => { b.disabled = true; });
            optBtn.classList.add('codex-quiz-right');
            // Cycle 474: first completion celebrates on phone
            // close; repeats keep the plain reward blip.
            if (res && res.first) {
              window.dispatchEvent(new CustomEvent('kotoba:codex-quiz-complete', {
                detail: { first: true, completedCount: res.completedCount }
              }));
            } else Sound.reward();
            const rewardTxt = res && res.first && res.reward
              ? ` 완료! +${res.reward.xp} XP${res.reward.stamps ? ` · 스탬프 +${res.reward.stamps}` : ''}${res.reward.yen ? ` · ¥${res.reward.yen}` : ''} (${res.completedCount}개 완료)`
              : ' 이미 완료한 항목이에요.';
            if (fb) fb.innerHTML = `정답! ${explanationHtml(quiz.explanation)}${Study.escapeHtml(rewardTxt)}`;
            btn.textContent = '퀴즈 다시';
            const head = card.querySelector('.quest-row-main strong, .card-jp');
            if (head && !head.querySelector('.codex-done-mark')) {
              head.insertAdjacentHTML('beforeend', ` <span class="codex-done-mark">${ico('check', 'ico-ok')}</span>`);
            }
          });
        });
      });
    });

    bindBookmarkButtons(scope);
    // Cycle 113: keep the 북마크만 count honest after a row toggle,
    // and drop the row at once when unsaving inside the filter.
    learnQueryAll(scope, '.btn-bm').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chip = phoneBody.querySelector('#btn-bm-only');
        const count = phoneBody.querySelector('#bm-only-count');
        if (chip && count && chip.dataset.btype === btn.dataset.type) {
          count.textContent = String(Study.profile.bookmarks
            .filter((b) => b.type === btn.dataset.type).length);
        }
        if (learnBookmarkOnly) renderLearnTab();
      });
    });

    // Cycle 112: bookmark tab cards can reopen lesson saves and
    // remove any save in place (before, the tab was a read-only
    // snapshot list with no way back to the lesson or to unsave).
    learnQueryAll(scope, '.btn-bm-open').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { type, id } = btn.dataset;
        if (type === 'keigo') {
          const lesson = Study.db.keigo.find((x) => x.id === id);
          if (lesson) openKeigoModal(lesson);
        } else if (type === 'diary') {
          const diary = Study.db.diaries.find((x) => x.id === id);
          if (diary) openDiaryModal(diary);
        } else if (type === 'quote') {
          const quote = Study.db.animeQuotes.find((x) => x.id === id);
          if (quote) openAnimeModal(quote);
        }
      });
    });
    learnQueryAll(scope, '.btn-bm-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const saved = Study.toggleBookmark({ type: btn.dataset.type, id: btn.dataset.id });
        if (!saved) renderLearnTab();
        Sound.ui();
      });
    });

    learnQueryAll(scope, '.btn-open-keigo').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lesson = Study.db.keigo.find((x) => x.id === btn.dataset.kid);
        if (lesson) openKeigoModal(lesson);
      });
    });

    learnQueryAll(scope, '.btn-open-anime').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = Study.db.animeQuotes.find((x) => x.id === btn.dataset.aid);
        if (q) openAnimeModal(q);
      });
    });

    learnQueryAll(scope, '.btn-open-diary').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = Study.db.diaries.find((x) => x.id === btn.dataset.did);
        if (d) openDiaryModal(d);
      });
    });

    }
    bindLearnItems(phoneBody);

    const moreEl = phoneBody.querySelector('#btn-learn-more');
    if (moreEl) moreEl.addEventListener('click', () => {
      // Append-only: existing cards, listeners, scroll anchor and
      // search focus survive; only the next 30 cards are built.
      const from = learnLimit;
      learnLimit += 30;
      const prev = moreEl.previousElementSibling;
      moreEl.insertAdjacentHTML('beforebegin',
        learnItems.slice(from, learnLimit).map(learnItemHtml).join(''));
      const added = [];
      let node = prev ? prev.nextElementSibling : phoneBody.firstElementChild;
      while (node && node !== moreEl) { added.push(node); node = node.nextElementSibling; }
      bindLearnItems(added);
      if (learnItems.length > learnLimit) {
        moreEl.textContent = `더 보기 (${learnLimit} / ${learnItems.length})`;
      } else {
        moreEl.remove();
      }
    });
  }

  // --- TAB 4: OFFLINE JAPANESE WRITING & GRAMMAR TUTOR ---
  // Cycle 176: 31 writing topics, one per day of the month. The old
  // pool had 4, so the same topic came back every four days and a
  // daily writer rewrote the same diary ~7 times a month.
  const WRITE_PROMPTS = [
    '오늘 시부야에서 먹은 음식이나 간 곳을 써보세요',
    '최근에 재미있게 본 애니메이션이나 취미를 소개해 보세요',
    '내일 하고 싶은 일을 일본어로 적어보세요',
    '좋아하는 일본 음식과 이유를 써보세요',
    '어제 하루 중 가장 기억에 남는 일을 써보세요',
    '주말에 가고 싶은 장소와 그곳에서 하고 싶은 일을 써보세요',
    '요즘 자주 듣는 음악이나 노래를 소개해 보세요',
    '어릴 때 좋아했던 놀이나 간식을 떠올려 써보세요',
    '지금 계절의 날씨와 어울리는 옷차림을 써보세요',
    '친구나 가족에게 고마웠던 일을 써보세요',
    '일본 여행에서 꼭 가 보고 싶은 도시와 이유를 써보세요',
    '오늘 아침에 일어나서 한 일을 순서대로 써보세요',
    '좋아하는 동물과 함께 살면 어떨지 상상해 써보세요',
    '최근에 배운 일본어 단어로 짧은 문장을 만들어 보세요',
    '비 오는 날 하고 싶은 일을 써보세요',
    '맛있게 먹은 라멘 한 그릇을 자세히 묘사해 보세요',
    '운동이나 산책을 한 뒤 기분이 어땠는지 써보세요',
    '책이나 영화 속 주인공에게 편지를 써보세요',
    '내 방이나 책상 위에 있는 물건들을 소개해 보세요',
    '축제나 불꽃놀이를 본 기억을 써보세요',
    '일본어로 자기소개를 세 문장으로 써보세요',
    '카페에서 주문하는 장면을 대화처럼 써보세요',
    '기차를 타고 창밖 풍경을 보는 상상을 써보세요',
    '요즘 걱정되는 일과 그것을 이겨 낼 방법을 써보세요',
    '좋아하는 계절과 그 계절에만 할 수 있는 일을 써보세요',
    '편의점에서 사고 싶은 것 세 가지와 이유를 써보세요',
    '친구와 약속을 잡는 메시지를 일본어로 써보세요',
    '어제 꾼 꿈이나 기억에 남는 꿈을 써보세요',
    '시부야 스크램블 교차로를 건너는 기분을 묘사해 보세요',
    '올해 안에 이루고 싶은 목표를 써보세요',
    '오늘 하루를 한 문장으로 요약하고 이유를 덧붙여 보세요'
  ];

  function renderWriteTab() {
    const prompts = WRITE_PROMPTS;
    // Cycle 127: rotate on the KST date like every other daily.
    // Cycle 176: day-of-month picks the topic (no repeat within a
    // month); the shuffle button walks the pool from there.
    const dayOfMonth = Number((Study.toDateStr ? Study.toDateStr(new Date()) : '').slice(8, 10)) || 1;
    let promptIdx = (dayOfMonth - 1 + writePromptOffset) % prompts.length;
    let todayPrompt = prompts[promptIdx];
    // Cycle 130: full stored history (cap 20) with prompt, original vs
    // improved, listen/delete, plus stats and today's full-reward
    // remainder so the submit button never promises a reward the cap
    // already consumed.
    const wg = Study.getWritingGuide ? Study.getWritingGuide() : null;
    // Cycle 506 (UI overhaul stage 16): writing history was up to
    // 20 always-open text cards (prompt/original/improved/buttons)
    // burying the feed/board below. One-line tap rows now; the
    // full entry and actions live in the fold. Summary = chips.
    const historyHtml = wg ? wg.entries.map((w) => `
      <details class="writing-row-wrap"${(writingDeleteArm.id === w.id && performance.now() - writingDeleteArm.at <= 6000) || (writingShareArm.id === w.id && performance.now() - writingShareArm.at <= 6000) ? ' open' : ''}>
        <summary class="quest-row writing-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${Study.escapeHtml(w.prompt || w.improved || w.original)}</strong><span>${new Date(w.createdAt).toLocaleDateString('ko-KR')}</span></span><span class="mini-tag gold">${w.score}점</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
        <div class="forge-row-detail">
        ${w.changed ? `<div class="card-jp writing-history-orig" style="font-size:calc(13px * var(--ui-font-scale, 1))">${Study.escapeHtml(w.original)}</div>` : ''}
        <div class="card-jp" style="font-size:calc(13px * var(--ui-font-scale, 1));margin-top:4px">${Study.escapeHtml(w.improved || w.original)}</div>
        <div class="writing-history-actions">
          <button type="button" class="tool-pill-btn" data-writing-listen="${Study.escapeHtml(w.id)}">${ico('volume')} 듣기</button>
          <button type="button" class="tool-pill-btn" data-writing-share="${Study.escapeHtml(w.id)}">${window.KotobaDiaryFeed && window.KotobaDiaryFeed.isShared(w.id) ? (writingShareArm.id === w.id && performance.now() - writingShareArm.at <= 6000 ? '정말 공유 취소' : '공유 취소') : (writingShareArm.id === w.id && performance.now() - writingShareArm.at <= 6000 ? '정말 공유' : '피드에 공유하기')}</button>
          <button type="button" class="tool-pill-btn" data-writing-delete="${Study.escapeHtml(w.id)}">${writingDeleteArm.id === w.id && performance.now() - writingDeleteArm.at <= 6000 ? '정말 삭제' : '삭제'}</button>
        </div>
        </div>
      </details>
    `).join('') : '';
    // Cycle 523 (UI overhaul stage 33): the write compose card
    // and level-test card were the last phone-cards; both are
    // one-line pill rows now (topic row / setting row), form
    // and start button kept, detail in the fold.
    const summaryHtml = wg ? `<div class="review-done-chips writing-chips"><span class="mini-tag">누적 작문 ${wg.total}회</span>${wg.avgScore !== null ? `<span class="mini-tag gold">평균 ${wg.avgScore}점 · 최고 ${wg.bestScore}점</span>` : ''}<span class="mini-tag">오늘 전액 보상 ${wg.fullLeft}/${wg.fullCap}회</span></div>` : '';
    phoneBody.innerHTML = `
      <div class="write-compose">
        <div class="quest-row write-topic-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong class="write-prompt-txt" aria-live="polite">주제: ${Study.escapeHtml(todayPrompt)}</strong><span>${ico('pen')} 일본어 한 줄 일기 & 오프라인 문법 첨삭</span></span><button type="button" id="btn-write-prompt-shuffle" class="tool-pill-btn write-shuffle-btn">${ico('repeat')} 다른 주제</button></div>
        <details class="deck-head-details review-detail-fold"><summary>자세히</summary><div class="card-ex write-prompt-meta">오늘의 주제 ${promptIdx + 1}/${prompts.length} · 한 달 동안 매일 다른 주제가 나와요 · 한글 입력은 자동 차단되며, 로마지/일본어 입력을 지원합니다.</div></details>
        <form id="diary-write-form" class="write-form">
          <label for="diary-write-area" class="visually-hidden">일본어 일기 입력</label>
          <textarea id="diary-write-area" name="jp_diary" class="jp-input jp-textarea" rows="3" lang="ja" placeholder="예: 今日渋谷でラーメンを食べました。とても美味しかったです！" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" required></textarea>
          <div class="write-hint" id="diary-draft-note" hidden>작성 중이던 초안을 복원했어요. 제출하면 지워져요.</div>
          <button type="submit" class="btn-primary-sm">${ico('search')} 문법 첨삭 및 보상 받기 ${wg && wg.fullLeft === 0 ? (wg.decayLeft === 0 ? '(오늘 보상 완료 · 첨삭만)' : '(감쇠 보상 +5 XP)') : '(+15 XP, 스탬프 +2)'}</button>
        </form>
        ${summaryHtml}
        <div id="diary-review-out" aria-live="polite" style="margin-top:10px"></div>
      </div>
      ${historyHtml ? `<div class="phone-section-label">${ico('book')} 최근 작문 기록</div>${historyHtml}` : ''}
      <div id="diary-feed-root" style="margin-top:14px"></div>
      <div id="board-root" style="margin-top:14px"></div>
    `;
    // Cycle 187: diary sharing feed (multiplayer stage 3). The
    // module renders into this container and fails soft with a
    // "preparing" note until the Supabase tables exist.
    if (window.KotobaDiaryFeed) {
      window.KotobaDiaryFeed.mountFeed(phoneBody.querySelector('#diary-feed-root'));
    }
    // Cycle 188: correction/question board (multiplayer stage 4),
    // same fail-soft contract until its tables exist.
    if (window.KotobaBoard) {
      window.KotobaBoard.mountBoard(phoneBody.querySelector('#board-root'));
    }

    const area = phoneBody.querySelector('#diary-write-area');
    const form = phoneBody.querySelector('#diary-write-form');
    const out = phoneBody.querySelector('#diary-review-out');

    // Cycle 176: shuffle only swaps the topic text in place, so a
    // half-written diary in the textarea is never lost.
    const shuffleBtn = phoneBody.querySelector('#btn-write-prompt-shuffle');
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', () => {
        writePromptOffset = (writePromptOffset + 1) % prompts.length;
        promptIdx = (dayOfMonth - 1 + writePromptOffset) % prompts.length;
        todayPrompt = prompts[promptIdx];
        const txt = phoneBody.querySelector('.write-prompt-txt');
        if (txt) txt.textContent = `주제: ${todayPrompt}`;
        const meta = phoneBody.querySelector('.write-prompt-meta');
        if (meta) meta.textContent = `오늘의 주제 ${promptIdx + 1}/${prompts.length} · 한 달 동안 매일 다른 주제가 나와요`;
        Sound.ui();
      });
    }

    phoneBody.querySelectorAll('[data-writing-listen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = wg && wg.entries.find((w) => w.id === btn.dataset.writingListen);
        if (entry) Sound.speakJP(entry.improved || entry.original);
      });
    });
    phoneBody.querySelectorAll('[data-writing-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        // Cycle 687: one tap permanently deleted the writing entry
        // (next to 듣기/공유); arm first, confirm after the dwell.
        const id = btn.dataset.writingDelete;
        if (writingDeleteArm.id !== id || performance.now() - writingDeleteArm.at > 6000) {
          writingDeleteArm = { id, at: performance.now() };
          Sound.ui();
          renderWriteTab();
          scheduleConfirmArmLabelRestore(() =>
            [...phoneBody.querySelectorAll("[data-writing-delete]")]
              .find((x) => x.dataset.writingDelete === id), btn.innerHTML);
          return;
        }
        if (!confirmTapAllowed(writingDeleteArm.at, performance.now())) return; // cycle 687
        writingDeleteArm = { id: '', at: 0 };
        if (Study.deleteWritingEntry && Study.deleteWritingEntry(id)) renderWriteTab();
      });
    });
    // Cycle 187: share / unshare a stored diary to the public feed.
    phoneBody.querySelectorAll('[data-writing-share]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const feed = window.KotobaDiaryFeed;
        const entry = wg && wg.entries.find((w) => w.id === btn.dataset.writingShare);
        if (!feed || !entry) return;
        // Cycle 688: one tap published the diary publicly, and one
        // tap unshared it (deleting likes/comments with it), next to
        // 듣기/삭제. Arm first, confirm after the dwell (687 parity).
        if (writingShareArm.id !== entry.id || performance.now() - writingShareArm.at > 6000) {
          writingShareArm = { id: entry.id, at: performance.now() };
          Sound.ui();
          renderWriteTab();
          scheduleConfirmArmLabelRestore(() =>
            [...phoneBody.querySelectorAll("button")]
              .find((x) => x.dataset.writingShare === entry.id), btn.innerHTML);
          return;
        }
        if (!confirmTapAllowed(writingShareArm.at, performance.now())) return; // cycle 688
        writingShareArm = { id: '', at: 0 };
        btn.disabled = true;
        const done = (res) => {
          btn.disabled = false;
          if (res && res.ok) {
            btn.textContent = feed.isShared(entry.id) ? '공유 취소' : '피드에 공유하기';
          }
        };
        if (feed.isShared(entry.id)) feed.unshareEntry(entry.id).then(done);
        else feed.shareEntry(entry).then(done);
      });
    });

    // Cycle 233: restore an autosaved draft (tab switch / reload /
    // crash no longer eats a half-written diary).
    try {
      const decision = diaryDraftDecision(
        localStorage.getItem(DIARY_DRAFT_KEY), Date.now());
      if (decision.action === 'restore') {
        area.value = decision.text;
        const note = phoneBody.querySelector('#diary-draft-note');
        if (note) note.hidden = false;
      } else if (decision.action === 'discard') {
        clearDiaryDraft();
      }
    } catch (e) { /* storage unavailable: start blank */ }

    let diaryComposing = false;
    const applyDiaryFilter = () => {
      const filtered = Study.filterRomajiInput(area.value);
      if (filtered !== area.value) area.value = filtered;
    };
    area.addEventListener('compositionstart', () => { diaryComposing = true; });
    area.addEventListener('compositionend', () => {
      diaryComposing = false;
      applyDiaryFilter();
      saveDiaryDraft(area.value, todayPrompt);
    });
    area.addEventListener('input', (e) => {
      if (diaryComposing || e.isComposing) return;
      applyDiaryFilter();
      saveDiaryDraft(area.value, todayPrompt);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const { review, reward, rewardNote, duplicate } = Study.saveWritingEntry(todayPrompt, area.value);
      if (!review.valid) {
        Sound.hit();
        out.innerHTML = `<div class="res-bad">${Study.escapeHtml(review.overallComment)}</div>`;
        return;
      }
      // Cycle 612: exact resubmit pays nothing; say so instead of
      // replaying the celebration for a zero reward.
      if (duplicate) {
        Sound.hit();
        out.innerHTML = `<div class="res-bad">${Study.escapeHtml(rewardNote)}</div>`;
        return;
      }
      // Cycle 233: submitted — the autosaved draft has done its job.
      clearDiaryDraft();
      const draftNote = phoneBody.querySelector('#diary-draft-note');
      if (draftNote) draftNote.hidden = true;
      Sound.parryOk();
      // Cycle 130: refresh the reward promise in place so a second
      // submit in the same view cannot re-promise a consumed cap.
      const wgAfter = Study.getWritingGuide ? Study.getWritingGuide() : null;
      const submitBtn = form.querySelector('button[type="submit"]');
      if (wgAfter && submitBtn && wgAfter.fullLeft === 0) {
        submitBtn.innerHTML = wgAfter.decayLeft === 0
          ? `${ico('search')} 문법 첨삭 및 보상 받기 (오늘 보상 완료 · 첨삭만)`
          : `${ico('search')} 문법 첨삭 및 보상 받기 (감쇠 보상 +5 XP)`;
      }
      if (reward && (reward.xp || reward.stamps)) {
        applyRewardFeedback(reward, `일본어 작문 ${review.overallScore}점! (+${reward.xp} XP, 스탬프 +${reward.stamps})`);
      }
      const issuesHtml = review.reviews.map((r) => `
        <div class="tutor-diff">
          <div class="diff-orig">원문: ${Study.escapeHtml(r.original)}</div>
          <div class="diff-imp">개선: ${Study.escapeHtml(r.improved)}</div>
          <ul>${r.issues.map((i) => `<li>${Study.escapeHtml(i)}</li>`).join('')}</ul>
        </div>
      `).join('');

      out.innerHTML = `
        <div class="res-ok">
          <strong>종합 점수: ${review.overallScore}점</strong> — ${Study.escapeHtml(review.overallComment)}
        </div>
        ${rewardNote ? `<div class="lt-tip">${Study.escapeHtml(rewardNote)}</div>` : ''}
        ${issuesHtml}
        ${review.reviews.length ? `<button type="button" id="btn-apply-imp" class="tool-pill-btn" style="margin-top:6px">${ico('check')} 개선안 적용 및 듣기</button>` : `<button type="button" id="btn-read-imp" class="tool-pill-btn" style="margin-top:6px">${ico('volume')} 내 문장 듣기</button>`}
      `;
      const applyBtn = out.querySelector('#btn-apply-imp');
      if (applyBtn) {
        applyBtn.addEventListener('click', () => {
          area.value = review.improvedText;
          saveDiaryDraft(area.value, todayPrompt);
          Sound.speakJP(review.improvedText);
        });
      }
      const readBtn = out.querySelector('#btn-read-imp');
      if (readBtn) readBtn.addEventListener('click', () => Sound.speakJP(review.improvedText));
    });
  }

  // --- TAB 5: DOG MASCOT SELECTOR (4 BREEDS) & 20-ITEM COSTUME SHOP ---
  function renderShibaTab() {
    const p = Study.profile;
    const activeChar = Study.getActiveCharacter ? Study.getActiveCharacter() : { id: 'shiba', name: '시바견' };
    const equippedIds = Study.getEquippedCostumeIds
      ? Study.getEquippedCostumeIds()
      : Object.values(p.wardrobe.equipped || {}).filter(Boolean);
    const SLOT_LABELS = { head: '머리', neck: '목', ear: '귀', face: '얼굴', body: '몸통' };

    const charCardsHtml = (Study.CHARACTERS || []).map((c) => {
      const isSelected = activeChar.id === c.id;
      return `
        <button type="button" class="char-pick-card ${isSelected ? 'active' : ''}" data-cid="${c.id}">
          ${isSelected ? '<span class="char-pick-badge">선택됨</span>' : ''}
          <img src="${c.base}" alt="${Study.escapeHtml(c.name)}" class="char-pick-img">
          <strong>${Study.escapeHtml(c.name)}</strong>
          <span>${Study.escapeHtml(c.description)}</span>
          ${(() => { const b = Study.getPetBond ? Study.getPetBond(c.id) : null; return b ? `<span class="char-bond">♥ 유대 Lv.${b.level} · ${b.pts}pt${b.nextAt ? ` (다음까지 ${b.toNext})` : ' MAX'}</span>` : ''; })()}
        </button>
      `;
    }).join('');

    // Cycle 155: per-item bonus labels (rpg-data lazy-loads; load
    // once then rerender so cards can be compared before buying).
    const costumeBonuses = (window.KotobaRpgData && window.KotobaRpgData.COSTUME_BONUSES) || null;
    if (!costumeBonuses && window.KotobaLazy && !renderShibaTab._costumeBonusLoading) {
      renderShibaTab._costumeBonusLoading = true;
      window.KotobaLazy.load('rpg')
        .then(() => {
          renderShibaTab._costumeBonusLoading = false;
          if (phoneSurfaceOpen('shiba')) renderShibaTab();
        })
        .catch(() => { renderShibaTab._costumeBonusLoading = false; });
    }
    const costumeGuide = Study.getCostumeGuide
      ? Study.getCostumeGuide({ bonuses: costumeBonuses || {} }) : null;
    const bonusById = {};
    const guideById = {};
    if (costumeGuide) for (const i of costumeGuide.items) { bonusById[i.id] = i.bonusLabel; guideById[i.id] = i; }
    // Cycle 166: slot/state chips over the 20-item shop (head 8,
    // neck 4, ear 2, face 3, body 3) — finding one slot's items or
    // what is buyable right now meant scanning every card, and buy
    // buttons stayed enabled when neither currency covered the
    // price, so a failure toast was the only feedback.
    const costumeStateOf = (it) => {
      const g = guideById[it.id];
      if (g) return g;
      const owned = p.wardrobe.owned.includes(it.id);
      const locked = !owned && p.level < it.requiredLevel;
      const canBuyStamp = !owned && !locked && p.stamps >= it.stampCost;
      const canBuyYen = !owned && !locked && p.yen >= it.yenCost;
      return { owned, equipped: equippedIds.includes(it.id), locked, canBuyStamp, canBuyYen, buyable: canBuyStamp || canBuyYen };
    };
    const costumeStateMatch = (it) => {
      const s = costumeStateOf(it);
      return costumeStateFilter === 'all'
        || (costumeStateFilter === 'owned' && s.owned)
        || (costumeStateFilter === 'equipped' && s.equipped)
        || (costumeStateFilter === 'buyable' && s.buyable)
        || (costumeStateFilter === 'locked' && s.locked);
    };
    const costumeVisible = Study.db.wardrobe.filter((it) =>
      (costumeSlotFilter === 'all' || it.slot === costumeSlotFilter) && costumeStateMatch(it));
    const costumeSlotChip = (key, label, ownedN, totalN) => `<button type="button" class="cat-chip costume-slot-chip ${costumeSlotFilter === key ? 'active' : ''}" data-costume-slot="${key}" aria-pressed="${costumeSlotFilter === key}">${label} ${ownedN}/${totalN}</button>`;
    const costumeStateChip = (key, label, n) => `<button type="button" class="cat-chip costume-state-chip ${costumeStateFilter === key ? 'active' : ''}" data-costume-state="${key}" aria-pressed="${costumeStateFilter === key}">${label} ${n}</button>`;
    const costumeCounts = { owned: 0, equipped: 0, buyable: 0, locked: 0 };
    for (const it of Study.db.wardrobe) {
      const s = costumeStateOf(it);
      if (s.owned) costumeCounts.owned += 1;
      if (s.equipped) costumeCounts.equipped += 1;
      if (s.buyable) costumeCounts.buyable += 1;
      if (s.locked) costumeCounts.locked += 1;
    }
    const costumeChipsHtml = `
      <div class="cat-chip-bar">
        ${costumeSlotChip('all', '전체 슬롯', costumeCounts.owned, Study.db.wardrobe.length)}
        ${Object.entries(SLOT_LABELS).map(([slot, label]) => {
          const inSlot = Study.db.wardrobe.filter((it) => it.slot === slot);
          return costumeSlotChip(slot, label, inSlot.filter((it) => costumeStateOf(it).owned).length, inSlot.length);
        }).join('')}
      </div>
      <div class="cat-chip-bar">
        ${costumeStateChip('all', '전체', Study.db.wardrobe.length)}
        ${costumeStateChip('owned', '보유', costumeCounts.owned)}
        ${costumeStateChip('equipped', '착용 중', costumeCounts.equipped)}
        ${costumeStateChip('buyable', '지금 구매 가능', costumeCounts.buyable)}
        ${costumeStateChip('locked', '잠김', costumeCounts.locked)}
      </div>`;
    // Cycle 492 (UI overhaul stage 2): wardrobe uses the bag's AC
    // slot grammar — circular slots with the mascot art only, one
    // detail panel below for the selection (bonus/price/equip).
    const costumeSel = costumeVisible.find((it) => it.id === costumeSelectedId)
      || costumeVisible[0] || null;
    const costumeSlotsHtml = costumeVisible.map((it) => {
      const owned = p.wardrobe.owned.includes(it.id);
      const equipped = equippedIds.includes(it.id);
      const locked = p.level < it.requiredLevel && !owned;
      const thumbSrc = Study.getItemMascotSrc ? Study.getItemMascotSrc(it.id, activeChar.id) : it.mascot;
      return `<button type="button" class="bag-slot costume-slot ${costumeSel && it.id === costumeSel.id ? 'selected' : ''} ${owned ? '' : 'slot-unowned'} ${locked ? 'slot-locked' : ''}" data-costume-item="${it.id}" aria-label="${Study.escapeHtml(it.name)}${equipped ? ' 착용 중' : owned ? ' 보유 중' : locked ? ` Lv.${it.requiredLevel} 해금` : ' 미보유 중'}"><img src="${thumbSrc}" alt="" class="slot-img">${equipped ? '<span class="slot-badge slot-badge-on">✓</span>' : locked ? `<span class="slot-badge">Lv.${it.requiredLevel}</span>` : it.isRare ? '<span class="slot-badge slot-badge-rare">★</span>' : ''}</button>`;
    }).join('');
    const costumeEmpty = Math.max(0, Math.ceil(Math.max(costumeVisible.length, 10) / 5) * 5 - costumeVisible.length);
    let costumeDetailHtml = '';
    if (costumeSel) {
      const it = costumeSel;
      const owned = p.wardrobe.owned.includes(it.id);
      const equipped = equippedIds.includes(it.id);
      const locked = p.level < it.requiredLevel && !owned;
      const cState = costumeStateOf(it);
      const thumbSrc = Study.getItemMascotSrc ? Study.getItemMascotSrc(it.id, activeChar.id) : it.mascot;
      costumeDetailHtml = `
      <div class="bag-selected-label">${Study.escapeHtml(it.name)}</div>
      <div class="bag-detail">
        <div class="bag-detail-art"><img src="${thumbSrc}" alt="" class="slot-img"></div>
        <div class="bag-detail-main">
          <div class="bag-detail-name"><strong>${Study.escapeHtml(it.name)}</strong><span>${SLOT_LABELS[it.slot] || it.slot} 슬롯 · Lv.${it.requiredLevel}${it.isRare ? ' · ★ 레어' : ''}</span></div>
          ${bonusById[it.id] ? `<p class="bag-detail-desc shop-item-bonus">${Study.escapeHtml(bonusById[it.id])}</p>` : ''}
          <div class="bag-detail-actions">
            ${owned
              ? `<button type="button" class="shop-btn ${equipped ? 'unequip' : 'equip'}" data-action="equip" data-id="${it.id}">${equipped ? `착용 중 ${ico('check')} · 해제` : '착용하기'}</button>`
              : `<span class="shop-visit-note">${locked ? `Lv.${it.requiredLevel} 해금 · ` : ''}${ico('paw')} ${it.stampCost}${cState.canBuyStamp ? '' : ' 부족'} / ¥${it.yenCost.toLocaleString()}${cState.canBuyYen ? '' : ' 부족'}</span><button type="button" class="mini-pill-btn btn-goto-shop" data-shop-id="shop_109">${ico('compass')} 옷가게</button>`}
          </div>
        </div>
      </div>`;
    }
    const itemsHtml = costumeVisible.length ? `
      <div class="bag-panel">
        <div class="bag-grid">${costumeSlotsHtml}${'<span class="bag-slot bag-slot-empty" aria-hidden="true"></span>'.repeat(costumeEmpty)}</div>
        ${costumeDetailHtml}
      </div>` : '';


    // Cycle 190/575: protagonist wardrobe lists owned items only;
    // buying happens at the clothing/weapon shop with in-game yen.
    const Gear = window.KotobaAvatarGear || null;
    let gearHtml = '';
    if (Gear && Study.getAvatarGear) {
      const gear = Study.getAvatarGear();
      const slotBtn = (slot) => {
        const eqId = gear.equipped[slot.id];
        const eq = eqId ? Gear.byId(eqId) : null;
        return `<button type="button" class="gear-slot-chip ${gearSlotFilter === slot.id ? 'active' : ''}" data-gear-slot="${slot.id}" aria-label="${slot.label} 슬롯${eq ? ' ' + Study.escapeHtml(eq.name) + ' 착용 중' : ' 비어 있음'}"><span class="gear-slot-chip-art">${eq ? gearArtHtml(eq) : '<span class="gear-slot-chip-empty">·</span>'}</span><span class="gear-slot-chip-label">${slot.label}</span></button>`;
      };
      const gearItems = Gear.ITEMS.filter((it) => it.slot === gearSlotFilter && gear.owned.includes(it.id));
      const isWeaponSlot = gearSlotFilter === 'weapon';
      const gearShopId = isWeaponSlot ? 'shop_dojo' : 'shop_109';
      // Cycle 492: gear slot grid + one detail panel (bag grammar).
      const gearSel = gearItems.find((it) => it.id === gearSelectedId) || gearItems[0] || null;
      const gearSlotsHtml = gearItems.map((it) => {
        const equipped = gear.equipped[it.slot] === it.id;
        const rar = Gear.RARITIES[it.rarity];
        return `<button type="button" class="bag-slot gear-item-slot ${gearSel && it.id === gearSel.id ? 'selected' : ''}" data-gear-item="${it.id}" style="--rar:${rar.color}" aria-label="${Study.escapeHtml(it.name)} ${rar.label}${equipped ? ' 착용 중' : ' 보유 중'}">${gearArtHtml(it)}${equipped ? '<span class="slot-badge slot-badge-on">✓</span>' : ''}</button>`;
      }).join('');
      const gearEmpty = Math.max(0, 10 - gearItems.length);
      let gearDetailHtml = '';
      if (gearSel) {
        const it = gearSel;
        const equipped = gear.equipped[it.slot] === it.id;
        const rar = Gear.RARITIES[it.rarity];
        gearDetailHtml = `
        <div class="bag-selected-label">${Study.escapeHtml(it.name)}</div>
        <div class="bag-detail">
          <div class="bag-detail-art">${gearArtHtml(it, 'item-art-lg')}</div>
          <div class="bag-detail-main">
            <div class="bag-detail-name"><strong>${Study.escapeHtml(it.name)}</strong><span class="gear-rarity" style="color:${rar.color}">${rar.label}</span></div>
            <div class="bag-detail-actions"><button type="button" class="shop-btn ${equipped ? 'unequip' : 'equip'}" data-gear-action="equip" data-id="${it.id}">${equipped ? '착용 중 · 해제' : '착용하기'}</button></div>
          </div>
        </div>`;
      } else {
        gearDetailHtml = `<div class="quest-empty-row">이 부위 보유 아이템이 없어요.</div><div class="bag-detail-actions"><button type="button" class="mini-pill-btn btn-goto-shop" data-shop-id="${gearShopId}">${ico('compass')} ${isWeaponSlot ? '무기 가게' : '옷가게'}에서 사기</button></div>`;
      }
      gearHtml = `
      <div class="phone-section-label" id="hero-wardrobe">🧍 주인공 옷장 · 장비 (보유 ${gear.owned.length}개 · ${Object.keys(gear.equipped).length}/7 착용)</div>
      <div class="gear-slot-row">${Gear.SLOTS.map(slotBtn).join('')}</div>
      <div class="bag-panel">
        <div class="bag-grid">${gearSlotsHtml}${'<span class="bag-slot bag-slot-empty" aria-hidden="true"></span>'.repeat(gearEmpty)}</div>
        ${gearDetailHtml}
      </div>`;
    } else {
      // Cycle 557: never render the hero wardrobe silently missing —
      // a labelled placeholder beats "펫 옷장만 보여".
      gearHtml = `
      <div class="phone-section-label" id="hero-wardrobe">🧍 주인공 옷장 · 장비</div>
      <div class="quest-empty-row">주인공 옷장을 불러오는 중…</div>`;
    }
    phoneBody.innerHTML = `
      <div class="cat-chip-bar wardrobe-jump-bar">
        <button type="button" class="cat-chip" data-wardrobe-jump="hero-wardrobe">🧍 주인공 옷장</button>
        <button type="button" class="cat-chip" data-wardrobe-jump="pet-wardrobe">${ico('paw')} 펫 옷장</button>
      </div>
      ${gearHtml}
      <div class="shiba-stage">
        <div id="shiba-preview-box">${Study.renderShibaAvatarHtml(112, 'bounce-in')}</div>
        <div class="shiba-stage-info">
          <strong>${ico('dog')} ${Study.escapeHtml(activeChar.name)} <span class="shiba-stage-lv">LV.${p.level} · ${Study.escapeHtml(Study.getLevelTitle(p.level))}</span></strong>
          <div class="shiba-stat-chips">
            <span>${ico('paw')} ${p.stamps}</span>
            <span>¥${p.yen.toLocaleString()}</span>
            <span>${ico('snowflake')} 스트릭 보호권 ${p.streakFreezes}개</span>
            ${(() => { const b = Study.getPetBond ? Study.getPetBond() : null; return b ? `<span>♥ 유대 Lv.${b.level}${b.nextAt ? ` · 다음까지 ${b.toNext}pt` : ' · MAX'}</span>` : ''; })()}
            ${(() => { const pur = Study.getPurification ? Study.getPurification() : null; return pur ? `<span>${ico('star')} 정화 ${pur.tier > 0 ? pur.tier + '단계' : pur.pct + '%'}</span>` : ''; })()}
          </div>
          <div class="shiba-stage-actions">
            <button type="button" id="btn-feed-pet" class="mini-pill-btn">${ico('paw')} 간식 급여</button>
            <button type="button" id="btn-buy-freeze" class="mini-pill-btn" aria-label="스트릭 보호권 구매, 스탬프 3개" ${p.stamps < 3 ? 'disabled' : ''}>${ico('snowflake')} ${streakFreezeArmAt && performance.now() - streakFreezeArmAt <= 6000 ? '정말 보호권 구매' : '스트릭 보호권'} (${ico('paw')} 3)</button>
            <button type="button" id="btn-offering-stamp" class="mini-pill-btn" ${p.stamps < (Study.OFFERING?.stamps ?? 20) ? 'disabled' : ''}>${offeringArm.currency === 'stamp' && performance.now() - offeringArm.at <= 6000 ? '정말 공물' : '공물'} (${ico('paw')} 20)</button>
            <button type="button" id="btn-offering-yen" class="mini-pill-btn" ${p.yen < (Study.OFFERING?.yen ?? 20000) ? 'disabled' : ''}>${offeringArm.currency === 'yen' && performance.now() - offeringArm.at <= 6000 ? '정말 공물 (¥20,000)' : '공물 (¥20,000)'}</button>
          </div>
        </div>
      </div>
      ${(() => { const g = Study.getLevelGuide ? Study.getLevelGuide() : null; if (!g) return ''; return `
      ${collapsibleGuideHtml('star', '레벨 안내', 'level-guide-summary', `Lv.${g.level} ${Study.escapeHtml(g.title)} · 누적 XP ${g.xp.toLocaleString()}${g.isMax ? ' · 최고 레벨' : ` · 다음 레벨까지 XP ${g.toNext} (${g.progressPct}%)`}`, `
      ${g.rows.map((x) => `<div class="level-guide-row"><span class="bond-row-main">${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>${Study.escapeHtml(x.amount)}</strong></div>`).join('')}`)}`; })()}
      ${(() => { const g = Study.getXpGuide ? Study.getXpGuide() : null; if (!g) return ''; return `
      ${collapsibleGuideHtml('bolt', 'XP 안내', 'xp-guide-summary', `Lv.${g.level} ${Study.escapeHtml(g.title)} · 누적 XP ${g.xp.toLocaleString()}${g.isMax ? ' · 최고 레벨' : ` · 다음 레벨까지 XP ${g.toNext}`}<br>오늘의 단어 + 일일 퀘스트 루틴만으로 하루 +${g.routineXp} XP${g.isMax ? '' : ` · 루틴만으로 약 ${g.routineDays}일`}`, `
      ${g.earn.map((x) => `<div class="xp-earn-row"><span class="bond-row-main">${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>${Study.escapeHtml(x.amount)}</strong></div>`).join('')}`)}`; })()}
      ${(() => { const g = Study.getStampGuide ? Study.getStampGuide() : null; if (!g) return ''; return `
      ${collapsibleGuideHtml('paw', '스탬프 안내', 'stamp-guide-summary', `보유 스탬프 ${g.stamps}개 · 코스튬 ${g.costumeOwned}/${g.costumeTotal} 보유${g.costumeUnowned ? ` · 미보유 전부 ${g.costumeUnownedCost}개` : ' · 전부 보유'}<br>보호권 ${g.freezeCost}개${g.canAffordFreeze ? ' 구매 가능' : ' 부족해요'} · 공물 ${g.offering.stamps}개${g.canAffordOffering ? ' 봉헌 가능' : ' 부족해요'}${g.gear ? ` · 주인공 패션 ${g.gear.owned}/${g.gear.total} 보유` : ''}`, `
      ${g.earn.map((x) => `<div class="stamp-earn-row"><span class="bond-row-main">${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>${Study.escapeHtml(x.amount)}</strong></div>`).join('')}
      ${g.spend.map((x) => `<div class="stamp-spend-row"><span class="bond-row-main">쓰기 · ${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>${Study.escapeHtml(x.amount)}</strong></div>`).join('')}`)}`; })()}
      ${(() => { const g = Study.getYenGuide ? Study.getYenGuide() : null; if (!g) return ''; return `
      ${collapsibleGuideHtml(null, '¥ 엔(¥) 안내', 'yen-guide-summary', `보유 ¥${g.yen.toLocaleString()} · 코스튬 ${g.costumeOwned}/${g.costumeTotal} 보유${g.costumeUnowned ? ` · 미보유 전부 ¥${g.costumeUnownedYen.toLocaleString()}` : ' · 전부 보유'}<br>${g.nextWeaponTier ? `다음 무기 T${g.nextWeaponTier.tier} 제련 ¥${g.nextWeaponTier.yenCost.toLocaleString()}까지 ¥${g.nextWeaponTier.short.toLocaleString()} 부족` : '무기 제련 전부 가능'} · 공물 ¥${g.offering.yen.toLocaleString()}${g.canAffordOffering ? ' 봉헌 가능' : ' 부족해요'} · 지금 사망 치료비 ¥${g.deathFee.toLocaleString()}${g.gear ? ` · 주인공 패션 ${g.gear.owned}/${g.gear.total} 보유` : ''}`, `
      ${g.earn.map((x) => `<div class="yen-earn-row"><span class="bond-row-main">${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>${Study.escapeHtml(x.amount)}</strong></div>`).join('')}
      ${g.spend.map((x) => `<div class="yen-spend-row"><span class="bond-row-main">쓰기 · ${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>${Study.escapeHtml(x.amount)}</strong></div>`).join('')}`)}`; })()}
      ${(() => { const g = Study.getStreakGuide ? Study.getStreakGuide() : null; if (!g) return ''; const stateNote = { new: '아직 학습 기록이 없어요', today: '오늘 학습 완료 · 기록 유지 중', yesterday: '어제 학습했어요 · 오늘 학습하면 이어져요', 'freeze-cover': '하루 쉬었어요 · 오늘 학습하면 보호권 1개로 기록이 지켜져요', 'repair-available': '기록이 끊길 위기예요 · 학습하면 복구 퀘스트가 시작돼요', reset: '기록이 끊겼어요 · 학습하면 1일부터 다시 시작해요', repair: g.broken ? `복구 퀘스트 진행 중 · 복습 ${g.broken.left}회 더 하면 ${g.broken.previousDays}일 기록 복구` : '' }[g.state] || ''; return `
      ${collapsibleGuideHtml('snowflake', '학습 스트릭 안내', 'streak-guide-summary', `연속 학습 ${g.streakDays}일 · 보호권 ${g.freezes}개 · ${stateNote}<br>보호권 구매 스탬프 ${g.stamps}/${g.freezeCost}개${g.canAffordFreeze ? '' : ' · 부족해요'}`, `
      ${g.rules.map((x) => `<div class="streak-rule-row"><span class="bond-row-main">${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span></div>`).join('')}`)}`; })()}
      ${(() => { const g = Study.getPurificationGuide ? Study.getPurificationGuide() : null; if (!g) return ''; return `
      ${collapsibleGuideHtml('star', '시부야 정화 안내', 'pur-guide-summary', `누적 정화 ${g.total} · ${g.tier > 0 ? `정화 ${g.tier}단계 (${g.progress}/${g.tierPoints})` : `${g.pct}%`} · 다음 단계까지 ${g.nextIn}<br>단계 달성 보상 스탬프 +${g.tierReward.stamps} · ¥${g.tierReward.yen.toLocaleString()} · 공물 스탬프 ${g.stamps}/${g.offering.stamps}개 · ¥${g.yen.toLocaleString()}/¥${g.offering.yen.toLocaleString()}`, `
      ${g.gains.map((x) => `<div class="pur-gain-row"><span class="bond-row-main">${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>${Study.escapeHtml(x.amount)}</strong></div>`).join('')}`)}`; })()}
      ${(() => { const g = Study.getPetBondGuide ? Study.getPetBondGuide() : null; if (!g) return ''; return `
      ${collapsibleGuideHtml(null, `♥ ${Study.escapeHtml(activeChar.name)} 유대 안내`, 'bond-guide-summary', `유대 Lv.${g.level} · ${g.pts}pt${g.nextAt ? ` · 다음 레벨(${g.nextAt}pt)까지 ${g.toNext}pt` : ' · MAX'} · 급여 ${g.feeds}회 · 학습 대화 ${g.talks}회<br>품종마다 유대가 따로 쌓여요 · 오늘 학습 대화 유대 ${g.talkLeft}/${g.talkMax}pt 남음`, `
      ${g.gains.map((x) => `<div class="bond-gain-row"><span class="bond-row-main">${Study.escapeHtml(x.label)} <span>(${Study.escapeHtml(x.note)})</span></span><strong>+${x.pts}pt</strong></div>`).join('')}
      ${g.benefits.map((x) => `<div class="bond-benefit-row${x.active ? '' : ' locked'}"><span class="bond-row-main">Lv.${x.level} ${Study.escapeHtml(x.label)}</span><span>${x.active ? '적용 중' : `${g.thresholds[x.level - 1]}pt 필요`}</span></div>`).join('')}`)}`; })()}
      ${(() => { const g = Study.getPetSkillGuide ? Study.getPetSkillGuide() : null; if (!g) return ''; return `
      ${collapsibleGuideHtml('paw', '품종 스킬 안내', 'pet-skill-summary', `현재 공격력 ${g.atk} 기준 예상 피해 · 명령 공격(R 키·펫 버튼) 쿨다운 ${g.commandCdSec}초 · 사거리 ${g.commandRange}m · 자동 공격 사거리 ${g.autoRange}m<br>간식 버프 중 피해 +${g.feedBuffPct}% · 유대 Lv.4부터 기절·회복·¥ 효과 +50% · Lv.6 ★ 스킬 · 럭키 ¥ 하루 20회`, `
      ${g.rows.map((x) => `<div class="pet-skill-row${x.active ? ' active' : ''}"><span class="bond-row-main">${Study.escapeHtml(x.name)} ${Study.escapeHtml(x.skillKo)}(${Study.escapeHtml(x.skillJa)}) · 유대 Lv.${x.bondLevel} <span>(피해 ×${x.dmgMult} · 자동 약 ${x.autoDmg} · 명령 약 ${x.commandDmg} · 기절 ${x.stunSec}초${x.healHp ? ` · 회복 ${x.healHp}` : ''}${x.bonusYen ? ` · ¥+${x.bonusYen}` : ''} · 자동 주기 ${x.autoIntervalSec}초)</span></span><strong>${x.active ? '선택 중' : ''}</strong></div>`).join('')}`)}`; })()}
      <div class="phone-section-label">${ico('paw')} 마스코트 강아지 선택 (4종)</div>
      <div class="char-pick-grid">${charCardsHtml}</div>
      <div class="phone-section-label" id="pet-wardrobe">${ico('bag')} 펫 옷장 · ${Study.escapeHtml(activeChar.name)} 코스튬 (${p.wardrobe.owned.length}/${Study.db.wardrobe.length})</div>
      <div class="slot-section-head"><span>착용 중 ${equippedIds.length}/5</span><button type="button" class="mini-pill-btn btn-goto-shop" data-shop-id="shop_109">${ico('compass')} 옷가게</button></div>
      ${costumeChipsHtml}
      ${costumeVisible.length ? itemsHtml
        : '<div class="quest-empty-row costume-filter-empty">이 슬롯·상태에 맞는 코스튬이 없어요. 다른 칩을 골라보세요.</div>'}
    `;

    // Cycle 723: the pet quick-menu wardrobe button opens this tab
    // on pointerdown, so the opening tap's click could land on a
    // consequential button rendered under the finger -- feeding
    // (snack consumed, phone closed), arming the streak-freeze /
    // offering two-tap spends (the player's first real tap then
    // confirms), switching mascot, or toggling equipped gear.
    // Guard those actions like shop 685; filter chips and slot
    // selects stay instant.
    const shibaRenderedAt = performance.now(); // cycle 723
    phoneBody.querySelectorAll('[data-wardrobe-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = phoneBody.querySelector('#' + btn.dataset.wardrobeJump);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        Sound.ui();
      });
    });

    phoneBody.querySelectorAll('.char-pick-card').forEach((btn) => {
      const ghostGuard = bindQuizOptionGhostGuard(btn, shibaRenderedAt);
      btn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 723
        const cid = btn.dataset.cid;
        if (cid === activeChar.id) return;
        if (Study.setActiveCharacter && Study.setActiveCharacter(cid)) {
          const picked = Study.getActiveCharacter();
          Sound.reward();
          toast(`마스코트가 ${picked.name}(으)로 변경되었습니다!`);
          renderShibaTab();
        }
      });
    });

    // Cycle 611: the buff guide sent players to the wardrobe tab to
    // feed the pet, but that tab had no feed control at all. Put the
    // action where the guide points (the outfit tab), closing the
    // phone first so the feeding toast/VFX are visible in-world.
    const feedPetBtn = phoneBody.querySelector('#btn-feed-pet');
    if (feedPetBtn) {
      const ghostGuard = bindQuizOptionGhostGuard(feedPetBtn, shibaRenderedAt);
      feedPetBtn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 723
      if (window.KotobaGame && window.KotobaGame.closePhone) window.KotobaGame.closePhone();
      if (window.KotobaGame && window.KotobaGame.triggerPetFeed) window.KotobaGame.triggerPetFeed();
      });
    }

    const btnBuyFreeze = phoneBody.querySelector('#btn-buy-freeze');
    const freezeGhostGuard = bindQuizOptionGhostGuard(btnBuyFreeze, shibaRenderedAt);
    btnBuyFreeze.addEventListener('click', (e) => {
      if (!freezeGhostGuard(e)) return; // cycle 723
      // Cycle 695: the freeze button sits between pet feeding and
      // the offering buttons, and repeated taps drained 3 stamps
      // each with no inventory cap. Arm first, confirm after the
      // dwell (687-694 parity); the arm expires in 6s.
      if (!streakFreezeArmAt
        || performance.now() - streakFreezeArmAt > 6000) {
        streakFreezeArmAt = performance.now();
        Sound.ui();
        renderShibaTab();
        scheduleConfirmArmLabelRestore(() =>
          phoneBody.querySelector("#btn-buy-freeze"), btnBuyFreeze.innerHTML);
        return;
      }
      if (!confirmTapAllowed(streakFreezeArmAt, performance.now())) return; // cycle 695
      streakFreezeArmAt = 0;
      const res = Study.buyStreakFreeze();
      if (!res.ok) Sound.hit(); // cycle 484: success celebrates on phone close
      toast(res.msg);
      renderShibaTab();
    });

    // Cycle 38: repeatable endgame sink (stamps/yen -> purification).
    // Cycle 690: the offering buttons sit next to the 3-stamp
    // streak-freeze button, so one mistap irreversibly spent
    // 20 stamps or ¥20,000. Arm first, confirm after the dwell
    // (687-689 parity).
    [['#btn-offering-stamp', 'stamp'], ['#btn-offering-yen', 'yen']].forEach(([sel, cur]) => {
      const btn = phoneBody.querySelector(sel);
      if (!btn || !Study.buyPurificationOffering) return;
      const ghostGuard = bindQuizOptionGhostGuard(btn, shibaRenderedAt);
      btn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 723
        if (offeringArm.currency !== cur
          || performance.now() - offeringArm.at > 6000) {
          offeringArm = { currency: cur, at: performance.now() };
          Sound.ui();
          renderShibaTab();
          scheduleConfirmArmLabelRestore(() =>
            phoneBody.querySelector(sel), btn.innerHTML);
          return;
        }
        if (!confirmTapAllowed(offeringArm.at, performance.now())) return; // cycle 690
        offeringArm = { currency: '', at: 0 };
        const res = Study.buyPurificationOffering(cur);
        if (!res.ok) Sound.hit(); // cycle 484: success celebrates on phone close
        toast(res.msg);
        renderShibaTab();
      });
    });

    // Cycle 166: costume shop slot/state filter chips.
    phoneBody.querySelectorAll('.costume-slot-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        costumeSlotFilter = btn.dataset.costumeSlot || 'all';
        Sound.ui();
        renderShibaTab();
      });
    });
    phoneBody.querySelectorAll('.costume-state-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        costumeStateFilter = btn.dataset.costumeState || 'all';
        Sound.ui();
        renderShibaTab();
      });
    });

    phoneBody.querySelectorAll('[data-costume-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        costumeSelectedId = btn.dataset.costumeItem;
        Sound.ui();
        renderShibaTab();
      });
    });
    phoneBody.querySelectorAll('[data-gear-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gearSelectedId = btn.dataset.gearItem;
        Sound.ui();
        renderShibaTab();
      });
    });
    phoneBody.querySelectorAll('.gear-slot-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        gearSlotFilter = btn.dataset.gearSlot || 'head';
        Sound.ui();
        renderShibaTab();
      });
    });
    phoneBody.querySelectorAll('[data-gear-action="equip"]').forEach((btn) => {
      const ghostGuard = bindQuizOptionGhostGuard(btn, shibaRenderedAt);
      btn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 723
        Study.toggleAvatarGear(btn.dataset.id);
        Sound.ui();
        renderShibaTab();
      });
    });

    phoneBody.querySelectorAll('.shop-btn[data-action="equip"]').forEach((btn) => {
      const ghostGuard = bindQuizOptionGhostGuard(btn, shibaRenderedAt);
      btn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 723
        Study.toggleEquipItem(btn.dataset.id);
        Sound.ui();
        renderShibaTab();
      });
    });

    phoneBody.querySelectorAll('.btn-goto-shop').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigateToShop(btn.dataset.shopId, 'phone');
      });
    });
  }

  // --- TAB 6: LEVEL TEST & SETTINGS ---
  function renderTestSettingsTab() {
    // Cycle 716: option taps re-render the whole tab; keep the
    // expanded setting row and scroll (easy-weekday multi-toggle).
    const detailsSnap = captureOpenDetails(phoneBody);
    const p = Study.profile;
    const lt = p.levelTestResult;
    // Cycle 131: history guide — trend, per-domain totals, weakest
    // domain, and honest reward label (full reward once a day).
    const guide = Study.getLevelTestGuide ? Study.getLevelTestGuide() : null;
    const fmtDay = (iso) => {
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}/${d.getDate()}`;
    };
    const deltaText = guide && guide.delta !== null
      ? ` · 지난 진단 대비 ${guide.delta >= 0 ? '+' : ''}${guide.delta}%p` : '';
    const guideHtml = guide && guide.attempts ? `
        <p class="card-ex lt-guide-summary">진단 ${guide.attempts}회 · 최고 가중 ${guide.bestWeightedPct}% · 최근 ${guide.latest.weightedPct}% (${fmtDay(guide.latest.takenAt)})${deltaText}</p>
        ${Object.values(guide.domains).filter((d) => d.total).map((d) => `
        <div class="lt-domain-row"><span>${d.label}</span><span class="lt-bar-track lt-domain-bar"><span class="lt-bar-fill" style="--p:${(d.rate || 0).toFixed(4)}"></span></span><span>${d.correct}/${d.total}</span></div>`).join('')}
        ${guide.weakest ? `<p class="card-ex lt-guide-weak">가장 약한 영역은 ${guide.weakest.label}예요. ${guide.weakest.tip}</p>` : ''}
        ${guide.history.map((h) => `<div class="lt-history-row"><span>${fmtDay(h.takenAt)}</span><span class="lt-history-rank">${Study.escapeHtml(h.rank)}</span><span>${h.score}/${h.total} · ${h.weightedPct}%</span></div>`).join('')}
    ` : '';
    const rewardNote = guide && guide.fullLeft <= 0
      ? '오늘 전액 보상은 이미 받았어요. 재응시는 감쇠 보상 +5 XP(하루 5회까지)예요.'
      : '오늘 첫 진단은 전액 보상(XP·스탬프·¥)을 받아요.';
    // Cycle 154: overall completion — every denominator in one
    // place with the closest-to-done category. RPG-side counts are
    // read (never written) from live state or its stored copy.
    const completionHtml = (() => {
      if (!Study.getCompletionGuide) return '';
      let rpg = {};
      try {
        if (window.KotobaRpg && window.KotobaRpg.state) rpg = window.KotobaRpg.state;
        else {
          const raw = localStorage.getItem('kotoba_shibuya_rpg_v1');
          rpg = raw ? (JSON.parse(raw) || {}) : {};
        }
      } catch (e) { rpg = {}; }
      const quests = (window.KotobaRpgData && window.KotobaRpgData.QUESTS) || [];
      const chainOf = {};
      quests.forEach((q) => { if (q && q.id) chainOf[q.id] = q.chain; });
      let mainDone = 0, sideDone = 0;
      (Array.isArray(rpg.completedQuests) ? rpg.completedQuests : []).forEach((id) => {
        if (chainOf[id] === 'main') mainDone++;
        else if (chainOf[id] === 'side') sideDone++;
      });
      if (rpg.endingSeen === true || (rpg.ngPlus && rpg.ngPlus.cycle > 0)) {
        mainDone = Math.max(mainDone, 8);
      }
      const ach = window.KotobaAchievements ? window.KotobaAchievements.getSummary() : null;
      // Cycle 655: village-dungeon species share state.mobDex with
      // the base 22-monster dex, so the raw key count showed 22/22
      // complete from village kills alone. Count dex species only
      // (live getMobDex, else filter the stored copy by roster).
      const mobdexFound = (() => {
        try {
          if (window.KotobaRpg && window.KotobaRpg.getMobDex) {
            return window.KotobaRpg.getMobDex().found;
          }
          const monsters = window.KotobaRpgData && window.KotobaRpgData.MONSTERS;
          const entries = (rpg.mobDex && typeof rpg.mobDex === 'object')
            ? rpg.mobDex : {};
          if (monsters) {
            return Object.keys(monsters).filter((id) => !!entries[id]).length;
          }
          return Object.keys(entries).length;
        } catch (e) { return 0; }
      })();
      const g = Study.getCompletionGuide({
        mobdex: mobdexFound,
        stamps: rpg.stamps ? Object.keys(rpg.stamps).length : 0,
        weapons: Array.isArray(rpg.ownedWeapons) ? rpg.ownedWeapons.length : 0,
        mainQuests: mainDone,
        mainQuestsTotal: quests.filter((q) => q.chain === 'main').length || 8,
        sideQuests: sideDone,
        sideQuestsTotal: quests.filter((q) => q.chain === 'side').length || 18,
        elevators: Array.isArray(rpg.unlockedElevators) ? rpg.unlockedElevators.length : 0,
        achievementTiers: ach ? ach.tierSum : 0,
        achievementTiersTotal: ach ? ach.tierTotal : 99,
      });
      const rows = g.categories.map((c) => `
        <div class="lt-domain-row completion-row"><span>${Study.escapeHtml(c.label)}</span><span class="lt-bar-track lt-domain-bar"><span class="lt-bar-fill" style="--p:${(c.done / c.total).toFixed(4)}"></span></span><span>${c.done}/${c.total} · ${c.pct}%${c.complete ? ' 완료' : ''}</span></div>`).join('');
      return `
        <p class="card-ex completion-guide-summary">전체 완성도 ${g.overallPct}% (${g.done.toLocaleString()}/${g.total.toLocaleString()}) · 완성한 분류 ${g.completeCount}/${g.categoryCount}${g.nearest ? ` · 가장 가까운 완성은 ${Study.escapeHtml(g.nearest.label)} (${g.nearest.remaining}개 남음)` : ' · 모든 분류 완성!'}</p>
        ${rows}`;
    })();
    // Cycle 503 (UI overhaul stage 13): settings as compact tap
    // rows with the current value on the row; controls and the
    // explanation live in the fold.
    const retentionVal = Study.normalizeFsrsRetention
      ? Study.normalizeFsrsRetention(p.fsrsRetention) : 0.9;
    const newLimitVal = Study.normalizeNewCardDailyLimit
      ? Study.normalizeNewCardDailyLimit(p.newCardDailyLimit) : 10;
    const sessionVal = Study.normalizeReviewSessionSize
      ? Study.normalizeReviewSessionSize(p.reviewSessionSize) : 10;
    const easyDays = Study.normalizeEasyWeekdays
      ? Study.normalizeEasyWeekdays(p.easyWeekdays) : [];
    const easyLabel = !easyDays.length ? '없음'
      : easyDays.length <= 2
        ? easyDays.map((d) => ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][d]).join('·')
        : `${easyDays.length}개`;
    const settingSummary = (icon, title, value) => `<summary class="quest-row setting-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico(icon)} ${title}</strong></span><span class="mini-tag">${value}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>`;
    phoneBody.innerHTML = `
     <div class="test-stack">
      <details class="setting-row-wrap leveltest-row-wrap">
        <summary class="quest-row setting-row leveltest-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('bolt')} 1분 일본어 실전 감각 테스트</strong></span><span class="mini-tag gold">${lt ? `최근 ${Study.escapeHtml(lt.rank)} (${lt.score}/${lt.total})` : '10문제'}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
        <div class="forge-row-detail">
        <button type="button" id="btn-phone-leveltest" class="btn-primary-sm">${ico('bolt')} 지금 테스트 시작${guide && guide.fullLeft <= 0 ? ' (감쇠 보상 +5 XP)' : ''}</button>
        <div class="card-ex" style="margin:8px 0 10px">경어·헷갈리는 문법·관용구·주제 단어 10문제로 내 실력을 진단하고 시부야 난이도를 맞춤 설정합니다.</div>${guideHtml}<p class="card-ex lt-guide-reward">${rewardNote}</p>
        </div>
      </details>

      <details class="setting-row-wrap">
        ${settingSummary('target', '목표 JLPT 난이도', `${p.jlptLevel}`)}
        <div class="forge-row-detail">
        <div class="jlpt-select-row">
          ${['N5', 'N4', 'N3', 'N2'].map((lv) => `<button type="button" class="tool-pill-btn jlpt-opt ${p.jlptLevel === lv ? 'active' : ''}" data-lv="${lv}">${lv}</button>`).join('')}
        </div>
        </div>
      </details>

      <details class="setting-row-wrap">
        ${settingSummary('repeat', '목표 기억률', `${Math.round(retentionVal * 100)}%`)}
        <div class="forge-row-detail">
        <div class="jlpt-select-row">
          ${[[0.85, '85% 여유'], [0.9, '90% 기본'], [0.95, '95% 꼼꼼']].map(([v, label]) => `<button type="button" class="tool-pill-btn retention-opt ${(Study.normalizeFsrsRetention ? Study.normalizeFsrsRetention(p.fsrsRetention) : 0.9) === v ? 'active' : ''}" data-retention="${v}" aria-pressed="${(Study.normalizeFsrsRetention ? Study.normalizeFsrsRetention(p.fsrsRetention) : 0.9) === v}">${label}</button>`).join('')}
        </div>
        <p class="card-ex" style="margin:6px 0 0">복습할 때 기억나길 바라는 비율이에요. 높일수록 간격이 짧아져 자주 만나고, 낮추면 간격이 길어져 복습량이 줄어요. 이미 잡힌 예정일은 바뀌지 않고 다음 복습부터 반영돼요.</p>
        </div>
      </details>

      <details class="setting-row-wrap">
        ${settingSummary('star', '하루 신규 단어', `${newLimitVal}개`)}
        <div class="forge-row-detail">
        <div class="jlpt-select-row">
          ${[[5, '5개 여유'], [10, '10개 기본'], [20, '20개 집중']].map(([v, label]) => `<button type="button" class="tool-pill-btn newlimit-opt ${(Study.normalizeNewCardDailyLimit ? Study.normalizeNewCardDailyLimit(p.newCardDailyLimit) : 10) === v ? 'active' : ''}" data-newlimit="${v}" aria-pressed="${(Study.normalizeNewCardDailyLimit ? Study.normalizeNewCardDailyLimit(p.newCardDailyLimit) : 10) === v}">${label}</button>`).join('')}
        </div>
        <p class="card-ex" style="margin:6px 0 0">대기 중인 새 단어가 하루에 복습 덱으로 들어오는 최대 개수예요. 늘리면 오늘 바로 더 들어오고, 줄여도 이미 들어온 단어는 그대로예요. 다음 주 복습이 몰려 있으면 자동으로 천천히 들어와요.</p>
        </div>
      </details>

      <details class="setting-row-wrap">
        ${settingSummary('repeat', '복습 세션 크기', `${sessionVal}개`)}
        <div class="forge-row-detail">
        <div class="jlpt-select-row">
          ${[[5, '5개 가볍게'], [10, '10개 기본'], [20, '20개 집중']].map(([v, label]) => `<button type="button" class="tool-pill-btn sessionsize-opt ${(Study.normalizeReviewSessionSize ? Study.normalizeReviewSessionSize(p.reviewSessionSize) : 10) === v ? 'active' : ''}" data-sessionsize="${v}" aria-pressed="${(Study.normalizeReviewSessionSize ? Study.normalizeReviewSessionSize(p.reviewSessionSize) : 10) === v}">${label}</button>`).join('')}
        </div>
        <p class="card-ex" style="margin:6px 0 0">한 번의 복습 세션에서 만나는 카드 수예요. 짧게 자주 하고 싶으면 5개, 쌓인 복습을 한 번에 줄이고 싶으면 20개가 좋아요. 다음 세션부터 반영돼요.</p>
        </div>
      </details>

      <details class="setting-row-wrap">
        ${settingSummary('moon', '쉬는 요일', `${easyLabel}`)}
        <div class="forge-row-detail">
        <div class="jlpt-select-row">
          ${['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'].map((label, d) => `<button type="button" class="tool-pill-btn easyday-opt ${(Study.normalizeEasyWeekdays ? Study.normalizeEasyWeekdays(p.easyWeekdays) : []).includes(d) ? 'active' : ''}" data-easyday="${d}" aria-pressed="${(Study.normalizeEasyWeekdays ? Study.normalizeEasyWeekdays(p.easyWeekdays) : []).includes(d)}">${label}</button>`).join('')}
        </div>
        <p class="card-ex" style="margin:6px 0 0">쉬는 요일을 골라두면 새 복습 예정일이 가능한 한 그 요일을 피해 잡혀요. 이미 잡힌 예정일은 바뀌지 않고 다음 복습부터 반영돼요.</p>
        </div>
      </details>

      <details class="setting-row-wrap"${postponeArmed.days && postponeArmed.until > Date.now() ? ' open' : ''}>
        ${settingSummary('moon', '복습 일정 미루기', `${(Study.getPostponePreview ? Study.getPostponePreview(1).count : 0)}장`)}
        <div class="forge-row-detail">
        <div class="jlpt-select-row">
          ${[1, 3, 7].map((d) => `<button type="button" class="tool-pill-btn postpone-opt" data-postpone="${d}">${postponeArmed.days === d && postponeArmed.until > Date.now() ? `정말 +${d}일 미룰까요?` : `+${d}일 미루기`}</button>`).join('')}
        </div>
        <p class="card-ex" style="margin:6px 0 0">여행이나 바쁜 주에 쉬어도 복귀 날 예정 복습이 한꺼번에 쌓이지 않게, 예정 카드 ${(Study.getPostponePreview ? Study.getPostponePreview(1).count : 0)}장의 예정일을 통째로 뒤로 옮겨요. 학습 단계 카드와 대기 중인 새 단어는 그대로고, 간격 자체는 바뀌지 않아요. 두 번 눌러야 실행돼요.</p>
        </div>
      </details>

      <details class="setting-row-wrap">
        <summary class="quest-row setting-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('chart')} 내 시부야 학습 통계</strong><span>연속 학습 ${p.streakDays}일</span></span><span class="mini-tag">${p.xp} XP</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
        <div class="forge-row-detail">
        <div class="stats-grid">
          <div><span>누적 XP</span><strong>${p.xp}</strong></div>
          <div><span>연속 학습</span><strong>${ico('flame')} ${p.streakDays}일</strong></div>
          <div><span>복습 덱</span><strong>${Study.getAllDeckWords().length}단어</strong></div>
          <div><span>완료 경어</span><strong>${p.completed.keigo.length} / ${Study.db.keigo.length}</strong></div>
          <div><span>완료 일기</span><strong>${p.completed.diaries.length} / ${Study.db.diaries.length}</strong></div>
          <div><span>완료 애니</span><strong>${p.completed.quotes.length} / ${Study.db.animeQuotes.length}</strong></div>
          <div><span>완료 문법</span><strong>${(p.completed.grammar || []).length} / ${Study.db.grammar.length}</strong></div>
          <div><span>완료 관용구</span><strong>${(p.completed.idioms || []).length} / ${Study.db.idioms.length}</strong></div>
        </div>
        ${completionHtml}
        </div>
      </details>
     </div>
    `;

    restoreOpenDetails(phoneBody, detailsSnap); // cycle 716
    phoneBody.querySelector('#btn-phone-leveltest').addEventListener('click', () => {
      window.KotobaGame.closePhone();
      openLevelTest();
    });

    phoneBody.querySelectorAll('.jlpt-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        Study.profile.jlptLevel = btn.dataset.lv;
        Study.saveProfile();
        Sound.ui();
        toast(`목표 난이도가 JLPT ${btn.dataset.lv}로 설정되었습니다!`);
        renderTestSettingsTab();
      });
    });

    phoneBody.querySelectorAll('.newlimit-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = Study.setNewCardDailyLimit
          ? Study.setNewCardDailyLimit(Number(btn.dataset.newlimit)) : 10;
        Sound.ui();
        toast(`하루 신규 단어가 ${v}개로 설정됐어요.`);
        renderTestSettingsTab();
      });
    });

    phoneBody.querySelectorAll('.sessionsize-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = Study.setReviewSessionSize
          ? Study.setReviewSessionSize(Number(btn.dataset.sessionsize)) : 10;
        Sound.ui();
        toast(`복습 세션 크기가 ${v}개로 설정됐어요.`);
        renderTestSettingsTab();
      });
    });

    phoneBody.querySelectorAll('.easyday-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.easyday);
        const cur = Study.normalizeEasyWeekdays
          ? Study.normalizeEasyWeekdays(Study.profile.easyWeekdays) : [];
        const next = cur.includes(d)
          ? cur.filter((x) => x !== d) : [...cur, d];
        const v = Study.setEasyWeekdays ? Study.setEasyWeekdays(next) : [];
        Sound.ui();
        toast(v.length
          ? `쉬는 요일이 ${v.length}개로 설정됐어요. 다음 복습부터 예정일이 그 요일을 피해요.`
          : '쉬는 요일 설정을 해제했어요.');
        renderTestSettingsTab();
      });
    });

    phoneBody.querySelectorAll('.retention-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = Study.setFsrsRetention
          ? Study.setFsrsRetention(Number(btn.dataset.retention)) : 0.9;
        Sound.ui();
        toast(`목표 기억률이 ${Math.round(v * 100)}%로 설정됐어요. 다음 복습부터 간격에 반영돼요.`);
        renderTestSettingsTab();
      });
    });

    phoneBody.querySelectorAll('.postpone-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.postpone);
        if (postponeArmed.days !== d || postponeArmed.until <= Date.now()) {
          postponeArmed = { days: d, until: Date.now() + 8000, at: performance.now() }; // cycle 686
          Sound.ui();
          renderTestSettingsTab();
          scheduleConfirmArmLabelRestore(() =>
            [...phoneBody.querySelectorAll(".postpone-opt")]
              .find((x) => Number(x.dataset.postpone) === d),
            btn.innerHTML, 8100);
          return;
        }
        if (!confirmTapAllowed(postponeArmed.at, performance.now())) return; // cycle 686
        postponeArmed = { days: 0, until: 0, at: 0 };
        const r = Study.postponeReviews ? Study.postponeReviews(d)
          : { shifted: 0 };
        Sound.ui();
        toast(r.shifted > 0
          ? `예정 복습 ${r.shifted}장을 ${d}일 미뤘어요.`
          : '미룰 예정 복습이 없어요.');
        renderTestSettingsTab();
      });
    });
  }

  // =========================================================================
  // 5b. MAIN-QUEST STORY SCENES (cycle 16)
  // Lightweight scene player inside the RPG hub dialog: giver lines ->
  // one expression choice (best/rude) -> done. Fully skippable: skip
  // jumps to the choice, and the choice itself can be skipped ('plain'
  // tone, base reward). Closing the dialog mid-scene abandons safely —
  // accept/complete only happen through the callbacks below, and
  // completeQuest's own guards prevent any double reward.
  // =========================================================================
  function recordStoryChoice(qid, tone, opt) {
    const Rpg = window.KotobaRpg;
    if (Rpg && Rpg.setStoryFlag) Rpg.setStoryFlag(qid, tone);
    if (opt && opt.word && Study.registerWord) {
      Study.registerWord({ ...opt.word, source: '메인 퀘스트 표현' });
    }
  }

  /*STORY-CLOSE-CORE-START*/
  // Cycle 570: closing the dialog mid-scene. Intro scenes abandon
  // safely (accept has not happened yet), but outro/ending scenes
  // run AFTER completeQuest already paid the reward, so closing
  // must still run the after() feedback/marker refresh exactly once.
  function storyCloseDecision(flags) {
    const f = flags || {};
    if (f.finished) return 'none';
    return f.finishOnClose ? 'finish' : 'abandon';
  }
  /*STORY-CLOSE-CORE-END*/
  let activeStorySettle = null;
  function settleActiveStoryOnClose() {
    const settle = activeStorySettle;
    activeStorySettle = null;
    if (settle) settle();
  }
  function playStoryScene(opts) {
    rpgSurfaceGeneration++;
    const lines = (opts && opts.lines) || [];
    const choice = (opts && opts.choice) || null;
    let idx = 0;
    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      if (activeStorySettle === settleOnClose) activeStorySettle = null;
      if (opts.onDone) opts.onDone();
    }
    function settleOnClose() {
      const decision = storyCloseDecision({
        finished, finishOnClose: !!(opts && opts.finishOnClose)
      });
      if (decision === 'finish') finish();
      else finished = true;
    }
    activeStorySettle = settleOnClose;
    function choose(tone, opt) {
      if (finished) return;
      if (opts.onChoice) opts.onChoice(tone, opt);
      finish();
    }
    function renderChoice() {
      rpgDialogBody.scrollTop = 0; // cycle 718: story replaces surface
      rpgDialogBody.innerHTML = `
        <div class="story-scene" role="group" aria-label="퀘스트 이야기">
          <div class="story-title">${Study.escapeHtml(opts.title || '')}</div>
          <p class="story-prompt">${Study.escapeHtml(choice.promptKo || '어떻게 답할까?')}</p>
          <div class="story-choices">
            ${choice.options.map((o, i) => `
              <button type="button" class="story-choice" data-i="${i}">
                <span class="story-choice-jp">${sentenceRubyHtml(o.jp, o.reading)}</span>
                <span class="story-choice-ko">${Study.escapeHtml(o.ko || '')}</span>
              </button>`).join('')}
          </div>
          <div class="story-btn-row">
            <button type="button" class="mini-pill-btn" id="story-skip-choice">그냥 진행하기</button>
          </div>
        </div>`;
      // Cycle 713: the choice renders right after the last
      // 다음/답하기 (or 스킵) tap, in the same dialog spot the
      // finger is already tapping. A rapid double-tap through the
      // lines landed its second click on a choice (or 그냥
      // 진행하기) under the finger, recording a tone flag (and
      // registering its word) the player never picked -- with no
      // way back. Same ghost-click guard as quiz options (683):
      // only a fresh pointerdown after the 450ms window counts.
      const storyChoiceRenderedAt = performance.now();
      rpgDialogBody.querySelectorAll('.story-choice').forEach((b) => {
        const ghostGuard = bindQuizOptionGhostGuard(b, storyChoiceRenderedAt);
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 713
          const opt = choice.options[Number(b.dataset.i)];
          Sound.ui();
          if (Sound.speakJP && opt) Sound.speakJP(opt.jp);
          choose(opt ? opt.tone : 'plain', opt || null);
        });
      });
      const skipBtn = rpgDialogBody.querySelector('#story-skip-choice');
      if (skipBtn) {
        const ghostGuard = bindQuizOptionGhostGuard(skipBtn, storyChoiceRenderedAt);
        skipBtn.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 713
          Sound.ui(); choose('plain', null);
        });
      }
    }
    function renderLine() {
      if (idx >= lines.length) {
        if (choice) renderChoice();
        else finish();
        return;
      }
      const line = lines[idx];
      rpgDialogBody.scrollTop = 0; // cycle 718: story replaces surface
      rpgDialogBody.innerHTML = `
        <div class="story-scene" role="group" aria-label="퀘스트 이야기">
          <div class="story-title">${Study.escapeHtml(opts.title || '')}</div>
          <div class="story-speaker">${Study.escapeHtml(line.speaker || '')}</div>
          <p class="story-jp">${sentenceRubyHtml(line.jp || '', line.reading)}</p>
          <p class="story-ko">${Study.escapeHtml(line.ko || '')}</p>
          <div class="story-btn-row">
            <button type="button" class="mini-pill-btn" id="story-tts">${ico('volume')} 듣기</button>
            <span class="story-progress">${idx + 1} / ${lines.length}</span>
            <button type="button" class="mini-pill-btn" id="story-skip">스킵</button>
            <button type="button" class="btn-claim-quest" id="story-next">${idx + 1 < lines.length ? '다음' : (choice ? '답하기' : (opts.doneLabel || '확인'))}</button>
          </div>
        </div>`;
      const ttsBtn = rpgDialogBody.querySelector('#story-tts');
      if (ttsBtn) ttsBtn.addEventListener('click', () => { if (Sound.speakJP) Sound.speakJP(line.jp); });
      const nextBtn = rpgDialogBody.querySelector('#story-next');
      if (nextBtn) nextBtn.addEventListener('click', () => { Sound.ui(); idx++; renderLine(); });
      const skipBtn = rpgDialogBody.querySelector('#story-skip');
      if (skipBtn) skipBtn.addEventListener('click', () => {
        Sound.ui();
        if (choice) renderChoice();
        else finish();
      });
    }
    renderLine();
  }

  // Cycle 16 ending stats card (m8): the learning record is the reward.
  function endingStats() {
    const Rpg = window.KotobaRpg;
    const deck = Object.values(Study.profile.fsrsDeck || {});
    const bond = Study.getPetBond ? Study.getPetBond() : { level: 1, pts: 0 };
    return {
      words: deck.length,
      reviews: deck.reduce((s, c) => s + (Number(c.reps) || 0), 0),
      stamps: Rpg && Rpg.getStampCount ? Rpg.getStampCount() : 0,
      stampTotal: (window.KotobaRpgData && window.KotobaRpgData.STAMP_SPOTS || []).length,
      bondLevel: bond.level,
      bondPts: bond.pts,
      quests: Rpg ? (Rpg.state.completedQuests || []).length : 0,
      level: Study.profile.level || 1
    };
  }
  function renderEndingStats(onDone) {
    rpgSurfaceGeneration++;
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      if (activeStorySettle === settle) activeStorySettle = null;
      if (onDone) onDone();
    };
    // Cycle 570: closing on the stats card still runs after().
    activeStorySettle = settle;
    const s = endingStats();
    rpgDialogBody.scrollTop = 0; // cycle 718: ending replaces surface
    rpgDialogBody.innerHTML = `
      <div class="story-scene ending-scene" role="group" aria-label="엔딩 기록">
        <div class="story-title">渋谷解放 · 시부야 해방!</div>
        <p class="story-ko">언령대마왕을 쓰러뜨리고 시부야에 평화가 돌아왔어요.</p>
        <div class="ending-stats">
          <div><span>수집한 단어</span><strong>${s.words}개</strong></div>
          <div><span>복습 횟수</span><strong>${s.reviews}회</strong></div>
          <div><span>명소 도장</span><strong>${s.stamps}/${s.stampTotal}</strong></div>
          <div><span>왕왕이 유대</span><strong>Lv.${s.bondLevel} (${s.bondPts}pt)</strong></div>
          <div><span>완료 퀘스트</span><strong>${s.quests}개</strong></div>
          <div><span>플레이어 레벨</span><strong>Lv.${s.level}</strong></div>
        </div>
        <div class="story-btn-row">
          <button type="button" class="mini-pill-btn" id="ending-share">기록 공유하기</button>
          <button type="button" class="btn-claim-quest" id="ending-continue">자유 탐험 계속</button>
        </div>
      </div>`;
    const shareBtn = rpgDialogBody.querySelector('#ending-share');
    if (shareBtn) shareBtn.addEventListener('click', () => {
      const text = [
        '시부야 코토바 엔딩 달성! 言霊大魔王 격파',
        `수집 단어 ${s.words}개 · 복습 ${s.reviews}회 · 명소 도장 ${s.stamps}/${s.stampTotal}`,
        `왕왕이 유대 Lv.${s.bondLevel} · 완료 퀘스트 ${s.quests}개`,
        'https://haru83.github.io/shibuya-kotoba/'
      ].join('\n');
      if (window.KotobaDaily && window.KotobaDaily.shareText) {
        window.KotobaDaily.shareText(text, shareBtn, 'ending');
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => toast('복사됐어요! 붙여넣어 공유하세요'))
          .catch(() => toast('복사에 실패했어요'));
      }
    });
    const contBtn = rpgDialogBody.querySelector('#ending-continue');
    if (contBtn) {
      // Cycle 713: same rapid-tap path as the story choice -- the
      // last 기록 보기 tap's double-tap twin landed here and
      // settled the ending before the stats card was read.
      const ghostGuard = bindQuizOptionGhostGuard(contBtn, performance.now());
      contBtn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 713
        Sound.ui(); settle();
      });
    }
    // Reached via closing the ending lines: the close event already
    // fired, so settle now instead of waiting for a second close.
    if (rpgDialog && !rpgDialog.open) settle();
  }
  function playEndingScene(quest, tone, onDone) {
    const ending = quest && quest.story && quest.story.ending;
    const lines = (ending && (ending[tone] || ending.plain)) || [];
    playStoryScene({
      title: quest ? quest.title : '엔딩',
      lines,
      doneLabel: '기록 보기',
      finishOnClose: true,
      onDone: () => renderEndingStats(onDone)
    });
  }

  // =========================================================================
  // 6. ACTION RPG HUB MODAL (QUEST BOARD · BAG · FORGE & SHOPS · 20F ELEVATOR)
  // =========================================================================
  function openRpgHubModal(initialTab, opts) {
    if (opts && opts._lazyIntent
      && !lazyDialogStillValid(rpgDialog, opts._lazyIntent)) return;
    const Rpg = window.KotobaRpg;
    const D = window.KotobaRpgData;
    if (!rpgDialog) return;
    if (!Rpg || !D) {
      // Cycle 15: rpg is lazy; load then reopen instead of dead-ending.
      if (window.KotobaLazy) {
        toast('불러오는 중…');
        const intent = lazyDialogIntent(rpgDialog);
        window.KotobaLazy.load('rpg')
          .then(() => openRpgHubModal(initialTab, { ...(opts || {}), _lazyIntent: intent }))
          .catch(() => toast('로딩에 실패했어요. 다시 시도해 주세요.'));
      }
      return;
    }
    if (Study && Study.closeShopSession) Study.closeShopSession();
    setRpgDialogTitle('시부야 모험 길드 · 퀘스트 & 장비');
    const hubSurfaceGeneration = rpgSurfaceGeneration;
    let tab = initialTab || 'quests';
    let lastHubTab = null; // cycle 716: same-tab rerender detection
    if (opts && opts.resetBagFilter) {
      bagCatFilter = 'all';
      bagQuery = '';
    }

    function render() {
      // Cycle 706: bag use re-renders in place; when the used item
      // depletes, the next item's use button lands under the finger
      // and a double-tap consumed it too. Timestamp for ghost guard.
      // Cycle 727: the hub itself opens on pointerdown (HUD bag/RPG
      // pills, quest-board marker), and every render replaces the
      // whole body, yet only bag use was guarded. The opening tap
      // (or a tab/filter/expand double-tap echo) could land on an
      // unguarded action under the finger: dungeon-floor/outskirts
      // teleport, arena start, quest guide/story, weapon equip,
      // shop jump, title equip, mob-word register, NG+ arm. Guard
      // every consequential hub action with this render timestamp
      // (450ms + own pointerdown, 683 parity); tabs, filter chips,
      // slots and row toggles stay instant (723 precedent).
      const hubRenderedAt = performance.now();
      const hubGuard = (b) => bindQuizOptionGhostGuard(b, hubRenderedAt); // cycle 727
      // Cycle 716: same-tab rerenders (equip, title, filters) keep
      // expanded forge/achievement rows and scroll; a tab switch
      // is a new surface and starts closed at the top.
      const detailsSnap = lastHubTab === tab
        ? captureOpenDetails(rpgDialogBody) : null;
      lastHubTab = tab;
      const st = Rpg.getComputedStats();
      const gs = window.KotobaGame && window.KotobaGame.getState ? window.KotobaGame.getState() : null;
      const curHp = gs && typeof gs.hp === 'number' ? Math.ceil(gs.hp) : st.maxHp;
      const maxHp = gs && typeof gs.maxHp === 'number' && gs.maxHp > 0 ? gs.maxHp : st.maxHp;
      const activeQ = Rpg.getActiveQuests();
      const availQ = Rpg.getAvailableQuests();
      const inv = Rpg.getInventoryList();
      const p = Study ? Study.profile : { yen: 0 };

      const headerStats = `
        <div class="rpg-stat-bar">
          <div class="rpg-stat-chip"><span>공격력</span><strong>${st.atk}</strong></div>
          <div class="rpg-stat-chip"><span>HP</span><strong>${curHp}/${maxHp}</strong></div>
          <div class="rpg-stat-chip"><span>보유 ¥</span><strong>¥${(p.yen || 0).toLocaleString()}</strong></div>
          <div class="rpg-stat-chip"><span>최고 층</span><strong>${Rpg.state.maxFloorReached || 0}F</strong></div>
        </div>
        <div class="rpg-chip-strip">
          <span class="rpg-head-chip">${ico('dog')} ${Study.escapeHtml(st.dogPassive.name)}</span>
          ${(() => { const b = Study.getPetBond ? Study.getPetBond() : null; return b ? `<span class="rpg-head-chip">♥ Lv.${b.level}${b.nextAt ? ` · ${b.toNext}pt` : ' · MAX'}</span>` : ''; })()}
          ${st.buff ? `<span class="rpg-head-chip">${ico('flame')} ${Study.escapeHtml(st.buff.name)}</span>` : ''}
          ${(() => { const a = window.KotobaAchievements ? window.KotobaAchievements.getSummary() : null; return a && a.equippedTitle ? `<span class="rpg-head-chip">${ico('trophy')} 「${Study.escapeHtml(a.equippedTitle)}」</span>` : ''; })()}
        </div>
        <details class="rpg-head-details">
          <summary>자세히</summary>
          <div class="rpg-passive-banner">
            <strong>${ico('dog')} 파트너 특성: ${Study.escapeHtml(st.dogPassive.name)}</strong> (${Study.escapeHtml(st.dogPassive.desc)})
            ${(() => { const b = Study.getPetBond ? Study.getPetBond() : null; return b ? `<br><span>♥ 왕왕이 유대 Lv.${b.level}${b.title ? ` · ${b.title}` : ''} (${b.pts}pt${b.nextAt ? ` · 다음 레벨까지 ${b.toNext}pt` : ' · MAX'})</span>` : ''; })()}
            ${st.costumeBonus ? `<br><span>${ico('star')} 착용 코스튬 보너스: ${Study.escapeHtml(st.costumeBonus.label)}</span>` : ''}
            ${st.buff ? `<br><span>${ico('flame')} 활성 버프: ${Study.escapeHtml(st.buff.name)} (${[st.buff.atkPct ? `공격 +${st.buff.atkPct}% ${st.buffAtkRemainingSec}초` : '', st.buff.dropPct ? `드롭 +${st.buff.dropPct}% ${st.buffDropRemainingSec}초` : ''].filter(Boolean).join(' · ')} 남음)</span>` : ''}
          </div>
        </details>
        <div class="sub-pill-bar">
          <button type="button" class="sub-pill rpg-tab ${tab === 'quests' ? 'active' : ''}" data-t="quests">${ico('list')} 퀘스트 (${activeQ.length})</button>
          <button type="button" class="sub-pill rpg-tab ${tab === 'bag' ? 'active' : ''}" data-t="bag">${ico('bag')} 가방 (${inv.reduce((s, x) => s + x.count, 0)})</button>
          <button type="button" class="sub-pill rpg-tab ${tab === 'forge' ? 'active' : ''}" data-t="forge">${ico('sword')} 대장간·상점</button>
          <button type="button" class="sub-pill rpg-tab ${tab === 'dungeon' ? 'active' : ''}" data-t="dungeon">${ico('flame')} 던전 안내</button>
          <button type="button" class="sub-pill rpg-tab ${tab === 'mobdex' ? 'active' : ''}" data-t="mobdex">${ico('book')} 몬스터 도감 (${Rpg.getMobDex ? Rpg.getMobDex().found : 0}/${Rpg.getMobDex ? Rpg.getMobDex().total : 22})</button>
          <button type="button" class="sub-pill rpg-tab ${tab === 'achievements' ? 'active' : ''}" data-t="achievements">${ico('trophy')} 업적 (${window.KotobaAchievements ? window.KotobaAchievements.getSummary().tierSum : 0}/${window.KotobaAchievements ? window.KotobaAchievements.getSummary().tierTotal : 99})</button>
          <button type="button" class="sub-pill rpg-tab ${tab === 'combat' ? 'active' : ''}" data-t="combat">${ico('sword')} 전투 안내</button>
        </div>
      `;

      let bodyHtml = '';
      if (tab === 'quests') {
        const typeLabel = { gather: '수집', deliver: '배달', find_npc: '인물찾기', decode: '해독', hunt: '토벌' };
        // Cycle 123: full reward text from the preview model —
        // stamps and item rewards were hidden on the board.
        const rewardText = (q) => {
          const pv = Rpg.getQuestPreview ? Rpg.getQuestPreview(q.id) : null;
          if (!pv) return `보상: +${q.rewards.xp} XP · +¥${(q.rewards.yen || 0).toLocaleString()}`;
          const items = pv.rewards.items.map((i) => `${i.nameJa}(${i.nameKo}) ×${i.qty}`).join(', ');
          return `보상: +${pv.rewards.xp} XP · +¥${pv.rewards.yen.toLocaleString()} · 스탬프 +${pv.rewards.stamps}${items ? ` · ${items}` : ''}`;
        };
        // Cycle 568: reward line as HTML so reward item names
        // carry ruby; rewardText stays plain for board search.
        const rewardHtml = (q) => {
          const pv = Rpg.getQuestPreview ? Rpg.getQuestPreview(q.id) : null;
          if (!pv) return Study.escapeHtml(rewardText(q));
          const items = pv.rewards.items.map((i) => `${sentenceRubyHtml(i.nameJa, i.reading)} · ${Study.escapeHtml(i.nameKo)} ×${i.qty}`).join(', ');
          return `보상: +${pv.rewards.xp} XP · +¥${pv.rewards.yen.toLocaleString()} · 스탬프 +${pv.rewards.stamps}${items ? ` · ${items}` : ''}`;
        };
        // Cycle 174: quest board search + chain/state chips. Active,
        // available and completed quests were three stacked sections
        // with no way to narrow to actionable quests, main/side, or a
        // named quest/giver. Entries keep their section; state is
        // mutually exclusive so chip counts sum to the board total:
        // ready = active ready or available ready-on-accept.
        const questChainLabel = { main: '메인', side: '서브' };
        const questStateLabel = { ready: '지금 가능', active: '진행 중', available: '수주 가능', done: '완료 기록' };
        // Cycle 580: the HUD pill follows one tracked quest, but the
        // board never said which -- tapping 추적/이동 on another card
        // silently swapped the pill. Mark it on the card.
        const trackedQuestId = Rpg.getTrackedQuest && Rpg.getTrackedQuest()
          ? Rpg.getTrackedQuest().id : null;
        const activeEntries = activeQ.map((q) => ({ q, section: 'active',
          state: q.ready ? 'ready' : 'active', html: `
          <div class="rpg-card quest-filter-card ${q.ready ? 'ready' : ''}" data-quest-chain-card="${q.chain}" data-quest-state-card="${q.ready ? 'ready' : 'active'}">
            <div class="rpg-card-head">
              <strong>${Study.escapeHtml(q.title)}</strong>
              <span class="mini-tag ${q.ready ? 'gold' : ''}">${typeLabel[q.type] || q.type} · ${q.ready ? '완료 가능' : '진행 중'}${q.id === trackedQuestId ? ' · 추적 중' : ''}</span>
            </div>
            <div class="rpg-jp-quote">${promptRubyHtml(q.jpPrompt)} <button type="button" class="mini-pill-btn btn-q-tts" data-tts="${Study.escapeHtml(q.jpPrompt.replace(/\([^)]*\)/g, ''))}" aria-label="퀘스트 대사 듣기">${ico('volume')}</button></div>
            <div class="card-ex">${quizTextHtml(q.descKo)}</div>
            <div class="rpg-obj-list">
              ${q.progress.map((o) => `<span class="rpg-obj-pill ${o.done ? 'done' : ''}">${o.done ? ico('check') + ' ' : ''}${objectiveHtml(Rpg, o)}</span>`).join('')}
            </div>
            <div class="rpg-btn-row">
              <span class="card-ex">${rewardHtml(q)}</span>
              <div>
                ${q.story && !(Rpg.getStoryFlag && Rpg.getStoryFlag(q.id))
                  ? `<button type="button" class="mini-pill-btn btn-q-story" data-qid="${q.id}">${ico('chat')} 이야기 보기</button>`
                  : ''}
                ${q.ready
                  ? `<span class="card-ex">${ico('chat')} ${Study.escapeHtml(q.giverName || '의뢰인')}에게 가서 보고하세요</span><button type="button" class="mini-pill-btn btn-q-go" data-qid="${q.id}">${ico('compass')} 의뢰인에게 안내</button>`
                  : `<button type="button" class="mini-pill-btn btn-q-go" data-qid="${q.id}">${ico('compass')} ${q.id === trackedQuestId ? '목표 안내' : '추적/이동'}</button>`
                }
              </div>
            </div>
          </div>
        ` }));

        // Cycle 123: available cards preview objectives (with what
        // the bag/floor record already covers), the Japanese request
        // line, hint, grant/consume terms, repeat decay and habitat
        // depth before the player commits to accepting.
        const availEntries = availQ.map((q) => {
          const pv = Rpg.getQuestPreview ? Rpg.getQuestPreview(q.id) : null;
          const notes = [];
          if (pv && pv.readyOnAccept) notes.push(`${ico('check')} 이미 목표를 갖춰 수주 즉시 완료할 수 있어요.`);
          if (pv && pv.grantItems.length) notes.push(`수주 시 지급: ${pv.grantItems.map((i) => `${sentenceRubyHtml(i.nameJa, i.reading)} · ${Study.escapeHtml(i.nameKo)} ×${i.qty}`).join(', ')}`);
          if (pv && pv.consumeItems) notes.push('완료 시 모은 재료가 소모돼요.');
          if (pv && pv.minHabitatFloor && pv.minHabitatFloor > pv.maxFloorReached) {
            notes.push(`서식 층 ${pv.minHabitatFloor}F부터 (최고 도달 ${pv.maxFloorReached}F) — 더 깊이 내려가야 해요.`);
          }
          if (pv && pv.exhaustedNext) notes.push('오늘 이 반복 퀘스트 보상은 다 받았어요. 다시 완료해도 보상은 없어요.');
          else if (pv && pv.decayedNext) notes.push(`오늘 이미 완료한 반복 퀘스트예요. 다음 완료 보상은 ×${pv.nextMult} 감쇠되고 스탬프·아이템은 없어요.`);
          else if (pv && pv.repeatable) notes.push('반복 수주 가능 (같은 날 반복 완료 시 보상 감쇠).');
          const state = pv && pv.readyOnAccept ? 'ready' : 'available';
          return { q, section: 'available', state, html: `
          <div class="rpg-card quest-filter-card ${pv && pv.readyOnAccept ? 'ready' : ''}" data-quest-chain-card="${q.chain}" data-quest-state-card="${state}">
            <div class="rpg-card-head">
              <strong>${Study.escapeHtml(q.title)}</strong>
              <span class="mini-tag ${pv && pv.readyOnAccept ? 'gold' : ''}">${typeLabel[q.type] || q.type}${pv && pv.readyOnAccept ? ' · 즉시 완료 가능' : ''}</span>
            </div>
            <div class="rpg-jp-quote">${promptRubyHtml(q.jpPrompt)} <button type="button" class="mini-pill-btn btn-q-tts" data-tts="${Study.escapeHtml(q.jpPrompt.replace(/\([^)]*\)/g, ''))}" aria-label="퀘스트 대사 듣기">${ico('volume')}</button></div>
            <div class="card-ex">${Study.escapeHtml(q.giverName)} — ${quizTextHtml(q.descKo)}</div>
            ${pv ? `<div class="rpg-obj-list">${pv.objectives.map((o) => `<span class="rpg-obj-pill ${o.done ? 'done' : ''}">${o.done ? ico('check') + ' ' : ''}${objectiveHtml(Rpg, o)}</span>`).join('')}</div>` : ''}
            ${q.hintKo ? `<div class="card-ex quest-preview-line">${ico('star')} ${Study.escapeHtml(q.hintKo)}</div>` : ''}
            ${notes.map((n) => `<div class="card-ex quest-preview-line">${n}</div>`).join('')}
            <div class="rpg-btn-row">
              <span class="card-ex">${rewardHtml(q)}</span>
              <span class="card-ex">${ico('chat')} ${Study.escapeHtml(q.giverName || '의뢰인')}에게 말을 걸면 부탁을 받을 수 있어요</span><button type="button" class="mini-pill-btn btn-q-go" data-qid="${q.id}">${ico('compass')} 의뢰인에게 안내</button>
            </div>
          </div>` };
        });

        // Cycle 115: completed quests showed only a count in the
        // record card — no list, and main-story scenes could not be
        // replayed once their quest left the active board. List the
        // record with 이야기 다시 보기 for story quests.
        const doneQ = (Rpg.state.completedQuests || [])
          .map((id) => D.QUESTS.find((q) => q.id === id)).filter(Boolean);
        const doneEntries = doneQ.map((q) => ({ q, section: 'done', state: 'done', html: `
          <div class="rpg-card quest-filter-card quest-done-card" data-quest-chain-card="${q.chain}" data-quest-state-card="done">
            <div class="rpg-card-head">
              <strong>${Study.escapeHtml(q.title)}</strong>
              <span class="mini-tag">${ico('check')} 완료</span>
            </div>
            <div class="card-ex">${Study.escapeHtml(q.giverName || '')}${q.giverName ? ' — ' : ''}${quizTextHtml(q.descKo || '')}</div>
            ${q.story ? `<div class="rpg-btn-row"><span class="card-ex">이야기 장면을 다시 볼 수 있어요. (보상 재지급 없음)</span><button type="button" class="mini-pill-btn btn-q-story" data-qid="${q.id}">${ico('chat')} 이야기 다시 보기</button></div>` : ''}
          </div>
        ` }));
        const endingQuest = D.QUESTS.find((q) => q.story && q.story.ending);
        const endingDone = endingQuest && (Rpg.state.completedQuests || []).includes(endingQuest.id);
        // Cycle 157: main-story arc guide — chain order, expression
        // choice terms, remaining rewards and ending/NG+ were only
        // in quest code, so cards floated without their story arc.
        const msg = Rpg.getMainStoryGuide ? Rpg.getMainStoryGuide() : null;
        // Cycle 517 (UI overhaul stage 27): story guide inner rows
        // are simple title+note lines, not stacked text cards.
        const mrow = (title, desc) => `<div class="main-story-guide-row"><strong>${title}</strong><span>${desc}</span></div>`;
        // Cycle 170: collapsed — 4 story rows sat above the active
        // quest list; summary numbers stay visible.
        const mainStoryHtml = msg && msg.total ? collapsibleGuideHtml('star', `메인 스토리 안내 (${msg.runLabel})`, 'main-story-guide-summary',
          `<strong>메인 퀘스트 ${msg.done}/${msg.total} 완료${msg.current ? ` · 지금은 ${Study.escapeHtml(msg.current.title)}` : ' · 전부 완료했어요'}</strong>`,
          `${mrow('진행 순서 · 의뢰인 대화', `메인은 ${msg.rows.map((r) => `${r.order}. ${Study.escapeHtml(r.title.replace(/^\[(메인 \d+|최종 메인)\]\s*/, ''))}${r.done ? ' ✓' : r.active ? ' (진행 중)' : ''}`).join(' → ')} 순서예요. 하나를 의뢰인에게 보고하면 다음 메인이 열리고, 다음 의뢰인에게 가서 이야기하면 부탁을 받아요.`)}
          ${mrow('표현 선택', `의뢰인과 이야기할 때 이야기 장면에서 답을 골라요. 가장 자연스러운 표현(최고)이면 완료 때 ¥ 보상이 +${msg.bestYenBonusPct}% 늘고 의뢰인 호감도가 +${msg.bestAffinityBonus}pt 더 올라요. 거침·평범이어도 진행은 막히지 않고, 첫 선택이 고정돼 다시 봐도 바뀌지 않아요. 고른 표현의 핵심 단어는 복습 덱에 등록돼요.`)}
          ${mrow('완료하면 함께 오르는 것', `메인을 완료하면 의뢰인 가게 호감도 +${msg.mainAffinityPts}pt(최고 표현이면 +${msg.bestAffinityBonus}pt 추가)와 펫 유대 +${msg.mainPetBondPts}pt가 함께 올라요. 완료한 이야기는 아래 기록에서 보상 없이 다시 볼 수 있어요.`)}
          ${mrow('엔딩 · 다음 회차 (NG+)', msg.endingDone
            ? `엔딩을 봤어요. 아래 카드에서 엔딩을 다시 보거나 다음 회차를 시작할 수 있어요. NG+는 메인 퀘스트만 초기화하고 도감·복습·장비·엘리베이터·호감도·단골 도장은 유지돼요. 메인 보상은 회차마다 +${msg.ngMainRewardPctPerCycle}%, 적은 회차마다 HP +${msg.ngEnemyHpPctPerCycle}% · 공격 +${msg.ngEnemyAtkPctPerCycle}% 강해져요.`
            : `마지막 메인(20층 언령대마왕)을 완료하면 엔딩 장면이 열리고, 이후 NG+로 다음 회차를 시작할 수 있어요. NG+는 메인 퀘스트만 초기화하고 도감·복습·장비·엘리베이터·호감도·단골 도장은 유지돼요. 메인 보상은 회차마다 +${msg.ngMainRewardPctPerCycle}%, 적은 회차마다 HP +${msg.ngEnemyHpPctPerCycle}% · 공격 +${msg.ngEnemyAtkPctPerCycle}% 강해져요.`)}`) : '';
        const questEntries = [...activeEntries, ...availEntries, ...doneEntries];
        const questNeedle = questQuery.trim().toLowerCase();
        const questMatches = (e) => {
          const q = e.q;
          const objectives = (q.progress || q.objectives || [])
            .map((o) => Rpg.formatObjectiveText(o)).join(' ');
          const hay = [q.title, q.giverName, q.descKo, q.hintKo, q.jpPrompt,
            typeLabel[q.type] || q.type, questChainLabel[q.chain] || q.chain,
            questStateLabel[e.state], objectives, rewardText(q),
            q.repeatable ? '반복 수주 가능' : ''].join(' ').toLowerCase();
          return (!questNeedle || hay.includes(questNeedle))
            && (questChainFilter === 'all' || q.chain === questChainFilter)
            && (questStateFilter === 'all' || e.state === questStateFilter);
        };
        const shownQuestEntries = questEntries.filter(questMatches);
        const questFiltering = !!questNeedle || questChainFilter !== 'all' || questStateFilter !== 'all';
        const questChainCounts = { all: questEntries.length, main: 0, side: 0 };
        const questStateCounts = { all: questEntries.length, ready: 0, active: 0, available: 0, done: 0 };
        for (const e of questEntries) {
          if (questChainCounts[e.q.chain] != null) questChainCounts[e.q.chain]++;
          if (questStateCounts[e.state] != null) questStateCounts[e.state]++;
        }
        const questChainChip = (key, label) => `<button type="button" class="tool-pill-btn quest-chain-chip ${questChainFilter === key ? 'active' : ''}" data-quest-chain="${key}" aria-pressed="${questChainFilter === key}">${label} ${questChainCounts[key]}</button>`;
        const questStateChip = (key, label) => `<button type="button" class="tool-pill-btn quest-state-chip ${questStateFilter === key ? 'active' : ''}" data-quest-state="${key}" aria-pressed="${questStateFilter === key}">${label} ${questStateCounts[key]}</button>`;
        // Cycle 493 (UI overhaul stage 3): simple quest list — one
        // clean row per quest (status dot, title, type/progress),
        // tap to expand the full detail card. First ready quest
        // starts expanded so the claim button is one tap away.
        const autoExpand = (questEntries.find((e) => e.state === 'ready') || {}).q;
        const expandedQuestId = questExpandedId === '__auto__'
          ? (autoExpand ? autoExpand.id : null) : questExpandedId;
        const questRowHtml = (e) => {
          const q = e.q;
          const expanded = q.id === expandedQuestId;
          const objs = q.progress || q.objectives || [];
          const doneN = objs.filter((o) => o.done).length;
          const curSum = objs.reduce((a, o) => a + (Number(o.cur) || 0), 0);
          const reqSum = objs.reduce((a, o) => a + (Number(o.req) || 1), 0);
          // Cycle 579 (UI audit P2-4): available/done rows showed a
          // meaningless 0/N (or N/N) objective count. Only active
          // quests carry progress; available rows name the giver to
          // talk to instead.
          const sub = [typeLabel[q.type] || q.type,
            questStateLabel[e.state],
            e.section === 'active' && objs.length ? `${curSum}/${reqSum}` : '',
            e.section === 'available' ? (q.giverName || '') : ''].filter(Boolean).join(' · ');
          return `<div class="quest-row-wrap ${expanded ? 'expanded' : ''}">
            <button type="button" class="quest-row ${e.state}" data-quest-toggle="${q.id}" aria-expanded="${expanded}">
              <span class="quest-row-dot" aria-hidden="true"></span>
              <span class="quest-row-main"><strong>${Study.escapeHtml(q.title)}</strong><span>${Study.escapeHtml(sub)}</span></span>
              <span class="quest-row-chevron" aria-hidden="true">${expanded ? '▾' : '▸'}</span>
            </button>
            ${expanded ? `<div class="quest-row-detail">${e.html}</div>` : ''}
          </div>`;
        };
        const questSectionHtml = (section, icon, label, emptyHtml) => {
          const shown = shownQuestEntries.filter((e) => e.section === section);
          const total = questEntries.filter((e) => e.section === section).length;
          if (questFiltering && !shown.length) return '';
          if (!total && !emptyHtml) return '';
          return `<div class="phone-section-label">${ico(icon)} ${label} (${questFiltering ? `${shown.length}/${total}` : total})</div>
            ${shown.length ? `<div class="quest-row-list">${shown.map(questRowHtml).join('')}</div>` : emptyHtml}`;
        };
        bodyHtml = `
          <div class="map-search-form quest-search-form">
            <label class="map-search-label" for="quest-search-input">${ico('search')} 퀘스트 찾기</label>
            <input id="quest-search-input" class="map-search-input quest-search-input" type="search" inputmode="search" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="제목·의뢰인·목표·보상 검색" value="${Study.escapeHtml(questQuery)}">
          </div>
          <div class="phone-filter-row" role="group" aria-label="퀘스트 종류 필터">
            ${questChainChip('all', '전체')}${questChainChip('main', '메인')}${questChainChip('side', '서브')}
          </div>
          <div class="phone-filter-row" role="group" aria-label="퀘스트 상태 필터">
            ${questStateChip('all', '전체 상태')}${questStateChip('ready', '지금 가능')}${questStateChip('active', '진행 중')}${questStateChip('available', '수주 가능')}${questStateChip('done', '완료 기록')}
          </div>
          ${questFiltering && !shownQuestEntries.length
            ? '<div class="quest-empty-row quest-filter-empty">조건에 맞는 퀘스트가 없어요. 검색어를 지우거나 전체 칩을 눌러 보세요.</div>' : ''}
          ${questFiltering ? '' : mainStoryHtml}
          ${questSectionHtml('active', 'target', '진행 중인 퀘스트', '<div class="quest-empty-row">진행 중인 퀘스트가 없습니다. 마을 NPC에게 말을 걸면 부탁을 받을 수 있어요!</div>')}
          ${questSectionHtml('available', 'list', 'NPC에게 받을 수 있는 부탁', '<div class="quest-empty-row">현재 모든 퀘스트를 수주하거나 완료했습니다!</div>')}
          ${questSectionHtml('done', 'check', '완료한 퀘스트 기록', '')}
          ${!questFiltering && endingDone ? `
            <details class="ending-row-wrap">
              <summary class="quest-row ending-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('trophy')} 시부야 해방 엔딩</strong></span><span class="mini-tag gold">NG+</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
              <div class="forge-row-detail ending-row-detail">
              <div class="card-ex">언령대마왕을 쓰러뜨린 그날의 장면과 기록을 다시 볼 수 있어요. (보상 재지급 없음)${Rpg.getNgPlus && Rpg.getNgPlus().cycle ? ` · 현재 ${Rpg.getNgPlus().runLabel} (${Rpg.getNgPlus().title})` : ''}</div>
              <div class="rpg-btn-row"><button type="button" class="mini-pill-btn" id="btn-ngplus">${Rpg.getNgPlus ? (Rpg.getNgPlus().cycle + 2) : 2}회차 시작 (NG+)</button><button type="button" class="mini-pill-btn" id="btn-ending-replay">엔딩 다시 보기</button></div>
              <div class="card-ex" id="ngplus-note">NG+는 메인 퀘스트만 처음부터 다시 시작해요. 도감·복습·장비·엘리베이터·호감도·단골 도장은 그대로 유지되고, 메인 보상은 회차마다 +25%, 적은 회차마다 HP +18%·공격 +12% 강해져요.</div>
              </div>
            </details>` : ''}
        `;
      } else if (tab === 'bag') {
        const cons = inv.filter((x) => x.category === 'consumable');
        const mats = inv.filter((x) => x.category === 'material');
        const keys = inv.filter((x) => x.category === 'quest');

        // Cycle 121: material rows name their sinks (active quest,
        // unowned weapon tier, workshop recipe) with have/need, so
        // selling a still-needed material is an informed choice.
        const useLine = (u) => {
          if (u.kind === 'quest') {
            return `<div class="card-ex item-use-line">${ico('target')} 진행 중 퀘스트 「${Study.escapeHtml(u.title)}」 ${Math.min(u.have, u.need)}/${u.need}${u.done ? ' · 달성' : ''}</div>`;
          }
          if (u.kind === 'weapon') {
            return `<div class="card-ex item-use-line">${ico('sword')} [T${u.tier}] ${Study.escapeHtml(u.nameJa)} (${Study.escapeHtml(u.nameKo)}) 제련 재료 ${u.have}/${u.need}${u.grantOnly ? ' · 10F 격파 보상 무기' : u.ready ? ' · 재료 충족' : ''}</div>`;
          }
          return `<div class="card-ex item-use-line">${ico('star')} 재료 공방 ${Study.escapeHtml(u.nameJa)} (${Study.escapeHtml(u.nameKo)}) ×${u.outputQty} 제작 재료 ${u.have}/${u.need}${u.canCraft ? ' · 지금 제작 가능' : ''}</div>`;
        };
        // Cycle 491 (UI overhaul stage 1): Animal Crossing-style slot
        // grid. Slots show only the item illustration + count; tapping
        // a slot opens its detail (name, reading, description, uses,
        // actions) in one panel below — no more wall of text cards.
        const itemState = (it) => {
          // Cycle 706: consumables can be quest objectives too
          // (strawberries), but uses were material-only, so the bag
          // showed no quest line and no reserve warning before a
          // manual use silently regressed the quest (591 left manual
          // use as the player's choice -- now an informed one).
          const uses = (it.category === 'material' || it.category === 'consumable')
            && Rpg.getItemUses ? Rpg.getItemUses(it.id) : [];
          const questReserved = it.category === 'consumable'
            && Rpg.getQuestReservedCount ? Rpg.getQuestReservedCount(it.id) : 0;
          const dipsIntoReserve = questReserved > 0 && it.count <= questReserved;
          const forgeUse = uses.find((u) => u.kind === 'weapon' || u.kind === 'recipe');
          const liveState = window.KotobaGame && window.KotobaGame.getState
            ? window.KotobaGame.getState() : null;
          const inDungeonNow = liveInDungeon(liveState);
          const useCheck = it.category === 'consumable'
            ? (Rpg.canUseConsumable ? Rpg.canUseConsumable(it.id, curHp, maxHp, { inDungeon: inDungeonNow, sp: liveState ? liveState.sp : null, maxSp: liveState ? liveState.maxSp : null }) : { ok: it.count > 0 })
            : null;
          const useLabel = useCheck && !useCheck.ok
            ? (useCheck.reason === 'hp_full' ? 'HP·SP 가득'
              : useCheck.reason === 'buff_no_benefit' ? '효과 없음'
              : useCheck.reason === 'not_in_dungeon' ? '던전 전용' : '보유 없음')
            : dipsIntoReserve && bagUseArm.id === it.id
              && performance.now() - bagUseArm.at <= 6000
              ? '정말 퀘스트용 사용' : '사용하기';
          return { uses, forgeUse, useCheck, useLabel, questReserved, dipsIntoReserve };
        };
        const bagQ = bagQuery.trim().toLowerCase();
        const bagCatLabel = { consumable: '소비 아이템', material: '재료', quest: '퀘스트 배달 물품' };
        const bagMatch = (it) => {
          if (bagCatFilter !== 'all' && it.category !== bagCatFilter) return false;
          if (!bagQ) return true;
          const uses = it.category === 'material' && Rpg.getItemUses ? Rpg.getItemUses(it.id) : [];
          const hay = [it.nameJa, it.reading, it.nameKo, it.descKo, bagCatLabel[it.category],
            ...uses.map((u) => `${u.title || ''} ${u.nameJa || ''} ${u.nameKo || ''}`)]
            .join(' ').toLowerCase();
          return hay.includes(bagQ);
        };
        const shownItems = [...cons, ...mats, ...keys].filter(bagMatch);
        const bagFiltering = bagQ || bagCatFilter !== 'all';
        const bagChip = (id, label, n) => `<button type="button" class="cat-chip bag-cat-chip ${bagCatFilter === id ? 'active' : ''}" data-bag-cat="${id}" aria-pressed="${bagCatFilter === id}">${label} (${n})</button>`;
        const selected = shownItems.find((it) => it.id === bagSelectedId) || shownItems[0] || null;
        const slotHtml = (it) => `
          <button type="button" class="bag-slot ${selected && it.id === selected.id ? 'selected' : ''}"
            data-bag-item="${it.id}" aria-pressed="${!!(selected && it.id === selected.id)}"
            aria-label="${Study.escapeHtml(it.nameKo)} ${it.count}개">
            ${itemArtHtml(it)}
            ${it.count > 1 ? `<span class="bag-slot-count">${it.count}</span>` : ''}
          </button>`;
        const emptySlots = Math.max(0, Math.ceil(Math.max(shownItems.length, 20) / 5) * 5 - shownItems.length);
        const detailHtml = selected ? (() => {
          const it = selected;
          const { uses, forgeUse, useCheck, useLabel, questReserved, dipsIntoReserve } = itemState(it);
          return `
          <div class="bag-detail">
            <div class="bag-detail-art">${itemArtHtml(it, 'item-art-lg')}</div>
            <div class="bag-detail-main">
              <div class="bag-detail-name">
                <strong>${sentenceRubyHtml(it.nameJa, it.reading)}</strong>
                <span>${Study.escapeHtml(it.nameKo)} · ${bagCatLabel[it.category]} · ×${it.count}</span>
              </div>
              <p class="bag-detail-desc">${quizTextHtml(it.descKo)}</p>
              ${uses.length ? uses.map(useLine).join('')
                : it.category === 'material' ? '<div class="card-ex item-use-line">지금은 퀘스트·제련·제작 사용처가 없어요. 판매해도 괜찮아요.</div>' : ''}
              ${questReserved ? `<div class="card-ex item-use-line">🔒 퀘스트용 ${questReserved}개 예약 중${dipsIntoReserve ? ' — 지금 사용하면 퀘스트 진행이 줄어요' : ' (여분부터 사용해요)'}</div>` : ''}
              <div class="bag-detail-actions">
                <button type="button" class="mini-pill-btn btn-item-tts" data-tts="${Study.escapeHtml(it.reading || it.nameJa)}">${ico('volume')} 발음</button>
                ${forgeUse ? `<button type="button" class="mini-pill-btn btn-item-forge" data-forge-kind="${forgeUse.kind}" data-forge-id="${forgeUse.id}">${ico('sword')} 대장간에서 보기</button>` : ''}
                ${it.category === 'consumable' ? `<button type="button" class="btn-claim-quest btn-item-use" data-iid="${it.id}"${useCheck && !useCheck.ok ? ' disabled' : ''}>${useLabel}</button>` : ''}
                ${it.category === 'material' ? `<span class="shop-visit-inline">판매가 ¥${(Rpg.getSellPrice ? Rpg.getSellPrice(it.id) : it.price).toLocaleString()} · 시부야 약국에서 판매</span> <button type="button" class="mini-pill-btn btn-goto-shop" data-shop-id="shop_pharmacy">${ico('compass')} 약국 안내</button>` : ''}
              </div>
            </div>
          </div>`;
        })() : '';
        bodyHtml = `
          <form class="map-search-form" id="bag-search-form">
            <label for="bag-search-input" class="visually-hidden">가방 아이템 검색</label>
            <input id="bag-search-input" name="q" type="search" class="jp-input sm" placeholder="아이템 이름·설명·사용처 검색..." value="${Study.escapeHtml(bagQuery)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
          </form>
          <div class="cat-chip-bar bag-cat-bar">${bagChip('all', '전체', inv.length)}${bagChip('consumable', '소비 아이템', cons.length)}${bagChip('material', '재료', mats.length)}${bagChip('quest', '퀘스트 물품', keys.length)}</div>
          ${bagFiltering && !shownItems.length
            ? `<div class="quest-empty-row bag-search-empty">${ico('search')} 조건에 맞는 아이템이 없어요. 검색어를 지우거나 분류를 바꿔 보세요.</div>`
            : `<div class="bag-panel">
                <div class="bag-grid" role="group" aria-label="가방 슬롯">
                  ${shownItems.map(slotHtml).join('')}
                  ${'<span class="bag-slot bag-slot-empty" aria-hidden="true"></span>'.repeat(emptySlots)}
                </div>
                ${selected ? `<div class="bag-selected-label">${Study.escapeHtml(selected.nameKo)}</div>` : ''}
              </div>
              ${detailHtml}`}
        `;
      } else if (tab === 'forge') {
        const ramen = D.SHOP_SERVICES.shop_ramen;
        const yenNow = p.yen || 0;
        // Cycle 122: forge readiness — shortfall, material sources
        // with travel, ATK/crit delta vs equipped, honest disabled
        // buttons (was: enabled until a failure toast after the tap).
        const sourceLine = (m) => {
          const src = (m.sources || [])[0];
          if (!src) return '';
          const where = src.kind !== 'drop' ? src.label
            : `${src.nameJa} (${src.nameKo}) 드롭 ${Math.round(src.dropChance * 100)}% · ${src.habitat}`;
          // Travel respects unlocked elevators (cycle 120 rule):
          // boss floors stay locked, ranges start from the deepest
          // unlocked elevator at or below the habitat ceiling.
          const elevators = [...new Set((Rpg.state.unlockedElevators || [1])
            .map(Number).filter((f) => Number.isFinite(f) && f >= 1 && f <= 20))]
            .sort((a, b) => a - b);
          let travel;
          if (src.travelKind === 'outskirts') {
            travel = `<button type="button" class="mini-pill-btn btn-forge-travel" data-kind="outskirts">${ico('compass')} 요요기 숲길로 출발</button>`;
          } else if (src.bossFloor) {
            travel = elevators.includes(src.bossFloor)
              ? `<button type="button" class="mini-pill-btn btn-forge-travel" data-kind="dungeon" data-floor="${src.bossFloor}">${ico('compass')} 미궁 ${src.bossFloor}F 보스전으로 이동</button>`
              : `<button type="button" class="mini-pill-btn btn-forge-travel" disabled>${ico('compass')} ${src.bossFloor}F 엘리베이터 해금 후 이동</button>`;
          } else {
            const ceiling = src.floors ? src.floors[1] : (src.floor || 1);
            const reachable = elevators.filter((f) => f <= ceiling);
            const floor = reachable.length ? reachable[reachable.length - 1] : 1;
            const label = !src.floors || floor >= src.floors[0]
              ? `미궁 ${floor}F로 이동` : `미궁 ${floor}F에서 탐색 시작`;
            travel = `<button type="button" class="mini-pill-btn btn-forge-travel" data-kind="dungeon" data-floor="${floor}">${ico('compass')} ${label}</button>`;
          }
          return `<div class="card-ex forge-missing-line">${ico('target')} ${Study.escapeHtml(m.item ? m.item.nameJa : m.id)} ${m.missing}개 부족 — ${Study.escapeHtml(where)} ${travel}</div>`;
        };
        // Cycle 498 (UI overhaul stage 8): forge entries are compact
        // tap rows (art thumb, ruby name, one sub line, tag); the
        // description, shortfall lines and action buttons live in
        // the expanded detail. Handler classes/data attrs unchanged.
        const forgeRow = (o) => `
          <details class="forge-row-wrap${o.eq ? ' equipped' : ''}"${o.keyAttr ? ` ${o.keyAttr}` : ''} data-forge-kind-card="${o.kind}" data-forge-state-card="${o.state}">
            <summary class="quest-row forge-row ${o.state === 'ready' ? 'ready' : o.state === 'owned' ? 'done' : ''}">
              <span class="vending-art" aria-hidden="true">${o.art}</span>
              <span class="quest-row-main"><strong>${o.titleHtml}</strong><span>${o.sub}</span></span>
              ${o.tag ? `<span class="mini-tag gold">${o.tag}</span>` : ''}
              <span class="quest-row-chevron" aria-hidden="true">▾</span>
            </summary>
            <div class="forge-row-detail">${o.detailHtml}</div>
          </details>`;
        // Cycle 173: forge kind/state filter chips. 23 cards (ramen
        // 1 + weapons 5 + craft 8 + pharmacy 9) sat in one stream,
        // actionable cards scattered among disabled ones, so "what
        // can I do right now" meant scanning every card. Each card
        // carries kind/state; owned weapons are their own state so
        // counts sum to the card total.
        const weaponEntries = D.WEAPONS.map((w) => {
          const r = Rpg.getWeaponReadiness ? Rpg.getWeaponReadiness(w.id) : null;
          const owned = r ? r.owned : Rpg.state.ownedWeapons.includes(w.id);
          const eq = Rpg.state.equippedWeapon === w.id;
          const preMissing = !owned && r && r.blockers.includes('prerequisite');
          const matsTxt = (r ? r.mats : []).map((m) =>
            `${m.item ? m.item.nameJa : m.id} ${m.have}/${m.need}${m.reserved ? ` 🔒${m.reserved}` : ''}`).join(', ');
          const deltaTxt = !eq && r && r.atkDelta
            ? ` · 장착 대비 ATK ${r.atkDelta > 0 ? '+' : ''}${r.atkDelta}${r.critDelta ? ` · 치명타 ${r.critDelta > 0 ? '+' : ''}${Math.round(r.critDelta * 100)}%` : ''}` : '';
          const missingHtml = !owned && r ? [
            r.yenShort > 0 ? `<div class="card-ex forge-missing-line">${ico('gift')} ¥${r.yenShort.toLocaleString()} 부족 (보유 ¥${yenNow.toLocaleString()} / 필요 ¥${w.yenCost.toLocaleString()})</div>` : '',
            ...r.mats.filter((m) => m.missing > 0).map(sourceLine),
          ].join('') : '';
          const wState = owned ? 'owned' : (r && r.canCraft ? 'ready' : 'blocked');
          const weaponActionHtml = owned
            ? `<button type="button" class="${eq ? 'mini-pill-btn' : 'btn-claim-quest'} btn-forge-w" data-wid="${w.id}" ${eq ? 'disabled' : ''}>${eq ? '장착 중' : '장착하기'}</button>`
            : w.grantOnly
              ? `<span class="shop-visit-inline">10F 수호자 격파 보상</span>`
              : `<button type="button" class="mini-pill-btn btn-goto-shop" data-shop-id="shop_dojo">${ico('compass')} 무기 가게(코토바 도장)에서 제련</button>`;
          return { kind: 'weapon', state: wState, html: forgeRow({
            keyAttr: `data-forge-key="weapon:${w.id}"`, kind: 'weapon', state: wState, eq,
            art: katanaArtHtml(w),
            titleHtml: `T${w.tier} ${sentenceRubyHtml(w.nameJa, w.reading)}`,
            sub: `${Study.escapeHtml(w.nameKo)}${eq ? ' · 장착 중' : owned ? ' · 보유 중' : ''}`,
            tag: `ATK ${w.atk}${Study.escapeHtml(deltaTxt)}`,
            detailHtml: `
              <div class="card-ex">${quizTextHtml(w.descKo)}</div>
              ${missingHtml}
              <div class="rpg-btn-row">
                <span class="card-ex">${owned ? '보유 중' : w.grantOnly ? '10F 수호자 격파 보상' : preMissing ? `이전 티어 ${r.prerequisite.weapon ? r.prerequisite.weapon.nameJa + '(' + r.prerequisite.weapon.nameKo + ')' : ''} 보유 필요` : `¥${w.yenCost.toLocaleString()}${matsTxt ? ' · ' + matsTxt : ''}`}</span>
                ${weaponActionHtml}
              </div>`,
          }) };
        });

        const pharmacyEntries = D.SHOP_SERVICES.shop_pharmacy.items.map((id) => {
          const it = D.ITEMS[id];
          const short = Math.max(0, it.price - yenNow);
          const pState = short ? 'blocked' : 'ready';
          return { kind: 'pharmacy', state: pState, html: forgeRow({
            kind: 'pharmacy', state: pState,
            art: itemArtHtml(it),
            titleHtml: sentenceRubyHtml(it.nameJa, it.reading),
            sub: `${Study.escapeHtml(it.nameKo)} · ¥${it.price.toLocaleString()}`,
            tag: `보유 ×${Rpg.getItemCount(id)}`,
            detailHtml: `
              <div class="card-ex">${quizTextHtml(it.descKo)}</div>
              ${short ? `<div class="card-ex forge-missing-line">${ico('gift')} ¥${short.toLocaleString()} 부족 (보유 ¥${yenNow.toLocaleString()})</div>` : ''}
              <div class="rpg-btn-row">
                <button type="button" class="mini-pill-btn btn-goto-shop" data-shop-id="shop_pharmacy">${ico('compass')} 아이템 상점(시부야 약국)에서 구매</button>
              </div>`,
          }) };
        });

        // Cycle 107: material workshop catalog preview — crafting
        // happens at the item shop (시부야 약국).
        const craftEntries = (Rpg.getCraftRecipes ? Rpg.getCraftRecipes() : []).map((r) => {
          const out = r.outputItem;
          if (!out) return null;
          const matsTxt = r.mats.map((m) =>
            `${m.item ? m.item.nameJa : m.id} ${m.have}/${m.need}${m.reserved ? ` 🔒${m.reserved}` : ''}`).join(', ');
          const missingHtml = r.mats.filter((m) => m.available < m.need).map((m) =>
            sourceLine({ ...m, missing: m.need - m.available,
              sources: Rpg.getMaterialSources ? Rpg.getMaterialSources(m.id) : [] })).join('');
          const cState = r.canCraft ? 'ready' : 'blocked';
          return { kind: 'craft', state: cState, html: forgeRow({
            keyAttr: `data-forge-key="recipe:${r.id}"`, kind: 'craft', state: cState,
            art: itemArtHtml(out),
            titleHtml: `${sentenceRubyHtml(out.nameJa, out.reading)} ×${r.outputQty || 1}`,
            sub: Study.escapeHtml(out.nameKo),
            tag: `보유 ×${Rpg.getItemCount(r.output)}`,
            detailHtml: `
              <div class="card-ex">${quizTextHtml(r.descKo)} ${quizTextHtml(out.descKo)}</div>
              ${missingHtml}
              <div class="rpg-btn-row">
                <span class="card-ex">재료: ${Study.escapeHtml(matsTxt)}</span>
                <button type="button" class="mini-pill-btn btn-goto-shop" data-shop-id="shop_pharmacy">${ico('compass')} 아이템 상점(시부야 약국)에서 제작</button>
              </div>`,
          }) };
        }).filter(Boolean);

        const ramenState = yenNow < ramen.price ? 'blocked' : 'ready';
        const forgeEntries = [
          { kind: 'ramen', state: ramenState, html: forgeRow({
            kind: 'ramen', state: ramenState,
            art: ico('flame'),
            titleHtml: `${sentenceRubyHtml('一蘭', 'いちらん')} 라멘 버프`,
            sub: 'HP 100% · 공격 +20% · 드롭 +15% (5분)',
            tag: `¥${ramen.price.toLocaleString()}`,
            detailHtml: `
            <div class="card-ex">${Study.escapeHtml(ramen.sub)}</div>
            ${yenNow < ramen.price ? `<div class="card-ex forge-missing-line">${ico('gift')} ¥${(ramen.price - yenNow).toLocaleString()} 부족 (보유 ¥${yenNow.toLocaleString()})</div>` : ''}
            <div class="rpg-btn-row">
              <button type="button" class="mini-pill-btn btn-goto-shop" data-shop-id="shop_ramen">${ico('compass')} 라멘집 위치 안내</button>
            </div>`,
          }) },
          ...weaponEntries, ...craftEntries, ...pharmacyEntries,
        ];
        const forgeStateMatch = (e, st) => st === 'all' || e.state === st;
        const forgeShown = forgeEntries.filter((e) =>
          (forgeKindFilter === 'all' || e.kind === forgeKindFilter)
          && forgeStateMatch(e, forgeStateFilter));
        const forgeKindChip = (id, label) => `<button type="button" class="cat-chip forge-kind-chip ${forgeKindFilter === id ? 'active' : ''}" data-forge-kind="${id}" aria-pressed="${forgeKindFilter === id}">${label} (${id === 'all' ? forgeEntries.length : forgeEntries.filter((e) => e.kind === id).length})</button>`;
        const forgeStateChip = (id, label) => `<button type="button" class="cat-chip forge-state-chip ${forgeStateFilter === id ? 'active' : ''}" data-forge-state="${id}" aria-pressed="${forgeStateFilter === id}">${label} (${forgeEntries.filter((e) => forgeStateMatch(e, id)).length})</button>`;
        const forgeFiltering = forgeKindFilter !== 'all' || forgeStateFilter !== 'all';
        const forgeSection = (kind, icon, label) => {
          const rows = forgeShown.filter((e) => e.kind === kind);
          if (!rows.length) return '';
          return `<div class="phone-section-label">${ico(icon)} ${label}</div><div class="quest-row-list">${rows.map((e) => e.html).join('')}</div>`;
        };
        bodyHtml = `
          <div class="rpg-chip-strip">
            <span class="rpg-head-chip">${ico('sword')} 지금 가능 ${forgeEntries.filter((e) => e.state === 'ready').length}</span>
            <span class="rpg-head-chip">보유·장착 ${forgeEntries.filter((e) => e.state === 'owned').length}</span>
            <span class="rpg-head-chip">¥${yenNow.toLocaleString()}</span>
          </div>
          <details class="rpg-head-details"><summary>자세히</summary>
            <div class="card-ex">보유한 무기는 여기서 바로 장착할 수 있어요. 무기 제련은 무기 가게(코토바 도장), 포션 구매·제작은 아이템 상점(시부야 약국), 라멘 버프는 라멘집에 방문해 이용하세요!</div>
          </details>
          <div class="cat-chip-bar forge-kind-bar">${forgeKindChip('all', '전체')}${forgeKindChip('ramen', '라멘')}${forgeKindChip('weapon', '무기')}${forgeKindChip('craft', '재료 공방')}${forgeKindChip('pharmacy', '약국')}</div>
          <div class="cat-chip-bar forge-state-bar">${forgeStateChip('all', '전체 상태')}${forgeStateChip('ready', '지금 가능')}${forgeStateChip('owned', '보유·장착')}${forgeStateChip('blocked', '부족·잠김')}</div>
          ${forgeFiltering ? `<p class="card-ex forge-filter-result">${forgeShown.length}개</p>` : ''}
          ${forgeFiltering && !forgeShown.length ? `<div class="quest-empty-row forge-filter-empty">${ico('search')} 없어요</div>` : ''}
          ${forgeSection('ramen', 'flame', '라멘 버프')}
          ${forgeSection('weapon', 'sword', '카타나 대장간')}
          ${forgeSection('craft', 'star', '재료 공방')}
          ${forgeSection('pharmacy', 'gift', '약국')}
        `;
      } else if (tab === 'dungeon') {
        // Cycle 124: floor guide from the read model — type, actual
        // spawn pool, chest/decay state today and next elevator
        // distance were invisible behind one static biome paragraph.
        // Cycle 346: all five dungeons in the hub guide. Village
        // dungeons were invisible here; selector chips switch the
        // read model, elevator entry carries the dungeonId.
        if (!window.ShibuyaDungeon && window.KotobaLazy && !render._dungeonGuideLoading) {
          render._dungeonGuideLoading = true;
          window.KotobaLazy.load('dungeon')
            .then(() => {
              render._dungeonGuideLoading = false;
              if (rpgDialog.open && hubSurfaceGeneration === rpgSurfaceGeneration
                && tab === 'dungeon') render();
            })
            .catch(() => { render._dungeonGuideLoading = false; });
        }
        const allGuides = Rpg.listDungeonGuides ? Rpg.listDungeonGuides() : [];
        const guide = allGuides.find((g) => g.dungeonId === dungeonGuideId)
          || (Rpg.getDungeonFloorGuide ? Rpg.getDungeonFloorGuide(dungeonGuideId) : null);
        // Cycle 126: forest guide — actual gather/mob tables and
        // today's full-reward quota left per item/species.
        const forest = Rpg.getOutskirtsGuide ? Rpg.getOutskirtsGuide() : null;
        const quotaText = (x) => x.exhausted
          ? `오늘 ${x.today}회 · 보상 완료, 내일 다시`
          : x.decayed
            ? `오늘 ${x.today}회 · 전액 보상 소진, 감쇠 ×0.4 ${x.decayLeft}회 남음`
            : `오늘 ${x.today}/${forest.fullPerDay}회 · 전액 보상 ${x.fullLeft}회 남음`;
        const forestRow = (title, sub, x) => `<details class="dungeon-floor-row outskirts-guide-row${x.decayed || x.exhausted ? ' unreached' : ''}">
            <summary class="guide-row-summary"><span class="quest-row-dot" aria-hidden="true"></span><strong>${quizTextHtml(title)}</strong><span class="mini-tag${x.decayed || x.exhausted ? '' : ' gold'}">${Study.escapeHtml(quotaText(x))}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
            <div class="guide-row-detail"><span>${quizTextHtml(sub)}</span></div>
          </details>`;
        const elevFloors = guide ? guide.elevatorFloors : [1, 5, 10, 15, 20];
        const unlocked = guide ? guide.unlockedElevators : (Rpg.state.unlockedElevators || [1]);
        const typeLabel = { combat: '전투층', treasure: '보물층', rest: '휴식층', boss: '보스층' };
        const floorRow = (x) => {
          const badges = [
            x.isMaxFloor ? '최고 도달' : x.reached ? '도달' : '',
            x.elevator ? (x.elevatorUnlocked ? '엘리베이터 해금' : '엘리베이터 잠김') : '',
            x.hasChest ? (x.chestOpenedToday ? '오늘 상자 완료'
              : x.richChest ? '풍성한 상자' : '상자') : '',
            x.exhaustedNext ? `오늘 ${x.visitsToday}회 방문 · 다음 보상 없음`
              : x.decayedNext ? `오늘 ${x.visitsToday}회 방문 · 다음 보상 ×0.4` : '',
            x.rareClaimedToday ? '오늘 희귀 등장 소진' : ''
          ].filter(Boolean).join(' · ');
          const mobText = x.type === 'rest' ? '몬스터 없음 · 휴식의 샘'
            : x.mobs.map((m) => `${m.nameJa}(${m.nameKo})`).join(' · ');
          // Cycle 498: guide floor rows collapse to one line;
          // biome/JLPT/mob detail expands on tap.
          return `<details class="dungeon-floor-row${x.reached ? '' : ' unreached'}">
            <summary class="guide-row-summary"><span class="quest-row-dot" aria-hidden="true"></span><strong>${x.floor}F ${typeLabel[x.type]}</strong><span class="guide-row-sub">${Study.escapeHtml(x.biomeKo)}</span>${badges ? `<span class="mini-tag gold">${Study.escapeHtml(badges)}</span>` : ''}<span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
            <div class="guide-row-detail"><span>${Study.escapeHtml(x.jlptHint || '')}</span><span>${quizTextHtml(mobText)}</span></div>
          </details>`;
        };
        // Cycle 208: elevator entry first -- the forest guide
        // (17 rows) led the dungeon tab, burying the floor buttons
        // below the fold (user: 입장 눌러도 다른 화면만 뜸).
        bodyHtml = `
          <div class="cat-chip-bar dungeon-guide-bar">${allGuides.map((g) => `<button type="button" class="cat-chip dungeon-guide-chip ${g.dungeonId === dungeonGuideId ? 'active' : ''}" data-dungeon-guide="${g.dungeonId}" aria-pressed="${g.dungeonId === dungeonGuideId}">${Study.escapeHtml(g.nameKo)} (${g.maxFloor}/${g.floorCount}F)</button>`).join('')}</div>
          <div class="phone-section-label">${ico('flame')} ${guide ? Study.escapeHtml(guide.nameKo) : '시부야 지하 미궁'} 엘리베이터 (${guide ? guide.floorCount : 20}층)</div>
          <div class="rpg-elev-grid">
            ${elevFloors.map((f) => {
              const ok = unlocked.includes(f);
              const row = guide ? guide.floors[f - 1] : null;
              const label = row && row.biomeKo ? row.biomeKo.slice(0, 4) : (D.getBiomeForFloor ? D.getBiomeForFloor(f).nameKo.slice(0, 4) : '');
              return `<button type="button" class="rpg-elev-btn btn-go-floor" data-f="${f}" data-dungeon="${guide ? guide.dungeonId : 'shibuya'}" ${ok ? '' : 'disabled'}>${f}F<span>${ok ? Study.escapeHtml(label) : '잠김'}</span></button>`;
            }).join('')}
          </div>
          <div class="phone-section-label">${ico('map')} 요요기 숲길 <span class="mini-tag">Lv.1+</span></div>
          <div class="rpg-card">
            ${forest ? `<div class="rpg-chip-strip outskirts-guide-summary"><span class="rpg-head-chip">채집 ${forest.gather.length}종 · 노드 ${forest.totalNodes}</span><span class="rpg-head-chip">몹 ${forest.mobs.length}종 · ${forest.totalMobs}마리</span><span class="rpg-head-chip">전액 보상 ${forest.fullLeftTotal}회 남음</span></div>
            <details class="rpg-head-details"><summary>자세히</summary><div class="card-ex">요요기 공원 숲길 (마을 바깥 필드) · 종·아이템마다 하루 처음 ${forest.fullPerDay}회 전액 보상, 다음 ${forest.decayPerDay}회 ×0.4, 이후 보상 없음${forest.exhaustedCount ? ` · 완료 ${forest.exhaustedCount}종` : ''} · 던전 입구</div></details>
            ${(() => {
              // Cycle 172: forest guide filter chips. The 17 gather/mob
              // rows were one mixed list with decayed rows only dimmed,
              // so planning today's full-reward farming meant scanning
              // every row; the summary gave the decayed count, not which.
              const entries = [
                ...forest.gather.map((x) => ({ kind: 'gather', x,
                  title: `${x.nameJa} (${x.nameKo})`,
                  sub: `채집 노드 ${x.nodes}개 · 보유 ${x.have}개` })),
                ...forest.mobs.map((x) => ({ kind: 'mob', x,
                  title: `${x.nameJa} (${x.nameKo})`,
                  sub: `${x.count}마리${x.dropNameJa ? ` · 드롭 ${x.dropNameJa}(${x.dropNameKo}) ${Math.round(x.dropChance * 100)}%` : ''}` }))
              ];
              const stateMatch = (e, s) => s === 'all'
                || (s === 'full' ? !e.x.decayed && !e.x.exhausted
                  : e.x.decayed || e.x.exhausted);
              const shown = entries.filter((e) =>
                (forestKindFilter === 'all' || e.kind === forestKindFilter)
                && stateMatch(e, forestStateFilter));
              const kindChip = (id, label) => `<button type="button" class="cat-chip forest-kind-chip ${forestKindFilter === id ? 'active' : ''}" data-forest-kind="${id}" aria-pressed="${forestKindFilter === id}">${label} (${id === 'all' ? entries.length : entries.filter((e) => e.kind === id).length})</button>`;
              const stateChip = (id, label) => `<button type="button" class="cat-chip forest-state-chip ${forestStateFilter === id ? 'active' : ''}" data-forest-state="${id}" aria-pressed="${forestStateFilter === id}">${label} (${entries.filter((e) => stateMatch(e, id)).length})</button>`;
              const filtering = forestKindFilter !== 'all' || forestStateFilter !== 'all';
              return `<div class="cat-chip-bar forest-kind-bar">${kindChip('all', '전체')}${kindChip('gather', '채집')}${kindChip('mob', '몹')}</div>
              <div class="cat-chip-bar forest-state-bar">${stateChip('all', '전체 상태')}${stateChip('full', '전액 보상 남음')}${stateChip('decayed', '소진')}</div>
              ${filtering ? `<p class="card-ex forest-filter-result">조건에 맞는 항목 ${shown.length}개 · 칩을 바꿔도 다른 필터는 유지돼요</p>` : ''}
              ${shown.length ? shown.map((e) => forestRow(e.title, e.sub, e.x)).join('')
                : `<div class="quest-empty-row forest-filter-empty">${ico('search')} 조건에 맞는 항목이 없어요. 종류나 상태 칩을 바꿔 보세요.</div>`}`;
            })()}`
            : '<div class="card-ex">채집 · 초급 몹 · 신사 던전 입구</div>'}
            <button type="button" id="btn-go-outskirts" class="btn-primary-sm">${ico('map')} 요요기 숲길로 출발</button>
          </div>
          ${guide ? `<div class="rpg-chip-strip dungeon-guide-line">
            <span class="rpg-head-chip">최고 ${guide.maxFloor}F</span>
            <span class="rpg-head-chip">엘리베이터 ${guide.unlockedElevators.map((f) => `${f}F`).join(' · ') || '없음'}${guide.nextElevator ? ` · 다음 해금 ${guide.nextElevator}F까지 ${guide.floorsToNextElevator}층` : ''}</span>
            <span class="rpg-head-chip">남은 상자 ${guide.chestsLeftToday}</span>
            ${guide.decayedFloorsToday ? `<span class="rpg-head-chip">감쇠 ${guide.decayedFloorsToday}층</span>` : ''}
            ${guide.exhaustedFloorsToday ? `<span class="rpg-head-chip">보상 완료 ${guide.exhaustedFloorsToday}층</span>` : ''}
          </div>
          ${(() => {
            // Cycle 171: floor filter chips. The 20 floor rows sat
            // below 17 forest rows with no way to narrow by type or
            // by today's actionable state (chest left on reached
            // floors, rare chance left on combat/treasure floors,
            // decayed next visit, unreached) when planning a run.
            const stateMatch = (x, s) => s === 'all'
              || (s === 'chest' ? x.hasChest && x.reached && !x.chestOpenedToday
                : s === 'rare' ? (x.type === 'combat' || x.type === 'treasure') && !x.rareClaimedToday
                : s === 'decayed' ? x.decayedNext || x.exhaustedNext
                : !x.reached);
            const shown = guide.floors.filter((x) =>
              (dungeonTypeFilter === 'all' || x.type === dungeonTypeFilter)
              && stateMatch(x, dungeonStateFilter));
            const typeChip = (id, label) => `<button type="button" class="cat-chip dungeon-type-chip ${dungeonTypeFilter === id ? 'active' : ''}" data-dungeon-type="${id}" aria-pressed="${dungeonTypeFilter === id}">${label} (${id === 'all' ? guide.floors.length : guide.floors.filter((x) => x.type === id).length})</button>`;
            const stateChip = (id, label) => `<button type="button" class="cat-chip dungeon-state-chip ${dungeonStateFilter === id ? 'active' : ''}" data-dungeon-state="${id}" aria-pressed="${dungeonStateFilter === id}">${label} (${guide.floors.filter((x) => stateMatch(x, id)).length})</button>`;
            const filtering = dungeonTypeFilter !== 'all' || dungeonStateFilter !== 'all';
            return `<div class="phone-section-label">${ico('list')} 층별 안내</div>
            <div class="cat-chip-bar dungeon-type-bar">${typeChip('all', '전체 층')}${typeChip('combat', '전투층')}${typeChip('treasure', '보물층')}${typeChip('rest', '휴식층')}${typeChip('boss', '보스층')}</div>
            <div class="cat-chip-bar dungeon-state-bar">${stateChip('all', '전체 상태')}${stateChip('chest', '오늘 상자 남음')}${stateChip('rare', '희귀 기회 남음')}${stateChip('decayed', '감쇠 중')}${stateChip('unreached', '미도달')}</div>
            ${filtering ? `<p class="card-ex dungeon-filter-result">조건에 맞는 층 ${shown.length}개 · 칩을 바꿔도 다른 필터는 유지돼요</p>` : ''}
            ${shown.length ? `<div class="rpg-card">${shown.map(floorRow).join('')}</div>`
              : `<div class="quest-empty-row dungeon-filter-empty">${ico('search')} 조건에 맞는 층이 없어요. 타입이나 상태 칩을 바꿔 보세요.</div>`}`;
          })()}` : ''}
        `;
      } else if (tab === 'mobdex') {
        // Cycle 23 monster codex: ecology/combat info (habitat, weak
        // element, drop, pattern), distinct from the word codex.
        // Unknown species stay silhouettes with a habitat hint only.
        // Cycle 120: the codex was a dead list — missing species
        // showed a habitat sentence with no way to go there, and a
        // registered species never linked back to the name word its
        // kill registered in the FSRS deck. Add exact missing/found
        // filters, habitat travel that respects unlocked elevators,
        // and a jump into deck management for the registered word.
        // Cycle 175: found/missing was still the only narrowing, so
        // planning a hunt by habitat, registered weakness, drop or
        // name meant scanning all 22 cards. Search + habitat chips +
        // weakness chips now combine with the state chips. Spoiler
        // rule: a missing species is searchable/filterable only by
        // its already-public habitat — its name, weakness and drop
        // never enter the haystack, and weakness chips count and
        // match registered species only.
        const dex = Rpg.getMobDex ? Rpg.getMobDex() : { entries: {}, found: 0, total: 22 };
        const weakLabel = { fire: '火 불', ice: '氷 얼음', thunder: '雷 번개', wind: '風 바람' };
        const habitat = (m) => m.isBoss
          ? `미궁 ${m.bossFloor}F 보스`
          : [m.outskirts ? '요요기 숲길' : '', m.floors ? `미궁 ${m.floors[0]}~${m.floors[1]}F` : ''].filter(Boolean).join(' · ');
        const pct = dex.total ? Math.round((dex.found / dex.total) * 100) : 0;
        const missing = Math.max(0, dex.total - dex.found);
        const elevators = [...new Set((Rpg.state.unlockedElevators || [1])
          .map(Number).filter((f) => Number.isFinite(f) && f >= 1 && f <= 20))]
          .sort((a, b) => a - b);
        const habitatActions = (m) => {
          if (m.isBoss) {
            const unlocked = elevators.includes(m.bossFloor);
            return [{ kind: 'dungeon', floor: m.bossFloor, disabled: !unlocked,
              label: unlocked ? `미궁 ${m.bossFloor}F 보스전으로 이동`
                : `${m.bossFloor}F 엘리베이터 해금 후 이동` }];
          }
          const actions = [];
          if (m.outskirts) actions.push({ kind: 'outskirts', label: '요요기 숲길로 출발' });
          if (m.floors) {
            const reachable = elevators.filter((f) => f <= m.floors[1]);
            const floor = reachable.length ? reachable[reachable.length - 1] : 1;
            actions.push({ kind: 'dungeon', floor,
              label: floor >= m.floors[0] ? `미궁 ${floor}F로 이동`
                : `미궁 ${floor}F에서 탐색 시작` });
          }
          return actions;
        };
        const habitatRank = (m) => m.outskirts ? 0
          : m.isBoss ? 100 + m.bossFloor : (m.floors ? m.floors[0] : 99);
        const allMonsters = Object.values(D.MONSTERS);
        const habitatMatch = (m, id) => id === 'all'
          || (id === 'outskirts' ? !!m.outskirts
            : id === 'boss' ? !!m.isBoss
              : !!(m.floors || m.isBoss));
        const mobHaystack = (m) => {
          const e = dex.entries[m.id];
          if (!e) return `미등록 ${habitat(m)}`.toLowerCase();
          const drop = D.ITEMS[m.dropId];
          return [m.nameJa, m.reading, m.nameKo, m.descKo,
            weakLabel[m.weak] || m.weak, habitat(m),
            drop ? drop.nameJa : '', drop ? drop.nameKo : '',
            '등록', `처치 ${e.kills || 0}`].join(' ').toLowerCase();
        };
        const mobQuery = mobDexQuery.trim().toLowerCase();
        const monsters = allMonsters
          .filter((m) => (mobDexFilter === 'all'
              || (mobDexFilter === 'missing' ? !dex.entries[m.id] : !!dex.entries[m.id]))
            && habitatMatch(m, mobDexHabitatFilter)
            && (mobDexWeakFilter === 'all'
              || (!!dex.entries[m.id] && m.weak === mobDexWeakFilter))
            && (!mobQuery || mobHaystack(m).includes(mobQuery)))
          .sort((a, b) => mobDexFilter === 'missing'
            ? habitatRank(a) - habitatRank(b)
            : mobDexFilter === 'found'
              ? (dex.entries[b.id].kills || 0) - (dex.entries[a.id].kills || 0)
              : 0);
        const mobFiltering = mobDexFilter !== 'all'
          || mobDexHabitatFilter !== 'all' || mobDexWeakFilter !== 'all' || !!mobQuery;
        const filterChip = (id, label) => `<button type="button" class="cat-chip btn-mobdex-filter ${mobDexFilter === id ? 'active' : ''}" data-mobdex-filter="${id}" aria-pressed="${mobDexFilter === id}">${label}</button>`;
        const habitatChip = (id, label) => `<button type="button" class="cat-chip mobdex-habitat-chip ${mobDexHabitatFilter === id ? 'active' : ''}" data-mobdex-habitat="${id}" aria-pressed="${mobDexHabitatFilter === id}">${label} ${allMonsters.filter((m) => habitatMatch(m, id)).length}</button>`;
        const weakChip = (id, label) => `<button type="button" class="cat-chip mobdex-weak-chip ${mobDexWeakFilter === id ? 'active' : ''}" data-mobdex-weak="${id}" aria-pressed="${mobDexWeakFilter === id}">${label} ${id === 'all' ? dex.found : allMonsters.filter((m) => dex.entries[m.id] && m.weak === id).length}</button>`;
        const cards = monsters.map((m) => {
          const e = dex.entries[m.id];
          if (!e) {
            const actions = habitatActions(m).map((a) => `
                <button type="button" class="mini-pill-btn btn-mob-habitat" data-kind="${a.kind}" data-floor="${a.floor || ''}" ${a.disabled ? 'disabled' : ''}>${ico('compass')} ${Study.escapeHtml(a.label)}</button>`).join('');
            return `
              <details class="mobdex-row-wrap missing">
                <summary class="quest-row mobdex-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>？？？</strong><span>${Study.escapeHtml(habitat(m))}</span></span><span class="mini-tag">미등록</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
                <div class="forge-row-detail"><div class="card-ex">서식 힌트: ${Study.escapeHtml(habitat(m))} — 처치하면 도감에 등록돼요.</div>
                <div class="rpg-btn-row mobdex-actions">${actions}</div></div>
              </details>`;
          }
          const drop = D.ITEMS[m.dropId];
          const firstTxt = e.firstAt
            ? `첫 처치 ${new Date(e.firstAt).toLocaleDateString('ko-KR')}`
            : '이전 기록 (처치 수는 지금부터 집계)';
          const wordCard = Study.anyCardForWord ? Study.anyCardForWord(m.nameJa) : null;
          const wordState = !wordCard ? '복습 덱에 없음'
            : wordCard.suspended ? '보류 중'
            : wordCard.queueState === 'waiting' ? '대기 중'
            : (!wordCard.nextReviewAt || new Date(wordCard.nextReviewAt).getTime() <= Date.now())
              ? '오늘 예정' : '예정됨';
          return `
            <details class="mobdex-row-wrap found">
              <summary class="quest-row mobdex-row done"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${sentenceRubyHtml(m.nameJa, m.reading)}</strong><span>${Study.escapeHtml(m.nameKo)} · 약점 ${weakLabel[m.weak] || m.weak}</span></span><span class="mini-tag gold">처치 ×${e.kills || 0}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
              <div class="forge-row-detail">
              <div class="card-ex">${quizTextHtml(m.descKo || '')}</div>
              <div class="card-ex">약점 ${weakLabel[m.weak] || m.weak} · 서식 ${Study.escapeHtml(habitat(m))} · 드롭 ${drop ? `${sentenceRubyHtml(drop.nameJa, drop.reading)} (${Study.escapeHtml(drop.nameKo)})` : '-'} ${Math.round((m.dropChance || 0) * 100)}% · ${firstTxt}</div>
              <div class="rpg-btn-row mobdex-actions">
                <button type="button" class="mini-pill-btn btn-item-tts" data-tts="${Study.escapeHtml(m.reading || m.nameJa)}">${ico('volume')} 발음</button>
                <button type="button" class="mini-pill-btn btn-mob-word" data-mob-id="${m.id}">${ico('book')} ${wordCard ? `등록 단어 보기 · ${wordState}` : '이름 단어 등록'}</button>
              </div></div>
            </details>`;
        }).join('');
        bodyHtml = `
          <div class="phone-section-label">${ico('book')} 몬스터 도감 ${dex.found}/${dex.total} (${pct}%)</div>
          <div class="lt-bar-track"><div class="lt-bar-fill" style="--p:${(dex.total ? dex.found / dex.total : 0).toFixed(4)}"></div></div>
          <div class="map-search-form mobdex-search-form">
            <label class="map-search-label" for="mobdex-search-input">${ico('search')} 몬스터 찾기</label>
            <input id="mobdex-search-input" class="map-search-input mobdex-search-input" type="search" inputmode="search" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="등록 이름·약점·드롭·서식지 검색" value="${Study.escapeHtml(mobDexQuery)}">
          </div>
          <div class="cat-chip-bar mobdex-filter-bar">${filterChip('all', `전체 ${dex.total}`)}${filterChip('missing', `미등록 ${missing}`)}${filterChip('found', `등록 ${dex.found}`)}</div>
          <div class="cat-chip-bar mobdex-habitat-bar">${habitatChip('all', '전체 서식지')}${habitatChip('outskirts', '요요기 숲길')}${habitatChip('dungeon', '미궁')}${habitatChip('boss', '보스')}</div>
          <div class="cat-chip-bar mobdex-weak-bar">${weakChip('all', '등록 약점 전체')}${weakChip('fire', weakLabel.fire)}${weakChip('ice', weakLabel.ice)}${weakChip('thunder', weakLabel.thunder)}${weakChip('wind', weakLabel.wind)}</div>
          ${mobFiltering ? `<p class="card-ex mobdex-filter-result">조건에 맞는 몬스터 ${monsters.length}종 · 미등록 종은 서식지로만 검색돼요</p>` : ''}
          ${dex.total && dex.found >= dex.total
            ? `<div class="rpg-chip-strip"><span class="rpg-head-chip">${ico('trophy')} 칭호: 시부야 생태학자</span></div>`
            : `<details class="rpg-head-details"><summary>자세히</summary><div class="card-ex mobdex-guide">미등록 종은 서식지로 바로 이동하고, 등록 종은 이름 단어의 복습 상태를 확인할 수 있어요. 약점 칩은 등록한 종만 보여줘요.</div></details>`}
          <div class="quest-row-list mobdex-row-list">${cards || '<div class="quest-empty-row mobdex-filter-empty">조건에 맞는 몬스터가 없어요. 검색어를 지우거나 전체 칩을 눌러 보세요.</div>'}</div>
        `;
      } else if (tab === 'achievements') {
        // Cycle 24 achievements: 30 kinds x 동/은/금, title-only reward.
        // Conditions are fully public — the tab doubles as a goal list.
        const Ach = window.KotobaAchievements;
        if (!Ach) {
          bodyHtml = '<div class="quest-empty-row">업적을 불러오는 중이에요. 잠시 후 다시 열어 주세요.</div>';
        } else {
          Ach.evaluate();
          const sum = Ach.getSummary();
          const pct = Math.round((sum.tierSum / sum.tierTotal) * 100);
          const tierDot = (t, cur) => `<span class="mini-tag ${cur >= t ? 'gold' : ''}">${Ach.TIER_LABELS[t]}</span>`;
          // Cycle 164: 33 cards in 4 categories with no way to narrow
          // to one family or to gold-finished vs still-progressing.
          // Category chips carry tier sum/total, state chips counts;
          // both combine, near rows stay unfiltered (jump resets).
          const achCats = [...new Set(sum.rows.map((r) => r.def.cat))];
          if (achCatFilter !== 'all' && !achCats.includes(achCatFilter)) achCatFilter = 'all';
          const achGold = sum.rows.filter((r) => r.tier >= 3).length;
          const achChip = (cls, attr, id, label, active) => `<button type="button" class="cat-chip ${cls} ${active ? 'active' : ''}" ${attr}="${Study.escapeHtml(id)}" aria-pressed="${active}">${label}</button>`;
          const achCatBar = `<div class="cat-chip-bar ach-cat-bar">${achChip('ach-cat-chip', 'data-ach-cat', 'all', `전체 카테고리 ${sum.tierSum}/${sum.tierTotal} 티어`, achCatFilter === 'all')}${achCats.map((cat) => {
            const rows = sum.rows.filter((r) => r.def.cat === cat);
            const tiers = rows.reduce((a, r) => a + r.tier, 0);
            return achChip('ach-cat-chip', 'data-ach-cat', cat, `${Study.escapeHtml(cat)} ${tiers}/${rows.length * 3} 티어`, achCatFilter === cat);
          }).join('')}</div>`;
          const achStateBar = `<div class="cat-chip-bar ach-state-bar">${achChip('ach-state-chip', 'data-ach-state', 'all', `전체 ${sum.rows.length}`, achStateFilter === 'all')}${achChip('ach-state-chip', 'data-ach-state', 'gold', `금 완료 ${achGold}`, achStateFilter === 'gold')}${achChip('ach-state-chip', 'data-ach-state', 'progress', `진행 중 ${sum.rows.length - achGold}`, achStateFilter === 'progress')}</div>`;
          const achVisible = sum.rows.filter((r) =>
            (achCatFilter === 'all' || r.def.cat === achCatFilter) &&
            (achStateFilter === 'all' || (achStateFilter === 'gold' ? r.tier >= 3 : r.tier < 3)));
          let lastCat = '';
          const cards = achVisible.map((r) => {
            const head = r.def.cat !== lastCat
              ? `<div class="phone-section-label">${Study.escapeHtml(r.def.cat)}</div>` : '';
            lastCat = r.def.cat;
            const goal = r.nextAt != null
              ? `${Math.min(r.value, r.nextAt).toLocaleString()}/${r.nextAt.toLocaleString()}${r.def.unit} · 다음 ${Ach.TIER_LABELS[r.tier + 1]}까지 ${(r.remaining || 0).toLocaleString()}${r.def.unit}`
              : `완료 · ${r.value.toLocaleString()}${r.def.unit}`;
            const frac = typeof r.progressToNext === 'number' ? r.progressToNext : 1;
            return `${head}
              <details class="ach-row-wrap" id="ach-card-${r.def.id}">
                <summary class="quest-row ach-row ${r.tier >= 3 ? 'done' : r.tier > 0 ? 'active' : ''}"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('trophy')} ${Study.escapeHtml(r.def.name)}</strong><span>${goal}</span></span><span>${tierDot(1, r.tier)} ${tierDot(2, r.tier)} ${tierDot(3, r.tier)}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary>
                <div class="forge-row-detail">
                <div class="card-ex">${Study.escapeHtml(r.def.desc)} — ${goal}</div>
                <div class="lt-bar-track"><div class="lt-bar-fill" style="--p:${frac.toFixed(4)}"></div></div>
                ${r.tier >= 3 ? `<div class="rpg-btn-row"><span class="card-ex">칭호 「${Study.escapeHtml(r.def.title)}」</span><button type="button" class="mini-pill-btn btn-ach-title" data-aid="${r.def.id}">${sum.equippedId === r.def.id ? '대표 칭호 해제' : '대표 칭호로 장착'}</button></div>` : `<div class="card-ex">금 달성 시 칭호 「${Study.escapeHtml(r.def.title)}」 (보상은 칭호만)</div>`}
                </div>
              </details>`;
          }).join('');
          // Cycle 119: lead with the next tiers within reach. The
          // 33 cards stay in category order below; these rows rank
          // by current-segment progress and jump to their card.
          const nearHtml = (sum.nearest || []).length ? `
            <div class="phone-section-label">${ico('target')} 다음 티어에 가까운 업적</div>
            <div class="ach-near-card">
              ${(sum.nearest || []).map((r) => `
                <button type="button" class="ach-near-row" data-ach-jump="${r.def.id}">
                  <span class="ach-near-main"><strong>${Study.escapeHtml(r.def.name)}</strong> <span class="mini-tag gold">다음 ${Ach.TIER_LABELS[r.tier + 1]}</span></span>
                  <span class="ach-near-meta">${Math.min(r.value, r.nextAt).toLocaleString()}/${r.nextAt.toLocaleString()}${r.def.unit} · ${(r.remaining || 0).toLocaleString()}${r.def.unit} 남음</span>
                  <span class="lt-bar-track ach-near-bar"><span class="lt-bar-fill" style="--p:${(r.progressToNext || 0).toFixed(4)}"></span></span>
                </button>`).join('')}
            </div>` : '';
          bodyHtml = `
            <div class="phone-section-label">${ico('trophy')} 업적 ${sum.tierSum}/${sum.tierTotal} 티어 (${pct}%) · 금 ${sum.goldCount}개</div>
            <div class="lt-bar-track"><div class="lt-bar-fill" style="--p:${(sum.tierSum / sum.tierTotal).toFixed(4)}"></div></div>
            ${sum.equippedTitle ? `<div class="rpg-chip-strip"><span class="rpg-head-chip">${ico('trophy')} 대표 칭호: 「${Study.escapeHtml(sum.equippedTitle)}」</span></div>` : '<details class="rpg-head-details"><summary>자세히</summary><div class="card-ex">금 티어를 달성하면 칭호가 해금돼요. 대표 칭호로 장착하면 길드 헤더에 표시됩니다. (¥/XP 보상은 없어요 — 경제 보호)</div></details>'}
            ${nearHtml}
            ${achCatBar}
            ${achStateBar}
            <div class="quest-row-list ach-row-list">${cards || '<div class="card-ex">이 조건의 업적이 없어요. 다른 카테고리나 상태를 골라 보세요.</div>'}</div>
          `;
        }
      } else if (tab === 'combat') {
        // Cycle 136: combat mechanics were only in game.js constants
        // and button title attributes, invisible on touch. The guide
        // model mirrors them and reflects the current assist level.
        const cg = Rpg.getCombatGuide ? Rpg.getCombatGuide() : null;
        if (cg) {
          const row = (title, desc) => `<details class="combat-guide-row"><summary class="guide-row-summary"><span class="quest-row-dot" aria-hidden="true"></span><strong>${title}</strong><span class="quest-row-chevron" aria-hidden="true">▾</span></summary><div class="guide-row-detail"><span>${desc}</span></div></details>`;
          const arenaState = gs && gs.arena ? gs.arena : null;
          const arenaRemaining = gs && Array.isArray(gs.enemies)
            ? gs.enemies.filter((e) => e && e.arena).length : 0;
          const arenaActive = !!(arenaState && arenaState.active && arenaRemaining > 0);
          bodyHtml = `
            <div class="rpg-card arena-entry-card">
              <div class="rpg-card-head"><strong>스크램블 전투 아레나</strong><span class="mini-tag ${arenaActive ? 'gold' : ''}">${arenaActive ? `진행 중 ${arenaState.defeated}/${arenaState.total}` : '모지바케 4체'}</span></div>
              <div class="card-ex">시부야에 있을 때만 시작할 수 있어요. 버튼을 누르면 스크램블 주변에 모지바케 4체가 나타나요.</div>
              <div class="rpg-btn-row"><button type="button" class="btn-primary-sm" id="btn-start-arena">${ico('sword')} ${arenaActive ? '전투 아레나 재개' : '전투 아레나 시작'}</button></div>
            </div>
            ${collapsibleGuideHtml('sword', '전투 안내', 'combat-guide-summary', `<strong>공격력 ${cg.atk} · 베기 기본 ${cg.slashBase} · 치명타 ${cg.critPct}%</strong><div class="card-ex">전투 어시스트: ${Study.escapeHtml(cg.assistLabel)} (받는 피해 ${Math.round(cg.assistDamageMult * 100)}% · 피격 무적 ${cg.assistInvuln}초) — 조작 설정에서 바꿀 수 있고 보상·업적·학습 기록은 줄지 않아요.`, `
            ${row('약점 속성 · 자동 선택', `적 이름표의 한자가 약점 속성이에요. 가장 가까운 적의 약점이 자동으로 선택되고, 약점 공격은 피해 ×${cg.weakMult}예요.`)}
            ${row('3연격 콤보 · 치명타', `베기를 이어가면 3번째 피니셔가 피해 ×${cg.finisherMult}예요. 치명타(${cg.critPct}%)는 피해 ×${cg.critMult}예요.`)}
            ${row('보스 그로기 (STAGGER)', `보스를 때리면 그로기 게이지가 차요 (약점 +${cg.staggerBreakGain} · 일반 +${cg.staggerHitGain}, ${cg.staggerMax}에서 발동). 그로기 ${cg.staggerSec}초 동안 피해 ×${cg.staggerMult}예요.`)}
            ${row('대시 회피', `SP ${cg.dashSpCost}를 쓰고 ${cg.dashIframesSec}초 무적이에요 (쿨다운 ${cg.dashCooldownSec}초). SP는 최대 ${cg.maxSp}, 초당 ${cg.spRegenPerSec}씩 회복돼요${cg.spRegenMult > 1 ? ` (코스튬 보너스로 ×${cg.spRegenMult.toFixed(2)})` : ''}. 앉아서 쉬면 초당 ${cg.spRegenSeatedPerSec}씩 회복돼요.`)}
            ${row('오의 게이지', `공격이 맞을 때마다 게이지가 차요 (약점 +${cg.ougiBreakGain} · 일반 +${cg.ougiHitGain}, ${cg.ougiMax}에서 준비 완료). 오의 버튼을 탭하면 즉시 발동하고 영창으로 추가타를 넣을 수 있어요. 길게 누르면 작문 오의예요.`)}
            ${row('경어 패링', `보스가 경어 문제를 내면 ${cg.parryTime}초 안에 답하세요. 처음 ${cg.parryPerfectWindow}초 안에 맞히면 PERFECT로 ${cg.parryPerfectStaggerSec}초, 그 뒤에 맞히면 GOOD으로 ${cg.parryGoodStaggerSec}초 그로기예요.`)}
            ${row('영창', `오의 영창은 ${cg.chantTime}초 제한이에요. 틀리면 시간이 ${cg.chantPenalty}초 줄어요. 복습 예정 단어가 영창에 나와 전투 회상으로 기록돼요.`)}`)}
            ${(() => { const eg = Rpg.getElementGuide ? Rpg.getElementGuide() : null; if (!eg) return ''; const erow = (title, desc) => `<details class="element-guide-row"><summary class="guide-row-summary"><span class="quest-row-dot" aria-hidden="true"></span><strong>${title}</strong><span class="quest-row-chevron" aria-hidden="true">▾</span></summary><div class="guide-row-detail"><span>${desc}</span></div></details>`; return `
            ${collapsibleGuideHtml('flame', '속성 약점 안내', 'element-guide-summary', `<strong>몬스터 ${eg.totalSpecies}종 중 도감 등록 ${eg.registeredSpecies}종</strong><div class="card-ex">적 이름표의 한자가 약점 속성이에요. 가장 가까운 적의 약점이 자동으로 선택되고 약점 공격은 피해 ×${eg.weakMult}예요. 던전 최종 보스는 雷 번개부터 시작해 그로기가 끝날 때마다 ${eg.bossRotation.join(' → ')} 순으로 약점이 바뀌어요.</div>`, `            ${eg.elements.map((el) => erow(`${el.kanji} ${el.label} (${el.kana}) 약점 ${el.total}종 · 등록 ${el.registered}/${el.total}`, el.species.map((s) => `${Study.escapeHtml(s.nameJa)}(${Study.escapeHtml(s.nameKo)}${s.isBoss ? ` · ${s.bossFloor}F 보스` : ''})${s.registered ? ' ✓' : ''}`).join(' · '))).join('')}
            `)}`; })()}
            ${(() => { const bg = Rpg.getBuffGuide ? Rpg.getBuffGuide() : null; if (!bg) return ''; const mins = (s) => (s % 60 === 0 ? `${s / 60}분` : `${s}초`); const pct = (a, d) => [a ? `공격 +${a}%` : '', d ? `드롭 +${d}%` : ''].filter(Boolean).join(' · '); const brow = (title, desc) => `<details class="buff-guide-row"><summary class="guide-row-summary"><span class="quest-row-dot" aria-hidden="true"></span><strong>${title}</strong><span class="quest-row-chevron" aria-hidden="true">▾</span></summary><div class="guide-row-detail"><span>${desc}</span></div></details>`; return `
            ${collapsibleGuideHtml('flame', '버프 안내', 'buff-guide-summary', `<strong>${bg.active ? `활성 버프: ${Study.escapeHtml(bg.active.name)} (${[bg.active.atkPct ? `공격 +${bg.active.atkPct}% ${bg.active.atkRemainingSec}초` : '', bg.active.dropPct ? `드롭 +${bg.active.dropPct}% ${bg.active.dropRemainingSec}초` : ''].filter(Boolean).join(' · ')} 남음)` : '지금 활성 버프가 없어요'}</strong><div class="card-ex">버프는 능력치별로 따로 계산돼요. 더 강한 쪽이 남고, 같은 수치면 더 늦게 끝나는 쪽으로 연장돼요 (시간이 합쳐지지는 않아요). 약한 버프를 써도 강한 버프가 사라지지 않아요. 메뉴·대화 중에는 버프 시간이 멈춰요.</div>`, `            ${bg.ramen ? brow(`${Study.escapeHtml(bg.ramen.title)} (¥${bg.ramen.price.toLocaleString()})`, `HP 100% 회복 + ${mins(bg.ramen.durationSec)}간 ${pct(bg.ramen.atkPct, bg.ramen.dropPct)}예요. 라멘집에서 먹을 수 있어요.`) : ''}
            ${bg.items.map((it) => brow(`${Study.escapeHtml(it.nameJa)}(${Study.escapeHtml(it.nameKo)}) · 보유 ${it.owned}개`, `${mins(it.durationSec)}간 ${pct(it.atkPct, it.dropPct)}${it.healHp ? ` · HP +${it.healHp}` : ''}${it.healSp ? ` · SP +${it.healSp}` : ''}예요. 약국 ¥${it.price.toLocaleString()}${it.vendingPrice ? ` · 자판기 ¥${it.vendingPrice.toLocaleString()} (그 자리에서 마셔요)` : ''}.`)).join('')}
            ${brow('펫 간식 급여', `간식을 주면 ${mins(bg.petFeed.durationSec)}간 펫 공격력이 +${bg.petFeed.atkPct}%예요. 착장 탭의 간식 급여 버튼이나 펫 메뉴에서 줄 수 있어요.`)}
            `)}`; })()}
            ${(() => { const rg = Rpg.getRecoveryGuide ? Rpg.getRecoveryGuide() : null; if (!rg) return ''; const rrow = (title, desc) => `<details class="recovery-guide-row"><summary class="guide-row-summary"><span class="quest-row-dot" aria-hidden="true"></span><strong>${title}</strong><span class="quest-row-chevron" aria-hidden="true">▾</span></summary><div class="guide-row-detail"><span>${desc}</span></div></details>`; return `
            ${collapsibleGuideHtml('flame', '회복 안내', 'recovery-guide-summary', `<strong>최대 HP ${rg.maxHp} · 보유 회복 아이템 ${rg.ownedCount}개${rg.ownedCount ? ` (합계 HP +${rg.ownedHealHp} · SP +${rg.ownedHealSp})` : ''}</strong><div class="card-ex">${rg.nextQuickPotion ? `빠른 포션(H 키·회복 버튼)은 버프 없는 가장 싼 아이템부터 써요. 다음은 ${Study.escapeHtml(rg.nextQuickPotion.nameJa)}(${Study.escapeHtml(rg.nextQuickPotion.nameKo)}) HP +${rg.nextQuickPotion.healHp}예요.` : '보유한 회복 아이템이 없어요. 약국 상점이나 길거리 자판기에서 사 두세요.'} SP는 초당 ${rg.spRegenPerSec}씩, 앉으면 초당 ${rg.spRegenSeatedPerSec}씩 회복돼요${rg.spRegenMult > 1 ? ` (코스튬 보너스로 ×${rg.spRegenMult.toFixed(2)})` : ''}.</div>`, `            ${rrow('벤치 앉기 · 화단', `벤치에 앉으면 초당 HP ${rg.bench.hpPerSec}씩 회복돼요. 한 번 앉아 최대 HP의 ${rg.bench.budgetPct}%까지, HP ${rg.bench.capPct}%를 넘기지는 않아요 (시간도 빨리 가요). 화단을 만지면 HP +${rg.planter.hp}예요 (${rg.planter.cooldownSec}초 쿨다운).`)}
            ${rrow('NPC 대화 회복', `가게 NPC와 대화하면 하루 가게당 1회 HP ${rg.talk.basePct}%를 회복해요. 대표 호감도 Lv.${rg.talk.affinityLevel} 이상이면 ${rg.talk.affinityPct}%, Lv.${rg.talk.spLevel}이면 SP도 전량 회복돼요. 길거리 NPC는 사람마다 하루 1회예요.`)}
            ${rrow('요요기 모닥불 · 명소', `요요기 숲길 모닥불에서 쉬면 HP·SP ${rg.campfire.hpPct}% 회복이에요. 명소 ${rg.landmark.spots.join('·')}를 처음 수집하면 HP ${rg.landmark.healPct}% · SP 전량, ${rg.landmark.spSpots.join('·')}는 SP 전량 회복이에요 (첫 방문만).`)}
            ${rrow('미궁 휴식의 샘', `휴식층(${rg.spring.floors.map((f) => f + 'F').join('·')})의 샘은 HP ${rg.spring.hpPct}% · SP 전량 회복이에요. 층에 들어갈 때마다 1회 쓸 수 있어요.`)}
            ${rg.ramen ? rrow(`${Study.escapeHtml(rg.ramen.title)} (¥${rg.ramen.price.toLocaleString()})`, 'HP 100% 회복에 버프까지 붙어요. 약국 포션과 자판기 음료는 가방·대장간 탭에서 가격을 볼 수 있어요.') : ''}
            ${rrow('펫 패시브 회복', rg.healPer15s > 0 ? `지금 품종은 15초마다 HP +${rg.healPer15s}씩 응원 회복해요.` : `포메라니안은 15초마다 HP +${rg.pomeranianHealPer15s}씩 응원 회복해요. 지금 품종은 이 패시브가 없어요.`)}
            ${rrow('쓰러지면', `치료비는 보유 ¥의 5% + ¥300, 최대 ¥3,000이에요. 지금 보유 ¥${rg.death.yen.toLocaleString()}이면 ¥${rg.death.fee.toLocaleString()}, 쓰러뜨린 몬스터 단어 퀴즈를 맞히면 절반인 ¥${rg.death.feeQuizCorrect.toLocaleString()}예요. 아이템·경험치·도감은 그대로고, 그 자리에서 재시도하거나 마을로 돌아갈 수 있어요.`)}
            `)}`; })()}
          `;
        }
      }

      rpgDialogBody.innerHTML = headerStats + bodyHtml;
      if (detailsSnap) restoreOpenDetails(rpgDialogBody, detailsSnap);
      else rpgDialogBody.scrollTop = 0; // cycle 716: new tab, top

      rpgDialogBody.querySelectorAll('.rpg-tab').forEach((b) => {
        b.addEventListener('click', () => { tab = b.dataset.t; Sound.ui(); render(); });
      });
      const arenaBtn = rpgDialogBody.querySelector('#btn-start-arena');
      if (arenaBtn) {
        const ghostGuard = hubGuard(arenaBtn); // cycle 727
        arenaBtn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 727
        Sound.ui();
        if (!window.KotobaGame || !window.KotobaGame.startCombatArena) {
          toast('전투 아레나를 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.');
          return;
        }
        if (window.KotobaGame.startCombatArena()) rpgDialog.close();
        });
      }
      rpgDialogBody.querySelectorAll('.btn-q-tts, .btn-item-tts').forEach((b) => {
        b.addEventListener('click', () => Sound.speakJP(b.dataset.tts));
      });
      rpgDialogBody.querySelectorAll('.ach-cat-chip').forEach((b) => {
        b.addEventListener('click', () => { achCatFilter = b.dataset.achCat || 'all'; Sound.ui(); render(); });
      });
      rpgDialogBody.querySelectorAll('.ach-state-chip').forEach((b) => {
        b.addEventListener('click', () => { achStateFilter = b.dataset.achState || 'all'; Sound.ui(); render(); });
      });
      // Cycle 167: bag category chips + debounced search with
      // focus/cursor restore (same pattern as the map search).
      rpgDialogBody.querySelectorAll('.bag-cat-chip').forEach((b) => {
        b.addEventListener('click', () => { bagCatFilter = b.dataset.bagCat || 'all'; Sound.ui(); render(); });
      });
      rpgDialogBody.querySelectorAll('.bag-slot[data-bag-item]').forEach((b) => {
        b.addEventListener('click', () => { bagSelectedId = b.dataset.bagItem; Sound.ui(); render(); });
      });
      // Cycle 171: dungeon floor type/state filter chips.
      rpgDialogBody.querySelectorAll('.dungeon-type-chip').forEach((b) => {
        b.addEventListener('click', () => { dungeonTypeFilter = b.dataset.dungeonType || 'all'; Sound.ui(); render(); });
      });
      rpgDialogBody.querySelectorAll('.dungeon-state-chip').forEach((b) => {
        b.addEventListener('click', () => { dungeonStateFilter = b.dataset.dungeonState || 'all'; Sound.ui(); render(); });
      });
      // Cycle 346: dungeon guide selector chips.
      rpgDialogBody.querySelectorAll('.dungeon-guide-chip').forEach((b) => {
        b.addEventListener('click', () => { dungeonGuideId = b.dataset.dungeonGuide || 'shibuya'; Sound.ui(); render(); });
      });
      // Cycle 172: forest guide kind/state filter chips.
      rpgDialogBody.querySelectorAll('.forest-kind-chip').forEach((b) => {
        b.addEventListener('click', () => { forestKindFilter = b.dataset.forestKind || 'all'; Sound.ui(); render(); });
      });
      rpgDialogBody.querySelectorAll('.forest-state-chip').forEach((b) => {
        b.addEventListener('click', () => { forestStateFilter = b.dataset.forestState || 'all'; Sound.ui(); render(); });
      });
      // Cycle 173: forge kind/state filter chips.
      rpgDialogBody.querySelectorAll('.forge-kind-chip').forEach((b) => {
        b.addEventListener('click', () => { forgeKindFilter = b.dataset.forgeKind || 'all'; Sound.ui(); render(); });
      });
      rpgDialogBody.querySelectorAll('.forge-state-chip').forEach((b) => {
        b.addEventListener('click', () => { forgeStateFilter = b.dataset.forgeState || 'all'; Sound.ui(); render(); });
      });
      // Cycle 174: quest chain/state filter chips.
      rpgDialogBody.querySelectorAll('.quest-chain-chip').forEach((b) => {
        b.addEventListener('click', () => { questChainFilter = b.dataset.questChain || 'all'; Sound.ui(); render(); });
      });
      rpgDialogBody.querySelectorAll('.quest-state-chip').forEach((b) => {
        b.addEventListener('click', () => { questStateFilter = b.dataset.questState || 'all'; Sound.ui(); render(); });
      });
      // Cycle 493: simple quest list expand/collapse.
      rpgDialogBody.querySelectorAll('[data-quest-toggle]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.questToggle;
          questExpandedId = (b.getAttribute('aria-expanded') === 'true') ? null : id;
          Sound.ui();
          render();
        });
      });
      // Cycle 199: bag/quest/monster searches share the IME-safe
      // debounce (composition pauses must not re-render the panel).
      const rpgSearchCommit = (setQuery, selector) => (value, selection) => {
        setQuery(value);
        render();
        restoreSearchSelection(
          rpgDialogBody.querySelector(selector), selection); // cycle 715
      };
      const bagSearchInput = rpgDialogBody.querySelector('#bag-search-input');
      const bagSearchForm = rpgDialogBody.querySelector('#bag-search-form');
      const bagSearchCtl = bindImeSafeSearch(bagSearchInput,
        rpgSearchCommit((v) => { bagQuery = v; }, '#bag-search-input'));
      if (bagSearchForm) bagSearchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (bagSearchCtl && bagSearchCtl.isComposing()) return;
        const selection = searchSelection(bagSearchInput); // cycle 715
        bagQuery = bagSearchInput.value;
        render();
        restoreSearchSelection(
          rpgDialogBody.querySelector('#bag-search-input'), selection); // cycle 715
      });
      // Cycle 174: quest search, debounced with focus restore.
      bindImeSafeSearch(rpgDialogBody.querySelector('#quest-search-input'),
        rpgSearchCommit((v) => { questQuery = v; }, '#quest-search-input'));
      // Cycle 175: monster search, debounced with focus restore.
      bindImeSafeSearch(rpgDialogBody.querySelector('#mobdex-search-input'),
        rpgSearchCommit((v) => { mobDexQuery = v; }, '#mobdex-search-input'));
      rpgDialogBody.querySelectorAll('.ach-near-row').forEach((b) => {
        b.addEventListener('click', () => {
          let card = rpgDialogBody.querySelector('#ach-card-' + b.dataset.achJump);
          if (!card) {
            // Cycle 164: target filtered out — reset filters, rerender.
            achCatFilter = 'all'; achStateFilter = 'all'; render();
            card = rpgDialogBody.querySelector('#ach-card-' + b.dataset.achJump);
            if (!card) return;
          }
          Sound.ui();
          rpgDialogBody.querySelectorAll('.ach-card-highlight')
            .forEach((c) => c.classList.remove('ach-card-highlight'));
          card.open = true; // cycle 499: ach rows are details folds
          card.classList.add('ach-card-highlight');
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
      rpgDialogBody.querySelectorAll('.btn-ach-title').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          if (window.KotobaAchievements && window.KotobaAchievements.equipTitle(b.dataset.aid)) {
            Sound.ui();
            render();
          }
        });
      });
      // Cycle 16: main quests open with the giver's scene + expression
      // choice before the accept lands. Skipping records 'plain'.
      function playIntroThen(q, after) {
        playStoryScene({
          title: q.title,
          lines: q.story.intro,
          choice: q.story.choice,
          onChoice: (tone, opt) => recordStoryChoice(q.id, tone, opt),
          onDone: after
        });
      }
      // Cycle 552: no accept/complete in the note — talk to the giver NPC.
      rpgDialogBody.querySelectorAll('.btn-q-story').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          const q = Rpg.getQuestDef(b.dataset.qid);
          if (q && q.story) playIntroThen(q, render);
        });
      });
      const ngBtn = rpgDialogBody.querySelector('#btn-ngplus');
      if (ngBtn) {
        let armed = false;
        let armedAt = 0; // cycle 686
        const ngOrigLabel = ngBtn.textContent;
        const ngGhostGuard = hubGuard(ngBtn); // cycle 727
        ngBtn.addEventListener('click', (e) => {
          if (!ngGhostGuard(e)) return; // cycle 727
          // Cycle 701: no expiry meant a stale 정말 시작 label
          // confirmed NG+ (main-quest reset) in one later tap.
          if (!armed || performance.now() - armedAt > 6000) {
            armed = true;
            armedAt = performance.now(); // cycle 686
            const armAt = armedAt;
            ngBtn.textContent = '정말 시작할까요? 메인 퀘스트가 초기화돼요';
            setTimeout(() => {
              if (armed && armedAt === armAt
                && performance.now() - armedAt > 6000) {
                armed = false;
                ngBtn.textContent = ngOrigLabel;
              }
            }, 6100);
            Sound.ui();
            return;
          }
          if (!confirmTapAllowed(armedAt, performance.now())) return; // cycle 686
          const res = Rpg.startNgPlus ? Rpg.startNgPlus() : null;
          if (res && res.ok) { Sound.levelUp(); toast(res.msg); }
          else { Sound.hit(); toast(res ? res.msg : 'NG+를 시작할 수 없어요.'); }
          render();
        });
      }
      const endingReplayBtn = rpgDialogBody.querySelector('#btn-ending-replay');
      if (endingReplayBtn) {
        const endingGhostGuard = hubGuard(endingReplayBtn); // cycle 727
        endingReplayBtn.addEventListener('click', (e) => {
          if (!endingGhostGuard(e)) return; // cycle 727
          const q = D.QUESTS.find((x) => x.story && x.story.ending);
          if (q) playEndingScene(q, (Rpg.getStoryFlag && Rpg.getStoryFlag(q.id)) || 'plain', render);
        });
      }
      rpgDialogBody.querySelectorAll('.btn-q-go').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          rpgDialog.close();
          guideToQuest(b.dataset.qid);
        });
      });
      rpgDialogBody.querySelectorAll('.btn-item-use').forEach((b) => {
        const ghostGuard = bindQuizOptionGhostGuard(b, hubRenderedAt);
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 706
          // Cycle 706: using into the quest reserve needs a second
          // tap (600ms dwell, 6s expiry), like other irreversible
          // spends; surplus use stays one tap.
          const reservedNow = Rpg.getQuestReservedCount
            ? Rpg.getQuestReservedCount(b.dataset.iid) : 0;
          if (reservedNow > 0 && Rpg.getItemCount(b.dataset.iid) <= reservedNow
            && !(bagUseArm.id === b.dataset.iid
              && performance.now() - bagUseArm.at <= 6000)) {
            bagUseArm = { id: b.dataset.iid, at: performance.now() };
            Sound.ui();
            render();
            scheduleConfirmArmLabelRestore(() =>
              rpgDialogBody.querySelector(`.btn-item-use[data-iid="${b.dataset.iid}"]`));
            return;
          }
          if (bagUseArm.id === b.dataset.iid
            && !confirmTapAllowed(bagUseArm.at, performance.now())) return; // cycle 706
          bagUseArm = { id: '', at: 0 };
          const live = window.KotobaGame && window.KotobaGame.getState ? window.KotobaGame.getState() : null;
          const inDungeon = liveInDungeon(live);
          const res = Rpg.useConsumable(b.dataset.iid, live
            ? { hp: live.hp, maxHp: live.maxHp, sp: live.sp, maxSp: live.maxSp, inDungeon } : undefined);
          if (res.ok) {
            if (res.effect !== 'dungeon_return') {
              window.dispatchEvent(new CustomEvent('kotoba:consumable-used', {
                detail: {
                  healedPct: live && live.maxHp > 0 ? (res.healedHp || 0) / live.maxHp : 0,
                  healSp: res.healSp || 0,
                  buff: !!(res.item && (res.item.buffAtkPct || res.item.buffDropPct))
                }
              }));
            } else {
              Sound.reward();
            }
            if (Sound.playItemVoice) Sound.playItemVoice(b.dataset.iid, 'use', res.item ? res.item.reading : null);
            if (window.KotobaGame && window.KotobaGame.healPlayer) window.KotobaGame.healPlayer(res.healHp, res.healSp);
            toast(res.msg);
            // Cycle 424: return-charm portal — close bag/phone and
            // return to the dungeon surface entrance.
            if (res.effect === 'dungeon_return' && window.KotobaGame) {
              const dId = live.dungeonId || 'shibuya';
              if (rpgDialog && rpgDialog.open) rpgDialog.close();
              if (window.KotobaGame.closePhone) window.KotobaGame.closePhone();
              if (dId === 'shibuya') window.KotobaGame.enterOutskirts({ from: 'dungeon' });
              else window.KotobaGame.returnFromDungeon({ dungeonId: dId });
              return;
            }
            render();
          } else { Sound.hit(); toast(res.msg); }
        });
      });
      // Cycle 121: bag material -> forge card jump with highlight.
      // Cycle 173: reset forge filters so the target card shows.
      rpgDialogBody.querySelectorAll('.btn-item-forge').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          tab = 'forge';
          forgeKindFilter = 'all'; forgeStateFilter = 'all';
          Sound.ui();
          render();
          const card = rpgDialogBody.querySelector(
            `[data-forge-key="${b.dataset.forgeKind}:${b.dataset.forgeId}"]`);
          if (card) {
            card.open = true; // cycle 498: forge rows are details folds
            card.classList.add('forge-highlight');
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      });
      rpgDialogBody.querySelectorAll('.btn-forge-w').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          const res = Rpg.craftOrEquipWeapon(b.dataset.wid);
          if (res.ok) { if (!res.forged) Sound.levelUp(); toast(res.msg); render(); }
          else { Sound.hit(); toast(res.msg); }
        });
      });
      rpgDialogBody.querySelectorAll('.btn-goto-shop').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          navigateToShop(b.dataset.shopId, 'rpg');
        });
      });
      // Cycle 120: monster-codex actions. Habitat buttons reuse the
      // same travel entry points as the dungeon tab; the word button
      // opens deck management filtered to the kill-registered card
      // (registering it first for legacy/seeded entries without one).
      rpgDialogBody.querySelectorAll('.btn-mobdex-filter').forEach((b) => {
        b.addEventListener('click', () => {
          mobDexFilter = b.dataset.mobdexFilter || 'all';
          Sound.ui();
          render();
        });
      });
      // Cycle 175: monster habitat/weakness chips.
      rpgDialogBody.querySelectorAll('.mobdex-habitat-chip').forEach((b) => {
        b.addEventListener('click', () => {
          mobDexHabitatFilter = b.dataset.mobdexHabitat || 'all';
          Sound.ui();
          render();
        });
      });
      rpgDialogBody.querySelectorAll('.mobdex-weak-chip').forEach((b) => {
        b.addEventListener('click', () => {
          mobDexWeakFilter = b.dataset.mobdexWeak || 'all';
          Sound.ui();
          render();
        });
      });
      rpgDialogBody.querySelectorAll('.btn-mob-habitat:not([disabled]), .btn-forge-travel:not([disabled])').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          Sound.ui();
          rpgDialog.close();
          if (!window.KotobaGame) return;
          if (b.dataset.kind === 'outskirts') window.KotobaGame.enterOutskirts();
          else {
            const f = Number(b.dataset.floor) || 1;
            window.KotobaGame.enterDungeon(f, f > 1 ? { viaElevator: true } : undefined);
          }
        });
      });
      rpgDialogBody.querySelectorAll('.btn-mob-word').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          const m = D.MONSTERS[b.dataset.mobId];
          if (!m) return;
          if (Study.anyCardForWord && !Study.anyCardForWord(m.nameJa) && Study.registerWord) {
            Study.registerWord({
              word: m.nameJa, reading: m.reading, meaning: m.nameKo,
              exampleJa: `${m.nameJa}を倒しました。`,
              exampleKo: `${m.nameKo}을(를) 처치했습니다.`,
              source: '시부야 RPG 토벌'
            });
          }
          deckQuery = m.nameJa;
          deckFilter = 'all';
          deckManageOpen = true;
          Sound.ui();
          rpgDialog.close();
          if (window.KotobaGame && window.KotobaGame.openPhone) {
            window.KotobaGame.openPhone('review');
          } else {
            renderPhoneTab('review');
          }
          const panel = phoneBody.querySelector('.deck-manage');
          if (panel) panel.scrollIntoView({ block: 'start' });
        });
      });
      const goOut = rpgDialogBody.querySelector('#btn-go-outskirts');
      if (goOut) {
        const ghostGuard = hubGuard(goOut); // cycle 727
        goOut.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          rpgDialog.close();
          if (window.KotobaGame) window.KotobaGame.enterOutskirts();
        });
      }
      rpgDialogBody.querySelectorAll('.btn-go-floor').forEach((b) => {
        const ghostGuard = hubGuard(b); // cycle 727
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 727
          const f = Number(b.dataset.f) || 1;
          const dId = b.dataset.dungeon || 'shibuya';
          rpgDialog.close();
          if (window.KotobaGame) window.KotobaGame.enterDungeon(f, { dungeonId: dId, viaElevator: f > 1 });
        });
      });
    }

    render();
    showDialogAtTop(rpgDialog, rpgDialogBody); // cycle 718
  }

  // =========================================================================
  // 6b. CYCLE 13: STREET VENDING MACHINE (自動販売機)
  // Drinks are consumed on the spot at street prices (~40% of pharmacy).
  // =========================================================================
  // Cycle 182 (user feedback): map learning points teach topic word
  // pools, not a single word. Vending words are tap-to-register like
  // shop board items. [word, reading, meaningKo, exampleJa, exampleKo]
  const VENDING_WORDS = [
    ['飲み物', 'のみもの', '음료', '冷たい飲み物がほしいです。', '시원한 음료가 갖고 싶어요.'],
    ['冷たい', 'つめたい', '차갑다', '冷たいお茶をください。', '시원한 차를 주세요.'],
    ['温かい', 'あたたかい', '따뜻하다', '温かいコーヒーが飲みたいです。', '따뜻한 커피를 마시고 싶어요.'],
    ['お釣り', 'おつり', '거스름돈', 'お釣りを取り忘れないでください。', '거스름돈을 잊지 말고 챙기세요.'],
    ['硬貨', 'こうか', '동전', '硬貨を入れます。', '동전을 넣습니다.'],
    ['お札', 'おさつ', '지폐', '千円札が使えます。', '천 엔 지폐를 쓸 수 있어요.'],
    ['売り切れ', 'うりきれ', '품절', '人気の飲み物は売り切れです。', '인기 음료는 품절이에요.'],
    ['返却口', 'へんきゃくぐち', '반환구', '返却口にお金が戻ります。', '반환구로 돈이 돌아와요.']
  ];
  function openVendingModal(lazyIntent) {
    if (lazyIntent && !lazyDialogStillValid(rpgDialog, lazyIntent)) return;
    const Rpg = window.KotobaRpg;
    const D = window.KotobaRpgData;
    if (!rpgDialog) return;
    if (!Rpg || !D || !D.VENDING) {
      if (window.KotobaLazy) {
        toast('불러오는 중…');
        const intent = lazyDialogIntent(rpgDialog);
        window.KotobaLazy.load('rpg')
          .then(() => openVendingModal(intent))
          .catch(() => toast('로딩에 실패했어요. 다시 시도해 주세요.'));
      }
      return;
    }
    setRpgDialogTitle('자동판매기');
    if (Study && Study.openShopSession) Study.openShopSession('street_vending');
    // Cycle 479: finishing the 8-word vending set pays the one-time
    // completion reward (claim is idempotent in the engine, so
    // checking on open also covers words collected elsewhere).
    function maybeClaimVendingWords() {
      if (!Study || !Study.claimVendingWordCompletion) return false;
      const done = VENDING_WORDS.filter(([word, reading, meaning]) => Study.codexState({ word, reading, meaning }) === 'collected').length;
      if (Study.claimVendingWordCompletion(done, VENDING_WORDS.length)) {
        Sound.levelUp();
        toast(`자판기 단어 완성! +¥500 · XP +10 (${done}/${VENDING_WORDS.length})`);
        return true;
      }
      return false;
    }
    function render() {
      // Cycle 711: the context button opens the vending modal on
      // pointerdown, so the opening tap's click (or a double-tap
      // after buying, when the list re-renders in the same spot)
      // could land on a drink buy button and spend yen on an
      // unchosen drink, or register an unchosen word row.
      const vendingRenderedAt = performance.now();
      const p = Study ? Study.profile : { yen: 0 };
      // Cycle 497: vending drinks/words as compact rows, no explainer
      // cards. Buy/word handler classes + data attrs unchanged.
      const liveGs = window.KotobaGame && window.KotobaGame.getState
        ? window.KotobaGame.getState() : null;
      const gaugesFull = !!(liveGs && liveGs.hp >= liveGs.maxHp && liveGs.sp >= liveGs.maxSp);
      const rows = D.VENDING.map((v) => {
        const it = D.ITEMS[v.itemId];
        if (!it) return '';
        const afford = (p.yen || 0) >= v.price;
        // Cycle 584: pure-heal drink at full HP+SP = yen for nothing.
        // Cycle 590: buff drink too, when the active buff covers it.
        const buffCovered = gaugesFull && (it.buffAtkPct || it.buffDropPct)
          && Rpg.isBuffCovered
          && Rpg.isBuffCovered(it.buffAtkPct, it.buffDropPct, it.buffDurationSec);
        const noBenefit = gaugesFull && (!(it.buffAtkPct || it.buffDropPct) || buffCovered);
        return `
          <div class="quest-row shelf-row ${afford ? 'available' : 'done'}">
            <span class="vending-art" aria-hidden="true">${itemArtHtml(it)}</span>
            <span class="quest-row-main"><strong>${sentenceRubyHtml(it.nameJa, it.reading)}</strong><span>${Study.escapeHtml(it.nameKo)} · 약국 정가 ¥${it.price.toLocaleString()}</span></span>
            <button type="button" class="btn-claim-quest shelf-row-btn btn-vending-buy" data-iid="${it.id}" ${afford && !noBenefit ? '' : 'disabled'}>${noBenefit ? (buffCovered ? '효과 없음' : 'HP·SP 가득') : `사서 마시기 ¥${v.price.toLocaleString()}`}</button>
          </div>`;
      }).join('');
      const vendingDone = VENDING_WORDS.filter(([word, reading, meaning]) => Study.codexState({ word, reading, meaning }) === 'collected').length;
      const wordRows = VENDING_WORDS.map(([word, reading, meaning], i) => {
        const collected = Study.codexState({ word, reading, meaning }) === 'collected';
        return `
          <button type="button" class="quest-row menu-row btn-vending-word ${collected ? 'done' : 'available'}" data-i="${i}" aria-label="${Study.escapeHtml(word)} ${Study.escapeHtml(meaning)}">
            <span class="quest-row-dot" aria-hidden="true"></span>
            <span class="quest-row-main"><strong>${sentenceRubyHtml(word, reading)}</strong><span>${Study.escapeHtml(meaning)}</span></span>
            <span class="quest-row-chevron" aria-hidden="true">${collected ? '♪' : '＋'}</span>
          </button>`;
      }).join('');
      rpgDialogBody.innerHTML = `
        <div class="phone-section-label">${ico('snack')} <ruby>自動販売機<rt>じどうはんばいき</rt></ruby> 자판기 · 보유 ¥${(p.yen || 0).toLocaleString()}</div>
        <div class="quest-row-list">${rows}</div>
        <div class="phone-section-label board-topic-label">${ico('book')} 자판기에서 쓰는 단어 ${vendingDone}/${VENDING_WORDS.length}</div>
        <div class="quest-row-list">${wordRows}</div>`;
      rpgDialogBody.querySelectorAll('.btn-vending-word').forEach((b) => {
        const ghostGuard = bindQuizOptionGhostGuard(b, vendingRenderedAt);
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 711
          const [word, reading, meaning, exampleJa, exampleKo] = VENDING_WORDS[Number(b.dataset.i)];
          const added = Study.registerWord({ word, reading, meaning, exampleJa, exampleKo, source: '시부야 거리 자판기 · 음료·계산' });
          if (added) Sound.reward(); else Sound.ui();
          if (Sound.speakJP) Sound.speakJP(wordTtsText(word, reading), null, 2);
          if (added) toast(`새 단어 등록! ${word}(${reading}) = ${meaning}`);
          maybeClaimVendingWords();
          render();
        });
      });
      rpgDialogBody.querySelectorAll('.btn-vending-buy').forEach((b) => {
        const ghostGuard = bindQuizOptionGhostGuard(b, vendingRenderedAt);
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 711
          const live = window.KotobaGame && window.KotobaGame.getState
            ? window.KotobaGame.getState() : null;
          const res = Rpg.buyVendingDrink(b.dataset.iid, live
            ? { hp: live.hp, maxHp: live.maxHp, sp: live.sp, maxSp: live.maxSp } : undefined);
          if (res.ok) {
            Sound.reward();
            if (Sound.playItemVoice) Sound.playItemVoice(b.dataset.iid, 'use', res.item ? res.item.reading : null);
            if (window.KotobaGame && window.KotobaGame.healPlayer) window.KotobaGame.healPlayer(res.healHp, res.healSp);
            if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
            toast(res.msg);
            render();
          } else { Sound.hit(); toast(res.msg); }
        });
      });
    }
    render();
    showDialogAtTop(rpgDialog, rpgDialogBody); // cycle 718
    if (maybeClaimVendingWords()) render();
  }

  // =========================================================================
  // 6c. CYCLE 19: SHOP BOARD MENU COMPLETION + DISPLAY 3 SLOTS
  // Board = menu list (tap an item to register its word; 12 slots incl.
  // the board word). Display = today's word / due word / silhouette.
  // Regular-customer stamp status rides along in both modals.
  // =========================================================================
  // Cycle 497 (UI overhaul stage 7): regular/affinity status was two
  // full text cards above every board/display modal. Now one chip
  // strip; the greeting + numbers fold into a details toggle.
  function regularChip(shopId) {
    if (!Study || !Study.getShopRegular) return '';
    const r = Study.getShopRegular(shopId);
    const stars = '★'.repeat(r.level) + '☆'.repeat(3 - r.level);
    return `<span class="rpg-head-chip">단골 ${stars} Lv.${r.level}</span>`;
  }
  function regularDetail(shopId) {
    if (!Study || !Study.getShopRegular) return '';
    const r = Study.getShopRegular(shopId);
    const next = r.thresholds[r.level];
    return `단골 도장 · 소품 사용 ${r.total}회`
      + `${next ? ` (다음 단계까지 ${next - r.total}회 · 종류별 하루 1회)` : ' · 최고 단골!'}`;
  }
  function affinityChip(shopId) {
    if (!Study || !Study.getNpcAffinity) return '';
    const rep = window.KotobaRpgData && window.KotobaRpgData.SHOP_REPS
      ? window.KotobaRpgData.SHOP_REPS[shopId] : null;
    if (!rep) return '';
    const a = Study.getNpcAffinity(shopId);
    const hearts = '♥'.repeat(a.level) + '♡'.repeat(4 - a.level);
    return `<span class="rpg-head-chip">${Study.escapeHtml(rep.name)} ${hearts} Lv.${a.level}</span>`;
  }
  function affinityDetail(shopId) {
    if (!Study || !Study.getNpcAffinity) return '';
    const rep = window.KotobaRpgData && window.KotobaRpgData.SHOP_REPS
      ? window.KotobaRpgData.SHOP_REPS[shopId] : null;
    if (!rep) return '';
    const a = Study.getNpcAffinity(shopId);
    const line = rep.lines[Math.min(a.level, rep.lines.length - 1)];
    return `${Study.escapeHtml(rep.name)} (${sentenceRubyHtml(rep.titleJa, rep.reading)}) ${Study.escapeHtml(a.title)}`
      + `<br>「${quizTextHtml(line)}」`
      + `<br>호감도 ${a.pts}pt${a.nextAt ? ` · 다음 단계까지 ${a.nextAt - a.pts}pt` : ' · 최고 단계!'}`
      + ` · 대화 회복 하루 1회 ${Math.round(a.healPct * 100)}%${a.questYenPct ? ` · 의뢰 보상 ¥+${a.questYenPct}%` : ''}`;
  }
  function shopStatusHtml(shopId, opts) {
    const chips = ((opts && opts.regular === false) ? '' : regularChip(shopId))
      + affinityChip(shopId);
    if (!chips) return '';
    const details = [((opts && opts.regular === false) ? '' : regularDetail(shopId)),
      affinityDetail(shopId)].filter(Boolean).join('<br>');
    return `<div class="rpg-chip-strip">${chips}</div>`
      + (details ? `<details class="rpg-head-details"><summary>자세히</summary><div class="card-ex">${details}</div></details>` : '');
  }

  // Cycle 552 (user feedback): quest accept/report happens by
  // talking to the giver NPC in their shop (Animal Crossing style).
  // The Kotoba note quest tab is read-only tracking now. This panel
  // renders at the top of every shop surface (counter, display,
  // menu board) when that shop's NPC has something to say.
  function npcQuestHtml(shop) {
    const Rpg = window.KotobaRpg;
    if (!Rpg || !Rpg.getNpcQuests || !shop) return '';
    const nq = Rpg.getNpcQuests(shop.id);
    const total = nq.available.length + nq.ready.length + nq.active.length;
    if (!total) return '';
    const card = (q, kind) => {
      const objs = q.progress || (Rpg.getQuestPreview
        ? Rpg.getQuestPreview(q.id).objectives : q.objectives || []);
      const btn = kind === 'available'
        ? `<button type="button" class="btn-claim-quest btn-npc-q-accept" data-qid="${q.id}">${ico('chat')} 부탁 들어주기</button>`
        : kind === 'ready'
          ? `<button type="button" class="btn-claim-quest btn-npc-q-complete" data-qid="${q.id}">${ico('gift')} 보고하고 보상 받기</button>`
          : ((q.story && !(Rpg.getStoryFlag && Rpg.getStoryFlag(q.id))
            ? `<button type="button" class="mini-pill-btn btn-npc-q-story" data-qid="${q.id}">${ico('chat')} 이야기 듣기</button>` : '')
            // Cycle 580: an active quest talked about at its giver had
            // no next step -- the player had to reopen the board just
            // to track/guide toward the objective.
            + `<button type="button" class="mini-pill-btn btn-npc-q-guide" data-qid="${q.id}">${ico('compass')} 목표 안내</button>`);
      const isTracked = kind === 'active' && Rpg.getTrackedQuest
        && Rpg.getTrackedQuest() && Rpg.getTrackedQuest().id === q.id;
      const stateLabel = kind === 'available' ? '새 부탁' : kind === 'ready' ? '보고 가능'
        : isTracked ? '진행 중 · 추적 중' : '진행 중';
      return `<div class="npc-quest-card ${kind}">
        <div class="rpg-card-head"><strong>${Study.escapeHtml(q.title)}</strong>
        <span class="mini-tag ${kind === 'active' ? '' : 'gold'}">${stateLabel}</span></div>
        <div class="npc-quest-bubble"><span class="npc-quest-speaker">${Study.escapeHtml(q.giverName || '')}</span>
        <div class="rpg-jp-quote">${promptRubyHtml(q.jpPrompt || '')} <button type="button" class="mini-pill-btn btn-npc-q-tts" data-tts="${Study.escapeHtml((q.jpPrompt || '').replace(/\([^)]*\)/g, ''))}" aria-label="퀘스트 대사 듣기">${ico('volume')}</button></div>
        <div class="card-ex">${quizTextHtml(q.descKo || '')}</div></div>
        <div class="rpg-obj-list">${objs.map((o) => `<span class="rpg-obj-pill ${o.done ? 'done' : ''}">${o.done ? ico('check') + ' ' : ''}${objectiveHtml(Rpg, o)}</span>`).join('')}</div>
        ${q.hintKo ? `<div class="card-ex quest-preview-line">${ico('star')} ${Study.escapeHtml(q.hintKo)}</div>` : ''}
        ${kind === 'available' && Rpg.getQuestPreview ? (() => { const pv = Rpg.getQuestPreview(q.id); if (!pv) return '';
          const notes = [`보상: +${pv.rewards.xp} XP · +¥${pv.rewards.yen.toLocaleString()} · 스탬프 +${pv.rewards.stamps}`];
          if (pv.grantItems.length) notes.push(`수주 시 지급: ${pv.grantItems.map((i) => `${i.nameJa}(${i.nameKo}) ×${i.qty}`).join(', ')}`);
          if (pv.consumeItems) notes.push('완료 시 모은 재료가 소모돼요.');
          if (pv.readyOnAccept) notes.push('이미 목표를 갖춰 수주 즉시 완료할 수 있어요.');
          return notes.map((n) => `<div class="card-ex quest-preview-line">${Study.escapeHtml(n)}</div>`).join(''); })() : ''}
        ${btn ? `<div class="rpg-btn-row">${btn}</div>` : ''}
      </div>`;
    };
    return `<div class="phone-section-label">${ico('chat')} 의뢰인과의 대화</div>`
      + nq.ready.map((q) => card(q, 'ready')).join('')
      + nq.available.map((q) => card(q, 'available')).join('')
      + nq.active.map((q) => card(q, 'active')).join('');
  }

  function bindNpcQuestActions(rerender) {
    const Rpg = window.KotobaRpg;
    if (!Rpg || !rpgDialogBody) return;
    // Cycle 705: the quest panel renders at the top of every shop
    // surface, but its accept/complete/guide/story buttons had no
    // ghost-click guard (cycle 685 covered the shop spend buttons
    // below them). The context button opens the shop on
    // pointerdown, so the opening tap's click could land on
    // "부탁 들어주기"/"보고하고 보상 받기" under the finger --
    // accepting a quest with no abandon path, or completing one
    // and consuming its materials unchosen. A double-tap after
    // completing could likewise accept the next quest rendered in
    // the same spot. Bind runs right after each render, so its
    // timestamp is the render time for the 450ms window.
    const questRenderedAt = performance.now();
    const refreshMarkers = () => {
      if (window.ShibuyaInteriors && window.ShibuyaInteriors.refreshIndoorCompletion) {
        window.ShibuyaInteriors.refreshIndoorCompletion(Study);
      }
    };
    const playIntro = (q, after) => playStoryScene({
      title: q.title, lines: q.story.intro, choice: q.story.choice,
      onChoice: (tone, opt) => recordStoryChoice(q.id, tone, opt),
      onDone: after
    });
    rpgDialogBody.querySelectorAll('.btn-npc-q-tts').forEach((b) => {
      b.addEventListener('click', () => Sound.speakJP(b.dataset.tts));
    });
    rpgDialogBody.querySelectorAll('.btn-npc-q-accept').forEach((b) => {
      const ghostGuard = bindQuizOptionGhostGuard(b, questRenderedAt);
      b.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 705
        const q = Rpg.getQuestDef(b.dataset.qid);
        const doAccept = () => {
          const res = Rpg.acceptQuest(b.dataset.qid);
          if (res.ok) Sound.reward(); else Sound.hit();
          toast(res.msg);
          refreshMarkers();
          rerender();
        };
        if (q && q.story && !(Rpg.getStoryFlag && Rpg.getStoryFlag(q.id))) playIntro(q, doAccept);
        else doAccept();
      });
    });
    rpgDialogBody.querySelectorAll('.btn-npc-q-guide').forEach((b) => {
      const ghostGuard = bindQuizOptionGhostGuard(b, questRenderedAt);
      b.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 705
        if (rpgDialog && rpgDialog.open) rpgDialog.close();
        guideToQuest(b.dataset.qid);
      });
    });
    rpgDialogBody.querySelectorAll('.btn-npc-q-story').forEach((b) => {
      const ghostGuard = bindQuizOptionGhostGuard(b, questRenderedAt);
      b.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 705
        const q = Rpg.getQuestDef(b.dataset.qid);
        if (q && q.story) playIntro(q, rerender);
      });
    });
    rpgDialogBody.querySelectorAll('.btn-npc-q-complete').forEach((b) => {
      const ghostGuard = bindQuizOptionGhostGuard(b, questRenderedAt);
      b.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 705
        const q = Rpg.getQuestDef(b.dataset.qid);
        const res = Rpg.completeQuest(b.dataset.qid);
        if (!res.ok) { Sound.hit(); toast(res.msg); return; }
        Sound.levelUp();
        const after = () => {
          applyRewardFeedback(res.studyReward,
            res.msg + (res.nextMain
              ? ` · 다음 메인: ${res.nextMain.title} — ${res.nextMain.giverName}에게 가서 이야기해 보세요` : ''));
          refreshMarkers();
          rerender();
        };
        if (q && q.story && q.story.ending) playEndingScene(q, res.storyTone || 'plain', after);
        else if (q && q.story && q.story.outro) {
          playStoryScene({ title: q.title,
            lines: q.story.outro[res.storyTone] || q.story.outro.plain || [],
            doneLabel: '보상 확인', finishOnClose: true, onDone: after });
        } else after();
      });
    });
  }

  // Cycle 561 (play audit P0-3): tapping the !/? giver NPC opens the
  // quest talk directly instead of the lesson. Board/display keep the
  // same panel at their top; this is the focused Animal Crossing talk.
  function openNpcQuestModal(shop, lazyIntent) {
    if (lazyIntent && !lazyDialogStillValid(rpgDialog, lazyIntent)) return;
    if (!rpgDialog || !shop || !Study) return;
    if (!window.KotobaRpg || !window.KotobaRpgData) {
      if (window.KotobaLazy) {
        toast('불러오는 중…');
        const intent = lazyDialogIntent(rpgDialog);
        window.KotobaLazy.load('rpg')
          .then(() => openNpcQuestModal(shop, intent))
          .catch(() => toast('로딩에 실패했어요. 다시 시도해 주세요.'));
      }
      return;
    }
    setRpgDialogTitle(shop.nameKo || '상점');
    if (Study.closeShopSession) Study.closeShopSession();
    function render() {
      const html = npcQuestHtml(shop);
      rpgDialogBody.innerHTML = html
        || `<div class="quest-empty-row">이야기는 여기까지예요.</div>`;
      bindNpcQuestActions(render);
    }
    render();
    showDialogAtTop(rpgDialog, rpgDialogBody); // cycle 718
  }

  function openShopBoardModal(shop) {
    if (!rpgDialog || !shop || !Study) return;
    setRpgDialogTitle(shop.nameKo || '상점');
    if (Study.closeShopSession) Study.closeShopSession();
    const layout = window.ShibuyaInteriors ? window.ShibuyaInteriors.getIndoorLayout(shop.id) : null;
    const menu = window.ShibuyaInteriors ? window.ShibuyaInteriors.getShopMenu(shop.id) : [];
    if (!layout) return;
    const shopCats = Study.getShopCategories ? Study.getShopCategories(shop.id) : [];
    const shopRoleLabels = shopCategoryLabelsFor(shop.id);
    // Cycle 182 (user feedback): 12 words per shop in topic groups
    // (board word + 11 menu items / 3 topics) instead of a flat 5.
    const seenItemWords = new Set();
    const items = [{ ...layout.word, price: 0, boardWord: true, topic: '안내판 단어' }]
      .concat(menu.map(([word, reading, meaning, price, topic]) => ({ word, reading, meaning, price, topic: topic || '메뉴' })))
      .filter((it) => {
        const key = it.word + '|' + (it.reading || '');
        if (seenItemWords.has(key)) return false;
        seenItemWords.add(key);
        return true;
      });
    // Cycle 707: claim on open like the vending set (cycle 479).
    // A menu finished elsewhere (words collected in other shops /
    // codex, a shared village category completed at another shop,
    // or a save from before the reward existed) showed 12/12 with
    // the map guide saying "보상 수령 가능" but paid nothing until
    // the player happened to tap an already-collected word row.
    // The engine claim is idempotent, so checking on open and on
    // every item tap can never double-pay.
    function maybeClaimMenuCompletion() {
      if (!items.length || !Study.claimMenuCompletion) return false;
      const doneNow = items.filter((x) => Study.codexState(x) === 'collected').length;
      if (doneNow !== items.length) return false;
      if (!Study.claimMenuCompletion(shop.id, sharedMenuCategoryFor(shop.id))) return false;
      Sound.levelUp();
      toast(`${shop.nameKo} 메뉴 완성! +¥500 · XP +10`);
      if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
      return true;
    }
    function render() {
      // Cycle 723: the indoor board prop opens this modal on
      // pointerdown (context button), so the opening tap's click
      // could register an unchosen menu word (with TTS) or jump
      // straight to the shop counter. Guard both like shop 685.
      const boardRenderedAt = performance.now(); // cycle 723
      const done = items.filter((it) => Study.codexState(it) === 'collected').length;
      const topics = [];
      items.forEach((it) => { if (!topics.includes(it.topic)) topics.push(it.topic); });
      const rows = topics.map((topic) => {
        const group = items.map((it, i) => ({ it, i })).filter((x) => x.it.topic === topic);
        const groupDone = group.filter((x) => Study.codexState(x.it) === 'collected').length;
        const head = `<div class="phone-section-label board-topic-label">${ico('book')} ${Study.escapeHtml(topic)} ${groupDone}/${group.length}</div>`;
        // Cycle 497: menu board rows — tap the row itself to register
        // the word / hear it; no per-item explanation card.
        const cards = group.map(({ it, i }) => {
          const collected = Study.codexState(it) === 'collected';
          return `
          <button type="button" class="quest-row menu-row btn-menu-item ${collected ? 'done' : 'available'}" data-i="${i}" aria-label="${Study.escapeHtml(it.word)} ${Study.escapeHtml(it.meaning)}">
            <span class="quest-row-dot" aria-hidden="true"></span>
            <span class="quest-row-main"><strong>${sentenceRubyHtml(it.word, it.reading)}</strong><span>${Study.escapeHtml(it.meaning)}</span></span>
            <span class="mini-tag gold">${it.price ? '¥' + it.price.toLocaleString() : (it.boardWord ? '안내판' : '—')}</span>
            <span class="quest-row-chevron" aria-hidden="true">${collected ? '♪' : '＋'}</span>
          </button>`;
        }).join('');
        return head + `<div class="quest-row-list">${cards}</div>`;
      }).join('');
      const shopJumpHtml = shopCats.length
        ? `<div class="quest-row-list"><button type="button" class="quest-row ready" id="btn-board-open-shop"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${ico('bag')} 상점 카운터 열기</strong><span>${Study.escapeHtml(shopRoleLabels.join(' · '))}</span></span><span class="quest-row-chevron" aria-hidden="true">▸</span></button></div>`
        : '';
      rpgDialogBody.innerHTML = `
        <div class="phone-section-label">${ico('book')} ${Study.escapeHtml(layout.board[2])} (${Study.escapeHtml(layout.board[3])}) · ${Study.escapeHtml(shop.nameKo)} 메뉴 완성도 ${done}/${items.length}</div>
        ${npcQuestHtml(shop)}
        ${shopJumpHtml}
        ${shopStatusHtml(shop.id)}
        ${rows}`;
      bindNpcQuestActions(render);
      const jumpBtn = rpgDialogBody.querySelector('#btn-board-open-shop');
      if (jumpBtn) {
        const ghostGuard = bindQuizOptionGhostGuard(jumpBtn, boardRenderedAt);
        jumpBtn.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 723
          Sound.ui();
          openShopDisplayModal(shop);
        });
      }
      rpgDialogBody.querySelectorAll('.btn-menu-item').forEach((b) => {
        const ghostGuard = bindQuizOptionGhostGuard(b, boardRenderedAt);
        b.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 723
          const it = items[Number(b.dataset.i)];
          if (!it) return;
          const added = Study.registerWord({
            word: it.word, reading: it.reading, meaning: it.meaning,
            exampleJa: it.exampleJa || `「${it.word}」と書いてあります。`,
            exampleKo: it.exampleKo || `「${it.meaning}」이라고 적혀 있어요.`,
            source: `실내 메뉴 · ${shop.nameKo} · ${it.topic}`
          });
          if (added) Sound.reward(); else Sound.ui();
          if (Sound.speakJP) Sound.speakJP(wordTtsText(it.word, it.reading), null, 2);
          const doneNow = items.filter((x) => Study.codexState(x) === 'collected').length;
          if (!maybeClaimMenuCompletion() && added) {
            toast(`새 단어 등록! ${it.word}(${it.reading}) = ${it.meaning} · 메뉴 ${doneNow}/${items.length}`);
          }
          if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
          render();
        });
      });
    }
    render();
    showDialogAtTop(rpgDialog, rpgDialogBody); // cycle 718
    if (maybeClaimMenuCompletion()) render(); // cycle 707
  }

  function openShopDisplayModal(shop, opts) {
    if (!rpgDialog || !shop || !Study) return;
    if (opts && opts._lazyIntent
      && !lazyDialogStillValid(rpgDialog, opts._lazyIntent)) return;
    setRpgDialogTitle(shop.nameKo || '상점');
    const night = !!(opts && opts.night);
    const shopOnly = !!(opts && opts.shopOnly);
    const shopCats = Study.getShopCategories ? Study.getShopCategories(shop.id) : [];
    const primaryCat = shopCats[0] || null;
    // Cycle 552: every shop may host a quest-giver NPC dialogue.
    const needsRpg = true;
    if (needsRpg && (!window.KotobaRpg || !window.KotobaRpgData)) {
      if (window.KotobaLazy) {
        toast('불러오는 중…');
        const intent = lazyDialogIntent(rpgDialog);
        window.KotobaLazy.load('rpg')
          .then(() => openShopDisplayModal(shop, { ...(opts || {}), _lazyIntent: intent }))
          .catch(() => toast('로딩에 실패했어요. 다시 시도해 주세요.'));
      }
      return;
    }
    if (primaryCat && Study.openShopSession) {
      Study.openShopSession(shop.id);
    } else if (Study.closeShopSession) {
      Study.closeShopSession();
    }

    let viewTab = primaryCat ? 'store' : 'display';
    let clothingSub = 'avatar';
    let clothingAvatarSlot = 'all';
    let clothingCostumeSlot = 'all';
    let weaponSub = 'katana';
    let itemsSub = 'buy';
    let shopSelId = null; // cycle 495: shop slot-grid selection

    // Silhouette slot is fixed per shop per KST day (seeded pick), so
    // re-opening the display never rerolls the mystery word.
    function silhouetteWord() {
      if (!Study.pickUncollectedWord) return null;
      const day = Study.toDateStr ? Study.toDateStr(new Date())
        : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' });
      let h = 2166136261;
      const s = day + ':' + shop.id;
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      const rng = () => { h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h >>> 0) % 100000) / 100000; };
      return Study.pickUncollectedWord(rng);
    }

    function renderStoreBody() {
      const p = Study.profile || { yen: 0, stamps: 0, level: 1, wardrobe: { owned: [], equipped: {} } };
      const yenNow = p.yen || 0;
      const stampsNow = p.stamps || 0;
      const walletBar = `
        <div class="rpg-stat-bar">
          <div class="rpg-stat-chip"><span>보유 ¥</span><strong>¥${yenNow.toLocaleString()}</strong></div>
          <div class="rpg-stat-chip"><span>보유 스탬프</span><strong>${ico('paw')} ${stampsNow}</strong></div>
          <div class="rpg-stat-chip"><span>레벨</span><strong>LV.${p.level || 1}</strong></div>
        </div>`;

      // Cycle 496 (UI overhaul stage 6): clothing / costume / weapon-skin
      // shop surfaces join the bag slot grammar — circular slots with
      // art only, one detail panel for the selection. Action buttons
      // keep their existing classes/handlers.
      function shopGearActionHtml(it, gear) {
        const owned = gear.owned.includes(it.id);
        const equipped = gear.equipped[it.slot] === it.id;
        if (owned) {
          return `<button type="button" class="shop-btn ${equipped ? 'unequip' : 'equip'}" data-shop-gear-act="equip" data-id="${it.id}">${equipped ? '착용 중 · 해제' : '착용하기'}</button>`;
        }
        if (it.acquire.level && p.level < it.acquire.level) {
          return `<button type="button" class="shop-btn locked" disabled>LV.${it.acquire.level} 해금</button>`;
        }
        const gearArmed = fashionBuyArm.key === `gear:${it.id}` && performance.now() - fashionBuyArm.at <= 6000;
        return `<button type="button" class="shop-btn buy-yen" data-shop-gear-act="buy" data-id="${it.id}" data-price="${it.acquire.yen}" ${yenNow < it.acquire.yen ? 'disabled' : ''}>${gearArmed ? '정말 구매' : ''} ¥${it.acquire.yen.toLocaleString()}${yenNow < it.acquire.yen ? ' 부족' : ''}</button>`;
      }
      function shopGearGridHtml(items, gear, ariaLabel, metaOf) {
        const Gear = window.KotobaAvatarGear;
        const sel = items.find((it) => it.id === shopSelId)
          || items.find((it) => gear.equipped[it.slot] === it.id) || items[0] || null;
        if (!sel) return '<div class="quest-empty-row shop-empty-row">표시할 상품이 없어요.</div>';
        const slots = items.map((it) => {
          const owned = gear.owned.includes(it.id);
          const equipped = gear.equipped[it.slot] === it.id;
          const rar = Gear.RARITIES[it.rarity];
          const locked = !owned && it.acquire.level && p.level < it.acquire.level;
          return `<button type="button" class="bag-slot gear-item-slot shop-slot ${it.id === sel.id ? 'selected' : ''} ${owned ? '' : 'slot-unowned'} ${locked ? 'slot-locked' : ''}" data-shop-sel="${it.id}" style="--rar:${rar.color}" aria-pressed="${it.id === sel.id}" aria-label="${Study.escapeHtml(it.name)} ${rar.label}${equipped ? ' 착용 중' : owned ? ' 보유 중' : ' 미보유 중'}">${gearArtHtml(it)}${equipped ? '<span class="slot-badge slot-badge-on">✓</span>' : locked ? `<span class="slot-badge">Lv.${it.acquire.level}</span>` : ''}</button>`;
        }).join('');
        const empty = Math.max(0, Math.ceil(Math.max(items.length, 10) / 5) * 5 - items.length);
        const rar = Gear.RARITIES[sel.rarity];
        const meta = metaOf ? metaOf(sel) : '';
        const detail = `<div class="bag-detail"><div class="bag-detail-art">${gearArtHtml(sel, 'item-art-lg')}</div><div class="bag-detail-main">
          <div class="bag-detail-name"><strong>${Study.escapeHtml(sel.name)}</strong><span class="gear-rarity" style="color:${rar.color}">${meta ? Study.escapeHtml(meta) + ' · ' : ''}${rar.label}</span></div>
          <div class="bag-detail-actions">${shopGearActionHtml(sel, gear)}</div>
        </div></div>`;
        return `<div class="bag-panel"><div class="bag-grid" role="group" aria-label="${ariaLabel}">${slots}${'<span class="bag-slot bag-slot-empty" aria-hidden="true"></span>'.repeat(empty)}</div><div class="bag-selected-label">${Study.escapeHtml(sel.name)}</div>${detail}</div>`;
      }

      if (primaryCat === 'clothing') {
        const Gear = window.KotobaAvatarGear || null;
        const activeChar = Study.getActiveCharacter ? Study.getActiveCharacter() : { id: 'shiba', name: '시바견' };
        const SLOT_LABELS = { head: '머리', neck: '목', ear: '귀', face: '얼굴', body: '몸통' };
        const subBar = `
          <div class="sub-pill-bar">
            <button type="button" class="sub-pill shop-sub-tab ${clothingSub === 'avatar' ? 'active' : ''}" data-sub="avatar">🧍 주인공 의상</button>
            <button type="button" class="sub-pill shop-sub-tab ${clothingSub === 'costume' ? 'active' : ''}" data-sub="costume">🐶 ${Study.escapeHtml(activeChar.name)} 코스튬</button>
          </div>`;
        let contentHtml = '';
        if (clothingSub === 'avatar' && Gear && Study.getAvatarGear) {
          const gear = Study.getAvatarGear();
          const clothSlots = Gear.SLOTS.filter((s) => s.id !== 'weapon');
          const slotChips = `<div class="cat-chip-bar">
            <button type="button" class="cat-chip shop-slot-chip ${clothingAvatarSlot === 'all' ? 'active' : ''}" data-slot="all">전체 부위</button>
            ${clothSlots.map((s) => `<button type="button" class="cat-chip shop-slot-chip ${clothingAvatarSlot === s.id ? 'active' : ''}" data-slot="${s.id}">${s.icon} ${Study.escapeHtml(s.label)}</button>`).join('')}
          </div>`;
          const visible = Gear.ITEMS.filter((it) => it.slot !== 'weapon' && (clothingAvatarSlot === 'all' || it.slot === clothingAvatarSlot));
          contentHtml = slotChips + shopGearGridHtml(visible, gear, '주인공 의상 슬롯',
            (it) => { const m = clothSlots.find((x) => x.id === it.slot); return m ? m.label : ''; });
        } else {
          const equippedIds = Study.getEquippedCostumeIds
            ? Study.getEquippedCostumeIds()
            : Object.values((p.wardrobe && p.wardrobe.equipped) || {}).filter(Boolean);
          const costumeBonuses = (window.KotobaRpgData && window.KotobaRpgData.COSTUME_BONUSES) || null;
          const costumeGuide = Study.getCostumeGuide
            ? Study.getCostumeGuide({ bonuses: costumeBonuses || {} }) : null;
          const bonusById = {};
          if (costumeGuide) for (const i of costumeGuide.items) bonusById[i.id] = i.bonusLabel;
          const slotChips = `<div class="cat-chip-bar">
            <button type="button" class="cat-chip shop-costume-slot-chip ${clothingCostumeSlot === 'all' ? 'active' : ''}" data-slot="all">전체 슬롯</button>
            ${Object.entries(SLOT_LABELS).map(([slot, label]) => `<button type="button" class="cat-chip shop-costume-slot-chip ${clothingCostumeSlot === slot ? 'active' : ''}" data-slot="${slot}">${label}</button>`).join('')}
          </div>`;
          const wardrobe = (Study.db && Study.db.wardrobe) || [];
          const visible = wardrobe.filter((it) => clothingCostumeSlot === 'all' || it.slot === clothingCostumeSlot);
          const sel = visible.find((it) => it.id === shopSelId)
            || visible.find((it) => equippedIds.includes(it.id)) || visible[0] || null;
          if (!sel) {
            contentHtml = slotChips + '<div class="quest-empty-row shop-empty-row">표시할 상품이 없어요.</div>';
          } else {
            const slots = visible.map((it) => {
              const owned = p.wardrobe.owned.includes(it.id);
              const equipped = equippedIds.includes(it.id);
              const locked = p.level < it.requiredLevel && !owned;
              const thumbSrc = Study.getItemMascotSrc ? Study.getItemMascotSrc(it.id, activeChar.id) : it.mascot;
              return `<button type="button" class="bag-slot costume-slot shop-slot ${it.id === sel.id ? 'selected' : ''} ${owned ? '' : 'slot-unowned'} ${locked ? 'slot-locked' : ''}" data-shop-sel="${it.id}" aria-pressed="${it.id === sel.id}" aria-label="${Study.escapeHtml(it.name)}${equipped ? ' 착용 중' : owned ? ' 보유 중' : locked ? ` Lv.${it.requiredLevel} 해금` : ' 미보유 중'}"><img src="${thumbSrc}" alt="" class="slot-img">${equipped ? '<span class="slot-badge slot-badge-on">✓</span>' : locked ? `<span class="slot-badge">Lv.${it.requiredLevel}</span>` : it.isRare ? '<span class="slot-badge slot-badge-rare">★</span>' : ''}</button>`;
            }).join('');
            const empty = Math.max(0, Math.ceil(Math.max(visible.length, 10) / 5) * 5 - visible.length);
            const owned = p.wardrobe.owned.includes(sel.id);
            const equipped = equippedIds.includes(sel.id);
            const locked = p.level < sel.requiredLevel && !owned;
            const canStamp = !owned && !locked && stampsNow >= sel.stampCost;
            const canYen = !owned && !locked && yenNow >= sel.yenCost;
            const thumbSrc = Study.getItemMascotSrc ? Study.getItemMascotSrc(sel.id, activeChar.id) : sel.mascot;
            const detail = `<div class="bag-detail"><div class="bag-detail-art"><img src="${thumbSrc}" alt="" class="slot-img"></div><div class="bag-detail-main">
              <div class="bag-detail-name"><strong>${Study.escapeHtml(sel.name)}</strong><span>${SLOT_LABELS[sel.slot] || sel.slot} 슬롯 · Lv.${sel.requiredLevel}${sel.isRare ? ' · ★ 레어' : ''}</span></div>
              ${bonusById[sel.id] ? `<p class="bag-detail-desc shop-item-bonus">${Study.escapeHtml(bonusById[sel.id])}</p>` : ''}
              <div class="bag-detail-actions">${owned
                ? `<button type="button" class="shop-btn ${equipped ? 'unequip' : 'equip'}" data-shop-costume-act="equip" data-id="${sel.id}">${equipped ? `착용 중 ${ico('check')} · 해제` : '착용하기'}</button>`
                : locked
                  ? `<button type="button" class="shop-btn locked" disabled>LV.${sel.requiredLevel} 해금</button>`
                  : `<button type="button" class="shop-btn buy" data-shop-costume-act="buy-stamp" data-id="${sel.id}" data-price="${sel.stampCost}" ${canStamp ? '' : 'disabled'}>${fashionBuyArm.key === `costume:${sel.id}:stamp` && performance.now() - fashionBuyArm.at <= 6000 ? '정말 구매' : ''} ${ico('paw')} ${sel.stampCost}${canStamp ? '' : ' 부족'}</button><button type="button" class="shop-btn buy-yen" data-shop-costume-act="buy-yen" data-id="${sel.id}" data-price="${sel.yenCost}" ${canYen ? '' : 'disabled'}>${fashionBuyArm.key === `costume:${sel.id}:yen` && performance.now() - fashionBuyArm.at <= 6000 ? '정말 구매' : ''} ¥${(sel.yenCost / 1000)}k${canYen ? '' : ' 부족'}</button>`}</div>
            </div></div>`;
            contentHtml = slotChips + `<div class="bag-panel"><div class="bag-grid" role="group" aria-label="펫 코스튬 슬롯">${slots}${'<span class="bag-slot bag-slot-empty" aria-hidden="true"></span>'.repeat(empty)}</div><div class="bag-selected-label">${Study.escapeHtml(sel.name)}</div>${detail}</div>`;
          }
        }
        return walletBar + subBar + contentHtml;
      }

      if (primaryCat === 'weapon') {
        const Rpg = window.KotobaRpg;
        const D = window.KotobaRpgData;
        const Gear = window.KotobaAvatarGear || null;
        const subBar = `
          <div class="sub-pill-bar">
            <button type="button" class="sub-pill shop-sub-tab ${weaponSub === 'katana' ? 'active' : ''}" data-sub="katana">${ico('sword')} 카타나 제련 (5티어)</button>
            <button type="button" class="sub-pill shop-sub-tab ${weaponSub === 'skin' ? 'active' : ''}" data-sub="skin">🗡️ 무기 외형 스킨</button>
          </div>`;
        let contentHtml = '';
        if (weaponSub === 'katana') {
          const selW = D.WEAPONS.find((w) => w.id === shopSelId)
            || D.WEAPONS.find((w) => Rpg.state.equippedWeapon === w.id) || D.WEAPONS[0];
          const slots = D.WEAPONS.map((w) => {
            const eq = Rpg.state.equippedWeapon === w.id;
            const owned = Rpg.state.ownedWeapons.includes(w.id);
            return `<button type="button" class="bag-slot shop-slot ${selW && w.id === selW.id ? 'selected' : ''} ${owned ? '' : 'slot-unowned'}" data-shop-sel="${w.id}" aria-pressed="${!!(selW && w.id === selW.id)}" aria-label="${Study.escapeHtml(w.nameKo)} T${w.tier}${eq ? ' 장착 중' : owned ? ' 보유 중' : ''}">${katanaArtHtml(w)}<span class="slot-badge ${eq ? 'slot-badge-on' : ''}">${eq ? '✓' : 'T' + w.tier}</span></button>`;
          }).join('');
          let detail = '';
          if (selW) {
            const w = selW;
            const r = Rpg.getWeaponReadiness ? Rpg.getWeaponReadiness(w.id) : null;
            const owned = r ? r.owned : Rpg.state.ownedWeapons.includes(w.id);
            const eq = Rpg.state.equippedWeapon === w.id;
            const preMissing = !owned && r && r.blockers.includes('prerequisite');
            const matsTxt = (r ? r.mats : []).map((m) =>
              `${m.item ? m.item.nameJa : m.id} ${m.have}/${m.need}${m.reserved ? ` 🔒${m.reserved}` : ''}`).join(', ');
            const deltaTxt = !eq && r && r.atkDelta
              ? ` · 장착 대비 ATK ${r.atkDelta > 0 ? '+' : ''}${r.atkDelta}${r.critDelta ? ` · 치명타 ${r.critDelta > 0 ? '+' : ''}${Math.round(r.critDelta * 100)}%` : ''}` : '';
            const forgeDisabled = eq || (!owned && !(r && r.canCraft));
            const forgeLabel = eq ? '장착 중' : owned ? '장착하기'
              : w.grantOnly ? '격파 보상' : preMissing ? '이전 티어 필요'
              : r && r.canCraft ? (weaponForgeArm.id === w.id && performance.now() - weaponForgeArm.at <= 6000 ? '정말 제련 & 장착' : '제련 & 장착')
              : r && r.yenShort > 0 && r.mats.every((m) => !m.missing) ? '¥ 부족'
              : '재료 부족';
            detail = `<div class="bag-detail"><div class="bag-detail-art">${katanaArtHtml(w, 'item-art-lg')}</div><div class="bag-detail-main">
              <div class="bag-detail-name"><strong>${sentenceRubyHtml(w.nameJa, w.reading)}</strong><span>${Study.escapeHtml(w.nameKo)} · T${w.tier} · ATK ${w.atk}${Study.escapeHtml(deltaTxt)}</span></div>
              <p class="bag-detail-desc">${quizTextHtml(w.descKo)}</p>
              <div class="bag-detail-actions"><span class="card-ex">${owned ? '보유 중' : w.grantOnly ? '10F 수호자 격파 보상' : preMissing ? `이전 티어 ${r.prerequisite.weapon ? r.prerequisite.weapon.nameJa + '(' + r.prerequisite.weapon.nameKo + ')' : ''} 보유 필요` : `¥${w.yenCost.toLocaleString()}${matsTxt ? ' · ' + Study.escapeHtml(matsTxt) : ''}`}</span>
              <button type="button" class="${eq || forgeDisabled ? 'mini-pill-btn' : 'btn-claim-quest'} btn-shop-forge-w" data-wid="${w.id}" ${forgeDisabled ? 'disabled' : ''}>${forgeLabel}</button></div>
            </div></div>`;
          }
          contentHtml = `<div class="bag-panel"><div class="bag-grid" role="group" aria-label="카타나 슬롯">${slots}</div>${selW ? `<div class="bag-selected-label">${Study.escapeHtml(selW.nameKo)}</div>` : ''}</div>${detail}`;
        } else if (Gear && Study.getAvatarGear) {
          const gear = Study.getAvatarGear();
          const weaponSkins = Gear.ITEMS.filter((it) => it.slot === 'weapon');
          contentHtml = shopGearGridHtml(weaponSkins, gear, '무기 스킨 슬롯', null);
        }
        return walletBar + subBar + contentHtml;
      }

      if (primaryCat === 'items') {
        const Rpg = window.KotobaRpg;
        const D = window.KotobaRpgData;
        const mats = Rpg.getInventoryList ? Rpg.getInventoryList('material') : [];
        const subBar = `
          <div class="sub-pill-bar">
            <button type="button" class="sub-pill shop-sub-tab ${itemsSub === 'buy' ? 'active' : ''}" data-sub="buy">${ico('gift')} 아이템 구매</button>
            <button type="button" class="sub-pill shop-sub-tab ${itemsSub === 'sell' ? 'active' : ''}" data-sub="sell">💰 재료 판매 (${mats.reduce((s, m) => s + m.count, 0)})</button>
            <button type="button" class="sub-pill shop-sub-tab ${itemsSub === 'craft' ? 'active' : ''}" data-sub="craft">${ico('star')} 재료 공방</button>
          </div>`;
        let contentHtml = '';
        if (itemsSub === 'buy') {
          const ids = D.SHOP_SERVICES.shop_pharmacy.items;
          const selId = ids.includes(shopSelId) ? shopSelId : ids[0];
          const slots = ids.map((id) => {
            const it = D.ITEMS[id];
            const have = Rpg.getItemCount(id);
            return `<button type="button" class="bag-slot shop-slot ${id === selId ? 'selected' : ''}" data-shop-sel="${id}" aria-pressed="${id === selId}" aria-label="${Study.escapeHtml(it.nameKo)} ¥${it.price.toLocaleString()}">${itemArtHtml(it)}${have ? `<span class="bag-slot-count">${have}</span>` : ''}</button>`;
          }).join('');
          const it = D.ITEMS[selId];
          const short = Math.max(0, it.price - yenNow);
          const detail = `<div class="bag-detail"><div class="bag-detail-art">${itemArtHtml(it, 'item-art-lg')}</div><div class="bag-detail-main">
            <div class="bag-detail-name"><strong>${sentenceRubyHtml(it.nameJa, it.reading)}</strong><span>${Study.escapeHtml(it.nameKo)} · 보유 ×${Rpg.getItemCount(selId)}</span></div>
            <p class="bag-detail-desc">${quizTextHtml(it.descKo)}</p>
            ${short ? `<div class="card-ex forge-missing-line">${ico('gift')} ¥${short.toLocaleString()} 부족 (보유 ¥${yenNow.toLocaleString()})</div>` : ''}
            <div class="bag-detail-actions"><span class="card-ex">가격: ¥${it.price.toLocaleString()}</span>
            <button type="button" class="tool-pill-btn ${short ? '' : 'active'} btn-shop-buy-pot" data-iid="${selId}" data-qty="1" ${short ? 'disabled' : ''}>${short ? '¥ 부족' : `1개 구매 (¥${it.price.toLocaleString()})`}</button>
            ${!short && yenNow >= it.price * 5 ? `<button type="button" class="btn-claim-quest btn-shop-buy-pot" data-iid="${selId}" data-qty="5">${shopBuyBulkArm.id === selId && shopBuyBulkArm.qty === 5 && performance.now() - shopBuyBulkArm.at <= 6000 ? '정말 5개 구매' : '5개 구매'} (¥${(it.price * 5).toLocaleString()})</button>` : ''}</div>
          </div></div>`;
          contentHtml = `<div class="bag-panel"><div class="bag-grid" role="group" aria-label="구매 슬롯">${slots}</div><div class="bag-selected-label">${Study.escapeHtml(it.nameKo)}</div></div>${detail}`;
        } else if (itemsSub === 'sell') {
          if (!mats.length) {
            contentHtml = `<div class="quest-empty-row shop-empty-row">판매할 재료가 없어요. 요요기 숲길이나 지하 미궁에서 재료를 모아오세요!</div>`;
          } else {
            const sel = mats.find((m) => m.id === shopSelId) || mats[0];
            const slots = mats.map((it) => `<button type="button" class="bag-slot shop-slot ${it.id === sel.id ? 'selected' : ''}" data-shop-sel="${it.id}" aria-pressed="${it.id === sel.id}" aria-label="${Study.escapeHtml(it.nameKo)} ${it.count}개">${itemArtHtml(it)}<span class="bag-slot-count">${it.count}</span></button>`).join('');
            const unitPrice = Rpg.getSellPrice ? Rpg.getSellPrice(sel.id) : Math.round((sel.price || 0) * 0.35);
            const questReserved = Rpg.getQuestReservedCount ? Rpg.getQuestReservedCount(sel.id) : 0;
            const sellable = Math.max(0, sel.count - questReserved);
            const uses = Rpg.getItemUses ? Rpg.getItemUses(sel.id) : [];
            const useHint = uses.length
              ? `<div class="card-ex item-use-line">${ico('target')} 사용처 ${uses.length}곳 있음 — 판매 전 확인하세요</div>`
              : `<div class="card-ex item-use-line">현재 퀘스트·제련·제작 사용처가 없어요</div>`;
            const detail = `<div class="bag-detail"><div class="bag-detail-art">${itemArtHtml(sel, 'item-art-lg')}</div><div class="bag-detail-main">
              <div class="bag-detail-name"><strong>${sentenceRubyHtml(sel.nameJa, sel.reading)}</strong><span>${Study.escapeHtml(sel.nameKo)} · ×${sel.count}</span></div>
              <p class="bag-detail-desc">${quizTextHtml(sel.descKo)}</p>
              ${useHint}
              <div class="bag-detail-actions"><span class="card-ex">1개당 ¥${unitPrice.toLocaleString()}</span>
                <button type="button" class="mini-pill-btn btn-shop-sell" data-iid="${sel.id}" data-qty="1" ${sellable ? '' : 'disabled'}>${sellable ? `1개 판매 (+¥${unitPrice.toLocaleString()})` : `퀘스트용 🔒${questReserved}`}</button>
                ${sellable > 1 ? `<button type="button" class="btn-claim-quest btn-shop-sell" data-iid="${sel.id}" data-qty="${sellable}">${shopSellAllArm.id === sel.id && shopSellAllArm.qty === sellable && performance.now() - shopSellAllArm.at <= 6000 ? (questReserved ? '정말 여분 판매' : '정말 전부 판매') : `${questReserved ? '여분' : '전부'} 판매`} (+¥${(unitPrice * sellable).toLocaleString()})</button>` : ''}
              </div>
            </div></div>`;
            contentHtml = `<div class="bag-panel"><div class="bag-grid" role="group" aria-label="판매 슬롯">${slots}</div><div class="bag-selected-label">${Study.escapeHtml(sel.nameKo)}</div></div>${detail}`;
          }
        } else {
          const recipes = Rpg.getCraftRecipes ? Rpg.getCraftRecipes() : [];
          const valid = recipes.filter((r) => r.outputItem);
          const sel = valid.find((r) => r.id === shopSelId) || valid[0] || null;
          const slots = valid.map((r) => `<button type="button" class="bag-slot shop-slot ${sel && r.id === sel.id ? 'selected' : ''} ${r.canCraft ? '' : 'slot-unowned'}" data-shop-sel="${r.id}" aria-pressed="${!!(sel && r.id === sel.id)}" aria-label="${Study.escapeHtml(r.outputItem.nameKo)} 제작${r.canCraft ? ' 가능' : ' 재료 부족'}">${itemArtHtml(r.outputItem)}${r.outputQty > 1 ? `<span class="bag-slot-count">×${r.outputQty}</span>` : ''}</button>`).join('');
          let detail = '';
          if (sel) {
            const out = sel.outputItem;
            const matsTxt = sel.mats.map((m) => `${m.item ? m.item.nameJa : m.id} ${m.have}/${m.need}${m.reserved ? ` 🔒${m.reserved}` : ''}`).join(', ');
            const materialValue = sel.mats.reduce((sum, m) =>
              sum + ((m.item && m.item.price) || 0) * (m.need || 0), 0);
            const craftArmed = craftRecipeArm.id === sel.id
              && performance.now() - craftRecipeArm.at <= 6000;
            detail = `<div class="bag-detail"><div class="bag-detail-art">${itemArtHtml(out, 'item-art-lg')}</div><div class="bag-detail-main">
              <div class="bag-detail-name"><strong>${sentenceRubyHtml(out.nameJa, out.reading)}</strong><span>${Study.escapeHtml(out.nameKo)} ×${sel.outputQty || 1} · 보유 ×${Rpg.getItemCount(sel.output)}</span></div>
              <p class="bag-detail-desc">${quizTextHtml(sel.descKo)} ${quizTextHtml(out.descKo)}</p>
              <div class="bag-detail-actions"><span class="card-ex">재료: ${Study.escapeHtml(matsTxt)}</span>
              <button type="button" class="${sel.canCraft ? 'btn-claim-quest' : 'mini-pill-btn'} btn-craft-recipe" data-rid="${sel.id}" data-material-value="${materialValue}" ${sel.canCraft ? '' : 'disabled'}>${craftArmed ? '정말 제작하기' : '제작하기'}</button></div>
            </div></div>`;
          }
          contentHtml = valid.length
            ? `<div class="bag-panel"><div class="bag-grid" role="group" aria-label="제작 슬롯">${slots}</div>${sel ? `<div class="bag-selected-label">${Study.escapeHtml(sel.outputItem.nameKo)}</div>` : ''}</div>${detail}`
            : `<div class="quest-empty-row shop-empty-row">제작할 수 있는 레시피가 없어요.</div>`;
        }
        return walletBar + subBar + contentHtml;
      }

      if (primaryCat === 'ramen') {
        const Rpg = window.KotobaRpg;
        const D = window.KotobaRpgData;
        const ramen = (D.SHOP_SERVICES && D.SHOP_SERVICES[shop.id]) || D.SHOP_SERVICES.shop_ramen;
        const orderLabel = ramen.btnLabel || '라멘 먹고 버프 받기';
        const st = Rpg.getComputedStats ? Rpg.getComputedStats() : null;
        const buffHtml = st && st.buff
          ? `<div class="rpg-chip-strip"><span class="rpg-head-chip">${ico('flame')} ${Study.escapeHtml(st.buff.name)} · ${[st.buff.atkPct ? `공격 +${st.buff.atkPct}% ${st.buffAtkRemainingSec}초` : '', st.buff.dropPct ? `드롭 +${st.buff.dropPct}% ${st.buffDropRemainingSec}초` : ''].filter(Boolean).join(' · ')}</span></div>`
          : '';
        // Cycle 498: ramen order as one compact row; effect text in
        // the details fold, order button id/handler unchanged.
        return walletBar + buffHtml + `
          <div class="quest-row shelf-row ramen-row ${yenNow < ramen.price ? 'done' : 'ready'}">
            <span class="vending-art" aria-hidden="true">${ico('flame')}</span>
            <span class="quest-row-main"><strong>${Study.escapeHtml(ramen.title)}</strong><span>HP 100% · 공격 +${ramen.atkPct}% · 드롭 +${ramen.dropPct}% (${Math.round((ramen.durationSec||300)/60)}분)${yenNow < ramen.price ? ` · ¥${(ramen.price - yenNow).toLocaleString()} 부족` : ''}</span></span>
            <button type="button" id="btn-shop-order-ramen" class="btn-claim-quest shelf-row-btn" ${yenNow < ramen.price ? 'disabled' : ''}>${yenNow < ramen.price ? '¥ 부족' : `${Study.escapeHtml(orderLabel)} ¥${ramen.price.toLocaleString()}`}</button>
          </div>
          <details class="rpg-head-details"><summary>자세히</summary><div class="card-ex">${Study.escapeHtml(ramen.sub)}</div></details>`;
      }
      return '';
    }

    function render() {
      // Cycle 685: the context button opens the shop on
      // pointerdown, so the opening tap's click (or a slot-select
      // double-tap) could land on a buy/sell/craft button rendered
      // under the finger and spend yen/materials unchosen.
      const shopRenderedAt = performance.now();
      const catInfo = primaryCat && Study.getShopCategoryInfo ? Study.getShopCategoryInfo(primaryCat) : null;
      const topTabsHtml = primaryCat && !shopOnly ? `
        <div class="sub-pill-bar">
          <button type="button" class="sub-pill shop-view-tab ${viewTab === 'store' ? 'active' : ''}" data-view="store">${ico('bag')} ${Study.escapeHtml(catInfo ? catInfo.label : '상점')} 카운터</button>
          <button type="button" class="sub-pill shop-view-tab ${viewTab === 'display' ? 'active' : ''}" data-view="display">${ico('star')} 오늘의 진열대</button>
        </div>` : '';

      if (viewTab === 'store' && primaryCat) {
        rpgDialogBody.innerHTML = `
          <div class="phone-section-label">${ico('bag')} ${Study.escapeHtml(shop.nameKo)} · ${Study.escapeHtml(catInfo ? catInfo.label : '상점')}</div>
          ${topTabsHtml}
          ${npcQuestHtml(shop)}
          ${!shopOnly ? shopStatusHtml(shop.id, { regular: false }) : ''}
          ${renderStoreBody()}`;
        bindNpcQuestActions(render);

        rpgDialogBody.querySelectorAll('.shop-view-tab').forEach((b) => {
          b.addEventListener('click', () => { viewTab = b.dataset.view || 'store'; Sound.ui(); render(); rpgDialogBody.scrollTop = 0; }); // cycle 718
        });
        rpgDialogBody.querySelectorAll('.shop-sub-tab').forEach((b) => {
          b.addEventListener('click', () => {
            if (primaryCat === 'clothing') clothingSub = b.dataset.sub || 'avatar';
            else if (primaryCat === 'weapon') weaponSub = b.dataset.sub || 'katana';
            else if (primaryCat === 'items') itemsSub = b.dataset.sub || 'buy';
            shopSelId = null;
            Sound.ui();
            render();
            rpgDialogBody.scrollTop = 0; // cycle 718: sub-tab is a new list
          });
        });
        rpgDialogBody.querySelectorAll('[data-shop-sel]').forEach((b) => {
          b.addEventListener('click', () => { shopSelId = b.dataset.shopSel; Sound.ui(); render(); });
        });
        rpgDialogBody.querySelectorAll('.shop-slot-chip').forEach((b) => {
          b.addEventListener('click', () => { clothingAvatarSlot = b.dataset.slot || 'all'; shopSelId = null; Sound.ui(); render(); });
        });
        rpgDialogBody.querySelectorAll('.shop-costume-slot-chip').forEach((b) => {
          b.addEventListener('click', () => { clothingCostumeSlot = b.dataset.slot || 'all'; shopSelId = null; Sound.ui(); render(); });
        });
        rpgDialogBody.querySelectorAll('[data-shop-gear-act]').forEach((b) => {
          const ghostGuard = bindQuizOptionGhostGuard(b, shopRenderedAt);
          b.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 685
            const id = b.dataset.id;
            if (b.dataset.shopGearAct === 'equip') {
              fashionBuyArm = { key: '', at: 0 };
              Study.toggleAvatarGear(id);
              Sound.ui();
            } else {
              // Cycle 693: pricey fashion (up to ¥95,000) sat one
              // mistap from equip. Arm at ¥10,000+, confirm after
              // the dwell; cheaper buys stay one tap.
              if (Number(b.dataset.price) >= 10000) {
                const key = `gear:${id}`;
                if (fashionBuyArm.key !== key
                  || performance.now() - fashionBuyArm.at > 6000) {
                  fashionBuyArm = { key, at: performance.now() };
                  Sound.ui();
                  render();
                  scheduleConfirmArmLabelRestore(() =>
                    [...rpgDialogBody.querySelectorAll(`[data-shop-gear-act="buy"]`)]
                      .find((x) => x.dataset.id === id), b.innerHTML);
                  return;
                }
                if (!confirmTapAllowed(fashionBuyArm.at, performance.now())) return; // cycle 693
              }
              fashionBuyArm = { key: '', at: 0 };
              const res = Study.buyAvatarGear(id);
              if (!res.ok) Sound.hit(); // cycle 426: success celebration queues for dialog close
              toast(res.msg);
            }
            if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
            render();
          });
        });
        rpgDialogBody.querySelectorAll('[data-shop-costume-act]').forEach((b) => {
          const ghostGuard = bindQuizOptionGhostGuard(b, shopRenderedAt);
          b.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 685
            const act = b.dataset.shopCostumeAct;
            const id = b.dataset.id;
            if (act === 'equip') {
              fashionBuyArm = { key: '', at: 0 };
              Study.toggleEquipItem(id);
              Sound.ui();
            } else {
              // Cycle 693: pet costumes cost up to 25 stamps /
              // ¥25,000 in one tap. Arm at 10 stamps / ¥10,000+,
              // keyed by item and currency so arming one payment
              // button never confirms the other.
              const currency = act === 'buy-yen' ? 'yen' : 'stamp';
              const pricey = currency === 'yen'
                ? Number(b.dataset.price) >= 10000
                : Number(b.dataset.price) >= 10;
              if (pricey) {
                const key = `costume:${id}:${currency}`;
                if (fashionBuyArm.key !== key
                  || performance.now() - fashionBuyArm.at > 6000) {
                  fashionBuyArm = { key, at: performance.now() };
                  Sound.ui();
                  render();
                  scheduleConfirmArmLabelRestore(() =>
                    [...rpgDialogBody.querySelectorAll("[data-shop-costume-act]")]
                      .find((x) => x.dataset.shopCostumeAct === act
                        && x.dataset.id === id), b.innerHTML);
                  return;
                }
                if (!confirmTapAllowed(fashionBuyArm.at, performance.now())) return; // cycle 693
              }
              fashionBuyArm = { key: '', at: 0 };
              const res = Study.buyWardrobeItem(id, currency);
              if (!res.ok) Sound.hit(); // cycle 426: success celebration queues for dialog close
              toast(res.msg);
            }
            if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
            render();
          });
        });
        rpgDialogBody.querySelectorAll('.btn-shop-forge-w').forEach((b) => {
          const ghostGuard = bindQuizOptionGhostGuard(b, shopRenderedAt);
          b.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 685
            const Rpg = window.KotobaRpg;
            // Cycle 692: forging spends up to ¥60,000 plus rare
            // materials in one tap next to equip-only weapons.
            // Arm first, confirm after the dwell (689-691 parity);
            // equipping an owned weapon stays one tap.
            const readiness = Rpg.getWeaponReadiness ? Rpg.getWeaponReadiness(b.dataset.wid) : null;
            if (readiness && readiness.canCraft) {
              if (weaponForgeArm.id !== b.dataset.wid
                || performance.now() - weaponForgeArm.at > 6000) {
                weaponForgeArm = { id: b.dataset.wid, at: performance.now() };
                Sound.ui();
                render();
                scheduleConfirmArmLabelRestore(() =>
                  [...rpgDialogBody.querySelectorAll(".btn-shop-forge-w")]
                    .find((x) => x.dataset.wid === b.dataset.wid), b.innerHTML);
                return;
              }
              if (!confirmTapAllowed(weaponForgeArm.at, performance.now())) return; // cycle 692
            }
            weaponForgeArm = { id: '', at: 0 };
            const res = Rpg.craftOrEquipWeapon(b.dataset.wid);
            if (res.ok) { if (!res.forged) Sound.levelUp(); toast(res.msg); }
            else { Sound.hit(); toast(res.msg); }
            if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
            render();
          });
        });
        rpgDialogBody.querySelectorAll('.btn-shop-buy-pot').forEach((b) => {
          const ghostGuard = bindQuizOptionGhostGuard(b, shopRenderedAt);
          b.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 685
            const Rpg = window.KotobaRpg;
            const qty = Math.max(1, Number(b.dataset.qty) || 1);
            // Cycle 691: buy-5 sits next to buy-1 and one mistap
            // spent up to ¥13,000 on five consumables. Arm first,
            // confirm after the dwell (689/690 parity); buy-1
            // stays one tap and clears any stale bulk arm.
            if (qty > 1) {
              if (shopBuyBulkArm.id !== b.dataset.iid || shopBuyBulkArm.qty !== qty
                || performance.now() - shopBuyBulkArm.at > 6000) {
                shopBuyBulkArm = { id: b.dataset.iid, qty, at: performance.now() };
                Sound.ui();
                render();
                scheduleConfirmArmLabelRestore(() =>
                  [...rpgDialogBody.querySelectorAll(".btn-shop-buy-pot")]
                    .find((x) => x.dataset.iid === b.dataset.iid
                      && Number(x.dataset.qty) === qty), b.innerHTML);
                return;
              }
              if (!confirmTapAllowed(shopBuyBulkArm.at, performance.now())) return; // cycle 691
            }
            shopBuyBulkArm = { id: '', qty: 0, at: 0 };
            const res = Rpg.buyShopItem(b.dataset.iid, qty);
            if (res.ok) { Sound.reward(); toast(res.msg); }
            else { Sound.hit(); toast(res.msg); }
            if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
            render();
          });
        });
        rpgDialogBody.querySelectorAll('.btn-shop-sell').forEach((b) => {
          const ghostGuard = bindQuizOptionGhostGuard(b, shopRenderedAt);
          b.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 685
            const Rpg = window.KotobaRpg;
            const qty = Math.max(1, Number(b.dataset.qty) || 1);
            // Cycle 689: bulk sell sits next to sell-1 and one
            // mistap dumped every crafting material at 35% of
            // list, irreversibly. Arm first, confirm after the
            // dwell (687/688 parity); sell-1 stays one tap.
            if (qty > 1) {
              if (shopSellAllArm.id !== b.dataset.iid || shopSellAllArm.qty !== qty
                || performance.now() - shopSellAllArm.at > 6000) {
                shopSellAllArm = { id: b.dataset.iid, qty, at: performance.now() };
                Sound.ui();
                render();
                scheduleConfirmArmLabelRestore(() =>
                  [...rpgDialogBody.querySelectorAll(".btn-shop-sell")]
                    .find((x) => x.dataset.iid === b.dataset.iid
                      && Number(x.dataset.qty) === qty), b.innerHTML);
                return;
              }
              if (!confirmTapAllowed(shopSellAllArm.at, performance.now())) return; // cycle 689
            }
            shopSellAllArm = { id: '', qty: 0, at: 0 };
            const res = Rpg.sellMaterial(b.dataset.iid, qty);
            if (res.ok) { Sound.ui(); toast(res.msg); }
            else { Sound.hit(); toast(res.msg); }
            if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
            render();
          });
        });
        rpgDialogBody.querySelectorAll('.btn-craft-recipe').forEach((b) => {
          const ghostGuard = bindQuizOptionGhostGuard(b, shopRenderedAt);
          b.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 685
            const Rpg = window.KotobaRpg;
            // Cycle 694: pricey recipes irreversibly convert up
            // to ¥7,400 of rare materials in one tap. Arm at
            // ¥3,000+ of list-value materials, confirm after the
            // dwell; cheaper recipes stay one tap.
            if (Number(b.dataset.materialValue) >= 3000) {
              if (craftRecipeArm.id !== b.dataset.rid
                || performance.now() - craftRecipeArm.at > 6000) {
                craftRecipeArm = { id: b.dataset.rid, at: performance.now() };
                Sound.ui();
                render();
                scheduleConfirmArmLabelRestore(() =>
                  [...rpgDialogBody.querySelectorAll(".btn-craft-recipe")]
                    .find((x) => x.dataset.rid === b.dataset.rid), b.innerHTML);
                return;
              }
              if (!confirmTapAllowed(craftRecipeArm.at, performance.now())) return; // cycle 694
            }
            craftRecipeArm = { id: '', at: 0 };
            const res = Rpg.craftRecipe(b.dataset.rid);
            if (res.ok) { toast(res.msg); } // cycle 427: success celebration queues for dialog close
            else { Sound.hit(); toast(res.msg); }
            if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
            render();
          });
        });
        const ramenBtn = rpgDialogBody.querySelector('#btn-shop-order-ramen');
        if (ramenBtn) {
          const ghostGuard = bindQuizOptionGhostGuard(ramenBtn, shopRenderedAt);
          ramenBtn.addEventListener('click', (e) => {
            if (!ghostGuard(e)) return; // cycle 685
            const Rpg = window.KotobaRpg;
            const liveGs = window.KotobaGame && window.KotobaGame.getState ? window.KotobaGame.getState() : null;
            const res = Rpg.buyRamenBuff(shop.id, liveGs ? { hp: liveGs.hp, maxHp: liveGs.maxHp, sp: liveGs.sp, maxSp: liveGs.maxSp } : undefined);
            if (res.ok) {
              // Cycle 467: meal-buff celebration queues for dialog close.
              window.dispatchEvent(new CustomEvent('kotoba:meal-buff', { detail: res.meal || {} }));
              if (window.KotobaGame && window.KotobaGame.healPlayer) window.KotobaGame.healPlayer(999, 999);
              if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
              toast(res.msg);
            } else { Sound.hit(); toast(res.msg); }
            render();
          });
        }
        return;
      }

      const wotd = Study.getWordOfTheDay ? Study.getWordOfTheDay() : null;
      const due = Study.getDueReviews ? Study.getDueReviews() : [];
      const sil = silhouetteWord();
      // Cycle 497: display shelf = three compact rows, no explainer
      // cards. Action button ids/handlers unchanged.
      const shelfRow = (tag, mainHtml, sub, btnId, btnLabel, state) => `
        <div class="quest-row shelf-row ${state || 'available'}">
          <span class="quest-row-dot" aria-hidden="true"></span>
          <span class="quest-row-main"><strong>${mainHtml}</strong><span>${sub}</span></span>
          <span class="mini-tag gold">${tag}</span>
          ${btnId ? `<button type="button" class="btn-claim-quest shelf-row-btn" id="${btnId}">${btnLabel}</button>` : ''}
        </div>`;
      const slot1 = night
        ? shelfRow('밤 슬롯', sentenceRubyHtml('夜のおすすめ', 'よるのおすすめ'), '밤의 추천', 'btn-slot-night', '읽고 등록', 'ready')
        : (wotd
          ? shelfRow('오늘의 단어', sentenceRubyHtml(wotd.word, wotd.reading),
              Study.escapeHtml(wotd.meaning) + (Study.codexState(wotd) === 'collected' ? ' · 도감 등록 완료' : ''),
              'btn-slot-wotd', Study.codexState(wotd) === 'collected' ? '발음 듣기' : '읽고 등록',
              Study.codexState(wotd) === 'collected' ? 'done' : 'ready')
          : shelfRow('오늘의 단어', '本日のおすすめ', '오늘의 단어를 불러오는 중이에요…', null, '', ''));
      const slot2 = due.length
        ? shelfRow(`복습 기한 ${due.length}개`, sentenceRubyHtml(due[0].word, due[0].reading || ''),
            Study.escapeHtml(due[0].meaning || ''), 'btn-slot-due', '복습하러 가기', 'active')
        : shelfRow('복습 슬롯', sentenceRubyHtml('復習', 'ふくしゅう'), '복습 기한인 단어가 없어요', null, '', 'done');
      const silSeen = sil && Study.codexState(sil) === 'seen';
      const slot3 = sil
        ? shelfRow('실루엣 슬롯',
            silSeen ? sentenceRubyHtml(sil.word, sil.reading || '')
              : `？？？ <small>첫 소리 「${Study.escapeHtml((sil.reading || '?').charAt(0))}」</small>`,
            silSeen ? '발견한 단어 · 뜻은 도감에서' : Study.escapeHtml(sil.categoryLabel || sil.category || '일본어'),
            'btn-slot-sil', silSeen ? '발음 듣기' : '살펴보기', silSeen ? 'done' : 'available')
        : shelfRow('실루엣 슬롯', '전부 모았어요!', '도감을 전부 모았네요', null, '', 'done');
      rpgDialogBody.innerHTML = `
        <div class="phone-section-label">${ico('star')} 本日のおすすめ 진열대 · ${Study.escapeHtml(shop.nameKo)}</div>
        ${topTabsHtml}
        ${npcQuestHtml(shop)}
        ${shopStatusHtml(shop.id)}
        <div class="quest-row-list">${slot1}${slot2}${slot3}</div>`;
      bindNpcQuestActions(render);
      rpgDialogBody.querySelectorAll('.shop-view-tab').forEach((b) => {
        b.addEventListener('click', () => { viewTab = b.dataset.view || 'display'; Sound.ui(); render(); rpgDialogBody.scrollTop = 0; }); // cycle 718
      });
      // Cycle 723: shelf actions (register word / jump to review /
      // reveal silhouette) had no ghost guard -- the display prop
      // opens on pointerdown, so the opening tap could fire the
      // slot under the finger. Reuse shopRenderedAt (685).
      const btnNight = document.getElementById('btn-slot-night');
      if (btnNight) {
        const ghostGuard = bindQuizOptionGhostGuard(btnNight, shopRenderedAt);
        btnNight.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 723
        const added = Study.registerWord({
          word: '夜', reading: 'よる', meaning: '밤',
          exampleJa: '夜のおすすめです。', exampleKo: '밤의 추천 메뉴예요.', source: '밤 진열대'
        });
        if (added) Sound.reward(); else Sound.ui();
        if (Sound.speakJP) Sound.speakJP('よる', null, 2);
        toast(added ? '새 단어 등록! 夜(よる) = 밤' : '夜(よる) = 밤');
        render();
        });
      }
      const btnWotd = document.getElementById('btn-slot-wotd');
      if (btnWotd && wotd) {
        const ghostGuard = bindQuizOptionGhostGuard(btnWotd, shopRenderedAt);
        btnWotd.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 723
        if (Study.markSeenWords) Study.markSeenWords(wotd);
        const added = Study.registerWord({
          word: wotd.word, reading: wotd.reading, meaning: wotd.meaning, senseKey: wotd.senseKey,
          exampleJa: wotd.exampleJa, exampleKo: wotd.exampleKo, source: '오늘의 단어'
        });
        if (added) Sound.reward(); else Sound.ui();
        if (Sound.speakJP) Sound.speakJP(wordTtsText(wotd.word, wotd.reading), null, 2);
        toast(added ? `새 단어 등록! ${wotd.word}(${wotd.reading}) = ${wotd.meaning}` : `${wotd.word}(${wotd.reading}) = ${wotd.meaning}`);
        if (window.KotobaGame && window.KotobaGame.updateHudBars) window.KotobaGame.updateHudBars();
        render();
        });
      }
      const btnDue = document.getElementById('btn-slot-due');
      if (btnDue) {
        const ghostGuard = bindQuizOptionGhostGuard(btnDue, shopRenderedAt);
        btnDue.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 723
        rpgDialog.close();
        if (window.KotobaGame && window.KotobaGame.openPhone) window.KotobaGame.openPhone('review');
        });
      }
      const btnSil = document.getElementById('btn-slot-sil');
      if (btnSil && sil) {
        const ghostGuard = bindQuizOptionGhostGuard(btnSil, shopRenderedAt);
        btnSil.addEventListener('click', (e) => {
          if (!ghostGuard(e)) return; // cycle 723
        if (Study.codexState(sil) === 'seen') {
          Sound.ui();
          if (Sound.speakJP) Sound.speakJP(wordTtsText(sil.word, sil.reading), null, 2);
        } else {
          const discovered = Study.markSeenWords ? Study.markSeenWords(sil) : 0;
          if (discovered > 0) {
            // Cycle 475: silhouette discovery celebration queues
            // until the shop dialog closes.
            window.dispatchEvent(new CustomEvent('kotoba:silhouette-discovered', {
              detail: { discovered: true, seenCount: Study.getSeenWordCount ? Study.getSeenWordCount() : 1 }
            }));
          } else Sound.reward();
          toast(`발견! ${sil.word}(${sil.reading}) — 뜻은 도감에서 수집하면 열려요`);
        }
        render();
        });
      }
    }
    render();
    showDialogAtTop(rpgDialog, rpgDialogBody); // cycle 718
  }

  // =========================================================================
  // 7. DUNGEON CHEST / ELEVATOR SEAL / DELIVERY QUIZ MODAL
  // =========================================================================
  // Cycle 395 (user feedback): chest labels open this modal on
  // pointerdown, so the same tap's pointerup/click landed on the
  // freshly rendered option under the finger and auto-selected it.
  // Ignore option clicks in the opening gesture window.
  function quizOptionClickAllowed(openedAtMs, nowMs) {
    return (Number(nowMs) || 0) - (Number(openedAtMs) || 0) >= 450;
  }
  // Cycle 686: two-tap confirms (custom-word delete, review
  // postpone, NG+ start) armed and confirmed on the same button
  // with no dwell, so one double-tap deleted the word / shifted
  // every review / reset main quests before the "정말" label was
  // read. The confirm tap must land at least 600ms after arming;
  // a too-fast tap is swallowed and the arm stays up.
  function confirmTapAllowed(armedAtMs, nowMs) {
    return (Number(nowMs) || 0) - (Number(armedAtMs) || 0) >= 600;
  }
  // Cycle 683: keigo/anime/diary lesson quizzes were the residual
  // pointerdown-opened choice surfaces (403 dungeon, 677 dialogue/
  // parry, 679 ougi, 680 death). The context button opens the
  // lesson on pointerdown, so the same tap's click could land on
  // the option rendered under the finger and auto-answer it —
  // counting a wrong pick (persisted fail + decayed reward) the
  // player never chose. Returns a predicate for the click handler:
  // the option only counts when its own fresh pointerdown armed it
  // after the opening window; keyboard clicks (detail 0) pass the
  // time guard alone. openedAtMs may be a getter so a retry redraw
  // can restart the window.
  function bindQuizOptionGhostGuard(btn, openedAtMs) {
    const openedAt = () => (typeof openedAtMs === 'function'
      ? openedAtMs() : openedAtMs);
    let armed = false;
    btn.addEventListener('pointerdown', () => {
      armed = quizOptionClickAllowed(openedAt(), performance.now());
    });
    return (e) => quizOptionClickAllowed(openedAt(), performance.now())
      && (!e || e.detail === 0 || armed);
  }
  function openDungeonQuizModal(opts) {
    if (!encounterDialog || !Study) return;
    // Cycle 604: this opener is async twice over (lazy UI load at the
    // call site, deferred quiz datasets here), so by the time it is
    // ready the player may have opened a lesson in the encounter
    // dialog, left the dungeon/shop, or changed floors. Rendering
    // anyway overwrote the open dialogue and its close callback
    // (soft-lock) or paid chest/shrine rewards in the wrong place.
    // Revalidate the caller's context and defer while the dialog is
    // occupied, mirroring the lesson openers' quiz guard.
    const stillValid = () => {
      if (!opts || typeof opts.isStillValid !== 'function') return true;
      try { return !!opts.isStillValid(); } catch (e) { return false; }
    };
    if (!stillValid()) return;
    // Quiz pool uses deferred datasets; wait for them once instead of
    // silently falling back to the single built-in question.
    if (!(opts && opts.customQuestion) && Study.ensureData && !Study.db.allLoaded && !(opts && opts._dataReady)) {
      Study.ensureData('grammar', 'idioms', 'keigo').then(() => {
        openDungeonQuizModal({ ...(opts || {}), _dataReady: true });
      });
      return;
    }
    if (!stillValid()) return;
    if (encounterDialog.open) {
      const attempt = (opts && Number(opts._deferAttempt)) || 0;
      if (attempt < 40) {
        setTimeout(() => openDungeonQuizModal({ ...(opts || {}), _deferAttempt: attempt + 1 }), 600);
      } else if (opts && opts.onClose) {
        opts.onClose();
      }
      return;
    }
    // Cycle 595: settle exactly once. Closing the dialog after the
    // final answer but before the confirm tap used to drop the
    // result (delivery stayed unmarked, SRS already recorded, so a
    // re-entry double-recorded); closing before answering dropped
    // it silently with no resume guidance. The close handler now
    // settles a known result, or reports the abort via onClose.
    let quizSettled = false;
    let quizPendingSuccess = null;
    encounterQuizActive = true;
    onEncounterCloseCb = () => {
      if (quizSettled) return;
      quizSettled = true;
      if (quizPendingSuccess !== null) {
        if (quizPendingSuccess && opts && opts.onSuccess) opts.onSuccess(passedCount, questions.length);
        else if (!quizPendingSuccess && opts && opts.onFail) opts.onFail(passedCount, questions.length);
      } else if (opts && opts.onClose) {
        opts.onClose();
      }
    };
    const count = Math.max(1, (opts && opts.count) || 1);
    const customQ = opts && opts.customQuestion ? opts.customQuestion : null;
    const questions = [];

    if (customQ) {
      questions.push(customQ);
    } else if (Study.db && Study.db.loaded) {
      const pool = Study.generateLevelTest ? Study.generateLevelTest() : [];
      for (let i = 0; i < count && i < pool.length; i++) questions.push(pool[i]);
    }
    if (!questions.length) {
      questions.push({
        category: '시부야 기초',
        promptHtml: '「<ruby>渋谷<rt>しぶや</rt></ruby>」의 올바른 뜻/읽기는?',
        options: ['しぶや (시부야)', 'しんじゅく (신주쿠)', 'とうきょう (도쿄)'],
        answerIndex: 0,
        explanation: '渋谷는 しぶや(시부야)입니다!',
        srsWord: { word: '渋谷', reading: 'しぶや', meaning: '시부야', source: '시부야 기초' }
      });
    }
    // Cycle 23: custom (delivery) and fallback questions store the
    // answer first — shuffle every question's options here. Level-test
    // pool questions arrive already shuffled; reshuffling is harmless.
    questions.forEach((q) => {
      if (Study.shuffledOptions && Array.isArray(q.options)) {
        const mixed = Study.shuffledOptions(q.options, q.answerIndex);
        q.options = mixed.options;
        q.answerIndex = mixed.answerIndex;
      }
    });

    encounterTitle.innerHTML = `${ico(opts && opts.icon ? opts.icon : 'bolt')} ${Study.escapeHtml((opts && opts.title) || '언령 봉인 해제')}`;
    let step = 0;
    let passedCount = 0;

    function renderStep() {
      const q = questions[step];
      const stepOpenedAt = performance.now();
      encounterBody.innerHTML = `
        <div class="lt-progress-row">
          <span class="enc-badge">${Study.escapeHtml(q.category || '일본어 봉인')}</span>
          <span class="lt-step-num">${step + 1} / ${questions.length}</span>
        </div>
        <div class="lt-prompt">${q.promptHtml || Study.escapeHtml(q.prompt || '')}</div>
        <div class="enc-q-opts">
          ${q.options.map((opt, idx) => `<button type="button" class="enc-opt-btn dq-opt" data-idx="${idx}">${quizTextHtml(opt)}</button>`).join('')}
        </div>
        <div id="dq-feedback" aria-live="polite"></div>
      `;
      let locked = false;
      encounterBody.querySelectorAll('.dq-opt').forEach((btn) => {
        // Cycle 403 (user feedback): the 450ms guard existed but was
        // wired into the level test, not this modal, so the chest
        // label's pointerdown opened the quiz and the same tap's
        // click auto-selected the option under the finger. An option
        // now only counts when its own fresh pointerdown armed it
        // after the opening window — a held opening tap can never
        // select, however long it is held. Keyboard clicks
        // (detail 0) still pass the time guard alone.
        let armed = false;
        btn.addEventListener('pointerdown', () => {
          armed = quizOptionClickAllowed(stepOpenedAt, performance.now());
        });
        btn.addEventListener('click', (e) => {
          if (!quizOptionClickAllowed(stepOpenedAt, performance.now())) return;
          if (e.detail !== 0 && !armed) return;
          if (locked) return;
          locked = true;
          const ok = Number(btn.dataset.idx) === q.answerIndex;
          if (step + 1 >= questions.length) {
            quizPendingSuccess = (passedCount + (ok ? 1 : 0)) >= Math.ceil(questions.length * 0.66);
          }
          // Cycle 58: dungeon/delivery answers were judged but never
          // recorded — the level-test pool already carries srsWord.
          // No sub hint is shown here, so pool questions are clean;
          // delivery options may carry a Korean gloss (assisted).
          if (q.srsWord && Study.recordQuizOutcome) {
            try {
              Study.recordQuizOutcome([q.srsWord], ok, 'dungeon',
                q.signalExposure ? { exposure: q.signalExposure } : undefined);
            } catch (e) { /* word shape guard */ }
          }
          const fb = encounterBody.querySelector('#dq-feedback');
          if (ok) {
            passedCount++;
            btn.classList.add('correct');
            Sound.parryOk();
            fb.innerHTML = `<div class="res-ok">${ico('check')} 정답! ${explanationHtml(q.explanation || '')}</div>`;
          } else {
            btn.classList.add('wrong');
            const corr = encounterBody.querySelector(`.dq-opt[data-idx="${q.answerIndex}"]`);
            if (corr) corr.classList.add('correct');
            Sound.hit();
            fb.innerHTML = `<div class="res-bad">${ico('x')} 아쉽지만 다음 기회! ${explanationHtml(q.explanation || '')}</div>`;
          }
          // Cycle 80: the explanation used to auto-advance after
          // 750ms — too short to read a two-sentence explanation, so
          // the feedback moment (the actual learning) was skipped.
          // Wait for an explicit tap, like the level test does.
          fb.insertAdjacentHTML('beforeend',
            `<button type="button" id="btn-dq-next" class="btn-primary-sm" style="margin-top:8px">${step + 1 < questions.length ? `다음 문제 ${ico('chevron')}` : `${ico('check')} 확인`}</button>`);
          const dqNextBtn = fb.querySelector('#btn-dq-next');
          const dqNextGuard = bindQuizOptionGhostGuard(dqNextBtn, performance.now()); // cycle 729
          dqNextBtn.addEventListener('click', (e) => {
            if (!dqNextGuard(e)) return; // cycle 729
            step++;
            if (step < questions.length) {
              renderStep();
            } else {
              // Close settles via onEncounterCloseCb (cycle 595).
              encounterDialog.close();
            }
          });
        });
      });
    }

    renderStep();
    focusEncounterDialog();
  }

  // --- GLOBAL BINDINGS ---
  const btnTitleTest = document.getElementById('btn-title-leveltest');
  if (btnTitleTest) btnTitleTest.addEventListener('click', () => openLevelTest());

  const hudShibaBtn = document.getElementById('hud-shiba-btn');
  if (hudShibaBtn) hudShibaBtn.addEventListener('click', () => {
    if (window.KotobaGame) window.KotobaGame.openPhone('shiba');
  });

  const hudQuestBtn = document.getElementById('hud-quest');
  if (hudQuestBtn) hudQuestBtn.addEventListener('click', () => {
    Sound.ui();
    openRpgHubModal('quests');
  });

  const btnItemBag = document.getElementById('btn-item-bag');
  if (btnItemBag) btnItemBag.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    Sound.ui();
    openRpgHubModal('bag', { resetBagFilter: true });
  });

  const btnItemRpg = document.getElementById('btn-item-rpg');
  if (btnItemRpg) btnItemRpg.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    Sound.ui();
    openRpgHubModal('quests');
  });

  window.addEventListener('kotoba:study-ready', () => {
    if (window.KotobaGame) window.KotobaGame.updateHudBars();
  });

  // Cycle 288: share-target prefill from pwa-install. Only the
  // draft is filled; adding still needs the player's meaning + tap.
  window.addEventListener('kotoba:shared-word', (e) => {
    const d = e && e.detail;
    if (!d || (!d.word && !d.exampleJa)) return;
    customWordDraft = { word: d.word || '', reading: '', meaning: '', exampleJa: d.exampleJa || '' };
    customEditKey = '';
    saveCustomWordDraft(); // cycle 720: shared prefill survives reload
    customDeleteKey = '';
    deckManageOpen = true;
    sharedWordNotice = true;
    const modal = document.getElementById('phone-modal');
    if (activePhoneTab === 'review'
      && modal && !modal.classList.contains('hidden')) renderReviewTab();
  });

  window.KotobaUI = {
    bindImeSafeSearch, // cycle 199 QA/capture surface
    _restoreSearchSelection: restoreSearchSelection, // cycle 715 QA surface
    _reviewKeyDecision: reviewKeyDecision, // cycle 267 QA surface
    renderPhoneTab,
    openKeigoModal,
    displaySpeakers,
    openAnimeModal,
    openDiaryModal,
    openLevelTest,
    openFullMapModal,
    openRpgHubModal,
    openVendingModal,
    openShopBoardModal,
    openShopDisplayModal,
    openNpcQuestModal,
    openDungeonQuizModal,
    _quizOptionClickAllowed: quizOptionClickAllowed,
    _bindQuizOptionGhostGuard: bindQuizOptionGhostGuard, // cycle 683 QA surface
    _lessonOpenGate: lessonOpenGate, // cycle 629 QA surface
    _lazyDialogIntent: lazyDialogIntent, // cycle 630 QA surface
    _lazyDialogStillValid: lazyDialogStillValid
  };

  // Boot async JSON data loader immediately
  if (Study) {
    Study.init();
  }
})();
