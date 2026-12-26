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


    // --- Cycle 2: Forest Gathering (donguri / momiji) ---
    donguri: {
      id: 'donguri', nameJa: 'どんぐり', reading: 'どんぐり', nameKo: '도토리',
      category: 'material', price: 400, icon: 'leaf',
      descKo: '요요기 숲 참나무 아래에서 주운 반짝이는 도토리. 숲 요괴들이 좋아합니다.'
    },
    momiji: {
      id: 'momiji', nameJa: '紅葉', reading: 'もみじ', nameKo: '단풍잎',
      category: 'material', price: 700, icon: 'star',
      descKo: '붉게 물든 단풍잎. 료칸 장식과 언령 제련에 쓰이는 가을의 재료.'
    },

    // --- Cycle 2: Snacks, Drinks & Buff Consumables ---
    ichigo: {
      id: 'ichigo', nameJa: 'いちご', reading: 'いちご', nameKo: '딸기',
      category: 'consumable', price: 500, icon: 'snack',
      healHp: 25, healSp: 20,
      descKo: 'HP +25, SP +20 회복. 숲 가장자리에서 딴 달콤한 딸기.'
    },
    kuri: {
      id: 'kuri', nameJa: '栗', reading: 'くり', nameKo: '밤',
      category: 'consumable', price: 550, icon: 'snack',
      healHp: 35, healSp: 15,
      descKo: 'HP +35, SP +15 회복. 고소하게 구운 가을 밤.'
    },
    hachimitsu: {
      id: 'hachimitsu', nameJa: '蜂蜜', reading: 'はちみつ', nameKo: '꿀',
      category: 'consumable', price: 900, icon: 'gift',
      healHp: 50, healSp: 40,
      descKo: 'HP +50, SP +40 회복. 요요기 숲 벌집에서 모은 진한 꿀.'
    },
    taiyaki: {
      id: 'taiyaki', nameJa: 'たい焼き', reading: 'たいやき', nameKo: '붕어빵',
      category: 'consumable', price: 950, icon: 'snack',
      healHp: 65, healSp: 35,
      descKo: 'HP +65, SP +35 회복. 팥소가 가득한 따끈한 붕어빵.'
    },
    dango: {
      id: 'dango', nameJa: '団子', reading: 'だんご', nameKo: '당고',
      category: 'consumable', price: 850, icon: 'snack',
      healHp: 50, healSp: 55,
      descKo: 'HP +50, SP +55 회복. 쫀득한 삼색 당고 꼬치.'
    },
    ramune: {
      id: 'ramune', nameJa: 'ラムネ', reading: 'らむね', nameKo: '라무네',
      category: 'consumable', price: 750, icon: 'bolt',
      healHp: 20, healSp: 70,
      descKo: 'HP +20, SP +70 회복. 구슬이 딸깍거리는 청량한 라무네.'
    },
    ocha: {
      id: 'ocha', nameJa: 'お茶', reading: 'おちゃ', nameKo: '차',
      category: 'consumable', price: 700, icon: 'leaf',
      healHp: 30, healSp: 80,
      descKo: 'HP +30, SP +80 회복. 마음을 가라앉히는 따뜻한 차 한 잔.'
    },
    genki_drink: {
      id: 'genki_drink', nameJa: '元気ドリンク', reading: 'げんきドリンク', nameKo: '원기 드링크',
      category: 'consumable', price: 2400, icon: 'bolt',
      healHp: 40, healSp: 60, buffAtkPct: 20, buffDropPct: 10, buffDurationSec: 180,
      descKo: 'HP +40, SP +60 회복 + 3분간 공격력 +20% · 드롭률 +10% 버프!'
    },
    kikan_fuda: {
      id: 'kikan_fuda', nameJa: '帰還の札', reading: 'きかんのふだ', nameKo: '귀환의 부적',
      category: 'consumable', price: 1200, icon: 'door',
      effect: 'dungeon_return',
      descKo: '던전 안에서 사용하면 지상 입구로 즉시 귀환하는 포털 부적. 던전 밖에서는 소모되지 않아요.'
    },
    omamori: {
      id: 'omamori', nameJa: 'お守り', reading: 'おまもり', nameKo: '부적',
      category: 'consumable', price: 2600, icon: 'star',
      healHp: 80, healSp: 50, buffDropPct: 20, buffDurationSec: 240,
      descKo: 'HP +80, SP +50 회복 + 4분간 드롭률 +20% 행운 버프!'
    },

    // --- Cycle 2: Yokai Drop Materials ---
    kappa_no_sara: {
      id: 'kappa_no_sara', nameJa: '河童の皿', reading: 'かっぱのさら', nameKo: '갓파 접시',
      category: 'material', price: 950, icon: 'star',
      descKo: '갓파 머리 위 물 접시 조각. 마르면 갓파의 힘이 빠진다는 그 접시.'
    },
    karasu_hane: {
      id: 'karasu_hane', nameJa: '烏の羽', reading: 'からすのはね', nameKo: '까마귀 깃털',
      category: 'material', price: 800, icon: 'book',
      descKo: '윤기 나는 검은 깃털. 바람 언령을 담기 좋은 가벼운 재료.'
    },
    kodama_no_eda: {
      id: 'kodama_no_eda', nameJa: '木霊の枝', reading: 'こだまのえだ', nameKo: '고다마 가지',
      category: 'material', price: 1100, icon: 'leaf',
      descKo: '숲의 정령 고다마가 지키던 가지. 희미하게 치유의 기운이 돕니다.'
    },
    koori_kakera: {
      id: 'koori_kakera', nameJa: '氷の欠片', reading: 'こおりのかけら', nameKo: '얼음 조각',
      category: 'material', price: 1350, icon: 'star',
      descKo: '유키온나의 냉기가 응결된 얼음 조각. 손에 쥐면 서늘합니다.'
    },
    kaminari_ishi: {
      id: 'kaminari_ishi', nameJa: '雷石', reading: 'かみなりいし', nameKo: '번개석',
      category: 'material', price: 1500, icon: 'bolt',
      descKo: '라이주가 떨어뜨린 번개를 머금은 돌. 가끔 파직거립니다.'
    },
    hi_no_tane: {
      id: 'hi_no_tane', nameJa: '火の種', reading: 'ひのたね', nameKo: '불씨',
      category: 'material', price: 1200, icon: 'flame',
      descKo: '바케초친의 등불에서 남은 꺼지지 않는 불씨.'
    },
    washi: {
      id: 'washi', nameJa: '和紙', reading: 'わし', nameKo: '화지',
      category: 'material', price: 850, icon: 'book',
      descKo: '요괴들이 몸에 두르던 질긴 일본 전통 종이. 부적 제작 재료.'
    },
    suzu: {
      id: 'suzu', nameJa: '鈴', reading: 'すず', nameKo: '방울',
      category: 'material', price: 1050, icon: 'star',
      descKo: '맑은 소리가 나는 작은 방울. 액운을 쫓는다고 전해집니다.'
    },
    kumo_no_ito: {
      id: 'kumo_no_ito', nameJa: '蜘蛛の糸', reading: 'くものいと', nameKo: '거미줄 실',
      category: 'material', price: 1650, icon: 'book',
      descKo: '조로구모가 뽑은 강철처럼 질긴 거미줄 실.'
    },
    gin_no_suna: {
      id: 'gin_no_suna', nameJa: '銀の砂', reading: 'ぎんのすな', nameKo: '은모래',
      category: 'material', price: 1000, icon: 'star',
      descKo: '던전 광석과 항아리에서 가끔 나오는 반짝이는 은빛 모래.'
    },
    hoshi_no_kakera: {
      id: 'hoshi_no_kakera', nameJa: '星の欠片', reading: 'ほしのかけら', nameKo: '별 조각',
      category: 'material', price: 2200, icon: 'trophy',
      descKo: '시키가미가 소환의 대가로 남긴 별빛 조각. 최상급 재료.'
    },

    // --- Quest Delivery Key Items ---
    delivery_latte: {
      id: 'delivery_latte', nameJa: '温かい抹茶ラテ', reading: 'あたたかいまっちゃラテ', nameKo: '따뜻한 말차 라떼',
      category: 'quest', price: 0, icon: 'gift',
      descKo: '의뢰인에게 받은 따뜻한 말차 라떼. 목적지에 전달하세요.'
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
      id: 'take_katana', tier: 2, requiresWeaponId: 'bokuto',
      nameJa: '竹の言霊刀', reading: 'たけのことだまとう', nameKo: '대나무 언령도',
      atk: 28, critBonus: 0.05, color: 0x8fc79b, glowColor: 0x8fc79b,
      yenCost: 2500, materials: { take: 3, sumi_drop: 3 },
      descKo: '요요기 대나무와 먹물로 제련한 경쾌한 초급 언령도.'
    },
    {
      id: 'sakura_blade', tier: 3, requiresWeaponId: 'take_katana',
      nameJa: '桜吹雪', reading: 'さくらふぶき', nameKo: '벚꽃눈보라 도',
      atk: 42, critBonus: 0.1, color: 0xff5c8a, glowColor: 0xff8fab,
      yenCost: 12000, materials: { sakura_ha: 4, hikaru_kinoko: 3, kotodama_stone: 2 },
      descKo: '베는 순간 벚꽃빛 잔상이 퍼지는 중급 명검.'
    },
    {
      id: 'kagura_silver', tier: 4,
      nameJa: '銀の神楽刀', reading: 'ぎんのかぐらとう', nameKo: '은빛 카구라 도',
      atk: 58, critBonus: 0.15, color: 0x8fb4c2, glowColor: 0x7df9ff,
      yenCost: 0, grantOnly: true, materials: { kotodama_stone: 5, koshi_scroll: 4, tengu_feather: 1 },
      descKo: '10F 수호자 격파 보상. 다이텐구의 힘을 담은 신성한 은빛 카타나.'
    },
    {
      id: 'shibuya_legend', tier: 5, requiresWeaponId: 'kagura_silver',
      nameJa: '渋谷・言霊真打', reading: 'しぶや・ことだましんうち', nameKo: '시부야 언령진타',
      atk: 82, critBonus: 0.22, color: 0xe9b44c, glowColor: 0xffe066,
      yenCost: 60000, materials: { kitsunebi_orb: 4, oni_horn: 4, kotodama_stone: 6 },
      descKo: '시부야의 모든 언령이 깃든 전설의 최종 카타나.'
    }
  ];


  // Cycle 107: material workshop recipes. Every material now has a
  // sink beyond selling: 9 feed weapon tiers, these 8 recipes cover
  // the other 16 (the 14 formerly sell-only kinds plus yakusou/kinoko).
  // Output list value sits above the inputs' sell value (35% ratio)
  // so crafting beats selling, but below a free-money loop: inputs
  // are farm-decayed drops/gathers and outputs are consumables.
  const CRAFT_RECIPES = [
    { id: 'craft_kaifuku', output: 'kaifuku_yaku', outputQty: 1,
      materials: { yakusou: 3, kinoko: 2 },
      descKo: '약초와 숲 버섯을 달여 만든 시부야 약국식 회복약.' },
    { id: 'craft_dango', output: 'dango', outputQty: 1,
      materials: { donguri: 2, momiji: 1 },
      descKo: '도토리 가루 반죽에 단풍 시럽을 얹은 가을 당고.' },
    { id: 'craft_omamori_paper', output: 'omamori', outputQty: 1,
      materials: { kami_hane: 3, washi: 3 },
      descKo: '종이 날개와 화지를 접어 만든 행운 부적.' },
    { id: 'craft_ramune', output: 'ramune', outputQty: 3,
      materials: { kappa_no_sara: 2, koori_kakera: 2 },
      descKo: '갓파 접시의 물과 얼음 조각으로 차갑게 식힌 라무네 세 병.' },
    { id: 'craft_genki_feather', output: 'genki_drink', outputQty: 1,
      materials: { karasu_hane: 2, kumo_no_ito: 2 },
      descKo: '까마귀 깃털과 거미줄 실의 탄력을 담은 원기 드링크.' },
    { id: 'craft_matcha', output: 'matcha_elixir', outputQty: 1,
      materials: { kodama_no_eda: 3, suzu: 2 },
      descKo: '고다마 가지로 젓고 방울 소리로 깨운 특제 말차.' },
    { id: 'craft_genki_element', output: 'genki_drink', outputQty: 1,
      materials: { kaminari_ishi: 2, hi_no_tane: 2 },
      descKo: '번개석과 불씨의 기운을 병에 담은 원기 드링크.' },
    { id: 'craft_omamori_star', output: 'omamori', outputQty: 1,
      materials: { gin_no_suna: 3, hoshi_no_kakera: 2 },
      descKo: '은모래와 별 조각을 꿰어 만든 최상급 행운 부적.' }
  ];

  // 20 Distinct Monsters + 2 Bosses (Blender GLB + Distinct AI Patterns)
  const MONSTERS = {
    slime: {
      id: 'slime', nameJa: '墨スライム', reading: 'すみスライム', nameKo: '먹물 슬라임',
      descKo: '먹물을 머금고 통통 튀어 오르는 약한 요괴. 墨(すみ)=먹물.',
      model: 'mob_slime', weak: 'fire', hp: 58, atk: 8, speed: 2.3,
      xp: 12, yen: 380, dropId: 'sumi_drop', dropChance: 0.65,
      behavior: 'hop', scale: 1.0, radius: 0.72, color: 0x1f2437,
      floors: [1, 5], outskirts: true
    },
    bat: {
      id: 'bat', nameJa: '仮名コウモリ', reading: 'かなコウモリ', nameKo: '가나 박쥐',
      descKo: '가나 글자를 날개에 새긴 박쥐. 급강하로 덮친다. 仮名(かな)=가나.',
      model: 'mob_bat', weak: 'wind', hp: 58, atk: 10, speed: 3.3,
      xp: 14, yen: 440, dropId: 'kami_hane', dropChance: 0.6,
      behavior: 'swoop', scale: 1.0, radius: 0.7, color: 0x6d28d9,
      floors: [1, 10], outskirts: true
    },
    tanuki: {
      id: 'tanuki', nameJa: '化け狸', reading: 'ばけだぬき', nameKo: '요괴 너구리',
      descKo: '몸을 굴려 돌진하는 너구리 요괴. 化ける(ばける)=둔갑하다.',
      model: 'mob_tanuki', weak: 'thunder', hp: 78, atk: 11, speed: 2.7,
      xp: 17, yen: 520, dropId: 'yakusou', dropChance: 0.65,
      behavior: 'roll_charge', scale: 1.05, radius: 0.78, color: 0x9c6644,
      floors: [3, 10], outskirts: true
    },
    mushroom: {
      id: 'mushroom', nameJa: '苔キノコ', reading: 'こけキノコ', nameKo: '이끼 버섯',
      descKo: '포자를 터뜨려 범위 공격을 한다. 苔(こけ)=이끼.',
      model: 'mob_mushroom', weak: 'fire', hp: 96, atk: 13, speed: 1.9,
      xp: 21, yen: 640, dropId: 'hikaru_kinoko', dropChance: 0.7,
      behavior: 'spore_aoe', scale: 1.05, radius: 0.82, color: 0x22c55e,
      floors: [6, 12], outskirts: true
    },
    fude: {
      id: 'fude', nameJa: '筆ゴースト', reading: 'ふでゴースト', nameKo: '붓 유령',
      descKo: '붓을 휘둘러 원거리에서 공격하는 유령. 筆(ふで)=붓.',
      model: 'mob_fude', weak: 'ice', hp: 88, atk: 14, speed: 2.4,
      xp: 24, yen: 760, dropId: 'koshi_scroll', dropChance: 0.68,
      behavior: 'ranged', scale: 1.05, radius: 0.75, color: 0xf8fafc,
      floors: [6, 16]
    },
    golem: {
      id: 'golem', nameJa: '漢字ゴーレム', reading: 'かんじゴーレム', nameKo: '한자 골렘',
      descKo: '한자로 굳은 몸에 방패 찍기를 한다. 漢字(かんじ)=한자.',
      model: 'mob_golem', weak: 'thunder', hp: 165, atk: 18, speed: 1.55,
      xp: 32, yen: 980, dropId: 'kotodama_stone', dropChance: 0.78,
      behavior: 'shield_slam', scale: 1.25, radius: 1.0, color: 0x64748b,
      floors: [11, 18]
    },
    kitsunebi: {
      id: 'kitsunebi', nameJa: '狐火', reading: 'きつねび', nameKo: '여우불 정령',
      descKo: '순간이동하며 불꽃을 쏘는 여우불. 狐火(きつねび)=여우불.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 135, atk: 19, speed: 3.0,
      xp: 36, yen: 1150, dropId: 'kitsunebi_orb', dropChance: 0.72,
      behavior: 'blink_shot', scale: 1.1, radius: 0.8, color: 0xff5c00,
      floors: [11, 20]
    },
    oni: {
      id: 'oni', nameJa: '赤鬼', reading: 'あかおに', nameKo: '적귀 오니',
      descKo: '무거운 일격으로 땅을 울리는 붉은 귀신. 鬼(おに)=귀신.',
      model: 'mob_oni', weak: 'wind', hp: 210, atk: 24, speed: 2.5,
      xp: 46, yen: 1500, dropId: 'oni_horn', dropChance: 0.78,
      behavior: 'heavy_slam', scale: 1.32, radius: 1.02, color: 0xdc2626,
      floors: [16, 20]
    },

    // --- Cycle 2: 12 New Yokai (reused GLB + tint/scale distinction) ---
    kappa: {
      id: 'kappa', nameJa: '河童', reading: 'かっぱ', nameKo: '갓파',
      descKo: '물을 튀기며 대시하는 강가의 요괴. 河童(かっぱ)=갓파.',
      model: 'mob_slime', weak: 'thunder', hp: 82, atk: 11, speed: 2.6,
      xp: 19, yen: 560, dropId: 'kappa_no_sara', dropChance: 0.68,
      behavior: 'splash_dash', scale: 0.98, radius: 0.72, color: 0x14b8a6, tint: 0x14b8a6,
      outskirts: true
    },
    karasu: {
      id: 'karasu', nameJa: '烏', reading: 'からす', nameKo: '까마귀',
      descKo: '까마귀. 급강하 폭격으로 덮친다. 烏(からす)=까마귀.',
      model: 'mob_bat', weak: 'wind', hp: 58, atk: 11, speed: 3.5,
      xp: 16, yen: 480, dropId: 'karasu_hane', dropChance: 0.65,
      behavior: 'dive_bomb', scale: 0.92, radius: 0.66, color: 0x111827, tint: 0x1f2937,
      floors: [1, 10], outskirts: true
    },
    kodama: {
      id: 'kodama', nameJa: '木霊', reading: 'こだま', nameKo: '고다마',
      descKo: '숲의 정령. 동료를 치유하니 먼저 노리자. 木霊(こだま)=메아리·목령.',
      model: 'mob_mushroom', weak: 'fire', hp: 72, atk: 8, speed: 2.8,
      xp: 24, yen: 700, dropId: 'kodama_no_eda', dropChance: 0.7,
      behavior: 'healer', scale: 0.82, radius: 0.62, color: 0xd9f99d, tint: 0xa3e635,
      floors: [6, 15], outskirts: true
    },
    yuki_onna: {
      id: 'yuki_onna', nameJa: '雪女', reading: 'ゆきおんな', nameKo: '유키온나',
      descKo: '얼음 장판을 깔아 발을 묶는다. 雪女(ゆきおんな)=설녀.',
      model: 'mob_fude', weak: 'fire', hp: 150, atk: 19, speed: 2.3,
      xp: 38, yen: 1220, dropId: 'koori_kakera', dropChance: 0.72,
      behavior: 'frost_zone', scale: 1.18, radius: 0.8, color: 0xbae6fd, tint: 0x7dd3fc,
      floors: [11, 20]
    },
    raiju: {
      id: 'raiju', nameJa: '雷獣', reading: 'らいじゅう', nameKo: '라이주',
      descKo: '번개를 연쇄로 튀기는 뇌수. 雷獣(らいじゅう)=뇌수.',
      model: 'mob_tanuki', weak: 'wind', hp: 132, atk: 18, speed: 3.2,
      xp: 37, yen: 1180, dropId: 'kaminari_ishi', dropChance: 0.72,
      behavior: 'chain_lightning', scale: 1.0, radius: 0.74, color: 0xfacc15, tint: 0xfacc15,
      floors: [11, 20]
    },
    bake_chochin: {
      id: 'bake_chochin', nameJa: '化け提灯', reading: 'ばけちょうちん', nameKo: '바케초친',
      descKo: '가까이 가면 폭발하는 제등 요괴. 提灯(ちょうちん)=제등.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 78, atk: 21, speed: 3.4,
      xp: 27, yen: 820, dropId: 'hi_no_tane', dropChance: 0.7,
      behavior: 'explode', scale: 1.02, radius: 0.72, color: 0xf97316, tint: 0xfb923c,
      floors: [6, 15]
    },
    nopperabo: {
      id: 'nopperabo', nameJa: 'のっぺらぼう', reading: 'のっぺらぼう', nameKo: '놋페라보',
      descKo: '얼굴 없는 요괴. 다른 몹의 모습을 흉내 낸다.',
      model: 'mob_fude', weak: 'thunder', hp: 235, atk: 18, speed: 3.0,
      xp: 42, yen: 1350, dropId: 'washi', dropChance: 0.7,
      behavior: 'mimic', scale: 1.16, radius: 0.84, color: 0xf5f0e6, tint: 0xe7e5e4,
      floors: [11, 20]
    },
    rokurokubi: {
      id: 'rokurokubi', nameJa: 'ろくろ首', reading: 'ろくろくび', nameKo: '로쿠로쿠비',
      descKo: '목이 길게 늘어나는 요괴. 사거리가 길다. 首(くび)=목.',
      model: 'mob_fude', weak: 'ice', hp: 185, atk: 22, speed: 2.4,
      xp: 44, yen: 1420, dropId: 'suzu', dropChance: 0.72,
      behavior: 'long_reach', scale: 1.24, radius: 0.8, color: 0xfda4af, tint: 0xf472b6,
      floors: [16, 20]
    },
    jorogumo: {
      id: 'jorogumo', nameJa: '絡新婦', reading: 'じょろうぐも', nameKo: '조로구모',
      descKo: '거미줄로 발을 늦추는 거미 요괴. 絡新婦(じょろうぐも).',
      model: 'mob_golem', weak: 'fire', hp: 205, atk: 21, speed: 2.2,
      xp: 46, yen: 1500, dropId: 'kumo_no_ito', dropChance: 0.74,
      behavior: 'web_slow', scale: 1.08, radius: 0.92, color: 0x581c87, tint: 0x7e22ce,
      floors: [16, 20]
    },
    bake_neko: {
      id: 'bake_neko', nameJa: '化け猫', reading: 'ばけねこ', nameKo: '바케네코',
      descKo: '낮은 자세에서 덮치는 고양이 요괴. 猫(ねこ)=고양이.',
      model: 'mob_tanuki', weak: 'wind', hp: 70, atk: 12, speed: 3.3,
      xp: 20, yen: 600, dropId: 'suzu', dropChance: 0.62,
      behavior: 'pounce', scale: 0.88, radius: 0.66, color: 0x312e81, tint: 0x6366f1,
      floors: [3, 10], outskirts: true
    },
    karakasa: {
      id: 'karakasa', nameJa: '唐傘お化け', reading: 'からかさおばけ', nameKo: '카라카사',
      descKo: '외다리로 뛰는 우산 요괴. 傘(かさ)=우산.',
      model: 'mob_mushroom', weak: 'thunder', hp: 68, atk: 11, speed: 2.5,
      xp: 17, yen: 520, dropId: 'washi', dropChance: 0.64,
      behavior: 'umbrella_hop', scale: 1.08, radius: 0.74, color: 0xdc2626, tint: 0xef4444,
      floors: [1, 10]
    },
    shikigami: {
      id: 'shikigami', nameJa: '式神', reading: 'しきがみ', nameKo: '시키가미',
      descKo: '종이 인형을 소환하는 술법 요괴. 式神(しきがみ)=식신.',
      model: 'mob_kitsunebi', weak: 'ice', hp: 175, atk: 20, speed: 2.6,
      xp: 48, yen: 1580, dropId: 'hoshi_no_kakera', dropChance: 0.74,
      behavior: 'summoner', scale: 1.05, radius: 0.76, color: 0xe0f2fe, tint: 0x38bdf8,
      floors: [16, 20]
    },

    tengu: {
      id: 'tengu', nameJa: '大天狗', reading: 'だいてんぐ', nameKo: '10층 수호자 다이텐구',
      descKo: '10층 수호자. 바람과 부채로 몰아붙인다. 天狗(てんぐ)=텐구.',
      model: 'mob_tengu', weak: 'ice', hp: 1840, atk: 22, speed: 2.8,
      xp: 120, yen: 5500, dropId: 'tengu_feather', dropChance: 1.0,
      behavior: 'boss_tengu', scale: 1.55, radius: 1.25, color: 0xb91c1c,
      isBoss: true, bossFloor: 10
    },
    overlord: {
      id: 'overlord', nameJa: '言霊大魔王', reading: 'ことだまだいまおう', nameKo: '20층 심연 보스 언령대마왕',
      descKo: '20층 심연의 언령대마왕. 言霊(ことだま)=말에 깃든 힘.',
      model: 'mob_tengu', weak: 'fire', hp: 3900, atk: 28, speed: 2.9,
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
      floorColor: 0x46545a, wallColor: 0x2b444a, accentColor: 0x8fb4c2, fogColor: 0x20343a,
      oreColor: 0x7a8580, oreCrystal: 0x9fcddd,
      mobs: ['slime', 'bat', 'tanuki', 'karasu', 'karakasa', 'bake_neko'],
      jlptHint: 'N5'
    },
    {
      id: 'moss', minFloor: 6, maxFloor: 10,
      nameJa: '苔むす代々木洞窟', reading: 'こけむすよよぎどうくつ', nameKo: '요요기 이끼 동굴',
      floorColor: 0x40584a, wallColor: 0x2b4237, accentColor: 0x8fc79b, fogColor: 0x22362d,
      oreColor: 0x6f7a70, oreCrystal: 0xa8d5b5,
      mobs: ['tanuki', 'mushroom', 'fude', 'bat', 'karasu', 'kodama', 'bake_chochin', 'bake_neko', 'karakasa'],
      jlptHint: 'N5~N4'
    },
    {
      id: 'shrine', minFloor: 11, maxFloor: 15,
      nameJa: '紅鳥居の石窟', reading: 'べにとりいのせっくつ', nameKo: '붉은 도리이 석굴',
      floorColor: 0x59413d, wallColor: 0x3d2c2e, accentColor: 0xd96c75, fogColor: 0x33262a,
      oreColor: 0x7a6a62, oreCrystal: 0xe9b44c,
      mobs: ['fude', 'golem', 'kitsunebi', 'kodama', 'yuki_onna', 'raiju', 'bake_chochin', 'nopperabo'],
      jlptHint: 'N4~N3'
    },
    {
      id: 'archive', minFloor: 16, maxFloor: 20,
      nameJa: '墨書・深淵書庫', reading: 'ぼくしょ・しんえんしょこ', nameKo: '먹빛 서예 심연 고서고',
      floorColor: 0x3d3a45, wallColor: 0x2a2833, accentColor: 0x9fcddd, fogColor: 0x24222d,
      oreColor: 0x5d6470, oreCrystal: 0xe8a7b8,
      mobs: ['golem', 'kitsunebi', 'oni', 'rokurokubi', 'jorogumo', 'shikigami', 'yuki_onna', 'raiju', 'nopperabo'],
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
      giverName: '라멘집 대장', giverShopId: 'shop_ramen',
      title: '[메인 1] 요요기 숲의 비밀 육수 재료',
      jpPrompt: '代々木公園(よよぎこうえん)で「きのこ」を2個、「薬草(やくそう)」を2個集めてくれ！',
      descKo: '시부야 북쪽 출구로 나가 요요기 숲길에서 きのこ(버섯) 2개와 薬草(약초) 2개를 채집해 오세요.',
      hintKo: '북쪽 출구(原宿・代々木公園)를 통과하면 채집 포인트가 빛납니다.',
      targetZone: 'outskirts',
      objectives: [{ kind: 'item', itemId: 'kinoko', count: 2 }, { kind: 'item', itemId: 'yakusou', count: 2 }],
      consumeItems: true,
      rewards: { xp: 40, yen: 1000, stamps: 2, items: { onigiri: 2 } }
    },
    {
      id: 'm2_slime_hunt', chain: 'main', order: 2, type: 'hunt', reqQuest: 'm1_yoyogi_herbs',
      giverName: '코토바 도장 사범', giverShopId: 'shop_dojo',
      title: '[메인 2] 검을 들어라! 먹물 슬라임 정화',
      jpPrompt: '墨スライム(すみスライム)を3体倒して、剣術(けんじゅつ)の腕を見せてみろ！',
      descKo: '요요기 숲길 또는 던전 1층에서 墨スライム(먹물 슬라임) 3마리를 검으로 처치하세요. (약점: 火)',
      hintKo: '약점 속성(火)은 자동으로 선택됩니다. 斬 버튼으로 베면 약점 브레이크!',
      targetZone: 'outskirts',
      objectives: [{ kind: 'kill', mobId: 'slime', count: 3 }],
      rewards: { xp: 55, yen: 1400, stamps: 3, items: { take: 3 } }
    },
    {
      id: 'm3_cafe_delivery', chain: 'main', order: 3, type: 'deliver', reqQuest: 'm2_slime_hunt',
      giverName: '마크시티 바리스타', giverShopId: 'shop_markcity',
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
      rewards: { xp: 50, yen: 1200, stamps: 2, items: { kaifuku_yaku: 2 } }
    },
    {
      id: 'm4_dungeon_elevator5', chain: 'main', order: 4, type: 'hunt', reqQuest: 'm3_cafe_delivery',
      giverName: '시부야역 역무원', giverShopId: 'shop_station',
      title: '[메인 4] 지하 미궁 5층 엘리베이터 해방',
      jpPrompt: '言霊ダンジョン(ことだまダンジョン)の5階に到達し、エレベーターの封印を解いてください！',
      descKo: '시부야 지하 미궁에 들어가 광석에서 계단을 찾아 5층까지 돌파하고 엘리베이터를 해금하세요.',
      hintKo: '요요기 숲길 북쪽 신사 뒤편 입구로 지하 미궁에 들어갈 수 있습니다.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'floor', floor: 5, elevator: true }],
      rewards: { xp: 80, yen: 2000, stamps: 3, items: { kotodama_stone: 2 } }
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
      rewards: { xp: 65, yen: 1680, stamps: 3, items: { matcha_elixir: 2 } }
    },
    {
      id: 'm6_moss_cavern_hunt', chain: 'main', order: 6, type: 'gather', reqQuest: 'm5_find_movie_guest',
      giverName: '시부야 약국 약사', giverShopId: 'shop_pharmacy',
      title: '[메인 6] 이끼 동굴의 빛나는 버섯 채집',
      jpPrompt: '6階〜10階の苔洞窟(こけどうくつ)で「光るきのこ」を3個集めてきてください！',
      descKo: '5층 엘리베이터를 타고 6~10층으로 내려가 苔キノコ를 처치하고 光るきのこ 3개를 모아오세요.',
      hintKo: '苔キノコ(이끼 버섯) 약점 火(불)는 자동 선택됩니다. 포자 폭발 예고원을 대시로 피하세요!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'item', itemId: 'hikaru_kinoko', count: 3 }],
      consumeItems: true,
      rewards: { xp: 95, yen: 2600, stamps: 4, items: { kaifuku_yaku: 3 } }
    },
    {
      id: 'm7_defeat_tengu', chain: 'main', order: 7, type: 'hunt', reqQuest: 'm6_moss_cavern_hunt',
      giverName: '코토바 도장 사범', giverShopId: 'shop_dojo',
      title: '[메인 7] 10층 수호자 다이텐구 격파',
      jpPrompt: 'ダンジョン10階の守護者「大天狗(だいてんぐ)」を倒し、銀の刀の試練を越えよ！',
      descKo: '던전 10층 보스 大天狗(다이텐구)를 쓰러뜨리고 10층 엘리베이터와 은빛 카타나 재료를 얻으세요.',
      hintKo: '도장에서 桜吹雪(벚꽃눈보라 도)로 강화하고 라멘 버프를 먹고 가면 훨씬 수월합니다!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'tengu', count: 1 }],
      rewards: { xp: 160, yen: 4000, stamps: 5, items: { kotodama_stone: 3 } }
    },
    {
      id: 'm8_final_overlord', chain: 'main', order: 8, type: 'hunt', reqQuest: 'm7_defeat_tengu',
      giverName: '하치코 수호단장 (코토바 도장)', giverShopId: 'shop_dojo',
      title: '[최종 메인] 20층 심연의 언령대마왕 토벌',
      jpPrompt: '最深部20階の「言霊大魔王(ことだまだいまおう)」を倒し、渋谷に平和を取り戻せ！',
      descKo: '지하 미궁 최심부 20층에 도달해 언령대마왕을 격파하고 시부야를 완전히 해방하세요!',
      hintKo: '15층 엘리베이터 해금 후, 20층 보스전에서는 회화 패링으로 그로기를 노리세요!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'overlord', count: 1 }],
      rewards: { xp: 350, yen: 10000, stamps: 10, items: { kotodama_stone: 5 } }
    },

    // --- SIDE QUESTS (All 5 Types!) ---
    // Cycle 541 (user feedback): Shibuya side quests are one-time --
    // once completed they leave the board for good. Only the village
    // side quests below (town set) stay repeatable.
    {
      id: 's1_pharmacy_deliver', chain: 'side', repeatable: false, type: 'deliver',
      giverName: '시부야 약국 약사', giverShopId: 'shop_pharmacy',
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
      rewards: { xp: 35, yen: 960, stamps: 2, items: { kaifuku_yaku: 1 } }
    },
    {
      id: 's2_sakura_gather', chain: 'side', repeatable: false, type: 'gather',
      giverName: '사쿠라 전통 료칸 여주인', giverShopId: 'shop_ryokan',
      title: '[수집] 봄맞이 벚꽃잎과 대나무 모으기',
      jpPrompt: '旅館の飾りに「桜の葉(さくらのは)」3枚と「竹(たけ)」2本をお願いできますか？',
      descKo: '요요기 숲길에서 桜の葉(벚꽃잎) 3개와 竹(대나무) 2개를 모아오세요.',
      hintKo: '요요기 숲길의 벚나무 아래와 대나무 숲 채집 포인트에서 얻을 수 있습니다.',
      targetZone: 'outskirts',
      objectives: [{ kind: 'item', itemId: 'sakura_ha', count: 3 }, { kind: 'item', itemId: 'take', count: 2 }],
      consumeItems: true,
      rewards: { xp: 45, yen: 1280, stamps: 2, items: { onigiri: 2 } }
    },
    {
      id: 's3_bat_hunt', chain: 'side', repeatable: false, type: 'hunt',
      giverName: '코토바 도장 사범', giverShopId: 'shop_dojo',
      title: '[토벌] 가나 박쥐 & 요괴 너구리 소탕',
      jpPrompt: '仮名コウモリ3体と化け狸2体を浄化して、修行の成果を見せよ！',
      descKo: '요요기 숲길이나 1~10층 던전에서 가나 박쥐 3마리, 요괴 너구리 2마리를 처치하세요.',
      hintKo: '박쥐는 風(바람), 너구리는 雷(번개)가 약점이며 속성은 자동 선택됩니다!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'bat', count: 3 }, { kind: 'kill', mobId: 'tanuki', count: 2 }],
      rewards: { xp: 60, yen: 1600, stamps: 3 }
    },
    {
      id: 's4_decode_keigo', chain: 'side', repeatable: false, type: 'decode',
      giverName: '히카리에 오피스 부장님', giverShopId: 'shop_hikarie',
      title: '[해독] 시부야 실전 회화 2회 완수',
      jpPrompt: '渋谷の街で2人のNPCと実戦会話(じっせんかいわ)を完了してください！',
      descKo: '시부야 마을의 아무 NPC와 경어/애니 회화 퀴즈를 2회 완료하세요.',
      hintKo: '시부야 상점 안의 NPC들에게 말을 걸고 퀴즈를 맞히면 자동 카운트됩니다!',
      objectives: [{ kind: 'lesson', count: 2, town: 'shibuya' }],
      rewards: { xp: 55, yen: 1520, stamps: 3, items: { kotodama_stone: 1 } }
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
      rewards: { xp: 45, yen: 1280, stamps: 2, items: { matcha_elixir: 1 } }
    },
    {
      id: 's6_deep_golem_hunt', chain: 'side', repeatable: false, type: 'hunt',
      giverName: '세이부 백화점 감정사', giverShopId: 'shop_seibu',
      title: '[토벌] 심층 한자 골렘 & 언령석 채굴',
      jpPrompt: '11階以降の「漢字ゴーレム」を2体倒し、「言霊石(ことだまいし)」を3個集めてください！',
      descKo: '11층 이후 석굴에서 한자 골렘 2마리를 처치하고 언령석 3개를 확보하세요.',
      hintKo: '한자 골렘 약점 雷(번개)는 자동 선택됩니다. 대시로 등 뒤를 치면 큰 대미지가 들어갑니다!',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'golem', count: 2 }, { kind: 'item', itemId: 'kotodama_stone', count: 3 }],
      consumeItems: false,
      rewards: { xp: 110, yen: 3400, stamps: 4 }
    },

    // --- VILLAGE SIDE QUESTS (cycle 525) ---
    // One repeatable hunt per village, offered after the player has
    // visited that town (walking entry counts; fast-travel unlock is
    // not required). Targets are each village dungeon's signature mob.
    {
      id: 'v_harajuku_kodama', chain: 'side', repeatable: true, type: 'hunt', town: 'harajuku',
      giverName: '하라주쿠 크레페 가게', giverShopId: 'hj_crepe',
      title: '[하라주쿠] 메이지 숲 고다마 달래기',
      jpPrompt: '明治神宮(めいじじんぐう)の森の「森木霊(もりこだま)」を3体、静かに鎮めてください！',
      descKo: '메이지 숲 지하전에서 森木霊(숲 고다마) 3마리를 처치해 숲의 소란을 가라앉히세요.',
      hintKo: '하라주쿠 메이지신궁 참배길 서쪽 숲 가장자리에 메이지 숲 지하전 입구가 있어요.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'mori_kodama', count: 3 }],
      rewards: { xp: 70, yen: 1800, stamps: 3, items: { ichigo: 2 } }
    },
    {
      id: 'v_asakusa_kappa', chain: 'side', repeatable: true, type: 'hunt', town: 'asakusa',
      giverName: '아사쿠사 인형야키 가게', giverShopId: 'as_ningyoyaki',
      title: '[아사쿠사] 스미다강 새끼 갓파 소동',
      jpPrompt: '隅田川(すみだがわ)の地下水路で「河童の子(かっぱのこ)」を3体、追い払ってください！',
      descKo: '스미다강 지하 수로에서 河童の子(새끼 갓파) 3마리를 처치해 수로의 장난을 멈추세요.',
      hintKo: '아사쿠사 스미다강 쪽 지하 수로 입구로 들어가면 새끼 갓파가 헤엄치고 있어요.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'kappa_ko', count: 3 }],
      rewards: { xp: 70, yen: 1800, stamps: 3, items: { dango: 2 } }
    },
    {
      id: 'v_kyoto_kitsune', chain: 'side', repeatable: true, type: 'hunt', town: 'kyoto',
      giverName: '가모가와 화과자점', giverShopId: 'ky_wagashi',
      title: '[교토] 후시미 새끼 여우 길들이기',
      jpPrompt: '伏見(ふしみ)の地下回廊で「子狐(こぎつね)」を3体、鎮めてください！',
      descKo: '후시미 지하 회랑에서 子狐(새끼 여우 요괴) 3마리를 처치해 도리이 길을 지키세요.',
      hintKo: '교토 후시미이나리 쪽 지하 회랑 입구로 들어가면 주홍 도리이 사이에서 덮쳐 와요.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'kitsune_ko', count: 3 }],
      rewards: { xp: 75, yen: 1900, stamps: 3, items: { matcha_elixir: 1 } }
    },
    {
      id: 'v_osaka_tako', chain: 'side', repeatable: true, type: 'hunt', town: 'osaka',
      giverName: '도톤보리 타코야키 가게', giverShopId: 'os_takoyaki_shop',
      title: '[오사카] 도톤보리 꼬마 문어 대소동',
      jpPrompt: '道頓堀(どうとんぼり)の地下商店街で「小蛸(こだこ)」を3体、捕まえてください！',
      descKo: '도톤보리 지하 상가에서 小蛸(꼬마 문어 요괴) 3마리를 처치해 상가의 소란을 잠재우세요.',
      hintKo: '오사카 도톤보리 운하 쪽 지하 상가 입구로 들어가면 톡톡 튀어 다녀요.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'tako_ko', count: 3 }],
      rewards: { xp: 75, yen: 1900, stamps: 3, items: { ramune: 2 } }
    },
    {
      id: 'v_okinawa_sango', chain: 'side', repeatable: true, type: 'hunt', town: 'okinawa',
      giverName: '오키나와 소바 가게', giverShopId: 'ok_soba_shop',
      title: '[오키나와] 산호 동굴 산호 정령 달래기',
      jpPrompt: '珊瑚(さんご)洞窟で「珊瑚精(さんごせい)」を3体、静かに鎮めてください！',
      descKo: '산호 동굴에서 珊瑚精(산호 정령) 3마리를 처치해 얕은 바다의 균형을 되찾으세요.',
      hintKo: '오키나와 해변 쪽 산호 동굴 입구로 들어가면 분홍빛 정령이 통통 튀어 다녀요.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'sango_slime', count: 3 }],
      rewards: { xp: 80, yen: 2000, stamps: 3, items: { genki_drink: 1 } }
    },
    {
      id: 'v_sapporo_yukidaruma', chain: 'side', repeatable: true, type: 'hunt', town: 'sapporo',
      giverName: '삿포로 미소 라멘 가게', giverShopId: 'sp_miso_ramen_shop',
      title: '[삿포로] 빙설 회랑 눈사람 요괴 소동',
      jpPrompt: '氷雪(ひょうせつ)地下回廊で「雪達磨(ゆきだるま)」を3体、追い払ってください！',
      descKo: '빙설 지하 회랑에서 雪達磨(눈사람 요괴) 3마리를 처치해 회랑의 장난을 멈추세요.',
      hintKo: '삿포로 오도리공원 쪽 빙설 지하 회랑 입구로 들어가면 데굴데굴 굴러 덮쳐 와요.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'kill', mobId: 'yuki_daruma', count: 3 }],
      rewards: { xp: 80, yen: 2000, stamps: 3, items: { kaifuku_yaku: 2 } }
    },

    // --- VILLAGE SIDE QUESTS 2 (cycle 526) ---
    // Second quest per village, varied types (gather/find/deliver/
    // decode) so towns are not hunt-only. Same visited gate.
    {
      id: 'v_harajuku_ichigo', chain: 'side', repeatable: true, type: 'gather', town: 'harajuku',
      giverName: '하라주쿠 크레페 가게', giverShopId: 'hj_crepe',
      title: '[하라주쿠] 크레페 딸기와 꿀 모으기',
      jpPrompt: 'クレープ用に「いちご」3個と「蜂蜜(はちみつ)」1個をお願いできますか？',
      descKo: '크레페 재료로 いちご(딸기) 3개와 蜂蜜(꿀) 1개를 모아오세요.',
      hintKo: '요요기 숲길 채집 포인트에서 딸기와 꿀을 얻을 수 있어요.',
      targetZone: 'outskirts',
      objectives: [{ kind: 'item', itemId: 'ichigo', count: 3 }, { kind: 'item', itemId: 'hachimitsu', count: 1 }],
      consumeItems: true,
      rewards: { xp: 65, yen: 1700, stamps: 3, items: { taiyaki: 1 } }
    },
    {
      id: 'v_asakusa_souvenir', chain: 'side', repeatable: true, type: 'find_npc', town: 'asakusa',
      giverName: '아사쿠사 인형야키 가게', giverShopId: 'as_ningyoyaki',
      title: '[아사쿠사] 에도 기념품 가게 찾아가기',
      jpPrompt: '「浅草(あさくさ)の江戸(えど)みやげ屋(や)」にいる店員さんに会ってきて！',
      descKo: '일본어 단서가 가리키는 아사쿠사 기념품 가게를 찾아 입장하세요.',
      hintKo: '江戸(에도) + みやげ(기념품) = 아사쿠사 에도 기념품 상점!',
      targetShopId: 'as_souvenir',
      objectives: [{ kind: 'visit_shop', targetShopId: 'as_souvenir', count: 1 }],
      rewards: { xp: 55, yen: 1500, stamps: 2, items: { omamori: 1 } }
    },
    {
      id: 'v_kyoto_latte', chain: 'side', repeatable: true, type: 'deliver', town: 'kyoto',
      giverName: '가모가와 화과자점', giverShopId: 'ky_wagashi',
      title: '[교토] 기온 공예 상점에 말차 라떼 배달',
      jpPrompt: '「温かい抹茶(あたたかいまっちゃ)ラテ」を祇園(ぎおん)の工芸(こうげい)店に届けてください。',
      descKo: '따뜻한 말차 라떼를 받아 [교토 기온 공예 상점]에 전달하세요.',
      hintKo: '교토 기온 공예 상점에 입장하면 배달 퀴즈가 나와요.',
      grantOnAccept: { delivery_latte: 1 },
      targetShopId: 'ky_craft',
      deliveryQuiz: {
        prompt: '공예 상점 직원께 음료를 정중하게 건넬 때 알맞은 표현은?',
        options: ['こちら、和菓子屋からの抹茶ラテでございます。', 'これ、飲む？', 'じゃあね、また明日！'],
        answerIndex: 0
      },
      objectives: [{ kind: 'deliver', targetShopId: 'ky_craft', itemId: 'delivery_latte', count: 1 }],
      rewards: { xp: 65, yen: 1750, stamps: 3, items: { ocha: 2 } }
    },
    {
      id: 'v_osaka_ginsuna', chain: 'side', repeatable: true, type: 'gather', town: 'osaka',
      giverName: '도톤보리 타코야키 가게', giverShopId: 'os_takoyaki_shop',
      title: '[오사카] 간판 장식용 은모래 모으기',
      jpPrompt: '看板(かんばん)の飾(かざ)りに「銀の砂(ぎんのすな)」を2個集めてください！',
      descKo: '도톤보리 간판 장식용 銀の砂(은모래) 2개를 모아오세요.',
      hintKo: '던전 광석과 항아리를 부수면 은모래가 가끔 나와요.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'item', itemId: 'gin_no_suna', count: 2 }],
      consumeItems: true,
      rewards: { xp: 75, yen: 1950, stamps: 3, items: { ramune: 2 } }
    },
    {
      id: 'v_okinawa_kaiwa', chain: 'side', repeatable: true, type: 'decode', town: 'okinawa',
      giverName: '오키나와 소바 가게', giverShopId: 'ok_soba_shop',
      title: '[오키나와] 섬 마을 실전 회화 2회 완수',
      jpPrompt: '沖縄(おきなわ)の街で2人のNPCと実戦会話(じっせんかいわ)を完了してください！',
      descKo: '오키나와 마을의 아무 NPC와 회화 퀴즈를 2회 완료하세요.',
      hintKo: '오키나와 거리 NPC들에게 말을 걸고 퀴즈를 맞히면 자동 카운트돼요!',
      objectives: [{ kind: 'lesson', count: 2, town: 'okinawa' }],
      rewards: { xp: 70, yen: 1850, stamps: 3, items: { genki_drink: 1 } }
    },
    {
      id: 'v_sapporo_koori', chain: 'side', repeatable: true, type: 'gather', town: 'sapporo',
      giverName: '삿포로 미소 라멘 가게', giverShopId: 'sp_miso_ramen_shop',
      title: '[삿포로] 얼음 조각으로 가게 장식하기',
      jpPrompt: '店の飾(かざ)りに「氷の欠片(こおりのかけら)」を2個集めてください！',
      descKo: '라멘 가게 장식용 氷の欠片(얼음 조각) 2개를 모아오세요.',
      hintKo: '빙설 지하 회랑의 얼음 요괴를 처치하면 얼음 조각을 떨어뜨려요.',
      targetZone: 'dungeon',
      objectives: [{ kind: 'item', itemId: 'koori_kakera', count: 2 }],
      consumeItems: true,
      rewards: { xp: 80, yen: 2050, stamps: 3, items: { kaifuku_yaku: 2 } }
    }
  ];

  // Cycle 16 main-quest story scenes: intro lines, one expression
  // choice (best/rude tone), and outro reactions per tone. The chosen
  // expression's key word registers into the FSRS deck; 'best' pays a
  // +10% yen bonus at completion. Side quests have no story and keep
  // the existing flow. m8 carries ending lines instead of an outro.
  const QUEST_STORY = {
    m1_yoyogi_herbs: {
      intro: [
        { speaker: '라멘집 대장', jp: 'おう、来たか！渋谷の言葉が乱れて、うちの出汁まで味がぼやけちまった。', reading: 'おう、きたか！しぶやのことばがみだれて、うちのだしまであじがぼやけちまった。', ko: '오, 왔냐! 시부야의 말이 흐트러져서 우리 육수 맛까지 흐려졌어.' },
        { speaker: '라멘집 대장', jp: '代々木の森できのこ2個と薬草2個、集めてきてくれ。それが本当の味を取り戻す鍵だ。', reading: 'よよぎのもりできのこ2ことやくそう2こ、あつめてきてくれ。それがほんとうのあじをとりもどすかぎだ。', ko: '요요기 숲에서 버섯 2개와 약초 2개를 모아 와 줘. 그게 진짜 맛을 되찾는 열쇠야.' }
      ],
      choice: {
        promptKo: '대장에게 어떻게 답할까?',
        options: [
          { jp: '任せてください！必ず集めてきます。', reading: 'まかせてください！かならずあつめてきます。', ko: '맡겨 주세요! 꼭 모아올게요.', tone: 'best', word: { word: '任せる', reading: 'まかせる', meaning: '맡기다', exampleJa: '任せてください。', exampleKo: '맡겨 주세요.' } },
          { jp: 'えー、めんどくさい…', reading: 'えー、めんどくさい…', ko: '에ー, 귀찮은데…', tone: 'rude', word: { word: '面倒くさい', reading: 'めんどくさい', meaning: '귀찮다', exampleJa: '宿題が面倒くさい。', exampleKo: '숙제가 귀찮다.' } }
        ]
      },
      outro: {
        best: [{ speaker: '라멘집 대장', jp: 'おお、この香りだ！やっぱりお前は頼りになるな。特製おにぎり、持っていけ！', reading: 'おお、このかおりだ！やっぱりおまえはたよりになるな。とくせいおにぎり、もっていけ！', ko: '오오, 이 향기야! 역시 넌 믿음직하구나. 특제 주먹밥, 가져가!' }],
        rude: [{ speaker: '라멘집 대장', jp: '…文句言いながら、ちゃんと集めてきたじゃねえか。ほら、おにぎりだ。', reading: '…もんくをいいながら、ちゃんとあつめてきたじゃねえか。ほら、おにぎりだ。', ko: '…투덜대면서 제대로 모아왔잖아. 자, 주먹밥이다.' }],
        plain: [{ speaker: '라멘집 대장', jp: '助かったぜ。これで今夜のスープは完璧だ。', reading: 'たすかったぜ。これでこんやのスープはかんぺきだ。', ko: '살았다. 이걸로 오늘 밤 수프는 완벽해.' }]
      }
    },
    m2_slime_hunt: {
      intro: [
        { speaker: '코토바 도장 사범', jp: '言葉を守るには、まず剣を振れる体がいる。', reading: 'ことばをまもるには、まずけんをふれるからだがいる。', ko: '말을 지키려면 먼저 검을 휘두를 수 있는 몸이 필요하다.' },
        { speaker: '코토바 도장 사범', jp: '墨スライムを3体倒してこい。弱点は火だ、自動で選ばれるから安心しろ。', reading: 'すみスライムを3たいたおしてこい。じゃくてんはひだ、じどうでえらばれるからあんしんしろ。', ko: '먹물 슬라임 3마리를 쓰러뜨리고 와라. 약점은 불, 자동으로 선택되니 안심해라.' }
      ],
      choice: {
        promptKo: '사범에게 어떻게 답할까?',
        options: [
          { jp: '押忍！やってみせます！', reading: 'おす！やってみせます！', ko: '오스! 해 보이겠습니다!', tone: 'best', word: { word: '押忍', reading: 'おす', meaning: '오스 (무도 인사)', exampleJa: '押忍！よろしくお願いします。', exampleKo: '오스! 잘 부탁드립니다.' } },
          { jp: 'え、スライムって弱くない？', reading: 'え、スライムってよわくない？', ko: '에, 슬라임 약하지 않아?', tone: 'rude', word: { word: '弱い', reading: 'よわい', meaning: '약하다', exampleJa: 'この敵は弱い。', exampleKo: '이 적은 약하다.' } }
        ]
      },
      outro: {
        best: [{ speaker: '코토바 도장 사범', jp: '見事だ。その一振り、言葉にも芯が通っておる。', reading: 'みごとだ。そのひとふり、ことばにもしんがとおっておる。', ko: '훌륭하다. 그 한 번의 휘두름, 말에도 심지가 통해 있구나.' }],
        rude: [{ speaker: '코토바 도장 사범', jp: '弱いと言った割には、いい汗かいてるじゃないか。', reading: 'よわいといったわりには、いいあせかいてるじゃないか。', ko: '약하다고 한 것치고는 좋은 땀을 흘리고 있지 않느냐.' }],
        plain: [{ speaker: '코토바 도장 사범', jp: 'よし、基礎はできた。次へ進め。', reading: 'よし、きそはできた。つぎへすすめ。', ko: '좋아, 기초는 됐다. 다음으로 나아가라.' }]
      }
    },
    m3_cafe_delivery: {
      intro: [
        { speaker: '마크시티 바리스타', jp: '温かい抹茶ラテ、駅員さんに届けてほしいんです。冷める前に！', reading: 'あたたかいまっちゃラテ、えきいんさんにとどけてほしいんです。さめるまえに！', ko: '따뜻한 말차 라떼를 역무원님께 전해 주셨으면 해요. 식기 전에요!' },
        { speaker: '마크시티 바리스타', jp: '渋谷駅の駅員室です。よろしくお願いしますね。', reading: 'しぶやえきのえきいんしつです。よろしくおねがいしますね。', ko: '시부야역 역무실이에요. 잘 부탁드려요.' }
      ],
      choice: {
        promptKo: '바리스타에게 어떻게 답할까?',
        options: [
          { jp: 'かしこまりました。すぐお届けします。', reading: 'かしこまりました。すぐおとどけします。', ko: '알겠습니다. 바로 배달하겠습니다.', tone: 'best', word: { word: '届ける', reading: 'とどける', meaning: '전하다, 배달하다', exampleJa: '荷物を届けます。', exampleKo: '짐을 배달합니다.' } },
          { jp: 'はーい、ついでに飲んじゃおうかな。', reading: 'はーい、ついでにのんじゃおうかな。', ko: '네ー, 가는 길에 마셔버릴까나.', tone: 'rude', word: { word: 'ついでに', reading: 'ついでに', meaning: '겸사겸사, ~하는 김에', exampleJa: 'ついでに買ってきて。', exampleKo: '겸사겸사 사 와 줘.' } }
        ]
      },
      outro: {
        best: [{ speaker: '마크시티 바리스타', jp: '駅員さん、すごく喜んでましたよ！ありがとうございました。', reading: 'えきいんさん、すごくよろこんでましたよ！ありがとうございました。', ko: '역무원님이 무척 기뻐하셨어요! 감사했습니다.' }],
        rude: [{ speaker: '마크시티 바리스타', jp: '…ラテ、減ってませんよね？まあ、届いたからいいですけど。', reading: '…ラテ、へってませんよね？まあ、とどいたからいいですけど。', ko: '…라떼, 줄어 있지 않죠? 뭐, 도착했으니 됐지만요.' }],
        plain: [{ speaker: '마크시티 바리스타', jp: '無事に届いてよかったです。お疲れさまでした。', reading: 'ぶじにとどいてよかったです。おつかれさまでした。', ko: '무사히 도착해서 다행이에요. 수고하셨습니다.' }]
      }
    },
    m4_dungeon_elevator5: {
      intro: [
        { speaker: '시부야역 역무원', jp: '地下の言霊ダンジョン、5階のエレベーターが封印されたままなんです。', reading: 'ちかのことだまダンジョン、5かいエレベーターがふういんされたままなんです。', ko: '지하 언령 던전, 5층 엘리베이터가 봉인된 채로예요.' },
        { speaker: '시부야역 역무원', jp: '5階まで到達して封印を解いてください。無理はしないでくださいね。', reading: '5かいまでとうたつしてふういんをといてください。むりはしないでくださいね。', ko: '5층까지 도달해서 봉인을 풀어 주세요. 무리는 하지 마세요.' }
      ],
      choice: {
        promptKo: '역무원에게 어떻게 답할까?',
        options: [
          { jp: '分かりました。必ず5階まで行きます。', reading: 'わかりました。かならず5かいまでいきます。', ko: '알겠습니다. 꼭 5층까지 가겠습니다.', tone: 'best', word: { word: '到達', reading: 'とうたつ', meaning: '도달', exampleJa: '頂上に到達しました。', exampleKo: '정상까지 도달했습니다.' } },
          { jp: 'えー、階段しんどいんだけど。', reading: 'えー、かいだんしんどいんだけど。', ko: '에ー, 계단 힘든데.', tone: 'rude', word: { word: 'しんどい', reading: 'しんどい', meaning: '힘들다, 고되다', exampleJa: '今日はしんどい。', exampleKo: '오늘은 힘들다.' } }
        ]
      },
      outro: {
        best: [{ speaker: '시부야역 역무원', jp: 'エレベーターが動きました！これでみんな助かります。本当にありがとうございます！', reading: 'エレベーターがうごきました！これでみんなたすかります。ほんとうにありがとうございます！', ko: '엘리베이터가 움직였어요! 이걸로 모두 살았어요. 정말 감사합니다!' }],
        rude: [{ speaker: '시부야역 역무원', jp: '文句を言いながら5階まで…。その根性、嫌いじゃありません。', reading: 'もんくをいいながら5かいまで…。そのこんじょう、きらいじゃありません。', ko: '투덜대면서 5층까지… 그 근성, 싫지 않아요.' }],
        plain: [{ speaker: '시부야역 역무원', jp: '封印解除、確認しました。お疲れさまでした。', reading: 'ふういんかいじょ、かくにんしました。おつかれさまでした。', ko: '봉인 해제, 확인했습니다. 수고하셨습니다.' }]
      }
    },
    m5_find_movie_guest: {
      intro: [
        { speaker: '호텔 프런트', jp: 'お客様が一人、戻ってこないんです。映画が大好きで、ポップコーンの香りがする場所にいるはずで…', reading: 'おきゃくさまがひとり、もどってこないんです。えいががだいすきで、ポップコーンのかおりがするばしょにいるはずで…', ko: '손님 한 분이 돌아오지 않으세요. 영화를 좋아하시고, 팝콘 냄새가 나는 장소에 계실 텐데…' },
        { speaker: '호텔 프런트', jp: '手がかりはそれだけです。探していただけますか？', reading: 'てがかりはそれだけです。さがしていただけますか？', ko: '단서는 그것뿐이에요. 찾아 주시겠어요?' }
      ],
      choice: {
        promptKo: '프런트 직원에게 어떻게 답할까?',
        options: [
          { jp: '手がかりをありがとうございます。探してきます。', reading: 'てがかりをありがとうございます。さがしてきます。', ko: '단서 감사합니다. 찾아오겠습니다.', tone: 'best', word: { word: '手がかり', reading: 'てがかり', meaning: '단서', exampleJa: '手がかりが見つかりました。', exampleKo: '단서를 찾았습니다.' } },
          { jp: 'かくれんぼ？子供かよ。', reading: 'かくれんぼ？こどもかよ。', ko: '숨바꼭질? 애냐고.', tone: 'rude', word: { word: 'かくれんぼ', reading: 'かくれんぼ', meaning: '숨바꼭질', exampleJa: 'かくれんぼをしましょう。', exampleKo: '숨바꼭질을 합시다.' } }
        ]
      },
      outro: {
        best: [{ speaker: '호텔 프런트', jp: '見つけてくださってありがとうございます！お客様も大喜びでした。', reading: 'みつけてくださってありがとうございます！おきゃくさまもおおよろこびでした。', ko: '찾아 주셔서 감사합니다! 손님도 무척 기뻐하셨어요.' }],
        rude: [{ speaker: '호텔 프런트', jp: '…お客様に「子供かよ」って言ってませんよね？', reading: '…おきゃくさまに「こどもかよ」っていってませんよね？', ko: '…손님께 "애냐고"라고 하진 않으셨죠?' }],
        plain: [{ speaker: '호텔 프런트', jp: '無事でよかったです。ありがとうございました。', reading: 'ぶじでよかったです。ありがとうございました。', ko: '무사해서 다행이에요. 감사했습니다.' }]
      }
    },
    m6_moss_cavern_hunt: {
      intro: [
        { speaker: '약국 약사', jp: '6階から10階の苔洞窟に、光るきのこが生えているんです。', reading: '6かいから10かいのこけどうくつに、ひかるきのこがはえているんです。', ko: '6층부터 10층 이끼 동굴에 빛나는 버섯이 자라고 있어요.' },
        { speaker: '약국 약사', jp: '3個集めてください。新しい薬の材料になります。', reading: '3こあつめてください。あたらしいくすりのざいりょうになります。', ko: '3개를 모아 주세요. 새 약의 재료가 됩니다.' }
      ],
      choice: {
        promptKo: '약사에게 어떻게 답할까?',
        options: [
          { jp: 'はい、3個ですね。行ってきます。', reading: 'はい、3こですね。いってきます。', ko: '네, 3개죠. 다녀오겠습니다.', tone: 'best', word: { word: '材料', reading: 'ざいりょう', meaning: '재료', exampleJa: '薬の材料を集めます。', exampleKo: '약의 재료를 모읍니다.' } },
          { jp: 'きのこ狩り？趣味じゃないんだけど。', reading: 'きのこがり？しゅみじゃないんだけど。', ko: '버섯 사냥? 취미 아닌데.', tone: 'rude', word: { word: '狩り', reading: 'かり', meaning: '사냥', exampleJa: 'きのこ狩りに行きます。', exampleKo: '버섯 사냥을 갑니다.' } }
        ]
      },
      outro: {
        best: [{ speaker: '약국 약사', jp: 'きれいな光…！これで効く薬が作れます。ありがとうございます。', reading: 'きれいなひかり…！これできくくすりがつくれます。ありがとうございます。', ko: '예쁜 빛…! 이걸로 잘 듣는 약을 만들 수 있어요. 감사합니다.' }],
        rude: [{ speaker: '약국 약사', jp: '趣味じゃないと言いつつ、立派なきのこですね。助かりました。', reading: 'しゅみじゃないといいつつ、りっぱなきのこですね。たすかりました。', ko: '취미 아니라고 하면서도 훌륭한 버섯이네요. 살았어요.' }],
        plain: [{ speaker: '약국 약사', jp: 'ありがとうございます。薬ができたらお分けしますね。', reading: 'ありがとうございます。くすりができたらおわけしますね。', ko: '감사합니다. 약이 완성되면 나눠 드릴게요.' }]
      }
    },
    m7_defeat_tengu: {
      intro: [
        { speaker: '코토바 도장 사범', jp: '10階の守護者、大天狗。あれは言葉の試練そのものだ。', reading: '10かいのしゅごしゃ、だいてんぐ。あれはことばのしれんそのものだ。', ko: '10층의 수호자, 다이텐구. 그것은 말의 시련 그 자체다.' },
        { speaker: '코토바 도장 사범', jp: '倒せば銀の刀への道が開く。覚悟はいいか？', reading: 'たおせばぎんのかたなへのみちがひらく。かくごはいいか？', ko: '쓰러뜨리면 은빛 카타나로 가는 길이 열린다. 각오는 됐느냐?' }
      ],
      choice: {
        promptKo: '사범에게 어떻게 답할까?',
        options: [
          { jp: '覚悟はできています。行ってきます！', reading: 'かくごはできています。いってきます！', ko: '각오는 됐습니다. 다녀오겠습니다!', tone: 'best', word: { word: '覚悟', reading: 'かくご', meaning: '각오', exampleJa: '覚悟はできています。', exampleKo: '각오는 됐습니다.' } },
          { jp: '天狗って、鼻が長いだけじゃん。', reading: 'てんぐって、はながながいだけじゃん。', ko: '텐구는 코만 길잖아.', tone: 'rude', word: { word: '鼻', reading: 'はな', meaning: '코', exampleJa: '天狗の鼻は長い。', exampleKo: '텐구의 코는 길다.' } }
        ]
      },
      outro: {
        best: [{ speaker: '코토바 도장 사범', jp: '大天狗を倒すとは…。お前の言葉は、もう剣そのものだ。', reading: 'だいてんぐをたおすとは…。おまえのことばは、もうけんそのものだ。', ko: '다이텐구를 쓰러뜨리다니… 네 말은 이미 검 그 자체다.' }],
        rude: [{ speaker: '코토바 도장 사범', jp: '鼻が長いだけ、か。…その余裕が勝因かもしれんな。', reading: 'はながながいだけ、か。…そのよゆうがしょういんかもしれんな。', ko: '코만 길 뿐, 인가. …그 여유가 승인이었을지도 모르겠군.' }],
        plain: [{ speaker: '코토바 도장 사범', jp: 'よくやった。10階の封印は解けた。', reading: 'よくやった。10かいのふういんはとけた。', ko: '잘했다. 10층의 봉인은 풀렸다.' }]
      }
    },
    m8_final_overlord: {
      intro: [
        { speaker: '하치코 수호단장', jp: '最深部20階、言霊大魔王。渋谷の言葉を乱す元凶だ。', reading: 'さいしんぶ20かい、ことだまだいまおう。しぶやのことばをみだすげんきょうだ。', ko: '최심부 20층, 언령대마왕. 시부야의 말을 어지럽히는 원흉이다.' },
        { speaker: '하치코 수호단장', jp: 'ここまで来たお前なら、きっと勝てる。渋谷の平和を取り戻してくれ。', reading: 'ここまできたおまえなら、きっとかてる。しぶやのへいわをとりもどしてくれ。', ko: '여기까지 온 너라면 분명 이길 수 있다. 시부야의 평화를 되찾아 줘.' }
      ],
      choice: {
        promptKo: '수호단장에게 어떻게 답할까?',
        options: [
          { jp: '渋谷のために、必ず勝ってきます。', reading: 'しぶやのために、かならずかってきます。', ko: '시부야를 위해 꼭 이기고 오겠습니다.', tone: 'best', word: { word: '平和', reading: 'へいわ', meaning: '평화', exampleJa: '平和を取り戻します。', exampleKo: '평화를 되찾습니다.' } },
          { jp: '大魔王？ラスボスってやつ？', reading: 'だいまおう？ラスボスってやつ？', ko: '대마왕? 라스트 보스라는 거?', tone: 'rude', word: { word: '魔王', reading: 'まおう', meaning: '마왕', exampleJa: '魔王を倒しました。', exampleKo: '마왕을 쓰러뜨렸습니다.' } }
        ]
      },
      ending: {
        best: [
          { speaker: '하치코 수호단장', jp: 'やった…！言霊大魔王は消えた。渋谷に言葉が戻ってきた！', reading: 'やった…！ことだまだいまおうはきえた。しぶやにことばがもどってきた！', ko: '해냈다…! 언령대마왕은 사라졌다. 시부야에 말이 돌아왔다!' },
          { speaker: '하치코 수호단장', jp: 'お前の日本語が、この街を救ったんだ。ありがとう、言霊の勇者よ。', reading: 'おまえのにほんごが、このまちをすくったんだ。ありがとう、ことだまのゆうしゃよ。', ko: '네 일본어가 이 거리를 구한 거다. 고맙다, 언령의 용사여.' }
        ],
        rude: [
          { speaker: '하치코 수호단장', jp: 'ラスボス、倒しちまったな…。その軽口も、今は頼もしく聞こえるよ。', reading: 'ラスボス、たおしちまったな…。そのかるぐちも、いまはたのもしくきこえるよ。', ko: '라스트 보스, 쓰러뜨려 버렸구나… 그 가벼운 말투도 지금은 든든하게 들린다.' },
          { speaker: '하치코 수호단장', jp: '渋谷の言葉は戻った。ありがとうな、勇者。', reading: 'しぶやのことばはもどった。ありがとうな、ゆうしゃ。', ko: '시부야의 말은 돌아왔다. 고맙다, 용사.' }
        ],
        plain: [
          { speaker: '하치코 수호단장', jp: '言霊大魔王は倒れた。渋谷に平和が戻った。', reading: 'ことだまだいまおうはたおれた。しぶやにへいわがもどった。', ko: '언령대마왕은 쓰러졌다. 시부야에 평화가 돌아왔다.' },
          { speaker: '하치코 수호단장', jp: 'これからも、この街で言葉を集めていこう。', reading: 'これからも、このまちでことばをあつめていこう。', ko: '앞으로도 이 거리에서 말을 모아 가자.' }
        ]
      }
    }
  };
  for (const q of QUESTS) {
    if (QUEST_STORY[q.id]) q.story = QUEST_STORY[q.id];
  }

  // Shop RPG Menu definitions (Ramen Buff, Pharmacy Potions, Dojo Forge)
  const SHOP_SERVICES = {
    shop_ramen: {
      title: '一蘭 라멘 버프 식사',
      sub: '먹으면 HP 100% 회복 + 5분간 던전 공격력 +20% & 드롭률 +15%!',
      price: 2500,
      buffName: '一蘭 라멘 파워',
      atkPct: 20,
      dropPct: 15,
      durationSec: 300
    },
    hj_crepe: {
      title: '하라주쿠 딸기 밀키 크레페',
      sub: 'HP 100% 회복 + 5분간 공격력 +15% · 드롭률 +18% (크레페 버프)',
      price: 1050,
      buffName: '밀키 크레페 버프',
      atkPct: 15,
      dropPct: 18,
      durationSec: 300,
      btnLabel: '크레페 먹고 버프 받기',
      msgPrefix: '달콤한 밀키 크레페 완식!'
    },
    as_ningyoyaki: {
      title: '아사쿠사 갓 구운 인형야키 세트',
      sub: 'HP 100% 회복 + 5분간 공격력 +16% · 드롭률 +18% (인형야키 버프)',
      price: 1000,
      buffName: '아사쿠사 인형야키 버프',
      atkPct: 16,
      dropPct: 18,
      durationSec: 300,
      btnLabel: '인형야키 먹고 버프 받기',
      msgPrefix: '따끈한 인형야키 완식!'
    },
    ky_wagashi: {
      title: '교토 말차 화과자 세트',
      sub: 'HP 100% 회복 + 5분간 공격력 +16% · 드롭률 +20% (화과자 버프)',
      price: 1100,
      buffName: '가모가와 화과자 버프',
      atkPct: 16,
      dropPct: 20,
      durationSec: 300,
      btnLabel: '화과자 먹고 버프 받기',
      msgPrefix: '말차와 화과자 완식!'
    },
    os_takoyaki_shop: {
      title: '도톤보리 겉바속촉 타코야키 (8알)',
      sub: 'HP 100% 회복 + 5분간 공격력 +15% · 드롭률 +20% (타코야키 버프)',
      price: 1100,
      buffName: '도톤보리 타코야키 버프',
      atkPct: 15,
      dropPct: 20,
      durationSec: 300,
      btnLabel: '타코야키 먹고 버프 받기',
      msgPrefix: '갓 구운 도톤보리 타코야키 완식!'
    },
    os_okonomiyaki_shop: {
      title: '오사카 철판 오코노미야키 정식',
      sub: 'HP 100% 회복 + 5분간 공격력 +20% · 드롭률 +15% (오코노미야키 버프)',
      price: 1200,
      buffName: '철판 오코노미야키 버프',
      atkPct: 20,
      dropPct: 15,
      durationSec: 300,
      btnLabel: '오코노미야키 먹고 버프 받기',
      msgPrefix: '철판 오코노미야키 완식!'
    },
    os_kushikatsu_shop: {
      title: '오사카 바삭 쿠시카츠 모둠',
      sub: 'HP 100% 회복 + 5분간 공격력 +18% · 드롭률 +18% (쿠시카츠 버프)',
      price: 1150,
      buffName: '바삭 쿠시카츠 버프',
      atkPct: 18,
      dropPct: 18,
      durationSec: 300,
      btnLabel: '쿠시카츠 먹고 버프 받기',
      msgPrefix: '바삭한 쿠시카츠 완식!'
    },
    ok_soba_shop: {
      title: '오키나와 소바 특선 (삼겹살·가쓰오 육수)',
      sub: 'HP 100% 회복 + 5분간 공격력 +18% · 드롭률 +20% (오키나와 소바 버프)',
      price: 1150,
      buffName: '오키나와 소바 버프',
      atkPct: 18,
      dropPct: 20,
      durationSec: 300,
      btnLabel: '오키나와 소바 먹고 버프 받기',
      msgPrefix: '따끈한 오키나와 소바 완식!'
    },
    ok_taco_rice_shop: {
      title: '산호 식당 타코라이스·고야찬푸루 정식',
      sub: 'HP 100% 회복 + 5분간 공격력 +20% · 드롭률 +18% (섬 식당 버프)',
      price: 1200,
      buffName: '오키나와 섬 식당 버프',
      atkPct: 20,
      dropPct: 18,
      durationSec: 300,
      btnLabel: '섬 정식 먹고 버프 받기',
      msgPrefix: '오키나와 섬 정식 완식!'
    },
    sp_miso_ramen_shop: {
      title: '삿포로 버터콘 미소라멘 특선',
      sub: 'HP 100% 회복 + 5분간 공격력 +20% · 드롭률 +20% (미소라멘 버프)',
      price: 1200,
      buffName: '삿포로 미소라멘 버프',
      atkPct: 20,
      dropPct: 20,
      durationSec: 300,
      btnLabel: '미소라멘 먹고 버프 받기',
      msgPrefix: '뜨끈한 버터콘 미소라멘 완식!'
    },
    sp_jingisukan_shop: {
      title: '홋카이도 생 양고기 징기스칸 정식',
      sub: 'HP 100% 회복 + 5분간 공격력 +22% · 드롭률 +18% (징기스칸 버프)',
      price: 1250,
      buffName: '홋카이도 징기스칸 버프',
      atkPct: 22,
      dropPct: 18,
      durationSec: 300,
      btnLabel: '징기스칸 먹고 버프 받기',
      msgPrefix: '고소한 징기스칸 완식!'
    },
    shop_pharmacy: {
      title: '시부야 약국 포션 상점',
      items: ['onigiri', 'kaifuku_yaku', 'matcha_elixir', 'taiyaki', 'dango', 'ramune', 'ocha', 'genki_drink', 'omamori', 'kikan_fuda']
    },
    hj_photo: {
      title: '하라주쿠 캔디 포토 상점',
      items: ['onigiri', 'kaifuku_yaku', 'matcha_elixir', 'taiyaki', 'dango', 'ramune', 'ocha', 'genki_drink', 'omamori', 'kikan_fuda']
    },
    as_souvenir: {
      title: '아사쿠사 에도 기념품 상점',
      items: ['onigiri', 'kaifuku_yaku', 'matcha_elixir', 'taiyaki', 'dango', 'ramune', 'ocha', 'genki_drink', 'omamori', 'kikan_fuda']
    },
    ky_craft: {
      title: '교토 기온 공예 상점',
      items: ['onigiri', 'kaifuku_yaku', 'matcha_elixir', 'taiyaki', 'dango', 'ramune', 'ocha', 'genki_drink', 'omamori', 'kikan_fuda']
    },
    os_market_shop: {
      title: '오사카 난바 시장 상점',
      items: ['onigiri', 'kaifuku_yaku', 'matcha_elixir', 'taiyaki', 'dango', 'ramune', 'ocha', 'genki_drink', 'omamori', 'kikan_fuda']
    },
    ok_market_shop: {
      title: '오키나와 마키시풍 시장 상점',
      items: ['onigiri', 'kaifuku_yaku', 'matcha_elixir', 'taiyaki', 'dango', 'ramune', 'ocha', 'genki_drink', 'omamori', 'kikan_fuda']
    },
    sp_snow_market_shop: {
      title: '삿포로 니조풍 시장 상점',
      items: ['onigiri', 'kaifuku_yaku', 'matcha_elixir', 'taiyaki', 'dango', 'ramune', 'ocha', 'genki_drink', 'omamori', 'kikan_fuda']
    }
  };

  // Cycle 12 balance constants (simulation-backed; see diagnosis-cycle12.md).
  // Mob/breakable/chest yen and quest/study rewards were scaled x0.4 and
  // material sell price to 35% of list so 1-20F income (~¥241k) no longer
  // dwarfs the sinks. Normal-mob HP x1.9 restores ~3-hit TTK; enemy ATK
  // scales per floor so late floors actually threaten the player.
  const BALANCE = {
    MOB_YEN_MULT: 0.4,
    BREAK_YEN_MULT: 0.4,
    CHEST_YEN_MULT: 0.4,
    SELL_RATIO: 0.35,
    NORMAL_HP_MULT: 1.9,
    ATK_SCALE_PER_FLOOR: 0.03,
    BOSS_ATK_SCALE_PER_FLOOR: 0.02,
    REPEAT_FARM_MULT: 0.4
  };

  // Cycle 13: street vending machines. Drinks are consumed on the spot
  // (never stocked into the bag), so the street price can sit at ~40% of
  // the pharmacy list without breaking the cycle-12 heal economy.
  const VENDING = [
    { itemId: 'ocha', price: 280 },
    { itemId: 'ramune', price: 300 },
    { itemId: 'matcha_elixir', price: 880 },
    { itemId: 'genki_drink', price: 960 }
  ];

  // Cycle 13: landmark stamp rally (photo spots). City spots mirror
  // shibuya_osm.json landmarks; outskirts spots sit on the visual
  // landmarks that already exist in outskirts-system.js. First visit
  // registers the spot word into the FSRS deck; milestones at 5/10/15.
  const STAMP_SPOTS = [
    { id: 'lm_scramble', zone: 'city', x: 0, z: 0, nameJa: '渋谷スクランブル交差点', reading: 'しぶやスクランブルこうさてん', nameKo: '시부야 스크램블 교차로', word: '交差点', wordReading: 'こうさてん', wordMeaning: '교차로, 사거리', exampleJa: 'スクランブル交差点を渡ります。', exampleKo: '스크램블 교차로를 건넙니다.' },
    { id: 'lm_hachiko', zone: 'city', x: 18, z: 46, nameJa: 'ハチ公前広場', reading: 'ハチこうまえひろば', nameKo: '하치코 앞 광장', word: '広場', wordReading: 'ひろば', wordMeaning: '광장', exampleJa: 'ハチ公前広場で待ち合わせをします。', exampleKo: '하치코 앞 광장에서 약속을 잡습니다.' },
    { id: 'lm_109', zone: 'city', x: -78, z: -2, nameJa: 'SHIBUYA 109', reading: 'シブヤいちまるきゅう', nameKo: '시부야 109 패션 타워', word: '買い物', wordReading: 'かいもの', wordMeaning: '쇼핑', exampleJa: '109で買い物をしました。', exampleKo: '109에서 쇼핑을 했습니다.' },
    { id: 'lm_qfront', zone: 'city', x: -12, z: -33, nameJa: 'QFRONT', reading: 'キューフロント', nameKo: 'QFRONT 대형 전광판', word: '画面', wordReading: 'がめん', wordMeaning: '화면', exampleJa: '大きな画面に映像が映っています。', exampleKo: '큰 화면에 영상이 나오고 있습니다.' },
    { id: 'lm_centergai', zone: 'city', x: -46, z: -68, nameJa: '渋谷センター街', reading: 'しぶやセンターがい', nameKo: '시부야 센터가이', word: '商店街', wordReading: 'しょうてんがい', wordMeaning: '상점가', exampleJa: 'センター街はにぎやかな商店街です。', exampleKo: '센터가이는 활기찬 상점가입니다.' },
    { id: 'lm_dogenzaka', zone: 'city', x: -95, z: 48, nameJa: '道玄坂', reading: 'どうげんざか', nameKo: '도겐자카 언덕', word: '坂', wordReading: 'さか', wordMeaning: '언덕, 비탈', exampleJa: '道玄坂を上ります。', exampleKo: '도겐자카 언덕을 오릅니다.' },
    { id: 'lm_station', zone: 'city', x: 54, z: 54, nameJa: '渋谷駅', reading: 'しぶやえき', nameKo: '시부야역', word: '駅', wordReading: 'えき', wordMeaning: '역', exampleJa: '渋谷駅で電車に乗ります。', exampleKo: '시부야역에서 전철을 탑니다.' },
    { id: 'lm_hikarie', zone: 'city', x: 118, z: 18, nameJa: '渋谷ヒカリエ', reading: 'しぶやヒカリエ', nameKo: '시부야 히카리에', word: '展望台', wordReading: 'てんぼうだい', wordMeaning: '전망대', exampleJa: '展望台から渋谷が見えます。', exampleKo: '전망대에서 시부야가 보입니다.' },
    { id: 'lm_edge_nw', zone: 'city', x: -128, z: -128, nameJa: '奥渋谷の路地', reading: 'おくしぶやのろじ', nameKo: '오쿠시부야 골목', word: '路地', wordReading: 'ろじ', wordMeaning: '골목', exampleJa: '静かな路地に小さな店があります。', exampleKo: '조용한 골목에 작은 가게가 있습니다.' },
    { id: 'lm_edge_sw', zone: 'city', x: -128, z: 82, nameJa: '神泉の坂道', reading: 'しんせんのさかみち', nameKo: '신센 언덕길', word: '泉', wordReading: 'いずみ', wordMeaning: '샘', exampleJa: '神泉の坂道を下ります。', exampleKo: '신센 언덕길을 내려갑니다.' },
    { id: 'lm_edge_ne', zone: 'city', x: 138, z: -138, nameJa: '宮益坂の丘', reading: 'みやますざかのおか', nameKo: '미야마스자카 언덕', word: '丘', wordReading: 'おか', wordMeaning: '언덕', exampleJa: '丘の上から街が見えます。', exampleKo: '언덕 위에서 거리가 보입니다.' },
    { id: 'lm_edge_se', zone: 'city', x: 110, z: 120, nameJa: '恵比寿への道', reading: 'えびすへのみち', nameKo: '에비스로 가는 길', word: '橋', wordReading: 'はし', wordMeaning: '다리', exampleJa: '橋を渡って恵比寿へ行きます。', exampleKo: '다리를 건너 에비스로 갑니다.' },
    { id: 'lm_seibu', zone: 'city', x: 32, z: -78, nameJa: '西武渋谷', reading: 'せいぶしぶや', nameKo: '세이부 시부야 백화점', word: '百貨店', wordReading: 'ひゃっかてん', wordMeaning: '백화점', exampleJa: '百貨店でプレゼントを探します。', exampleKo: '백화점에서 선물을 찾습니다.' },
    { id: 'out_sacred_tree', zone: 'outskirts', x: 0, z: 13.5, nameJa: 'ご神木', reading: 'ごしんぼく', nameKo: '신목 광장', word: 'ご神木', wordReading: 'ごしんぼく', wordMeaning: '신성한 나무', exampleJa: 'ご神木の下で休みました。', exampleKo: '신목 아래에서 쉬었습니다.', effect: 'heal' },
    { id: 'out_chozuya', zone: 'outskirts', x: -10.5, z: 14.5, nameJa: '手水舎', reading: 'ちょうずや', nameKo: '테미즈야 (손 씻는 곳)', word: '手水舎', wordReading: 'ちょうずや', wordMeaning: '테미즈야 (참배 전 손과 입을 씻는 곳)', exampleJa: '手水舎で手と口を清めます。', exampleKo: '테미즈야에서 손과 입을 정갈히 씻습니다.', effect: 'sp' },
    { id: 'out_ema', zone: 'outskirts', x: 10.5, z: 14.5, nameJa: '絵馬掛け', reading: 'えまかけ', nameKo: '에마 걸이 (소원 명패)', word: '絵馬', wordReading: 'えま', wordMeaning: '에마 (소원을 적는 나무 명패)', exampleJa: '絵馬に願い事を書きました。', exampleKo: '에마에 소원을 적었습니다.', effect: 'omamori' },
    { id: 'out_pavilion', zone: 'outskirts', x: 35, z: -26.5, nameJa: '東屋', reading: 'あずまや', nameKo: '동쪽 정자 (아즈마야)', word: '東屋', wordReading: 'あずまや', wordMeaning: '정자, 휴게소', exampleJa: '東屋で景色を眺めました。', exampleKo: '정자에서 경치를 바라봤습니다.', effect: 'heal' },
    { id: 'out_ruins', zone: 'outskirts', x: -34, z: -25.5, nameJa: '古代遺跡', reading: 'こだいいせき', nameKo: '고대 유적', word: '遺跡', wordReading: 'いせき', wordMeaning: '유적', exampleJa: '森の奥に遺跡がありました。', exampleKo: '숲 속에 유적이 있었습니다.', effect: 'stone' },
    { id: 'out_pond', zone: 'outskirts', x: 22.5, z: 12, nameJa: '鯉の池', reading: 'こいのいけ', nameKo: '잉어 연못', word: '池', wordReading: 'いけ', wordMeaning: '연못', exampleJa: '池に鯉が泳いでいます。', exampleKo: '연못에 잉어가 헤엄치고 있습니다.', effect: 'sp' }
  ];
  const STAMP_MILESTONES = [
    { count: 5, xp: 40, yen: 800, label: '명소 도장 5곳 달성!' },
    { count: 10, xp: 80, yen: 1600, label: '명소 도장 10곳 달성!' },
    { count: 15, xp: 120, yen: 2400, label: '명소 도장 15곳 수집!' },
    { count: 19, xp: 180, yen: 3600, label: '명소 도장 19곳 전부 수집! 시부야 관광 마스터!' }
  ];

  // Cycle 20: one representative person per shop (15). Quest givers
  // match these names; affinity (study-engine npcAffinity) is keyed by
  // shopId. lines[level] is the greeting shown at affinity Lv.0..4.
  const SHOP_REPS = {
    shop_ramen: { name: '라멘집 대장', titleJa: '大将', reading: 'たいしょう', lines: ['いらっしゃい！何にする？', 'おう、また来たか。', '常連さんだな、味玉サービスだ！', 'お前はもう家族同然だ。', '渋谷の味はお前が守ってくれたな。'] },
    shop_109: { name: '109 스타일리스트', titleJa: '店員', reading: 'てんいん', lines: ['いらっしゃいませ！', 'あ、こんにちは！', 'いつもありがとうございます！', '新作、先に見せますね。', 'あなたは109の顔ですよ！'] },
    shop_seibu: { name: '세이부 백화점 감정사', titleJa: '鑑定士', reading: 'かんていし', lines: ['いらっしゃいませ。', 'またお会いしましたね。', '目利きが良くなりましたね。', '特別な品をお見せしましょう。', 'あなたの審美眼は本物です。'] },
    shop_bic: { name: '빅카메라 점원', titleJa: '店員', reading: 'てんいん', lines: ['いらっしゃいませ！', 'ポイントカードはお持ちですか？', '常連様ですね！', '新製品の情報、教えますよ。', 'いつも本当にありがとうございます！'] },
    shop_pharmacy: { name: '시부야 약국 약사', titleJa: '薬剤師', reading: 'やくざいし', lines: ['いらっしゃいませ。お大事に。', '体調はどうですか？', '無理しないでくださいね。', 'あなた専用の薬、取っておきます。', '健康でいてくれるのが一番です。'] },
    shop_bank: { name: '은행 창구 직원', titleJa: '行員', reading: 'こういん', lines: ['いらっしゃいませ。', '本日はどのようなご用件ですか？', 'いつもご利用ありがとうございます。', '優先窓口へどうぞ。', 'あなたは大切なお客様です。'] },
    shop_cinema: { name: 'TOHO 시네마 스태프', titleJa: 'スタッフ', reading: 'スタッフ', lines: ['いらっしゃいませ！', '今日は何を観ますか？', '映画好きですね！', 'おすすめの席、空けておきます。', 'あなたの映画愛、尊敬します。'] },
    shop_salon: { name: '스페인자카 헤어 디자이너', titleJa: '美容師', reading: 'びようし', lines: ['いらっしゃいませ！', '今日はどうしますか？', '髪、きれいになってきましたね。', '特別なトリートメントをどうぞ。', 'あなたはうちの看板モデルです！'] },
    shop_hotel: { name: '도겐자카 호텔 프런트', titleJa: 'フロント', reading: 'フロント', lines: ['いらっしゃいませ。', 'お帰りなさいませ。', 'いつもありがとうございます。', '良いお部屋をご用意しました。', 'あなたは当ホテルの大切なお客様です。'] },
    shop_ryokan: { name: '사쿠라 전통 료칸 여주인', titleJa: '女将', reading: 'おかみ', lines: ['いらっしゃいませ。', 'また来てくれたんですね。', 'ゆっくりしていってくださいね。', 'あなたのために温泉を沸かしました。', 'ここはあなたの第二の家ですよ。'] },
    shop_clinic: { name: '도겐자카 클리닉 의사', titleJa: '先生', reading: 'せんせい', lines: ['どうしましたか？', '体調はどうですか？', '無理は禁物ですよ。', 'あなたの健康は私が守ります。', '元気な顔が見られて嬉しいです。'] },
    shop_hikarie: { name: '히카리에 오피스 부장님', titleJa: '部長', reading: 'ぶちょう', lines: ['おはようございます。', '今日もよろしく。', '仕事が早くなったね。', '君は頼りになるよ。', '君は我が社の宝だ。'] },
    shop_markcity: { name: '마크시티 바리스타', titleJa: 'バリスタ', reading: 'バリスタ', lines: ['いらっしゃいませ！', 'いつものでいいですか？', '常連さんですね！', '新作ラテ、試してみますか？', 'あなたの笑顔が店の宝物です。'] },
    shop_station: { name: '시부야역 역무원', titleJa: '駅員', reading: 'えきいん', lines: ['お困りですか？', 'また会いましたね。', 'いつもありがとうございます。', '忘れ物、気をつけてくださいね。', '渋谷駅はあなたを応援しています。'] },
    shop_dojo: { name: '코토바 도장 사범', titleJa: '師範', reading: 'しはん', lines: ['来たか。修行を始めるぞ。', '腕が上がってきたな。', '良い目をするようになった。', 'お前は立派な剣士だ。', 'お前こそ言霊の継承者だ。'] }
  };

  window.KotobaRpgData = {
    ITEMS,
    WEAPONS,
    CRAFT_RECIPES,
    MONSTERS,
    BIOMES,
    DOG_PASSIVES,
    COSTUME_BONUSES,
    QUESTS,
    SHOP_SERVICES,
    BALANCE,
    VENDING,
    STAMP_SPOTS,
    STAMP_MILESTONES,
    SHOP_REPS,
    getBiomeForFloor
  };
})();
