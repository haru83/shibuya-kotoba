// Phase 5: Okinawa Kokusai-dori & Emerald Beach Village (오키나와 마을 · city:okinawa)
// Lazy-loaded via KotobaZones + KotobaLazy when unlocking/entering zone 'okinawa'.
// Features:
//   - Landmarks: Kokusai-dori tropical entrance arch, pair of Shisa guardian statues,
//     Shuri Castle red gate motif (守礼門/首里城 motif), Makishi Public Market alley motif,
//     white sand beach & shimmering emerald sea with wooden pier, instanced palm trees &
//     bougainvillea bushes, and Coral Cave 12F dungeon entrance on the east beach cove
//   - 6 fictional virtual shops (zero real store signs): Okinawa Soba shop, Island Taco Rice
//     diner, Kariyushi fashion shop, Makishi-motif market shop, Ryukyu Glass workshop,
//     and Sanshin/Shamisen music shop
//   - Coral pink / sea turquoise / warm sand palette (distinct from all earlier zones)
//   - Shop category compliance (cycle 305): food shops (ok_soba_shop / ok_taco_rice_shop)
//     for food buffs, ok_market_shop for items/craft/sell, ok_kariyushi_shop for clothing
//   - 12 Okinawa NPCs (8 dedicated lessons: travel expressions, food ordering, market
//     bargaining, diving safety, Okinawa dialect greetings taste はいさい/めんそーれ/
//     にふぇーでーびる + standard Japanese contrast quizzes; 4 role-matched keigo lessons)
//   - 18 Okinawa-only pedestrian lines + 4 bump lines (zero overlap with all earlier zones)
//   - Airport Counter Flight Ticket Unlock Quest (搭乗券/保安検査/搭乗口/窓側・通路側/預け荷物)
//   - Dedicated recorded Okinawa voices (18 ped + 4 bump + 8 custom lessons + Airport flight quest = 50 MP3s)
//   - 0 new GLB files, canvas textures <= 512px, instanced repeating props <= 250 draw calls
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const WORLD_HALF_X = 54;
  const WORLD_HALF_Z = 76;
  const PLAY_MIN_X = -26;
  const PLAY_MAX_X = 26;
  const PLAY_MIN_Z = -46;
  const PLAY_MAX_Z = 50;

  const AIRPORT_EXIT_OSAKA = { x: -4.2, z: 46 };
  const AIRPORT_EXIT_SHIBUYA = { x: 4.2, z: 46 };
  const SAPPORO_AIRPORT_POS = { x: 0, z: 45.8 };
  const PIER_BOAT_EXIT = { x: 0, z: -42.5 };
  const PIER_BOAT_RETURN_SPAWN = { x: 0, z: -37.2, yaw: 0 };
  const ENTRY_SPAWN = { x: 0, z: 40, yaw: Math.PI };
  // Coral Cave 12F dungeon entrance on the east beach cove
  const CORAL_DUNGEON_ENTRANCE = { x: 11.2, z: -31.8 };
  const CORAL_DUNGEON_RETURN = { x: 11.2, z: -26.8, yaw: 0 };

  function spawnFor(from) {
    if (from === 'dungeon' || from === 'okinawa' || from === 'coral') {
      return { x: CORAL_DUNGEON_RETURN.x, z: CORAL_DUNGEON_RETURN.z, yaw: CORAL_DUNGEON_RETURN.yaw };
    }
    if (from === 'road_okinawa_port') {
      return { x: PIER_BOAT_RETURN_SPAWN.x, z: PIER_BOAT_RETURN_SPAWN.z, yaw: PIER_BOAT_RETURN_SPAWN.yaw };
    }
    if (from === 'sapporo') {
      return { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: ENTRY_SPAWN.yaw };
    }
    return { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: ENTRY_SPAWN.yaw };
  }

  // Landmark reference coordinates
  const KOKUSAI_ARCH_POS = { x: 0, z: 25 };
  const SHISA_LEFT_POS = { x: -4.8, z: 22.8 };
  const SHISA_RIGHT_POS = { x: 4.8, z: 22.8 };
  const SHURI_GATE_POS = { x: 0, z: -20 };
  const MAKISHI_MARKET_POS = { x: -22.5, z: 2 };
  const BEACH_PIER_POS = { x: 0, z: -40 };
  const GLASS_BOAT_POS = { x: -13.5, z: -44 };

  // Shop counter positions (cycle 305 physical shop commerce)
  const SOBA_COUNTER_POS = { x: -5.8, z: 17.0 };
  const TACORICE_COUNTER_POS = { x: -5.8, z: 5.0 };
  const KARIYUSHI_COUNTER_POS = { x: -5.8, z: -7.0 };
  const MARKET_COUNTER_POS = { x: 5.8, z: 17.0 };

  // 18 Dedicated Okinawa-only pedestrian chat lines (zero overlap with
  // Shibuya, Harajuku, Asakusa, Kyoto, or Osaka pools).
  const OKINAWA_PED_LINES = [
    {
      id: 'ok_ped_01',
      jp: 'はいさい！国際通りの海風、今日も気持ちいいね！',
      pronunciation: 'はいさい！こくさいどおりのうみかぜ、きょうもきもちいいね！',
      ko: '하이사이! 국제거리 바닷바람이 오늘도 기분 좋네!',
      audio: 'assets/audio/okinawa/ok_ped_01.mp3'
    },
    {
      id: 'ok_ped_02',
      jp: 'めんそーれ！沖縄の青い海へようこそ！',
      pronunciation: 'めんそーれ！おきなわのあおいうみへようこそ！',
      ko: '멘소레! 오키나와의 푸른 바다에 오신 걸 환영해요!',
      audio: 'assets/audio/okinawa/ok_ped_02.mp3'
    },
    {
      id: 'ok_ped_03',
      jp: 'にふぇーでーびる！親切に道を教えてくれてありがとう！',
      pronunciation: 'にふぇーでーびる！しんせつにみちをおしえてくれてありがとう！',
      ko: '니훼데비루! 친절하게 길을 알려 줘서 고마워요!',
      audio: 'assets/audio/okinawa/ok_ped_03.mp3'
    },
    {
      id: 'ok_ped_04',
      jp: '首里城モチーフの赤い門、白い空にすごく映えるね！',
      pronunciation: 'しゅりじょうモチーフのあかいもん、しろいそらにすごくはえるね！',
      ko: '슈리성 모티프 붉은 문이 맑은 하늘에 정말 잘 어울리네!',
      audio: 'assets/audio/okinawa/ok_ped_04.mp3'
    },
    {
      id: 'ok_ped_05',
      jp: '入り口のシーサー像、口を開けた方と閉じた方が一対なんだよ！',
      pronunciation: 'いりぐちのシーサーぞう、くちをあけたほうととじたほうがいっついなんだよ！',
      ko: '입구의 시사상은 입을 벌린 쪽과 다문 쪽이 한 쌍이야!',
      audio: 'assets/audio/okinawa/ok_ped_05.mp3'
    },
    {
      id: 'ok_ped_06',
      jp: '牧志風の市場で、南国のマンゴーとパインを買おうかな！',
      pronunciation: 'まきしふうのいちばで、なんごくのマンゴーとパインをかおうかな！',
      ko: '마키시풍 시장에서 남국 망고랑 파인애플을 사 볼까!',
      audio: 'assets/audio/okinawa/ok_ped_06.mp3'
    },
    {
      id: 'ok_ped_07',
      jp: '美らそば屋の沖縄そば、かつお出汁が優しくて最高だよ！',
      pronunciation: 'ちゅらそばやのおきなわそば、かつおだしがやさしくてさいこうだよ！',
      ko: '추라소바 가게의 오키나와 소바, 가쓰오 육수가 부드럽고 최고야!',
      audio: 'assets/audio/okinawa/ok_ped_07.mp3'
    },
    {
      id: 'ok_ped_08',
      jp: '琉球ガラスのコップ、太陽の光に透けてエメラルド色だね！',
      pronunciation: 'りゅうきゅうガラスのコップ、たいようのひかりにすけてエメラルドいろだね！',
      ko: '류큐 유리컵이 햇빛에 비쳐서 에메랄드빛이네!',
      audio: 'assets/audio/okinawa/ok_ped_08.mp3'
    },
    {
      id: 'ok_ped_09',
      jp: '三線の音色が聞こえると、島の時間がゆっくり流れる気がするよ。',
      pronunciation: 'さんしんのねいろがきこえると、しまのじかんがゆっくりながれるきがするよ。',
      ko: '산신 소리가 들리면 섬의 시간이 느긋하게 흐르는 기분이 들어.',
      audio: 'assets/audio/okinawa/ok_ped_09.mp3'
    },
    {
      id: 'ok_ped_10',
      jp: 'かりゆしシャツに着替えたら、気分もすっかり南国旅行だね！',
      pronunciation: 'かりゆしシャツにきがえたら、きぶんもすっかりなんごくりょこうだね！',
      ko: '카리유시 셔츠로 갈아입으니 기분도 완전히 남국 여행이네!',
      audio: 'assets/audio/okinawa/ok_ped_10.mp3'
    },
    {
      id: 'ok_ped_11',
      jp: 'エメラルドの海が透き通っていて、浅瀬の珊瑚まで見えるよ！',
      pronunciation: 'エメラルドのうみがすきとおっていて、あさせのさんごまでみえるよ！',
      ko: '에메랄드 바다가 투명해서 얕은 곳의 산호까지 보여!',
      audio: 'assets/audio/okinawa/ok_ped_11.mp3'
    },
    {
      id: 'ok_ped_12',
      jp: 'ヤシの木とブーゲンビリアの花が鮮やかで、写真映えするね！',
      pronunciation: 'ヤシのきとブーゲンビリアのはながあざやかで、しゃしんばえするね！',
      ko: '야자수랑 부겐빌레아 꽃이 선명해서 사진이 정말 잘 나오네!',
      audio: 'assets/audio/okinawa/ok_ped_12.mp3'
    },
    {
      id: 'ok_ped_13',
      jp: '午後はダイビング体験に参加して、熱帯魚と一緒に泳ぐんだ！',
      pronunciation: 'ごごはダイビングたいけんにさんかして、ねったいぎょといっしょにおよぐんだ！',
      ko: '오후에는 다이빙 체험에 참가해서 열대어와 함께 헤엄칠 거야!',
      audio: 'assets/audio/okinawa/ok_ped_13.mp3'
    },
    {
      id: 'ok_ped_14',
      jp: '砂浜の東側に、青い光が漏れる珊瑚洞窟の入り口があるらしいよ！',
      pronunciation: 'すなはまのひがしがわに、あおいひかりがもれるさんごどうくつのいりぐちがあるらしいよ！',
      ko: '모래사장 동쪽에 푸른 빛이 새어 나오는 산호 동굴 입구가 있대!',
      audio: 'assets/audio/okinawa/ok_ped_14.mp3'
    },
    {
      id: 'ok_ped_15',
      jp: '飛行機の窓側の席から見た沖縄の島々、宝石みたいに綺麗だったよ！',
      pronunciation: 'ひこうきのまどがわのせきからみたおきなわのしまじま、ほうせきみたいにきれいだったよ！',
      ko: '비행기 창가 좌석에서 본 오키나와 섬들이 보석처럼 예뻤어!',
      audio: 'assets/audio/okinawa/ok_ped_15.mp3'
    },
    {
      id: 'ok_ped_16',
      jp: 'ゴーヤーチャンプルーとタコライス、どっちも食べたくて迷うなあ！',
      pronunciation: 'ゴーヤーチャンプルーとタコライス、どっちもたべたくてまようなあ！',
      ko: '고야찬푸루랑 타코라이스, 둘 다 먹고 싶어서 고민되네!',
      audio: 'assets/audio/okinawa/ok_ped_16.mp3'
    },
    {
      id: 'ok_ped_17',
      jp: '沖縄の日差しは強いから、帽子と水分補給を忘れないでね！',
      pronunciation: 'おきなわのひざしはつよいから、ぼうしとすいぶんほきゅうをわすれないでね！',
      ko: '오키나와 햇볕은 강하니까 모자랑 수분 보충을 잊지 마!',
      audio: 'assets/audio/okinawa/ok_ped_17.mp3'
    },
    {
      id: 'ok_ped_18',
      jp: 'なんくるないさ！慌てずに海の景色をのんびり楽しもうよ！',
      pronunciation: 'なんくるないさ！あわてずにうみのけしきをのんびりたのしもうよ！',
      ko: '난쿠루나이사! 서두르지 말고 바다 풍경을 느긋하게 즐기자!',
      audio: 'assets/audio/okinawa/ok_ped_18.mp3'
    }
  ];

  // 4 Okinawa-only pedestrian bump lines (zero overlap with all earlier zones).
  const OKINAWA_BUMP_LINES = [
    {
      id: 'ok_bump_01',
      jp: 'わっ、ごめんね！ヤシの木を見上げて歩いてたよ！',
      pronunciation: 'わっ、ごめんね！ヤシのきをみあげてあるいてたよ！',
      ko: '앗, 미안해! 야자수를 올려다보면서 걷고 있었어!',
      audio: 'assets/audio/okinawa/ok_bump_01.mp3'
    },
    {
      id: 'ok_bump_02',
      jp: 'おっと失礼！琉球ガラスのお土産、割れてないかな？',
      pronunciation: 'おっとしつれい！りゅうきゅうガラスのおみやげ、われてないかな？',
      ko: '어이쿠 실례했어요! 류큐 유리 기념품 안 깨졌을까요?',
      audio: 'assets/audio/okinawa/ok_bump_02.mp3'
    },
    {
      id: 'ok_bump_03',
      jp: 'すみません！海風に気を取られてぶつかっちゃいました！',
      pronunciation: 'すみません！うみかぜにきをとられてぶつかっちゃいました！',
      ko: '죄송해요! 바닷바람에 정신이 팔려서 부딪혀 버렸네요!',
      audio: 'assets/audio/okinawa/ok_bump_03.mp3'
    },
    {
      id: 'ok_bump_04',
      jp: 'あわわ、ごめんなさい！ビーチサンダルが滑っちゃったよ！',
      pronunciation: 'あわわ、ごめんなさい！ビーチサンダルがすべっちゃったよ！',
      ko: '아이쿠, 죄송해요! 비치 샌들이 미끄러져 버렸네요!',
      audio: 'assets/audio/okinawa/ok_bump_04.mp3'
    }
  ];

  // Airport Counter Flight Ticket Unlock Quest Lesson (Osaka/Tokyo -> Okinawa Naha)
  // Covers required terms: 搭乗券, 保安検査, 搭乗口, 窓側, 通路側, 預け荷物.
  // 4 turns + 2 quizzes.
  const FLIGHT_TICKET_LESSON = {
    id: 'ok_quest_flight_ticket',
    completionKind: 'zoneLessons',
    title: '공항 카운터: 오키나와행 비행기 표 사기 · 탑승 수속',
    category: 'hospitality',
    level: 2,
    audioFiles: [
      'assets/audio/okinawa/ok_quest_flight_ticket_t1.mp3',
      'assets/audio/okinawa/ok_quest_flight_ticket_t2.mp3',
      'assets/audio/okinawa/ok_quest_flight_ticket_t3.mp3',
      'assets/audio/okinawa/ok_quest_flight_ticket_t4.mp3'
    ],
    dialogue: [
      {
        speaker: '승객',
        text: 'すみません、那覇行きの航空券のチェックインをお願いします。預け荷物が一つあります。',
        pronunciation: 'すみません、なはゆきのこうくうけんのチェックインをおねがいします。あずけにもつがひとつあります。',
        translation: '실례합니다, 나하행 항공권 체크인 부탁드립니다. 위탁 수하물이 하나 있습니다.'
      },
      {
        speaker: '공항 카운터 직원',
        text: 'かしこまりました。お座席は窓側と通路側、どちらをご希望でしょうか？',
        pronunciation: 'かしこまりました。おざせきはまどがわとつうろがわ、どちらをごきぼうでしょうか？',
        translation: '알겠습니다. 좌석은 창가 쪽과 복도 쪽 중 어느 쪽을 원하시나요?'
      },
      {
        speaker: '승객',
        text: '沖縄の海を見たいので、窓側でお願いします！保安検査はどこですか？',
        pronunciation: 'おきなわのうみをみたいので、まどがわでおねがいします！ほあんけんさはどこですか？',
        translation: '오키나와 바다를 보고 싶어서 창가 쪽으로 부탁드립니다! 보안 검색대는 어디인가요?'
      },
      {
        speaker: '공항 카운터 직원',
        text: 'こちらが搭乗券でございます。二階の保安検査を通ってから、七番搭乗口へお進みください。よい空の旅を！',
        pronunciation: 'こちらがとうじょうけんでございます。にかいのほあんけんさをとおってから、ななばんとうじょうぐちへおすすみください。よいそらのたびを！',
        translation: '여기 탑승권입니다. 2층 보안 검색을 통과하신 뒤 7번 탑승구로 이동해 주세요. 즐거운 비행 되세요!'
      }
    ],
    grammarPoints: [
      {
        rule: '搭乗券 (とうじょうけん) · 搭乗口 (とうじょうぐち) · 保安検査 (ほあんけんさ)',
        explanation: '공항 탑승 수속 필수 어휘입니다. 체크인 후 받는 표가 「搭乗券(탑승권)」, 짐 검사를 받는 곳이 「保安検査(보안 검색)」, 비행기를 타는 게이트가 「搭乗口(탑승구)」입니다.'
      },
      {
        rule: '窓側 (まどがわ) vs 通路側 (つうろがわ) · 預け荷物 (あずけにもつ)',
        explanation: '비행기 좌석을 고를 때 창가는 「窓側」, 복도는 「通路側」라고 합니다. 카운터에 부치는 짐은 「預け荷物(위탁 수하물)」입니다.'
      }
    ],
    vocab: [
      { word: '搭乗券', reading: 'とうじょうけん', meaning: '탑승권 (보딩 패스)' },
      { word: '保安検査', reading: 'ほあんけんさ', meaning: '보안 검색' },
      { word: '搭乗口', reading: 'とうじょうぐち', meaning: '탑승구 (게이트)' },
      { word: '窓側', reading: 'まどがわ', meaning: '창가 좌석' },
      { word: '通路側', reading: 'つうろがわ', meaning: '복도 좌석' },
      { word: '預け荷物', reading: 'あずけにもつ', meaning: '위탁 수하물 (부치는 짐)' }
    ],
    quiz: [
      {
        question: '공항에서 비행기에 타기 전에 짐과 몸을 확인하는 절차를 뜻하는 일본어 단어는?',
        options: ['保安検査', '搭乗口', '窓側', '預け荷物'],
        answer: '保安検査',
        explanation: '「保安検査(ほあんけんさ)」는 공항 보안 검색을 뜻하며, 통과한 뒤 「搭乗口(とうじょうぐち, 탑승구)」로 이동합니다.\n주요 단어\n・保安検査(ほあんけんさ): 보안 검색\n・搭乗券(とうじょうけん): 탑승권\n・搭乗口(とうじょうぐち): 탑승구'
      },
      {
        question: '비행기 좌석 중 창가 쪽과 복도 쪽을 올바르게 짝지은 것은?',
        options: [
          '窓側 · 通路側',
          '搭乗口 · 搭乗券',
          '預け荷物 · 保安検査',
          '自由席 · 指定席'
        ],
        answer: '窓側 · 通路側',
        explanation: '창가 좌석은 「窓側(まどがわ)」, 복도 좌석은 「通路側(つうろがわ)」입니다.\n주요 단어\n・窓側(まどがわ): 창가 좌석\n・通路側(つうろがわ): 복도 좌석\n・預け荷物(あずけにもつ): 위탁 수하물'
      }
    ]
  };

  // 8 Dedicated Okinawa Custom Lessons:
  // Travel expressions, food ordering, market bargaining, diving safety, Ryukyu glass,
  // sanshin music, and Okinawa dialect greetings taste (はいさい, めんそーれ, にふぇーでーびる,
  // ちゅら, なんくるないさ) + standard Japanese contrast quizzes (표준어 대조 퀴즈).
  const CUSTOM_LESSONS = {
    ok_lesson_soba_mensore: {
      id: 'ok_lesson_soba_mensore',
      completionKind: 'zoneLessons',
      title: '추라소바 가게: 오키나와 소바 주문과 めんそーれ',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_soba_mensore_t1.mp3',
        'assets/audio/okinawa/ok_lesson_soba_mensore_t2.mp3',
        'assets/audio/okinawa/ok_lesson_soba_mensore_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '오키나와 소바 주인',
          text: 'めんそーれ！沖縄そばのお店へようこそ。ご注文はお決まりですか？',
          pronunciation: 'めんそーれ！おきなわそばのおみせへようこそ。ごちゅうもんはおきまりですか？',
          translation: '멘소레(어서 오세요)! 오키나와 소바 가게에 잘 오셨습니다. 주문은 정하셨나요?'
        },
        {
          speaker: '손님',
          text: '名物のソーキそばを一つお願いします！紅生姜も少し入れてください。',
          pronunciation: 'めいぶつのソーキそばをひとつおねがいします！べにしょうがもすこしいれてください。',
          translation: '명물 소키소바 하나 부탁드립니다! 붉은 생강 절임도 조금 넣어 주세요.'
        },
        {
          speaker: '오키나와 소바 주인',
          text: 'かしこまりました！沖縄の方言で「めんそーれ」は「いらっしゃいませ」という意味ですよ。ゆっくり召し上がれ！',
          pronunciation: 'かしこまりました！おきなわのほうげんで「めんそーれ」は「いらっしゃいませ」といういみですよ。ゆっくりめしあがれ！',
          translation: '알겠습니다! 오키나와 방언으로 "멘소레"는 "어서 오세요"라는 뜻이에요. 천천히 맛있게 드세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '오키나와 방언 맛보기 vs 표준어: めんそーれ = いらっしゃいませ',
          explanation: '「めんそーれ」는 오키나와에서 손님을 따뜻하게 맞이할 때 쓰는 대표 환영 인사로, 표준어 「いらっしゃいませ / ようこそ」에 해당합니다.'
        },
        {
          rule: '음식 주문 표현: 名物の〜を一つお願いします',
          explanation: '여행지 명물 음식을 주문할 때 「名物の〜を一つお願いします(명물 ~ 하나 부탁합니다)」라고 말하면 자연스럽습니다.'
        }
      ],
      vocab: [
        { word: 'めんそーれ', reading: 'めんそーれ', meaning: '어서 오세요 (표준어: いらっしゃいませ)' },
        { word: '名物', reading: 'めいぶつ', meaning: '명물, 특산물' },
        { word: '紅生姜', reading: 'べにしょうが', meaning: '붉은 생강 절임' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 오키나와 소바 주인이 건넨 방언 인사 「めんそーれ」와 같은 뜻의 표준어는?',
          options: ['いらっしゃいませ', 'さようなら', 'おやすみなさい', 'ごめんなさい'],
          answer: 'いらっしゃいませ',
          explanation: '오키나와 방언 「めんそーれ」는 표준어 「いらっしゃいませ / ようこそ(어서 오세요)」에 해당합니다.\n주요 단어\n・めんそーれ: 어서 오세요 (표준어: いらっしゃいませ)\n・名物(めいぶつ): 명물\n・紅生姜(べにしょうが): 붉은 생강 절임'
        }
      ]
    },
    ok_lesson_market_nifee: {
      id: 'ok_lesson_market_nifee',
      completionKind: 'zoneLessons',
      title: '마키시풍 시장: 남국 과일 흥정과 にふぇーでーびる',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_market_nifee_t1.mp3',
        'assets/audio/okinawa/ok_lesson_market_nifee_t2.mp3',
        'assets/audio/okinawa/ok_lesson_market_nifee_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '시장 상인',
          text: 'はいさい！甘いマンゴーに黒糖のお菓子、味見してみる？',
          pronunciation: 'はいさい！あまいマンゴーにこくとうのおかし、あじみしてみる？',
          translation: '하이사이! 달콤한 망고에 흑설탕 과자, 맛 한번 볼래요?'
        },
        {
          speaker: '손님',
          text: 'すごく甘くて美味しいですね！三袋買うので、少しお安くできますか？',
          pronunciation: 'すごくあまくておいしいですね！さんふくろかうので、すこしおやすくできますか？',
          translation: '정말 달고 맛있네요! 세 봉지 살 테니까 조금만 싸게 해 주실 수 있나요?'
        },
        {
          speaker: '시장 상인',
          text: 'いいよ、二百円おまけしてあげる！お買い上げ、にふぇーでーびる！',
          pronunciation: 'いいよ、にひゃくえんおまけしてあげる！おかいあげ、にふぇーでーびる！',
          translation: '좋아요, 200엔 깎아 줄게요! 구매해 주셔서 니훼데비루(고맙습니다)!'
        }
      ],
      grammarPoints: [
        {
          rule: '오키나와 방언 맛보기 vs 표준어: にふぇーでーびる = ありがとうございます',
          explanation: '「にふぇーでーびる」는 오키나와에서 정중하게 감사를 전하는 말로, 표준어 「ありがとうございます」에 해당합니다.'
        },
        {
          rule: '정중한 시장 흥정: 〜買うので、少しお安くできますか？',
          explanation: '여러 개를 함께 사면서 공손하게 할인을 부탁할 때 「三袋買うので、少しお安くできますか？(세 봉지 살 테니 조금 싸게 될까요?)」라고 표현합니다.'
        }
      ],
      vocab: [
        { word: 'にふぇーでーびる', reading: 'にふぇーでーびる', meaning: '감사합니다 (표준어: ありがとうございます)' },
        { word: '味見', reading: 'あじみ', meaning: '시식, 맛보기' },
        { word: '黒糖', reading: 'こくとう', meaning: '흑설탕 (오키나와 특산)' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 시장 상인이 감사를 전할 때 쓴 오키나와 방언 「にふぇーでーびる」의 표준어 뜻은?',
          options: ['ありがとうございます', 'いただきます', 'おはようございます', 'すみません'],
          answer: 'ありがとうございます',
          explanation: '오키나와 방언 「にふぇーでーびる」는 표준어 「ありがとうございます(감사합니다)」에 해당합니다.\n주요 단어\n・にふぇーでーびる: 감사합니다 (표준어: ありがとうございます)\n・味見(あじみ): 시식\n・黒糖(こくとう): 흑설탕'
        }
      ]
    },
    ok_lesson_diving_safety: {
      id: 'ok_lesson_diving_safety',
      completionKind: 'zoneLessons',
      title: '에메랄드 해변: 다이빙 안전 수칙과 수중 수신호',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_diving_safety_t1.mp3',
        'assets/audio/okinawa/ok_lesson_diving_safety_t2.mp3',
        'assets/audio/okinawa/ok_lesson_diving_safety_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '다이빙 강사',
          text: '海に入る前に、安全説明をしますね。救命胴衣をしっかり締めてください。',
          pronunciation: 'うみにはいるまえに、あんぜんせつめいをしますね。きゅうめいどういをしっかりしめてください。',
          translation: '바다에 들어가기 전에 안전 설명을 할게요. 구명조끼를 단단히 채워 주세요.'
        },
        {
          speaker: '참가자',
          text: 'わかりました！水中で耳が痛くなったり息苦しくなったら、どうすればいいですか？',
          pronunciation: 'わかりました！すいちゅうでみみがいたくなったりいきぐるしくなったら、どうすればいいですか？',
          translation: '알겠습니다! 물속에서 귀가 아프거나 숨이 답답해지면 어떻게 하면 되나요?'
        },
        {
          speaker: '다이빙 강사',
          text: '慌てずに呼吸を整えて、手の合図で知らせてください。珊瑚には絶対に触らないでね！',
          pronunciation: 'あわてずにこきゅうをととのえて、てのあいずでしらせてください。さんごにはぜったいにさわらないでね！',
          translation: '당황하지 말고 호흡을 가다듬은 뒤 손 신호로 알려 주세요. 산호는 절대 만지지 마세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '다이빙 안전 표현: 救命胴衣 (구명조끼) · 呼吸を整える (호흡을 가다듬다)',
          explanation: '해양 액티비티 안전 교육에서 「救命胴衣を締める(구명조끼를 매다)」, 「呼吸を整える(호흡을 가다듬다)」, 「合図で知らせる(신호로 알리다)」는 필수 표현입니다.'
        },
        {
          rule: '금지/주의 표현: 絶対に〜ないで (절대 ~하지 마세요)',
          explanation: '산호 보호나 안전 경고처럼 꼭 지켜야 할 규칙은 「珊瑚には絶対に触らないで(산호는 절대 만지지 마세요)」처럼 강조합니다.'
        }
      ],
      vocab: [
        { word: '救命胴衣', reading: 'きゅうめいどうい', meaning: '구명조끼' },
        { word: '呼吸', reading: 'こきゅう', meaning: '호흡, 숨쉬기' },
        { word: '合図', reading: 'あいず', meaning: '신호, 사인' }
      ],
      quiz: [
        {
          question: '다이빙 중 문제가 생겼을 때 물속에서 강사에게 알리는 「手の合図」에서 「合図」의 뜻은?',
          options: ['신호, 사인', '수영복', '날씨 예보', '기념사진'],
          answer: '신호, 사인',
          explanation: '「合図(あいず)」는 손짓이나 눈짓 등으로 뜻을 전하는 신호·사인을 뜻합니다.\n주요 단어\n・合図(あいず): 신호, 사인\n・救命胴衣(きゅうめいどうい): 구명조끼\n・呼吸(こきゅう): 호흡'
        }
      ]
    },
    ok_lesson_ryukyu_glass: {
      id: 'ok_lesson_ryukyu_glass',
      completionKind: 'zoneLessons',
      title: '류큐 유리 공방: 여행 기념품과 美ら (ちゅら)',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_ryukyu_glass_t1.mp3',
        'assets/audio/okinawa/ok_lesson_ryukyu_glass_t2.mp3',
        'assets/audio/okinawa/ok_lesson_ryukyu_glass_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '류큐 유리 장인',
          text: 'いらっしゃいませ！海色の琉球ガラス、手作り体験もできますよ。',
          pronunciation: 'いらっしゃいませ！うみいろのりゅうきゅうガラス、てづくりたいけんもできますよ。',
          translation: '어서 오세요! 바다빛 류큐 유리, 직접 만들기 체험도 하실 수 있어요.'
        },
        {
          speaker: '여행객',
          text: 'わあ、青いグラデーションがすごく美しいですね！飛行機で持ち帰れますか？',
          pronunciation: 'わあ、あおいグラデーションがすごくうつくしいですね！ひこうきでもちかえれますか？',
          translation: '와, 푸른 그라데이션이 정말 아름답네요! 비행기로 가져갈 수 있나요?'
        },
        {
          speaker: '류큐 유리 장인',
          text: 'もちろんです、割れないように丁寧に梱包しますね。沖縄では美しいことを「ちゅら」と言うんですよ！',
          pronunciation: 'もちろんです、われないようにていねいにこんぽうしますね。おきなわではうつくしいことを「ちゅら」というんですよ！',
          translation: '물론이죠, 깨지지 않게 꼼꼼히 포장해 드릴게요. 오키나와에서는 아름답다는 말을 "추라"라고 한답니다!'
        }
      ],
      grammarPoints: [
        {
          rule: '오키나와 방언 맛보기 vs 표준어: ちゅら (美ら) = 美しい / きれい',
          explanation: '「美ら海(ちゅらうみ)」의 「ちゅら」는 오키나와 방언으로 표준어 「美しい / きれい(아름답다, 예쁘다)」에 해당합니다.'
        },
        {
          rule: '여행 쇼핑 표현: 割れないように梱包する (깨지지 않게 포장하다)',
          explanation: '유리나 도자기 기념품을 살 때 「飛行機で持ち帰れますか？(비행기로 가져갈 수 있나요?)」와 「丁寧に梱包する(꼼꼼히 포장하다)」를 자주 씁니다.'
        }
      ],
      vocab: [
        { word: '美ら', reading: 'ちゅら', meaning: '아름다움 (표준어: 美しい)' },
        { word: '梱包', reading: 'こんぽう', meaning: '포장 (파손 방지 포장)' },
        { word: '持ち帰る', reading: 'もちかえる', meaning: '가지고 돌아가다' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 류큐 유리 장인이 알려 준 오키나와 방언 「ちゅら(美ら)」와 같은 뜻의 표준어는?',
          options: ['美しい', '大きい', '早い', '涼しい'],
          answer: '美しい',
          explanation: '오키나와 방언 「ちゅら(美ら)」는 표준어 「美しい / きれい(아름답다)」에 해당합니다.\n주요 단어\n・美ら(ちゅら): 아름다움 (표준어: 美しい)\n・梱包(こんぽう): 포장\n・持ち帰る(もちかえる): 가지고 돌아가다'
        }
      ]
    },
    ok_lesson_sanshin_haisai: {
      id: 'ok_lesson_sanshin_haisai',
      completionKind: 'zoneLessons',
      title: '산신·시마우타당: 샤미센 연주와 인사 「はいさい」',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_sanshin_haisai_t1.mp3',
        'assets/audio/okinawa/ok_lesson_sanshin_haisai_t2.mp3',
        'assets/audio/okinawa/ok_lesson_sanshin_haisai_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '샤미센 연주자',
          text: 'はいさい！沖縄の伝統楽器、三線の音を聴いていってよ！',
          pronunciation: 'はいさい！おきなわのでんとうがっき、さんしんのおとをきいていってよ！',
          translation: '하이사이(안녕하세요)! 오키나와 전통 악기 산신 소리를 듣고 가세요!'
        },
        {
          speaker: '여행객',
          text: '温かい音色ですね！「はいさい」は標準語でどういう意味ですか？',
          pronunciation: 'あたたかいねいろですね！「はいさい」はひょうじゅんごでどういういみですか？',
          translation: '따뜻한 음색이네요! "하이사이"는 표준어로 무슨 뜻인가요?'
        },
        {
          speaker: '샤미센 연주자',
          text: '「はいさい」は「こんにちは」って意味さ！女性は「はいたい」とも言うんだよ。一緒に弾いてみよう！',
          pronunciation: '「はいさい」は「こんにちは」っていみさ！じょせいは「はいたい」ともいうんだよ。いっしょにひいてみよう！',
          translation: '"하이사이"는 "안녕하세요"라는 뜻이야! 여성은 "하이타이"라고도 한단다. 같이 연주해 보자!'
        }
      ],
      grammarPoints: [
        {
          rule: '오키나와 방언 맛보기 vs 표준어: はいさい / はいたい = こんにちは',
          explanation: '「はいさい」(주로 남성)와 「はいたい」(주로 여성)는 오키나와의 밝은 낮 인사로, 표준어 「こんにちは(안녕하세요)」에 해당합니다.'
        },
        {
          rule: '三線 (さんしん · 오키나와 전통 3현 악기)',
          explanation: '본토 샤미센의 원류가 된 오키나와의 전통 3줄 현악기를 「三線(さんしん)」이라고 하며, 섬 민요 「島唄(しまうた)」 반주에 쓰입니다.'
        }
      ],
      vocab: [
        { word: 'はいさい', reading: 'はいさい', meaning: '안녕하세요 (표준어: こんにちは)' },
        { word: '三線', reading: 'さんしん', meaning: '산신 (오키나와 전통 3현 악기)' },
        { word: '音色', reading: 'ねいろ', meaning: '음색, 소리빛' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 샤미센 연주자가 건넨 오키나와 인사 「はいさい」와 같은 뜻의 표준어는?',
          options: ['こんにちは', 'ありがとう', 'おつかれさま', 'ただいま'],
          answer: 'こんにちは',
          explanation: '오키나와 방언 「はいさい(여성은 はいたい)」는 표준어 「こんにちは(안녕하세요)」에 해당합니다.\n주요 단어\n・はいさい: 안녕하세요 (표준어: こんにちは)\n・三線(さんしん): 산신\n・音色(ねいろ): 음색'
        }
      ]
    },
    ok_lesson_kariyushi_shop: {
      id: 'ok_lesson_kariyushi_shop',
      completionKind: 'zoneLessons',
      title: '카리유시 의상점: 남국 셔츠 시착과 여행 쇼핑',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_kariyushi_shop_t1.mp3',
        'assets/audio/okinawa/ok_lesson_kariyushi_shop_t2.mp3',
        'assets/audio/okinawa/ok_lesson_kariyushi_shop_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '카리유시 점원',
          text: 'めんそーれ！涼しいかりゆしウェア、試着してみませんか？',
          pronunciation: 'めんそーれ！すずしいかりゆしウェア、しちゃくしてみませんか？',
          translation: '멘소레! 시원한 카리유시 웨어, 한번 입어 보시겠어요?'
        },
        {
          speaker: '손님',
          text: '珊瑚柄の青いシャツが素敵ですね！これのMサイズはありますか？',
          pronunciation: 'さんごがらのあおいシャツがすてきですね！これのえむサイズはありますか？',
          translation: '산호 무늬 파란 셔츠가 멋지네요! 이거 M 사이즈 있나요?'
        },
        {
          speaker: '카리유시 점원',
          text: 'はい、奥の試着室へどうぞ！「かりゆし」は沖縄の言葉で「めでたい・縁起が良い」という意味なんですよ！',
          pronunciation: 'はい、おくのしちゃくしつへどうぞ！「かりゆし」はおきなわのことばで「めでたい・えんぎがよい」といういみなんですよ！',
          translation: '네, 안쪽 탈의실로 모실게요! "카리유시"는 오키나와 말로 "경사스럽다·길조"라는 뜻이랍니다!'
        }
      ],
      grammarPoints: [
        {
          rule: '여행 옷가게 표현: 試着 (しちゃく) · 〜サイズはありますか？',
          explanation: '옷을 입어 볼 때는 「試着してもいいですか？(입어 봐도 될까요?)」, 사이즈를 물을 때는 「これのMサイズはありますか？」라고 합니다.'
        },
        {
          rule: '오키나와 방언 맛보기 vs 표준어: かりゆし = めでたい / 縁起が良い',
          explanation: '오키나와 여름 정장 셔츠 이름인 「かりゆし」는 본래 표준어 「めでたい(경사스럽다) / 縁起が良い(길하다)」를 뜻하는 오키나와 말입니다.'
        }
      ],
      vocab: [
        { word: '試着', reading: 'しちゃく', meaning: '시착, 옷을 입어 봄' },
        { word: '縁起', reading: 'えんぎ', meaning: '길흉, 운수 (縁起が良い=운이 좋다)' },
        { word: '珊瑚柄', reading: 'さんごがら', meaning: '산호 무늬' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 오키나와 셔츠 이름 「かりゆし」가 원래 뜻하는 표준어 표현은?',
          options: ['めでたい・縁起が良い', '寒い・冷たい', '遠い・狭い', '急いでいる'],
          answer: 'めでたい・縁起が良い',
          explanation: '「かりゆし(嘉利吉)」는 표준어로 「めでたい / 縁起が良い(경사스럽다, 좋은 징조)」를 뜻합니다.\n주요 단어\n・試着(しちゃく): 시착\n・縁起(えんぎ): 운수, 길조\n・珊瑚柄(さんごがら): 산호 무늬'
        }
      ]
    },
    ok_lesson_island_diner: {
      id: 'ok_lesson_island_diner',
      completionKind: 'zoneLessons',
      title: '산호 식당: 고야찬푸루·타코라이스 추천과 계산',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_island_diner_t1.mp3',
        'assets/audio/okinawa/ok_lesson_island_diner_t2.mp3',
        'assets/audio/okinawa/ok_lesson_island_diner_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '섬 식당 요리사',
          text: 'いらっしゃい！今日のおすすめはゴーヤーチャンプルーとタコライスだよ！',
          pronunciation: 'いらっしゃい！きょうのおすすめはゴーヤーチャンプルーとタコライスだよ！',
          translation: '어서 와요! 오늘 추천 메뉴는 고야찬푸루랑 타코라이스예요!'
        },
        {
          speaker: '손님',
          text: 'ゴーヤーはあまり苦くないですか？それと、冷たいさんぴん茶もお願いします！',
          pronunciation: 'ゴーヤーはあまりにがくないですか？それと、つめたいさんぴんちゃもおねがいします！',
          translation: '여주(고야)는 별로 안 쓰나요? 그리고 시원한 산핀차도 부탁드립니다!'
        },
        {
          speaker: '섬 식당 요리사',
          text: '豆腐と卵で炒めてあるから食べやすいよ！お会計は食後にレジでお願いしますね！',
          pronunciation: 'とうふとたまごでいためてあるからたべやすいよ！おかいけいはしょくごにレジでおねがいしますね！',
          translation: '두부랑 달걀로 볶아서 먹기 편해요! 계산은 식사 후에 카운터에서 부탁드릴게요!'
        }
      ],
      grammarPoints: [
        {
          rule: '음식점 질문 표현: おすすめは〜 · あまり苦くないですか？',
          explanation: '현지 식당에서 추천을 묻거나 맛을 확인할 때 「おすすめは何ですか？(추천 메뉴는 뭔가요?)」, 「あまり辛くない/苦くないですか？(별로 안 맵나요/쓰나요?)」가 유용합니다.'
        },
        {
          rule: 'お会計 (おかいけい · 계산) · レジ (계산대)',
          explanation: '식사를 마치고 계산할 때는 「お会計をお願いします(계산 부탁합니다)」라고 말합니다.'
        }
      ],
      vocab: [
        { word: '苦い', reading: 'にがい', meaning: '쓰다 (맛이 쓰다)' },
        { word: '炒める', reading: 'いためる', meaning: '볶다' },
        { word: 'お会計', reading: 'おかいけい', meaning: '계산, 결제' }
      ],
      quiz: [
        {
          question: '오키나와 식당에서 식사를 마친 뒤 계산을 요청할 때 쓰는 알맞은 표현은?',
          options: [
            'お会計をお願いします',
            '保安検査をお願いします',
            '試着してもいいですか',
            '窓側でお願いします'
          ],
          answer: 'お会計をお願いします',
          explanation: '식당에서 계산을 요청할 때는 「お会計をお願いします(계산 부탁드립니다)」라고 말합니다.\n주요 단어\n・お会計(おかいけい): 계산\n・苦い(にがい): 쓰다\n・炒める(いためる): 볶다'
        }
      ]
    },
    ok_lesson_beach_nankuru: {
      id: 'ok_lesson_beach_nankuru',
      completionKind: 'zoneLessons',
      title: '에메랄드 해변: 여행 회화와 なんくるないさ',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_beach_nankuru_t1.mp3',
        'assets/audio/okinawa/ok_lesson_beach_nankuru_t2.mp3',
        'assets/audio/okinawa/ok_lesson_beach_nankuru_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '해변 가이드',
          text: 'はいさい！今日の海は透明度が高くて、写真撮影にぴったりの天気ですよ！',
          pronunciation: 'はいさい！きょうのうみはとうめいどがたかくて、しゃしんさつえいにぴったりのてんきですよ！',
          translation: '하이사이! 오늘 바다는 투명도가 높아서 사진 찍기에 딱 좋은 날씨예요!'
        },
        {
          speaker: '여행객',
          text: 'すみません、ここで記念写真を一枚撮っていただけますか？道に迷って少し遅れちゃって……',
          pronunciation: 'すみません、ここできねんしゃしんをいちまいとっていただけますか？みちにまよってすこしおくれちゃって……',
          translation: '실례합니다, 여기서 기념사진 한 장 찍어 주실 수 있나요? 길을 헤매서 조금 늦어 버려서요……'
        },
        {
          speaker: '해변 가이드',
          text: 'もちろんです！沖縄では「なんとかなるさ」を「なんくるないさ」って言いますよ。旅を楽しんで、にふぇーでーびる！',
          pronunciation: 'もちろんです！おきなわでは「なんとかなるさ」を「なんくるないさ」っていいますよ。たびをたのしんで、にふぇーでーびる！',
          translation: '물론이죠! 오키나와에서는 "어떻게든 잘 될 거야"를 "난쿠루나이사"라고 해요. 여행 즐기세요, 니훼데비루!'
        }
      ],
      grammarPoints: [
        {
          rule: '오키나와 방언 맛보기 vs 표준어: なんくるないさ = なんとかなるさ',
          explanation: '「なんくるないさ」는 원래 올바르게 노력하면 결국 잘 풀린다는 뜻의 느긋한 격려 말로, 표준어 「なんとかなるさ(다 잘 될 거야)」에 해당합니다.'
        },
        {
          rule: '여행 사진 부탁: 写真を一枚撮っていただけますか？',
          explanation: '관광지에서 사진을 부탁할 때 「記念写真を一枚撮っていただけますか？(기념사진 한 장 찍어 주실 수 있나요?)」가 정중하고 자연스럽습니다.'
        }
      ],
      vocab: [
        { word: '透明度', reading: 'とうめいど', meaning: '투명도' },
        { word: '記念写真', reading: 'きねんしゃしん', meaning: '기념사진' },
        { word: 'なんくるないさ', reading: 'なんくるないさ', meaning: '다 잘 될 거야 (표준어: なんとかなるさ)' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 해변 가이드가 건넨 오키나와 격려 말 「なんくるないさ」의 표준어 뜻은?',
          options: ['なんとかなるさ', 'おなかがすいた', '雨が降りそう', '道に迷った'],
          answer: 'なんとかなるさ',
          explanation: '오키나와 말 「なんくるないさ」는 표준어 「なんとかなるさ(어떻게든 잘 될 거야)」에 해당합니다.\n주요 단어\n・なんくるないさ: 다 잘 될 거야 (표준어: なんとかなるさ)\n・透明度(とうめいど): 투명도\n・記念写真(きねんしゃしん): 기념사진'
        }
      ]
    }
  };

  // 12 Okinawa NPCs: 8 C-grade (dedicated Okinawa travel/food/market/diving/dialect lessons)
  // + 4 B-grade (role-matched keigo.json lessons with coherent speakerMap).
  const OKINAWA_NPCS = [
    {
      id: 'ok_soba_owner',
      grade: 'C',
      name: '마코토',
      role: '오키나와 소바 주인',
      titleKo: '추라소바 가게 · 소바 주문 & めんそーれ',
      x: -5.2, z: 19.6, yaw: Math.PI / 2,
      outfit: 0xff6b81, apronColor: 0xf5e6cc, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: true, hat: 'hachimaki',
      type: 'zone_custom',
      refId: 'ok_lesson_soba_mensore',
      customLesson: CUSTOM_LESSONS.ok_lesson_soba_mensore
    },
    {
      id: 'ok_market_merchant',
      grade: 'C',
      name: '카즈코',
      role: '시장 상인',
      titleKo: '마키시풍 시장 · 과일 흥정 & にふぇーでーびる',
      x: 5.2, z: 19.6, yaw: -Math.PI / 2,
      outfit: 0x00b8c8, apronColor: 0xfde047, pantsColor: 0x1e293b, hair: 0x3f2318,
      apron: true, hat: 'straw',
      type: 'zone_custom',
      refId: 'ok_lesson_market_nifee',
      customLesson: CUSTOM_LESSONS.ok_lesson_market_nifee
    },
    {
      id: 'ok_diving_instructor',
      grade: 'C',
      name: '다이스케',
      role: '다이빙 강사',
      titleKo: '에메랄드 해변 · 다이빙 안전 수칙과 수신호',
      x: -4.4, z: -31.0, yaw: Math.PI * 0.2,
      outfit: 0x0284c7, apronColor: 0x00b8c8, pantsColor: 0x0f172a, hair: 0x1c1917,
      apron: false, hat: 'cap',
      type: 'zone_custom',
      refId: 'ok_lesson_diving_safety',
      customLesson: CUSTOM_LESSONS.ok_lesson_diving_safety
    },
    {
      id: 'ok_glass_artisan',
      grade: 'C',
      name: '미사키',
      role: '류큐 유리 장인',
      titleKo: '우미이로 공방 · 류큐 유리 포장 & 美ら(ちゅら)',
      x: 5.2, z: 7.8, yaw: -Math.PI / 2,
      outfit: 0x0ea5e9, apronColor: 0xfef3c7, pantsColor: 0x1e293b, hair: 0x292524,
      apron: true, hat: 'bun',
      type: 'zone_custom',
      refId: 'ok_lesson_ryukyu_glass',
      customLesson: CUSTOM_LESSONS.ok_lesson_ryukyu_glass
    },
    {
      id: 'ok_sanshin_player',
      grade: 'C',
      name: '켄지',
      role: '샤미센 연주자',
      titleKo: '산신·시마우타당 · 섬 음악 & はいさい',
      x: 5.2, z: -7.0, yaw: -Math.PI / 2,
      outfit: 0xe11d48, apronColor: 0xfde047, pantsColor: 0x1e293b, hair: 0x18181b,
      apron: false, hat: 'straw',
      type: 'zone_custom',
      refId: 'ok_lesson_sanshin_haisai',
      customLesson: CUSTOM_LESSONS.ok_lesson_sanshin_haisai
    },
    {
      id: 'ok_kariyushi_clerk',
      grade: 'C',
      name: '아야노',
      role: '카리유시 점원',
      titleKo: '카리유시 의상점 · 시착 회화 & かりゆし',
      x: -5.2, z: -4.2, yaw: Math.PI / 2,
      outfit: 0x14b8a6, apronColor: 0xff6b81, pantsColor: 0x334155, hair: 0x78350f,
      apron: false, hat: 'bun',
      type: 'zone_custom',
      refId: 'ok_lesson_kariyushi_shop',
      customLesson: CUSTOM_LESSONS.ok_lesson_kariyushi_shop
    },
    {
      id: 'ok_diner_chef',
      grade: 'C',
      name: '히데오',
      role: '섬 식당 요리사',
      titleKo: '산호 식당 · 고야찬푸루·타코라이스 & 계산',
      x: -5.2, z: 7.8, yaw: Math.PI / 2,
      outfit: 0xf97316, apronColor: 0xfef3c7, pantsColor: 0x1e293b, hair: 0x27272a,
      apron: true, hat: 'hachimaki',
      type: 'zone_custom',
      refId: 'ok_lesson_island_diner',
      customLesson: CUSTOM_LESSONS.ok_lesson_island_diner
    },
    {
      id: 'ok_beach_guide',
      grade: 'C',
      name: '나츠미',
      role: '해변 가이드',
      titleKo: '산호 잔교 입구 · 사진 부탁 & なんくるないさ',
      x: 2.8, z: -36.5, yaw: -Math.PI * 0.25,
      outfit: 0xf43f5e, apronColor: 0x00b8c8, pantsColor: 0xf5e6cc, hair: 0x5c3a21,
      apron: false, hat: 'straw',
      type: 'zone_custom',
      refId: 'ok_lesson_beach_nankuru',
      customLesson: CUSTOM_LESSONS.ok_lesson_beach_nankuru
    },
    {
      id: 'ok_minshuku_host',
      grade: 'B',
      name: '요시코',
      role: '민박 주인',
      titleKo: '서쪽 마키시 골목 · 오키나와 민박 체크인 응대',
      x: -17.5, z: 2.0, yaw: Math.PI * 0.5,
      outfit: 0xec4899, apronColor: 0xfef3c7, pantsColor: 0x334155, hair: 0x44403c,
      apron: true, hat: 'bun',
      type: 'keigo',
      refId: 'hotel-checkin',
      speakerMap: { '프런트 직원 곰': '민박 주인', '토끼': '투숙객' }
    },
    {
      id: 'ok_elder',
      grade: 'B',
      name: '사부로',
      role: '오키나와 어르신',
      titleKo: '슈리성 붉은 문 광장 · 어르신 짐 들어 드리기',
      x: -4.8, z: -15.5, yaw: Math.PI * 0.3,
      outfit: 0x0f766e, apronColor: 0xf5e6cc, pantsColor: 0x475569, hair: 0xd6d3d1,
      apron: false, hat: 'glasses',
      type: 'keigo',
      refId: 'senior-favor',
      speakerMap: { '할아버지 곰': '오키나와 어르신', '토끼': '여행객' }
    },
    {
      id: 'ok_tourist',
      grade: 'B',
      name: '소피아',
      role: '오키나와 관광객',
      titleKo: '국제거리 입구 광장 · 섬 관광 명소 안내 받기',
      x: -3.2, z: 29.0, yaw: Math.PI * 0.35,
      outfit: 0xfb7185, apronColor: 0x38bdf8, pantsColor: 0xf5e6cc, hair: 0xb45309,
      apron: false, hat: 'straw',
      type: 'keigo',
      refId: 'tour-guide',
      speakerMap: { '가이드 곰': '섬 안내원', '토끼': '오키나와 관광객' }
    },
    {
      id: 'ok_rental_staff',
      grade: 'B',
      name: '타쿠미',
      role: '여행 렌터카 직원',
      titleKo: '나하 공항 광장 · 오키나와 렌터카 예약 응대',
      x: 4.5, z: 34.0, yaw: -Math.PI * 0.6,
      outfit: 0x0284c7, apronColor: 0xfacc15, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: false, hat: 'cap',
      type: 'keigo',
      refId: 'car-rental',
      speakerMap: { '직원 곰': '여행 렌터카 직원', '토끼': '여행객' }
    }
  ];

  // 6 Fictional Okinawa Kokusai-dori shops (strictly virtual names — zero real store signs).
  const OKINAWA_SHOPS = [
    {
      id: 'ok_soba_shop', side: 'west', x: -9.6, z: 17, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0xff6b81, signJa: '美らそば屋', signSub: 'CHURA SOBA · 沖縄そば名物',
      signBg: '#2e1420', signFg: '#ffd166', signBorder: '#ff6b81'
    },
    {
      id: 'ok_taco_rice_shop', side: 'west', x: -9.6, z: 5, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0xf97316, signJa: 'サンゴ食堂', signSub: 'SANGO DINER · タコライス＆ゴーヤー',
      signBg: '#2b180e', signFg: '#fde047', signBorder: '#fb923c'
    },
    {
      id: 'ok_kariyushi_shop', side: 'west', x: -9.6, z: -7, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0x00b8c8, signJa: 'かりゆし衣裳店', signSub: 'KARIYUSHI WEAR · 衣装・服屋',
      signBg: '#0c2730', signFg: '#5eead4', signBorder: '#00b8c8'
    },
    {
      id: 'ok_market_shop', side: 'east', x: 9.6, z: 17, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0x14b8a6, signJa: '牧志風ことば市場', signSub: 'MAKISHI MARKET · 島の市場・道具',
      signBg: '#0d2b2b', signFg: '#fde047', signBorder: '#14b8a6'
    },
    {
      id: 'ok_glass_shop', side: 'east', x: 9.6, z: 5, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0x0ea5e9, signJa: '琉球ガラス工房・海色', signSub: 'UMIIRO GLASS · 手作り体験',
      signBg: '#0b2238', signFg: '#7dd3fc', signBorder: '#38bdf8'
    },
    {
      id: 'ok_sanshin_shop', side: 'east', x: 9.6, z: -7, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0xe11d48, signJa: '三線・島唄堂', signSub: 'SHIMAUTA SANSHIN · はいさい！',
      signBg: '#2e0f1c', signFg: '#fda4af', signBorder: '#f43f5e'
    }
  ];

  // Runtime state
  let active = false;
  let labelLayer = null;
  let bubbleLayer = null;
  let minimapCanvas = null;
  let colliders = [];
  let boxColliders = [];
  let npcs = [];
  let peds = [];
  let portals = [];
  let shopInteractables = [];
  let activeBubbles = [];
  let ambientPoints = null;
  let glassBoat = null;
  let pedDeckIdx = 0;
  let bumpDeckIdx = 0;
  let buildStats = null;
  let labelsHidden = false;

  function ico(name) {
    return window.KotobaIcon ? window.KotobaIcon(name) : '';
  }

  function escHtml(s) {
    if (window.KotobaStudy && window.KotobaStudy.escapeHtml) {
      return window.KotobaStudy.escapeHtml(s);
    }
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function tKo(str) {
    return (window.KotobaI18n && window.KotobaI18n.locale !== 'ko' && window.KotobaI18n.t)
      ? window.KotobaI18n.t(str) : str;
  }

  function buildRubyText(text, reading) {
    const S = window.KotobaStudy;
    const showPitch = !!(S && S.profile && S.profile.pitchAccentOn);
    if (S && S.buildRubyHtml && reading) {
      return S.buildRubyHtml(text, reading, showPitch);
    }
    if (S && S.annotateKanjiHtml) {
      return S.annotateKanjiHtml(text, showPitch);
    }
    return reading ? `<ruby>${escHtml(text)}<rt>${escHtml(reading)}</rt></ruby>` : escHtml(text);
  }

  // Pure Airport Flight Unlock Quest helpers (used by game.js, osaka-system.js & stub tests)
  function isOkinawaUnlocked(study) {
    const S = study || window.KotobaStudy;
    if (!S) return false;
    if (typeof S.isZoneUnlocked === 'function') return !!S.isZoneUnlocked('okinawa');
    return !!(S.profile && Array.isArray(S.profile.unlockedZones) && S.profile.unlockedZones.includes('okinawa'));
  }

  function getFlightQuestStatus(study) {
    const unlocked = isOkinawaUnlocked(study);
    return {
      unlocked,
      action: unlocked ? 'fast_travel' : 'flight_quest',
      targetZone: 'okinawa',
      lessonId: FLIGHT_TICKET_LESSON.id
    };
  }

  function completeFlightUnlock(study) {
    const S = study || window.KotobaStudy;
    if (!S) return { ok: false, newlyUnlocked: false };
    let newlyUnlocked = false;
    if (typeof S.unlockZone === 'function') {
      newlyUnlocked = !!S.unlockZone('okinawa');
    } else if (S.profile) {
      if (!Array.isArray(S.profile.unlockedZones)) {
        S.profile.unlockedZones = ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'];
      }
      if (!S.profile.unlockedZones.includes('okinawa')) {
        S.profile.unlockedZones.push('okinawa');
        newlyUnlocked = true;
      }
      if (typeof S.saveProfile === 'function') S.saveProfile();
    }
    if (typeof S.updateTownProgress === 'function') {
      S.updateTownProgress('okinawa', { unlocked: true, waypointUnlocked: true, questsDone: 1 });
    }
    if (typeof S.markCompleted === 'function') {
      S.markCompleted('zoneLessons', FLIGHT_TICKET_LESSON.id);
    }
    return { ok: true, newlyUnlocked, unlocked: isOkinawaUnlocked(S) };
  }

  function isNpcDone(npcDef, study) {
    const S = study || window.KotobaStudy;
    if (!S || !S.profile || !S.profile.completed) return false;
    const c = S.profile.completed;
    if (npcDef.type === 'zone_custom') {
      return Array.isArray(c.zoneLessons) && c.zoneLessons.includes(npcDef.refId);
    }
    return Array.isArray(c.keigo) && c.keigo.includes(npcDef.refId);
  }

  function getCompletedNpcCount(study) {
    return OKINAWA_NPCS.filter((n) => isNpcDone(n, study)).length;
  }

  function makeLabel(cls, html) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    el.style.display = 'none';
    if (labelLayer) labelLayer.appendChild(el);
    return el;
  }

  // Canvas textures (strictly <= 512px)
  function makeSignTexture(mainText, subText, bg, fg, border) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = bg || '#0c2730';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = border || '#ff6b81';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.strokeStyle = fg || '#5eead4';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 228, 100);
    ctx.fillStyle = fg || '#fde047';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mainText, 128, 58);
    if (subText) {
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(subText, 128, 96);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeOkinawaGroundTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    const toPx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * 512;
    const toPz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * 512;

    // Warm limestone & tropical sand base
    ctx.fillStyle = '#d8c9ae';
    ctx.fillRect(0, 0, 512, 512);

    // West Makishi Market Alley paving
    ctx.fillStyle = '#e5d5bc';
    ctx.fillRect(toPx(-25), toPz(-16), toPx(-14) - toPx(-25), toPz(24) - toPz(-16));

    // Kokusai-dori Central Coral-Sand Boulevard (x = -6.4..6.4, z = -22..48)
    ctx.fillStyle = '#f2e3cc';
    ctx.fillRect(toPx(-6.4), toPz(-22), toPx(6.4) - toPx(-6.4), toPz(48) - toPz(-22));
    ctx.fillStyle = '#f7ede0';
    ctx.fillRect(toPx(-3.0), toPz(-22), toPx(3.0) - toPx(-3.0), toPz(46) - toPz(-22));

    // Cross lanes to Makishi Market & Shuri Gate plaza
    ctx.fillStyle = '#ebd9be';
    ctx.fillRect(toPx(-24), toPz(22), toPx(24) - toPx(-24), toPz(29) - toPz(22));
    ctx.fillRect(toPx(-24), toPz(-23), toPx(24) - toPx(-24), toPz(-14) - toPz(-23));

    // White Coral Sand Beach (z = -36..-23)
    ctx.fillStyle = '#f8ecd4';
    ctx.fillRect(0, toPz(-36), 512, toPz(-23) - toPz(-36));

    // Shallow Turquoise Surf Foam Band (z = -40..-35.5)
    ctx.fillStyle = '#38d9d9';
    ctx.fillRect(0, toPz(-40), 512, toPz(-35.5) - toPz(-40));

    // Deep Emerald-Turquoise Okinawa Ocean (z = -76..-39.5)
    ctx.fillStyle = '#009eb3';
    ctx.fillRect(0, 0, 512, toPz(-39.5));

    // Wooden Beach Pier Deck extending into emerald sea (x = -4.8..4.8, z = -46..-34)
    ctx.fillStyle = '#c89666';
    ctx.fillRect(toPx(-4.8), toPz(-46), toPx(4.8) - toPx(-4.8), toPz(-34) - toPz(-46));

    // Subtle coral tile bands along Kokusai-dori
    ctx.strokeStyle = 'rgba(255, 107, 129, 0.24)';
    ctx.lineWidth = 1.4;
    for (let z = -18; z <= 46; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-6.4), py);
      ctx.lineTo(toPx(6.4), py);
      ctx.stroke();
    }

    minimapCanvas = cv;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 1. Naha Airport Arrival Gate, Kokusai-dori Arch & Pair of Shisa Guardian Statues
  function buildSouthPlazaAndShisa(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const coralMat = new THREE.MeshToonMaterial({ color: 0xff6b81, gradientMap: grad });
    const tealMat = new THREE.MeshToonMaterial({ color: 0x00b8c8, gradientMap: grad });
    const limestoneMat = new THREE.MeshToonMaterial({ color: 0xf5e6cc, gradientMap: grad });
    const roofTileMat = new THREE.MeshToonMaterial({ color: 0xc23b2b, gradientMap: grad });
    const terracottaMat = new THREE.MeshToonMaterial({ color: 0xd96b43, gradientMap: grad });

    // --- Naha Airport Flight Gate Canopy (z = 49.0) ---
    const ap = new THREE.Group();
    ap.position.set(0, 0, 49.0);
    const apWall = new THREE.Mesh(new THREE.BoxGeometry(11.8, 4.4, 2.2), limestoneMat);
    apWall.position.y = 2.2;
    const apTeal = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.52, 2.35), tealMat);
    apTeal.position.y = 4.1;
    const apCoral = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.28, 2.35), coralMat);
    apCoral.position.y = 3.55;
    const apRoof = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.55, 3.6), roofTileMat);
    apRoof.position.y = 4.65;
    const apSignTex = makeSignTexture('那覇空港ゲート', '関西(大阪) / 羽田(渋谷) フライト', '#0c2730', '#fde047', '#00b8c8');
    const apSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 1.55),
      new THREE.MeshBasicMaterial({ map: apSignTex, side: THREE.DoubleSide })
    );
    apSign.position.set(0, 2.55, -1.18);
    apSign.rotation.y = Math.PI;
    ap.add(apWall, apTeal, apCoral, apRoof, apSign);
    group.add(ap);
    boxColliders.push({ minX: -6.2, maxX: 6.2, minZ: 47.6, maxZ: 50.8 });

    // --- Kokusai-dori Entrance Arch (国際通り アーチ, z = 25) ---
    const arch = new THREE.Group();
    arch.position.set(KOKUSAI_ARCH_POS.x, 0, KOKUSAI_ARCH_POS.z);
    const archPostInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 6.2, 0.56), limestoneMat, 2);
    const archTrimInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 5.2, 0.62), new THREE.MeshBasicMaterial({ color: 0xffffff }), 2);
    [-1, 1].forEach((side, i) => {
      dummy.position.set(side * 6.0, 3.1, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      archPostInst.setMatrixAt(i, dummy.matrix);
      archTrimInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(side < 0 ? 0xff6b81 : 0x00b8c8);
      archTrimInst.setColorAt(i, colTmp);
      colliders.push({ x: side * 6.0, z: KOKUSAI_ARCH_POS.z, r: 0.64 });
    });
    archPostInst.instanceMatrix.needsUpdate = true;
    archTrimInst.instanceMatrix.needsUpdate = true;
    if (archTrimInst.instanceColor) archTrimInst.instanceColor.needsUpdate = true;
    arch.add(archPostInst, archTrimInst);
    const aBeam = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.72, 0.72), roofTileMat);
    aBeam.position.set(0, 6.2, 0);
    const aSignTex = makeSignTexture('国際通り・サンゴ商店街', 'KOKUSAI STREET · めんそーれ！', '#2e1420', '#ffd166', '#ff6b81');
    const aSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.5),
      new THREE.MeshBasicMaterial({ map: aSignTex, side: THREE.DoubleSide })
    );
    aSign.position.set(0, 5.25, 0.4);
    arch.add(aBeam, aSign);
    group.add(arch);

    // --- Pair of Shisa Guardian Statues (シーサー像 一対, instanced parts = 5 draw calls!) ---
    const shisaSpots = [SHISA_LEFT_POS, SHISA_RIGHT_POS];
    const sPedInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.35, 1.15, 1.35), limestoneMat, 2);
    const sBodyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.88, 0.78, 1.02), terracottaMat, 2);
    const sHeadInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.46, 9, 8), terracottaMat, 2);
    const sManeInst = new THREE.InstancedMesh(new THREE.TorusGeometry(0.42, 0.14, 6, 12), coralMat, 2);
    const sEyeInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfde047 }), 4);
    shisaSpots.forEach((sp, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(sp.x, 0.58, sp.z);
      dummy.updateMatrix();
      sPedInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sp.x, 1.54, sp.z);
      dummy.updateMatrix();
      sBodyInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sp.x, 2.08, sp.z + 0.16);
      dummy.scale.set(1.05, 0.96, 1.0);
      dummy.updateMatrix();
      sHeadInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sp.x, 2.06, sp.z + 0.08);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      sManeInst.setMatrixAt(i, dummy.matrix);

      [-0.16, 0.16].forEach((ex, ei) => {
        dummy.position.set(sp.x + ex, 2.15, sp.z + 0.54);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        sEyeInst.setMatrixAt(i * 2 + ei, dummy.matrix);
      });
      colliders.push({ x: sp.x, z: sp.z, r: 0.92 });
    });
    sPedInst.instanceMatrix.needsUpdate = true;
    sBodyInst.instanceMatrix.needsUpdate = true;
    sHeadInst.instanceMatrix.needsUpdate = true;
    sManeInst.instanceMatrix.needsUpdate = true;
    sEyeInst.instanceMatrix.needsUpdate = true;
    group.add(sPedInst, sBodyInst, sHeadInst, sManeInst, sEyeInst);
  }

  // 2. Kokusai-dori 6 Virtual Shops, Makishi Market Alley, Palm Trees & Bougainvillea (instanced!)
  function buildShopsMarketAndFlora(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const n = OKINAWA_SHOPS.length;

    const wallInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.4, 5.8, 8.6),
      new THREE.MeshToonMaterial({ color: 0xf7efe2, gradientMap: grad }),
      n
    );
    const tileRoofInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.9, 0.56, 9.0),
      new THREE.MeshToonMaterial({ color: 0xc23b2b, gradientMap: grad }),
      n
    );
    const awningInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.55, 0.34, 8.4),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      n
    );
    const trimInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.18, 0.24, 8.4),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      n
    );

    OKINAWA_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);

      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(sh.x, 2.9, sh.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sh.x, 6.0, sh.z);
      dummy.updateMatrix();
      tileRoofInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, faceDir * -0.22);
      dummy.position.set(frontX + faceDir * 0.65, 3.1, sh.z);
      dummy.updateMatrix();
      awningInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.awningColor);
      awningInst.setColorAt(i, colTmp);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(frontX + faceDir * 0.16, 5.45, sh.z);
      dummy.updateMatrix();
      trimInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.awningColor);
      trimInst.setColorAt(i, colTmp);

      const sTex = makeSignTexture(sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signBorder);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.45),
        new THREE.MeshBasicMaterial({ map: sTex })
      );
      sign.position.set(frontX + faceDir * 0.22, 4.35, sh.z);
      sign.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(sign);

      boxColliders.push({
        minX: sh.x - sh.w / 2 - 0.65,
        maxX: sh.x + sh.w / 2 + 0.65,
        minZ: sh.z - sh.d / 2 - 0.45,
        maxZ: sh.z + sh.d / 2 + 0.45
      });
    });

    wallInst.instanceMatrix.needsUpdate = true;
    tileRoofInst.instanceMatrix.needsUpdate = true;
    awningInst.instanceMatrix.needsUpdate = true;
    trimInst.instanceMatrix.needsUpdate = true;
    if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;
    if (trimInst.instanceColor) trimInst.instanceColor.needsUpdate = true;
    group.add(wallInst, tileRoofInst, awningInst, trimInst);

    // Makishi Public Market Motif Alley (5 instanced stalls at x = -22.5, z = 14..-10)
    const marketZs = [14, 8, 2, -4, -10];
    const mBoothInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(3.8, 3.4, 4.8),
      new THREE.MeshToonMaterial({ color: 0xf2e3cc, gradientMap: grad }),
      marketZs.length
    );
    const mCanopyInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(4.4, 0.32, 5.0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      marketZs.length
    );
    const marketCols = [0xff6b81, 0x00b8c8, 0xf97316, 0x14b8a6, 0xf43f5e];
    marketZs.forEach((mz, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(-22.5, 1.7, mz);
      dummy.updateMatrix();
      mBoothInst.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(0, 0, -0.15);
      dummy.position.set(-22.0, 3.55, mz);
      dummy.updateMatrix();
      mCanopyInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(marketCols[i % marketCols.length]);
      mCanopyInst.setColorAt(i, colTmp);
      boxColliders.push({ minX: -25.0, maxX: -20.1, minZ: mz - 2.6, maxZ: mz + 2.6 });
    });
    mBoothInst.instanceMatrix.needsUpdate = true;
    mCanopyInst.instanceMatrix.needsUpdate = true;
    if (mCanopyInst.instanceColor) mCanopyInst.instanceColor.needsUpdate = true;
    group.add(mBoothInst, mCanopyInst);

    // Instanced Tropical Palm Trees (18 palms = 2 draw calls!)
    const palmSpots = [
      [-13.5, 34], [13.5, 34], [-13.5, 25], [13.5, 25],
      [-5.9, 11], [5.9, 11], [-5.9, -1], [5.9, -1],
      [-15.0, -16], [15.0, -16], [-19.5, -26], [19.5, -26],
      [-12.5, -28], [-7.2, -30], [7.2, -30], [18.5, -31],
      [-23.0, 26], [21.0, 12]
    ];
    const pTrunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.28, 5.4, 7),
      new THREE.MeshToonMaterial({ color: 0x9c6b43, gradientMap: grad }),
      palmSpots.length
    );
    const pCrownInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.2, 1.4, 7),
      new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap: grad }),
      palmSpots.length * 2
    );
    palmSpots.forEach(([px, pz], i) => {
      dummy.rotation.set(0, i * 0.7, (i % 2 === 0 ? 1 : -1) * 0.08);
      dummy.scale.setScalar(1);
      dummy.position.set(px, 2.7, pz);
      dummy.updateMatrix();
      pTrunkInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.set(1.05, 0.9, 1.05);
      dummy.position.set(px, 5.4, pz);
      dummy.updateMatrix();
      pCrownInst.setMatrixAt(i * 2, dummy.matrix);

      dummy.rotation.set(0, i * 0.9 + 0.5, 0);
      dummy.scale.set(0.82, 0.8, 0.82);
      dummy.position.set(px, 6.05, pz);
      dummy.updateMatrix();
      pCrownInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      colliders.push({ x: px, z: pz, r: 0.45 });
    });
    pTrunkInst.instanceMatrix.needsUpdate = true;
    pCrownInst.instanceMatrix.needsUpdate = true;
    group.add(pTrunkInst, pCrownInst);

    // Instanced Bougainvillea Floral Bushes (20 bushes = 2 draw calls!)
    const flowerSpots = [
      [-9.5, 36], [9.5, 36], [-11.5, 24], [11.5, 24],
      [-14.6, 15], [-14.6, 5], [-14.6, -5], [-14.6, -13],
      [-9.5, -18], [9.5, -18], [-16.0, -23], [16.0, -23],
      [-7.8, 28], [7.8, 28], [-18.5, 19], [16.5, 19],
      [-18.5, -16], [16.5, -10], [16.5, 2], [16.5, 14]
    ];
    const bLeafInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.95, 0),
      new THREE.MeshToonMaterial({ color: 0x16a34a, gradientMap: grad }),
      flowerSpots.length
    );
    const bBloomInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.62, 0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      flowerSpots.length
    );
    const bloomCols = [0xff4d8d, 0xff6b81, 0xf43f5e, 0xe879f9];
    flowerSpots.forEach(([fx, fz], i) => {
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.scale.set(1.1, 0.78, 1.1);
      dummy.position.set(fx, 0.65, fz);
      dummy.updateMatrix();
      bLeafInst.setMatrixAt(i, dummy.matrix);

      dummy.scale.set(1.0, 0.85, 1.0);
      dummy.position.set(fx, 1.2, fz);
      dummy.updateMatrix();
      bBloomInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(bloomCols[i % bloomCols.length]);
      bBloomInst.setColorAt(i, colTmp);
    });
    bLeafInst.instanceMatrix.needsUpdate = true;
    bBloomInst.instanceMatrix.needsUpdate = true;
    if (bBloomInst.instanceColor) bBloomInst.instanceColor.needsUpdate = true;
    group.add(bLeafInst, bBloomInst);
  }

  // 3. Shuri Castle Red Gate Motif, Beach Pier, Shimmering Emerald Sea & Coral Reefs
  function buildShuriGateAndBeach(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const crimsonMat = new THREE.MeshToonMaterial({ color: 0xc92a2a, gradientMap: grad });
    const tileRoofMat = new THREE.MeshToonMaterial({ color: 0xa61e22, gradientMap: grad });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0xe7dfd1, gradientMap: grad });
    const woodMat = new THREE.MeshToonMaterial({ color: 0xc89666, gradientMap: grad });

    // --- Shuri Castle Red Gate Motif (首里城 赤門 / 守礼門 モチーフ, z = -20, walkable center!) ---
    const gate = new THREE.Group();
    gate.position.set(SHURI_GATE_POS.x, 0, SHURI_GATE_POS.z);
    const gPostInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 9), crimsonMat, 4);
    const gBaseInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.7, 0.95), stoneMat, 4);
    [-5.8, -4.4, 4.4, 5.8].forEach((px, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(px, 2.8, 0);
      dummy.updateMatrix();
      gPostInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, 0.35, 0);
      dummy.updateMatrix();
      gBaseInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: SHURI_GATE_POS.x + px, z: SHURI_GATE_POS.z, r: 0.56 });
    });
    gPostInst.instanceMatrix.needsUpdate = true;
    gBaseInst.instanceMatrix.needsUpdate = true;

    const lowerRoof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.65, 2.8), tileRoofMat);
    lowerRoof.position.set(0, 5.55, 0);
    const upperRoof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.72, 2.2), tileRoofMat);
    upperRoof.position.set(0, 6.95, 0);
    const goldRidge = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.22, 0.36), goldMat);
    goldRidge.position.set(0, 7.42, 0);
    const gPlaqueTex = makeSignTexture('守礼のことば門', 'SHURI RED GATE MOTIF', '#5c0e14', '#fde047', '#facc15');
    const gPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.15),
      new THREE.MeshBasicMaterial({ map: gPlaqueTex, side: THREE.DoubleSide })
    );
    gPlaque.position.set(0, 4.65, 0.5);
    gate.add(gPostInst, gBaseInst, lowerRoof, upperRoof, goldRidge, gPlaque);
    group.add(gate);

    // --- Wooden Beach Pier into the Emerald Sea (x = -4.8..4.8, z = -34..-46, walkable!) ---
    const pier = new THREE.Group();
    pier.position.set(BEACH_PIER_POS.x, 0, BEACH_PIER_POS.z);
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.24, 12.2), woodMat);
    pierDeck.position.y = 0.14;
    const pierPostInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 7), woodMat, 8);
    [-4.5, 4.5].forEach((px, si) => {
      [-5.2, -1.8, 1.8, 5.2].forEach((pz, zi) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.position.set(px, 0.68, pz);
        dummy.updateMatrix();
        pierPostInst.setMatrixAt(si * 4 + zi, dummy.matrix);
      });
    });
    pierPostInst.instanceMatrix.needsUpdate = true;
    pier.add(pierDeck, pierPostInst);
    group.add(pier);

    // Ocean water colliders keep player on beach & wooden pier (cannot wade into deep water)
    boxColliders.push({ minX: -54, maxX: -4.9, minZ: -54, maxZ: -36.2 });
    boxColliders.push({ minX: 4.9, maxX: 54, minZ: -54, maxZ: -36.2 });

    // --- Emerald Sea Shimmering Wave Bands (1 instanced draw call, 24 bands!) ---
    const waveCount = 24;
    const waveInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(3.4, 0.45),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58, side: THREE.DoubleSide }),
      waveCount
    );
    const waveCols = [0x99f6e4, 0x5eead4, 0xe0f2fe, 0x38bdf8];
    for (let i = 0; i < waveCount; i++) {
      const wx = -26 + (i % 12) * 4.8 + (i % 2) * 0.7;
      const wz = -38.0 - Math.floor(i / 12) * 7.5 - (i % 3) * 1.4;
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(wx, 0.08, wz);
      dummy.updateMatrix();
      waveInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(waveCols[i % waveCols.length]);
      waveInst.setColorAt(i, colTmp);
    }
    waveInst.instanceMatrix.needsUpdate = true;
    if (waveInst.instanceColor) waveInst.instanceColor.needsUpdate = true;
    group.add(waveInst);

    // --- Shallow Coral Reef Clusters peeking out of the emerald water (1 instanced draw call!) ---
    const reefSpots = [
      [-16, -40], [-9.5, -42], [9.5, -41], [17, -43],
      [-21, -48], [-11, -51], [11, -50], [21, -47],
      [14.5, -38.5], [-14.5, -38.5]
    ];
    const reefInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.15, 0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      reefSpots.length
    );
    const reefCols = [0xff6b81, 0xfb7185, 0x00b8c8, 0xfbbf24, 0xf472b6];
    reefSpots.forEach(([rx, rz], i) => {
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.set(1.2, 0.72, 1.0);
      dummy.position.set(rx, 0.35, rz);
      dummy.updateMatrix();
      reefInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(reefCols[i % reefCols.length]);
      reefInst.setColorAt(i, colTmp);
    });
    reefInst.instanceMatrix.needsUpdate = true;
    if (reefInst.instanceColor) reefInst.instanceColor.needsUpdate = true;
    group.add(reefInst);

    // --- Island Glass-Bottom Boat floating gently off the pier ---
    glassBoat = new THREE.Group();
    glassBoat.position.set(GLASS_BOAT_POS.x, 0.24, GLASS_BOAT_POS.z);
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.65, 2.2),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad })
    );
    hull.position.y = 0.25;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.22, 2.26), new THREE.MeshBasicMaterial({ color: 0xff6b81 }));
    stripe.position.y = 0.42;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.16, 2.0),
      new THREE.MeshToonMaterial({ color: 0x00b8c8, gradientMap: grad })
    );
    canopy.position.y = 1.65;
    glassBoat.add(hull, stripe, canopy);
    group.add(glassBoat);
  }

  // Shared NPC & pedestrian geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
      leg: new THREE.CylinderGeometry(0.09, 0.1, 0.66, 7),
      torso: new THREE.CylinderGeometry(0.25, 0.33, 0.8, 9),
      apron: new THREE.BoxGeometry(0.44, 0.72, 0.14),
      arm: new THREE.CapsuleGeometry(0.08, 0.3, 4, 6),
      head: new THREE.SphereGeometry(0.29, 10, 8),
      hair: new THREE.SphereGeometry(0.315, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      cap: new THREE.CylinderGeometry(0.24, 0.29, 0.14, 10),
      straw: new THREE.CylinderGeometry(0.46, 0.48, 0.08, 12),
      hachimaki: new THREE.TorusGeometry(0.29, 0.045, 6, 14),
      bun: new THREE.SphereGeometry(0.14, 7, 6),
      glasses: new THREE.BoxGeometry(0.38, 0.1, 0.08),
      ring: new THREE.RingGeometry(0.75, 0.94, 20),
      gem: new THREE.OctahedronGeometry(0.18, 0)
    };
    return CHAR_GEO;
  }

  function buildOkinawaNpcMesh(def, done) {
    const G = getCharGeo();
    const root = new THREE.Group();
    root.position.set(def.x, 0, def.z);
    root.rotation.y = def.yaw || 0;
    root.add(Toon.makeContactShadow(0.65, 0.65));

    const outfitMat = Toon.toonMat(def.outfit || 0xff6b81);
    const pantsMat = Toon.toonMat(def.pantsColor || 0x1e293b);

    const legL = new THREE.Mesh(G.leg, pantsMat);
    legL.position.set(-0.12, 0.33, 0);
    const legR = new THREE.Mesh(G.leg, pantsMat);
    legR.position.set(0.12, 0.33, 0);
    root.add(legL, legR);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 1.02;
    root.add(bodyGroup);
    const torso = new THREE.Mesh(G.torso, outfitMat);
    bodyGroup.add(torso);

    if (def.apron) {
      const apron = new THREE.Mesh(G.apron, Toon.toonMat(def.apronColor || 0xf5e6cc));
      apron.position.set(0, -0.08, 0.27);
      bodyGroup.add(apron);
    }

    const armL = new THREE.Mesh(G.arm, outfitMat);
    armL.position.set(-0.33, 0.08, 0);
    const armR = new THREE.Mesh(G.arm, outfitMat);
    armR.position.set(0.33, 0.08, 0);
    bodyGroup.add(armL, armR);

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.66;
    bodyGroup.add(headGroup);
    const head = new THREE.Mesh(G.head, Toon.toonMat(0xffe1c6));
    const hair = new THREE.Mesh(G.hair, Toon.toonMat(def.hair || 0x27272a));
    hair.position.y = 0.04;
    headGroup.add(head, hair);

    if (def.hat === 'cap') {
      const cap = new THREE.Mesh(G.cap, Toon.toonMat(0x0284c7));
      cap.position.y = 0.27;
      headGroup.add(cap);
    } else if (def.hat === 'straw') {
      const straw = new THREE.Mesh(G.straw, Toon.toonMat(0xf5d78e));
      straw.position.y = 0.24;
      headGroup.add(straw);
    } else if (def.hat === 'hachimaki') {
      const band = new THREE.Mesh(G.hachimaki, Toon.toonMat(0xf8fafc));
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.14;
      headGroup.add(band);
    } else if (def.hat === 'bun') {
      const bun = new THREE.Mesh(G.bun, Toon.toonMat(def.hair || 0x1c1917));
      bun.position.set(0, 0.26, -0.14);
      headGroup.add(bun);
    } else if (def.hat === 'glasses') {
      const gl = new THREE.Mesh(G.glasses, Toon.toonMat(0x2d2424));
      gl.position.set(0, 0.02, 0.27);
      headGroup.add(gl);
    }

    const ringColor = done ? 0x00b8c8 : (def.grade === 'C' ? 0xff6b81 : 0xf97316);
    const ringMat = new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.68 });
    const ring = new THREE.Mesh(G.ring, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    const gemMat = new THREE.MeshBasicMaterial({ color: ringColor });
    const gem = new THREE.Mesh(G.gem, gemMat);
    gem.position.y = 2.62;
    root.add(ring, gem);

    return { root, bodyGroup, headGroup, armL, armR, ringMat, gem, gemMat };
  }

  function buildPedestrians(group) {
    const G = getCharGeo();
    const routes = [
      { ax: -2.0, az: 22, bx: -2.0, bz: -16, outfit: 0xff6b81, hair: 0x1c1917, speed: 1.26 },
      { ax: 2.0, az: -16, bx: 2.0, bz: 22, outfit: 0x00b8c8, hair: 0x292524, speed: 1.24 },
      { ax: -1.4, az: -16, bx: -1.4, bz: -34, outfit: 0xf97316, hair: 0x1f1924, speed: 1.2 },
      { ax: 1.4, az: -34, bx: 1.4, bz: -16, outfit: 0x14b8a6, hair: 0x3b271c, speed: 1.22 },
      { ax: -3.4, az: 33, bx: 3.4, bz: 33, outfit: 0xfb7185, hair: 0x78350f, speed: 1.18 },
      { ax: -17.5, az: 16, bx: -17.5, bz: -12, outfit: 0x0ea5e9, hair: 0x292524, speed: 1.18 },
      { ax: -10.5, az: -29, bx: 8.5, bz: -29, outfit: 0xfacc15, hair: 0x1e293b, speed: 1.2 },
      { ax: -6.5, az: 26, bx: 6.5, bz: 26, outfit: 0x38bdf8, hair: 0x1c1917, speed: 1.22 }
    ];
    const legMat = Toon.toonMat(0x334155);
    const skinMat = Toon.toonMat(0xffe1c6);

    peds = routes.map((r, idx) => {
      const root = new THREE.Group();
      const t0 = (idx * 0.17) % 1;
      const x = r.ax + (r.bx - r.ax) * t0;
      const z = r.az + (r.bz - r.az) * t0;
      root.position.set(x, 0, z);
      root.add(Toon.makeContactShadow(0.5, 0.52));

      const legL = new THREE.Mesh(G.leg, legMat);
      legL.position.set(-0.11, 0.33, 0);
      const legR = new THREE.Mesh(G.leg, legMat);
      legR.position.set(0.11, 0.33, 0);
      const torso = new THREE.Mesh(G.torso, Toon.toonMat(r.outfit));
      torso.position.y = 1.02;
      const head = new THREE.Mesh(G.head, skinMat);
      head.position.y = 1.66;
      const hair = new THREE.Mesh(G.hair, Toon.toonMat(r.hair));
      hair.position.y = 1.7;
      root.add(legL, legR, torso, head, hair);
      group.add(root);

      return {
        root, legL, legR, x, z,
        ax: r.ax, az: r.az, bx: r.bx, bz: r.bz,
        dir: idx % 2 === 0 ? 1 : -1,
        t: t0, speed: r.speed,
        phase: idx * 1.35,
        bubbleCd: 2.0 + idx * 0.9
      };
    });
  }

  function spawnPedBubble(ped, isBump) {
    if (!bubbleLayer || labelsHidden || activeBubbles.length >= 2) return;
    const pool = isBump ? OKINAWA_BUMP_LINES : OKINAWA_PED_LINES;
    const idx = isBump ? (bumpDeckIdx++ % pool.length) : (pedDeckIdx++ % pool.length);
    const line = pool[idx];
    if (!line || activeBubbles.some((b) => b.lineId === line.id)) return;

    const el = document.createElement('div');
    el.className = 'ped-chat-bubble has-listen';
    const jpHtml = line.pronunciation
      ? buildRubyText(line.jp, line.pronunciation)
      : escHtml(line.jp);
    const koText = tKo(line.ko);

    el.innerHTML = `<div class="ped-bubble-row"><div class="ped-bubble-texts"><div class="ped-jp">${jpHtml}</div><div class="ped-ko">${escHtml(koText)}</div></div><button type="button" class="ped-listen-btn" aria-label="대사 듣기">${ico('volume')}</button></div>`;
    const btn = el.querySelector('.ped-listen-btn');
    if (btn) {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (window.KotobaSound && window.KotobaSound.playVoice) {
          window.KotobaSound.playVoice(line.audio || null, line.jp, null, 2);
        } else if (window.KotobaSound && window.KotobaSound.speakJP) {
          window.KotobaSound.speakJP(line.jp, null, 2);
        }
      });
    }
    bubbleLayer.appendChild(el);
    activeBubbles.push({ el, ped, lineId: line.id, life: 4.8 });
  }

  function clearBubbles() {
    for (const b of activeBubbles) {
      if (b.el && b.el.parentNode) b.el.parentNode.removeChild(b.el);
    }
    activeBubbles = [];
  }

  function clear(group) {
    active = false;
    labelsHidden = false;
    clearBubbles();
    if (labelLayer && labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);
    if (bubbleLayer && bubbleLayer.parentNode) bubbleLayer.parentNode.removeChild(bubbleLayer);
    labelLayer = null;
    bubbleLayer = null;
    npcs = [];
    peds = [];
    portals = [];
    shopInteractables = [];
    colliders = [];
    boxColliders = [];
    ambientPoints = null;
    glassBoat = null;
    buildStats = null;
    if (group) {
      while (group.children.length) group.remove(group.children[0]);
    }
  }

  function enter(group, fxLayer, opts) {
    clear(group);
    active = true;

    if (fxLayer) {
      labelLayer = document.createElement('div');
      labelLayer.id = 'okinawa-labels';
      labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden;';
      fxLayer.appendChild(labelLayer);

      bubbleLayer = document.createElement('div');
      bubbleLayer.id = 'okinawa-bubbles';
      bubbleLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden;';
      fxLayer.appendChild(bubbleLayer);
    }

    const grad = Toon.getToonGradient();

    // 1. Ground plane (canvas texture <= 512px)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF_X * 2, WORLD_HALF_Z * 2),
      new THREE.MeshToonMaterial({ map: makeOkinawaGroundTexture(), gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // 2. Airport Plaza, Kokusai-dori Arch, Shisa Pair, 6 Virtual Shops, Makishi Market, Palms, Shuri Gate & Beach
    buildSouthPlazaAndShisa(group, grad);
    buildShopsMarketAndFlora(group, grad);
    buildShuriGateAndBeach(group, grad);

    // 3. Drifting coral & sea-breeze light sparkles (80 particles <= 110 budget)
    const pCount = 80;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 52;
      pPos[i * 3 + 1] = 0.8 + Math.random() * 8.6;
      pPos[i * 3 + 2] = -46 + Math.random() * 92;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    ambientPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xffa6b8, size: 0.28, transparent: true, opacity: 0.78, depthWrite: false })
    );
    group.add(ambientPoints);

    // 4a. Airport Flight Return Portals & 4b. Coral Cave 12F Dungeon Pad (instanced pads & rings!)
    const padSpecs = [
      { x: AIRPORT_EXIT_OSAKA.x, z: AIRPORT_EXIT_OSAKA.z, s: 1.0, fill: 0xff6b81, ring: 0xfde047 },
      { x: AIRPORT_EXIT_SHIBUYA.x, z: AIRPORT_EXIT_SHIBUYA.z, s: 1.0, fill: 0x0284c7, ring: 0x00b8c8 },
      { x: CORAL_DUNGEON_ENTRANCE.x, z: CORAL_DUNGEON_ENTRANCE.z + 0.5, s: 0.9, fill: 0x00b8c8, ring: 0xff6b81 }
    ];
    const padDummy = new THREE.Object3D();
    const padCol = new THREE.Color();
    const padFillInst = new THREE.InstancedMesh(
      new THREE.CircleGeometry(2.1, 22),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
      padSpecs.length
    );
    const padRingInst = new THREE.InstancedMesh(
      new THREE.RingGeometry(1.9, 2.25, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
      padSpecs.length
    );
    padSpecs.forEach((ps, i) => {
      padDummy.rotation.set(-Math.PI / 2, 0, 0);
      padDummy.scale.setScalar(ps.s);
      padDummy.position.set(ps.x, 0.06, ps.z);
      padDummy.updateMatrix();
      padFillInst.setMatrixAt(i, padDummy.matrix);
      padCol.setHex(ps.fill);
      padFillInst.setColorAt(i, padCol);

      padDummy.position.set(ps.x, 0.08, ps.z);
      padDummy.updateMatrix();
      padRingInst.setMatrixAt(i, padDummy.matrix);
      padCol.setHex(ps.ring);
      padRingInst.setColorAt(i, padCol);
    });
    padFillInst.instanceMatrix.needsUpdate = true;
    padRingInst.instanceMatrix.needsUpdate = true;
    if (padFillInst.instanceColor) padFillInst.instanceColor.needsUpdate = true;
    if (padRingInst.instanceColor) padRingInst.instanceColor.needsUpdate = true;
    group.add(padFillInst, padRingInst);

    const pOsaka = {
      id: 'return_osaka_flight',
      targetZone: 'osaka',
      from: 'okinawa',
      flightTransition: true,
      x: AIRPORT_EXIT_OSAKA.x,
      z: AIRPORT_EXIT_OSAKA.z,
      r: 3.8,
      jpLabel: '航空便',
      subLabel: '비행기로 오사카 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">那覇空港 関西行き (오사카 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
      )
    };
    pOsaka.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pOsaka });
      }
    });

    const pShibuya = {
      id: 'return_shibuya_from_okinawa',
      targetZone: 'world',
      from: 'okinawa',
      flightTransition: true,
      x: AIRPORT_EXIT_SHIBUYA.x,
      z: AIRPORT_EXIT_SHIBUYA.z,
      r: 3.8,
      jpLabel: '航空便',
      subLabel: '비행기로 시부야 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">那覇空港 羽田行き (시부야 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
      )
    };
    pShibuya.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pShibuya });
      }
    });

    // 4b. Coral Cave 12F Dungeon Entrance on East Beach Cove (2 draw calls!)
    const caveBaseMat = new THREE.MeshToonMaterial({ color: 0x134e5e, gradientMap: grad });
    const coralArchMat = new THREE.MeshToonMaterial({ color: 0xff6b81, gradientMap: grad });
    const caveMouth = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 2.2), caveBaseMat);
    caveMouth.position.set(CORAL_DUNGEON_ENTRANCE.x, 0.12, CORAL_DUNGEON_ENTRANCE.z);
    const coralArchInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 2.6, 0.46), coralArchMat, 2);
    [-1.45, 1.45].forEach((ox, i) => {
      padDummy.rotation.set(0, 0, ox < 0 ? -0.1 : 0.1);
      padDummy.scale.setScalar(1);
      padDummy.position.set(CORAL_DUNGEON_ENTRANCE.x + ox, 1.3, CORAL_DUNGEON_ENTRANCE.z - 0.5);
      padDummy.updateMatrix();
      coralArchInst.setMatrixAt(i, padDummy.matrix);
    });
    coralArchInst.instanceMatrix.needsUpdate = true;
    group.add(caveMouth, coralArchInst);

    const pCoralDungeon = {
      id: 'enter_coral_dungeon',
      targetZone: 'dungeon',
      dungeonId: 'okinawa',
      from: 'okinawa',
      x: CORAL_DUNGEON_ENTRANCE.x,
      z: CORAL_DUNGEON_ENTRANCE.z,
      r: 4.0,
      jpLabel: '珊瑚洞窟',
      subLabel: '산호 동굴 (12층)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('flame')}</span><span class="nb-name">珊瑚洞窟 (산호 동굴 12F)</span><span class="nb-title">오키나와 던전 입장</span>`
      )
    };
    pCoralDungeon.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pCoralDungeon });
      }
    });
    // 4c. Cycle 318: Beach Pier Ferry return portal to Okinawa Port Road (2 draw calls -> 236 <= 250!)
    const pierRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.15, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    pierRing.rotation.x = -Math.PI / 2;
    pierRing.position.set(PIER_BOAT_EXIT.x, 0.29, PIER_BOAT_EXIT.z);
    const pierSignPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 2.4, 0.28),
      new THREE.MeshToonMaterial({ color: 0x0284c7, gradientMap: grad })
    );
    pierSignPost.position.set(PIER_BOAT_EXIT.x + 3.4, 1.35, PIER_BOAT_EXIT.z - 1.0);
    group.add(pierRing, pierSignPost);

    const pPierBoat = {
      id: 'okinawa_pier_to_road_port',
      targetZone: 'road_okinawa_port',
      from: 'okinawa',
      x: PIER_BOAT_EXIT.x,
      z: PIER_BOAT_EXIT.z,
      r: 4.4,
      jpLabel: 'フェリー',
      subLabel: '배 타고 오키나와 항구로 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('map')}</span><span class="nb-name">⛵ 那覇フェリー桟橋 (항구로 돌아가는 배)</span><span class="nb-title">배 타고 오키나와 항구 길로</span>`
      )
    };
    pPierBoat.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pPierBoat });
      }
    });
    portals.push(pOsaka, pShibuya, pCoralDungeon, pPierBoat);

    // 5. Physical Shop Counters (cycle 305 category rules — 0 extra 3D meshes!)
    const openOkinawaShop = (shopCfg) => {
      const openNow = () => {
        if (window.KotobaUI && window.KotobaUI.openShopDisplayModal) {
          window.KotobaUI.openShopDisplayModal(shopCfg, { shopOnly: true });
        }
      };
      if (window.KotobaUI && window.KotobaUI.openShopDisplayModal) {
        openNow();
      } else if (window.KotobaLazy) {
        window.KotobaLazy.load('study-ui').then(openNow).catch(() => {});
      }
    };
    const shopCounterDefs = [
      {
        id: 'ok_soba_shop', x: SOBA_COUNTER_POS.x, z: SOBA_COUNTER_POS.z,
        jpLabel: '沖縄そば', subLabel: '추라소바 가게 (오키나와 소바 주문)',
        badge: '🍜 추라소바 가게 (오키나와)', badgeSub: '음식점 · 오키나와 소바 버프',
        cfg: { id: 'ok_soba_shop', nameKo: '추라소바 가게 (오키나와)', nameJa: '美らそば屋', icon: '🍜' }
      },
      {
        id: 'ok_taco_rice_shop', x: TACORICE_COUNTER_POS.x, z: TACORICE_COUNTER_POS.z,
        jpLabel: '島食堂', subLabel: '산호 식당 (타코라이스·고야찬푸루 주문)',
        badge: '🍛 산호 식당 (오키나와)', badgeSub: '음식점 · 섬 정식 버프',
        cfg: { id: 'ok_taco_rice_shop', nameKo: '산호 식당 (오키나와)', nameJa: 'サンゴ食堂', icon: '🍛' }
      },
      {
        id: 'ok_market_shop', x: MARKET_COUNTER_POS.x, z: MARKET_COUNTER_POS.z,
        jpLabel: '市場・道具', subLabel: '마키시풍 코토바 시장 (아이템 상점)',
        badge: '🧺 마키시풍 코토바 시장', badgeSub: '아이템 상점 · 구매·판매·제작',
        cfg: { id: 'ok_market_shop', nameKo: '마키시풍 코토바 시장 (오키나와)', nameJa: '牧志風ことば市場', icon: '🧺' }
      },
      {
        id: 'ok_kariyushi_shop', x: KARIYUSHI_COUNTER_POS.x, z: KARIYUSHI_COUNTER_POS.z,
        jpLabel: 'かりゆし', subLabel: '카리유시 의상점 (옷가게)',
        badge: '🌺 카리유시 의상점 (오키나와)', badgeSub: '옷가게 · 의상 & 코스튬',
        cfg: { id: 'ok_kariyushi_shop', nameKo: '카리유시 의상점 (오키나와)', nameJa: 'かりゆし衣裳店', icon: '🌺' }
      }
    ];
    shopInteractables = shopCounterDefs.map((sd) => {
      const target = {
        id: sd.id,
        x: sd.x,
        z: sd.z,
        r: 3.4,
        jpLabel: sd.jpLabel,
        subLabel: sd.subLabel,
        labelEl: makeLabel(
          'world-marker interactive-marker shop-door-badge',
          `<span class="nb-name">${sd.badge}</span><span class="nb-title">${sd.badgeSub}</span>`
        ),
        onInteract: () => openOkinawaShop(sd.cfg)
      };
      target.labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'zone_interact', target });
        }
      });
      return target;
    });

    // 5b. Phase 6: Sapporo Airport Counter interactable at Naha Airport Gate (0 extra 3D meshes!)
    const sapporoUnlockedNow = !!(window.KotobaStudy && window.KotobaStudy.isZoneUnlocked
      && window.KotobaStudy.isZoneUnlocked('sapporo'));
    const sapporoCounterTarget = {
      id: 'ok_sapporo_airport_counter',
      x: SAPPORO_AIRPORT_POS.x,
      z: SAPPORO_AIRPORT_POS.z,
      r: 3.8,
      jpLabel: '新千歳便',
      subLabel: sapporoUnlockedNow ? '삿포로 빠른 이동' : '삿포로행 비행기 표 사기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        sapporoUnlockedNow
          ? `<span class="nb-ico">${ico('door')}</span><span class="nb-name">札幌行き 航空便 (삿포로 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
          : `<span class="nb-ico">${ico('door')}</span><span class="nb-name">那覇空港カウンター (삿포로행 비행기 표 사기)</span><span class="nb-title">해금 퀘스트</span>`
      ),
      onInteract: () => {
        if (window.KotobaGame && window.KotobaGame.triggerSapporoAirport) {
          window.KotobaGame.triggerSapporoAirport();
        }
      }
    };
    sapporoCounterTarget.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: sapporoCounterTarget });
      }
    });
    shopInteractables.push(sapporoCounterTarget);

    // 6. 12 Okinawa NPCs
    npcs = OKINAWA_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const model = buildOkinawaNpcMesh(def, done);
      group.add(model.root);
      colliders.push({ x: def.x, z: def.z, r: 0.72 });
      const labelEl = makeLabel(
        'world-marker npc-bubble interactive-marker' + (done ? ' done' : ''),
        `<span class="nb-name">${def.name} (${def.role})${done ? ' ✓' : ''}</span><span class="nb-title">${def.titleKo}</span>`
      );
      const entry = {
        ...def,
        done,
        phase: idx * 1.07,
        model,
        labelEl
      };
      labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'zone_npc', npc: entry });
        }
      });
      return entry;
    });

    // 7. 8 Strolling Okinawa Pedestrians
    buildPedestrians(group);

    // Compute exact mesh/instancedMesh draw-call metrics
    let meshCount = 0;
    let instancedCount = 0;
    let pointsCount = 0;
    if (group && group.traverse) {
      group.traverse((obj) => {
        if (obj.isInstancedMesh) instancedCount++;
        else if (obj.isMesh) meshCount++;
        else if (obj.isPoints) pointsCount++;
      });
    }
    buildStats = {
      meshCount,
      instancedCount,
      pointsCount,
      approxDrawCalls: meshCount + instancedCount + pointsCount,
      npcCount: npcs.length,
      pedCount: peds.length,
      pedLineCount: OKINAWA_PED_LINES.length,
      bumpLineCount: OKINAWA_BUMP_LINES.length,
      shopCount: OKINAWA_SHOPS.length,
      particleCount: pCount,
      glbBytes: 0,
      maxTexturePx: 512
    };

    const sp = spawnFor(opts && opts.from);
    return {
      spawnPos: { x: sp.x, z: sp.z },
      spawnYaw: sp.yaw
    };
  }

  function resolveCollision(nx, nz) {
    let x = Math.max(PLAY_MIN_X, Math.min(PLAY_MAX_X, nx));
    let z = Math.max(PLAY_MIN_Z, Math.min(PLAY_MAX_Z, nz));

    for (const b of boxColliders) {
      if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) {
        const dxMin = Math.abs(x - b.minX);
        const dxMax = Math.abs(b.maxX - x);
        const dzMin = Math.abs(z - b.minZ);
        const dzMax = Math.abs(b.maxZ - z);
        const m = Math.min(dxMin, dxMax, dzMin, dzMax);
        if (m === dxMin) x = b.minX;
        else if (m === dxMax) x = b.maxX;
        else if (m === dzMin) z = b.minZ;
        else z = b.maxZ;
      }
    }

    for (const c of colliders) {
      const dx = x - c.x;
      const dz = z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r && d > 0.001) {
        x = c.x + (dx / d) * c.r;
        z = c.z + (dz / d) * c.r;
      }
    }

    x = Math.max(PLAY_MIN_X, Math.min(PLAY_MAX_X, x));
    z = Math.max(PLAY_MIN_Z, Math.min(PLAY_MAX_Z, z));
    return { x, z };
  }

  function refreshCompletionStates(study) {
    for (const n of npcs) {
      const done = isNpcDone(n, study);
      n.done = done;
      const col = done ? 0x00b8c8 : (n.grade === 'C' ? 0xff6b81 : 0xf97316);
      if (n.model && n.model.ringMat) n.model.ringMat.color.setHex(col);
      if (n.model && n.model.gemMat) n.model.gemMat.color.setHex(col);
      if (n.labelEl) {
        n.labelEl.classList.toggle('done', done);
        n.labelEl.innerHTML = `<span class="nb-name">${n.name} (${n.role})${done ? ' ✓' : ''}</span><span class="nb-title">${n.titleKo}</span>`;
      }
    }
    const spCounter = shopInteractables.find((s) => s.id === 'ok_sapporo_airport_counter');
    if (spCounter) {
      const S = study || window.KotobaStudy;
      const unlocked = !!(S && S.isZoneUnlocked && S.isZoneUnlocked('sapporo'));
      spCounter.subLabel = unlocked ? '삿포로 빠른 이동' : '삿포로행 비행기 표 사기';
      if (spCounter.labelEl) {
        spCounter.labelEl.innerHTML = unlocked
          ? `<span class="nb-ico">${ico('door')}</span><span class="nb-name">札幌行き 航空便 (삿포로 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
          : `<span class="nb-ico">${ico('door')}</span><span class="nb-name">那覇空港カウンター (삿포로행 비행기 표 사기)</span><span class="nb-title">해금 퀘스트</span>`;
      }
    }
  }

  function hideLabels() {
    labelsHidden = true;
    clearBubbles();
    if (labelLayer) labelLayer.style.display = 'none';
  }

  function showLabels() {
    labelsHidden = false;
    if (labelLayer) labelLayer.style.display = '';
  }

  function drawMinimap(ctx, w, h, player, camYaw) {
    if (!active) return;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.clip();

    if (minimapCanvas) {
      ctx.drawImage(minimapCanvas, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#d8c9ae';
      ctx.fillRect(0, 0, w, h);
    }

    const toMx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * w;
    const toMz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * h;

    // Shop footprints
    ctx.fillStyle = 'rgba(255, 107, 129, 0.72)';
    for (const sh of OKINAWA_SHOPS) {
      const rx = toMx(sh.x - sh.w / 2);
      const rz = toMz(sh.z - sh.d / 2);
      const rw = (sh.w / (WORLD_HALF_X * 2)) * w;
      const rd = (sh.d / (WORLD_HALF_Z * 2)) * h;
      ctx.fillRect(rx, rz, rw, rd);
    }

    // Portals (dungeon turquoise, Osaka coral, Shibuya blue)
    for (const p of portals) {
      ctx.fillStyle = p.id === 'enter_coral_dungeon' ? '#00b8c8'
        : (p.id === 'return_osaka_flight' ? '#ff6b81' : '#0284c7');
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMx(p.x), toMz(p.z), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 12 NPC dots
    for (const n of npcs) {
      ctx.fillStyle = n.done ? '#00b8c8' : (n.grade === 'C' ? '#ff6b81' : '#f97316');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(toMx(n.x), toMz(n.z), 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Player arrow
    const px = toMx(player.x);
    const pz = toMz(player.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-camYaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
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

  function update(dt, time, player, petPos, projectToScreen) {
    if (!active) return { nearest: null };

    // 1. Drifting sea-breeze sparkles & gentle glass-bottom boat bobbing
    if (ambientPoints) {
      const arr = ambientPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(time * 0.75 + i) * 0.24 * dt;
        arr[i + 1] += 0.24 * dt;
        if (arr[i + 1] > 9.8) {
          arr[i + 1] = 0.7 + Math.random() * 1.4;
          arr[i] = (Math.random() - 0.5) * 50;
          arr[i + 2] = -46 + Math.random() * 92;
        }
      }
      ambientPoints.geometry.attributes.position.needsUpdate = true;
    }
    if (glassBoat) {
      glassBoat.position.y = 0.24 + Math.sin(time * 1.7) * 0.09;
      glassBoat.position.x = GLASS_BOAT_POS.x + Math.sin(time * 0.22) * 3.0;
    }

    let nearest = null;
    let bestD = 4.6;

    // 2. Portals (airport fast-travel & Coral Cave dungeon entrance)
    for (const p of portals) {
      const d = Math.hypot(player.x - p.x, player.z - p.z);
      const sp = projectToScreen(new THREE.Vector3(p.x, 2.3, p.z));
      if (!labelsHidden && sp.visible && d < 36) {
        p.labelEl.style.display = 'flex';
        p.labelEl.style.left = sp.x + 'px';
        p.labelEl.style.top = sp.y + 'px';
      } else {
        p.labelEl.style.display = 'none';
      }
      if (d < p.r && d < bestD) {
        bestD = d;
        nearest = { kind: 'zone_portal', portal: p, jpLabel: p.jpLabel, subLabel: p.subLabel };
      }
    }

    // 2b. Physical shop counters (food / market / clothing)
    for (const s of shopInteractables) {
      const d = Math.hypot(player.x - s.x, player.z - s.z);
      const sp = projectToScreen(new THREE.Vector3(s.x, 2.75, s.z));
      if (!labelsHidden && sp.visible && d < 24) {
        s.labelEl.style.display = 'flex';
        s.labelEl.style.left = sp.x + 'px';
        s.labelEl.style.top = sp.y + 'px';
      } else {
        s.labelEl.style.display = 'none';
      }
      if (d < s.r && d < bestD) {
        bestD = d;
        nearest = { kind: 'zone_interact', target: s, jpLabel: s.jpLabel, subLabel: s.subLabel };
      }
    }

    // 3. 12 Okinawa NPCs idle animation, wave, and label projection
    for (const n of npcs) {
      const m = n.model;
      const dx = player.x - n.x;
      const dz = player.z - n.z;
      const d = Math.hypot(dx, dz);
      const t = time + n.phase;
      m.bodyGroup.position.y = 1.02 + Math.sin(t * 2.4) * 0.024;
      m.headGroup.rotation.y = Math.sin(t * 0.7) * 0.18;
      if (d < 6.0) {
        m.armR.rotation.z = -1.95 + Math.sin(time * 6.5 + n.phase) * 0.3;
        m.root.rotation.y = Math.atan2(dx, dz);
      } else {
        m.armR.rotation.z = -0.14;
        m.root.rotation.y = n.yaw || 0;
      }
      m.gem.position.y = 2.62 + Math.sin(t * 3.0) * 0.11;
      m.gem.rotation.y = t * 1.4;

      const sp = projectToScreen(new THREE.Vector3(n.x, 2.55, n.z));
      if (!labelsHidden && sp.visible && d < 28) {
        n.labelEl.style.display = 'flex';
        n.labelEl.style.left = sp.x + 'px';
        n.labelEl.style.top = sp.y + 'px';
      } else {
        n.labelEl.style.display = 'none';
      }
      if (d < 3.6 && d < bestD) {
        bestD = d;
        nearest = { kind: 'zone_npc', npc: n, jpLabel: '会話', subLabel: `${n.name} (${n.role})` };
      }
    }

    // 4. Strolling Okinawa pedestrians + dedicated island speech bubbles
    for (const p of peds) {
      const segLen = Math.max(1, Math.hypot(p.bx - p.ax, p.bz - p.az));
      p.t += (p.dir * p.speed * dt) / segLen;
      if (p.t >= 1) { p.t = 1; p.dir = -1; }
      else if (p.t <= 0) { p.t = 0; p.dir = 1; }
      const nx = p.ax + (p.bx - p.ax) * p.t;
      const nz = p.az + (p.bz - p.az) * p.t;
      const vx = nx - p.x;
      const vz = nz - p.z;
      p.x = nx;
      p.z = nz;
      p.root.position.set(p.x, 0, p.z);
      if (Math.hypot(vx, vz) > 0.0001) p.root.rotation.y = Math.atan2(vx, vz);
      const sw = Math.sin(time * 6.0 + p.phase) * 0.38;
      p.legL.rotation.x = sw;
      p.legR.rotation.x = -sw;

      p.bubbleCd -= dt;
      const dp = Math.hypot(player.x - p.x, player.z - p.z);
      if (p.bubbleCd <= 0 && dp < 7.2) {
        spawnPedBubble(p, dp < 1.7);
        p.bubbleCd = 7.5 + Math.random() * 4.0;
      }
    }

    // 5. Project active speech bubbles
    for (let i = activeBubbles.length - 1; i >= 0; i--) {
      const b = activeBubbles[i];
      b.life -= dt;
      if (b.life <= 0 || labelsHidden) {
        if (b.el && b.el.parentNode) b.el.parentNode.removeChild(b.el);
        activeBubbles.splice(i, 1);
        continue;
      }
      const sp = projectToScreen(new THREE.Vector3(b.ped.x, 2.35, b.ped.z));
      if (sp.visible) {
        b.el.style.display = 'block';
        b.el.style.left = sp.x + 'px';
        b.el.style.top = sp.y + 'px';
      } else {
        b.el.style.display = 'none';
      }
    }

    return { nearest };
  }

  function getMapOverview() {
    if (!active) return null;
    return {
      titleKo: '오키나와 국제거리 · 산호해변 지도',
      subtitleKo: '국제거리 · 슈리성 붉은 문 · 산호 잔교 · 산호 동굴 던전',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#d8c9ae',
      rects: OKINAWA_SHOPS.map((sh) => ({
        x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(255, 107, 129, 0.75)'
      })),
      landmarks: [
        { x: BEACH_PIER_POS.x, z: BEACH_PIER_POS.z, label: '에메랄드 해변 · 산호 잔교', kind: 'landmark', color: '#06b6d4' },
        { x: CORAL_DUNGEON_ENTRANCE.x, z: CORAL_DUNGEON_ENTRANCE.z, label: '산호 동굴 던전', kind: 'dungeon', color: '#00b8c8' },
        { x: SHURI_GATE_POS.x, z: SHURI_GATE_POS.z, label: '슈리성 붉은 문', kind: 'landmark', color: '#dc2626' },
        { x: MAKISHI_MARKET_POS.x, z: MAKISHI_MARKET_POS.z, label: '마키시 시장', kind: 'landmark', color: '#f97316' },
        { x: KOKUSAI_ARCH_POS.x, z: KOKUSAI_ARCH_POS.z, label: '국제거리 입구', kind: 'landmark', color: '#ec4899' },
        ...portals.filter((p) => p.id !== 'enter_coral_dungeon').map((p) => ({
          x: p.x, z: p.z,
          label: p.id === 'return_osaka_flight' ? '오사카행 항공편'
            : p.id === 'return_shibuya_flight' ? '시부야행 항공편'
            : p.id === 'okinawa_sapporo_airport' ? '삿포로행 공항 카운터'
            : p.id === 'okinawa_pier_to_road_port' ? '항구 페리 선착장'
            : (p.subLabel || '포털'),
          kind: 'portal',
          color: p.id === 'return_osaka_flight' ? '#ff6b81' : '#0284c7'
        }))
      ],
      npcs: npcs.map((n) => ({
        x: n.x, z: n.z, name: n.name, role: n.role, done: !!n.done,
        color: n.done ? '#00b8c8' : (n.grade === 'C' ? '#ff6b81' : '#f97316')
      })),
      legend: [
        { label: '산호 던전', color: '#00b8c8' },
        { label: '공항·선착장', color: '#0284c7' },
        { label: '오키나와 명소', color: '#dc2626' },
        { label: '미완료 NPC', color: '#ff6b81' },
        { label: '완료 NPC', color: '#00b8c8' }
      ]
    };
  }

  window.ShibuyaOkinawa = {
    enter,
    clear,
    update,
    drawMinimap,
    getMapOverview,
    resolveCollision,
    refreshCompletionStates,
    getCompletedNpcCount,
    hideLabels,
    showLabels,
    CORAL_DUNGEON_ENTRANCE,
    CORAL_DUNGEON_RETURN,
    PIER_BOAT_EXIT,
    SAPPORO_AIRPORT_POS,
    spawnFor,
    // Airport Flight Ticket unlock quest APIs (also stub-testable)
    FLIGHT_TICKET_LESSON,
    isOkinawaUnlocked,
    getFlightQuestStatus,
    completeFlightUnlock,
    isActive: () => active,
    getStats: () => (buildStats ? { ...buildStats } : null),
    getMetadata: () => ({
      entrySpawn: { ...ENTRY_SPAWN },
      exitPortal: { ...AIRPORT_EXIT_OSAKA },
      exitPortalShibuya: { ...AIRPORT_EXIT_SHIBUYA },
      coralDungeonEntrance: { ...CORAL_DUNGEON_ENTRANCE },
      coralDungeonReturn: { ...CORAL_DUNGEON_RETURN },
      bounds: { minX: PLAY_MIN_X, maxX: PLAY_MAX_X, minZ: PLAY_MIN_Z, maxZ: PLAY_MAX_Z },
      landmarks: {
        kokusaiArch: { ...KOKUSAI_ARCH_POS },
        shisaLeft: { ...SHISA_LEFT_POS },
        shisaRight: { ...SHISA_RIGHT_POS },
        shuriGate: { ...SHURI_GATE_POS },
        makishiMarket: { ...MAKISHI_MARKET_POS },
        beachPier: { ...BEACH_PIER_POS },
        glassBoat: { ...GLASS_BOAT_POS }
      },
      shops: OKINAWA_SHOPS.map((s) => ({ id: s.id, signJa: s.signJa, signSub: s.signSub })),
      foodShopIds: ['ok_soba_shop', 'ok_taco_rice_shop'],
      itemShopIds: ['ok_market_shop'],
      clothingShopIds: ['ok_kariyushi_shop'],
      dungeonImplemented: true,
      npcs: OKINAWA_NPCS.map((n) => ({
        id: n.id, grade: n.grade, name: n.name, role: n.role, titleKo: n.titleKo,
        x: n.x, z: n.z,
        type: n.type, refId: n.refId, speakerMap: n.speakerMap || null,
        customLesson: n.customLesson || null
      })),
      flightQuestLesson: FLIGHT_TICKET_LESSON,
      pedLines: OKINAWA_PED_LINES.slice(),
      bumpLines: OKINAWA_BUMP_LINES.slice()
    })
  };
})();
