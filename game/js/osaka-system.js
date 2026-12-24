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
//   - 12 Osaka NPCs (8 dedicated lessons: full Kansai-ben + standard Japanese comparison quizzes,
//     food ordering, bargaining expressions; 4 role-matched keigo lessons)
//   - 18 Osaka-only pedestrian lines + 4 bump lines (zero overlap with Shibuya/Harajuku/Asakusa/Kyoto)
//   - Hankyu/Keihan Kyoto -> Osaka Ticket Unlock Quest (切符/乗り換え/〜行き/準急/特急)
//   - Dedicated recorded Osaka voices (18 ped + 4 bump + 8 custom lessons + Hankyu/Keihan quest = 50 MP3s)
//   - 0 new GLB files, canvas textures <= 512px, instanced repeating props <= 245 draw calls
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const WORLD_HALF_X = 54;
  const WORLD_HALF_Z = 76;
  const PLAY_MIN_X = -26;
  const PLAY_MAX_X = 26;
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
    }
  };

  // 12 Osaka NPCs: 8 C-grade (dedicated Kansai-ben / food / bargaining lessons)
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

  // Canvas textures (strictly <= 512px)
  function makeNeonSignTexture(mainText, subText, bg, fg, border) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = bg || '#1d1028';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = border || '#ff4d8d';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.strokeStyle = fg || '#00d2c8';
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

    // West Market Alley floor (x = -25..-14, z = -16..24)
    ctx.fillStyle = '#524457';
    ctx.fillRect(toPx(-25), toPz(-16), toPx(-14) - toPx(-25), toPz(24) - toPz(-16));

    // Central Arcade Shopping Promenade (x = -6.4..6.4, z = -20..48)
    ctx.fillStyle = '#6e5c6b';
    ctx.fillRect(toPx(-6.4), toPz(-20), toPx(6.4) - toPx(-6.4), toPz(48) - toPz(-20));
    // Neon-accented center promenade tiles
    ctx.fillStyle = '#826d7d';
    ctx.fillRect(toPx(-3.0), toPz(-20), toPx(3.0) - toPx(-3.0), toPz(46) - toPz(-20));

    // Cross streets linking West Market & East Arcade / Dungeon Plaza
    ctx.fillStyle = '#625263';
    ctx.fillRect(toPx(-24), toPz(-20), toPx(24) - toPx(-24), toPz(-13) - toPz(-20));
    ctx.fillRect(toPx(-24), toPz(22), toPx(24) - toPx(-24), toPz(29) - toPz(22));

    // North Canal Bank Promenade (z = -46..-31)
    ctx.fillStyle = '#56475c';
    ctx.fillRect(toPx(-26), toPz(-46), toPx(26) - toPx(-26), toPz(-31) - toPz(-46));

    // Dotonbori Canal Water Channel (z = -31..-21, full width)
    ctx.fillStyle = '#0e4c5c';
    ctx.fillRect(0, toPz(-31), 512, toPz(-21) - toPz(-31));
    // Canal concrete embankments
    ctx.fillStyle = '#2b2436';
    ctx.fillRect(0, toPz(-31.6), 512, toPz(-30.6) - toPz(-31.6));
    ctx.fillRect(0, toPz(-21.4), 512, toPz(-20.4) - toPz(-21.4));

    // Ebisubashi-motif Bridge Deck across the canal (x = -5.4..5.4, z = -31.5..-20.5)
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

    minimapCanvas = cv;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 1. Osaka-Umeda Station Concourse & Dotonbori Arcade Entrance Arch
  function buildSouthPlaza(group, grad) {
    const maroonMat = new THREE.MeshToonMaterial({ color: 0x6b1d3a, gradientMap: grad });
    const tealMat = new THREE.MeshToonMaterial({ color: 0x00a8a0, gradientMap: grad });
    const darkMetalMat = new THREE.MeshToonMaterial({ color: 0x262233, gradientMap: grad });
    const creamMat = new THREE.MeshToonMaterial({ color: 0xf4ede4, gradientMap: grad });
    const neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff4d8d });
    const neonOrangeMat = new THREE.MeshBasicMaterial({ color: 0xff7a2f });
    const neonTealMat = new THREE.MeshBasicMaterial({ color: 0x00d2c8 });

    // --- Osaka Station Concourse Canopy (z = 49.0) ---
    const st = new THREE.Group();
    st.position.set(0, 0, 49.0);
    const stWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.4, 2.2), creamMat);
    stWall.position.y = 2.2;
    const stMaroon = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.56, 2.35), maroonMat);
    stMaroon.position.y = 4.1;
    const stTealBand = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.3, 2.35), tealMat);
    stTealBand.position.y = 3.55;
    const stRoof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.52, 3.6), darkMetalMat);
    stRoof.position.y = 4.65;
    const stSignTex = makeNeonSignTexture('大阪・梅田駅', '阪急・京阪(京都) / 新幹線(渋谷)', '#260b1d', '#fde047', '#00d2c8');
    const stSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 1.55),
      new THREE.MeshBasicMaterial({ map: stSignTex, side: THREE.DoubleSide })
    );
    stSign.position.set(0, 2.55, -1.18);
    stSign.rotation.y = Math.PI;
    st.add(stWall, stMaroon, stTealBand, stRoof, stSign);
    group.add(st);
    boxColliders.push({ minX: -6.2, maxX: 6.2, minZ: 47.6, maxZ: 50.8 });

    // --- Kansai Airport Okinawa Counter beside Osaka Station (Phase 5, 3 meshes) ---
    const airCounter = new THREE.Group();
    airCounter.position.set(OKINAWA_AIRPORT_POS.x, 0, OKINAWA_AIRPORT_POS.z);
    const counterBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.35, 0.9),
      new THREE.MeshToonMaterial({ color: 0x008b99, gradientMap: grad })
    );
    counterBody.position.y = 1.18;
    const counterSignTex = makeNeonSignTexture('沖縄行き 空港カウンター', 'KANSAI → NAHA · 搭乗手続き', '#0c2730', '#fde047', '#ff6b81');
    const counterSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.95),
      new THREE.MeshBasicMaterial({ map: counterSignTex, side: THREE.DoubleSide })
    );
    counterSign.position.set(0, 1.55, -0.48);
    counterSign.rotation.y = Math.PI;
    const counterPad = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.42, 20),
      new THREE.MeshBasicMaterial({ color: 0x00b8c8, side: THREE.DoubleSide })
    );
    counterPad.rotation.x = -Math.PI / 2;
    counterPad.position.set(0, 0.07, -1.25);
    airCounter.add(counterBody, counterSign, counterPad);
    group.add(airCounter);
    colliders.push({ x: OKINAWA_AIRPORT_POS.x, z: OKINAWA_AIRPORT_POS.z, r: 1.15 });

    // --- Dotonbori Shotengai Neon Entry Arch (道頓堀商店街, z = 25) ---
    const arch = new THREE.Group();
    arch.position.set(ARCADE_ARCH_POS.x, 0, ARCADE_ARCH_POS.z);
    const archDummy = new THREE.Object3D();
    const archCol = new THREE.Color();
    const archPostInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 6.2, 0.52), darkMetalMat, 2);
    const archStripInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 5.2, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 2);
    [-1, 1].forEach((side, i) => {
      archDummy.position.set(side * 6.0, 3.1, 0);
      archDummy.rotation.set(0, 0, 0);
      archDummy.scale.setScalar(1);
      archDummy.updateMatrix();
      archPostInst.setMatrixAt(i, archDummy.matrix);
      archStripInst.setMatrixAt(i, archDummy.matrix);
      archCol.setHex(side < 0 ? 0xff4d8d : 0x00d2c8);
      archStripInst.setColorAt(i, archCol);
      colliders.push({ x: side * 6.0, z: ARCADE_ARCH_POS.z, r: 0.62 });
    });
    archPostInst.instanceMatrix.needsUpdate = true;
    archStripInst.instanceMatrix.needsUpdate = true;
    if (archStripInst.instanceColor) archStripInst.instanceColor.needsUpdate = true;
    arch.add(archPostInst, archStripInst);
    const aBeam = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.72, 0.7), darkMetalMat);
    aBeam.position.set(0, 6.2, 0);
    const aNeonTop = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.22, 0.76), neonOrangeMat);
    aNeonTop.position.set(0, 6.62, 0);
    const aSignTex = makeNeonSignTexture('道頓堀・なにわ商店街', 'DOTONBORI ARCADE · まいど！', '#1f0b24', '#ff7a2f', '#ff4d8d');
    const aSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.45),
      new THREE.MeshBasicMaterial({ map: aSignTex, side: THREE.DoubleSide })
    );
    aSign.position.set(0, 5.25, 0.38);
    arch.add(aBeam, aNeonTop, aSign);
    group.add(arch);
  }

  // 2. Covered Shopping Arcade Street (6 virtual shops + skylight arches + neon lanterns — heavily instanced!)
  function buildArcadeStreet(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const n = OSAKA_SHOPS.length;

    const wallInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.4, 6.0, 8.6),
      new THREE.MeshToonMaterial({ color: 0x2f263b, gradientMap: grad }),
      n
    );
    const facadeInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.24, 5.6, 8.2),
      new THREE.MeshToonMaterial({ color: 0xf4ede4, gradientMap: grad }),
      n
    );
    const awningInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.5, 0.36, 8.4),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      n
    );
    const neonTrimInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.18, 0.22, 8.4),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      n
    );
    const roofInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.8, 0.52, 8.9),
      new THREE.MeshToonMaterial({ color: 0x1e1929, gradientMap: grad }),
      n
    );

    OSAKA_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);

      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(sh.x, 3.0, sh.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(frontX + faceDir * 0.08, 2.9, sh.z);
      dummy.updateMatrix();
      facadeInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, faceDir * -0.2);
      dummy.position.set(frontX + faceDir * 0.65, 3.15, sh.z);
      dummy.updateMatrix();
      awningInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.awningColor);
      awningInst.setColorAt(i, colTmp);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(frontX + faceDir * 0.22, 5.65, sh.z);
      dummy.updateMatrix();
      neonTrimInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.awningColor);
      neonTrimInst.setColorAt(i, colTmp);

      dummy.position.set(sh.x, 6.2, sh.z);
      dummy.updateMatrix();
      roofInst.setMatrixAt(i, dummy.matrix);

      // Virtual shop neon signboard (canvas <= 256x128)
      const sTex = makeNeonSignTexture(sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signBorder);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.45),
        new THREE.MeshBasicMaterial({ map: sTex })
      );
      sign.position.set(frontX + faceDir * 0.24, 4.45, sh.z);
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
    facadeInst.instanceMatrix.needsUpdate = true;
    awningInst.instanceMatrix.needsUpdate = true;
    neonTrimInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;
    if (neonTrimInst.instanceColor) neonTrimInst.instanceColor.needsUpdate = true;
    group.add(wallInst, facadeInst, awningInst, neonTrimInst, roofInst);

    // 9 Instanced Covered Arcade Skylight Ribs spanning the shopping street (2 draw calls!)
    const archZs = [];
    for (let z = 21; z >= -11; z -= 4) archZs.push(z);
    const ribInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(13.2, 0.28, 0.42),
      new THREE.MeshToonMaterial({ color: 0x3b2f4d, gradientMap: grad }),
      archZs.length
    );
    const ribGlowInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(12.2, 0.14, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      archZs.length
    );
    const ribPalette = [0xff4d8d, 0xff7a2f, 0x00d2c8];
    archZs.forEach((az, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(0, 7.6, az);
      dummy.updateMatrix();
      ribInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(0, 7.4, az);
      dummy.updateMatrix();
      ribGlowInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(ribPalette[i % ribPalette.length]);
      ribGlowInst.setColorAt(i, colTmp);
    });
    ribInst.instanceMatrix.needsUpdate = true;
    ribGlowInst.instanceMatrix.needsUpdate = true;
    if (ribGlowInst.instanceColor) ribGlowInst.instanceColor.needsUpdate = true;
    group.add(ribInst, ribGlowInst);

    // 18 Instanced Vibrant Osaka Chochin Lanterns along the street & west market alley (2 draw calls!)
    const lanternSpots = [];
    for (let z = 22; z >= -12; z -= 4.8) {
      lanternSpots.push([-5.7, z, 0xff4d8d]);
      lanternSpots.push([5.7, z, 0xff7a2f]);
    }
    for (let z = 14; z >= -8; z -= 7) {
      lanternSpots.push([-14.5, z, 0x00d2c8]);
    }
    const ln = lanternSpots.length;
    const lPostInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.08, 0.1, 3.2, 7),
      new THREE.MeshToonMaterial({ color: 0x262233, gradientMap: grad }),
      ln
    );
    const lGlowInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.32, 8, 7),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      ln
    );
    lanternSpots.forEach(([lx, lz, lcol], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 1.6, lz);
      dummy.updateMatrix();
      lPostInst.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(0.9, 1.35, 0.9);
      dummy.position.set(lx, 3.35, lz);
      dummy.updateMatrix();
      lGlowInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(lcol);
      lGlowInst.setColorAt(i, colTmp);
    });
    lPostInst.instanceMatrix.needsUpdate = true;
    lGlowInst.instanceMatrix.needsUpdate = true;
    if (lGlowInst.instanceColor) lGlowInst.instanceColor.needsUpdate = true;
    group.add(lPostInst, lGlowInst);

    // West Market Alley Stalls (5 instanced booths at x = -22.5, z = 14..-10)
    const marketZs = [14, 8, 2, -4, -10];
    const mBoothInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(3.8, 3.4, 4.8),
      new THREE.MeshToonMaterial({ color: 0x3b2a40, gradientMap: grad }),
      marketZs.length
    );
    const mCanopyInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(4.4, 0.32, 5.0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      marketZs.length
    );
    const marketCols = [0xff7a2f, 0x00d2c8, 0xff4d8d, 0xf59e0b, 0xec4899];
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
  }

  // 3. Dotonbori Canal, Ebisubashi-motif Bridge, Sightseeing Boat, Giant Neon Billboards & Osaka Castle Silhouette
  function buildCanalNeonAndCastle(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const railMat = new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad });
    const bridgeDeckMat = new THREE.MeshToonMaterial({ color: 0xd6c3b0, gradientMap: grad });
    const neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff4d8d });
    const neonTealMat = new THREE.MeshBasicMaterial({ color: 0x00d2c8 });
    const neonOrangeMat = new THREE.MeshBasicMaterial({ color: 0xff7a2f });

    // --- Ebisubashi-motif Bridge over Dotonbori Canal (x = -5.4..5.4, z = -31..-21) ---
    const bridge = new THREE.Group();
    bridge.position.set(EBISUBASHI_POS.x, 0, EBISUBASHI_POS.z);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.24, 11.2), bridgeDeckMat);
    deck.position.y = 0.12;
    const railInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 1.05, 11.2), railMat, 2);
    const railGlowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.16, 11.0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 2);
    [-1, 1].forEach((side, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(side * 5.25, 0.72, 0);
      dummy.updateMatrix();
      railInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(side * 5.25, 1.28, 0);
      dummy.updateMatrix();
      railGlowInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(side < 0 ? 0xff4d8d : 0x00d2c8);
      railGlowInst.setColorAt(i, colTmp);
    });
    railInst.instanceMatrix.needsUpdate = true;
    railGlowInst.instanceMatrix.needsUpdate = true;
    if (railGlowInst.instanceColor) railGlowInst.instanceColor.needsUpdate = true;
    bridge.add(deck, railInst, railGlowInst);
    group.add(bridge);

    // Canal bank colliders keep player out of canal water except across Ebisubashi bridge!
    boxColliders.push({ minX: -54, maxX: -5.3, minZ: -31.2, maxZ: -20.8 });
    boxColliders.push({ minX: 5.3, maxX: 54, minZ: -31.2, maxZ: -20.8 });

    // --- Canal Neon Reflections (1 instanced draw call, 24 shimmering bands!) ---
    const refCount = 24;
    const refInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(2.6, 0.48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
      refCount
    );
    const refColors = [0xff4d8d, 0xff7a2f, 0x00d2c8, 0xfde047];
    for (let i = 0; i < refCount; i++) {
      const rx = -24 + (i % 12) * 4.4 + ((i % 2) * 0.6);
      const rz = -29.2 + Math.floor(i / 12) * 5.2 + ((i % 3) - 1) * 0.7;
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(rx, 0.08, rz);
      dummy.updateMatrix();
      refInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(refColors[i % refColors.length]);
      refInst.setColorAt(i, colTmp);
    }
    refInst.instanceMatrix.needsUpdate = true;
    if (refInst.instanceColor) refInst.instanceColor.needsUpdate = true;
    group.add(refInst);

    // --- Dotonbori Canal Sightseeing Boat (とんぼり遊覧船) ---
    canalBoat = new THREE.Group();
    canalBoat.position.set(CANAL_BOAT_POS.x, 0.22, CANAL_BOAT_POS.z);
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.65, 2.2),
      new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad })
    );
    hull.position.y = 0.25;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.2, 2.26), neonOrangeMat);
    stripe.position.y = 0.42;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.18, 2.0),
      new THREE.MeshToonMaterial({ color: 0x00a8a0, gradientMap: grad })
    );
    canopy.position.y = 1.65;
    canalBoat.add(hull, stripe, canopy);
    group.add(canalBoat);

    // --- Original-Motif Giant Neon Billboard Skyline on North Bank (z = -33.2) ---
    const boardBackMat = new THREE.MeshToonMaterial({ color: 0x181326, gradientMap: grad });
    // Centerpiece: Original Kotoba Dash Runner Billboard (facing south toward bridge)
    const centerBoard = new THREE.Group();
    centerBoard.position.set(NEON_WALL_POS.x, 0, NEON_WALL_POS.z - 12.5);
    const cFrame = new THREE.Mesh(new THREE.BoxGeometry(8.2, 8.6, 0.9), boardBackMat);
    cFrame.position.y = 6.2;
    const cFace = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 7.6),
      new THREE.MeshBasicMaterial({ map: makeKotobaRunnerBillboardTexture() })
    );
    cFace.position.set(0, 6.2, 0.5);
    centerBoard.add(cFrame, cFace);
    group.add(centerBoard);

    // Flanking Fictional Neon Signs on North Bank (zero real brands/characters!)
    const flankSpecs = [
      { x: -13.5, z: -45.5, y: 5.8, w: 7.4, h: 4.2, main: 'まんぷくタコ堂', sub: 'ほな食べよ · たこ焼き', bg: '#2b0d1f', fg: '#ff7a2f', b: '#ff4d8d' },
      { x: 13.5, z: -45.5, y: 5.8, w: 7.4, h: 4.2, main: '笑福お好み鉄板', sub: 'めっちゃ旨いやん！', bg: '#0c2329', fg: '#fde047', b: '#00d2c8' },
      { x: -21.5, z: -34.5, y: 5.2, w: 6.4, h: 3.6, main: 'おおきに市場', sub: 'まけてや！名物横丁', bg: '#26140c', fg: '#5eead4', b: '#ff7a2f' },
      { x: 21.5, z: -34.5, y: 5.2, w: 6.4, h: 3.6, main: '道頓堀ネオン座', sub: 'なんでやねん！漫才', bg: '#260b24', fg: '#f472b6', b: '#00d2c8' }
    ];
    const flankBackInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.8), boardBackMat, flankSpecs.length);
    flankSpecs.forEach((fs, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(fs.w + 0.4, fs.h + 0.4, 1);
      dummy.position.set(fs.x, fs.y, fs.z);
      dummy.updateMatrix();
      flankBackInst.setMatrixAt(i, dummy.matrix);
      const fFace = new THREE.Mesh(
        new THREE.PlaneGeometry(fs.w, fs.h),
        new THREE.MeshBasicMaterial({ map: makeNeonSignTexture(fs.main, fs.sub, fs.bg, fs.fg, fs.b) })
      );
      fFace.position.set(fs.x, fs.y, fs.z + 0.44);
      group.add(fFace);
    });
    flankBackInst.instanceMatrix.needsUpdate = true;
    group.add(flankBackInst);

    // --- Distant Osaka Castle Tenshukaku Silhouette (z = -61, north horizon landmark) ---
    const castle = new THREE.Group();
    castle.position.set(OSAKA_CASTLE_POS.x, 0, OSAKA_CASTLE_POS.z);
    const stoneBaseMat = new THREE.MeshToonMaterial({ color: 0x64748b, gradientMap: grad });
    const castleWallMat = new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad });
    const copperRoofMat = new THREE.MeshToonMaterial({ color: 0x2d8a7e, gradientMap: grad });
    const goldTrimMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(19, 6.2, 14), stoneBaseMat);
    baseWall.position.y = 3.1;
    const wallTiersInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), castleWallMat, 3);
    [[14.5, 4.2, 11, 8.2], [11.0, 3.8, 8.6, 13.0], [7.6, 3.6, 6.2, 17.5]].forEach(([w, h, d, y], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w, h, d);
      dummy.position.set(0, y, 0);
      dummy.updateMatrix();
      wallTiersInst.setMatrixAt(i, dummy.matrix);
    });
    wallTiersInst.instanceMatrix.needsUpdate = true;
    const roofTiersInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), copperRoofMat, 2);
    [[17.2, 1.1, 13.4, 10.6], [13.6, 1.0, 10.8, 15.2]].forEach(([w, h, d, y], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w, h, d);
      dummy.position.set(0, y, 0);
      dummy.updateMatrix();
      roofTiersInst.setMatrixAt(i, dummy.matrix);
    });
    roofTiersInst.instanceMatrix.needsUpdate = true;
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.55, 6.5), goldTrimMat);
    goldBand.position.y = 18.6;
    const topRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.4, 4), copperRoofMat);
    topRoof.rotation.y = Math.PI / 4;
    topRoof.position.y = 21.0;
    const shachiInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.45, 1.4, 5), goldTrimMat, 2);
    [-1.6, 1.6].forEach((sx, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(sx, 22.8, 0);
      dummy.updateMatrix();
      shachiInst.setMatrixAt(i, dummy.matrix);
    });
    shachiInst.instanceMatrix.needsUpdate = true;
    castle.add(baseWall, wallTiersInst, roofTiersInst, goldBand, topRoof, shachiInst);
    group.add(castle);

    // Instanced urban background skyline towers flanking the distant horizon (1 draw call!)
    const bgTowers = [
      [-32, -48, 8, 18, 8], [-22, -55, 9, 22, 8], [22, -55, 9, 21, 8], [32, -48, 8, 17, 8],
      [-34, 8, 8, 15, 12], [34, 8, 8, 16, 12], [-34, -14, 8, 17, 10], [34, -14, 8, 15, 10]
    ];
    const bgInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshToonMaterial({ color: 0x261f38, gradientMap: grad }),
      bgTowers.length
    );
    bgTowers.forEach(([tx, tz, tw, th, td], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(tw, th, td);
      dummy.position.set(tx, th / 2, tz);
      dummy.updateMatrix();
      bgInst.setMatrixAt(i, dummy.matrix);
    });
    bgInst.instanceMatrix.needsUpdate = true;
    group.add(bgInst);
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
      hachimaki: new THREE.TorusGeometry(0.29, 0.045, 6, 14),
      bun: new THREE.SphereGeometry(0.14, 7, 6),
      glasses: new THREE.BoxGeometry(0.38, 0.1, 0.08),
      ring: new THREE.RingGeometry(0.75, 0.94, 20),
      gem: new THREE.OctahedronGeometry(0.18, 0)
    };
    return CHAR_GEO;
  }

  function buildOsakaNpcMesh(def, done) {
    const G = getCharGeo();
    const root = new THREE.Group();
    root.position.set(def.x, 0, def.z);
    root.rotation.y = def.yaw || 0;
    root.add(Toon.makeContactShadow(0.65, 0.65));

    const outfitMat = Toon.toonMat(def.outfit || 0xff4d8d);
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
      const apron = new THREE.Mesh(G.apron, Toon.toonMat(def.apronColor || 0xf97316));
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
      const cap = new THREE.Mesh(G.cap, Toon.toonMat(0x0f172a));
      cap.position.y = 0.27;
      headGroup.add(cap);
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

    const ringColor = done ? 0x00d2c8 : (def.grade === 'C' ? 0xff4d8d : 0xff7a2f);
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
      { ax: -2.0, az: 22, bx: -2.0, bz: -16, outfit: 0xff4d8d, hair: 0x1c1917, speed: 1.32 },
      { ax: 2.0, az: -16, bx: 2.0, bz: 22, outfit: 0xff7a2f, hair: 0x292524, speed: 1.28 },
      { ax: -1.2, az: -18, bx: -1.2, bz: -36, outfit: 0x00d2c8, hair: 0x1f1924, speed: 1.24 },
      { ax: 1.2, az: -36, bx: 1.2, bz: -18, outfit: 0xf59e0b, hair: 0x3b271c, speed: 1.3 },
      { ax: -3.4, az: 33, bx: 3.4, bz: 33, outfit: 0xec4899, hair: 0x7e22ce, speed: 1.22 },
      { ax: -17.5, az: 16, bx: -17.5, bz: -12, outfit: 0x0d9488, hair: 0x292524, speed: 1.2 },
      { ax: -10.5, az: -36, bx: 10.5, bz: -36, outfit: 0xf97316, hair: 0x1e293b, speed: 1.26 },
      { ax: -6.5, az: 26, bx: 6.5, bz: 26, outfit: 0x38bdf8, hair: 0x1c1917, speed: 1.25 }
    ];
    const legMat = Toon.toonMat(0x1e293b);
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
    canalBoat = null;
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

    // 2. South Station & Arcade Arch, Shopping Arcade & Market Alley, Canal + Neon Wall + Osaka Castle
    buildSouthPlaza(group, grad);
    buildArcadeStreet(group, grad);
    buildCanalNeonAndCastle(group, grad);

    // 3. Drifting neon pink/teal/orange festival sparkles (84 particles <= 110 budget)
    const pCount = 84;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 52;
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

    // 6. 12 Osaka NPCs
    npcs = OSAKA_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const model = buildOsakaNpcMesh(def, done);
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

    // 7. 8 Strolling Osaka Pedestrians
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

  function refreshCompletionStates(study) {
    for (const n of npcs) {
      const done = isNpcDone(n, study);
      n.done = done;
      const col = done ? 0x00d2c8 : (n.grade === 'C' ? 0xff4d8d : 0xff7a2f);
      if (n.model && n.model.ringMat) n.model.ringMat.color.setHex(col);
      if (n.model && n.model.gemMat) n.model.gemMat.color.setHex(col);
      if (n.labelEl) {
        n.labelEl.classList.toggle('done', done);
        n.labelEl.innerHTML = `<span class="nb-name">${n.name} (${n.role})${done ? ' ✓' : ''}</span><span class="nb-title">${n.titleKo}</span>`;
      }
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

    // 12 NPC dots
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

    // 3. 12 Osaka NPCs idle animation, wave, and label projection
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

    // 4. Strolling Osaka pedestrians + dedicated Kansai-ben speech bubbles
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
      titleKo: '오사카 도톤보리 지도',
      subtitleKo: '에비스바시 · 도톤보리 운하 · 아케이드 상점가 · 지하 던전',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#393245',
      rects: OSAKA_SHOPS.map((sh) => ({
        x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(255, 77, 141, 0.75)'
      })),
      landmarks: [
        { x: OSAKA_CASTLE_POS.x, z: OSAKA_CASTLE_POS.z, label: '오사카성 전망', kind: 'landmark', color: '#f59e0b' },
        { x: EBISUBASHI_POS.x, z: EBISUBASHI_POS.z, label: '에비스바시 · 도톤보리 운하', kind: 'landmark', color: '#06b6d4' },
        { x: DOTONBORI_DUNGEON_ENTRANCE.x, z: DOTONBORI_DUNGEON_ENTRANCE.z, label: '도톤보리 지하 던전', kind: 'dungeon', color: '#ff4d8d' },
        { x: ARCADE_ARCH_POS.x, z: ARCADE_ARCH_POS.z, label: '도톤보리 아케이드', kind: 'landmark', color: '#f97316' },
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
        osakaCastle: { ...OSAKA_CASTLE_POS }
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
