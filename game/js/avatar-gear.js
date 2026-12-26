// Cycle 190: protagonist avatar gear (Diablo-style per-slot equip).
// Cycle 575: no paid items — every non-starter item is bought with
// in-game yen at a clothing/weapon shop; the wardrobe lists owned
// items only.
// Pure logic (sanitize/buy/equip/encode) is Node-testable; the 3D
// builder attaches simple toon meshes to buildProtagonist3D parts.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KotobaAvatarGear = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var SLOTS = [
    { id: 'head', label: '머리', icon: '🎩' },
    { id: 'face', label: '얼굴', icon: '🕶️' },
    { id: 'top', label: '상의', icon: '🧥' },
    { id: 'bottom', label: '하의', icon: '👖' },
    { id: 'shoes', label: '신발', icon: '👟' },
    { id: 'back', label: '등·날개', icon: '🪽' },
    { id: 'weapon', label: '무기 외형', icon: '🗡️' }
  ];
  var SLOT_IDS = SLOTS.map(function (s) { return s.id; });
  var RARITIES = {
    common: { label: '일반', color: '#8a94a6' },
    rare: { label: '희귀', color: '#3b82f6' },
    epic: { label: '영웅', color: '#9333ea' },
    legendary: { label: '전설', color: '#f59e0b' }
  };

  // acquire: starter | yen (level = ¥ 구매 해금 레벨)
  function item(id, name, icon, slot, rarity, acquire, look) {
    return {
      id: id, name: name, icon: icon, slot: slot, rarity: rarity,
      acquire: acquire, look: look
    };
  }
  var ITEMS = [
    // head
    item('gear-head-cap', '시부야 캡모자', '🧢', 'head', 'common',
      { type: 'starter' }, { kind: 'cap', color: 0x3b82f6, accent: 0xffffff }),
    item('gear-head-beanie', '벚꽃 비니', '🌸', 'head', 'rare',
      { type: 'yen', yen: 8000, level: 2 }, { kind: 'beanie', color: 0xf9a8d4, accent: 0xffffff }),
    item('gear-head-horns', '오니 뿔', '👹', 'head', 'epic',
      { type: 'yen', yen: 28000, level: 4 }, { kind: 'horns', color: 0xdc2626, accent: 0x7f1d1d }),
    item('gear-head-crown', '코토바 왕관', '👑', 'head', 'legendary',
      { type: 'yen', yen: 65000, level: 7 }, { kind: 'crown', color: 0xfbbf24, accent: 0xef4444 }),
    // face
    item('gear-face-glasses', '동그란 안경', '👓', 'face', 'common',
      { type: 'starter' }, { kind: 'glasses', color: 0x334155, accent: 0xbae6fd }),
    item('gear-face-shades', '네온 선글라스', '🕶️', 'face', 'rare',
      { type: 'yen', yen: 9000, level: 2 }, { kind: 'shades', color: 0x111827, accent: 0x22d3ee }),
    item('gear-face-mask', '여우 가면', '🦊', 'face', 'epic',
      { type: 'yen', yen: 30000, level: 4 }, { kind: 'mask', color: 0xffffff, accent: 0xdc2626 }),
    item('gear-face-star', '별빛 아이마스크', '⭐', 'face', 'legendary',
      { type: 'yen', yen: 58000, level: 7 }, { kind: 'starmask', color: 0xfde68a, accent: 0xf59e0b }),
    // top
    item('gear-top-hoodie', '민트 후디', '🧥', 'top', 'common',
      { type: 'starter' }, { kind: 'recolor', color: 0x34d399, accent: 0xffffff }),
    item('gear-top-varsity', '야구 점퍼', '⚾', 'top', 'rare',
      { type: 'yen', yen: 12000, level: 3 }, { kind: 'recolor', color: 0x2563eb, accent: 0xffffff }),
    item('gear-top-happi', '축제 하피', '🏮', 'top', 'epic',
      { type: 'yen', yen: 34000, level: 5 }, { kind: 'recolor', color: 0xdc2626, accent: 0xfbbf24 }),
    item('gear-top-galaxy', '은하 코트', '🌌', 'top', 'legendary',
      { type: 'yen', yen: 82000, level: 8 }, { kind: 'recolor', color: 0x312e81, accent: 0xa5b4fc }),
    // bottom
    item('gear-bottom-jeans', '연청바지', '👖', 'bottom', 'common',
      { type: 'starter' }, { kind: 'recolor', color: 0x60a5fa, accent: 0xffffff }),
    item('gear-bottom-cargo', '카고 바지', '🩳', 'bottom', 'rare',
      { type: 'yen', yen: 7000, level: 2 }, { kind: 'recolor', color: 0x65a30d, accent: 0x365314 }),
    item('gear-bottom-hakama', '검도 하카마', '🥋', 'bottom', 'epic',
      { type: 'yen', yen: 32000, level: 5 }, { kind: 'skirt', color: 0x1e3a5f, accent: 0xe9b44c }),
    item('gear-bottom-rainbow', '무지개 바지', '🌈', 'bottom', 'legendary',
      { type: 'yen', yen: 60000, level: 7 }, { kind: 'recolor', color: 0xec4899, accent: 0xfacc15 }),
    // shoes
    item('gear-shoes-sneakers', '빨간 스니커즈', '👟', 'shoes', 'common',
      { type: 'starter' }, { kind: 'recolor', color: 0xef4444, accent: 0xffffff }),
    item('gear-shoes-boots', '탐험 부츠', '🥾', 'shoes', 'rare',
      { type: 'yen', yen: 6000, level: 2 }, { kind: 'recolor', color: 0x92400e, accent: 0xfde68a }),
    item('gear-shoes-wing', '날개 신발', '🪽', 'shoes', 'epic',
      { type: 'yen', yen: 26000, level: 4 }, { kind: 'wingshoes', color: 0xffffff, accent: 0x38bdf8 }),
    item('gear-shoes-gold', '황금 운동화', '✨', 'shoes', 'legendary',
      { type: 'yen', yen: 62000, level: 7 }, { kind: 'recolor', color: 0xf59e0b, accent: 0xfff7ed }),
    // back
    item('gear-back-pack', '탐험 배낭', '🎒', 'back', 'common',
      { type: 'starter' }, { kind: 'backpack', color: 0xf97316, accent: 0x7c2d12 }),
    item('gear-back-cape', '영웅 망토', '🦸', 'back', 'rare',
      { type: 'yen', yen: 15000, level: 3 }, { kind: 'cape', color: 0xdc2626, accent: 0xfbbf24 }),
    item('gear-back-wings', '천사 날개', '🪽', 'back', 'epic',
      { type: 'yen', yen: 42000, level: 6 }, { kind: 'wings', color: 0xffffff, accent: 0xfde68a }),
    item('gear-back-jet', '제트팩', '🚀', 'back', 'legendary',
      { type: 'yen', yen: 90000, level: 8 }, { kind: 'jetpack', color: 0x94a3b8, accent: 0x38bdf8 }),
    // weapon skin
    item('gear-weapon-charm', '벚꽃 참', '🌸', 'weapon', 'common',
      { type: 'starter' }, { kind: 'charm', color: 0xf9a8d4, accent: 0xffffff }),
    item('gear-weapon-flame', '불꽃 검기', '🔥', 'weapon', 'rare',
      { type: 'yen', yen: 14000, level: 3 }, { kind: 'blade', color: 0xf97316, accent: 0xfde68a }),
    item('gear-weapon-thunder', '번개 검기', '⚡', 'weapon', 'epic',
      { type: 'yen', yen: 40000, level: 6 }, { kind: 'blade', color: 0xfacc15, accent: 0xffffff }),
    item('gear-weapon-rainbow', '무지개 광검', '🌈', 'weapon', 'legendary',
      { type: 'yen', yen: 78000, level: 8 }, { kind: 'blade', color: 0x9333ea, accent: 0x22d3ee }),
    // Cycle 575 fashion expansion: four more per slot (28), all ¥.
    item('gear-head-straw', '여름 밀짚모자', '👒', 'head', 'common',
      { type: 'yen', yen: 3500, level: 1 }, { kind: 'cap', color: 0xfde68a, accent: 0x38bdf8 }),
    item('gear-head-cat', '검은 고양이 비니', '🐈‍⬛', 'head', 'rare',
      { type: 'yen', yen: 11000, level: 3 }, { kind: 'beanie', color: 0x1f2937, accent: 0xf472b6 }),
    item('gear-head-sakura-crown', '벚꽃 화관', '🌸', 'head', 'epic',
      { type: 'yen', yen: 30000, level: 5 }, { kind: 'crown', color: 0xf9a8d4, accent: 0xffffff }),
    item('gear-head-dragon-horns', '청룡 뿔', '🐉', 'head', 'legendary',
      { type: 'yen', yen: 72000, level: 8 }, { kind: 'horns', color: 0x0ea5e9, accent: 0x164e63 }),
    item('gear-face-heart', '하트 선글라스', '💗', 'face', 'common',
      { type: 'yen', yen: 4000, level: 1 }, { kind: 'shades', color: 0xec4899, accent: 0xfbcfe8 }),
    item('gear-face-monocle', '탐정 외눈안경', '🧐', 'face', 'rare',
      { type: 'yen', yen: 10000, level: 3 }, { kind: 'glasses', color: 0xb45309, accent: 0xfde68a }),
    item('gear-face-tanuki', '너구리 가면', '🦝', 'face', 'epic',
      { type: 'yen', yen: 29000, level: 5 }, { kind: 'mask', color: 0xd6b48c, accent: 0x374151 }),
    item('gear-face-moon', '달빛 아이마스크', '🌙', 'face', 'legendary',
      { type: 'yen', yen: 66000, level: 8 }, { kind: 'starmask', color: 0xc7d2fe, accent: 0x6366f1 }),
    item('gear-top-stripe', '마린 스트라이프 티', '⚓', 'top', 'common',
      { type: 'yen', yen: 4500, level: 1 }, { kind: 'recolor', color: 0xffffff, accent: 0x2563eb }),
    item('gear-top-denim', '데님 재킷', '🧥', 'top', 'rare',
      { type: 'yen', yen: 14000, level: 3 }, { kind: 'recolor', color: 0x1d4ed8, accent: 0x93c5fd }),
    item('gear-top-kimono', '벚꽃 기모노풍 상의', '👘', 'top', 'epic',
      { type: 'yen', yen: 36000, level: 5 }, { kind: 'recolor', color: 0xf472b6, accent: 0x7f1d1d }),
    item('gear-top-aurora', '오로라 코트', '🌌', 'top', 'legendary',
      { type: 'yen', yen: 88000, level: 8 }, { kind: 'recolor', color: 0x134e4a, accent: 0x5eead4 }),
    item('gear-bottom-shorts', '여름 반바지', '🩳', 'bottom', 'common',
      { type: 'yen', yen: 3200, level: 1 }, { kind: 'recolor', color: 0x38bdf8, accent: 0xffffff }),
    item('gear-bottom-plaid', '체크 스커트', '🎀', 'bottom', 'rare',
      { type: 'yen', yen: 12000, level: 3 }, { kind: 'skirt', color: 0xdc2626, accent: 0x111827 }),
    item('gear-bottom-white', '새하얀 와이드 팬츠', '🤍', 'bottom', 'epic',
      { type: 'yen', yen: 31000, level: 5 }, { kind: 'recolor', color: 0xf8fafc, accent: 0xcbd5e1 }),
    item('gear-bottom-star', '별자리 바지', '✨', 'bottom', 'legendary',
      { type: 'yen', yen: 68000, level: 8 }, { kind: 'recolor', color: 0x1e1b4b, accent: 0xfacc15 }),
    item('gear-shoes-canvas', '민트 캔버스화', '👟', 'shoes', 'common',
      { type: 'yen', yen: 3000, level: 1 }, { kind: 'recolor', color: 0x6ee7b7, accent: 0xffffff }),
    item('gear-shoes-rain', '노란 레인부츠', '🌧️', 'shoes', 'rare',
      { type: 'yen', yen: 9500, level: 3 }, { kind: 'recolor', color: 0xfacc15, accent: 0x854d0e }),
    item('gear-shoes-geta', '축제 게타풍 신발', '🏮', 'shoes', 'epic',
      { type: 'yen', yen: 27000, level: 5 }, { kind: 'wingshoes', color: 0xb45309, accent: 0xdc2626 }),
    item('gear-shoes-crystal', '수정 유리구두', '💎', 'shoes', 'legendary',
      { type: 'yen', yen: 70000, level: 8 }, { kind: 'wingshoes', color: 0xa5f3fc, accent: 0xffffff }),
    item('gear-back-tote', '시부야 토트백', '🛍️', 'back', 'common',
      { type: 'yen', yen: 3800, level: 1 }, { kind: 'backpack', color: 0xfda4af, accent: 0xbe123c }),
    item('gear-back-guitar', '여행 기타 케이스', '🎸', 'back', 'rare',
      { type: 'yen', yen: 16000, level: 3 }, { kind: 'backpack', color: 0x78350f, accent: 0xf59e0b }),
    item('gear-back-butterfly', '나비 날개', '🦋', 'back', 'epic',
      { type: 'yen', yen: 44000, level: 6 }, { kind: 'wings', color: 0xc084fc, accent: 0xf472b6 }),
    item('gear-back-rocket', '무지개 로켓팩', '🚀', 'back', 'legendary',
      { type: 'yen', yen: 95000, level: 8 }, { kind: 'jetpack', color: 0x7c3aed, accent: 0xf472b6 }),
    item('gear-weapon-star', '별 참', '⭐', 'weapon', 'common',
      { type: 'yen', yen: 4200, level: 1 }, { kind: 'charm', color: 0xfacc15, accent: 0xffffff }),
    item('gear-weapon-ice', '얼음 검기', '❄️', 'weapon', 'rare',
      { type: 'yen', yen: 15000, level: 3 }, { kind: 'blade', color: 0x7dd3fc, accent: 0xffffff }),
    item('gear-weapon-sakura', '벚꽃 검기', '🌸', 'weapon', 'epic',
      { type: 'yen', yen: 42000, level: 6 }, { kind: 'blade', color: 0xf472b6, accent: 0xfbcfe8 }),
    item('gear-weapon-aurora', '오로라 광검', '🌈', 'weapon', 'legendary',
      { type: 'yen', yen: 85000, level: 8 }, { kind: 'blade', color: 0x10b981, accent: 0x818cf8 })
  ];
  var BY_ID = {};
  ITEMS.forEach(function (it) { BY_ID[it.id] = it; });
  var STARTER_IDS = ITEMS.filter(function (it) {
    return it.acquire.type === 'starter';
  }).map(function (it) { return it.id; });

  function byId(id) { return BY_ID[id] || null; }

  // Save migration / sanitize: unknown ids dropped, equipped must be
  // owned and in the right slot, starters always owned (old saves
  // without avatarGear get the starter set, nothing equipped).
  function sanitizeGear(raw) {
    var owned = [];
    var seen = {};
    STARTER_IDS.forEach(function (id) { seen[id] = true; owned.push(id); });
    if (raw && Array.isArray(raw.owned)) {
      raw.owned.forEach(function (id) {
        if (typeof id === 'string' && BY_ID[id] && !seen[id]) {
          seen[id] = true; owned.push(id);
        }
      });
    }
    var equipped = {};
    if (raw && raw.equipped && typeof raw.equipped === 'object') {
      SLOT_IDS.forEach(function (slot) {
        var id = raw.equipped[slot];
        var it = typeof id === 'string' ? BY_ID[id] : null;
        if (it && it.slot === slot && seen[id]) equipped[slot] = id;
      });
    }
    return { owned: owned, equipped: equipped };
  }

  function ensureGear(profile) {
    profile.avatarGear = sanitizeGear(profile.avatarGear);
    return profile.avatarGear;
  }

  // Buy with in-game yen and auto-equip (cycle 575: no paid items).
  function buyGear(profile, itemId) {
    var it = byId(itemId);
    if (!it) return { ok: false, msg: '아이템을 찾을 수 없습니다.' };
    var gear = ensureGear(profile);
    if (gear.owned.indexOf(itemId) !== -1) {
      return { ok: false, msg: '이미 보유 중인 아이템입니다.' };
    }
    if (typeof window !== 'undefined' && window.KotobaStudy &&
        typeof window.KotobaStudy.requireShopCategory === 'function') {
      var shopCat = it.slot === 'weapon' ? 'weapon' : 'clothing';
      var gate = window.KotobaStudy.requireShopCategory(shopCat);
      if (!gate.ok) return { ok: false, reason: gate.reason, category: shopCat, msg: gate.msg };
    }
    var level = profile.level || 1;
    if (it.acquire.level && level < it.acquire.level) {
      return { ok: false, msg: 'LV.' + it.acquire.level + ' 이상부터 구매할 수 있습니다!' };
    }
    if (it.acquire.type === 'yen') {
      if ((profile.yen || 0) < it.acquire.yen) {
        return { ok: false, msg: '¥' + it.acquire.yen.toLocaleString() + '이 필요합니다.' };
      }
      profile.yen -= it.acquire.yen;
    } else {
      return { ok: false, msg: '구매할 수 없는 아이템입니다.' };
    }
    gear.owned.push(itemId);
    gear.equipped[it.slot] = itemId;
    return { ok: true, msg: it.name + ' 구매 및 착용 완료!', item: it };
  }

  function toggleEquipGear(profile, itemId) {
    var it = byId(itemId);
    if (!it) return false;
    var gear = ensureGear(profile);
    if (gear.owned.indexOf(itemId) === -1) return false;
    if (gear.equipped[it.slot] === itemId) delete gear.equipped[it.slot];
    else gear.equipped[it.slot] = itemId;
    return true;
  }

  // Multiplayer wire format: array of equipped ids, max one per slot.
  function encodeEquipped(equipped) {
    var out = [];
    if (!equipped || typeof equipped !== 'object') return out;
    SLOT_IDS.forEach(function (slot) {
      var it = byId(equipped[slot]);
      if (it && it.slot === slot) out.push(it.id);
    });
    return out;
  }
  function decodeEquipped(list) {
    var equipped = {};
    if (!Array.isArray(list)) return equipped;
    list.slice(0, 32).forEach(function (id) {
      var it = typeof id === 'string' ? byId(id) : null;
      if (it && !equipped[it.slot]) equipped[it.slot] = it.id;
    });
    return equipped;
  }

  // Cycle 207/575: yen-sink summary for the economy guide. All
  // non-starter fashion is yen-priced now, so the stamp guide gets
  // null. Pure: owned ids + acquire type + level + balance.
  function gearSinkSummary(ownedIds, type, level, balance) {
    var owned = {};
    (Array.isArray(ownedIds) ? ownedIds : []).forEach(function (id) {
      if (typeof id === 'string') owned[id] = true;
    });
    var lv = Math.max(1, Math.floor(Number(level) || 1));
    var bal = Math.max(0, Math.floor(Number(balance) || 0));
    var pool = type === 'yen'
      ? ITEMS.filter(function (it) { return it.acquire.type === 'yen'; }) : [];
    if (!pool.length) return null;
    var unowned = pool.filter(function (it) { return !owned[it.id]; });
    function costOf(it) {
      return it.acquire.yen || 0;
    }
    var unownedCost = unowned.reduce(function (a, it) { return a + costOf(it); }, 0);
    var sorted = unowned.slice().sort(function (a, b) {
      return costOf(a) - costOf(b) || (a.acquire.level || 1) - (b.acquire.level || 1);
    });
    function describe(it) {
      if (!it) return null;
      var cost = costOf(it);
      var needLevel = it.acquire.level || 1;
      return {
        id: it.id, name: it.name, cost: cost, level: needLevel,
        locked: lv < needLevel,
        short: Math.max(0, cost - bal),
        buyable: lv >= needLevel && bal >= cost
      };
    }
    var cheapest = describe(sorted[0] || null);
    var cheapestBuyable = null;
    for (var i = 0; i < sorted.length; i++) {
      var d = describe(sorted[i]);
      if (d.buyable) { cheapestBuyable = d; break; }
    }
    return {
      total: pool.length,
      owned: pool.length - unowned.length,
      unowned: unowned.length,
      unownedCost: unownedCost,
      cheapest: cheapest,
      cheapestBuyable: cheapestBuyable,
      buyableCount: sorted.filter(function (it) { return describe(it).buyable; }).length
    };
  }

  // ---- 3D application ----
  function disposeGroup(group) {
    if (!group) return;
    group.traverse(function (node) {
      if (node.geometry) node.geometry.dispose();
      if (node.material) {
        (Array.isArray(node.material) ? node.material : [node.material])
          .forEach(function (m) { m.dispose(); });
      }
    });
    if (group.parent) group.parent.remove(group);
  }
  function setColor(mesh, hex) {
    if (mesh && mesh.material && mesh.material.color) {
      if (mesh.userData.gearOrigColor === undefined) {
        mesh.userData.gearOrigColor = mesh.material.color.getHex();
      }
      mesh.material.color.setHex(hex);
    }
  }
  function restoreColor(mesh) {
    if (mesh && mesh.material && mesh.material.color &&
        mesh.userData.gearOrigColor !== undefined) {
      mesh.material.color.setHex(mesh.userData.gearOrigColor);
    }
  }

  // hero: buildProtagonist3D() result. THREE/Toon passed in so Node
  // stubs can exercise the pure logic without a renderer.
  function applyToHero(hero, equipped, THREE, Toon) {
    if (!hero || !hero.root || !THREE) return false;
    if (hero._gearGroup) { disposeGroup(hero._gearGroup); hero._gearGroup = null; }
    // Cycle 192: gear attached to animated parents (katanaGroup,
    // boots) lives outside _gearGroup, so track and dispose it too.
    if (hero._gearAttached) {
      hero._gearAttached.forEach(disposeGroup);
      hero._gearAttached = null;
    }
    // Restore recolored base parts before applying the new set.
    [hero.jacket, hero.armL, hero.armR, hero.leftLeg, hero.rightLeg,
     hero.lBoot, hero.rBoot].forEach(restoreColor);
    var eq = decodeEquipped(encodeEquipped(equipped));
    var group = new THREE.Group();
    hero._gearGroup = group;
    hero._gearAttached = [];
    hero.root.add(group);
    // Attach a gear subgroup to an animated parent so it follows
    // the swing; falls back to the static _gearGroup offset.
    function attached(parent, x, y, z) {
      var g = new THREE.Group();
      g.position.set(x || 0, y || 0, z || 0);
      if (parent) { parent.add(g); hero._gearAttached.push(g); }
      else group.add(g);
      return g;
    }
    function mesh(geo, color, parent, x, y, z) {
      var m = Toon && Toon.makeOutlinedMesh
        ? Toon.makeOutlinedMesh(geo, color, {}, 1.08)
        : new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color }));
      m.position.set(x || 0, y || 0, z || 0);
      (parent || group).add(m);
      return m;
    }
    Object.keys(eq).forEach(function (slot) {
      var it = byId(eq[slot]);
      var look = it.look;
      var c = look.color, a = look.accent;
      if (slot === 'head' && hero.headGroup) {
        // headGroup sits at torso(1.15)+0.72 and never animates
        // independently, so gear can live under _gearGroup (easy
        // disposal) at the same static offset.
        var hg = new THREE.Group(); hg.position.set(0, 1.87, 0); group.add(hg);
        if (look.kind === 'cap') {
          mesh(new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), c, hg, 0, 0.1, 0);
          var brim = mesh(new THREE.BoxGeometry(0.42, 0.05, 0.3), a, hg, 0, 0.16, 0.36);
          brim.rotation.x = 0.15;
        } else if (look.kind === 'beanie') {
          mesh(new THREE.SphereGeometry(0.35, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), c, hg, 0, 0.08, 0);
          mesh(new THREE.SphereGeometry(0.11, 8, 6), a, hg, 0, 0.42, 0);
        } else if (look.kind === 'horns') {
          [-1, 1].forEach(function (s) {
            var horn = mesh(new THREE.ConeGeometry(0.1, 0.42, 7), c, hg, s * 0.24, 0.34, 0);
            horn.rotation.z = -s * 0.45;
          });
        } else if (look.kind === 'crown') {
          mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.18, 10, 1, true), c, hg, 0, 0.34, 0);
          for (var i = 0; i < 5; i++) {
            var ang = (i / 5) * Math.PI * 2;
            mesh(new THREE.ConeGeometry(0.07, 0.2, 5), c, hg,
              Math.sin(ang) * 0.29, 0.5, Math.cos(ang) * 0.29);
          }
          mesh(new THREE.SphereGeometry(0.07, 8, 6), a, hg, 0, 0.36, 0.31);
        }
      } else if (slot === 'face') {
        var fg = new THREE.Group(); fg.position.set(0, 1.9, 0.27); group.add(fg);
        if (look.kind === 'glasses' || look.kind === 'shades') {
          [-1, 1].forEach(function (s) {
            var lens = mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 14), c, fg, s * 0.13, 0, 0);
            if (look.kind === 'shades') {
              mesh(new THREE.CircleGeometry(0.09, 12), a, fg, s * 0.13, 0, -0.01);
            }
            return lens;
          });
          mesh(new THREE.BoxGeometry(0.1, 0.03, 0.03), c, fg, 0, 0.03, 0);
        } else if (look.kind === 'mask') {
          var mk = mesh(new THREE.SphereGeometry(0.3, 12, 8, -0.9, 1.8, 0.9, 1.1), c, fg, 0, 0.02, -0.24);
          mk.rotation.y = Math.PI;
          [-1, 1].forEach(function (s) {
            var ear = mesh(new THREE.ConeGeometry(0.08, 0.24, 6), c, fg, s * 0.2, 0.3, -0.1);
            ear.rotation.z = -s * 0.3;
          });
          mesh(new THREE.SphereGeometry(0.05, 8, 6), a, fg, 0, -0.08, 0.08);
        } else if (look.kind === 'starmask') {
          [-1, 1].forEach(function (s) {
            var star = mesh(new THREE.OctahedronGeometry(0.13, 0), c, fg, s * 0.14, 0, 0);
            star.scale.set(1, 1, 0.35);
          });
          mesh(new THREE.BoxGeometry(0.12, 0.04, 0.03), a, fg, 0, 0.02, 0);
        }
      } else if (slot === 'top') {
        setColor(hero.jacket, c); setColor(hero.armL, c); setColor(hero.armR, c);
        var stripe = mesh(new THREE.CylinderGeometry(0.4, 0.47, 0.14, 10, 1, true),
          a, group, 0, 1.32, 0);
        stripe.material.side = THREE.DoubleSide;
      } else if (slot === 'bottom') {
        setColor(hero.leftLeg, c); setColor(hero.rightLeg, c);
        if (look.kind === 'skirt') {
          var skirt = mesh(new THREE.CylinderGeometry(0.34, 0.62, 0.62, 10, 1, true),
            c, group, 0, 0.72, 0);
          skirt.material.side = THREE.DoubleSide;
        }
      } else if (slot === 'shoes') {
        setColor(hero.lBoot, c); setColor(hero.rBoot, c);
        if (look.kind === 'wingshoes') {
          // Cycle 192: wings ride the boots (leg children) so they
          // follow the walk/jump/sit leg swing instead of floating
          // at a root-fixed offset. Boot-local offsets reproduce
          // the previous world position at rest.
          [[-1, hero.lBoot], [1, hero.rBoot]].forEach(function (pair) {
            var s = pair[0];
            var wg2 = attached(pair[1], s * 0.16, 0.06, -0.11);
            if (!pair[1]) wg2.position.set(s * 0.36, 0.22, -0.05);
            var w = mesh(new THREE.ConeGeometry(0.09, 0.34, 6), a, wg2, 0, 0, 0);
            w.rotation.z = s * 1.9;
          });
        }
      } else if (slot === 'back') {
        var bg = new THREE.Group(); bg.position.set(0, 1.25, -0.42); group.add(bg);
        if (look.kind === 'backpack') {
          mesh(new THREE.BoxGeometry(0.52, 0.66, 0.3), c, bg, 0, 0, -0.12);
          mesh(new THREE.BoxGeometry(0.4, 0.3, 0.1), a, bg, 0, -0.12, -0.3);
        } else if (look.kind === 'cape') {
          var cape = mesh(new THREE.BoxGeometry(0.78, 1.15, 0.06), c, bg, 0, -0.42, -0.22);
          cape.rotation.x = 0.18;
          mesh(new THREE.BoxGeometry(0.78, 0.12, 0.07), a, bg, 0, -0.95, -0.32);
        } else if (look.kind === 'wings') {
          [-1, 1].forEach(function (s) {
            for (var i = 0; i < 3; i++) {
              var feather = mesh(new THREE.ConeGeometry(0.13, 0.85 - i * 0.16, 6),
                i === 0 ? a : c, bg, s * (0.42 + i * 0.16), 0.28 - i * 0.2, -0.1);
              feather.rotation.z = s * (2.25 - i * 0.35);
              feather.scale.z = 0.35;
            }
          });
        } else if (look.kind === 'jetpack') {
          [-1, 1].forEach(function (s) {
            mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 10), c, bg, s * 0.2, 0, -0.14);
            var flame = mesh(new THREE.ConeGeometry(0.1, 0.34, 8), a, bg, s * 0.2, -0.55, -0.14);
            flame.rotation.x = Math.PI;
          });
        }
      } else if (slot === 'weapon') {
        // Cycle 192: weapon gear rides katanaGroup (under the
        // slash-animated weaponPivot) and wraps the real blade
        // (y 1.02, 1.62 long), so it reads as one glowing katana
        // and swings with the attack instead of floating beside
        // it as a second root-fixed sword.
        var onKatana = !!hero.katanaGroup;
        var wg = attached(hero.katanaGroup, 0, 0, 0);
        if (!onKatana) wg.position.set(0.52, 1.05, 0.32);
        if (look.kind === 'charm') {
          var cy = onKatana ? 0.08 : 0;
          mesh(new THREE.SphereGeometry(0.11, 8, 6), c, wg, 0.14, cy, 0);
          mesh(new THREE.SphereGeometry(0.06, 8, 6), a, wg, 0.14, cy + 0.14, 0);
        } else if (onKatana) {
          mesh(new THREE.BoxGeometry(0.1, 1.66, 0.2), c, wg, 0, 1.02, 0);
          mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), a, wg, 0, 0.2, 0);
        } else {
          var glow = mesh(new THREE.BoxGeometry(0.07, 1.5, 0.16), c, wg, 0, 0.75, 0);
          glow.rotation.z = -0.12;
          mesh(new THREE.BoxGeometry(0.22, 0.05, 0.22), a, wg, 0, 0.02, 0);
        }
      }
    });
    return true;
  }

  return {
    SLOTS: SLOTS, SLOT_IDS: SLOT_IDS, RARITIES: RARITIES, ITEMS: ITEMS,
    STARTER_IDS: STARTER_IDS, byId: byId, sanitizeGear: sanitizeGear,
    ensureGear: ensureGear, buyGear: buyGear, toggleEquipGear: toggleEquipGear,
    encodeEquipped: encodeEquipped, decodeEquipped: decodeEquipped,
    gearSinkSummary: gearSinkSummary,
    applyToHero: applyToHero
  };
});
