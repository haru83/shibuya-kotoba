// Phase 4: Osaka Dotonbori Village (오사카 마을 · city:osaka)
// Lazy-loaded via KotobaZones + KotobaLazy when unlocking/entering zone 'osaka'.
// Features:
//   - Landmarks: Dotonbori Canal & Ebisubashi-motif footbridge, original Kotoba-motif
//     giant neon billboards (strictly fictional signs — zero real brands/characters/logos),
//     Takoyaki / Okonomiyaki / Kushikatsu food stalls, covered Market Arcade alley,
//     Naniwa Comedy Theater facade, distant Osaka Castle tenshukaku silhouette,
//     and Dotonbori Underground Arcade 15F dungeon entrance beside the canal bridge
//   - Neon pink / warm orange / neon teal palette (distinct from Shibuya/Harajuku/Asakusa/Kyoto)
//   - Shop category compliance (cycle 305): food shops (os_takoyaki_shop / os_okonomiyaki_shop /
//     os_kushikatsu_shop) for food buffs, os_market_shop for items/craft/sell,
//     os_fashion_shop for clothing/costumes
//   - Cycle 373: east Shinsekai district (Tsutenkaku-motif tower, Janjan
//     alley stalls, retro game center, maneki-neko lesson NPC) — playable x to 56
//   - 15 Osaka NPCs (11 dedicated lessons: full Kansai-ben + standard Japanese comparison quizzes,
//     food ordering, bargaining expressions; 4 role-matched keigo lessons)
//   - 18 Osaka-only pedestrian lines + 4 bump lines (zero overlap with Shibuya/Harajuku/Asakusa/Kyoto)
//   - Hankyu/Keihan Kyoto -> Osaka Ticket Unlock Quest (切符/乗り換え/〜行き/準急/特急)
//   - Dedicated recorded Osaka voices (18 ped + 4 bump + 8 custom lessons + Hankyu/Keihan quest = 50 MP3s)
//   - 0 new GLB files, canvas textures <= 512px, instanced repeating props <= 245 draw calls
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const WORLD_HALF_X = 70; // cycle 373: Shinsekai east expansion
  const WORLD_HALF_Z = 76;
  const PLAY_MIN_X = -56; // cycle 458: Kuromon west expansion
  const PLAY_MAX_X = 56; // cycle 373
  const PLAY_MIN_Z = -56;
  const PLAY_MAX_Z = 50;

  const STATION_EXIT_KYOTO = { x: -4.2, z: 46 };
  const STATION_EXIT_SHIBUYA = { x: 4.2, z: 46 };
  const OKINAWA_AIRPORT_POS = { x: -8.6, z: 43.2 };
  const OKINAWA_RETURN_SPAWN = { x: -6.2, z: 39.8, yaw: Math.PI };
  const KAIDO_ROAD_EXIT = { x: 13.5, z: 43.0 };
  const KAIDO_ROAD_SPAWN = { x: 11.5, z: 40.0, yaw: Math.PI };
  const PORT_ROAD_EXIT = { x: -15.5, z: 43.0 };
  const PORT_ROAD_SPAWN = { x: -13.5, z: 40.0, yaw: Math.PI };
  const ENTRY_SPAWN = { x: 0, z: 40, yaw: Math.PI };
  // Dotonbori Underground Arcade 15F dungeon entrance beside the canal bridge
  const DOTONBORI_DUNGEON_ENTRANCE = { x: 8.4, z: -18.8 };
  const DOTONBORI_DUNGEON_RETURN = { x: 8.4, z: -14.2, yaw: 0 };

  function spawnFor(from) {
    if (from === 'dungeon' || from === 'dotonbori') {
      return { x: DOTONBORI_DUNGEON_RETURN.x, z: DOTONBORI_DUNGEON_RETURN.z, yaw: DOTONBORI_DUNGEON_RETURN.yaw };
    }
    if (from === 'okinawa') {
      return { x: OKINAWA_RETURN_SPAWN.x, z: OKINAWA_RETURN_SPAWN.z, yaw: OKINAWA_RETURN_SPAWN.yaw };
    }
    if (from === 'road_kaido') {
      return { x: KAIDO_ROAD_SPAWN.x, z: KAIDO_ROAD_SPAWN.z, yaw: KAIDO_ROAD_SPAWN.yaw };
    }
    if (from === 'road_okinawa_port') {
      return { x: PORT_ROAD_SPAWN.x, z: PORT_ROAD_SPAWN.z, yaw: PORT_ROAD_SPAWN.yaw };
    }
    return { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: ENTRY_SPAWN.yaw };
  }

  // Landmark reference coordinates
  const ARCADE_ARCH_POS = { x: 0, z: 25 };
  const EBISUBASHI_POS = { x: 0, z: -26 };
  const CANAL_BOAT_POS = { x: -13.5, z: -26 };
  const NEON_WALL_POS = { x: 0, z: -33.2 };
  const OSAKA_CASTLE_POS = { x: 0, z: -61 };
  const SHINSEKAI_POS = { x: 41, z: 4 };
  const TSUTENKAKU_POS = { x: 50, z: 35 };
  const KUROMON_POS = { x: -41, z: 4 }; // cycle 458
  const HOZENJI_POS = { x: -41, z: -36 }; // cycle 458
  const SANKAKU_POS = { x: -47, z: 35 }; // cycle 458

  // Shop counter positions (cycle 305 physical shop commerce)
  const TAKOYAKI_COUNTER_POS = { x: -5.8, z: 17.0 };
  const OKONOMIYAKI_COUNTER_POS = { x: -5.8, z: 5.0 };
  const FASHION_COUNTER_POS = { x: -5.8, z: -7.0 };
  const KUSHIKATSU_COUNTER_POS = { x: 5.8, z: 17.0 };
  const MARKET_COUNTER_POS = { x: 5.8, z: 5.0 };

  // 18 Dedicated Osaka-only Kansai-ben pedestrian chat lines (zero overlap with
  // Shibuya, Harajuku, Asakusa, or Kyoto pools).
  const OSAKA_PED_LINES = [
    {
      id: 'os_ped_01',
      jp: '道頓堀のネオン、川に映ってめっちゃ綺麗やん！',
      pronunciation: 'どうとんぼりのネオン、かわにうつってめっちゃきれいやん！',
      ko: '도톤보리 네온이 강물에 비쳐서 엄청 예쁘잖아!',
      audio: 'assets/audio/osaka/os_ped_01.mp3'
    },
    {
      id: 'os_ped_02',
      jp: 'たこ丸本舗のたこ焼き、外カリ中トロでほんま最高やで！',
      pronunciation: 'たこまるほんぽのたこやき、そとカリなかトロでほんまさいこうやで！',
      ko: '타코마루 본점 타코야키, 겉바속촉이라 진짜 최고야!',
      audio: 'assets/audio/osaka/os_ped_02.mp3'
    },
    {
      id: 'os_ped_03',
      jp: '串カツのソース二度づけは絶対あかんねんで、気ぃつけてな！',
      pronunciation: 'くしカツのソースにどづけはぜったいあかんねんで、きぃつけてな！',
      ko: '쿠시카츠 소스 두 번 찍기는 절대 안 되는 거니까 조심해!',
      audio: 'assets/audio/osaka/os_ped_03.mp3'
    },
    {
      id: 'os_ped_04',
      jp: 'おおきに！また商店街に遊びに来てや！',
      pronunciation: 'おおきに！またしょうてんがいにあそびにきてや！',
      ko: '고마워요! 또 상점가에 놀러 와요!',
      audio: 'assets/audio/osaka/os_ped_04.mp3'
    },
    {
      id: 'os_ped_05',
      jp: 'なんでやねん！今さっきボケたばっかりやんか！',
      pronunciation: 'なんでやねん！いまさっきボケたばっかりやんか！',
      ko: '무슨 소리야! 방금 개그 쳤잖아!',
      audio: 'assets/audio/osaka/os_ped_05.mp3'
    },
    {
      id: 'os_ped_06',
      jp: '大将、このお好み焼きもうちょっと安うしてくれへん？',
      pronunciation: 'たいしょう、このおこのみやきもうちょっとやすうしてくれへん？',
      ko: '사장님, 이 오코노미야키 조금만 싸게 해 주면 안 돼요?',
      audio: 'assets/audio/osaka/os_ped_06.mp3'
    },
    {
      id: 'os_ped_07',
      jp: '戎橋の上で記念写真撮ろうや、ネオンが光っとるで！',
      pronunciation: 'えびすばしのうえできねんしゃしんとろうや、ネオンがひかっとるで！',
      ko: '에비스바시 위에서 기념사진 찍자, 네온이 반짝이고 있어!',
      audio: 'assets/audio/osaka/os_ped_07.mp3'
    },
    {
      id: 'os_ped_08',
      jp: '京都から阪急の特急に乗ったら、大阪までほんま早かったわ！',
      pronunciation: 'きょうとからはんきゅうのとっきゅうにのったら、おおさかまでほんまはやかったわ！',
      ko: '교토에서 한큐 특급을 타니까 오사카까지 진짜 금방 왔네!',
      audio: 'assets/audio/osaka/os_ped_08.mp3'
    },
    {
      id: 'os_ped_09',
      jp: '黒門風の市場、活気があって見てるだけで飽きへんなあ。',
      pronunciation: 'くろもんふうのいちば、かっきがあってみてるだけであきへんなあ。',
      ko: '쿠로몬풍 시장은 활기가 넘쳐서 구경만 해도 질리지가 않네.',
      audio: 'assets/audio/osaka/os_ped_09.mp3'
    },
    {
      id: 'os_ped_10',
      jp: 'お姉ちゃん、まけてくれたん？めっちゃ嬉しいわ、おおきに！',
      pronunciation: 'おねえちゃん、まけてくれたん？めっちゃうれしいわ、おおきに！',
      ko: '아가씨, 깎아 준 거야? 엄청 기쁘네, 고마워!',
      audio: 'assets/audio/osaka/os_ped_10.mp3'
    },
    {
      id: 'os_ped_11',
      jp: 'なにわ爆笑劇場の漫才、涙出るほど笑ってもうたわ！',
      pronunciation: 'なにわばくしょうげきじょうのまんざい、なみだでるほどわらってもうたわ！',
      ko: '나니와 폭소극장 만담, 눈물 날 정도로 웃어 버렸네!',
      audio: 'assets/audio/osaka/os_ped_11.mp3'
    },
    {
      id: 'os_ped_12',
      jp: '遠くに大阪城の天守閣が見えてるで、立派やなあ！',
      pronunciation: 'とおくにおおさかじょうのてんしゅかくがみえてるで、りっぱやなあ！',
      ko: '저 멀리 오사카성 천수각이 보이네, 웅장하다!',
      audio: 'assets/audio/osaka/os_ped_12.mp3'
    },
    {
      id: 'os_ped_13',
      jp: '運河の遊覧船から見上げるネオン看板、迫力あるやん！',
      pronunciation: 'うんがのゆうらんせんからみあげるネオンかんばん、はくりょくあるやん！',
      ko: '운하 유람선에서 올려다보는 네온 간판, 박력 넘치잖아!',
      audio: 'assets/audio/osaka/os_ped_13.mp3'
    },
    {
      id: 'os_ped_14',
      jp: 'あかん、ソースの匂いに誘われてお腹ぺこぺこやわ！',
      pronunciation: 'あかん、ソースのにおいにさそわれておなかぺこぺこやわ！',
      ko: '안 되겠다, 소스 냄새에 이끌려서 배가 엄청 고프네!',
      audio: 'assets/audio/osaka/os_ped_14.mp3'
    },
    {
      id: 'os_ped_15',
      jp: 'ほな、食べ歩きしてから地下街の入り口ものぞいてみよか！',
      pronunciation: 'ほな、たべあるきしてからちかがいのいりぐちものぞいてみよか！',
      ko: '그럼 길거리 음식 먹고 나서 지하 상가 입구도 구경해 볼까!',
      audio: 'assets/audio/osaka/os_ped_15.mp3'
    },
    {
      id: 'os_ped_16',
      jp: 'まいど！今日はええタコ入っとるさかい食べていき！',
      pronunciation: 'まいど！きょうはええタコはいっとるさかいたべていき！',
      ko: '어서 와요! 오늘 좋은 문어가 들어왔으니 먹고 가요!',
      audio: 'assets/audio/osaka/os_ped_16.mp3'
    },
    {
      id: 'os_ped_17',
      jp: 'アーケードの屋根があるから、雨が降っても濡れへんで！',
      pronunciation: 'アーケードのやねがあるから、あめがふってもぬれへんで！',
      ko: '아케이드 지붕이 있어서 비가 와도 안 젖어!',
      audio: 'assets/audio/osaka/os_ped_17.mp3'
    },
    {
      id: 'os_ped_18',
      jp: '関西弁って標準語と違ってリズムがほんま面白いよな！',
      pronunciation: 'かんさいべんってひょうじゅんごとちがってリズムがほんまおもしろいよな！',
      ko: '간사이벤은 표준어랑 달라서 리듬이 진짜 재밌지 않아!',
      audio: 'assets/audio/osaka/os_ped_18.mp3'
    }
  ];

  // 4 Osaka-only Kansai-ben pedestrian bump lines (zero overlap with Shibuya/Harajuku/Asakusa/Kyoto).
  const OSAKA_BUMP_LINES = [
    {
      id: 'os_bump_01',
      jp: 'うわっ、ごめんな！ネオン看板見上げて歩いてたわ！',
      pronunciation: 'うわっ、ごめんな！ネオンかんばんみあげてあるいてたわ！',
      ko: '으악, 미안해! 네온 간판 올려다보면서 걷고 있었네!',
      audio: 'assets/audio/osaka/os_bump_01.mp3'
    },
    {
      id: 'os_bump_02',
      jp: 'おおっと、かんにんな！たこ焼き落とさへんかった？',
      pronunciation: 'おおっと、かんにんな！たこやきおとさへんかった？',
      ko: '어이쿠, 미안해! 타코야키 안 떨어뜨렸어?',
      audio: 'assets/audio/osaka/os_bump_02.mp3'
    },
    {
      id: 'os_bump_03',
      jp: 'すんません！人めっちゃ多くてぶつかってもうたわ！',
      pronunciation: 'すんません！ひとめっちゃおおくてぶつかってもうたわ！',
      ko: '죄송해요! 사람이 너무 많아서 부딪혀 버렸네요!',
      audio: 'assets/audio/osaka/os_bump_03.mp3'
    },
    {
      id: 'os_bump_04',
      jp: 'あかんあかん、よそ見してもうた！怪我してへん？',
      pronunciation: 'あかんあかん、よそみしてもうた！けがしてへん？',
      ko: '이런 이런, 한눈을 팔았네! 다치진 않았어?',
      audio: 'assets/audio/osaka/os_bump_04.mp3'
    }
  ];

  // Hankyu / Keihan Unlock Quest Lesson (Kyoto Station -> Osaka Dotonbori)
  // Covers required terms: 切符, 乗り換え, 〜行き, 準急, 特急.
  const HANKYU_TICKET_LESSON = {
    id: 'os_quest_hankyu_ticket',
    completionKind: 'zoneLessons',
    title: '교토 매표기: 한큐·게이한 오사카행 표 사기',
    category: 'hospitality',
    level: 2,
    audioFiles: [
      'assets/audio/osaka/os_quest_hankyu_ticket_t1.mp3',
      'assets/audio/osaka/os_quest_hankyu_ticket_t2.mp3',
      'assets/audio/osaka/os_quest_hankyu_ticket_t3.mp3',
      'assets/audio/osaka/os_quest_hankyu_ticket_t4.mp3'
    ],
    dialogue: [
      {
        speaker: '승객',
        text: 'すみません、京都から大阪梅田行きの切符を買いたいのですが。',
        pronunciation: 'すみません、きょうとからおおさかうめだゆきのきっぷをかいたいのですが。',
        translation: '실례합니다, 교토에서 오사카 우메다행 표를 사고 싶은데요.'
      },
      {
        speaker: '간사이 전철 역무원',
        text: 'はい、阪急線ですね！特急なら乗り換えなしで大阪梅田行きに乗れますよ。',
        pronunciation: 'はい、はんきゅうせんですね！とっきゅうならのりかえなしでおおさかうめだゆきにのれますよ。',
        translation: '네, 한큐선이시네요! 특급을 타시면 환승 없이 오사카 우메다행 열차를 이용하실 수 있어요.'
      },
      {
        speaker: '승객',
        text: '準急と特急では、どちらが早く着きますか？京阪線でも行けますか？',
        pronunciation: 'じゅんきゅうととっきゅうでは、どちらがはやくつきますか？けいはんせんでもいけますか？',
        translation: '준급과 특급 중에 어느 쪽이 더 빨리 도착하나요? 게이한선으로도 갈 수 있나요?'
      },
      {
        speaker: '간사이 전철 역무원',
        text: '特急が一番早くておすすめです！京阪線なら淀屋橋行きで乗り換えも便利ですよ。道頓堀まで行ってらっしゃい！',
        pronunciation: 'とっきゅうがいちばんはやくておすすめです！けいはんせんならよどやばしゆきでのりかえもべんりですよ。どうとんぼりまでいってらっしゃい！',
        translation: '특급이 가장 빨라서 추천드려요! 게이한선이라면 요도야바시행으로 환승도 편리합니다. 도톤보리까지 잘 다녀오세요!'
      }
    ],
    grammarPoints: [
      {
        rule: '〜行き (〜ゆき / 〜いき) · 切符 (きっぷ)',
        explanation: '열차의 행선지를 나타낼 때 지명 뒤에 「〜行き」를 붙입니다(예: 大阪梅田行き = 오사카 우메다행). 전철표는 「切符(きっぷ)」입니다.'
      },
      {
        rule: '特急 (とっきゅう) vs 準急 (じゅんきゅう) · 乗り換え (のりかえ)',
        explanation: '간사이 사철(한큐·게이한)은 정차역 수에 따라 「特急(특급)」이 가장 빠르고, 「準急(준급)」은 중간 역에 더 섭니다. 갈아타는 것은 「乗り換え」라고 합니다.'
      }
    ],
    vocab: [
      { word: '切符', reading: 'きっぷ', meaning: '표, 승차권' },
      { word: '乗り換え', reading: 'のりかえ', meaning: '환승, 갈아타기' },
      { word: '〜行き', reading: 'ゆき', meaning: '~행 (행선지)' },
      { word: '準急', reading: 'じゅんきゅう', meaning: '준급 열차' },
      { word: '特急', reading: 'とっきゅう', meaning: '특급 열차' }
    ],
    quiz: [
      {
        question: '한큐·게이한 전철에서 정차역이 적어 가장 빨리 오사카에 도착하는 열차 등급은?',
        options: ['特急', '準急', '普通', '乗り換え'],
        answer: '特急',
        explanation: '「特急(とっきゅう)」은 주요 역만 정차해 가장 빠른 열차이며, 「準急(じゅんきゅう)」은 그보다 더 많은 역에 섭니다.\n주요 단어\n・特急(とっきゅう): 특급\n・準急(じゅんきゅう): 준급\n・切符(きっぷ): 표'
      },
      {
        question: '전철에서 다른 노선으로 갈아타는 것을 뜻하는 일본어 단어는?',
        options: ['乗り換え', '切符', '準急', '大阪梅田行き'],
        answer: '乗り換え',
        explanation: '「乗り換え(のりかえ)」는 환승을 뜻하며, 「乗り換えなし」는 환승 없이 직통으로 간다는 표현입니다.\n주요 단어\n・乗り換え(のりかえ): 환승\n・〜行き(〜ゆき): ~행\n・切符(きっぷ): 승차권'
      }
    ]
  };

  // 8 Dedicated Osaka Custom Lessons:
  // Kansai-ben front and center (〜やん, 〜へん, ほんま, なんでやねん, おおきに, あかん, めっちゃ)
  // + Standard Japanese Comparison Quizzes (표준어 대조 퀴즈) + Food Ordering + Bargaining (まけて, 安うして).
  const CUSTOM_LESSONS = {
    os_lesson_takoyaki_order: {
      id: 'os_lesson_takoyaki_order',
      completionKind: 'zoneLessons',
      title: '타코마루 본점: 타코야키 주문과 めっちゃ · おおきに',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_takoyaki_order_t1.mp3',
        'assets/audio/osaka/os_lesson_takoyaki_order_t2.mp3',
        'assets/audio/osaka/os_lesson_takoyaki_order_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '타코야키 장인',
          text: 'まいど！たこ焼き、六個入りと八個入りどっちにする？ソースとマヨネーズかけるで！',
          pronunciation: 'まいど！たこやき、ろっこいりとはっこいりどっちにする？ソースとマヨネーズかけるで！',
          translation: '어서 와요! 타코야키 6알과 8알 중 어느 걸로 할래요? 소스랑 마요네즈 뿌려 줄게요!'
        },
        {
          speaker: '손님',
          text: '八個入りを一つお願いします！青のりとかつお節もたっぷりかけてください。',
          pronunciation: 'はっこいりをひとつおねがいします！あおのりとかつおぶしもたっぷりかけてください。',
          translation: '8알짜리 하나 부탁드립니다! 파래 가루랑 가쓰오부시도 듬뿍 뿌려 주세요.'
        },
        {
          speaker: '타코야키 장인',
          text: 'はいよ、焼きたてでめっちゃ熱いさかい気ぃつけてな！おおきに！',
          pronunciation: 'はいよ、やきたてでめっちゃあついさかいきぃつけてな！おおきに！',
          translation: '여기요, 갓 구워서 엄청 뜨거우니까 조심해요! 고마워요!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 vs 표준어: めっちゃ = とても / すごく',
          explanation: '「めっちゃ」는 오사카에서 "엄청, 매우"를 뜻하는 대표적인 강조 부사로, 표준어의 「とても / すごく」에 해당합니다.'
        },
        {
          rule: '간사이벤 vs 표준어: おおきに = ありがとう · まいど = いらっしゃい',
          explanation: '상인이 손님을 맞이할 때 쓰는 「まいど(매번 고마워요/어서 와요)」와 감사 인사 「おおきに(고맙습니다)」는 오사카 상점가의 상징 표현입니다.'
        }
      ],
      vocab: [
        { word: 'めっちゃ', reading: 'めっちゃ', meaning: '엄청, 매우 (표준어: とても)' },
        { word: 'おおきに', reading: 'おおきに', meaning: '고마워요 (표준어: ありがとう)' },
        { word: '焼きたて', reading: 'やきたて', meaning: '갓 구운 것' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 타코야키 장인이 말한 간사이벤 「めっちゃ熱い」의 「めっちゃ」와 같은 뜻의 표준어는?',
          options: ['とても', 'すこし', 'ぜんぜん', 'まだ'],
          answer: 'とても',
          explanation: '간사이벤 「めっちゃ」는 표준어 「とても / すごく(매우, 엄청)」에 해당합니다.\n주요 단어\n・めっちゃ: 엄청 (표준어: とても)\n・おおきに: 고마워요 (표준어: ありがとう)\n・焼きたて(やきたて): 갓 구운 것'
        }
      ]
    },
    os_lesson_okonomiyaki_yan: {
      id: 'os_lesson_okonomiyaki_yan',
      completionKind: 'zoneLessons',
      title: '철판 후와리야: 오코노미야키 주문과 ほんま · 〜やん',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_okonomiyaki_yan_t1.mp3',
        'assets/audio/osaka/os_lesson_okonomiyaki_yan_t2.mp3',
        'assets/audio/osaka/os_lesson_okonomiyaki_yan_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '오코노미야키 주인',
          text: 'いらっしゃい！うちの名物、豚玉のお好み焼きはほんまフワフワやで！',
          pronunciation: 'いらっしゃい！うちのめいぶつ、ぶただまのおこのみやきはほんまフワフワやで！',
          translation: '어서 와요! 우리 집 명물 돼지고기 오코노미야키(부타타마)는 진짜 폭신폭신해요!'
        },
        {
          speaker: '손님',
          text: '豚玉を一つお願いします。うわあ、鉄板で焼く音がすごいですね！',
          pronunciation: 'ぶただまをひとつおねがいします。うわあ、てっぱんでやくおとがすごいですね！',
          translation: '부타타마 하나 부탁합니다. 우와, 철판에서 굽는 소리가 굉장하네요!'
        },
        {
          speaker: '오코노미야키 주인',
          text: 'ええ匂いするやん？お好み焼きはコテで切って食べるのが大阪流やねん！',
          pronunciation: 'ええにおいするやん？おこのみやきはコテできってたべるのがおおさかりゅうやねん！',
          translation: '좋은 냄새 나지 않아? 오코노미야키는 뒤집개(코테)로 잘라 먹는 게 오사카 스타일이야!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 vs 표준어: ほんま = 本当 (ほんとう)',
          explanation: '「ほんま / ほんまに」는 표준어의 「本当 / 本当に(진짜, 정말)」에 해당하는 간사이벤입니다.'
        },
        {
          rule: '간사이벤 vs 표준어: 〜やん = 〜じゃないか / 〜じゃん',
          explanation: '상대의 동의를 구하거나 감탄할 때 쓰는 「〜やん」(예: ええ匂いするやん)은 표준어의 「〜じゃないか / 〜じゃん」에 해당합니다.'
        }
      ],
      vocab: [
        { word: 'ほんま', reading: 'ほんま', meaning: '진짜, 정말 (표준어: 本当)' },
        { word: '〜やん', reading: 'やん', meaning: '~잖아 (표준어: 〜じゃないか)' },
        { word: '鉄板', reading: 'てっぱん', meaning: '철판' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 간사이벤 「ほんま美味しいやん！」에서 「ほんま」의 표준어 뜻으로 알맞은 것은?',
          options: ['本当', '少し', '半分', '明日'],
          answer: '本当',
          explanation: '간사이벤 「ほんま」는 표준어 「本当(ほんとう, 진짜/정말)」에 해당하며, 「〜やん」은 「〜じゃないか」에 해당합니다.\n주요 단어\n・ほんま: 진짜 (표준어: 本当)\n・〜やん: ~잖아 (표준어: 〜じゃないか)\n・鉄板(てっぱん): 철판'
        }
      ]
    },
    os_lesson_market_haggle: {
      id: 'os_lesson_market_haggle',
      completionKind: 'zoneLessons',
      title: '쿠로몬풍 시장: 흥정 표현 「まけて · 安うして」',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_market_haggle_t1.mp3',
        'assets/audio/osaka/os_lesson_market_haggle_t2.mp3',
        'assets/audio/osaka/os_lesson_market_haggle_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '시장 상인',
          text: 'いらっしゃい！新鮮な果物にお土産、今日は特売やで！見ていき！',
          pronunciation: 'いらっしゃい！しんせんなくだものにおみやげ、きょうはとくばいやで！みていき！',
          translation: '어서 와요! 신선한 과일이랑 기념품, 오늘은 특가 세일이야! 구경하고 가요!'
        },
        {
          speaker: '손님',
          text: 'これ二つ買うから、もうちょっとまけてくれへん？もう少し安うして！',
          pronunciation: 'これふたつかうから、もうちょっとまけてくれへん？もうすこしやすうして！',
          translation: '이거 두 개 살 테니까 조금만 깎아 주면 안 돼요? 조금만 싸게 해 줘요!'
        },
        {
          speaker: '시장 상인',
          text: 'しゃあないなあ、兄ちゃん上手やな！百円まけておまけもつけとくわ！',
          pronunciation: 'しゃあないなあ、にいちゃんじょうずやな！ひゃくえんまけておまけもつけとくわ！',
          translation: '어쩔 수 없네, 흥정 솜씨가 좋구만! 100엔 깎아 주고 덤도 하나 얹어 줄게!'
        }
      ],
      grammarPoints: [
        {
          rule: '흥정 표현: まけて (깎아 줘) · 安うして (싸게 해 줘)',
          explanation: '일본 시장에서 가격을 흥정할 때 「まける(값을 깎아 주다)」를 써서 「まけてくれへん？(깎아 주면 안 돼요?)」라고 합니다. 간사이벤에서는 「安くして」가 「安うして(やすうして)」로 발음됩니다.'
        },
        {
          rule: 'おまけ (덤, 서비스)',
          explanation: '시장에서 흥정이나 단골 서비스로 하나 더 얹어 주는 것을 「おまけ」라고 합니다.'
        }
      ],
      vocab: [
        { word: 'まけて', reading: 'まけて', meaning: '깎아 줘 (표준어: 値引きして)' },
        { word: '安うして', reading: 'やすうして', meaning: '싸게 해 줘 (표준어: 安くして)' },
        { word: 'おまけ', reading: 'おまけ', meaning: '덤, 서비스' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 오사카 시장에서 흥정할 때 쓰는 「まけてくれへん？」의 표준어 뜻으로 가장 알맞은 것은?',
          options: [
            '安くしてくれませんか？',
            'もう売り切れましたか？',
            '袋にいれてください。',
            'ここで食べてもいいですか？'
          ],
          answer: '安くしてくれませんか？',
          explanation: '「まける」는 값을 깎아 주다라는 뜻이며, 「〜てくれへん？」은 표준어 「〜てくれない？ / 〜てくれませんか？」에 해당합니다.\n주요 단어\n・まけて: 깎아 줘 (표준어: 値引きして)\n・安うして(やすうして): 싸게 해 줘 (표준어: 安くして)\n・おまけ: 덤'
        }
      ]
    },
    os_lesson_kushikatsu_akan: {
      id: 'os_lesson_kushikatsu_akan',
      completionKind: 'zoneLessons',
      title: '쿠시후쿠 가게: 쿠시카츠 규칙과 あかん · 〜へん',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_kushikatsu_akan_t1.mp3',
        'assets/audio/osaka/os_lesson_kushikatsu_akan_t2.mp3',
        'assets/audio/osaka/os_lesson_kushikatsu_akan_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '쿠시카츠 직원',
          text: 'いらっしゃい！揚げたての串カツ盛り合わせ、お待たせしました！',
          pronunciation: 'いらっしゃい！あげたてのくしカツもりあわせ、おまたせしました！',
          translation: '어서 오세요! 갓 튀긴 쿠시카츠 모둠, 오래 기다리셨습니다!'
        },
        {
          speaker: '손님',
          text: '美味しそう！ソースが足りなくなったら、もう一度つけてもいいですか？',
          pronunciation: 'おいしそう！ソースがたりなくなったら、もういちどつけてもいいですか？',
          translation: '맛있겠다! 소스가 부족해지면 한 번 더 찍어도 될까요?'
        },
        {
          speaker: '쿠시카츠 직원',
          text: 'ソースの二度づけはあかんで！足りへんかったら、キャベツですくってかけてな！',
          pronunciation: 'ソースのにどづけはあかんで！たりへんかったら、キャベツですくってかけてな！',
          translation: '소스 두 번 찍기는 안 돼요! 모자라면 양배추로 떠서 뿌려 드세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 vs 표준어: あかん = だめだ / いけない',
          explanation: '「あかん」은 오사카에서 금지·거절·안타까움을 나타내는 핵심 표현으로, 표준어의 「だめだ / いけない」에 해당합니다.'
        },
        {
          rule: '간사이벤 부정형: 〜へん = 〜ない',
          explanation: '표준어 부정 「足りない(모자라다)」를 간사이벤에서는 「足りへん」처럼 동사 뒤에 「〜へん」을 붙여 표현합니다.'
        }
      ],
      vocab: [
        { word: 'あかん', reading: 'あかん', meaning: '안 된다 (표준어: だめだ)' },
        { word: '二度づけ', reading: 'にどづけ', meaning: '소스를 두 번 찍기' },
        { word: '足りへん', reading: 'たりへん', meaning: '모자라다 (표준어: 足りない)' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 쿠시카츠 직원이 말한 「ソースの二度づけはあかんで！」에서 「あかん」과 같은 뜻의 표준어는?',
          options: ['だめだ', 'いいよ', 'はやい', 'たかい'],
          answer: 'だめだ',
          explanation: '간사이벤 「あかん」은 표준어 「だめだ / いけない(안 된다)」에 해당합니다.\n주요 단어\n・あかん: 안 된다 (표준어: だめだ)\n・二度づけ(にどづけ): 두 번 찍기\n・足りへん(たりへん): 모자라다 (표준어: 足りない)'
        }
      ]
    },
    os_lesson_osaka_auntie: {
      id: 'os_lesson_osaka_auntie',
      completionKind: 'zoneLessons',
      title: '오사카 아줌마의 정: 飴ちゃん와 おおきに · ほな',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_osaka_auntie_t1.mp3',
        'assets/audio/osaka/os_lesson_osaka_auntie_t2.mp3',
        'assets/audio/osaka/os_lesson_osaka_auntie_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '오사카 아줌마',
          text: 'あんた、遠くから旅行に来たん？ほら、飴ちゃん食べ！元気出るで！',
          pronunciation: 'あんた、とおくからりょこうにきたん？ほら、あめちゃんたべ！げんきでるで！',
          translation: '너 멀리서 여행 왔니? 자, 사탕 하나 먹어! 기운이 날 거야!'
        },
        {
          speaker: '여행객',
          text: 'わあ、ありがとうございます！大阪の人は本当に親切ですね！',
          pronunciation: 'わあ、ありがとうございます！おおさかのひとはほんとうにしんせつですね！',
          translation: '와, 감사합니다! 오사카 분들은 정말 친절하시네요!'
        },
        {
          speaker: '오사카 아줌마',
          text: 'そんなん当たり前やん！大阪では「ありがとう」を「おおきに」って言うねんで。ほな気ぃつけてな！',
          pronunciation: 'そんなんあたりまえやん！おおさかでは「ありがとう」を「おおきに」っていうねんで。ほなきぃつけてな！',
          translation: '그건 당연한 거잖아! 오사카에선 "아리가토"를 "오오키니"라고 한단다. 그럼 조심히 다녀!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 vs 표준어: おおきに = ありがとう · ほな = じゃあ',
          explanation: '「おおきに」는 표준어 「ありがとう」, 헤어질 때 쓰는 「ほな」는 표준어 「じゃあ / それでは(그럼)」에 해당합니다.'
        },
        {
          rule: '飴ちゃん (あめちゃん · 오사카 사탕 문화)',
          explanation: '오사카에서는 사탕(飴)에 친근하게 「ちゃん」을 붙여 「飴ちゃん」이라 부르며 이웃이나 여행객에게 나누어 주는 정겨운 문화가 있습니다.'
        }
      ],
      vocab: [
        { word: '飴ちゃん', reading: 'あめちゃん', meaning: '사탕 (오사카 애칭)' },
        { word: 'ほな', reading: 'ほな', meaning: '그럼 (표준어: じゃあ)' },
        { word: '当たり前', reading: 'あたりまえ', meaning: '당연함' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 오사카 아줌마가 알려 준 간사이벤 「おおきに」와 「ほな」의 표준어 짝으로 알맞은 것은?',
          options: [
            'ありがとう · じゃあ',
            'すみません · まだ',
            'おいしい · とても',
            'だめだ · なぜ'
          ],
          answer: 'ありがとう · じゃあ',
          explanation: '「おおきに」는 「ありがとう(고마워요)」, 「ほな」는 「じゃあ(그럼)」에 해당합니다.\n주요 단어\n・おおきに: 고마워요 (표준어: ありがとう)\n・ほな: 그럼 (표준어: じゃあ)\n・飴ちゃん(あめちゃん): 사탕'
        }
      ]
    },
    os_lesson_comedy_tsukkomi: {
      id: 'os_lesson_comedy_tsukkomi',
      completionKind: 'zoneLessons',
      title: '나니와 폭소극장: 만담 츳코미 「なんでやねん！」',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_comedy_tsukkomi_t1.mp3',
        'assets/audio/osaka/os_lesson_comedy_tsukkomi_t2.mp3',
        'assets/audio/osaka/os_lesson_comedy_tsukkomi_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '개그맨 지망생',
          text: 'なあなあ、漫才の練習につきあってくれへん？俺がボケるからツッコんでや！',
          pronunciation: 'なあなあ、まんざいのれんしゅうにつきあってくれへん？おれがボケるからツッコんでや！',
          translation: '있잖아, 만담 연습 좀 같이 해 줄래? 내가 엉뚱한 말(보케) 할 테니까 태클(츳코미) 걸어 줘!'
        },
        {
          speaker: '관객',
          text: 'わかりました！お笑い劇場の前でツッコミに挑戦してみます！',
          pronunciation: 'わかりました！おわらいげきじょうのまえでツッコミにちょうせんしてみます！',
          translation: '알겠습니다! 개그 극장 앞에서 츳코미에 도전해 볼게요!'
        },
        {
          speaker: '개그맨 지망생',
          text: '昨日たこ焼きを百個食べたら、タコに変身してもうたわ！……ほら、ここは「なんでやねん！」やで！',
          pronunciation: 'きのうたこやきをひゃっこたべたら、タコにへんしんしてもうたわ！……ほら、ここは「なんでやねん！」やで！',
          translation: '어제 타코야키 100알 먹었더니 문어로 변신해 버렸어! ……자, 여긴 "난데야넨(무슨 소리야)!"이야!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 vs 표준어: なんでやねん = どうしてだよ / なぜなんだ',
          explanation: '오사카 만담(漫才)의 대표 츳코미 대사인 「なんでやねん！」은 상대의 엉뚱한 말에 "왜 그런 건데! / 무슨 소리야!"라고 유쾌하게 받아치는 표현으로, 표준어 「どうしてだよ / なぜなんだ」에 해당합니다.'
        },
        {
          rule: 'ボケ (엉뚱한 말)와 ツッコミ (받아치기)',
          explanation: '일본 만담은 엉뚱한 설정을 던지는 「ボケ」와 재치 있게 지적하는 「ツッコミ」의 호흡으로 이루어집니다.'
        }
      ],
      vocab: [
        { word: 'なんでやねん', reading: 'なんでやねん', meaning: '왜 그래, 무슨 소리야 (표준어: どうしてだよ)' },
        { word: '漫才', reading: 'まんざい', meaning: '만담, 2인 코미디' },
        { word: 'ツッコミ', reading: 'ツッコミ', meaning: '츳코미 (재치 있게 받아치기)' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 오사카 만담의 대표 대사 「なんでやねん！」의 표준어 뜻으로 가장 알맞은 것은?',
          options: ['どうしてだよ', 'ありがとう', 'おやすみ', 'いってきます'],
          answer: 'どうしてだよ',
          explanation: '「なんでやねん！」은 표준어 「どうしてだよ / なぜなんだ(어째서야 / 무슨 소리야)」에 해당하는 유쾌한 츳코미 표현입니다.\n주요 단어\n・なんでやねん: 무슨 소리야 (표준어: どうしてだよ)\n・漫才(まんざい): 만담\n・ツッコミ: 츳코미'
        }
      ]
    },
    os_lesson_canal_boat: {
      id: 'os_lesson_canal_boat',
      completionKind: 'zoneLessons',
      title: '도톤보리 운하 뱃사공: 에비스바시와 부정형 「〜へん」',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_canal_boat_t1.mp3',
        'assets/audio/osaka/os_lesson_canal_boat_t2.mp3',
        'assets/audio/osaka/os_lesson_canal_boat_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '운하 뱃사공',
          text: 'ようこそ道頓堀の遊覧船へ！これから戎橋の下をくぐるで！',
          pronunciation: 'ようこそどうとんぼりのゆうらんせんへ！これからえびすばしのしたをくぐるで！',
          translation: '도톤보리 유람선에 잘 오셨어요! 이제부터 에비스바시 아래를 지나갈 겁니다!'
        },
        {
          speaker: '승객',
          text: '川の上から見ると、ネオン看板がすごく迫力がありますね！',
          pronunciation: 'かわのうえからみると、ネオンかんばんがすごくはくりょくがありますね！',
          translation: '강 위에서 바라보니 네온 간판이 정말 박력 있네요!'
        },
        {
          speaker: '운하 뱃사공',
          text: 'せやろ！こんな景色、よそでは見られへんで！橋の上の人にも手ぇ振ってな！',
          pronunciation: 'せやろ！こんなけしき、よそではみられへんで！はしのうえのひとにもてぇふってな！',
          translation: '그렇지! 이런 풍경은 다른 데선 못 본다니까! 다리 위 사람들에게도 손 흔들어 줘요!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 부정형: 見られへん = 見られない (〜へん = 〜ない)',
          explanation: '간사이벤에서는 동사의 부정 「〜ない」를 「〜へん」으로 바꿉니다(예: 見られない → 見られへん, 食べない → 食べへん, 行かない → 行かへん).'
        },
        {
          rule: 'せやろ / せやな = そうでしょ / そうだね',
          explanation: '「せやろ」는 표준어 「そうでしょ(그렇지?)」, 「せやな」는 「そうだね(그렇네)」에 해당하는 친근한 맞장구입니다.'
        }
      ],
      vocab: [
        { word: '見られへん', reading: 'みられへん', meaning: '볼 수 없다 (표준어: 見られない)' },
        { word: 'せやろ', reading: 'せやろ', meaning: '그렇지? (표준어: そうでしょ)' },
        { word: '遊覧船', reading: 'ゆうらんせん', meaning: '유람선' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 뱃사공이 말한 간사이벤 「よそでは見られへんで」에서 「見られへん」의 표준어 표현은?',
          options: ['見られない', '見たい', '見ましょう', '見てください'],
          answer: '見られない',
          explanation: '간사이벤 「〜へん」은 표준어 부정 「〜ない」에 해당하므로, 「見られへん」은 「見られない(볼 수 없다)」입니다.\n주요 단어\n・見られへん(みられへん): 볼 수 없다 (표준어: 見られない)\n・せやろ: 그렇지 (표준어: そうでしょ)\n・遊覧船(ゆうらんせん): 유람선'
        }
      ]
    },
    os_lesson_arcade_bargain: {
      id: 'os_lesson_arcade_bargain',
      completionKind: 'zoneLessons',
      title: '나니와 의상당: 간사이벤 「ちゃう · せやねん · 安うして」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_arcade_bargain_t1.mp3',
        'assets/audio/osaka/os_lesson_arcade_bargain_t2.mp3',
        'assets/audio/osaka/os_lesson_arcade_bargain_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '아케이드 상점 직원',
          text: 'いらっしゃい！派手な大阪ジャケット、めっちゃ似合っとるやん！',
          pronunciation: 'いらっしゃい！はでなおおさかジャケット、めっちゃにあっとるやん！',
          translation: '어서 와요! 화려한 오사카 재킷, 엄청 잘 어울리잖아!'
        },
        {
          speaker: '손님',
          text: '本当ですか？ちょっと派手すぎる気もするんですが……もう少し安くなりますか？',
          pronunciation: 'ほんとうですか？ちょっとはですぎるきもするんですが……もうすこしやすくなりますか？',
          translation: '정말요? 조금 너무 화려한 기분도 드는데요…… 조금 더 싸지나요?'
        },
        {
          speaker: '아케이드 상점 직원',
          text: 'ちゃうちゃう、大阪ではこれくらいが普通やねん！今日は特別に安うしとくわな！',
          pronunciation: 'ちゃうちゃう、おおさかではこれくらいがふつうやねん！きょうはとくべつにやすうしとくわな！',
          translation: '아니야 아니야, 오사카에선 이 정도가 보통이야! 오늘은 특별히 싸게 해 줄게!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 vs 표준어: ちゃう = 違う (ちがう)',
          explanation: '「ちゃう / ちゃうちゃう」는 표준어 「違う(아니야, 틀려)」가 줄어든 간사이벤 표현입니다.'
        },
        {
          rule: '간사이벤 vs 표준어: 安うして = 安くして (우음편)',
          explanation: '간사이벤에서는 い형용사 연용형 「〜く」가 「〜う」로 바뀌는 경우가 많습니다(예: 安くして → 安うして, 早く → 早う).'
        }
      ],
      vocab: [
        { word: 'ちゃう', reading: 'ちゃう', meaning: '아니야, 다르다 (표준어: 違う)' },
        { word: '似合っとる', reading: 'にあっとる', meaning: '어울리고 있다 (표준어: 似合っている)' },
        { word: '派手', reading: 'はで', meaning: '화려함' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 아케이드 직원이 말한 간사이벤 「ちゃうちゃう」와 같은 뜻의 표준어는?',
          options: ['違う', '同じ', '近い', '新しい'],
          answer: '違う',
          explanation: '간사이벤 「ちゃう」는 표준어 「違う(ちがう, 다르다/아니야)」에 해당합니다.\n주요 단어\n・ちゃう: 아니야 (표준어: 違う)\n・安うして(やすうして): 싸게 해 줘 (표준어: 安くして)\n・派手(はで): 화려함'
        }
      ]
    },
    os_lesson_shinsekai_tower: {
      id: 'os_lesson_shinsekai_tower',
      completionKind: 'zoneLessons',
      title: '신세카이 전망탑: 간사이벤 「めっちゃ見えるで · ほな」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_shinsekai_tower_t1.mp3',
        'assets/audio/osaka/os_lesson_shinsekai_tower_t2.mp3',
        'assets/audio/osaka/os_lesson_shinsekai_tower_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '전망탑 안내원',
          text: 'まいど！新世界の通天閣やで。展望台からは大阪の街がめっちゃ見えるで！',
          pronunciation: 'まいど！しんせかいのつうてんかくやで。てんぼうだいからはおおさかのまちがめっちゃみえるで！',
          translation: '어서 와요! 신세카이의 츠텐카쿠예요. 전망대에서는 오사카 거리가 엄청 잘 보여요!'
        },
        {
          speaker: '여행객',
          text: '展望台へはどうやって行きますか？',
          pronunciation: 'てんぼうだいへはどうやっていきますか？',
          translation: '전망대에는 어떻게 가나요?'
        },
        {
          speaker: '전망탑 안내원',
          text: 'エレベーターで上がってや。ほな、ええ景色を楽しんでな！',
          pronunciation: 'エレベーターであがってや。ほな、ええけしきをたのしんでな！',
          translation: '엘리베이터로 올라가세요. 그럼 좋은 경치 즐기세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 vs 표준어: めっちゃ見えるで = とてもよく見えるよ',
          explanation: '「めっちゃ」는 「とても」, 문장 끝 「〜で」는 표준어 「〜よ」에 해당하는 간사이벤 표현입니다.'
        },
        {
          rule: 'ほな (간사이벤)',
          explanation: '「ほな」는 표준어 「それじゃ」에 해당하는 말로, 헤어질 때나 이야기를 바꿀 때 씁니다.'
        }
      ],
      vocab: [
        { word: '通天閣', reading: 'つうてんかく', meaning: '츠텐카쿠 (신세카이 전망탑)' },
        { word: '展望台', reading: 'てんぼうだい', meaning: '전망대' },
        { word: '景色', reading: 'けしき', meaning: '경치' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 안내원이 말한 간사이벤 「ほな」와 같은 뜻의 표준어는?',
          options: ['それじゃ', 'ありがとう', 'ごめんなさい', 'おはよう'],
          answer: 'それじゃ',
          explanation: '간사이벤 「ほな」는 표준어 「それじゃ(그럼)」에 해당합니다.\n주요 단어\n・ほな: 그럼 (표준어: それじゃ)\n・通天閣(つうてんかく): 츠텐카쿠\n・展望台(てんぼうだい): 전망대'
        }
      ]
    },
    os_lesson_retro_game: {
      id: 'os_lesson_retro_game',
      completionKind: 'zoneLessons',
      title: '신세카이 레트로 게임센터: 간사이벤 「懐かしいやろ · 得意やねん」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/osaka/os_lesson_retro_game_t1.mp3',
        'assets/audio/osaka/os_lesson_retro_game_t2.mp3',
        'assets/audio/osaka/os_lesson_retro_game_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '게임센터 직원',
          text: 'いらっしゃい！このレトロゲーム、懐かしいやろ？',
          pronunciation: 'いらっしゃい！このレトロゲーム、なつかしいやろ？',
          translation: '어서 오세요! 이 레트로 게임, 그립죠?'
        },
        {
          speaker: '손님',
          text: '画面が小さいですね。操作は難しいですか？',
          pronunciation: 'がめんがちいさいですね。そうさはむずかしいですか？',
          translation: '화면이 작네요. 조작은 어렵나요?'
        },
        {
          speaker: '게임센터 직원',
          text: 'ボタン二つだけやから簡単やで。わしはこのゲームが得意やねん！',
          pronunciation: 'ボタンふたつだけやからかんたんやで。わしはこのゲームがとくいやねん！',
          translation: '버튼 두 개뿐이라 쉬워요. 저는 이 게임을 잘해요!'
        }
      ],
      grammarPoints: [
        {
          rule: '간사이벤 vs 표준어: 懐かしいやろ = 懐かしいでしょう',
          explanation: '문장 끝 「〜やろ」는 표준어 「〜でしょう」에 해당하는 간사이벤 표현입니다.'
        },
        {
          rule: '간사이벤 vs 표준어: 得意やねん = 得意なんだ',
          explanation: '「〜やねん」은 표준어 「〜なんだ」에 해당하는 간사이벤 설명 표현입니다.'
        }
      ],
      vocab: [
        { word: '懐かしい', reading: 'なつかしい', meaning: '그립다, 향수를 느끼다' },
        { word: '操作', reading: 'そうさ', meaning: '조작' },
        { word: '得意', reading: 'とくい', meaning: '잘함, 특기' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 직원이 말한 간사이벤 「得意やねん」의 표준어 표현은?',
          options: ['得意なんだ', '得意じゃない', '得意になりたい', '得意でした'],
          answer: '得意なんだ',
          explanation: '간사이벤 「〜やねん」은 표준어 「〜なんだ」에 해당합니다.\n주요 단어\n・得意(とくい): 잘함\n・懐かしい(なつかしい): 그립다\n・操作(そうさ): 조작'
        }
      ]
    },
    os_lesson_maneki: {
      id: 'os_lesson_maneki',
      completionKind: 'zoneLessons',
      title: '몬스터 단어 대결: 장장요코초의 마네키네코',
      category: 'monster',
      level: 1,
      audioFiles: [
        'assets/audio/osaka/os_lesson_maneki_t1.mp3',
        'assets/audio/osaka/os_lesson_maneki_t2.mp3',
        'assets/audio/osaka/os_lesson_maneki_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '마네키네코',
          text: 'にゃん。ジャンジャン横丁は福を招く猫の縄張りやで。',
          pronunciation: 'にゃん。ジャンジャンよこちょうはふくをまねくねこのなわばりやで。',
          translation: '냥. 장장요코초는 복을 부르는 고양이의 영역이야.'
        },
        {
          speaker: '여행객',
          text: '通ってもいい？言葉を教えてくれたら嬉しいな。',
          pronunciation: 'とおってもいい？ことばをおしえてくれたらうれしいな。',
          translation: '지나가도 돼? 단어를 가르쳐 주면 기쁘겠어.'
        },
        {
          speaker: '마네키네코',
          text: 'ええよ。「招く」は手で呼ぶという意味やにゃん。',
          pronunciation: 'ええよ。「まねく」はてでよぶといういみやにゃん。',
          translation: '좋아. 「招く」는 손으로 부른다는 뜻이다냥.'
        }
      ],
      grammarPoints: [
        {
          rule: '招き猫 (まねきねこ)',
          explanation: '「招き猫」는 앞발을 들어 손님과 복을 부른다고 여겨지는 고양이 장식품입니다.'
        },
        {
          rule: '横丁 (よこちょう)',
          explanation: '「横丁」는 큰길에서 갈라진 좁은 골목을 뜻하며, 음식점이 늘어선 골목 이름에 자주 쓰입니다.'
        }
      ],
      vocab: [
        { word: '招く', reading: 'まねく', meaning: '부르다, 초대하다' },
        { word: '福', reading: 'ふく', meaning: '복' },
        { word: '横丁', reading: 'よこちょう', meaning: '골목' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 마네키네코가 말한 「招く」의 뜻으로 맞는 것은?',
          options: ['招く', '温める', '乗る', '渡る'],
          answer: '招く',
          explanation: '「招く(まねく)」는 손으로 부른다는 뜻입니다.\n주요 단어\n・招く(まねく): 부르다\n・福(ふく): 복\n・横丁(よこちょう): 골목'
        }
      ]
    }
    ,
    os_lesson_kuromon_crab: {
      id: 'os_lesson_kuromon_crab',
      completionKind: 'zoneLessons',
      title: '몬스터 단어 대결: 구로몬 시장의 대게',
      category: 'monster',
      level: 1,
      audioFiles: [
        'assets/audio/osaka/os_lesson_kuromon_crab_t1.mp3',
        'assets/audio/osaka/os_lesson_kuromon_crab_t2.mp3',
        'assets/audio/osaka/os_lesson_kuromon_crab_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '대게',
          text: 'カニカニ。くろもん市場は新鮮な海の幸の宝庫やで。',
          pronunciation: 'カニカニ。くろもんいちばはしんせんなうみのさちのほうこやで。',
          translation: '게게. 구로몬 시장은 신선한 해산물의 보물창고야.'
        },
        {
          speaker: '여행객',
          text: '大きな爪だね。市場ではどうやって買えばいいの？',
          pronunciation: 'おおきなつめだね。いちばではどうやってかえばいいの？',
          translation: '큰 집게네. 시장에서는 어떻게 사면 돼?'
        },
        {
          speaker: '대게',
          text: '「値段を聞く」から始めるんや。笑顔で聞いたら安うなるかもやで。',
          pronunciation: '「ねだんをきく」からはじめるんや。えがおできいたらやすうなるかもやで。',
          translation: '「가격을 묻다」부터 시작하는 거야. 웃으며 물으면 싸질지도 몰라.'
        }
      ],
      grammarPoints: [
        {
          rule: '海の幸 (うみのさち)',
          explanation: '「海の幸」는 생선·조개 등 바다에서 나는 먹거리를 뜻하는 표현입니다.'
        },
        {
          rule: '値段を聞く (ねだんをきく)',
          explanation: '「値段を聞く」는 가격을 묻는다는 뜻으로, 시장 흥정의 첫 단계입니다.'
        }
      ],
      vocab: [
        { word: '市場', reading: 'いちば', meaning: '시장' },
        { word: '新鮮', reading: 'しんせん', meaning: '신선함' },
        { word: '値段', reading: 'ねだん', meaning: '가격' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 대게가 말한 「海の幸」의 뜻으로 맞는 것은?',
          options: ['해산물', '산나물', '과일', '곡식'],
          answer: '해산물',
          explanation: '「海の幸(うみのさち)」는 바다에서 나는 먹거리, 즉 해산물입니다.\n주요 단어\n・市場(いちば): 시장\n・新鮮(しんせん): 신선함\n・値段(ねだん): 가격'
        }
      ]
    }
  };

  // 16 Osaka NPCs (cycle 462: Kuromon crab): 11 C-grade (dedicated Kansai-ben / food / bargaining lessons)
  // + 4 B-grade (role-matched keigo.json lessons with coherent speakerMap).
  const OSAKA_NPCS = [
    {
      id: 'os_takoyaki_master',
      grade: 'C',
      name: '겐조',
      role: '타코야키 장인',
      titleKo: '타코마루 본점 · 타코야키 주문 & めっちゃ·おおきに',
      x: -5.2, z: 19.6, yaw: Math.PI / 2,
      outfit: 0x1e293b, apronColor: 0xea580c, pantsColor: 0x0f172a, hair: 0x1c1917,
      apron: true, hat: 'hachimaki',
      type: 'zone_custom',
      refId: 'os_lesson_takoyaki_order',
      customLesson: CUSTOM_LESSONS.os_lesson_takoyaki_order
    },
    {
      id: 'os_okonomiyaki_owner',
      grade: 'C',
      name: '미치코',
      role: '오코노미야키 주인',
      titleKo: '철판 후와리야 · 오코노미야키 & ほんま·〜やん',
      x: -5.2, z: 7.8, yaw: Math.PI / 2,
      outfit: 0xbe185d, apronColor: 0xfef3c7, pantsColor: 0x1e293b, hair: 0x3f2318,
      apron: true, hat: 'bun',
      type: 'zone_custom',
      refId: 'os_lesson_okonomiyaki_yan',
      customLesson: CUSTOM_LESSONS.os_lesson_okonomiyaki_yan
    },
    {
      id: 'os_market_merchant',
      grade: 'C',
      name: '타츠야',
      role: '시장 상인',
      titleKo: '쿠로몬풍 시장 · 흥정 표현 まけて·安うして',
      x: 5.2, z: 7.8, yaw: -Math.PI / 2,
      outfit: 0x0f766e, apronColor: 0xf59e0b, pantsColor: 0x1e293b, hair: 0x27272a,
      apron: true, hat: 'hachimaki',
      type: 'zone_custom',
      refId: 'os_lesson_market_haggle',
      customLesson: CUSTOM_LESSONS.os_lesson_market_haggle
    },
    {
      id: 'os_kushikatsu_staff',
      grade: 'C',
      name: '쇼타',
      role: '쿠시카츠 직원',
      titleKo: '쿠시후쿠 가게 · 두 번 찍기 금지 & あかん·〜へん',
      x: 5.2, z: 19.6, yaw: -Math.PI / 2,
      outfit: 0xd97706, apronColor: 0x18181b, pantsColor: 0x27272a, hair: 0x18181b,
      apron: true, hat: 'cap',
      type: 'zone_custom',
      refId: 'os_lesson_kushikatsu_akan',
      customLesson: CUSTOM_LESSONS.os_lesson_kushikatsu_akan
    },
    {
      id: 'os_auntie',
      grade: 'C',
      name: '요시에',
      role: '오사카 아줌마',
      titleKo: '도톤보리 광장 · 사탕 인심과 おおきに·ほな',
      x: -3.2, z: 29.0, yaw: Math.PI * 0.35,
      outfit: 0xdb2777, apronColor: 0xfde047, pantsColor: 0x4c1d95, hair: 0x7e22ce,
      apron: false, hat: 'glasses',
      type: 'zone_custom',
      refId: 'os_lesson_osaka_auntie',
      customLesson: CUSTOM_LESSONS.os_lesson_osaka_auntie
    },
    {
      id: 'os_comedian',
      grade: 'C',
      name: '케이타',
      role: '개그맨 지망생',
      titleKo: '나니와 폭소극장 · 만담 츳코미 なんでやねん',
      x: 5.2, z: -7.0, yaw: -Math.PI / 2,
      outfit: 0x06b6d4, apronColor: 0xff4d8d, pantsColor: 0x1e293b, hair: 0x18181b,
      apron: false, hat: null,
      type: 'zone_custom',
      refId: 'os_lesson_comedy_tsukkomi',
      customLesson: CUSTOM_LESSONS.os_lesson_comedy_tsukkomi
    },
    {
      id: 'os_boatman',
      grade: 'C',
      name: '히로시',
      role: '운하 뱃사공',
      titleKo: '에비스바시 선착장 · 도톤보리 운하 & 〜へん',
      x: -4.2, z: -18.5, yaw: Math.PI * 0.25,
      outfit: 0x0284c7, apronColor: 0xfacc15, pantsColor: 0x1e293b, hair: 0x44403c,
      apron: false, hat: 'cap',
      type: 'zone_custom',
      refId: 'os_lesson_canal_boat',
      customLesson: CUSTOM_LESSONS.os_lesson_canal_boat
    },
    {
      id: 'os_arcade_clerk',
      grade: 'C',
      name: '나나',
      role: '아케이드 상점 직원',
      titleKo: '나니와 의상당 · 간사이벤 ちゃう·安うして',
      x: -5.2, z: -4.2, yaw: Math.PI / 2,
      outfit: 0xff4d8d, apronColor: 0x00d2c8, pantsColor: 0x1e293b, hair: 0x78350f,
      apron: false, hat: 'bun',
      type: 'zone_custom',
      refId: 'os_lesson_arcade_bargain',
      customLesson: CUSTOM_LESSONS.os_lesson_arcade_bargain
    },
    {
      id: 'os_tourist',
      grade: 'B',
      name: '에밀리',
      role: '오사카 관광객',
      titleKo: '에비스바시 다리 · 네온 명소 길 안내 묻기',
      x: 2.2, z: -26.0, yaw: -Math.PI * 0.4,
      outfit: 0xf472b6, apronColor: 0x00d2c8, pantsColor: 0x334155, hair: 0x92400e,
      apron: false, hat: null,
      type: 'keigo',
      refId: 'direction-polite',
      speakerMap: { '행인 곰': '오사카 주민', '토끼': '오사카 관광객' }
    },
    {
      id: 'os_station_staff',
      grade: 'B',
      name: '마사토',
      role: '오사카 역무원',
      titleKo: '오사카·우메다역 광장 · 분실물 접수 및 안내',
      x: 4.5, z: 34.0, yaw: -Math.PI * 0.6,
      outfit: 0x1d4ed8, apronColor: 0xfacc15, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: false, hat: 'cap',
      type: 'keigo',
      refId: 'lost-property',
      speakerMap: { '역무원 곰': '오사카 역무원', '토끼': '승객' }
    },
    {
      id: 'os_gift_clerk',
      grade: 'B',
      name: '유이',
      role: '기념품 점원',
      titleKo: '서쪽 시장 골목 · 오사카 선물 포장 응대',
      x: -17.5, z: 2.0, yaw: Math.PI * 0.5,
      outfit: 0xf97316, apronColor: 0xfef3c7, pantsColor: 0x334155, hair: 0x292524,
      apron: true, hat: null,
      type: 'keigo',
      refId: 'gift-shop',
      speakerMap: { '직원 곰': '기념품 점원', '토끼': '손님' }
    },
    {
      id: 'os_diner_staff',
      grade: 'B',
      name: '료',
      role: '식당 점원',
      titleKo: '운하 북쪽 먹자골목 · 오사카 식당 주문 응대',
      x: 3.8, z: -38.0, yaw: -Math.PI * 0.25,
      outfit: 0x0d9488, apronColor: 0xf97316, pantsColor: 0x1e293b, hair: 0x18181b,
      apron: true, hat: 'hachimaki',
      type: 'keigo',
      refId: 'restaurant-order',
      speakerMap: { '점원 곰': '식당 점원', '토끼': '손님' }
    },
    {
      id: 'os_tower_guide',
      grade: 'C',
      name: '사키',
      role: '전망탑 안내원',
      titleKo: '신세카이 전망탑 · めっちゃ見えるで·ほな',
      x: 44.6, z: 34.0, yaw: Math.PI / 2,
      outfit: 0xf59e0b, apronColor: 0x1e293b, pantsColor: 0x334155, hair: 0x292524,
      apron: false, hat: 'cap',
      type: 'zone_custom',
      refId: 'os_lesson_shinsekai_tower',
      customLesson: CUSTOM_LESSONS.os_lesson_shinsekai_tower
    },
    {
      id: 'os_game_staff',
      grade: 'C',
      name: '다이키',
      role: '게임센터 직원',
      titleKo: '신세카이 레트로 게임센터 · 懐かしいやろ·得意やねん',
      x: 44.7, z: 5.0, yaw: Math.PI / 2,
      outfit: 0x06b6d4, apronColor: 0xff4d8d, pantsColor: 0x1e293b, hair: 0x18181b,
      apron: true, hat: null,
      type: 'zone_custom',
      refId: 'os_lesson_retro_game',
      customLesson: CUSTOM_LESSONS.os_lesson_retro_game
    },
    {
      id: 'os_maneki',
      monsterForm: 'manekineko',
      grade: 'C',
      name: '마네키네코',
      role: '마네키네코',
      titleKo: '장장요코초 몬스터 · 단어 대결',
      x: 41.0, z: -36.5, yaw: 0,
      outfit: 0xf8fafc, apronColor: 0xdc2626, pantsColor: 0xf8fafc, hair: 0xf8fafc,
      apron: false, hat: null,
      type: 'zone_custom',
      refId: 'os_lesson_maneki',
      customLesson: CUSTOM_LESSONS.os_lesson_maneki
    },
    {
      id: 'os_kuromon_crab',
      monsterForm: 'crab',
      grade: 'C',
      name: '대게',
      role: '대게',
      titleKo: '구로몬 시장 몬스터 · 단어 대결',
      x: -41.0, z: -36.5, yaw: 0,
      outfit: 0xdc2626, apronColor: 0xf8fafc, pantsColor: 0x991b1b, hair: 0xdc2626,
      apron: false, hat: null,
      type: 'zone_custom',
      refId: 'os_lesson_kuromon_crab',
      customLesson: CUSTOM_LESSONS.os_lesson_kuromon_crab
    },
    // Cycle 377: shonen-manga-motif quote NPCs (transformed lines, fictional characters)
    {
      id: 'os_quote_rebound_ace',
      grade: 'A',
      name: '쇼',
      role: '리바운드 에이스',
      titleKo: '신세카이 명대사 · 리바운드와 흐름',
      x: 40.3, z: 17, yaw: Math.PI / 2,
      outfit: 0xea580c, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: false, hat: 'hachimaki',
      type: 'anime',
      refId: 'aq-village-os-01'
    },
    {
      id: 'os_quote_practice_genius',
      grade: 'A',
      name: '료',
      role: '연습을 즐기는 천재',
      titleKo: '신세카이 명대사 · 연습과 천재',
      x: 43.7, z: -17, yaw: -Math.PI / 2,
      outfit: 0xea5e9, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x292524,
      apron: false, hat: 'cap',
      type: 'anime',
      refId: 'aq-village-os-02'
    }
  ];

  // 6 Fictional Osaka Dotonbori / Arcade shops (strictly virtual names — zero real brands/logos).
  const OSAKA_SHOPS = [
    {
      id: 'os_takoyaki_shop', side: 'west', x: -9.6, z: 17, w: 6.4, d: 8.6, h: 6.0,
      awningColor: 0xff4d8d, signJa: 'たこ丸本舗', signSub: 'TAKOMARU · めっちゃ熱い！',
      signBg: '#2b0d1f', signFg: '#ff7a2f', signBorder: '#ff4d8d'
    },
    {
      id: 'os_okonomiyaki_shop', side: 'west', x: -9.6, z: 5, w: 6.4, d: 8.6, h: 6.0,
      awningColor: 0xff7a2f, signJa: '鉄板ふわり屋', signSub: 'FUWARIYA · ほんま旨いやん',
      signBg: '#26140c', signFg: '#fde047', signBorder: '#ff7a2f'
    },
    {
      id: 'os_fashion_shop', side: 'west', x: -9.6, z: -7, w: 6.4, d: 8.6, h: 6.0,
      awningColor: 0x00d2c8, signJa: 'なにわ衣裳堂', signSub: 'NANIWA STYLE · 衣装・服屋',
      signBg: '#0c2329', signFg: '#5eead4', signBorder: '#00d2c8'
    },
    {
      id: 'os_kushikatsu_shop', side: 'east', x: 9.6, z: 17, w: 6.4, d: 8.6, h: 6.0,
      awningColor: 0xf59e0b, signJa: '二度づけ厳禁・串福', signSub: 'KUSHIFUKU · 串カツ名物',
      signBg: '#2b180a', signFg: '#fbbf24', signBorder: '#f97316'
    },
    {
      id: 'os_market_shop', side: 'east', x: 9.6, z: 5, w: 6.4, d: 8.6, h: 6.0,
      awningColor: 0x14b8a6, signJa: '黒門風ことば市場', signSub: 'KOTOBA MARKET · まけてや！',
      signBg: '#0b2626', signFg: '#2dd4bf', signBorder: '#ff7a2f'
    },
    {
      id: 'os_comedy_theater', side: 'east', x: 9.6, z: -7, w: 6.4, d: 8.6, h: 6.6,
      awningColor: 0xec4899, signJa: 'なにわ爆笑劇場', signSub: 'NANIWA COMEDY · なんでやねん！',
      signBg: '#260b24', signFg: '#f472b6', signBorder: '#00d2c8'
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
  let canalBoat = null;
  let steamInst = null;
  let pedDeckIdx = 0;
  let bumpDeckIdx = 0;
  let buildStats = null;
  let labelsHidden = false;
  // Cycle 335/373: Instanced character pools (15 NPCs, 15 pedestrians)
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

  // Pure Hankyu/Keihan unlock quest helpers (used by game.js, kyoto-system.js & stub tests)
  function isOsakaUnlocked(study) {
    const S = study || window.KotobaStudy;
    if (!S) return false;
    if (typeof S.isZoneUnlocked === 'function') return !!S.isZoneUnlocked('osaka');
    return !!(S.profile && Array.isArray(S.profile.unlockedZones) && S.profile.unlockedZones.includes('osaka'));
  }

  function getHankyuQuestStatus(study) {
    const unlocked = isOsakaUnlocked(study);
    return {
      unlocked,
      action: unlocked ? 'fast_travel' : 'hankyu_quest',
      targetZone: 'osaka',
      lessonId: HANKYU_TICKET_LESSON.id
    };
  }

  function completeHankyuUnlock(study) {
    const S = study || window.KotobaStudy;
    if (!S) return { ok: false, newlyUnlocked: false };
    let newlyUnlocked = false;
    if (typeof S.unlockZone === 'function') {
      newlyUnlocked = !!S.unlockZone('osaka');
    } else if (S.profile) {
      if (!Array.isArray(S.profile.unlockedZones)) {
        S.profile.unlockedZones = ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'];
      }
      if (!S.profile.unlockedZones.includes('osaka')) {
        S.profile.unlockedZones.push('osaka');
        newlyUnlocked = true;
      }
      if (typeof S.saveProfile === 'function') S.saveProfile();
    }
    if (typeof S.updateTownProgress === 'function') {
      S.updateTownProgress('osaka', { unlocked: true, waypointUnlocked: true, questsDone: 1 });
    }
    if (typeof S.markCompleted === 'function') {
      S.markCompleted('zoneLessons', HANKYU_TICKET_LESSON.id);
    }
    return { ok: true, newlyUnlocked, unlocked: isOsakaUnlocked(S) };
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
    return OSAKA_NPCS.filter((n) => isNpcDone(n, study)).length;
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

    function slopedBox(cx, y0, y1, cz, w0, d0, w1, d1, uvScale) {
      const us = uvScale || 0.14;
      const h = y1 - y0;
      const hw0 = w0 * 0.5, hd0 = d0 * 0.5, hw1 = w1 * 0.5, hd1 = d1 * 0.5;
      const b0 = [cx - hw0, y0, cz + hd0], b1 = [cx + hw0, y0, cz + hd0];
      const b2 = [cx + hw0, y0, cz - hd0], b3 = [cx - hw0, y0, cz - hd0];
      const t0 = [cx - hw1, y1, cz + hd1], t1 = [cx + hw1, y1, cz + hd1];
      const t2 = [cx + hw1, y1, cz - hd1], t3 = [cx - hw1, y1, cz - hd1];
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
      const mx = (p0[0] + p1[0]) * 0.5, my = (p0[1] + p1[1]) * 0.5, mz = (p0[2] + p1[2]) * 0.5;
      // Compute orthonormal basis around direction u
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
      void mx; void my; void mz;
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

  // Barrel-profile Japanese paper Chochin lantern geometry
  function makeChochinGeo(maxR, capR, h, rSegs, hSegs) {
    const rs = rSegs || 10, hs = hSegs || 6;
    const pos = [], norm = [], uv = [];
    const hy = h * 0.5;
    const radAt = (v) => {
      const arch = Math.sin(v * Math.PI);
      const base = capR + (maxR - capR) * Math.pow(arch, 0.72);
      const rib = Math.sin(v * Math.PI * 6) * (maxR * 0.025);
      return base + rib;
    };
    const push = (x, y, z, nx, ny, nz, u, v) => {
      pos.push(x, y, z); norm.push(nx, ny, nz); uv.push(u, v);
    };
    for (let j = 0; j < hs; j++) {
      const v0 = j / hs, v1 = (j + 1) / hs;
      const y0 = -hy + v0 * h, y1 = -hy + v1 * h;
      const r0 = radAt(v0), r1 = radAt(v1);
      const dr = (r0 - r1) / ((y1 - y0) || 1);
      for (let i = 0; i < rs; i++) {
        const u0 = i / rs, u1 = (i + 1) / rs;
        const t0 = u0 * Math.PI * 2, t1 = u1 * Math.PI * 2;
        const s0 = Math.sin(t0), c0 = Math.cos(t0);
        const s1 = Math.sin(t1), c1 = Math.cos(t1);
        const nLen = Math.hypot(1, dr) || 1;
        const ny = dr / nLen, nr = 1 / nLen;
        const p00 = [r0 * s0, y0, r0 * c0], p10 = [r0 * s1, y0, r0 * c1];
        const p11 = [r1 * s1, y1, r1 * c1], p01 = [r1 * s0, y1, r1 * c0];
        const n0 = [s0 * nr, ny, c0 * nr], n1 = [s1 * nr, ny, c1 * nr];
        push(p00[0], p00[1], p00[2], n0[0], n0[1], n0[2], u0, v0);
        push(p10[0], p10[1], p10[2], n1[0], n1[1], n1[2], u1, v0);
        push(p11[0], p11[1], p11[2], n1[0], n1[1], n1[2], u1, v1);
        push(p00[0], p00[1], p00[2], n0[0], n0[1], n0[2], u0, v0);
        push(p11[0], p11[1], p11[2], n1[0], n1[1], n1[2], u1, v1);
        push(p01[0], p01[1], p01[2], n0[0], n0[1], n0[2], u0, v1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norm), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    return geo;
  }

  // Shinsaibashi-suji vaulted lattice steel arch rib template (instanced along arcade)
  function makeVaultArchRibGeo(halfSpan, springY, riseY) {
    const b = createGeoBuilder();
    const segs = 14;
    const outerPts = [];
    const innerPts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI;
      const ca = Math.cos(a), sa = Math.sin(a);
      outerPts.push([-ca * halfSpan, springY + sa * riseY, 0]);
      innerPts.push([-ca * (halfSpan - 0.42), springY + sa * (riseY - 0.42), 0]);
    }
    for (let i = 0; i < segs; i++) {
      b.strut(outerPts[i], outerPts[i + 1], 0.22);
      b.strut(innerPts[i], innerPts[i + 1], 0.14);
      b.strut(outerPts[i], innerPts[i], 0.10);
      b.strut(outerPts[i], innerPts[i + 1], 0.08);
    }
    b.strut(outerPts[segs], innerPts[segs], 0.10);
    // Haunch legs seating cleanly onto 2F shop roofs
    b.box(-halfSpan, springY - 0.22, 0, 0.34, 0.55, 0.34);
    b.box(halfSpan, springY - 0.22, 0, 0.34, 0.55, 0.34);
    return b.build();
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

  // Draw one stylized neon sign cell onto a 2D canvas (uses ONLY Node-mock-safe Canvas2D APIs!)
  function drawSignCell(ctx, px, py, pw, ph, mainText, subText, bg, fg, border, mainPx, subPx) {
    ctx.fillStyle = bg || '#1d1028';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = border || '#ff4d8d';
    ctx.lineWidth = Math.max(4, Math.round(pw * 0.025));
    ctx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
    ctx.strokeStyle = fg || '#00d2c8';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 11, py + 11, pw - 22, ph - 22);
    ctx.fillStyle = fg || '#fde047';
    ctx.font = `bold ${mainPx || 24}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(mainText, px + pw * 0.5, py + ph * (subText ? 0.46 : 0.58));
    if (subText) {
      ctx.font = `bold ${subPx || 13}px sans-serif`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(subText, px + pw * 0.5, py + ph * 0.78);
    }
  }

  // Canvas textures (strictly <= 512px, strictly mock-safe Canvas2D calls)
  function makeShopSignsAtlas() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#120a1c';
    ctx.fillRect(0, 0, 512, 512);
    const cellW = 256, cellH = 170;
    const uvs = {};
    OSAKA_SHOPS.forEach((sh, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = col * cellW, py = row * cellH;
      drawSignCell(ctx, px, py, cellW, cellH, sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signBorder, 24, 13);
      uvs[sh.id] = uvCell(px, py, cellW, cellH, 512, 512);
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, uvs };
  }

  function makePlazaSignsAtlas() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#120a1c';
    ctx.fillRect(0, 0, 512, 256);
    drawSignCell(ctx, 0, 0, 512, 85, '大阪・梅田駅', '阪急・京阪(京都) / 新幹線(渋谷)', '#260b1d', '#fde047', '#00d2c8', 28, 14);
    drawSignCell(ctx, 0, 85, 512, 85, '道頓堀・なにわ商店街', 'DOTONBORI ARCADE · まいど！', '#1f0b24', '#ff7a2f', '#ff4d8d', 28, 14);
    drawSignCell(ctx, 0, 170, 512, 86, '沖縄行き 空港カウンター', 'KANSAI → NAHA · 搭乗手続き', '#0c2730', '#fde047', '#ff6b81', 26, 14);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return {
      tex,
      station: uvCell(0, 0, 512, 85, 512, 256),
      arch: uvCell(0, 85, 512, 85, 512, 256),
      airport: uvCell(0, 170, 512, 86, 512, 256)
    };
  }

  function makeFlankSignsAtlas(flankSpecs) {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#120a1c';
    ctx.fillRect(0, 0, 512, 512);
    const uvs = [];
    flankSpecs.forEach((fs, i) => {
      const px = (i % 2) * 256, py = Math.floor(i / 2) * 256;
      drawSignCell(ctx, px, py, 256, 256, fs.main, fs.sub, fs.bg, fs.fg, fs.b, 28, 16);
      uvs.push(uvCell(px, py, 256, 256, 512, 512));
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, uvs };
  }

  // 512x512 Fictional Osaka Sode-Kanban, Arcade Banners, Kushikatsu Alley Menus & Bridge Plaque Atlas
  function makeSodeKanbanAtlas() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#140c1f';
    ctx.fillRect(0, 0, 512, 512);

    // Top half (y = 0..256): 8 vertical sode-kanban blade signs (64 x 256 each)
    const blades = [
      { chars: 'たこ焼', bg: '#7f1d1d', fg: '#fde047', bd: '#ff7a2f' },
      { chars: '串カツ', bg: '#78350f', fg: '#fef3c7', bd: '#f59e0b' },
      { chars: 'お好み', bg: '#1e1b4b', fg: '#5eead4', bd: '#ff4d8d' },
      { chars: '名物麺', bg: '#14532d', fg: '#fef08a', bd: '#22c55e' },
      { chars: '満腹堂', bg: '#4c0519', fg: '#fda4af', bd: '#fb7185' },
      { chars: '道頓堀', bg: '#0c4a6e', fg: '#ffffff', bd: '#38bdf8' },
      { chars: '呑み処', bg: '#2e1065', fg: '#fcd34d', bd: '#c084fc' },
      { chars: '笑福座', bg: '#431407', fg: '#fde047', bd: '#ff4d8d' }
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
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      for (let c = 0; c < b.chars.length; c++) {
        ctx.fillText(b.chars[c], px + 32, 72 + c * 64);
      }
      bladeUvs.push(uvCell(px, 0, 64, 256, 512, 512));
    });

    // Row 3 (y = 256..384): 4 Arcade hanging banners / horizontal neon signs (128 x 128 each)
    const banners = [
      { t: 'なにわ名物', s: '商店街', bg: '#9d174d', fg: '#fde047', bd: '#ff4d8d' },
      { t: '大売出し', s: 'まいど！', bg: '#0f766e', fg: '#ffffff', bd: '#5eead4' },
      { t: 'ことば市', s: '食べ歩き', bg: '#b45309', fg: '#fef3c7', bd: '#facc15' },
      { t: 'ほな一杯', s: '名代味処', bg: '#1e293b', fg: '#ff7a2f', bd: '#00d2c8' }
    ];
    const bannerUvs = [];
    banners.forEach((bn, i) => {
      const px = i * 128;
      drawSignCell(ctx, px, 256, 128, 128, bn.t, bn.s, bn.bg, bn.fg, bn.bd, 20, 14);
      bannerUvs.push(uvCell(px, 256, 128, 128, 512, 512));
    });

    // Row 4 (y = 384..512): Alley Entrance, Hand-written Menu Board, Rule Sign, Bridge Plaque (128 x 128 each)
    // Cell 0: Kushikatsu Alley Entrance Sign (串カツ横丁)
    drawSignCell(ctx, 0, 384, 128, 128, '串カツ横丁', '昭和名物小路', '#5c1914', '#fde047', '#f97316', 20, 12);
    const alleyArchUv = uvCell(0, 384, 128, 128, 512, 512);

    // Cell 1: Hand-written Kushikatsu Menu Board (fictional prices)
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(128, 384, 128, 128);
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 6;
    ctx.strokeRect(131, 387, 122, 122);
    ctx.fillStyle = '#991b1b';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('お品書き', 192, 409);
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('串カツ 百円', 192, 434);
    ctx.fillText('どて焼 三百円', 192, 456);
    ctx.fillText('名物うどん 四百円', 192, 478);
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('二度づけ厳禁！', 192, 500);
    const menuUv = uvCell(128, 384, 128, 128, 512, 512);

    // Cell 2: Retro Showa Signboard
    drawSignCell(ctx, 256, 384, 128, 128, '二度づけ厳禁', '名代 串揚処', '#fef08a', '#b91c1c', '#dc2626', 18, 13);
    const retroUv = uvCell(256, 384, 128, 128, 512, 512);

    // Cell 3: Generic Bridge Name Plaque (道頓堀・ことば橋)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(384, 384, 128, 128);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 6;
    ctx.strokeRect(388, 388, 120, 120);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ことば橋', 448, 444);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('DOTONBORI CANAL', 448, 476);
    const bridgePlaqueUv = uvCell(384, 384, 128, 128, 512, 512);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, bladeUvs, bannerUvs, alleyArchUv, menuUv, retroUv, bridgePlaqueUv };
  }

  // 256x128 Noren Cloth Curtain Atlas (4 fictional kanji panels: 串 / 酒 / 食 / 味)
  function makeNorenTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    const items = [
      { k: '串', bg: '#7f1d1d', fg: '#fef3c7' },
      { k: '酒', bg: '#1e3a5f', fg: '#ffffff' },
      { k: '食', bg: '#7c2d12', fg: '#fde68a' },
      { k: '味', bg: '#115e59', fg: '#f8fafc' }
    ];
    const uvs = [];
    items.forEach((it, i) => {
      const px = i * 64;
      ctx.fillStyle = it.bg;
      ctx.fillRect(px, 0, 64, 128);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px + 32, 66, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = it.fg;
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(it.k, px + 32, 77);
      // Top rod hem
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(px, 0, 64, 12);
      uvs.push(uvCell(px, 0, 64, 128, 256, 128));
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, uvs };
  }

  // 256x256 Dark Concrete Building Tower Facade with Lit Window Grid
  function makeTowerWindowTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#1b1729';
    ctx.fillRect(0, 0, 256, 256);
    // Concrete floor slab bands
    ctx.fillStyle = '#27223a';
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y, 256, 6);
    }
    const winCols = ['#fde68a', '#ff9e66', '#67e8f9', '#f9a8d4', '#2a243d', '#312b48'];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const idx = (r * 7 + c * 3 + r * c) % winCols.length;
        ctx.fillStyle = winCols[idx];
        ctx.fillRect(c * 32 + 5, r * 32 + 10, 22, 16);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // 256x256 Shinsaibashi-suji Tiled Arcade Pavement with Center Guide Strip
  function makeArcadeTileTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#7e707d';
    ctx.fillRect(0, 0, 256, 256);
    // Side terracotta/warm slate border bands
    ctx.fillStyle = '#5c4e61';
    ctx.fillRect(0, 0, 36, 256);
    ctx.fillRect(220, 0, 36, 256);
    // Tiled checkerboard subtle pavement blocks
    for (let y = 0; y < 256; y += 32) {
      for (let x = 36; x < 220; x += 23) {
        ctx.fillStyle = ((Math.floor(x / 23) + Math.floor(y / 32)) % 2 === 0) ? '#8d7d8a' : '#796a78';
        ctx.fillRect(x + 1, y + 1, 21, 30);
      }
    }
    // Center tactile pedestrian guide line
    ctx.fillStyle = '#e5c17b';
    ctx.fillRect(122, 0, 12, 256);
    ctx.fillStyle = '#c49b50';
    for (let y = 4; y < 256; y += 16) {
      ctx.fillRect(124, y, 8, 8);
    }
    // Subtle dark grout lines
    ctx.strokeStyle = 'rgba(28, 22, 36, 0.35)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y <= 256; y += 32) {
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

  // 256x256 Ebisubashi Bridge Paved Deck Texture
  function makeBridgeDeckTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#c8b6a6';
    ctx.fillRect(0, 0, 256, 256);
    // Curb strips
    ctx.fillStyle = '#7c706a';
    ctx.fillRect(0, 0, 22, 256);
    ctx.fillRect(234, 0, 22, 256);
    // Running-bond stone pavers
    for (let row = 0; row < 16; row++) {
      const y = row * 16;
      const off = (row % 2) * 16;
      for (let x = 22 - off; x < 234; x += 32) {
        ctx.fillStyle = ((row + Math.floor(x / 32)) % 3 === 0) ? '#d6c6b8' : '#bfa997';
        ctx.fillRect(Math.max(22, x + 1), y + 1, 30, 14);
      }
    }
    // Subtle center pedestrian bronze inlay line
    ctx.fillStyle = '#8b6f56';
    ctx.fillRect(124, 0, 8, 256);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // 256x256 Osaka Castle Fitted-Granite Stone Wall (Ishigaki, no mortar)
  function makeCastleStoneTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 256, 256);
    const tones = ['#7c8591', '#6b7582', '#8a9199', '#5f6875', '#91959b'];
    let y = 0;
    let row = 0;
    while (y < 256) {
      const rh = 24 + ((row * 7) % 16);
      let x = -((row * 19) % 36);
      let col = 0;
      while (x < 256) {
        const rw = 34 + (((row + col) * 13) % 28);
        ctx.fillStyle = tones[(row * 3 + col * 5) % tones.length];
        ctx.fillRect(x + 2, y + 2, rw - 3, rh - 3);
        ctx.strokeStyle = '#334155';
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

  // 256x256 Osaka Castle White Plaster Wall with Dark Horizontal Beams & Arrow-Slit Windows
  function makeCastleWallTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 256);
    // Horizontal dark timber bands & eaves shadow
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillRect(0, 120, 256, 14);
    ctx.fillRect(0, 240, 256, 16);
    // Lattice windows / arrow slits (sama)
    for (let r = 0; r < 2; r++) {
      const wy = r === 0 ? 44 : 162;
      for (let c = 0; c < 6; c++) {
        const wx = 12 + c * 40;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(wx, wy, 24, 46);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(wx, wy, 24, 46);
        // Vertical window mullion bars
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx + 7, wy, 2, 46);
        ctx.fillRect(wx + 15, wy, 2, 46);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // Original-motif giant Kotoba Dash neon billboard (NO real brand/character/logo!)
  function makeKotobaRunnerBillboardTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 256);
    // Concentric neon speed tracks (teal / orange / pink)
    ctx.fillStyle = '#00d2c8';
    ctx.fillRect(10, 10, 236, 18);
    ctx.fillStyle = '#ff7a2f';
    ctx.fillRect(10, 34, 236, 12);
    ctx.fillStyle = '#ff4d8d';
    ctx.fillRect(10, 228, 236, 18);
    // Stylized geometric Kotoba Shiba-runner mascot motif (original)
    ctx.strokeStyle = '#ff4d8d';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(128, 96, 22, 0, Math.PI * 2);
    ctx.fill();
    // Raised victory arms & running legs (original stylized icon)
    ctx.strokeStyle = '#ff7a2f';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 120);
    ctx.lineTo(128, 162);
    ctx.moveTo(128, 130);
    ctx.lineTo(86, 94);
    ctx.moveTo(128, 130);
    ctx.lineTo(170, 94);
    ctx.moveTo(128, 162);
    ctx.lineTo(96, 198);
    ctx.moveTo(128, 162);
    ctx.lineTo(164, 184);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ことばダッシュ', 128, 70);
    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('走れ！おおさか言葉', 128, 220);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeOsakaGroundTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    const toPx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * 512;
    const toPz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * 512;

    // Warm urban concrete-tile base
    ctx.fillStyle = '#393245';
    ctx.fillRect(0, 0, 512, 512);

    // West Kushikatsu Alley floor (x = -25..-13, z = -16..24)
    ctx.fillStyle = '#4e3f52';
    ctx.fillRect(toPx(-25), toPz(-16), toPx(-13) - toPx(-25), toPz(24) - toPz(-16));

    // Central Shinsaibashi Arcade Promenade (x = -6.4..6.4, z = -20..48)
    ctx.fillStyle = '#6e5c6b';
    ctx.fillRect(toPx(-6.4), toPz(-20), toPx(6.4) - toPx(-6.4), toPz(48) - toPz(-20));
    ctx.fillStyle = '#826d7d';
    ctx.fillRect(toPx(-3.0), toPz(-20), toPx(3.0) - toPx(-3.0), toPz(46) - toPz(-20));

    // Cross streets linking West Alley & East Arcade / Dungeon Plaza
    ctx.fillStyle = '#625263';
    ctx.fillRect(toPx(-24), toPz(-20), toPx(24) - toPx(-24), toPz(-13) - toPz(-20));
    ctx.fillRect(toPx(-24), toPz(22), toPx(24) - toPx(-24), toPz(29) - toPz(22));

    // North Canal Bank Promenade (z = -46..-31)
    ctx.fillStyle = '#56475c';
    ctx.fillRect(toPx(-26), toPz(-46), toPx(26) - toPx(-26), toPz(-31) - toPz(-46));

    // Distant Osaka Castle Moat strip (z = -54..-50)
    ctx.fillStyle = '#0c2c3d';
    ctx.fillRect(toPx(-30), toPz(-54), toPx(30) - toPx(-30), toPz(-50) - toPz(-54));

    // Dotonbori Canal Water Channel (z = -31..-21, full width)
    ctx.fillStyle = '#0b3545';
    ctx.fillRect(0, toPz(-31), 512, toPz(-21) - toPz(-31));
    // Canal concrete embankments & Tombori river walk strips
    ctx.fillStyle = '#2b2436';
    ctx.fillRect(0, toPz(-31.7), 512, toPz(-30.5) - toPz(-31.7));
    ctx.fillRect(0, toPz(-21.5), 512, toPz(-20.3) - toPz(-21.5));

    // Ebisubashi Bridge Deck across the canal (x = -5.4..5.4, z = -31.5..-20.5)
    ctx.fillStyle = '#c4a894';
    ctx.fillRect(toPx(-5.4), toPz(-31.5), toPx(5.4) - toPx(-5.4), toPz(-20.5) - toPz(-31.5));

    // Subtle tile lines along main avenue
    ctx.strokeStyle = 'rgba(255, 122, 47, 0.22)';
    ctx.lineWidth = 1.4;
    for (let z = -18; z <= 46; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-6.4), py);
      ctx.lineTo(toPx(6.4), py);
      ctx.stroke();
    }

    // Cycle 373: Shinsekai east district — lane, connectors, plazas, bridge.
    ctx.fillStyle = '#5c4a5e';
    ctx.fillRect(toPx(37), toPz(-40), toPx(45) - toPx(37), toPz(40) - toPz(-40)); // Shinsekai lane
    ctx.fillStyle = '#625263';
    ctx.fillRect(toPx(13), toPz(22), toPx(45) - toPx(13), toPz(29) - toPz(22)); // south connector
    ctx.fillRect(toPx(13), toPz(-20), toPx(45) - toPx(13), toPz(-13) - toPz(-20)); // north connector
    ctx.fillStyle = '#6e5c6b';
    ctx.fillRect(toPx(37), toPz(29), toPx(56) - toPx(37), toPz(40) - toPz(29)); // tower plaza
    ctx.fillRect(toPx(37), toPz(-40), toPx(53) - toPx(37), toPz(-31) - toPz(-40)); // north plaza
    ctx.fillStyle = '#c4a894';
    ctx.fillRect(toPx(36.4), toPz(-31.5), toPx(45.6) - toPx(36.4), toPz(-20.5) - toPz(-31.5)); // canal bridge
    ctx.fillStyle = '#4e3f52';
    ctx.fillRect(toPx(45), toPz(-32), toPx(52.6) - toPx(45), toPz(29) - toPz(-32)); // east shop apron
    ctx.fillRect(toPx(30.4), toPz(-12), toPx(37) - toPx(30.4), toPz(21) - toPz(-12)); // west shop apron
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.25)';
    for (let z = -38; z <= 38; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(37), py);
      ctx.lineTo(toPx(45), py);
      ctx.stroke();
    }

    // Cycle 458: Kuromon west district — lane, connectors, plazas, bridge.
    ctx.fillStyle = '#4a5568';
    ctx.fillRect(toPx(-45), toPz(-40), toPx(-37) - toPx(-45), toPz(40) - toPz(-40)); // Kuromon lane
    ctx.fillStyle = '#55606e';
    ctx.fillRect(toPx(-45), toPz(22), toPx(-13) - toPx(-45), toPz(29) - toPz(22)); // south connector
    ctx.fillRect(toPx(-45), toPz(-20), toPx(-13) - toPx(-45), toPz(-13) - toPz(-20)); // north connector
    ctx.fillStyle = '#5d6b5a';
    ctx.fillRect(toPx(-56), toPz(29), toPx(-37) - toPx(-56), toPz(40) - toPz(29)); // Sankaku park plaza
    ctx.fillRect(toPx(-53), toPz(-40), toPx(-37) - toPx(-53), toPz(-31) - toPz(-40)); // Hozenji plaza
    ctx.fillStyle = '#c4a894';
    ctx.fillRect(toPx(-45.6), toPz(-31.5), toPx(-36.4) - toPx(-45.6), toPz(-20.5) - toPz(-31.5)); // canal bridge
    ctx.fillStyle = '#3f4a57';
    ctx.fillRect(toPx(-52.6), toPz(-32), toPx(-45) - toPx(-52.6), toPz(29) - toPz(-32)); // west shop apron
    ctx.fillRect(toPx(-37), toPz(-12), toPx(-30.4) - toPx(-37), toPz(21) - toPz(-12)); // east shop apron
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.25)';
    for (let z = -38; z <= 38; z += 4) {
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

  // Shared environment batching context (keeps draw calls disciplined while packing dense photo-accurate detail)
  function createOsakaEnvContext(grad) {
    const sodeAtlas = makeSodeKanbanAtlas();
    const norenAtlas = makeNorenTexture();
    return {
      grad,
      sodeAtlas,
      norenAtlas,
      darkMetalB: createGeoBuilder(),
      whiteSteelB: createGeoBuilder(),
      creamWallB: createGeoBuilder(),
      darkBuildingB: createGeoBuilder(),
      canalStoneB: createGeoBuilder(),
      alleyWoodB: createGeoBuilder(),
      foodRedB: createGeoBuilder(),
      foodGoldB: createGeoBuilder(),
      foodCreamB: createGeoBuilder(),
      foodGreenB: createGeoBuilder(),
      sodeAtlasB: createGeoBuilder(),
      norenB: createGeoBuilder(),
      glassRoofB: createGeoBuilder(),
      chochins: [],
      warmGlobes: [],
      neonRects: [],
      displayWindows: [],
      displayGoods: [],
      balusters: [],
      reflections: [],
      stools: [],
      steams: [],
      pines: []
    };
  }

  // Add a 3-panel split cloth noren curtain into env.norenB
  function addNorenCurtain(env, cx, yTop, cz, totalW, h, facing, kanjiIdx) {
    const uv = env.norenAtlas.uvs[kanjiIdx % env.norenAtlas.uvs.length];
    const panels = 3;
    const gap = 0.08;
    const pw = (totalW - gap * (panels - 1)) / panels;
    const cy = yTop - h * 0.5;
    for (let i = 0; i < panels; i++) {
      const off = -totalW * 0.5 + pw * 0.5 + i * (pw + gap);
      if (facing === '+x' || facing === '-x') {
        env.norenB.signQuad(cx, cy, cz + off, pw, h, facing, uv[0], uv[1], uv[2], uv[3]);
      } else {
        env.norenB.signQuad(cx + off, cy, cz, pw, h, facing, uv[0], uv[1], uv[2], uv[3]);
      }
    }
    // Horizontal noren hanging rod
    if (facing === '+x' || facing === '-x') {
      env.alleyWoodB.box(cx, yTop + 0.03, cz, 0.06, 0.06, totalW + 0.16);
    } else {
      env.alleyWoodB.box(cx, yTop + 0.03, cz, totalW + 0.16, 0.06, 0.06);
    }
  }

  // Add a parked bicycle silhouette (zero extra draw calls — merged into darkMetalB + foodCreamB)
  function addParkedBicycle(env, x, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const pt = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
    const rear = pt(-0.55, 0.34, 0), front = pt(0.55, 0.34, 0);
    const crank = pt(-0.08, 0.34, 0), seat = pt(-0.22, 0.88, 0), stem = pt(0.38, 0.92, 0);
    // Wheels (octagonal rims via cylinders rotated sideways)
    env.darkMetalB.cyl(rear[0], rear[1], rear[2], 0.33, 0.33, 0.07, 8, Math.PI / 2, yaw, 0);
    env.darkMetalB.cyl(front[0], front[1], front[2], 0.33, 0.33, 0.07, 8, Math.PI / 2, yaw, 0);
    // Frame struts + handlebar + front basket
    env.darkMetalB.strut(rear, crank, 0.05);
    env.darkMetalB.strut(rear, seat, 0.05);
    env.darkMetalB.strut(crank, seat, 0.05);
    env.darkMetalB.strut(crank, stem, 0.05);
    env.darkMetalB.strut(front, stem, 0.05);
    env.darkMetalB.strut(pt(0.38, 0.98, -0.26), pt(0.38, 0.98, 0.26), 0.045);
    const bsk = pt(0.56, 0.82, 0);
    env.foodCreamB.box(bsk[0], bsk[1], bsk[2], 0.28, 0.22, 0.32, 0, yaw, 0);
  }

  // Add a fictional Japanese vending machine (zero extra draw calls — instanced window + neon front!)
  function addVendingMachine(env, x, z, facing, bodyColor) {
    const rotY = facing === '+x' ? Math.PI / 2 : (facing === '-x' ? -Math.PI / 2 : (facing === '-z' ? Math.PI : 0));
    env.displayWindows.push({ x, y: 0.96, z, sx: 1.05, sy: 1.92, sz: 0.68, ry: rotY, col: bodyColor });
    const nx = facing === '+x' ? 0.36 : (facing === '-x' ? -0.36 : 0);
    const nz = facing === '+z' ? 0.36 : (facing === '-z' ? -0.36 : 0);
    // Lit beverage display window + glowing pickup slot
    env.neonRects.push({
      x: x + nx, y: 1.28, z: z + nz,
      sx: (facing === '+x' || facing === '-x') ? 0.05 : 0.88,
      sy: 0.82,
      sz: (facing === '+x' || facing === '-x') ? 0.88 : 0.05,
      ry: 0, col: 0xe0f2fe
    });
    env.darkMetalB.box(x + nx * 0.92, 0.42, z + nz * 0.92,
      (facing === '+x' || facing === '-x') ? 0.08 : 0.72, 0.24,
      (facing === '+x' || facing === '-x') ? 0.72 : 0.08);
  }

  // Flush all batched builders & instanced arrays to scene group
  function flushOsakaEnvContext(group, env) {
    const g = env.grad;
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    addBuiltMesh(group, env.darkMetalB, new THREE.MeshToonMaterial({ color: 0x242033, gradientMap: g }));
    addBuiltMesh(group, env.whiteSteelB, new THREE.MeshToonMaterial({ color: 0xe8edf5, gradientMap: g }));
    addBuiltMesh(group, env.creamWallB, new THREE.MeshToonMaterial({ color: 0xf4ede4, gradientMap: g }));
    addBuiltMesh(group, env.darkBuildingB, new THREE.MeshToonMaterial({ color: 0x2c2438, gradientMap: g }));
    addBuiltMesh(group, env.canalStoneB, new THREE.MeshToonMaterial({ color: 0x6b6778, gradientMap: g }));
    addBuiltMesh(group, env.alleyWoodB, new THREE.MeshToonMaterial({ color: 0x4b3328, gradientMap: g }));
    addBuiltMesh(group, env.foodRedB, new THREE.MeshToonMaterial({ color: 0xd93829, gradientMap: g }));
    addBuiltMesh(group, env.foodGoldB, new THREE.MeshToonMaterial({ color: 0xe09132, gradientMap: g }));
    addBuiltMesh(group, env.foodCreamB, new THREE.MeshToonMaterial({ color: 0xfaf3e3, gradientMap: g }));
    addBuiltMesh(group, env.foodGreenB, new THREE.MeshToonMaterial({ color: 0x0d8a85, gradientMap: g }));
    addBuiltMesh(group, env.sodeAtlasB, new THREE.MeshBasicMaterial({ map: env.sodeAtlas.tex, side: THREE.DoubleSide }));
    addBuiltMesh(group, env.norenB, new THREE.MeshBasicMaterial({ map: env.norenAtlas.tex, side: THREE.DoubleSide }));
    addBuiltMesh(group, env.glassRoofB, new THREE.MeshBasicMaterial({
      color: 0xdbeafe, transparent: true, opacity: 0.23, side: THREE.DoubleSide, depthWrite: false
    }));

    // 1. Barrel Chochin Lanterns + Top/Bottom Caps (2 instanced DCs)
    if (env.chochins.length > 0) {
      const n = env.chochins.length;
      const bodyInst = new THREE.InstancedMesh(
        makeChochinGeo(0.28, 0.14, 0.62, 10, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        n
      );
      const capInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.07, 8),
        new THREE.MeshToonMaterial({ color: 0x18141c, gradientMap: g }),
        n * 2
      );
      env.chochins.forEach((c, i) => {
        const sc = c.s || 1;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(sc);
        dummy.position.set(c.x, c.y, c.z);
        dummy.updateMatrix();
        bodyInst.setMatrixAt(i, dummy.matrix);
        colTmp.setHex(c.col);
        bodyInst.setColorAt(i, colTmp);

        dummy.position.set(c.x, c.y + 0.31 * sc, c.z);
        dummy.updateMatrix();
        capInst.setMatrixAt(i * 2, dummy.matrix);
        dummy.position.set(c.x, c.y - 0.31 * sc, c.z);
        dummy.updateMatrix();
        capInst.setMatrixAt(i * 2 + 1, dummy.matrix);
      });
      bodyInst.instanceMatrix.needsUpdate = true;
      capInst.instanceMatrix.needsUpdate = true;
      if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
      group.add(bodyInst, capInst);
    }

    // 2. Warm Globes (bridge lamp globes, boardwalk lights, alley bulb strings)
    if (env.warmGlobes.length > 0) {
      const globeInst = new THREE.InstancedMesh(
        new THREE.SphereGeometry(1, 7, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        env.warmGlobes.length
      );
      env.warmGlobes.forEach((w, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(w.r || 0.14);
        dummy.position.set(w.x, w.y, w.z);
        dummy.updateMatrix();
        globeInst.setMatrixAt(i, dummy.matrix);
        colTmp.setHex(w.col || 0xffe4a3);
        globeInst.setColorAt(i, colTmp);
      });
      globeInst.instanceMatrix.needsUpdate = true;
      if (globeInst.instanceColor) globeInst.instanceColor.needsUpdate = true;
      group.add(globeInst);
    }

    // 3. Neon Rectangles, 2F Sign Boxes, Chasing LED Dots & Glow Strips
    if (env.neonRects.length > 0) {
      const neonInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        env.neonRects.length
      );
      env.neonRects.forEach((nr, i) => {
        dummy.rotation.set(0, nr.ry || 0, 0);
        dummy.scale.set(nr.sx, nr.sy, nr.sz);
        dummy.position.set(nr.x, nr.y, nr.z);
        dummy.updateMatrix();
        neonInst.setMatrixAt(i, dummy.matrix);
        colTmp.setHex(nr.col);
        neonInst.setColorAt(i, colTmp);
      });
      neonInst.instanceMatrix.needsUpdate = true;
      if (neonInst.instanceColor) neonInst.instanceColor.needsUpdate = true;
      group.add(neonInst);
    }

    // 4. Lit Storefront Display Windows, Alley Interiors & Vending Machine Bodies
    if (env.displayWindows.length > 0) {
      const winInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: g }),
        env.displayWindows.length
      );
      env.displayWindows.forEach((dw, i) => {
        dummy.rotation.set(0, dw.ry || 0, 0);
        dummy.scale.set(dw.sx, dw.sy, dw.sz);
        dummy.position.set(dw.x, dw.y, dw.z);
        dummy.updateMatrix();
        winInst.setMatrixAt(i, dummy.matrix);
        colTmp.setHex(dw.col);
        winInst.setColorAt(i, colTmp);
      });
      winInst.instanceMatrix.needsUpdate = true;
      if (winInst.instanceColor) winInst.instanceColor.needsUpdate = true;
      group.add(winInst);
    }

    // 5. Display Goods Silhouettes inside Storefront Windows
    if (env.displayGoods.length > 0) {
      const goodsInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: g }),
        env.displayGoods.length
      );
      env.displayGoods.forEach((dg, i) => {
        dummy.rotation.set(0, dg.ry || 0, 0);
        dummy.scale.set(dg.sx, dg.sy, dg.sz);
        dummy.position.set(dg.x, dg.y, dg.z);
        dummy.updateMatrix();
        goodsInst.setMatrixAt(i, dummy.matrix);
        colTmp.setHex(dg.col);
        goodsInst.setColorAt(i, colTmp);
      });
      goodsInst.instanceMatrix.needsUpdate = true;
      if (goodsInst.instanceColor) goodsInst.instanceColor.needsUpdate = true;
      group.add(goodsInst);
    }

    // 6. Ebisubashi Bridge & Canal Bank Vertical Balusters
    if (env.balusters.length > 0) {
      const balInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.06, 1, 0.06),
        new THREE.MeshToonMaterial({ color: 0x3b4257, gradientMap: g }),
        env.balusters.length
      );
      env.balusters.forEach((bl, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, bl.h, 1);
        dummy.position.set(bl.x, bl.y, bl.z);
        dummy.updateMatrix();
        balInst.setMatrixAt(i, dummy.matrix);
      });
      balInst.instanceMatrix.needsUpdate = true;
      group.add(balInst);
    }

    // 7. Canal Vertical Neon Reflection Streaks, Water Ripples & Castle Moat Reflections
    if (env.reflections.length > 0) {
      const refOpts = { color: 0xffffff, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false };
      if (THREE.AdditiveBlending !== undefined) refOpts.blending = THREE.AdditiveBlending;
      const refInst = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial(refOpts),
        env.reflections.length
      );
      env.reflections.forEach((rf, i) => {
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(rf.sx, rf.sz, 1);
        dummy.position.set(rf.x, rf.y, rf.z);
        dummy.updateMatrix();
        refInst.setMatrixAt(i, dummy.matrix);
        colTmp.setHex(rf.col);
        refInst.setColorAt(i, colTmp);
      });
      refInst.instanceMatrix.needsUpdate = true;
      if (refInst.instanceColor) refInst.instanceColor.needsUpdate = true;
      group.add(refInst);
    }

    // 8. Kushikatsu Alley Counter Stools
    if (env.stools.length > 0) {
      const stoolInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.22, 0.16, 0.58, 8),
        new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: g }),
        env.stools.length
      );
      env.stools.forEach((st, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.position.set(st.x, 0.29, st.z);
        dummy.updateMatrix();
        stoolInst.setMatrixAt(i, dummy.matrix);
        colTmp.setHex(st.col);
        stoolInst.setColorAt(i, colTmp);
      });
      stoolInst.instanceMatrix.needsUpdate = true;
      if (stoolInst.instanceColor) stoolInst.instanceColor.needsUpdate = true;
      group.add(stoolInst);
    }

    // 9. Rising Translucent Steam Puffs (Kushikatsu Alley, Takoyaki, Ramen)
    if (env.steams.length > 0) {
      steamInst = new THREE.InstancedMesh(
        new THREE.SphereGeometry(1, 7, 6),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.30, depthWrite: false }),
        env.steams.length
      );
      env.steams.forEach((sm, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sm.r, sm.r * 0.78, sm.r);
        dummy.position.set(sm.x, sm.y, sm.z);
        dummy.updateMatrix();
        steamInst.setMatrixAt(i, dummy.matrix);
      });
      steamInst.instanceMatrix.needsUpdate = true;
      group.add(steamInst);
    }

    // 10. Osaka Castle Flanking Japanese Black Pines (trunks + tiered crowns)
    if (env.pines.length > 0) {
      const trunkInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.22, 0.34, 3.2, 6),
        new THREE.MeshToonMaterial({ color: 0x3f2d22, gradientMap: g }),
        env.pines.length
      );
      const crownInst = new THREE.InstancedMesh(
        new THREE.ConeGeometry(2.1, 2.4, 7),
        new THREE.MeshToonMaterial({ color: 0x1b4332, gradientMap: g }),
        env.pines.length * 2
      );
      env.pines.forEach((pn, i) => {
        const s = pn.s || 1;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s, s);
        dummy.position.set(pn.x, 1.6 * s, pn.z);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(i, dummy.matrix);

        dummy.scale.set(s * 1.15, s * 0.9, s * 1.15);
        dummy.position.set(pn.x, 3.4 * s, pn.z);
        dummy.updateMatrix();
        crownInst.setMatrixAt(i * 2, dummy.matrix);

        dummy.scale.set(s * 0.82, s * 0.85, s * 0.82);
        dummy.position.set(pn.x, 4.9 * s, pn.z);
        dummy.updateMatrix();
        crownInst.setMatrixAt(i * 2 + 1, dummy.matrix);
      });
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.instanceMatrix.needsUpdate = true;
      group.add(trunkInst, crownInst);
    }
  }

  // 1. Osaka-Umeda Station Concourse, Okinawa Counter & Vaulted Shinsaibashi Entrance Arch (z = 25)
  function buildSouthPlaza(group, grad, env) {
    const plazaAtlas = makePlazaSignsAtlas();
    const plazaSignB = createGeoBuilder();

    // --- Osaka Station Concourse Canopy (z = 49.0) ---
    env.creamWallB.box(0, 2.2, 49.0, 11.6, 4.4, 2.2);
    env.foodRedB.box(0, 4.1, 49.0, 11.8, 0.56, 2.35);
    env.foodGreenB.box(0, 3.55, 49.0, 11.7, 0.3, 2.35);
    env.darkMetalB.box(0, 4.65, 49.0, 12.6, 0.52, 3.6);
    const stUv = plazaAtlas.station;
    plazaSignB.signQuad(0, 2.55, 47.82, 6.4, 1.55, '-z', stUv[0], stUv[1], stUv[2], stUv[3]);
    boxColliders.push({ minX: -6.2, maxX: 6.2, minZ: 47.6, maxZ: 50.8 });

    // --- Kansai Airport Okinawa Counter beside Osaka Station ---
    env.foodGreenB.box(OKINAWA_AIRPORT_POS.x, 1.18, OKINAWA_AIRPORT_POS.z, 2.3, 2.35, 0.9);
    const airUv = plazaAtlas.airport;
    plazaSignB.signQuad(OKINAWA_AIRPORT_POS.x, 1.55, OKINAWA_AIRPORT_POS.z - 0.48, 2.1, 0.95, '-z', airUv[0], airUv[1], airUv[2], airUv[3]);
    const counterPad = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.42, 20),
      new THREE.MeshBasicMaterial({ color: 0x00b8c8, side: THREE.DoubleSide })
    );
    counterPad.rotation.x = -Math.PI / 2;
    counterPad.position.set(OKINAWA_AIRPORT_POS.x, 0.07, OKINAWA_AIRPORT_POS.z - 1.25);
    group.add(counterPad);
    colliders.push({ x: OKINAWA_AIRPORT_POS.x, z: OKINAWA_AIRPORT_POS.z, r: 1.15 });

    // --- Vaulted Shinsaibashi / Dotonbori Shotengai Entrance Mouth (z = 25) ---
    const az = ARCADE_ARCH_POS.z;
    [-1, 1].forEach((side) => {
      const px = side * 6.0;
      env.darkMetalB.box(px, 3.25, az, 0.62, 6.5, 0.68);
      env.whiteSteelB.box(px, 3.25, az + 0.32, 0.42, 6.2, 0.14);
      env.neonRects.push({ x: px, y: 3.1, z: az + 0.40, sx: 0.16, sy: 5.2, sz: 0.10, ry: 0, col: side < 0 ? 0xff4d8d : 0x00d2c8 });
      colliders.push({ x: px, z: az, r: 0.62 });
    });
    // Arched mouth header following the exact vaulted glass-and-steel roof curve (springY=6.3, riseY=3.1)
    const archSegs = 12;
    let prevO = null;
    for (let i = 0; i <= archSegs; i++) {
      const a = (i / archSegs) * Math.PI;
      const ox = -Math.cos(a) * 6.65;
      const oy = 6.3 + Math.sin(a) * 3.15;
      const curO = [ox, oy, az + 0.12];
      if (prevO) {
        env.whiteSteelB.strut(prevO, curO, 0.34);
        env.darkMetalB.strut([prevO[0], prevO[1] - 0.32, az], [curO[0], curO[1] - 0.32, az], 0.24);
      }
      // Glowing arch rim lamps along entrance curve
      if (i > 0 && i < archSegs) {
        env.warmGlobes.push({ x: ox, y: oy + 0.14, z: az + 0.26, r: 0.15, col: i % 2 === 0 ? 0xff4d8d : 0xffd166 });
      }
      prevO = curO;
    }
    // Horizontal crossbeam + marquee backing + glowing strip
    env.darkMetalB.box(0, 6.2, az, 12.6, 0.56, 0.66);
    env.neonRects.push({ x: 0, y: 6.54, z: az + 0.32, sx: 12.2, sy: 0.18, sz: 0.12, ry: 0, col: 0xff7a2f });
    const arUv = plazaAtlas.arch;
    plazaSignB.signQuad(0, 5.45, az + 0.38, 5.6, 1.5, '+z', arUv[0], arUv[1], arUv[2], arUv[3]);
    plazaSignB.signQuad(0, 5.45, az - 0.38, 5.6, 1.5, '-z', arUv[0], arUv[1], arUv[2], arUv[3]);
    // 7 Festive hanging chochin lanterns cleanly under the arcade mouth (y = 4.35, central passage wide open!)
    for (let i = -3; i <= 3; i++) {
      const lx = i * 1.45;
      const ly = 4.55 - Math.cos((i / 3) * 1.1) * 0.25;
      env.chochins.push({ x: lx, y: ly, z: az + 0.08, s: 0.92, col: i % 2 === 0 ? 0xff4d8d : 0xfff5e4 });
      env.darkMetalB.cyl(lx, ly + 0.55, az + 0.08, 0.02, 0.02, 0.9, 5);
    }

    addBuiltMesh(group, plazaSignB, new THREE.MeshBasicMaterial({ map: plazaAtlas.tex, side: THREE.DoubleSide }));

    // Bonus small wins on South Plaza flanks (clear of portals, NPCs & main avenue)
    addVendingMachine(env, -10.4, 31.0, '+x', 0xdc2626);
    addVendingMachine(env, -10.4, 35.5, '+x', 0x0284c7);
    addVendingMachine(env, 10.4, 31.0, '-x', 0x0d9488);
    addVendingMachine(env, 10.4, 35.5, '-x', 0xea580c);
    addParkedBicycle(env, -12.8, 21.8, 0.25);
    addParkedBicycle(env, 12.8, 21.8, -0.35);
    void grad;
  }

  // 2. Shinsaibashi Vaulted Glass Arcade Street + Kushikatsu Alley (Janjan Yokocho motif)
  function buildArcadeStreet(group, grad, env) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const shopAtlas = makeShopSignsAtlas();
    const shopSignB = createGeoBuilder();
    const sode = env.sodeAtlas;

    // --- Tiled Arcade Pavement Strip with Center Tactile Guide Line ---
    const tileTex = makeArcadeTileTexture();
    tileTex.repeat.set(1, 7);
    const arcadeFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(12.4, 38.5),
      new THREE.MeshToonMaterial({ map: tileTex, gradientMap: grad })
    );
    arcadeFloor.rotation.x = -Math.PI / 2;
    arcadeFloor.position.set(0, 0.032, 6.2);
    group.add(arcadeFloor);

    // --- Shinsaibashi-suji Vaulted Glass-and-Steel Roof (z = -11.5..25, x = -6.6..6.6) ---
    const archZs = [];
    for (let z = 25; z >= -11; z -= 4) archZs.push(z);
    const archRibInst = new THREE.InstancedMesh(
      makeVaultArchRibGeo(6.6, 6.3, 3.1),
      new THREE.MeshToonMaterial({ color: 0xf1f5f9, gradientMap: grad }),
      archZs.length
    );
    archZs.forEach((az, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(0, 0, az);
      dummy.updateMatrix();
      archRibInst.setMatrixAt(i, dummy.matrix);
    });
    archRibInst.instanceMatrix.needsUpdate = true;
    group.add(archRibInst);

    // Longitudinal steel purlins (7 lines running full arcade length along vault curve) + glowing eave strips
    const zMin = -11.4, zMax = 25.2, zLen = zMax - zMin, zMid = (zMin + zMax) * 0.5;
    for (let p = 0; p <= 6; p++) {
      const a = (p / 6) * Math.PI;
      const px = -Math.cos(a) * 6.56;
      const py = 6.3 + Math.sin(a) * 3.08;
      env.whiteSteelB.box(px, py, zMid, 0.14, 0.14, zLen);
    }
    // Warm glowing night-diffuser strip along ridge & eave gutters
    env.neonRects.push({ x: 0, y: 9.22, z: zMid, sx: 0.24, sy: 0.10, sz: zLen - 0.6, ry: 0, col: 0xfff3d6 });
    env.neonRects.push({ x: -6.35, y: 6.35, z: zMid, sx: 0.14, sy: 0.12, sz: zLen - 0.6, ry: 0, col: 0xffd166 });
    env.neonRects.push({ x: 6.35, y: 6.35, z: zMid, sx: 0.14, sy: 0.12, sz: zLen - 0.6, ry: 0, col: 0xffd166 });

    // Curved translucent glass barrel-vault panels spanning between steel arches
    const glassSegs = 12;
    for (let i = 0; i < glassSegs; i++) {
      const a0 = (i / glassSegs) * Math.PI;
      const a1 = ((i + 1) / glassSegs) * Math.PI;
      const x0 = -Math.cos(a0) * 6.68, y0 = 6.3 + Math.sin(a0) * 3.16;
      const x1 = -Math.cos(a1) * 6.68, y1 = 6.3 + Math.sin(a1) * 3.16;
      env.glassRoofB.quad([x0, y0, zMax], [x1, y1, zMax], [x1, y1, zMin], [x0, y0, zMin], 0, 0, 1, 1);
    }

    // Hanging Arcade Banner Flags & Sign Blades suspended from vaulted steel arches (x = +-3.6, y = 6.6..7.8)
    const bannerZs = [21, 13, 5, -3, -11];
    bannerZs.forEach((bz, bi) => {
      [-1, 1].forEach((side, si) => {
        const bx = side * 3.65;
        const uv = sode.bannerUvs[(bi + si * 2) % sode.bannerUvs.length];
        env.sodeAtlasB.signQuad(bx, 6.75, bz + 0.04, 1.65, 1.15, '+z', uv[0], uv[1], uv[2], uv[3]);
        env.sodeAtlasB.signQuad(bx, 6.75, bz - 0.04, 1.65, 1.15, '-z', uv[0], uv[1], uv[2], uv[3]);
        env.whiteSteelB.cyl(bx, 7.65, bz, 0.025, 0.025, 0.85, 5);
      });
    });

    // --- 6 Shoulder-to-Shoulder Storefronts (colliders preserved!) + 2F Sign Band + Display Windows ---
    const awningSpecs = [];
    const goodsPalette = [0xff4d8d, 0xfbbf24, 0x38bdf8, 0xf97316, 0x34d399, 0xf472b6, 0xfff1f2];
    const sign2FPalette = [0xff4d8d, 0x00d2c8, 0xff7a2f, 0xfacc15, 0x38bdf8, 0xe879f9];

    OSAKA_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);
      const facing = faceDir > 0 ? '+x' : '-x';

      // Building shell, facade, roof & 2F cornice
      env.darkBuildingB.box(sh.x, 3.1, sh.z, sh.w, 6.2, sh.d);
      env.creamWallB.box(frontX + faceDir * 0.08, 3.0, sh.z, 0.24, 5.9, sh.d - 0.2);
      env.darkBuildingB.box(sh.x, 6.32, sh.z, sh.w + 0.35, 0.38, sh.d + 0.25);

      // Shop main neon signboard (crisp 512x512 atlas!)
      const suv = shopAtlas.uvs[sh.id];
      shopSignB.signQuad(frontX + faceDir * 0.24, 4.32, sh.z, 5.2, 1.42, facing, suv[0], suv[1], suv[2], suv[3]);
      env.darkMetalB.box(frontX + faceDir * 0.16, 4.32, sh.z, 0.16, 1.54, 5.36);

      // Second-floor climbing sign band above shop signs (two lit sign boxes per shop)
      [-2.1, 2.1].forEach((dz, k) => {
        env.neonRects.push({
          x: frontX + faceDir * 0.24, y: 5.55, z: sh.z + dz,
          sx: 0.18, sy: 0.68, sz: 3.3, ry: 0,
          col: sign2FPalette[(i * 2 + k) % sign2FPalette.length]
        });
      });

      // Protruding vertical sode-kanban blade sign at shop edge
      const bladeUv = sode.bladeUvs[i % sode.bladeUvs.length];
      const bx = frontX + faceDir * 0.72;
      const bz = sh.z + 3.55;
      env.darkMetalB.box(frontX + faceDir * 0.38, 4.65, bz, 0.76, 0.08, 0.08);
      env.sodeAtlasB.signQuad(bx, 4.65, bz + 0.05, 0.76, 2.1, '+z', bladeUv[0], bladeUv[1], bladeUv[2], bladeUv[3]);
      env.sodeAtlasB.signQuad(bx, 4.65, bz - 0.05, 0.76, 2.1, '-z', bladeUv[0], bladeUv[1], bladeUv[2], bladeUv[3]);

      // Storefront glass display windows with warm interior glow + display goods silhouettes
      [-2.35, 2.35].forEach((dz, wi) => {
        env.displayWindows.push({
          x: frontX + faceDir * 0.14, y: 1.55, z: sh.z + dz,
          sx: 0.16, sy: 1.85, sz: 2.35, ry: 0,
          col: (sh.id === 'os_fashion_shop') ? 0xdbeafe : 0xffe8b6
        });
        // Window frame mullions
        env.darkMetalB.box(frontX + faceDir * 0.22, 0.62, sh.z + dz, 0.16, 0.12, 2.48);
        env.darkMetalB.box(frontX + faceDir * 0.22, 2.48, sh.z + dz, 0.16, 0.12, 2.48);
        // 3 Display goods silhouettes inside each window
        for (let gIdx = -1; gIdx <= 1; gIdx++) {
          env.displayGoods.push({
            x: frontX + faceDir * 0.22,
            y: 0.98 + ((gIdx + wi) % 2) * 0.22,
            z: sh.z + dz + gIdx * 0.62,
            sx: 0.14, sy: 0.36 + ((i + gIdx + 2) % 3) * 0.14, sz: 0.34,
            col: goodsPalette[(i * 3 + wi * 2 + gIdx + 3) % goodsPalette.length]
          });
        }
      });

      // Center doorway frame & cloth noren curtain for food shops
      env.darkBuildingB.box(frontX + faceDir * 0.10, 1.35, sh.z, 0.18, 2.6, 1.9);
      if (sh.id === 'os_takoyaki_shop' || sh.id === 'os_okonomiyaki_shop' || sh.id === 'os_kushikatsu_shop') {
        addNorenCurtain(env, frontX + faceDir * 0.32, 2.72, sh.z, 1.85, 0.82, facing, i);
      }

      // Awning instance entry
      awningSpecs.push({ x: frontX + faceDir * 0.66, y: 3.16, z: sh.z, sx: 1.48, sy: 0.32, sz: 8.4, rz: faceDir * -0.22, col: sh.awningColor });

      // Extra dressing on East Kushikatsu Shop Front (x = 9.6, z = 17, front at x = 6.4)
      if (sh.id === 'os_kushikatsu_shop') {
        // Flanking red/white chochin lanterns at entrance
        env.chochins.push({ x: frontX - 0.42, y: 2.55, z: sh.z - 1.35, s: 0.85, col: 0xff3b30 });
        env.chochins.push({ x: frontX - 0.42, y: 2.55, z: sh.z + 1.35, s: 0.85, col: 0xfff5e4 });
        // Hand-written menu board flat on shop wall
        env.sodeAtlasB.signQuad(frontX - 0.24, 1.65, sh.z - 2.35, 1.15, 1.45, '-x', sode.menuUv[0], sode.menuUv[1], sode.menuUv[2], sode.menuUv[3]);
        // Protruding 3D fictional crossed Kushikatsu skewers above awning (y = 3.85, x = 5.65)
        env.alleyWoodB.cyl(frontX - 0.65, 3.85, sh.z, 0.04, 0.04, 1.95, 6, 0.65, 0, 0.18);
        env.alleyWoodB.cyl(frontX - 0.65, 3.85, sh.z, 0.04, 0.04, 1.95, 6, -0.65, 0, 0.18);
        env.foodGoldB.ellipsoid(frontX - 0.68, 3.92, sh.z + 0.32, 0.22, 0.24, 0.48, 7, 5);
        env.foodGoldB.ellipsoid(frontX - 0.68, 3.92, sh.z - 0.32, 0.22, 0.24, 0.48, 7, 5);
      }

      // Subtle rising grill steam in front of Takoyaki shop
      if (sh.id === 'os_takoyaki_shop') {
        for (let sIdx = 0; sIdx < 4; sIdx++) {
          env.steams.push({ x: frontX + 0.55, y: 2.2 + sIdx * 0.45, z: sh.z - 0.4 + sIdx * 0.25, r: 0.22 + sIdx * 0.06 });
        }
      }

      boxColliders.push({
        minX: sh.x - sh.w / 2 - 0.65,
        maxX: sh.x + sh.w / 2 + 0.65,
        minZ: sh.z - sh.d / 2 - 0.45,
        maxZ: sh.z + sh.d / 2 + 0.45
      });
    });

    // Upper 2F shoulder-to-shoulder bridge facades between shops (keeps ground side-alleys walkable!)
    [-1, 1].forEach((side) => {
      const fx = side * 6.45;
      [11, -1].forEach((gz, gi) => {
        env.creamWallB.box(fx, 4.9, gz, 0.36, 2.7, 3.5);
        env.darkMetalB.box(fx, 3.52, gz, 0.44, 0.18, 3.6);
        env.neonRects.push({ x: fx - side * 0.22, y: 5.05, z: gz, sx: 0.14, sy: 0.85, sz: 2.6, ry: 0, col: gi === 0 ? 0xff7a2f : 0x00d2c8 });
      });
    });

    addBuiltMesh(group, shopSignB, new THREE.MeshBasicMaterial({ map: shopAtlas.tex, side: THREE.DoubleSide }));

    // Arcade sidewalk chochin lantern posts (tucked at shop edge x = +-5.75 so walkway x = -5.5..5.5 stays clear)
    for (let z = 21; z >= -11; z -= 6.4) {
      env.darkMetalB.cyl(-5.78, 1.55, z, 0.06, 0.08, 3.1, 6);
      env.darkMetalB.cyl(5.78, 1.55, z, 0.06, 0.08, 3.1, 6);
      env.chochins.push({ x: -5.78, y: 3.35, z, s: 0.88, col: 0xff4d8d });
      env.chochins.push({ x: 5.78, y: 3.35, z, s: 0.88, col: 0xff7a2f });
    }

    // --- KUSHIKATSU ALLEY (Janjan Yokocho / Shinsekai Motif — West Alley x = -20..-13, z = -12..17.5) ---
    // Walkable lane x = -19.4..-13.6 stays wide open for player, NPC 유이 (-17.5, 2.0) & pedestrian (x = -17.5)!
    const marketZs = [14, 8, 2, -4, -10];
    const marketCols = [0xc2410c, 0x0f766e, 0xbe123c, 0xb45309, 0x9d174d];
    const stoolCols = [0xdc2626, 0xd97706, 0xb91c1c, 0xf59e0b];

    // Alley Entrance Gate Sign at z = 17.5 ("串カツ横丁") spanning lane cleanly overhead (y = 3.8..4.8)
    env.darkMetalB.box(-20.4, 2.25, 17.5, 0.28, 4.5, 0.28);
    env.darkMetalB.box(-13.2, 2.25, 17.5, 0.28, 4.5, 0.28);
    env.alleyWoodB.box(-16.8, 4.42, 17.5, 7.6, 0.42, 0.38);
    env.sodeAtlasB.signQuad(-16.8, 4.25, 17.74, 3.1, 1.05, '+z', sode.alleyArchUv[0], sode.alleyArchUv[1], sode.alleyArchUv[2], sode.alleyArchUv[3]);
    env.sodeAtlasB.signQuad(-16.8, 4.25, 17.26, 3.1, 1.05, '-z', sode.alleyArchUv[0], sode.alleyArchUv[1], sode.alleyArchUv[2], sode.alleyArchUv[3]);
    env.chochins.push({ x: -19.2, y: 3.65, z: 17.5, s: 0.9, col: 0xff3b30 });
    env.chochins.push({ x: -14.4, y: 3.65, z: 17.5, s: 0.9, col: 0xfff5e4 });

    // Low covered alley roof beams + translucent corrugated canopy + warm bulb string lights (y = 4.45)
    for (let rz = 16; rz >= -12; rz -= 4) {
      env.alleyWoodB.box(-16.8, 4.42, rz, 7.8, 0.20, 0.22);
      // Criss-crossing red & white chochin lantern strings overhead across the lane
      [-19.2, -17.6, -16.0, -14.4].forEach((lx, li) => {
        env.chochins.push({
          x: lx, y: 3.72 - (li === 1 || li === 2 ? 0.14 : 0), z: rz,
          s: 0.72, col: ((li + Math.abs(rz)) % 2 === 0) ? 0xff3b30 : 0xfff7ed
        });
      });
      // Warm bulb string lights between beams
      for (let bx = -19.4; bx <= -14.2; bx += 1.3) {
        env.warmGlobes.push({ x: bx, y: 4.18, z: rz - 2.0, r: 0.085, col: 0xffd685 });
      }
    }
    // Translucent low alley canopy overhead
    env.glassRoofB.quad([-20.8, 4.65, 17.5], [-12.8, 4.65, 17.5], [-12.8, 4.65, -12.6], [-20.8, 4.65, -12.6], 0, 0, 1, 1);

    // 2 Giant Glowing Fictional Pufferfish Lanterns suspended overhead in the alley (y = 3.75, clear of players!)
    [11.0, -1.0].forEach((pz) => {
      const px = -16.8, py = 3.68;
      env.foodCreamB.ellipsoid(px, py, pz, 0.62, 0.56, 0.74, 8, 6);
      env.foodGoldB.ellipsoid(px, py + 0.26, pz, 0.48, 0.28, 0.62, 7, 5);
      // Cute side fins, tail & spikes
      env.foodRedB.box(px - 0.66, py, pz, 0.28, 0.12, 0.32, 0, 0, 0.4);
      env.foodRedB.box(px + 0.66, py, pz, 0.28, 0.12, 0.32, 0, 0, -0.4);
      env.foodRedB.box(px, py + 0.05, pz - 0.84, 0.12, 0.42, 0.36);
      for (let sp = 0; sp < 6; sp++) {
        const ang = (sp / 6) * Math.PI * 2;
        env.foodGoldB.cyl(px + Math.cos(ang) * 0.64, py + Math.sin(ang) * 0.56, pz, 0.01, 0.09, 0.24, 5, 0, 0, ang - Math.PI / 2);
      }
      env.warmGlobes.push({ x: px, y: py - 0.12, z: pz, r: 0.36, col: 0xffe4a3 });
    });

    // 5 Dense Kushikatsu / Doteyaki / Udon / Sushi Counter Stalls on West Side (exact colliders preserved!)
    marketZs.forEach((mz, i) => {
      // Booth shell + recessed warm lit interior + wooden counter ledge at x = -20.3
      env.alleyWoodB.box(-22.6, 1.75, mz, 3.6, 3.5, 4.9);
      env.alleyWoodB.box(-20.42, 0.96, mz, 0.82, 0.14, 4.7);
      env.alleyWoodB.box(-20.68, 0.48, mz, 0.36, 0.92, 4.7);
      env.displayWindows.push({ x: -20.85, y: 1.92, z: mz, sx: 0.14, sy: 1.55, sz: 4.1, ry: 0, col: 0xffd89b });

      // Awning canopy instance
      awningSpecs.push({ x: -21.95, y: 3.55, z: mz, sx: 4.4, sy: 0.30, sz: 5.0, rz: -0.15, col: marketCols[i % marketCols.length] });

      // 3-panel cloth noren curtain at every stall entrance
      addNorenCurtain(env, -20.22, 2.75, mz, 2.35, 0.82, '+x', i);

      // Hand-written menu board & retro Showa signboard beside counter
      const mUv = (i % 2 === 0) ? sode.menuUv : sode.retroUv;
      env.sodeAtlasB.signQuad(-20.42, 1.85, mz + 1.82, 0.95, 1.25, '+x', mUv[0], mUv[1], mUv[2], mUv[3]);
      // Hanging fictional blade sign projecting into lane overhead
      const bUv = sode.bladeUvs[(i + 1) % sode.bladeUvs.length];
      env.sodeAtlasB.signQuad(-19.65, 3.15, mz - 1.95, 0.62, 1.35, '+z', bUv[0], bUv[1], bUv[2], bUv[3]);
      env.sodeAtlasB.signQuad(-19.65, 3.15, mz - 2.02, 0.62, 1.35, '-z', bUv[0], bUv[1], bUv[2], bUv[3]);

      // Stainless-style sauce pot + golden skewer display tray on counter top
      env.whiteSteelB.box(-20.32, 1.12, mz - 0.45, 0.34, 0.20, 0.48);
      env.darkMetalB.box(-20.32, 1.18, mz - 0.45, 0.28, 0.08, 0.42);
      env.foodGoldB.box(-20.30, 1.10, mz + 0.52, 0.32, 0.14, 0.64);
      env.alleyWoodB.cyl(-20.28, 1.28, mz + 0.42, 0.02, 0.02, 0.34, 5, 0.2, 0, 0.3);
      env.alleyWoodB.cyl(-20.28, 1.28, mz + 0.64, 0.02, 0.02, 0.34, 5, -0.2, 0, 0.3);

      // 4 Counter stools tucked tightly against the counter (x = -19.62 -> lane center -17.5 totally clear!)
      for (let s = 0; s < 4; s++) {
        env.stools.push({ x: -19.62, z: mz - 1.5 + s * 1.0, col: stoolCols[(i + s) % stoolCols.length] });
      }

      // Rising translucent steam puffs above each counter fryer/pot
      for (let sp = 0; sp < 4; sp++) {
        env.steams.push({
          x: -20.25 + (sp % 2) * 0.25,
          y: 1.55 + sp * 0.44,
          z: mz - 0.3 + sp * 0.22,
          r: 0.18 + sp * 0.055
        });
      }

      boxColliders.push({ minX: -25.0, maxX: -20.1, minZ: mz - 2.6, maxZ: mz + 2.6 });
    });

    // Dress opposite East side of Kushikatsu Alley (flush on backs of west arcade shops at x = -12.95, zero new colliders!)
    [16.5, 5.0, -7.0].forEach((ez, ei) => {
      env.alleyWoodB.box(-12.92, 1.85, ez, 0.18, 3.6, 6.2);
      addNorenCurtain(env, -13.12, 2.70, ez, 2.1, 0.78, '-x', ei + 2);
      const rUv = (ei % 2 === 0) ? sode.retroUv : sode.menuUv;
      env.sodeAtlasB.signQuad(-13.06, 1.95, ez + 2.1, 1.05, 1.35, '-x', rUv[0], rUv[1], rUv[2], rUv[3]);
      env.chochins.push({ x: -13.35, y: 2.95, z: ez - 1.9, s: 0.78, col: 0xff3b30 });
    });

    // Flush shop + alley awnings as 1 InstancedMesh
    const awningInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      awningSpecs.length
    );
    awningSpecs.forEach((aw, i) => {
      dummy.rotation.set(0, 0, aw.rz);
      dummy.scale.set(aw.sx, aw.sy, aw.sz);
      dummy.position.set(aw.x, aw.y, aw.z);
      dummy.updateMatrix();
      awningInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(aw.col);
      awningInst.setColorAt(i, colTmp);
    });
    awningInst.instanceMatrix.needsUpdate = true;
    if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;
    group.add(awningInst);

    // Bonus small wins tucked at arcade corners (zero walkway interference)
    addVendingMachine(env, 12.9, 22.8, '+z', 0x2563eb);
    addVendingMachine(env, -13.5, -12.6, '-z', 0xe11d48);
    addParkedBicycle(env, -13.2, -11.4, 1.45);
    addParkedBicycle(env, 13.0, -12.2, -1.35);
  }

  // Helper: Sweeping upturned-eave Japanese castle hip roof tier + triangular chidori-hafu gables
  function addCastleTierRoof(roofB, goldB, cx, cz, yBase, innerW, innerD, eaveW, eaveD, hRoof, cornerLift, addGables) {
    const sub = 3;
    const hw0 = eaveW * 0.5, hd0 = eaveD * 0.5;
    const hw1 = innerW * 0.5, hd1 = innerD * 0.5;
    // Helper for a subdivided slope edge with upturned corner lift (sori)
    const addSlope = (ax0, az0, ax1, az1, bx0, bz0, bx1, bz1) => {
      for (let i = 0; i < sub; i++) {
        const t0 = i / sub, t1 = (i + 1) / sub;
        const s0 = Math.abs(t0 * 2 - 1), s1 = Math.abs(t1 * 2 - 1);
        const ly0 = yBase + cornerLift * s0 * s0;
        const ly1 = yBase + cornerLift * s1 * s1;
        const p0 = [cx + ax0 + (ax1 - ax0) * t0, ly0, cz + az0 + (az1 - az0) * t0];
        const p1 = [cx + ax0 + (ax1 - ax0) * t1, ly1, cz + az0 + (az1 - az0) * t1];
        const q1 = [cx + bx0 + (bx1 - bx0) * t1, yBase + hRoof, cz + bz0 + (bz1 - bz0) * t1];
        const q0 = [cx + bx0 + (bx1 - bx0) * t0, yBase + hRoof, cz + bz0 + (bz1 - bz0) * t0];
        roofB.quad(p0, p1, q1, q0, 0, 0, 1, 1);
      }
    };
    // 4 sweeping hip slopes (front +Z, back -Z, right +X, left -X)
    addSlope(-hw0, hd0, hw0, hd0, -hw1, hd1, hw1, hd1);
    addSlope(hw0, -hd0, -hw0, -hd0, hw1, -hd1, -hw1, -hd1);
    addSlope(hw0, hd0, hw0, -hd0, hw1, hd1, hw1, -hd1);
    addSlope(-hw0, -hd0, -hw0, hd0, -hw1, -hd1, -hw1, hd1);
    // Flat cap under next tier
    roofB.quad(
      [cx - hw1, yBase + hRoof, cz + hd1], [cx + hw1, yBase + hRoof, cz + hd1],
      [cx + hw1, yBase + hRoof, cz - hd1], [cx - hw1, yBase + hRoof, cz - hd1], 0, 0, 1, 1
    );
    // Subtle gold ridge trim along eave corners
    if (goldB) {
      goldB.box(cx, yBase + hRoof + 0.08, cz + hd1, innerW + 0.12, 0.16, 0.18);
      goldB.box(cx, yBase + hRoof + 0.08, cz - hd1, innerW + 0.12, 0.16, 0.18);
      if (addGables) {
        // Iconic front chidori-hafu triangular gable + gold bargeboard ornament
        const gw = eaveW * 0.34, gh = hRoof * 1.15;
        const gz = cz + hd0 * 0.86;
        const apex = [cx, yBase + gh + 0.35, gz + 0.45];
        const gL = [cx - gw * 0.5, yBase + 0.15, gz + 0.25];
        const gR = [cx + gw * 0.5, yBase + 0.15, gz + 0.25];
        roofB.tri(gL[0], gL[1], gL[2], gR[0], gR[1], gR[2], apex[0], apex[1], apex[2], 0, 0, 1, 0, 0.5, 1);
        goldB.strut(gL, apex, 0.22);
        goldB.strut(gR, apex, 0.22);
        goldB.box(cx, apex[1] + 0.16, apex[2], 0.38, 0.38, 0.24);
      }
    }
  }

  // 3. Dotonbori Canal, Ebisubashi Bridge, Dense Layered Neon Wall + 3D Food Sculptures, Boat & 5-Tier Osaka Castle
  function buildCanalNeonAndCastle(group, grad, env) {
    const sode = env.sodeAtlas;

    // --- (a) Dark Reflective Canal Water + Castle Moat Water (1 merged dark reflective water mesh!) ---
    const waterB = createGeoBuilder();
    waterB.quad([-54, 0.035, -21.0], [54, 0.035, -21.0], [54, 0.035, -31.0], [-54, 0.035, -31.0], 0, 0, 1, 1);
    // Osaka Castle reflective moat strip in front of castle keep (z = -54..-50.2)
    waterB.quad([-28, 0.04, -50.2], [28, 0.04, -50.2], [28, 0.04, -54.0], [-28, 0.04, -54.0], 0, 0, 1, 1);
    addBuiltMesh(group, waterB, new THREE.MeshBasicMaterial({ color: 0x071a26 }));

    // --- Concrete Canal Embankments + Stone Coping + Tombori River Walk Boardwalk + Stair Hints ---
    // North & south embankment walls flanking Ebisubashi bridge (x = -54..-5.4 and 5.4..54)
    [[-29.7, 48.6], [29.7, 48.6]].forEach(([sx, sw]) => {
      // North bank wall + stepped stone coping + lower Tombori riverside boardwalk
      env.canalStoneB.box(sx, 0.26, -31.25, sw, 0.56, 0.72);
      env.canalStoneB.box(sx, 0.56, -31.25, sw, 0.14, 0.92);
      env.canalStoneB.box(sx, 0.15, -30.35, sw, 0.24, 1.15);
      // South bank wall + stepped stone coping + lower Tombori riverside boardwalk
      env.canalStoneB.box(sx, 0.26, -20.75, sw, 0.56, 0.72);
      env.canalStoneB.box(sx, 0.56, -20.75, sw, 0.14, 0.92);
      env.canalStoneB.box(sx, 0.15, -21.65, sw, 0.24, 1.15);
      // Continuous canal-edge metal top handrails along both banks
      env.darkMetalB.box(sx, 1.24, -31.05, sw, 0.09, 0.10);
      env.darkMetalB.box(sx, 1.24, -20.95, sw, 0.09, 0.10);
    });
    // Canal bank vertical railing posts + warm boardwalk lamp globes (instanced!)
    for (let cx = -26; cx <= 26; cx += 2.6) {
      if (Math.abs(cx) < 5.6) continue;
      env.balusters.push({ x: cx, y: 0.90, z: -31.05, h: 0.72 });
      env.balusters.push({ x: cx, y: 0.90, z: -20.95, h: 0.72 });
      if (Math.round(Math.abs(cx) / 2.6) % 2 === 0) {
        env.darkMetalB.cyl(cx, 1.05, -30.1, 0.05, 0.06, 1.6, 6);
        env.warmGlobes.push({ x: cx, y: 1.92, z: -30.1, r: 0.14, col: 0xffe4a3 });
        env.darkMetalB.cyl(cx, 1.05, -21.9, 0.05, 0.06, 1.6, 6);
        env.warmGlobes.push({ x: cx, y: 1.92, z: -21.9, r: 0.14, col: 0xffe4a3 });
      }
    }
    // Visual stair hints descending from bridge corners down to Tombori river walk (inside canal edge, zero collider impact!)
    [-1, 1].forEach((side) => {
      for (let st = 0; st < 4; st++) {
        const sx = side * (5.85 + st * 0.36);
        const sh = 0.44 - st * 0.07;
        env.canalStoneB.box(sx, sh * 0.5, -21.55, 0.34, sh, 0.92);
        env.canalStoneB.box(sx, sh * 0.5, -30.45, 0.34, sh, 0.92);
      }
    });

    // Canal bank colliders keep player out of canal water except across Ebisubashi bridge! (UNCHANGED)
    boxColliders.push({ minX: -70, maxX: -46.0, minZ: -31.2, maxZ: -20.8 }); // cycle 458 west bridge gap
    boxColliders.push({ minX: -36.0, maxX: -5.3, minZ: -31.2, maxZ: -20.8 });
    // Cycle 373: east canal collider split at the Shinsekai bridge (x 36..46)
    boxColliders.push({ minX: 5.3, maxX: 36.0, minZ: -31.2, maxZ: -20.8 });
    boxColliders.push({ minX: 46.0, maxX: 70, minZ: -31.2, maxZ: -20.8 });

    // --- (b) Ebisubashi Bridge (cambered paved deck, balusters, lamp globes, pylons, bridge plaque) ---
    const bzCenter = EBISUBASHI_POS.z;
    const deckB = createGeoBuilder();
    const deckSegs = 6;
    const archY = (t) => 0.08 + Math.sin(t * Math.PI) * 0.16; // gentle camber 0.08 -> 0.24 -> 0.08
    for (let i = 0; i < deckSegs; i++) {
      const t0 = i / deckSegs, t1 = (i + 1) / deckSegs;
      const z0 = bzCenter - 5.6 + t0 * 11.2;
      const z1 = bzCenter - 5.6 + t1 * 11.2;
      const y0 = archY(t0), y1 = archY(t1);
      // Top paved deck surface (CCW upward normal +Y, z1 > z0)
      deckB.quad([-5.35, y1, z1], [5.35, y1, z1], [5.35, y0, z0], [-5.35, y0, z0], 0, t1 * 2.5, 2.2, t0 * 2.5);
      // Side steel arch fascia girders (cambered, outward-facing -X west and +X east)
      env.whiteSteelB.quad([-5.42, y0 - 0.26, z0], [-5.42, y1 - 0.26, z1], [-5.42, y1 + 0.04, z1], [-5.42, y0 + 0.04, z0], 0, 0, 1, 1);
      env.whiteSteelB.quad([5.42, y1 - 0.26, z1], [5.42, y0 - 0.26, z0], [5.42, y0 + 0.04, z0], [5.42, y1 + 0.04, z1], 0, 0, 1, 1);
      // Curved top & mid bridge handrails following deck camber
      [-5.28, 5.28].forEach((rx) => {
        env.darkMetalB.strut([rx, y0 + 1.02, z0], [rx, y1 + 1.02, z1], 0.11);
        env.darkMetalB.strut([rx, y0 + 0.54, z0], [rx, y1 + 0.54, z1], 0.06);
        env.whiteSteelB.strut([rx, y0 + 0.10, z0], [rx, y1 + 0.10, z1], 0.14);
      });
    }
    addBuiltMesh(group, deckB, new THREE.MeshToonMaterial({ map: makeBridgeDeckTexture(), gradientMap: grad }));

    // 44 Vertical Balusters along both sides of Ebisubashi bridge (instanced!)
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const rz = bzCenter - 5.2 + t * 10.4;
      const by = archY(t);
      env.balusters.push({ x: -5.28, y: by + 0.54, z: rz, h: 0.94 });
      env.balusters.push({ x: 5.28, y: by + 0.54, z: rz, h: 0.94 });
    }
    // Bridge accent neon strips along exterior fascia + 4 Corner Pylons with Lamp Globes
    env.neonRects.push({ x: -5.45, y: 0.18, z: bzCenter, sx: 0.10, sy: 0.14, sz: 10.4, ry: 0, col: 0xff4d8d });
    env.neonRects.push({ x: 5.45, y: 0.18, z: bzCenter, sx: 0.10, sy: 0.14, sz: 10.4, ry: 0, col: 0x00d2c8 });
    [-5.36, 5.36].forEach((px) => {
      // Mid-bridge classic ornamental lamp posts
      env.darkMetalB.cyl(px, 1.55, bzCenter, 0.08, 0.11, 2.5, 7);
      env.warmGlobes.push({ x: px, y: 2.92, z: bzCenter, r: 0.24, col: 0xfff3d1 });
      // 4 Stone/steel bridge end pylons with glowing globes
      [bzCenter - 5.5, bzCenter + 5.5].forEach((pz) => {
        env.canalStoneB.box(px, 0.78, pz, 0.58, 1.56, 0.58);
        env.darkMetalB.cyl(px, 2.02, pz, 0.07, 0.10, 0.95, 7);
        env.warmGlobes.push({ x: px, y: 2.62, z: pz, r: 0.22, col: 0xffe8b6 });
      });
    });
    // Generic Bridge Name Plaque ("ことば橋") on south-west & south-east bridge pylons
    env.sodeAtlasB.signQuad(-5.36, 1.05, bzCenter + 5.82, 0.68, 0.52, '+z', sode.bridgePlaqueUv[0], sode.bridgePlaqueUv[1], sode.bridgePlaqueUv[2], sode.bridgePlaqueUv[3]);
    env.sodeAtlasB.signQuad(5.36, 1.05, bzCenter + 5.82, 0.68, 0.52, '+z', sode.bridgePlaqueUv[0], sode.bridgePlaqueUv[1], sode.bridgePlaqueUv[2], sode.bridgePlaqueUv[3]);

    // --- Elongated Vertical Neon Reflection Streaks & Water Ripples on Dotonbori Canal ---
    const refPalette = [0xff4d8d, 0xff7a2f, 0x00e5da, 0xfde047, 0x38bdf8, 0xf472b6];
    // Dense vertical streaks right under the neon wall & flanking signs
    for (let i = 0; i < 76; i++) {
      const rx = -25.5 + (i / 75) * 51.0 + Math.sin(i * 2.7) * 0.4;
      if (Math.abs(rx) < 5.3) continue; // under bridge deck shadow
      const isLong = i % 3 !== 0;
      const rz = isLong ? (-27.8 + Math.sin(i * 1.9) * 1.6) : (-23.6 + Math.cos(i * 2.3) * 1.4);
      const sx = isLong ? (0.38 + (i % 4) * 0.24) : (1.1 + (i % 3) * 0.55);
      const sz = isLong ? (2.4 + (i % 5) * 0.85) : 0.24;
      env.reflections.push({ x: rx, y: 0.055, z: rz, sx, sz, col: refPalette[i % refPalette.length] });
    }
    // Subtle castle & gold reflections on Osaka Castle moat (z = -52.1)
    for (let m = -6; m <= 6; m++) {
      env.reflections.push({
        x: m * 1.75, y: 0.06, z: -52.1 + (m % 2) * 0.4,
        sx: 0.85, sz: 2.2, col: (m % 3 === 0) ? 0xfde047 : ((m % 2 === 0) ? 0x5eead4 : 0xe2e8f0)
      });
    }

    // --- (d) Improved Dotonbori Canal Sightseeing Boat (tapered bow, benches, canopy posts, lanterns, wake) ---
    canalBoat = new THREE.Group();
    canalBoat.position.set(CANAL_BOAT_POS.x, 0.22, CANAL_BOAT_POS.z);
    const boatHullB = createGeoBuilder();
    const boatTrimB = createGeoBuilder();
    const boatGlowB = createGeoBuilder();
    // Main mid-hull + tapered bow (+X) & stern (-X) + wooden deck floor
    boatHullB.box(0, 0.26, 0, 4.4, 0.62, 2.1);
    boatHullB.slopedBox(2.75, -0.04, 0.64, 0, 1.35, 1.85, 0.45, 0.65);
    boatHullB.slopedBox(-2.65, -0.04, 0.58, 0, 1.15, 1.85, 0.55, 1.15);
    // Gunwale rails
    boatHullB.box(0, 0.64, 1.02, 4.6, 0.14, 0.14);
    boatHullB.box(0, 0.64, -1.02, 4.6, 0.14, 0.14);
    // Vibrant orange waterline stripe + 5 passenger bench rows + helm console + teal canopy & 6 posts
    boatTrimB.box(0, 0.42, 0, 4.65, 0.18, 2.22);
    for (let br = -1.6; br <= 1.2; br += 0.7) {
      boatTrimB.box(br, 0.56, 0, 0.34, 0.22, 1.65);
    }
    boatTrimB.box(1.95, 0.82, 0, 0.46, 0.65, 0.72); // helm console
    boatTrimB.box(-0.2, 1.78, 0, 4.1, 0.16, 2.15); // canopy roof
    [-1.95, -0.2, 1.55].forEach((cx) => {
      boatTrimB.cyl(cx, 1.18, 0.96, 0.045, 0.045, 1.18, 6);
      boatTrimB.cyl(cx, 1.18, -0.96, 0.045, 0.045, 1.18, 6);
    });
    // Hanging lantern string under canopy eaves + V-shaped wake streaks on water
    for (let lx = -1.65; lx <= 1.25; lx += 0.72) {
      boatGlowB.ellipsoid(lx, 1.58, 1.04, 0.10, 0.13, 0.10, 6, 5);
      boatGlowB.ellipsoid(lx, 1.58, -1.04, 0.10, 0.13, 0.10, 6, 5);
    }
    boatGlowB.quad([-3.2, -0.14, 0.65], [-5.2, -0.14, 1.45], [-5.0, -0.14, 1.15], [-3.1, -0.14, 0.42], 0, 0, 1, 1);
    boatGlowB.quad([-3.2, -0.14, -0.42], [-5.0, -0.14, -1.15], [-5.2, -0.14, -1.45], [-3.1, -0.14, -0.65], 0, 0, 1, 1);
    addBuiltMesh(canalBoat, boatHullB, new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad }));
    addBuiltMesh(canalBoat, boatTrimB, new THREE.MeshToonMaterial({ color: 0x00a8a0, gradientMap: grad }));
    addBuiltMesh(canalBoat, boatGlowB, new THREE.MeshBasicMaterial({ color: 0xffe4b5, transparent: true, opacity: 0.82, side: THREE.DoubleSide }));
    group.add(canalBoat);

    // --- (c) Dense Layered Dotonbori Neon Wall: Concrete Towers + Billboards + Sode-Kanban + 3D Food Sculptures ---
    // Varied dark concrete building towers with lit window grids (north bank behind promenade + skyline horizon!)
    const towerB = createGeoBuilder();
    const towerSpecs = [
      // North-bank backdrop towers behind z = -45.5 (promenade z = -32..-44 stays wide open!)
      [-18.5, -48.2, 8.2, 16.5, 5.2], [-10.0, -48.6, 7.6, 14.5, 5.0],
      [0.0, -48.8, 9.8, 13.0, 5.0], [10.0, -48.6, 7.6, 15.2, 5.0], [18.5, -48.2, 8.2, 17.5, 5.2],
      // Outer north-canal-bank flanking towers framing Ebisubashi bridge amphitheater (x <= -21, x >= 21)
      [-23.5, -37.2, 6.2, 13.5, 6.6], [-24.5, -43.5, 6.8, 16.0, 6.2],
      [23.5, -37.2, 6.2, 14.0, 6.6], [24.5, -43.5, 6.8, 15.5, 6.2],
      // Horizon skyline towers flanking Osaka Castle & outer avenues
      [-33.0, -48.0, 8.5, 19.0, 8.0], [-23.0, -56.0, 8.5, 22.0, 7.5],
      [23.0, -56.0, 8.5, 21.0, 7.5], [33.0, -48.0, 8.5, 18.0, 8.0],
      [-34.0, 8.0, 8.0, 15.5, 12.0], [34.0, 8.0, 8.0, 16.0, 12.0],
      [-34.0, -14.0, 8.0, 17.0, 10.0], [34.0, -14.0, 8.0, 15.0, 10.0]
    ];
    towerSpecs.forEach(([tx, tz, tw, th, td]) => {
      towerB.box(tx, th * 0.5, tz, tw, th, td, 0, 0, 0, 0.16);
      // Rooftop parapet & scaffolding frame on north-bank towers
      if (tz < -32 && Math.abs(tx) < 28) {
        env.darkMetalB.box(tx, th + 0.35, tz, tw + 0.3, 0.55, td + 0.3);
      }
    });
    const towerTex = makeTowerWindowTexture();
    addBuiltMesh(group, towerB, new THREE.MeshToonMaterial({ map: towerTex, gradientMap: grad }));

    // Centerpiece: Original Kotoba Dash Runner Billboard (facing south toward Ebisubashi bridge)
    const cZ = NEON_WALL_POS.z - 12.5;
    env.darkMetalB.box(0, 6.3, cZ, 8.6, 8.9, 0.9);
    // Steel truss support legs down to ground behind billboard
    env.darkMetalB.box(-3.6, 2.0, cZ - 0.2, 0.45, 4.0, 0.45);
    env.darkMetalB.box(3.6, 2.0, cZ - 0.2, 0.45, 4.0, 0.45);
    const cFace = new THREE.Mesh(
      new THREE.PlaneGeometry(7.8, 7.8),
      new THREE.MeshBasicMaterial({ map: makeKotobaRunnerBillboardTexture() })
    );
    cFace.position.set(0, 6.3, cZ + 0.52);
    group.add(cFace);
    // Glowing neon tube border framing center Kotoba billboard
    env.neonRects.push({ x: 0, y: 10.72, z: cZ + 0.52, sx: 8.6, sy: 0.24, sz: 0.16, ry: 0, col: 0x00d2c8 });
    env.neonRects.push({ x: 0, y: 1.92, z: cZ + 0.52, sx: 8.6, sy: 0.24, sz: 0.16, ry: 0, col: 0xff4d8d });
    env.neonRects.push({ x: -4.25, y: 6.3, z: cZ + 0.52, sx: 0.22, sy: 8.8, sz: 0.16, ry: 0, col: 0xff7a2f });
    env.neonRects.push({ x: 4.25, y: 6.3, z: cZ + 0.52, sx: 0.22, sy: 8.8, sz: 0.16, ry: 0, col: 0xff7a2f });

    // 4 Flanking Fictional Neon Signs on North Bank (packed into 1 crisp 512x512 atlas!)
    const flankSpecs = [
      { x: -12.6, z: -45.6, y: 5.8, w: 7.4, h: 4.3, main: 'まんぷくタコ堂', sub: 'ほな食べよ · たこ焼き', bg: '#2b0d1f', fg: '#ff7a2f', b: '#ff4d8d' },
      { x: 12.6, z: -45.6, y: 5.8, w: 7.4, h: 4.3, main: '笑福お好み鉄板', sub: 'めっちゃ旨いやん！', bg: '#0c2329', fg: '#fde047', b: '#00d2c8' },
      { x: -20.8, z: -34.6, y: 5.2, w: 6.4, h: 3.7, main: 'おおきに市場', sub: 'まけてや！名物横丁', bg: '#26140c', fg: '#5eead4', b: '#ff7a2f' },
      { x: 20.8, z: -34.6, y: 5.2, w: 6.4, h: 3.7, main: '道頓堀ネオン座', sub: 'なんでやねん！漫才', bg: '#260b24', fg: '#f472b6', b: '#00d2c8' }
    ];
    const flankAtlas = makeFlankSignsAtlas(flankSpecs);
    const flankB = createGeoBuilder();
    flankSpecs.forEach((fs, i) => {
      env.darkMetalB.box(fs.x, fs.y, fs.z, fs.w + 0.45, fs.h + 0.45, 0.85);
      const uv = flankAtlas.uvs[i];
      flankB.signQuad(fs.x, fs.y, fs.z + 0.46, fs.w, fs.h, '+z', uv[0], uv[1], uv[2], uv[3]);
      // Neon top & bottom glow bars on each flanking billboard
      env.neonRects.push({ x: fs.x, y: fs.y + fs.h * 0.5 + 0.24, z: fs.z + 0.44, sx: fs.w + 0.4, sy: 0.16, sz: 0.14, ry: 0, col: i % 2 === 0 ? 0xff4d8d : 0x00d2c8 });
      env.neonRects.push({ x: fs.x, y: fs.y - fs.h * 0.5 - 0.24, z: fs.z + 0.44, sx: fs.w + 0.4, sy: 0.16, sz: 0.14, ry: 0, col: 0xfde047 });
    });
    addBuiltMesh(group, flankB, new THREE.MeshBasicMaterial({ map: flankAtlas.tex }));

    // Layered Secondary Vertical Sode-Kanban Blade Signs & Horizontal Neon Signs Protruding Toward Canal
    const wallBlades = [
      [-17.2, 9.6, -45.2, 1.5, 5.0, 0], [-7.2, 8.8, -45.4, 1.4, 4.6, 1],
      [7.2, 8.8, -45.4, 1.4, 4.6, 2], [17.2, 9.6, -45.2, 1.5, 5.0, 3],
      [-20.2, 10.6, -40.2, 1.5, 5.2, 4], [-20.0, 9.8, -36.8, 1.4, 4.4, 5],
      [20.2, 10.6, -40.2, 1.5, 5.2, 6], [20.0, 9.8, -36.8, 1.4, 4.4, 7],
      [-15.2, 12.6, -45.8, 1.4, 4.2, 2], [15.2, 12.6, -45.8, 1.4, 4.2, 5],
      [-19.2, 4.8, -41.5, 1.25, 3.8, 0], [19.2, 4.8, -41.5, 1.25, 3.8, 1]
    ];
    wallBlades.forEach(([bx, by, bz, bw, bh, bi]) => {
      const uv = sode.bladeUvs[bi % sode.bladeUvs.length];
      env.darkMetalB.box(bx, by, bz - 0.12, bw + 0.18, bh + 0.18, 0.24);
      env.sodeAtlasB.signQuad(bx, by, bz + 0.04, bw, bh, '+z', uv[0], uv[1], uv[2], uv[3]);
    });
    // Horizontal layered secondary banners across upper neon wall
    [
      [-12.6, 11.8, -45.4, 5.6, 2.2, 0], [12.6, 11.8, -45.4, 5.6, 2.2, 1],
      [-18.8, 13.8, -45.8, 4.8, 2.0, 2], [18.8, 13.8, -45.8, 4.8, 2.0, 3]
    ].forEach(([hx, hy, hz, hw, hh, hi]) => {
      const uv = sode.bannerUvs[hi % sode.bannerUvs.length];
      env.darkMetalB.box(hx, hy, hz - 0.16, hw + 0.24, hh + 0.24, 0.30);
      env.sodeAtlasB.signQuad(hx, hy, hz + 0.04, hw, hh, '+z', uv[0], uv[1], uv[2], uv[3]);
    });

    // Rows of Small Neon Rectangles, Chasing LED Dots & Warm Glow Strips across the Neon Wall
    const ledPalette = [0xff4d8d, 0xff7a2f, 0x00e5da, 0xfde047, 0xf472b6, 0x38bdf8, 0xffffff];
    for (let i = 0; i < 42; i++) {
      const lx = -22.5 + i * 1.1;
      const ly = (i % 2 === 0) ? 14.4 : 2.3;
      const lz = (Math.abs(lx) > 18.5) ? -34.2 : -45.1;
      env.neonRects.push({ x: lx, y: ly, z: lz, sx: 0.42, sy: 0.36, sz: 0.18, ry: 0, col: ledPalette[i % ledPalette.length] });
    }
    // Vertical neon chasing columns framing the concrete towers
    [-19.6, -16.0, -8.5, 8.5, 16.0, 19.6].forEach((vx, vi) => {
      for (let vy = 3.2; vy <= 13.6; vy += 1.3) {
        env.neonRects.push({ x: vx, y: vy, z: -45.1, sx: 0.22, sy: 0.72, sz: 0.16, ry: 0, col: ledPalette[(vi + Math.round(vy)) % ledPalette.length] });
      }
    });

    // --- 6 Giant Protruding 3D Fictional Food-Figure Signs (strictly original motifs, built from primitives!) ---
    // 1) Giant Takoyaki Ball with Sauce Cap, Mayo Drizzle, Aonori & Diagonal Wooden Toothpick (-12.4, 9.2, -44.2)
    {
      const tx = -12.4, ty = 9.2, tz = -44.2;
      env.foodGoldB.ellipsoid(tx, ty, tz, 1.75, 1.65, 1.65, 10, 7);
      env.alleyWoodB.ellipsoid(tx, ty + 0.58, tz + 0.08, 1.56, 1.18, 1.48, 9, 6); // rich dark sauce cap
      for (let m = -2; m <= 2; m++) {
        env.foodCreamB.box(tx + m * 0.48, ty + 1.05, tz + 1.25 - Math.abs(m) * 0.18, 0.18, 0.95, 0.22, 0.25, 0, 0.32);
      }
      env.foodGreenB.box(tx - 0.5, ty + 1.45, tz + 0.85, 0.34, 0.18, 0.34);
      env.foodGreenB.box(tx + 0.6, ty + 1.38, tz + 0.95, 0.28, 0.18, 0.28);
      env.foodCreamB.cyl(tx + 1.35, ty + 1.95, tz + 0.25, 0.06, 0.12, 3.8, 6, 0.12, 0, -0.58); // giant toothpick
    }
    // 2) Giant Stylized Fictional Octopus Silhouette with Headband & 6 Curling Tentacles (-20.8, 8.6, -33.4)
    {
      const ox = -20.8, oy = 8.6, oz = -33.4;
      env.foodRedB.ellipsoid(ox, oy + 0.75, oz, 1.55, 1.65, 1.35, 10, 7); // plump head
      env.foodCreamB.cyl(ox, oy + 1.48, oz, 1.48, 1.56, 0.36, 10); // festive hachimaki headband
      env.foodCreamB.ellipsoid(ox - 0.52, oy + 0.65, oz + 1.22, 0.34, 0.38, 0.20, 7, 5); // left eye
      env.foodCreamB.ellipsoid(ox + 0.52, oy + 0.65, oz + 1.22, 0.34, 0.38, 0.20, 7, 5); // right eye
      env.darkMetalB.ellipsoid(ox - 0.52, oy + 0.62, oz + 1.38, 0.16, 0.18, 0.12, 6, 5);
      env.darkMetalB.ellipsoid(ox + 0.52, oy + 0.62, oz + 1.38, 0.16, 0.18, 0.12, 6, 5);
      // 6 curling segmented tentacles sweeping outward
      [-2.1, -1.25, -0.42, 0.42, 1.25, 2.1].forEach((txOff, ti) => {
        const sgn = txOff < 0 ? -1 : 1;
        env.foodRedB.cyl(ox + txOff * 0.55, oy - 0.65, oz + 0.25, 0.30, 0.22, 1.45, 7, 0.22, 0, -txOff * 0.28);
        env.foodRedB.ellipsoid(ox + txOff * 0.92 + sgn * 0.2, oy - 1.32 + (ti % 2) * 0.22, oz + 0.65, 0.34, 0.24, 0.34, 6, 5);
      });
    }
    // 3) Giant Gyoza Crescent with Pleated Ridge Crest & Sear Stripe (12.4, 9.0, -44.2)
    {
      const gx = 12.4, gy = 9.0, gz = -44.2;
      for (let k = -3; k <= 3; k++) {
        const t = k / 3;
        const px = gx + t * 2.15;
        const py = gy - t * t * 0.65;
        const r = 1.05 - Math.abs(t) * 0.42;
        env.foodGoldB.ellipsoid(px, py, gz, r * 0.85, r * 0.95, 0.82, 8, 6);
        env.foodCreamB.ellipsoid(px, py + r * 0.82, gz + 0.08, 0.34, 0.38, 0.24, 6, 5); // pleated top edge
      }
      env.alleyWoodB.box(gx, gy - 0.45, gz + 0.72, 3.2, 0.42, 0.24); // crispy golden-brown sear band
    }
    // 4) Giant Spiked Pufferfish Lantern Sphere (20.8, 8.6, -33.4)
    {
      const fx = 20.8, fy = 8.6, fz = -33.4;
      env.foodCreamB.ellipsoid(fx, fy, fz, 1.75, 1.60, 1.65, 10, 7);
      env.foodGoldB.ellipsoid(fx, fy + 0.68, fz, 1.45, 0.85, 1.42, 9, 5);
      env.foodRedB.box(fx - 1.95, fy, fz, 0.72, 0.24, 0.68, 0, 0, 0.35);
      env.foodRedB.box(fx + 1.95, fy, fz, 0.72, 0.24, 0.68, 0, 0, -0.35);
      env.darkMetalB.ellipsoid(fx - 0.68, fy + 0.22, fz + 1.48, 0.26, 0.28, 0.16, 6, 5);
      env.darkMetalB.ellipsoid(fx + 0.68, fy + 0.22, fz + 1.48, 0.26, 0.28, 0.16, 6, 5);
      for (let sp = 0; sp < 10; sp++) {
        const ang = (sp / 10) * Math.PI * 2;
        env.foodGoldB.cyl(fx + Math.cos(ang) * 1.85, fy + Math.sin(ang) * 1.65, fz + 0.2, 0.02, 0.22, 0.56, 5, 0, 0, ang - Math.PI / 2);
      }
      env.warmGlobes.push({ x: fx, y: fy - 0.2, z: fz + 1.15, r: 0.45, col: 0xffe8a3 });
    }
    // 5) Giant Ramen Bowl with Lifting Chopsticks & Steam Swirls (-5.8, 12.1, -44.6)
    {
      const rx = -5.8, ry = 12.1, rz = -44.6;
      env.foodRedB.cyl(rx, ry - 0.35, rz, 1.85, 0.95, 1.35, 10);
      env.foodGoldB.cyl(rx, ry + 0.34, rz, 1.92, 1.88, 0.18, 10); // gold bowl rim
      env.foodGoldB.ellipsoid(rx, ry + 0.48, rz, 1.45, 0.42, 1.32, 8, 5); // noodles
      env.foodCreamB.cyl(rx + 0.55, ry + 0.72, rz + 0.42, 0.44, 0.44, 0.16, 8, 0.35, 0, 0); // naruto swirl
      env.foodGreenB.box(rx - 0.55, ry + 0.72, rz + 0.42, 0.65, 0.22, 0.52); // negi garnish
      env.alleyWoodB.cyl(rx - 0.15, ry + 1.95, rz + 0.2, 0.06, 0.09, 2.8, 6, 0.12, 0, 1.32); // chopstick 1
      env.alleyWoodB.cyl(rx + 0.05, ry + 2.28, rz + 0.2, 0.06, 0.09, 2.8, 6, 0.12, 0, 1.18); // chopstick 2
      env.steams.push({ x: rx - 0.4, y: ry + 1.55, z: rz + 0.4, r: 0.46 });
      env.steams.push({ x: rx + 0.3, y: ry + 2.35, z: rz + 0.4, r: 0.54 });
    }
    // 6) Giant Kushikatsu Skewer Bundle (5.8, 12.1, -44.6)
    {
      const kx = 5.8, ky = 12.1, kz = -44.6;
      env.darkMetalB.box(kx, ky - 0.65, kz, 2.2, 0.92, 1.15); // sauce vat base
      env.whiteSteelB.box(kx, ky - 0.18, kz, 2.32, 0.14, 1.24);
      [-0.45, 0, 0.45].forEach((ang, si) => {
        const sx = kx + ang * 1.45;
        env.foodCreamB.cyl(sx, ky + 1.15, kz + 0.18, 0.07, 0.07, 3.2, 6, 0, 0, -ang * 0.55);
        env.foodGoldB.ellipsoid(sx + ang * 0.45, ky + 1.55 + (si === 1 ? 0.35 : 0), kz + 0.24, 0.48, 0.92, 0.44, 7, 5);
      });
    }

    // Bonus Small Win: Canal Street Utility Poles with Crossarms & Overhead Wires (outer flanks, zero walkway impact!)
    const poleCoords = [
      [-23.5, -19.8], [-15.8, -19.8], [15.8, -19.8], [23.5, -19.8],
      [-23.5, -32.2], [-15.8, -32.2], [15.8, -32.2], [23.5, -32.2]
    ];
    poleCoords.forEach(([px, pz]) => {
      env.darkMetalB.cyl(px, 3.8, pz, 0.11, 0.16, 7.6, 7);
      env.darkMetalB.box(px, 6.8, pz, 1.45, 0.12, 0.12);
      env.darkMetalB.box(px, 6.1, pz, 1.15, 0.10, 0.10);
      env.warmGlobes.push({ x: px, y: 5.55, z: pz + (pz > -25 ? -0.45 : 0.45), r: 0.16, col: 0xffe8b6 });
    });
    // Overhead utility wires spanning west & east outer canal pairs
    [[-23.5, -15.8, -19.8], [15.8, 23.5, -19.8], [-23.5, -15.8, -32.2], [15.8, 23.5, -32.2]].forEach(([x0, x1, wz]) => {
      const xm = (x0 + x1) * 0.5;
      env.darkMetalB.strut([x0, 6.8, wz], [xm, 6.42, wz], 0.035);
      env.darkMetalB.strut([xm, 6.42, wz], [x1, 6.8, wz], 0.035);
      env.darkMetalB.strut([x0, 6.1, wz], [xm, 5.76, wz], 0.03);
      env.darkMetalB.strut([xm, 5.76, wz], [x1, 6.1, wz], 0.03);
    });

    // --- 3. PHOTO-ACCURATE 5-TIER OSAKA CASTLE DISTANT SILHOUETTE (z = -61, backdrop landmark) ---
    const cx = OSAKA_CASTLE_POS.x, cz = OSAKA_CASTLE_POS.z;
    const castleStoneB = createGeoBuilder();
    const castleWallB = createGeoBuilder();
    const castleBlackB = createGeoBuilder();
    const castleRoofB = createGeoBuilder();
    const castleGoldB = createGeoBuilder();

    // Massive steep battered fitted-granite stone walls (3 stacked concave-curve frustum stages: y = 0..7.4)
    castleStoneB.slopedBox(cx, 0.0, 2.5, cz, 24.5, 18.0, 21.6, 15.8, 0.14);
    castleStoneB.slopedBox(cx, 2.5, 5.0, cz, 21.6, 15.8, 19.4, 14.2, 0.14);
    castleStoneB.slopedBox(cx, 5.0, 7.4, cz, 19.4, 14.2, 18.0, 13.2, 0.14);
    // Flanking stone moat parapet walls + 2 Corner Turret (Yagura) stone bastions at x = +-15.2
    castleStoneB.slopedBox(cx - 15.2, 0.0, 4.6, cz + 2.4, 7.2, 6.6, 5.8, 5.2, 0.16);
    castleStoneB.slopedBox(cx + 15.2, 0.0, 4.6, cz + 2.4, 7.2, 6.6, 5.8, 5.2, 0.16);
    castleStoneB.slopedBox(cx - 10.2, 0.0, 3.8, cz + 3.6, 6.2, 3.0, 5.4, 2.4, 0.16);
    castleStoneB.slopedBox(cx + 10.2, 0.0, 3.8, cz + 3.6, 6.2, 3.0, 5.4, 2.4, 0.16);

    // 5 Stacked Exterior Tiers decreasing in size (Tiers 1-4 white plaster + windows; Tier 5 black-and-gold!)
    const tiers = [
      { w: 15.6, d: 11.8, y0: 7.4, h: 3.1, ew: 18.8, ed: 14.6, rh: 1.35, lift: 0.55, gable: false },
      { w: 13.2, d: 10.0, y0: 11.1, h: 2.9, ew: 16.2, ed: 12.6, rh: 1.25, lift: 0.52, gable: true },
      { w: 10.8, d: 8.2,  y0: 14.6, h: 2.7, ew: 13.6, ed: 10.6, rh: 1.18, lift: 0.48, gable: true },
      { w: 8.6,  d: 6.6,  y0: 17.9, h: 2.5, ew: 11.2, ed: 8.8,  rh: 1.12, lift: 0.44, gable: true }
    ];
    tiers.forEach((tr) => {
      castleWallB.box(cx, tr.y0 + tr.h * 0.5, cz, tr.w, tr.h, tr.d, 0, 0, 0, 0.18);
      addCastleTierRoof(castleRoofB, castleGoldB, cx, cz, tr.y0 + tr.h - 0.15, tr.w * 0.84, tr.d * 0.84, tr.ew, tr.ed, tr.rh, tr.lift, tr.gable);
    });

    // Tier 5 Top Floor: Iconic Black Lacquer with Gold Tiger/Heron Relief Bands & Viewing Balustrade (y = 21.0..24.2)
    castleBlackB.box(cx, 22.6, cz, 6.8, 3.1, 5.2);
    // Viewing balcony balustrade wrapping around 5th floor
    castleBlackB.box(cx, 21.55, cz + 2.95, 7.6, 0.65, 0.22);
    castleBlackB.box(cx, 21.55, cz - 2.95, 7.6, 0.65, 0.22);
    castleBlackB.box(cx - 3.7, 21.55, cz, 0.22, 0.65, 6.0);
    castleBlackB.box(cx + 3.7, 21.55, cz, 0.22, 0.65, 6.0);
    // Gold tiger/heron relief frieze bands on black top floor
    castleGoldB.box(cx, 23.35, cz, 7.05, 0.48, 5.45);
    castleGoldB.box(cx, 22.15, cz, 7.02, 0.34, 5.42);
    // Ornate gold relief emblems on front face of 5th floor
    [-2.0, 0, 2.0].forEach((gx) => {
      castleGoldB.box(cx + gx, 22.75, cz + 2.66, 0.92, 0.68, 0.16);
    });

    // Top Irimoya Hip-and-Gable Verdigris Copper Roof (y = 24.0..27.3)
    addCastleTierRoof(castleRoofB, castleGoldB, cx, cz, 24.0, 5.2, 2.2, 9.6, 7.4, 2.2, 0.58, true);
    // Upper gable ridge prism + closed east/west irimoya gable end triangles
    const rY0 = 26.15, rY1 = 27.65;
    castleRoofB.quad([cx - 3.4, rY0, cz + 1.3], [cx + 3.4, rY0, cz + 1.3], [cx + 2.8, rY1, cz], [cx - 2.8, rY1, cz], 0, 0, 1, 1);
    castleRoofB.quad([cx + 3.4, rY0, cz - 1.3], [cx - 3.4, rY0, cz - 1.3], [cx - 2.8, rY1, cz], [cx + 2.8, rY1, cz], 0, 0, 1, 1);
    castleBlackB.tri(cx + 3.4, rY0, cz + 1.3, cx + 3.4, rY0, cz - 1.3, cx + 2.8, rY1, cz, 0, 0, 1, 0, 0.5, 1);
    castleBlackB.tri(cx - 3.4, rY0, cz - 1.3, cx - 3.4, rY0, cz + 1.3, cx - 2.8, rY1, cz, 0, 0, 1, 0, 0.5, 1);
    castleGoldB.box(cx, rY1 + 0.16, cz, 6.2, 0.38, 0.46); // gold main ridge cap (omune)

    // Pair of Iconic Curved Gold Shachihoko Silhouettes perched on top ridge ends (y = 27.8..29.6)
    [-2.75, 2.75].forEach((sx) => {
      const sgn = sx < 0 ? -1 : 1;
      castleGoldB.box(cx + sx, rY1 + 0.72, cz, 0.68, 0.85, 0.48, 0, 0, sgn * 0.25);
      castleGoldB.cyl(cx + sx + sgn * 0.12, rY1 + 1.52, cz, 0.12, 0.34, 1.15, 6, 0, 0, -sgn * 0.22); // upturned tail
      castleGoldB.box(cx + sx - sgn * 0.28, rY1 + 0.62, cz, 0.48, 0.52, 0.44); // dragon-carp head
    });

    // 2 Corner Turrets (Yagura) — white plaster 2-tier walls + verdigris upturned copper roofs
    [-15.2, 15.2].forEach((yx) => {
      const yz = cz + 2.4;
      castleWallB.box(cx + yx, 5.9, yz, 4.6, 2.6, 4.2, 0, 0, 0, 0.22);
      addCastleTierRoof(castleRoofB, castleGoldB, cx + yx, yz, 7.1, 3.2, 2.9, 6.2, 5.6, 0.95, 0.34, false);
      castleWallB.box(cx + yx, 8.95, yz, 3.3, 1.9, 3.0, 0, 0, 0, 0.22);
      addCastleTierRoof(castleRoofB, castleGoldB, cx + yx, yz, 9.85, 1.2, 1.0, 4.8, 4.3, 1.45, 0.38, false);
      castleGoldB.box(cx + yx, 11.42, yz, 1.4, 0.24, 0.28);
    });

    addBuiltMesh(group, castleStoneB, new THREE.MeshToonMaterial({ map: makeCastleStoneTexture(), gradientMap: grad }));
    addBuiltMesh(group, castleWallB, new THREE.MeshToonMaterial({ map: makeCastleWallTexture(), gradientMap: grad }));
    addBuiltMesh(group, castleBlackB, new THREE.MeshToonMaterial({ color: 0x171821, gradientMap: grad }));
    addBuiltMesh(group, castleRoofB, new THREE.MeshToonMaterial({ color: 0x2d8a7e, gradientMap: grad }));
    addBuiltMesh(group, castleGoldB, new THREE.MeshBasicMaterial({ color: 0xfacc15 }));

    // 16 Flanking Japanese Black Pine Tree Silhouettes around Castle Moat & Bastions
    const pineSpots = [
      [-24.5, -55.5, 1.25], [-21.0, -54.8, 1.05], [-18.2, -56.2, 1.35], [-13.0, -54.8, 0.95],
      [-9.5, -55.2, 0.85], [-26.2, -59.5, 1.4], [-21.5, -62.0, 1.3], [-18.5, -64.0, 1.2],
      [24.5, -55.5, 1.25], [21.0, -54.8, 1.05], [18.2, -56.2, 1.35], [13.0, -54.8, 0.95],
      [9.5, -55.2, 0.85], [26.2, -59.5, 1.4], [21.5, -62.0, 1.3], [18.5, -64.0, 1.2],
      // Cycle 359 (G3 edge props): south station plaza + west edge pines
      [-22, 38, 1.1], [22, 38, 1.1], [-23, 28, 1.15], [-23, 2, 1.15]
    ];
    pineSpots.forEach(([px, pz, ps]) => env.pines.push({ x: px, z: pz, s: ps }));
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

  // Cycle 335: Batch all 12 Osaka NPCs (shadow, legs, torso, aprons, arms, head, hair, 4 hat types, rings, gems) into 13 InstancedMeshes!

  // Cycle 373 (user feedback): Osaka playable width was only x -26..26,
  // far smaller than Shibuya. East expands to x 56: Shinsekai main lane
  // (x 37..45, z -40..40) with shop rows, Tsutenkaku-motif tower plaza,
  // Janjan alley stalls, canal bridge and neon lantern rows. Virtual shop
  // names only; merged builders + instancing keep draw calls inside the
  // <=150 zone budget. Bosses stay dungeon-only (maneki-neko is a field
  // word-battle NPC).
  function buildShinsekaiDistrict(group, grad) {
    const dummy = new THREE.Object3D();
    const wallPink = createGeoBuilder();
    const wallTeal = createGeoBuilder();
    const wallAmber = createGeoBuilder();
    const darkB = createGeoBuilder();
    const whiteB = createGeoBuilder();
    const glassB = createGeoBuilder();
    const neonPinkB = createGeoBuilder();
    const neonTealB = createGeoBuilder();
    const goldB = createGeoBuilder();
    const greenB = createGeoBuilder();
    const redB = createGeoBuilder();
    const steelB = createGeoBuilder();
    const walls = [wallPink, wallTeal, wallAmber];
    const neonCols = [neonPinkB, neonTealB, goldB, redB];

    // Shop rows: east row faces west (-x), west row faces east (+x).
    // West row leaves the south (z22..29) and north (z-20..-13)
    // connectors open; east row leaves the tower plaza (z29..40) open.
    const rows = [];
    for (const z of [25, 15, 5, -5, -15, -25]) rows.push({ x: 49.2, z, face: -1, h: 6.2 + (Math.abs(z) % 3) * 0.6 });
    for (const z of [12, 2, -8]) rows.push({ x: 33.8, z, face: 1, h: 6.0 + (Math.abs(z) % 2) * 0.6 });
    rows.forEach((r, idx) => {
      const wb = walls[idx % walls.length];
      const frontX = r.x + r.face * 3.2;
      wb.box(r.x, r.h * 0.5, r.z, 6.4, r.h, 8.6);
      darkB.box(r.x, r.h + 0.3, r.z, 7.0, 0.6, 9.2); // roof slab
      const nb = neonCols[idx % neonCols.length];
      nb.box(frontX + r.face * 0.12, r.h - 0.7, r.z, 0.24, 1.0, 7.6); // neon sign band
      glassB.box(frontX + r.face * 0.06, 1.5, r.z - 1.7, 0.12, 2.7, 4.4);
      darkB.box(frontX + r.face * 0.06, 1.35, r.z + 2.3, 0.12, 2.7, 1.5);
      for (let i = 0; i < 3; i++) nb.box(frontX + r.face * 0.22, 2.45, r.z + 1.75 + i * 0.55, 0.1, 1.15, 0.48); // noren
      nb.box(frontX + r.face * 0.7, 3.05, r.z - 1.2, 1.5, 0.12, 6.0, 0, 0, r.face * -0.2); // awning
      // Giant fictional food sign silhouette (kushikatsu skewer) on two shops
      if (idx === 0 || idx === 6) {
        goldB.cyl(frontX + r.face * 0.55, 5.4, r.z + 2.6, 0.07, 0.07, 3.4, 6);
        for (let i = 0; i < 3; i++) goldB.ellipsoid(frontX + r.face * 0.55, 4.5 + i * 0.85, r.z + 2.6, 0.42, 0.4, 0.42, 8, 6);
      }
      for (const wz of [-2.6, 0, 2.6]) {
        glassB.box(frontX + r.face * 0.06, 4.5, r.z + wz, 0.12, 1.05, 1.45);
        whiteB.box(frontX + r.face * 0.03, 3.92, r.z + wz, 0.1, 0.12, 1.65);
      }
      boxColliders.push({ minX: r.x - 3.2, maxX: r.x + 3.2, minZ: r.z - 4.3, maxZ: r.z + 4.3 });
    });

    // Tsutenkaku-motif tower (south plaza x50 z35): tapered lattice legs,
    // observation deck, spire. Virtual motif, no real signage.
    for (const [lx, lz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) {
      steelB.strut([50 + lx, 0, 35 + lz], [50 + lx * 0.42, 11.5, 35 + lz * 0.42], 0.34);
    }
    for (const ry of [3.2, 6.4, 9.4]) {
      const half = 2.6 - (ry / 11.5) * 1.5;
      steelB.box(50, ry, 35 - half, half * 2, 0.22, 0.22);
      steelB.box(50, ry, 35 + half, half * 2, 0.22, 0.22);
      steelB.box(50 - half, ry, 35, 0.22, 0.22, half * 2);
      steelB.box(50 + half, ry, 35, 0.22, 0.22, half * 2);
    }
    wallAmber.box(50, 12.6, 35, 3.6, 2.2, 3.6); // observation deck
    glassB.box(50, 12.9, 35, 3.72, 1.0, 3.72);
    darkB.box(50, 14.0, 35, 4.1, 0.5, 4.1);
    steelB.cyl(50, 16.2, 35, 0.09, 0.3, 4.0, 6); // spire
    goldB.ellipsoid(50, 18.4, 35, 0.42, 0.42, 0.42, 8, 6);
    neonPinkB.box(50, 11.35, 35, 2.9, 0.35, 2.9); // neon ring under deck
    boxColliders.push({ minX: 46.9, maxX: 53.1, minZ: 31.9, maxZ: 38.1 });

    // Lucky-cat statue silhouette by the tower plaza (fictional mascot).
    whiteB.ellipsoid(46.2, 0.85, 38.6, 0.62, 0.85, 0.55, 9, 7);
    whiteB.ellipsoid(46.2, 1.95, 38.6, 0.48, 0.44, 0.44, 9, 7);
    whiteB.cyl(45.75, 2.75, 38.6, 0.09, 0.16, 0.85, 6, 0, 0, 0.5); // raised paw
    redB.box(46.2, 1.52, 38.6, 0.72, 0.2, 0.72); // collar
    goldB.ellipsoid(46.2, 1.05, 38.05, 0.3, 0.38, 0.12, 8, 6); // coin
    colliders.push({ x: 46.2, z: 38.6, r: 0.95 });

    // Canal bridge deck + rails at the lane crossing (z -31..-21).
    darkB.box(41, 0.42, -26, 9.2, 0.5, 11.0);
    for (const rx of [36.7, 45.3]) {
      steelB.box(rx, 1.35, -26, 0.16, 0.16, 11.0);
      steelB.box(rx, 0.95, -26, 0.12, 0.12, 11.0);
      for (let pz = -31; pz <= -21; pz += 1.9) steelB.box(rx, 0.95, pz, 0.18, 1.05, 0.18);
      boxColliders.push({ minX: rx - 0.32, maxX: rx + 0.32, minZ: -31.4, maxZ: -20.6 });
    }

    // Janjan alley food stalls along lane edges and plazas.
    const stallSpots = [
      [45.8, 19, -1], [45.8, -2, -1], [36.2, 16, 1],
      [36.2, -6, 1], [45.8, -36, -1], [36.2, 33, 1]
    ];
    for (const [sx, sz, face] of stallSpots) {
      darkB.box(sx, 0.95, sz, 1.5, 1.9, 2.6);
      redB.box(sx + face * 0.35, 2.35, sz, 2.3, 0.14, 3.0, 0, 0, face * -0.18);
      goldB.box(sx + face * 0.78, 1.25, sz, 0.1, 0.5, 2.4);
      for (let i = 0; i < 3; i++) neonPinkB.ellipsoid(sx + face * 0.95, 1.95, sz - 0.9 + i * 0.9, 0.2, 0.26, 0.2, 7, 5);
      colliders.push({ x: sx, z: sz, r: 1.15 });
    }

    // Benches + planters filling lane edges, connectors and plazas.
    const benchSpots = [
      [44.4, 28], [37.6, 10], [44.4, 0], [37.6, -16], [44.4, -19],
      [41, 38.8], [41, -38.6], [27, 27.8], [27, -18.8]
    ];
    for (const [bx, bz] of benchSpots) {
      const alongX = bz === 38.8 || bz === -38.6;
      redB.box(bx, 0.5, bz, alongX ? 2.2 : 0.6, 0.14, alongX ? 0.6 : 2.2);
      darkB.box(bx, 0.22, bz, alongX ? 1.9 : 0.45, 0.44, alongX ? 0.45 : 1.9);
      colliders.push({ x: bx, z: bz, r: 0.8 });
    }
    const planterSpots = [];
    for (let i = 0; i < 6; i++) { planterSpots.push([44.6, 31 - i * 11]); planterSpots.push([37.4, 27 - i * 11]); }
    for (let i = 0; i < 4; i++) planterSpots.push([24.5, 24 - i * 13]);
    for (const [px, pz] of planterSpots) {
      darkB.box(px, 0.32, pz, 0.9, 0.64, 0.9);
      greenB.ellipsoid(px, 0.95, pz, 0.55, 0.45, 0.55, 8, 6);
      colliders.push({ x: px, z: pz, r: 0.62 });
    }

    const addB = (b, mat) => group.add(new THREE.Mesh(b.build(), mat));
    addB(wallPink, new THREE.MeshToonMaterial({ color: 0xf3d9e2, gradientMap: grad }));
    addB(wallTeal, new THREE.MeshToonMaterial({ color: 0xcfe8e2, gradientMap: grad }));
    addB(wallAmber, new THREE.MeshToonMaterial({ color: 0xf3e3c2, gradientMap: grad }));
    addB(darkB, new THREE.MeshToonMaterial({ color: 0x3a2c3f, gradientMap: grad }));
    addB(whiteB, new THREE.MeshToonMaterial({ color: 0xfffdf7, gradientMap: grad }));
    addB(glassB, new THREE.MeshBasicMaterial({ color: 0xbfe6f2 }));
    addB(neonPinkB, new THREE.MeshBasicMaterial({ color: 0xff4d8d }));
    addB(neonTealB, new THREE.MeshBasicMaterial({ color: 0x00d2c8 }));
    addB(goldB, new THREE.MeshToonMaterial({ color: 0xe6b95c, gradientMap: grad }));
    addB(greenB, new THREE.MeshToonMaterial({ color: 0x4e7d4a, gradientMap: grad }));
    addB(redB, new THREE.MeshToonMaterial({ color: 0xc23b2e, gradientMap: grad }));
    addB(steelB, new THREE.MeshToonMaterial({ color: 0x8d93a6, gradientMap: grad }));

    // Street trees (instanced, two canopy tones via color).
    const treeSpots = [];
    for (let i = 0; i < 5; i++) { treeSpots.push([44.8, 26 - i * 13]); treeSpots.push([37.2, 19 - i * 13]); }
    treeSpots.push([39, 37], [52, -36], [39, -36], [20, 27]);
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
    const canopyCols = [0x4a7c59, 0x5d9054, 0xf2a7bb, 0x4e7d4a];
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

    // Neon street lamps (instanced poles + warm bulbs).
    const lampSpots = [];
    for (let i = 0; i < 6; i++) { lampSpots.push([43.8, 34 - i * 12]); lampSpots.push([38.2, 28 - i * 12]); }
    lampSpots.push([24, 27.6], [24, -18.6], [54, 37.8], [54, 32.2]);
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

    // Lantern rows strung across the lane (instanced chochin bodies).
    const lanternSpots = [];
    for (const lz of [30, 18, 6, -6, -18, -34]) {
      for (let i = 0; i < 5; i++) lanternSpots.push([37.8 + i * 1.65, 4.5 - Math.abs(i - 2) * 0.2, lz]);
    }
    const lanterns = new THREE.InstancedMesh(makeChochinGeo(0.32, 0.15, 0.68, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), lanternSpots.length);
    lanternSpots.forEach(([lx, ly, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, ly, lz);
      dummy.updateMatrix();
      lanterns.setMatrixAt(i, dummy.matrix);
    });
    lanterns.instanceMatrix.needsUpdate = true;
    group.add(lanterns);

    // Virtual district signs (no real shop names).
    const signs = [
      { x: 45.9, z: 5, ry: -Math.PI / 2, title: 'ことば横丁', sub: 'KOTOBA YOKOCHO · 串カツ', bg: '#2b0d1f', fg: '#ffb347', bd: '#ff4d8d' },
      { x: 36.9, z: 2, ry: Math.PI / 2, title: '新世界レトロ堂', sub: 'SHINSEKAI RETRO GAME', bg: '#0c2329', fg: '#5eead4', bd: '#00d2c8' },
      { x: 41, z: 39.6, ry: 0, title: '新世界 · 通天閣', sub: 'SHINSEKAI · TSUTENKAKU', bg: '#26140c', fg: '#fde047', bd: '#ff7a2f' }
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


  // Cycle 458 (user feedback): Osaka still read as one straight street
  // with an east spur. West expands to x -56 as a loop: Kuromon market
  // lane (seafood stalls, covered arcade feel), Hozenji Yokocho stone
  // alley with a moss-covered guardian statue plaza north, and the
  // Amerikamura Sankaku (triangle) park plaza south — benchmarked on
  // the real Namba districts, virtual shop names only. Two connectors
  // plus a canal bridge make it a walkable loop, not a dead end.
  function buildKuromonDistrict(group, grad) {
    const dummy = new THREE.Object3D();
    const wallBlue = createGeoBuilder();
    const wallSand = createGeoBuilder();
    const wallMint = createGeoBuilder();
    const darkB = createGeoBuilder();
    const whiteB = createGeoBuilder();
    const glassB = createGeoBuilder();
    const neonTealB = createGeoBuilder();
    const neonPinkB = createGeoBuilder();
    const goldB = createGeoBuilder();
    const greenB = createGeoBuilder();
    const mossB = createGeoBuilder();
    const redB = createGeoBuilder();
    const steelB = createGeoBuilder();
    const stoneB = createGeoBuilder();
    const walls = [wallBlue, wallSand, wallMint];
    const neonCols = [neonTealB, neonPinkB, goldB, redB];

    // Market shop rows: west row faces east (+x), east row faces west.
    // East row leaves both connectors open; west row leaves the Sankaku
    // park (z29..40) and Hozenji plaza (z-40..-31) open.
    const rows = [];
    for (const z of [25, 15, 5, -5, -15, -25]) rows.push({ x: -49.2, z, face: 1, h: 6.2 + (Math.abs(z) % 3) * 0.6 });
    for (const z of [12, 2, -8]) rows.push({ x: -33.8, z, face: -1, h: 6.0 + (Math.abs(z) % 2) * 0.6 });
    rows.forEach((r, idx) => {
      const wb = walls[idx % walls.length];
      const frontX = r.x + r.face * 3.2;
      wb.box(r.x, r.h * 0.5, r.z, 6.4, r.h, 8.6);
      darkB.box(r.x, r.h + 0.3, r.z, 7.0, 0.6, 9.2);
      const nb = neonCols[idx % neonCols.length];
      nb.box(frontX + r.face * 0.12, r.h - 0.7, r.z, 0.24, 1.0, 7.6);
      glassB.box(frontX + r.face * 0.06, 1.5, r.z - 1.7, 0.12, 2.7, 4.4);
      darkB.box(frontX + r.face * 0.06, 1.35, r.z + 2.3, 0.12, 2.7, 1.5);
      for (let i = 0; i < 3; i++) nb.box(frontX + r.face * 0.22, 2.45, r.z + 1.75 + i * 0.55, 0.1, 1.15, 0.48);
      nb.box(frontX + r.face * 0.7, 3.05, r.z - 1.2, 1.5, 0.12, 6.0, 0, 0, r.face * -0.2);
      // Giant fictional seafood sign silhouette (crab) on two shops.
      if (idx === 1 || idx === 7) {
        redB.ellipsoid(frontX + r.face * 0.55, 5.0, r.z + 2.6, 0.34, 0.5, 0.85, 8, 6);
        for (const sgn of [-1, 1]) {
          redB.ellipsoid(frontX + r.face * 0.55, 5.7, r.z + 2.6 + sgn * 1.05, 0.3, 0.36, 0.42, 7, 5);
          for (let i = 0; i < 3; i++) {
            redB.strut([frontX + r.face * 0.55, 4.8, r.z + 2.6 + sgn * (0.5 + i * 0.28)],
              [frontX + r.face * 0.55, 4.0, r.z + 2.6 + sgn * (1.0 + i * 0.3)], 0.07);
          }
        }
      }
      for (const wz of [-2.6, 0, 2.6]) {
        glassB.box(frontX + r.face * 0.06, 4.5, r.z + wz, 0.12, 1.05, 1.45);
        whiteB.box(frontX + r.face * 0.03, 3.92, r.z + wz, 0.1, 0.12, 1.65);
      }
      boxColliders.push({ minX: r.x - 3.2, maxX: r.x + 3.2, minZ: r.z - 4.3, maxZ: r.z + 4.3 });
    });

    // Sankaku (triangle) park plaza south: stepped triangle stage,
    // street-art wall, skate rails — Amerikamura motif.
    stoneB.box(-47, 0.25, 35, 9.0, 0.5, 7.0);
    stoneB.box(-47, 0.65, 35, 6.4, 0.35, 4.8);
    neonPinkB.box(-47, 0.95, 35, 3.6, 0.25, 2.6);
    boxColliders.push({ minX: -51.5, maxX: -42.5, minZ: 31.5, maxZ: 38.5 });
    wallBlue.box(-54.6, 2.6, 35, 1.2, 5.2, 10.0); // street-art wall
    neonTealB.box(-53.95, 3.4, 33.2, 0.12, 2.6, 3.2);
    neonPinkB.box(-53.95, 2.8, 36.8, 0.12, 3.4, 2.6);
    goldB.box(-53.95, 4.3, 35, 0.12, 1.2, 1.8);
    boxColliders.push({ minX: -55.2, maxX: -54.0, minZ: 30.0, maxZ: 40.0 });
    for (const rz of [31.2, 38.8]) {
      steelB.box(-41.5, 0.55, rz, 4.6, 0.12, 0.12);
      for (const rx of [-43.4, -39.6]) steelB.box(rx, 0.28, rz, 0.12, 0.55, 0.12);
      colliders.push({ x: -41.5, z: rz, r: 1.4 });
    }

    // Hozenji Yokocho north plaza: moss guardian statue, water basin,
    // stone lanterns, narrow stone-alley walls.
    stoneB.box(-47, 0.5, -36, 4.4, 1.0, 3.4); // shrine platform
    mossB.ellipsoid(-47, 2.1, -36, 0.95, 1.35, 0.8, 9, 7); // moss statue body
    mossB.ellipsoid(-47, 3.75, -36, 0.55, 0.6, 0.52, 8, 6); // head
    greenB.ellipsoid(-47.5, 2.9, -35.6, 0.5, 0.4, 0.45, 7, 5); // moss patches
    greenB.ellipsoid(-46.4, 1.7, -36.5, 0.45, 0.35, 0.4, 7, 5);
    boxColliders.push({ minX: -49.2, maxX: -44.8, minZ: -37.7, maxZ: -34.3 });
    stoneB.box(-43.8, 0.45, -36, 1.7, 0.9, 1.1); // water basin
    glassB.box(-43.8, 0.92, -36, 1.45, 0.08, 0.85);
    colliders.push({ x: -43.8, z: -36, r: 1.0 });
    for (const [lx, lz] of [[-51.5, -33.5], [-51.5, -38.5], [-42.5, -33.5], [-42.5, -38.5]]) {
      stoneB.cyl(lx, 0.8, lz, 0.16, 0.22, 1.6, 6);
      goldB.box(lx, 1.85, lz, 0.55, 0.5, 0.55);
      stoneB.box(lx, 2.3, lz, 0.85, 0.18, 0.85);
      colliders.push({ x: lx, z: lz, r: 0.55 });
    }
    // Stone-alley side walls framing the plaza entry.
    stoneB.box(-52.8, 1.6, -35, 0.5, 3.2, 8.0);
    boxColliders.push({ minX: -53.05, maxX: -52.55, minZ: -39.0, maxZ: -31.0 });

    // Canal bridge deck + rails at the lane crossing (z -31..-21).
    darkB.box(-41, 0.42, -26, 9.2, 0.5, 11.0);
    for (const rx of [-45.3, -36.7]) {
      steelB.box(rx, 1.35, -26, 0.16, 0.16, 11.0);
      steelB.box(rx, 0.95, -26, 0.12, 0.12, 11.0);
      for (let pz = -31; pz <= -21; pz += 1.9) steelB.box(rx, 0.95, pz, 0.18, 1.05, 0.18);
      boxColliders.push({ minX: rx - 0.32, maxX: rx + 0.32, minZ: -31.4, maxZ: -20.6 });
    }

    // Market seafood stalls with crates along lane edges and plazas.
    const stallSpots = [
      [-45.8, 19, 1], [-45.8, -2, 1], [-36.2, 16, -1],
      [-36.2, -6, -1], [-45.8, -36, 1], [-36.2, 33, -1]
    ];
    for (const [sx, sz, face] of stallSpots) {
      darkB.box(sx, 0.95, sz, 1.5, 1.9, 2.6);
      neonTealB.box(sx + face * 0.35, 2.35, sz, 2.3, 0.14, 3.0, 0, 0, face * -0.18);
      glassB.box(sx + face * 0.78, 1.25, sz, 0.1, 0.5, 2.4);
      for (let i = 0; i < 3; i++) goldB.box(sx + face * 0.95, 0.35, sz - 0.9 + i * 0.9, 0.55, 0.7, 0.7);
      colliders.push({ x: sx, z: sz, r: 1.15 });
    }

    // Benches + planters on lane edges, connectors and plazas.
    const benchSpots = [
      [-44.4, 28], [-37.6, 10], [-44.4, 0], [-37.6, -16], [-44.4, -19],
      [-41, 38.8], [-41, -38.6], [-27, 27.8], [-27, -18.8]
    ];
    for (const [bx, bz] of benchSpots) {
      const alongX = bz === 38.8 || bz === -38.6;
      redB.box(bx, 0.5, bz, alongX ? 2.2 : 0.6, 0.14, alongX ? 0.6 : 2.2);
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
    addB(wallBlue, new THREE.MeshToonMaterial({ color: 0xd6e4f0, gradientMap: grad }));
    addB(wallSand, new THREE.MeshToonMaterial({ color: 0xf0e2c8, gradientMap: grad }));
    addB(wallMint, new THREE.MeshToonMaterial({ color: 0xd8efe0, gradientMap: grad }));
    addB(darkB, new THREE.MeshToonMaterial({ color: 0x2f3a45, gradientMap: grad }));
    addB(whiteB, new THREE.MeshToonMaterial({ color: 0xfffdf7, gradientMap: grad }));
    addB(glassB, new THREE.MeshBasicMaterial({ color: 0xbfe6f2 }));
    addB(neonTealB, new THREE.MeshBasicMaterial({ color: 0x00d2c8 }));
    addB(neonPinkB, new THREE.MeshBasicMaterial({ color: 0xff4d8d }));
    addB(goldB, new THREE.MeshToonMaterial({ color: 0xe6b95c, gradientMap: grad }));
    addB(greenB, new THREE.MeshToonMaterial({ color: 0x4e7d4a, gradientMap: grad }));
    addB(mossB, new THREE.MeshToonMaterial({ color: 0x5d8a4e, gradientMap: grad }));
    addB(redB, new THREE.MeshToonMaterial({ color: 0xc23b2e, gradientMap: grad }));
    addB(steelB, new THREE.MeshToonMaterial({ color: 0x8d93a6, gradientMap: grad }));
    addB(stoneB, new THREE.MeshToonMaterial({ color: 0x9aa0a8, gradientMap: grad }));

    // Street trees (instanced, two canopy tones via color).
    const treeSpots = [];
    for (let i = 0; i < 5; i++) { treeSpots.push([-44.8, 26 - i * 13]); treeSpots.push([-37.2, 19 - i * 13]); }
    treeSpots.push([-39, 37], [-52, -36], [-39, -36], [-20, 27]);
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
    const canopyCols = [0x4a7c59, 0x5d9054, 0xf2a7bb, 0x4e7d4a];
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

    // Neon street lamps (instanced poles + warm bulbs).
    const lampSpots = [];
    for (let i = 0; i < 6; i++) { lampSpots.push([-43.8, 34 - i * 12]); lampSpots.push([-38.2, 28 - i * 12]); }
    lampSpots.push([-24, 27.6], [-24, -18.6], [-54, 37.8], [-54, 32.2]);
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

    // Lantern rows strung across the market lane.
    const lanternSpots = [];
    for (const lz of [30, 18, 6, -6, -18, -34]) {
      for (let i = 0; i < 5; i++) lanternSpots.push([-44.2 + i * 1.65, 4.5 - Math.abs(i - 2) * 0.2, lz]);
    }
    const lanterns = new THREE.InstancedMesh(makeChochinGeo(0.32, 0.15, 0.68, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xc8f4ec }), lanternSpots.length);
    lanternSpots.forEach(([lx, ly, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, ly, lz);
      dummy.updateMatrix();
      lanterns.setMatrixAt(i, dummy.matrix);
    });
    lanterns.instanceMatrix.needsUpdate = true;
    group.add(lanterns);

    // Virtual district signs (no real shop names).
    const signs = [
      { x: -45.9, z: 5, ry: Math.PI / 2, title: 'くろもん市場', sub: 'KUROMON MARKET · 海鮮', bg: '#0c2329', fg: '#5eead4', bd: '#00d2c8' },
      { x: -36.9, z: 2, ry: -Math.PI / 2, title: '法善寺横丁', sub: 'HOZENJI YOKOCHO', bg: '#14261a', fg: '#a7f3c8', bd: '#4ade80' },
      { x: -41, z: 39.6, ry: 0, title: '三角公園', sub: 'SANKAKU PARK · アメ村', bg: '#2b0d1f', fg: '#f9a8d4', bd: '#ff4d8d' }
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

  function buildOsakaNpcs(group, grad) {
    const G = getCharGeo();
    const nN = OSAKA_NPCS.length;
    const mCounts = Toon.monsterNpcPoolCounts ? Toon.monsterNpcPoolCounts(OSAKA_NPCS) : { leg: 0, torso: 0, arm: 0, hair: 0 }; // cycle 487
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const skinMat = Toon.toonMat(0xffe1c6);
    const capMat = Toon.toonMat(0x0f172a);
    const hachimakiMat = Toon.toonMat(0xf8fafc);
    const glassesMat = Toon.toonMat(0x2d2424);
    const shadowMat = Toon.makeContactShadow(0.65, 0.65).material;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.68 });
    const gemMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    let apronCount = 0;
    let capCount = 0;
    let hachimakiCount = 0;
    let bunCount = 0;
    let glassesCount = 0;

    npcs = OSAKA_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const apronSlot = def.apron ? apronCount++ : -1;
      const capSlot = def.hat === 'cap' ? capCount++ : -1;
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
    const nHachimaki = hachimakiCount ? new THREE.InstancedMesh(G.hachimaki, hachimakiMat, hachimakiCount) : null;
    const nBun = bunCount ? new THREE.InstancedMesh(G.bun, whiteToon, bunCount) : null;
    const nGlasses = glassesCount ? new THREE.InstancedMesh(G.glasses, glassesMat, glassesCount) : null;
    const nRing = new THREE.InstancedMesh(G.ring, ringMat, nN);
    const nGem = new THREE.InstancedMesh(G.gem, gemMat, nN);

    npcInst = {
      shadow: nShadow, leg: nLeg, torso: nTorso, apron: nApron,
      arm: nArm, head: nHead, hair: nHair,
      cap: nCap, hachimaki: nHachimaki, bun: nBun, glasses: nGlasses,
      ring: nRing, gem: nGem
    };
    if (Toon.assignMonsterNpcParts) Toon.assignMonsterNpcParts(npcs, npcInst, mCounts, THREE.Color); // cycle 487

    const colTmp = new THREE.Color();
    npcs.forEach((n, i) => {
      colTmp.setHex(n.pantsColor || 0x1e293b);
      nLeg.setColorAt(i * 2, colTmp);
      nLeg.setColorAt(i * 2 + 1, colTmp);

      const outfitCol = n.outfit || 0xff4d8d;
      colTmp.setHex(outfitCol);
      nTorso.setColorAt(i, colTmp);
      nArm.setColorAt(i * 2, colTmp);
      nArm.setColorAt(i * 2 + 1, colTmp);

      if (n.apronSlot >= 0 && nApron) {
        colTmp.setHex(n.apronColor || 0xf97316);
        nApron.setColorAt(n.apronSlot, colTmp);
      }

      colTmp.setHex(n.hair || 0x27272a);
      nHair.setColorAt(i, colTmp);

      if (n.bunSlot >= 0 && nBun) {
        colTmp.setHex(n.hair || 0x1c1917);
        nBun.setColorAt(n.bunSlot, colTmp);
      }

      const ringColor = n.done ? 0x00d2c8 : (n.grade === 'C' ? 0xff4d8d : 0xff7a2f);
      colTmp.setHex(ringColor);
      nRing.setColorAt(i, colTmp);
      nGem.setColorAt(i, colTmp);

      syncNpcPose(n, i, n.yaw || 0, 1.02, 0, -0.14, 2.62, 0);
    });

    const allNpcMeshes = [
      nShadow, nLeg, nTorso, nApron, nArm, nHead, nHair,
      nCap, nHachimaki, nBun, nGlasses, nRing, nGem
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

  // Cycle 335/373: Batch all 15 strolling Osaka pedestrians into instanced pools!

  // Cycle 374: Polyfork free GLB props in the village (user feedback:
  // apply Polyfork more widely). GLB only, CC BY 4.0 / Polyfork license;
  // credits in game/assets/models/POLYFORK-CREDITS.md + in-game credits.
  // Async mount via ShibuyaAssets; failure keeps the procedural scene.
  // glbDraws (prims x mounts) counted in stats for the <=150 budget.
  // Cycle 443 (G3 + Polyfork expansion): Osaka had the sparsest
  // Polyfork dressing of any village (2 mounts) and the most draw
  // headroom (96/150), while the Shinsekai expansion plazas and
  // connectors had none. Seven extra mounts of already-credited GLBs
  // dress the tower plaza, north plaza and south connector; lane
  // centre and pedestrian routes stay clear. +13 primitive draws.
  const POLYFORK_VILLAGE_PROPS = Object.freeze([
      { file: 'pf_yatai-stall', src: 'ramen-yatai-stall-53974b', bytes: 104104, tris: 886, prims: 4, r: 1.2,
        mounts: [{ x: 44.6, z: -36, scale: 1, rotY: -1.57 },
          { x: 35.2, z: -34, scale: 1, rotY: 1.57 },
          { x: -45.9, z: 23, scale: 1, rotY: 1.57 }] }, // cycle 466 Kuromon lane edge
      { file: 'pf_vending-machine', src: 'vending-machine-471c29', bytes: 81448, tris: 692, prims: 2, r: 0.7,
        mounts: [{ x: 37.6, z: 33, scale: 1, rotY: 1.57 },
          { x: 35.8, z: 23, scale: 1, rotY: 1.57 },
          { x: -35.9, z: -33, scale: 1, rotY: -1.57 }] }, // cycle 466 Hozenji plaza edge
      { file: 'pf_cafe-table', src: 'cafe-table-set-1868d1', bytes: 63772, tris: 540, prims: 2, r: 0.9,
        mounts: [{ x: 52.5, z: 30.2, scale: 1, rotY: 0.5 },
          { x: 48.5, z: -34.5, scale: 1, rotY: -0.7 },
          { x: -35.9, z: 36.5, scale: 1, rotY: 0.6 }] }, // cycle 466 Sankaku plaza edge
      { file: 'pf_park-bench', src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, r: 0.8,
        mounts: [{ x: 52.5, z: -30.5, scale: 1, rotY: Math.PI },
          { x: 29, z: 23.5, scale: 1, rotY: 0 },
          { x: -52.5, z: 30.2, scale: 1, rotY: -0.5 }] },
      { file: 'pf_street-lamp', src: 'street-lamp-b4fa26', bytes: 49772, tris: 422, prims: 1, r: 0.45,
        mounts: [{ x: 54, z: -34, scale: 1, rotY: -0.6 },
          { x: -54, z: -34, scale: 1, rotY: 0.6 },
          { x: -52.5, z: -30.5, scale: 1, rotY: 0 }] }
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
      { ax: -2.0, az: 22, bx: -2.0, bz: -16, outfit: 0xff4d8d, hair: 0x1c1917, speed: 1.32 },
      { ax: 2.0, az: -16, bx: 2.0, bz: 22, outfit: 0xff7a2f, hair: 0x292524, speed: 1.28 },
      { ax: -1.2, az: -18, bx: -1.2, bz: -36, outfit: 0x00d2c8, hair: 0x1f1924, speed: 1.24 },
      { ax: 1.2, az: -36, bx: 1.2, bz: -18, outfit: 0xf59e0b, hair: 0x3b271c, speed: 1.3 },
      { ax: -3.4, az: 33, bx: 3.4, bz: 33, outfit: 0xec4899, hair: 0x7e22ce, speed: 1.22 },
      { ax: -17.5, az: 16, bx: -17.5, bz: -12, outfit: 0x0d9488, hair: 0x292524, speed: 1.2 },
      { ax: -10.5, az: -36, bx: 10.5, bz: -36, outfit: 0xf97316, hair: 0x1e293b, speed: 1.26 },
      { ax: -6.5, az: 26, bx: 6.5, bz: 26, outfit: 0x38bdf8, hair: 0x1c1917, speed: 1.25 },
      // Cycle 348 (G3 edge life): east canal promenade stroller (z=-36, beyond Ebisubashi)
      { ax: 12.0, az: -36, bx: 22.0, bz: -36, outfit: 0xa3e635, hair: 0x292524, speed: 1.2 },
      // Cycle 373: Shinsekai lane / connector / bridge strollers
      { ax: 43.6, az: 36, bx: 43.6, bz: -36, outfit: 0xff4d8d, hair: 0x1c1917, speed: 1.26 },
      { ax: 38.6, az: -35, bx: 38.6, bz: 35, outfit: 0x00d2c8, hair: 0x3b271c, speed: 1.3 },
      { ax: 41.2, az: 22, bx: 41.2, bz: -18, outfit: 0xf59e0b, hair: 0x27272a, speed: 1.24 },
      { ax: 18, az: 25.8, bx: 42, bz: 25.8, outfit: 0xec4899, hair: 0x1e293b, speed: 1.22 },
      { ax: 42, az: -15.4, bx: 18, bz: -15.4, outfit: 0x38bdf8, hair: 0x292524, speed: 1.2 },
      { ax: 41.2, az: -20, bx: 41.2, bz: -34, outfit: 0xa3e635, hair: 0x1c1917, speed: 1.18 },
      // Cycle 414 (G2/G3): Okinawa airport counter approach strollers
      // (counter at x=-8.6,z=43.2 was 11.4m from the nearest route)
      { ax: -11.4, az: 34, bx: -11.4, bz: 41.5, outfit: 0x0ea5e9, hair: 0x27272a, speed: 1.24 },
      { ax: -5.8, az: 41.5, bx: -5.8, bz: 34, outfit: 0xf43f5e, hair: 0x3b271c, speed: 1.28 },
      { ax: -5.0, az: 44, bx: 5.0, bz: 44, outfit: 0x84cc16, hair: 0x1f1924, speed: 1.22 },
      // Cycle 458: Kuromon lane / connector / bridge strollers
      { ax: -43.6, az: 36, bx: -43.6, bz: -36, outfit: 0x0ea5e9, hair: 0x1c1917, speed: 1.26 },
      { ax: -38.6, az: -35, bx: -38.6, bz: 35, outfit: 0xf43f5e, hair: 0x3b271c, speed: 1.3 },
      { ax: -41.2, az: 22, bx: -41.2, bz: -18, outfit: 0x14b8a6, hair: 0x27272a, speed: 1.24 },
      { ax: -18, az: 25.8, bx: -42, bz: 25.8, outfit: 0xf59e0b, hair: 0x1e293b, speed: 1.22 },
      { ax: -42, az: -15.4, bx: -18, bz: -15.4, outfit: 0xec4899, hair: 0x292524, speed: 1.2 },
      { ax: -41.2, az: -20, bx: -41.2, bz: -34, outfit: 0xa3e635, hair: 0x1c1917, speed: 1.18 },
      // Cycle 530 (G2/G3): Osaka had the fewest village pedestrians
      // (24). Measured nearest-route distance: tower plaza north
      // edge 8m+, Sankaku park north/west edges 8m+, Hozenji north
      // plaza and Shinsekai north plaza (z -42) 6m+. Six lanes reuse
      // the instanced pools, so draw calls are unchanged. Lanes clear
      // the tower box, plaza lamps/cafe table/bench, Sankaku stage
      // and art wall, Hozenji statue box and north-plaza stall/tree.
      { ax: 41, az: 44, bx: 53, bz: 44, outfit: 0xff4d8d, hair: 0x1c1917, speed: 1.24 },
      { ax: 55.2, az: 30, bx: 55.2, bz: 40, outfit: 0x00d2c8, hair: 0x292524, speed: 1.2 },
      { ax: -53, az: 44, bx: -41, bz: 44, outfit: 0xf59e0b, hair: 0x3b271c, speed: 1.26 },
      { ax: -52.8, az: 32, bx: -52.8, bz: 40, outfit: 0xec4899, hair: 0x7e22ce, speed: 1.18 },
      { ax: -52, az: -42, bx: -41, bz: -42, outfit: 0x14b8a6, hair: 0x1f1924, speed: 1.16 },
      { ax: 41, az: -42, bx: 53, bz: -42, outfit: 0xff7a2f, hair: 0x292524, speed: 1.22 },
      // Cycle 537 (G2/G3): Osaka again had the fewest village
      // pedestrians (30 vs 31-35 elsewhere). Both shop back lanes
      // were 11.4m from the nearest route, the north-plaza outer
      // edges 6.3-6.7m, and both south-connector aprons 5.2m. Six
      // lanes reuse the instanced pools, so draw calls are unchanged.
      // Back lanes clear the shop boxes (x +/-46..52.4) and Polyfork
      // lamps; aprons clear connector trees/benches/lamps/planters.
      { ax: 55.2, az: -18, bx: 55.2, bz: 24, outfit: 0x0ea5e9, hair: 0x27272a, speed: 1.24 },
      { ax: -55.2, az: 24, bx: -55.2, bz: -18, outfit: 0xf43f5e, hair: 0x3b271c, speed: 1.28 },
      { ax: 55.2, az: -40, bx: 55.2, bz: -33, outfit: 0x84cc16, hair: 0x1f1924, speed: 1.2 },
      { ax: -55.2, az: -33, bx: -55.2, bz: -40, outfit: 0x9333ea, hair: 0x292524, speed: 1.22 },
      { ax: 18, az: 31, bx: 34, bz: 31, outfit: 0x14b8a6, hair: 0x1c1917, speed: 1.26 },
      { ax: -34, az: 31, bx: -18, bz: 31, outfit: 0xf59e0b, hair: 0x27272a, speed: 1.24 },
      // Cycle 545 (G2/G3): Osaka again had the fewest village
      // pedestrians (36 vs 37-41 elsewhere). Painted-ground audit:
      // north canal-bank promenade corners were 11.0m (west) and
      // 7.0m (east/centre) from the nearest route, tower/Sankaku
      // plaza inner edges 5.8m, north-plaza canal edges 5.9m. Six
      // lanes reuse the instanced pools, so draw calls are unchanged.
      // Lanes clear the backdrop towers/signs, tower box, Sankaku
      // stage, Hozenji statue, stalls, benches and Polyfork props.
      { ax: -19, az: -43, bx: -7, bz: -43, outfit: 0xff4d8d, hair: 0x1c1917, speed: 1.22 },
      { ax: 7, az: -43, bx: 19, bz: -43, outfit: 0x00d2c8, hair: 0x292524, speed: 1.24 },
      { ax: 43, az: 30.4, bx: 50, bz: 30.4, outfit: 0xf59e0b, hair: 0x3b271c, speed: 1.2 },
      { ax: -50, az: 30.4, bx: -43, bz: 30.4, outfit: 0xec4899, hair: 0x7e22ce, speed: 1.22 },
      { ax: 43, az: -32.4, bx: 52, bz: -32.4, outfit: 0x14b8a6, hair: 0x1f1924, speed: 1.2 },
      { ax: -52, az: -32.4, bx: -43, bz: -32.4, outfit: 0xff7a2f, hair: 0x292524, speed: 1.22 }
    ];
    const nP = routes.length;
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const legMat = Toon.toonMat(0x1e293b);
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
    const pool = isBump ? OSAKA_BUMP_LINES : OSAKA_PED_LINES;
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
    canalBoat = null;
    steamInst = null;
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
      labelLayer.id = 'osaka-labels';
      labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden;';
      fxLayer.appendChild(labelLayer);

      bubbleLayer = document.createElement('div');
      bubbleLayer.id = 'osaka-bubbles';
      bubbleLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden;';
      fxLayer.appendChild(bubbleLayer);
    }

    const grad = Toon.getToonGradient();

    // 1. Ground plane (canvas texture <= 512px)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF_X * 2, WORLD_HALF_Z * 2),
      new THREE.MeshToonMaterial({ map: makeOsakaGroundTexture(), gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // 2. South Station & Arcade Arch, Shopping Arcade & Kushikatsu Alley, Canal + Neon Wall + Osaka Castle
    const env = createOsakaEnvContext(grad);
    buildSouthPlaza(group, grad, env);
    buildArcadeStreet(group, grad, env);
    buildCanalNeonAndCastle(group, grad, env);
    flushOsakaEnvContext(group, env);
    buildShinsekaiDistrict(group, grad); // cycle 373 east expansion
    buildKuromonDistrict(group, grad); // cycle 458 west expansion

    // 3. Drifting neon pink/teal/orange festival sparkles (84 particles <= 110 budget)
    const pCount = 84;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 104; // cycle 458: spread over both districts
      pPos[i * 3 + 1] = 0.8 + Math.random() * 9.0;
      pPos[i * 3 + 2] = -46 + Math.random() * 92;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    ambientPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xff8fab, size: 0.28, transparent: true, opacity: 0.78, depthWrite: false })
    );
    group.add(ambientPoints);

    // 4a. South Return Portals & 4b. Dotonbori Underground Dungeon Pad (instanced pads & rings!)
    const padSpecs = [
      { x: STATION_EXIT_KYOTO.x, z: STATION_EXIT_KYOTO.z, s: 1.0, fill: 0x831843, ring: 0xfde047 },
      { x: STATION_EXIT_SHIBUYA.x, z: STATION_EXIT_SHIBUYA.z, s: 1.0, fill: 0x1d4ed8, ring: 0x00d2c8 },
      { x: DOTONBORI_DUNGEON_ENTRANCE.x, z: DOTONBORI_DUNGEON_ENTRANCE.z + 0.5, s: 0.88, fill: 0xff4d8d, ring: 0x00d2c8 },
      { x: KAIDO_ROAD_EXIT.x, z: KAIDO_ROAD_EXIT.z, s: 0.92, fill: 0x6b4c35, ring: 0xe6a95b },
      { x: PORT_ROAD_EXIT.x, z: PORT_ROAD_EXIT.z, s: 0.92, fill: 0x0284c7, ring: 0x00d2c8 }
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

    const pKyoto = {
      id: 'return_kyoto_hankyu',
      targetZone: 'kyoto',
      from: 'osaka',
      hankyuTransition: true,
      x: STATION_EXIT_KYOTO.x,
      z: STATION_EXIT_KYOTO.z,
      r: 3.8,
      jpLabel: '阪急・京阪',
      subLabel: '전철로 교토역 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">阪急・京阪 京都行き (교토 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
      )
    };
    pKyoto.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pKyoto });
      }
    });

    const pShibuya = {
      id: 'return_shibuya_from_osaka',
      targetZone: 'world',
      from: 'osaka',
      shinkansenTransition: true,
      x: STATION_EXIT_SHIBUYA.x,
      z: STATION_EXIT_SHIBUYA.z,
      r: 3.8,
      jpLabel: '新幹線',
      subLabel: '신칸센으로 시부야역 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">新大阪・新幹線 (시부야 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
      )
    };
    pShibuya.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pShibuya });
      }
    });

    // 4b. Dotonbori Underground Arcade 15F Dungeon Entrance beside the canal bridge (2 draw calls!)
    const dngBaseMat = new THREE.MeshToonMaterial({ color: 0x1a1326, gradientMap: grad });
    const dngRimMat = new THREE.MeshToonMaterial({ color: 0xff4d8d, gradientMap: grad });
    const dngStair = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 2.2), dngBaseMat);
    dngStair.position.set(DOTONBORI_DUNGEON_ENTRANCE.x, 0.12, DOTONBORI_DUNGEON_ENTRANCE.z);
    const dngArchInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 2.5, 0.4), dngRimMat, 2);
    [-1.45, 1.45].forEach((ox, i) => {
      padDummy.rotation.set(0, 0, 0);
      padDummy.scale.setScalar(1);
      padDummy.position.set(DOTONBORI_DUNGEON_ENTRANCE.x + ox, 1.25, DOTONBORI_DUNGEON_ENTRANCE.z - 0.5);
      padDummy.updateMatrix();
      dngArchInst.setMatrixAt(i, padDummy.matrix);
    });
    dngArchInst.instanceMatrix.needsUpdate = true;
    group.add(dngStair, dngArchInst);

    const pDotonboriDungeon = {
      id: 'enter_dotonbori_dungeon',
      targetZone: 'dungeon',
      dungeonId: 'dotonbori',
      from: 'osaka',
      x: DOTONBORI_DUNGEON_ENTRANCE.x,
      z: DOTONBORI_DUNGEON_ENTRANCE.z,
      r: 4.0,
      jpLabel: '地下街',
      subLabel: '도톤보리 지하 상가 (15층)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('flame')}</span><span class="nb-name">道頓堀地下街 (도톤보리 지하 상가 15F)</span><span class="nb-title">오사카 던전 입장</span>`
      )
    };
    pDotonboriDungeon.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pDotonboriDungeon });
      }
    });
    // 4c. Cycle 318: Instanced road signpost posts for Old Kaido & Okinawa Port exits (1 draw call -> 241 <= 245!)
    const roadPostInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.32, 2.6, 0.32),
      new THREE.MeshToonMaterial({ color: 0x6b4c35, gradientMap: grad }),
      2
    );
    [
      [KAIDO_ROAD_EXIT.x + 2.1, KAIDO_ROAD_EXIT.z],
      [PORT_ROAD_EXIT.x - 2.1, PORT_ROAD_EXIT.z]
    ].forEach(([rx, rz], i) => {
      padDummy.rotation.set(0, 0, 0);
      padDummy.scale.setScalar(1);
      padDummy.position.set(rx, 1.3, rz);
      padDummy.updateMatrix();
      roadPostInst.setMatrixAt(i, padDummy.matrix);
    });
    roadPostInst.instanceMatrix.needsUpdate = true;
    group.add(roadPostInst);

    const pKaidoRoad = {
      id: 'osaka_to_road_kaido',
      targetZone: 'road_kaido',
      from: 'osaka',
      x: KAIDO_ROAD_EXIT.x,
      z: KAIDO_ROAD_EXIT.z,
      r: 3.8,
      jpLabel: '西国街道',
      subLabel: '옛 가도 (교토·시부야 방면)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('compass')}</span><span class="nb-name">西国街道 (교토·시부야 옛 가도)</span><span class="nb-title">도보 이동 · 교토 방면</span>`
      )
    };
    pKaidoRoad.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pKaidoRoad });
      }
    });

    const pPortRoad = {
      id: 'osaka_to_road_port',
      targetZone: 'road_okinawa_port',
      from: 'osaka',
      x: PORT_ROAD_EXIT.x,
      z: PORT_ROAD_EXIT.z,
      r: 3.8,
      jpLabel: '沖縄港',
      subLabel: '오키나와 항구 길 (페리 부두)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('map')}</span><span class="nb-name">南港・沖縄港への道 (오키나와 항구 길)</span><span class="nb-title">도보 이동 · 페리 부두 방면</span>`
      )
    };
    pPortRoad.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pPortRoad });
      }
    });
    portals.push(pKyoto, pShibuya, pDotonboriDungeon, pKaidoRoad, pPortRoad);

    // 5. Physical Shop Counters (cycle 305 category rules — 0 extra 3D meshes!)
    const openOsakaShop = (shopCfg) => {
      const openNow = () => {
        // Cycle 456: enter the shop interior (owner + guests inside);
        // modal-only fallback if the game bridge is unavailable.
        if (window.KotobaGame && window.KotobaGame.enterVillageShop) {
          window.KotobaGame.enterVillageShop(shopCfg, 'osaka');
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
        id: 'os_takoyaki_shop', x: TAKOYAKI_COUNTER_POS.x, z: TAKOYAKI_COUNTER_POS.z,
        jpLabel: 'たこ焼き', subLabel: '타코마루 본점 (타코야키 주문)',
        badge: '🐙 타코마루 본점 (오사카)', badgeSub: '음식점 · 타코야키 버프',
        cfg: { id: 'os_takoyaki_shop', nameKo: '타코마루 본점 (오사카)', nameJa: 'たこ丸本舗', icon: '🐙' }
      },
      {
        id: 'os_okonomiyaki_shop', x: OKONOMIYAKI_COUNTER_POS.x, z: OKONOMIYAKI_COUNTER_POS.z,
        jpLabel: 'お好み焼', subLabel: '철판 후와리야 (오코노미야키 주문)',
        badge: '🥞 철판 후와리야 (오사카)', badgeSub: '음식점 · 오코노미야키 버프',
        cfg: { id: 'os_okonomiyaki_shop', nameKo: '철판 후와리야 (오사카)', nameJa: '鉄板ふわり屋', icon: '🥞' }
      },
      {
        id: 'os_kushikatsu_shop', x: KUSHIKATSU_COUNTER_POS.x, z: KUSHIKATSU_COUNTER_POS.z,
        jpLabel: '串カツ', subLabel: '쿠시후쿠 가게 (쿠시카츠 주문)',
        badge: '🍢 쿠시후쿠 가게 (오사카)', badgeSub: '음식점 · 쿠시카츠 버프',
        cfg: { id: 'os_kushikatsu_shop', nameKo: '쿠시후쿠 가게 (오사카)', nameJa: '二度づけ厳禁・串福', icon: '🍢' }
      },
      {
        id: 'os_market_shop', x: MARKET_COUNTER_POS.x, z: MARKET_COUNTER_POS.z,
        jpLabel: '市場・道具', subLabel: '쿠로몬풍 코토바 시장 (아이템 상점)',
        badge: '🧺 쿠로몬풍 코토바 시장', badgeSub: '아이템 상점 · 구매·판매·제작',
        cfg: { id: 'os_market_shop', nameKo: '쿠로몬풍 코토바 시장 (오사카)', nameJa: '黒門風ことば市場', icon: '🧺' }
      },
      {
        id: 'os_fashion_shop', x: FASHION_COUNTER_POS.x, z: FASHION_COUNTER_POS.z,
        jpLabel: '衣裳・服屋', subLabel: '나니와 의상당 (옷가게)',
        badge: '🧥 나니와 의상당 (오사카)', badgeSub: '옷가게 · 의상 & 코스튬',
        cfg: { id: 'os_fashion_shop', nameKo: '나니와 의상당 (오사카)', nameJa: 'なにわ衣裳堂', icon: '🧥' }
      },
      {
        // Cycle 465: Kuromon branch counter in the west district.
        id: 'os_market_shop_kuromon', x: -44.5, z: 5.0,
        jpLabel: '市場・道具', subLabel: '쿠로몬 시장 분점 (아이템 상점)',
        badge: '🧺 쿠로몬 시장 분점', badgeSub: '아이템 상점 · 구매·판매·제작',
        cfg: { id: 'os_market_shop', nameKo: '쿠로몬 시장 분점 (오사카)', nameJa: 'くろもん市場・分店', icon: '🧺' }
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
        onInteract: () => openOsakaShop(sd.cfg)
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

    // 5b. Okinawa Airport Counter interactable (Phase 5 unlock quest / fast travel)
    const okinawaUnlockedNow = !!(window.KotobaStudy && window.KotobaStudy.isZoneUnlocked
      && window.KotobaStudy.isZoneUnlocked('okinawa'));
    const okinawaCounterTarget = {
      id: 'os_okinawa_airport_counter',
      x: OKINAWA_AIRPORT_POS.x,
      z: OKINAWA_AIRPORT_POS.z - 1.2,
      r: 3.8,
      jpLabel: '空港カウンター',
      subLabel: okinawaUnlockedNow ? '오키나와 빠른 이동' : '오키나와행 비행기 표 사기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        okinawaUnlockedNow
          ? `<span class="nb-ico">${ico('door')}</span><span class="nb-name">沖縄行き 航空便 (오키나와 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
          : `<span class="nb-ico">${ico('door')}</span><span class="nb-name">空港カウンター (오키나와행 비행기 표 사기)</span><span class="nb-title">해금 퀘스트</span>`
      ),
      onInteract: () => {
        if (window.KotobaGame && window.KotobaGame.triggerOkinawaAirport) {
          window.KotobaGame.triggerOkinawaAirport();
        }
      }
    };
    okinawaCounterTarget.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: okinawaCounterTarget });
      }
    });
    shopInteractables.push(okinawaCounterTarget);

    // 6. 12 Osaka NPCs (instanced pool)
    buildOsakaNpcs(group, grad);

    // 7. 9 Strolling Osaka Pedestrians (instanced pool)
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
      pedLineCount: OSAKA_PED_LINES.length,
      bumpLineCount: OSAKA_BUMP_LINES.length,
      shopCount: OSAKA_SHOPS.length,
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
    return { x: DOTONBORI_DUNGEON_ENTRANCE.x, z: DOTONBORI_DUNGEON_ENTRANCE.z };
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
      const col = done ? 0x00d2c8 : (n.grade === 'C' ? 0xff4d8d : 0xff7a2f);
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
    const okCounter = shopInteractables.find((s) => s.id === 'os_okinawa_airport_counter');
    if (okCounter) {
      const S = study || window.KotobaStudy;
      const unlocked = !!(S && S.isZoneUnlocked && S.isZoneUnlocked('okinawa'));
      okCounter.subLabel = unlocked ? '오키나와 빠른 이동' : '오키나와행 비행기 표 사기';
      if (okCounter.labelEl) {
        okCounter.labelEl.innerHTML = unlocked
          ? `<span class="nb-ico">${ico('door')}</span><span class="nb-name">沖縄行き 航空便 (오키나와 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
          : `<span class="nb-ico">${ico('door')}</span><span class="nb-name">空港カウンター (오키나와행 비행기 표 사기)</span><span class="nb-title">해금 퀘스트</span>`;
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
      ctx.fillStyle = '#393245';
      ctx.fillRect(0, 0, w, h);
    }

    const toMx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * w;
    const toMz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * h;

    // Arcade shop footprints
    ctx.fillStyle = 'rgba(255, 77, 141, 0.72)';
    for (const sh of OSAKA_SHOPS) {
      const rx = toMx(sh.x - sh.w / 2);
      const rz = toMz(sh.z - sh.d / 2);
      const rw = (sh.w / (WORLD_HALF_X * 2)) * w;
      const rd = (sh.d / (WORLD_HALF_Z * 2)) * h;
      ctx.fillRect(rx, rz, rw, rd);
    }

    // Cycle 373: Shinsekai shop rows + tower
    ctx.fillStyle = 'rgba(255, 179, 71, 0.78)';
    for (const [rx, rz] of [[49.2, 25], [49.2, 15], [49.2, 5], [49.2, -5], [49.2, -15], [49.2, -25], [33.8, 12], [33.8, 2], [33.8, -8]]) {
      ctx.fillRect(toMx(rx - 3.2), toMz(rz - 4.3), (6.4 / (WORLD_HALF_X * 2)) * w, (8.6 / (WORLD_HALF_Z * 2)) * h);
    }
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(toMx(46.9), toMz(31.9), (6.2 / (WORLD_HALF_X * 2)) * w, (6.2 / (WORLD_HALF_Z * 2)) * h);

    // Portals (dungeon neon pink, Kyoto maroon, Shibuya blue)
    for (const p of portals) {
      ctx.fillStyle = p.id === 'enter_dotonbori_dungeon' ? '#ff4d8d'
        : (p.id === 'return_kyoto_hankyu' ? '#9d174d' : '#1d4ed8');
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMx(p.x), toMz(p.z), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 15 NPC dots
    for (const n of npcs) {
      ctx.fillStyle = n.done ? '#00d2c8' : (n.grade === 'C' ? '#ff4d8d' : '#ff7a2f');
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

    // 1. Drifting neon sparkles & gentle canal boat bobbing
    if (ambientPoints) {
      const arr = ambientPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(time * 0.75 + i) * 0.24 * dt;
        arr[i + 1] += 0.26 * dt;
        if (arr[i + 1] > 10.2) {
          arr[i + 1] = 0.7 + Math.random() * 1.4;
          arr[i] = (Math.random() - 0.5) * 50;
          arr[i + 2] = -46 + Math.random() * 92;
        }
      }
      ambientPoints.geometry.attributes.position.needsUpdate = true;
    }
    if (canalBoat) {
      canalBoat.position.y = 0.22 + Math.sin(time * 1.8) * 0.08;
      canalBoat.position.x = CANAL_BOAT_POS.x + Math.sin(time * 0.25) * 3.2;
    }
    if (steamInst) {
      steamInst.position.y = Math.sin(time * 1.5) * 0.14;
    }

    let nearest = null;
    let bestD = 4.6;

    // 2. Portals (station fast-travel & Dotonbori dungeon entrance)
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

    // 3. 12 Osaka NPCs idle animation, wave, and label projection (instanced pool)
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
      if (npcInst.hachimaki) npcInst.hachimaki.instanceMatrix.needsUpdate = true;
      if (npcInst.bun) npcInst.bun.instanceMatrix.needsUpdate = true;
      if (npcInst.glasses) npcInst.glasses.instanceMatrix.needsUpdate = true;
      npcInst.ring.instanceMatrix.needsUpdate = true;
      npcInst.gem.instanceMatrix.needsUpdate = true;
    }

    // 4. Strolling Osaka pedestrians + dedicated Kansai-ben speech bubbles (instanced pool)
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
      titleKo: '오사카 도톤보리 지도',
      subtitleKo: '에비스바시 · 도톤보리 운하 · 아케이드 상점가 · 신세카이 · 전망탑',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#393245',
      rects: [
        ...OSAKA_SHOPS.map((sh) => ({
          x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(255, 77, 141, 0.75)'
        })),
        ...[25, 15, 5, -5, -15, -25].map((z) => ({ x: 49.2, z, w: 6.4, d: 8.6, color: 'rgba(255, 179, 71, 0.78)' })),
        ...[12, 2, -8].map((z) => ({ x: 33.8, z, w: 6.4, d: 8.6, color: 'rgba(255, 179, 71, 0.78)' })),
        { x: 50, z: 35, w: 6.2, d: 6.2, color: '#f59e0b' },
        ...[25, 15, 5, -5, -15, -25].map((z) => ({ x: -49.2, z, w: 6.4, d: 8.6, color: 'rgba(94, 234, 212, 0.78)' })),
        ...[12, 2, -8].map((z) => ({ x: -33.8, z, w: 6.4, d: 8.6, color: 'rgba(94, 234, 212, 0.78)' }))
      ],
      landmarks: [
        { x: OSAKA_CASTLE_POS.x, z: OSAKA_CASTLE_POS.z, label: '오사카성 전망', kind: 'landmark', color: '#f59e0b' },
        { x: EBISUBASHI_POS.x, z: EBISUBASHI_POS.z, label: '에비스바시 · 도톤보리 운하', kind: 'landmark', color: '#06b6d4' },
        { x: DOTONBORI_DUNGEON_ENTRANCE.x, z: DOTONBORI_DUNGEON_ENTRANCE.z, label: '도톤보리 지하 던전', kind: 'dungeon', color: '#ff4d8d' },
        { x: ARCADE_ARCH_POS.x, z: ARCADE_ARCH_POS.z, label: '도톤보리 아케이드', kind: 'landmark', color: '#f97316' },
        { x: SHINSEKAI_POS.x, z: SHINSEKAI_POS.z, label: '신세카이 장장요코초', kind: 'landmark', color: '#ffb347' },
        { x: TSUTENKAKU_POS.x, z: TSUTENKAKU_POS.z, label: '츠텐카쿠 전망탑', kind: 'landmark', color: '#f59e0b' },
        { x: KUROMON_POS.x, z: KUROMON_POS.z, label: '구로몬 시장 골목', kind: 'landmark', color: '#5eead4' },
        { x: HOZENJI_POS.x, z: HOZENJI_POS.z, label: '호젠지 요코초', kind: 'landmark', color: '#4ade80' },
        { x: SANKAKU_POS.x, z: SANKAKU_POS.z, label: '아메리카무라 삼각공원', kind: 'landmark', color: '#f472b6' },
        ...portals.filter((p) => p.id !== 'enter_dotonbori_dungeon').map((p) => ({
          x: p.x, z: p.z,
          label: p.id === 'return_kyoto_hankyu' ? '교토행 한큐·게이한'
            : p.id === 'return_shibuya_station' ? '시부야 복귀역'
            : p.id === 'osaka_okinawa_airport' ? '오키나와 공항 카운터'
            : p.id === 'osaka_to_road_kaido' ? '옛 가도 입구'
            : p.id === 'osaka_to_road_port' ? '오키나와 항구길'
            : (p.subLabel || '포털'),
          kind: 'portal',
          color: p.id === 'return_kyoto_hankyu' ? '#9d174d' : '#2563eb'
        }))
      ],
      npcs: npcs.map((n) => ({
        x: n.x, z: n.z, name: n.name, role: n.role, done: !!n.done,
        color: n.done ? '#00d2c8' : (n.grade === 'C' ? '#ff4d8d' : '#ff7a2f')
      })),
      legend: [
        { label: '도톤보리 던전', color: '#ff4d8d' },
        { label: '역·항구 포털', color: '#2563eb' },
        { label: '오사카 명소', color: '#06b6d4' },
        { label: '미완료 NPC', color: '#ff7a2f' },
        { label: '완료 NPC', color: '#00d2c8' }
      ]
    };
  }

  window.ShibuyaOsaka = {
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
    DOTONBORI_DUNGEON_ENTRANCE,
    DOTONBORI_DUNGEON_RETURN,
    OKINAWA_AIRPORT_POS,
    KAIDO_ROAD_EXIT,
    PORT_ROAD_EXIT,
    spawnFor,
    // Hankyu/Keihan unlock quest APIs (also stub-testable)
    HANKYU_TICKET_LESSON,
    isOsakaUnlocked,
    getHankyuQuestStatus,
    completeHankyuUnlock,
    isActive: () => active,
    getStats: () => (buildStats ? { ...buildStats } : null),
    getMetadata: () => ({
      entrySpawn: { ...ENTRY_SPAWN },
      exitPortal: { ...STATION_EXIT_KYOTO },
      exitPortalShibuya: { ...STATION_EXIT_SHIBUYA },
      dotonboriDungeonEntrance: { ...DOTONBORI_DUNGEON_ENTRANCE },
      dotonboriDungeonReturn: { ...DOTONBORI_DUNGEON_RETURN },
      bounds: { minX: PLAY_MIN_X, maxX: PLAY_MAX_X, minZ: PLAY_MIN_Z, maxZ: PLAY_MAX_Z },
      landmarks: {
        arcadeArch: { ...ARCADE_ARCH_POS },
        ebisubashi: { ...EBISUBASHI_POS },
        canalBoat: { ...CANAL_BOAT_POS },
        neonWall: { ...NEON_WALL_POS },
        osakaCastle: { ...OSAKA_CASTLE_POS },
        shinsekai: { ...SHINSEKAI_POS },
        tsutenkaku: { ...TSUTENKAKU_POS },
        kuromon: { ...KUROMON_POS },
        hozenji: { ...HOZENJI_POS },
        sankaku: { ...SANKAKU_POS }
      },
      shops: OSAKA_SHOPS.map((s) => ({ id: s.id, signJa: s.signJa, signSub: s.signSub })),
      foodShopIds: ['os_takoyaki_shop', 'os_okonomiyaki_shop', 'os_kushikatsu_shop'],
      itemShopIds: ['os_market_shop'],
      clothingShopIds: ['os_fashion_shop'],
      dungeonImplemented: true,
      npcs: OSAKA_NPCS.map((n) => ({
        id: n.id, grade: n.grade, name: n.name, role: n.role, titleKo: n.titleKo,
        x: n.x, z: n.z,
        type: n.type, refId: n.refId, speakerMap: n.speakerMap || null,
        customLesson: n.customLesson || null
      })),
      hankyuQuestLesson: HANKYU_TICKET_LESSON,
      pedLines: OSAKA_PED_LINES.slice(),
      bumpLines: OSAKA_BUMP_LINES.slice()
    })
  };
})();
