(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;
  const Assets = window.ShibuyaAssets;
  const RpgData = window.KotobaRpgData;

  let active = false;
  let currentDungeonId = 'shibuya';
  let currentFloor = 1;
  let labelLayer = null;
  let roomGroup = null;
  let mobs = [];
  let breakables = [];
  let projectiles = [];
  let lootOrbs = [];
  let frostZones = [];
  let mobSeq = 0;
  let lastPlayerPos = null;
  let ladder = null;
  let chest = null;
  let eventShrine = null; // cycle 358: event-room blessing shrine
  let clearedRooms = new Set(); // cycle 360: rooms already paid this visit
  let trapState = null; // cycle 361: telegraphed spike-trap room
  let doorState = null; // cycle 364: animated doorway panels (presentation only)
  let exploredCells = new Set(); // cycle 365: explored minimap cells, current floor
  const exploredByFloor = new Map(); // cycle 365: dungeon:floor -> explored Set (session)
  let elevatorPad = null;
  let exitPad = null;
  let bossRef = null;
  let parryTimer = 11;
  let pomHealTimer = 0;
  // Cycle 4: room templates / colliders / floor types / props.
  let colliders = [];
  let disposables = [];
  let floorType = 'combat'; // combat | treasure | rest | boss
  let templateId = 0;
  let healPad = null;
  let goldenRef = null;
  let lantern = null; // cycle 297: player-following dungeon light
  let floorEvent = null; // cycle 8: 'storm' = yen drops x2 this floor
  // Cycle 12 balance: yen multipliers + repeat-farm decay for this visit.
  const BAL = (RpgData && RpgData.BALANCE) || {};
  let farmMult = 1; // 0.4 from today's 2nd visit to the same floor
  let propCount = 0;

  const FLOOR_TYPE_LABEL = { combat: '전투층', treasure: '보물층', rest: '휴식층', boss: '보스층' };

  // --- Cycle 311: Parameterized Dungeon Definition Table ---
  // Existing Shibuya 20F labyrinth is 'shibuya'; Kyoto Fushimi Underground
  // Corridor 15F is 'fushimi'. Each entry owns floor count, themes/palettes,
  // biome bands, mob pool & dungeon-specific monsters, boss config, rewards,
  // entrance/exit spawn metadata, elevator unlock floors, and mpZone.
  const SHIBUYA_FLOOR_THEMES = [
    { floor: 0x46545a, wall: 0x2b444a, accent: 0x8fb4c2, fog: 0x1d2f36, wallH: 2.2, pattern: 0 },
    { floor: 0x4a4a52, wall: 0x33333d, accent: 0xf2c14e, fog: 0x23232b, wallH: 2.4, pattern: 1 },
    { floor: 0x3f5248, wall: 0x2a3d34, accent: 0x7de8a8, fog: 0x1e2e26, wallH: 2.0, pattern: 2 },
    { floor: 0x54463a, wall: 0x3d2f26, accent: 0xff9e5e, fog: 0x2e241c, wallH: 2.3, pattern: 1 },
    { floor: 0x3d4a63, wall: 0x28324a, accent: 0x9fcddd, fog: 0x1f2739, wallH: 2.5, pattern: 0 },
    { floor: 0x40584a, wall: 0x2b4237, accent: 0x8fc79b, fog: 0x22362d, wallH: 2.1, pattern: 2 },
    { floor: 0x4c5a3a, wall: 0x36422a, accent: 0xd9e021, fog: 0x28301e, wallH: 2.4, pattern: 0 },
    { floor: 0x37524f, wall: 0x24403d, accent: 0x2dd4bf, fog: 0x1a2e2c, wallH: 2.0, pattern: 1 },
    { floor: 0x5a4a3a, wall: 0x42342a, accent: 0xe9b44c, fog: 0x33281e, wallH: 2.3, pattern: 2 },
    { floor: 0x2f4a3a, wall: 0x1f3529, accent: 0xa7f3c9, fog: 0x182a20, wallH: 2.5, pattern: 1 },
    { floor: 0x59413d, wall: 0x3d2c2e, accent: 0xd96c75, fog: 0x33262a, wallH: 2.2, pattern: 0 },
    { floor: 0x5e3a2e, wall: 0x42281f, accent: 0xff7a59, fog: 0x36201a, wallH: 2.4, pattern: 2 },
    { floor: 0x4a3348, wall: 0x332233, accent: 0xf0a6c8, fog: 0x2a1c2a, wallH: 2.0, pattern: 1 },
    { floor: 0x63392e, wall: 0x472a22, accent: 0xffd166, fog: 0x38221c, wallH: 2.3, pattern: 0 },
    { floor: 0x3d2c33, wall: 0x2a1f26, accent: 0xe86a92, fog: 0x241a20, wallH: 2.5, pattern: 2 },
    { floor: 0x3d3a45, wall: 0x2a2833, accent: 0x9fcddd, fog: 0x24222d, wallH: 2.1, pattern: 1 },
    { floor: 0x46355e, wall: 0x312447, accent: 0xc4b5fd, fog: 0x2a1f3d, wallH: 2.4, pattern: 0 },
    { floor: 0x2e3d5e, wall: 0x1f2c47, accent: 0x7dd3fc, fog: 0x1a2438, wallH: 2.0, pattern: 2 },
    { floor: 0x52303d, wall: 0x3a212c, accent: 0xfda4af, fog: 0x2e1c24, wallH: 2.3, pattern: 1 },
    { floor: 0x2a2a33, wall: 0x1c1c24, accent: 0xffd700, fog: 0x16161d, wallH: 2.6, pattern: 0 }
  ];

  // 15 distinct vermilion torii / fox / lantern themes for Fushimi Underground Corridor
  const FUSHIMI_FLOOR_THEMES = [
    { floor: 0x5b3b34, wall: 0x7a241d, accent: 0xf59e0b, fog: 0x2b1614, wallH: 2.2, pattern: 0 },
    { floor: 0x523a35, wall: 0x6b2822, accent: 0xfb923c, fog: 0x281815, wallH: 2.4, pattern: 1 },
    { floor: 0x4c4238, wall: 0x782c1e, accent: 0xfde047, fog: 0x251b14, wallH: 2.1, pattern: 2 },
    { floor: 0x454a3d, wall: 0x633228, accent: 0x86efac, fog: 0x1f241c, wallH: 2.3, pattern: 1 },
    { floor: 0x5c362e, wall: 0x8c2318, accent: 0xfbbf24, fog: 0x301612, wallH: 2.5, pattern: 0 },
    { floor: 0x4c363b, wall: 0x6e2329, accent: 0xff8c42, fog: 0x271519, wallH: 2.2, pattern: 2 },
    { floor: 0x563d30, wall: 0x702d1f, accent: 0xfcd34d, fog: 0x2c1c14, wallH: 2.4, pattern: 0 },
    { floor: 0x44423b, wall: 0x5c2e24, accent: 0x67e8f9, fog: 0x201d19, wallH: 2.0, pattern: 1 },
    { floor: 0x3e4b40, wall: 0x543129, accent: 0xa7f3d0, fog: 0x1b241d, wallH: 2.3, pattern: 2 },
    { floor: 0x5a2f32, wall: 0x871d22, accent: 0xfef08a, fog: 0x2e1316, wallH: 2.5, pattern: 1 },
    { floor: 0x4e323c, wall: 0x6a1f2c, accent: 0xfdba74, fog: 0x26141b, wallH: 2.2, pattern: 0 },
    { floor: 0x54382c, wall: 0x7d291a, accent: 0xfde68a, fog: 0x2a1811, wallH: 2.4, pattern: 2 },
    { floor: 0x453545, wall: 0x632136, accent: 0xf9a8d4, fog: 0x221622, wallH: 2.1, pattern: 1 },
    { floor: 0x4a4536, wall: 0x6e2f1d, accent: 0xd9f99d, fog: 0x241e16, wallH: 2.3, pattern: 0 },
    { floor: 0x3d2424, wall: 0x8f1d18, accent: 0xffd700, fog: 0x210f0f, wallH: 2.6, pattern: 2 }
  ];

  // Kyoto / Fushimi-specific monsters & 15F Fox Deity boss (reuses existing GLBs + tints; 0 new GLBs)
  const FUSHIMI_MONSTERS = {
    kitsune_ko: {
      id: 'kitsune_ko', nameJa: '子狐', reading: 'こぎつね', nameKo: '새끼 여우 요괴',
      descKo: '주홍 도리이 사이를 날쌔게 덮치는 작은 여우 요괴. 狐(きつね)=여우.',
      model: 'mob_tanuki', weak: 'ice', hp: 74, atk: 12, speed: 3.3,
      xp: 20, yen: 580, dropId: 'kitsunebi_orb', dropChance: 0.65,
      behavior: 'pounce', scale: 0.92, radius: 0.68, color: 0xd94826, tint: 0xd94826,
      floors: [1, 6], dungeonId: 'fushimi'
    },
    chochin_bi: {
      id: 'chochin_bi', nameJa: '鳥居提灯', reading: 'とりいちょうちん', nameKo: '도리이 제등불',
      descKo: '도리이에 매달린 등불이 요괴가 되어 불꽃탄을 쏜다. 鳥居(とりい)=도리이.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 84, atk: 14, speed: 2.5,
      xp: 23, yen: 680, dropId: 'hi_no_tane', dropChance: 0.68,
      behavior: 'ranged', scale: 1.0, radius: 0.72, color: 0xc83726, tint: 0xc83726,
      floors: [1, 10], dungeonId: 'fushimi'
    },
    koke_komainu: {
      id: 'koke_komainu', nameJa: '苔狛犬', reading: 'こけこまいぬ', nameKo: '이끼 고마이누',
      descKo: '이끼 낀 신사 수호석상. 단단한 방패 찍기로 길을 막는다. 狛犬(こまいぬ)=신사 수호견.',
      model: 'mob_golem', weak: 'fire', hp: 130, atk: 15, speed: 1.75,
      xp: 28, yen: 840, dropId: 'kotodama_stone', dropChance: 0.72,
      behavior: 'shield_slam', scale: 1.15, radius: 0.92, color: 0x4f7a5a, tint: 0x4f7a5a,
      floors: [2, 10], dungeonId: 'fushimi'
    },
    maiko_kage: {
      id: 'maiko_kage', nameJa: '舞妓影', reading: 'まいこかげ', nameKo: '마이코 그림자',
      descKo: '부채를 흩뿌리며 순간이동하는 기온의 그림자. 舞妓(まいこ)=마이코.',
      model: 'mob_fude', weak: 'thunder', hp: 128, atk: 18, speed: 2.9,
      xp: 34, yen: 1050, dropId: 'washi', dropChance: 0.72,
      behavior: 'blink_shot', scale: 1.12, radius: 0.78, color: 0xe11d48, tint: 0xe11d48,
      floors: [6, 14], dungeonId: 'fushimi'
    },
    take_tengu: {
      id: 'take_tengu', nameJa: '竹烏天狗', reading: 'たけからすてんぐ', nameKo: '대나무 까마귀텐구',
      descKo: '대나무 숲에서 내려와 급강하하는 교토의 텐구. 竹(たけ)=대나무.',
      model: 'mob_bat', weak: 'wind', hp: 118, atk: 18, speed: 3.5,
      xp: 35, yen: 1100, dropId: 'take', dropChance: 0.72,
      behavior: 'dive_bomb', scale: 1.06, radius: 0.74, color: 0x2f855a, tint: 0x2f855a,
      floors: [6, 14], dungeonId: 'fushimi'
    },
    byakko_spirit: {
      id: 'byakko_spirit', nameJa: '白狐霊', reading: 'びゃっこれい', nameKo: '백호 영혼',
      descKo: '신성한 백여우의 영혼. 연쇄 번개 술법으로 침입자를 시험한다. 白狐(びゃっこ)=백여우.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 162, atk: 21, speed: 3.1,
      xp: 42, yen: 1360, dropId: 'suzu', dropChance: 0.74,
      behavior: 'chain_lightning', scale: 1.16, radius: 0.82, color: 0xfef3c7, tint: 0xfef3c7,
      floors: [11, 14], dungeonId: 'fushimi'
    },
    kyoto_oni: {
      id: 'kyoto_oni', nameJa: '朱門鬼', reading: 'しゅもんおに', nameKo: '주홍문 오니',
      descKo: '주홍 신사 문을 지키는 붉은 오니. 무거운 일격에 주의. 朱門(しゅもん)=주홍문.',
      model: 'mob_oni', weak: 'wind', hp: 196, atk: 23, speed: 2.5,
      xp: 45, yen: 1480, dropId: 'momiji', dropChance: 0.76,
      behavior: 'heavy_slam', scale: 1.28, radius: 1.0, color: 0xb91c1c, tint: 0xb91c1c,
      floors: [11, 14], dungeonId: 'fushimi'
    },
    inari_kitsune: {
      id: 'inari_kitsune', nameJa: '稲荷大狐神', reading: 'いなりだいこしん', nameKo: '15층 수호신 이나리 대여우신',
      descKo: '후시미 지하 회랑 최심부를 지키는 황금 여우신. 稲荷(いなり)=이나리 신사.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 2850, atk: 25, speed: 2.9,
      xp: 200, yen: 11000, dropId: 'kitsunebi_orb', dropChance: 1.0,
      behavior: 'boss_inari', scale: 1.72, radius: 1.35, color: 0xf59e0b, tint: 0xf59e0b,
      isBoss: true, bossFloor: 15, dungeonId: 'fushimi'
    }
  };

  const FUSHIMI_BIOMES = [
    {
      id: 'fushimi_torii', minFloor: 1, maxFloor: 5,
      nameJa: '千本鳥居の地下道', reading: 'せんぼんとりいのちかどう', nameKo: '천본 도리이 지하길',
      floorColor: 0x5b3b34, wallColor: 0x7a241d, accentColor: 0xf59e0b, fogColor: 0x2b1614,
      oreColor: 0x8a5244, oreCrystal: 0xfbbf24,
      mobs: ['kitsune_ko', 'chochin_bi', 'koke_komainu', 'karakasa', 'bake_neko'],
      jlptHint: 'N4'
    },
    {
      id: 'fushimi_lantern', minFloor: 6, maxFloor: 10,
      nameJa: '狐火の灯籠回廊', reading: 'きつねびのとうろうかいろう', nameKo: '여우불 등롱 회랑',
      floorColor: 0x4c363b, wallColor: 0x6e2329, accentColor: 0xff8c42, fogColor: 0x271519,
      oreColor: 0x7c4a3d, oreCrystal: 0xffb36b,
      mobs: ['koke_komainu', 'chochin_bi', 'maiko_kage', 'take_tengu', 'kitsunebi', 'bake_chochin'],
      jlptHint: 'N4~N3'
    },
    {
      id: 'fushimi_sanctum', minFloor: 11, maxFloor: 15,
      nameJa: '稲荷奥の院・神域', reading: 'いなりおくのいん・しんいき', nameKo: '이나리 오쿠노인 신역',
      floorColor: 0x4e323c, wallColor: 0x8f1d18, accentColor: 0xffd700, fogColor: 0x210f0f,
      oreColor: 0x8c3b32, oreCrystal: 0xffd700,
      mobs: ['maiko_kage', 'take_tengu', 'byakko_spirit', 'kyoto_oni', 'kitsunebi', 'shikigami'],
      jlptHint: 'N3~N2'
    }
  ];

  // Phase 4: 15 distinct neon arcade / canal tunnel / takoyaki vault themes for Dotonbori Underground Arcade
  const DOTONBORI_FLOOR_THEMES = [
    { floor: 0x3b2c44, wall: 0x521d46, accent: 0xff4d8d, fog: 0x1c1224, wallH: 2.2, pattern: 0 },
    { floor: 0x353147, wall: 0x4a234c, accent: 0xff7a2f, fog: 0x1a1526, wallH: 2.4, pattern: 1 },
    { floor: 0x2d3b46, wall: 0x1e404d, accent: 0x00d2c8, fog: 0x141d26, wallH: 2.1, pattern: 2 },
    { floor: 0x42303c, wall: 0x5c2638, accent: 0xfde047, fog: 0x21151d, wallH: 2.3, pattern: 1 },
    { floor: 0x392547, wall: 0x6b1d4a, accent: 0xff5ca8, fog: 0x1d1126, wallH: 2.5, pattern: 0 },
    { floor: 0x263e4a, wall: 0x164454, accent: 0x2dd4bf, fog: 0x111f26, wallH: 2.2, pattern: 2 },
    { floor: 0x2a384f, wall: 0x1e335c, accent: 0x38bdf8, fog: 0x131a29, wallH: 2.4, pattern: 0 },
    { floor: 0x2c4242, wall: 0x1b4c4a, accent: 0xff8c42, fog: 0x122222, wallH: 2.0, pattern: 1 },
    { floor: 0x36344a, wall: 0x2b2d59, accent: 0xf472b6, fog: 0x181726, wallH: 2.3, pattern: 2 },
    { floor: 0x223b47, wall: 0x134e5e, accent: 0x5eead4, fog: 0x0f1d24, wallH: 2.5, pattern: 1 },
    { floor: 0x45273e, wall: 0x6e1a44, accent: 0xff7a2f, fog: 0x241120, wallH: 2.2, pattern: 0 },
    { floor: 0x482c32, wall: 0x73232c, accent: 0xfbbf24, fog: 0x261418, wallH: 2.4, pattern: 2 },
    { floor: 0x35254a, wall: 0x521d6b, accent: 0x00d2c8, fog: 0x1a1126, wallH: 2.1, pattern: 1 },
    { floor: 0x422a3a, wall: 0x661f42, accent: 0xf9a8d4, fog: 0x21131d, wallH: 2.3, pattern: 0 },
    { floor: 0x2f182e, wall: 0x7a1242, accent: 0xffd700, fog: 0x190b19, wallH: 2.6, pattern: 2 }
  ];

  // Phase 4: Osaka / Dotonbori-specific monsters (7 regular + 15F Giant Octopus Guardian boss; 0 new GLBs)
  const DOTONBORI_MONSTERS = {
    tako_ko: {
      id: 'tako_ko', nameJa: '小蛸', reading: 'こだこ', nameKo: '꼬마 문어 요괴',
      descKo: '도톤보리 지하 상가를 톡톡 튀어 다니는 작은 문어 요괴. 蛸(たこ)=문어.',
      model: 'mob_slime', weak: 'thunder', hp: 78, atk: 13, speed: 3.2,
      xp: 21, yen: 620, dropId: 'kappa_no_sara', dropChance: 0.65,
      behavior: 'pounce', scale: 0.94, radius: 0.7, color: 0xff4d8d, tint: 0xff4d8d,
      floors: [1, 6], dungeonId: 'dotonbori'
    },
    neon_chochin: {
      id: 'neon_chochin', nameJa: 'ネオン提灯', reading: 'ネオンちょうちん', nameKo: '네온 제등령',
      descKo: '네온 빛을 쏘아 대는 상점가 등불 요괴. 提灯(ちょうちん)=초롱·등불.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 88, atk: 15, speed: 2.6,
      xp: 24, yen: 700, dropId: 'hi_no_tane', dropChance: 0.68,
      behavior: 'ranged', scale: 1.02, radius: 0.72, color: 0x00d2c8, tint: 0x00d2c8,
      floors: [1, 10], dungeonId: 'dotonbori'
    },
    kushikatsu_oni: {
      id: 'kushikatsu_oni', nameJa: '串カツ鬼', reading: 'くしカツおに', nameKo: '쿠시카츠 도깨비',
      descKo: '꼬치를 휘두르며 방패 찍기로 길을 막는 먹자골목 도깨비. 串(くし)=꼬치.',
      model: 'mob_golem', weak: 'fire', hp: 136, atk: 16, speed: 1.8,
      xp: 30, yen: 880, dropId: 'kotodama_stone', dropChance: 0.72,
      behavior: 'shield_slam', scale: 1.16, radius: 0.92, color: 0xff7a2f, tint: 0xff7a2f,
      floors: [2, 10], dungeonId: 'dotonbori'
    },
    canal_kappa: {
      id: 'canal_kappa', nameJa: '運河河童', reading: 'うんがかっぱ', nameKo: '운하 갓파',
      descKo: '도톤보리 운하 수로에서 물보라를 일으키며 돌진하는 갓파. 運河(うんが)=운하.',
      model: 'mob_tanuki', weak: 'thunder', hp: 124, atk: 18, speed: 3.1,
      xp: 35, yen: 1080, dropId: 'kappa_no_sara', dropChance: 0.72,
      behavior: 'splash_dash', scale: 1.06, radius: 0.78, color: 0x14b8a6, tint: 0x14b8a6,
      floors: [6, 14], dungeonId: 'dotonbori'
    },
    manzai_kage: {
      id: 'manzai_kage', nameJa: '漫才影', reading: 'まんざいかげ', nameKo: '만담 그림자',
      descKo: '재빠르게 순간이동하며 츳코미 탄막을 날리는 극장 그림자. 漫才(まんざい)=만담.',
      model: 'mob_fude', weak: 'wind', hp: 132, atk: 19, speed: 3.0,
      xp: 36, yen: 1120, dropId: 'washi', dropChance: 0.72,
      behavior: 'blink_shot', scale: 1.12, radius: 0.78, color: 0xec4899, tint: 0xec4899,
      floors: [6, 14], dungeonId: 'dotonbori'
    },
    teppan_spirit: {
      id: 'teppan_spirit', nameJa: '鉄板霊', reading: 'てっぱんれい', nameKo: '철판 불꽃령',
      descKo: '달궈진 철판 열기로 연쇄 번개를 일으키는 불꽃 정령. 鉄板(てっぱん)=철판.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 168, atk: 22, speed: 3.15,
      xp: 43, yen: 1400, dropId: 'kaminari_ishi', dropChance: 0.74,
      behavior: 'chain_lightning', scale: 1.18, radius: 0.84, color: 0xf97316, tint: 0xf97316,
      floors: [11, 14], dungeonId: 'dotonbori'
    },
    arcade_golem: {
      id: 'arcade_golem', nameJa: '商店街番人', reading: 'しょうてんがいばんにん', nameKo: '상점가 수호골렘',
      descKo: '지하 아케이드 최심부를 지키는 육중한 네온 석상. 商店街(しょうてんがい)=상점가.',
      model: 'mob_oni', weak: 'wind', hp: 204, atk: 24, speed: 2.55,
      xp: 47, yen: 1520, dropId: 'oni_horn', dropChance: 0.76,
      behavior: 'heavy_slam', scale: 1.3, radius: 1.02, color: 0x9333ea, tint: 0x9333ea,
      floors: [11, 14], dungeonId: 'dotonbori'
    },
    oodako_guardian: {
      id: 'oodako_guardian', nameJa: '大蛸大王', reading: 'おおだこだいおう', nameKo: '15층 수호자 대문어 대왕',
      descKo: '도톤보리 지하 상가 최심부를 지키는 거대 네온 문어 수호자. 大蛸(おおだこ)=거대 문어.',
      model: 'mob_oni', weak: 'thunder', hp: 3000, atk: 26, speed: 2.85,
      xp: 210, yen: 11800, dropId: 'kitsunebi_orb', dropChance: 1.0,
      behavior: 'boss_oodako', scale: 1.78, radius: 1.38, color: 0xff4d8d, tint: 0xff4d8d,
      isBoss: true, bossFloor: 15, dungeonId: 'dotonbori'
    }
  };

  const DOTONBORI_BIOMES = [
    {
      id: 'dotonbori_arcade', minFloor: 1, maxFloor: 5,
      nameJa: '道頓堀地下商店街', reading: 'どうとんぼりちかしょうてんがい', nameKo: '도톤보리 지하 상가',
      floorColor: 0x3b2c44, wallColor: 0x521d46, accentColor: 0xff4d8d, fogColor: 0x1c1224,
      oreColor: 0x6e3a5c, oreCrystal: 0xff7a2f,
      mobs: ['tako_ko', 'neon_chochin', 'kushikatsu_oni', 'bake_chochin', 'bake_neko'],
      jlptHint: 'N4'
    },
    {
      id: 'dotonbori_canal', minFloor: 6, maxFloor: 10,
      nameJa: 'ネオン運河トンネル', reading: 'ネオンうんがトンネル', nameKo: '네온 운하 터널',
      floorColor: 0x263e4a, wallColor: 0x164454, accentColor: 0x00d2c8, fogColor: 0x111f26,
      oreColor: 0x346978, oreCrystal: 0x5eead4,
      mobs: ['kushikatsu_oni', 'neon_chochin', 'canal_kappa', 'manzai_kage', 'raiju', 'bake_chochin'],
      jlptHint: 'N4~N3'
    },
    {
      id: 'dotonbori_vault', minFloor: 11, maxFloor: 15,
      nameJa: '大蛸のネオン深部', reading: 'おおだこのネオンしんぶ', nameKo: '대문어 네온 심층부',
      floorColor: 0x45273e, wallColor: 0x7a1242, accentColor: 0xffd700, fogColor: 0x190b19,
      oreColor: 0x7a2c54, oreCrystal: 0xffd700,
      mobs: ['canal_kappa', 'manzai_kage', 'teppan_spirit', 'arcade_golem', 'raiju', 'shikigami'],
      jlptHint: 'N3~N2'
    }
  ];

  // Phase 5: 12 distinct coral reef / bioluminescent sea cave / Ryugu sanctum themes for Okinawa Coral Cave
  const OKINAWA_FLOOR_THEMES = [
    { floor: 0x264852, wall: 0x175c6e, accent: 0x00d2d3, fog: 0x0e242b, wallH: 2.2, pattern: 0 },
    { floor: 0x2b4b57, wall: 0x1d6678, accent: 0xff6b81, fog: 0x102830, wallH: 2.4, pattern: 1 },
    { floor: 0x2f4d52, wall: 0x226b6e, accent: 0xfde047, fog: 0x12292d, wallH: 2.1, pattern: 2 },
    { floor: 0x364454, wall: 0x2b5876, accent: 0x5eead4, fog: 0x13202e, wallH: 2.5, pattern: 0 },
    { floor: 0x1e3f52, wall: 0x125270, accent: 0x38bdf8, fog: 0x0b1f2b, wallH: 2.3, pattern: 1 },
    { floor: 0x234457, wall: 0x165e7a, accent: 0xff8fab, fog: 0x0d212e, wallH: 2.2, pattern: 2 },
    { floor: 0x1a3b4f, wall: 0x0f4c69, accent: 0x2dd4bf, fog: 0x091c28, wallH: 2.4, pattern: 0 },
    { floor: 0x263b57, wall: 0x1b4775, accent: 0xf472b6, fog: 0x0f1b2d, wallH: 2.6, pattern: 1 },
    { floor: 0x2c2e4f, wall: 0x243b6e, accent: 0x00b8c8, fog: 0x101429, wallH: 2.2, pattern: 2 },
    { floor: 0x332b4c, wall: 0x452b6b, accent: 0xff6b81, fog: 0x141126, wallH: 2.4, pattern: 0 },
    { floor: 0x26354d, wall: 0x1c496e, accent: 0x99f6e4, fog: 0x0d1826, wallH: 2.3, pattern: 1 },
    { floor: 0x222647, wall: 0x5e1d44, accent: 0xffd700, fog: 0x0d1024, wallH: 2.7, pattern: 2 }
  ];

  // Phase 5: Okinawa Coral Cave monsters (7 regular + 12F Ryugu Coral Dragon boss; 0 new GLBs)
  const OKINAWA_MONSTERS = {
    sango_slime: {
      id: 'sango_slime', nameJa: '珊瑚精', reading: 'さんごせい', nameKo: '산호 정령',
      descKo: '얕은 산호 동굴을 통통 튀어 다니는 분홍빛 산호 정령. 珊瑚(さんご)=산호.',
      model: 'mob_slime', weak: 'thunder', hp: 80, atk: 13, speed: 3.1,
      xp: 22, yen: 640, dropId: 'kappa_no_sara', dropChance: 0.65,
      behavior: 'pounce', scale: 0.96, radius: 0.72, color: 0xff6b81, tint: 0xff6b81,
      floors: [1, 5], dungeonId: 'okinawa'
    },
    kurage_hi: {
      id: 'kurage_hi', nameJa: '海月灯', reading: 'くらげび', nameKo: '야광 해파리',
      descKo: '동굴 천장 아래를 떠다니며 푸른 빛탄을 쏘는 야광 해파리. 海月(くらげ)=해파리.',
      model: 'mob_kitsunebi', weak: 'wind', hp: 90, atk: 15, speed: 2.6,
      xp: 25, yen: 720, dropId: 'hi_no_tane', dropChance: 0.68,
      behavior: 'ranged', scale: 1.04, radius: 0.72, color: 0x00d2d3, tint: 0x00d2d3,
      floors: [1, 8], dungeonId: 'okinawa'
    },
    yadokari_golem: {
      id: 'yadokari_golem', nameJa: '宿借岩', reading: 'やどかりいわ', nameKo: '소라게 바위',
      descKo: '단단한 석회암 껍질로 방패 찍기를 날리는 해저 소라게. 岩(いわ)=바위.',
      model: 'mob_golem', weak: 'fire', hp: 138, atk: 16, speed: 1.85,
      xp: 31, yen: 900, dropId: 'kotodama_stone', dropChance: 0.72,
      behavior: 'shield_slam', scale: 1.16, radius: 0.92, color: 0xf59e0b, tint: 0xf59e0b,
      floors: [2, 8], dungeonId: 'okinawa'
    },
    habu_kage: {
      id: 'habu_kage', nameJa: '波布影', reading: 'はぶかげ', nameKo: '하부 그림자뱀',
      descKo: '바위 그늘에서 순식간에 이동하며 독탄을 날리는 그림자 뱀. 影(かげ)=그림자.',
      model: 'mob_fude', weak: 'ice', hp: 126, atk: 18, speed: 3.15,
      xp: 35, yen: 1060, dropId: 'washi', dropChance: 0.72,
      behavior: 'blink_shot', scale: 1.1, radius: 0.76, color: 0x10b981, tint: 0x10b981,
      floors: [5, 11], dungeonId: 'okinawa'
    },
    shisa_spirit: {
      id: 'shisa_spirit', nameJa: '獅子霊', reading: 'ししれい', nameKo: '동굴 시사령',
      descKo: '해저 수로를 지키는 야생 시사 영혼. 물보라를 일으키며 돌진한다. 獅子(しし)=사자·시사.',
      model: 'mob_tanuki', weak: 'thunder', hp: 134, atk: 19, speed: 3.0,
      xp: 37, yen: 1140, dropId: 'kappa_no_sara', dropChance: 0.72,
      behavior: 'splash_dash', scale: 1.08, radius: 0.8, color: 0xf43f5e, tint: 0xf43f5e,
      floors: [5, 11], dungeonId: 'okinawa'
    },
    umi_oni: {
      id: 'umi_oni', nameJa: '海鬼', reading: 'うみおに', nameKo: '심해 파도귀',
      descKo: '심해 산호궁의 입구를 막아서는 거대한 바다 도깨비. 海(うみ)=바다.',
      model: 'mob_oni', weak: 'wind', hp: 192, atk: 23, speed: 2.55,
      xp: 45, yen: 1460, dropId: 'oni_horn', dropChance: 0.76,
      behavior: 'heavy_slam', scale: 1.28, radius: 1.0, color: 0x0284c7, tint: 0x0284c7,
      floors: [9, 11], dungeonId: 'okinawa'
    },
    kijimuna_spark: {
      id: 'kijimuna_spark', nameJa: '樹精火', reading: 'きじむなび', nameKo: '키지무나 도깨비불',
      descKo: '오키나와 전설의 정령 불빛으로 연쇄 번개를 일으키는 정령. 火(ひ)=불.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 164, atk: 21, speed: 3.15,
      xp: 42, yen: 1360, dropId: 'kaminari_ishi', dropChance: 0.74,
      behavior: 'chain_lightning', scale: 1.16, radius: 0.82, color: 0xff7a2f, tint: 0xff7a2f,
      floors: [9, 11], dungeonId: 'okinawa'
    },
    ryugu_coral_dragon: {
      id: 'ryugu_coral_dragon', nameJa: '琉球珊瑚龍', reading: 'りゅうきゅうさんごりゅう', nameKo: '12층 수호신 류구 산호룡',
      descKo: '산호 동굴 최심부 12층을 수호하는 빛나는 바다의 용신. 珊瑚龍(さんごりゅう)=산호룡.',
      model: 'mob_oni', weak: 'thunder', hp: 2800, atk: 25, speed: 2.85,
      xp: 220, yen: 12000, dropId: 'kitsunebi_orb', dropChance: 1.0,
      behavior: 'boss_coral_dragon', scale: 1.78, radius: 1.38, color: 0x00b8c8, tint: 0x00b8c8,
      isBoss: true, bossFloor: 12, dungeonId: 'okinawa'
    }
  };

  const OKINAWA_BIOMES = [
    {
      id: 'okinawa_reef', minFloor: 1, maxFloor: 4,
      nameJa: '浅瀬の珊瑚洞', reading: 'あさせのさんごどう', nameKo: '얕은 산호초 동굴',
      floorColor: 0x264852, wallColor: 0x175c6e, accentColor: 0x00d2d3, fogColor: 0x0e242b,
      oreColor: 0x357a8a, oreCrystal: 0xff6b81,
      mobs: ['sango_slime', 'kurage_hi', 'yadokari_golem', 'slime', 'bat'],
      jlptHint: 'N4'
    },
    {
      id: 'okinawa_tide', minFloor: 5, maxFloor: 8,
      nameJa: '夜光潮の海窟', reading: 'やこうしおのかいくつ', nameKo: '야광 조수 해저굴',
      floorColor: 0x1e3f52, wallColor: 0x125270, accentColor: 0x38bdf8, fogColor: 0x0b1f2b,
      oreColor: 0x266380, oreCrystal: 0x5eead4,
      mobs: ['kurage_hi', 'yadokari_golem', 'habu_kage', 'shisa_spirit', 'raiju'],
      jlptHint: 'N4~N3'
    },
    {
      id: 'okinawa_ryugu', minFloor: 9, maxFloor: 12,
      nameJa: '琉球珊瑚の深宮', reading: 'りゅうきゅうさんごのしんぐう', nameKo: '류구 심해 산호궁',
      floorColor: 0x2c2e4f, wallColor: 0x452b6b, accentColor: 0xffd700, fogColor: 0x101429,
      oreColor: 0x5b3478, oreCrystal: 0xffd700,
      mobs: ['habu_kage', 'shisa_spirit', 'umi_oni', 'kijimuna_spark', 'shikigami'],
      jlptHint: 'N3~N2'
    }
  ];

  // Phase 6: 15 distinct frost / glacier / aurora ice-cave themes for Sapporo Ice Underground Corridor
  const SAPPORO_FLOOR_THEMES = [
    { floor: 0x344c5e, wall: 0x1d3b54, accent: 0x7cc4e8, fog: 0x111f2e, wallH: 2.2, pattern: 0 },
    { floor: 0x3b5366, wall: 0x224461, accent: 0xbae6fd, fog: 0x132433, wallH: 2.4, pattern: 1 },
    { floor: 0x2e4a59, wall: 0x1a3d52, accent: 0x38bdf8, fog: 0x0f202c, wallH: 2.1, pattern: 2 },
    { floor: 0x3f5463, wall: 0x2a4b66, accent: 0xf6a84c, fog: 0x162430, wallH: 2.3, pattern: 1 },
    { floor: 0x2c475c, wall: 0x163957, accent: 0x93c5fd, fog: 0x0e1d2e, wallH: 2.5, pattern: 0 },
    { floor: 0x264359, wall: 0x14385c, accent: 0x67e8f9, fog: 0x0b1b2b, wallH: 2.2, pattern: 2 },
    { floor: 0x2c4966, wall: 0x1b3c63, accent: 0x7dd3fc, fog: 0x0e1e33, wallH: 2.4, pattern: 0 },
    { floor: 0x284552, wall: 0x153b4a, accent: 0x5eead4, fog: 0x0d1f29, wallH: 2.0, pattern: 1 },
    { floor: 0x314563, wall: 0x1f365e, accent: 0xc4b5fd, fog: 0x111b30, wallH: 2.3, pattern: 2 },
    { floor: 0x213d57, wall: 0x103254, accent: 0x38bdf8, fog: 0x091829, wallH: 2.5, pattern: 1 },
    { floor: 0x2d3a5e, wall: 0x1e2c5c, accent: 0x818cf8, fog: 0x0e142e, wallH: 2.2, pattern: 0 },
    { floor: 0x253e59, wall: 0x153459, accent: 0x34d399, fog: 0x0b1a2b, wallH: 2.4, pattern: 2 },
    { floor: 0x33355c, wall: 0x262659, accent: 0xa78bfa, fog: 0x12132b, wallH: 2.1, pattern: 1 },
    { floor: 0x293f61, wall: 0x19315e, accent: 0x67e8f9, fog: 0x0d182e, wallH: 2.3, pattern: 0 },
    { floor: 0x1f2b4d, wall: 0x162454, accent: 0xfef08a, fog: 0x091024, wallH: 2.6, pattern: 2 }
  ];

  // Phase 6: Sapporo Ice Cave monsters (7 regular + 15F Snow Goddess Queen boss; 0 new GLBs)
  const SAPPORO_MONSTERS = {
    yuki_daruma: {
      id: 'yuki_daruma', nameJa: '雪達磨', reading: 'ゆきだるま', nameKo: '눈사람 요괴',
      descKo: '빙설 지하 회랑을 데굴데굴 굴러 덮치는 장난꾸러기 눈사람. 雪達磨(ゆきだるま)=눈사람.',
      model: 'mob_slime', weak: 'fire', hp: 82, atk: 13, speed: 3.1,
      xp: 22, yen: 650, dropId: 'kappa_no_sara', dropChance: 0.65,
      extraDropId: 'koori_kakera', extraDropChance: 0.55,
      behavior: 'pounce', scale: 0.96, radius: 0.72, color: 0xe0f2fe, tint: 0xe0f2fe,
      floors: [1, 6], dungeonId: 'sapporo'
    },
    tsurara_bat: {
      id: 'tsurara_bat', nameJa: '氷柱蝙蝠', reading: 'つららこうもり', nameKo: '고드름 박쥐',
      descKo: '얼음 동굴 천장에서 차가운 고드름탄을 쏘는 박쥐. 氷柱(つらら)=고드름.',
      model: 'mob_bat', weak: 'fire', hp: 92, atk: 15, speed: 3.2,
      xp: 25, yen: 730, dropId: 'hi_no_tane', dropChance: 0.68,
      behavior: 'ranged', scale: 1.02, radius: 0.72, color: 0x7cc4e8, tint: 0x7cc4e8,
      floors: [1, 10], dungeonId: 'sapporo'
    },
    hyoga_golem: {
      id: 'hyoga_golem', nameJa: '氷河岩', reading: 'ひょうがいわ', nameKo: '빙하 거인',
      descKo: '만년설과 빙하로 뭉쳐진 단단한 얼음 골렘. 氷河(ひょうが)=빙하.',
      model: 'mob_golem', weak: 'fire', hp: 142, atk: 17, speed: 1.85,
      xp: 32, yen: 920, dropId: 'kotodama_stone', dropChance: 0.72,
      extraDropId: 'koori_kakera', extraDropChance: 0.65,
      behavior: 'shield_slam', scale: 1.18, radius: 0.94, color: 0x38bdf8, tint: 0x38bdf8,
      floors: [2, 10], dungeonId: 'sapporo'
    },
    fubuki_kitsune: {
      id: 'fubuki_kitsune', nameJa: '吹雪狐', reading: 'ふぶきぎつね', nameKo: '눈보라 여우',
      descKo: '하얀 눈보라를 휘몰아치며 돌진하는 북녘의 은여우. 吹雪(ふぶき)=눈보라.',
      model: 'mob_tanuki', weak: 'fire', hp: 132, atk: 19, speed: 3.15,
      xp: 36, yen: 1120, dropId: 'kitsunebi_orb', dropChance: 0.72,
      behavior: 'splash_dash', scale: 1.06, radius: 0.78, color: 0xbae6fd, tint: 0xbae6fd,
      floors: [6, 14], dungeonId: 'sapporo'
    },
    shimo_kage: {
      id: 'shimo_kage', nameJa: '霜影', reading: 'しもかげ', nameKo: '서리 그림자',
      descKo: '서리 안개 사이로 순간이동하며 냉기탄을 쏘는 정령. 霜(しも)=서리.',
      model: 'mob_fude', weak: 'thunder', hp: 136, atk: 20, speed: 3.05,
      xp: 38, yen: 1160, dropId: 'washi', dropChance: 0.72,
      behavior: 'blink_shot', scale: 1.12, radius: 0.78, color: 0x818cf8, tint: 0x818cf8,
      floors: [6, 14], dungeonId: 'sapporo'
    },
    aurora_spirit: {
      id: 'aurora_spirit', nameJa: '極光霊', reading: 'きょっこうれい', nameKo: '오로라 정령',
      descKo: '극야의 오로라 빛으로 연쇄 번개를 일으키는 신비한 정령. 極光(きょっこう)=오로라.',
      model: 'mob_kitsunebi', weak: 'wind', hp: 172, atk: 22, speed: 3.15,
      xp: 44, yen: 1420, dropId: 'kaminari_ishi', dropChance: 0.74,
      behavior: 'chain_lightning', scale: 1.18, radius: 0.84, color: 0x34d399, tint: 0x34d399,
      floors: [11, 14], dungeonId: 'sapporo'
    },
    kita_oni: {
      id: 'kita_oni', nameJa: '北氷鬼', reading: 'ほくひょうおに', nameKo: '북방 빙귀',
      descKo: '빙설 지하 회랑 최심부를 지키는 육중한 얼음 도깨비. 北氷(ほくひょう)=북녘 얼음.',
      model: 'mob_oni', weak: 'fire', hp: 208, atk: 24, speed: 2.55,
      xp: 48, yen: 1560, dropId: 'oni_horn', dropChance: 0.76,
      behavior: 'heavy_slam', scale: 1.3, radius: 1.02, color: 0x0284c7, tint: 0x0284c7,
      floors: [11, 14], dungeonId: 'sapporo'
    },
    yuki_kami_queen: {
      id: 'yuki_kami_queen', nameJa: '雪神女帝', reading: 'ゆきがみじょてい', nameKo: '15층 수호신 설신 여제',
      descKo: '삿포로 빙설 지하 회랑 최심부 15층을 다스리는 오로라와 눈보라의 여제. 雪神(ゆきがみ)=눈의 신.',
      model: 'mob_kitsunebi', weak: 'fire', hp: 3100, atk: 26, speed: 2.9,
      xp: 230, yen: 12500, dropId: 'kitsunebi_orb', dropChance: 1.0,
      behavior: 'boss_ice_queen', scale: 1.8, radius: 1.38, color: 0x7cc4e8, tint: 0x7cc4e8,
      isBoss: true, bossFloor: 15, dungeonId: 'sapporo'
    }
  };

  const SAPPORO_BIOMES = [
    {
      id: 'sapporo_frost', minFloor: 1, maxFloor: 5,
      nameJa: '樹氷の雪洞', reading: 'じゅひょうのせつどう', nameKo: '상고대 눈동굴',
      floorColor: 0x344c5e, wallColor: 0x1d3b54, accentColor: 0x7cc4e8, fogColor: 0x111f2e,
      oreColor: 0x487696, oreCrystal: 0xbae6fd,
      mobs: ['yuki_daruma', 'tsurara_bat', 'hyoga_golem', 'yuki_onna', 'slime'],
      jlptHint: 'N4'
    },
    {
      id: 'sapporo_glacier', minFloor: 6, maxFloor: 10,
      nameJa: '青氷の氷河回廊', reading: 'あおごおりのひょうがかいろう', nameKo: '푸른 빙하 회랑',
      floorColor: 0x264359, wallColor: 0x14385c, accentColor: 0x38bdf8, fogColor: 0x0b1b2b,
      oreColor: 0x2e648c, oreCrystal: 0x67e8f9,
      mobs: ['tsurara_bat', 'hyoga_golem', 'fubuki_kitsune', 'shimo_kage', 'yuki_onna'],
      jlptHint: 'N4~N3'
    },
    {
      id: 'sapporo_aurora', minFloor: 11, maxFloor: 15,
      nameJa: '極光氷宮・最深部', reading: 'きょっこうひょうぐう・さいしんぶ', nameKo: '오로라 얼음궁 최심부',
      floorColor: 0x2d3a5e, wallColor: 0x162454, accentColor: 0x818cf8, fogColor: 0x091024,
      oreColor: 0x424a8c, oreCrystal: 0x34d399,
      mobs: ['fubuki_kitsune', 'shimo_kage', 'aurora_spirit', 'kita_oni', 'shikigami'],
      jlptHint: 'N3~N2'
    }
  ];


  // Cycle 347: Asakusa Sumida Underground Channel 10F — the only village
  // without a dungeon. River-water teal + vermilion lantern palette,
  // kappa/lantern/koi monsters, Kappa King boss on 10F. 0 new GLBs.
  const SUMIDA_FLOOR_THEMES = [
    { floor: 0x2e4a4a, wall: 0x1f3a42, accent: 0x38bdf8, fog: 0x12262c, wallH: 2.2, pattern: 0 },
    { floor: 0x33484a, wall: 0x27424a, accent: 0xf59e0b, fog: 0x16282c, wallH: 2.4, pattern: 1 },
    { floor: 0x2c4442, wall: 0x1e3d3a, accent: 0x5eead4, fog: 0x122622, wallH: 2.1, pattern: 2 },
    { floor: 0x3a3f4a, wall: 0x5c2a24, accent: 0xffb36b, fog: 0x201a24, wallH: 2.3, pattern: 1 },
    { floor: 0x2f4652, wall: 0x6b2d22, accent: 0xfde047, fog: 0x18262e, wallH: 2.5, pattern: 0 },
    { floor: 0x36444a, wall: 0x7a2e20, accent: 0xff8c42, fog: 0x1c2228, wallH: 2.2, pattern: 2 },
    { floor: 0x2a3f4e, wall: 0x63302a, accent: 0x67e8f9, fog: 0x14222c, wallH: 2.4, pattern: 0 },
    { floor: 0x40384a, wall: 0x8c2f22, accent: 0xfda4af, fog: 0x221a2a, wallH: 2.0, pattern: 1 },
    { floor: 0x2e3a52, wall: 0x7a241d, accent: 0xffd166, fog: 0x161e30, wallH: 2.3, pattern: 2 },
    { floor: 0x26333f, wall: 0x8f1d18, accent: 0xffd700, fog: 0x101a22, wallH: 2.6, pattern: 0 }
  ];

  const SUMIDA_MONSTERS = {
    kappa_ko: {
      id: 'kappa_ko', nameJa: '河童の子', reading: 'かっぱのこ', nameKo: '새끼 갓파',
      descKo: '스미다강 수로를 헤엄쳐 다니는 작은 갓파. 河童(かっぱ)=갓파.',
      model: 'mob_tanuki', weak: 'thunder', hp: 62, atk: 10, speed: 3.2,
      xp: 16, yen: 460, dropId: 'kotodama_stone', dropChance: 0.62,
      behavior: 'splash_dash', scale: 0.9, radius: 0.66, color: 0x2f9e6e, tint: 0x2f9e6e,
      floors: [1, 5], dungeonId: 'sumida'
    },
    nagashi_chochin: {
      id: 'nagashi_chochin', nameJa: '流し提灯', reading: 'ながしちょうちん', nameKo: '떠내려온 제등',
      descKo: '강물에 떠내려온 제등이 요괴가 되어 불꽃을 쏜다. 提灯(ちょうちん)=제등.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 70, atk: 12, speed: 2.4,
      xp: 18, yen: 540, dropId: 'hi_no_tane', dropChance: 0.64,
      behavior: 'ranged', scale: 0.98, radius: 0.7, color: 0xd94826, tint: 0xd94826,
      floors: [1, 7], dungeonId: 'sumida'
    },
    koi_hime: {
      id: 'koi_hime', nameJa: '鯉姫', reading: 'こいひめ', nameKo: '잉어 공주',
      descKo: '수로의 비단잉어가 사람 모습으로 변한 요괴. 鯉(こい)=잉어.',
      model: 'mob_slime', weak: 'thunder', hp: 82, atk: 13, speed: 3.0,
      xp: 20, yen: 620, dropId: 'suzu', dropChance: 0.66,
      behavior: 'pounce', scale: 1.0, radius: 0.72, color: 0xf472b6, tint: 0xf472b6,
      floors: [2, 7], dungeonId: 'sumida'
    },
    funa_yurei: {
      id: 'funa_yurei', nameJa: '船幽霊', reading: 'ふなゆうれい', nameKo: '배 유령',
      descKo: '옛 나룻배의 유령. 순간이동하며 물보라 탄을 흩뿌린다. 船(ふね)=배.',
      model: 'mob_fude', weak: 'fire', hp: 104, atk: 15, speed: 2.8,
      xp: 26, yen: 840, dropId: 'washi', dropChance: 0.7,
      behavior: 'blink_shot', scale: 1.1, radius: 0.78, color: 0x7cc4e8, tint: 0x7cc4e8,
      floors: [4, 9], dungeonId: 'sumida'
    },
    kame_ishizo: {
      id: 'kame_ishizo', nameJa: '亀石像', reading: 'かめせきぞう', nameKo: '거북 석상',
      descKo: '강변을 지키던 거북 석상. 단단한 방패 찍기로 수로를 막는다. 亀(かめ)=거북.',
      model: 'mob_golem', weak: 'thunder', hp: 138, atk: 15, speed: 1.7,
      xp: 28, yen: 920, dropId: 'kotodama_stone', dropChance: 0.72,
      behavior: 'shield_slam', scale: 1.14, radius: 0.92, color: 0x4f7a6a, tint: 0x4f7a6a,
      floors: [4, 9], dungeonId: 'sumida'
    },
    sakura_kage: {
      id: 'sakura_kage', nameJa: '桜影', reading: 'さくらかげ', nameKo: '벚꽃 그림자',
      descKo: '강변 벚꽃 그림자가 모여 만든 요괴. 연쇄 번개를 부른다. 桜(さくら)=벚꽃.',
      model: 'mob_bat', weak: 'fire', hp: 118, atk: 17, speed: 3.3,
      xp: 32, yen: 1040, dropId: 'momiji', dropChance: 0.72,
      behavior: 'chain_lightning', scale: 1.05, radius: 0.74, color: 0xf9a8d4, tint: 0xf9a8d4,
      floors: [6, 9], dungeonId: 'sumida'
    },
    sumida_oni: {
      id: 'sumida_oni', nameJa: '隅田鬼', reading: 'すみだおに', nameKo: '스미다 오니',
      descKo: '다리 밑 수로를 지키는 붉은 오니. 무거운 일격에 주의. 鬼(おに)=오니.',
      model: 'mob_oni', weak: 'ice', hp: 168, atk: 19, speed: 2.4,
      xp: 38, yen: 1240, dropId: 'kitsunebi_orb', dropChance: 0.74,
      behavior: 'heavy_slam', scale: 1.24, radius: 0.98, color: 0xb91c1c, tint: 0xb91c1c,
      floors: [7, 9], dungeonId: 'sumida'
    },
    kappa_ou: {
      id: 'kappa_ou', nameJa: '河童王', reading: 'かっぱおう', nameKo: '10층 수호신 갓파왕',
      descKo: '스미다강 지하 수로 최심부를 지키는 갓파의 왕. 王(おう)=왕.',
      model: 'mob_tanuki', weak: 'thunder', hp: 1950, atk: 22, speed: 2.9,
      xp: 170, yen: 8500, dropId: 'kitsunebi_orb', dropChance: 1.0,
      behavior: 'boss_kappa', scale: 1.74, radius: 1.36, color: 0x1f9e6e, tint: 0x1f9e6e,
      isBoss: true, bossFloor: 10, dungeonId: 'sumida'
    }
  };

  const SUMIDA_BIOMES = [
    {
      id: 'sumida_channel', minFloor: 1, maxFloor: 3,
      nameJa: '隅田川の地下水路', reading: 'すみだがわのちかすいろ', nameKo: '스미다강 지하 수로',
      floorColor: 0x2e4a4a, wallColor: 0x1f3a42, accentColor: 0x38bdf8, fogColor: 0x12262c,
      oreColor: 0x3d6b6b, oreCrystal: 0x7dd3fc,
      mobs: ['kappa_ko', 'nagashi_chochin', 'koi_hime', 'slime', 'bat'],
      jlptHint: 'N5~N4'
    },
    {
      id: 'sumida_lantern', minFloor: 4, maxFloor: 7,
      nameJa: '流し灯籠の回廊', reading: 'ながしとうろうのかいろう', nameKo: '떠내려온 등롱 회랑',
      floorColor: 0x36444a, wallColor: 0x7a2e20, accentColor: 0xffb36b, fogColor: 0x1c2228,
      oreColor: 0x6b4a3d, oreCrystal: 0xffb36b,
      mobs: ['nagashi_chochin', 'koi_hime', 'funa_yurei', 'kame_ishizo', 'bake_chochin'],
      jlptHint: 'N4'
    },
    {
      id: 'sumida_shrine', minFloor: 8, maxFloor: 10,
      nameJa: '雷門地下神域', reading: 'かみなりもんちかしんいき', nameKo: '가미나리몬 지하 신역',
      floorColor: 0x2e3a52, wallColor: 0x8f1d18, accentColor: 0xffd700, fogColor: 0x101a22,
      oreColor: 0x7a3b32, oreCrystal: 0xffd700,
      mobs: ['funa_yurei', 'kame_ishizo', 'sakura_kage', 'sumida_oni', 'shikigami'],
      jlptHint: 'N4~N3'
    }
  ];


  // Cycle 379: Harajuku Meiji Forest Underground Hall 10F — Harajuku was
  // the only village/adjacent district without its own dungeon after the
  // expansion + shop-parity cycles. Deep-green shrine forest palette with
  // pastel Harajuku accents, kodama/tengu/firefly monsters, Great Tengu
  // King boss on 10F (bosses stay dungeon-only). 0 new GLBs.
  const MEIJI_FLOOR_THEMES = [
    { floor: 0x2e4a3a, wall: 0x1f3a2e, accent: 0x8ee3c8, fog: 0x12261c, wallH: 2.2, pattern: 0 },
    { floor: 0x33483c, wall: 0x274434, accent: 0xf9a8d4, fog: 0x16281e, wallH: 2.4, pattern: 1 },
    { floor: 0x2c4438, wall: 0x1e3d30, accent: 0xfde68a, fog: 0x12241a, wallH: 2.1, pattern: 2 },
    { floor: 0x3a4440, wall: 0x4a3a52, accent: 0xfbcfe8, fog: 0x1c1e26, wallH: 2.3, pattern: 1 },
    { floor: 0x2f4a42, wall: 0x5c2a4a, accent: 0x67e8f9, fog: 0x18262a, wallH: 2.5, pattern: 0 },
    { floor: 0x36483e, wall: 0x6b2d52, accent: 0xff9ecb, fog: 0x1c2226, wallH: 2.2, pattern: 2 },
    { floor: 0x2a4038, wall: 0x63304e, accent: 0xa7f3d0, fog: 0x14221e, wallH: 2.4, pattern: 0 },
    { floor: 0x40384a, wall: 0x7a2e4a, accent: 0xfda4af, fog: 0x221a2a, wallH: 2.0, pattern: 1 },
    { floor: 0x2e3a42, wall: 0x5c2a3d, accent: 0xffd166, fog: 0x161e26, wallH: 2.3, pattern: 2 },
    { floor: 0x26332e, wall: 0x3d2a52, accent: 0xffd700, fog: 0x101a16, wallH: 2.6, pattern: 0 }
  ];

  const MEIJI_MONSTERS = {
    mori_kodama: {
      id: 'mori_kodama', nameJa: '森木霊', reading: 'もりこだま', nameKo: '숲 고다마',
      descKo: '메이지신궁 숲의 나무 정령. 木霊(こだま)=나무 정령.',
      model: 'mob_slime', weak: 'fire', hp: 64, atk: 10, speed: 3.1,
      xp: 16, yen: 470, dropId: 'kotodama_stone', dropChance: 0.62,
      behavior: 'pounce', scale: 0.92, radius: 0.66, color: 0x7de8a8, tint: 0x7de8a8,
      floors: [1, 5], dungeonId: 'meiji'
    },
    ribbon_chochin: {
      id: 'ribbon_chochin', nameJa: 'リボン提灯', reading: 'りぼんちょうちん', nameKo: '리본 제등',
      descKo: '하라주쿠 리본을 단 제등 요괴. 提灯(ちょうちん)=제등.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 72, atk: 12, speed: 2.5,
      xp: 18, yen: 550, dropId: 'hi_no_tane', dropChance: 0.64,
      behavior: 'ranged', scale: 0.98, radius: 0.7, color: 0xf472b6, tint: 0xf472b6,
      floors: [1, 7], dungeonId: 'meiji'
    },
    karasu_tengu_ko: {
      id: 'karasu_tengu_ko', nameJa: '烏天狗の子', reading: 'からすてんぐのこ', nameKo: '까마귀 텐구 새끼',
      descKo: '숲 위를 맴돌다 급강하하는 어린 까마귀 텐구. 烏(からす)=까마귀.',
      model: 'mob_bat', weak: 'thunder', hp: 84, atk: 13, speed: 3.4,
      xp: 20, yen: 630, dropId: 'suzu', dropChance: 0.66,
      behavior: 'dive_bomb', scale: 1.0, radius: 0.72, color: 0x334155, tint: 0x334155,
      floors: [2, 7], dungeonId: 'meiji'
    },
    mori_shika: {
      id: 'mori_shika', nameJa: '森鹿', reading: 'もりしか', nameKo: '숲 사슴',
      descKo: '신궁 숲을 지키는 사슴 정령. 鹿(しか)=사슴.',
      model: 'mob_tanuki', weak: 'fire', hp: 106, atk: 15, speed: 3.2,
      xp: 26, yen: 850, dropId: 'momiji', dropChance: 0.7,
      behavior: 'splash_dash', scale: 1.1, radius: 0.78, color: 0xa7c98a, tint: 0xa7c98a,
      floors: [4, 9], dungeonId: 'meiji'
    },
    hotaru_hime: {
      id: 'hotaru_hime', nameJa: '蛍姫', reading: 'ほたるひめ', nameKo: '반딧불 공주',
      descKo: '숲 연못의 반딧불이 모여 만든 공주 요괴. 蛍(ほたる)=반딧불이.',
      model: 'mob_fude', weak: 'ice', hp: 112, atk: 16, speed: 2.9,
      xp: 28, yen: 930, dropId: 'kitsunebi_orb', dropChance: 0.72,
      behavior: 'blink_shot', scale: 1.08, radius: 0.76, color: 0xfde68a, tint: 0xfde68a,
      floors: [4, 9], dungeonId: 'meiji'
    },
    koke_golem: {
      id: 'koke_golem', nameJa: '苔巨人', reading: 'こけきょじん', nameKo: '이끼 거인',
      descKo: '오래된 석등에 이끼가 쌓여 움직이기 시작한 거인. 苔(こけ)=이끼.',
      model: 'mob_golem', weak: 'fire', hp: 150, atk: 16, speed: 1.7,
      xp: 32, yen: 1050, dropId: 'kotodama_stone', dropChance: 0.72,
      behavior: 'shield_slam', scale: 1.16, radius: 0.94, color: 0x4f7a5a, tint: 0x4f7a5a,
      floors: [6, 9], dungeonId: 'meiji'
    },
    mori_oni: {
      id: 'mori_oni', nameJa: '森鬼', reading: 'もりおに', nameKo: '숲 오니',
      descKo: '지하전 깊은 곳을 지키는 녹색 오니. 鬼(おに)=오니.',
      model: 'mob_oni', weak: 'thunder', hp: 172, atk: 19, speed: 2.4,
      xp: 38, yen: 1250, dropId: 'kitsunebi_orb', dropChance: 0.74,
      behavior: 'heavy_slam', scale: 1.24, radius: 0.98, color: 0x2f7a4a, tint: 0x2f7a4a,
      floors: [7, 9], dungeonId: 'meiji'
    },
    daitengu_ou: {
      id: 'daitengu_ou', nameJa: '大天狗王', reading: 'だいてんぐおう', nameKo: '10층 수호신 대텐구왕',
      descKo: '메이지 숲 지하전 최심부를 지키는 대텐구의 왕. 王(おう)=왕.',
      model: 'mob_bat', weak: 'thunder', hp: 1980, atk: 22, speed: 3.0,
      xp: 175, yen: 8600, dropId: 'kitsunebi_orb', dropChance: 1.0,
      behavior: 'boss_daitengu', scale: 1.76, radius: 1.38, color: 0xb91c1c, tint: 0xb91c1c,
      isBoss: true, bossFloor: 10, dungeonId: 'meiji'
    }
  };

  const MEIJI_BIOMES = [
    {
      id: 'meiji_forest', minFloor: 1, maxFloor: 3,
      nameJa: '明治の森参道', reading: 'めいじのもりさんどう', nameKo: '메이지 숲 참배길',
      floorColor: 0x2e4a3a, wallColor: 0x1f3a2e, accentColor: 0x8ee3c8, fogColor: 0x12261c,
      oreColor: 0x3d6b52, oreCrystal: 0xa7f3c9,
      mobs: ['mori_kodama', 'ribbon_chochin', 'karasu_tengu_ko', 'slime', 'bat'],
      jlptHint: 'N5~N4'
    },
    {
      id: 'meiji_fashion', minFloor: 4, maxFloor: 7,
      nameJa: '竹下地下回廊', reading: 'たけしたちかかいろう', nameKo: '다케시타 지하 회랑',
      floorColor: 0x36483e, wallColor: 0x6b2d52, accentColor: 0xff9ecb, fogColor: 0x1c2226,
      oreColor: 0x6b4a5e, oreCrystal: 0xf9a8d4,
      mobs: ['ribbon_chochin', 'karasu_tengu_ko', 'mori_shika', 'hotaru_hime', 'bake_chochin'],
      jlptHint: 'N4'
    },
    {
      id: 'meiji_sanctum', minFloor: 8, maxFloor: 10,
      nameJa: '明治地下神殿', reading: 'めいじちかしんでん', nameKo: '메이지 지하 신전',
      floorColor: 0x2e3a42, wallColor: 0x3d2a52, accentColor: 0xffd700, fogColor: 0x101a16,
      oreColor: 0x4a5a52, oreCrystal: 0xffd700,
      mobs: ['mori_shika', 'hotaru_hime', 'koke_golem', 'mori_oni', 'shikigami'],
      jlptHint: 'N4~N3'
    }
  ];

  const DUNGEONS = {
    shibuya: {
      id: 'shibuya',
      name: { ja: '渋谷地下迷宮', reading: 'しぶやちかめいきゅう', ko: '시부야 지하 미궁', shortKo: '지하 미궁' },
      townId: 'shibuya',
      mpZone: null, // legacy 'dungeon:<floor>' preserved for Shibuya presence
      floorCount: 20,
      elevatorFloors: [1, 5, 10, 15, 20],
      bossFloors: { 10: 'tengu', 20: 'overlord' },
      boss: { finalFloor: 20, finalBossId: 'overlord', midBossFloor: 10, midBossId: 'tengu' },
      seedOffset: 0,
      lanternColor: 0xffd9a0,
      themes: SHIBUYA_FLOOR_THEMES,
      biomes: null, // resolves via RpgData.getBiomeForFloor
      mobPool: ['slime', 'bat', 'tanuki', 'mushroom', 'fude', 'golem', 'kitsunebi', 'oni',
        'karasu', 'kodama', 'yuki_onna', 'raiju', 'bake_chochin', 'nopperabo', 'rokurokubi',
        'jorogumo', 'bake_neko', 'karakasa', 'shikigami'],
      monsters: {},
      rewards: {
        chestBaseYen: 1800, specialChestBaseYen: 4500, chestFloorYen: 250,
        chestItem: 'kotodama_stone', specialBonusItem: 'kaifuku_yaku',
        clearToast: '축하합니다! 시부야 지하 미궁 20층을 모두 제패했습니다!'
      },
      entrance: {
        zone: 'outskirts', from: 'dungeon',
        entrancePos: { x: 0, z: -50 },
        exitSpawn: { x: 0, z: -45, yaw: 0 },
        exitTitle: '지상 던전 입구로 귀환',
        returnToast: '지상 던전 입구 앞(요요기 공원 숲길)으로 돌아왔습니다.'
      }
    },
    fushimi: {
      id: 'fushimi',
      name: { ja: '伏見地下回廊', reading: 'ふしみちかかいろう', ko: '후시미 지하 회랑', shortKo: '후시미 회랑' },
      townId: 'kyoto',
      mpZone: 'dungeon:fushimi',
      floorCount: 15,
      elevatorFloors: [1, 5, 10, 15],
      bossFloors: { 15: 'inari_kitsune' },
      boss: { finalFloor: 15, finalBossId: 'inari_kitsune' },
      seedOffset: 7919,
      lanternColor: 0xffc77d,
      themes: FUSHIMI_FLOOR_THEMES,
      biomes: FUSHIMI_BIOMES,
      mobPool: ['kitsune_ko', 'chochin_bi', 'koke_komainu', 'maiko_kage', 'take_tengu',
        'byakko_spirit', 'kyoto_oni', 'karakasa', 'bake_neko', 'kitsunebi', 'bake_chochin', 'shikigami'],
      monsters: FUSHIMI_MONSTERS,
      rewards: {
        chestBaseYen: 2000, specialChestBaseYen: 5000, chestFloorYen: 260,
        chestItem: 'kitsunebi_orb', specialBonusItem: 'matcha_elixir',
        bossRewardXp: 180, bossRewardYen: 4500, bossRewardStamps: 5,
        bossRewardItems: { kitsunebi_orb: 3, omamori: 1, matcha_elixir: 1 },
        clearToast: '축하합니다! 교토 후시미 지하 회랑 15층을 모두 제패했습니다!'
      },
      entrance: {
        zone: 'kyoto', from: 'dungeon',
        entrancePos: { x: 0, z: -55.0 },
        exitSpawn: { x: 0, z: -50.0, yaw: 0 },
        exitTitle: '교토 후시미 입구로 귀환',
        returnToast: '교토 후시미 도리이 터널 앞(던전 입구)으로 돌아왔습니다.'
      }
    },
    dotonbori: {
      id: 'dotonbori',
      name: { ja: '道頓堀地下街', reading: 'どうとんぼりちかがい', ko: '도톤보리 지하 상가', shortKo: '도톤보리 지하' },
      townId: 'osaka',
      mpZone: 'dungeon:dotonbori',
      floorCount: 15,
      elevatorFloors: [1, 5, 10, 15],
      bossFloors: { 15: 'oodako_guardian' },
      boss: { finalFloor: 15, finalBossId: 'oodako_guardian' },
      seedOffset: 15487,
      lanternColor: 0xffb8d1,
      themes: DOTONBORI_FLOOR_THEMES,
      biomes: DOTONBORI_BIOMES,
      mobPool: ['tako_ko', 'neon_chochin', 'kushikatsu_oni', 'canal_kappa', 'manzai_kage',
        'teppan_spirit', 'arcade_golem', 'bake_chochin', 'bake_neko', 'raiju', 'shikigami'],
      monsters: DOTONBORI_MONSTERS,
      rewards: {
        chestBaseYen: 2100, specialChestBaseYen: 5200, chestFloorYen: 270,
        chestItem: 'kotodama_stone', specialBonusItem: 'genki_drink',
        bossRewardXp: 190, bossRewardYen: 4800, bossRewardStamps: 5,
        bossRewardItems: { kitsunebi_orb: 3, genki_drink: 1, omamori: 1 },
        clearToast: '축하합니다! 오사카 도톤보리 지하 상가 15층을 모두 제패했습니다!'
      },
      entrance: {
        zone: 'osaka', from: 'dungeon',
        entrancePos: { x: 8.4, z: -18.8 },
        exitSpawn: { x: 8.4, z: -14.2, yaw: 0 },
        exitTitle: '오사카 도톤보리 입구로 귀환',
        returnToast: '오사카 도톤보리 운하 다리 앞(던전 입구)으로 돌아왔습니다.'
      }
    },
    okinawa: {
      id: 'okinawa',
      name: { ja: '珊瑚洞窟', reading: 'さんごどうくつ', ko: '산호 동굴', shortKo: '산호 동굴' },
      townId: 'okinawa',
      mpZone: 'dungeon:okinawa',
      floorCount: 12,
      elevatorFloors: [1, 4, 8, 12],
      bossFloors: { 12: 'ryugu_coral_dragon' },
      boss: { finalFloor: 12, finalBossId: 'ryugu_coral_dragon' },
      seedOffset: 24593,
      lanternColor: 0x99f6e4,
      themes: OKINAWA_FLOOR_THEMES,
      biomes: OKINAWA_BIOMES,
      mobPool: ['sango_slime', 'kurage_hi', 'yadokari_golem', 'habu_kage', 'shisa_spirit',
        'umi_oni', 'kijimuna_spark', 'slime', 'bat', 'raiju', 'shikigami'],
      monsters: OKINAWA_MONSTERS,
      rewards: {
        chestBaseYen: 2150, specialChestBaseYen: 5400, chestFloorYen: 280,
        chestItem: 'kotodama_stone', specialBonusItem: 'matcha_elixir',
        bossRewardXp: 200, bossRewardYen: 5000, bossRewardStamps: 5,
        bossRewardItems: { kitsunebi_orb: 3, matcha_elixir: 1, omamori: 1 },
        clearToast: '축하합니다! 오키나와 산호 동굴 12층을 모두 제패했습니다!'
      },
      entrance: {
        zone: 'okinawa', from: 'dungeon',
        entrancePos: { x: 11.2, z: -31.8 },
        exitSpawn: { x: 11.2, z: -26.8, yaw: 0 },
        exitTitle: '오키나와 산호 동굴 입구로 귀환',
        returnToast: '오키나와 에메랄드 해변(산호 동굴 입구)으로 돌아왔습니다.'
      }
    },
    sapporo: {
      id: 'sapporo',
      name: { ja: '氷雪地下回廊', reading: 'ひょうせつちかかいろう', ko: '빙설 지하 회랑', shortKo: '빙설 회랑' },
      townId: 'sapporo',
      mpZone: 'dungeon:sapporo',
      floorCount: 15,
      elevatorFloors: [1, 5, 10, 15],
      bossFloors: { 15: 'yuki_kami_queen' },
      boss: { finalFloor: 15, finalBossId: 'yuki_kami_queen' },
      seedOffset: 31337,
      lanternColor: 0xbae6fd,
      themes: SAPPORO_FLOOR_THEMES,
      biomes: SAPPORO_BIOMES,
      mobPool: ['yuki_daruma', 'tsurara_bat', 'hyoga_golem', 'fubuki_kitsune', 'shimo_kage',
        'aurora_spirit', 'kita_oni', 'yuki_onna', 'slime', 'shikigami'],
      monsters: SAPPORO_MONSTERS,
      rewards: {
        chestBaseYen: 2250, specialChestBaseYen: 5600, chestFloorYen: 290,
        chestItem: 'kotodama_stone', specialBonusItem: 'genki_drink',
        bossRewardXp: 230, bossRewardYen: 5500, bossRewardStamps: 6,
        bossRewardItems: { kitsunebi_orb: 3, matcha_elixir: 1, genki_drink: 1, omamori: 1 },
        clearToast: '축하합니다! 삿포로 빙설 지하 회랑 15층을 모두 제패했습니다!'
      },
      entrance: {
        zone: 'sapporo', from: 'dungeon',
        entrancePos: { x: 12.2, z: -26.8 },
        exitSpawn: { x: 12.2, z: -21.8, yaw: 0 },
        exitTitle: '삿포로 빙설 회랑 입구로 귀환',
        returnToast: '삿포로 동쪽 설원 광장(빙설 지하 회랑 입구)으로 돌아왔습니다.'
      }
    },
    sumida: {
      id: 'sumida',
      name: { ja: '隅田川地下水路', reading: 'すみだがわちかすいろ', ko: '스미다강 지하 수로', shortKo: '스미다 수로' },
      townId: 'asakusa',
      mpZone: 'dungeon:sumida',
      floorCount: 10,
      elevatorFloors: [1, 5, 10],
      bossFloors: { 10: 'kappa_ou' },
      boss: { finalFloor: 10, finalBossId: 'kappa_ou' },
      seedOffset: 424243,
      lanternColor: 0xa5f3fc,
      themes: SUMIDA_FLOOR_THEMES,
      biomes: SUMIDA_BIOMES,
      mobPool: ['kappa_ko', 'nagashi_chochin', 'koi_hime', 'funa_yurei', 'kame_ishizo',
        'sakura_kage', 'sumida_oni', 'slime', 'bat', 'bake_chochin', 'shikigami'],
      monsters: SUMIDA_MONSTERS,
      rewards: {
        chestBaseYen: 1900, specialChestBaseYen: 4700, chestFloorYen: 240,
        chestItem: 'kotodama_stone', specialBonusItem: 'genki_drink',
        bossRewardXp: 150, bossRewardYen: 4000, bossRewardStamps: 4,
        bossRewardItems: { kitsunebi_orb: 2, genki_drink: 1, omamori: 1 },
        clearToast: '축하합니다! 아사쿠사 스미다강 지하 수로 10층을 모두 제패했습니다!'
      },
      entrance: {
        zone: 'asakusa', from: 'dungeon',
        entrancePos: { x: 24.5, z: 6.0 },
        exitSpawn: { x: 21.5, z: 6.0, yaw: -Math.PI / 2 },
        exitTitle: '아사쿠사 강변 입구로 귀환',
        returnToast: '아사쿠사 스미다강 강변(지하 수로 입구)으로 돌아왔습니다.'
      }
    },
    meiji: {
      id: 'meiji',
      name: { ja: '明治の森地下殿', reading: 'めいじのもりちかでん', ko: '메이지 숲 지하전', shortKo: '메이지 지하전' },
      townId: 'harajuku',
      mpZone: 'dungeon:meiji',
      floorCount: 10,
      elevatorFloors: [1, 5, 10],
      bossFloors: { 10: 'daitengu_ou' },
      boss: { finalFloor: 10, finalBossId: 'daitengu_ou' },
      seedOffset: 515151,
      lanternColor: 0xa7f3c9,
      themes: MEIJI_FLOOR_THEMES,
      biomes: MEIJI_BIOMES,
      mobPool: ['mori_kodama', 'ribbon_chochin', 'karasu_tengu_ko', 'mori_shika', 'hotaru_hime',
        'koke_golem', 'mori_oni', 'slime', 'bat', 'bake_chochin', 'shikigami'],
      monsters: MEIJI_MONSTERS,
      rewards: {
        chestBaseYen: 1950, specialChestBaseYen: 4800, chestFloorYen: 245,
        chestItem: 'kotodama_stone', specialBonusItem: 'genki_drink',
        bossRewardXp: 155, bossRewardYen: 4100, bossRewardStamps: 4,
        bossRewardItems: { kitsunebi_orb: 2, genki_drink: 1, omamori: 1 },
        clearToast: '축하합니다! 하라주쿠 메이지 숲 지하전 10층을 모두 제패했습니다!'
      },
      entrance: {
        zone: 'harajuku', from: 'dungeon',
        entrancePos: { x: -12, z: -22 },
        exitSpawn: { x: -9, z: -22, yaw: Math.PI / 2 },
        exitTitle: '하라주쿠 메이지신궁 숲 입구로 귀환',
        returnToast: '하라주쿠 메이지신궁 숲(지하전 입구)으로 돌아왔습니다.'
      }
    }
  };

  function normalizeDungeonId(dungeonId) {
    return (typeof dungeonId === 'string' && DUNGEONS[dungeonId]) ? dungeonId : 'shibuya';
  }
  function getDungeonDef(dungeonId) {
    return DUNGEONS[normalizeDungeonId(dungeonId)];
  }
  function listDungeons() {
    return Object.keys(DUNGEONS).map((k) => DUNGEONS[k]);
  }
  function getBiomeForDungeonFloor(floor, dungeonId) {
    const def = getDungeonDef(dungeonId);
    const f = Math.max(1, Math.min(def.floorCount, Number(floor) || 1));
    if (Array.isArray(def.biomes) && def.biomes.length) {
      return def.biomes.find((b) => f >= b.minFloor && f <= b.maxFloor) || def.biomes[0];
    }
    if (RpgData && RpgData.getBiomeForFloor) return RpgData.getBiomeForFloor(f);
    return { id: 'subway', minFloor: 1, maxFloor: 5, nameJa: '廃駅トンネル', nameKo: '지하철 폐역 터널', floorColor: 0x46545a, wallColor: 0x2b444a, accentColor: 0x8fb4c2, fogColor: 0x20343a, oreColor: 0x7a8580, mobs: ['slime'] };
  }
  function getMonsterDef(mobId, dungeonId) {
    if (dungeonId) {
      const def = getDungeonDef(dungeonId);
      if (def.monsters && def.monsters[mobId]) return def.monsters[mobId];
    }
    for (const d of Object.values(DUNGEONS)) {
      if (d.monsters && d.monsters[mobId]) return d.monsters[mobId];
    }
    return (RpgData && RpgData.MONSTERS && RpgData.MONSTERS[mobId]) || null;
  }
  function getAllDungeonMonsters() {
    const out = {};
    for (const d of Object.values(DUNGEONS)) {
      if (d.monsters) Object.assign(out, d.monsters);
    }
    return out;
  }

  function floorTypeFor(f, dungeonId) {
    const def = getDungeonDef(dungeonId);
    if (def.bossFloors && def.bossFloors[f]) return 'boss';
    if (def.id === 'okinawa') {
      if (f === 3 || f === 7 || f === 11) return 'rest';      // breather before elevator/boss (4/8/12F)
      if (f === 2 || f === 6 || f === 10) return 'treasure';
      return 'combat';
    }
    if (f % 5 === 4) return 'rest';      // 4, 9, 14, (19) — breather before elevator/boss
    if (f % 5 === 3) return 'treasure';  // 3, 8, 13, (18)
    return 'combat';
  }
  // Cycle 351: special (rich) chest rule, one source of truth for the
  // spawner and the hub guide. Was hardcoded `treasure || f===5 ||
  // f===15`: 15F is the boss floor in 3 of 6 dungeons (dead clause,
  // chest never spawns there) and 5F is a plain combat floor, so the
  // rich floors differed arbitrarily per dungeon. Now: treasure
  // floors plus the floor right before each boss floor (a pre-boss
  // reward on the rest floor), never the boss floor itself.
  function isSpecialChestFloor(f, dungeonId) {
    const def = getDungeonDef(dungeonId);
    if (!def || f < 1 || f > def.floorCount) return false;
    if (def.bossFloors && def.bossFloors[f]) return false;
    if (floorTypeFor(f, dungeonId) === 'treasure') return true;
    return !!(def.bossFloors && def.bossFloors[f + 1]);
  }
  // Cycle 355 (G9): boss floors generated 2 combat rooms but spawned
  // only the boss, so the approach to every boss was two empty rooms.
  // One guardian per combat room makes the approach an encounter; the
  // boss stays in its arena (bosses only in dungeons, guardians never
  // in the boss/entrance/elevator rooms). Cycle 405: cap 2 -> 4, since
  // 3 of 8 boss floors have a third combat room (extra reward rooms
  // convert to combat, cycle 405) that the old cap left empty.
  function bossGuardianRooms(rooms) {
    if (!Array.isArray(rooms)) return [];
    return rooms.filter((r) => r && r.role === 'combat')
      .slice().sort((a, b) => (a.depth || 0) - (b.depth || 0)).slice(0, 4);
  }
  // Cycle 405 (G9): measured over all 97 floors, 72 rooms had no mob
  // and no feature (ore/props only): rest event 20 (shrine excluded on
  // rest), rest combat 21 (rest spawned no mobs), extra reward rooms
  // 25 (chest only in the first, yet every reward room got a chest
  // minimap marker), boss combat 3 (guardian cap 2), treasure combat
  // 3 (5 mobs over 5-8 mob rooms, treasure room often unguarded).
  // floorMobPlan is the single spawn plan: every mob room gets at
  // least one mob on combat/treasure floors, treasure scales with its
  // room count, and rest floors guard only their side combat rooms
  // (spring/goal/event path stays safe, leash returns mobs home).
  function floorMobPlan(layoutIn) {
    if (!layoutIn || !Array.isArray(layoutIn.rooms)) return { count: 0, roomIds: [] };
    const type = layoutIn.type;
    if (type === 'boss') return { count: 0, roomIds: [] };
    const byDepth = (a, b) => (a.depth || 0) - (b.depth || 0) || a.id - b.id;
    if (type === 'rest') {
      const side = layoutIn.rooms.filter((r) => r.role === 'combat').sort(byDepth);
      // Cycle 410: pack encounters — side rooms hold a pair, like every
      // other mob room (the safe spring/goal/event path is unchanged).
      const roomIds = [];
      for (let i = 0; i < side.length * 2; i++) roomIds.push(side[i % side.length].id);
      return { count: roomIds.length, roomIds };
    }
    const mobRooms = layoutIn.rooms
      .filter((r) => ['combat', 'event', 'trap', 'goal', 'treasure'].includes(r.role))
      .sort(byDepth);
    if (!mobRooms.length) return { count: 0, roomIds: [] };
    const floor = layoutIn.floor || 1;
    // Cycle 410 (G9): rooms doubled in cycle 403 (combat rooms average
    // 196m2) but the plan still left 171 of 413 mob rooms with a single
    // mob — and single-mob rooms can never pay the >=2 room-clear bonus.
    // Every mob room now holds at least a pair; deeper floors add a
    // third mob to the shallowest rooms first (round-robin order).
    const count = type === 'treasure'
      ? Math.max(mobRooms.length * 2, 14)
      : Math.max(mobRooms.length * 2, Math.min(18, 12 + Math.floor((floor - 1) / 3)));
    const roomIds = [];
    for (let i = 0; i < count; i++) roomIds.push(mobRooms[i % mobRooms.length].id);
    return { count, roomIds };
  }
  // Cycle 360 (G9): mobs spawn per room (roomId) but clearing a room
  // gave no feedback or reward — only whole-floor clear revealed the
  // ladder. A room with >=2 regular mobs, all dead, pays a room-clear
  // bonus once (golden/boss excluded; boss stays arena-only).
  function roomClearDecision(mobs, roomId) {
    if (!Array.isArray(mobs) || roomId == null || roomId < 0) return null;
    const inRoom = mobs.filter((m) => m && m.roomId === roomId
      && !m.golden && !(m.def && m.def.isBoss));
    if (inRoom.length < 2 || inRoom.some((m) => m.alive)) return null;
    return { roomId, mobCount: inRoom.length };
  }
  function checkRoomClear(m, callbacks) {
    if (!m || m.golden || (m.def && m.def.isBoss)) return;
    if (clearedRooms.has(m.roomId)) return;
    const decision = roomClearDecision(mobs, m.roomId);
    if (!decision) return;
    clearedRooms.add(m.roomId);
    if (callbacks && callbacks.onRoomClear) {
      callbacks.onRoomClear(decision.roomId, decision.mobCount, m.x, m.z);
    }
  }
  // Cycle 361 (G9): one mid/deep combat room on ordinary floors becomes
  // a spike-trap room. The trap is deliberately fair: plates sit visibly
  // in the room, glow through a warning phase, then rise briefly. It
  // never replaces the event/reward/goal/boss/spring rooms, and bosses
  // remain dungeon-arena only.
  function trapRoomCandidate(rooms, type, floor) {
    if (!Array.isArray(rooms) || type === 'boss' || type === 'rest' || !(floor >= 2)) return null;
    return rooms.filter((r) => r && r.role === 'combat' && (r.depth || 0) >= 2)
      .slice().sort((a, b) => (b.depth || 0) - (a.depth || 0) || a.id - b.id)[0] || null;
  }
  function trapCycleDecision(elapsed, offset) {
    const period = 3.6;
    const t = ((Number(elapsed) || 0) + (Number(offset) || 0)) % period;
    const cycle = Math.floor(((Number(elapsed) || 0) + (Number(offset) || 0)) / period);
    if (t < 1.6) return { phase: 'safe', t, cycle, spike: 0 };
    if (t < 2.4) return { phase: 'warn', t, cycle, spike: (t - 1.6) / 0.8 * 0.25 };
    if (t < 3.0) return { phase: 'active', t, cycle, spike: 1 };
    return { phase: 'recover', t, cycle, spike: Math.max(0, 1 - (t - 3.0) / 0.6) };
  }
  function trapDamageForFloor(floor) {
    return Math.min(24, 8 + Math.max(1, Number(floor) || 1));
  }
  // Cycle 404 (G9): cycle 403 doubled room dimensions, but the trap
  // plates kept their cycle 361 caps (dx<=1.6m, dz<=1.2m), so three
  // plates spanned 3.2x2.4m in the middle of a measured 15.3x13.7m
  // average trap room (62 rooms / 97 floors) and covered ~3% of its
  // floor — walk around the centre and the trap room had no trap.
  // Five plates now sit at the centre and the four quadrants, scaled
  // to the room, with the 3.6s cycle staggered in fifths so a warned
  // plate always has safe lanes between its neighbours.
  const TRAP_PLATE_RADIUS = 1.2;
  function trapPlatePositions(room) {
    if (!room) return [];
    const dx = Math.max(1.6, (room.w * TILE) * 0.28);
    const dz = Math.max(1.4, (room.h * TILE) * 0.28);
    return [
      { x: room.wx, z: room.wz, offset: 0 },
      { x: room.wx - dx, z: room.wz - dz, offset: 0.72 },
      { x: room.wx + dx, z: room.wz - dz, offset: 1.44 },
      { x: room.wx - dx, z: room.wz + dz, offset: 2.16 },
      { x: room.wx + dx, z: room.wz + dz, offset: 2.88 }
    ];
  }
  // Cycle 363 (G9): mob corridor pathfinding. Aggro mobs chased in a
  // straight line, so once the player left the room through a corridor
  // they ground against walls forever (and never gave up). BFS over the
  // 13x13 carved grid gives corridor waypoints; a leash drops aggro
  // when the player is far away so mobs return to their room.
  function findPathCells(grid, gridSize, sx, sy, tx, ty) {
    if (!Array.isArray(grid) || !(gridSize > 0)) return null;
    const inside = (x, y) => x >= 0 && y >= 0 && x < gridSize && y < gridSize;
    const walk = (x, y) => inside(x, y) && !!grid[y * gridSize + x];
    if (!walk(sx, sy)) return null;
    if (sx === tx && sy === ty) return [];
    const prev = new Map([[sy * gridSize + sx, -1]]);
    const queue = [[sx, sy]];
    let best = null, bestD = Infinity;
    while (queue.length) {
      const [x, y] = queue.shift();
      const dd = Math.abs(x - tx) + Math.abs(y - ty);
      if (dd < bestD) { bestD = dd; best = [x, y]; }
      if (x === tx && y === ty) { best = [x, y]; break; }
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const k = ny * gridSize + nx;
        if (walk(nx, ny) && !prev.has(k)) { prev.set(k, y * gridSize + x); queue.push([nx, ny]); }
      }
    }
    if (!best || (best[0] === sx && best[1] === sy)) return null;
    const path = [];
    let k = best[1] * gridSize + best[0];
    while (k !== -1 && k !== sy * gridSize + sx) {
      path.push([k % gridSize, Math.floor(k / gridSize)]);
      k = prev.get(k);
    }
    return path.reverse();
  }
  function leashDecision(isBoss, isGolden, distToPlayer) {
    if (isBoss || isGolden) return false;
    return distToPlayer > 26; // cycle 403: rooms doubled, leash follows
  }

  // Cycle 364 (G9): doorways were bare gaps in the wall — rooms read
  // as one open hall. Every corridor cell touching a room now gets a
  // framed double sliding door that opens as the player (or a mob)
  // approaches and closes behind them. Presentation only: doors add
  // no colliders, so movement, mob pathfinding and leashing are
  // untouched and nobody can ever be trapped by a closed door.
  function doorwayCells(layoutIn) {
    if (!layoutIn || !Array.isArray(layoutIn.grid) || !Array.isArray(layoutIn.rooms)) return [];
    const inRoom = (x, y) => layoutIn.rooms.some((r) =>
      x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    const carved = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID &&
      !!layoutIn.grid[cellKey(x, y)];
    // Cycle 403 (user feedback): every corridor cell touching a room
    // used to get a door, so doors overlapped along room edges, met
    // perpendicular at corners, and hung on wall stubs narrower than
    // the frame. A door now needs a clean wall segment: exactly one
    // room neighbour (no corner), carved corridor straight through
    // the opposite side, and solid wall where the posts land.
    // Cycle 408: corridors are two cells (4m) wide, so the normal
    // opening is a pair of corridor cells sharing one wide door
    // centred between them; a lone one-cell opening (junctions where
    // the brush could not widen) keeps the old single door. Wider
    // merged openings stay open archways rather than hanging a frame
    // on a wall stub. Kept doors stay 3+ cells apart.
    const candidates = [];
    const openingCell = (x, y, dx, dy) => carved(x, y) && !inRoom(x, y) &&
      inRoom(x + dx, y + dy) && carved(x - dx, y - dy);
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      if (!carved(x, y) || inRoom(x, y)) continue;
      const roomDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .filter(([dx, dy]) => inRoom(x + dx, y + dy));
      if (roomDirs.length !== 1) continue;
      const [dx, dy] = roomDirs[0];
      if (!carved(x - dx, y - dy)) continue; // corridor must pass through
      const span = dx !== 0 ? [0, 1] : [1, 0]; // positive span direction
      const [sx, sy] = span;
      const pair = openingCell(x + sx, y + sy, dx, dy);
      const beforeSolid = !carved(x - sx, y - sy);
      const afterSolid = !carved(x + sx * 2, y + sy * 2);
      if (pair && beforeSolid && afterSolid) {
        candidates.push({ gx: x, gy: y, widthCells: 2,
          x: cellCX(x) + sx * TILE / 2, z: cellCX(y) + sy * TILE / 2,
          axis: dx !== 0 ? 'z' : 'x', open: 0 });
      } else if (!pair && beforeSolid && !carved(x + sx, y + sy)) {
        candidates.push({ gx: x, gy: y, widthCells: 1,
          x: cellCX(x), z: cellCX(y),
          axis: dx !== 0 ? 'z' : 'x', open: 0 });
      }
    }
    const doors = [];
    for (const c of candidates) {
      if (doors.some((d) => Math.hypot(d.gx - c.gx, d.gy - c.gy) < 3)) continue;
      doors.push(c);
    }
    return doors;
  }
  function doorOpenAmount(current, dist, dt) {
    const target = dist < 3.4 ? 1 : 0;
    const rate = target > current ? 2.4 : 1.5; // opens fast, closes gently
    const step = rate * Math.max(0, Number(dt) || 0);
    const next = target > current ? Math.min(target, current + step)
      : Math.max(target, current - step);
    return Math.max(0, Math.min(1, next));
  }
  function buildDoors(group, grad, theme) {
    const doors = doorwayCells(layout);
    if (!doors.length) { doorState = null; return 0; }
    const dummy = new THREE.Object3D();
    const panelMat = track(new THREE.MeshToonMaterial({ color: 0x6b4a2f, gradientMap: grad }));
    const panels = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(0.95, 1.95, 0.12)), panelMat, doors.length * 2);
    const glowMat = track(new THREE.MeshBasicMaterial({ color: theme.accent }));
    const glows = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(0.1, 1.7, 0.05)), glowMat, doors.length * 2);
    const frameMat = track(new THREE.MeshToonMaterial({ color: theme.wall, gradientMap: grad }));
    const frames = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(0.22, 2.15, 0.3)), frameMat, doors.length * 3);
    doors.forEach((door, i) => {
      const rotY = door.axis === 'z' ? Math.PI / 2 : 0;
      const w = door.widthCells || 1; // cycle 408: 4m openings, posts at the wall
      // Two posts + lintel (lintel reuses the post box, rotated flat).
      [[-1, 1.07, 0], [1, 1.07, 0]].forEach(([side, py], k) => {
        dummy.position.set(
          door.x + (door.axis === 'x' ? side * 1.0 * w : 0), py,
          door.z + (door.axis === 'z' ? side * 1.0 * w : 0));
        dummy.rotation.set(0, rotY, 0); dummy.scale.set(1, 1, 1);
        dummy.updateMatrix(); frames.setMatrixAt(i * 3 + k, dummy.matrix);
      });
      dummy.position.set(door.x, 2.2, door.z);
      dummy.rotation.set(0, rotY, Math.PI / 2); dummy.scale.set(1, 1.05 * w, 1);
      dummy.updateMatrix(); frames.setMatrixAt(i * 3 + 2, dummy.matrix);
    });
    frames.instanceMatrix.needsUpdate = true;
    group.add(frames, panels, glows);
    doorState = { doors, panels, glows };
    syncDoorPanels();
    return doors.length;
  }
  function syncDoorPanels() {
    if (!doorState) return;
    const dummy = new THREE.Object3D();
    doorState.doors.forEach((door, i) => {
      const rotY = door.axis === 'z' ? Math.PI / 2 : 0;
      const w = door.widthCells || 1;
      [-1, 1].forEach((side, k) => {
        const slide = side * (0.48 + door.open * 0.82) * w;
        const px = door.x + (door.axis === 'x' ? slide : 0);
        const pz = door.z + (door.axis === 'z' ? slide : 0);
        dummy.position.set(px, 0.98, pz);
        dummy.rotation.set(0, rotY, 0); dummy.scale.set(w, 1, 1);
        dummy.updateMatrix(); doorState.panels.setMatrixAt(i * 2 + k, dummy.matrix);
        // Accent strip on the meeting edge of each panel.
        const edge = side * (0.06 + door.open * 0.82) * w;
        dummy.position.set(
          door.x + (door.axis === 'x' ? edge : 0), 0.98,
          door.z + (door.axis === 'z' ? edge : 0));
        dummy.updateMatrix(); doorState.glows.setMatrixAt(i * 2 + k, dummy.matrix);
      });
    });
    doorState.panels.instanceMatrix.needsUpdate = true;
    doorState.glows.instanceMatrix.needsUpdate = true;
  }

  // Deterministic per-floor RNG so a floor keeps its layout between visits.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // --- Cycle 296 dungeon redesign: rooms + corridors (Diablo/Stardew benchmark) ---
  // The old floor was one 26x26 hall with ~52 props scattered at random.
  // Now each floor is a seeded maze on a 19x19 grid of 2m tiles: an
  // entrance room (spawn/exit), combat rooms, dead-end reward rooms, an
  // event room, and a far goal room (ladder ore / treasure / boss arena),
  // connected by L corridors (MST + a loop so it is never a pure tree).
  // Cycle 403 (user feedback): rooms still felt small, so room
  // dimensions doubled again — combat 12-20m x 12-16m, boss
  // 26m x 22m — on a 31x31 grid (62m floor) instead of only
  // stretching corridors. Entrance/elevator/spring/goal rooms
  // doubled with them; spawn/pads follow the entrance room centre.
  const TILE = 2;
  const GRID = 31;
  const HALF = (GRID - 1) / 2; // 15
  const SPAWN = { x: 0, z: 22 };
  const EXIT_PAD = { x: 0, z: 26.5 };
  const ELEVATOR_PAD = { x: -22, z: 22 };
  /*STAIR-PLAN-CORE-START*/
  // Cycle 424 (user feedback): every floor had a surface-return pad
  // in the entrance room and only a down stair in the goal room, so
  // 5F showed elevator + down-to-6F + straight-to-surface but no
  // stair back to 4F. Stairs now connect adjacent floors both ways:
  // entrance room = up stair (floor 1 only: surface entrance), goal
  // room = down stair. Surface return from deep floors is the
  // elevator (surface button) or the return-charm portal item.
  function stairPlanForFloor(floor, floorCount) {
    const count = Math.max(1, Math.floor(Number(floorCount) || 1));
    const f = Math.max(1, Math.min(count, Math.floor(Number(floor) || 1)));
    return {
      floor: f, floorCount: count,
      up: f <= 1
        ? { kind: 'surface', targetFloor: 0 }
        : { kind: 'floor', targetFloor: f - 1 },
      down: f >= count
        ? { kind: 'final', targetFloor: count + 1 }
        : { kind: 'floor', targetFloor: f + 1 }
    };
  }
  /*STAIR-PLAN-CORE-END*/
  let layout = null;
  const cellCX = (i) => (i - HALF) * TILE;
  const cellKey = (x, y) => y * GRID + x;

  function generateLayout(floor, dungeonId) {
    const dId = normalizeDungeonId(dungeonId);
    const dDef = DUNGEONS[dId];
    const f = Math.max(1, Math.min(dDef.floorCount, Number(floor) || 1));
    const type = floorTypeFor(f, dId);
    const isElevator = dDef.elevatorFloors.includes(f) && f > 1;
    const seedBase = (f + (dDef.seedOffset || 0)) * 2654435761;
    for (let attempt = 0; attempt < 40; attempt++) {
      const rng = mulberry32((seedBase + attempt * 40503) % 4294967296);
      const rooms = [];
      const addRoom = (x, y, w, h, role) => {
        const r = { id: rooms.length, x, y, w, h, role: role || 'combat', depth: 0,
          cx: x + (w - 1) / 2, cy: y + (h - 1) / 2 };
        r.wx = cellCX(r.cx); r.wz = cellCX(r.cy);
        rooms.push(r); return r;
      };
      const overlaps = (x, y, w, h) => rooms.some((r) =>
        x - 1 < r.x + r.w && x + w + 1 > r.x && y - 1 < r.y + r.h && y + h + 1 > r.y);
      addRoom(11, 23, 9, 7, 'entrance');
      if (isElevator) addRoom(1, 23, 7, 7, 'elevator');
      let target = 6;
      if (type === 'boss') { addRoom(9, 1, 13, 11, 'boss'); target = 6; }
      else if (type === 'rest') { addRoom(11, 13, 9, 7, 'spring'); addRoom(11, 1, 9, 7, 'goal'); target = 6; }
      else target = 8 + (f >= 11 ? 1 : 0) + (f >= 16 ? 1 : 0);
      let guard = 0;
      while (rooms.length < target && guard++ < 1600) {
        const w = (3 + Math.floor(rng() * 3)) * 2; // 6-10 cells (12-20m)
        const h = (3 + Math.floor(rng() * 2)) * 2; // 6-8 cells (12-16m)
        const x = 1 + Math.floor(rng() * (GRID - 1 - w));
        const y = 1 + Math.floor(rng() * (GRID - 2 - h));
        if (!overlaps(x, y, w, h)) addRoom(x, y, w, h);
      }
      if (rooms.length < Math.min(target, 6)) continue;
      // Connect: Prim MST over room centers + extra loop edges (deeper = more).
      const edges = [];
      const inTree = new Set([0]);
      while (inTree.size < rooms.length) {
        let best = null;
        for (const a of inTree) for (let b = 0; b < rooms.length; b++) {
          if (inTree.has(b)) continue;
          const d = Math.hypot(rooms[a].cx - rooms[b].cx, rooms[a].cy - rooms[b].cy);
          if (!best || d < best.d) best = { a, b, d };
        }
        edges.push([best.a, best.b]); inTree.add(best.b);
      }
      const loopWanted = f >= 11 ? 2 : 1;
      const pairs = [];
      for (let a = 0; a < rooms.length; a++) for (let b = a + 1; b < rooms.length; b++) {
        if (!edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a))) {
          pairs.push({ a, b, d: Math.hypot(rooms[a].cx - rooms[b].cx, rooms[a].cy - rooms[b].cy) });
        }
      }
      pairs.sort((p, q) => p.d - q.d);
      for (let i = 0; i < Math.min(loopWanted, pairs.length); i++) edges.push([pairs[i].a, pairs[i].b]);
      // Carve rooms + L corridors into the grid.
      const grid = new Array(GRID * GRID).fill(0);
      const carve = (x, y) => { if (x >= 0 && y >= 0 && x < GRID && y < GRID) grid[cellKey(x, y)] = 1; };
      for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) carve(x, y);
      // Cycle 408: rooms doubled twice (cycle 395/403) but corridors
      // stayed one 2m cell wide, so travel between 12-20m rooms still
      // squeezed through a slot the camera could not read. Carve each
      // corridor leg with a 2x2 brush: 4m-wide corridors and 4m door
      // openings (doorwayCells pairs them into one wide door).
      const carveWide = (x, y) => {
        carve(x, y); carve(x + 1, y); carve(x, y + 1); carve(x + 1, y + 1);
      };
      for (const [a, b] of edges) {
        let x = Math.round(rooms[a].cx), y = Math.round(rooms[a].cy);
        const tx = Math.round(rooms[b].cx), ty = Math.round(rooms[b].cy);
        const horizFirst = rng() < 0.5;
        const stepX = () => { while (x !== tx) { x += Math.sign(tx - x); carveWide(x, y); } };
        const stepY = () => { while (y !== ty) { y += Math.sign(ty - y); carveWide(x, y); } };
        carveWide(x, y);
        if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
      }
      // Room graph depth from entrance; farthest room is the goal,
      // dead-end leaves become reward rooms, one mid room is the event room.
      const adj = rooms.map(() => []);
      edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
      const seen = new Set([0]); const queue = [0];
      while (queue.length) {
        const cur = queue.shift();
        for (const n of adj[cur]) if (!seen.has(n)) {
          seen.add(n); rooms[n].depth = rooms[cur].depth + 1; queue.push(n);
        }
      }
      if (seen.size < rooms.length) continue;
      // Cycle 403: never seed goal with the elevator room — when it
      // was the deepest room, the treasure/goal role overwrote it and
      // the elevator spawn vanished (Okinawa 8F).
      let goal = rooms.find((r) => r.id !== 0 && r.role !== 'elevator') || rooms[1];
      for (const r of rooms) if (r.id !== 0 && r.role !== 'elevator' && r.depth >= goal.depth) goal = r;
      if (type === 'boss') goal = rooms.find((r) => r.role === 'boss');
      if (type === 'rest') goal = rooms.find((r) => r.role === 'goal');
      if (type !== 'boss' && type !== 'rest') goal.role = type === 'treasure' ? 'treasure' : 'goal';
      for (const r of rooms) {
        if (r.role === 'combat' && adj[r.id].length === 1 && r.depth >= 2) r.role = 'reward';
      }
      const mid = rooms.filter((r) => r.role === 'combat' && r.depth >= 1)
        .sort((a, b) => a.depth - b.depth)[0];
      if (mid && type !== 'boss') mid.role = 'event';
      const trapRoom = trapRoomCandidate(rooms, type, f);
      if (trapRoom) trapRoom.role = 'trap';
      // Cycle 405: only the first reward room holds the chest; extra
      // dead-end reward rooms (25 across 97 floors) were featureless
      // detours with a misleading chest minimap marker. They become
      // combat rooms so the mob plan guards them like any other room.
      let rewardKept = type === 'boss'; // boss floors: chest drops in the arena
      for (const r of rooms) {
        if (r.role !== 'reward') continue;
        if (!rewardKept) { rewardKept = true; continue; }
        r.role = 'combat';
      }
      const ascii = [];
      for (let y = 0; y < GRID; y++) {
        let row = '';
        for (let x = 0; x < GRID; x++) row += grid[cellKey(x, y)] ? '.' : '#';
        ascii.push(row);
      }
      for (const r of rooms) {
        const ch = { entrance: 'S', elevator: 'E', goal: 'G', treasure: 'T', boss: 'B',
          spring: 'H', reward: 'R', event: '!', trap: 'X', combat: 'C' }[r.role] || 'C';
        const cx = Math.round(r.cx), cy = Math.round(r.cy);
        ascii[cy] = ascii[cy].substring(0, cx) + ch + ascii[cy].substring(cx + 1);
      }
      return { floor: f, dungeonId: dId, type, rooms, edges, grid, gridSize: GRID, tile: TILE, goalId: goal.id, ascii, theme: themeForFloor(f, dId) };
    }
    return null;
  }

  // Cycle 298 / 311: riding the elevator to an elevator floor spawns
  // inside that floor's elevator room; normal entry or floors without an
  // elevator room use the entrance room spawn.
  function spawnPosForFloor(floor, opts, layoutOverride) {
    const dId = normalizeDungeonId(opts && opts.dungeonId);
    const dDef = DUNGEONS[dId];
    const f = Math.max(1, Math.min(dDef.floorCount, Number(floor) || 1));
    if (opts && opts.viaElevator) {
      const L = layoutOverride || generateLayout(f, dId);
      const elevRoom = L && L.rooms && L.rooms.find((r) => r.role === 'elevator');
      if (elevRoom) return { x: elevRoom.wx, z: elevRoom.wz - 1.4, room: 'elevator' };
    }
    // Cycle 424: climbing the up stair from floor f+1 arrives beside
    // this floor's down stair (goal room), so the two stairs read as
    // one connected staircase instead of teleporting to the entrance.
    if (opts && opts.viaStairsUp) {
      const L = layoutOverride || generateLayout(f, dId);
      const goalRoom = L && L.rooms && L.rooms[L.goalId];
      if (goalRoom) return { x: goalRoom.wx, z: goalRoom.wz + 2.4, room: 'goal' };
    }
    return { x: SPAWN.x, z: SPAWN.z, room: 'entrance' };
  }

  // Cycle 297 / 311: every floor looks different per dungeon.
  const FLOOR_THEMES = SHIBUYA_FLOOR_THEMES;
  function themeForFloor(floor, dungeonId) {
    const dDef = getDungeonDef(dungeonId);
    const list = (dDef && Array.isArray(dDef.themes) && dDef.themes.length) ? dDef.themes : FLOOR_THEMES;
    const f = Math.max(1, Math.min(list.length, Number(floor) || 1));
    return Object.assign({ floor: f, dungeonId: dDef.id }, list[f - 1]);
  }
  // Cycle 297: glowing ring + light pillar so stairs/chest read at a
  // glance even across a dark room (user could not find B2->B3 stairs).
  function addBeacon(holder, color) {
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(0.85, 1.15, 24)),
      track(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }))
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09;
    const pillar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.32, 0.55, 3.2, 12, 1, true)),
      track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22,
        side: THREE.DoubleSide, depthWrite: false }))
    );
    pillar.position.y = 1.6;
    holder.add(ring, pillar);
  }

  function roomAt(wx, wz) {
    if (!layout) return -1;
    const gx = Math.round(wx / TILE) + HALF, gy = Math.round(wz / TILE) + HALF;
    for (const r of layout.rooms) {
      if (gx >= r.x && gx < r.x + r.w && gy >= r.y && gy < r.y + r.h) return r.id;
    }
    return -1;
  }
  // Cycle 365 (G9): dungeon minimap with fog of war. The dungeon HUD
  // hid the minimap entirely, so the room+corridor maze (cycle 296)
  // could not be read at all — players re-walked cleared rooms and
  // lost the way back to the entrance. Explored rooms/corridors now
  // draw on the shared minimap; unvisited rooms stay hidden, and a
  // special room's marker only appears once the player has entered
  // it, so exploration (and the rare-mob direction hint) still matters.
  const MINIMAP_ROLE_LABEL = {
    entrance: '위 계단', elevator: '엘리베이터', goal: '아래 계단', treasure: '아래 계단',
    boss: '보스', spring: '샘', reward: '보물상자', event: '언령 제단', trap: '가시 함정'
  };
  const MINIMAP_ROLE_COLOR = {
    entrance: '#8fc79b', elevator: '#7dd3fc', goal: '#8fc79b', treasure: '#ffd166',
    boss: '#f87171', spring: '#2dd4bf', reward: '#ffd166', event: '#c4b5fd', trap: '#ff8c42'
  };
  function revealExploredCells(layoutIn, explored, wx, wz) {
    if (!layoutIn || !Array.isArray(layoutIn.grid) || !explored) return 0;
    const gx = Math.round((Number(wx) || 0) / TILE) + HALF;
    const gy = Math.round((Number(wz) || 0) / TILE) + HALF;
    let added = 0;
    const add = (x, y) => {
      if (x < 0 || y < 0 || x >= GRID || y >= GRID) return;
      if (!layoutIn.grid[cellKey(x, y)] || explored.has(cellKey(x, y))) return;
      explored.add(cellKey(x, y)); added++;
    };
    const room = (layoutIn.rooms || []).find((r) =>
      gx >= r.x && gx < r.x + r.w && gy >= r.y && gy < r.y + r.h);
    if (room) {
      // Whole room plus the corridor mouths touching it, so exits read
      // on the map without revealing the next room.
      for (let y = room.y - 1; y < room.y + room.h + 1; y++) {
        for (let x = room.x - 1; x < room.x + room.w + 1; x++) add(x, y);
      }
    } else {
      for (let y = gy - 1; y <= gy + 1; y++) {
        for (let x = gx - 1; x <= gx + 1; x++) add(x, y);
      }
    }
    return added;
  }
  function dungeonMinimapModel(layoutIn, explored, player) {
    if (!layoutIn || !Array.isArray(layoutIn.grid)) return null;
    const seen = explored || new Set();
    const roleAt = (x, y) => {
      const room = (layoutIn.rooms || []).find((r) =>
        x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
      return room ? room.role : null;
    };
    const cells = [];
    let totalCarved = 0;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      if (!layoutIn.grid[cellKey(x, y)]) continue;
      totalCarved++;
      if (seen.has(cellKey(x, y))) cells.push({ gx: x, gy: y, role: roleAt(x, y) });
    }
    const markers = [];
    for (const room of layoutIn.rooms || []) {
      if (!MINIMAP_ROLE_LABEL[room.role]) continue;
      const entered = seen.has(cellKey(Math.round(room.cx), Math.round(room.cy)));
      if (!entered) continue;
      markers.push({
        role: room.role, label: MINIMAP_ROLE_LABEL[room.role],
        color: MINIMAP_ROLE_COLOR[room.role], x: room.wx, z: room.wz
      });
    }
    return {
      cells, markers, totalCarved, exploredCount: cells.length,
      playerCell: player ? {
        gx: Math.round((Number(player.x) || 0) / TILE) + HALF,
        gy: Math.round((Number(player.z) || 0) / TILE) + HALF
      } : null
    };
  }
  function drawMinimap(ctx, w, h, player, camYaw) {
    if (!active || !layout || !ctx) return;
    revealExploredCells(layout, exploredCells, player.x, player.z);
    const model = dungeonMinimapModel(layout, exploredCells, player);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#10141f';
    ctx.fillRect(0, 0, w, h);
    const pad = 7;
    const cell = (Math.min(w, h) - pad * 2) / GRID;
    const ox = (w - cell * GRID) / 2, oy = (h - cell * GRID) / 2;
    for (const c of model.cells) {
      ctx.fillStyle = c.role ? 'rgba(148, 184, 205, 0.92)' : 'rgba(100, 124, 148, 0.85)';
      ctx.fillRect(ox + c.gx * cell + 0.5, oy + c.gy * cell + 0.5, cell - 1, cell - 1);
    }
    for (const m of model.markers) {
      const mx = ox + (m.x / TILE + HALF + 0.5) * cell;
      const my = oy + (m.z / TILE + HALF + 0.5) * cell;
      ctx.fillStyle = m.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(3, cell * 0.34), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const px = ox + (player.x / TILE + HALF + 0.5) * cell;
    const py = oy + (player.z / TILE + HALF + 0.5) * cell;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-(camYaw || 0));
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
  function getMapOverview() {
    if (!active || !layout) return null;
    const model = dungeonMinimapModel(layout, exploredCells, null);
    const dDef = getDungeonDef(currentDungeonId);
    return {
      titleKo: '던전 탐색 지도',
      subtitleKo: `${dDef.name.shortKo} ${currentFloor}F · 탐색 ${model.exploredCount}/${model.totalCarved}`,
      bounds: { halfX: 31, halfZ: 31 }, // cycle 403: 62m floor
      bgColor: '#10141f',
      rects: model.cells.map((c) => ({
        x: cellCX(c.gx), z: cellCX(c.gy), w: TILE, d: TILE,
        color: c.role ? 'rgba(148, 184, 205, 0.92)' : 'rgba(100, 124, 148, 0.85)'
      })),
      landmarks: model.markers.map((m) => ({
        x: m.x, z: m.z, label: m.label,
        kind: m.role === 'boss' ? 'dungeon' : 'portal', color: m.color
      })),
      npcs: [],
      legend: [
        { label: '탐색한 방', color: '#94b8cd' },
        { label: '계단', color: '#8fc79b' },
        { label: '보물상자', color: '#ffd166' },
        { label: '보스', color: '#f87171' }
      ]
    };
  }
  function isSolidAt(wx, wz) {
    if (!layout) return false;
    const gx = Math.round(wx / TILE) + HALF, gy = Math.round(wz / TILE) + HALF;
    if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) return true;
    return !layout.grid[cellKey(gx, gy)];
  }
  // Cycle 586: projectile cleanup still used the pre-maze 26m
  // hall bound (+-12.5m), so ranged mobs and boss fans/rings fired
  // outside the central 25x25m vanished after one frame on the
  // current 62m floors (boss room centre z~-18, entrance z=22).
  // Bound matches resolveCollision/loot clamp (+-29.8m); walls
  // also stop projectiles so they cannot hit through maze walls.
  const PROJECTILE_BOUND = 29.8;
  function projectileExpired(p, hitPlayer, solid) {
    if (!p) return true;
    if (hitPlayer || !(p.life > 0)) return true;
    if (Math.abs(p.x) > PROJECTILE_BOUND || Math.abs(p.z) > PROJECTILE_BOUND) return true;
    return typeof solid === 'boolean' ? solid : isSolidAt(p.x, p.z);
  }
  // Cycle 589: ougi hit every mob on the 62m floor and always
  // dropped its item. It is a shockwave around the player
  // (ring visual 14m, outskirts ougi range 12m): radius-limited,
  // wall-blocked, and drops roll like slash/pet kills.
  const OUGI_RADIUS = 12;
  function ougiHitsMob(m, origin) {
    if (!m || !m.alive || !origin) return false;
    return Math.hypot(m.x - origin.x, m.z - origin.z) <= OUGI_RADIUS + (m.def && m.def.radius || 0);
  }
  function hasLineOfSight(x0, z0, x1, z1) {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(dist / 0.5));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (isSolidAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)) return false;
    }
    return true;
  }
  // Next corridor waypoint toward (tx,tz); path cached per mob and
  // refreshed when the target cell changes or every 0.5s.
  function nextWaypoint(m, tx, tz, time) {
    if (!layout) return null;
    const sx = Math.round(m.x / TILE) + HALF, sy = Math.round(m.z / TILE) + HALF;
    const gx = Math.round(tx / TILE) + HALF, gy = Math.round(tz / TILE) + HALF;
    const key = gx + ',' + gy;
    if (!m._path || m._pathKey !== key || time - (m._pathAt || 0) > 0.5) {
      m._path = findPathCells(layout.grid, GRID, sx, sy, gx, gy);
      m._pathKey = key; m._pathAt = time; m._pathIdx = 0;
    }
    if (!m._path || !m._path.length) return null;
    while (m._pathIdx < m._path.length - 1) {
      const [cx, cy] = m._path[m._pathIdx];
      if (Math.hypot(cellCX(cx) - m.x, cellCX(cy) - m.z) > 0.7) break;
      m._pathIdx++;
    }
    const [cx, cy] = m._path[Math.min(m._pathIdx, m._path.length - 1)];
    return { x: cellCX(cx), z: cellCX(cy) };
  }
  // Interior points of a room (world coords), shuffled, for spawns/props.
  function roomPoints(r, rng) {
    const pts = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      pts.push({ x: cellCX(x), z: cellCX(y), gx: x, gy: y,
        edge: x === r.x || y === r.y || x === r.x + r.w - 1 || y === r.y + r.h - 1 });
    }
    for (let i = pts.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]];
    }
    return pts;
  }

  function track(obj) { if (obj) disposables.push(obj); return obj; }
  function fxBurst(x, y, z, color, count, speed) {
    if (window.KotobaFx) window.KotobaFx.burst(x, y, z, color, count, speed);
  }
  // Per-mob cloned materials so hit-flash never flashes the whole species.
  function collectFlashMats(root, out) {
    root.traverse((node) => {
      if (!node.isMesh || !node.material) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      const cloned = mats.map((mat) => {
        const c = mat.clone();
        if (c.emissive) out.push({ mat: c, hex: c.emissive.getHex(), inten: c.emissiveIntensity == null ? 1 : c.emissiveIntensity });
        return c;
      });
      node.material = Array.isArray(node.material) ? cloned : cloned[0];
    });
  }
  function applyHitFlash(m, dt) {
    if (!m.vis.flashMats) return;
    if (m.hitFlash > 0) {
      m.hitFlash -= dt;
      const k = Math.max(0, m.hitFlash / 0.12);
      for (const f of m.vis.flashMats) { f.mat.emissive.setHex(0xffffff); f.mat.emissiveIntensity = k * 0.85; }
      if (m.hitFlash <= 0) for (const f of m.vis.flashMats) { f.mat.emissive.setHex(f.hex); f.mat.emissiveIntensity = f.inten; }
    }
  }
  // Cycle 8 telegraph helpers: lock ring+disc to a world position while
  // the mob keeps moving. Local offset = R_y(-groupRot) * (lock - mob).
  function lockTelegraph(m, lockX, lockZ, progress, color) {
    const rot = m.vis.group.rotation.y;
    const wx = lockX - m.x, wz = lockZ - m.z;
    const cos = Math.cos(-rot), sin = Math.sin(-rot);
    const lx = wx * cos + wz * sin;
    const lz = -wx * sin + wz * cos;
    m.vis.tele.position.set(lx, 0.06, lz);
    m.vis.teleDisc.position.set(lx, 0.045, lz);
    m.vis.teleMat.color.setHex(color || 0xd96c75);
    m.vis.teleMat.opacity = 0.85;
    m.vis.teleDiscMat.color.setHex(color || 0xd96c75);
    m.vis.teleDiscMat.opacity = 0.34;
    m.vis.teleDisc.scale.setScalar(Math.max(0.001, Math.min(1, progress)));
  }
  function hideTelegraph(m) {
    m.vis.teleMat.opacity = 0;
    m.vis.teleDiscMat.opacity = 0;
    m.vis.teleDisc.scale.setScalar(0.001);
    m.vis.tele.position.set(0, 0.06, 0);
    m.vis.teleDisc.position.set(0, 0.045, 0);
    m.vis.teleLaneMat.opacity = 0;
    m.vis.teleLane.scale.set(1, 1, 1);
    if (m.vis.teleFanMat) {
      m.vis.teleFanMat.opacity = 0;
      m.vis.teleFanFillMat.opacity = 0;
      m.vis.teleFanFill.scale.setScalar(0.001);
    }
  }
  function lockLane(m, dirX, dirZ, progress, len, width) {
    // Lane extends from the mob along the locked charge/dash direction.
    // len/width default to the boss-charge lane (10 x 2.4).
    const laneLen = len || 10;
    const rot = m.vis.group.rotation.y;
    const laneAngle = Math.atan2(dirX, dirZ) - rot;
    m.vis.teleLane.rotation.z = laneAngle;
    m.vis.teleLane.scale.set((width || 2.4) / 2.4, laneLen / 10, 1);
    m.vis.teleLane.position.set(Math.sin(laneAngle) * (laneLen / 2), 0.05, Math.cos(laneAngle) * (laneLen / 2));
    m.vis.teleLaneMat.opacity = 0.10 + 0.30 * Math.min(1, progress);
  }
  // Cycle 9 fan telegraph: sector mesh whose arc is rebuilt each frame in
  // mob-local space so the *world* direction stays at the wind-up-start
  // snapshot even though the mob group keeps facing the player. The fill
  // copy scales 0->full radius over the wind-up (same read as the disc).
  // halfAngle may approach PI (boss ring: danger arc = full circle minus
  // the safe gap), so the arc is a custom BufferGeometry, not CircleGeometry.
  const FAN_SEGMENTS = 36;
  function makeFanGeometry() {
    const verts = FAN_SEGMENTS + 2; // center + arc points
    const positions = new Float32Array(verts * 3);
    // Cycle 19: uv so the stripe alphaMap (telegraph pattern) can map.
    const uvs = new Float32Array(verts * 2);
    const index = [];
    for (let i = 0; i < FAN_SEGMENTS; i++) index.push(0, i + 1, i + 2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(index);
    return geo;
  }
  // Cycle 19 accessibility: diagonal-stripe alphaMap so telegraphs read
  // by shape as well as color. Shared texture, created once.
  let teleStripeTex = null;
  function telegraphStripeTexture() {
    if (teleStripeTex) return teleStripeTex;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#fff'; g.lineWidth = 13;
    for (let i = -2; i < 5; i++) {
      g.beginPath(); g.moveTo(i * 24 - 16, 72); g.lineTo(i * 24 + 40, -8); g.stroke();
    }
    teleStripeTex = new THREE.CanvasTexture(c);
    teleStripeTex.wrapS = THREE.RepeatWrapping;
    teleStripeTex.wrapT = THREE.RepeatWrapping;
    teleStripeTex.repeat.set(3, 3);
    return teleStripeTex;
  }
  function teleAlphaMap() {
    return window.KotobaTelePattern ? telegraphStripeTexture() : null;
  }
  function setFanArc(geo, centerAngle, halfAngle, radius) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    pos.setXYZ(0, 0, 0, 0);
    if (uv) uv.setXY(0, 0.5, 0.5);
    for (let i = 0; i <= FAN_SEGMENTS; i++) {
      const a = centerAngle - halfAngle + (i / FAN_SEGMENTS) * halfAngle * 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      pos.setXYZ(i + 1, x, 0, z);
      if (uv) uv.setXY(i + 1, 0.5 + x / (radius * 2), 0.5 + z / (radius * 2));
    }
    pos.needsUpdate = true;
    if (uv) uv.needsUpdate = true;
    geo.computeBoundingSphere();
  }
  function lockFan(m, dirX, dirZ, radius, halfAngle, progress, color) {
    const rot = m.vis.group.rotation.y;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    // World dir -> mob-local dir: inverse of rotation.y (see lockTelegraph).
    const lx = dirX * cos - dirZ * sin;
    const lz = dirX * sin + dirZ * cos;
    setFanArc(m.vis.teleFanGeo, Math.atan2(lz, lx), halfAngle, radius);
    const p = Math.max(0, Math.min(1, progress));
    m.vis.teleFanMat.color.setHex(color || 0xd96c75);
    m.vis.teleFanMat.opacity = 0.16 + 0.14 * p;
    m.vis.teleFanFillMat.color.setHex(color || 0xd96c75);
    m.vis.teleFanFillMat.opacity = 0.36;
    m.vis.teleFanFill.scale.setScalar(Math.max(0.001, p));
  }
  function startDeath(m, color) {
    m.alive = false;
    m.dyingTimer = 0.35;
    m.windup = null;
    m.fanWindup = null;
    hideTelegraph(m);
    m.labelEl.style.display = 'none';
    fxBurst(m.x, 1.0, m.z, color || 0xe9b44c, m.def.isBoss ? 42 : 20, 5.2);
    if (window.KotobaFx) window.KotobaFx.ring(m.x, 0.4, m.z, color || 0xe9b44c, m.def.isBoss ? 7 : 3.6);
  }

  // --- Cycle 9 rare events: golden mob (10%) / kotodama wisp (6%) ---
  // Both reuse the golden flee/despawn machinery (m.golden); the wisp adds
  // m.wisp + a teal tint and guarantees one uncollected word on kill.
  function rareColor(m) { return m && m.wisp ? 0x2dd4bf : 0xe9b44c; }
  // Coarse 8-way direction from the player spawn; north is -z.
  // Deliberately no exact position ping — the dungeon has no minimap.
  function rareDirectionLabel(x, z) {
    const dx = x - SPAWN.x, dz = z - SPAWN.z;
    if (Math.hypot(dx, dz) < 3.5) return '바로 근처';
    const dirs = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
    const idx = Math.round(Math.atan2(dx, -dz) / (Math.PI / 4));
    return dirs[((idx % 8) + 8) % 8];
  }
  function announceRare(mob, kind, baseNameJa) {
    if (!mob) return;
    const dir = rareDirectionLabel(mob.x, mob.z);
    const msg = kind === 'wisp'
      ? `★言霊ウィスプ 출현! ${dir}에서 청록빛이 흔들려요 — 잡으면 새 단어 확정 등록! (18초)`
      : `★ 황금 ${baseNameJa} 출현! ${dir}에서 반짝임이 보여요 — 도망가기 전에 잡으세요! (18초)`;
    // enterFloor's caller shows the floor toast right after we return, so
    // delay past it; the flee timer still has ~17s left at that point.
    setTimeout(() => {
      if (!active || goldenRef !== mob || !mob.alive) return;
      if (window.KotobaGame && window.KotobaGame.showToast) window.KotobaGame.showToast(msg, 3600);
      const S = window.KotobaSound;
      if (S) { if (kind === 'wisp' && S.wisp) S.wisp(); else if (S.golden) S.golden(); }
    }, 1200);
  }
  // Wisp kill reward: register one uncollected word into the FSRS deck.
  // registerWord fires kotoba:new-word, which game.js turns into the
  // new-word collect card. Re-picks if the spawn-time candidate was
  // collected through another path in the meantime.
  function grantWispWord(mob) {
    const Study = window.KotobaStudy;
    if (!mob || !mob.wisp || mob.wispGranted || !Study || !Study.registerWord) return false;
    let entry = mob.wispWord || null;
    if (entry && Study.cardForEntry && Study.cardForEntry(entry)) entry = null;
    if (!entry && Study.pickUncollectedWord) entry = Study.pickUncollectedWord();
    if (!entry) return false;
    const added = Study.registerWord({
      word: entry.word, reading: entry.reading, meaning: entry.meaning, senseKey: entry.senseKey,
      exampleJa: entry.exampleJa, exampleKo: entry.exampleKo,
      source: '言霊ウィスプ (언령 위습)'
    });
    if (added) {
      mob.wispGranted = true;
      if (window.KotobaSound && window.KotobaSound.wisp) window.KotobaSound.wisp();
    }
    return added;
  }

  function makeFloorTexture(biome) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#' + biome.floorColor.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.fillStyle = '#' + biome.accentColor.toString(16).padStart(6, '0');
    ctx.globalAlpha = 0.16;
    const rng = mulberry32(biome.minFloor * 7919 + 17);
    for (let i = 0; i < 90; i++) ctx.fillRect(rng() * 512, rng() * 512, 5, 5);
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.anisotropy = 4;
    return tex;
  }

  function makeLabel(cls, html) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    el.style.display = 'none';
    if (labelLayer) labelLayer.appendChild(el);
    return el;
  }

  function applyTint(root, tint) {
    if (!root || !tint) return;
    const tintColor = new THREE.Color(tint);
    root.traverse((node) => {
      if (!node.isMesh || !node.material) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      const cloned = mats.map((mat) => {
        const c = mat.clone();
        if (c.color) c.color.lerp(tintColor, 0.55);
        if (c.emissive) c.emissive.lerp(tintColor, 0.18);
        return c;
      });
      node.material = Array.isArray(node.material) ? cloned : cloned[0];
    });
  }

  // Cycle 410: telegraph meshes start at opacity 0 but still cost a
  // draw call each (5 per mob). Hide them until a telegraph is live;
  // synced from opacity so every existing show/hide site keeps working.
  function syncTeleVisibility(m) {
    if (!m || !m.vis) return;
    const v = m.vis;
    if (v.tele) v.tele.visible = v.teleMat.opacity > 0.001;
    if (v.teleDisc) v.teleDisc.visible = v.teleDiscMat.opacity > 0.001;
    if (v.teleLane) v.teleLane.visible = v.teleLaneMat.opacity > 0.001;
    if (v.teleFan) v.teleFan.visible = v.teleFanMat.opacity > 0.001;
    if (v.teleFanFill) v.teleFanFill.visible = v.teleFanFillMat.opacity > 0.001;
  }

  function makeMobVisual(def) {
    const group = new THREE.Group();
    const grad = Toon.getToonGradient();

    const fb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.48 * (def.scale || 1), 0),
      new THREE.MeshToonMaterial({ color: def.color || 0x475569, gradientMap: grad })
    );
    fb.position.y = 0.6 * (def.scale || 1);
    group.add(fb);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(def.radius || 0.78, 16),
      new THREE.MeshBasicMaterial({ color: 0x05070e, transparent: true, opacity: 0.42, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);

    const teleMat = new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const teleRadius = def.isBoss ? 3.2 : (['spore_aoe', 'heavy_slam', 'explode', 'frost_zone'].includes(def.behavior) ? 2.6 : def.behavior === 'long_reach' ? 3.4 : 1.5);
    const tele = new THREE.Mesh(new THREE.RingGeometry(0.4, teleRadius, 28), teleMat);
    tele.rotation.x = -Math.PI / 2;
    tele.position.y = 0.06;
    tele.visible = false; // cycle 410
    group.add(tele);
    // Cycle 8: fill disc grows 0->full over the wind-up so the player can
    // read *when* it fires; counter-translated each frame to stay locked
    // to the world position captured at wind-up start (telegraph contract).
    const teleDiscMat = new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, alphaMap: teleAlphaMap() });
    const teleDisc = new THREE.Mesh(new THREE.CircleGeometry(teleRadius, 28), teleDiscMat);
    teleDisc.rotation.x = -Math.PI / 2;
    teleDisc.position.y = 0.045;
    teleDisc.scale.setScalar(0.001);
    teleDisc.visible = false; // cycle 410
    group.add(teleDisc);
    // Charge lane: locked direction rectangle (boss charge / tengu dive path).
    const teleLaneMat = new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, alphaMap: teleAlphaMap() });
    const teleLane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 10), teleLaneMat);
    teleLane.rotation.x = -Math.PI / 2;
    teleLane.position.y = 0.05;
    teleLane.visible = false; // cycle 410
    group.add(teleLane);
    // Cycle 9: fan sector (boss fan/ring, blink_shot) sharing one arc
    // geometry between the full-radius outline and the progress fill.
    const teleFanGeo = makeFanGeometry();
    const teleFanMat = new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, alphaMap: teleAlphaMap() });
    const teleFan = new THREE.Mesh(teleFanGeo, teleFanMat);
    teleFan.position.y = 0.05;
    teleFan.renderOrder = 2;
    teleFan.frustumCulled = false;
    teleFan.visible = false; // cycle 410
    group.add(teleFan);
    const teleFanFillMat = new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, alphaMap: teleAlphaMap() });
    const teleFanFill = new THREE.Mesh(teleFanGeo, teleFanFillMat);
    teleFanFill.position.y = 0.062;
    teleFanFill.renderOrder = 3;
    teleFanFill.frustumCulled = false;
    teleFanFill.scale.setScalar(0.001);
    teleFanFill.visible = false; // cycle 410
    group.add(teleFanFill);

    const modelHolder = new THREE.Group();
    modelHolder.scale.setScalar(def.scale || 1.0);
    group.add(modelHolder);

    // Cycle 311: procedural fox-deity shrine halo for Fushimi 15F boss (0 new GLBs, 3 meshes)
    if (def.behavior === 'boss_inari') {
      const haloRing = new THREE.Mesh(
        track(new THREE.RingGeometry(0.65, 0.82, 20)),
        track(new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }))
      );
      haloRing.position.set(0, 1.35, -0.35);
      const earGeo = track(new THREE.ConeGeometry(0.16, 0.36, 5));
      const earMat = track(new THREE.MeshToonMaterial({ color: 0xc83726, gradientMap: grad }));
      const earL = new THREE.Mesh(earGeo, earMat);
      earL.position.set(-0.26, 1.25, 0.05); earL.rotation.z = 0.25;
      const earR = new THREE.Mesh(earGeo, earMat);
      earR.position.set(0.26, 1.25, 0.05); earR.rotation.z = -0.25;
      modelHolder.add(haloRing, earL, earR);
    } else if (def.behavior === 'boss_daitengu') {
      // Cycle 379: procedural great-tengu wings + gold halo (4 meshes, 0 GLBs)
      const tenguHalo = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.8, 0.1, 8, 20)),
        track(new THREE.MeshBasicMaterial({ color: 0xffd700 }))
      );
      tenguHalo.rotation.x = Math.PI / 2;
      tenguHalo.position.set(0, 0.3, 0);
      const wingGeo = track(new THREE.ConeGeometry(0.34, 1.15, 5));
      const wingMat = track(new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad }));
      const wingL = new THREE.Mesh(wingGeo, wingMat);
      wingL.position.set(-0.62, 1.05, -0.18); wingL.rotation.z = 1.05;
      const wingR = new THREE.Mesh(wingGeo, wingMat);
      wingR.position.set(0.62, 1.05, -0.18); wingR.rotation.z = -1.05;
      const tenguOrb = new THREE.Mesh(
        track(new THREE.OctahedronGeometry(0.2, 0)),
        track(new THREE.MeshBasicMaterial({ color: 0xa7f3c9 }))
      );
      tenguOrb.position.set(0, 1.62, 0);
      modelHolder.add(tenguHalo, wingL, wingR, tenguOrb);
    } else if (def.behavior === 'boss_oodako') {
      // Phase 4: procedural giant neon octopus crown & tentacle ring for Dotonbori 15F boss (3 meshes, 0 GLBs)
      const takoHalo = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.76, 0.11, 8, 18)),
        track(new THREE.MeshBasicMaterial({ color: 0x00d2c8 }))
      );
      takoHalo.rotation.x = Math.PI / 2;
      takoHalo.position.set(0, 0.25, 0);
      const crown = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.32, 0.44, 6)),
        track(new THREE.MeshBasicMaterial({ color: 0xffd700 }))
      );
      crown.position.set(0, 1.48, 0);
      const dome = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.46, 10, 8)),
        track(new THREE.MeshToonMaterial({ color: 0xff4d8d, gradientMap: grad }))
      );
      dome.position.set(0, 1.05, 0);
      modelHolder.add(takoHalo, crown, dome);
    } else if (def.behavior === 'boss_coral_dragon') {
      // Phase 5: procedural turquoise sea halo, twin coral horns & pearl crest for Coral Cave 12F boss (4 meshes, 0 GLBs)
      const seaHalo = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.82, 0.1, 8, 20)),
        track(new THREE.MeshBasicMaterial({ color: 0x00d2d3 }))
      );
      seaHalo.rotation.x = Math.PI / 2;
      seaHalo.position.set(0, 0.28, 0);
      const hornGeo = track(new THREE.ConeGeometry(0.14, 0.54, 6));
      const hornMat = track(new THREE.MeshToonMaterial({ color: 0xff6b81, gradientMap: grad }));
      const hornL = new THREE.Mesh(hornGeo, hornMat);
      hornL.position.set(-0.28, 1.38, 0.05); hornL.rotation.z = 0.34;
      const hornR = new THREE.Mesh(hornGeo, hornMat);
      hornR.position.set(0.28, 1.38, 0.05); hornR.rotation.z = -0.34;
      const pearl = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.22, 8, 7)),
        track(new THREE.MeshBasicMaterial({ color: 0xffd700 }))
      );
      pearl.position.set(0, 1.56, 0.1);
      modelHolder.add(seaHalo, hornL, hornR, pearl);
    } else if (def.behavior === 'boss_ice_queen') {
      // Phase 6: procedural aurora halo, twin frost crystals & ice crown for 15F Snow Goddess Queen (4 meshes, 0 GLBs)
      const auroraHalo = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.84, 0.1, 8, 20)),
        track(new THREE.MeshBasicMaterial({ color: 0x34d399 }))
      );
      auroraHalo.rotation.x = Math.PI / 2;
      auroraHalo.position.set(0, 0.28, 0);
      const crystalGeo = track(new THREE.OctahedronGeometry(0.22, 0));
      const crystalMat = track(new THREE.MeshBasicMaterial({ color: 0x7cc4e8 }));
      const crysL = new THREE.Mesh(crystalGeo, crystalMat);
      crysL.position.set(-0.48, 1.18, 0);
      const crysR = new THREE.Mesh(crystalGeo, crystalMat);
      crysR.position.set(0.48, 1.18, 0);
      const iceCrown = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.32, 0.56, 6)),
        track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }))
      );
      iceCrown.position.set(0, 1.62, 0);
      modelHolder.add(auroraHalo, crysL, crysR, iceCrown);
    }

    const flashMats = [];
    if (fb.material.emissive) flashMats.push({ mat: fb.material, hex: fb.material.emissive.getHex(), inten: 1 });
    if (Assets && def.model) {
      Assets.loadAsset(def.model).then((tpl) => {
        if (!tpl || !group.parent) return;
        fb.visible = false;
        const clone = tpl.clone(true);
        applyTint(clone, def.tint);
        collectFlashMats(clone, flashMats);
        modelHolder.add(clone);
      });
    }

    return { group, modelHolder, tele, teleMat, teleDisc, teleDiscMat, teleLane, teleLaneMat, teleFan, teleFanMat, teleFanFill, teleFanFillMat, teleFanGeo, teleRadius, flashMats };
  }

  function clear(group) {
    active = false;
    if (Toon && Toon.disposeTree) Toon.disposeTree(group);
    while (group.children.length) group.remove(group.children[0]);
    for (const d of disposables) { try { d.dispose(); } catch (e) { /* already gone */ } }
    disposables = [];
    colliders = [];
    healPad = null;
    goldenRef = null;
    lantern = null;
    if (labelLayer && labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);
    labelLayer = null;
    roomGroup = null;
    mobs = [];
    breakables = [];
    projectiles = [];
    lootOrbs = [];
    frostZones = [];
    lastPlayerPos = null;
    ladder = null;
    chest = null;
    eventShrine = null;
    clearedRooms = new Set();
    trapState = null;
    doorState = null;
    elevatorPad = null;
    exitPad = null;
    bossRef = null;
    layout = null;
  }

  function spawnLadderAt(x, z) {
    if (ladder || !roomGroup) return;
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    if (Assets) {
      Assets.mount('dng_ladder', holder, { y: 0, scale: 1.15 });
    } else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 1.1), new THREE.MeshBasicMaterial({ color: 0x8fc79b }));
      m.position.y = 0.1;
      holder.add(m);
    }
    addBeacon(holder, 0x8fc79b);
    roomGroup.add(holder);
    const dDef = getDungeonDef(currentDungeonId);
    const nextFloor = currentFloor + 1;
    const isFinalFloor = currentFloor >= dDef.floorCount;
    const exitLabel = isFinalFloor
      ? (currentDungeonId === 'shibuya' ? '최종 보스방 입구' : `${dDef.name.shortKo} 제패 출구`)
      : `${nextFloor}층 계단 발견!`;
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge done',
      `<span class="nb-ico">${ico('chevron')}</span><span class="nb-name">${exitLabel}</span>`
    );
    labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'dungeon_ladder', dungeonId: currentDungeonId, nextFloor, x, z });
      }
    });
    ladder = { x, z, holder, labelEl };
  }

  function spawnChestAt(x, z, special) {
    if (chest || !roomGroup) return;
    // Cycle 12: chest pays out once per floor per day. Cycle 297: the
    // chest still renders after claiming (opened look) so players can
    // see it exists on every floor instead of it vanishing.
    const claimed = !!(window.KotobaRpg && window.KotobaRpg.isChestClaimedToday
      && window.KotobaRpg.isChestClaimedToday(currentFloor, currentDungeonId));
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    if (Assets) {
      Assets.mount('dng_chest', holder, { y: 0, scale: 1.15 });
    } else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.7), new THREE.MeshBasicMaterial({ color: 0xffca28 }));
      m.position.y = 0.35;
      holder.add(m);
    }
    if (!claimed) addBeacon(holder, 0xffd166);
    roomGroup.add(holder);
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge',
      `<span class="nb-ico">${ico('gift')}</span><span class="nb-name">${special ? '특별 보물상자' : '잠긴 보물상자'}</span><span class="nb-title">퀴즈 해금</span>`
    );
    labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (chest && !chest.opened && window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'dungeon_chest', special: chest.special, x: chest.x, z: chest.z });
      }
    });
    chest = { x, z, holder, labelEl, opened: claimed, special: !!special };
  }


  // Cycle 358 (G9): the layout's event room was only a label — mobs and
  // props, no event. It now holds a kotodama shrine: one quiz for a
  // heal + yen blessing, once per floor per day (farmLog.events).
  function spawnEventShrineAt(x, z) {
    if (eventShrine || !roomGroup) return;
    const claimed = !!(window.KotobaRpg && window.KotobaRpg.isEventShrineClaimedToday
      && window.KotobaRpg.isEventShrineClaimedToday(currentFloor, currentDungeonId));
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 0.95, 0.5, 8)),
      track(new THREE.MeshBasicMaterial({ color: 0x5b4a8a })));
    base.position.y = 0.25;
    const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.42, 12, 10)),
      track(new THREE.MeshBasicMaterial({ color: claimed ? 0x8a8a9a : 0x2dd4bf })));
    orb.position.y = 1.15;
    holder.add(base, orb);
    if (!claimed) addBeacon(holder, 0x2dd4bf);
    roomGroup.add(holder);
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge',
      `<span class="nb-ico">${ico('gift')}</span><span class="nb-name">언령 제단 言霊の祠</span><span class="nb-title">${claimed ? '오늘의 축복 완료' : '퀴즈 1문제 · HP 30% 회복 + 보상'}</span>`
    );
    labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (eventShrine && !eventShrine.used && window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'dungeon_event_shrine', dungeonId: currentDungeonId, x: eventShrine.x, z: eventShrine.z });
      }
    });
    eventShrine = { x, z, holder, labelEl, used: claimed };
  }

  function spawnTrapRoom(room) {
    if (!room || trapState || !roomGroup) return;
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const plates = trapPlatePositions(room).map((pos) => {
      const holder = new THREE.Group();
      holder.position.set(pos.x, 0, pos.z);
      const plate = new THREE.Mesh(track(new THREE.CylinderGeometry(1.12, 1.24, 0.12, 8)),
        track(new THREE.MeshBasicMaterial({ color: 0x4a3436 })));
      plate.position.y = 0.06;
      const ringMat = track(new THREE.MeshBasicMaterial({
        color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.35
      }));
      const ring = new THREE.Mesh(track(new THREE.RingGeometry(1.2, 1.38, 24)), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.14;
      const spikes = new THREE.Group();
      const spikeMat = track(new THREE.MeshBasicMaterial({ color: 0xd7dde8 }));
      [[0, 0], [-0.52, -0.38], [0.52, -0.38], [-0.52, 0.42], [0.52, 0.42], [0, -0.62], [0, 0.68]].forEach(([sx, sz]) => {
        const spike = new THREE.Mesh(track(new THREE.ConeGeometry(0.16, 0.85, 6)), spikeMat);
        spike.position.set(sx, 0.42, sz);
        spikes.add(spike);
      });
      spikes.position.y = -0.72;
      holder.add(plate, ring, spikes);
      roomGroup.add(holder);
      return { x: pos.x, z: pos.z, offset: pos.offset, holder, ringMat, spikes, lastHitCycle: -1 };
    });
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge',
      `<span class="nb-ico">${ico('bolt')}</span><span class="nb-name">罠の部屋</span><span class="nb-title">가시 함정방 · 붉어지면 발판에서 벗어나라</span>`
    );
    trapState = { roomId: room.id, x: room.wx, z: room.wz, plates, labelEl, elapsed: 0 };
  }

  function refreshMobLabel(m) {
    if (!m.labelEl) return;
    m.labelEl.innerHTML = `<span class="nb-name">${m.def.nameJa}</span><span class="nb-title">弱:${m.weakEl.kanji} · HP ${Math.max(0, Math.ceil(m.hp))}</span>`;
  }

  function spawnDungeonMob(mobId, mx, mz, opts) {
    const o = opts || {};
    const baseDef = o.defOverride || getMonsterDef(mobId, currentDungeonId);
    if (!baseDef || !roomGroup) return null;
    // Clone before scaling ATK: MONSTERS defs are shared, so writing atk
    // back would compound on every re-entry.
    const atkScale = 1 + (currentFloor - 1) * (BAL.ATK_SCALE_PER_FLOOR || 0.03);
    // Cycle 44: NG+ enemy strengthening multiplies floor scaling.
    const ng = window.KotobaRpg && window.KotobaRpg.getEnemyScale
      ? window.KotobaRpg.getEnemyScale() : { hpMult: 1, atkMult: 1 };
    const def = Object.assign({}, baseDef, { atk: Math.round(baseDef.atk * atkScale * ng.atkMult) });
    const scaleMult = o.scaleMult != null ? o.scaleMult : 1 + (currentFloor - 1) * 0.055;
    const maxHp = Math.max(1, Math.round(def.hp * scaleMult * (BAL.NORMAL_HP_MULT || 1.9) * (o.hpMult || 1) * ng.hpMult));
    const vis = makeMobVisual(def);
    vis.group.position.set(mx, 0, mz);
    roomGroup.add(vis.group);
    const weakEl = window.KotobaData.elements.find((e) => e.id === def.weak) || window.KotobaData.elements[0];
    const labelEl = makeLabel(
      'world-marker npc-bubble anime',
      `<span class="nb-name">${def.nameJa}</span><span class="nb-title">弱:${weakEl.kanji} · HP ${maxHp}</span>`
    );
    const mob = {
      id: 'dmob_' + (mobSeq++),
      mobId,
      def,
      weakEl,
      x: mx, z: mz,
      hp: maxHp,
      maxHp,
      alive: true,
      atkCd: 1.4 + Math.random() * 1.2,
      specialCd: 2.4 + Math.random() * 2.0,
      teleTimer: 0,
      stunTimer: 0,
      staggeredTimer: 0,
      stagger: 0,
      phase: Math.random() * Math.PI * 2,
      aiState: 'chase',
      aiTimer: 1.2 + Math.random() * 1.6,
      dashVx: 0, dashVz: 0,
      targetX: mx, targetZ: mz,
      burstLeft: 0, burstTimer: 0,
      healCd: 2.2, summonCd: 4.5,
      ownerId: o.ownerId || null,
      airY: null,
      homeX: mx, homeZ: mz,
      roomId: o.roomId != null ? o.roomId : roomAt(mx, mz),
      aggro: false,
      spawnTimer: o.instant ? 0 : 0.6,
      hitFlash: 0,
      breakGauge: 0,
      kbVx: 0, kbVz: 0,
      dyingTimer: 0,
      golden: !!o.golden,
      wisp: !!o.wisp,
      wispWord: o.wispWord || null,
      wispGranted: false,
      fleeTimer: o.golden ? 18 : 0,
      vis,
      labelEl
    };
    mobs.push(mob);
    return mob;
  }


  // --- Cycle 4 room dressing: 3 templates + biome prop sets (instanced) ---
  const PROP_SETS = {
    subway: [
      { geo: 'crate', colors: [0x8a6a42, 0x6b543a, 0x9c7a4d] },
      { geo: 'barrel', colors: [0x7a4a2b, 0x54677a, 0x8c5a33] },
      { geo: 'cone', colors: [0xe86a17, 0xd9550d] },
      { geo: 'sign', colors: [0x1f6f8b, 0x27567a, 0x3a7ca5] },
      { geo: 'pipe', colors: [0x5b6b7a, 0x475569] }
    ],
    moss: [
      { geo: 'shroom', colors: [0x3fae6a, 0x57c785, 0x2e8b57] },
      { geo: 'rock', colors: [0x5a6b5e, 0x47584c, 0x6b7f6e] },
      { geo: 'fern', colors: [0x2f9e5f, 0x47b873] },
      { geo: 'orb', colors: [0xa7f3c9, 0x7de8a8] },
      { geo: 'log', colors: [0x6b4a2f, 0x7d5a3a] }
    ],
    shrine: [
      { geo: 'lanternBox', colors: [0x8d8d99, 0x7a7a88] },
      { geo: 'post', colors: [0xb91c2e, 0x9f1239] },
      { geo: 'rock', colors: [0x6e6259, 0x5c524a] },
      { geo: 'charm', colors: [0xf5f0e6, 0xfbcfe8] },
      { geo: 'crate', colors: [0x7c5a36, 0x8a6a42] }
    ],
    archive: [
      { geo: 'shelf', colors: [0x3b2f5e, 0x2e2450, 0x463a6e] },
      { geo: 'books', colors: [0x7c3aed, 0xdb2777, 0x0891b2, 0xd97706] },
      { geo: 'scroll', colors: [0xf5f0e6, 0xe7e0cf] },
      { geo: 'orb', colors: [0x9be7ff, 0xc4b5fd] },
      { geo: 'crate', colors: [0x4a3b63, 0x3b2f52] }
    ],
    sumida_channel: [
      { geo: 'pipe', colors: [0x1f6f8b, 0x27567a, 0x3a7ca5] },
      { geo: 'orb', colors: [0x38bdf8, 0x5eead4, 0x7dd3fc] },
      { geo: 'rock', colors: [0x3d5a5a, 0x2f4a4a] },
      { geo: 'fern', colors: [0x2f9e6e, 0x47b873] },
      { geo: 'barrel', colors: [0x6b4a2f, 0x7d5a3a] }
    ],
    sumida_lantern: [
      { geo: 'lanternBox', colors: [0xd94826, 0xffb36b, 0xfde047] },
      { geo: 'foxFireOrb', colors: [0xff9e5e, 0xfde047] },
      { geo: 'crate', colors: [0x5c4632, 0x6e5540] },
      { geo: 'pipe', colors: [0x334155, 0x475569] },
      { geo: 'charm', colors: [0xfef3c7, 0xfca5a5] }
    ],
    sumida_shrine: [
      { geo: 'toriiMini', colors: [0xc83726, 0xb91c1c] },
      { geo: 'lanternStone', colors: [0x9ca3af, 0xa8a29e] },
      { geo: 'offerBox', colors: [0x7c4a2d, 0x5c3721] },
      { geo: 'foxFireOrb', colors: [0xffd700, 0x38bdf8] },
      { geo: 'charm', colors: [0xf5f0e6, 0xfbcfe8] }
    ],
    meiji_forest: [
      { geo: 'fern', colors: [0x2f9e5f, 0x47b873, 0x8ee3c8] },
      { geo: 'lanternStone', colors: [0x9ca3af, 0xa8a29e] },
      { geo: 'rock', colors: [0x3d5a4a, 0x2f4a3a] },
      { geo: 'orb', colors: [0xa7f3c9, 0xfde68a] },
      { geo: 'log', colors: [0x6b4a2f, 0x7d5a3a] }
    ],
    meiji_fashion: [
      { geo: 'lanternBox', colors: [0xf472b6, 0xf9a8d4, 0x67e8f9] },
      { geo: 'sign', colors: [0xff4d8d, 0x8ee3c8, 0xfde68a] },
      { geo: 'crate', colors: [0x5c4632, 0x6e5540] },
      { geo: 'charm', colors: [0xfef3c7, 0xfbcfe8] },
      { geo: 'foxFireOrb', colors: [0xff9ecb, 0xfde68a] }
    ],
    meiji_sanctum: [
      { geo: 'toriiMini', colors: [0x62452b, 0x4a3520] },
      { geo: 'lanternStone', colors: [0x9ca3af, 0xa8a29e] },
      { geo: 'offerBox', colors: [0x7c4a2d, 0x5c3721] },
      { geo: 'foxFireOrb', colors: [0xffd700, 0xa7f3c9] },
      { geo: 'charm', colors: [0xf5f0e6, 0xfbcfe8] }
    ],
    fushimi_torii: [
      { geo: 'toriiMini', colors: [0xc83726, 0xb91c1c, 0xd94826] },
      { geo: 'lanternStone', colors: [0x9ca3af, 0xa8a29e] },
      { geo: 'foxStatue', colors: [0xd6d3d1, 0xa8a29e, 0xe7e5e4] },
      { geo: 'sakeBarrel', colors: [0xf5f0e6, 0xe7d8b9, 0xd4a373] },
      { geo: 'charm', colors: [0xfef3c7, 0xfca5a5] }
    ],
    fushimi_lantern: [
      { geo: 'lanternStone', colors: [0x9ca3af, 0x78716c] },
      { geo: 'foxFireOrb', colors: [0xff9e5e, 0xfde047, 0xff6b2b] },
      { geo: 'toriiMini', colors: [0xb91c1c, 0x991b1b] },
      { geo: 'emaRack', colors: [0xb48454, 0x9c6644] },
      { geo: 'rock', colors: [0x5c6b58, 0x4b5949] }
    ],
    fushimi_sanctum: [
      { geo: 'toriiMini', colors: [0xd9381e, 0xb91c1c] },
      { geo: 'foxStatue', colors: [0xf5f5f4, 0xfde68a] },
      { geo: 'foxFireOrb', colors: [0xffd700, 0xff8c42] },
      { geo: 'offerBox', colors: [0x7c4a2d, 0x5c3721] },
      { geo: 'lanternStone', colors: [0xa8a29e, 0x8c857d] }
    ],
    dotonbori_arcade: [
      { geo: 'sign', colors: [0xff4d8d, 0xff7a2f, 0x00d2c8] },
      { geo: 'lanternBox', colors: [0xff5ca8, 0xff7a2f, 0xfde047] },
      { geo: 'crate', colors: [0x4c2d4a, 0x6b3a54] },
      { geo: 'barrel', colors: [0xd97706, 0xb45309] },
      { geo: 'cone', colors: [0xff7a2f, 0xf43f5e] }
    ],
    dotonbori_canal: [
      { geo: 'pipe', colors: [0x0f766e, 0x155e75, 0x334155] },
      { geo: 'orb', colors: [0x00d2c8, 0x5eead4, 0xff4d8d] },
      { geo: 'barrel', colors: [0x334155, 0x475569] },
      { geo: 'sign', colors: [0x00d2c8, 0xff7a2f] },
      { geo: 'crate', colors: [0x1e3a4c, 0x264653] }
    ],
    dotonbori_vault: [
      { geo: 'sign', colors: [0xff4d8d, 0xffd700, 0x00d2c8] },
      { geo: 'foxFireOrb', colors: [0xff4d8d, 0x00d2c8, 0xffd700] },
      { geo: 'post', colors: [0x9d174d, 0x701a75] },
      { geo: 'lanternBox', colors: [0xff7a2f, 0xff4d8d] },
      { geo: 'sakeBarrel', colors: [0xfde68a, 0xf97316] }
    ],
    okinawa_reef: [
      { geo: 'rock', colors: [0xff6b81, 0xfb7185, 0x00b8c8] },
      { geo: 'orb', colors: [0x5eead4, 0x38bdf8, 0xfde047] },
      { geo: 'fern', colors: [0x14b8a6, 0x2dd4bf] },
      { geo: 'shroom', colors: [0xff8fab, 0xf43f5e] },
      { geo: 'barrel', colors: [0xc89666, 0x9c6b43] }
    ],
    okinawa_tide: [
      { geo: 'orb', colors: [0x00d2d3, 0x38bdf8, 0xff6b81] },
      { geo: 'rock', colors: [0x165e7a, 0x1e40af, 0x00b8c8] },
      { geo: 'pipe', colors: [0x0f766e, 0x0e7490] },
      { geo: 'fern', colors: [0x06b6d4, 0x22d3ee] },
      { geo: 'crate', colors: [0x1e3a5f, 0x155e75] }
    ],
    okinawa_ryugu: [
      { geo: 'foxFireOrb', colors: [0x00d2d3, 0xff6b81, 0xffd700] },
      { geo: 'rock', colors: [0x452b6b, 0x9d174d, 0x00b8c8] },
      { geo: 'lanternStone', colors: [0x5eead4, 0xffd700] },
      { geo: 'post', colors: [0xc92a2a, 0x00b8c8] },
      { geo: 'offerBox', colors: [0x9d174d, 0x0e7490] }
    ],
    sapporo_frost: [
      { geo: 'rock', colors: [0xe0f2fe, 0xbae6fd, 0x7cc4e8] },
      { geo: 'cone', colors: [0x7cc4e8, 0x38bdf8, 0xf4f9fd] },
      { geo: 'lanternStone', colors: [0xdbeafe, 0xf6a84c] },
      { geo: 'orb', colors: [0xbae6fd, 0x7dd3fc] },
      { geo: 'log', colors: [0x6b4c35, 0x8b5a2b] }
    ],
    sapporo_glacier: [
      { geo: 'cone', colors: [0x38bdf8, 0x0284c7, 0x67e8f9] },
      { geo: 'rock', colors: [0x1e3a5f, 0x0ea5e9, 0x7cc4e8] },
      { geo: 'orb', colors: [0x67e8f9, 0x93c5fd, 0xc4b5fd] },
      { geo: 'post', colors: [0x1e3a5f, 0x38bdf8] },
      { geo: 'crate', colors: [0x1e293b, 0x334155] }
    ],
    sapporo_aurora: [
      { geo: 'foxFireOrb', colors: [0x34d399, 0x818cf8, 0x67e8f9] },
      { geo: 'cone', colors: [0x7cc4e8, 0xa78bfa, 0x34d399] },
      { geo: 'lanternStone', colors: [0xbae6fd, 0xfef08a] },
      { geo: 'post', colors: [0x312e81, 0x38bdf8] },
      { geo: 'rock', colors: [0x1e293b, 0x3730a3] }
    ]
  };
  // Cycle 406 (user feedback): room props were single primitives —
  // bare cones and dodecahedron "rocks" scattered along the walls
  // read as placeholder geometry and dragged the whole dungeon
  // down. Every prop kind is now a small multi-part relic assembly
  // in the Diablo vein: lathe-turned urns and goblets, reliquary
  // chests with gold clasps, stone lanterns with glowing fireboxes,
  // crystal clusters, stele tablets, banner posts, fox statues.
  // Parts are instanced per type exactly like before, so a floor
  // costs ~5 types x 3-5 parts of draw calls however many props it
  // dresses, and destructible props hide every part at once.
  // Part tuple: [geo, x,y,z, rx,ry,rz, sx,sy,sz, shade]
  // shade: 0 base, 1 dark, 2 light, 3 gold, 4 glow, 5 paper,
  //        6 wood, 7 stone, 8 vermilion.
  const PROP_PARTS = {
    // Reliquary chest: body, stepped lid, gold bands + clasp.
    crate: [
      ['box', 0, 0.34, 0, 0, 0, 0, 0.92, 0.68, 0.66, 0],
      ['box', 0, 0.76, 0, 0, 0, 0, 0.98, 0.18, 0.72, 1],
      ['box', 0, 0.9, 0, 0, 0, 0, 0.8, 0.12, 0.58, 0],
      ['box', 0, 0.58, 0.35, 0, 0, 0, 0.16, 0.3, 0.05, 3],
      ['box', -0.32, 0.58, 0, 0, 0, 0, 0.07, 0.86, 0.7, 3],
      ['box', 0.32, 0.58, 0, 0, 0, 0, 0.07, 0.86, 0.7, 3]
    ],
    // Sealed urn: lathe body, rope band, lid + knob, twin handles.
    barrel: [
      ['urn', 0, 0, 0, 0, 0, 0, 0.95, 1.05, 0.95, 0],
      ['torus', 0, 0.62, 0, Math.PI / 2, 0, 0, 0.86, 0.86, 0.86, 6],
      ['cyl', 0, 1.08, 0, 0, 0, 0, 0.62, 0.09, 0.62, 1],
      ['sphere', 0, 1.2, 0, 0, 0, 0, 0.2, 0.2, 0.2, 3],
      ['torus', -0.48, 0.78, 0, 0, 0, 0.5, 0.34, 0.34, 0.34, 1],
      ['torus', 0.48, 0.78, 0, 0, 0, -0.5, 0.34, 0.34, 0.34, 1]
    ],
    // Brazier: stemmed bowl, rim ring, living flame.
    cone: [
      ['brazier', 0, 0, 0, 0, 0, 0, 1.05, 1.0, 1.05, 7],
      ['torus', 0, 0.98, 0, Math.PI / 2, 0, 0, 0.95, 0.95, 0.95, 3],
      ['octa', 0, 1.28, 0, 0, 0.4, 0, 0.42, 0.85, 0.42, 4],
      ['octa', 0.12, 1.12, 0.08, 0.3, 0, -0.35, 0.26, 0.5, 0.26, 4]
    ],
    // Stele tablet: slab, cap stone, glowing glyph plate, plinth.
    sign: [
      ['box', 0, 0.78, 0, 0, 0, 0, 0.78, 1.35, 0.16, 7],
      ['box', 0, 1.52, 0, 0, 0, 0, 0.95, 0.16, 0.3, 1],
      ['box', 0, 0.92, 0.1, 0, 0, 0, 0.44, 0.8, 0.04, 4],
      ['box', 0, 0.09, 0, 0, 0, 0, 0.95, 0.18, 0.5, 1],
      ['box', 0, 0.3, 0.1, 0, 0, 0, 0.5, 0.07, 0.04, 3]
    ],
    // Fallen column: fluted shaft, capital, broken ring drum.
    pipe: [
      ['cyl', 0, 0.3, 0, 0, 0, Math.PI / 2, 0.62, 1.7, 0.62, 7],
      ['box', 0.95, 0.32, 0, 0, 0.3, 0, 0.55, 0.64, 0.7, 1],
      ['torus', -0.55, 0.3, 0, 0, Math.PI / 2, 0, 0.66, 0.66, 0.66, 2],
      ['torus', 0.35, 0.3, 0, 0, Math.PI / 2, 0, 0.66, 0.66, 0.66, 2]
    ],
    // Mushroom cluster: stems, spotted caps, a small sibling.
    shroom: [
      ['cyl', 0, 0.32, 0, 0, 0, 0.08, 0.34, 0.65, 0.34, 5],
      ['sphere', 0, 0.72, 0, 0, 0, 0, 1.05, 0.55, 1.05, 0],
      ['cyl', 0.42, 0.2, 0.25, 0, 0, -0.15, 0.22, 0.4, 0.22, 5],
      ['sphere', 0.48, 0.46, 0.28, 0, 0, 0, 0.62, 0.36, 0.62, 2],
      ['sphere', -0.2, 0.95, 0.18, 0, 0, 0, 0.18, 0.1, 0.18, 5],
      ['sphere', 0.25, 0.88, -0.15, 0, 0, 0, 0.14, 0.08, 0.14, 5]
    ],
    // Crystal cluster relic: tilted shards on a cut-stone base,
    // glowing heart shard. (Was a bare dodecahedron "rock".)
    rock: [
      ['dodeca', 0, 0.16, 0, 0, 0.6, 0, 1.15, 0.45, 1.15, 7],
      ['octa', 0, 0.78, 0, 0, 0.3, 0.12, 0.55, 1.35, 0.55, 0],
      ['octa', -0.38, 0.52, 0.15, 0.2, 0, 0.55, 0.38, 0.95, 0.38, 2],
      ['octa', 0.4, 0.46, -0.1, -0.15, 0, -0.6, 0.34, 0.8, 0.34, 1],
      ['octa', 0.05, 0.95, 0.22, 0, 0.8, -0.2, 0.22, 0.55, 0.22, 4]
    ],
    // Potted fern in a lathe planter with foliage orbs.
    fern: [
      ['urn', 0, 0, 0, 0, 0, 0, 0.8, 0.62, 0.8, 0],
      ['torus', 0, 0.58, 0, Math.PI / 2, 0, 0, 0.62, 0.62, 0.62, 3],
      ['sphere', 0, 1.05, 0, 0, 0, 0, 0.95, 0.8, 0.95, 2],
      ['sphere', -0.38, 0.85, 0.2, 0, 0, 0, 0.6, 0.55, 0.6, 0],
      ['sphere', 0.4, 0.9, -0.15, 0, 0, 0, 0.65, 0.6, 0.65, 0],
      ['cone', 0, 1.45, 0, 0, 0, 0.15, 0.4, 0.7, 0.4, 2]
    ],
    // Crystal ball on a goblet stand with a gold ring.
    orb: [
      ['stand', 0, 0, 0, 0, 0, 0, 0.85, 0.85, 0.85, 3],
      ['sphere', 0, 1.12, 0, 0, 0, 0, 0.72, 0.72, 0.72, 4],
      ['torus', 0, 0.86, 0, Math.PI / 2, 0, 0, 0.62, 0.62, 0.62, 3],
      ['octa', 0, 1.12, 0, 0, 0.5, 0, 0.3, 0.42, 0.3, 2]
    ],
    // Fallen log: bark shaft, pale cut face, shelf mushrooms.
    log: [
      ['cyl', 0, 0.3, 0, 0, 0, Math.PI / 2, 0.6, 1.8, 0.6, 6],
      ['cyl', 0.92, 0.3, 0, 0, 0, Math.PI / 2, 0.52, 0.06, 0.52, 5],
      ['torus', 0.4, 0.3, 0, 0, Math.PI / 2, 0, 0.64, 0.64, 0.64, 1],
      ['sphere', -0.3, 0.62, 0.22, 0, 0, 0, 0.42, 0.2, 0.42, 0],
      ['sphere', 0.15, 0.66, -0.2, 0, 0, 0, 0.34, 0.16, 0.34, 2]
    ],
    // Stone lantern: plinth, pillar, glowing firebox, roof, jewel.
    lanternBox: [
      ['box', 0, 0.1, 0, 0, 0, 0, 0.72, 0.2, 0.72, 7],
      ['cyl', 0, 0.55, 0, 0, 0, 0, 0.3, 0.72, 0.3, 7],
      ['box', 0, 1.05, 0, 0, 0, 0, 0.58, 0.5, 0.58, 0],
      ['box', 0, 1.05, 0, 0, 0, 0, 0.42, 0.36, 0.62, 4],
      ['cone', 0, 1.48, 0, 0, Math.PI / 4, 0, 1.05, 0.42, 1.05, 1],
      ['sphere', 0, 1.78, 0, 0, 0, 0, 0.2, 0.24, 0.2, 3]
    ],
    // Banner post: pole, crossbar, hanging cloth, gold finial.
    post: [
      ['cyl', 0, 0.95, 0, 0, 0, 0, 0.18, 1.9, 0.18, 6],
      ['cyl', 0, 1.72, 0, 0, 0, Math.PI / 2, 0.1, 1.0, 0.1, 6],
      ['box', 0, 1.18, 0.02, 0, 0, 0, 0.72, 1.0, 0.05, 0],
      ['box', 0, 1.18, 0.06, 0, 0, 0, 0.4, 0.55, 0.03, 5],
      ['sphere', 0, 1.98, 0, 0, 0, 0, 0.18, 0.22, 0.18, 3],
      ['box', 0, 0.08, 0, 0, 0, 0, 0.6, 0.16, 0.6, 7]
    ],
    // Talisman stand: post, paper charm, vermilion seal, tassel.
    charm: [
      ['cyl', 0, 0.6, 0, 0, 0, 0, 0.12, 1.2, 0.12, 6],
      ['box', 0, 1.05, 0.05, 0, 0, 0.04, 0.52, 0.95, 0.04, 5],
      ['box', 0, 1.22, 0.09, 0, 0, 0.04, 0.3, 0.42, 0.03, 0],
      ['box', 0, 0.78, 0.09, 0, 0, 0.04, 0.2, 0.2, 0.03, 8],
      ['cone', 0, 0.42, 0.05, Math.PI, 0, 0, 0.22, 0.4, 0.22, 8],
      ['box', 0, 0.06, 0, 0, 0, 0, 0.55, 0.12, 0.55, 7]
    ],
    // Bookshelf: frame, two shelves, tome rows, leaning scroll jar.
    shelf: [
      ['box', 0, 0.9, -0.18, 0, 0, 0, 1.25, 1.8, 0.1, 1],
      ['box', -0.6, 0.9, 0, 0, 0, 0, 0.1, 1.8, 0.5, 0],
      ['box', 0.6, 0.9, 0, 0, 0, 0, 0.1, 1.8, 0.5, 0],
      ['box', 0, 1.82, 0, 0, 0, 0, 1.35, 0.12, 0.56, 1],
      ['box', 0, 0.95, 0, 0, 0, 0, 1.15, 0.08, 0.48, 0],
      ['box', -0.28, 1.32, 0.02, 0, 0, 0, 0.55, 0.66, 0.34, 2],
      ['box', 0.3, 1.3, 0.02, 0, 0, 0.06, 0.42, 0.6, 0.34, 8],
      ['box', -0.25, 0.48, 0.02, 0, 0, -0.05, 0.6, 0.62, 0.34, 3],
      ['urn', 0.38, 0.16, 0.05, 0, 0, 0, 0.42, 0.55, 0.42, 5]
    ],
    // Stack of tomes with a gold clasp and a candle stub.
    books: [
      ['box', 0, 0.14, 0, 0, 0.15, 0, 0.85, 0.28, 0.62, 0],
      ['box', 0.03, 0.42, 0, 0, -0.2, 0, 0.74, 0.26, 0.55, 8],
      ['box', -0.02, 0.68, 0, 0, 0.35, 0, 0.62, 0.24, 0.48, 2],
      ['box', 0.3, 0.42, 0.3, 0, -0.2, 0, 0.1, 0.3, 0.06, 3],
      ['cyl', -0.42, 0.72, 0.25, 0, 0, 0, 0.16, 0.34, 0.16, 5],
      ['octa', -0.42, 1.0, 0.25, 0, 0.4, 0, 0.12, 0.26, 0.12, 4]
    ],
    // Scroll bundle in a bronze tube with ribbon ties.
    scroll: [
      ['cyl', 0, 0.42, 0, 0, 0, 0.1, 0.55, 0.85, 0.55, 3],
      ['cyl', -0.14, 0.95, 0.08, 0.15, 0, 0.22, 0.2, 0.85, 0.2, 5],
      ['cyl', 0.16, 1.0, -0.06, -0.12, 0, -0.18, 0.18, 0.95, 0.18, 5],
      ['cyl', 0.02, 0.9, 0.18, 0.3, 0, 0.05, 0.16, 0.7, 0.16, 2],
      ['torus', 0, 0.62, 0, Math.PI / 2, 0, 0, 0.58, 0.58, 0.58, 8],
      ['sphere', -0.28, 1.38, 0.16, 0, 0, 0, 0.14, 0.14, 0.14, 6]
    ],
    // Mini torii: twin pillars, double lintel, centre plaque.
    toriiMini: [
      ['cyl', -0.52, 0.85, 0, 0, 0, 0.04, 0.24, 1.7, 0.24, 0],
      ['cyl', 0.52, 0.85, 0, 0, 0, -0.04, 0.24, 1.7, 0.24, 0],
      ['box', 0, 1.78, 0, 0, 0, 0, 1.7, 0.2, 0.3, 0],
      ['box', 0, 1.92, 0, 0, 0, 0, 1.85, 0.1, 0.36, 1],
      ['box', 0, 1.38, 0, 0, 0, 0, 1.3, 0.14, 0.2, 0],
      ['box', 0, 1.58, 0.02, 0, 0, 0, 0.2, 0.42, 0.1, 3],
      ['box', -0.52, 0.07, 0, 0, 0, 0, 0.42, 0.14, 0.42, 7],
      ['box', 0.52, 0.07, 0, 0, 0, 0, 0.42, 0.14, 0.42, 7]
    ],
    // Weathered stone lantern (taller, mossier twin of lanternBox).
    lanternStone: [
      ['box', 0, 0.12, 0, 0, 0.3, 0, 0.8, 0.24, 0.8, 7],
      ['cyl', 0, 0.62, 0, 0, 0, 0, 0.34, 0.8, 0.34, 1],
      ['box', 0, 1.18, 0, 0, 0.2, 0, 0.62, 0.52, 0.62, 0],
      ['box', 0, 1.18, 0, 0, 0.2, 0, 0.44, 0.38, 0.66, 4],
      ['cone', 0, 1.66, 0, 0, Math.PI / 4 + 0.2, 0, 1.15, 0.46, 1.15, 7],
      ['octa', 0, 2.0, 0, 0, 0.4, 0, 0.2, 0.3, 0.2, 2]
    ],
    // Fox statue on a pedestal: body, head, ears, sweeping tail.
    foxStatue: [
      ['box', 0, 0.22, 0, 0, 0, 0, 0.85, 0.44, 0.85, 7],
      ['box', 0, 0.5, 0, 0, 0, 0, 0.7, 0.14, 0.7, 1],
      ['urn', 0, 0.55, -0.05, 0, 0, 0, 0.72, 0.95, 0.72, 0],
      ['sphere', 0, 1.62, 0.08, 0, 0, 0, 0.48, 0.44, 0.5, 0],
      ['cone', 0, 1.52, 0.42, Math.PI / 2.4, 0, 0, 0.24, 0.42, 0.24, 2],
      ['cone', -0.18, 1.92, 0, 0, 0, 0.25, 0.18, 0.42, 0.18, 0],
      ['cone', 0.18, 1.92, 0, 0, 0, -0.25, 0.18, 0.42, 0.18, 0],
      ['cone', 0.3, 0.95, -0.42, -0.7, 0, -0.5, 0.42, 1.05, 0.42, 2],
      ['torus', 0, 1.38, 0.1, Math.PI / 2.6, 0, 0, 0.42, 0.42, 0.42, 8]
    ],
    // Sake barrel: bulged lathe, rope rings, lid, paper label.
    sakeBarrel: [
      ['urn', 0, 0, 0, 0, 0, 0, 1.0, 1.0, 1.0, 0],
      ['torus', 0, 0.3, 0, Math.PI / 2, 0, 0, 0.94, 0.94, 0.94, 6],
      ['torus', 0, 0.72, 0, Math.PI / 2, 0, 0, 0.9, 0.9, 0.9, 6],
      ['cyl', 0, 1.02, 0, 0, 0, 0, 0.66, 0.08, 0.66, 5],
      ['box', 0, 0.52, 0.47, -0.12, 0, 0, 0.42, 0.5, 0.04, 5],
      ['box', 0, 0.52, 0.5, -0.12, 0, 0, 0.2, 0.3, 0.03, 8]
    ],
    // Ema rack: posts, roof bar, three hanging plaques.
    emaRack: [
      ['cyl', -0.62, 0.75, 0, 0, 0, 0, 0.14, 1.5, 0.14, 6],
      ['cyl', 0.62, 0.75, 0, 0, 0, 0, 0.14, 1.5, 0.14, 6],
      ['box', 0, 1.58, 0, 0, 0, 0, 1.6, 0.14, 0.34, 1],
      ['box', 0, 1.2, 0.03, 0, 0, 0, 1.35, 0.07, 0.07, 6],
      ['box', -0.42, 0.92, 0.05, 0, 0, 0.08, 0.34, 0.42, 0.05, 5],
      ['box', 0, 0.9, 0.05, 0, 0, -0.06, 0.34, 0.42, 0.05, 0],
      ['box', 0.42, 0.92, 0.05, 0, 0, 0.1, 0.34, 0.42, 0.05, 5],
      ['box', 0, 0.06, 0, 0, 0, 0, 1.45, 0.12, 0.5, 7]
    ],
    // Offertory box: body, slatted top, corner posts, coin glint.
    offerBox: [
      ['box', 0, 0.42, 0, 0, 0, 0, 1.1, 0.72, 0.72, 0],
      ['box', -0.36, 0.84, 0, 0, 0, 0, 0.14, 0.12, 0.76, 6],
      ['box', -0.12, 0.84, 0, 0, 0, 0, 0.14, 0.12, 0.76, 6],
      ['box', 0.12, 0.84, 0, 0, 0, 0, 0.14, 0.12, 0.76, 6],
      ['box', 0.36, 0.84, 0, 0, 0, 0, 0.14, 0.12, 0.76, 6],
      ['box', 0, 0.42, 0.38, 0, 0, 0, 0.5, 0.34, 0.04, 3],
      ['cyl', 0.2, 0.95, 0.1, 0.4, 0, 0.3, 0.16, 0.04, 0.16, 3]
    ],
    // Caged wisp lantern: glow heart, bronze rings, cap, tassel.
    foxFireOrb: [
      ['sphere', 0, 1.05, 0, 0, 0, 0, 0.55, 0.62, 0.55, 4],
      ['torus', 0, 1.05, 0, 0, 0, 0, 0.72, 0.72, 0.72, 3],
      ['torus', 0, 1.05, 0, 0, Math.PI / 2, 0, 0.72, 0.72, 0.72, 3],
      ['cone', 0, 1.52, 0, 0, 0, 0, 0.55, 0.34, 0.55, 1],
      ['cyl', 0, 0.62, 0, 0, 0, 0, 0.1, 0.3, 0.1, 3],
      ['cone', 0, 0.32, 0, Math.PI, 0, 0, 0.24, 0.42, 0.24, 8],
      ['cyl', 0, 0.06, 0, 0, 0, 0, 0.5, 0.12, 0.5, 7]
    ]
  };
  // Breakable relics share the same language: sealed urns (pots)
  // and crystal clusters (ore) instead of the old low-poly GLB
  // rock/pot, instanced so a floor of breakables stays ~11 draws.
  const RELIC_BREAKABLE_PARTS = {
    pot: [
      ['urn', 0, 0, 0, 0, 0, 0, 1.0, 1.12, 1.0, 0],
      ['torus', 0, 0.66, 0, Math.PI / 2, 0, 0, 0.9, 0.9, 0.9, 3],
      ['cyl', 0, 1.15, 0, 0, 0, 0, 0.64, 0.09, 0.64, 1],
      ['sphere', 0, 1.28, 0, 0, 0, 0, 0.2, 0.2, 0.2, 3],
      ['torus', -0.5, 0.82, 0, 0, 0, 0.5, 0.36, 0.36, 0.36, 1],
      ['torus', 0.5, 0.82, 0, 0, 0, -0.5, 0.36, 0.36, 0.36, 1],
      ['box', 0, 0.5, 0.48, -0.15, 0, 0, 0.34, 0.42, 0.04, 5]
    ],
    ore: [
      ['dodeca', 0, 0.18, 0, 0, 0.5, 0, 1.3, 0.5, 1.3, 7],
      ['octa', 0, 0.85, 0, 0, 0.3, 0.1, 0.62, 1.5, 0.62, 0],
      ['octa', -0.44, 0.58, 0.18, 0.2, 0, 0.55, 0.42, 1.05, 0.42, 2],
      ['octa', 0.46, 0.5, -0.12, -0.15, 0, -0.62, 0.38, 0.9, 0.38, 1],
      ['octa', 0.08, 1.05, 0.26, 0, 0.8, -0.2, 0.26, 0.62, 0.26, 4],
      ['torus', 0, 0.3, 0, Math.PI / 2, 0, 0, 1.05, 1.05, 1.05, 3]
    ]
  };
  function propRelicPlan() {
    const kinds = {};
    let maxParts = 0;
    for (const [kind, parts] of Object.entries(PROP_PARTS)) {
      kinds[kind] = parts.length;
      maxParts = Math.max(maxParts, parts.length);
    }
    const setGeos = new Set();
    for (const set of Object.values(PROP_SETS)) for (const t of set) setGeos.add(t.geo);
    return {
      kinds, maxParts, totalKinds: Object.keys(kinds).length,
      setGeos: [...setGeos],
      missing: [...setGeos].filter((g) => !PROP_PARTS[g]),
      minParts: Math.min(...Object.values(kinds)),
      potParts: RELIC_BREAKABLE_PARTS.pot.length,
      oreParts: RELIC_BREAKABLE_PARTS.ore.length,
      floorDrawEstimate: new Set(
        [...Object.values(PROP_PARTS), ...Object.values(RELIC_BREAKABLE_PARTS)]
          .flat().map((part) => part[0] + '|' + (part[10] === 4 ? 'glow' : 'toon'))).size
    };
  }
  function latheGeo(profile) {
    if (!THREE.LatheGeometry || !THREE.Vector2) {
      return track(new THREE.CylinderGeometry(0.34, 0.46, 1, 12));
    }
    const pts = profile.map(([x, y]) => new THREE.Vector2(x, y));
    return track(new THREE.LatheGeometry(pts, 14));
  }
  function partGeometry(kind) {
    switch (kind) {
      case 'box': return track(new THREE.BoxGeometry(1, 1, 1));
      case 'cyl': return track(new THREE.CylinderGeometry(0.5, 0.5, 1, 12));
      case 'sphere': return track(new THREE.SphereGeometry(0.5, 12, 9));
      case 'cone': return track(new THREE.ConeGeometry(0.5, 1, 10));
      case 'octa': return track(new THREE.OctahedronGeometry(0.5, 0));
      case 'torus': return track(new THREE.TorusGeometry(0.5, 0.09, 8, 18));
      case 'dodeca': return track(new THREE.DodecahedronGeometry(0.5, 0));
      case 'urn': return latheGeo([[0.01, 0], [0.3, 0], [0.44, 0.07], [0.5, 0.34], [0.47, 0.62], [0.31, 0.83], [0.29, 0.93], [0.39, 1]]);
      case 'brazier': return latheGeo([[0.01, 0], [0.36, 0], [0.38, 0.06], [0.14, 0.18], [0.12, 0.52], [0.24, 0.66], [0.48, 0.82], [0.52, 0.96], [0.46, 1]]);
      case 'stand': return latheGeo([[0.01, 0], [0.4, 0], [0.42, 0.07], [0.14, 0.2], [0.12, 0.55], [0.3, 0.78], [0.38, 0.92], [0.3, 1]]);
      default: return track(new THREE.BoxGeometry(1, 1, 1));
    }
  }
  const SHADE_FIXED = { 3: 0xc9a227, 5: 0xf3ead8, 6: 0x6b4a2f, 7: 0x8a8d94, 8: 0xb91c2e };
  function shadeColor(col, baseHex, shade) {
    if (SHADE_FIXED[shade] !== undefined) return col.setHex(SHADE_FIXED[shade]);
    col.setHex(baseHex);
    if (shade === 1) col.multiplyScalar(0.55);
    else if (shade === 2) col.multiplyScalar(1.35);
    else if (shade === 4) col.multiplyScalar(1.5);
    return col;
  }
  // Instance relic assemblies at many placements, grouped by
  // (geometry, glow-vs-toon) across every kind on the floor —
  // shade only changes the per-instance colour, so a whole floor
  // of urns, lanterns and crystal clusters costs ~a dozen draws
  // instead of one per part per kind. Entries:
  // {pl: {x,z,rot,scale,colorHex}, parts}. Returns per-entry
  // instanced-part refs so destructibles hide the whole relic.
  function buildRelicInstances(group, grad, entries) {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const refs = entries.map(() => []);
    const groups = new Map();
    entries.forEach((entry, entryIdx) => {
      for (const part of entry.parts) {
        const key = part[0] + '|' + (part[10] === 4 ? 'glow' : 'toon');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ entry, entryIdx, part });
      }
    });
    for (const items of groups.values()) {
      const [geo, , , , , , , , , , shade] = items[0].part;
      const mat = shade === 4
        ? track(new THREE.MeshBasicMaterial({ color: 0xffffff }))
        : track(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }));
      const inst = new THREE.InstancedMesh(partGeometry(geo), mat, items.length);
      items.forEach(({ entry, entryIdx, part }, idx) => {
        const pl = entry.pl;
        const [, px, py, pz, rx, ry, rz, sx, sy, sz] = part;
        const cos = Math.cos(pl.rot || 0), sin = Math.sin(pl.rot || 0);
        dummy.position.set(
          pl.x + (px * cos + pz * sin) * pl.scale,
          py * pl.scale,
          pl.z + (-px * sin + pz * cos) * pl.scale);
        dummy.rotation.set(rx, (pl.rot || 0) + ry, rz);
        dummy.scale.set(sx * pl.scale, sy * pl.scale, sz * pl.scale);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        inst.setColorAt(idx, shadeColor(col, pl.colorHex, shade));
        refs[entryIdx].push({ mesh: inst, idx });
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      group.add(inst);
    }
    return refs;
  }

  function sampleSpot(rng, placed, minGap, avoidPlayer) {
    // Cycle 296: sample only carved floor cells (rooms/corridors).
    for (let t = 0; t < 120; t++) {
      const gx = Math.floor(rng() * GRID), gy = Math.floor(rng() * GRID);
      if (layout && !layout.grid[cellKey(gx, gy)]) continue;
      const x = cellCX(gx) + (rng() - 0.5) * 0.8;
      const z = cellCX(gy) + (rng() - 0.5) * 0.8;
      if (avoidPlayer && Math.hypot(x - SPAWN.x, z - SPAWN.z) < 4.6) continue;
      let ok = true;
      for (const q of placed) {
        if (Math.hypot(x - q.x, z - q.z) < minGap + (q.r || 0)) { ok = false; break; }
      }
      if (ok) return { x, z };
    }
    return null;
  }


  // Cycle 296: render the carved layout — floor tiles, instanced walls
  // with accent trim, and props dressed along room walls by role instead
  // of ~52 pieces scattered across one hall.
  function buildLayoutMeshes(group, biome, grad, wallMat, accentMat, theme) {
    const th = theme || themeForFloor(currentFloor);
    if (!layout) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const floors = [], walls = [];
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      if (layout.grid[cellKey(x, y)]) floors.push([x, y]);
      else if ([[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < GRID && ny < GRID && layout.grid[cellKey(nx, ny)];
      })) walls.push([x, y]);
    }
    const tileMat = track(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }));
    const tiles = new THREE.InstancedMesh(track(new THREE.BoxGeometry(1.94, 0.08, 1.94)), tileMat, floors.length);
    floors.forEach(([x, y], i) => {
      dummy.position.set(cellCX(x), 0.02, cellCX(y));
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      tiles.setMatrixAt(i, dummy.matrix);
      col.setHex(th.floor).multiplyScalar(th.pattern === 0 ? ((x + y) % 2 ? 0.9 : 1.07) : th.pattern === 1 ? (y % 2 ? 0.88 : 1.08) : ((x % 3 === 0) ? 1.12 : 0.94));
      tiles.setColorAt(i, col);
    });
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    group.add(tiles);
    const wallInst = new THREE.InstancedMesh(track(new THREE.BoxGeometry(2, th.wallH, 2)), wallMat, walls.length);
    const trimInst = new THREE.InstancedMesh(track(new THREE.BoxGeometry(2.04, 0.16, 2.04)), accentMat, walls.length);
    walls.forEach(([x, y], i) => {
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
      dummy.position.set(cellCX(x), th.wallH / 2, cellCX(y)); dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);
      dummy.position.y = th.wallH + 0.05; dummy.updateMatrix();
      trimInst.setMatrixAt(i, dummy.matrix);
    });
    wallInst.instanceMatrix.needsUpdate = true;
    trimInst.instanceMatrix.needsUpdate = true;
    group.add(wallInst, trimInst);
  }

  function buildRoomProps(group, biome, grad, rng, placed) {
    if (!layout) return 0;
    const baseSet = PROP_SETS[biome.id] || PROP_SETS.subway;
    const rotBy = currentFloor % baseSet.length;
    const set = baseSet.slice(rotBy).concat(baseSet.slice(0, rotBy));
    const placements = [];
    const perRole = { entrance: 6, elevator: 4, combat: 14, event: 10, trap: 8, reward: 8,
      treasure: 10, goal: 10, boss: 12, spring: 8 }; // cycle 403: rooms doubled
    for (const r of layout.rooms) {
      const want = perRole[r.role] || 3;
      let done = 0;
      for (const pt of roomPoints(r, rng)) {
        if (done >= want) break;
        if (!pt.edge) continue;
        // Keep doorways clear: skip edge cells opening to a corridor.
        const opens = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => {
          const nx = pt.gx + dx, ny = pt.gy + dy;
          const inRoom = nx >= r.x && nx < r.x + r.w && ny >= r.y && ny < r.y + r.h;
          return !inRoom && nx >= 0 && ny >= 0 && nx < GRID && ny < GRID && layout.grid[cellKey(nx, ny)];
        });
        if (opens) continue;
        // Hug the nearest wall, face the room center (90-degree snaps).
        let ox = 0, oz = 0;
        if (pt.gx === r.x) ox = -0.55; else if (pt.gx === r.x + r.w - 1) ox = 0.55;
        if (pt.gy === r.y) oz = -0.55; else if (pt.gy === r.y + r.h - 1) oz = 0.55;
        const x = pt.x + ox, z = pt.z + oz;
        if (placed.some((q) => Math.hypot(x - q.x, z - q.z) < 1.1 + (q.r || 0))) continue;
        placed.push({ x, z, r: 0.45 });
        const rot = Math.round(Math.atan2(r.wx - x, r.wz - z) / (Math.PI / 2)) * (Math.PI / 2);
        placements.push({ x, z, typeIdx: placements.length % set.length, rot,
          scale: 0.9 + rng() * 0.25, destructible: placements.length % 4 === 1 });
        done++;
      }
    }
    for (const pl of placements) {
      const type = set[pl.typeIdx];
      pl.colorHex = type.colors[Math.floor(rng() * type.colors.length)];
    }
    const refs = buildRelicInstances(group, grad, placements.map((pl) => ({
      pl, parts: PROP_PARTS[set[pl.typeIdx].geo] || PROP_PARTS.crate
    })));
    placements.forEach((pl, idx) => {
      if (pl.destructible) {
        const brk = { id: 'prop_' + pl.typeIdx + '_' + idx, isProp: true, isPot: false,
          x: pl.x, z: pl.z, hp: 18, alive: true, hasLadder: false,
          holder: null, instParts: refs[idx] };
        breakables.push(brk);
        colliders.push({ x: pl.x, z: pl.z, r: 0.45, ref: brk });
      }
    });
    return placements.length;
  }

  // Cycle 381 (G9/G3): corridor dressing. Room props stopped at room
  // walls, so the carved corridors between encounters read as bare
  // tunnels. Pure placement: corridor cells only (carved, outside every
  // room), never on a doorway cell touching a room, spaced along the
  // walk so sconces alternate walls instead of lining every tile.
  function corridorDressingPlacements(layoutIn) {
    if (!layoutIn || !layoutIn.grid || !layoutIn.rooms) return [];
    const inRoom = (x, y) => layoutIn.rooms.some((r) =>
      x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    const carved = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID &&
      !!layoutIn.grid[cellKey(x, y)];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const candidates = [];
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      if (!carved(x, y) || inRoom(x, y)) continue;
      const walls = dirs.filter(([dx, dy]) => !carved(x + dx, y + dy));
      if (!walls.length) continue;
      const [dx, dy] = walls[(x + y) % walls.length];
      candidates.push({ gx: x, gy: y, x: cellCX(x), z: cellCX(y),
        wallX: cellCX(x) + dx * 0.74, wallZ: cellCX(y) + dy * 0.74,
        rot: Math.atan2(-dx, -dy),
        doorway: dirs.some(([ddx, ddy]) => inRoom(x + ddx, y + ddy)) });
    }
    // Corridors are short (5-22 cells/floor measured), so a fixed
    // every-third-tile rule left some floors with none. Greedy spread:
    // deterministic hash order, sconces at least 3.6m apart, doorway
    // cells last (wall-mounted, so cycle 364 doors stay clear).
    candidates.sort((a, b) =>
      (a.doorway - b.doorway) ||
      (((a.gx * 7 + a.gy * 13) % 17) - ((b.gx * 7 + b.gy * 13) % 17)));
    const out = [];
    for (const c of candidates) {
      if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 3.6)) continue;
      out.push(c);
    }
    return out.sort((a, b) => (a.gy - b.gy) || (a.gx - b.gx));
  }

  // Instanced sconce bracket + glowing biome orb + floor rune: three
  // draw calls total however long the corridors are, no colliders (the
  // 4m corridor stays fully walkable for player and mob pathfinding).
  function buildCorridorDressing(group, biome, grad, theme) {
    const spots = corridorDressingPlacements(layout);
    if (!spots.length) return 0;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const set = PROP_SETS[biome.id] || PROP_SETS.subway;
    const glowColors = set.flatMap((t) => t.colors);
    const brackets = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(0.16, 0.62, 0.16)),
      track(new THREE.MeshToonMaterial({ color: 0x3a3230, gradientMap: grad })), spots.length);
    const glows = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(0.34, 0.44, 0.34)),
      track(new THREE.MeshBasicMaterial({ color: 0xffffff })), spots.length);
    const caps = new THREE.InstancedMesh(
      track(new THREE.ConeGeometry(0.34, 0.24, 4)),
      track(new THREE.MeshToonMaterial({ color: 0x3a3230, gradientMap: grad })), spots.length);
    const runes = new THREE.InstancedMesh(
      track(new THREE.RingGeometry(0.34, 0.46, 18)),
      track(new THREE.MeshBasicMaterial({ color: theme.accent, transparent: true,
        opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })), spots.length);
    spots.forEach((sp, i) => {
      dummy.rotation.set(0, sp.rot, 0); dummy.scale.setScalar(1);
      dummy.position.set(sp.wallX, 1.42, sp.wallZ); dummy.updateMatrix();
      brackets.setMatrixAt(i, dummy.matrix);
      dummy.position.set(sp.x + (sp.wallX - sp.x) * 0.9, 1.86,
        sp.z + (sp.wallZ - sp.z) * 0.9); dummy.updateMatrix();
      glows.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(0, sp.rot + Math.PI / 4, 0);
      dummy.position.y = 2.2; dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      col.setHex(glowColors[i % glowColors.length]);
      glows.setColorAt(i, col);
      dummy.rotation.set(-Math.PI / 2, 0, sp.rot);
      dummy.position.set(sp.x + (sp.wallX - sp.x) * 0.55, 0.075,
        sp.z + (sp.wallZ - sp.z) * 0.55); dummy.updateMatrix();
      runes.setMatrixAt(i, dummy.matrix);
    });
    for (const inst of [brackets, glows, caps, runes]) {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      group.add(inst);
    }
    return spots.length;
  }

  // Cycle 396 (G3/G9 + Polyfork expansion): after cycle 395 enlarged
  // every dungeon floor to 38m, the only Polyfork prop inside a dungeon
  // was still the entrance spirit lantern. The bigger special rooms
  // therefore read as procedural wall dressing around an empty middle.
  // Add at most three already-credited, low-primitive GLB hero props
  // per floor, themed by dungeon and tucked into room corners. The
  // pure plan rejects doorway-adjacent corners and reserved centres
  // (chest/ladder/shrine/spring/boss), so combat space and every
  // doorway stay clear. GLB only; CC BY 4.0 / Polyfork license,
  // credits in game/assets/models/POLYFORK-CREDITS.md.
  const DUNGEON_POLYFORK_DEFS = Object.freeze({
    'pf_bookcase': { src: 'alcove-bookcase-83894d', bytes: 62284, tris: 520, prims: 4, scale: 1.05, r: 0.72 },
    'pf_vending-machine': { src: 'vending-machine-471c29', bytes: 81448, tris: 692, prims: 2, scale: 0.95, r: 0.66 },
    'pf_stone-lantern': { src: 'stone-lantern-d56d0a', bytes: 61864, tris: 528, prims: 1, scale: 0.95, r: 0.45 },
    'pf_torii-gate': { src: 'torii-gate-402f30', bytes: 51796, tris: 440, prims: 1, scale: 0.72, r: 0.82 },
    'pf_park-bench': { src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, scale: 0.92, r: 0.76 },
    'pf_yatai-stall': { src: 'ramen-yatai-stall-53974b', bytes: 104104, tris: 886, prims: 4, scale: 0.82, r: 1.0 },
    'pf_cafe-table': { src: 'cafe-table-set-1868d1', bytes: 63772, tris: 540, prims: 2, scale: 0.9, r: 0.85 },
    'pf_palm-tree': { src: 'palm-tree-a307da', bytes: 75992, tris: 645, prims: 2, scale: 0.92, r: 0.66 },
    'pf_rowboat': { src: 'rowboat-c42d85', bytes: 82540, tris: 694, prims: 3, scale: 0.82, r: 0.95 },
    'pf_snowman': { src: 'snowman-18c02d', bytes: 87820, tris: 727, prims: 2, scale: 1.0, r: 0.58 },
    'pf_pine-tree': { src: 'pine-tree-3ea075', bytes: 9668, tris: 70, prims: 1, scale: 1.65, r: 0.62 },
    'pf_cherry-tree': { src: 'cherry-blossom-tree-3f7ab7', bytes: 72332, tris: 619, prims: 1, scale: 0.92, r: 0.74 }
  });
  const DUNGEON_POLYFORK_BY_ID = Object.freeze({
    shibuya: ['pf_bookcase', 'pf_vending-machine', 'pf_stone-lantern'],
    fushimi: ['pf_torii-gate', 'pf_stone-lantern', 'pf_park-bench'],
    dotonbori: ['pf_yatai-stall', 'pf_vending-machine', 'pf_cafe-table'],
    okinawa: ['pf_palm-tree', 'pf_rowboat', 'pf_park-bench'],
    sapporo: ['pf_snowman', 'pf_pine-tree', 'pf_park-bench'],
    sumida: ['pf_rowboat', 'pf_cherry-tree', 'pf_stone-lantern'],
    meiji: ['pf_cherry-tree', 'pf_stone-lantern', 'pf_park-bench']
  });
  function dungeonPolyforkPlan(layoutIn, dungeonId, floor, reserved) {
    if (!layoutIn || !Array.isArray(layoutIn.rooms) || !Array.isArray(layoutIn.grid)) return [];
    const dId = normalizeDungeonId(dungeonId);
    const files = DUNGEON_POLYFORK_BY_ID[dId] || DUNGEON_POLYFORK_BY_ID.shibuya;
    const f = Math.max(1, Number(floor) || 1);
    const roleRank = { spring: 0, event: 1, reward: 2, treasure: 3, goal: 4, boss: 5, combat: 6 };
    const rooms = layoutIn.rooms
      .filter((r) => Object.prototype.hasOwnProperty.call(roleRank, r.role))
      .slice()
      .sort((a, b) => (roleRank[a.role] - roleRank[b.role]) ||
        ((b.depth || 0) - (a.depth || 0)) || (a.id - b.id));
    const carved = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID &&
      !!layoutIn.grid[cellKey(x, y)];
    const blocked = (reserved || []).slice();
    const out = [];
    for (const room of rooms) {
      if (out.length >= 3) break;
      const corners = [
        [room.x, room.y], [room.x + room.w - 1, room.y],
        [room.x, room.y + room.h - 1], [room.x + room.w - 1, room.y + room.h - 1]
      ];
      // Rotate the preferred corner by floor/room so repeated floors do
      // not all dress the same corner, while staying deterministic.
      const start = (f + room.id) % corners.length;
      for (let k = 0; k < corners.length; k++) {
        const [gx, gy] = corners[(start + k) % corners.length];
        // A corner touching a carved cell outside the room is a doorway
        // mouth; never put a collider there.
        const doorway = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const nx = gx + dx, ny = gy + dy;
          const inRoom = nx >= room.x && nx < room.x + room.w &&
            ny >= room.y && ny < room.y + room.h;
          return !inRoom && carved(nx, ny);
        });
        if (doorway) continue;
        const x = cellCX(gx) + (gx === room.x ? -0.42 : 0.42);
        const z = cellCX(gy) + (gy === room.y ? -0.42 : 0.42);
        if (Math.hypot(x - room.wx, z - room.wz) < 2.35) continue;
        if (blocked.some((q) => Math.hypot(x - q.x, z - q.z) < 1.55 + (q.r || 0))) continue;
        const file = files[(f - 1 + out.length) % files.length];
        const def = DUNGEON_POLYFORK_DEFS[file];
        const item = {
          file, src: def.src, bytes: def.bytes, tris: def.tris,
          prims: def.prims, scale: def.scale, r: def.r,
          x, z, gx, gy, roomId: room.id, role: room.role,
          rotY: Math.atan2(room.wx - x, room.wz - z)
        };
        out.push(item);
        blocked.push({ x, z, r: def.r });
        break;
      }
    }
    return out;
  }
  function buildDungeonPolyforkProps(group, plan) {
    let draws = 0;
    for (const m of plan || []) {
      draws += m.prims;
      colliders.push({ x: m.x, z: m.z, r: m.r });
      if (Assets && Assets.mount) {
        Assets.mount(m.file, group, { x: m.x, y: 0, z: m.z, rotY: m.rotY, scale: m.scale });
      }
    }
    return draws;
  }

  // Cycle 407 (G9 boss-arena density): cycle 403 doubled the boss
  // room to 26x22m, but its dressing stayed perimeter-only (12 wall
  // relics, one Polyfork corner prop, two breakables), so the actual
  // fight space read as the middle of an ordinary room. Add a
  // collider-free ritual inlay: two elliptical floor rings, sixteen
  // radial rune ticks and eight multi-part braziers on safe perimeter
  // slots. Doorway mouths are rejected from the carved grid, the
  // centre stays completely clear for boss telegraphs, and every
  // repeated part is instanced (eight draw calls total).
  const BOSS_ARENA_ACCENTS = Object.freeze({
    shibuya: 0xffd700, fushimi: 0xff8c42, dotonbori: 0xff4d8d,
    okinawa: 0x00d2d3, sapporo: 0x7cc4e8, sumida: 0x38bdf8,
    meiji: 0xa7f3c9
  });
  function bossArenaDressingPlan(layoutIn, dungeonId, floor) {
    if (!layoutIn || !Array.isArray(layoutIn.rooms) || !Array.isArray(layoutIn.grid)) return null;
    const room = layoutIn.rooms.find((r) => r.role === 'boss');
    if (!room) return null;
    const dId = normalizeDungeonId(dungeonId);
    const carved = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID &&
      !!layoutIn.grid[cellKey(x, y)];
    const candidates = [];
    const addCandidate = (gx, gy, edgeGx, edgeGy, dx, dy) => {
      const outsideX = edgeGx + dx;
      const outsideY = edgeGy + dy;
      const outsideInRoom = outsideX >= room.x && outsideX < room.x + room.w &&
        outsideY >= room.y && outsideY < room.y + room.h;
      if (!outsideInRoom && carved(outsideX, outsideY)) return; // doorway mouth
      candidates.push({
        gx, gy, edgeGx, edgeGy,
        x: cellCX(gx) + dx * 0.45,
        z: cellCX(gy) + dy * 0.45,
        rotY: Math.atan2(room.wx - (cellCX(gx) + dx * 0.45),
          room.wz - (cellCX(gy) + dy * 0.45))
      });
    };
    for (let gx = room.x + 1; gx <= room.x + room.w - 2; gx++) {
      addCandidate(gx, room.y + 1, gx, room.y, 0, -1);
      addCandidate(gx, room.y + room.h - 2, gx, room.y + room.h - 1, 0, 1);
    }
    for (let gy = room.y + 2; gy <= room.y + room.h - 3; gy++) {
      addCandidate(room.x + 1, gy, room.x, gy, -1, 0);
      addCandidate(room.x + room.w - 2, gy, room.x + room.w - 1, gy, 1, 0);
    }
    // Perimeter order, then choose eight near-evenly spaced safe slots.
    // A doorway can remove a target slot; the nearest remaining safe
    // candidate takes its place while keeping braziers separated.
    candidates.sort((a, b) => {
      const angle = (p) => Math.atan2(p.z - room.wz, p.x - room.wx);
      return angle(a) - angle(b);
    });
    const braziers = [];
    const startAngle = -Math.PI / 2 + ((Number(floor) || 1) % 4) * (Math.PI / 16);
    for (let i = 0; i < 8; i++) {
      const target = startAngle + i * Math.PI / 4;
      const ranked = candidates
        .filter((c) => !braziers.some((b) => b.gx === c.gx && b.gy === c.gy))
        .sort((a, b) => {
          const dist = (p) => Math.abs(Math.atan2(
            Math.sin(Math.atan2(p.z - room.wz, p.x - room.wx) - target),
            Math.cos(Math.atan2(p.z - room.wz, p.x - room.wx) - target)));
          return dist(a) - dist(b);
        });
      const pick = ranked.find((c) => braziers.every((b) =>
        Math.hypot(b.x - c.x, b.z - c.z) >= 4)) || ranked[0];
      if (pick) braziers.push(pick);
    }
    const ticks = [];
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      ticks.push({
        x: room.wx + Math.cos(angle) * 6.7,
        z: room.wz + Math.sin(angle) * 6.7 * 0.78,
        rotY: Math.atan2(Math.cos(angle), Math.sin(angle) * 0.78),
        major: i % 4 === 0
      });
    }
    return {
      roomId: room.id,
      center: { x: room.wx, z: room.wz },
      accent: BOSS_ARENA_ACCENTS[dId] || BOSS_ARENA_ACCENTS.shibuya,
      rings: [
        { radius: 5.2, ellipseZ: 0.78, opacity: 0.5 },
        { radius: 8.2, ellipseZ: 0.78, opacity: 0.34 }
      ],
      ticks,
      braziers,
      drawEstimate: 8
    };
  }
  function buildBossArenaDressing(group, grad, theme) {
    if (floorType !== 'boss' || !layout) return 0;
    const plan = bossArenaDressingPlan(layout, currentDungeonId, currentFloor);
    if (!plan) return 0;
    const dummy = new THREE.Object3D();
    for (const ring of plan.rings) {
      const mesh = new THREE.Mesh(
        track(new THREE.RingGeometry(0.965, 1, 72)),
        track(new THREE.MeshBasicMaterial({
          color: plan.accent, transparent: true, opacity: ring.opacity,
          side: THREE.DoubleSide, depthWrite: false
        })));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(plan.center.x, 0.09, plan.center.z);
      mesh.scale.set(ring.radius, ring.radius * ring.ellipseZ, 1);
      group.add(mesh);
    }
    const tickInst = new THREE.InstancedMesh(
      track(new THREE.BoxGeometry(0.18, 0.05, 0.72)),
      track(new THREE.MeshBasicMaterial({
        color: plan.accent, transparent: true, opacity: 0.72, depthWrite: false
      })), plan.ticks.length);
    plan.ticks.forEach((tick, i) => {
      dummy.position.set(tick.x, 0.1, tick.z);
      dummy.rotation.set(0, tick.rotY, 0);
      dummy.scale.set(tick.major ? 1.35 : 1, 1, tick.major ? 1.35 : 1);
      dummy.updateMatrix();
      tickInst.setMatrixAt(i, dummy.matrix);
    });
    tickInst.instanceMatrix.needsUpdate = true;
    group.add(tickInst);

    const stoneMat = track(new THREE.MeshToonMaterial({ color: 0x3a3436, gradientMap: grad }));
    const goldMat = track(new THREE.MeshBasicMaterial({ color: 0xd9a441 }));
    const flameMat = track(new THREE.MeshBasicMaterial({ color: plan.accent }));
    const parts = [
      { geo: new THREE.CylinderGeometry(0.36, 0.46, 0.2, 10), mat: stoneMat, y: 0.1 },
      { geo: new THREE.CylinderGeometry(0.13, 0.2, 0.74, 8), mat: stoneMat, y: 0.56 },
      { geo: new THREE.CylinderGeometry(0.5, 0.28, 0.3, 12), mat: goldMat, y: 1.06 },
      { geo: new THREE.ConeGeometry(0.3, 0.78, 9), mat: flameMat, y: 1.56 },
      { geo: new THREE.SphereGeometry(0.17, 10, 8), mat: flameMat, y: 1.42 }
    ];
    for (const part of parts) {
      const inst = new THREE.InstancedMesh(track(part.geo), part.mat, plan.braziers.length);
      plan.braziers.forEach((brazier, i) => {
        dummy.position.set(brazier.x, part.y, brazier.z);
        dummy.rotation.set(0, brazier.rotY, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }
    return plan.braziers.length;
  }

  // Cycle 409 (G9/G3 combat-room centre set pieces): rooms doubled
  // twice to a measured 196m2 average combat room, but dressing stayed
  // on the walls (14 edge relics) while 136 of 261 combat rooms hold
  // at most one mob, so the fight space read as an empty hall with a
  // decorated perimeter. Every combat room now gets a Diablo-style
  // relic island: a floor ring, one large central brazier-relic and
  // two smaller flanking braziers along the room's long axis. Pieces
  // are reserved in `placed` before props/breakables/mob spawns, carry
  // player colliders, and leave at least a 4m lane on every side
  // (rooms are 12m+). All repeated parts are instanced: six draw
  // calls per floor however many combat rooms it has. Boss, trap,
  // event, goal, treasure and spring rooms keep their own centre
  // feature (arena dressing, plates, shrine, ladder, chest, spring).
  function combatSetPiecePlan(layoutIn, dungeonId, floor) {
    if (!layoutIn || !Array.isArray(layoutIn.rooms)) return null;
    const dId = normalizeDungeonId(dungeonId);
    const rooms = [];
    const pieces = [];
    for (const room of layoutIn.rooms) {
      if (!room || room.role !== 'combat') continue;
      const longX = room.w >= room.h;
      const axis = longX ? 'x' : 'z';
      const off = 2.4;
      const roomPieces = [
        { roomId: room.id, kind: 'center', x: room.wx, z: room.wz, scale: 1.5, r: 0.75 },
        { roomId: room.id, kind: 'flank',
          x: room.wx + (longX ? -off : 0), z: room.wz + (longX ? 0 : -off),
          scale: 0.85, r: 0.5 },
        { roomId: room.id, kind: 'flank',
          x: room.wx + (longX ? off : 0), z: room.wz + (longX ? 0 : off),
          scale: 0.85, r: 0.5 }
      ];
      pieces.push(...roomPieces);
      rooms.push({
        roomId: room.id,
        center: { x: room.wx, z: room.wz },
        axis,
        ringRadius: Math.min(3.4, Math.min(room.w, room.h) * TILE * 0.28),
        ringEllipse: longX ? 0.78 : 1 / 0.78,
        pieces: roomPieces
      });
    }
    if (!rooms.length) return null;
    return {
      accent: BOSS_ARENA_ACCENTS[dId] || BOSS_ARENA_ACCENTS.shibuya,
      rooms, pieces, drawEstimate: 6
    };
  }
  function buildCombatSetPieces(group, grad, theme) {
    if (!layout) return 0;
    const plan = combatSetPiecePlan(layout, currentDungeonId, currentFloor);
    if (!plan) return 0;
    const dummy = new THREE.Object3D();
    const ringInst = new THREE.InstancedMesh(
      track(new THREE.RingGeometry(0.94, 1, 48)),
      track(new THREE.MeshBasicMaterial({
        color: plan.accent, transparent: true, opacity: 0.42,
        side: THREE.DoubleSide, depthWrite: false
      })), plan.rooms.length);
    plan.rooms.forEach((room, i) => {
      dummy.position.set(room.center.x, 0.09, room.center.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(room.ringRadius, room.ringRadius * room.ringEllipse, 1);
      dummy.updateMatrix();
      ringInst.setMatrixAt(i, dummy.matrix);
    });
    ringInst.instanceMatrix.needsUpdate = true;
    group.add(ringInst);
    const stoneMat = track(new THREE.MeshToonMaterial({ color: 0x3a3436, gradientMap: grad }));
    const goldMat = track(new THREE.MeshBasicMaterial({ color: 0xd9a441 }));
    const flameMat = track(new THREE.MeshBasicMaterial({ color: plan.accent }));
    const parts = [
      { geo: new THREE.CylinderGeometry(0.42, 0.56, 0.22, 10), mat: stoneMat, y: 0.11 },
      { geo: new THREE.CylinderGeometry(0.15, 0.24, 0.8, 8), mat: stoneMat, y: 0.6 },
      { geo: new THREE.CylinderGeometry(0.58, 0.32, 0.34, 12), mat: goldMat, y: 1.14 },
      { geo: new THREE.ConeGeometry(0.34, 0.9, 9), mat: flameMat, y: 1.72 },
      { geo: new THREE.SphereGeometry(0.2, 10, 8), mat: flameMat, y: 1.56 }
    ];
    for (const part of parts) {
      const inst = new THREE.InstancedMesh(track(part.geo), part.mat, plan.pieces.length);
      plan.pieces.forEach((piece, i) => {
        dummy.position.set(piece.x, part.y * piece.scale, piece.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(piece.scale);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }
    for (const piece of plan.pieces) {
      colliders.push({ x: piece.x, z: piece.z, r: piece.r });
    }
    return plan.pieces.length;
  }

  function buildFushimiGoalTorii(group, grad, gx, gz) {
    // Code-generated vermilion torii gate framing Fushimi goal/boss rooms (4 meshes, 0 GLBs)
    const vermMat = track(new THREE.MeshToonMaterial({ color: 0xc83726, gradientMap: grad }));
    const capMat = track(new THREE.MeshToonMaterial({ color: 0x1f2428, gradientMap: grad }));
    const pillarGeo = track(new THREE.CylinderGeometry(0.12, 0.15, 2.7, 8));
    const pL = new THREE.Mesh(pillarGeo, vermMat);
    pL.position.set(gx - 1.25, 1.35, gz - 1.35);
    const pR = new THREE.Mesh(pillarGeo, vermMat);
    pR.position.set(gx + 1.25, 1.35, gz - 1.35);
    const kasagi = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.24, 0.34)), vermMat);
    kasagi.position.set(gx, 2.75, gz - 1.35);
    const cap = new THREE.Mesh(track(new THREE.BoxGeometry(3.55, 0.12, 0.4)), capMat);
    cap.position.set(gx, 2.92, gz - 1.35);
    group.add(pL, pR, kasagi, cap);
  }

  function buildDotonboriGoalArch(group, grad, gx, gz) {
    const postMat = track(new THREE.MeshToonMaterial({ color: 0x261a36, gradientMap: grad }));
    const neonPinkMat = track(new THREE.MeshBasicMaterial({ color: 0xff4d8d }));
    const neonTealMat = track(new THREE.MeshBasicMaterial({ color: 0x00d2c8 }));
    const pillarGeo = track(new THREE.BoxGeometry(0.28, 2.7, 0.28));
    const pL = new THREE.Mesh(pillarGeo, postMat);
    pL.position.set(gx - 1.3, 1.35, gz - 1.35);
    const pR = new THREE.Mesh(pillarGeo, postMat);
    pR.position.set(gx + 1.3, 1.35, gz - 1.35);
    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.26, 0.32)), neonPinkMat);
    topBar.position.set(gx, 2.75, gz - 1.35);
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(3.35, 0.12, 0.38)), neonTealMat);
    trim.position.set(gx, 2.96, gz - 1.35);
    group.add(pL, pR, topBar, trim);
  }

  function buildOkinawaGoalCoralArch(group, grad, gx, gz) {
    const coralMat = track(new THREE.MeshToonMaterial({ color: 0xff6b81, gradientMap: grad }));
    const aquaGlowMat = track(new THREE.MeshBasicMaterial({ color: 0x00d2d3 }));
    const goldMat = track(new THREE.MeshBasicMaterial({ color: 0xffd700 }));
    const pillarGeo = track(new THREE.CylinderGeometry(0.2, 0.3, 2.7, 7));
    const pL = new THREE.Mesh(pillarGeo, coralMat);
    pL.position.set(gx - 1.35, 1.35, gz - 1.35);
    const pR = new THREE.Mesh(pillarGeo, coralMat);
    pR.position.set(gx + 1.35, 1.35, gz - 1.35);
    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(3.3, 0.28, 0.34)), aquaGlowMat);
    topBar.position.set(gx, 2.75, gz - 1.35);
    const crest = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 8, 7)), goldMat);
    crest.position.set(gx, 3.05, gz - 1.35);
    group.add(pL, pR, topBar, crest);
  }

  function buildSapporoGoalIceArch(group, grad, gx, gz) {
    const iceMat = track(new THREE.MeshToonMaterial({ color: 0x7cc4e8, gradientMap: grad }));
    const auroraGlowMat = track(new THREE.MeshBasicMaterial({ color: 0x34d399 }));
    const snowCapMat = track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    const pillarGeo = track(new THREE.CylinderGeometry(0.16, 0.3, 2.8, 8));
    const pL = new THREE.Mesh(pillarGeo, iceMat);
    pL.position.set(gx - 1.35, 1.4, gz - 1.35);
    const pR = new THREE.Mesh(pillarGeo, iceMat);
    pR.position.set(gx + 1.35, 1.4, gz - 1.35);
    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(3.3, 0.28, 0.34)), auroraGlowMat);
    topBar.position.set(gx, 2.75, gz - 1.35);
    const crystal = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.24, 0)), snowCapMat);
    crystal.position.set(gx, 3.12, gz - 1.35);
    group.add(pL, pR, topBar, crystal);
  }

  function buildSumidaGoalGate(group, grad, gx, gz) {
    const vermilionMat = track(new THREE.MeshToonMaterial({ color: 0xc83726, gradientMap: grad }));
    const goldMat = track(new THREE.MeshBasicMaterial({ color: 0xffd700 }));
    const waterMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const pillarGeo = track(new THREE.CylinderGeometry(0.17, 0.2, 2.8, 8));
    const pL = new THREE.Mesh(pillarGeo, vermilionMat);
    pL.position.set(gx - 1.35, 1.4, gz - 1.35);
    const pR = new THREE.Mesh(pillarGeo, vermilionMat);
    pR.position.set(gx + 1.35, 1.4, gz - 1.35);
    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(3.5, 0.3, 0.36)), vermilionMat);
    topBar.position.set(gx, 2.85, gz - 1.35);
    const orb = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.26, 0)), goldMat);
    orb.position.set(gx, 3.3, gz - 1.35);
    const drop = new THREE.Mesh(track(new THREE.SphereGeometry(0.15, 8, 6)), waterMat);
    drop.position.set(gx, 2.45, gz - 1.35);
    group.add(pL, pR, topBar, orb, drop);
  }

  function buildMeijiGoalGate(group, grad, gx, gz) {
    const woodMat = track(new THREE.MeshToonMaterial({ color: 0x62452b, gradientMap: grad }));
    const goldMat = track(new THREE.MeshBasicMaterial({ color: 0xffd700 }));
    const leafMat = track(new THREE.MeshBasicMaterial({ color: 0x8ee3c8 }));
    const pillarGeo = track(new THREE.CylinderGeometry(0.17, 0.2, 2.8, 8));
    const pL = new THREE.Mesh(pillarGeo, woodMat);
    pL.position.set(gx - 1.35, 1.4, gz - 1.35);
    const pR = new THREE.Mesh(pillarGeo, woodMat);
    pR.position.set(gx + 1.35, 1.4, gz - 1.35);
    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(3.5, 0.3, 0.36)), woodMat);
    topBar.position.set(gx, 2.85, gz - 1.35);
    const orb = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.26, 0)), goldMat);
    orb.position.set(gx, 3.3, gz - 1.35);
    const drop = new THREE.Mesh(track(new THREE.SphereGeometry(0.15, 8, 6)), leafMat);
    drop.position.set(gx, 2.45, gz - 1.35);
    group.add(pL, pR, topBar, orb, drop);
  }

  function getObjectiveText() {
    const aliveMobs = mobs.filter((m) => m.alive && !m.golden).length;
    const aliveOre = breakables.filter((b) => b.alive && !b.isProp).length;
    const dDef = getDungeonDef(currentDungeonId);
    const prefix = currentDungeonId === 'shibuya' ? '미궁' : dDef.name.shortKo;
    const head = `${prefix} ${currentFloor}F [${FLOOR_TYPE_LABEL[floorType]}]${floorEvent === 'storm' ? ' ⚡언령 폭풍 ¥×2' : ''}`;
    if (floorType === 'rest') return `${head} · 샘에서 회복하고 계단으로 · 곁방 수호 몹 ${aliveMobs}`;
    if (floorType === 'boss') return (bossRef && bossRef.alive) ? `${head} · 수호자를 격파하라!` : (dungeonIdIsShibuyaFinal() ? `${head} · 최종 보스방으로 들어가라` : `${head} · 계단으로 내려가라`);
    if (ladder) return `${head} · 계단 발견! 내려가라`;
    if (floorType === 'treasure') return `${head} · 보물상자와 광석 ${aliveOre}개 · 수호 몹 ${aliveMobs}`;
    return `${head} · 방 ${layout ? layout.rooms.length : 0}개 탐색 · 남은 몹 ${aliveMobs} · 계단·상자는 빛기둥을 따라 깊은 방에`;
  }

  function enterFloor(group, fxLayer, floorNum, opts) {
    clear(group);
    active = true;
    roomGroup = group;
    currentDungeonId = normalizeDungeonId(opts && opts.dungeonId);
    const dDef = DUNGEONS[currentDungeonId];
    currentFloor = Math.max(1, Math.min(dDef.floorCount, Number(floorNum) || 1));
    parryTimer = 11;
    pomHealTimer = 0;

    if (window.KotobaRpg) window.KotobaRpg.recordFloorReached(currentFloor, currentDungeonId);
    farmMult = 1;
    if (window.KotobaRpg && window.KotobaRpg.noteFloorVisit) {
      farmMult = window.KotobaRpg.farmMultForVisits(window.KotobaRpg.noteFloorVisit(currentFloor, currentDungeonId));
    }

    const biome = getBiomeForDungeonFloor(currentFloor, currentDungeonId);
    const theme = themeForFloor(currentFloor, currentDungeonId);
    const grad = Toon.getToonGradient();
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const isBossFloor = !!(dDef.bossFloors && dDef.bossFloors[currentFloor]);
    const isElevatorFloor = dDef.elevatorFloors.includes(currentFloor) && currentFloor > 1;
    floorType = floorTypeFor(currentFloor, currentDungeonId);
    floorEvent = null;
    templateId = isBossFloor ? 1 : (currentFloor - 1) % 3;
    layout = generateLayout(currentFloor, currentDungeonId);
    const spawnInfo = spawnPosForFloor(currentFloor, Object.assign({}, opts, { dungeonId: currentDungeonId }), layout);
    // Cycle 365: explored minimap cells persist per floor for the session.
    const exploredKey = `${currentDungeonId}:${currentFloor}`;
    exploredCells = exploredByFloor.get(exploredKey) || new Set();
    exploredByFloor.set(exploredKey, exploredCells);
    revealExploredCells(layout, exploredCells, spawnInfo.x, spawnInfo.z);
    const goalRoom = layout ? layout.rooms[layout.goalId] : null;
    const rng = mulberry32(((currentFloor + (dDef.seedOffset || 0)) * 2654435761 + 97) % 4294967296);
    // Reserved spots props/mobs must not overlap.
    const placed = [
      { x: SPAWN.x, z: SPAWN.z, r: 2.4 },   // player spawn
      { x: EXIT_PAD.x, z: EXIT_PAD.z, r: 1.8 }   // exit pad
    ];
    if (isElevatorFloor) {
      placed.push({ x: ELEVATOR_PAD.x, z: ELEVATOR_PAD.z, r: 1.9 });
      placed.push({ x: ELEVATOR_PAD.x, z: ELEVATOR_PAD.z - 1.4, r: 1.6 }); // elevator arrival spawn
    }
    // Chest lives in the goal/reward room (dead-end payoff), not a corner.
    const chestRoom = layout && (layout.rooms.find((r) => r.role === 'reward') || goalRoom);
    // Cycle 297: stairs sit visibly at the goal-room center from entry
    // (was hidden inside an ore the player had to guess-break); chest
    // takes the reward room, or an offset cell if it shares the goal.
    const ladderPos = goalRoom ? [goalRoom.wx, goalRoom.wz] : [0, -9.4];
    let chestPos = chestRoom ? [chestRoom.wx, chestRoom.wz] : [8.2, -8.2];
    if (Math.hypot(chestPos[0] - ladderPos[0], chestPos[1] - ladderPos[1]) < 2.4 && chestRoom) {
      const alt = roomPoints(chestRoom, mulberry32(currentFloor * 31 + 7))
        .sort((a, b) => Math.hypot(b.x - ladderPos[0], b.z - ladderPos[1])
          - Math.hypot(a.x - ladderPos[0], a.z - ladderPos[1]))[0];
      if (alt) chestPos = [alt.x, alt.z];
    }
    placed.push({ x: chestPos[0], z: chestPos[1], r: 1.6 });
    placed.push({ x: ladderPos[0], z: ladderPos[1], r: 1.7 });
    const springRoom = layout && layout.rooms.find((r) => r.role === 'spring');
    if (floorType === 'rest' && springRoom && goalRoom) {
      placed.push({ x: springRoom.wx, z: springRoom.wz, r: 2.0 }, { x: goalRoom.wx, z: goalRoom.wz, r: 1.8 });
    }

    const trapRoom = layout && layout.rooms.find((r) => r.role === 'trap');
    if (trapRoom) {
      for (const pos of trapPlatePositions(trapRoom)) placed.push({ x: pos.x, z: pos.z, r: 1.45 });
    }

    // Cycle 409: reserve combat-room centre set pieces before props,
    // breakables and mob spawns sample the room.
    const setPiecePlan = combatSetPiecePlan(layout, currentDungeonId, currentFloor);
    if (setPiecePlan) {
      for (const piece of setPiecePlan.pieces) {
        placed.push({ x: piece.x, z: piece.z, r: piece.r + 0.35 });
      }
    }

    // Cycle 396: reserve hero-prop corners before procedural room
    // props sample the walls, so the two dressing layers never overlap.
    const polyforkPlan = dungeonPolyforkPlan(layout, currentDungeonId, currentFloor, placed);
    for (const m of polyforkPlan) placed.push({ x: m.x, z: m.z, r: m.r + 0.25 });

    labelLayer = document.createElement('div');
    labelLayer.id = 'dungeon-label-layer';
    labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden;';
    fxLayer.appendChild(labelLayer);

    // 1. Stardew-style 38m x 38m stone floor + Themed Perimeter Walls
    const floorTex = track(makeFloorTexture(Object.assign({}, biome, { floorColor: theme.floor, accentColor: theme.accent })));
    const floorMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(GRID * TILE, GRID * TILE)),
      track(new THREE.MeshToonMaterial({ map: floorTex, gradientMap: grad }))
    );
    floorMesh.rotation.x = -Math.PI / 2;
    group.add(floorMesh);

    const wallMat = track(new THREE.MeshToonMaterial({ color: theme.wall, gradientMap: grad }));
    const accentMat = track(new THREE.MeshBasicMaterial({ color: theme.accent }));
    // Cycle 296: carved rooms + corridors, role-dressed props.
    buildLayoutMeshes(group, biome, grad, wallMat, accentMat, theme);
    buildDoors(group, grad, theme); // cycle 364
    propCount = buildRoomProps(group, biome, grad, rng, placed);
    propCount += buildCorridorDressing(group, biome, grad, theme); // cycle 381
    propCount += buildDungeonPolyforkProps(group, polyforkPlan); // cycle 396
    propCount += buildBossArenaDressing(group, grad, theme); // cycle 407
    propCount += buildCombatSetPieces(group, grad, theme); // cycle 409
    if (currentDungeonId === 'fushimi' && goalRoom) {
      buildFushimiGoalTorii(group, grad, goalRoom.wx, goalRoom.wz);
    } else if (currentDungeonId === 'dotonbori' && goalRoom) {
      buildDotonboriGoalArch(group, grad, goalRoom.wx, goalRoom.wz);
    } else if (currentDungeonId === 'okinawa' && goalRoom) {
      buildOkinawaGoalCoralArch(group, grad, goalRoom.wx, goalRoom.wz);
    } else if (currentDungeonId === 'sapporo' && goalRoom) {
      buildSapporoGoalIceArch(group, grad, goalRoom.wx, goalRoom.wz);
    } else if (currentDungeonId === 'sumida' && goalRoom) {
      buildSumidaGoalGate(group, grad, goalRoom.wx, goalRoom.wz);
    } else if (currentDungeonId === 'meiji' && goalRoom) {
      buildMeijiGoalGate(group, grad, goalRoom.wx, goalRoom.wz);
    } else if (biome.id === 'shrine' && Assets && goalRoom) {
      Assets.mount('dng_torii', group, { x: goalRoom.wx, y: 0, z: goalRoom.wz - 1.6, scale: 0.8 });
    }
    // Cycle 381: Polyfork spirit lantern (GLB only, CC BY 4.0 /
    // Polyfork license, credit in POLYFORK-CREDITS.md) marking the
    // entrance room in every dungeon; 7 primitives, one mount.
    if (Assets && Assets.mount) {
      Assets.mount('pf_spirit-lantern', group, { x: -2.4, y: 0, z: EXIT_PAD.z, scale: 0.72, rotY: 0.5 });
      colliders.push({ x: -2.4, z: EXIT_PAD.z, r: 0.45 });
    }
    [[goalRoom ? goalRoom.wx : -7, goalRoom ? goalRoom.wz : -6, theme.accent, 42],
     [SPAWN.x, SPAWN.z, 0xffb36b, 36]].forEach(([lx, lz, lc, li]) => {
      const pl = new THREE.PointLight(lc, li, 24, 1.8);
      pl.position.set(lx, 3.4, lz);
      group.add(pl);
      const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 8, 6)), track(new THREE.MeshBasicMaterial({ color: lc })));
      orb.position.copy(pl.position);
      group.add(orb);
    });

    // Cycle 297: player lantern — bright around the player, dimmer
    // with distance (fog in game.js), never pitch black.
    lantern = new THREE.PointLight(dDef.lanternColor || 0xffd9a0, 55, 17, 1.7);
    lantern.position.set(spawnInfo.x, 3.2, spawnInfo.z);
    group.add(lantern);

    // 2. Entrance-room up stair (cycle 424, user feedback). This
    // used to be a surface-return pad on every floor, so deep floors
    // had elevator + down stair + straight-to-surface but no stair
    // back to the floor above. Now floor 1 keeps the surface
    // entrance; deeper floors climb to the previous floor. Surface
    // return from depth is the elevator or a return-charm item.
    const stairPlan = stairPlanForFloor(currentFloor, dDef.floorCount);
    const upStair = stairPlan.up;
    const exitRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 22),
      new THREE.MeshBasicMaterial({ color: upStair.kind === 'surface' ? 0xffd166 : 0x8fc79b, side: THREE.DoubleSide })
    );
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(EXIT_PAD.x, 0.06, EXIT_PAD.z);
    group.add(exitRing);
    // Three ascending steps so it reads as a staircase, not a pad.
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.2 - i * 0.35, 0.22 + i * 0.2, 0.62)),
        wallMat
      );
      step.position.set(EXIT_PAD.x, 0.11 + i * 0.1, EXIT_PAD.z + 0.55 - i * 0.55);
      group.add(step);
    }
    const exitPadLabel = upStair.kind === 'surface'
      ? (currentDungeonId === 'fushimi' ? '후시미 입구로 나가기'
        : (currentDungeonId === 'dotonbori' ? '도톤보리 입구로 나가기'
          : (currentDungeonId === 'okinawa' ? '산호 동굴 입구로 나가기'
            : (currentDungeonId === 'sapporo' ? '빙설 회랑 입구로 나가기'
              : (currentDungeonId === 'sumida' ? '스미다 수로 입구로 나가기'
                : (currentDungeonId === 'meiji' ? '메이지신궁 숲 입구로 나가기' : '지상 입구로 나가기'))))))
      : `${upStair.targetFloor}층으로 올라가는 계단`;
    exitPad = {
      x: EXIT_PAD.x, z: EXIT_PAD.z,
      upKind: upStair.kind, targetFloor: upStair.targetFloor,
      labelEl: makeLabel('world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">${exitPadLabel}</span>`
        + (upStair.kind === 'surface' ? '' : '<span class="nb-title">귀환은 엘리베이터·귀환의 부적</span>'))
    };
    exitPad.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract(exitPad.upKind === 'surface'
          ? { kind: 'dungeon_exit', dungeonId: currentDungeonId, x: exitPad.x, z: exitPad.z }
          : { kind: 'dungeon_stairs_up', dungeonId: currentDungeonId, targetFloor: exitPad.targetFloor, x: exitPad.x, z: exitPad.z });
      }
    });

    // 3. Elevator Console on every elevator floor (Shibuya 5/10/15/20F, Fushimi 5/10/15F)
    if (isElevatorFloor) {
      const unlockedList = (window.KotobaRpg && window.KotobaRpg.getDungeonProgress)
        ? window.KotobaRpg.getDungeonProgress(currentDungeonId).unlockedElevators
        : (window.KotobaRpg && window.KotobaRpg.state ? window.KotobaRpg.state.unlockedElevators : [1]);
      const unlocked = Array.isArray(unlockedList) && unlockedList.includes(currentFloor);
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.25, 0.22, 16),
        new THREE.MeshBasicMaterial({ color: unlocked ? 0x8fc79b : 0x8fb4c2 })
      );
      pad.position.set(ELEVATOR_PAD.x, 0.11, ELEVATOR_PAD.z);
      group.add(pad);
      elevatorPad = {
        x: ELEVATOR_PAD.x, z: ELEVATOR_PAD.z, floor: currentFloor, unlocked, pad,
        labelEl: makeLabel(
          'world-marker interactive-marker shop-door-badge' + (unlocked ? ' done' : ''),
          `<span class="nb-ico">${ico('bolt')}</span><span class="nb-name">${currentFloor}층 엘리베이터</span><span class="nb-title">${unlocked ? '엘리베이터 이동' : '봉인 해제 (3문제)'}</span>`
        )
      };
      elevatorPad.labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (elevatorPad && window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'dungeon_elevator', dungeonId: currentDungeonId, floor: elevatorPad.floor, unlocked: elevatorPad.unlocked, x: elevatorPad.x, z: elevatorPad.z });
        }
      });
    }

    // 4. Spawn Breakable Glitch Ores & Shrine Pots (Stardew Mines loop!)
    const breakCount = isBossFloor ? 10 : floorType === 'treasure' ? 28 : floorType === 'rest' ? 14 : 20 + (currentFloor % 3); // cycle 403
    // Cycle 296: ores cluster by room role; the ladder ore hides in the
    // goal room so exploration, not random breaking, finds the way down.
    const oreRooms = layout ? layout.rooms.filter((r) => r.role !== 'entrance' && r.role !== 'elevator')
      .sort((a, b) => b.depth - a.depth) : [];
    const ladderHolderIdx = 0;
    const relicSpots = [];
    for (let i = 0; i < breakCount; i++) {
      const oreRoom = i === 0 && goalRoom ? goalRoom
        : oreRooms.length ? oreRooms[i % oreRooms.length] : null;
      let spot = null;
      if (oreRoom) {
        for (const pt of roomPoints(oreRoom, rng)) {
          if (placed.some((q) => Math.hypot(pt.x - q.x, pt.z - q.z) < 1.2 + (q.r || 0))) continue;
          spot = pt; break;
        }
      }
      if (!spot) spot = sampleSpot(rng, placed, 1.35, true) || { x: SPAWN.x, z: SPAWN.z };
      placed.push({ x: spot.x, z: spot.z, r: 0.85 });
      relicSpots.push({ x: spot.x, z: spot.z, isPot: i % 3 === 0,
        rot: rng() * Math.PI * 2, scale: 0.95 + rng() * 0.3 });
    }
    // Cycle 406: sealed urns + crystal clusters, instanced parts.
    for (const pl of relicSpots) {
      pl.colorHex = pl.isPot
        ? [0xc2410c, 0xa16207, 0x9a3412][Math.floor(rng() * 3)]
        : biome.oreColor;
    }
    const relicRefs = buildRelicInstances(group, grad, relicSpots.map((pl) => ({
      pl, parts: RELIC_BREAKABLE_PARTS[pl.isPot ? 'pot' : 'ore']
    })));
    relicSpots.forEach((pl, idx) => {
      const brk = {
        id: 'brk_' + idx,
        isPot: pl.isPot,
        isProp: false,
        x: pl.x,
        z: pl.z,
        hp: pl.isPot ? 22 : 34 + currentFloor * 2,
        alive: true,
        hasLadder: false, // cycle 297: stairs are visible, not ore-hidden
        holder: null,
        instParts: relicRefs[idx]
      };
      breakables.push(brk);
      colliders.push({ x: pl.x, z: pl.z, r: 0.55, ref: brk });
    });

    // 5. Treasure chest on EVERY floor (cycle 297: it only spawned on
    // odd/treasure floors, so half the floors looked chest-less).
    if (!isBossFloor) {
      spawnChestAt(chestPos[0], chestPos[1], isSpecialChestFloor(currentFloor, currentDungeonId));
      if (chest) colliders.push({ x: chestPos[0], z: chestPos[1], r: 0.7 });
    }
    // 5a2. Event-room shrine (cycle 358; cycle 405: rest floors too —
    // their event room was the only shrine-less one, 20 rooms, while
    // the minimap still marked it as the shrine).
    if (!isBossFloor && layout) {
      const evRoom = layout.rooms.find((r) => r.role === 'event');
      if (evRoom) {
        spawnEventShrineAt(evRoom.wx, evRoom.wz);
        if (eventShrine) colliders.push({ x: evRoom.wx, z: evRoom.wz, r: 0.8 });
      }
    }
    // 5a1. Spike-trap room (cycle 361): visible plates with a warning
    // phase; ordinary combat/event/goal flow is unchanged.
    if (trapRoom) spawnTrapRoom(trapRoom);
    // 5a. Stairs visible from entry in the goal room (cycle 297).
    // Boss floors still reveal them after the boss falls.
    if (!isBossFloor && floorType !== 'rest') {
      spawnLadderAt(ladderPos[0], ladderPos[1]);
      if (ladder) colliders.push({ x: ladderPos[0], z: ladderPos[1], r: 0.55 });
    }

    // 5b. Rest floor: healing spring + ladder already revealed; cycle
    // 405 guards only the side combat rooms, the spring path is safe.
    if (floorType === 'rest') {
      const springRing = new THREE.Mesh(
        track(new THREE.RingGeometry(1.15, 1.55, 24)),
        track(new THREE.MeshBasicMaterial({ color: 0x8fc79b, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }))
      );
      springRing.rotation.x = -Math.PI / 2;
      springRing.position.set(springRoom ? springRoom.wx : 0, 0.07, springRoom ? springRoom.wz : -6.2);
      const springCore = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.85, 1.05, 0.35, 14)),
        track(new THREE.MeshBasicMaterial({ color: 0x1d7a4d }))
      );
      springCore.position.set(springRoom ? springRoom.wx : 0, 0.18, springRoom ? springRoom.wz : -6.2);
      group.add(springRing, springCore);
      healPad = {
        x: springRoom ? springRoom.wx : 0, z: springRoom ? springRoom.wz : -6.2, used: false, ring: springRing,
        labelEl: makeLabel('world-marker interactive-marker shop-door-badge', `<span class="nb-ico">${ico('gift')}</span><span class="nb-name">휴식의 샘</span><span class="nb-title">HP 50% 회복</span>`)
      };
      healPad.labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (healPad && !healPad.used && window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'dungeon_heal', x: healPad.x, z: healPad.z });
        }
      });
      spawnLadderAt(ladderPos[0], ladderPos[1]);
    }

    // 6. Spawn Floor Monsters (or Dungeon Boss!)
    if (isBossFloor) {
      const bId = (dDef.bossFloors && dDef.bossFloors[currentFloor]) || (currentFloor === 10 ? 'tengu' : 'overlord');
      const baseBoss = getMonsterDef(bId, currentDungeonId);
      // Clone: boss ATK scales +2%/floor without mutating shared data.
      // Cycle 44: NG+ multiplies boss HP/ATK too (parry % damage and
      // ougi scale with it, so the fight length grows, not just risk).
      const ngBoss = window.KotobaRpg && window.KotobaRpg.getEnemyScale
        ? window.KotobaRpg.getEnemyScale() : { hpMult: 1, atkMult: 1 };
      const bDef = Object.assign({}, baseBoss, {
        atk: Math.round(baseBoss.atk * (1 + (currentFloor - 1) * (BAL.BOSS_ATK_SCALE_PER_FLOOR || 0.02)) * ngBoss.atkMult),
        hp: Math.round(baseBoss.hp * ngBoss.hpMult)
      });
      const vis = makeMobVisual(bDef);
      const bossX = goalRoom ? goalRoom.wx : 0, bossZ = goalRoom ? goalRoom.wz : -5.5;
      vis.group.position.set(bossX, 0, bossZ);
      group.add(vis.group);
      const weakEl = window.KotobaData.elements.find((e) => e.id === bDef.weak) || window.KotobaData.elements[0];
      const labelEl = makeLabel(
        'world-marker npc-bubble anime',
        `<span class="nb-name">${bDef.nameJa}</span><span class="nb-title">BOSS · 弱:${weakEl.kanji}</span>`
      );
      bossRef = {
        id: 'boss_' + currentFloor,
        mobId: bId,
        def: bDef,
        weakEl,
        x: bossX, z: bossZ,
        hp: bDef.hp,
        maxHp: bDef.hp,
        stagger: 0,
        staggeredTimer: 0,
        alive: true,
        atkCd: 2.2,
        specialCd: 4.5,
        teleTimer: 0,
        stunTimer: 0,
        phase: 0,
        aiState: 'chase', aiTimer: 2, dashVx: 0, dashVz: 0,
        targetX: bossX, targetZ: bossZ, burstLeft: 0, burstTimer: 0,
        healCd: 0, summonCd: 0, ownerId: null, airY: null,
        homeX: bossX, homeZ: bossZ, roomId: goalRoom ? goalRoom.id : -1, aggro: false, spawnTimer: 0.8,
        hitFlash: 0, breakGauge: 0, kbVx: 0, kbVz: 0, dyingTimer: 0,
        golden: false, fleeTimer: 0,
        bossPhase: 1, patternCd: 3.2, patternIdx: 0, windup: null,
        chargeTimer: 0, chargeHitDone: false,
        vis,
        labelEl
      };
      mobs.push(bossRef);
      // Cycle 355: guardians in the boss floor's combat rooms.
      // Village biome mobs cap below the boss floor, so mirror the
      // normal spawn fallback: floor-eligible first, else whole pool.
      const guardianEligible = biome.mobs.filter((id) => {
        const d = getMonsterDef(id, currentDungeonId);
        return d && !d.isBoss && id !== bId
          && (!d.floors || (currentFloor >= d.floors[0] && currentFloor <= d.floors[1]));
      });
      const guardianPool = guardianEligible.length ? guardianEligible
        : biome.mobs.filter((id) => {
          const d = getMonsterDef(id, currentDungeonId);
          return d && !d.isBoss && id !== bId;
        });
      bossGuardianRooms(layout ? layout.rooms : []).forEach((gr, gi) => {
        if (!guardianPool.length) return;
        // Cycle 410: guardian pairs, matching the pack plan — one mob
        // alone in a 12-20m combat room read as empty.
        for (let k = 0; k < 2; k++) {
          const spot = roomPoints(gr, rng).find((pt) =>
            !placed.some((q) => Math.hypot(pt.x - q.x, pt.z - q.z) < 1.4 + (q.r || 0)));
          if (!spot) return;
          placed.push({ x: spot.x, z: spot.z, r: 1.0 });
          spawnDungeonMob(guardianPool[(gi * 2 + k) % guardianPool.length], spot.x, spot.z, { roomId: gr.id });
        }
      });
    } else {
      const mobPlan = floorMobPlan(layout); // cycle 405: no empty mob rooms
      const mobCount = mobPlan.count;
      // Floor-filter the biome pool (each def carries its floor range), then
      // shuffle so the widened pool actually rotates through spawns.
      const eligible = biome.mobs.filter((id) => {
        const d = getMonsterDef(id, currentDungeonId);
        return d && (!d.floors || (currentFloor >= d.floors[0] && currentFloor <= d.floors[1]));
      });
      const pool = (eligible.length ? eligible : biome.mobs).slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      // Cycle 296: mobs belong to rooms and wake when the player enters.
      for (let i = 0; i < mobCount; i++) {
        const mobId = pool[i % pool.length];
        const mr = layout ? layout.rooms[mobPlan.roomIds[i]] : null;
        let spot = null;
        if (mr) {
          for (const pt of roomPoints(mr, rng)) {
            if (placed.some((q) => Math.hypot(pt.x - q.x, pt.z - q.z) < 1.4 + (q.r || 0))) continue;
            spot = pt; break;
          }
        }
        if (!spot) spot = sampleSpot(rng, placed, 1.7, true) || { x: SPAWN.x, z: SPAWN.z };
        placed.push({ x: spot.x, z: spot.z, r: 1.0 });
        spawnDungeonMob(mobId, spot.x, spot.z, { roomId: mr ? mr.id : -1 });
      }
      // Rare events (cycle 8 golden, cycle 9 split): one per-visit roll —
      // golden mob 10% (big payout) + kotodama wisp 6% (guaranteed new
      // word). Both flee and despawn in 18s. If no uncollected word is
      // left, the wisp slot falls back to a golden mob.
      // Cycle 42: date+floor seeded roll + one spawn chance per
      // floor per day (claimRareFloor) — exit/re-enter no longer
      // rerolls the golden/wisp. XP also decays with farmMult via
      // the onKill third argument (yen already did).
      // Cycle 127: KST date seed, matching claimRareFloor's farmLog
      // day — a device-local seed rerolled the rare spawn at a
      // different midnight than the once-per-day claim reset.
      const daySeed = (() => { const d = new Date(Date.now() + 9 * 60 * 60 * 1000); return (d.getUTCFullYear() * 372 + (d.getUTCMonth() + 1) * 31 + d.getUTCDate()) * 131 + currentFloor + (dDef.seedOffset || 0); })();
      const rareRoll = mulberry32(daySeed * 2654435761 % 4294967296)();
      const rareAllowed = !window.KotobaRpg || !window.KotobaRpg.claimRareFloor
        || rareRoll >= 0.16 || window.KotobaRpg.claimRareFloor(currentFloor, currentDungeonId);
      if (floorType !== 'rest' && rareAllowed && rareRoll < 0.16) { // cycle 405: rare stays off rest floors
        const rewardRoom = layout && layout.rooms.find((r) => r.role === 'reward');
        const spot = rewardRoom
          ? roomPoints(rewardRoom, rng).find((pt) =>
              !placed.some((q) => Math.hypot(pt.x - q.x, pt.z - q.z) < 1.4 + (q.r || 0)))
          : sampleSpot(rng, placed, 1.7, true);
        if (spot) {
          const rareId = pool[Math.floor(mulberry32(daySeed * 40503 % 4294967296)() * pool.length)] || 'slime';
          const base = getMonsterDef(rareId, currentDungeonId) || RpgData.MONSTERS.slime;
          const Study = window.KotobaStudy;
          const wispWord = rareRoll >= 0.10 && Study && Study.pickUncollectedWord
            ? Study.pickUncollectedWord() : null;
          if (wispWord) {
            const wispDef = Object.assign({}, base, {
              nameJa: '言霊ウィスプ', nameKo: '언령 위습',
              hp: Math.round(base.hp * 0.6), xp: base.xp * 2, yen: base.yen * 2,
              dropId: 'kotodama_stone', dropChance: 0.5, tint: 0x2dd4bf, isWisp: true
            });
            goldenRef = spawnDungeonMob(rareId, spot.x, spot.z, {
              golden: true, wisp: true, wispWord, defOverride: wispDef
            });
            if (goldenRef) goldenRef.labelEl.innerHTML = `<span class="nb-name">★言霊ウィスプ</span><span class="nb-title">잡으면 새 단어 확정!</span>`;
            announceRare(goldenRef, 'wisp', base.nameJa);
          } else {
            const goldenDef = Object.assign({}, base, {
              nameJa: '金' + base.nameJa, nameKo: '황금 ' + base.nameKo,
              hp: Math.round(base.hp * 0.75), xp: base.xp * 3, yen: base.yen * 6,
              dropId: 'kotodama_stone', dropChance: 1.0, tint: 0xe9b44c, isGolden: true
            });
            goldenRef = spawnDungeonMob(rareId, spot.x, spot.z, { golden: true, defOverride: goldenDef });
            if (goldenRef) goldenRef.labelEl.innerHTML = `<span class="nb-name">★金${base.nameJa}</span><span class="nb-title">도망가기 전에 잡아라!</span>`;
            announceRare(goldenRef, 'golden', base.nameJa);
          }
        }
      }
      // Cycle 8 rare floor event: kotodama storm — yen drops double.
      floorEvent = (floorType === 'combat' || floorType === 'treasure') && mulberry32(daySeed * 2246822519 % 4294967296)() < 0.12 ? 'storm' : null; // seeded: no re-entry reroll
    }

    return {
      dungeonId: currentDungeonId,
      dungeonDef: dDef,
      dungeonNameKo: dDef.name.shortKo,
      floor: currentFloor,
      floorCount: dDef.floorCount,
      biome,
      theme,
      isBossFloor,
      floorType,
      floorTypeLabel: FLOOR_TYPE_LABEL[floorType],
      floorEvent,
      // Cycle 9: coarse rare-event hint (kind + direction only, no coords).
      rareHint: goldenRef && goldenRef.alive
        ? { kind: goldenRef.wisp ? 'wisp' : 'golden', direction: rareDirectionLabel(goldenRef.x, goldenRef.z) }
        : null,
      templateId,
      objective: getObjectiveText(),
      spawnPos: { x: spawnInfo.x, z: spawnInfo.z },
      spawnRoom: spawnInfo.room
    };
  }

  function resolveCollision(nx, nz, radius) {
    let x = Math.max(-29.8, Math.min(29.8, nx));
    let z = Math.max(-29.8, Math.min(29.8, nz));
    const pr = radius == null ? 0.55 : radius;
    for (const c of colliders) {
      if (c.ref && !c.ref.alive) continue;
      const dx = x - c.x, dz = z - c.z;
      const minD = c.r + pr;
      const d = Math.hypot(dx, dz);
      if (d < minD) {
        if (d < 0.001) { x = c.x + minD; continue; }
        x = c.x + (dx / d) * minD;
        z = c.z + (dz / d) * minD;
      }
    }
    // Cycle 296: push the circle out of solid wall cells (rooms/corridors).
    if (layout) {
      for (let pass = 0; pass < 3; pass++) {
        const gx = Math.round(x / TILE) + HALF, gy = Math.round(z / TILE) + HALF;
        let pushed = false;
        for (let cy = gy - 1; cy <= gy + 1; cy++) for (let cx = gx - 1; cx <= gx + 1; cx++) {
          const solid = cx < 0 || cy < 0 || cx >= GRID || cy >= GRID || !layout.grid[cellKey(cx, cy)];
          if (!solid) continue;
          const minX = cellCX(cx) - 1, maxX = cellCX(cx) + 1;
          const minZ = cellCX(cy) - 1, maxZ = cellCX(cy) + 1;
          const nearX = Math.max(minX, Math.min(maxX, x));
          const nearZ = Math.max(minZ, Math.min(maxZ, z));
          const dx = x - nearX, dz = z - nearZ;
          const d2 = dx * dx + dz * dz;
          if (d2 >= pr * pr) continue;
          if (d2 > 0.0001) {
            const d = Math.sqrt(d2);
            x = nearX + (dx / d) * pr; z = nearZ + (dz / d) * pr;
          } else {
            // Center inside the wall cell: exit through the nearest face.
            const faces = [
              { v: x - minX, nx: minX - pr, nz: z }, { v: maxX - x, nx: maxX + pr, nz: z },
              { v: z - minZ, nx: x, nz: minZ - pr }, { v: maxZ - z, nx: x, nz: maxZ + pr }
            ].sort((a, b) => a.v - b.v);
            x = faces[0].nx; z = faces[0].nz;
          }
          pushed = true;
        }
        if (!pushed) break;
      }
    }
    return {
      x: Math.max(-29.8, Math.min(29.8, x)),
      z: Math.max(-29.8, Math.min(29.8, z))
    };
  }

  function markHealUsed() {
    if (!healPad) return;
    healPad.used = true;
    if (healPad.ring) healPad.ring.material.opacity = 0.25;
    healPad.labelEl.classList.add('done');
    healPad.labelEl.innerHTML = '<span class="nb-name">휴식의 샘</span><span class="nb-title">회복 완료</span>';
  }

  function makeOrbVisual(isItem) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(isItem ? 0.30 : 0.22, 0),
      new THREE.MeshBasicMaterial({ color: isItem ? 0x8fc79b : 0xe9b44c })
    );
    g.add(core);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(isItem ? 0.34 : 0.24, isItem ? 0.48 : 0.34, 16),
      new THREE.MeshBasicMaterial({
        color: isItem ? 0x7df9ff : 0xfff3b0,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.22;
    g.add(halo);
    return { group: g, core, halo };
  }

  // Cycle 582: optional second drop roll. Sapporo's ice-shard quest
  // item only dropped from yuki_onna (floors 11-20), which never
  // spawns in Sapporo's 1-10F biomes, so its own mobs carry it extra.
  // Cycle 621: item drops ignored the floor-revisit farmMult that
  // yen/XP already obeyed (cycle 620), so an exhausted floor still
  // paid full-rate mob/extra/breakable items forever. Scale every
  // dungeon item chance by farmMult (decayed x0.4, exhausted 0),
  // matching outskirts. Golden/wisp rares are exempt: they spawn
  // once per floor per day (claimRareFloor), so their guaranteed
  // drop is not a repeat-farm surface.
  function dungeonDropChance(baseChance, dropMult, mult) {
    const base = Math.max(0, Number(baseChance) || 0);
    const dm = Number(dropMult) > 0 ? Number(dropMult) : 1;
    const fm = mult == null ? 1 : Math.max(0, Number(mult) || 0);
    return Math.min(1.0, base * dm * fm);
  }
  function rollMobDrop(mob, stats) {
    if (!mob || !mob.def || !mob.def.dropId) return null;
    const mult = mob.golden ? 1 : farmMult;
    const chance = dungeonDropChance(mob.def.dropChance, stats && stats.dropMult, mult);
    return Math.random() < chance ? mob.def.dropId : null;
  }
  function rollExtraDrop(def, stats, mob) {
    if (!def || !def.extraDropId) return null;
    const mult = mob && mob.golden ? 1 : farmMult;
    const chance = dungeonDropChance(def.extraDropChance, stats && stats.dropMult, mult);
    return Math.random() < chance ? def.extraDropId : null;
  }

  function spawnLootOrb(x, z, yen, itemId) {
    if (!roomGroup) return;
    const orbsToMake = [];
    if (yen > 0) {
      const coinCount = yen >= 500 ? 2 : 1;
      const perCoin = Math.round(yen / coinCount);
      for (let c = 0; c < coinCount; c++) orbsToMake.push({ yen: perCoin, itemId: null });
    }
    if (itemId) orbsToMake.push({ yen: 0, itemId });

    orbsToMake.forEach((spec, idx) => {
      const vis = makeOrbVisual(!!spec.itemId);
      const ang = Math.random() * Math.PI * 2 + idx * 2.1;
      const popSpd = 2.2 + Math.random() * 1.6;
      vis.group.position.set(x, 0.55, z);
      roomGroup.add(vis.group);
      lootOrbs.push({
        mesh: vis.group,
        core: vis.core,
        halo: vis.halo,
        x,
        y: 0.55,
        z,
        vx: Math.cos(ang) * popSpd,
        vy: 4.6 + Math.random() * 1.4,
        vz: Math.sin(ang) * popSpd,
        age: 0,
        pulling: false,
        pullSpeed: 0,
        yen: spec.yen || 0,
        itemId: spec.itemId || null,
        life: 32
      });
    });
  }

  function spawnProjectile(x, z, vx, vz, dmg, color, opts) {
    if (!roomGroup) return;
    const o = opts || {};
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(o.radius || 0.24, 8, 6),
      new THREE.MeshBasicMaterial({ color: color || 0xd96c75 })
    );
    if (o.kind === 'web') mesh.scale.set(1.5, 0.55, 1.5);
    mesh.position.set(x, 0.9, z);
    roomGroup.add(mesh);
    projectiles.push({ mesh, x, z, vx, vz, dmg, life: 4.5, kind: o.kind || null, slowPct: o.slowPct || 0, slowSec: o.slowSec || 0, srcName: o.srcName || null });
  }

  function spawnFrostZone(x, z, dmg, srcName) {
    if (!roomGroup) return;
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 28),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.07, z);
    roomGroup.add(mesh);
    frostZones.push({ mesh, x, z, r: 2.6, dmg, srcName, phase: 'warn', timer: 0.95, tick: 0 });
  }

  function playerAttack(origin, forward, range, baseDmg, elemId, critChance, callbacks, opts) {
    const atkOpts = opts || {};
    if (!active) return { hitCount: 0 };
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { dropMult: 1, yenMult: 1 };
    let hitCount = 0;

    // 1. Hit Breakable Ores, Pots & destructible props (Stardew Mining!)
    for (const b of breakables) {
      if (!b.alive) continue;
      const dx = b.x - origin.x;
      const dz = b.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + 0.75) continue;
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, dist);
      if (dist > 1.5 && dot < 0.12) continue;

      hitCount++;
      b.hp -= baseDmg;
      fxBurst(b.x, 0.8, b.z, b.isProp ? 0xd6c39a : 0x9be7ff, 8, 3.4);
      if (callbacks && callbacks.onHit) callbacks.onHit(b.x, b.z, Math.round(baseDmg), 'normal', b.isProp ? '破!' : b.isPot ? '割!' : '鉱!');
      if (b.hp <= 0) {
        b.alive = false;
        if (b.instParts && b.instParts.length) {
          const dummy = new THREE.Object3D();
          dummy.position.set(b.x, -5, b.z);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          for (const part of b.instParts) {
            part.mesh.setMatrixAt(part.idx, dummy.matrix);
            part.mesh.instanceMatrix.needsUpdate = true;
          }
        } else if (b.holder) b.holder.visible = false;
        fxBurst(b.x, 0.8, b.z, 0xe9b44c, 16, 4.6);
        const yenDrop = Math.round((b.isProp ? 50 + currentFloor * 8 : 180 + currentFloor * 45) * stats.yenMult * (BAL.BREAK_YEN_MULT || 0.4) * farmMult * (floorEvent === 'storm' ? 2 : 1));
        let itemDrop = null;
        if (b.isProp) {
          if (Math.random() < dungeonDropChance(0.12, 1, farmMult)) itemDrop = 'gin_no_suna';
        } else if (b.isPot) {
          const roll = Math.random();
          if (roll < dungeonDropChance(0.20, 1, farmMult)) itemDrop = 'onigiri';
          else if (roll < dungeonDropChance(0.44, 1, farmMult)) itemDrop = 'gin_no_suna';
        } else {
          const roll = Math.random();
          if (roll < Math.min(0.7, dungeonDropChance(0.42, stats.dropMult, farmMult))) itemDrop = 'kotodama_stone';
          else if (roll < dungeonDropChance(0.72, 1, farmMult)) itemDrop = 'gin_no_suna';
        }
        spawnLootOrb(b.x, b.z, yenDrop, itemDrop);

        // Reveal hidden ladder! (props don't count toward the ore hunt)
        const remBreak = breakables.filter((x) => x.alive && !x.isProp).length;
        if (b.hasLadder || (!ladder && remBreak === 0 && !bossRef)) {
          spawnLadderAt(b.x, b.z);
          if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
        }
      }
    }

    // 2. Hit Monsters & Bosses
    for (const m of mobs) {
      if (!m.alive || m.spawnTimer > 0) continue;
      const dx = m.x - origin.x;
      const dz = m.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + (m.def.radius || 0.8)) continue;
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, dist);
      if (dist > 1.5 && dot < 0.12) continue;

      hitCount++;
      const isWeak = m.def.weak === elemId;
      const isCrit = Math.random() < (critChance || 0.1);
      // Kanji Golem front shield check (reduced frontal damage unless weak or flanking from behind!)
      let shieldMult = 1.0;
      if (m.def.behavior === 'shield_slam' && !isWeak) {
        const mobFwdX = Math.sin(m.vis.group.rotation.y);
        const mobFwdZ = Math.cos(m.vis.group.rotation.y);
        const facingPlayer = (mobFwdX * (-dx) + mobFwdZ * (-dz)) / Math.max(0.001, dist);
        if (facingPlayer > 0.35) shieldMult = 0.5;
      }
      if (m.def.behavior === 'mimic' && !isWeak) shieldMult = Math.min(shieldMult, 0.75);
      const staggerMult = m.staggeredTimer > 0 ? 1.65 : 1.0;
      const dmg = Math.max(4, Math.round(baseDmg * (isWeak ? 1.5 : 1.0) * (isCrit ? 1.45 : 1.0) * shieldMult * staggerMult));
      m.hp = Math.max(0, m.hp - dmg);
      m.aggro = true;
      m.hitFlash = 0.12;
      // Break gauge: weak hits build it; only a full gauge stuns, so mobs
      // get to act between hits instead of being stun-locked (A-1).
      let broke = false;
      if (m.def.isBoss) {
        m.stagger = Math.min(100, m.stagger + (isWeak ? 22 : 9) + (atkOpts.finisher ? 8 : 0));
        if (m.stagger >= 100) {
          m.stagger = 0;
          m.staggeredTimer = 5.0;
          broke = true;
        }
      } else {
        m.breakGauge = (m.breakGauge || 0) + (isWeak ? 45 : 15) + (atkOpts.finisher ? 25 : 0);
        if (m.breakGauge >= 100) {
          m.breakGauge = 0;
          m.stunTimer = Math.max(m.stunTimer, 0.95);
          broke = true;
        }
        // Knockback as velocity with decay (integrated in update).
        const kbSpd = (isWeak ? 5.2 : 3.4) * (atkOpts.knockMult || 1);
        m.kbVx = (dx / Math.max(0.1, dist)) * kbSpd;
        m.kbVz = (dz / Math.max(0.1, dist)) * kbSpd;
      }

      if (callbacks && callbacks.onHit) {
        const kind = broke ? 'break' : isWeak ? 'weak' : isCrit ? 'crit' : 'normal';
        const txt = shieldMult < 1 ? `堅 ${dmg}` : broke ? `BREAK! ${dmg}` : isWeak ? `弱点! ${dmg}` : String(dmg);
        callbacks.onHit(m.x, m.z, dmg, kind, txt);
      }

      if (m.hp <= 0) {
        startDeath(m, m.golden ? rareColor(m) : 0xff8fab);
        const yenDrop = Math.round(m.def.yen * stats.yenMult * (BAL.MOB_YEN_MULT || 0.4) * farmMult * (floorEvent === 'storm' ? 2 : 1));
        const dropped = rollMobDrop(m, stats);
        spawnLootOrb(m.x, m.z, yenDrop, dropped);
        const extra = rollExtraDrop(m.def, stats, m);
        if (extra) spawnLootOrb(m.x, m.z, 0, extra);
        if (Rpg) Rpg.recordKill(m.mobId, m.def);
        if (callbacks && callbacks.onKill) callbacks.onKill(m.def, yenDrop, farmMult);
        checkRoomClear(m, callbacks); // cycle 360
        grantWispWord(m); // cycle 9: no-op unless this was the wisp

        if (m.def.isBoss) {
          spawnChestAt(m.homeX, m.homeZ - 3, true);
          spawnLadderAt(m.homeX, m.homeZ + 3);
          if (callbacks && callbacks.onBossDefeated) callbacks.onBossDefeated(m.def, currentFloor);
        } else {
          // If all monsters cleared and ladder not yet revealed, reveal ladder!
          const remMobs = mobs.filter((x) => x.alive && !x.golden).length;
          if (!ladder && remMobs === 0) {
            spawnLadderAt(m.x, m.z);
            if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
          }
        }
      } else {
        m.labelEl.innerHTML = `<span class="nb-name">${m.def.nameJa}</span><span class="nb-title">弱:${m.weakEl.kanji} · HP ${m.hp}</span>`;
      }
    }

    return { hitCount };
  }

  function applyOugiAoe(mult, callbacks, origin) {
    if (!active) return;
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { atk: 24, slashBase: 30, dropMult: 1, yenMult: 1 };
    const dmg = Math.round((stats.slashBase || stats.atk + 6) * 3.8 * (mult || 1.2));
    const at = origin || lastPlayerPos;
    for (const m of mobs) {
      if (!ougiHitsMob(m, at)) continue;
      if (at && !hasLineOfSight(at.x, at.z, m.x, m.z)) continue;
      m.hp = Math.max(0, m.hp - dmg);
      m.stunTimer = 1.6;
      if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, dmg, 'break', `奥義 ${dmg}!`);
      if (m.hp <= 0) {
        startDeath(m, m.golden ? rareColor(m) : 0xe9b44c);
        const yenDrop = Math.round(m.def.yen * stats.yenMult * (BAL.MOB_YEN_MULT || 0.4) * farmMult * (floorEvent === 'storm' ? 2 : 1));
        const dropped = rollMobDrop(m, stats);
        spawnLootOrb(m.x, m.z, yenDrop, dropped);
        const extraOugi = rollExtraDrop(m.def, stats, m);
        if (extraOugi) spawnLootOrb(m.x, m.z, 0, extraOugi);
        if (Rpg) Rpg.recordKill(m.mobId, m.def);
        if (callbacks && callbacks.onKill) callbacks.onKill(m.def, yenDrop, farmMult);
        checkRoomClear(m, callbacks); // cycle 360
        grantWispWord(m);
        if (m.def.isBoss) {
          spawnChestAt(m.homeX, m.homeZ - 3, true);
          spawnLadderAt(m.homeX, m.homeZ + 3);
          if (callbacks && callbacks.onBossDefeated) callbacks.onBossDefeated(m.def, currentFloor);
        }
      } else if (m.labelEl) {
        m.labelEl.innerHTML = `<span class="nb-name">${m.def.nameJa}</span><span class="nb-title">弱:${m.weakEl.kanji} · HP ${m.hp}</span>`;
      }
    }
    if (!ladder && !bossRef && mobs.every((x) => !x.alive || x.golden)) {
      spawnLadderAt(layout ? layout.rooms[layout.goalId].wx : 0, layout ? layout.rooms[layout.goalId].wz : SPAWN.z);
      if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
    }
  }

  function applyBossParryResult(ok, callbacks, opts) {
    if (!bossRef || !bossRef.alive) return;
    if (ok) {
      const perfect = !opts || opts.perfect !== false;
      bossRef.staggeredTimer = perfect ? 6.0 : 3.5;
      bossRef.stagger = 0;
      bossRef.windup = null;
      bossRef.chargeTimer = 0;
      hideTelegraph(bossRef);
      const dmg = Math.round(bossRef.maxHp * (perfect ? 0.16 : 0.10));
      bossRef.hp = Math.max(1, bossRef.hp - dmg);
      if (callbacks && callbacks.onHit) callbacks.onHit(bossRef.x, bossRef.z, dmg, 'break', `PARRY ${dmg}!`);
    }
  }

  function markChestOpened() {
    if (!chest) return;
    chest.opened = true;
    chest.holder.visible = false;
    chest.labelEl.style.display = 'none';
  }

  function markEventShrineUsed() {
    if (!eventShrine) return;
    eventShrine.used = true;
    eventShrine.labelEl.style.display = 'none';
  }

  function markElevatorUnlocked() {
    if (!elevatorPad) return;
    elevatorPad.unlocked = true;
    if (elevatorPad.pad && elevatorPad.pad.material && elevatorPad.pad.material.color) {
      elevatorPad.pad.material.color.setHex(0x8fc79b);
    }
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    elevatorPad.labelEl.classList.add('done');
    elevatorPad.labelEl.innerHTML = `<span class="nb-ico">${ico('bolt')}</span><span class="nb-name">${elevatorPad.floor}층 엘리베이터</span><span class="nb-title">엘리베이터 이동</span>`;
  }

  function dungeonIdIsShibuyaFinal() { return currentDungeonId === 'shibuya' && currentFloor >= 20; }

  function update(dt, time, player, petPos, projectToScreen, callbacks) {
    if (!active) return { nearest: null, boss: null };
    revealExploredCells(layout, exploredCells, player.x, player.z); // cycle 365 minimap
    if (lantern) lantern.position.set(player.x, 3.2, player.z);
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { radar: false, healPer15s: 0 };

    // Pomeranian periodic heal passive!
    if (stats.healPer15s > 0) {
      pomHealTimer += dt;
      if (pomHealTimer >= 15) {
        pomHealTimer = 0;
        if (callbacks && callbacks.onDogHeal) callbacks.onDogHeal(stats.healPer15s);
      }
    }

    // Cycle 361: advance spike plates. Damage lands once per plate per
    // activation and only after the visible warning phase.
    if (trapState) {
      trapState.elapsed += dt;
      for (const plate of trapState.plates) {
        const decision = trapCycleDecision(trapState.elapsed, plate.offset);
        plate.spikes.position.y = -0.72 + decision.spike * 0.72;
        if (decision.phase === 'warn') {
          plate.ringMat.color.setHex(0xff8c42);
          plate.ringMat.opacity = 0.65 + Math.sin(time * 18) * 0.25;
        } else if (decision.phase === 'active') {
          plate.ringMat.color.setHex(0xff3b30);
          plate.ringMat.opacity = 0.95;
          const d = Math.hypot(player.x - plate.x, player.z - plate.z);
          if (d < TRAP_PLATE_RADIUS && plate.lastHitCycle !== decision.cycle) {
            plate.lastHitCycle = decision.cycle;
            if (callbacks && callbacks.onPlayerDamage) {
              callbacks.onPlayerDamage(trapDamageForFloor(currentFloor), '가시 함정');
            }
            if (callbacks && callbacks.onHit) callbacks.onHit(plate.x, plate.z, 0, 'break', '罠!');
            fxBurst(plate.x, 0.7, plate.z, 0xff6b5e, 10, 2.2);
          }
        } else {
          plate.ringMat.color.setHex(0xffd166);
          plate.ringMat.opacity = 0.35;
        }
      }
      const trapD = Math.hypot(player.x - trapState.x, player.z - trapState.z);
      const trapSp = projectToScreen(new THREE.Vector3(trapState.x, 1.7, trapState.z));
      trapState.labelEl.style.display = trapSp.visible && trapD < 30 ? 'flex' : 'none';
      if (trapSp.visible) {
        trapState.labelEl.style.left = trapSp.x + 'px';
        trapState.labelEl.style.top = trapSp.y + 'px';
      }
    }


    // Cycle 364: sliding doors open for the player or any live mob
    // nearby (so chasers never clip through a closed panel), then
    // close gently. No colliders — presentation only.
    if (doorState) {
      let dirty = false;
      for (const door of doorState.doors) {
        let dist = Math.hypot(player.x - door.x, player.z - door.z);
        if (dist >= 3.4) {
          for (const m of mobs) {
            if (!m.alive) continue;
            const md = Math.hypot(m.x - door.x, m.z - door.z);
            if (md < dist) dist = md;
            if (dist < 3.4) break;
          }
        }
        const next = doorOpenAmount(door.open, dist, dt);
        if (next !== door.open) { door.open = next; dirty = true; }
      }
      if (dirty) syncDoorPanels();
    }

    let nearest = null;
    let bestD = 3.8;

    // 1. Exit pad, Elevator, Chest, Ladder prompts
    if (exitPad) {
      const d = Math.hypot(player.x - exitPad.x, player.z - exitPad.z);
      const sp = projectToScreen(new THREE.Vector3(exitPad.x, 1.5, exitPad.z));
      exitPad.labelEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) { exitPad.labelEl.style.left = sp.x + 'px'; exitPad.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.2 && d < bestD) {
        bestD = d;
        nearest = exitPad.upKind === 'surface'
          ? { kind: 'dungeon_exit', dungeonId: currentDungeonId, x: exitPad.x, z: exitPad.z, jpLabel: '出口', subLabel: '지상 입구로 나가기' }
          : { kind: 'dungeon_stairs_up', dungeonId: currentDungeonId, targetFloor: exitPad.targetFloor, x: exitPad.x, z: exitPad.z, jpLabel: '上昇', subLabel: `${exitPad.targetFloor}층으로 올라가기` };
      }
    }

    if (elevatorPad) {
      const d = Math.hypot(player.x - elevatorPad.x, player.z - elevatorPad.z);
      const sp = projectToScreen(new THREE.Vector3(elevatorPad.x, 1.7, elevatorPad.z));
      elevatorPad.labelEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) { elevatorPad.labelEl.style.left = sp.x + 'px'; elevatorPad.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.4 && d < bestD) {
        bestD = d;
        nearest = {
          kind: 'dungeon_elevator', dungeonId: currentDungeonId, x: elevatorPad.x, z: elevatorPad.z,
          floor: elevatorPad.floor,
          unlocked: elevatorPad.unlocked,
          jpLabel: elevatorPad.unlocked ? '昇降' : '封印',
          subLabel: elevatorPad.unlocked ? '엘리베이터 이동' : `${elevatorPad.floor}층 봉인 해제`
        };
      }
    }

    if (chest && !chest.opened) {
      const d = Math.hypot(player.x - chest.x, player.z - chest.z);
      const sp = projectToScreen(new THREE.Vector3(chest.x, 1.4, chest.z));
      chest.labelEl.style.display = sp.visible && d < 30 ? 'flex' : 'none';
      if (sp.visible) { chest.labelEl.style.left = sp.x + 'px'; chest.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.4 && d < bestD) {
        bestD = d;
        nearest = { kind: 'dungeon_chest', dungeonId: currentDungeonId, special: chest.special, x: chest.x, z: chest.z, jpLabel: '開錠', subLabel: '보물상자 퀴즈' };
      }
    }

    if (eventShrine && !eventShrine.used) {
      const d = Math.hypot(player.x - eventShrine.x, player.z - eventShrine.z);
      const sp = projectToScreen(new THREE.Vector3(eventShrine.x, 1.6, eventShrine.z));
      eventShrine.labelEl.style.display = sp.visible && d < 30 ? 'flex' : 'none';
      if (sp.visible) { eventShrine.labelEl.style.left = sp.x + 'px'; eventShrine.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.4 && d < bestD) {
        bestD = d;
        nearest = { kind: 'dungeon_event_shrine', dungeonId: currentDungeonId, x: eventShrine.x, z: eventShrine.z, jpLabel: '祈願', subLabel: '언령 제단 · 퀴즈 1문제 HP 회복' };
      }
    }

    if (ladder) {
      const d = Math.hypot(player.x - ladder.x, player.z - ladder.z);
      const sp = projectToScreen(new THREE.Vector3(ladder.x, 1.5, ladder.z));
      ladder.labelEl.style.display = sp.visible && d < 30 ? 'flex' : 'none';
      if (sp.visible) { ladder.labelEl.style.left = sp.x + 'px'; ladder.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.4 && d < bestD) {
        const dDef = getDungeonDef(currentDungeonId);
        const isFinal = currentFloor >= dDef.floorCount;
        bestD = d;
        nearest = {
          kind: 'dungeon_ladder', dungeonId: currentDungeonId, x: ladder.x, z: ladder.z,
          nextFloor: currentFloor + 1,
          jpLabel: isFinal ? '凱旋' : '降下',
          subLabel: isFinal ? (dungeonIdIsShibuyaFinal() ? 'METRO OVERLORD 최종 보스방 입장' : `${dDef.floorCount}층 제패 귀환`) : `${currentFloor + 1}층으로 내려가기`
        };
      }
    }

    if (healPad && !healPad.used) {
      const d = Math.hypot(player.x - healPad.x, player.z - healPad.z);
      const sp = projectToScreen(new THREE.Vector3(healPad.x, 1.5, healPad.z));
      healPad.labelEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) { healPad.labelEl.style.left = sp.x + 'px'; healPad.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.4 && d < bestD) {
        bestD = d;
        nearest = { kind: 'dungeon_heal', x: healPad.x, z: healPad.z, jpLabel: '休', subLabel: '휴식의 샘 · HP 회복' };
      }
    } else if (healPad) {
      const sp = projectToScreen(new THREE.Vector3(healPad.x, 1.5, healPad.z));
      healPad.labelEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) { healPad.labelEl.style.left = sp.x + 'px'; healPad.labelEl.style.top = sp.y + 'px'; }
    }

    // Player speed estimate (mimic matches it).
    let playerSpeedEst = 3.2;
    if (lastPlayerPos && dt > 0) {
      playerSpeedEst = Math.min(7, Math.hypot(player.x - lastPlayerPos.x, player.z - lastPlayerPos.z) / dt);
    }
    lastPlayerPos = { x: player.x, z: player.z };

    // 2. Monster & Boss AI Updates (20 distinct patterns!)
    for (const m of mobs) {
      if (!m.alive) {
        // Death animation: shrink + spin + sink, then hide.
        if (m.dyingTimer > 0) {
          m.dyingTimer -= dt;
          const k = Math.max(0.001, m.dyingTimer / 0.35);
          m.vis.modelHolder.scale.setScalar((m.def.scale || 1) * k);
          m.vis.modelHolder.rotation.y += dt * 14;
          m.vis.group.position.set(m.x, -(1 - k) * 0.5, m.z);
          if (m.dyingTimer <= 0) m.vis.group.visible = false;
        }
        continue;
      }
      applyHitFlash(m, dt);
      // Knockback velocity integration with decay.
      if (Math.abs(m.kbVx) > 0.05 || Math.abs(m.kbVz) > 0.05) {
        const safeKb = resolveCollision(m.x + m.kbVx * dt, m.z + m.kbVz * dt, m.def.radius || 0.7);
        m.x = safeKb.x; m.z = safeKb.z;
        const decay = Math.exp(-7 * dt);
        m.kbVx *= decay; m.kbVz *= decay;
      }
      // Spawn-in: ring telegraph, rise from floor over 0.6s, no AI yet.
      if (m.spawnTimer > 0) {
        m.spawnTimer -= dt;
        const k = 1 - Math.max(0, m.spawnTimer) / (m.def.isBoss ? 0.8 : 0.6);
        m.vis.teleMat.color.setHex(m.golden ? 0xe9b44c : 0xd96c75);
        m.vis.teleMat.opacity = 0.75 * (1 - k) + 0.15;
        m.vis.modelHolder.position.y = -1.15 * (1 - k);
        m.vis.group.position.set(m.x, 0, m.z);
        const sp0 = projectToScreen(new THREE.Vector3(m.x, 1.9, m.z));
        m.labelEl.style.display = sp0.visible ? 'flex' : 'none';
        if (sp0.visible) { m.labelEl.style.left = sp0.x + 'px'; m.labelEl.style.top = sp0.y + 'px'; }
        if (m.spawnTimer <= 0) { m.vis.teleMat.opacity = 0; m.vis.modelHolder.position.y = 0; }
        syncTeleVisibility(m); // cycle 410
        continue;
      }
      if (m.staggeredTimer > 0) m.staggeredTimer -= dt;
      if (m.stunTimer > 0) {
        m.stunTimer -= dt;
        m.vis.modelHolder.rotation.z = Math.sin(time * 32) * 0.2;
        m.vis.teleMat.opacity = 0;
      } else if (m.staggeredTimer > 0) {
        m.vis.modelHolder.rotation.z = Math.sin(time * 16) * 0.12;
        m.vis.teleMat.opacity = 0;
      } else {
        m.vis.modelHolder.rotation.z = 0;
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const d = Math.max(0.001, Math.hypot(dx, dz));
        const ux = dx / d;
        const uz = dz / d;
        m.atkCd -= dt;
        m.specialCd -= dt;
        m.aiTimer -= dt;
        if (m.healCd > 0) m.healCd -= dt;
        if (m.summonCd > 0) m.summonCd -= dt;
        m.vis.group.rotation.y = Math.atan2(dx, dz);

        const beh = m.def.behavior;
        const rangedBeh = ['ranged', 'blink_shot', 'frost_zone', 'chain_lightning', 'web_slow', 'summoner'].includes(beh);
        const moveToward = (tx, tz, spd) => {
          // Cycle 363: route through corridors when a wall blocks the
          // straight line instead of grinding against it.
          if (layout && !hasLineOfSight(m.x, m.z, tx, tz)) {
            const wp = nextWaypoint(m, tx, tz, time);
            if (wp) { tx = wp.x; tz = wp.z; }
          }
          const vx = tx - m.x;
          const vz = tz - m.z;
          const vd = Math.hypot(vx, vz);
          if (vd < 0.001) return;
          const safe = resolveCollision(m.x + (vx / vd) * spd * dt, m.z + (vz / vd) * spd * dt, m.def.radius || 0.7);
          m.x = safe.x;
          m.z = safe.z;
        };
        const meleeHit = (range, cd, mult) => {
          if (d < range && m.atkCd <= 0) {
            m.atkCd = cd || 1.7;
            if (callbacks && callbacks.onPlayerDamage) callbacks.onPlayerDamage(Math.round(m.def.atk * (mult || 1)), m.def.nameJa);
            return true;
          }
          return false;
        };

        // --- Telegraph resolution shared by AoE / fuse / long-reach strikes ---
        // Cycle 8 contract: the ring+fill disc lock to the world position
        // captured when the wind-up starts, the disc fills as the timer
        // runs out, the mob plants itself, and the hit test measures the
        // player against the locked disc — stepping out always works.
        let teleHandled = false;
        if (m.teleTimer > 0) {
          teleHandled = true;
          if (!m.teleLock) m.teleLock = { x: m.x, z: m.z, total: m.teleTimer };
          m.teleTimer -= dt;
          const teleProgress = 1 - Math.max(0, m.teleTimer) / m.teleLock.total;
          lockTelegraph(m, m.teleLock.x, m.teleLock.z, teleProgress, beh === 'explode' ? 0xff6b00 : 0xd96c75);
          if (beh === 'explode') m.vis.teleMat.opacity = Math.sin(time * 26) > 0 ? 0.95 : 0.45;
          if (beh === 'long_reach') m.vis.modelHolder.scale.y = (m.def.scale || 1) * 1.22;
          if (m.teleTimer <= 0) {
            const lockD = Math.hypot(player.x - m.teleLock.x, player.z - m.teleLock.z);
            m.teleLock = null;
            hideTelegraph(m);
            m.vis.modelHolder.scale.y = m.def.scale || 1;
            if (beh === 'explode') {
              // Self-destruct: no loot / no kill credit, but counts toward clearing.
              if (lockD < 2.75 && callbacks && callbacks.onPlayerDamage) {
                callbacks.onPlayerDamage(Math.round(m.def.atk * 1.5), m.def.nameJa);
              }
              if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', '爆発!');
              startDeath(m, 0xff6b00);
              // Cycle 587: self-destruct as the room's last mob still
              // clears the room (no loot/kill credit, reward pays).
              checkRoomClear(m, callbacks);
              if (!ladder && !bossRef && mobs.every((x) => !x.alive || x.golden)) {
                spawnLadderAt(m.x, m.z);
                if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
              }
            } else if (beh === 'long_reach') {
              m.atkCd = 2.1;
              if (lockD < 3.9 && callbacks && callbacks.onPlayerDamage) {
                callbacks.onPlayerDamage(Math.round(m.def.atk * 1.1), m.def.nameJa);
              }
            } else {
              m.specialCd = m.def.isBoss ? 3.8 : 4.2;
              if (lockD < m.vis.teleRadius + 0.45 && callbacks && callbacks.onPlayerDamage) {
                callbacks.onPlayerDamage(Math.round(m.def.atk * 1.25), m.def.nameJa);
              }
              if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', '衝撃波!');
            }
          }
        } else if (m.teleLock) {
          m.teleLock = null;
          hideTelegraph(m);
        }

        // Cycle 296: room encounter — mobs wake when the player enters
        // their room (or gets very close), not through walls at 10.5m.
        if (!m.aggro && (d < 3.5 || (m.roomId >= 0 && roomAt(player.x, player.z) === m.roomId))) m.aggro = true;
        // Cycle 363: leash — far-away player drops aggro, mob returns home.
        if (m.aggro && leashDecision(m.def.isBoss, m.golden, d)) m.aggro = false;
        if (!m.alive) {
          // exploded this frame; skip movement/attacks
        } else if (m.golden) {
          // Rare mob (golden/wisp) flees the player, escapes after timer.
          m.fleeTimer -= dt;
          m.vis.teleMat.color.setHex(rareColor(m));
          m.vis.teleMat.opacity = 0.35 + Math.sin(time * 10) * 0.2;
          if (d < 7.5) moveToward(m.x - ux * 6, m.z - uz * 6, 3.7);
          else moveToward(m.homeX, m.homeZ, 1.6);
          if (m.fleeTimer <= 0) {
            startDeath(m, rareColor(m));
            if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'weak', '逃げた…');
            if (!ladder && !bossRef && mobs.every((x) => !x.alive || x.golden)) {
              spawnLadderAt(m.x, m.z);
              if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
            }
          }
        } else if (!m.aggro) {
          // Idle: drift around home until the player enters the room.
          const tx = m.homeX + Math.cos(time * 0.6 + m.phase) * 1.6;
          const tz = m.homeZ + Math.sin(time * 0.5 + m.phase) * 1.6;
          moveToward(tx, tz, 0.9);
          m.vis.teleMat.opacity = 0;
        } else if (teleHandled) {
          // Planted during the wind-up: the locked disc is the promise.
        } else if (m.fanWindup) {
          // Cycle 9 generic fan wind-up (blink_shot): planted, sector fills
          // along the snapshot direction, then the stored volley fires
          // exactly inside that sector.
          const fw = m.fanWindup;
          fw.timer -= dt;
          const fwProgress = 1 - Math.max(0, fw.timer) / fw.total;
          lockFan(m, fw.dirX, fw.dirZ, fw.radius, fw.halfAngle, fwProgress, fw.color);
          if (fw.timer <= 0) {
            m.fanWindup = null;
            hideTelegraph(m);
            fw.fire();
          }
        } else if (m.def.isBoss) {
          // --- Dedicated boss pattern rotation (cycle 6) ---
          // Phase 2 at 50% HP: faster cadence, summon pattern unlocked,
          // parry window comes more often. Every heavy pattern has a
          // visible wind-up telegraph so dash i-frames have something to read.
          if (m.bossPhase === 1 && m.hp > 0 && m.hp <= m.maxHp * 0.5) {
            m.bossPhase = 2;
            m.patternCd = Math.min(m.patternCd, 1.2);
            parryTimer = Math.min(parryTimer, 6);
            m.vis.teleMat.color.setHex(0xd96c75);
            m.vis.teleMat.opacity = 0.85;
            if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', 'PHASE 2 — 言霊暴走!');
            if (callbacks && callbacks.onBossPhase) callbacks.onBossPhase(m.def, 2);
          }
          const phase2 = m.bossPhase === 2;
          const isInariBoss = m.def.behavior === 'boss_inari';
          const isOodakoBoss = m.def.behavior === 'boss_oodako';
          const isCoralBoss = m.def.behavior === 'boss_coral_dragon';
          const isIceBoss = m.def.behavior === 'boss_ice_queen';
          const isKappaBoss = m.def.behavior === 'boss_kappa';
          const isDaitenguBoss = m.def.behavior === 'boss_daitengu';
          const bossColor = isInariBoss ? 0xff7b29
            : (isOodakoBoss ? 0xff4d8d
              : (isCoralBoss ? 0x00d2d3
                : (isIceBoss ? 0x7cc4e8 : (isKappaBoss ? 0x2dd4bf : (isDaitenguBoss ? 0xa7f3c9 : (currentFloor >= 20 ? 0xd96c75 : 0xffca28))))));
          if (m.chargeTimer > 0) {
            // Locked charge dash: contact damage once, wall stops it.
            m.chargeTimer -= dt;
            const beforeX = m.x, beforeZ = m.z;
            const safeCh = resolveCollision(m.x + m.dashVx * dt, m.z + m.dashVz * dt, m.def.radius || 1.2);
            m.x = safeCh.x; m.z = safeCh.z;
            m.airY = 0.35;
            if (!m.chargeHitDone && d < (m.def.radius || 1.2) + 1.15) {
              m.chargeHitDone = true;
              if (callbacks && callbacks.onPlayerDamage) {
                callbacks.onPlayerDamage(Math.round(m.def.atk * 1.35), m.def.nameJa);
              }
            }
            const moved = Math.hypot(m.x - beforeX, m.z - beforeZ);
            if (m.chargeTimer <= 0 || moved < 0.01) {
              m.chargeTimer = 0; m.airY = null;
              m.patternCd = Math.max(m.patternCd, phase2 ? 1.6 : 2.0);
            }
          } else if (m.diveTimer > 0) {
            // Tengu sky-dive (cycle 8): rise, hover over the locked disc,
            // then slam into it. The disc never moves after the lock.
            m.diveTimer -= dt;
            const diveTotal = 1.15;
            const dk = 1 - Math.max(0, m.diveTimer) / diveTotal;
            lockTelegraph(m, m.diveX, m.diveZ, dk, 0xffca28);
            if (dk < 0.45) {
              m.airY = 0.3 + (dk / 0.45) * 3.4;
              moveToward(m.diveX, m.diveZ, 7.5);
            } else if (dk < 0.72) {
              m.airY = 3.7;
              m.x = m.diveX; m.z = m.diveZ;
            } else {
              m.airY = 3.7 * (1 - (dk - 0.72) / 0.28);
            }
            if (m.diveTimer <= 0) {
              m.airY = null;
              hideTelegraph(m);
              fxBurst(m.diveX, 0.6, m.diveZ, 0xffca28, 30, 6);
              if (window.KotobaFx) window.KotobaFx.ring(m.diveX, 0.4, m.diveZ, 0xffca28, 6.5);
              if (Math.hypot(player.x - m.diveX, player.z - m.diveZ) < 3.1 && callbacks && callbacks.onPlayerDamage) {
                callbacks.onPlayerDamage(Math.round(m.def.atk * 1.4), m.def.nameJa);
              }
              if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', '天狗落とし!');
              m.patternCd = Math.max(m.patternCd, phase2 ? 1.8 : 2.2);
            }
          } else if (m.spiralTimer > 0) {
            // Overlord spiral barrage (cycle 8): rotating twin streams,
            // weave between arms instead of out-running a ring.
            m.spiralTimer -= dt;
            m.spiralEmit -= dt;
            m.airY = 1.1 + Math.sin(time * 6) * 0.2;
            if (m.spiralEmit <= 0) {
              m.spiralEmit = phase2 ? 0.16 : 0.2;
              m.spiralAngle += 0.62;
              for (const off of [0, Math.PI]) {
                const a = m.spiralAngle + off;
                spawnProjectile(m.x, m.z, Math.cos(a) * 6.4, Math.sin(a) * 6.4, m.def.atk * 0.65, bossColor);
              }
            }
            if (m.spiralTimer <= 0) {
              m.airY = null;
              m.patternCd = Math.max(m.patternCd, phase2 ? 1.8 : 2.2);
            }
          } else if (m.windup) {
            // Telegraph (cycle 8/9): locked disc fills, charge shows its
            // lane, dive/zones lock onto the player's position *now*, fan
            // shows its sector and ring shows the danger arc minus the safe
            // gap — all from the wind-up-start snapshot (dirX/dirZ/lockX/Z),
            // and firing below uses that same snapshot, never a re-aim.
            m.windup.timer -= dt;
            const wProgress = 1 - Math.max(0, m.windup.timer) / m.windup.total;
            if (m.windup.kind === 'charge') {
              lockTelegraph(m, m.x, m.z, wProgress, 0xd96c75);
              lockLane(m, m.windup.dirX, m.windup.dirZ, wProgress, 6.8);
              m.vis.modelHolder.scale.y = (m.def.scale || 1) * 0.74;
            } else if (m.windup.kind === 'dive' || m.windup.kind === 'zones') {
              lockTelegraph(m, m.windup.lockX, m.windup.lockZ, wProgress, m.windup.kind === 'dive' ? 0xffca28 : 0xd96c75);
              if (m.windup.kind === 'dive') m.airY = 0.3 + wProgress * 1.6;
            } else if (m.windup.kind === 'fan') {
              lockFan(m, m.windup.dirX, m.windup.dirZ, 9.5, ((m.windup.fanShots - 1) / 2) * 0.22 + 0.09, wProgress, bossColor);
            } else if (m.windup.kind === 'ring') {
              // Danger arc centered on the snapshot direction to the player;
              // the unshaded wedge behind the boss is the safe gap.
              lockFan(m, m.windup.dirX, m.windup.dirZ, 7.5, Math.PI - 0.42, wProgress, bossColor);
            } else {
              lockTelegraph(m, m.x, m.z, wProgress, 0xd96c75);
            }
            if (m.windup.timer <= 0) {
              const kind = m.windup.kind;
              const wLock = m.windup;
              m.windup = null;
              hideTelegraph(m);
              m.vis.modelHolder.scale.y = m.def.scale || 1;
              if (kind === 'fan') {
                // Cycle 9: fire along the wind-up-start snapshot, matching
                // the telegraphed sector — stepping out of it is always safe.
                const shots = wLock.fanShots;
                const baseA = Math.atan2(wLock.dirZ, wLock.dirX);
                for (let si = 0; si < shots; si++) {
                  const a = baseA + (si - (shots - 1) / 2) * 0.22;
                  spawnProjectile(m.x, m.z, Math.cos(a) * (phase2 ? 9.4 : 8.6), Math.sin(a) * (phase2 ? 9.4 : 8.6), m.def.atk * 0.8, bossColor);
                }
              } else if (kind === 'ring') {
                // Radial ring with a safe gap behind the boss (away from
                // where the player stood at wind-up start, matching the
                // telegraphed danger arc) so there is always an escape lane.
                const count = phase2 ? 16 : 12;
                const gapA = Math.atan2(-wLock.dirZ, -wLock.dirX);
                for (let si = 0; si < count; si++) {
                  const a = (si / count) * Math.PI * 2 + m.phase;
                  let da = Math.abs(a - gapA) % (Math.PI * 2);
                  if (da > Math.PI) da = Math.PI * 2 - da;
                  if (da < 0.42) continue;
                  spawnProjectile(m.x, m.z, Math.cos(a) * 7.6, Math.sin(a) * 7.6, m.def.atk * 0.75, bossColor);
                }
                if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', '言霊円陣!');
              } else if (kind === 'charge') {
                m.dashVx = wLock.dirX * 11.5;
                m.dashVz = wLock.dirZ * 11.5;
                m.chargeTimer = 0.55;
                m.chargeHitDone = false;
                if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', '突進!');
              } else if (kind === 'zones') {
                // Zones land where the disc locked, not where you stand now.
                spawnFrostZone(wLock.lockX, wLock.lockZ, Math.round(m.def.atk * 0.7), m.def.nameJa);
                const za = Math.random() * Math.PI * 2;
                spawnFrostZone(wLock.lockX + Math.cos(za) * 3.4, wLock.lockZ + Math.sin(za) * 3.4, Math.round(m.def.atk * 0.7), m.def.nameJa);
                if (phase2) spawnFrostZone(wLock.lockX - Math.cos(za) * 3.4, wLock.lockZ - Math.sin(za) * 3.4, Math.round(m.def.atk * 0.7), m.def.nameJa);
                if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', '言霊陣!');
              } else if (kind === 'dive') {
                m.diveX = wLock.lockX; m.diveZ = wLock.lockZ;
                m.diveTimer = 1.15;
                if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', '急降下!');
              } else if (kind === 'spiral') {
                m.spiralTimer = phase2 ? 2.6 : 2.1;
                m.spiralEmit = 0;
                m.spiralAngle = Math.atan2(wLock.dirZ, wLock.dirX);
                if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, 0, 'break', '言霊螺旋!');
              } else if (kind === 'summon') {
                const adds = mobs.filter((x) => x.alive && x.ownerId === m.id).length;
                if (adds < 3) {
                  const summonIds = isInariBoss ? ['kitsune_ko', 'byakko_spirit']
                    : (isOodakoBoss ? ['tako_ko', 'neon_chochin']
                      : (isCoralBoss ? ['sango_slime', 'kurage_hi'] : (isDaitenguBoss ? ['karasu_tengu_ko', 'mori_kodama'] : ['bat', 'slime'])));
                  for (let si = 0; si < 2; si++) {
                    const a = Math.random() * Math.PI * 2;
                    const sp = resolveCollision(m.x + Math.cos(a) * 2.4, m.z + Math.sin(a) * 2.4);
                    const summoned = spawnDungeonMob(summonIds[si], sp.x, sp.z, { ownerId: m.id, hpMult: 0.8 });
                    if (summoned && callbacks && callbacks.onHit) callbacks.onHit(summoned.x, summoned.z, 0, 'normal', '召喚!');
                  }
                }
              }
            }
          } else {
            // Positioning: hold mid range, strafe, punish point-blank.
            if (d > 5.4) moveToward(player.x, player.z, m.def.speed * (phase2 ? 1.18 : 1.0));
            else if (d < 2.7) {
              meleeHit((m.def.radius || 1.2) + 1.35, phase2 ? 1.45 : 1.7, 1.1);
              moveToward(m.x - ux * 4, m.z - uz * 4, m.def.speed * 0.55);
            } else {
              const strafeDir = Math.sin(time * 0.7 + m.phase) > 0 ? 1 : -1;
              moveToward(m.x - uz * strafeDir * 4, m.z + ux * strafeDir * 4, m.def.speed * 0.62);
            }
            m.patternCd -= dt;
            if (m.patternCd <= 0) {
              // Cycle 8/311/Phase 4: bosses fight differently. Tengu (10F) is a mobile
              // duelist; Overlord (20F) is a bullet sovereign; Inari Fox Deity
              // (Fushimi 15F) weaves foxfire fans/rings/dives; Oodako Guardian
              // (Dotonbori 15F) unleashes neon ink rings, charges, spirals & tako summons.
              const isTengu = !isInariBoss && !isOodakoBoss && !isCoralBoss && currentFloor < 20;
              const rotation = isInariBoss
                ? (phase2 ? ['spiral', 'fan', 'dive', 'summon', 'ring'] : ['fan', 'ring', 'dive', 'zones'])
                : isOodakoBoss
                  ? (phase2 ? ['ring', 'charge', 'summon', 'spiral', 'fan'] : ['ring', 'charge', 'fan', 'zones'])
                  : isCoralBoss
                    ? (phase2 ? ['spiral', 'dive', 'summon', 'ring', 'fan'] : ['fan', 'zones', 'ring', 'dive'])
                    : isTengu
                      ? (phase2 ? ['dive', 'fan', 'charge', 'dive', 'zones'] : ['fan', 'dive', 'charge', 'zones'])
                      : (phase2 ? ['spiral', 'ring', 'summon', 'zones', 'fan'] : ['ring', 'fan', 'spiral', 'zones']);
              let kind = rotation[m.patternIdx % rotation.length];
              m.patternIdx++;
              if (kind === 'charge' && d < 3.2) kind = 'fan';
              if (kind === 'zones' && d < 3.0) kind = isTengu ? 'fan' : 'ring';
              if (kind === 'dive' && d < 2.6) kind = 'charge';
              const wTotal = kind === 'charge' || kind === 'dive' ? 0.7 : 0.55;
              m.windup = {
                kind, timer: wTotal, total: wTotal,
                lockX: player.x, lockZ: player.z, dirX: ux, dirZ: uz,
                // Snapshot fan width too: a phase flip mid-wind-up must not
                // widen the volley beyond the telegraphed sector.
                fanShots: phase2 ? 7 : 5
              };
              m.patternCd = phase2 ? 3.1 : 4.0;
            }
          }
        } else if (beh === 'splash_dash' || beh === 'pounce') {
          // Wind-up (crouch / splash telegraph) -> locked dash/leap -> recover.
          if (m.aiState === 'dash') {
            const safe = resolveCollision(m.x + m.dashVx * dt, m.z + m.dashVz * dt);
            m.x = safe.x; m.z = safe.z;
            m.airY = beh === 'pounce' ? Math.sin(Math.max(0, m.aiTimer) / 0.42 * Math.PI) * 1.15 : 0.12;
            if (d < 1.55 && m.atkCd <= 0) {
              m.atkCd = 1.6;
              if (callbacks && callbacks.onPlayerDamage) callbacks.onPlayerDamage(m.def.atk, m.def.nameJa);
            }
            if (m.aiTimer <= 0) { m.aiState = 'chase'; m.aiTimer = 1.6 + Math.random(); m.airY = null; }
          } else if (m.aiState === 'windup') {
            // Cycle 9: lane along the wind-up-start snapshot; the dash
            // follows that lane, not a re-aim at the player's new position.
            const wTotal = beh === 'pounce' ? 0.55 : 0.42;
            const wProgress = 1 - Math.max(0, m.aiTimer) / wTotal;
            const dashSpd = beh === 'pounce' ? 10.5 : 9.0;
            lockLane(m, m.dashDirX, m.dashDirZ, wProgress, dashSpd * 0.42 + 0.9, 2.9);
            m.vis.teleMat.opacity = 0.55;
            m.vis.modelHolder.scale.y = (m.def.scale || 1) * 0.72;
            if (m.aiTimer <= 0) {
              hideTelegraph(m);
              m.vis.modelHolder.scale.y = m.def.scale || 1;
              m.dashVx = m.dashDirX * dashSpd;
              m.dashVz = m.dashDirZ * dashSpd;
              m.aiState = 'dash';
              m.aiTimer = 0.42;
            }
          } else {
            m.airY = null;
            if (d > 1.5) moveToward(player.x, player.z, m.def.speed);
            else meleeHit(1.95, 1.7);
            const triggerRange = beh === 'pounce' ? 5.2 : 6.0;
            if (m.aiTimer <= 0 && d > 2.0 && d < triggerRange) {
              m.aiState = 'windup';
              m.aiTimer = beh === 'pounce' ? 0.55 : 0.42;
              m.dashDirX = ux;
              m.dashDirZ = uz;
            }
          }
        } else if (beh === 'dive_bomb') {
          // Circle high, lock on, dive at the player's position, climb again.
          if (m.aiState === 'dive') {
            moveToward(m.targetX, m.targetZ, 11.5);
            m.airY = Math.max(0.15, (m.airY || 1.6) - dt * 4.2);
            // Cycle 9: disc locked to the dive target (snapshot at dive
            // start), filling as the dive closes in — not following the mob.
            lockTelegraph(m, m.targetX, m.targetZ, 1 - Math.max(0, m.aiTimer) / 0.85, 0xd96c75);
            if (Math.hypot(m.targetX - m.x, m.targetZ - m.z) < 0.55 || m.aiTimer <= 0) {
              if (d < 1.8 && callbacks && callbacks.onPlayerDamage) {
                callbacks.onPlayerDamage(Math.round(m.def.atk * 1.15), m.def.nameJa);
              }
              hideTelegraph(m);
              m.aiState = 'climb';
              m.aiTimer = 0.8;
            }
          } else if (m.aiState === 'climb') {
            m.airY = Math.min(1.7, (m.airY || 0.2) + dt * 2.6);
            moveToward(player.x, player.z, m.def.speed * 0.7);
            if (m.aiTimer <= 0) { m.aiState = 'chase'; m.aiTimer = 1.5 + Math.random() * 1.2; }
          } else {
            m.airY = 1.55 + Math.sin(time * 4.2 + m.phase) * 0.22;
            // Orbit at mid range instead of hugging the player.
            const orbitA = Math.atan2(m.z - player.z, m.x - player.x) + dt * 0.85;
            const orbitR = d > 6.5 ? d - dt * 2.4 : Math.max(4.2, d);
            const safe = resolveCollision(player.x + Math.cos(orbitA) * orbitR, player.z + Math.sin(orbitA) * orbitR);
            m.x = safe.x; m.z = safe.z;
            if (m.aiTimer <= 0.45 && d < 13) m.vis.teleMat.opacity = 0.5;
            if (m.aiTimer <= 0 && d < 13) {
              m.targetX = player.x;
              m.targetZ = player.z;
              m.aiState = 'dive';
              m.aiTimer = 0.85;
            }
          }
        } else if (beh === 'healer') {
          // Keep distance (flee when crowded) and periodically heal nearby allies.
          if (d < 4.6) moveToward(m.x - ux * 6, m.z - uz * 6, m.def.speed * 1.15);
          else if (d > 7.5) moveToward(player.x, player.z, m.def.speed);
          if (m.healCd <= 0) {
            m.healCd = 3.2;
            let healedAny = false;
            for (const ally of mobs) {
              if (!ally.alive || ally === m || ally.hp >= ally.maxHp) continue;
              if (Math.hypot(ally.x - m.x, ally.z - m.z) > 6.5) continue;
              const amt = Math.max(6, Math.round(ally.maxHp * 0.12));
              ally.hp = Math.min(ally.maxHp, ally.hp + amt);
              refreshMobLabel(ally);
              healedAny = true;
              if (callbacks && callbacks.onHit) callbacks.onHit(ally.x, ally.z, amt, 'normal', `回復 +${amt}`);
            }
            m.vis.teleMat.color.setHex(healedAny ? 0x8fc79b : 0xd96c75);
            m.vis.teleMat.opacity = healedAny ? 0.55 : 0;
            if (healedAny) setTimeout(() => { if (m.vis) m.vis.teleMat.opacity = 0; }, 350);
          }
        } else if (beh === 'explode') {
          // Rush the player; light the fuse at close range (telegraph above).
          if (!teleHandled) {
            if (d > 1.1) moveToward(player.x, player.z, m.def.speed * 1.12);
            if (d < 2.05 && m.teleTimer <= 0) m.teleTimer = 0.82;
          }
        } else if (beh === 'mimic') {
          // Matches the player's own speed (estimated), tanky, relentless.
          const spd = Math.max(2.2, Math.min(5.4, playerSpeedEst + 0.35));
          if (d > 1.45) moveToward(player.x, player.z, spd);
          else meleeHit(1.95, 1.55, 1.05);
        } else if (beh === 'long_reach') {
          // Strikes from well outside normal melee range with its long neck.
          if (!teleHandled) {
            if (d > 3.1) moveToward(player.x, player.z, m.def.speed);
            else if (d < 2.0) moveToward(m.x - ux * 5, m.z - uz * 5, m.def.speed * 0.8);
            if (d < 3.65 && m.atkCd <= 0 && m.teleTimer <= 0) m.teleTimer = 0.5;
          }
        } else if (beh === 'umbrella_hop') {
          // One-legged hops: only moves mid-hop, umbrella spins up close.
          const hopPhase = Math.sin(time * 5.4 + m.phase);
          if (d > 1.5 && hopPhase > 0.05) moveToward(player.x, player.z, m.def.speed * 1.65);
          m.vis.modelHolder.rotation.y += dt * (d < 2.6 ? 9.5 : 2.2);
          meleeHit(2.15, 1.6);
        } else {
          // --- Existing patterns + ranged newcomers share positioning ---
          const preferredDist = rangedBeh ? 6.5 : 1.5;
          if (beh === 'roll_charge' && m.aiState === 'dash') {
            const safe = resolveCollision(m.x + m.dashVx * dt, m.z + m.dashVz * dt);
            m.x = safe.x; m.z = safe.z;
            if (d < 1.7 && m.atkCd <= 0) {
              m.atkCd = 1.7;
              if (callbacks && callbacks.onPlayerDamage) callbacks.onPlayerDamage(Math.round(m.def.atk * 1.2), m.def.nameJa);
            }
            if (m.aiTimer <= 0) { m.aiState = 'chase'; m.aiTimer = 2.0 + Math.random(); }
          } else if (beh === 'roll_charge' && m.aiState === 'roll_windup') {
            // Cycle 9: planted wind-up, lane along the snapshot direction,
            // then roll down that lane (was an instant dash).
            lockLane(m, m.dashDirX, m.dashDirZ, 1 - Math.max(0, m.aiTimer) / 0.45, 8.2 * 0.5 + 0.9, 2.9);
            m.vis.modelHolder.scale.y = (m.def.scale || 1) * 0.76;
            if (m.aiTimer <= 0) {
              hideTelegraph(m);
              m.vis.modelHolder.scale.y = m.def.scale || 1;
              m.dashVx = m.dashDirX * 8.2;
              m.dashVz = m.dashDirZ * 8.2;
              m.aiState = 'dash';
              m.aiTimer = 0.5;
            }
          } else if (d > preferredDist) {
            moveToward(player.x, player.z, m.def.speed);
          } else if (rangedBeh && d < 4.2) {
            moveToward(m.x - ux * 6, m.z - uz * 6, 1.7);
          }
          if (beh === 'roll_charge' && m.aiState === 'chase' && m.aiTimer <= 0 && d > 2.4 && d < 7.5) {
            m.dashDirX = ux;
            m.dashDirZ = uz;
            m.aiState = 'roll_windup';
            m.aiTimer = 0.45;
          }

          if (beh === 'ranged' && m.atkCd <= 0 && d < 14) {
            m.atkCd = 2.4;
            spawnProjectile(m.x, m.z, ux * 7.2, uz * 7.2, m.def.atk, 0x38bdf8);
          } else if (beh === 'chain_lightning') {
            // 3-round burst of lightning bolts.
            if (m.burstLeft > 0) {
              m.burstTimer -= dt;
              if (m.burstTimer <= 0) {
                m.burstTimer = 0.22;
                m.burstLeft--;
                const spread = (Math.random() - 0.5) * 0.14;
                const ba = Math.atan2(dz, dx) + spread;
                spawnProjectile(m.x, m.z, Math.cos(ba) * 9.0, Math.sin(ba) * 9.0, m.def.atk * 0.8, 0xfacc15, { radius: 0.2 });
              }
            } else if (m.atkCd <= 0 && d < 13) {
              m.atkCd = 3.3;
              m.burstLeft = 3;
              m.burstTimer = 0;
            }
          } else if (beh === 'frost_zone' && m.specialCd <= 0 && d < 13) {
            m.specialCd = 4.4;
            spawnFrostZone(player.x, player.z, Math.round(m.def.atk * 0.75), m.def.nameJa);
          } else if (beh === 'web_slow' && m.atkCd <= 0 && d < 13) {
            m.atkCd = 2.9;
            spawnProjectile(m.x, m.z, ux * 7.6, uz * 7.6, m.def.atk * 0.85, 0xe9d5ff,
              { kind: 'web', radius: 0.3, slowPct: 45, slowSec: 2.0, srcName: m.def.nameJa });
          } else if (beh === 'summoner') {
            if (m.summonCd <= 0) {
              m.summonCd = 6.0;
              const mine = mobs.filter((x) => x.alive && x.ownerId === m.id).length;
              const totalAlive = mobs.filter((x) => x.alive).length;
              if (mine < 2 && totalAlive < 10 && d < 14) {
                const a = Math.random() * Math.PI * 2;
                const sp = resolveCollision(m.x + Math.cos(a) * 1.9, m.z + Math.sin(a) * 1.9);
                const summoned = spawnDungeonMob('slime', sp.x, sp.z, { ownerId: m.id, hpMult: 0.75 });
                if (summoned && callbacks && callbacks.onHit) {
                  callbacks.onHit(summoned.x, summoned.z, 0, 'normal', '召喚!');
                }
              }
            }
            if (m.atkCd <= 0 && d < 12) {
              m.atkCd = 2.8;
              spawnProjectile(m.x, m.z, ux * 7.4, uz * 7.4, m.def.atk * 0.85, 0x7dd3fc);
            }
          } else if (beh === 'blink_shot' && m.specialCd <= 0) {
            // Cycle 9: blink, then a 0.5s fan telegraph along the snapshot
            // direction before the 3-shot volley (was instant on teleport).
            m.specialCd = 4.2;
            const ang = Math.atan2(dz, dx) + (Math.random() > 0.5 ? 1.1 : -1.1);
            const safe = resolveCollision(player.x + Math.cos(ang) * 6.0, player.z + Math.sin(ang) * 6.0);
            m.x = safe.x; m.z = safe.z;
            const ndx = player.x - m.x, ndz = player.z - m.z;
            const nd = Math.max(0.001, Math.hypot(ndx, ndz));
            const baseA = Math.atan2(ndz, ndx);
            m.fanWindup = {
              timer: 0.5, total: 0.5,
              dirX: ndx / nd, dirZ: ndz / nd,
              radius: 8.5, halfAngle: 0.22 + 0.09, color: 0xff6b00,
              fire: () => {
                [-0.22, 0, 0.22].forEach((spread) => {
                  const ba = baseA + spread;
                  spawnProjectile(m.x, m.z, Math.cos(ba) * 7.5, Math.sin(ba) * 7.5, m.def.atk * 0.85, 0xff6b00);
                });
              }
            };
          } else if ((beh === 'spore_aoe' || beh === 'heavy_slam' || beh === 'shield_slam' || m.def.isBoss) && m.specialCd <= 0 && d < 4.5) {
            if (m.teleTimer <= 0) m.teleTimer = 0.85;
          }

          if (!teleHandled) {
            if (m.def.isBoss && m.atkCd <= 0) {
              m.atkCd = 2.3;
              const shots = currentFloor >= 20 ? 5 : 3;
              const baseA = Math.atan2(dz, dx);
              for (let sIdx = 0; sIdx < shots; sIdx++) {
                const a = baseA + (sIdx - (shots - 1) / 2) * 0.24;
                spawnProjectile(m.x, m.z, Math.cos(a) * 8.2, Math.sin(a) * 8.2, m.def.atk * 0.8, currentFloor >= 20 ? 0xd96c75 : 0xffca28);
              }
            } else if (!rangedBeh && m.aiState !== 'roll_windup') {
              meleeHit((m.def.radius || 0.8) + 1.15, 1.7);
            }
            if (beh !== 'healer') {
              m.vis.teleMat.opacity = (d < 2.2 && m.atkCd > 0 && m.atkCd < 0.4 && !rangedBeh) ? 0.5 : m.vis.teleMat.opacity * 0.8;
            }
          }
        }

        // Boss conversation parry trigger!
        if (m.def.isBoss && m.alive) {
          parryTimer -= dt;
          if (parryTimer <= 0 && callbacks && callbacks.onTriggerBossParry) {
            parryTimer = bossRef && bossRef.bossPhase === 2 ? 9 : 15;
            callbacks.onTriggerBossParry(m.def);
          }
        }
      }


      if (!m.alive) { m.labelEl.style.display = 'none'; continue; }
      // Separation: mobs push apart instead of stacking into one blob.
      for (const other of mobs) {
        if (other === m || !other.alive || other.spawnTimer > 0) continue;
        const sx = m.x - other.x, sz = m.z - other.z;
        const sd = Math.hypot(sx, sz);
        const minD = (m.def.radius || 0.7) + (other.def.radius || 0.7) + 0.25;
        if (sd > 0.001 && sd < minD) {
          const push = (minD - sd) * 0.5 * Toon.rateDampFactor(6, dt);
          const safeSep = resolveCollision(m.x + (sx / sd) * push, m.z + (sz / sd) * push, m.def.radius || 0.7);
          m.x = safeSep.x; m.z = safeSep.z;
        }
      }
      const hover = m.airY != null
        ? m.airY
        : m.def.behavior === 'umbrella_hop'
          ? Math.abs(Math.sin(time * 5.4 + m.phase)) * 0.55
          : (['swoop', 'dive_bomb', 'ranged', 'blink_shot', 'frost_zone', 'summoner'].includes(m.def.behavior) || m.def.isBoss)
            ? 0.28 + Math.sin(time * 4.5 + m.phase) * 0.16
            : Math.abs(Math.sin(time * 5.0 + m.phase)) * 0.14;
      m.vis.group.position.set(m.x, 0, m.z);
      m.vis.modelHolder.position.y = hover;

      const sp = projectToScreen(new THREE.Vector3(m.x, m.def.isBoss ? 2.8 : 1.9, m.z));
      if (sp.visible) {
        m.labelEl.style.display = 'flex';
        m.labelEl.style.left = sp.x + 'px';
        m.labelEl.style.top = sp.y + 'px';
      } else {
        m.labelEl.style.display = 'none';
      }
      syncTeleVisibility(m); // cycle 410
    }

    // 3. Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, 0.9, p.z);
      const hitPlayer = Math.hypot(player.x - p.x, player.z - p.z) < 0.95;
      if (hitPlayer && callbacks && callbacks.onPlayerDamage) {
        callbacks.onPlayerDamage(Math.round(p.dmg), p.srcName || '언령탄');
      }
      if (hitPlayer && p.slowPct > 0) {
        if (callbacks && callbacks.onPlayerSlow) callbacks.onPlayerSlow(p.slowPct, p.slowSec);
        window.dispatchEvent(new CustomEvent('kotoba:player-slow', { detail: { slowPct: p.slowPct, slowSec: p.slowSec, source: p.srcName } }));
      }
      if (projectileExpired(p, hitPlayer)) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }

    // 3b. Frost zones (yuki_onna): telegraph, then ticking cold damage + slow.
    for (let i = frostZones.length - 1; i >= 0; i--) {
      const fz = frostZones[i];
      fz.timer -= dt;
      const inside = Math.hypot(player.x - fz.x, player.z - fz.z) < fz.r;
      if (fz.phase === 'warn') {
        fz.mesh.material.opacity = Math.sin(time * 18) > 0 ? 0.42 : 0.18;
        if (fz.timer <= 0) { fz.phase = 'active'; fz.timer = 2.6; fz.tick = 0; }
      } else {
        fz.mesh.material.opacity = 0.5;
        fz.tick -= dt;
        if (inside && fz.tick <= 0) {
          fz.tick = 0.85;
          if (callbacks && callbacks.onPlayerDamage) callbacks.onPlayerDamage(fz.dmg, fz.srcName);
          if (callbacks && callbacks.onPlayerSlow) callbacks.onPlayerSlow(35, 1.2);
          window.dispatchEvent(new CustomEvent('kotoba:player-slow', { detail: { slowPct: 35, slowSec: 1.2, source: fz.srcName } }));
        }
      }
      if (fz.timer <= 0 && fz.phase === 'active') {
        if (fz.mesh.parent) fz.mesh.parent.remove(fz.mesh);
        frostZones.splice(i, 1);
      }
    }

    // 4. Magnetic Loot Orbs (bounce pop-out + wide 9.5m accelerating magnet pull into player or dog!)
    const MAGNET_RADIUS = 9.5;
    for (let i = lootOrbs.length - 1; i >= 0; i--) {
      const o = lootOrbs[i];
      o.life -= dt;
      o.age += dt;
      o.core.rotation.y += dt * (o.pulling ? 9.2 : 3.8);

      if (!o.pulling && (o.y > 0.36 || o.vy > 0)) {
        o.vy -= 14.5 * dt;
        // Cycle 396: loot physics follows the enlarged 38m floor;
        // the old +/-11.4m clamp teleported edge-room drops inward.
        o.x = Math.max(-29.8, Math.min(29.8, o.x + o.vx * dt));
        o.z = Math.max(-29.8, Math.min(29.8, o.z + o.vz * dt));
        o.y += o.vy * dt;
        const orbFriction = Toon.decayFactor(0.92, dt);
        o.vx *= orbFriction;
        o.vz *= orbFriction;
        if (o.y <= 0.36) {
          o.y = 0.36;
          o.vy = Math.abs(o.vy) > 1.5 ? Math.abs(o.vy) * 0.32 : 0;
        }
      }

      const dp = Math.hypot(player.x - o.x, player.z - o.z);
      const dDog = petPos ? Math.hypot(petPos.x - o.x, petPos.z - o.z) : 99;
      const minD = Math.min(dp, dDog);

      if (o.age > 0.24 && minD < MAGNET_RADIUS) {
        o.pulling = true;
      }

      if (o.pulling) {
        const toDog = dDog < dp && petPos;
        const tx = toDog ? petPos.x : player.x;
        const tz = toDog ? petPos.z : player.z;
        const dx = tx - o.x;
        const dz = tz - o.z;
        const dist = Math.hypot(dx, dz);
        o.pullSpeed = Math.min(30, (o.pullSpeed || 9.0) + dt * 44);
        const step = Math.min(dist, o.pullSpeed * dt);
        if (dist > 0.001) {
          o.x += (dx / dist) * step;
          o.z += (dz / dist) * step;
        }
        o.y += (0.85 - o.y) * Toon.rateDampFactor(8, dt);
        const sc = Math.max(0.45, Math.min(1.15, dist / 2.2));
        o.mesh.scale.setScalar(sc);
        if (o.halo) o.halo.visible = false;
      }
      o.mesh.position.set(o.x, o.pulling ? o.y : (o.y + Math.sin(time * 5 + i) * 0.09), o.z);

      if (dp < 1.15 || dDog < 1.15 || o.life <= 0) {
        if (o.life > 0 && callbacks && callbacks.onPickup) callbacks.onPickup(o.yen, o.itemId, o.x, o.z);
        if (o.mesh.parent) o.mesh.parent.remove(o.mesh);
        lootOrbs.splice(i, 1);
      }
    }

    // Beagle radar hint: highlight the ore holding the hidden ladder!
    if (stats.radar && !ladder) {
      const hidden = breakables.find((b) => b.alive && b.hasLadder);
      if (hidden) hidden.holder.rotation.y = time * 2.4;
    }

    return {
      nearest,
      boss: bossRef && bossRef.alive ? bossRef : null,
      floor: currentFloor,
      objective: getObjectiveText()
    };
  }

  function findNearestMob(x, z, maxRange) {
    if (!active) return null;
    let best = null;
    let bestD = maxRange || 18;
    for (const m of mobs) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - x, m.z - z);
      if (d < bestD) { bestD = d; best = m; }
    }
    return best;
  }

  function applyPetDamage(targetMob, dmg, stunSec, callbacks) {
    if (!active || !targetMob || !targetMob.alive) return false;
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { dropMult: 1, yenMult: 1 };
    const finalDmg = Math.max(5, Math.round(dmg || 16));
    targetMob.hp = Math.max(0, targetMob.hp - finalDmg);
    targetMob.aggro = true;
    targetMob.hitFlash = 0.12;
    if (stunSec > 0) targetMob.stunTimer = Math.max(targetMob.stunTimer, targetMob.def.isBoss ? stunSec * 0.45 : stunSec);
    if (targetMob.def.isBoss) {
      targetMob.stagger = Math.min(100, targetMob.stagger + 10);
      if (targetMob.stagger >= 100) {
        targetMob.stagger = 0;
        targetMob.staggeredTimer = 5.0;
      }
    }
    if (callbacks && callbacks.onHit) {
      callbacks.onHit(targetMob.x, targetMob.z, finalDmg, 'crit', `🐾 ${finalDmg}`);
    }
    if (targetMob.hp <= 0) {
      startDeath(targetMob, targetMob.golden ? rareColor(targetMob) : 0xe9b44c);
      const yenDrop = Math.round(targetMob.def.yen * stats.yenMult * (BAL.MOB_YEN_MULT || 0.4) * farmMult * (floorEvent === 'storm' ? 2 : 1));
      const dropped = rollMobDrop(targetMob, stats);
      spawnLootOrb(targetMob.x, targetMob.z, yenDrop, dropped);
      const extraPet = rollExtraDrop(targetMob.def, stats, targetMob);
      if (extraPet) spawnLootOrb(targetMob.x, targetMob.z, 0, extraPet);
      if (Rpg) Rpg.recordKill(targetMob.mobId, targetMob.def);
      if (callbacks && callbacks.onKill) callbacks.onKill(targetMob.def, yenDrop, farmMult);
      checkRoomClear(targetMob, callbacks); // cycle 360
      grantWispWord(targetMob);
      if (targetMob.def.isBoss) {
        spawnChestAt(targetMob.homeX, targetMob.homeZ - 3, true);
        spawnLadderAt(targetMob.homeX, targetMob.homeZ + 3);
        if (callbacks && callbacks.onBossDefeated) callbacks.onBossDefeated(targetMob.def, currentFloor);
      } else {
        const remMobs = mobs.filter((x) => x.alive && !x.golden).length;
        if (!ladder && remMobs === 0) {
          spawnLadderAt(targetMob.x, targetMob.z);
          if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
        }
      }
    } else {
      targetMob.labelEl.innerHTML = `<span class="nb-name">${targetMob.def.nameJa}</span><span class="nb-title">弱:${targetMob.weakEl.kanji} · HP ${targetMob.hp}</span>`;
    }
    return true;
  }

  window.ShibuyaDungeon = {
    enterFloor,
    clear,
    update,
    resolveCollision,
    playerAttack,
    findNearestMob,
    applyPetDamage,
    applyOugiAoe,
    applyBossParryResult,
    markChestOpened,
    markEventShrineUsed,
    markElevatorUnlocked,
    markHealUsed,
    getObjectiveText,
    getFloorType: () => floorType,
    getCounts: () => ({
      mobs: mobs.filter((m) => m.alive).length,
      breakables: breakables.filter((b) => b.alive).length,
      ore: breakables.filter((b) => b.alive && !b.isProp).length,
      props: propCount,
      colliders: colliders.length,
      templateId, floorType, rooms: layout ? layout.rooms.length : 0
    }),
    getFloor: () => currentFloor,
    getDungeonId: () => currentDungeonId,
    getActiveDungeonId: () => currentDungeonId,
    getActiveDungeonDef: () => getDungeonDef(currentDungeonId),
    DUNGEONS,
    getDungeonDef,
    listDungeons,
    getBiomeForFloor: getBiomeForDungeonFloor,
    getMonsterDef,
    getAllDungeonMonsters,
    floorTypeFor,
    isSpecialChestFloor,
    bossGuardianRooms,
    floorMobPlan,
    propRelicPlan,
    roomClearDecision,
    projectileExpired,
    projectileBound: PROJECTILE_BOUND,
    ougiHitsMob,
    ougiRadius: OUGI_RADIUS,
    trapRoomCandidate,
    trapCycleDecision,
    trapDamageForFloor,
    trapPlatePositions,
    trapPlateRadius: TRAP_PLATE_RADIUS,
    findPathCells,
    leashDecision,
    doorwayCells,
    corridorDressingPlacements,
    dungeonPolyforkPlan,
    bossArenaDressingPlan,
    combatSetPiecePlan,
    doorOpenAmount,
    revealExploredCells,
    dungeonMinimapModel,
    drawMinimap,
    getMapOverview,
    generateLayout,
    spawnPosForFloor,
    stairPlanForFloor,
    themeForFloor,
    getLayout: () => layout,
    getFarmMult: () => farmMult,
    dungeonDropChance,
    // Cycle 9: kind + coarse direction only (no exact coords / minimap ping).
    getRareHint: () => (goldenRef && goldenRef.alive
      ? { kind: goldenRef.wisp ? 'wisp' : 'golden', direction: rareDirectionLabel(goldenRef.x, goldenRef.z), fleeTimer: Math.max(0, goldenRef.fleeTimer) }
      : null),
    isActive: () => active
  };
})();
