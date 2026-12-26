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
//   - Cycle 375: east Tsuboya yachimun pottery street (noborigama kiln
//     plaza, Sakaemachi-motif market stalls, giant shisa) — playable x to 56
//   - 15 Okinawa NPCs (11 dedicated lessons: travel expressions, food ordering, market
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

  const WORLD_HALF_X = 70; // cycle 375: Tsuboya east expansion
  const WORLD_HALF_Z = 76;
  const PLAY_MIN_X = -56; // cycle 460: Heiwa-dori west expansion
  const PLAY_MAX_X = 56; // cycle 375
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
  const TSUBOYA_POS = { x: 41, z: 4 };
  const NOBORIGAMA_POS = { x: 50, z: 35 };
  const HEIWA_POS = { x: -41, z: 4 }; // cycle 460
  const NAMINOUE_POS = { x: -47, z: -32 }; // cycle 460
  const TOMARI_POS = { x: -47, z: 35 }; // cycle 460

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
    },
    ok_lesson_yachimun_kiln: {
      id: 'ok_lesson_yachimun_kiln',
      completionKind: 'zoneLessons',
      title: '츠보야 도자기 거리: 오키나와 말 「あちさん」과 야치문',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_yachimun_kiln_t1.mp3',
        'assets/audio/okinawa/ok_lesson_yachimun_kiln_t2.mp3',
        'assets/audio/okinawa/ok_lesson_yachimun_kiln_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '도자기 장인',
          text: 'はいさい！壺屋の登り窯だよ。窯の中はあちさん、あちさん！',
          pronunciation: 'はいさい！つぼやののぼりがまだよ。かまのなかはあちさん、あちさん！',
          translation: '하이사이! 츠보야의 오름가마예요. 가마 안은 뜨거워요, 뜨거워!'
        },
        {
          speaker: '여행객',
          text: 'やちむんはどうやって作りますか？',
          pronunciation: 'やちむんはどうやってつくりますか？',
          translation: '야치문(도자기)은 어떻게 만드나요?'
        },
        {
          speaker: '도자기 장인',
          text: '土をこねて、形を作って、窯で焼くんだ。焼き上がりが楽しみだね！',
          pronunciation: 'つちをこねて、かたちをつくって、かまでやくんだ。やきあがりがたのしみだね！',
          translation: '흙을 반죽해서 모양을 만들고 가마에서 구워요. 구워져 나오는 게 기대돼요!'
        }
      ],
      grammarPoints: [
        {
          rule: '오키나와 말 vs 표준어: あちさん = 熱い',
          explanation: '「あちさん」은 오키나와 말로 표준어 「熱い(뜨겁다)」에 해당합니다. 가마 앞처럼 뜨거운 곳에서 자주 씁니다.'
        },
        {
          rule: 'やちむん (오키나와 말)',
          explanation: '「やちむん」은 오키나와 말로 「焼き物(도자기)」를 뜻하며, 츠보야는 도자기 거리로 유명합니다.'
        }
      ],
      vocab: [
        { word: '登り窯', reading: 'のぼりがま', meaning: '오름가마 (비탈에 만든 도자기 가마)' },
        { word: '窯', reading: 'かま', meaning: '가마' },
        { word: '焼く', reading: 'やく', meaning: '굽다' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 장인이 말한 오키나와 말 「あちさん」과 같은 뜻의 표준어는?',
          options: ['熱い', '寒い', '甘い', '重い'],
          answer: '熱い',
          explanation: '오키나와 말 「あちさん」은 표준어 「熱い(뜨겁다)」에 해당합니다.\n주요 단어\n・あちさん: 뜨겁다 (표준어: 熱い)\n・登り窯(のぼりがま): 오름가마\n・焼く(やく): 굽다'
        }
      ]
    },
    ok_lesson_sakaemachi_alley: {
      id: 'ok_lesson_sakaemachi_alley',
      completionKind: 'zoneLessons',
      title: '사카에마치 시장 골목: 오키나와 말 「まーさん」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_sakaemachi_alley_t1.mp3',
        'assets/audio/okinawa/ok_lesson_sakaemachi_alley_t2.mp3',
        'assets/audio/okinawa/ok_lesson_sakaemachi_alley_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '골목 상인',
          text: 'いらっしゃい！栄町の横丁は、島の台所みたいな場所だよ。',
          pronunciation: 'いらっしゃい！さかえまちのよこちょうは、しまのだいどころみたいなばしょだよ。',
          translation: '어서 오세요! 사카에마치 골목은 섬의 부엌 같은 곳이에요.'
        },
        {
          speaker: '손님',
          text: 'このゴーヤーは苦くないですか？',
          pronunciation: 'このゴーヤーはにがくないですか？',
          translation: '이 고야(여주)는 쓰지 않나요?'
        },
        {
          speaker: '골목 상인',
          text: '炒めるとまーさんよ。島豆腐と一緒にどうぞ！',
          pronunciation: 'いためるとまーさんよ。しまどうふといっしょにどうぞ！',
          translation: '볶으면 맛있어요. 섬 두부와 함께 드셔 보세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '오키나와 말 vs 표준어: まーさん = おいしい',
          explanation: '「まーさん」은 오키나와 말로 표준어 「おいしい(맛있다)」에 해당합니다. 음식을 칭찬할 때 씁니다.'
        },
        {
          rule: '横丁 (よこちょう)',
          explanation: '「横丁」는 큰길에서 갈라진 좁은 골목을 뜻하며, 시장 골목 이름에 자주 쓰입니다.'
        }
      ],
      vocab: [
        { word: '横丁', reading: 'よこちょう', meaning: '골목' },
        { word: '台所', reading: 'だいどころ', meaning: '부엌' },
        { word: '炒める', reading: 'いためる', meaning: '볶다' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 상인이 말한 오키나와 말 「まーさん」의 표준어 뜻은?',
          options: ['おいしい', 'にがい', 'からい', 'すっぱい'],
          answer: 'おいしい',
          explanation: '오키나와 말 「まーさん」은 표준어 「おいしい(맛있다)」에 해당합니다.\n주요 단어\n・まーさん: 맛있다 (표준어: おいしい)\n・横丁(よこちょう): 골목\n・炒める(いためる): 볶다'
        }
      ]
    },
    ok_lesson_shisa_monster: {
      id: 'ok_lesson_shisa_monster',
      completionKind: 'zoneLessons',
      title: '몬스터 단어 대결: 츠보야 거리의 시사',
      category: 'monster',
      level: 1,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_shisa_monster_t1.mp3',
        'assets/audio/okinawa/ok_lesson_shisa_monster_t2.mp3',
        'assets/audio/okinawa/ok_lesson_shisa_monster_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '시사',
          text: 'がおー。俺は壺屋通りのシーサー。家を守るのが仕事だ。',
          pronunciation: 'がおー。おれはつぼやどおりのシーサー。いえをまもるのがしごとだ。',
          translation: '크앙. 나는 츠보야 거리의 시사. 집을 지키는 게 내 일이야.'
        },
        {
          speaker: '여행객',
          text: '写真を撮ってもいい？',
          pronunciation: 'しゃしんをとってもいい？',
          translation: '사진 찍어도 돼?'
        },
        {
          speaker: '시사',
          text: 'いいよ。口を開けた俺は福を招き、閉じた相方は災いを防ぐんだ。',
          pronunciation: 'いいよ。くちをあけたおれはふくをまねき、とじたあいかたはわざわいをふせぐんだ。',
          translation: '좋아. 입을 벌린 나는 복을 부르고, 입을 다문 짝은 재앙을 막아 줘.'
        }
      ],
      grammarPoints: [
        {
          rule: '守る (まもる)',
          explanation: '「守る」는 지키다, 보호하다는 뜻으로, 시사는 집과 사람을 지키는 수호신입니다.'
        },
        {
          rule: '招く와 防ぐ의 짝',
          explanation: '입을 벌린 시사는 「福を招く(복을 부르다)」, 입을 다문 시사는 「災いを防ぐ(재앙을 막다)」 역할을 합니다.'
        }
      ],
      vocab: [
        { word: '守る', reading: 'まもる', meaning: '지키다' },
        { word: '福', reading: 'ふく', meaning: '복' },
        { word: '災い', reading: 'わざわい', meaning: '재앙' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 시사가 말한 「守る」의 뜻으로 맞는 것은?',
          options: ['守る', '焼く', '炒める', '渡る'],
          answer: '守る',
          explanation: '「守る(まもる)」는 지키다, 보호하다는 뜻입니다.\n주요 단어\n・守る(まもる): 지키다\n・福(ふく): 복\n・災い(わざわい): 재앙'
        }
      ]
    }
    ,
    ok_lesson_heiwa_kijimuna: {
      id: 'ok_lesson_heiwa_kijimuna',
      completionKind: 'zoneLessons',
      title: '몬스터 단어 대결: 헤이와도리의 키지무나',
      category: 'monster',
      level: 1,
      audioFiles: [
        'assets/audio/okinawa/ok_lesson_heiwa_kijimuna_t1.mp3',
        'assets/audio/okinawa/ok_lesson_heiwa_kijimuna_t2.mp3',
        'assets/audio/okinawa/ok_lesson_heiwa_kijimuna_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '키지무나',
          text: 'はいさい！泊の港は魚が新鮮でまーさんよ。',
          pronunciation: 'はいさい！とまりのみなとはさかながしんせんでまーさんよ。',
          translation: '하이사이! 토마리 항구는 생선이 신선하고 맛있어.'
        },
        {
          speaker: '여행객',
          text: '平和通りでお土産も買いたいな。',
          pronunciation: 'へいわどおりでおみやげもかいたいな。',
          translation: '헤이와도리에서 기념품도 사고 싶어.'
        },
        {
          speaker: '키지무나',
          text: '「港」は船が出入りする場所さあ。朝の市場は活気があるよ。',
          pronunciation: '「みなと」はふねがでいりするばしょさあ。あさのいちばはかっきがあるよ。',
          translation: '「港」는 배가 드나드는 장소야. 아침 시장은 활기가 넘쳐.'
        }
      ],
      grammarPoints: [
        {
          rule: '港 (みなと)',
          explanation: '「港」는 배가 드나드는 항구를 뜻하며, 토마리 어시장은 나하의 대표적인 항구 시장입니다.'
        },
        {
          rule: '活気 (かっき)',
          explanation: '「活気」는 활기, 생기를 뜻하며 「活気がある」는 활기가 넘친다는 표현입니다.'
        }
      ],
      vocab: [
        { word: '港', reading: 'みなと', meaning: '항구' },
        { word: '魚', reading: 'さかな', meaning: '생선' },
        { word: '活気', reading: 'かっき', meaning: '활기' }
      ],
      quiz: [
        {
          question: '키지무나가 말한 항구를 뜻하는 단어는?',
          options: ['港', '焼く', '炒める', '渡る'],
          answer: '港',
          explanation: '「港(みなと)」는 배가 드나드는 항구입니다.\n주요 단어\n・港(みなと): 항구\n・魚(さかな): 생선\n・活気(かっき): 활기'
        }
      ]
    }
  };

  // 16 Okinawa NPCs (cycle 464: Heiwa kijimuna): 11 C-grade (dedicated Okinawa travel/food/market/diving/dialect lessons)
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
    },
    {
      id: 'ok_pottery_artisan',
      grade: 'C',
      name: '사치코',
      role: '도자기 장인',
      titleKo: '츠보야 오름가마 광장 · あちさん·야치문',
      x: 44.6, z: 34.0, yaw: Math.PI / 2,
      outfit: 0xc96f4a, apronColor: 0x334155, pantsColor: 0x1e293b, hair: 0x292524,
      apron: true, hat: 'bun',
      type: 'zone_custom',
      refId: 'ok_lesson_yachimun_kiln',
      customLesson: CUSTOM_LESSONS.ok_lesson_yachimun_kiln
    },
    {
      id: 'ok_alley_merchant',
      grade: 'C',
      name: '겐타',
      role: '골목 상인',
      titleKo: '사카에마치 시장 골목 · まーさん',
      x: 44.7, z: 5.0, yaw: Math.PI / 2,
      outfit: 0x14b8a6, apronColor: 0xfde047, pantsColor: 0x1e293b, hair: 0x18181b,
      apron: true, hat: 'hachimaki',
      type: 'zone_custom',
      refId: 'ok_lesson_sakaemachi_alley',
      customLesson: CUSTOM_LESSONS.ok_lesson_sakaemachi_alley
    },
    {
      id: 'ok_shisa_guardian',
      monsterForm: 'shisa',
      grade: 'C',
      name: '시사',
      role: '시사',
      titleKo: '츠보야 거리 해변 끝 몬스터 · 단어 대결',
      x: 41.0, z: -28.5, yaw: 0,
      outfit: 0xc96f4a, apronColor: 0xdc2626, pantsColor: 0xf59e0b, hair: 0x8a4b2a,
      apron: false, hat: null,
      type: 'zone_custom',
      refId: 'ok_lesson_shisa_monster',
      customLesson: CUSTOM_LESSONS.ok_lesson_shisa_monster
    },
    {
      id: 'ok_heiwa_kijimuna',
      monsterForm: 'kijimuna',
      grade: 'C',
      name: '키지무나',
      role: '키지무나',
      titleKo: '헤이와도리 몬스터 · 단어 대결',
      x: -41.0, z: 32.0, yaw: Math.PI,
      outfit: 0x16a34a, apronColor: 0xfde047, pantsColor: 0x14532d, hair: 0xdc2626,
      apron: false, hat: null,
      type: 'zone_custom',
      refId: 'ok_lesson_heiwa_kijimuna',
      customLesson: CUSTOM_LESSONS.ok_lesson_heiwa_kijimuna
    },
    // Cycle 377: shonen-manga-motif quote NPCs (transformed lines, fictional characters)
    {
      id: 'ok_quote_limit_fighter',
      grade: 'A',
      name: '타케',
      role: '한계를 넘는 무술가',
      titleKo: '츠보야 거리 명대사 · 한계 돌파',
      x: 40.3, z: 17, yaw: Math.PI / 2,
      outfit: 0xf97316, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x18181b,
      apron: false, hat: 'hachimaki',
      type: 'anime',
      refId: 'aq-village-ok-01'
    },
    {
      id: 'ok_quote_protect_heart',
      grade: 'A',
      name: '린',
      role: '지키는 마음의 전사',
      titleKo: '츠보야 거리 명대사 · 지키는 마음',
      x: 43.7, z: -17, yaw: -Math.PI / 2,
      outfit: 0x14b8a6, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x3b271c,
      apron: false, hat: 'bun',
      type: 'anime',
      refId: 'aq-village-ok-02'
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
  // Cycle 334: Instanced character pools (12 NPCs, 9 pedestrians)
  let npcInst = null;
  let pedInst = null;
  let _animDummy = null;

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
    if (npcDef.type === 'anime') {
      return Array.isArray(c.quotes) && c.quotes.includes(npcDef.refId);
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

  // Procedural BufferGeometry builder (merges static geometry per material -> low draw calls,
  // 100% compatible with three.min.js bundle and Node stub tests).
  function createGeoBuilder() {
    const pos = [];
    const norm = [];
    const uv = [];

    function pushVert(x, y, z, nx, ny, nz, u, v) {
      pos.push(x, y, z);
      norm.push(nx, ny, nz);
      uv.push(u, v);
    }

    function tri(ax, ay, az, bx, by, bz, cx, cy, cz, ua, va, ub, vb, uc, vc) {
      const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
      const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      pushVert(ax, ay, az, nx, ny, nz, ua || 0, va || 0);
      pushVert(bx, by, bz, nx, ny, nz, ub || 0, vb || 0);
      pushVert(cx, cy, cz, nx, ny, nz, uc || 0, vc || 0);
    }

    function quad(p0, p1, p2, p3, u0, v0, u1, v1) {
      const a0 = u0 || 0, b0 = v0 || 0, a1 = u1 !== undefined ? u1 : 1, b1 = v1 !== undefined ? v1 : 1;
      tri(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], a0, b0, a1, b0, a1, b1);
      tri(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], a0, b0, a1, b1, a0, b1);
    }

    function makeXform(cx, cy, cz, rx, ry, rz) {
      const cX = Math.cos(rx || 0), sX = Math.sin(rx || 0);
      const cY = Math.cos(ry || 0), sY = Math.sin(ry || 0);
      const cZ = Math.cos(rz || 0), sZ = Math.sin(rz || 0);
      return {
        pt(x, y, z) {
          const y1 = y * cX - z * sX, z1 = y * sX + z * cX;
          const x2 = x * cY + z1 * sY, z2 = -x * sY + z1 * cY;
          const x3 = x2 * cZ - y1 * sZ, y3 = x2 * sZ + y1 * cZ;
          return [cx + x3, cy + y3, cz + z2];
        },
        dir(x, y, z) {
          const y1 = y * cX - z * sX, z1 = y * sX + z * cX;
          const x2 = x * cY + z1 * sY, z2 = -x * sY + z1 * cY;
          const x3 = x2 * cZ - y1 * sZ, y3 = x2 * sZ + y1 * cZ;
          const l = Math.hypot(x3, y3, z2) || 1;
          return [x3 / l, y3 / l, z2 / l];
        }
      };
    }

    function box(cx, cy, cz, w, h, d, rx, ry, rz, uvScale) {
      const xf = makeXform(cx, cy, cz, rx, ry, rz);
      const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
      const us = uvScale || 0.25;
      const v = [
        xf.pt(-hx, -hy, hz), xf.pt(hx, -hy, hz), xf.pt(hx, hy, hz), xf.pt(-hx, hy, hz),
        xf.pt(hx, -hy, -hz), xf.pt(-hx, -hy, -hz), xf.pt(-hx, hy, -hz), xf.pt(hx, hy, -hz)
      ];
      quad(v[0], v[1], v[2], v[3], 0, 0, w * us, h * us);
      quad(v[4], v[5], v[6], v[7], 0, 0, w * us, h * us);
      quad(v[1], v[4], v[7], v[2], 0, 0, d * us, h * us);
      quad(v[5], v[0], v[3], v[6], 0, 0, d * us, h * us);
      quad(v[3], v[2], v[7], v[6], 0, 0, w * us, d * us);
      quad(v[5], v[4], v[1], v[0], 0, 0, w * us, d * us);
    }

    function slopedBox(cx, y0, y1, cz, w0, d0, w1, d1, ry, uvScale) {
      const xf = makeXform(cx, 0, cz, 0, ry || 0, 0);
      const us = uvScale || 0.16;
      const h = y1 - y0;
      const hw0 = w0 * 0.5, hd0 = d0 * 0.5, hw1 = w1 * 0.5, hd1 = d1 * 0.5;
      const b0 = xf.pt(-hw0, y0, hd0), b1 = xf.pt(hw0, y0, hd0);
      const b2 = xf.pt(hw0, y0, -hd0), b3 = xf.pt(-hw0, y0, -hd0);
      const t0 = xf.pt(-hw1, y1, hd1), t1 = xf.pt(hw1, y1, hd1);
      const t2 = xf.pt(hw1, y1, -hd1), t3 = xf.pt(-hw1, y1, -hd1);
      quad(b0, b1, t1, t0, 0, 0, w0 * us, h * us);
      quad(b2, b3, t3, t2, 0, 0, w0 * us, h * us);
      quad(b1, b2, t2, t1, 0, 0, d0 * us, h * us);
      quad(b3, b0, t0, t3, 0, 0, d0 * us, h * us);
      quad(t0, t1, t2, t3, 0, 0, w1 * us, d1 * us);
    }

    function cyl(cx, cy, cz, rt, rb, h, segs, rx, ry, rz) {
      const s = segs || 8;
      const xf = makeXform(cx, cy, cz, rx, ry, rz);
      const hy = h * 0.5;
      const slopeY = (rb - rt) / (h || 1);
      const topC = xf.pt(0, hy, 0), botC = xf.pt(0, -hy, 0);
      const nTop = xf.dir(0, 1, 0), nBot = xf.dir(0, -1, 0);
      for (let i = 0; i < s; i++) {
        const t0 = (i / s) * Math.PI * 2;
        const t1 = ((i + 1) / s) * Math.PI * 2;
        const s0 = Math.sin(t0), c0 = Math.cos(t0);
        const s1 = Math.sin(t1), c1 = Math.cos(t1);
        const b0 = xf.pt(rb * s0, -hy, rb * c0);
        const b1 = xf.pt(rb * s1, -hy, rb * c1);
        const u0 = xf.pt(rt * s0, hy, rt * c0);
        const u1 = xf.pt(rt * s1, hy, rt * c1);
        const n0 = xf.dir(s0, slopeY, c0);
        const n1 = xf.dir(s1, slopeY, c1);
        const uv0 = i / s, uv1 = (i + 1) / s;
        pushVert(b0[0], b0[1], b0[2], n0[0], n0[1], n0[2], uv0, 0);
        pushVert(b1[0], b1[1], b1[2], n1[0], n1[1], n1[2], uv1, 0);
        pushVert(u1[0], u1[1], u1[2], n1[0], n1[1], n1[2], uv1, 1);
        pushVert(b0[0], b0[1], b0[2], n0[0], n0[1], n0[2], uv0, 0);
        pushVert(u1[0], u1[1], u1[2], n1[0], n1[1], n1[2], uv1, 1);
        pushVert(u0[0], u0[1], u0[2], n0[0], n0[1], n0[2], uv0, 1);
        if (rt > 0.001) {
          pushVert(topC[0], topC[1], topC[2], nTop[0], nTop[1], nTop[2], 0.5, 0.5);
          pushVert(u0[0], u0[1], u0[2], nTop[0], nTop[1], nTop[2], 0, 0);
          pushVert(u1[0], u1[1], u1[2], nTop[0], nTop[1], nTop[2], 1, 0);
        }
        if (rb > 0.001) {
          pushVert(botC[0], botC[1], botC[2], nBot[0], nBot[1], nBot[2], 0.5, 0.5);
          pushVert(b1[0], b1[1], b1[2], nBot[0], nBot[1], nBot[2], 1, 0);
          pushVert(b0[0], b0[1], b0[2], nBot[0], nBot[1], nBot[2], 0, 0);
        }
      }
    }

    function ellipsoid(cx, cy, cz, rx, ry, rz, wSegs, hSegs) {
      const ws = wSegs || 8, hs = hSegs || 6;
      for (let j = 0; j < hs; j++) {
        const p0 = (j / hs) * Math.PI, p1 = ((j + 1) / hs) * Math.PI;
        const sp0 = Math.sin(p0), cp0 = Math.cos(p0);
        const sp1 = Math.sin(p1), cp1 = Math.cos(p1);
        for (let i = 0; i < ws; i++) {
          const t0 = (i / ws) * Math.PI * 2, t1 = ((i + 1) / ws) * Math.PI * 2;
          const st0 = Math.sin(t0), ct0 = Math.cos(t0);
          const st1 = Math.sin(t1), ct1 = Math.cos(t1);
          const pt = (sp, cp, st, ct) => [cx + rx * sp * st, cy + ry * cp, cz + rz * sp * ct];
          const nm = (sp, cp, st, ct) => {
            const nx = (sp * st) / (rx || 1), ny = cp / (ry || 1), nz = (sp * ct) / (rz || 1);
            const l = Math.hypot(nx, ny, nz) || 1;
            return [nx / l, ny / l, nz / l];
          };
          const a = pt(sp0, cp0, st0, ct0), b = pt(sp1, cp1, st0, ct0);
          const c = pt(sp1, cp1, st1, ct1), d = pt(sp0, cp0, st1, ct1);
          const na = nm(sp0, cp0, st0, ct0), nb = nm(sp1, cp1, st0, ct0);
          const nc = nm(sp1, cp1, st1, ct1), nd = nm(sp0, cp0, st1, ct1);
          if (j > 0) {
            pushVert(a[0], a[1], a[2], na[0], na[1], na[2], 0, 0);
            pushVert(b[0], b[1], b[2], nb[0], nb[1], nb[2], 0, 1);
            pushVert(c[0], c[1], c[2], nc[0], nc[1], nc[2], 1, 1);
          }
          if (j < hs - 1) {
            pushVert(a[0], a[1], a[2], na[0], na[1], na[2], 0, 0);
            pushVert(c[0], c[1], c[2], nc[0], nc[1], nc[2], 1, 1);
            pushVert(d[0], d[1], d[2], nd[0], nd[1], nd[2], 1, 0);
          }
        }
      }
    }

    function strut(p0, p1, thick) {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.001) return;
      const ux = dx / len, uy = dy / len, uz = dz / len;
      let px = 0, py = 1, pz = 0;
      if (Math.abs(uy) > 0.92) { px = 1; py = 0; pz = 0; }
      let sx = uy * pz - uz * py, sy = uz * px - ux * pz, sz = ux * py - uy * px;
      const sl = Math.hypot(sx, sy, sz) || 1;
      sx /= sl; sy /= sl; sz /= sl;
      const tx = uy * sz - uz * sy, ty = uz * sx - ux * sz, tz = ux * sy - uy * sx;
      const r = thick * 0.5;
      const ring = (x, y, z) => [
        [x + (sx + tx) * r, y + (sy + ty) * r, z + (sz + tz) * r],
        [x + (-sx + tx) * r, y + (-sy + ty) * r, z + (-sz + tz) * r],
        [x + (-sx - tx) * r, y + (-sy - ty) * r, z + (-sz - tz) * r],
        [x + (sx - tx) * r, y + (sy - ty) * r, z + (sz - tz) * r]
      ];
      const a = ring(p0[0], p0[1], p0[2]);
      const b = ring(p1[0], p1[1], p1[2]);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        quad(a[i], a[j], b[j], b[i], 0, 0, 1, 1);
      }
      quad(a[0], a[3], a[2], a[1], 0, 0, 1, 1);
      quad(b[0], b[1], b[2], b[3], 0, 0, 1, 1);
    }

    function signQuad(cx, cy, cz, w, h, facing, u0, v0, u1, v1) {
      const hw = w * 0.5, hh = h * 0.5;
      if (facing === '+z') {
        quad([cx - hw, cy - hh, cz], [cx + hw, cy - hh, cz], [cx + hw, cy + hh, cz], [cx - hw, cy + hh, cz], u0, v0, u1, v1);
      } else if (facing === '-z') {
        quad([cx + hw, cy - hh, cz], [cx - hw, cy - hh, cz], [cx - hw, cy + hh, cz], [cx + hw, cy + hh, cz], u0, v0, u1, v1);
      } else if (facing === '+x') {
        quad([cx, cy - hh, cz + hw], [cx, cy - hh, cz - hw], [cx, cy + hh, cz - hw], [cx, cy + hh, cz + hw], u0, v0, u1, v1);
      } else {
        quad([cx, cy - hh, cz - hw], [cx, cy - hh, cz + hw], [cx, cy + hh, cz + hw], [cx, cy + hh, cz - hw], u0, v0, u1, v1);
      }
    }

    function count() { return pos.length; }

    function build() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norm), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      return geo;
    }

    return { tri, quad, box, slopedBox, cyl, ellipsoid, strut, signQuad, count, build };
  }

  function addBuiltMesh(parent, builder, mat) {
    if (!builder || builder.count() === 0) return null;
    const m = new THREE.Mesh(builder.build(), mat);
    parent.add(m);
    return m;
  }

  // UV helper for pixel rect (px, py, pw, ph) inside W x H canvas (1px inset prevents bleed)
  function uvCell(px, py, pw, ph, W, H) {
    const epsX = 1 / W, epsY = 1 / H;
    return [
      px / W + epsX,
      1 - (py + ph) / H + epsY,
      (px + pw) / W - epsX,
      1 - py / H - epsY
    ];
  }

  // Draw one stylized sign cell onto a 2D canvas (uses ONLY Node-mock-safe Canvas2D APIs!)
  function drawSignCell(ctx, px, py, pw, ph, mainText, subText, bg, fg, border, mainPx, subPx) {
    ctx.fillStyle = bg || '#0c2730';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = border || '#ff6b81';
    ctx.lineWidth = Math.max(4, Math.round(pw * 0.024));
    ctx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
    ctx.strokeStyle = fg || '#5eead4';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 10, py + 10, pw - 20, ph - 20);
    ctx.fillStyle = fg || '#fde047';
    ctx.font = `bold ${mainPx || 22}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(mainText, px + pw * 0.5, py + ph * (subText ? 0.48 : 0.58));
    if (subText) {
      ctx.font = `bold ${subPx || 12}px sans-serif`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(subText, px + pw * 0.5, py + ph * 0.8);
    }
  }

  // 512x512 Master Horizontal Sign Atlas (6 Kokusai shops + Airport + Kokusai Arch + Shureimon Plaque + Makishi Arcade)
  function makeOkinawaSignAtlas() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0c2730';
    ctx.fillRect(0, 0, 512, 512);
    const uvs = {};
    const cellW = 256, cellH = 112;
    OKINAWA_SHOPS.forEach((sh, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = col * cellW, py = row * cellH;
      drawSignCell(ctx, px, py, cellW, cellH, sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signBorder, 22, 11);
      uvs[sh.id] = uvCell(px, py, cellW, cellH, 512, 512);
    });
    // Row 4 (y = 336..424): Airport Gate & Kokusai-dori Entrance Arch
    drawSignCell(ctx, 0, 336, 256, 88, '那覇空港ゲート', '関西(大阪) / 羽田(渋谷) フライト', '#0c2730', '#fde047', '#00b8c8', 21, 11);
    uvs.airport = uvCell(0, 336, 256, 88, 512, 512);
    drawSignCell(ctx, 256, 336, 256, 88, '国際通り・サンゴ商店街', 'KOKUSAI STREET · めんそーれ！', '#2e1420', '#ffd166', '#ff6b81', 19, 11);
    uvs.kokusaiArch = uvCell(256, 336, 256, 88, 512, 512);
    // Row 5 (y = 424..512): Shureimon Plaque (守礼之邦 style generic) & Makishi Arcade Sign
    drawSignCell(ctx, 0, 424, 256, 88, '守礼のことば門', 'SHURI RED GATE · 琉球王国風', '#5c0e14', '#fde047', '#facc15', 22, 11);
    uvs.shuriPlaque = uvCell(0, 424, 256, 88, 512, 512);
    drawSignCell(ctx, 256, 424, 256, 88, '牧志ことば市場通り', 'MAKISHI MARKET ARCADE · 平和通風', '#11423e', '#fde047', '#ff6b81', 20, 11);
    uvs.makishiArch = uvCell(256, 424, 256, 88, 512, 512);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, uvs };
  }

  // 512x512 Sode-Kanban Vertical Blade Signs, Makishi Hanging Banners, Noren Curtains & Shisa Pedestal Inscription
  function makeBladeAndNorenAtlas() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#18202c';
    ctx.fillRect(0, 0, 512, 512);

    // Top half (y = 0..256): 8 vertical Kokusai-dori sode-kanban blade signs (64 x 256 each, fictional only)
    const blades = [
      { chars: '紅芋菓子', bg: '#581c5c', fg: '#fde047', bd: '#ff6b81' },
      { chars: '沖縄そば', bg: '#991b1b', fg: '#fef08a', bd: '#fb923c' },
      { chars: '琉球硝子', bg: '#0c4a6e', fg: '#7dd3fc', bd: '#00b8c8' },
      { chars: '黒糖本舗', bg: '#78350f', fg: '#fde047', bd: '#f59e0b' },
      { chars: '泡盛蔵元', bg: '#1e293b', fg: '#5eead4', bd: '#ff6b81' },
      { chars: '島唄三線', bg: '#881337', fg: '#fef3c7', bd: '#f43f5e' },
      { chars: '南国果実', bg: '#b45309', fg: '#ffffff', bd: '#facc15' },
      { chars: 'かりゆし', bg: '#0f766e', fg: '#fde047', bd: '#ff6b81' }
    ];
    const bladeUvs = [];
    blades.forEach((b, i) => {
      const px = i * 64;
      ctx.fillStyle = b.bg;
      ctx.fillRect(px, 0, 64, 256);
      ctx.strokeStyle = b.bd;
      ctx.lineWidth = 4;
      ctx.strokeRect(px + 3, 3, 58, 250);
      ctx.fillStyle = b.fg;
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      for (let c = 0; c < b.chars.length; c++) {
        ctx.fillText(b.chars[c], px + 32, 54 + c * 56);
      }
      bladeUvs.push(uvCell(px, 0, 64, 256, 512, 512));
    });

    // Row 3 (y = 256..384): 4 Makishi Market Hanging Banners (128 x 128 each)
    const banners = [
      { t: '島魚直売', s: 'イラブチャー鮮魚', bg: '#0e4c64', fg: '#7dd3fc', bd: '#00b8c8' },
      { t: '海ぶどう', s: '南国珍味・特産', bg: '#14532d', fg: '#bbf7d0', bd: '#22c55e' },
      { t: '紅芋・黒糖', s: '島のお土産処', bg: '#581c5c', fg: '#fde047', bd: '#ff6b81' },
      { t: '島豚・果物', s: 'マンゴー・パイン', bg: '#9a3412', fg: '#fef08a', bd: '#fb923c' }
    ];
    const bannerUvs = [];
    banners.forEach((bn, i) => {
      const px = i * 128;
      drawSignCell(ctx, px, 256, 128, 128, bn.t, bn.s, bn.bg, bn.fg, bn.bd, 20, 11);
      bannerUvs.push(uvCell(px, 256, 128, 128, 512, 512));
    });

    // Row 4 (y = 384..512): 4 Noren panels (64x128 each) + Awning stripes (128x128) + Shisa inscription (128x128)
    const norens = [
      { k: '琉', bg: '#1e3a5f', fg: '#fef3c7' },
      { k: '美', bg: '#be123c', fg: '#fef08a' },
      { k: '島', bg: '#0f766e', fg: '#ffffff' },
      { k: '味', bg: '#9a3412', fg: '#fde68a' }
    ];
    const norenUvs = [];
    norens.forEach((nr, i) => {
      const px = i * 64;
      ctx.fillStyle = nr.bg;
      ctx.fillRect(px, 384, 64, 128);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(px, 384, 64, 12);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px + 32, 452, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = nr.fg;
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(nr.k, px + 32, 462);
      norenUvs.push(uvCell(px, 384, 64, 128, 512, 512));
    });

    // Awning stripes cell (x = 256..384, y = 384..512)
    const stripeCols = ['#ff6b81', '#fff7ed', '#00b8c8', '#fff7ed', '#f59e0b', '#fff7ed', '#ff6b81', '#fff7ed'];
    for (let s = 0; s < 8; s++) {
      ctx.fillStyle = stripeCols[s];
      ctx.fillRect(256 + s * 16, 384, 16, 128);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(256, 496, 128, 16);
    const awningStripeUv = uvCell(256, 384, 128, 128, 512, 512);

    // Shisa Pedestal Stone Inscription (x = 384..512, y = 384..512)
    ctx.fillStyle = '#e7dfd0';
    ctx.fillRect(384, 384, 128, 128);
    ctx.strokeStyle = '#9c8c74';
    ctx.lineWidth = 5;
    ctx.strokeRect(390, 390, 116, 116);
    ctx.strokeStyle = '#c23b2b';
    ctx.lineWidth = 2;
    ctx.strokeRect(398, 398, 100, 100);
    ctx.fillStyle = '#4a3728';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('魔除け', 448, 434);
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('阿吽シーサー', 448, 466);
    ctx.fillStyle = '#6b5b47';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('RYUKYU GUARDIAN', 448, 492);
    const shisaPlaqueUv = uvCell(384, 384, 128, 128, 512, 512);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, bladeUvs, bannerUvs, norenUvs, awningStripeUv, shisaPlaqueUv };
  }

  // 256x256 Ryukyu Akagawara Red Clay Tile Roof with Crisp White Shikkui Lime-Mortar Ribs
  function makeRyukyuTileTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#b83227';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 24) {
      // Curved red terracotta channel
      ctx.fillStyle = '#9e261d';
      ctx.fillRect(x, 0, 6, 256);
      ctx.fillStyle = '#cf3f2e';
      ctx.fillRect(x + 6, 0, 11, 256);
      // Iconic Okinawan white shikkui mortar rib sealing each tile row
      ctx.fillStyle = '#f5efe6';
      ctx.fillRect(x + 18, 0, 5, 256);
    }
    // Horizontal overlapping tile courses
    ctx.strokeStyle = 'rgba(72, 16, 12, 0.35)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // 256x256 Ryukyu Limestone Aikata-zumi Dry-Stone Masonry (pale gray-cream fitted blocks)
  function makeAikataStoneTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#b6ada0';
    ctx.fillRect(0, 0, 256, 256);
    const tones = ['#dfd7c8', '#d5ccbc', '#e7dfd1', '#cbc1b0', '#dcd3c2'];
    let y = 0;
    let row = 0;
    while (y < 256) {
      const rh = 24 + ((row * 9) % 14);
      let x = -((row * 17) % 30);
      let col = 0;
      while (x < 256) {
        const rw = 32 + (((row * 3 + col * 5) * 11) % 26);
        ctx.fillStyle = tones[(row * 5 + col * 3) % tones.length];
        ctx.fillRect(x + 2, y + 2, rw - 3, rh - 3);
        ctx.strokeStyle = '#8b8173';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, rw - 2, rh - 2);
        x += rw;
        col++;
      }
      y += rh;
      row++;
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // 256x256 Okinawa Kokusai-dori 2-4F Concrete & Coral-Stucco Building Facade with Window Grids & Hana-Block Strips
  function makeOkinawaFacadeTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#f5ebdc';
    ctx.fillRect(0, 0, 256, 256);
    // Floor slab balcony ledges & coral-limestone bands
    for (let r = 0; r < 4; r++) {
      const fy = r * 64;
      ctx.fillStyle = '#e6d6be';
      ctx.fillRect(0, fy, 256, 10);
      // Iconic Okinawan perforated hana-block balcony balustrade band
      ctx.fillStyle = '#d9c5aa';
      ctx.fillRect(0, fy + 48, 256, 14);
      ctx.fillStyle = '#9e8d77';
      for (let bx = 6; bx < 256; bx += 16) {
        ctx.fillRect(bx, fy + 52, 8, 6);
      }
      // Window grid per floor
      const winCols = ['#264653', '#38bdf8', '#fde68a', '#1e3a5f', '#7dd3fc', '#ffcf87'];
      for (let c = 0; c < 4; c++) {
        const wx = 12 + c * 62;
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx - 2, fy + 14, 48, 32);
        ctx.fillStyle = winCols[(r * 3 + c * 5) % winCols.length];
        ctx.fillRect(wx, fy + 16, 44, 28);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(wx + 21, fy + 16, 2, 28);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // 128x128 Striped Awning Texture (white-tinted so instanceColor tints coral/teal/orange/yellow cleanly)
  function makeAwningStripeTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#f4e6d4';
      ctx.fillRect(i * 16, 0, 16, 128);
      if (i % 2 === 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(i * 16, 0, 16, 128);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // Custom Realistic Multi-Frond Arching Palm Crown Geometry (9 arching fronds + coconuts)
  function makePalmCrownGeo() {
    const b = createGeoBuilder();
    const fronds = 9;
    for (let i = 0; i < fronds; i++) {
      const ang = (i / fronds) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const px = -sa, pz = ca;
      const lift = (i % 2 === 0) ? 0.55 : 0.28;
      const len = (i % 2 === 0) ? 2.55 : 2.25;
      const pts = [
        [0, 0.1, 0],
        [ca * len * 0.36, lift + 0.32, sa * len * 0.36],
        [ca * len * 0.72, lift + 0.05, sa * len * 0.72],
        [ca * len, lift - 0.58, sa * len]
      ];
      const widths = [0.16, 0.42, 0.34, 0.05];
      for (let s = 0; s < 3; s++) {
        const p0 = pts[s], p1 = pts[s + 1];
        const w0 = widths[s], w1 = widths[s + 1];
        const drop0 = w0 * 0.25, drop1 = w1 * 0.25;
        const l0 = [p0[0] + px * w0, p0[1] - drop0, p0[2] + pz * w0];
        const r0 = [p0[0] - px * w0, p0[1] - drop0, p0[2] - pz * w0];
        const l1 = [p1[0] + px * w1, p1[1] - drop1, p1[2] + pz * w1];
        const r1 = [p1[0] - px * w1, p1[1] - drop1, p1[2] - pz * w1];
        // Both sides of V-folded palm frond so visible from below and above
        b.quad(p0, l0, l1, p1);
        b.quad(p0, p1, r1, r0);
        b.quad(p1, l1, l0, p0);
        b.quad(r0, r1, p1, p0);
      }
    }
    return b.build();
  }

  // Custom Makishi / Heiwa-dori Vaulted Lattice Steel Arch Rib Geometry
  function makeMarketArchRibGeo(halfSpan, springY, riseY) {
    const b = createGeoBuilder();
    const segs = 12;
    const outer = [], inner = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI;
      const ca = Math.cos(a), sa = Math.sin(a);
      outer.push([-ca * halfSpan, springY + sa * riseY, 0]);
      inner.push([-ca * (halfSpan - 0.34), springY + sa * (riseY - 0.34), 0]);
    }
    for (let i = 0; i < segs; i++) {
      b.strut(outer[i], outer[i + 1], 0.16);
      b.strut(inner[i], inner[i + 1], 0.11);
      b.strut(outer[i], inner[i], 0.08);
      b.strut(outer[i], inner[i + 1], 0.07);
    }
    b.strut(outer[segs], inner[segs], 0.08);
    b.box(-halfSpan, springY - 0.35, 0, 0.26, 0.72, 0.26);
    b.box(halfSpan, springY - 0.35, 0, 0.26, 0.72, 0.26);
    return b.build();
  }

  // Custom Bright Reef Parrotfish (Irabucha) Geometry for Makishi Market Seafood Stalls
  function makeParrotfishGeo() {
    const b = createGeoBuilder();
    b.ellipsoid(0, 0, 0, 0.28, 0.12, 0.09, 8, 5);
    // Forked tail fin
    b.tri(0.24, 0, 0, 0.42, 0.12, 0, 0.35, 0, 0);
    b.tri(0.24, 0, 0, 0.35, 0, 0, 0.42, -0.12, 0);
    b.tri(0.24, 0, 0, 0.35, 0, 0, 0.42, 0.12, 0);
    b.tri(0.24, 0, 0, 0.42, -0.12, 0, 0.35, 0, 0);
    // Dorsal ridge fin
    b.box(-0.02, 0.12, 0, 0.28, 0.06, 0.03);
    return b.build();
  }

  // Custom 4-Legged Coastal Wave-Breaker Tetrapod Geometry
  function makeTetrapodGeo() {
    const b = createGeoBuilder();
    const dirs = [
      [0, 1, 0],
      [0.94, -0.33, 0],
      [-0.47, -0.33, 0.82],
      [-0.47, -0.33, -0.82]
    ];
    b.ellipsoid(0, 0, 0, 0.36, 0.36, 0.36, 6, 5);
    for (const d of dirs) {
      b.strut([0, 0, 0], [d[0] * 0.92, d[1] * 0.92, d[2] * 0.92], 0.36);
    }
    return b.build();
  }

  // Architectural Helper: Authentic Okinawan Irimoya (Hip-and-Gable) Akagawara Roof with Upturned Eaves & Shikkui Ridges
  function addIrimoyaRoof(tileB, ridgeB, cx, baseY, cz, w, d, h, yaw) {
    const xf = (x, y, z) => {
      const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
      return [cx + x * c + z * s, baseY + y, cz - x * s + z * c];
    };
    const hw = w * 0.5, hd = d * 0.5;
    const skirtH = h * 0.52;
    const mw = hw * 0.72, md = hd * 0.52;
    const rw = hw * 0.58;
    const sori = h * 0.14; // upturned corner eaves
    // Eave corner points (lifted at corners for Ryukyu upward sweep)
    const eFL = xf(-hw, sori, hd), eFR = xf(hw, sori, hd);
    const eBR = xf(hw, sori, -hd), eBL = xf(-hw, sori, -hd);
    const eFC = xf(0, 0, hd * 1.03), eBC = xf(0, 0, -hd * 1.03);
    // Mid skirt hip transition points
    const mFL = xf(-mw, skirtH, md), mFR = xf(mw, skirtH, md);
    const mBR = xf(mw, skirtH, -md), mBL = xf(-mw, skirtH, -md);
    const mFC = xf(0, skirtH, md), mBC = xf(0, skirtH, -md);
    // Main upper gable ridge points
    const rL = xf(-rw, h, 0), rR = xf(rw, h, 0);

    // Lower hipped akagawara skirt (front & back split at center for authentic concave sweep)
    tileB.quad(eFL, eFC, mFC, mFL, 0, 0, hw * 0.35, 1);
    tileB.quad(eFC, eFR, mFR, mFC, 0, 0, hw * 0.35, 1);
    tileB.quad(eBR, eBC, mBC, mBR, 0, 0, hw * 0.35, 1);
    tileB.quad(eBC, eBL, mBL, mBC, 0, 0, hw * 0.35, 1);
    // Left & right hipped end skirts
    tileB.quad(eBL, eFL, mFL, mBL, 0, 0, d * 0.3, 1);
    tileB.quad(eFR, eBR, mBR, mFR, 0, 0, d * 0.3, 1);
    // Underside soffit so looking up from below is solid
    tileB.quad(eBL, eBR, eFR, eFL, 0, 0, 1, 1);

    // Upper irimoya gabled roof slopes (front & back)
    const gFL = xf(-rw * 1.08, skirtH - 0.05, md * 1.05), gFR = xf(rw * 1.08, skirtH - 0.05, md * 1.05);
    const gBR = xf(rw * 1.08, skirtH - 0.05, -md * 1.05), gBL = xf(-rw * 1.08, skirtH - 0.05, -md * 1.05);
    tileB.quad(gFL, gFR, rR, rL, 0, 0, w * 0.35, 1);
    tileB.quad(gBR, gBL, rL, rR, 0, 0, w * 0.35, 1);
    // Gable triangular walls
    ridgeB.tri(mBL[0], mBL[1], mBL[2], mFL[0], mFL[1], mFL[2], rL[0], rL[1], rL[2], 0, 0, 1, 0, 0.5, 1);
    ridgeB.tri(mFR[0], mFR[1], mFR[2], mBR[0], mBR[1], mBR[2], rR[0], rR[1], rR[2], 0, 0, 1, 0, 0.5, 1);

    // Crisp white shikkui mortar main ridge, hip corner ridges & gable bargeboards
    ridgeB.strut(rL, rR, 0.22);
    ridgeB.strut(eFL, mFL, 0.14);
    ridgeB.strut(eFR, mFR, 0.14);
    ridgeB.strut(eBL, mBL, 0.14);
    ridgeB.strut(eBR, mBR, 0.14);
    ridgeB.strut(gFL, rL, 0.14);
    ridgeB.strut(gBL, rL, 0.14);
    ridgeB.strut(gFR, rR, 0.14);
    ridgeB.strut(gBR, rR, 0.14);
  }

  // Architectural Helper: Seiden Curved Karahafu (Cusped Royal Gable)
  function addKarahafuGable(tileB, ridgeB, crimsonB, goldB, cx, baseY, cz, w, depth, rise, yaw) {
    const xf = (x, y, z) => {
      const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
      return [cx + x * c + z * s, baseY + y, cz - x * s + z * c];
    };
    const segs = 10;
    const hw = w * 0.5;
    const fPts = [], bPts = [], basePts = [];
    for (let i = 0; i <= segs; i++) {
      const u = (i / segs) * 2 - 1; // -1..1
      // Iconic cusped bell profile: rises steeply near center, flares gently at eaves
      const y = rise * Math.pow(Math.cos(u * Math.PI * 0.5), 1.35) + (1 - Math.abs(u)) * 0.15;
      fPts.push(xf(u * hw, y, depth));
      bPts.push(xf(u * hw, y * 0.96, 0));
      basePts.push(xf(u * hw, 0, depth - 0.18));
    }
    for (let i = 0; i < segs; i++) {
      // Top & underside of curved akagawara karahafu canopy
      tileB.quad(fPts[i], fPts[i + 1], bPts[i + 1], bPts[i], 0, 0, 0.6, 1);
      tileB.quad(bPts[i], bPts[i + 1], fPts[i + 1], fPts[i], 0, 0, 0.6, 1);
      ridgeB.strut(fPts[i], fPts[i + 1], 0.16);
      // Recessed vermilion gable tympanum fill
      const fIn0 = xf(((i / segs) * 2 - 1) * hw, (fPts[i][1] - baseY) * 0.94, depth - 0.18);
      const fIn1 = xf((((i + 1) / segs) * 2 - 1) * hw, (fPts[i + 1][1] - baseY) * 0.94, depth - 0.18);
      crimsonB.quad(basePts[i], basePts[i + 1], fIn1, fIn0);
    }
    // Golden royal crest medallion & gilded bargeboard crest inside the karahafu gable
    const mid = xf(0, rise * 0.48, depth - 0.08);
    goldB.ellipsoid(mid[0], mid[1], mid[2], 0.62, 0.44, 0.16, 8, 5);
    const crest = xf(0, rise + 0.25, depth);
    goldB.ellipsoid(crest[0], crest[1], crest[2], 0.24, 0.36, 0.22, 6, 5);
  }

  // Architectural Helper: Gently Curving Dry-Stone Ryukyu Limestone Aikata Castle Wall (battered profile)
  function addCurvedCastleWall(stoneB, capB, pts, hArr, baseThick, topThick) {
    const n = pts.length;
    if (n < 2) return;
    const dirs = [];
    for (let i = 0; i < n; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(n - 1, i + 1)];
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      const l = Math.hypot(dx, dz) || 1;
      dirs.push([-dz / l, dx / l]); // outward normal in XZ
    }
    const hb = baseThick * 0.5, ht = topThick * 0.5;
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const na = dirs[i], nb = dirs[i + 1];
      const ha = Array.isArray(hArr) ? hArr[i] : hArr;
      const hbH = Array.isArray(hArr) ? hArr[i + 1] : hArr;
      const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const us = segLen * 0.22;
      const aBL = [a[0] + na[0] * hb, 0, a[1] + na[1] * hb];
      const aBR = [a[0] - na[0] * hb, 0, a[1] - na[1] * hb];
      const bBL = [b[0] + nb[0] * hb, 0, b[1] + nb[1] * hb];
      const bBR = [b[0] - nb[0] * hb, 0, b[1] - nb[1] * hb];
      const aTL = [a[0] + na[0] * ht, ha, a[1] + na[1] * ht];
      const aTR = [a[0] - na[0] * ht, ha, a[1] - na[1] * ht];
      const bTL = [b[0] + nb[0] * ht, hbH, b[1] + nb[1] * ht];
      const bTR = [b[0] - nb[0] * ht, hbH, b[1] - nb[1] * ht];
      stoneB.quad(aBL, bBL, bTL, aTL, 0, 0, us, ha * 0.28);
      stoneB.quad(bBR, aBR, aTR, bTR, 0, 0, us, ha * 0.28);
      stoneB.quad(aTL, bTL, bTR, aTR, 0, 0, us, 0.5);
      // Rounded pale limestone coping crest along top
      capB.strut([a[0], ha + 0.08, a[1]], [b[0], hbH + 0.08, b[1]], topThick * 0.78);
    }
    // End caps
    const f0 = pts[0], n0 = dirs[0], h0 = Array.isArray(hArr) ? hArr[0] : hArr;
    stoneB.quad(
      [f0[0] - n0[0] * hb, 0, f0[1] - n0[1] * hb],
      [f0[0] + n0[0] * hb, 0, f0[1] + n0[1] * hb],
      [f0[0] + n0[0] * ht, h0, f0[1] + n0[1] * ht],
      [f0[0] - n0[0] * ht, h0, f0[1] - n0[1] * ht]
    );
    const fl = pts[n - 1], nl = dirs[n - 1], hl = Array.isArray(hArr) ? hArr[n - 1] : hArr;
    stoneB.quad(
      [fl[0] + nl[0] * hb, 0, fl[1] + nl[1] * hb],
      [fl[0] - nl[0] * hb, 0, fl[1] - nl[1] * hb],
      [fl[0] - nl[0] * ht, hl, fl[1] - nl[1] * ht],
      [fl[0] + nl[0] * ht, hl, fl[1] + nl[1] * ht]
    );
  }

  // Detailed Asymmetric Ah-Un Shisa Sculptor (open mouth male / closed mouth female, mane curls, ears, curled tail)
  function addDetailedShisa(terraB, maneB, creamB, x, baseY, z, isOpenMouth, scale) {
    const sc = scale || 1.0;
    const s = (v) => v * sc;
    // Crouching lion-dog torso & haunches
    terraB.ellipsoid(x, baseY + s(0.34), z - s(0.18), s(0.34), s(0.32), s(0.38), 8, 6);
    terraB.ellipsoid(x, baseY + s(0.56), z + s(0.12), s(0.36), s(0.34), s(0.34), 8, 6);
    // Muscular front forelegs & rear paws
    [-1, 1].forEach((side) => {
      terraB.cyl(x + side * s(0.26), baseY + s(0.28), z + s(0.26), s(0.11), s(0.13), s(0.54), 7);
      terraB.ellipsoid(x + side * s(0.28), baseY + s(0.08), z + s(0.34), s(0.14), s(0.09), s(0.16), 6, 4);
      terraB.ellipsoid(x + side * s(0.28), baseY + s(0.11), z - s(0.22), s(0.16), s(0.11), s(0.20), 6, 4);
      // Cream front claws
      creamB.box(x + side * s(0.28), baseY + s(0.05), z + s(0.47), s(0.16), s(0.05), s(0.06));
    });
    // Head & expressive brow ridge
    const hy = baseY + s(0.95), hz = z + s(0.22);
    terraB.ellipsoid(x, hy, hz, s(0.36), s(0.32), s(0.34), 9, 7);
    terraB.box(x, hy + s(0.16), hz + s(0.22), s(0.48), s(0.11), s(0.18));
    // Broad nose bridge & nostrils
    terraB.ellipsoid(x, hy + s(0.03), hz + s(0.34), s(0.16), s(0.12), s(0.14), 6, 5);
    // Pointed upright ears
    [-1, 1].forEach((side) => {
      terraB.cyl(x + side * s(0.31), hy + s(0.28), hz - s(0.02), s(0.02), s(0.12), s(0.28), 5, 0, 0, side * -0.35);
    });
    // Open mouth (male Ah) vs Closed mouth (female Un)
    if (isOpenMouth) {
      // Upper & lower open roaring jaws
      terraB.box(x, hy - s(0.05), hz + s(0.36), s(0.38), s(0.12), s(0.24), -0.18, 0, 0);
      terraB.box(x, hy - s(0.25), hz + s(0.32), s(0.34), s(0.11), s(0.24), 0.32, 0, 0);
      // Visible cream fangs/teeth!
      [-0.12, 0.12].forEach((fx) => {
        creamB.cyl(x + s(fx), hy - s(0.11), hz + s(0.44), s(0.035), s(0.01), s(0.10), 5);
        creamB.cyl(x + s(fx), hy - s(0.19), hz + s(0.41), s(0.01), s(0.035), s(0.09), 5);
      });
      creamB.box(x, hy - s(0.09), hz + s(0.44), s(0.16), s(0.045), s(0.04));
      creamB.box(x, hy - s(0.20), hz + s(0.40), s(0.14), s(0.045), s(0.04));
    } else {
      // Firm closed protective jaw
      terraB.box(x, hy - s(0.12), hz + s(0.34), s(0.38), s(0.17), s(0.24));
      creamB.box(x, hy - s(0.13), hz + s(0.47), s(0.28), s(0.035), s(0.03));
    }
    // Layered curly mane tufts around face & shoulders
    for (let m = 0; m < 10; m++) {
      const a = (m / 10) * Math.PI * 2;
      const mx = x + Math.sin(a) * s(0.38);
      const my = hy + Math.cos(a) * s(0.33);
      const mz = hz - s(0.05) + Math.abs(Math.sin(a)) * s(0.06);
      maneB.ellipsoid(mx, my, mz, s(0.14), s(0.14), s(0.13), 6, 5);
    }
    // Shoulder mane curls
    [-1, 1].forEach((side) => {
      maneB.ellipsoid(x + side * s(0.38), baseY + s(0.62), z + s(0.02), s(0.16), s(0.17), s(0.18), 6, 5);
    });
    // Upturned curled flame tail sweeping behind the rump
    const tailPts = [
      [x, baseY + s(0.42), z - s(0.48), s(0.13)],
      [x, baseY + s(0.66), z - s(0.58), s(0.14)],
      [x, baseY + s(0.92), z - s(0.50), s(0.16)],
      [x, baseY + s(1.06), z - s(0.34), s(0.13)]
    ];
    for (const tp of tailPts) {
      terraB.ellipsoid(tp[0], tp[1], tp[2], tp[3], tp[3] * 1.1, tp[3], 6, 5);
    }
    maneB.ellipsoid(x, baseY + s(1.08), z - s(0.42), s(0.15), s(0.16), s(0.15), 6, 5);
  }

  // Shared visual assets bundle built once per enter() cycle (canvas textures strictly <= 512px)
  let zoneVisualAssets = null;
  function createOkinawaVisualAssets(grad) {
    const signAtlas = makeOkinawaSignAtlas();
    const bladeAtlas = makeBladeAndNorenAtlas();
    const akagawaraTex = makeRyukyuTileTexture();
    const aikataTex = makeAikataStoneTexture();
    const facadeTex = makeOkinawaFacadeTexture();
    const awningStripeTex = makeAwningStripeTexture();
    return {
      signAtlas,
      bladeAtlas,
      signAtlasMat: new THREE.MeshBasicMaterial({ map: signAtlas.tex, side: THREE.DoubleSide }),
      bladeNorenMat: new THREE.MeshBasicMaterial({ map: bladeAtlas.tex, side: THREE.DoubleSide }),
      akagawaraMat: new THREE.MeshToonMaterial({ map: akagawaraTex, gradientMap: grad }),
      aikataMat: new THREE.MeshToonMaterial({ map: aikataTex, gradientMap: grad }),
      facadeMat: new THREE.MeshToonMaterial({ map: facadeTex, gradientMap: grad }),
      awningStripeMat: new THREE.MeshToonMaterial({ color: 0xffffff, map: awningStripeTex, gradientMap: grad }),
      limestoneMat: new THREE.MeshToonMaterial({ color: 0xf2e6d0, gradientMap: grad }),
      terracottaMat: new THREE.MeshToonMaterial({ color: 0xd6643c, gradientMap: grad }),
      coralMat: new THREE.MeshToonMaterial({ color: 0xff5c77, gradientMap: grad }),
      tealMat: new THREE.MeshToonMaterial({ color: 0x00b4c6, gradientMap: grad }),
      creamMat: new THREE.MeshToonMaterial({ color: 0xfbf7ef, gradientMap: grad }),
      crimsonMat: new THREE.MeshToonMaterial({ color: 0xc82626, gradientMap: grad }),
      goldMat: new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      woodMat: new THREE.MeshToonMaterial({ color: 0xc4905c, gradientMap: grad }),
      trimMat: new THREE.MeshToonMaterial({ color: 0xe7dfd0, gradientMap: grad })
    };
  }

  function makeOkinawaGroundTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    const toPx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * 512;
    const toPz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * 512;

    // Warm pale Ryukyu coral-limestone base
    ctx.fillStyle = '#ddd1bc';
    ctx.fillRect(0, 0, 512, 512);

    // West Makishi / Heiwa-dori covered arcade tiled floor (x = -24..-12.8, z = -15..22)
    ctx.fillStyle = '#e7d9c2';
    ctx.fillRect(toPx(-24.5), toPz(-15), toPx(-12.8) - toPx(-24.5), toPz(22) - toPz(-15));
    ctx.fillStyle = '#d9c5a9';
    for (let z = -14; z < 21; z += 3) {
      for (let x = -22; x < -13; x += 3) {
        if ((Math.floor(x) + Math.floor(z)) % 2 === 0) {
          ctx.fillRect(toPx(x), toPz(z), toPx(x + 2.8) - toPx(x), toPz(z + 2.8) - toPz(z));
        }
      }
    }

    // Kokusai-dori wide Miracle Mile boulevard (pale Ryukyu limestone sidewalks + warm roadbed)
    ctx.fillStyle = '#f3eadb';
    ctx.fillRect(toPx(-6.8), toPz(-12), toPx(6.8) - toPx(-6.8), toPz(48) - toPz(-12));
    // Coral-limestone decorative sidewalk curb bands
    ctx.fillStyle = '#e4cbb2';
    ctx.fillRect(toPx(-4.7), toPz(-12), toPx(4.7) - toPx(-4.7), toPz(47) - toPz(-12));
    ctx.fillStyle = '#e5dcd0';
    ctx.fillRect(toPx(-4.1), toPz(-12), toPx(4.1) - toPx(-4.1), toPz(47) - toPz(-12));

    // Cross lanes to Makishi Market & Shuri Plaza
    ctx.fillStyle = '#eee2ce';
    ctx.fillRect(toPx(-24), toPz(22), toPx(24) - toPx(-24), toPz(29) - toPz(22));
    ctx.fillRect(toPx(-24), toPz(-22), toPx(26) - toPx(-24), toPz(-11.5) - toPz(-22));

    // Kinjo-cho style Ryukyu limestone slab approach to Shureimon (x = -6.5..6.5, z = -22..-11.5)
    ctx.fillStyle = '#ece4d4';
    ctx.fillRect(toPx(-6.6), toPz(-22.5), toPx(6.6) - toPx(-6.6), toPz(-11.5) - toPz(-22.5));
    ctx.strokeStyle = 'rgba(138, 126, 108, 0.45)';
    ctx.lineWidth = 1.2;
    for (let z = -22; z <= -12; z += 1.6) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-6.6), py);
      ctx.lineTo(toPx(6.6), py);
      ctx.stroke();
    }
    for (let x = -6; x <= 6; x += 2.2) {
      const px = toPx(x);
      ctx.beginPath();
      ctx.moveTo(px, toPz(-22.5));
      ctx.lineTo(px, toPz(-11.5));
      ctx.stroke();
    }

    // Shuri Castle Ceremonial Una Courtyard (alternating pale limestone & terracotta-red stripes, x = 6.6..26, z = -20..-11.5)
    ctx.fillStyle = '#f2e8d8';
    ctx.fillRect(toPx(6.6), toPz(-20), toPx(26) - toPx(6.6), toPz(-11.5) - toPz(-20));
    ctx.fillStyle = '#d47c6a';
    for (let z = -19.5; z < -12; z += 2.2) {
      ctx.fillRect(toPx(7.2), toPz(z), toPx(25.2) - toPx(7.2), toPz(z + 0.9) - toPz(z));
    }

    // Subtle limestone paving bands & crosswalk stripes along Kokusai-dori
    ctx.strokeStyle = 'rgba(214, 110, 96, 0.28)';
    ctx.lineWidth = 1.3;
    for (let z = -10; z <= 46; z += 3.5) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-6.6), py);
      ctx.lineTo(toPx(6.6), py);
      ctx.stroke();
    }
    // Crosswalk bars near Kokusai arch
    ctx.fillStyle = '#fbf7f0';
    for (let x = -3.4; x <= 3.4; x += 1.1) {
      ctx.fillRect(toPx(x), toPz(26.2), toPx(x + 0.55) - toPx(x), toPz(28.2) - toPz(26.2));
    }

    // White Coral Sand Beach (z = -36..-22.5) with warm damp shoreline band
    ctx.fillStyle = '#fbf2e0';
    ctx.fillRect(0, toPz(-36), 512, toPz(-22.5) - toPz(-36));
    ctx.fillStyle = '#efe0c4';
    ctx.fillRect(0, toPz(-36.2), 512, toPz(-34.2) - toPz(-36.2));

    // Emerald-to-Deep-Blue Okinawa Sea Gradient (multi-band Kerama blue progression)
    const seaBands = [
      { z0: -37.2, z1: -35.6, col: '#99f6e4' }, // foamy pale surf edge
      { z0: -39.5, z1: -37.2, col: '#34e0d8' }, // luminous emerald shallows
      { z0: -43.0, z1: -39.5, col: '#0ec5cc' }, // vibrant turquoise reef shelf
      { z0: -48.5, z1: -43.0, col: '#00a3bf' }, // tropical aquamarine
      { z0: -56.0, z1: -48.5, col: '#007fa8' }, // rich reef drop-off blue
      { z0: -65.0, z1: -56.0, col: '#005d94' }, // deep Kerama cobalt
      { z0: -76.0, z1: -65.0, col: '#004278' }  // deep Pacific sapphire
    ];
    for (const sb of seaBands) {
      ctx.fillStyle = sb.col;
      ctx.fillRect(0, toPz(sb.z0), 512, toPz(sb.z1) - toPz(sb.z0) + 1);
    }

    // Visible submerged coral reef patches in emerald shallows
    const subReefs = [
      [-18, -41, 14], [-10, -43, 12], [10, -42, 13], [18, -44, 15],
      [-23, -49, 16], [14, -49, 14], [-15, -38.5, 9], [15, -38.5, 9]
    ];
    for (const [rx, rz, rr] of subReefs) {
      ctx.fillStyle = 'rgba(13, 94, 118, 0.34)';
      ctx.beginPath();
      ctx.arc(toPx(rx), toPz(rz), rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 138, 156, 0.22)';
      ctx.beginPath();
      ctx.arc(toPx(rx) + 2, toPz(rz) - 1, rr * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden Beach Pier Deck footprint for minimap (x = -4.8..4.8, z = -46..-34)
    ctx.fillStyle = '#c89666';
    ctx.fillRect(toPx(-4.8), toPz(-46), toPx(4.8) - toPx(-4.8), toPz(-34) - toPz(-46));

    // Cycle 375: Tsuboya pottery street — lane, connectors, plazas, promenade.
    ctx.fillStyle = '#e8d7bd';
    ctx.fillRect(toPx(37), toPz(-32), toPx(45) - toPx(37), toPz(40) - toPz(-32)); // pottery lane
    ctx.fillStyle = '#eee0c8';
    ctx.fillRect(toPx(13), toPz(22), toPx(45) - toPx(13), toPz(29) - toPz(22)); // south connector
    ctx.fillRect(toPx(13), toPz(-20), toPx(45) - toPx(13), toPz(-13) - toPz(-20)); // north connector
    ctx.fillStyle = '#f0e2cc';
    ctx.fillRect(toPx(37), toPz(29), toPx(56) - toPx(37), toPz(40) - toPz(29)); // kiln plaza
    ctx.fillRect(toPx(37), toPz(-35), toPx(53) - toPx(37), toPz(-29) - toPz(-35)); // beach-end promenade
    ctx.fillStyle = '#dcc7a8';
    ctx.fillRect(toPx(45), toPz(-29), toPx(52.6) - toPx(45), toPz(29) - toPz(-29)); // east shop apron
    ctx.fillRect(toPx(30.4), toPz(-12), toPx(37) - toPx(30.4), toPz(21) - toPz(-12)); // west shop apron
    ctx.strokeStyle = 'rgba(178, 58, 46, 0.30)';
    ctx.lineWidth = 1.2;
    for (let z = -30; z <= 38; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(37), py);
      ctx.lineTo(toPx(45), py);
      ctx.stroke();
    }

    // Cycle 460: Heiwa-dori west district — lane, connectors, plazas.
    ctx.fillStyle = '#e8d7bd';
    ctx.fillRect(toPx(-45), toPz(-36), toPx(-37) - toPx(-45), toPz(40) - toPz(-36)); // Heiwa lane
    ctx.fillStyle = '#eee0c8';
    ctx.fillRect(toPx(-45), toPz(22), toPx(-13) - toPx(-45), toPz(29) - toPz(22)); // south connector
    ctx.fillRect(toPx(-45), toPz(-20), toPx(-13) - toPx(-45), toPz(-13) - toPz(-20)); // north connector
    ctx.fillStyle = '#f0e2cc';
    ctx.fillRect(toPx(-56), toPz(29), toPx(-37) - toPx(-56), toPz(40) - toPz(29)); // Tomari fish market plaza
    ctx.fillRect(toPx(-53), toPz(-36), toPx(-37) - toPx(-53), toPz(-29) - toPz(-36)); // Naminoue shrine plaza
    ctx.fillStyle = '#dcc7a8';
    ctx.fillRect(toPx(-52.6), toPz(-29), toPx(-45) - toPx(-52.6), toPz(29) - toPz(-29)); // west shop apron
    ctx.fillRect(toPx(-37), toPz(-12), toPx(-30.4) - toPx(-37), toPz(21) - toPz(-12)); // east shop apron
    ctx.strokeStyle = 'rgba(0, 184, 200, 0.30)';
    ctx.lineWidth = 1.2;
    for (let z = -34; z <= 38; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-45), py);
      ctx.lineTo(toPx(-37), py);
      ctx.stroke();
    }

    minimapCanvas = cv;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 1. Naha Airport Arrival Gate, Kokusai-dori Arch (akagawara hip roof + roof shisa) & Detailed Ah-Un Shisa Pair
  // Draw calls: 1 InstancedMesh + 8 Mesh = 9 (reduced from 7 InstancedMesh + 7 Mesh = 14)
  function buildSouthPlazaAndShisa(group, grad) {
    zoneVisualAssets = createOkinawaVisualAssets(grad);
    const A = zoneVisualAssets;
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    const limeB = createGeoBuilder();
    const tileB = createGeoBuilder();
    const terraB = createGeoBuilder();
    const coralB = createGeoBuilder();
    const tealB = createGeoBuilder();
    const creamB = createGeoBuilder();
    const signB = createGeoBuilder();
    const plaqueB = createGeoBuilder();

    // --- Naha Airport Flight Gate Canopy (z = 49.0) ---
    const az = 49.0;
    limeB.box(0, 2.2, az, 11.8, 4.4, 2.2, 0, 0, 0, 0.25);
    // Airport flanking columns & hana-block decorative piers
    [-5.6, -3.2, 3.2, 5.6].forEach((cx) => {
      limeB.box(cx, 2.2, az - 1.18, 0.64, 4.4, 0.42);
      limeB.box(cx, 0.28, az - 1.18, 0.88, 0.56, 0.64);
    });
    tealB.box(0, 4.18, az, 12.1, 0.48, 2.48);
    coralB.box(0, 3.62, az, 12.0, 0.26, 2.45);
    // Authentic Ryukyu akagawara hip-and-gable roof cap on Naha Airport Gate
    addIrimoyaRoof(tileB, creamB, 0, 4.42, az, 13.8, 4.4, 1.85, 0);
    // Airport signboard facing north into South Plaza (-Z)
    const apUv = A.signAtlas.uvs.airport;
    signB.signQuad(0, 2.55, az - 1.24, 6.4, 1.55, '-z', apUv[0], apUv[1], apUv[2], apUv[3]);
    boxColliders.push({ minX: -6.2, maxX: 6.2, minZ: 47.6, maxZ: 50.8 });

    // --- Kokusai-dori Entrance Arch (国際通り アーチ, z = 25) with Akagawara Hip Roof Cap & Roof Shisa ---
    const kz = KOKUSAI_ARCH_POS.z;
    [-1, 1].forEach((side) => {
      const px = side * 6.0;
      // Stepped Ryukyu limestone plinth + main column + capital bracket
      limeB.box(px, 0.45, kz, 1.18, 0.9, 1.18);
      limeB.box(px, 3.3, kz, 0.72, 5.4, 0.72);
      limeB.box(px, 5.95, kz, 1.05, 0.36, 1.05);
      // Coral (west) & Teal (east) inlaid tropical stripe columns
      if (side < 0) coralB.box(px, 3.3, kz, 0.24, 4.6, 0.82);
      else tealB.box(px, 3.3, kz, 0.24, 4.6, 0.82);
      colliders.push({ x: px, z: kz, r: 0.64 });
    });
    // Vermilion crossbeams & bracket braces
    coralB.box(0, 6.05, kz, 13.4, 0.66, 0.76);
    coralB.box(0, 5.25, kz, 12.2, 0.24, 0.42);
    tealB.box(0, 5.65, kz, 12.6, 0.18, 0.56);
    // Ryukyu red-tile (akagawara) hip roof cap crowning Kokusai Arch
    addIrimoyaRoof(tileB, creamB, 0, 6.36, kz, 15.2, 3.2, 1.75, 0);
    // Pair of perched miniature roof-Shisa ornaments atop the arch ridge ends!
    addDetailedShisa(terraB, coralB, creamB, -3.9, 8.05, kz, true, 0.42);
    addDetailedShisa(terraB, coralB, creamB, 3.9, 8.05, kz, false, 0.42);
    // Double-sided Kokusai-dori Entrance Signboard (readable from both south & north!)
    const kaUv = A.signAtlas.uvs.kokusaiArch;
    signB.signQuad(0, 5.2, kz + 0.42, 6.0, 1.55, '+z', kaUv[0], kaUv[1], kaUv[2], kaUv[3]);
    signB.signQuad(0, 5.2, kz - 0.42, 6.0, 1.55, '-z', kaUv[0], kaUv[1], kaUv[2], kaUv[3]);

    // --- Limestone Sidewalk Curbs & South Plaza Stone Bollards ---
    [-4.65, 4.65].forEach((cx) => {
      limeB.box(cx, 0.1, 6.0, 0.36, 0.2, 34.0);
      limeB.box(cx, 0.1, 36.5, 0.36, 0.2, 14.5);
    });
    // Decorative Ryukyu limestone bollards flanking South Plaza approach
    [30.5, 34.5, 38.5, 42.5].forEach((bz) => {
      [-5.1, 5.1].forEach((bx) => {
        limeB.cyl(bx, 0.42, bz, 0.18, 0.22, 0.84, 7);
        creamB.ellipsoid(bx, 0.86, bz, 0.16, 0.11, 0.16, 6, 4);
      });
    });

    // --- Detailed Asymmetric Ah-Un Shisa Guardian Pair (シーサー像 一対) ---
    const shisaSpots = [
      { pos: SHISA_LEFT_POS, openMouth: true },  // Left: Male "Ah" (open mouth roaring)
      { pos: SHISA_RIGHT_POS, openMouth: false } // Right: Female "Un" (closed mouth guarding)
    ];
    const spUv = A.bladeAtlas.shisaPlaqueUv;
    const glowSpots = [];
    shisaSpots.forEach(({ pos, openMouth }) => {
      // Stepped Ryukyu limestone pedestal with cap & carved front inscription plaque
      limeB.box(pos.x, 0.14, pos.z, 1.62, 0.28, 1.62);
      limeB.box(pos.x, 0.66, pos.z, 1.36, 0.86, 1.36);
      limeB.box(pos.x, 1.15, pos.z, 1.54, 0.16, 1.54);
      // Front carved inscription plaque facing south (+Z)
      plaqueB.signQuad(pos.x, 0.68, pos.z + 0.70, 0.86, 0.64, '+z', spUv[0], spUv[1], spUv[2], spUv[3]);
      // Sculpted Shisa on top of pedestal
      addDetailedShisa(terraB, coralB, creamB, pos.x, 1.23, pos.z, openMouth, 1.0);
      // Glowing amber eyes (2 per Shisa)
      glowSpots.push({ x: pos.x - 0.15, y: 2.25, z: pos.z + 0.54, sx: 0.08, sy: 0.08, sz: 0.08, col: 0xfde047 });
      glowSpots.push({ x: pos.x + 0.15, y: 2.25, z: pos.z + 0.54, sx: 0.08, sy: 0.08, sz: 0.08, col: 0xfde047 });
      colliders.push({ x: pos.x, z: pos.z, r: 0.92 });
    });

    // Glowing entrance lanterns hanging under Kokusai Arch beam (4 lanterns)
    [-4.6, -3.4, 3.4, 4.6].forEach((lx, i) => {
      glowSpots.push({ x: lx, y: 4.9, z: kz, sx: 0.22, sy: 0.32, sz: 0.22, col: i % 2 === 0 ? 0xff758f : 0xfde047 });
    });

    const plazaGlowInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 7, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      glowSpots.length
    );
    glowSpots.forEach((gs, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(gs.x, gs.y, gs.z);
      dummy.scale.set(gs.sx, gs.sy, gs.sz);
      dummy.updateMatrix();
      plazaGlowInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(gs.col);
      plazaGlowInst.setColorAt(i, colTmp);
    });
    plazaGlowInst.instanceMatrix.needsUpdate = true;
    if (plazaGlowInst.instanceColor) plazaGlowInst.instanceColor.needsUpdate = true;

    addBuiltMesh(group, limeB, A.limestoneMat);
    addBuiltMesh(group, tileB, A.akagawaraMat);
    addBuiltMesh(group, terraB, A.terracottaMat);
    addBuiltMesh(group, coralB, A.coralMat);
    addBuiltMesh(group, tealB, A.tealMat);
    addBuiltMesh(group, creamB, A.creamMat);
    addBuiltMesh(group, signB, A.signAtlasMat);
    addBuiltMesh(group, plaqueB, A.bladeNorenMat);
    group.add(plazaGlowInst);
  }

  // 2. Kokusai-dori Continuous 2-4F Miracle Mile, Sode-Kanban Blades, Display Goods, Makishi Covered Arcade & Flora
  // Draw calls: 11 InstancedMesh + 6 Mesh = 17 (before: 10 InstancedMesh + 6 Mesh = 16)
  function buildShopsMarketAndFlora(group, grad) {
    if (!zoneVisualAssets) zoneVisualAssets = createOkinawaVisualAssets(grad);
    const A = zoneVisualAssets;
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    const facadeB = createGeoBuilder();
    const tileB = createGeoBuilder();
    const arcadeRoofB = createGeoBuilder();
    const signB = createGeoBuilder();
    const bladeNorenB = createGeoBuilder();
    const trimB = createGeoBuilder();

    const awningSpecs = [];
    const crateSpecs = [];
    const goodsSpecs = [];
    const bottleSpecs = [];
    const fishSpecs = [];
    const lanternSpecs = [];

    // --- Kokusai-dori 6 Hero Virtual Shops + Upper 2-4F Stories + Noren + Blades + Display Crates ---
    const upperHeights = [3.6, 5.2, 3.0, 4.6, 5.8, 3.4];
    OKINAWA_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);
      const faceStr = faceDir > 0 ? '+x' : '-x';
      const upH = upperHeights[i % upperHeights.length];

      // Ground-floor shop body + upper 2-4F continuous Miracle Mile stories
      facadeB.box(sh.x, sh.h * 0.5, sh.z, sh.w, sh.h, sh.d, 0, 0, 0, 0.22);
      facadeB.box(sh.x - faceDir * 0.28, sh.h + upH * 0.5, sh.z, sh.w - 0.5, upH, sh.d - 0.1, 0, 0, 0, 0.24);
      // Projecting 2F/3F balcony slab & railing along street front
      trimB.box(frontX + faceDir * 0.18, sh.h + 0.14, sh.z, 0.55, 0.18, sh.d - 0.3);
      trimB.box(frontX + faceDir * 0.42, sh.h + 0.58, sh.z, 0.08, 0.72, sh.d - 0.4);
      // Sloped Ryukyu akagawara red-tile eave hood above 1F & hip roof atop upper floor
      tileB.slopedBox(sh.x, sh.h - 0.05, sh.h + 0.62, sh.z, sh.w + 0.85, sh.d + 0.4, sh.w - 0.1, sh.d - 0.2, 0, 0.32);
      trimB.box(frontX + faceDir * 0.38, sh.h + 0.02, sh.z, 0.16, 0.16, sh.d + 0.35);
      // Rooftop parapet trim
      trimB.box(sh.x - faceDir * 0.28, sh.h + upH + 0.18, sh.z, sh.w - 0.35, 0.36, sh.d, 0, 0, 0, 0.2);

      // Striped colorful shop awning
      awningSpecs.push({
        x: frontX + faceDir * 0.72, y: 3.12, z: sh.z,
        sx: 1.65, sy: 0.22, sz: 8.35, rz: faceDir * -0.24, col: sh.awningColor
      });

      // Main shop signboard (merged into 1 signAtlas Mesh!)
      const sUv = A.signAtlas.uvs[sh.id];
      signB.signQuad(frontX + faceDir * 0.22, 4.45, sh.z, 5.4, 1.5, faceStr, sUv[0], sUv[1], sUv[2], sUv[3]);

      // 3 Hanging Noren cloth curtains along shop entrance eaves
      const nUv = A.bladeAtlas.norenUvs[i % A.bladeAtlas.norenUvs.length];
      [-1.3, 0, 1.3].forEach((nz) => {
        bladeNorenB.signQuad(frontX + faceDir * 0.92, 2.55, sh.z + nz, 0.92, 0.78, faceStr, nUv[0], nUv[1], nUv[2], nUv[3]);
      });

      // 3 Dense colorful vertical sode-kanban blade signs projecting from 2F-3F facades
      [-3.1, 0.2, 3.2].forEach((bz, bi) => {
        const bUv = A.bladeAtlas.bladeUvs[(i * 3 + bi) % A.bladeAtlas.bladeUvs.length];
        const bY = 6.3 + (bi % 2) * 1.45;
        const bH = 2.6 + (bi === 1 ? 0.6 : 0);
        const bX = frontX + faceDir * 0.85;
        // Double-sided vertical blade facing both south (+z) and north (-z) down Kokusai-dori!
        bladeNorenB.signQuad(bX, bY, sh.z + bz + 0.03, 0.92, bH, '+z', bUv[0], bUv[1], bUv[2], bUv[3]);
        bladeNorenB.signQuad(bX, bY, sh.z + bz - 0.03, 0.92, bH, '-z', bUv[0], bUv[1], bUv[2], bUv[3]);
        // Mounting steel brackets
        trimB.box(frontX + faceDir * 0.36, bY + bH * 0.34, sh.z + bz, 0.65, 0.08, 0.08);
        trimB.box(frontX + faceDir * 0.36, bY - bH * 0.34, sh.z + bz, 0.65, 0.08, 0.08);
      });

      // Spilling-out souvenir display crates & island goods (purple beni-imo tarts, brown sugar, awamori bottles)
      [-2.9, 2.9].forEach((cz, ci) => {
        const cx = frontX + faceDir * 0.28;
        const gz = sh.z + cz;
        crateSpecs.push({ x: cx, y: 0.42, z: gz, sx: 0.62, sy: 0.84, sz: 1.45, ry: 0, col: 0xb88655 });
        // Stacked souvenir boxes (beni-imo purple sweet potato tarts, amber brown sugar, coral gift packs)
        goodsSpecs.push({ x: cx, y: 0.96, z: gz - 0.38, sx: 0.42, sy: 0.26, sz: 0.46, ry: 0.08, col: 0x9333ea });
        goodsSpecs.push({ x: cx, y: 0.96, z: gz + 0.16, sx: 0.40, sy: 0.24, sz: 0.42, ry: -0.06, col: 0xb45309 });
        goodsSpecs.push({ x: cx, y: 1.19, z: gz - 0.32, sx: 0.32, sy: 0.20, sz: 0.34, ry: 0.12, col: ci % 2 === 0 ? 0xff6b81 : 0xfacc15 });
        // Awamori bottles / Ryukyu glass cylinders
        bottleSpecs.push({ x: cx + faceDir * 0.08, y: 1.02, z: gz + 0.52, sx: 0.09, sy: 0.38, sz: 0.09, col: 0x0ea5e9 });
        bottleSpecs.push({ x: cx - faceDir * 0.08, y: 1.00, z: gz + 0.36, sx: 0.08, sy: 0.34, sz: 0.08, col: 0x14b8a6 });
      });

      // Warm glowing lanterns hanging under shop eaves
      [-3.2, 3.2].forEach((lz, li) => {
        lanternSpecs.push({ x: frontX + faceDir * 1.15, y: 2.78, z: sh.z + lz, sx: 0.18, sy: 0.26, sz: 0.18, col: li === 0 ? 0xfde047 : 0xff758f });
      });

      // Exact preserved shop box collider
      boxColliders.push({
        minX: sh.x - sh.w / 2 - 0.65,
        maxX: sh.x + sh.w / 2 + 0.65,
        minZ: sh.z - sh.d / 2 - 0.45,
        maxZ: sh.z + sh.d / 2 + 0.45
      });
    });

    // --- Continuous 2-4F Infill Shop Facades between the 6 Shops (z = 11 and z = -1) + South Flank Buildings ---
    const infillSpecs = [
      { x: -9.8, z: 11.0, w: 6.0, d: 3.3, h: 9.2, faceDir: 1, col: 0xfacc15 },
      { x: 9.8, z: 11.0, w: 6.0, d: 3.3, h: 10.6, faceDir: -1, col: 0xff6b81 },
      { x: -9.8, z: -1.0, w: 6.0, d: 3.3, h: 10.2, faceDir: 1, col: 0x00b8c8 },
      { x: 9.8, z: -1.0, w: 6.0, d: 3.3, h: 8.8, faceDir: -1, col: 0xf97316 },
      // South-plaza flanking 3-4F Naha resort/souvenir buildings framing the Miracle Mile entrance
      { x: -17.8, z: 36.0, w: 7.4, d: 13.0, h: 10.4, faceDir: 1, col: 0x00b8c8 },
      { x: 17.8, z: 36.0, w: 7.4, d: 13.0, h: 11.2, faceDir: -1, col: 0xff6b81 }
    ];
    infillSpecs.forEach((inf, idx) => {
      const fx = inf.x + inf.faceDir * (inf.w * 0.5);
      facadeB.box(inf.x, inf.h * 0.5, inf.z, inf.w, inf.h, inf.d, 0, 0, 0, 0.24);
      trimB.box(inf.x, inf.h + 0.2, inf.z, inf.w + 0.2, 0.4, inf.d + 0.2);
      // Projecting 2F & 3F balcony rails
      trimB.box(fx + inf.faceDir * 0.25, 4.2, inf.z, 0.5, 0.16, inf.d - 0.3);
      trimB.box(fx + inf.faceDir * 0.25, 7.2, inf.z, 0.5, 0.16, inf.d - 0.3);
      awningSpecs.push({
        x: fx + inf.faceDir * 0.58, y: 2.95, z: inf.z,
        sx: 1.35, sy: 0.20, sz: inf.d - 0.3, rz: inf.faceDir * -0.22, col: inf.col
      });
      // Vertical blade signs on the 4 Kokusai-dori infill buildings
      if (idx < 4) {
        const bUv = A.bladeAtlas.bladeUvs[(idx + 2) % A.bladeAtlas.bladeUvs.length];
        bladeNorenB.signQuad(fx + inf.faceDir * 0.72, 6.2, inf.z + 0.03, 0.88, 2.8, '+z', bUv[0], bUv[1], bUv[2], bUv[3]);
        bladeNorenB.signQuad(fx + inf.faceDir * 0.72, 6.2, inf.z - 0.03, 0.88, 2.8, '-z', bUv[0], bUv[1], bUv[2], bUv[3]);
        trimB.box(fx + inf.faceDir * 0.32, 7.1, inf.z, 0.55, 0.08, 0.08);
        trimB.box(fx + inf.faceDir * 0.32, 5.3, inf.z, 0.55, 0.08, 0.08);
      }
    });

    // --- Makishi Public Market / Heiwa-dori Covered Arcade (x = -24.5..-12.8, z = -13..17) ---
    const arcadeCX = -16.8, arcadeHalfSpan = 4.0, arcadeSpringY = 4.5, arcadeRiseY = 2.55;
    const arcadeZ0 = -13.2, arcadeZ1 = 17.2;
    // Arched translucent barrel-vault skylight canopy spanning the narrow alley
    const vaultSegs = 10;
    for (let s = 0; s < vaultSegs; s++) {
      const a0 = (s / vaultSegs) * Math.PI, a1 = ((s + 1) / vaultSegs) * Math.PI;
      const x0 = arcadeCX - Math.cos(a0) * arcadeHalfSpan, y0 = arcadeSpringY + Math.sin(a0) * arcadeRiseY;
      const x1 = arcadeCX - Math.cos(a1) * arcadeHalfSpan, y1 = arcadeSpringY + Math.sin(a1) * arcadeRiseY;
      arcadeRoofB.quad([x0, y0, arcadeZ0], [x1, y1, arcadeZ0], [x1, y1, arcadeZ1], [x0, y0, arcadeZ1]);
      arcadeRoofB.quad([x0, y0, arcadeZ1], [x1, y1, arcadeZ1], [x1, y1, arcadeZ0], [x0, y0, arcadeZ0]);
    }
    // Longitudinal arcade roof purlins & lantern festoon wires
    [0.2, 0.5, 0.8].forEach((f) => {
      const a = f * Math.PI;
      const px = arcadeCX - Math.cos(a) * (arcadeHalfSpan - 0.15);
      const py = arcadeSpringY + Math.sin(a) * (arcadeRiseY - 0.15);
      trimB.box(px, py, (arcadeZ0 + arcadeZ1) * 0.5, 0.12, 0.12, arcadeZ1 - arcadeZ0);
    });
    // South & North Makishi Arcade Entrance Arch Signboards
    const mkUv = A.signAtlas.uvs.makishiArch;
    signB.signQuad(arcadeCX, 4.95, arcadeZ1 + 0.08, 6.2, 1.35, '+z', mkUv[0], mkUv[1], mkUv[2], mkUv[3]);
    signB.signQuad(arcadeCX, 4.95, arcadeZ1 - 0.08, 6.2, 1.35, '-z', mkUv[0], mkUv[1], mkUv[2], mkUv[3]);
    signB.signQuad(arcadeCX, 4.95, arcadeZ0 - 0.08, 6.2, 1.35, '-z', mkUv[0], mkUv[1], mkUv[2], mkUv[3]);
    signB.signQuad(arcadeCX, 4.95, arcadeZ0 + 0.08, 6.2, 1.35, '+z', mkUv[0], mkUv[1], mkUv[2], mkUv[3]);

    // 11 Instanced Vaulted Steel Lattice Arch Ribs along Makishi / Heiwa-dori Arcade
    const ribCount = 11;
    const archRibInst = new THREE.InstancedMesh(
      makeMarketArchRibGeo(arcadeHalfSpan, arcadeSpringY, arcadeRiseY),
      new THREE.MeshToonMaterial({ color: 0x64748b, gradientMap: grad }),
      ribCount
    );
    for (let i = 0; i < ribCount; i++) {
      const rz = arcadeZ0 + (i / (ribCount - 1)) * (arcadeZ1 - arcadeZ0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(arcadeCX, 0, rz);
      dummy.updateMatrix();
      archRibInst.setMatrixAt(i, dummy.matrix);
    }
    archRibInst.instanceMatrix.needsUpdate = true;

    // Makishi Market Stalls (5 West stalls + 5 East alley stalls, vibrant produce, parrotfish, noren, banners, lanterns!)
    const marketZs = [14, 8, 2, -4, -10];
    const marketCols = [0xff6b81, 0x00b8c8, 0xf97316, 0x14b8a6, 0xf43f5e];
    marketZs.forEach((mz, i) => {
      // West stall booth + red-tile eave + colored canopy + display counter table
      facadeB.box(-22.5, 1.75, mz, 3.8, 3.5, 4.9, 0, 0, 0, 0.25);
      tileB.slopedBox(-22.4, 3.45, 4.05, mz, 4.4, 5.1, 3.8, 4.7, 0, 0.35);
      awningSpecs.push({ x: -20.2, y: 3.15, z: mz, sx: 1.45, sy: 0.18, sz: 4.8, rz: -0.22, col: marketCols[i % marketCols.length] });
      // West stall tilted market display counter & ice tray at x = -20.0
      crateSpecs.push({ x: -20.0, y: 0.48, z: mz, sx: 0.95, sy: 0.92, sz: 4.2, ry: 0, col: i === 0 || i === 3 ? 0xe0f2fe : 0xc4905c });
      // East stall shallow counter & awning against West-Kokusai back wall (x = -13.5, leaves alley wide open!)
      crateSpecs.push({ x: -13.5, y: 0.46, z: mz, sx: 0.85, sy: 0.88, sz: 4.0, ry: 0, col: 0xb88655 });
      awningSpecs.push({ x: -13.55, y: 3.15, z: mz, sx: 1.35, sy: 0.18, sz: 4.6, rz: 0.22, col: marketCols[(i + 2) % marketCols.length] });

      // Noren curtains hanging on both west & east stalls
      const nUvW = A.bladeAtlas.norenUvs[i % 4];
      const nUvE = A.bladeAtlas.norenUvs[(i + 2) % 4];
      [-1.1, 0, 1.1].forEach((nz) => {
        bladeNorenB.signQuad(-19.8, 2.55, mz + nz, 0.86, 0.76, '+x', nUvW[0], nUvW[1], nUvW[2], nUvW[3]);
        bladeNorenB.signQuad(-13.85, 2.55, mz + nz, 0.86, 0.76, '-x', nUvE[0], nUvE[1], nUvE[2], nUvE[3]);
      });

      // Colorful hanging market banners suspended down the center of the arcade
      const bnUv = A.bladeAtlas.bannerUvs[i % A.bladeAtlas.bannerUvs.length];
      bladeNorenB.signQuad(arcadeCX, 4.35, mz + 0.03, 2.6, 1.05, '+z', bnUv[0], bnUv[1], bnUv[2], bnUv[3]);
      bladeNorenB.signQuad(arcadeCX, 4.35, mz - 0.03, 2.6, 1.05, '-z', bnUv[0], bnUv[1], bnUv[2], bnUv[3]);

      // Vivid Okinawan Market Display Goods:
      // Bright blue parrotfish (irabucha) & coral reef snapper on seafood stalls!
      if (i === 0 || i === 3) {
        [-1.3, -0.65, 0, 0.65, 1.3].forEach((fz, fi) => {
          fishSpecs.push({
            x: -19.95, y: 1.04, z: mz + fz,
            ry: 0.15 + (fi % 2) * 0.25,
            col: fi % 3 === 0 ? 0x00b4d8 : (fi % 3 === 1 ? 0x0284c7 : 0xf43f5e)
          });
        });
      } else {
        // Sea grapes (vivid emerald), purple sweet potatoes (deep violet), pork cuts (pink-red), mangoes & pineapples!
        const produceCols = [0x16a34a, 0x7e22ce, 0xfb7185, 0xf59e0b, 0xfacc15];
        [-1.4, -0.7, 0, 0.7, 1.4].forEach((pz, pi) => {
          goodsSpecs.push({
            x: -19.95, y: 1.08, z: mz + pz,
            sx: 0.56, sy: 0.30, sz: 0.52, ry: (pi % 2) * 0.18,
            col: produceCols[(i + pi) % produceCols.length]
          });
        });
      }
      // East counter produce piles (tropical mangoes, pineapples, purple beni-imo, brown sugar, sea grapes)
      [-1.2, 0, 1.2].forEach((pz, pi) => {
        const eCols = [0xf59e0b, 0x9333ea, 0x22c55e, 0xf43f5e, 0xfacc15];
        goodsSpecs.push({
          x: -13.55, y: 1.04, z: mz + pz,
          sx: 0.52, sy: 0.28, sz: 0.66, ry: 0.1,
          col: eCols[(i * 2 + pi) % eCols.length]
        });
      });

      // Festoon lantern strings across the lively arcade alley
      trimB.box(arcadeCX, 3.88, mz + 2.6, 6.2, 0.04, 0.04);
      [-2.1, -0.7, 0.7, 2.1].forEach((lx, li) => {
        lanternSpecs.push({
          x: arcadeCX + lx, y: 3.68 - (1 - Math.abs(lx) * 0.32) * 0.16, z: mz + 2.6,
          sx: 0.19, sy: 0.27, sz: 0.19,
          col: [0xff6b81, 0xfde047, 0x38bdf8, 0xfb923c][(i + li) % 4]
        });
      });

      // Exact preserved Makishi booth box collider
      boxColliders.push({ minX: -25.0, maxX: -20.1, minZ: mz - 2.6, maxZ: mz + 2.6 });
    });

    // Build instanced meshes for awnings, crates, goods, bottles, parrotfish & lanterns
    const awningInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), A.awningStripeMat, awningSpecs.length);
    awningSpecs.forEach((a, i) => {
      dummy.position.set(a.x, a.y, a.z);
      dummy.rotation.set(0, 0, a.rz);
      dummy.scale.set(a.sx, a.sy, a.sz);
      dummy.updateMatrix();
      awningInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(a.col);
      awningInst.setColorAt(i, colTmp);
    });
    awningInst.instanceMatrix.needsUpdate = true;
    if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;

    const crateInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      crateSpecs.length
    );
    crateSpecs.forEach((c, i) => {
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(0, c.ry, 0);
      dummy.scale.set(c.sx, c.sy, c.sz);
      dummy.updateMatrix();
      crateInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(c.col);
      crateInst.setColorAt(i, colTmp);
    });
    crateInst.instanceMatrix.needsUpdate = true;
    if (crateInst.instanceColor) crateInst.instanceColor.needsUpdate = true;

    const goodsInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      goodsSpecs.length
    );
    goodsSpecs.forEach((g, i) => {
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(0, g.ry, 0);
      dummy.scale.set(g.sx, g.sy, g.sz);
      dummy.updateMatrix();
      goodsInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(g.col);
      goodsInst.setColorAt(i, colTmp);
    });
    goodsInst.instanceMatrix.needsUpdate = true;
    if (goodsInst.instanceColor) goodsInst.instanceColor.needsUpdate = true;

    const bottleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.65, 1, 1, 7),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      bottleSpecs.length
    );
    bottleSpecs.forEach((bt, i) => {
      dummy.position.set(bt.x, bt.y, bt.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(bt.sx, bt.sy, bt.sz);
      dummy.updateMatrix();
      bottleInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(bt.col);
      bottleInst.setColorAt(i, colTmp);
    });
    bottleInst.instanceMatrix.needsUpdate = true;
    if (bottleInst.instanceColor) bottleInst.instanceColor.needsUpdate = true;

    const fishInst = new THREE.InstancedMesh(
      makeParrotfishGeo(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      fishSpecs.length
    );
    fishSpecs.forEach((f, i) => {
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(0, f.ry, 0);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      fishInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(f.col);
      fishInst.setColorAt(i, colTmp);
    });
    fishInst.instanceMatrix.needsUpdate = true;
    if (fishInst.instanceColor) fishInst.instanceColor.needsUpdate = true;

    const lanternInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      lanternSpecs.length
    );
    lanternSpecs.forEach((lt, i) => {
      dummy.position.set(lt.x, lt.y, lt.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(lt.sx, lt.sy, lt.sz);
      dummy.updateMatrix();
      lanternInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(lt.col);
      lanternInst.setColorAt(i, colTmp);
    });
    lanternInst.instanceMatrix.needsUpdate = true;
    if (lanternInst.instanceColor) lanternInst.instanceColor.needsUpdate = true;

    // --- Instanced Tropical Palm Trees in Two Rows along Kokusai-dori + Beach/Plaza (30 palms = 2 draw calls!) ---
    const origPalmSpots = [
      [-13.5, 34], [13.5, 34], [-13.5, 25], [13.5, 25],
      [-5.9, 11], [5.9, 11], [-5.9, -1], [5.9, -1],
      [-15.0, -16], [15.0, -16], [-19.5, -26], [19.5, -26],
      [-12.5, -28], [-7.2, -30], [7.2, -30], [18.5, -31],
      [-23.0, 26], [21.0, 12]
    ];
    // Additional palms completing the twin Kokusai-dori sidewalk rows & South Plaza palm avenue
    const extraPalmSpots = [
      [-6.8, 29.5], [6.8, 29.5], [-6.8, 35.5], [6.8, 35.5],
      [-6.8, 41.5], [6.8, 41.5], [-7.2, 22.0], [7.2, 22.0],
      [-5.9, -12.8], [5.9, -12.8], [-11.5, -24.5], [22.8, -28.0],
      // Cycle 359 (G3 edge props): south airport plaza + side-street palms
      [-21, 38], [21, 38], [-23, 8], [23, -6]
    ];
    const palmSpots = origPalmSpots.concat(extraPalmSpots);
    const pTrunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.30, 5.6, 7),
      new THREE.MeshToonMaterial({ color: 0x9c6b43, gradientMap: grad }),
      palmSpots.length
    );
    const pCrownInst = new THREE.InstancedMesh(
      makePalmCrownGeo(),
      new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap: grad }),
      palmSpots.length
    );
    palmSpots.forEach(([px, pz], i) => {
      const lean = (i % 2 === 0 ? 1 : -1) * 0.08;
      const hScale = 0.92 + (i % 3) * 0.11;
      dummy.rotation.set(0, i * 0.7, lean);
      dummy.scale.set(1, hScale, 1);
      dummy.position.set(px, 2.8 * hScale, pz);
      dummy.updateMatrix();
      pTrunkInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, i * 0.95, lean * 0.5);
      dummy.scale.setScalar(0.96 + (i % 3) * 0.08);
      dummy.position.set(px - Math.sin(lean) * 2.6 * hScale, 5.55 * hScale, pz);
      dummy.updateMatrix();
      pCrownInst.setMatrixAt(i, dummy.matrix);

      // Preserve exact original 18 palm colliders
      if (i < origPalmSpots.length) {
        colliders.push({ x: px, z: pz, r: 0.45 });
      }
    });
    pTrunkInst.instanceMatrix.needsUpdate = true;
    pCrownInst.instanceMatrix.needsUpdate = true;

    // --- Instanced Bougainvillea Floral Bushes (20 lush magenta/coral bushes = 2 draw calls!) ---
    const flowerSpots = [
      [-9.5, 36], [9.5, 36], [-11.5, 24], [11.5, 24],
      [-14.5, 19.5], [-21.5, 19.5], [-14.5, -15.5], [-21.5, -15.5],
      [-9.5, -18], [9.5, -18], [-16.0, -23], [12.4, -23.6],
      [-7.8, 28], [7.8, 28], [-18.5, 21.5], [16.5, 19],
      [-18.5, -16], [16.5, -10], [16.5, 2], [16.5, 14],
      // Cycle 359 (G3 edge props): bougainvillea at the south plaza corners
      [-20, 44], [20, 44]
    ];
    const bLeafInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.95, 0),
      new THREE.MeshToonMaterial({ color: 0x16a34a, gradientMap: grad }),
      flowerSpots.length
    );
    const bBloomInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.64, 0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      flowerSpots.length
    );
    const bloomCols = [0xff4d8d, 0xff6b81, 0xf43f5e, 0xe879f9];
    flowerSpots.forEach(([fx, fz], i) => {
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.scale.set(1.12, 0.78, 1.12);
      dummy.position.set(fx, 0.65, fz);
      dummy.updateMatrix();
      bLeafInst.setMatrixAt(i, dummy.matrix);

      dummy.scale.set(1.04, 0.86, 1.04);
      dummy.position.set(fx, 1.22, fz);
      dummy.updateMatrix();
      bBloomInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(bloomCols[i % bloomCols.length]);
      bBloomInst.setColorAt(i, colTmp);
    });
    bLeafInst.instanceMatrix.needsUpdate = true;
    bBloomInst.instanceMatrix.needsUpdate = true;
    if (bBloomInst.instanceColor) bBloomInst.instanceColor.needsUpdate = true;

    addBuiltMesh(group, facadeB, A.facadeMat);
    addBuiltMesh(group, tileB, A.akagawaraMat);
    addBuiltMesh(group, arcadeRoofB, new THREE.MeshToonMaterial({
      color: 0xdcf7fc, gradientMap: grad, transparent: true, opacity: 0.42, depthWrite: false
    }));
    addBuiltMesh(group, signB, A.signAtlasMat);
    addBuiltMesh(group, bladeNorenB, A.bladeNorenMat);
    addBuiltMesh(group, trimB, A.trimMat);
    group.add(
      awningInst, crateInst, goodsInst, bottleInst, fishInst,
      archRibInst, lanternInst, pTrunkInst, pCrownInst, bLeafInst, bBloomInst
    );
  }

  // 3. Shureimon Double-Roofed Gate, Curved Aikata Walls, Seiden 2-Storey Hall, Emerald Beach, Wooden Pier & Coastal Props
  // Draw calls: 6 InstancedMesh + 10 Mesh = 16 (before: 5 InstancedMesh + 8 Mesh = 13)
  function buildShuriGateAndBeach(group, grad) {
    if (!zoneVisualAssets) zoneVisualAssets = createOkinawaVisualAssets(grad);
    const A = zoneVisualAssets;
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    const crimsonB = createGeoBuilder();
    const tileB = createGeoBuilder();
    const stoneB = createGeoBuilder();
    const goldB = createGeoBuilder();
    const whiteB = createGeoBuilder();
    const signB = createGeoBuilder();
    const pierWoodB = createGeoBuilder();

    // --- Shureimon Vermilion Double-Roofed Gate (守礼門, z = -20, walkable center!) ---
    const gx = SHURI_GATE_POS.x, gz = SHURI_GATE_POS.z;
    const gateCols = [-5.8, -4.4, 4.4, 5.8];
    gateCols.forEach((px, i) => {
      const isMain = (i === 1 || i === 2);
      const colH = isMain ? 6.1 : 4.8;
      // Stepped Ryukyu limestone column plinth (soko-ishi)
      stoneB.box(gx + px, 0.34, gz, 1.05, 0.68, 1.05);
      stoneB.box(gx + px, 0.76, gz, 0.86, 0.18, 0.86);
      // Vermilion main & flank columns
      crimsonB.cyl(gx + px, 0.8 + colH * 0.5, gz, isMain ? 0.30 : 0.24, isMain ? 0.35 : 0.28, colH, 9);
      // Supporting timber bracket arms (tokyō)
      crimsonB.box(gx + px, 0.72 + colH, gz, 0.42, 0.32, 1.35);
      colliders.push({ x: gx + px, z: gz, r: 0.56 });
    });
    // Vermilion upper & lower horizontal tie beams (nuki) & side bay lattices
    crimsonB.box(gx, 4.75, gz, 12.6, 0.38, 0.48);
    crimsonB.box(gx, 5.85, gz, 10.2, 0.42, 0.56);
    crimsonB.box(gx, 6.72, gz, 9.6, 0.36, 0.58);
    // Crisp white shikkui plaster infill panels between upper tie beams (signature Shureimon look!)
    whiteB.box(gx, 6.28, gz, 8.6, 0.52, 0.34);
    whiteB.box(gx - 5.1, 4.98, gz, 1.25, 0.46, 0.30);
    whiteB.box(gx + 5.1, 4.98, gz, 1.25, 0.46, 0.30);
    // Double-tiered Irimoya Ryukyu red-tile (akagawara) roofs!
    addIrimoyaRoof(tileB, whiteB, gx - 5.1, 5.05, gz, 4.2, 3.0, 1.15, 0);
    addIrimoyaRoof(tileB, whiteB, gx + 5.1, 5.05, gz, 4.2, 3.0, 1.15, 0);
    addIrimoyaRoof(tileB, whiteB, gx, 6.82, gz, 12.6, 3.9, 2.35, 0);
    // Golden ridge crest ornaments on Shureimon upper roof
    goldB.box(gx, 9.24, gz, 7.6, 0.18, 0.26);
    [-3.7, 3.7].forEach((fx) => {
      goldB.ellipsoid(gx + fx, 9.48, gz, 0.24, 0.36, 0.18, 6, 5);
    });
    // Traditional crimson-and-gold plaque (守礼のことば門, double-sided)
    const shUv = A.signAtlas.uvs.shuriPlaque;
    signB.signQuad(gx, 5.32, gz + 0.34, 3.9, 1.12, '+z', shUv[0], shUv[1], shUv[2], shUv[3]);
    signB.signQuad(gx, 5.32, gz - 0.34, 3.9, 1.12, '-z', shUv[0], shUv[1], shUv[2], shUv[3]);
    goldB.box(gx, 5.92, gz, 4.05, 0.10, 0.44);
    goldB.box(gx, 4.72, gz, 4.05, 0.10, 0.44);

    // --- Gently Curving Dry-Stone Ryukyu Limestone Castle Walls (Aikata Masonry) ---
    // West sweeping curved wall from Shureimon west pier to west coastal bastion
    addCurvedCastleWall(
      stoneB, whiteB,
      [[-6.3, -20.0], [-10.0, -20.6], [-14.2, -20.2], [-18.5, -21.2], [-22.8, -22.0], [-26.2, -21.2]],
      [3.2, 3.5, 3.3, 3.6, 3.8, 3.4],
      1.65, 1.05
    );
    // East sweeping curved wall linking Shureimon east pier around Una Courtyard to Seiden terrace
    addCurvedCastleWall(
      stoneB, whiteB,
      [[6.3, -20.0], [9.4, -20.5], [12.4, -20.1], [14.2, -19.2]],
      [3.2, 3.5, 3.4, 3.0],
      1.65, 1.05
    );
    // Kinjo-cho style limestone slab curb borders flanking the Shureimon stone approach
    [-6.5, 6.5].forEach((sx) => {
      stoneB.box(sx, 0.14, -15.5, 0.55, 0.28, 7.2, 0, 0, 0, 0.3);
    });

    // --- Shuri Castle Seiden Main Hall Silhouette (2-Storey Vermilion, Irimoya + Karahafu Gable, Dragon Pillars, Gold Accents) ---
    const sx = 19.6, sz = -21.0, syaw = -0.22;
    const sXf = (x, y, z) => {
      const c = Math.cos(syaw), s = Math.sin(syaw);
      return [sx + x * c + z * s, y, sz - x * s + z * c];
    };
    // Battered Ryukyu limestone fortress terrace foundation (y = 0..2.2)
    stoneB.slopedBox(sx, 0, 2.2, sz, 13.8, 8.2, 12.6, 7.2, syaw, 0.18);
    // Central ceremonial stone stairs descending from terrace to Una Courtyard
    for (let st = 0; st < 5; st++) {
      const sp = sXf(0, 0.22 + st * 0.42, 4.65 - st * 0.34);
      stoneB.box(sp[0], sp[1], sp[2], 3.4, 0.44, 0.62, 0, syaw, 0, 0.3);
    }
    // Stair cheek walls
    [-1.9, 1.9].forEach((bx) => {
      const bp = sXf(bx, 1.15, 4.0);
      stoneB.box(bp[0], bp[1], bp[2], 0.42, 2.1, 2.2, 0, syaw, 0, 0.3);
    });

    // 1st-Storey Vermilion Palace Hall (y = 2.2..5.5)
    const p1 = sXf(0, 3.85, 0);
    crimsonB.box(p1[0], p1[1], p1[2], 11.4, 3.3, 6.0, 0, syaw, 0);
    // 1st-Storey front vermilion colonnade & Twin Grand Dragon Pillars (O-ryu-chu)
    [-5.2, -3.5, -1.65, 1.65, 3.5, 5.2].forEach((px, pi) => {
      const isDragon = (pi === 2 || pi === 3);
      const cp = sXf(px, 3.9, 3.25);
      crimsonB.cyl(cp[0], cp[1], cp[2], isDragon ? 0.26 : 0.20, isDragon ? 0.30 : 0.22, 3.3, 8);
      if (isDragon) {
        // Golden coiled dragon ornament rings & finials on the iconic Seiden dragon pillars!
        [2.9, 3.7, 4.5].forEach((dy) => {
          const dp = sXf(px, dy, 3.28);
          goldB.ellipsoid(dp[0], dp[1], dp[2], 0.38, 0.18, 0.36, 7, 4);
        });
        const cap = sXf(px, 5.2, 3.35);
        goldB.ellipsoid(cap[0], cap[1], cap[2], 0.30, 0.26, 0.32, 6, 5);
      }
    });
    // 1F skirt roof (mokoshi) wrapping Seiden
    addIrimoyaRoof(tileB, whiteB, sx, 5.45, sz, 13.4, 7.8, 1.35, syaw);

    // 2nd-Storey Vermilion Palace Hall (y = 6.2..9.4) with ceremonial royal balcony & gold accents
    const p2 = sXf(0, 7.8, -0.1);
    crimsonB.box(p2[0], p2[1], p2[2], 9.8, 3.2, 5.0, 0, syaw, 0);
    // 2F balcony balustrade & gold cornice trim
    const bal = sXf(0, 6.7, 2.75);
    crimsonB.box(bal[0], bal[1], bal[2], 9.8, 0.72, 0.22, 0, syaw, 0);
    const gCornice = sXf(0, 9.25, 2.55);
    goldB.box(gCornice[0], gCornice[1], gCornice[2], 10.0, 0.22, 0.24, 0, syaw, 0);
    // 2F white shikkui lintel panels & gold royal emblems
    [-3.2, 0, 3.2].forEach((wx) => {
      const wp = sXf(wx, 8.2, 2.48);
      whiteB.box(wp[0], wp[1], wp[2], 1.65, 0.75, 0.12, 0, syaw, 0);
      const gp = sXf(wx, 7.35, 2.52);
      goldB.box(gp[0], gp[1], gp[2], 1.4, 0.14, 0.14, 0, syaw, 0);
    });

    // Grand Main Irimoya Red-Tile Roof crowning Seiden (y = 9.3..13.2)
    addIrimoyaRoof(tileB, whiteB, sx, 9.3, sz, 13.8, 7.8, 3.6, syaw);
    // Iconic Seiden Curved Central Karahafu Gable projecting over the royal entrance!
    const khPos = sXf(0, 6.1, 2.45);
    addKarahafuGable(tileB, whiteB, crimsonB, goldB, khPos[0], khPos[1], khPos[2], 4.8, 2.25, 2.15, syaw);
    // Golden Dragon-Tail Ridge Finials (Shibi) & central golden royal crest on Seiden roof peak
    const ridgePeak = sXf(0, 13.02, 0);
    goldB.box(ridgePeak[0], ridgePeak[1], ridgePeak[2], 8.2, 0.22, 0.28, 0, syaw, 0);
    [-4.0, 0, 4.0].forEach((rx, ri) => {
      const fp = sXf(rx, ri === 1 ? 13.38 : 13.45, 0);
      goldB.ellipsoid(fp[0], fp[1], fp[2], ri === 1 ? 0.36 : 0.26, 0.48, 0.22, 6, 5);
    });

    // --- Detailed Wooden Beach Pier / Jetty (x = -4.8..4.8, z = -34..-46, walkable!) ---
    const px0 = BEACH_PIER_POS.x, pz0 = BEACH_PIER_POS.z;
    // Main timber stringer beams & individual deck planks (visual gaps between planks!)
    pierWoodB.box(px0 - 4.2, 0.08, pz0, 0.34, 0.26, 12.2);
    pierWoodB.box(px0 + 4.2, 0.08, pz0, 0.34, 0.26, 12.2);
    pierWoodB.box(px0, 0.08, pz0, 0.34, 0.26, 12.2);
    for (let pi = 0; pi < 22; pi++) {
      const zPlank = pz0 - 5.9 + pi * 0.56;
      pierWoodB.box(px0, 0.22, zPlank, 9.4, 0.12, 0.46);
    }
    // Weathered wooden pilings, upright rail posts, horizontal side railings & mooring bollards
    [-4.55, 4.55].forEach((sideX) => {
      [-5.6, -2.8, 0.0, 2.8, 5.6].forEach((postZ) => {
        pierWoodB.cyl(px0 + sideX, 0.55, pz0 + postZ, 0.14, 0.17, 1.85, 7);
      });
      // Top & mid wooden safety rails along both pier sides (leaves south & north tips open!)
      pierWoodB.box(px0 + sideX, 1.28, pz0, 0.14, 0.12, 11.4);
      pierWoodB.box(px0 + sideX, 0.78, pz0, 0.10, 0.09, 11.4);
    });

    // Preserve exact ocean water colliders (beach & wooden pier walkable, deep sea blocked)
    boxColliders.push({ minX: -70, maxX: -4.9, minZ: -54, maxZ: -36.2 }); // cycle 460 sea wall follows west expansion
    boxColliders.push({ minX: 4.9, maxX: 70, minZ: -54, maxZ: -36.2 }); // cycle 375: east sea wall follows expansion

    // --- Emerald Sea Shimmering Wave & White Shoreline Surf Foam Bands (36 instanced bands!) ---
    const waveCount = 36;
    const waveInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(3.8, 0.48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.64, side: THREE.DoubleSide }),
      waveCount
    );
    const waveCols = [0xffffff, 0xcffafe, 0x99f6e4, 0x5eead4, 0x38bdf8];
    for (let i = 0; i < waveCount; i++) {
      const row = Math.floor(i / 12);
      const col = i % 12;
      const wx = -27 + col * 5.0 + (row % 2) * 1.1;
      const wz = row === 0 ? (-36.1 - (col % 2) * 0.55) : (-39.0 - row * 6.5 - (col % 3) * 1.4);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(row === 0 ? 1.25 : 1.0, row === 0 ? 1.35 : 0.95, 1);
      dummy.position.set(wx, 0.07, wz);
      dummy.updateMatrix();
      waveInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(row === 0 ? 0xffffff : waveCols[(i % 4) + 1]);
      waveInst.setColorAt(i, colTmp);
    }
    waveInst.instanceMatrix.needsUpdate = true;
    if (waveInst.instanceColor) waveInst.instanceColor.needsUpdate = true;

    // --- Shallow Coral Reef Patches visible in the Emerald Shallows (18 instanced coral clusters!) ---
    const reefSpots = [
      [-16, -40], [-9.5, -42], [9.5, -41], [17, -43],
      [-21, -48], [-11, -51], [11, -50], [21, -47],
      [14.5, -38.5], [-14.5, -38.5], [-7.2, -38.8], [7.4, -38.6],
      [-19.5, -43.5], [13.2, -45.5], [-13.8, -46.2], [22.5, -41.0],
      [-24.0, -39.5], [19.5, -39.2]
    ];
    const reefInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.15, 0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      reefSpots.length
    );
    const reefCols = [0xff6b81, 0xfb7185, 0x00b8c8, 0xfbbf24, 0xf472b6, 0x2dd4bf];
    reefSpots.forEach(([rx, rz], i) => {
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.set(1.1 + (i % 3) * 0.25, 0.45 + (i % 2) * 0.28, 0.95 + (i % 2) * 0.3);
      dummy.position.set(rx, 0.26, rz);
      dummy.updateMatrix();
      reefInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(reefCols[i % reefCols.length]);
      reefInst.setColorAt(i, colTmp);
    });
    reefInst.instanceMatrix.needsUpdate = true;
    if (reefInst.instanceColor) reefInst.instanceColor.needsUpdate = true;

    // --- Colorful Beach Umbrellas on White Coral Sand (6 umbrellas) ---
    const umbrellaSpots = [
      { x: -10.8, z: -32.2, col: 0xff6b81 },
      { x: -16.2, z: -30.5, col: 0x00b8c8 },
      { x: -20.5, z: -33.0, col: 0xfacc15 },
      { x: 6.2, z: -33.0, col: 0xf97316 },
      { x: 16.5, z: -33.4, col: 0x0ea5e9 },
      { x: 21.8, z: -31.8, col: 0xf43f5e }
    ];
    const umbrellaInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.65, 0.68, 8),
      A.awningStripeMat,
      umbrellaSpots.length
    );
    umbrellaSpots.forEach((u, i) => {
      dummy.position.set(u.x, 2.25, u.z);
      dummy.rotation.set(0.08, i * 0.7, (i % 2 === 0 ? 1 : -1) * 0.12);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      umbrellaInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(u.col);
      umbrellaInst.setColorAt(i, colTmp);
    });
    umbrellaInst.instanceMatrix.needsUpdate = true;
    if (umbrellaInst.instanceColor) umbrellaInst.instanceColor.needsUpdate = true;

    // --- Fukugi Windbreak & Pandan (Adan) Coastal Trees lining the Shore Flanks (14 trees) ---
    const fukugiSpots = [
      [-23.5, -24.5], [-21.5, -28.0], [-17.5, -24.0], [-14.0, -25.2],
      [-24.2, -31.5], [-22.5, -34.2], [-18.2, -33.8],
      [15.2, -27.5], [17.8, -28.6], [22.2, -25.5], [24.2, -29.0],
      [24.5, -33.5], [20.5, -34.2], [14.8, -34.6]
    ];
    const fukugiCrownInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.45, 0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      fukugiSpots.length
    );
    fukugiSpots.forEach(([fx, fz], i) => {
      const isPandan = (i % 3 === 0);
      dummy.position.set(fx, isPandan ? 1.85 : 2.75, fz);
      dummy.rotation.set(0, i * 0.85, 0);
      dummy.scale.set(isPandan ? 1.1 : 1.05, isPandan ? 0.78 : 1.22, isPandan ? 1.1 : 1.05);
      dummy.updateMatrix();
      fukugiCrownInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(isPandan ? 0x4d7c0f : 0x15803d);
      fukugiCrownInst.setColorAt(i, colTmp);
    });
    fukugiCrownInst.instanceMatrix.needsUpdate = true;
    if (fukugiCrownInst.instanceColor) fukugiCrownInst.instanceColor.needsUpdate = true;

    // Shared poles/trunks for Fukugi/Pandan trees + Beach Umbrellas (1 instanced draw call!)
    const coastalPoleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.10, 0.16, 1, 6),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      fukugiSpots.length + umbrellaSpots.length
    );
    fukugiSpots.forEach(([fx, fz], i) => {
      const h = (i % 3 === 0) ? 1.7 : 2.5;
      dummy.position.set(fx, h * 0.5, fz);
      dummy.rotation.set(0, 0, (i % 2 === 0 ? 1 : -1) * 0.06);
      dummy.scale.set(1.5, h, 1.5);
      dummy.updateMatrix();
      coastalPoleInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(0x6b4f35);
      coastalPoleInst.setColorAt(i, colTmp);
    });
    umbrellaSpots.forEach((u, i) => {
      dummy.position.set(u.x, 1.12, u.z);
      dummy.rotation.set(0.08, 0, (i % 2 === 0 ? 1 : -1) * 0.12);
      dummy.scale.set(0.45, 2.25, 0.45);
      dummy.updateMatrix();
      coastalPoleInst.setMatrixAt(fukugiSpots.length + i, dummy.matrix);
      colTmp.setHex(0xe2e8f0);
      coastalPoleInst.setColorAt(fukugiSpots.length + i, colTmp);
    });
    coastalPoleInst.instanceMatrix.needsUpdate = true;
    if (coastalPoleInst.instanceColor) coastalPoleInst.instanceColor.needsUpdate = true;

    // --- Coastal Ryukyu Limestone Rocks & 4-Legged Wave-Breaker Tetrapods along Shore Flanks (16 instances!) ---
    const shoreRockSpots = [
      [-25.0, -36.4], [-22.8, -36.8], [-20.4, -36.2], [-18.2, -37.0],
      [-15.6, -36.6], [-12.2, -36.8], [-9.2, -36.5], [-6.8, -36.9],
      [7.2, -36.8], [10.4, -36.6], [13.8, -36.9], [16.8, -36.4],
      [19.6, -36.8], [22.0, -36.3], [24.2, -36.9], [25.8, -36.2]
    ];
    const tetrapodRockInst = new THREE.InstancedMesh(
      makeTetrapodGeo(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      shoreRockSpots.length
    );
    const rockCols = [0xd6cfc2, 0xc8c0b2, 0xe2dcd0, 0xbab1a2];
    shoreRockSpots.forEach(([rx, rz], i) => {
      dummy.position.set(rx, 0.46, rz);
      dummy.rotation.set(i * 0.5, i * 1.1, i * 0.35);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.22);
      dummy.updateMatrix();
      tetrapodRockInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(rockCols[i % rockCols.length]);
      tetrapodRockInst.setColorAt(i, colTmp);
    });
    tetrapodRockInst.instanceMatrix.needsUpdate = true;
    if (tetrapodRockInst.instanceColor) tetrapodRockInst.instanceColor.needsUpdate = true;

    // --- Upgraded Island Glass-Bottom Boat floating gently off the pier (3 merged Meshes inside glassBoat!) ---
    glassBoat = new THREE.Group();
    glassBoat.position.set(GLASS_BOAT_POS.x, 0.24, GLASS_BOAT_POS.z);
    const boatHullB = createGeoBuilder();
    const boatStripeB = createGeoBuilder();
    const boatCanopyB = createGeoBuilder();
    // Tapered white boat hull with pointed prow, benches & steel canopy stanchions
    boatHullB.slopedBox(0, 0.0, 0.68, 0, 4.4, 1.8, 5.1, 2.25, 0);
    // Pointed bow wedge (+X)
    boatHullB.slopedBox(2.8, 0.06, 0.72, 0, 1.2, 1.75, 1.5, 0.25, 0);
    // Interior passenger benches & gunwale rail
    boatHullB.box(-0.3, 0.68, -0.78, 3.4, 0.22, 0.34);
    boatHullB.box(-0.3, 0.68, 0.78, 3.4, 0.22, 0.34);
    // Canopy support poles
    [-1.7, 1.5].forEach((bx) => {
      [-0.95, 0.95].forEach((bz) => {
        boatHullB.cyl(bx, 1.18, bz, 0.045, 0.045, 1.12, 5);
      });
    });
    // Coral hull stripe & turquoise sun-shade canopy roof
    boatStripeB.box(0.05, 0.44, 0, 5.2, 0.18, 2.30);
    boatCanopyB.box(-0.1, 1.74, 0, 3.6, 0.14, 2.15);
    addBuiltMesh(glassBoat, boatHullB, A.creamMat);
    addBuiltMesh(glassBoat, boatStripeB, A.coralMat);
    addBuiltMesh(glassBoat, boatCanopyB, A.tealMat);
    group.add(glassBoat);

    addBuiltMesh(group, crimsonB, A.crimsonMat);
    addBuiltMesh(group, tileB, A.akagawaraMat);
    addBuiltMesh(group, stoneB, A.aikataMat);
    addBuiltMesh(group, goldB, A.goldMat);
    addBuiltMesh(group, whiteB, A.creamMat);
    addBuiltMesh(group, signB, A.signAtlasMat);
    addBuiltMesh(group, pierWoodB, A.woodMat);
    group.add(waveInst, reefInst, umbrellaInst, fukugiCrownInst, coastalPoleInst, tetrapodRockInst);
  }

  // Shared NPC & pedestrian geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
      shadowPlane: new THREE.PlaneGeometry(1, 1),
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

  function setInstPart(inst, idx, x, y, z, yaw, lx, ly, lz, rx, lry, rz, sx, sy, sz) {
    if (!_animDummy) _animDummy = new THREE.Object3D();
    const dm = _animDummy;
    const cY = Math.cos(yaw), sY = Math.sin(yaw);
    dm.position.set(x + lx * cY + lz * sY, y + ly, z - lx * sY + lz * cY);
    dm.rotation.order = 'YXZ';
    dm.rotation.set(rx || 0, yaw + (lry || 0), rz || 0);
    dm.scale.set(sx !== undefined ? sx : 1, sy !== undefined ? sy : 1, sz !== undefined ? sz : 1);
    dm.updateMatrix();
    inst.setMatrixAt(idx, dm.matrix);
  }

  function syncNpcPose(n, i, yaw, bodyY, headRy, armRRz, gemY, gemRy, pose) {
    if (!npcInst) return;
    // Cycle 487: monster-form parts ride the same yaw/bob as the body.
    if (n.monsterParts && n.monsterParts.length) {
      const bobY = bodyY - 1.02;
      for (const mp of n.monsterParts) {
        const p = mp.part;
        setInstPart(npcInst[mp.pool], mp.slot, n.x, bobY, n.z, yaw,
          p.pos[0], p.pos[1], p.pos[2], p.rot[0], p.rot[1], p.rot[2],
          p.scale[0], p.scale[1], p.scale[2]);
      }
    }
    const headYaw = yaw + headRy;
    setInstPart(npcInst.shadow, i, n.x, 0, n.z, yaw, 0, 0.04, 0, -Math.PI / 2, 0, 0, 1.3, 1.3, 1);
    setInstPart(npcInst.leg, i * 2, n.x, 0, n.z, yaw, -0.12, 0.33, 0, 0, 0, 0);
    setInstPart(npcInst.leg, i * 2 + 1, n.x, 0, n.z, yaw, 0.12, 0.33, 0, 0, 0, 0);
    setInstPart(npcInst.torso, i, n.x, bodyY, n.z, yaw, 0, 0, 0, 0, 0, 0);
    if (n.apronSlot >= 0 && npcInst.apron) {
      setInstPart(npcInst.apron, n.apronSlot, n.x, bodyY, n.z, yaw, 0, -0.08, 0.27, 0, 0, 0);
    }
    setInstPart(npcInst.arm, i * 2, n.x, bodyY, n.z, yaw, -0.33, 0.08, 0, pose ? pose.armLx : 0, 0, pose ? pose.armLz : 0);
    setInstPart(npcInst.arm, i * 2 + 1, n.x, bodyY, n.z, yaw, 0.33, 0.08, 0, pose ? pose.armRx : 0, 0, pose ? pose.armRz : armRRz);
    setInstPart(npcInst.head, i, n.x, bodyY + 0.66, n.z, headYaw, 0, 0, 0, pose ? pose.headX : 0, 0, 0);
    setInstPart(npcInst.hair, i, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.04, 0, pose ? pose.headX : 0, 0, 0);
    if (n.capSlot >= 0 && npcInst.cap) {
      setInstPart(npcInst.cap, n.capSlot, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.27, 0, pose ? pose.headX : 0, 0, 0);
    }
    if (n.strawSlot >= 0 && npcInst.straw) {
      setInstPart(npcInst.straw, n.strawSlot, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.24, 0, 0, 0, 0);
    }
    if (n.hachimakiSlot >= 0 && npcInst.hachimaki) {
      setInstPart(npcInst.hachimaki, n.hachimakiSlot, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.14, 0, Math.PI / 2, 0, 0);
    }
    if (n.bunSlot >= 0 && npcInst.bun) {
      setInstPart(npcInst.bun, n.bunSlot, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.26, -0.14, pose ? pose.headX : 0, 0, 0);
    }
    if (n.glassesSlot >= 0 && npcInst.glasses) {
      setInstPart(npcInst.glasses, n.glassesSlot, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.02, 0.27, pose ? pose.headX : 0, 0, 0);
    }
    setInstPart(npcInst.ring, i, n.x, 0, n.z, yaw, 0, 0.06, 0, -Math.PI / 2, 0, 0);
    setInstPart(npcInst.gem, i, n.x, 0, n.z, yaw, 0, gemY, 0, 0, gemRy, 0);
  }

  // Cycle 375 (user feedback): Okinawa playable width was only x -26..26,
  // far smaller than Shibuya. East expands to x 56: Tsuboya yachimun
  // pottery street (lane x 37..45, z -32..40) with Ryukyu shop rows, a
  // noborigama climbing-kiln plaza, Sakaemachi-motif market stalls and a
  // giant shisa statue at the beach end. Virtual shop names only; merged
  // builders + instancing keep draw calls inside the <=150 zone budget.
  // Bosses stay dungeon-only (shisa is a field word-battle NPC).
  function buildTsuboyaDistrict(group, grad) {
    const dummy = new THREE.Object3D();
    const wallCream = createGeoBuilder();
    const wallSand = createGeoBuilder();
    const wallCoral = createGeoBuilder();
    const tileRed = createGeoBuilder();
    const darkB = createGeoBuilder();
    const whiteB = createGeoBuilder();
    const glassB = createGeoBuilder();
    const coralB = createGeoBuilder();
    const tealB = createGeoBuilder();
    const goldB = createGeoBuilder();
    const greenB = createGeoBuilder();
    const terraB = createGeoBuilder();
    const maneB = createGeoBuilder();
    const creamB = createGeoBuilder();
    const walls = [wallCream, wallSand, wallCoral];
    const signCols = [coralB, tealB, goldB, tileRed];

    // Shop rows: east row faces west (-x), west row faces east (+x).
    // West row leaves the south (z22..29) and north (z-20..-13)
    // connectors open; east row leaves the kiln plaza (z29..40) open.
    const rows = [];
    for (const z of [25, 15, 5, -5, -15, -25]) rows.push({ x: 49.2, z, face: -1, h: 5.6 + (Math.abs(z) % 3) * 0.5 });
    for (const z of [12, 2, -8]) rows.push({ x: 33.8, z, face: 1, h: 5.4 + (Math.abs(z) % 2) * 0.5 });
    rows.forEach((r, idx) => {
      const wb = walls[idx % walls.length];
      const frontX = r.x + r.face * 3.2;
      wb.box(r.x, r.h * 0.5, r.z, 6.4, r.h, 8.6);
      // Akagawara red-tile hip roof: sloped slab + ridge roll
      tileRed.slopedBox(r.x, r.h, r.h + 1.1, r.z, 7.2, 9.4, 4.6, 6.8);
      tileRed.cyl(r.x, r.h + 1.18, r.z, 0.22, 0.22, 6.8, 7, Math.PI / 2, 0, 0);
      // Roof shisa silhouette on two shops
      if (idx === 1 || idx === 7) {
        terraB.ellipsoid(r.x, r.h + 1.45, r.z + 2.4, 0.34, 0.3, 0.4, 8, 6);
        terraB.ellipsoid(r.x, r.h + 1.85, r.z + 2.55, 0.3, 0.28, 0.3, 8, 6);
      }
      const sb = signCols[idx % signCols.length];
      sb.box(frontX + r.face * 0.12, r.h - 0.7, r.z, 0.24, 1.0, 7.6); // sign band
      glassB.box(frontX + r.face * 0.06, 1.5, r.z - 1.7, 0.12, 2.7, 4.4);
      darkB.box(frontX + r.face * 0.06, 1.35, r.z + 2.3, 0.12, 2.7, 1.5);
      for (let i = 0; i < 3; i++) sb.box(frontX + r.face * 0.22, 2.45, r.z + 1.75 + i * 0.55, 0.1, 1.15, 0.48); // noren
      sb.box(frontX + r.face * 0.7, 3.05, r.z - 1.2, 1.5, 0.12, 6.0, 0, 0, r.face * -0.2); // awning
      // Yachimun pottery jars displayed in front of every shop
      for (const jz of [-3.4, 3.6]) {
        terraB.ellipsoid(frontX + r.face * 0.85, 0.62, r.z + jz, 0.5, 0.62, 0.5, 9, 7);
        terraB.cyl(frontX + r.face * 0.85, 1.32, r.z + jz, 0.3, 0.38, 0.28, 8);
        colliders.push({ x: frontX + r.face * 0.85, z: r.z + jz, r: 0.62 });
      }
      for (const wz of [-2.6, 0, 2.6]) {
        glassB.box(frontX + r.face * 0.06, 4.3, r.z + wz, 0.12, 1.05, 1.45);
        whiteB.box(frontX + r.face * 0.03, 3.72, r.z + wz, 0.1, 0.12, 1.65);
      }
      boxColliders.push({ minX: r.x - 3.2, maxX: r.x + 3.2, minZ: r.z - 4.3, maxZ: r.z + 4.3 });
    });

    // Noborigama climbing kiln (south plaza x50 z35): stepped chambers
    // climbing north, arched fire mouths, tall chimney. Virtual motif.
    const kilnSteps = [
      { z: 31.6, h: 1.3 }, { z: 33.4, h: 2.1 }, { z: 35.2, h: 2.9 }, { z: 37.0, h: 3.7 }
    ];
    for (const ks of kilnSteps) {
      terraB.slopedBox(50, 0, ks.h, ks.z, 5.6, 2.0, 4.8, 1.7);
      tileRed.box(50, ks.h + 0.14, ks.z, 5.0, 0.28, 1.9); // tile cap
      darkB.box(47.15, ks.h * 0.42, ks.z, 0.18, ks.h * 0.72, 0.95); // fire mouth (west face)
      goldB.box(47.02, ks.h * 0.36, ks.z, 0.1, ks.h * 0.44, 0.6); // fire glow
    }
    terraB.cyl(50, 6.4, 38.2, 0.55, 0.85, 5.6, 9); // chimney
    darkB.cyl(50, 9.3, 38.2, 0.62, 0.62, 0.35, 9); // chimney rim
    // Stacked firewood + finished pots beside the kiln
    for (let i = 0; i < 4; i++) darkB.cyl(46.6, 0.22 + (i > 1 ? 0.42 : 0), 31.2 + (i % 2) * 0.5, 0.2, 0.2, 1.7, 7, 0, 0, Math.PI / 2);
    for (const [px, pz] of [[46.4, 37.8], [47.3, 38.6], [46.5, 39.2]]) {
      terraB.ellipsoid(px, 0.5, pz, 0.42, 0.5, 0.42, 9, 7);
      terraB.cyl(px, 1.08, pz, 0.26, 0.32, 0.24, 8);
      colliders.push({ x: px, z: pz, r: 0.55 });
    }
    boxColliders.push({ minX: 46.9, maxX: 53.1, minZ: 30.4, maxZ: 39.4 });

    // Giant shisa statue at the beach end of the lane (fictional guardian).
    whiteB.box(44.2, 0.45, -30.8, 2.6, 0.9, 2.6); // limestone pedestal
    tileRed.box(44.2, 0.98, -30.8, 2.9, 0.18, 2.9);
    addDetailedShisa(terraB, maneB, creamB, 44.2, 1.07, -30.8, true, 2.1);
    colliders.push({ x: 44.2, z: -30.8, r: 1.7 });

    // Sakaemachi-motif market stalls along lane edges and plazas.
    const stallSpots = [
      [45.8, 19, -1], [45.8, -2, -1], [36.2, 16, 1],
      [36.2, -6, 1], [45.8, -27, -1], [36.2, 33, 1]
    ];
    for (const [sx, sz, face] of stallSpots) {
      darkB.box(sx, 0.95, sz, 1.5, 1.9, 2.6);
      coralB.box(sx + face * 0.35, 2.35, sz, 2.3, 0.14, 3.0, 0, 0, face * -0.18);
      goldB.box(sx + face * 0.78, 1.25, sz, 0.1, 0.5, 2.4);
      // Island fruit piles on the counter
      for (let i = 0; i < 3; i++) {
        greenB.ellipsoid(sx + face * 0.55, 1.62, sz - 0.8 + i * 0.8, 0.3, 0.24, 0.3, 7, 5);
        goldB.ellipsoid(sx + face * 0.55, 1.86, sz - 0.8 + i * 0.8, 0.2, 0.18, 0.2, 7, 5);
      }
      for (let i = 0; i < 3; i++) coralB.ellipsoid(sx + face * 0.95, 1.95, sz - 0.9 + i * 0.9, 0.2, 0.26, 0.2, 7, 5);
      colliders.push({ x: sx, z: sz, r: 1.15 });
    }

    // Benches + bougainvillea planters filling lane edges and connectors.
    const benchSpots = [
      [44.4, 28], [37.6, 10], [44.4, 0], [37.6, -16], [44.4, -19],
      [41, 38.8], [38.6, -33.4], [27, 27.8], [27, -18.8]
    ];
    for (const [bx, bz] of benchSpots) {
      const alongX = bz === 38.8 || bz === -33.4;
      tileRed.box(bx, 0.5, bz, alongX ? 2.2 : 0.6, 0.14, alongX ? 0.6 : 2.2);
      darkB.box(bx, 0.22, bz, alongX ? 1.9 : 0.45, 0.44, alongX ? 0.45 : 1.9);
      colliders.push({ x: bx, z: bz, r: 0.8 });
    }
    const planterSpots = [];
    for (let i = 0; i < 6; i++) { planterSpots.push([44.6, 31 - i * 11]); planterSpots.push([37.4, 27 - i * 11]); }
    for (let i = 0; i < 4; i++) planterSpots.push([24.5, 24 - i * 13]);
    for (const [px, pz] of planterSpots) {
      whiteB.box(px, 0.32, pz, 0.9, 0.64, 0.9);
      greenB.ellipsoid(px, 0.95, pz, 0.55, 0.45, 0.55, 8, 6);
      coralB.ellipsoid(px, 1.28, pz, 0.4, 0.3, 0.4, 8, 6); // bougainvillea bloom
      colliders.push({ x: px, z: pz, r: 0.62 });
    }

    const addB = (b, mat) => group.add(new THREE.Mesh(b.build(), mat));
    addB(wallCream, new THREE.MeshToonMaterial({ color: 0xf5eedd, gradientMap: grad }));
    addB(wallSand, new THREE.MeshToonMaterial({ color: 0xeed9b8, gradientMap: grad }));
    addB(wallCoral, new THREE.MeshToonMaterial({ color: 0xf6d9cf, gradientMap: grad }));
    addB(tileRed, new THREE.MeshToonMaterial({ color: 0xb23a2e, gradientMap: grad }));
    addB(darkB, new THREE.MeshToonMaterial({ color: 0x3a2c28, gradientMap: grad }));
    addB(whiteB, new THREE.MeshToonMaterial({ color: 0xfffaf0, gradientMap: grad }));
    addB(glassB, new THREE.MeshBasicMaterial({ color: 0xbfe6f2 }));
    addB(coralB, new THREE.MeshBasicMaterial({ color: 0xff6b81 }));
    addB(tealB, new THREE.MeshBasicMaterial({ color: 0x00b8c8 }));
    addB(goldB, new THREE.MeshToonMaterial({ color: 0xe6b95c, gradientMap: grad }));
    addB(greenB, new THREE.MeshToonMaterial({ color: 0x2e7d4f, gradientMap: grad }));
    addB(terraB, new THREE.MeshToonMaterial({ color: 0xc96f4a, gradientMap: grad }));
    addB(maneB, new THREE.MeshToonMaterial({ color: 0x8a4b2a, gradientMap: grad }));
    addB(creamB, new THREE.MeshToonMaterial({ color: 0xfff3d6, gradientMap: grad }));

    // Fukugi street trees (instanced, two canopy tones via color).
    const treeSpots = [];
    for (let i = 0; i < 5; i++) { treeSpots.push([44.8, 26 - i * 13]); treeSpots.push([37.2, 19 - i * 13]); }
    treeSpots.push([39, 37], [52, -33], [38, -33], [20, 27]);
    const trunkB = createGeoBuilder();
    trunkB.cyl(0, 1.5, 0, 0.17, 0.26, 3.0, 7);
    const canopyB = createGeoBuilder();
    canopyB.ellipsoid(0, 4.1, 0, 1.8, 1.3, 1.8, 9, 6);
    canopyB.ellipsoid(0.95, 3.5, 0.4, 1.05, 0.82, 1.05, 7, 5);
    const trunks = new THREE.InstancedMesh(trunkB.build(),
      new THREE.MeshToonMaterial({ color: 0x5c4632, gradientMap: grad }), treeSpots.length);
    const canopies = new THREE.InstancedMesh(canopyB.build(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), treeSpots.length);
    const colTmp = new THREE.Color();
    const canopyCols = [0x1e6b3c, 0x2e7d4f, 0x3f9e57, 0x256b45];
    treeSpots.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      canopies.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(canopyCols[i % canopyCols.length]);
      canopies.setColorAt(i, colTmp);
      colliders.push({ x: tx, z: tz, r: 0.58 });
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    group.add(trunks, canopies);

    // Street lamps (instanced poles + warm bulbs).
    const lampSpots = [];
    for (let i = 0; i < 6; i++) { lampSpots.push([43.8, 34 - i * 12]); lampSpots.push([38.2, 28 - i * 12]); }
    lampSpots.push([24, 27.6], [24, -18.6], [54, 37.8], [54, 32.2]);
    const poleB = createGeoBuilder();
    poleB.cyl(0, 1.6, 0, 0.09, 0.14, 3.2, 6);
    const poles = new THREE.InstancedMesh(poleB.build(),
      new THREE.MeshToonMaterial({ color: 0x4b3a30, gradientMap: grad }), lampSpots.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), lampSpots.length);
    lampSpots.forEach(([lx, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 0, lz);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 3.35, lz);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.4 });
    });
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    group.add(poles, bulbs);

    // Lantern rows strung across the pottery street (instanced spheres).
    const lanternSpots = [];
    for (const lz of [30, 18, 6, -6, -18, -29]) {
      for (let i = 0; i < 5; i++) lanternSpots.push([37.8 + i * 1.65, 4.5 - Math.abs(i - 2) * 0.2, lz]);
    }
    const lanterns = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), lanternSpots.length);
    lanternSpots.forEach(([lx, ly, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1.25, 1);
      dummy.position.set(lx, ly, lz);
      dummy.updateMatrix();
      lanterns.setMatrixAt(i, dummy.matrix);
    });
    lanterns.instanceMatrix.needsUpdate = true;
    group.add(lanterns);

    // Virtual district signs (no real shop names).
    const signs = [
      { x: 45.9, z: 5, ry: -Math.PI / 2, title: '壺屋やちむん通り', sub: 'TSUBOYA YACHIMUN · 陶器の街', bg: '#2e1408', fg: '#ffd166', bd: '#ff6b81' },
      { x: 36.9, z: 2, ry: Math.PI / 2, title: '栄町ことば横丁', sub: 'SAKAEMACHI ALLEY · 島の台所', bg: '#0c2b26', fg: '#5eead4', bd: '#00b8c8' },
      { x: 41, z: 39.6, ry: 0, title: '壺屋 · 登り窯広場', sub: 'TSUBOYA · NOBORIGAMA KILN', bg: '#26140c', fg: '#fde047', bd: '#ff7a2f' }
    ];
    for (const sg of signs) {
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 128;
      const ctx = cv.getContext('2d');
      drawSignCell(ctx, 0, 0, 512, 128, sg.title, sg.sub, sg.bg, sg.fg, sg.bd, 44, 24);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 1.15),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      mesh.position.set(sg.x, 4.0, sg.z);
      mesh.rotation.y = sg.ry;
      group.add(mesh);
    }
  }

  // Cycle 334/375: Batch all 15 Okinawa NPCs (legs, torso, aprons, arms, head, hair, 5 hat types, rings, gems) into 14 InstancedMeshes!

  // Cycle 460 (user feedback): Okinawa still read as one straight
  // street with an east spur. West expands to x -56 as a loop:
  // Heiwa-dori covered market lane, Tomari fish-market plaza south
  // (fishing boats, crates, ice stalls), Naminoue shrine cliff plaza
  // north overlooking the sea — benchmarked on the real Naha market
  // arcades and Naminoue-gu, virtual shop names only.
  function buildHeiwaDistrict(group, grad) {
    const dummy = new THREE.Object3D();
    const wallB = createGeoBuilder();
    const darkB = createGeoBuilder();
    const coralB = createGeoBuilder();
    const tealB = createGeoBuilder();
    const goldB = createGeoBuilder();
    const greenB = createGeoBuilder();
    const redB = createGeoBuilder();
    const stoneB = createGeoBuilder();
    const signCols = [coralB, tealB, goldB, redB];

    // Market rows: west row faces east, east row faces west. East row
    // leaves both connectors open; west row leaves both plazas open.
    const rows = [];
    for (const z of [25, 15, 5, -5, -15, -25]) rows.push({ x: -49.2, z, face: 1, h: 5.6 + (Math.abs(z) % 3) * 0.5 });
    for (const z of [12, 2, -8]) rows.push({ x: -33.8, z, face: -1, h: 5.4 + (Math.abs(z) % 2) * 0.5 });
    rows.forEach((r, idx) => {
      const frontX = r.x + r.face * 3.2;
      wallB.box(r.x, r.h * 0.5, r.z, 6.4, r.h, 8.6);
      redB.slopedBox(r.x, r.h, r.h + 1.1, r.z, 7.2, 9.4, 4.6, 6.8); // akagawara roof
      redB.cyl(r.x, r.h + 1.18, r.z, 0.22, 0.22, 6.8, 7, Math.PI / 2, 0, 0);
      const sb = signCols[idx % signCols.length];
      sb.box(frontX + r.face * 0.12, r.h - 0.7, r.z, 0.24, 1.0, 7.6);
      tealB.box(frontX + r.face * 0.06, 1.5, r.z - 1.7, 0.12, 2.7, 4.4);
      darkB.box(frontX + r.face * 0.06, 1.35, r.z + 2.3, 0.12, 2.7, 1.5);
      for (let i = 0; i < 3; i++) sb.box(frontX + r.face * 0.22, 2.45, r.z + 1.75 + i * 0.55, 0.1, 1.15, 0.48);
      sb.box(frontX + r.face * 0.7, 3.05, r.z - 1.2, 1.5, 0.12, 6.0, 0, 0, r.face * -0.2);
      for (const wz of [-2.6, 0, 2.6]) {
        goldB.box(frontX + r.face * 0.06, 4.3, r.z + wz, 0.12, 1.05, 1.45);
      }
      boxColliders.push({ minX: r.x - 3.2, maxX: r.x + 3.2, minZ: r.z - 4.3, maxZ: r.z + 4.3 });
    });

    // Tomari fish-market plaza south: fishing boat, fish crates, ice.
    darkB.ellipsoid(-50, 0.55, 35, 1.3, 0.65, 3.8, 8, 5); // hull
    tealB.box(-50, 1.15, 35, 1.9, 0.16, 3.8); // deck
    darkB.cyl(-50, 2.6, 35, 0.09, 0.12, 3.0, 6); // mast
    coralB.box(-50, 3.6, 35.9, 0.08, 1.5, 1.7, 0.35, 0, 0); // sail
    boxColliders.push({ minX: -51.6, maxX: -48.4, minZ: 31.2, maxZ: 38.8 });
    for (const [cx, cz] of [[-45.5, 32], [-45.5, 35], [-45.5, 38], [-54, 32.5], [-54, 37.5]]) {
      goldB.box(cx, 0.4, cz, 1.1, 0.8, 1.1);
      tealB.box(cx, 0.88, cz, 0.95, 0.16, 0.95); // ice top
      colliders.push({ x: cx, z: cz, r: 0.85 });
    }

    // Naminoue shrine cliff plaza north: vermilion torii, shrine hall,
    // stone lanterns, cliff rail over the sea.
    for (const gx of [-49.2, -44.8]) {
      redB.cyl(gx, 2.3, -30.5, 0.32, 0.38, 4.6, 8);
      colliders.push({ x: gx, z: -30.5, r: 0.55 });
    }
    redB.box(-47, 4.85, -30.5, 6.4, 0.45, 0.5);
    redB.box(-47, 3.9, -30.5, 5.2, 0.35, 0.4);
    wallB.box(-52.5, 1.9, -33.5, 4.6, 3.8, 4.2); // shrine hall
    redB.slopedBox(-52.5, 3.8, 5.0, -33.5, 5.6, 5.2, 3.4, 3.8);
    goldB.box(-50.15, 1.6, -33.5, 0.14, 2.4, 1.6); // hall doors
    boxColliders.push({ minX: -54.8, maxX: -50.2, minZ: -35.6, maxZ: -31.4 });
    for (const [lx, lz] of [[-44, -33.5], [-44, -35.2], [-49.5, -35.2]]) {
      stoneB.cyl(lx, 0.8, lz, 0.16, 0.22, 1.6, 6);
      goldB.box(lx, 1.85, lz, 0.55, 0.5, 0.55);
      stoneB.box(lx, 2.3, lz, 0.85, 0.18, 0.85);
      colliders.push({ x: lx, z: lz, r: 0.55 });
    }
    darkB.box(-47, 1.05, -35.9, 12.0, 0.14, 0.14); // cliff rail
    for (let px = -52.6; px <= -41.4; px += 1.6) darkB.box(px, 0.55, -35.9, 0.14, 1.1, 0.14);

    // Market stalls along lane edges and plazas.
    const stallSpots = [
      [-45.8, 19, 1], [-45.8, -2, 1], [-36.2, 16, -1],
      [-36.2, -6, -1], [-45.8, -32, 1], [-36.2, 33, -1]
    ];
    for (const [sx, sz, face] of stallSpots) {
      darkB.box(sx, 0.95, sz, 1.5, 1.9, 2.6);
      coralB.box(sx + face * 0.35, 2.35, sz, 2.3, 0.14, 3.0, 0, 0, face * -0.18);
      goldB.box(sx + face * 0.78, 1.25, sz, 0.1, 0.5, 2.4);
      for (let i = 0; i < 3; i++) tealB.ellipsoid(sx + face * 0.95, 1.95, sz - 0.9 + i * 0.9, 0.2, 0.26, 0.2, 7, 5);
      colliders.push({ x: sx, z: sz, r: 1.15 });
    }

    // Benches + planters on lane edges, connectors and plazas.
    const benchSpots = [
      [-44.4, 28], [-37.6, 10], [-44.4, 0], [-37.6, -16], [-44.4, -19],
      [-41, 38.8], [-41, -34.5], [-27, 27.8], [-27, -18.8]
    ];
    for (const [bx, bz] of benchSpots) {
      const alongX = bz === 38.8 || bz === -34.5;
      coralB.box(bx, 0.5, bz, alongX ? 2.2 : 0.6, 0.14, alongX ? 0.6 : 2.2);
      darkB.box(bx, 0.22, bz, alongX ? 1.9 : 0.45, 0.44, alongX ? 0.45 : 1.9);
      colliders.push({ x: bx, z: bz, r: 0.8 });
    }
    const planterSpots = [];
    for (let i = 0; i < 6; i++) { planterSpots.push([-44.6, 31 - i * 11]); planterSpots.push([-37.4, 27 - i * 11]); }
    for (let i = 0; i < 4; i++) planterSpots.push([-24.5, 24 - i * 13]);
    for (const [px, pz] of planterSpots) {
      darkB.box(px, 0.32, pz, 0.9, 0.64, 0.9);
      greenB.ellipsoid(px, 0.95, pz, 0.55, 0.45, 0.55, 8, 6);
      colliders.push({ x: px, z: pz, r: 0.62 });
    }

    const addB = (b, mat) => group.add(new THREE.Mesh(b.build(), mat));
    addB(wallB, new THREE.MeshToonMaterial({ color: 0xf7ecd8, gradientMap: grad }));
    addB(darkB, new THREE.MeshToonMaterial({ color: 0x4a3626, gradientMap: grad }));
    addB(coralB, new THREE.MeshBasicMaterial({ color: 0xff6b81 }));
    addB(tealB, new THREE.MeshBasicMaterial({ color: 0x00b8c8 }));
    addB(goldB, new THREE.MeshToonMaterial({ color: 0xe6b95c, gradientMap: grad }));
    addB(greenB, new THREE.MeshToonMaterial({ color: 0x3e8e5a, gradientMap: grad }));
    addB(redB, new THREE.MeshToonMaterial({ color: 0xb23a2a, gradientMap: grad }));
    addB(stoneB, new THREE.MeshToonMaterial({ color: 0x9c9a92, gradientMap: grad }));

    // Palm street trees (instanced trunks + frond canopies).
    const treeSpots = [];
    for (let i = 0; i < 5; i++) { treeSpots.push([-44.8, 26 - i * 13]); treeSpots.push([-37.2, 19 - i * 13]); }
    treeSpots.push([-39, 37], [-52, -30], [-39, -34], [-20, 27]);
    const trunkB = createGeoBuilder();
    trunkB.cyl(0, 2.2, 0, 0.16, 0.26, 4.4, 7);
    const canopyB = createGeoBuilder();
    canopyB.ellipsoid(0, 4.9, 0, 1.9, 0.55, 1.9, 9, 5);
    canopyB.ellipsoid(0, 4.45, 0, 1.35, 0.45, 1.35, 8, 5);
    const trunks = new THREE.InstancedMesh(trunkB.build(),
      new THREE.MeshToonMaterial({ color: 0x8a6a4a, gradientMap: grad }), treeSpots.length);
    const canopies = new THREE.InstancedMesh(canopyB.build(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), treeSpots.length);
    const colTmp = new THREE.Color();
    const canopyCols = [0x2e9e6b, 0x3e8e5a, 0x57b368, 0x2e9e6b];
    treeSpots.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, i * 1.3, 0.06);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      canopies.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(canopyCols[i % canopyCols.length]);
      canopies.setColorAt(i, colTmp);
      colliders.push({ x: tx, z: tz, r: 0.58 });
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    group.add(trunks, canopies);

    // Street lamps (instanced poles + warm bulbs).
    const lampSpots = [];
    for (let i = 0; i < 6; i++) { lampSpots.push([-43.8, 34 - i * 12]); lampSpots.push([-38.2, 28 - i * 12]); }
    lampSpots.push([-24, 27.6], [-54, 37.8]);
    const poleB = createGeoBuilder();
    poleB.cyl(0, 1.6, 0, 0.09, 0.14, 3.2, 6);
    const poles = new THREE.InstancedMesh(poleB.build(),
      new THREE.MeshToonMaterial({ color: 0x4b4257, gradientMap: grad }), lampSpots.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), lampSpots.length);
    lampSpots.forEach(([lx, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 0, lz);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 3.35, lz);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.4 });
    });
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    group.add(poles, bulbs);

    // Lantern rows across the market lane (instanced spheres).
    const lanternSpots = [];
    for (const lz of [30, 18, 6, -6, -18, -28]) {
      for (let i = 0; i < 5; i++) lanternSpots.push([-44.2 + i * 1.65, 4.5 - Math.abs(i - 2) * 0.2, lz]);
    }
    const lanterns = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), lanternSpots.length);
    lanternSpots.forEach(([lx, ly, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1.25, 1);
      dummy.position.set(lx, ly, lz);
      dummy.updateMatrix();
      lanterns.setMatrixAt(i, dummy.matrix);
    });
    lanterns.instanceMatrix.needsUpdate = true;
    group.add(lanterns);

    // Virtual district signs (no real shop names).
    const signs = [
      { x: -45.9, z: 5, ry: Math.PI / 2, title: '平和通り', sub: 'HEIWA-DORI MARKET', bg: '#0c2730', fg: '#5eead4', bd: '#00b8c8' },
      { x: -36.9, z: 2, ry: -Math.PI / 2, title: '波の上宮', sub: 'NAMINOUE SHRINE', bg: '#2b0d0d', fg: '#fca5a5', bd: '#dc2626' },
      { x: -41, z: 39.6, ry: 0, title: '泊いゆまち', sub: 'TOMARI FISH MARKET', bg: '#0c2730', fg: '#7dd3fc', bd: '#0284c7' }
    ];
    for (const sg of signs) {
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 128;
      const ctx = cv.getContext('2d');
      drawSignCell(ctx, 0, 0, 512, 128, sg.title, sg.sub, sg.bg, sg.fg, sg.bd, 44, 24);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 1.15),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      mesh.position.set(sg.x, 4.0, sg.z);
      mesh.rotation.y = sg.ry;
      group.add(mesh);
    }
  }

  function buildOkinawaNpcs(group, grad) {
    const G = getCharGeo();
    const nN = OKINAWA_NPCS.length;
    const mCounts = Toon.monsterNpcPoolCounts ? Toon.monsterNpcPoolCounts(OKINAWA_NPCS) : { leg: 0, torso: 0, arm: 0, hair: 0 }; // cycle 487
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const skinMat = Toon.toonMat(0xffe1c6);
    const capMat = Toon.toonMat(0x0284c7);
    const strawMat = Toon.toonMat(0xf5d78e);
    const hachimakiMat = Toon.toonMat(0xf8fafc);
    const glassesMat = Toon.toonMat(0x2d2424);
    const shadowMat = Toon.makeContactShadow(0.65, 0.65).material;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.68 });
    const gemMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    let apronCount = 0;
    let capCount = 0;
    let strawCount = 0;
    let hachimakiCount = 0;
    let bunCount = 0;
    let glassesCount = 0;

    npcs = OKINAWA_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const apronSlot = def.apron ? apronCount++ : -1;
      const capSlot = def.hat === 'cap' ? capCount++ : -1;
      const strawSlot = def.hat === 'straw' ? strawCount++ : -1;
      const hachimakiSlot = def.hat === 'hachimaki' ? hachimakiCount++ : -1;
      const bunSlot = def.hat === 'bun' ? bunCount++ : -1;
      const glassesSlot = def.hat === 'glasses' ? glassesCount++ : -1;

      colliders.push({ x: def.x, z: def.z, r: 0.72 });
      const labelEl = makeLabel(
        'world-marker npc-bubble interactive-marker' + (done ? ' done' : ''),
        `<span class="nb-name">${def.name} (${def.role})${done ? ' ✓' : ''}</span><span class="nb-title">${def.titleKo}</span>`
      );
      const entry = {
        ...def,
        done,
        phase: idx * 1.07,
        apronSlot,
        capSlot,
        strawSlot,
        hachimakiSlot,
        bunSlot,
        glassesSlot,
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

    const nShadow = new THREE.InstancedMesh(G.shadowPlane, shadowMat, nN);
    const nLeg = new THREE.InstancedMesh(G.leg, whiteToon, (nN * 2) + mCounts.leg);
    const nTorso = new THREE.InstancedMesh(G.torso, whiteToon, (nN) + mCounts.torso);
    const nApron = apronCount ? new THREE.InstancedMesh(G.apron, whiteToon, apronCount) : null;
    const nArm = new THREE.InstancedMesh(G.arm, whiteToon, (nN * 2) + mCounts.arm);
    const nHead = new THREE.InstancedMesh(G.head, skinMat, nN);
    const nHair = new THREE.InstancedMesh(G.hair, whiteToon, (nN) + mCounts.hair);
    const nCap = capCount ? new THREE.InstancedMesh(G.cap, capMat, capCount) : null;
    const nStraw = strawCount ? new THREE.InstancedMesh(G.straw, strawMat, strawCount) : null;
    const nHachimaki = hachimakiCount ? new THREE.InstancedMesh(G.hachimaki, hachimakiMat, hachimakiCount) : null;
    const nBun = bunCount ? new THREE.InstancedMesh(G.bun, whiteToon, bunCount) : null;
    const nGlasses = glassesCount ? new THREE.InstancedMesh(G.glasses, glassesMat, glassesCount) : null;
    const nRing = new THREE.InstancedMesh(G.ring, ringMat, nN);
    const nGem = new THREE.InstancedMesh(G.gem, gemMat, nN);

    npcInst = {
      shadow: nShadow, leg: nLeg, torso: nTorso, apron: nApron,
      arm: nArm, head: nHead, hair: nHair,
      cap: nCap, straw: nStraw, hachimaki: nHachimaki, bun: nBun, glasses: nGlasses,
      ring: nRing, gem: nGem
    };
    if (Toon.assignMonsterNpcParts) Toon.assignMonsterNpcParts(npcs, npcInst, mCounts, THREE.Color); // cycle 487

    const colTmp = new THREE.Color();
    npcs.forEach((n, i) => {
      colTmp.setHex(n.pantsColor || 0x1e293b);
      nLeg.setColorAt(i * 2, colTmp);
      nLeg.setColorAt(i * 2 + 1, colTmp);

      const outfitCol = n.outfit || 0xff6b81;
      colTmp.setHex(outfitCol);
      nTorso.setColorAt(i, colTmp);
      nArm.setColorAt(i * 2, colTmp);
      nArm.setColorAt(i * 2 + 1, colTmp);

      if (n.apronSlot >= 0 && nApron) {
        colTmp.setHex(n.apronColor || 0xf5e6cc);
        nApron.setColorAt(n.apronSlot, colTmp);
      }

      colTmp.setHex(n.hair || 0x27272a);
      nHair.setColorAt(i, colTmp);

      if (n.bunSlot >= 0 && nBun) {
        colTmp.setHex(n.hair || 0x1c1917);
        nBun.setColorAt(n.bunSlot, colTmp);
      }

      const ringColor = n.done ? 0x00b8c8 : (n.grade === 'C' ? 0xff6b81 : 0xf97316);
      colTmp.setHex(ringColor);
      nRing.setColorAt(i, colTmp);
      nGem.setColorAt(i, colTmp);

      syncNpcPose(n, i, n.yaw || 0, 1.02, 0, -0.14, 2.62, 0);
    });

    const allNpcMeshes = [
      nShadow, nLeg, nTorso, nApron, nArm, nHead, nHair,
      nCap, nStraw, nHachimaki, nBun, nGlasses, nRing, nGem
    ];
    for (const m of allNpcMeshes) {
      if (!m) continue;
      m.frustumCulled = false;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      group.add(m);
    }
  }

  function syncPedPose(p, i, sw, time) {
    // Cycle 366 (G2): arms + head look + bob via shared walk pose.
    const pose = Toon.pedestrianWalkPose ? Toon.pedestrianWalkPose(i, time || 0, p.phase, sw)
      : { armLx: -sw * 0.9, armLz: 0.14, armRx: sw * 0.9, armRz: -0.14, headX: 0, headY: 0, bob: 0 };
    const by = pose.bob;
    if (!pedInst) return;
    const yaw = p.yaw;
    setInstPart(pedInst.shadow, i, p.x, 0, p.z, 0, 0, 0.04, 0, -Math.PI / 2, 0, 0, 1.0, 1.0, 1);
    setInstPart(pedInst.leg, i * 2, p.x, 0, p.z, yaw, -0.11, 0.33, 0, sw, 0, 0);
    setInstPart(pedInst.leg, i * 2 + 1, p.x, 0, p.z, yaw, 0.11, 0.33, 0, -sw, 0, 0);
    setInstPart(pedInst.torso, i, p.x, by, p.z, yaw, 0, 1.02, 0, 0, 0, 0);
    setInstPart(pedInst.head, i, p.x, by, p.z, yaw, 0, 1.66, 0, pose.headX, pose.headY, 0);
    setInstPart(pedInst.hair, i, p.x, by, p.z, yaw, 0, 1.7, 0, pose.headX, pose.headY, 0);
    if (pedInst.arm) {
      setInstPart(pedInst.arm, i * 2, p.x, by, p.z, yaw, -0.34, 1.08, 0, pose.armLx, 0, pose.armLz);
      setInstPart(pedInst.arm, i * 2 + 1, p.x, by, p.z, yaw, 0.34, 1.08, 0, pose.armRx, 0, pose.armRz);
    }
  }

  // Cycle 334/375: Batch all 15 strolling Okinawa pedestrians into instanced pools!

  // Cycle 374: Polyfork free GLB props in the village (user feedback:
  // apply Polyfork more widely). GLB only, CC BY 4.0 / Polyfork license;
  // credits in game/assets/models/POLYFORK-CREDITS.md + in-game credits.
  // Async mount via ShibuyaAssets; failure keeps the procedural scene.
  // glbDraws (prims x mounts) counted in stats for the <=150 budget.
  const POLYFORK_VILLAGE_PROPS = Object.freeze([
      { file: 'pf_palm-tree', src: 'palm-tree-a307da', bytes: 75992, tris: 645, prims: 2, r: 0.7,
        mounts: [{ x: 20, z: -34, scale: 1.2, rotY: 0.4 }, { x: -20, z: -34, scale: 1.2, rotY: 2.2 }, { x: 22, z: 14, scale: 1.1, rotY: 1.1 },
          { x: 54, z: -31, scale: 1.2, rotY: 1.7 }, { x: 38.5, z: 36, scale: 1.1, rotY: 2.9 },
          { x: -54.5, z: 28, scale: 1.2, rotY: 0.9 }, { x: -54.5, z: -24, scale: 1.2, rotY: 2.4 }] }, // cycle 466 Heiwa west edge
      { file: 'pf_spirit-lantern', src: 'spirit-lantern-8d1bfc', bytes: 96612, tris: 732, prims: 7, r: 0.5,
        mounts: [{ x: 9.2, z: -29.5, scale: 1, rotY: 0 }, { x: 46.3, z: 30.6, scale: 1, rotY: 0.6 }] },
      // Cycle 447: Okinawa was the emptier of Okinawa/Sapporo (7 mounts,
      // 2 unique GLBs vs 9 mounts / 4 GLBs; 116/150 draws). Seven mounts
      // of already-credited GLBs dress the Tsuboya lane edges, kiln
      // plaza, beach promenade and both connectors, clear of the
      // stroller lanes (x 38.6/41.2/43.6), connector routes
      // (z 25.8/-15.4), promenade route (z -32.5), stalls, planters,
      // trees, kiln and giant shisa.
      { file: 'pf_park-bench', src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, r: 0.8,
        mounts: [{ x: 36.4, z: -24, scale: 1, rotY: Math.PI / 2 }, { x: 45.9, z: 16, scale: 1, rotY: -Math.PI / 2 },
          { x: -35.9, z: 36.5, scale: 1, rotY: -Math.PI / 2 }] }, // cycle 466 Tomari plaza edge
      { file: 'pf_cafe-table', src: 'cafe-table-set-1868d1', bytes: 63772, tris: 540, prims: 2, r: 0.9,
        mounts: [{ x: 40.5, z: 34.5, scale: 1, rotY: 0.4 }, { x: 48.5, z: -34.6, scale: 1, rotY: 1.9 }] },
      { file: 'pf_vending-machine', src: 'vending-machine-471c29', bytes: 81448, tris: 692, prims: 2, r: 0.7,
        mounts: [{ x: 24, z: 28.6, scale: 1, rotY: Math.PI }] },
      { file: 'pf_street-lamp', src: 'street-lamp-b4fa26', bytes: 49772, tris: 422, prims: 1, r: 0.45,
        mounts: [{ x: 24, z: -19.2, scale: 1, rotY: 0 }, { x: 36.4, z: 21.5, scale: 1, rotY: 0 },
          { x: -35.9, z: -33, scale: 1, rotY: 0 }] } // cycle 466 Naminoue plaza edge
  ]);
  let polyforkGlbDraws = 0;
  function buildPolyforkVillageProps(group) {
    let draws = 0;
    const Assets = (typeof window !== 'undefined' && window.ShibuyaAssets) || null;
    for (const def of POLYFORK_VILLAGE_PROPS) {
      for (const m of def.mounts) {
        draws += def.prims;
        colliders.push({ x: m.x, z: m.z, r: def.r });
        if (Assets && Assets.mount) {
          Assets.mount(def.file, group, { x: m.x, y: 0, z: m.z, rotY: m.rotY || 0, scale: m.scale || 1 });
        }
      }
    }
    polyforkGlbDraws = draws;
    return draws;
  }

  function buildPedestrians(group, grad) {
    const G = getCharGeo();
    const routes = [
      { ax: -2.0, az: 22, bx: -2.0, bz: -16, outfit: 0xff6b81, hair: 0x1c1917, speed: 1.26 },
      { ax: 2.0, az: -16, bx: 2.0, bz: 22, outfit: 0x00b8c8, hair: 0x292524, speed: 1.24 },
      { ax: -1.4, az: -16, bx: -1.4, bz: -34, outfit: 0xf97316, hair: 0x1f1924, speed: 1.2 },
      { ax: 1.4, az: -34, bx: 1.4, bz: -16, outfit: 0x14b8a6, hair: 0x3b271c, speed: 1.22 },
      { ax: -3.4, az: 33, bx: 3.4, bz: 33, outfit: 0xfb7185, hair: 0x78350f, speed: 1.18 },
      { ax: -17.5, az: 16, bx: -17.5, bz: -12, outfit: 0x0ea5e9, hair: 0x292524, speed: 1.18 },
      { ax: -10.5, az: -29, bx: 8.5, bz: -29, outfit: 0xfacc15, hair: 0x1e293b, speed: 1.2 },
      { ax: -6.5, az: 26, bx: 6.5, bz: 26, outfit: 0x38bdf8, hair: 0x1c1917, speed: 1.22 },
      // Cycle 348 (G3 edge life): Shuri Una courtyard stroller (east ceremonial court)
      { ax: 9.0, az: -15.8, bx: 22.0, bz: -15.8, outfit: 0xe879f9, hair: 0x1c1917, speed: 1.14 },
      // Cycle 375: Tsuboya lane / connector / promenade strollers
      { ax: 43.6, az: 36, bx: 43.6, bz: -26, outfit: 0xff6b81, hair: 0x1c1917, speed: 1.24 },
      { ax: 38.6, az: -27, bx: 38.6, bz: 35, outfit: 0x00b8c8, hair: 0x3b271c, speed: 1.28 },
      { ax: 41.2, az: 22, bx: 41.2, bz: -18, outfit: 0xf59e0b, hair: 0x27272a, speed: 1.22 },
      { ax: 18, az: 25.8, bx: 42, bz: 25.8, outfit: 0xec4899, hair: 0x1e293b, speed: 1.2 },
      { ax: 42, az: -15.4, bx: 18, bz: -15.4, outfit: 0x38bdf8, hair: 0x292524, speed: 1.18 },
      { ax: 39.5, az: -32.5, bx: 50, bz: -32.5, outfit: 0xa3e635, hair: 0x1c1917, speed: 1.16 },
      // Cycle 413 (G2/G3): pier + airport strollers. Landmark audit:
      // glass-boat/pier tip and the Sapporo airport counter were the
      // emptiest walked paths (nearest ped route 15.3m / 12.8m); the
      // walkable pier deck (z -34..-46) had no pedestrians at all.
      { ax: -2.2, az: -34, bx: -2.2, bz: -44, outfit: 0x38bdf8, hair: 0x1c1917, speed: 1.12 },
      { ax: 2.2, az: -44, bx: 2.2, bz: -34, outfit: 0xfbbf24, hair: 0x3b271c, speed: 1.14 },
      { ax: -3.0, az: 34, bx: -3.0, bz: 44, outfit: 0x2dd4bf, hair: 0x292524, speed: 1.18 },
      { ax: 3.0, az: 44, bx: 3.0, bz: 34, outfit: 0xfb7185, hair: 0x1f1924, speed: 1.16 },
      // Cycle 460: Heiwa lane / connector strollers
      { ax: -43.6, az: 36, bx: -43.6, bz: -26, outfit: 0xff6b81, hair: 0x1c1917, speed: 1.24 },
      { ax: -38.6, az: -27, bx: -38.6, bz: 35, outfit: 0x00b8c8, hair: 0x3b271c, speed: 1.28 },
      { ax: -41.2, az: 22, bx: -41.2, bz: -18, outfit: 0xf59e0b, hair: 0x27272a, speed: 1.22 },
      { ax: -18, az: 25.8, bx: -42, bz: 25.8, outfit: 0xec4899, hair: 0x1e293b, speed: 1.2 },
      { ax: -42, az: -15.4, bx: -18, bz: -15.4, outfit: 0x38bdf8, hair: 0x292524, speed: 1.18 },
      { ax: -39.5, az: -32.5, bx: -50, bz: -32.5, outfit: 0xa3e635, hair: 0x1c1917, speed: 1.16 },
      // Cycle 531 (G2/G3): Okinawa/Sapporo tied fewest village peds
      // (25). Kiln/Tomari plaza outer edges and both shop-row back
      // alleys were 4-10m+ from the nearest route; lanes clear the
      // kiln/boat boxes, crates, lamps, benches and Polyfork palms.
      { ax: 55.2, az: 29, bx: 55.2, bz: 39, outfit: 0xfb7185, hair: 0x1c1917, speed: 1.14 },
      { ax: 37.5, az: 39.8, bx: 44.5, bz: 39.8, outfit: 0x2dd4bf, hair: 0x3b271c, speed: 1.12 },
      { ax: -55.2, az: 39, bx: -55.2, bz: 29, outfit: 0xfbbf24, hair: 0x292524, speed: 1.14 },
      { ax: -44.5, az: 39.8, bx: -37.5, bz: 39.8, outfit: 0x38bdf8, hair: 0x1f1924, speed: 1.12 },
      { ax: 54.8, az: -20, bx: 54.8, bz: 20, outfit: 0xa3e635, hair: 0x27272a, speed: 1.18 },
      { ax: -54.8, az: 20, bx: -54.8, bz: -20, outfit: 0xec4899, hair: 0x1e293b, speed: 1.18 },
      // Cycle 538 (G2/G3): Okinawa/Sapporo tied fewest village peds
      // (31). The central beach strip was 15.5m from a route, the
      // south airport plaza wings 12.4m and both central side streets
      // 10.5-18m; six lanes reuse the instanced pools (draws unchanged)
      // and clear palms, bougainvillea, market boxes and shop rows.
      { ax: 8, az: -33.8, bx: 34, bz: -33.8, outfit: 0x0ea5e9, hair: 0x27272a, speed: 1.16 },
      { ax: -34, az: -33.8, bx: -8, bz: -33.8, outfit: 0xf43f5e, hair: 0x3b271c, speed: 1.18 },
      { ax: 8, az: 40.5, bx: 24, bz: 40.5, outfit: 0x84cc16, hair: 0x1f1924, speed: 1.2 },
      { ax: -24, az: 40.5, bx: -8, bz: 40.5, outfit: 0x9333ea, hair: 0x292524, speed: 1.22 },
      { ax: 20.5, az: -8, bx: 20.5, bz: 10, outfit: 0x14b8a6, hair: 0x1c1917, speed: 1.24 },
      { ax: -28, az: 10, bx: -28, bz: -8, outfit: 0xf59e0b, hair: 0x27272a, speed: 1.22 },
      // Cycle 546 (G2/G3): Okinawa/Sapporo tied fewest village peds
      // (37). Painted-ground audit: both shop aprons were 7.5m from
      // a route, the inner beach band 8.8m and the far south-plaza
      // wings 11.0m; six lanes reuse the instanced pools (draws
      // unchanged) and clear apron trees/planters, beach palms,
      // bougainvillea and the south flank buildings.
      { ax: 33.8, az: -10, bx: 33.8, bz: 19, outfit: 0xff4d8d, hair: 0x1c1917, speed: 1.2 },
      { ax: -33.8, az: 19, bx: -33.8, bz: -10, outfit: 0x00d2c8, hair: 0x292524, speed: 1.2 },
      { ax: 14, az: -25.5, bx: 30, bz: -25.5, outfit: 0xf59e0b, hair: 0x3b271c, speed: 1.16 },
      { ax: -30, az: -24.2, bx: -14, bz: -24.2, outfit: 0xec4899, hair: 0x7e22ce, speed: 1.16 },
      { ax: 26, az: 44.5, bx: 35, bz: 44.5, outfit: 0x14b8a6, hair: 0x1f1924, speed: 1.18 },
      { ax: -35, az: 44.5, bx: -26, bz: 44.5, outfit: 0xff7a2f, hair: 0x292524, speed: 1.18 }
    ];
    const nP = routes.length;
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const legMat = Toon.toonMat(0x334155);
    const skinMat = Toon.toonMat(0xffe1c6);
    const shadowMat = Toon.makeContactShadow(0.5, 0.52).material;

    peds = routes.map((r, idx) => {
      const t0 = (idx * 0.17) % 1;
      const x = r.ax + (r.bx - r.ax) * t0;
      const z = r.az + (r.bz - r.az) * t0;
      const dir = idx % 2 === 0 ? 1 : -1;
      const yaw = Math.atan2((r.bx - r.ax) * dir, (r.bz - r.az) * dir);

      return {
        x, z, yaw,
        ax: r.ax, az: r.az, bx: r.bx, bz: r.bz,
        outfit: r.outfit, hair: r.hair,
        dir, t: t0, speed: r.speed,
        phase: idx * 1.35,
        bubbleCd: 2.0 + idx * 0.9
      };
    });

    const pShadow = new THREE.InstancedMesh(G.shadowPlane, shadowMat, nP);
    const pLeg = new THREE.InstancedMesh(G.leg, legMat, nP * 2);
    const pTorso = new THREE.InstancedMesh(G.torso, whiteToon, nP);
    const pHead = new THREE.InstancedMesh(G.head, skinMat, nP);
    const pHair = new THREE.InstancedMesh(G.hair, whiteToon, nP);
    const pArm = new THREE.InstancedMesh(G.arm, whiteToon, nP * 2); // cycle 366

    pedInst = {
      shadow: pShadow, leg: pLeg, torso: pTorso, head: pHead, hair: pHair, arm: pArm
    };

    const colTmp = new THREE.Color();
    peds.forEach((p, i) => {
      colTmp.setHex(p.outfit);
      pTorso.setColorAt(i, colTmp);
      colTmp.setHex(p.hair);
      pHair.setColorAt(i, colTmp);
      colTmp.setHex(p.outfit); pArm.setColorAt(i * 2, colTmp); pArm.setColorAt(i * 2 + 1, colTmp);
      syncPedPose(p, i, 0);
    });

    const allPedMeshes = [pShadow, pLeg, pTorso, pHead, pHair, pArm];
    for (const m of allPedMeshes) {
      if (!m) continue;
      m.frustumCulled = false;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      group.add(m);
    }
  }

  function spawnPedBubble(ped, isBump) {
    if (!bubbleLayer || labelsHidden || activeBubbles.length >= 1) return; // cycle 435: one bubble at a time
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
    // Cycle 434: listening holds the bubble and stops the ped facing
    // the player until the voice ends (onEnd fires on finish,
    // preemption, drop and mute alike); a 20s cap in the bubble loop
    // guarantees release even if a voice channel ever stalls.
    const entry = { el, ped, lineId: line.id, life: 4.8, hold: false, holdT: 0 };
    const btn = el.querySelector('.ped-listen-btn');
    if (btn) {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        entry.hold = true;
        entry.holdT = 0;
        if (ped) ped.listenHold = true;
        btn.classList.add('playing');
        const release = () => {
          entry.hold = false;
          entry.life = Math.max(entry.life, 1.2);
          if (ped) ped.listenHold = false;
          btn.classList.remove('playing');
        };
        if (window.KotobaSound && window.KotobaSound.playVoice) {
          window.KotobaSound.playVoice(line.audio || null, line.jp, release, 2);
        } else if (window.KotobaSound && window.KotobaSound.speakJP) {
          window.KotobaSound.speakJP(line.jp, release, 2);
        } else release();
      });
    }
    bubbleLayer.appendChild(el);
    activeBubbles.push(entry);
  }

  function clearBubbles() {
    for (const b of activeBubbles) {
      if (b.ped) b.ped.listenHold = false; // cycle 434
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
    npcInst = null;
    pedInst = null;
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
    buildTsuboyaDistrict(group, grad); // cycle 375 east expansion
    buildHeiwaDistrict(group, grad); // cycle 460 west expansion

    // 3. Drifting coral & sea-breeze light sparkles (80 particles <= 110 budget)
    const pCount = 80;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 104; // cycle 460: spread over both districts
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
        // Cycle 456: enter the shop interior (owner + guests inside);
        // modal-only fallback if the game bridge is unavailable.
        if (window.KotobaGame && window.KotobaGame.enterVillageShop) {
          window.KotobaGame.enterVillageShop(shopCfg, 'okinawa');
        } else if (window.KotobaUI && window.KotobaUI.openShopDisplayModal) {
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
      },
      {
        // Cycle 465: Heiwa-dori market branch in the west district.
        id: 'ok_market_shop_heiwa', x: -44.5, z: 5.0,
        jpLabel: '市場・道具', subLabel: '헤이와도리 시장 분점 (아이템 상점)',
        badge: '🧺 헤이와도리 시장 분점', badgeSub: '아이템 상점 · 구매·판매·제작',
        cfg: { id: 'ok_market_shop', nameKo: '헤이와도리 시장 분점 (오키나와)', nameJa: '平和通り市場・分店', icon: '🧺' }
      }
    ];
    shopInteractables = shopCounterDefs.map((sd) => {
      const target = {
        id: sd.id, questShopId: sd.cfg.id,
        labelBaseHtml: `<span class=\"nb-name\">${sd.badge}</span><span class=\"nb-title\">${sd.badgeSub}</span>`,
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

    // 6. 15 Okinawa NPCs (instanced pool)
    buildOkinawaNpcs(group, grad);

    // 7. 19 Strolling Okinawa Pedestrians (instanced pool)
    buildPedestrians(group, grad);
    buildPolyforkVillageProps(group); // cycle 374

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
      approxDrawCalls: meshCount + instancedCount + pointsCount + polyforkGlbDraws,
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

  // Cycle 581: quest pill distance/direction needs the giver/target
  // shop door in this village (branch counters map to the main id).
  function getShopDoor(shopId) {
    const t = shopInteractables.find((s) => (s.questShopId || s.id) === shopId);
    return t ? { x: t.x, z: t.z } : null;
  }

  // Cycle 582: unified dungeon-entrance accessor so the quest pill
  // can guide village hunt/gather quests (targetZone 'dungeon') to
  // the entrance, not only shop-door quests.
  function getDungeonEntrance() {
    return { x: CORAL_DUNGEON_ENTRANCE.x, z: CORAL_DUNGEON_ENTRANCE.z };
  }

  function refreshCompletionStates(study) {
    // Cycle 567 (play audit): outdoor shop badges carry the giver's
    // !/? quest marker (branch counters map to the main shop id).
    for (const t of shopInteractables) {
      if (!t.questShopId || !t.labelEl || !t.labelBaseHtml) continue;
      const mark = window.KotobaRpg && window.KotobaRpg.questMarkHtml
        ? window.KotobaRpg.questMarkHtml(t.questShopId) : '';
      const html = t.labelBaseHtml + mark;
      if (t.labelEl.innerHTML !== html) t.labelEl.innerHTML = html;
    }
    const colTmp = THREE && THREE.Color ? new THREE.Color() : null;
    npcs.forEach((n, i) => {
      const done = isNpcDone(n, study);
      n.done = done;
      const col = done ? 0x00b8c8 : (n.grade === 'C' ? 0xff6b81 : 0xf97316);
      if (npcInst && colTmp) {
        colTmp.setHex(col);
        npcInst.ring.setColorAt(i, colTmp);
        npcInst.gem.setColorAt(i, colTmp);
      }
      if (n.labelEl) {
        n.labelEl.classList.toggle('done', done);
        n.labelEl.innerHTML = `<span class="nb-name">${n.name} (${n.role})${done ? ' ✓' : ''}</span><span class="nb-title">${n.titleKo}</span>`;
      }
    });
    if (npcInst) {
      if (npcInst.ring.instanceColor) npcInst.ring.instanceColor.needsUpdate = true;
      if (npcInst.gem.instanceColor) npcInst.gem.instanceColor.needsUpdate = true;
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

    // Cycle 375: Tsuboya shop rows + kiln
    ctx.fillStyle = 'rgba(201, 111, 74, 0.78)';
    for (const [rx, rz] of [[49.2, 25], [49.2, 15], [49.2, 5], [49.2, -5], [49.2, -15], [49.2, -25], [33.8, 12], [33.8, 2], [33.8, -8]]) {
      ctx.fillRect(toMx(rx - 3.2), toMz(rz - 4.3), (6.4 / (WORLD_HALF_X * 2)) * w, (8.6 / (WORLD_HALF_Z * 2)) * h);
    }
    ctx.fillStyle = '#b23a2e';
    ctx.fillRect(toMx(46.9), toMz(30.4), (6.2 / (WORLD_HALF_X * 2)) * w, (9.0 / (WORLD_HALF_Z * 2)) * h);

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

    // 15 NPC dots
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

    // 3. 12 Okinawa NPCs idle animation, wave, and label projection (instanced pool)
    npcs.forEach((n, i) => {
      const dx = player.x - n.x;
      const dz = player.z - n.z;
      const d = Math.hypot(dx, dz);
      const t = time + n.phase;
      // Cycle 349 (G2 NPC life): role-aware activity pose, greeting wave when near.
      const pose = Toon.villageNpcActivityPose(i, n.role, time, n.phase, d < 6.0);
      const bodyY = 1.02 + Math.sin(t * 2.3) * 0.024 + pose.bob;
      let yaw = n.yaw || 0;
      if (d < 6.0) yaw = Math.atan2(dx, dz);
      const gemY = 2.62 + Math.sin(t * 3.0) * 0.11;
      const gemRy = t * 1.4;
      syncNpcPose(n, i, yaw, bodyY, pose.headY, pose.armRz, gemY, gemRy, pose);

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
    });
    if (npcInst) {
      npcInst.shadow.instanceMatrix.needsUpdate = true;
      npcInst.leg.instanceMatrix.needsUpdate = true;
      npcInst.torso.instanceMatrix.needsUpdate = true;
      if (npcInst.apron) npcInst.apron.instanceMatrix.needsUpdate = true;
      npcInst.arm.instanceMatrix.needsUpdate = true;
      npcInst.head.instanceMatrix.needsUpdate = true;
      npcInst.hair.instanceMatrix.needsUpdate = true;
      if (npcInst.cap) npcInst.cap.instanceMatrix.needsUpdate = true;
      if (npcInst.straw) npcInst.straw.instanceMatrix.needsUpdate = true;
      if (npcInst.hachimaki) npcInst.hachimaki.instanceMatrix.needsUpdate = true;
      if (npcInst.bun) npcInst.bun.instanceMatrix.needsUpdate = true;
      if (npcInst.glasses) npcInst.glasses.instanceMatrix.needsUpdate = true;
      npcInst.ring.instanceMatrix.needsUpdate = true;
      npcInst.gem.instanceMatrix.needsUpdate = true;
    }

    // 4. Strolling Okinawa pedestrians + dedicated island speech bubbles (instanced pool)
    peds.forEach((p, i) => {
      const segLen = Math.max(1, Math.hypot(p.bx - p.ax, p.bz - p.az));
      // Cycle 434: a ped whose line is being listened to stands still.
      if (!p.listenHold) p.t += (p.dir * p.speed * dt) / segLen;
      if (p.t >= 1) { p.t = 1; p.dir = -1; }
      else if (p.t <= 0) { p.t = 0; p.dir = 1; }
      const nx = p.ax + (p.bx - p.ax) * p.t;
      const nz = p.az + (p.bz - p.az) * p.t;
      const vx = nx - p.x;
      const vz = nz - p.z;
      p.x = nx;
      p.z = nz;
      if (p.listenHold && player) p.yaw = Math.atan2(player.x - p.x, player.z - p.z);
      else if (Math.hypot(vx, vz) > 0.0001) p.yaw = Math.atan2(vx, vz);
      const sw = p.listenHold ? 0 : Math.sin(time * 6.0 + p.phase) * 0.38;
      syncPedPose(p, i, sw, time);

      p.bubbleCd -= dt;
      const dp = Math.hypot(player.x - p.x, player.z - p.z);
      // Cycle 435: peds were too chatty — intermittent speech only.
      // Bump reactions always speak; passing by speaks 45% of the
      // time, then a long 18-30s cooldown (silent retry in 6-10s).
      if (p.bubbleCd <= 0 && dp < 6.0) {
        if (dp < 1.7 || Math.random() < 0.45) {
          spawnPedBubble(p, dp < 1.7);
          p.bubbleCd = 18 + Math.random() * 12.0;
        } else p.bubbleCd = 6 + Math.random() * 4.0;
      }
    });
    if (pedInst) {
      pedInst.shadow.instanceMatrix.needsUpdate = true;
      pedInst.leg.instanceMatrix.needsUpdate = true;
      pedInst.torso.instanceMatrix.needsUpdate = true;
      pedInst.head.instanceMatrix.needsUpdate = true;
      pedInst.hair.instanceMatrix.needsUpdate = true;
      if (pedInst.arm) pedInst.arm.instanceMatrix.needsUpdate = true;
    }

    // 5. Project active speech bubbles
    for (let i = activeBubbles.length - 1; i >= 0; i--) {
      const b = activeBubbles[i];
      // Cycle 434: held bubbles (voice playing) never expire; the
      // 20s cap is only a stall safety net and frees the ped too.
      if (b.hold) {
        b.holdT = (b.holdT || 0) + dt;
        if (b.holdT > 20) {
          b.hold = false;
          b.life = Math.max(b.life, 1.2);
          if (b.ped) b.ped.listenHold = false;
        }
      } else b.life -= dt;
      if ((b.life <= 0 && !b.hold) || (labelsHidden && !b.hold)) {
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
      subtitleKo: '국제거리 · 슈리성 붉은 문 · 산호 잔교 · 츠보야 도자기 거리 · 오름가마',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#d8c9ae',
      rects: [
        ...OKINAWA_SHOPS.map((sh) => ({
          x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(255, 107, 129, 0.75)'
        })),
        ...[25, 15, 5, -5, -15, -25].map((z) => ({ x: 49.2, z, w: 6.4, d: 8.6, color: 'rgba(201, 111, 74, 0.78)' })),
        ...[12, 2, -8].map((z) => ({ x: 33.8, z, w: 6.4, d: 8.6, color: 'rgba(201, 111, 74, 0.78)' })),
        { x: 50, z: 35, w: 6.2, d: 9.0, color: '#b23a2e' }
      ],
      landmarks: [
        { x: BEACH_PIER_POS.x, z: BEACH_PIER_POS.z, label: '에메랄드 해변 · 산호 잔교', kind: 'landmark', color: '#06b6d4' },
        { x: CORAL_DUNGEON_ENTRANCE.x, z: CORAL_DUNGEON_ENTRANCE.z, label: '산호 동굴 던전', kind: 'dungeon', color: '#00b8c8' },
        { x: SHURI_GATE_POS.x, z: SHURI_GATE_POS.z, label: '슈리성 붉은 문', kind: 'landmark', color: '#dc2626' },
        { x: MAKISHI_MARKET_POS.x, z: MAKISHI_MARKET_POS.z, label: '마키시 시장', kind: 'landmark', color: '#f97316' },
        { x: KOKUSAI_ARCH_POS.x, z: KOKUSAI_ARCH_POS.z, label: '국제거리 입구', kind: 'landmark', color: '#ec4899' },
        { x: TSUBOYA_POS.x, z: TSUBOYA_POS.z, label: '츠보야 야치문 거리', kind: 'landmark', color: '#c96f4a' },
        { x: NOBORIGAMA_POS.x, z: NOBORIGAMA_POS.z, label: '츠보야 오름가마', kind: 'landmark', color: '#b23a2e' },
        { x: HEIWA_POS.x, z: HEIWA_POS.z, label: '헤이와도리 시장 골목', kind: 'landmark', color: '#00b8c8' },
        { x: NAMINOUE_POS.x, z: NAMINOUE_POS.z, label: '나미노우에 신사', kind: 'landmark', color: '#dc2626' },
        { x: TOMARI_POS.x, z: TOMARI_POS.z, label: '토마리 어시장', kind: 'landmark', color: '#0284c7' },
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
    getShopDoor,
    getDungeonEntrance,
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
        glassBoat: { ...GLASS_BOAT_POS },
        tsuboya: { ...TSUBOYA_POS },
        heiwa: { ...HEIWA_POS },
        noborigama: { ...NOBORIGAMA_POS }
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
