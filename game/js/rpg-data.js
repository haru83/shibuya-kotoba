(function () {
  const ITEMS = {
    // --- Outskirts Gathering Materials ---
    yakusou: {
      id: 'yakusou', nameJa: '薬草', reading: 'やくそう', nameKo: '약초',
      category: 'material', price: 450, icon: 'leaf',
      descKo: '요요기 숲길에서 자라는 향긋한 약초. 회복약과 퀘스트에 쓰입니다.'
    },
    kinoko: {
      id: 'kinoko', nameJa: 'きのこ', reading: 'きのこ', nameKo: '숲 버섯',
      category: 'material', price: 500, icon: 'star',
      descKo: '메이지 신사 외곽 나무 그늘에서 채집한 싱싱한 버섯.'
    },
    sakura_ha: {
      id: 'sakura_ha', nameJa: '桜の葉', reading: 'さくらのは', nameKo: '벚꽃잎',
      category: 'material', price: 650, icon: 'star',
      descKo: '봄날 요요기 공원의 벚꽃잎. 언령 무기를 제련할 때 쓰입니다.'
    },
    take: {
      id: 'take', nameJa: '竹', reading: 'たけ', nameKo: '대나무',
      category: 'material', price: 550, icon: 'sword',
      descKo: '단단하고 가벼운 요요기 대나무. 초급 카타나 재료입니다.'
    },

    // --- Dungeon Drops & Mining Ores ---
    sumi_drop: {
      id: 'sumi_drop', nameJa: '墨のしずく', reading: 'すみのしずく', nameKo: '먹물 방울',
      category: 'material', price: 600, icon: 'flame',
      descKo: '먹물 슬라임이 남긴 진한 서예 먹물. 무기 강화 재료.'
    },
    kami_hane: {
      id: 'kami_hane', nameJa: '紙の羽', reading: 'かみのはね', nameKo: '종이 날개',
      category: 'material', price: 750, icon: 'book',
      descKo: '가나 박쥐의 히라가나가 적힌 가벼운 날개.'
    },
    hikaru_kinoko: {
      id: 'hikaru_kinoko', nameJa: '光るきのこ', reading: 'ひかるきのこ', nameKo: '빛나는 버섯',
      category: 'material', price: 950, icon: 'star',
      descKo: '이끼 동굴(6~10층)에서 자라는 푸른 발광 버섯.'
    },
    koshi_scroll: {
      id: 'koshi_scroll', nameJa: '古紙の巻物', reading: 'こしのまきもの', nameKo: '고서 두루마리',
      category: 'material', price: 1200, icon: 'book',
      descKo: '붓 유령이 품고 있던 오래된 일본어 두루마리.'
    },
    kotodama_stone: {
      id: 'kotodama_stone', nameJa: '言霊石', reading: 'ことだまいし', nameKo: '언령석',
      category: 'material', price: 1500, icon: 'bolt',
      descKo: '던전 광석과 한자 골렘에서 채굴되는 빛나는 강화 원석.'
    },
    kitsunebi_orb: {
      id: 'kitsunebi_orb', nameJa: '狐火の玉', reading: 'きつねびのたま', nameKo: '여우불 구슬',
      category: 'material', price: 2100, icon: 'flame',
      descKo: '여우불 정령이 떨어뜨린 따뜻한 영혼의 구슬.'
    },
    oni_horn: {
      id: 'oni_horn', nameJa: '鬼の角', reading: 'おにのつの', nameKo: '오니 뿔',
      category: 'material', price: 2600, icon: 'sword',
      descKo: '심층(16~20층) 적귀 오니의 단단한 뿔. 최상급 무기 재료.'
    },
    tengu_feather: {
      id: 'tengu_feather', nameJa: '天狗の羽', reading: 'てんぐのはね', nameKo: '텐구 깃털',
      category: 'material', price: 4500, icon: 'trophy',
      descKo: '10층 중보스 다이텐구(大天狗)를 격파한 증표.'
    },

    // --- Consumables (Pharmacy / Ramen / Quick-Use) ---
    onigiri: {
      id: 'onigiri', nameJa: 'おにぎり', reading: 'おにぎり', nameKo: '주먹밥',
      category: 'consumable', price: 800, icon: 'snack',
      healHp: 45, healSp: 60,
      descKo: 'HP +45, SP +60 즉시 회복. 탐험 필수 간식!'
    },
    kaifuku_yaku: {
      id: 'kaifuku_yaku', nameJa: '回復薬', reading: 'かいふくやく', nameKo: '회복약',
      category: 'consumable', price: 1600, icon: 'gift',
      healHp: 95, healSp: 30,
      descKo: '시부야 약국 특제 회복약. HP +95 대량 회복!'
    },
    matcha_elixir: {
      id: 'matcha_elixir', nameJa: '特製抹茶', reading: 'とくせいまっちゃ', nameKo: '특제 말차',
      category: 'consumable', price: 2200, icon: 'bolt',
      healHp: 55, healSp: 100, buffAtkPct: 15, buffDurationSec: 180,
      descKo: 'HP +55, SP 완충 + 3분간 공격력 +15% 버프!'
    },

    // --- Quest Delivery Key Items ---
    delivery_latte: {
      id: 'delivery_latte', nameJa: '温かい抹茶ラテ', reading: 'あたたかいまっちゃラテ', nameKo: '따뜻한 말차 라떼',
      category: 'quest', price: 0, icon: 'gift',
      descKo: '마크시티 카페에서 시부야역 역무원에게 배달해야 하는 음료.'
    },
    delivery_prescription: {
      id: 'delivery_prescription', nameJa: 'お薬手帳', reading: 'おくすりてちょう', nameKo: '약국 처방 수첩',
      category: 'quest', price: 0, icon: 'book',
      descKo: '시부야 약국에서 도겐자카 클리닉으로 전달할 처방 수첩.'
    }
  };

  // 5-Tier Katana Progression (Dojo Forge + 10F Treasure Room)
  const WEAPONS = [
    {
      id: 'bokuto', tier: 1,
      nameJa: '木刀', reading: 'ぼくとう', nameKo: '수련용 목도',
      atk: 18, critBonus: 0, color: 0xc68642, glowColor: 0xffd166,
      yenCost: 0, materials: {},
      descKo: '코토바 도장에서 지급하는 기본 목도.'
    },
    {
      id: 'take_katana', tier: 2,
      nameJa: '竹の言霊刀', reading: 'たけのことだまとう', nameKo: '대나무 언령도',
      atk: 28, critBonus: 0.05, color: 0x47ff9c, glowColor: 0x47ff9c,
      yenCost: 3000, materials: { take: 3, sumi_drop: 3 },
      descKo: '요요기 대나무와 먹물로 제련한 경쾌한 초급 언령도.'
    },
    {
      id: 'sakura_blade', tier: 3,
      nameJa: '桜吹雪', reading: 'さくらふぶき', nameKo: '벚꽃눈보라 도',
      atk: 42, critBonus: 0.1, color: 0xff5c8a, glowColor: 0xff8fab,
      yenCost: 7500, materials: { sakura_ha: 4, hikaru_kinoko: 3, kotodama_stone: 2 },
      descKo: '베는 순간 벚꽃빛 잔상이 퍼지는 중급 명검.'
    },
    {
      id: 'kagura_silver', tier: 4,
      nameJa: '銀の神楽刀', reading: 'ぎんのかぐらとう', nameKo: '은빛 카구라 도',
      atk: 58, critBonus: 0.15, color: 0x00f0ff, glowColor: 0x7df9ff,
      yenCost: 14000, materials: { kotodama_stone: 5, koshi_scroll: 4, tengu_feather: 1 },
      descKo: '10층 다이텐구의 힘을 담은 신성한 은빛 카타나.'
    },
    {
      id: 'shibuya_legend', tier: 5,
      nameJa: '渋谷・言霊真打', reading: 'しぶや・ことだましんうち', nameKo: '시부야 언령진타',
      atk: 82, critBonus: 0.22, color: 0xffd53d, glowColor: 0xffe066,
      yenCost: 25000, materials: { kitsunebi_orb: 4, oni_horn: 4, kotodama_stone: 6 },
      descKo: '시부야의 모든 언령이 깃든 전설의 최종 카타나.'
    }
  ];

  // 8 Distinct Monsters + 2 Bosses (Blender GLB + Distinct AI Patterns)
  const MONSTERS = {
    slime: {
      id: 'slime', nameJa: '墨スライム', reading: 'すみスライム', nameKo: '먹물 슬라임',
      model: 'mob_slime', weak: 'fire', hp: 58, atk: 8, speed: 2.3,
      xp: 12, yen: 380, dropId: 'sumi_drop', dropChance: 0.65,
      behavior: 'hop', scale: 1.0, radius: 0.72, color: 0x1f2437,
      floors: [1, 5], outskirts: true
    },
    bat: {
      id: 'bat', nameJa: '仮名コウモリ', reading: 'かなコウモリ', nameKo: '가나 박쥐',
      model: 'mob_bat', weak: 'wind', hp: 52, atk: 10, speed: 3.3,
      xp: 14, yen: 440, dropId: 'kami_hane', dropChance: 0.6,
      behavior: 'swoop', scale: 1.0, radius: 0.7, color: 0x6d28d9,
      floors: [1, 10], outskirts: true
    },
    tanuki: {
      id: 'tanuki', nameJa: '化け狸', reading: 'ばけだぬき', nameKo: '요괴 너구리',
      model: 'mob_tanuki', weak: 'thunder', hp: 78, atk: 11, speed: 2.7,
      xp: 17, yen: 520, dropId: 'yakusou', dropChance: 0.65,
      behavior: 'roll_charge', scale: 1.05, radius: 0.78, color: 0x9c6644,
      floors: [3, 10], outskirts: true
    },
    mushroom: {
      id: 'mushroom', nameJa: '苔キノコ', reading: 'こけキノコ', nameKo: '이끼 버섯',
      model: 'mob_mushroom', weak: 'fire', hp: 96, atk: 13, speed: 1.9,
      xp: 21, yen: 640, dropId: 'hikaru_kinoko', dropChance: 0.7,
      behavior: 'spore_aoe', scale: 1.05, radius: 0.82, color: 0x22c55e,
      floors: [6, 12]
    },
    fude: {
      id: 'fude', nameJa: '筆ゴースト', reading: 'ふでゴースト', nameKo: '붓 유령',
      model: 'mob_fude', weak: 'ice', hp: 88, atk: 14, speed: 2.4,
      xp: 24, yen: 760, dropId: 'koshi_scroll', dropChance: 0.68,
      behavior: 'ranged', scale: 1.05, radius: 0.75, color: 0xf8fafc,
      floors: [6, 16]
    },
    golem: {
      id: 'golem', nameJa: '漢字ゴーレム', reading: 'かんじゴーレム', nameKo: '한자 골렘',
      model: 'mob_golem', weak: 'thunder', hp: 165, atk: 18, speed: 1.55,
      xp: 32, yen: 980, dropId: 'kotodama_stone', dropChance: 0.78,
      behavior: 'shield_slam', scale: 1.25, radius: 1.0, color: 0x64748b,
      floors: [11, 18]
    },
    kitsunebi: {
      id: 'kitsunebi', nameJa: '狐火', reading: 'きつねび', nameKo: '여우불 정령',
      model: 'mob_kitsunebi', weak: 'ice', hp: 135, atk: 19, speed: 3.0,
      xp: 36, yen: 1150, dropId: 'kitsunebi_orb', dropChance: 0.72,
      behavior: 'blink_shot', scale: 1.1, radius: 0.8, color: 0xff5c00,
      floors: [11, 20]
    },
    oni: {
      id: 'oni', nameJa: '赤鬼', reading: 'あかおに', nameKo: '적귀 오니',
      model: 'mob_oni', weak: 'wind', hp: 210, atk: 24, speed: 2.5,
      xp: 46, yen: 1500, dropId: 'oni_horn', dropChance: 0.78,
      behavior: 'heavy_slam', scale: 1.32, radius: 1.02, color: 0xdc2626,
      floors: [16, 20]
    },
    tengu: {
      id: 'tengu', nameJa: '大天狗', reading: 'だいてんぐ', nameKo: '10층 수호자 다이텐구',
      model: 'mob_tengu', weak: 'ice', hp: 460, atk: 22, speed: 2.8,
      xp: 120, yen: 5500, dropId: 'tengu_feather', dropChance: 1.0,
      behavior: 'boss_tengu', scale: 1.55, radius: 1.25, color: 0xb91c1c,
      isBoss: true, bossFloor: 10
    },
    overlord: {
      id: 'overlord', nameJa: '言霊大魔王', reading: 'ことだまだいまおう', nameKo: '20층 심연 보스 언령대마왕',
      model: 'mob_tengu', weak: 'fire', hp: 780, atk: 28, speed: 2.9,
      xp: 250, yen: 15000, dropId: 'kotodama_stone', dropChance: 1.0,
      behavior: 'boss_overlord', scale: 1.75, radius: 1.4, color: 0x4c1d95,
      isBoss: true, bossFloor: 20
    }
  };

  // 4 Stardew-Style Dungeon Biomes (Floors 1-20)
  const BIOMES = [
    {
      id: 'subway', minFloor: 1, maxFloor: 5,
      nameJa: '廃駅トンネル', reading: 'はいえきトンネル', nameKo: '지하철 폐역 터널',
      floorColor: 0x334155, wallColor: 0x1e293b, accentColor: 0x38bdf8, fogColor: 0x0f172a,
      oreColor: 0x64748b, oreCrystal: 0x38bdf8,
      mobs: ['slime', 'bat', 'tanuki'],
      jlptHint: 'N5'
    },
    {
      id: 'moss', minFloor: 6, maxFloor: 10,
      nameJa: '苔むす代々木洞窟', reading: 'こけむすよよぎどうくつ', nameKo: '요요기 이끼 동굴',
      floorColor: 0x2d4a3e, wallColor: 0x1b3329, accentColor: 0x47ff9c, fogColor: 0x0d2219,
      oreColor: 0x4b5563, oreCrystal: 0x47ff9c,
      mobs: ['tanuki', 'mushroom', 'fude', 'bat'],
      jlptHint: 'N5~N4'
    },
    {
      id: 'shrine', minFloor: 11, maxFloor: 15,
      nameJa: '紅鳥居の石窟', reading: 'べにとりいのせっくつ', nameKo: '붉은 도리이 석굴',
      floorColor: 0x3f2328, wallColor: 0x281418, accentColor: 0xff5c8a, fogColor: 0x1c0b10,
      oreColor: 0x57534e, oreCrystal: 0xffd166,
      mobs: ['fude', 'golem', 'kitsunebi'],
      jlptHint: 'N4~N3'
    },
    {
      id: 'archive', minFloor: 16, maxFloor: 20,
      nameJa: '電脳書道・深淵書庫', reading: 'でんのうしょどう・しんえんしょこ', nameKo: '네온 서예 심연 고서고',
      floorColor: 0x1c1b36, wallColor: 0x111026, accentColor: 0x00f0ff, fogColor: 0x090818,
      oreColor: 0x334155, oreCrystal: 0xff2a7a,
      mobs: ['golem', 'kitsunebi', 'oni'],
      jlptHint: 'N3~N2'
    }
  ];

  function getBiomeForFloor(floor) {
    const f = Math.max(1, Math.min(20, floor || 1));
    return BIOMES.find((b) => f >= b.minFloor && f <= b.maxFloor) || BIOMES[0];
  }

  // Dog Breed RPG Passives + Shop Costume Bonuses!
  const DOG_PASSIVES = {
    shiba: {
      name: '충직한 검객',
      desc: '검 공격력 +10% · 자동 루팅',
      atkPct: 10, dropPct: 0, radar: false, healPer15s: 0
    },
    poodle: {
      name: '행운의 수집가',
      desc: '아이템·¥ 드롭률 +15% · 자동 루팅',
      atkPct: 0, dropPct: 15, radar: false, healPer15s: 0
    },
    beagle: {
      name: '보물 추적자',
      desc: '던전 계단·상자 방향 냄새 레이더 + 자동 루팅',
      atkPct: 0, dropPct: 5, radar: true, healPer15s: 0
    },
    pomeranian: {
      name: '솜사탕 힐러',
      desc: '15초마다 HP +8 회복 응원 · 자동 루팅',
      atkPct: 0, dropPct: 0, radar: false, healPer15s: 8
    }
  };

  const COSTUME_BONUSES = {
    'bandana':        { label: 'ATK +3%', atkPct: 3 },
    'hat-cap':        { label: 'SP회복 +10%', spRegenPct: 10 },
    'bow-tie':        { label: '¥ 획득 +8%', yenPct: 8 },
    'scarf':          { label: 'HP +10', maxHp: 10 },
    'hachimaki':      { label: 'ATK +5%', atkPct: 5 },
    'hat-santa':      { label: '드롭률 +10%', dropPct: 10 },
    'muffler':        { label: 'HP +12', maxHp: 12 },
    'earring-gold':   { label: '¥ 획득 +12%', yenPct: 12 },
    'glasses':        { label: '치명타 +6%', critPct: 6 },
    'horns':          { label: 'ATK +8%', atkPct: 8 },
    'necklace-pearl': { label: 'HP +15, ¥ +8%', maxHp: 15, yenPct: 8 },
    'flower-crown':   { label: '드롭률 +12%, HP +10', dropPct: 12, maxHp: 10 },
    'halo':           { label: 'HP +20', maxHp: 20 },
    'cape':           { label: 'ATK +10%', atkPct: 10 },
    'mask-fox':       { label: '치명타 +10%, ATK +5%', critPct: 10, atkPct: 5 },
    'mask-oni':       { label: 'ATK +12%', atkPct: 12 },
    'crown':          { label: '전 스탯 +8% (ATK/HP/¥)', atkPct: 8, maxHp: 15, yenPct: 10 },
    'hakama':         { label: 'ATK +8%, HP +15', atkPct: 8, maxHp: 15 },
    'stud-ear':       { label: '드롭률 +15%, 치명타 +5%', dropPct: 15, critPct: 5 },
    'armor-samurai':  { label: 'HP +30, ATK +12%', maxHp: 30, atkPct: 12 }
  };

  // 14 Town NPC Quests (8 Main Story Chain + 6 Repeatable/Side across all 5 Quest Types!)
  // Types: 'gather' (수집), 'deliver' (배달), 'find_npc' (인물찾기), 'decode' (해독/퀴즈), 'hunt' (토벌)
  const QUESTS = [
    // --- MAIN STORY CHAIN (M1 -> M8) ---
    {
      id: 'm1_yoyogi_herbs', chain: 'main', order: 1, type: 'gather',
      giverName: '라멘집 대장 (大将)', giverShopId: 'shop_ramen',
      title: '[메인 1] 요요기 숲의 비밀 육수 재료',
      jpPrompt: '代々木公園(よよぎこうえん)で「きのこ」を2個、「薬草(やくそう)」を2個集めてくれ！',
      descKo: '시부야 북쪽 출구로 나가 요요기 숲길에서 きのこ(버섯) 2개와 薬草(약초) 2개를 채집해 오세요.',
      hintKo: '북쪽 출구(原宿・代々木公園)를 통과하면 채집 포인트가 빛납니다.',
      targetZone: 'outskirts',
      objectives: [{ kind: 'item', itemId: 'kinoko', count: 2 }, { kind: 'item', itemId: 'yakusou', count: 2 }],
      consumeItems: true,
      rewards: { xp: 40, yen: 2500, stamps: 2, items: { onigiri: 2 } }
    },
    {
      id: 'm2_slime_hunt', chain: 'main', order: 2, type: 'hunt', reqQuest: 'm1_yoyogi_herbs',
      giverName: '도장 사범 (師範)', giverShopId: 'shop_dojo',
      title: '[메인 2] 검을 들어라! 먹물 슬라임 정화',
      jpPrompt: '墨スライム(すみスライム)を3体倒して、剣術(けんじゅつ)の腕を見せてみろ！',
      descKo: '요요기 숲길 또는 던전 1층에서 墨スライム(먹물 슬라임) 3마리를 검으로 처치하세요. (약점: 火)',
      hintKo: '하단 속성에서 火(불)를 선택하고 斬 버튼으로 베면 2배 약점 브레이크!',
      targetZone: 'outskirts',
      objectives: [{ kind: 'kill', mobId: 'slime', count: 3 }],
      rewards: { xp: 55, yen: 3500, stamps: 3, items: { take: 3 } }
    },
    {
      id: 'm3_cafe_delivery', chain: 'main', order: 3, type: 'deliver', reqQuest: 'm2_slime_hunt',
      giverName: '마크시티 바리스타', giverShopId: 'shop_cafe',
      title: '[메인 3] 시부야역 역무원에게 말차 배달',
      jpPrompt: 'この「温かい抹茶ラテ」を渋谷駅(しぶやえき)の駅員(えきいん)さんに届けてください！',
      descKo: '따뜻한 말차 라떼를 받아 [시부야역 역무실·분실물]의 역무원에게 전달하세요.',
      hintKo: '지도(MAP)에서 시부야역 역무실 GPS를 찍고 입장하면 바로 전달할 수 있습니다.',
      grantOnAccept: { delivery_latte: 1 },
      targetShopId: 'shop_station',
      deliveryQuiz: {
        prompt: '역무원에게 음료를 건넬 때 가장 자연스러운 일본어 인사는?',
        options: ['お届け物です。どうぞ！(배달 왔습니다. 여기요!)', 'お会計お願いします。(계산 부탁합니다.)', '電車はどこですか。(전철은 어디인가요?)'],
        answerIndex: 0
      },
      objectives: [{ kind: 'deliver', targetShopId: 'shop_station', itemId: 'delivery_latte', count: 1 }],
      rewards: { xp: 50, yen: 3000, stamps: 2, items: { kaifuku_yaku: 2 } }
    },
    {
      id: 'm4_dungeon_elevator5', chain: 'main', order: 4, type: 'hunt', reqQuest: 'm3_cafe_delivery',
      giverName: '시부야역 역무원 (駅員)', giverShopId: 'shop_station',
      title: '[메인 4] 지하 미궁 5층 엘리베이터 해방',
      jpPrompt: '言霊ダンジョン(ことだまダンジョン)の5階に到達し、エレベーターの封印を解いてください！',
      descKo: '시부야 지하 미궁에 들어가 광석에서 계단을 찾아 5층까지 돌파하고 엘리베이터를 해금하세요.',
      hintKo: '요요기 숲 북쪽 신사 뒤편 또는 스마트폰 빠른 이동으로 던전에 들어갈 수 있습니다.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'floor', floor: 5 }],
      rewards: { xp: 80, yen: 5000, stamps: 3, items: { kotodama_stone: 2 } }
    },
    {
      id: 'm5_find_movie_guest', chain: 'main', order: 5, type: 'find_npc', reqQuest: 'm4_dungeon_elevator5',
      giverName: '도겐자카 호텔 프런트', giverShopId: 'shop_hotel',
      title: '[메인 5] 일본어 단서로 사라진 손님 찾기',
      jpPrompt: '「映画(えいが)が大好きで、ポップコーンの香りがする場所」にいるお客様を探してください。',
      descKo: '단서를 읽고 시부야 마을의 해당 장소를 찾아가 NPC와 대화해 분실물을 전하세요.',
      hintKo: '映画(えいが) = 영화! 시부야에서 영화와 팝콘이 있는 곳은 어디일까요?',
      targetShopId: 'shop_cinema',
      objectives: [{ kind: 'visit_shop', targetShopId: 'shop_cinema', count: 1 }],
      rewards: { xp: 65, yen: 4200, stamps: 3, items: { matcha_elixir: 2 } }
    },
    {
      id: 'm6_moss_cavern_hunt', chain: 'main', order: 6, type: 'gather', reqQuest: 'm5_find_movie_guest',
      giverName: '시부야 약국 약사', giverShopId: 'shop_pharmacy',
      title: '[메인 6] 이끼 동굴의 빛나는 버섯 채집',
      jpPrompt: '6階〜10階の苔洞窟(こけどうくつ)で「光るきのこ」を3個集めてきてください！',
      descKo: '5층 엘리베이터를 타고 6~10층으로 내려가 苔キノコ를 처치하고 光るきのこ 3개를 모아오세요.',
      hintKo: '苔キノコ(이끼 버섯)는 火(불) 속성에 약합니다. 포자 폭발 예고원을 대시로 피하세요!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'item', itemId: 'hikaru_kinoko', count: 3 }],
      consumeItems: true,
      rewards: { xp: 95, yen: 6500, stamps: 4, items: { kaifuku_yaku: 3 } }
    },
    {
      id: 'm7_defeat_tengu', chain: 'main', order: 7, type: 'hunt', reqQuest: 'm6_moss_cavern_hunt',
      giverName: '도장 사범 (師範)', giverShopId: 'shop_dojo',
      title: '[메인 7] 10층 수호자 다이텐구 격파',
      jpPrompt: 'ダンジョン10階の守護者「大天狗(だいてんぐ)」を倒し、銀の刀の試練を越えよ！',
      descKo: '던전 10층 보스 大天狗(다이텐구)를 쓰러뜨리고 10층 엘리베이터와 은빛 카타나 재료를 얻으세요.',
      hintKo: '도장에서 桜吹雪(벚꽃눈보라 도)로 강화하고 라멘 버프를 먹고 가면 훨씬 수월합니다!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'tengu', count: 1 }],
      rewards: { xp: 160, yen: 10000, stamps: 5, items: { kotodama_stone: 3 } }
    },
    {
      id: 'm8_final_overlord', chain: 'main', order: 8, type: 'hunt', reqQuest: 'm7_defeat_tengu',
      giverName: '하치코 수호단장', giverShopId: null,
      title: '[최종 메인] 20층 심연의 언령대마왕 토벌',
      jpPrompt: '最深部20階の「言霊大魔王(ことだまだいまおう)」を倒し、渋谷に平和を取り戻せ！',
      descKo: '지하 미궁 최심부 20층에 도달해 언령대마왕을 격파하고 시부야를 완전히 해방하세요!',
      hintKo: '15층 엘리베이터 해금 후, 20층 보스전에서는 회화 패링으로 그로기를 노리세요!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'overlord', count: 1 }],
      rewards: { xp: 350, yen: 25000, stamps: 10, items: { kotodama_stone: 5 } }
    },

    // --- SIDE & REPEATABLE QUESTS (All 5 Types!) ---
    {
      id: 's1_pharmacy_deliver', chain: 'side', repeatable: true, type: 'deliver',
      giverName: '시부야 약국', giverShopId: 'shop_pharmacy',
      title: '[배달] 도겐자카 클리닉에 처방 수첩 전달',
      jpPrompt: '「お薬手帳(おくすりてちょう)」を道玄坂クリニックの先生に渡してください。',
      descKo: '약국 처방 수첩을 받아 [도겐자카 클리닉] 의사 선생님에게 전달하세요.',
      hintKo: '지도에서 도겐자카 클리닉을 선택해 바로 입장할 수 있습니다.',
      grantOnAccept: { delivery_prescription: 1 },
      targetShopId: 'shop_clinic',
      deliveryQuiz: {
        prompt: '의사 선생님께 정중하게 물건을 드릴 때 알맞은 표현은?',
        options: ['こちら、薬局からのお薬手帳でございます。', 'これ、食べる？', 'さようなら、また明日！'],
        answerIndex: 0
      },
      objectives: [{ kind: 'deliver', targetShopId: 'shop_clinic', itemId: 'delivery_prescription', count: 1 }],
      rewards: { xp: 35, yen: 2400, stamps: 2, items: { kaifuku_yaku: 1 } }
    },
    {
      id: 's2_sakura_gather', chain: 'side', repeatable: true, type: 'gather',
      giverName: '사쿠라 전통 료칸 여주인', giverShopId: 'shop_ryokan',
      title: '[수집] 봄맞이 벚꽃잎과 대나무 모으기',
      jpPrompt: '旅館の飾りに「桜の葉(さくらのは)」3枚と「竹(たけ)」2本をお願いできますか？',
      descKo: '요요기 숲길에서 桜の葉(벚꽃잎) 3개와 竹(대나무) 2개를 모아오세요.',
      hintKo: '요요기 숲길의 벚나무 아래와 대나무 숲 채집 포인트에서 얻을 수 있습니다.',
      targetZone: 'outskirts',
      objectives: [{ kind: 'item', itemId: 'sakura_ha', count: 3 }, { kind: 'item', itemId: 'take', count: 2 }],
      consumeItems: true,
      rewards: { xp: 45, yen: 3200, stamps: 2, items: { onigiri: 2 } }
    },
    {
      id: 's3_bat_hunt', chain: 'side', repeatable: true, type: 'hunt',
      giverName: '코토바 도장 사범', giverShopId: 'shop_dojo',
      title: '[토벌] 가나 박쥐 & 요괴 너구리 소탕',
      jpPrompt: '仮名コウモリ3体と化け狸2体を浄化して、修行の成果を見せよ！',
      descKo: '요요기 숲길이나 1~10층 던전에서 가나 박쥐 3마리, 요괴 너구리 2마리를 처치하세요.',
      hintKo: '박쥐는 風(바람), 너구리는 雷(번개) 속성에 약합니다!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'bat', count: 3 }, { kind: 'kill', mobId: 'tanuki', count: 2 }],
      rewards: { xp: 60, yen: 4000, stamps: 3 }
    },
    {
      id: 's4_decode_keigo', chain: 'side', repeatable: true, type: 'decode',
      giverName: '히카리에 오피스 부장님', giverShopId: 'shop_office',
      title: '[해독] 시부야 실전 회화 2회 완수',
      jpPrompt: '渋谷の街で2人のNPCと実戦会話(じっせんかいわ)を完了してください！',
      descKo: '시부야 마을의 아무 NPC와 경어/애니 회화 퀴즈를 2회 완료하세요.',
      hintKo: '시부야 상점 안의 NPC들에게 말을 걸고 퀴즈를 맞히면 자동 카운트됩니다!',
      objectives: [{ kind: 'lesson', count: 2 }],
      rewards: { xp: 55, yen: 3800, stamps: 3, items: { kotodama_stone: 1 } }
    },
    {
      id: 's5_find_fashion', chain: 'side', repeatable: false, type: 'find_npc',
      giverName: '스페인자카 헤어 디자이너', giverShopId: 'shop_salon',
      title: '[인물찾기] 유행의 중심 109에서 모델 찾기',
      jpPrompt: '「渋谷のファッションの聖地・109(いちまるきゅう)」にいるスタッフに会ってきて！',
      descKo: '일본어 단서가 가리키는 시부야 패션 명소를 찾아 입장하세요.',
      hintKo: 'ファッション(패션) + 109 = 시부야 109 패션몰!',
      targetShopId: 'shop_109',
      objectives: [{ kind: 'visit_shop', targetShopId: 'shop_109', count: 1 }],
      rewards: { xp: 45, yen: 3200, stamps: 2, items: { matcha_elixir: 1 } }
    },
    {
      id: 's6_deep_golem_hunt', chain: 'side', repeatable: true, type: 'hunt',
      giverName: '세이부 백화점 감정사', giverShopId: 'shop_seibu',
      title: '[토벌] 심층 한자 골렘 & 언령석 채굴',
      jpPrompt: '11階以降の「漢字ゴーレム」を2体倒し、「言霊石(ことだまいし)」を3個集めてください！',
      descKo: '11층 이후 석굴에서 한자 골렘 2마리를 처치하고 언령석 3개를 확보하세요.',
      hintKo: '한자 골렘은 雷(번개) 속성 약점이거나 대시로 등 뒤를 치면 큰 대미지가 들어갑니다!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'golem', count: 2 }, { kind: 'item', itemId: 'kotodama_stone', count: 3 }],
      consumeItems: false,
      rewards: { xp: 110, yen: 8500, stamps: 4 }
    }
  ];

  // Shop RPG Menu definitions (Ramen Buff, Pharmacy Potions, Dojo Forge)
  const SHOP_SERVICES = {
    shop_ramen: {
      title: '一蘭 라멘 버프 식사',
      sub: '먹으면 HP 100% 회복 + 5분간 던전 공격력 +20% & 드롭률 +15%!',
      price: 1200,
      buffName: '一蘭 라멘 파워',
      atkPct: 20,
      dropPct: 15,
      durationSec: 300
    },
    shop_pharmacy: {
      title: '시부야 약국 포션 상점',
      items: ['onigiri', 'kaifuku_yaku', 'matcha_elixir']
    }
  };

  window.KotobaRpgData = {
    ITEMS,
    WEAPONS,
    MONSTERS,
    BIOMES,
    DOG_PASSIVES,
    COSTUME_BONUSES,
    QUESTS,
    SHOP_SERVICES,
    getBiomeForFloor
  };
})();
