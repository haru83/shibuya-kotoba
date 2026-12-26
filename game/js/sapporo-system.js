// Phase 6: Sapporo Odori Snow Festival & Susukino Winter Village (삿포로 마을 · city:sapporo)
// Lazy-loaded via KotobaZones + KotobaLazy when unlocking/entering zone 'sapporo'.
// Features:
//   - Landmarks: New Chitose Airport arrival gate, Odori Park Snow Festival (4 procedural
//     snow sculptures: Snow Castle, Giant Shiba, Hokkaido Fish Owl, Ice Swan), Sapporo TV
//     Tower silhouette with illuminated clock, Susukino Neon Street (6 virtual shops, zero
//     real store signs), Ramen Alley (Miso Ramen), Jingisukan diner, Sapporo Clock Tower
//     motif, instanced snow-laden pines & warm snow lanterns (雪灯籠), falling snow particles
//     (<= 110 budget), Snow Trail road exit (road_sapporo_snow), and 15F Ice Cave dungeon entrance
//   - Snow white / ice blue / warm lantern palette (distinct from all earlier zones)
//   - Shop category compliance (cycle 305): food shops (sp_miso_ramen_shop / sp_jingisukan_shop)
//     for food buffs, sp_snow_market_shop for items/craft/sell, sp_winter_wear_shop for clothing
//   - Cycle 376: east Nijo seafood market street (giant snow-crab plaza,
//     Moiwa viewpoint deck, tram crossing) — playable x to 56
//   - 15 Sapporo NPCs (11 dedicated lessons: winter & weather expressions, advanced food ordering,
//     Hokkaido dialect taste なまら/しばれる/したっけ/なげる/めんこい/そだねー + standard
//     Japanese contrast quizzes; 4 role-matched keigo lessons)
//   - 18 Sapporo-only pedestrian lines + 4 bump lines (zero overlap with all earlier zones,
//     cycle 317 unified speech bubbles)
//   - Airport Counter Flight Ticket Unlock Quest (新千歳/雪まつり/欠航/遅延/防寒着/搭乗口)
//   - Dedicated recorded Sapporo voices (18 ped + 4 bump + 8 custom lessons + Airport flight quest = 50 MP3s)
//   - 0 new GLB files, canvas textures <= 512px, instanced repeating props <= 255 draw calls
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const WORLD_HALF_X = 70; // cycle 376: Nijo east expansion
  const WORLD_HALF_Z = 76;
  const PLAY_MIN_X = -56; // cycle 490: Tanukikoji west expansion
  const PLAY_MAX_X = 56; // cycle 376
  const PLAY_MIN_Z = -40;
  const PLAY_MAX_Z = 50;

  const AIRPORT_EXIT_OKINAWA = { x: -4.2, z: 46 };
  const AIRPORT_EXIT_SHIBUYA = { x: 4.2, z: 46 };
  const SNOW_ROAD_EXIT = { x: -12.2, z: -26.8 };
  const SNOW_ROAD_RETURN_SPAWN = { x: -12.2, z: -21.8, yaw: 0 };
  const ENTRY_SPAWN = { x: 0, z: 40, yaw: Math.PI };
  // 15F Ice Cave / Snow Underground Corridor dungeon entrance (east snow plaza)
  const ICE_DUNGEON_ENTRANCE = { x: 12.2, z: -26.8 };
  const ICE_DUNGEON_RETURN = { x: 12.2, z: -21.8, yaw: 0 };

  function spawnFor(from) {
    if (from === 'dungeon' || from === 'sapporo' || from === 'ice') {
      return { x: ICE_DUNGEON_RETURN.x, z: ICE_DUNGEON_RETURN.z, yaw: ICE_DUNGEON_RETURN.yaw };
    }
    if (from === 'road_sapporo_snow') {
      return { x: SNOW_ROAD_RETURN_SPAWN.x, z: SNOW_ROAD_RETURN_SPAWN.z, yaw: SNOW_ROAD_RETURN_SPAWN.yaw };
    }
    return { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: ENTRY_SPAWN.yaw };
  }

  // Landmark reference coordinates
  const ODORI_ARCH_POS = { x: 0, z: 25 };
  const TV_TOWER_POS = { x: 0, z: -34 };
  const CLOCK_TOWER_POS = { x: -19.5, z: 4 };
  const SNOW_SCULPTURE_CASTLE = { x: -14.5, z: 28.5 };
  const SNOW_SCULPTURE_SHIBA = { x: 14.5, z: 28.5 };
  const SNOW_SCULPTURE_OWL = { x: -15.5, z: -16.5 };
  const SNOW_SCULPTURE_SWAN = { x: 15.5, z: -16.5 };
  const NIJO_POS = { x: 41, z: 4 };
  const SNOW_CRAB_POS = { x: 50, z: 35 };
  const MOIWA_DECK_POS = { x: 44, z: -31 };
  const TANUKI_POS = { x: -41, z: 4 }; // cycle 490
  const TANUKI_SNOW_POS = { x: -50, z: 35 }; // cycle 490
  const NAKAJIMA_POS = { x: -47, z: -32 }; // cycle 490

  // Shop counter positions (cycle 305 physical shop commerce)
  const RAMEN_COUNTER_POS = { x: -5.8, z: 17.0 };
  const JINGISUKAN_COUNTER_POS = { x: -5.8, z: 5.0 };
  const WINTER_WEAR_COUNTER_POS = { x: -5.8, z: -7.0 };
  const MARKET_COUNTER_POS = { x: 5.8, z: 17.0 };

  // 18 Dedicated Sapporo-only pedestrian chat lines (zero overlap with
  // Shibuya, Harajuku, Asakusa, Kyoto, Osaka, or Okinawa pools).
  const SAPPORO_PED_LINES = [
    {
      id: 'sp_ped_01',
      jp: '大通公園の雪まつり、白い雪像がライトアップされてなまら綺麗だね！',
      pronunciation: 'おおどおりこうえんのゆきまつり、しろいせつぞうがライトアップされてなまらきれいだね！',
      ko: '오도리 공원 눈 축제, 하얀 눈 조각이 조명 받아서 엄청 예쁘네!',
      audio: 'assets/audio/sapporo/sp_ped_01.mp3'
    },
    {
      id: 'sp_ped_02',
      jp: '今日は冷え込んでしばれるねえ！手袋とマフラーを忘れずにね！',
      pronunciation: 'きょうはひえこんでしばれるねえ！てぶくろとマフラーをわすれずにね！',
      ko: '오늘은 기온이 뚝 떨어져서 몹시 춥네! 장갑이랑 목도리 잊지 마!',
      audio: 'assets/audio/sapporo/sp_ped_02.mp3'
    },
    {
      id: 'sp_ped_03',
      jp: 'さっぽろテレビ塔の時計、雪景色の中で温かく光っているよ！',
      pronunciation: 'さっぽろテレビとうのとけい、ゆきげしきのなかであたたかくひかっているよ！',
      ko: '삿포로 TV타워 시계가 설경 속에서 따뜻하게 빛나고 있어!',
      audio: 'assets/audio/sapporo/sp_ped_03.mp3'
    },
    {
      id: 'sp_ped_04',
      jp: '時計台モチーフの白い木造館、赤い屋根に雪が積もって絵みたいだね！',
      pronunciation: 'とけいだいモチーフのしろいもくぞうかん、あかいやねにゆきがつもってえみたいだね！',
      ko: '시계탑 모티프 하얀 목조관, 빨간 지붕에 눈이 쌓여서 그림 같네!',
      audio: 'assets/audio/sapporo/sp_ped_04.mp3'
    },
    {
      id: 'sp_ped_05',
      jp: 'ススキノのネオン街、寒い夜でも灯りがにぎやかでワクワクするよ！',
      pronunciation: 'ススキノのネオンがい、さむいよるでもあかりがにぎやかでワクワクするよ！',
      ko: '스스키노 네온 거리, 추운 밤에도 불빛이 활기차서 설레네!',
      audio: 'assets/audio/sapporo/sp_ped_05.mp3'
    },
    {
      id: 'sp_ped_06',
      jp: 'ラーメン横丁の味噌ラーメン、バターとコーンをのせると最高だよ！',
      pronunciation: 'ラーメンよこちょうのみそラーメン、バターとコーンをのせるとさいこうだよ！',
      ko: '라멘 골목의 미소라멘, 버터랑 옥수수를 올리면 최고야!',
      audio: 'assets/audio/sapporo/sp_ped_06.mp3'
    },
    {
      id: 'sp_ped_07',
      jp: 'ジンギスカンの香ばしい匂いがしてきて、お腹が鳴っちゃったよ！',
      pronunciation: 'ジンギスカンのこうばしいにおいがしてきて、おなかがなっちゃったよ！',
      ko: '징기스칸의 고소한 냄새가 풍겨 와서 배에서 꼬르륵 소리가 났어!',
      audio: 'assets/audio/sapporo/sp_ped_07.mp3'
    },
    {
      id: 'sp_ped_08',
      jp: '大きな柴犬の雪像、なまらめんこいから記念写真を撮っていこう！',
      pronunciation: 'おおきなしばいぬのせつぞう、なまらめんこいからきねんしゃしんをとっていこう！',
      ko: '커다란 시바견 눈 조각이 너무 귀여우니까 기념사진 찍고 가자!',
      audio: 'assets/audio/sapporo/sp_ped_08.mp3'
    },
    {
      id: 'sp_ped_09',
      jp: '新千歳空港から無事に来られてよかった！雪の遅延もなかったよ！',
      pronunciation: 'しんちとせくうこうからぶじにこられてよかった！ゆきのちえんもなかったよ！',
      ko: '신치토세 공항에서 무사히 도착해서 다행이야! 폭설 지연도 없었어!',
      audio: 'assets/audio/sapporo/sp_ped_09.mp3'
    },
    {
      id: 'sp_ped_10',
      jp: 'パウダースノーのゲレンデでスキーを滑ったあとの温泉、格別だよ！',
      pronunciation: 'パウダースノーのゲレンデでスキーをすべったあとのおんせん、かくべつだよ！',
      ko: '파우더 스노우 슬로프에서 스키 탄 뒤에 들어가는 온천은 정말 각별해!',
      audio: 'assets/audio/sapporo/sp_ped_10.mp3'
    },
    {
      id: 'sp_ped_11',
      jp: '雪見露天風呂に浸かると、冷えた体の芯までぽかぽか温まるね！',
      pronunciation: 'ゆきみろてんぶろにつかると、ひえたからだのしんまでぽかぽかあたたまるね！',
      ko: '눈 구경 노천온천에 몸을 담그면 식은 몸 속까지 따끈따끈해지네!',
      audio: 'assets/audio/sapporo/sp_ped_11.mp3'
    },
    {
      id: 'sp_ped_12',
      jp: '路面凍結で滑りやすいから、ペンギン歩きでゆっくり進もうね！',
      pronunciation: 'ろめんとうけつですべりやすいから、ペンギンあるきでゆっくりすすもうね！',
      ko: '도로 결빙으로 미끄러우니까 펭귄 걸음으로 천천히 걷자!',
      audio: 'assets/audio/sapporo/sp_ped_12.mp3'
    },
    {
      id: 'sp_ped_13',
      jp: '雪灯籠のオレンジ色の明かり、氷の青さとすごくよく似合うよ！',
      pronunciation: 'ゆきどうろうのオレンジいろのあかり、こおりのあおさとすごくよくにあうよ！',
      ko: '눈 등롱의 주황빛 불빛이 얼음의 푸른빛과 정말 잘 어울려!',
      audio: 'assets/audio/sapporo/sp_ped_13.mp3'
    },
    {
      id: 'sp_ped_14',
      jp: '二条風の市場で甘いとうもろこしと蟹をお土産に買っていこうかな！',
      pronunciation: 'にじょうふうのいちばであまいとうもろこしとかにをおみやげにかっていこうかな！',
      ko: '니조풍 시장에서 달콤한 옥수수랑 게를 선물로 사 갈까!',
      audio: 'assets/audio/sapporo/sp_ped_14.mp3'
    },
    {
      id: 'sp_ped_15',
      jp: '北海道の白い雪原、歩くたびにキュッキュッと雪が鳴る音が好きだよ！',
      pronunciation: 'ほっかいどうのしろいせつげん、あるくたびにキュッキュッとゆきがなるおとがすきだよ！',
      ko: '홋카이도의 하얀 설원, 걸을 때마다 뽀드득 눈 밟는 소리가 좋아!',
      audio: 'assets/audio/sapporo/sp_ped_15.mp3'
    },
    {
      id: 'sp_ped_16',
      jp: '東の広場の奥に、青く輝く氷雪地下回廊の入り口があるみたいだよ！',
      pronunciation: 'ひがしのひろばのおくに、あおくかがやくひょうせつちかかいろうのいりぐちがあるみたいだよ！',
      ko: '동쪽 광장 안쪽에 푸르게 빛나는 빙설 지하 회랑 입구가 있는 것 같아!',
      audio: 'assets/audio/sapporo/sp_ped_16.mp3'
    },
    {
      id: 'sp_ped_17',
      jp: '寒い日は熱いスープカレーや味噌ラーメンを食べるのが一番だね！',
      pronunciation: 'さむいひはあついスープカレーやみそラーメンをたべるのがいちばんだね！',
      ko: '추운 날에는 뜨거운 수프 카레나 미소라멘을 먹는 게 최고지!',
      audio: 'assets/audio/sapporo/sp_ped_17.mp3'
    },
    {
      id: 'sp_ped_18',
      jp: 'したっけ、また明日の雪まつり会場で会おうね！温かくして帰ってね！',
      pronunciation: 'したっけ、またあしたのゆきまつりかいじょうであおうね！あたたかくしてかえってね！',
      ko: '그럼 내일 눈 축제 행사장에서 또 만나자! 따뜻하게 입고 들어가!',
      audio: 'assets/audio/sapporo/sp_ped_18.mp3'
    }
  ];

  // 4 Sapporo-only pedestrian bump lines (zero overlap with all earlier zones).
  const SAPPORO_BUMP_LINES = [
    {
      id: 'sp_bump_01',
      jp: 'うわっ、ごめんね！氷の道でつるっと滑っちゃったよ！',
      pronunciation: 'うわっ、ごめんね！こおりのみちでつるっとすべっちゃったよ！',
      ko: '으악, 미안해! 빙판길에서 쭈르륵 미끄러져 버렸어!',
      audio: 'assets/audio/sapporo/sp_bump_01.mp3'
    },
    {
      id: 'sp_bump_02',
      jp: 'おっと失礼！大きな雪像を見上げていて気づかなかったよ！',
      pronunciation: 'おっとしつれい！おおきなせつぞうをみあげていてきづかなかったよ！',
      ko: '어이쿠 실례했어요! 큰 눈 조각을 올려다보느라 못 봤네요!',
      audio: 'assets/audio/sapporo/sp_bump_02.mp3'
    },
    {
      id: 'sp_bump_03',
      jp: 'すみません！吹雪でフードを深くかぶっていてぶつかっちゃいました！',
      pronunciation: 'すみません！ふぶきでフードをふかくかぶっていてぶつかっちゃいました！',
      ko: '죄송해요! 눈보라 때문에 모자를 푹 눌러쓰고 있어서 부딪혔네요!',
      audio: 'assets/audio/sapporo/sp_bump_03.mp3'
    },
    {
      id: 'sp_bump_04',
      jp: 'あっ、ごめんなさい！厚手のスノーブーツが雪に取られちゃったよ！',
      pronunciation: 'あっ、ごめんなさい！あつでのスノーブーツがゆきにとられちゃったよ！',
      ko: '앗, 죄송해요! 두꺼운 방한 부츠가 눈에 걸려 버렸네요!',
      audio: 'assets/audio/sapporo/sp_bump_04.mp3'
    }
  ];

  // Airport Counter Flight Ticket Unlock Quest Lesson (Okinawa Naha / Haneda -> Sapporo New Chitose)
  // Covers required winter aviation terms: 新千歳, 雪まつり, 欠航, 遅延, 防寒着, 搭乗口.
  // 4 turns + 2 quizzes.
  const FLIGHT_TICKET_LESSON = {
    id: 'sp_quest_flight_ticket',
    completionKind: 'zoneLessons',
    title: '공항 카운터: 삿포로행 비행기 표 사기 · 겨울 항공 수속',
    category: 'hospitality',
    level: 2,
    audioFiles: [
      'assets/audio/sapporo/sp_quest_flight_ticket_t1.mp3',
      'assets/audio/sapporo/sp_quest_flight_ticket_t2.mp3',
      'assets/audio/sapporo/sp_quest_flight_ticket_t3.mp3',
      'assets/audio/sapporo/sp_quest_flight_ticket_t4.mp3'
    ],
    dialogue: [
      {
        speaker: '승객',
        text: 'すみません、札幌の新千歳空港行きにチェックインしたいのですが、大雪で欠航や遅延はありますか？',
        pronunciation: 'すみません、さっぽろのしんちとせくうこうゆきにチェックインしたいのですが、おおゆきでけっこうやちえんはありますか？',
        translation: '실례합니다, 삿포로 신치토세 공항행 체크인을 하고 싶은데, 폭설로 결항이나 지연이 있나요?'
      },
      {
        speaker: '공항 카운터 직원',
        text: 'ご安心ください。ただいま除雪作業が完了しまして、欠航はなく十分ほどの遅延のみでございます。',
        pronunciation: 'ごあんしんください。ただいまじょせつさぎょうがかんりょうしまして、けっこうはなくじゅっぷんほどのちえんのみでございます。',
        translation: '안심하세요. 방금 제설 작업이 완료되어 결항은 없고 10분 정도의 지연만 있습니다.'
      },
      {
        speaker: '승객',
        text: 'よかったです！大通公園の雪まつりが楽しみなんです。厚手の防寒着は機内に持ち込めますか？',
        pronunciation: 'よかったです！おおどおりこうえんのゆきまつりがたのしみなんです。あつでのぼうかんぎはきないにもちこめますか？',
        translation: '다행이에요! 오도리 공원 눈 축제가 정말 기대돼요. 두꺼운 방한복은 기내에 반입할 수 있나요?'
      },
      {
        speaker: '공항 카운터 직원',
        text: 'はい、防寒着はそのままお持ち込みいただけます。九番搭乗口へお進みください。冬の札幌をお楽しみください！',
        pronunciation: 'はい、ぼうかんぎはそのままおもちこみいただけます。きゅうばんとうじょうぐちへおすすみください。ふゆのさっぽろをおたのしみください！',
        translation: '네, 방한복은 그대로 기내에 들고 타실 수 있습니다. 9번 탑승구로 이동해 주세요. 겨울 삿포로 즐겁게 다녀오세요!'
      }
    ],
    grammarPoints: [
      {
        rule: '겨울 항공 필수 어휘: 新千歳 (しんちとせ) · 欠航 (けっこう) · 遅延 (ちえん)',
        explanation: '삿포로 관문 공항은 「新千歳空港(신치토세 공항)」입니다. 눈보라나 악천후로 비행기가 취소되는 것을 「欠航(결항)」, 출발이 늦어지는 것을 「遅延(지연)」이라고 합니다.'
      },
      {
        rule: '겨울 여행 준비 표현: 雪まつり (ゆきまつり) · 防寒着 (ぼうかんぎ) · 機内持ち込み',
        explanation: '삿포로 대표 겨울 축제는 「雪まつり(눈 축제)」, 추위를 막는 옷은 「防寒着(방한복)」입니다. 비행기 객실에 직접 들고 타는 것은 「機内に持ち込む(기내에 반입하다)」라고 합니다.'
      }
    ],
    vocab: [
      { word: '新千歳', reading: 'しんちとせ', meaning: '신치토세 (삿포로 관문 공항)' },
      { word: '雪まつり', reading: 'ゆきまつり', meaning: '눈 축제 (삿포로 겨울 축제)' },
      { word: '欠航', reading: 'けっこう', meaning: '결항 (운항 취소)' },
      { word: '遅延', reading: 'ちえん', meaning: '지연 (출발·도착 늦어짐)' },
      { word: '防寒着', reading: 'ぼうかんぎ', meaning: '방한복 (겨울 외투)' },
      { word: '除雪', reading: 'じょせつ', meaning: '제설 (눈 치우기)' }
    ],
    quiz: [
      {
        question: '폭설 등 악천후로 항공편이 아예 취소되는 것을 뜻하는 일본어 단어는?',
        options: ['欠航', '遅延', '除雪', '防寒着'],
        answer: '欠航',
        explanation: '「欠航(けっこう)」은 비행기나 배의 운항 취소를, 「遅延(ちえん)」은 출발·도착 지연을 뜻합니다.\n주요 단어\n・欠航(けっこう): 결항\n・遅延(ちえん): 지연\n・新千歳(しんちとせ): 신치토세'
      },
      {
        question: '삿포로의 관문 공항 이름과 대표 겨울 축제가 올바르게 짝지어진 것은?',
        options: [
          '新千歳空港 · 雪まつり',
          '那覇空港 · 島唄',
          '関西空港 · 祇園祭',
          '羽田空港 · 雷門'
        ],
        answer: '新千歳空港 · 雪まつり',
        explanation: '삿포로의 관문 공항은 「新千歳空港(しんちとせくうこう)」, 대표 겨울 행사는 오도리 공원의 「雪まつり(ゆきまつり)」입니다.\n주요 단어\n・新千歳(しんちとせ): 신치토세\n・雪まつり(ゆきまつり): 눈 축제\n・防寒着(ぼうかんぎ): 방한복'
      }
    ]
  };

  // 8 Dedicated Sapporo Custom Lessons:
  // Winter & weather expressions, advanced food ordering, snow festival & winter shopping,
  // and Hokkaido dialect taste (なまら, しばれる, したっけ, なげる, めんこい, そだねー)
  // + standard Japanese contrast quizzes (표준어 대조 퀴즈).
  const CUSTOM_LESSONS = {
    sp_lesson_sculptor_namara: {
      id: 'sp_lesson_sculptor_namara',
      completionKind: 'zoneLessons',
      title: '오도리 눈 축제: 눈 조각 감상과 방언 「なまら」',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_sculptor_namara_t1.mp3',
        'assets/audio/sapporo/sp_lesson_sculptor_namara_t2.mp3',
        'assets/audio/sapporo/sp_lesson_sculptor_namara_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '눈 조각가',
          text: 'ようこそ大通公園へ！この大きな雪の城、みんなで一週間かけて彫り上げたんだ！',
          pronunciation: 'ようこそおおどおりこうえんへ！このおおきなゆきのしろ、みんなでいっしゅうかんかけてほりあげたんだ！',
          translation: '오도리 공원에 어서 오세요! 이 거대한 눈성은 다 같이 일주일에 걸쳐 조각해 완성했답니다!'
        },
        {
          speaker: '여행객',
          text: '細部まですごい迫力ですね！夕方のライトアップもすごく綺麗になりそうです！',
          pronunciation: 'さいぶまですごいはくりょくですね！ゆうがたのライトアップもすごくきれいになりそうです！',
          translation: '세부까지 정말 박력이 넘치네요! 저녁 라이트업도 엄청 예뻐질 것 같아요!'
        },
        {
          speaker: '눈 조각가',
          text: '北海道では「とても」のことを「なまら」って言うんだよ！夜はなまら幻想的だからぜひ見ていってね！',
          pronunciation: 'ほっかいどうでは「とても」のことを「なまら」っていうんだよ！よるはなまらげんそうてきだからぜひみていってね！',
          translation: '홋카이도에서는 "매우/아주"를 "나마라"라고 해요! 밤에는 엄청 환상적이니까 꼭 보고 가세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '홋카이도 방언 맛보기 vs 표준어: なまら = とても / すごく',
          explanation: '「なまら」는 홋카이도에서 가장 유명한 강조 부사로, 표준어 「とても / すごく(매우, 엄청)」에 해당합니다. 예: なまら綺麗(엄청 예쁘다).'
        },
        {
          rule: '감상·추측 표현: 〜になりそうです (~해질 것 같아요)',
          explanation: '눈에 보이는 모습으로 앞으로의 변화를 추측할 때 「ライトアップも綺麗になりそうです(조명도 예뻐질 것 같아요)」처럼 씁니다.'
        }
      ],
      vocab: [
        { word: 'なまら', reading: 'なまら', meaning: '매우, 엄청 (표준어: とても)' },
        { word: '雪像', reading: 'せつぞう', meaning: '눈 조각상' },
        { word: '幻想的', reading: 'げんそうてき', meaning: '환상적이다' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 눈 조각가가 알려 준 홋카이도 방언 「なまら」와 같은 뜻의 표준어는?',
          options: ['とても', '少し', 'ゆっくり', 'ときどき'],
          answer: 'とても',
          explanation: '홋카이도 방언 「なまら」는 표준어 「とても / すごく(매우, 엄청)」에 해당합니다.\n주요 단어\n・なまら: 매우 (표준어: とても)\n・雪像(せつぞう): 눈 조각상\n・幻想的(げんそうてき): 환상적임'
        }
      ]
    },
    sp_lesson_miso_ramen: {
      id: 'sp_lesson_miso_ramen',
      completionKind: 'zoneLessons',
      title: '라멘 골목: 삿포로 미소라멘 주문 심화',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_miso_ramen_t1.mp3',
        'assets/audio/sapporo/sp_lesson_miso_ramen_t2.mp3',
        'assets/audio/sapporo/sp_lesson_miso_ramen_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '라멘 장인',
          text: 'いらっしゃい！寒い中ようこそ。看板の濃厚味噌ラーメン、麺の硬さやトッピングはどうする？',
          pronunciation: 'いらっしゃい！さむいなかようこそ。かんばんののうこうみそラーメン、めんのかたさやトッピングはどうする？',
          translation: '어서 와요! 추운 날씨에 잘 왔어요. 대표 메뉴인 진한 미소라멘, 면 삶기나 토핑은 어떻게 할까요?'
        },
        {
          speaker: '손님',
          text: '麺は硬めで、バターとコーンを追加してください！あと、にんにくは少なめでお願いします。',
          pronunciation: 'めんはかためで、バターとコーンをついかしてください！あと、にんにくはすくなめでおねがいします。',
          translation: '면은 꼬들하게(단단하게) 하고, 버터랑 옥수수를 추가해 주세요! 그리고 마늘은 적게 부탁드립니다.'
        },
        {
          speaker: '라멘 장인',
          text: 'あいよ！バターコーン味噌、麺硬め・にんにく少なめ一丁！熱々だから火傷に気をつけて食べてね！',
          pronunciation: 'あいよ！バターコーンみそ、めんかため・にんにくすくなめいっちょう！あつあつだからやけどにきをつけてたべてね！',
          translation: '알겠어요! 버터콘 미소, 면 단단하게·마늘 적게 한 그릇! 뜨끈뜨끈하니 데지 않게 조심해서 드세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '음식 주문 심화: 〜め (硬め・少なめ・多め) · トッピングを追加する',
          explanation: '일본 라멘집에서 취향을 세밀하게 주문할 때 「硬め(단단하게)」, 「柔らかめ(부드럽게)」, 「少なめ(적게)」, 「多め(많이)」와 「〜を追加する(추가하다)」를 조합합니다.'
        },
        {
          rule: '뜨거운 음식 주의 표현: 熱々 (あつあつ) · 火傷に気をつける',
          explanation: '김이 모락모락 나는 아주 뜨거운 상태는 「熱々(あつあつ)」, 데지 않도록 조심하라는 말은 「火傷(やけど)に気をつけて」입니다.'
        }
      ],
      vocab: [
        { word: '硬め', reading: 'かため', meaning: '약간 단단하게 (면 삶기)' },
        { word: '少なめ', reading: 'すくなめ', meaning: '적게 (양 조절)' },
        { word: '追加', reading: 'ついか', meaning: '추가 (토핑 등)' }
      ],
      quiz: [
        {
          question: '라멘집에서 면을 약간 꼬들하게(단단하게) 하고 마늘을 적게 달라고 할 때 알맞은 표현은?',
          options: [
            '麺は硬めで、にんにくは少なめで',
            '麺は欠航で、にんにくは遅延で',
            '麺は試着で、にんにくは梱包で',
            '麺は除雪で、にんにくは凍結で'
          ],
          answer: '麺は硬めで、にんにくは少なめで',
          explanation: '라멘 주문 심화에서는 「硬め(단단하게)」, 「少なめ(적게)」처럼 「형용사 어간+め」로 선호 강도를 정중히 전달합니다.\n주요 단어\n・硬め(かため): 약간 단단하게\n・少なめ(すくなめ): 적게\n・追加(ついか): 추가'
        }
      ]
    },
    sp_lesson_jingisukan: {
      id: 'sp_lesson_jingisukan',
      completionKind: 'zoneLessons',
      title: '징기스칸 가게: 주문·굽는 법과 방언 「したっけ」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_jingisukan_t1.mp3',
        'assets/audio/sapporo/sp_lesson_jingisukan_t2.mp3',
        'assets/audio/sapporo/sp_lesson_jingisukan_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '징기스칸 가게 주인',
          text: 'いらっしゃいませ！北海道名物のジンギスカン、生ラムと野菜盛り合わせがおすすめだよ！',
          pronunciation: 'いらっしゃいませ！ほっかいどうめいぶつのジンギスカン、なまラムとやさいもりあわせがおすすめだよ！',
          translation: '어서 오세요! 홋카이도 명물 징기스칸, 생 양고기와 채소 모둠이 추천 메뉴예요!'
        },
        {
          speaker: '손님',
          text: 'じゃあ生ラム二人前と、焼き方のコツを教えていただけますか？タレにつけて食べるんですよね？',
          pronunciation: 'じゃあなまラムににんまえと、やきかたのコツをおしえていただけますか？タレにつけてたべるんですよね？',
          translation: '그럼 생 양고기 2인분이랑 굽는 요령 좀 알려 주실 수 있나요? 소스에 찍어 먹는 거죠?'
        },
        {
          speaker: '징기스칸 가게 주인',
          text: '真ん中で肉を焼いて、周りで野菜を焼くんだよ！したっけ、さっそく鉄鍋を温めるね！',
          pronunciation: 'まんなかでにくをやいて、まわりでやさいをやくんだよ！したっけ、さっそくてつなべをあたためるね！',
          translation: '가운데에서 고기를 굽고, 가장자리에서 채소를 굽는 거예요! 그럼 얼른 철판을 달굴게요!'
        }
      ],
      grammarPoints: [
        {
          rule: '홋카이도 방언 맛보기 vs 표준어: したっけ = それじゃあ / そしたら',
          explanation: '「したっけ」는 홋카이도에서 대화 전환이나 작별 인사로 자주 쓰는 말로, 표준어 「それじゃあ / そしたら(그러면, 그렇다면)」에 해당합니다.'
        },
        {
          rule: '인분 주문 & 먹는 법 묻기: 〜人前 (にんまえ) · 焼き方のコツ',
          explanation: '고기나 요리를 인분 단위로 시킬 때는 「二人前(ににんまえ, 2인분)」, 조리 요령을 물을 때는 「焼き方のコツを教えていただけますか？」라고 합니다.'
        }
      ],
      vocab: [
        { word: 'したっけ', reading: 'したっけ', meaning: '그러면, 그럼 (표준어: それじゃあ)' },
        { word: '二人前', reading: 'ににんまえ', meaning: '2인분' },
        { word: '盛り合わせ', reading: 'もりあわせ', meaning: '모둠 (여러 재료를 담은 접시)' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 징기스칸 가게 주인이 쓴 홋카이도 방언 「したっけ」와 같은 뜻의 표준어는?',
          options: ['それじゃあ', 'ごめんなさい', 'おやすみなさい', 'いただきます'],
          answer: 'それじゃあ',
          explanation: '홋카이도 방언 「したっけ」는 표준어 「それじゃあ / そしたら(그러면)」에 해당합니다.\n주요 단어\n・したっけ: 그러면 (표준어: それじゃあ)\n・二人前(ににんまえ): 2인분\n・盛り合わせ(もりあわせ): 모둠'
        }
      ]
    },
    sp_lesson_ski_shibareru: {
      id: 'sp_lesson_ski_shibareru',
      completionKind: 'zoneLessons',
      title: '설원 스키 안내: 겨울 날씨와 방언 「しばれる」',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_ski_shibareru_t1.mp3',
        'assets/audio/sapporo/sp_lesson_ski_shibareru_t2.mp3',
        'assets/audio/sapporo/sp_lesson_ski_shibareru_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '스키 강사',
          text: 'おはよう！今日の気温は氷点下八度だよ。北海道ではこういう極寒を「しばれる」って言うんだ！',
          pronunciation: 'おはよう！きょうのきおんはひょうてんかはちどだよ。ほっかいどうではこういうごっかんを「しばれる」っていうんだ！',
          translation: '좋은 아침이에요! 오늘 기온은 영하 8도예요. 홋카이도에서는 이런 혹한을 "시바레루"라고 한답니다!'
        },
        {
          speaker: '수강생',
          text: '本当に体が芯まで冷えますね！午後は吹雪になったりしませんか？',
          pronunciation: 'ほんとうにからだがしんまでひえますね！ごごはふぶきになったりしませんか？',
          translation: '정말 몸 속까지 시리네요! 오후에는 눈보라가 치거나 하지는 않을까요?'
        },
        {
          speaker: '스키 강사',
          text: '予報では晴れて最高のパウダースノーだよ！でもリフトに乗る時はゴーグルと手袋をしっかり着けてね！',
          pronunciation: 'よほうでははれてさいこうのパウダースノーだよ！でもリフトにのるときはゴーグルとてぶくろをしっかりつけてね！',
          translation: '예보로는 맑아서 최고의 파우더 스노우래요! 그래도 리프트 탈 때는 고글이랑 장갑을 꼭 착용하세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '홋카이도 방언 맛보기 vs 표준어: しばれる = とても寒い / 凍えるほど寒い',
          explanation: '「しばれる」는 홋카이도·도호쿠 지방에서 뼛속까지 얼어붙을 듯한 추위를 표현하는 말로, 표준어 「とても寒い / 厳しく冷え込む」에 해당합니다.'
        },
        {
          rule: '겨울 날씨 핵심 어휘: 氷点下 (ひょうてんか) · 吹雪 (ふぶき) · 予報 (よほう)',
          explanation: '영하 기온은 「氷点下〜度」, 바람을 동반한 눈보라는 「吹雪(ふぶき)」, 일기 예보는 「天気予報(てんきよほう)」라고 합니다.'
        }
      ],
      vocab: [
        { word: 'しばれる', reading: 'しばれる', meaning: '몹시 춥다, 얼어붙듯 춥다 (표준어: とても寒い)' },
        { word: '氷点下', reading: 'ひょうてんか', meaning: '영하 (0도 미만)' },
        { word: '吹雪', reading: 'ふぶき', meaning: '눈보라' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 스키 강사가 영하 8도의 혹한을 가리켜 쓴 홋카이도 방언 「しばれる」의 표준어 뜻은?',
          options: ['とても寒い', 'とても暑い', '雨が強い', '風がない'],
          answer: 'とても寒い',
          explanation: '홋카이도 방언 「しばれる」는 표준어 「とても寒い / 厳しく冷え込む(몹시 춥다)」에 해당합니다.\n주요 단어\n・しばれる: 몹시 춥다 (표준어: とても寒い)\n・氷点下(ひょうてんか): 영하\n・吹雪(ふぶき): 눈보라'
        }
      ]
    },
    sp_lesson_onsen_nageru: {
      id: 'sp_lesson_onsen_nageru',
      completionKind: 'zoneLessons',
      title: '눈 구경 온천: 노천탕 예절과 방언 「なげる」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_onsen_nageru_t1.mp3',
        'assets/audio/sapporo/sp_lesson_onsen_nageru_t2.mp3',
        'assets/audio/sapporo/sp_lesson_onsen_nageru_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '온천 안내원',
          text: 'いらっしゃいませ！雪見露天風呂の湯加減は四十二度で、冷えた体にぴったりですよ。',
          pronunciation: 'いらっしゃいませ！ゆきみろてんぶろのゆかげんはよんじゅうにどで、ひえたからだにぴったりですよ。',
          translation: '어서 오세요! 설경 노천온천 물 온도는 42도라서 식은 몸을 녹이기에 딱 좋습니다.'
        },
        {
          speaker: '손님',
          text: 'ありがとうございます！使い終わった紙コップはどこに捨てればいいですか？',
          pronunciation: 'ありがとうございます！つかいおわったかみコップはどこにすてればいいですか？',
          translation: '감사합니다! 다 쓴 종이컵은 어디에 버리면 될까요?'
        },
        {
          speaker: '온천 안내원',
          text: '出口のゴミ箱になげてくださいね。北海道では「捨てる」ことを「なげる」と言うんですよ！ごゆっくりどうぞ！',
          pronunciation: 'でぐちのゴミばこになげてくださいね。ほっかいどうでは「すてる」ことを「なげる」というんですよ！ごゆっくりどうぞ！',
          translation: '출구 쓰레기통에 "나게루(버리다)" 해 주세요. 홋카이도에서는 "버리다(捨てる)"를 "나게루"라고 한답니다! 편히 쉬세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '홋카이도 방언 맛보기 vs 표준어: なげる = 捨てる (버리다)',
          explanation: '표준어 「投げる」는 "던지다"이지만, 홋카이도 방언 「なげる」는 「ゴミをなげる = ゴミを捨てる(쓰레기를 버리다)」처럼 표준어 「捨てる」 뜻으로 쓰여 여행객이 자주 놀라는 표현입니다.'
        },
        {
          rule: '온천 표현: 雪見露天風呂 (ゆきみろてんぶろ) · 湯加減 (ゆかげん)',
          explanation: '눈을 바라보며 즐기는 야외 온천은 「雪見露天風呂」, 목욕물의 알맞은 온도는 「湯加減(ゆかげん)」이라고 합니다.'
        }
      ],
      vocab: [
        { word: 'なげる', reading: 'なげる', meaning: '버리다 (표준어: 捨てる)' },
        { word: '露天風呂', reading: 'ろてんぶろ', meaning: '노천온천, 야외 온천' },
        { word: '湯加減', reading: 'ゆかげん', meaning: '온천수·목욕물 온도 상태' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 홋카이도에서 「ゴミをなげる」라고 할 때 방언 「なげる」의 표준어 뜻은?',
          options: ['捨てる', '洗う', '運ぶ', '隠す'],
          answer: '捨てる',
          explanation: '홋카이도 방언 「なげる」는 표준어 「捨てる(버리다)」를 뜻합니다.\n주요 단어\n・なげる: 버리다 (표준어: 捨てる)\n・露天風呂(ろてんぶろ): 노천온천\n・湯加減(ゆかげん): 물 온도 상태'
        }
      ]
    },
    sp_lesson_festival_menkoi: {
      id: 'sp_lesson_festival_menkoi',
      completionKind: 'zoneLessons',
      title: '눈 축제 안내소: 야간 조명 안내와 방언 「めんこい」',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_festival_menkoi_t1.mp3',
        'assets/audio/sapporo/sp_lesson_festival_menkoi_t2.mp3',
        'assets/audio/sapporo/sp_lesson_festival_menkoi_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '눈 축제 안내원',
          text: 'こんにちは！大通会場の案内図をお渡ししますね。ライトアップは夜十時まで開催していますよ！',
          pronunciation: 'こんにちは！おおどおりかいじょうのあんないずをおわたししますね。ライトアップはよるじゅうじまでかいさいしていますよ！',
          translation: '안녕하세요! 오도리 행사장 안내도를 드릴게요. 야간 라이트업은 밤 10시까지 열립니다!'
        },
        {
          speaker: '여행객',
          text: 'わあ、シマフクロウと柴犬の雪像、どちらもすごく可愛いですね！時計台はどちらですか？',
          pronunciation: 'わあ、シマフクロウとしばいぬのせつぞう、どちらもすごくかわいいですね！とけいだいはどちらですか？',
          translation: '와, 섬올빼미랑 시바견 눈 조각 둘 다 정말 귀엽네요! 시계탑은 어느 쪽인가요?'
        },
        {
          speaker: '눈 축제 안내원',
          text: '本当にめんこいでしょう？北海道では「可愛い」を「めんこい」って言うんですよ！時計台は西の通り沿いです！',
          pronunciation: 'ほんとうにめんこいでしょう？ほっかいどうでは「かわいい」を「めんこい」っていうんですよ！とけいだいはにしのとおりぞいです！',
          translation: '정말 "멘코이(귀엽다)" 하죠? 홋카이도에서는 "귀엽다"를 "멘코이"라고 해요! 시계탑은 서쪽 거리변에 있습니다!'
        }
      ],
      grammarPoints: [
        {
          rule: '홋카이도 방언 맛보기 vs 표준어: めんこい = 可愛い (かわいい)',
          explanation: '「めんこい」는 홋카이도와 도호쿠에서 아이나 동물, 아기자기한 물건을 보고 사랑스럽게 부르는 말로 표준어 「可愛い(かわいい)」에 해당합니다.'
        },
        {
          rule: '축제·길 안내 표현: 案内図 (あんないず) · 〜通り沿い (とおりぞい)',
          explanation: '행사장 지도는 「案内図」, 특정 거리를 따라 자리한 위치는 「西の通り沿い(서쪽 거리변)」로 안내합니다.'
        }
      ],
      vocab: [
        { word: 'めんこい', reading: 'めんこい', meaning: '귀엽다 (표준어: 可愛い)' },
        { word: '案内図', reading: 'あんないず', meaning: '안내도, 지도' },
        { word: '通り沿い', reading: 'とおりぞい', meaning: '거리변, 도로를 따라 있는 곳' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 눈 축제 안내원이 눈 조각을 보고 쓴 홋카이도 방언 「めんこい」와 같은 뜻의 표준어는?',
          options: ['可愛い', '難しい', '危ない', '静かだ'],
          answer: '可愛い',
          explanation: '홋카이도 방언 「めんこい」는 표준어 「可愛い(かわいい, 귀엽다)」에 해당합니다.\n주요 단어\n・めんこい: 귀엽다 (표준어: 可愛い)\n・案内図(あんないず): 안내도\n・通り沿い(とおりぞい): 거리변'
        }
      ]
    },
    sp_lesson_market_sodane: {
      id: 'sp_lesson_market_sodane',
      completionKind: 'zoneLessons',
      title: '니조풍 시장: 홋카이도 해산물 선물과 「そだねー」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_market_sodane_t1.mp3',
        'assets/audio/sapporo/sp_lesson_market_sodane_t2.mp3',
        'assets/audio/sapporo/sp_lesson_market_sodane_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '북쪽 시장 상인',
          text: 'いらっしゃい！朝とれたての蟹に甘いとうもろこし、保冷バッグに入れて持ち帰れるよ！',
          pronunciation: 'いらっしゃい！あさとれたてのかににあまいとうもろこし、ほれいバッグにいれてもちかえれるよ！',
          translation: '어서 와요! 아침에 갓 잡은 게랑 달콤한 옥수수, 보냉백에 넣어 가져가실 수 있어요!'
        },
        {
          speaker: '손님',
          text: '新鮮でおいしそうですね！クール便で自宅まで配送してもらうこともできますか？',
          pronunciation: 'しんせんでおいしそうですね！クールびんでじたくまではいそうしてもらうこともできますか？',
          translation: '신선하고 맛있어 보이네요! 냉장 택배로 집까지 배송받을 수도 있나요?'
        },
        {
          speaker: '북쪽 시장 상인',
          text: 'そだねー！雪の日は手ぶらが楽だもんね。明日には届くように手配するから、伝票に住所を書いてね！',
          pronunciation: 'そだねー！ゆきのひはてぶらがらくだもんね。あしたにはとどくようにてはいするから、でんぴょうにじゅうしょをかいてね！',
          translation: '그렇지(소다네)! 눈 오는 날은 빈손이 편하니까요. 내일 도착하도록 수배해 드릴 테니 송장에 주소를 적어 주세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '홋카이도 방언 맛보기 vs 표준어: そだねー = そうだね (그렇네)',
          explanation: '「そだねー」는 상대방 말에 부드럽고 친근하게 맞장구치는 홋카이도 억양 표현으로, 표준어 「そうだね(그렇네 / 맞아)」에 해당합니다.'
        },
        {
          rule: '시장 배송·보관 표현: 保冷バッグ (보냉백) · クール便 (냉장·냉동 택배) · 手ぶら (빈손)',
          explanation: '신선 식품을 보낼 때는 「クール便で配送できますか？(냉장 택배로 보낼 수 있나요?)」와 송장 「伝票(でんぴょう)」 표현이 실용적입니다.'
        }
      ],
      vocab: [
        { word: 'そだねー', reading: 'そだねー', meaning: '그렇네, 맞아 (표준어: そうだね)' },
        { word: '配送', reading: 'はいそう', meaning: '배송, 배달' },
        { word: '手ぶら', reading: 'てぶら', meaning: '빈손, 짐을 들지 않음' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 북쪽 시장 상인이 친근하게 맞장구친 홋카이도 표현 「そだねー」의 표준어 뜻은?',
          options: ['そうだね', 'さようなら', 'すみません', 'おかえり'],
          answer: 'そうだね',
          explanation: '홋카이도 표현 「そだねー」는 표준어 「そうだね(그렇네, 맞아)」에 해당합니다.\n주요 단어\n・そだねー: 그렇네 (표준어: そうだね)\n・配送(はいそう): 배송\n・手ぶら(てぶら): 빈손'
        }
      ]
    },
    sp_lesson_winter_wear: {
      id: 'sp_lesson_winter_wear',
      completionKind: 'zoneLessons',
      title: '백은 방한 의상점: 겨울옷 쇼핑과 빙판길 주의',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_winter_wear_t1.mp3',
        'assets/audio/sapporo/sp_lesson_winter_wear_t2.mp3',
        'assets/audio/sapporo/sp_lesson_winter_wear_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '방한 의상점 점원',
          text: 'いらっしゃいませ！外はだいぶ吹雪いてきましたね。防水のダウンジャケットや滑り止め付きの靴はいかがですか？',
          pronunciation: 'いらっしゃいませ！そとはだいぶふぶいてきましたね。ぼうすいのダウンジャケットやすべりどめつきのくつはいかがですか？',
          translation: '어서 오세요! 바깥에 눈보라가 꽤 거세졌네요. 방수 패딩 재킷이나 미끄럼 방지 신발은 어떠세요?'
        },
        {
          speaker: '손님',
          text: '路面凍結が心配なので、滑りにくいスノーブーツを探しています。防水加工はされていますか？',
          pronunciation: 'ろめんとうけつがしんぱいなので、すべりにくいスノーブーツをさがしています。ぼうすいかこうはされていますか？',
          translation: '도로 결빙이 걱정돼서 덜 미끄러운 스노우 부츠를 찾고 있어요. 방수 가공이 되어 있나요?'
        },
        {
          speaker: '방한 의상점 점원',
          text: 'はい、雪が染み込みにくい完全防水で、中も裏起毛で暖かいですよ！ぜひ試し履きしてみてください！',
          pronunciation: 'はい、ゆきがしみこみにくいかんぜんぼうすいで、なかもうらきもうであたたかいですよ！ぜひためしばきしてみてください！',
          translation: '네, 눈이 스며들지 않는 완전 방수이고 안쪽도 기모라서 따뜻합니다! 꼭 한번 신어 보세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '겨울 안전·날씨 표현: 路面凍結 (ろめんとうけつ) · 滑り止め (すべりどめ) · 滑りにくい',
          explanation: '겨울철 도로가 어는 현상은 「路面凍結(도로 결빙)」, 미끄럼 방지 장치는 「滑り止め」, 동사 마스형+「にくい」는 「滑りにくい(미끄러지기 어렵다)」처럼 표현합니다.'
        },
        {
          rule: '겨울 신발·의류 쇼핑: 防水加工 (방수 가공) · 裏起毛 (기모 안감) · 試し履き (신발 시착)',
          explanation: '옷 입어 보기는 「試着(しちゃく)」, 신발 신어 보기는 「試し履き(ためしばき)」라고 구분해 말합니다.'
        }
      ],
      vocab: [
        { word: '路面凍結', reading: 'ろめんとうけつ', meaning: '도로 결빙 (빙판길)' },
        { word: '滑り止め', reading: 'すべりどめ', meaning: '미끄럼 방지 (아이젠·논슬립)' },
        { word: '試し履き', reading: 'ためしばき', meaning: '신발을 신어 봄' }
      ],
      quiz: [
        {
          question: '겨울 삿포로 거리에서 길이 얼어 미끄러워지는 현상을 뜻하는 일본어 단어는?',
          options: ['路面凍結', '湯加減', '案内図', '盛り合わせ'],
          answer: '路面凍結',
          explanation: '「路面凍結(ろめんとうけつ)」은 도로 표면이 얼어붙은 빙판길 상태를 뜻합니다.\n주요 단어\n・路面凍結(ろめんとうけつ): 도로 결빙\n・滑り止め(すべりどめ): 미끄럼 방지\n・試し履き(ためしばき): 신발 시착'
        }
      ]
    },
    sp_lesson_nijo_crab: {
      id: 'sp_lesson_nijo_crab',
      completionKind: 'zoneLessons',
      title: '니조 해산물 거리: 홋카이도 말 「わや」와 대게',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_nijo_crab_t1.mp3',
        'assets/audio/sapporo/sp_lesson_nijo_crab_t2.mp3',
        'assets/audio/sapporo/sp_lesson_nijo_crab_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '해산물 상인',
          text: 'いらっしゃい！二条の蟹は今朝届いたばかりだよ。',
          pronunciation: 'いらっしゃい！にじょうのかにはけさとどいたばかりだよ。',
          translation: '어서 오세요! 니조 거리의 게는 오늘 아침에 막 도착했어요.'
        },
        {
          speaker: '손님',
          text: 'この蟹は新鮮ですか？',
          pronunciation: 'このかにはしんせんですか？',
          translation: '이 게는 신선한가요?'
        },
        {
          speaker: '해산물 상인',
          text: 'もちろん！身がぎっしり詰まって、わやうまいよ。',
          pronunciation: 'もちろん！みがぎっしりつまって、わやうまいよ。',
          translation: '물론이죠! 속살이 꽉 차서 엄청 맛있어요.'
        }
      ],
      grammarPoints: [
        {
          rule: '홋카이도 말 vs 표준어: わや = とても',
          explanation: '「わや」는 홋카이도 말로 표준어 「とても(매우, 엄청)」에 해당합니다. 맛이나 추위를 강조할 때 씁니다.'
        },
        {
          rule: '新鮮 (しんせん)',
          explanation: '「新鮮」은 신선하다는 뜻으로, 해산물 시장에서는 「新鮮ですか？」라고 물어볼 수 있습니다.'
        }
      ],
      vocab: [
        { word: '蟹', reading: 'かに', meaning: '게' },
        { word: '新鮮', reading: 'しんせん', meaning: '신선함' },
        { word: '身', reading: 'み', meaning: '속살' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 상인이 말한 홋카이도 말 「わや」와 같은 뜻의 표준어는?',
          options: ['とても', '少し', '全然', 'いつも'],
          answer: 'とても',
          explanation: '홋카이도 말 「わや」는 표준어 「とても(매우)」에 해당합니다.\n주요 단어\n・わや: 매우 (표준어: とても)\n・蟹(かに): 게\n・新鮮(しんせん): 신선함'
        }
      ]
    },
    sp_lesson_moiwa_view: {
      id: 'sp_lesson_moiwa_view',
      completionKind: 'zoneLessons',
      title: '모이와 전망 데크: 야경과 홋카이도 말 「〜べさ」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_moiwa_view_t1.mp3',
        'assets/audio/sapporo/sp_lesson_moiwa_view_t2.mp3',
        'assets/audio/sapporo/sp_lesson_moiwa_view_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '전망 안내원',
          text: '藻岩山の展望台からは、札幌の夜景がきれいだべさ。',
          pronunciation: 'もいわやまのてんぼうだいからは、さっぽろのやけいがきれいだべさ。',
          translation: '모이와산 전망대에서는 삿포로의 야경이 예쁘답니다.'
        },
        {
          speaker: '여행객',
          text: 'ロープウェイで登れますか？',
          pronunciation: 'ロープウェイでのぼれますか？',
          translation: '로프웨이로 올라갈 수 있나요?'
        },
        {
          speaker: '전망 안내원',
          text: '登れるよ。雪の街が宝石みたいに光るんだ。',
          pronunciation: 'のぼれるよ。ゆきのまちがほうせきみたいにひかるんだ。',
          translation: '올라갈 수 있어요. 눈의 거리가 보석처럼 빛나요.'
        }
      ],
      grammarPoints: [
        {
          rule: '홋카이도 말 vs 표준어: 〜べさ = 〜だよ',
          explanation: '문장 끝의 「〜べさ」는 홋카이도 말로 표준어 「〜だよ(~야, ~랍니다)」처럼 친근하게 단정할 때 씁니다.'
        },
        {
          rule: '展望台와 夜景',
          explanation: '「展望台(てんぼうだい)」는 전망대, 「夜景(やけい)」는 야경을 뜻합니다.'
        }
      ],
      vocab: [
        { word: '展望台', reading: 'てんぼうだい', meaning: '전망대' },
        { word: '夜景', reading: 'やけい', meaning: '야경' },
        { word: '宝石', reading: 'ほうせき', meaning: '보석' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 안내원이 말한 「きれいだべさ」의 「〜べさ」와 같은 뜻의 표준어는?',
          options: ['〜だよ', '〜ですか', '〜ください', '〜ません'],
          answer: '〜だよ',
          explanation: '홋카이도 말 「〜べさ」는 표준어 「〜だよ」에 해당합니다.\n주요 단어\n・〜べさ: ~야 (표준어: 〜だよ)\n・展望台(てんぼうだい): 전망대\n・夜景(やけい): 야경'
        }
      ]
    },
    sp_lesson_crab_monster: {
      id: 'sp_lesson_crab_monster',
      completionKind: 'zoneLessons',
      title: '몬스터 단어 대결: 니조 거리의 게 눈조각',
      category: 'monster',
      level: 1,
      audioFiles: [
        'assets/audio/sapporo/sp_lesson_crab_monster_t1.mp3',
        'assets/audio/sapporo/sp_lesson_crab_monster_t2.mp3',
        'assets/audio/sapporo/sp_lesson_crab_monster_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '게 눈조각',
          text: 'がさがさ。俺は二条通りの蟹の雪像だ。',
          pronunciation: 'がさがさ。おれはにじょうどおりのかにのせつぞうだ。',
          translation: '바스락바스락. 나는 니조 거리의 게 눈조각이야.'
        },
        {
          speaker: '여행객',
          text: '大きなはさみだね。触ってもいい？',
          pronunciation: 'おおきなはさみだね。さわってもいい？',
          translation: '커다란 집게네. 만져 봐도 돼?'
        },
        {
          speaker: '게 눈조각',
          text: 'いいよ。はさみで雪を挟んで、言葉を守るんだ。',
          pronunciation: 'いいよ。はさみでゆきをはさんで、ことばをまもるんだ。',
          translation: '좋아. 집게로 눈을 집어서 단어를 지키는 거야.'
        }
      ],
      grammarPoints: [
        {
          rule: 'はさみ',
          explanation: '「はさみ」는 게의 집게를 뜻하며, 가위도 같은 말로 부릅니다.'
        },
        {
          rule: '挟む와 守る',
          explanation: '「挟む(はさむ)」는 사이에 끼우다·집다, 「守る(まもる)」는 지키다는 뜻입니다.'
        }
      ],
      vocab: [
        { word: 'はさみ', reading: 'はさみ', meaning: '집게' },
        { word: '雪像', reading: 'せつぞう', meaning: '눈 조각' },
        { word: '守る', reading: 'まもる', meaning: '지키다' }
      ],
      quiz: [
        {
          question: '[표준어 대조] 게 눈조각이 말한 「はさみ」의 뜻으로 맞는 것은?',
          options: ['집게', '눈', '말', '거리'],
          answer: '집게',
          explanation: '「はさみ」는 게의 집게를 뜻합니다.\n주요 단어\n・はさみ: 집게\n・雪像(せつぞう): 눈 조각\n・守る(まもる): 지키다'
        }
      ]
    }
  };

  // 15 Sapporo NPCs: 11 Grade-C dedicated custom lessons + 4 Grade-B role-matched keigo lessons
  const SAPPORO_NPCS = [
    {
      id: 'sp_snow_sculptor',
      grade: 'C',
      name: '유키히로',
      role: '눈 조각가',
      titleKo: '오도리 눈성 앞 · 눈 축제 조각 & なまら',
      x: -8.6, z: 26.8, yaw: Math.PI * 0.35,
      outfit: 0x0284c7, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: false, hat: 'beanie',
      type: 'zone_custom',
      refId: 'sp_lesson_sculptor_namara',
      customLesson: CUSTOM_LESSONS.sp_lesson_sculptor_namara
    },
    {
      id: 'sp_ramen_master',
      grade: 'C',
      name: '겐조',
      role: '라멘 장인',
      titleKo: '유키미 미소라멘 · 면 삶기·토핑 주문 심화',
      x: -5.2, z: 19.6, yaw: Math.PI / 2,
      outfit: 0x1e3a5f, apronColor: 0xfef3c7, pantsColor: 0x0f172a, hair: 0x292524,
      apron: true, hat: 'hachimaki',
      type: 'zone_custom',
      refId: 'sp_lesson_miso_ramen',
      customLesson: CUSTOM_LESSONS.sp_lesson_miso_ramen
    },
    {
      id: 'sp_jingisukan_owner',
      grade: 'C',
      name: '마사루',
      role: '징기스칸 가게 주인',
      titleKo: '북성 징기스칸 · 주문·굽는 법 & したっけ',
      x: -5.2, z: 7.8, yaw: Math.PI / 2,
      outfit: 0xb45309, apronColor: 0xfde68a, pantsColor: 0x1e293b, hair: 0x27272a,
      apron: true, hat: 'hachimaki',
      type: 'zone_custom',
      refId: 'sp_lesson_jingisukan',
      customLesson: CUSTOM_LESSONS.sp_lesson_jingisukan
    },
    {
      id: 'sp_ski_instructor',
      grade: 'C',
      name: '아오이',
      role: '스키 강사',
      titleKo: '설원 눈길 입구 · 겨울 날씨·안전 & しばれる',
      x: -9.0, z: -21.5, yaw: Math.PI * 0.25,
      outfit: 0x0ea5e9, apronColor: 0xe0f2fe, pantsColor: 0x0f172a, hair: 0x5c3a21,
      apron: false, hat: 'beanie',
      type: 'zone_custom',
      refId: 'sp_lesson_ski_shibareru',
      customLesson: CUSTOM_LESSONS.sp_lesson_ski_shibareru
    },
    {
      id: 'sp_onsen_guide',
      grade: 'C',
      name: '후유미',
      role: '온천 안내원',
      titleKo: '설경 눈 온천관 · 노천탕 예절 & なげる',
      x: 5.2, z: 7.8, yaw: -Math.PI / 2,
      outfit: 0x6366f1, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: true, hat: 'bun',
      type: 'zone_custom',
      refId: 'sp_lesson_onsen_nageru',
      customLesson: CUSTOM_LESSONS.sp_lesson_onsen_nageru
    },
    {
      id: 'sp_festival_guide',
      grade: 'C',
      name: '하루토',
      role: '눈 축제 안내원',
      titleKo: '시바견 눈조각 앞 · 야간 조명 안내 & めんこい',
      x: 8.6, z: 26.8, yaw: -Math.PI * 0.35,
      outfit: 0xe11d48, apronColor: 0xfef08a, pantsColor: 0x1e293b, hair: 0x292524,
      apron: false, hat: 'beanie',
      type: 'zone_custom',
      refId: 'sp_lesson_festival_menkoi',
      customLesson: CUSTOM_LESSONS.sp_lesson_festival_menkoi
    },
    {
      id: 'sp_market_vendor',
      grade: 'C',
      name: '토모코',
      role: '북쪽 시장 상인',
      titleKo: '니조풍 코토바 시장 · 해산물 배송 & そだねー',
      x: 5.2, z: 19.6, yaw: -Math.PI / 2,
      outfit: 0x0f766e, apronColor: 0xfde68a, pantsColor: 0x334155, hair: 0x44403c,
      apron: true, hat: 'beanie',
      type: 'zone_custom',
      refId: 'sp_lesson_market_sodane',
      customLesson: CUSTOM_LESSONS.sp_lesson_market_sodane
    },
    {
      id: 'sp_winter_clerk',
      grade: 'C',
      name: '레나',
      role: '방한 의상점 점원',
      titleKo: '백은 방한 의상점 · 겨울옷 쇼핑 & 빙판길 주의',
      x: -5.2, z: -4.2, yaw: Math.PI / 2,
      outfit: 0x38bdf8, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x78350f,
      apron: false, hat: 'bun',
      type: 'zone_custom',
      refId: 'sp_lesson_winter_wear',
      customLesson: CUSTOM_LESSONS.sp_lesson_winter_wear
    },
    {
      id: 'sp_onsen_reception',
      grade: 'B',
      name: '치하루',
      role: '온천 접수원',
      titleKo: '스스키노 눈등불관 · 삿포로 온천 예약 경어',
      x: 5.2, z: -7.0, yaw: -Math.PI / 2,
      outfit: 0x818cf8, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x292524,
      apron: true, hat: 'bun',
      type: 'keigo',
      refId: 'spa-reservation',
      speakerMap: { '직원 곰': '온천 접수원', '토끼': '손님' }
    },
    {
      id: 'sp_ski_reception',
      grade: 'B',
      name: '쇼타',
      role: '스포츠 시설 안내원',
      titleKo: 'TV타워 광장 · 실내 스포츠 시설 예약 응대',
      x: 4.8, z: -26.5, yaw: -Math.PI * 0.25,
      outfit: 0x0369a1, apronColor: 0xbae6fd, pantsColor: 0x1e293b, hair: 0x18181b,
      apron: false, hat: 'cap',
      type: 'keigo',
      refId: 'sports-venue',
      speakerMap: { '직원 곰': '스포츠 시설 안내원', '토끼': '이용객' }
    },
    {
      id: 'sp_winter_tourist',
      grade: 'B',
      name: '클라라',
      role: '삿포로 관광객',
      titleKo: '오도리 입구 광장 · 눈 축제 명소 안내 받기',
      x: -3.2, z: 31.5, yaw: Math.PI * 0.35,
      outfit: 0xf43f5e, apronColor: 0xe0f2fe, pantsColor: 0x334155, hair: 0xb45309,
      apron: false, hat: 'beanie',
      type: 'keigo',
      refId: 'tour-guide',
      speakerMap: { '가이드 곰': '축제 가이드', '토끼': '삿포로 관광객' }
    },
    {
      id: 'sp_winter_elder',
      grade: 'B',
      name: '고로',
      role: '삿포로 어르신',
      titleKo: '시계탑 앞 설원 · 정중한 겨울 계절 인사',
      x: -15.2, z: 4.0, yaw: Math.PI * 0.5,
      outfit: 0x475569, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0xd6d3d1,
      apron: false, hat: 'glasses',
      type: 'keigo',
      refId: 'winter-greeting',
      speakerMap: { '곰': '삿포로 어르신', '토끼': '여행객' }
    },
    {
      id: 'sp_crab_merchant',
      grade: 'C',
      name: '다이치',
      role: '해산물 상인',
      titleKo: '니조 해산물 거리 · わや·대게',
      x: 44.7, z: 5.0, yaw: Math.PI / 2,
      outfit: 0xdc2626, apronColor: 0xfde047, pantsColor: 0x1e293b, hair: 0x18181b,
      apron: true, hat: 'hachimaki',
      type: 'zone_custom',
      refId: 'sp_lesson_nijo_crab',
      customLesson: CUSTOM_LESSONS.sp_lesson_nijo_crab
    },
    {
      id: 'sp_moiwa_guide',
      grade: 'C',
      name: '유나',
      role: '전망 안내원',
      titleKo: '모이와 전망 데크 · 야경·〜べさ',
      x: 41.0, z: -28.5, yaw: 0,
      outfit: 0x0284c7, apronColor: 0xe0f2fe, pantsColor: 0x1e293b, hair: 0x5c3a21,
      apron: false, hat: 'beanie',
      type: 'zone_custom',
      refId: 'sp_lesson_moiwa_view',
      customLesson: CUSTOM_LESSONS.sp_lesson_moiwa_view
    },
    {
      id: 'sp_crab_guardian',
      monsterForm: 'snowcrab',
      grade: 'C',
      name: '카니',
      role: '게 눈조각',
      titleKo: '니조 거리 대게 광장 몬스터 · 단어 대결',
      x: 44.6, z: 34.0, yaw: Math.PI / 2,
      outfit: 0xeaf6ff, apronColor: 0xf8fafc, pantsColor: 0xbfe3f7, hair: 0xeaf6ff,
      apron: false, hat: null,
      type: 'zone_custom',
      refId: 'sp_lesson_crab_monster',
      customLesson: CUSTOM_LESSONS.sp_lesson_crab_monster
    },
    // Cycle 377: shonen-manga-motif quote NPCs (transformed lines, fictional characters)
    {
      id: 'sp_quote_hunter_boy',
      grade: 'A',
      name: '카이',
      role: '미지의 세계를 꿈꾸는 소년',
      titleKo: '니조 거리 명대사 · 미지의 세계',
      x: 40.3, z: 17, yaw: Math.PI / 2,
      outfit: 0x16a34a, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: false, hat: 'beanie',
      type: 'anime',
      refId: 'aq-village-sp-01'
    },
    {
      id: 'sp_quote_promise_keeper',
      grade: 'A',
      name: '세이',
      role: '약속을 지키는 소년',
      titleKo: '니조 거리 명대사 · 약속의 무게',
      x: 43.7, z: -17, yaw: -Math.PI / 2,
      outfit: 0x6366f1, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0xd6d3d1,
      apron: false, hat: 'glasses',
      type: 'anime',
      refId: 'aq-village-sp-02'
    }
  ];

  // 6 Fictional Sapporo Susukino / Ramen Alley virtual shops (strictly virtual — zero real store signs).
  const SAPPORO_SHOPS = [
    {
      id: 'sp_miso_ramen_shop', side: 'west', x: -9.6, z: 17, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0xf59e0b, signJa: '雪見みそラーメン', signSub: 'YUKIMI MISO RAMEN · ラーメン横丁',
      signBg: '#1c1917', signFg: '#fde047', signBorder: '#f59e0b'
    },
    {
      id: 'sp_jingisukan_shop', side: 'west', x: -9.6, z: 5, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0xea580c, signJa: '北星ジンギスカン', signSub: 'HOKUSEI JINGISUKAN · 北海道名物',
      signBg: '#27120a', signFg: '#fdba74', signBorder: '#f97316'
    },
    {
      id: 'sp_winter_wear_shop', side: 'west', x: -9.6, z: -7, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0x38bdf8, signJa: '白銀防寒衣裳店', signSub: 'HAKUGIN WINTER WEAR · 防寒服・衣装',
      signBg: '#0c1e33', signFg: '#7dd3fc', signBorder: '#38bdf8'
    },
    {
      id: 'sp_snow_market_shop', side: 'east', x: 9.6, z: 17, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0x0ea5e9, signJa: '二条風ことば市場', signSub: 'NIJO MARKET · 蟹・とうもろこし・道具',
      signBg: '#0b2236', signFg: '#fde047', signBorder: '#38bdf8'
    },
    {
      id: 'sp_onsen_inn', side: 'east', x: 9.6, z: 5, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0x6366f1, signJa: '湯けむり雪見温泉', signSub: 'YUKIMI ONSEN · 露天風呂・ぽかぽか',
      signBg: '#171936', signFg: '#c7d2fe', signBorder: '#818cf8'
    },
    {
      id: 'sp_snow_lantern_hall', side: 'east', x: 9.6, z: -7, w: 6.4, d: 8.6, h: 5.8,
      awningColor: 0xec4899, signJa: 'ススキノ雪灯り堂', signSub: 'SUSUKINO NEON HALL · 札幌ナイト',
      signBg: '#260d24', signFg: '#f9a8d4', signBorder: '#f472b6'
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
  let snowPoints = null;
  let npcInst = null;
  let pedInst = null;
  let _animDummy = null;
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

  // Pure Airport Flight Unlock Quest helpers (used by game.js, okinawa-system.js & stub tests)
  function isSapporoUnlocked(study) {
    const S = study || window.KotobaStudy;
    if (!S) return false;
    if (typeof S.isZoneUnlocked === 'function') return !!S.isZoneUnlocked('sapporo');
    return !!(S.profile && Array.isArray(S.profile.unlockedZones) && S.profile.unlockedZones.includes('sapporo'));
  }

  function getFlightQuestStatus(study) {
    const unlocked = isSapporoUnlocked(study);
    return {
      unlocked,
      action: unlocked ? 'fast_travel' : 'flight_quest',
      targetZone: 'sapporo',
      lessonId: FLIGHT_TICKET_LESSON.id
    };
  }

  function completeFlightUnlock(study) {
    const S = study || window.KotobaStudy;
    if (!S) return { ok: false, newlyUnlocked: false };
    let newlyUnlocked = false;
    if (typeof S.unlockZone === 'function') {
      newlyUnlocked = !!S.unlockZone('sapporo');
    } else if (S.profile) {
      if (!Array.isArray(S.profile.unlockedZones)) {
        S.profile.unlockedZones = ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'];
      }
      if (!S.profile.unlockedZones.includes('sapporo')) {
        S.profile.unlockedZones.push('sapporo');
        newlyUnlocked = true;
      }
      if (typeof S.saveProfile === 'function') S.saveProfile();
    }
    if (typeof S.updateTownProgress === 'function') {
      S.updateTownProgress('sapporo', { unlocked: true, waypointUnlocked: true, questsDone: 1 });
    }
    if (typeof S.markCompleted === 'function') {
      S.markCompleted('zoneLessons', FLIGHT_TICKET_LESSON.id);
    }
    return { ok: true, newlyUnlocked, unlocked: isSapporoUnlocked(S) };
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
    return SAPPORO_NPCS.filter((n) => isNpcDone(n, study)).length;
  }

  function makeLabel(cls, html) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    el.style.display = 'none';
    if (labelLayer) labelLayer.appendChild(el);
    return el;
  }

  // Shared procedural geometry batcher (merges static props by material to keep draw calls low)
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
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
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
      const us = uvScale || 0.2;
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

  // UV helper for pixel rect (px, py, pw, ph) inside W x H canvas
  function uvCell(px, py, pw, ph, W, H) {
    const epsX = 1 / W, epsY = 1 / H;
    return [
      px / W + epsX,
      1 - (py + ph) / H + epsY,
      (px + pw) / W - epsX,
      1 - py / H - epsY
    ];
  }

  // Draw one stylized sign cell onto a 2D canvas (Node-mock-safe Canvas2D APIs only)
  function drawSignCell(ctx, px, py, pw, ph, mainText, subText, bg, fg, border, mainPx, subPx) {
    ctx.fillStyle = bg || '#0c1e33';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = border || '#7cc4e8';
    ctx.lineWidth = Math.max(4, Math.round(pw * 0.024));
    ctx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
    ctx.strokeStyle = fg || '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 10, py + 10, pw - 20, ph - 20);
    ctx.fillStyle = fg || '#fde047';
    ctx.font = `bold ${mainPx || 22}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(mainText, px + pw * 0.5, py + ph * (subText ? 0.48 : 0.58));
    if (subText) {
      ctx.font = `bold ${subPx || 11}px sans-serif`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(subText, px + pw * 0.5, py + ph * 0.8);
    }
  }

  // Canvas textures (strictly <= 512px)
  // 512x512 Master Sign Atlas: 6 Susukino shops + Airport + Odori Arch + Clock Tower 1881 Dial + TV Tower Clock + Ramen Yokocho Arch + Odori Info Map
  function makeSapporoSignAtlas() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0c1e33';
    ctx.fillRect(0, 0, 512, 512);
    const uvs = {};

    // Rows 0..2 (y = 0..288): 6 Susukino virtual shop signs (256 x 96 each)
    SAPPORO_SHOPS.forEach((sh, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = col * 256, py = row * 96;
      drawSignCell(ctx, px, py, 256, 96, sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signBorder, 21, 10);
      uvs[sh.id] = uvCell(px, py, 256, 96, 512, 512);
    });

    // Row 3 (y = 288..376): Airport Gate & Odori Snow Festival Arch (256 x 88 each)
    drawSignCell(ctx, 0, 288, 256, 88, '新千歳空港ゲート', '那覇(沖縄) / 羽田(渋谷) フライト', '#0c1e33', '#fde047', '#7cc4e8', 21, 11);
    uvs.airport = uvCell(0, 288, 256, 88, 512, 512);
    drawSignCell(ctx, 256, 288, 256, 88, 'さっぽろ大通・雪まつり', 'ODORI SNOW FESTIVAL · なまら綺麗！', '#0c1e33', '#bae6fd', '#f6a84c', 19, 10);
    uvs.odoriArch = uvCell(256, 288, 256, 88, 512, 512);

    // Row 4 Left (0, 376, 136, 136): Sapporo Clock Tower 1881 Boston 4-Faced Clock Dial
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 376, 136, 136);
    const ccx = 68, ccy = 444, cr = 56;
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(ccx, ccy, cr + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.beginPath();
    ctx.arc(ccx, ccy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ccx, ccy, cr - 2, 0, Math.PI * 2);
    ctx.stroke();
    // 12 crisp clock hour ticks
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
      const rIn = (h % 3 === 0) ? cr - 15 : cr - 10;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = (h % 3 === 0) ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(ccx + Math.cos(a) * rIn, ccy + Math.sin(a) * rIn);
      ctx.lineTo(ccx + Math.cos(a) * (cr - 4), ccy + Math.sin(a) * (cr - 4));
      ctx.stroke();
    }
    // Clock hands (classic 10:10 silhouette)
    ctx.strokeStyle = '#0f172a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ccx, ccy);
    ctx.lineTo(ccx - 24, ccy - 18);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(ccx, ccy);
    ctx.lineTo(ccx + 32, ccy - 22);
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(ccx, ccy, 5, 0, Math.PI * 2);
    ctx.fill();
    uvs.clockDial = uvCell(0, 376, 136, 136, 512, 512);

    // Row 4 Mid-Top (136, 376, 180, 68): Sapporo TV Tower Illuminated Clock
    ctx.fillStyle = '#09111f';
    ctx.fillRect(136, 376, 180, 68);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(139, 379, 174, 62);
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('19:30', 226, 418);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('さっぽろテレビ塔', 226, 435);
    uvs.tvClock = uvCell(136, 376, 180, 68, 512, 512);

    // Row 4 Mid-Bottom (136, 444, 180, 68): Fictional Ramen Yokocho Alley Arch Sign
    drawSignCell(ctx, 136, 444, 180, 68, 'さっぽろ ラーメン横丁', '味噌ラーメン・十七軒', '#291008', '#fde047', '#ef4444', 15, 10);
    uvs.ramenArch = uvCell(136, 444, 180, 68, 512, 512);

    // Row 4 Right (316, 376, 196, 136): Odori Park Festival Info Map Board
    ctx.fillStyle = '#0c1e33';
    ctx.fillRect(316, 376, 196, 136);
    ctx.strokeStyle = '#7cc4e8';
    ctx.lineWidth = 4;
    ctx.strokeRect(320, 380, 188, 128);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('大通雪まつり 会場案内', 414, 400);
    // Mini linear park schematic
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(334, 412, 160, 44);
    ctx.fillStyle = '#0284c7';
    for (let k = 0; k < 4; k++) {
      ctx.fillRect(342 + k * 38, 420, 26, 26);
    }
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(474, 418, 14, 30);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('雪の城 · 柴犬 · フクロウ · 白鳥', 414, 476);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('ライトアップ 22:00まで', 414, 496);
    uvs.infoBoard = uvCell(316, 376, 196, 136, 512, 512);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, uvs };
  }

  // 512x512 Susukino Neon Blade Signs + Fictional Crossing Billboard + Menu Board + Festival Banner + Noren Curtains
  // STRICTLY fictional generic Japanese winter/food terms (zero real brands/logos!)
  function makeNeonAndNorenAtlas() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0c1628';
    ctx.fillRect(0, 0, 512, 512);

    // Top half (y = 0..256): 8 Vertical Susukino Sode-Kanban Blade Signs (64 x 256 each)
    const blades = [
      { chars: 'すすきの', bg: '#581c5c', fg: '#fef08a', bd: '#f472b6' },
      { chars: '味噌拉麺', bg: '#991b1b', fg: '#fde047', bd: '#fb923c' },
      { chars: '雪まつり', bg: '#0c4a6e', fg: '#bae6fd', bd: '#38bdf8' },
      { chars: '北の温泉', bg: '#312e81', fg: '#e0e7ff', bd: '#818cf8' },
      { chars: '雪見酒場', bg: '#134e4a', fg: '#5eead4', bd: '#2dd4bf' },
      { chars: '北海海鮮', bg: '#78350f', fg: '#fde68a', bd: '#f59e0b' },
      { chars: '雪灯り堂', bg: '#881337', fg: '#fbcfe8', bd: '#fb7185' },
      { chars: '札幌名物', bg: '#0f172a', fg: '#7dd3fc', bd: '#38bdf8' }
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
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      for (let c = 0; c < b.chars.length; c++) {
        ctx.fillText(b.chars[c], px + 32, 54 + c * 56);
      }
      bladeUvs.push(uvCell(px, 0, 64, 256, 512, 512));
    });

    // Bottom-Left (0, 256, 256, 256): Giant Fictional Susukino Crossing Billboard (snow crystal + ramen bowl motif, NO real brands)
    ctx.fillStyle = '#091529';
    ctx.fillRect(0, 256, 256, 256);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 7;
    ctx.strokeRect(6, 262, 244, 244);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 270, 228, 228);
    // Decorative neon header bar
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(20, 276, 216, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAPPORO WINTER NIGHT', 128, 295);
    // Stylized geometric 6-spoke snowflake (left)
    const sx = 72, sy = 356;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 4;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a) * 32, sy + Math.sin(a) * 32);
      ctx.stroke();
    }
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    // Stylized steaming miso ramen bowl icon (right)
    const rx = 182, ry = 368;
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(rx, ry, 28, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(rx - 26, ry - 5, 52, 8);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    for (let st = -14; st <= 14; st += 14) {
      ctx.beginPath();
      ctx.moveTo(rx + st, ry - 12);
      ctx.lineTo(rx + st + 4, ry - 32);
      ctx.stroke();
    }
    // Bold fictional Susukino typography
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('すすきの', 128, 444);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('雪と味噌ラーメンの街', 128, 480);
    const billboardUv = uvCell(0, 256, 256, 256, 512, 512);

    // Bottom-Right Top-Left (256, 256, 128, 128): Ramen Yokocho Wooden Menu Board
    ctx.fillStyle = '#432616';
    ctx.fillRect(256, 256, 128, 128);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(260, 260, 120, 120);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('お品書き', 320, 284);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('濃厚味噌 900円', 320, 310);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('バターコーン', 320, 334);
    ctx.fillText('辛みそ・焼豚', 320, 358);
    const menuUv = uvCell(256, 256, 128, 128, 512, 512);

    // Bottom-Right Top-Right (384, 256, 128, 128): Odori Snow Festival Banner Flag
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(384, 256, 128, 128);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.strokeRect(389, 261, 118, 118);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('さっぽろ', 448, 296);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('雪まつり', 448, 334);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('ODORI PARK', 448, 364);
    const bannerUv = uvCell(384, 256, 128, 128, 512, 512);

    // Bottom-Right Bottom (256..512, 384..512): 4 Split Noren Curtain Panels (64 x 128 each)
    const norens = [
      { k: '拉', bg: '#1e3a5f', fg: '#fef3c7' },
      { k: '麺', bg: '#991b1b', fg: '#fde047' },
      { k: '味', bg: '#7c2d12', fg: '#fef3c7' },
      { k: '雪', bg: '#0c4a6e', fg: '#bae6fd' }
    ];
    const norenUvs = [];
    norens.forEach((nr, i) => {
      const px = 256 + i * 64;
      ctx.fillStyle = nr.bg;
      ctx.fillRect(px, 384, 64, 128);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(px, 384, 64, 12);
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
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

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, bladeUvs, billboardUv, menuUv, bannerUv, norenUvs };
  }

  // 256x256 Sapporo Clock Tower Horizontal White Clapboard Siding Texture
  function makeClapboardTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = (y % 32 === 0) ? '#ffffff' : '#f1f5f9';
      ctx.fillRect(0, y, 256, 13);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, y + 13, 256, 3);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // 256x256 Susukino Multi-Storey Winter Entertainment Building Window Grid Texture
  function makeSusukinoTowerTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#182234';
    ctx.fillRect(0, 0, 256, 256);
    const winCols = ['#fde68a', '#38bdf8', '#fb923c', '#1e293b', '#f472b6', '#bae6fd', '#ffcf87', '#0f172a'];
    for (let r = 0; r < 4; r++) {
      const fy = r * 64;
      // Floor concrete slab + dusted snow ledge
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, fy, 256, 8);
      ctx.fillStyle = '#e2eef8';
      ctx.fillRect(0, fy + 8, 256, 3);
      for (let c = 0; c < 4; c++) {
        const wx = 12 + c * 62;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(wx - 2, fy + 16, 48, 38);
        ctx.fillStyle = winCols[(r * 5 + c * 3) % winCols.length];
        ctx.fillRect(wx, fy + 18, 44, 34);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(wx + 21, fy + 18, 2, 34);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // Custom Barrel Chochin Lantern Geometry for Ramen Yokocho
  function makeChochinGeo(rMid, rEnd, h, rSegs, vSegs) {
    const b = createGeoBuilder();
    const rs = rSegs || 8, vs = vSegs || 5;
    for (let j = 0; j < vs; j++) {
      const t0 = j / vs, t1 = (j + 1) / vs;
      const y0 = (t0 - 0.5) * h, y1 = (t1 - 0.5) * h;
      const rad0 = rEnd + (rMid - rEnd) * Math.sin(t0 * Math.PI);
      const rad1 = rEnd + (rMid - rEnd) * Math.sin(t1 * Math.PI);
      for (let i = 0; i < rs; i++) {
        const a0 = (i / rs) * Math.PI * 2, a1 = ((i + 1) / rs) * Math.PI * 2;
        const p0 = [rad0 * Math.sin(a0), y0, rad0 * Math.cos(a0)];
        const p1 = [rad0 * Math.sin(a1), y0, rad0 * Math.cos(a1)];
        const p2 = [rad1 * Math.sin(a1), y1, rad1 * Math.cos(a1)];
        const p3 = [rad1 * Math.sin(a0), y1, rad1 * Math.cos(a0)];
        b.quad(p0, p1, p2, p3, 0, 0, 1, 1);
      }
    }
    return b.build();
  }

  // Custom Small Citizen Snow Statue Geometry (for Odori Park citizen statues row — 1 instanced DC!)
  function makeCitizenSnowmanGeo() {
    const b = createGeoBuilder();
    // Low carved snow plinth block
    b.box(0, 0.22, 0, 1.15, 0.44, 1.15);
    // Tiered sculpted snow statue silhouette (plump body + round head + side ears/wings)
    b.ellipsoid(0, 0.88, 0, 0.46, 0.48, 0.46, 8, 5);
    b.ellipsoid(0, 1.54, 0, 0.34, 0.34, 0.34, 8, 5);
    b.cyl(-0.18, 1.92, 0, 0.04, 0.12, 0.26, 5, 0, 0, 0.2);
    b.cyl(0.18, 1.92, 0, 0.04, 0.12, 0.26, 5, 0, 0, -0.2);
    return b.build();
  }

  // Helper: Authentic 5-pointed Goryo Red Star (五稜星) emblem for Sapporo Clock Tower (17 stars!)
  function addRedStar(b, cx, cy, cz, r, facing) {
    const rIn = r * 0.42;
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const rad = (i % 2 === 0) ? r : rIn;
      const u = Math.cos(a) * rad;
      const v = Math.sin(a) * rad;
      if (facing === '+x') pts.push([cx, cy + v, cz - u]);
      else if (facing === '-x') pts.push([cx, cy + v, cz + u]);
      else if (facing === '+z') pts.push([cx + u, cy + v, cz]);
      else pts.push([cx - u, cy + v, cz]);
    }
    const center = [cx, cy, cz];
    for (let i = 0; i < 10; i++) {
      const p1 = pts[i], p2 = pts[(i + 1) % 10];
      b.tri(center[0], center[1], center[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    }
  }

  function makeSapporoGroundTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    const toPx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * 512;
    const toPz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * 512;

    // Fresh snow white base
    ctx.fillStyle = '#e7f2fa';
    ctx.fillRect(0, 0, 512, 512);

    // Packed snowdrifts around perimeter
    ctx.fillStyle = '#f4f9fd';
    ctx.fillRect(toPx(-32), toPz(-44), toPx(32) - toPx(-32), toPz(52) - toPz(-44));

    // Odori Park Snow Festival Plaza (z = 22..34) & North TV Tower Plaza (z = -34..-15)
    ctx.fillStyle = '#d7ecf8';
    ctx.fillRect(toPx(-23), toPz(22), toPx(23) - toPx(-23), toPz(35) - toPz(22));
    ctx.fillRect(toPx(-23), toPz(-34), toPx(23) - toPx(-23), toPz(-15) - toPz(-34));

    // Footprint-packed snow paths connecting Odori sculptures & TV Tower axis
    ctx.fillStyle = '#c8dfee';
    ctx.fillRect(toPx(-18), toPz(24.2), toPx(18) - toPx(-18), toPz(26.6) - toPz(24.2));
    ctx.fillRect(toPx(-18), toPz(-24.0), toPx(18) - toPx(-18), toPz(-21.2) - toPz(-24.0));

    // Susukino Cleared Winter Asphalt Boulevard (x = -6.4..6.4, z = -16..24) & Crossing (z = -15..-11.2)
    ctx.fillStyle = '#334155';
    ctx.fillRect(toPx(-6.2), toPz(-15.2), toPx(6.2) - toPx(-6.2), toPz(24.2) - toPz(-15.2));
    ctx.fillRect(toPx(-36), toPz(-15.0), toPx(36) - toPx(-36), toPz(-11.4) - toPz(-15.0));
    // Snow-dusted icy curb banks hugging Susukino sidewalks
    ctx.fillStyle = '#d8eaf6';
    ctx.fillRect(toPx(-6.6), toPz(-12.0), toPx(-5.1) - toPx(-6.6), toPz(23.6) - toPz(-12.0));
    ctx.fillRect(toPx(5.1), toPz(-12.0), toPx(6.6) - toPx(5.1), toPz(23.6) - toPz(-12.0));

    // Odori Cleared Stone Axis (north & south of Susukino)
    ctx.fillStyle = '#cfe4f2';
    ctx.fillRect(toPx(-6.4), toPz(24.2), toPx(6.4) - toPx(-6.4), toPz(48) - toPz(24.2));
    ctx.fillRect(toPx(-6.4), toPz(-34), toPx(6.4) - toPx(-6.4), toPz(-15.2) - toPz(-34));
    ctx.fillStyle = '#dcecf7';
    ctx.fillRect(toPx(-3.0), toPz(24.2), toPx(3.0) - toPx(-3.0), toPz(46) - toPz(24.2));
    ctx.fillRect(toPx(-3.0), toPz(-34), toPx(3.0) - toPx(-3.0), toPz(-15.2) - toPz(-34));

    // Susukino Crossing Zebra Crosswalk Stripes (crisp white in snow!)
    ctx.fillStyle = '#f8fafc';
    for (let sx = -4.6; sx <= 4.6; sx += 1.15) {
      ctx.fillRect(toPx(sx - 0.34), toPz(-11.6), toPx(sx + 0.34) - toPx(sx - 0.34), toPz(-9.8) - toPz(-11.6));
      ctx.fillRect(toPx(sx - 0.34), toPz(-16.0), toPx(sx + 0.34) - toPx(sx - 0.34), toPz(-14.6) - toPz(-16.0));
      ctx.fillRect(toPx(sx - 0.34), toPz(21.4), toPx(sx + 0.34) - toPx(sx - 0.34), toPz(23.0) - toPz(21.4));
    }
    // East/West tramway crosswalk stripes flanking Susukino crossing
    for (let sz = -14.5; sz <= -11.9; sz += 0.85) {
      ctx.fillRect(toPx(-8.2), toPz(sz - 0.24), toPx(-6.4) - toPx(-8.2), toPz(sz + 0.24) - toPz(sz - 0.24));
      ctx.fillRect(toPx(6.4), toPz(sz - 0.24), toPx(8.2) - toPx(6.4), toPz(sz + 0.24) - toPz(sz - 0.24));
    }
    // Tramway trackbed paving strip along z = -13.2
    ctx.fillStyle = '#475569';
    ctx.fillRect(toPx(-56), toPz(-13.85), toPx(56) - toPx(-56), toPz(-12.55) - toPz(-13.85)); // cycle 376: tramway crosses Nijo street

    // West Clock Tower Courtyard & Snowy Path (x = -24..-13, z = -4..12)
    ctx.fillStyle = '#dbeaf5';
    ctx.fillRect(toPx(-24), toPz(-4), toPx(-13) - toPx(-24), toPz(12) - toPz(-4));
    ctx.fillStyle = '#c5dceb';
    ctx.fillRect(toPx(-15.8), toPz(-4), toPx(-13.6) - toPx(-15.8), toPz(12) - toPz(-4));

    // Ramen Yokocho Narrow Alley Flagstone Paving (west cross-lane & rear lane)
    ctx.fillStyle = '#4a3d38';
    ctx.fillRect(toPx(-13.2), toPz(9.4), toPx(-6.2) - toPx(-13.2), toPz(12.6) - toPz(9.4));
    ctx.fillRect(toPx(-26.0), toPz(12.2), toPx(-12.8) - toPx(-26.0), toPz(21.8) - toPz(12.2));

    // Subtle icy tile bands along Odori & Susukino
    ctx.strokeStyle = 'rgba(124, 196, 232, 0.30)';
    ctx.lineWidth = 1.4;
    for (let z = -30; z <= 46; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-6.4), py);
      ctx.lineTo(toPx(6.4), py);
      ctx.stroke();
    }

    // Cycle 376: Nijo seafood street — lane, connectors, crab plaza, deck.
    ctx.fillStyle = '#d9e9f4';
    ctx.fillRect(toPx(37), toPz(-32), toPx(45) - toPx(37), toPz(40) - toPz(-32)); // market lane
    ctx.fillStyle = '#e2eff8';
    ctx.fillRect(toPx(13), toPz(22), toPx(45) - toPx(13), toPz(29) - toPz(22)); // south connector
    ctx.fillRect(toPx(13), toPz(-20), toPx(45) - toPx(13), toPz(-13) - toPz(-20)); // north connector (tram crossing)
    ctx.fillStyle = '#eef6fb';
    ctx.fillRect(toPx(37), toPz(29), toPx(56) - toPx(37), toPz(40) - toPz(29)); // snow-crab plaza
    ctx.fillRect(toPx(37), toPz(-35), toPx(53) - toPx(37), toPz(-29) - toPz(-35)); // Moiwa deck promenade
    ctx.fillStyle = '#c9dfee';
    ctx.fillRect(toPx(45), toPz(-29), toPx(52.6) - toPx(45), toPz(29) - toPz(-29)); // east shop apron
    ctx.fillRect(toPx(30.4), toPz(-12), toPx(37) - toPx(30.4), toPz(21) - toPz(-12)); // west shop apron
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.30)';
    ctx.lineWidth = 1.2;
    for (let z = -30; z <= 38; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(37), py);
      ctx.lineTo(toPx(45), py);
      ctx.stroke();
    }

    // Cycle 490: Tanukikoji west district — arcade lane, connectors,
    // Susukino tanuki plaza, Nakajima frozen-pond promenade.
    ctx.fillStyle = '#d9e9f4';
    ctx.fillRect(toPx(-45), toPz(-32), toPx(-37) - toPx(-45), toPz(40) - toPz(-32)); // arcade lane
    ctx.fillStyle = '#e2eff8';
    ctx.fillRect(toPx(-45), toPz(22), toPx(-13) - toPx(-45), toPz(29) - toPz(22)); // south connector
    ctx.fillRect(toPx(-45), toPz(-20), toPx(-13) - toPx(-45), toPz(-13) - toPz(-20)); // north connector (tram crossing)
    ctx.fillStyle = '#eef6fb';
    ctx.fillRect(toPx(-56), toPz(29), toPx(-37) - toPx(-56), toPz(40) - toPz(29)); // tanuki plaza
    ctx.fillRect(toPx(-53), toPz(-35), toPx(-37) - toPx(-53), toPz(-29) - toPz(-35)); // Nakajima promenade
    ctx.fillStyle = '#c9dfee';
    ctx.fillRect(toPx(-52.6), toPz(-29), toPx(-45) - toPx(-52.6), toPz(29) - toPz(-29)); // west shop apron
    ctx.fillRect(toPx(-37), toPz(-12), toPx(-30.4) - toPx(-37), toPz(21) - toPz(-12)); // east shop apron
    ctx.strokeStyle = 'rgba(219, 39, 119, 0.30)';
    ctx.lineWidth = 1.2;
    for (let z = -30; z <= 38; z += 4) {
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

  // Shared environment batching context (keeps draw calls below 242 baseline while delivering rich photo-accurate Sapporo!)
  function createSapporoEnvContext(grad) {
    const signAtlas = makeSapporoSignAtlas();
    const neonAtlas = makeNeonAndNorenAtlas();
    return {
      grad,
      signAtlas,
      neonAtlas,
      snowB: createGeoBuilder(),
      snowShadeB: createGeoBuilder(),
      iceB: createGeoBuilder(),
      whiteClapboardB: createGeoBuilder(),
      redRoofB: createGeoBuilder(),
      steelRedB: createGeoBuilder(),
      steelWhiteB: createGeoBuilder(),
      darkSteelB: createGeoBuilder(),
      woodWarmB: createGeoBuilder(),
      greenBaseB: createGeoBuilder(),
      towerFacadeB: createGeoBuilder(),
      signAtlasB: createGeoBuilder(),
      neonBladeAtlasB: createGeoBuilder(),
      glowWarmB: createGeoBuilder(),
      floodConeB: createGeoBuilder(),
      steamB: createGeoBuilder(),
      neonRects: [],
      chochins: [],
      stools: [],
      sleepers: [],
      miniStatues: []
    };
  }

  // Add a 3-panel split cloth noren curtain into env.neonBladeAtlasB
  function addNorenCurtain(env, cx, yTop, cz, totalW, h, facing, kanjiStartIdx) {
    const uvs = env.neonAtlas.norenUvs;
    const panels = 3;
    const gap = 0.06;
    const pw = (totalW - gap * (panels - 1)) / panels;
    const cy = yTop - h * 0.5;
    for (let i = 0; i < panels; i++) {
      const uv = uvs[(kanjiStartIdx + i) % uvs.length];
      const off = -totalW * 0.5 + pw * 0.5 + i * (pw + gap);
      if (facing === '+x' || facing === '-x') {
        env.neonBladeAtlasB.signQuad(cx, cy, cz + off, pw, h, facing, uv[0], uv[1], uv[2], uv[3]);
      } else {
        env.neonBladeAtlasB.signQuad(cx + off, cy, cz, pw, h, facing, uv[0], uv[1], uv[2], uv[3]);
      }
    }
    if (facing === '+x' || facing === '-x') {
      env.woodWarmB.box(cx, yTop + 0.03, cz, 0.06, 0.06, totalW + 0.14);
    } else {
      env.woodWarmB.box(cx, yTop + 0.03, cz, totalW + 0.14, 0.06, 0.06);
    }
  }

  // Add a tiny Ramen Yokocho miso-ramen stall front flush onto a wall (zero extra draw calls!)
  function addRamenYokochoStall(env, wx, wz, facing, idx, withStools) {
    const dirX = facing === '+x' ? 1 : (facing === '-x' ? -1 : 0);
    const dirZ = facing === '+z' ? 1 : (facing === '-z' ? -1 : 0);
    const isX = dirX !== 0;
    const w = 2.55;
    // Cedar timber doorframe & lower wainscot backing
    env.woodWarmB.box(
      wx + dirX * 0.08, 1.55, wz + dirZ * 0.08,
      isX ? 0.16 : w, 3.1, isX ? w : 0.16
    );
    // Warm glowing sliding shoji/glass interior window
    env.glowWarmB.box(
      wx + dirX * 0.16, 1.62, wz + dirZ * 0.16,
      isX ? 0.05 : 1.72, 1.55, isX ? 1.72 : 0.05
    );
    // Vertical timber lattice bars over warm window
    for (let m = -0.55; m <= 0.56; m += 0.55) {
      env.woodWarmB.box(
        wx + dirX * 0.20 + (isX ? 0 : m), 1.62, wz + dirZ * 0.20 + (isX ? m : 0),
        0.05, 1.56, 0.05
      );
    }
    // Sloped low timber eave + fresh white snow cap on the eave
    env.woodWarmB.box(
      wx + dirX * 0.36, 2.86, wz + dirZ * 0.36,
      isX ? 0.64 : w + 0.12, 0.14, isX ? w + 0.12 : 0.64,
      isX ? 0 : dirZ * 0.18, 0, isX ? -dirX * 0.18 : 0
    );
    env.snowB.box(
      wx + dirX * 0.38, 2.98, wz + dirZ * 0.38,
      isX ? 0.60 : w + 0.08, 0.13, isX ? w + 0.08 : 0.60,
      isX ? 0 : dirZ * 0.18, 0, isX ? -dirX * 0.18 : 0
    );
    // Split cloth noren curtain (ラーメン / 味噌 / 雪)
    addNorenCurtain(env, wx + dirX * 0.42, 2.58, wz + dirZ * 0.42, 1.68, 0.68, facing, idx);
    // Wooden menu board beside door
    const menuUv = env.neonAtlas.menuUv;
    env.neonBladeAtlasB.signQuad(
      wx + dirX * 0.22 + (isX ? 0 : 0.96),
      1.68,
      wz + dirZ * 0.22 + (isX ? 0.96 : 0),
      0.56, 0.78, facing, menuUv[0], menuUv[1], menuUv[2], menuUv[3]
    );
    // Hanging warm chochin lantern under eave corner
    env.chochins.push({
      x: wx + dirX * 0.50 + (isX ? 0 : -0.92),
      y: 2.52,
      z: wz + dirZ * 0.50 + (isX ? -0.92 : 0),
      s: 0.62,
      col: (idx % 2 === 0) ? 0xef4444 : 0xfef3c7
    });
    // Rising steam puffs rolling out from warm doorway into cold Sapporo night air
    const sx = wx + dirX * 0.55, sz = wz + dirZ * 0.55;
    env.steamB.ellipsoid(sx, 2.35, sz, 0.34, 0.26, 0.34, 6, 5);
    env.steamB.ellipsoid(sx + dirX * 0.18, 2.95, sz + dirZ * 0.18, 0.44, 0.34, 0.44, 6, 5);
    env.steamB.ellipsoid(sx + dirX * 0.28, 3.55, sz + dirZ * 0.28, 0.52, 0.36, 0.52, 6, 5);

    // Exterior timber counter ledge & tucked counter stools (inside existing collider margin!)
    if (withStools) {
      env.woodWarmB.box(
        wx + dirX * 0.28, 0.88, wz + dirZ * 0.28,
        isX ? 0.28 : 1.5, 0.08, isX ? 1.5 : 0.28
      );
      [-0.44, 0.44].forEach((off) => {
        env.stools.push({
          x: wx + dirX * 0.38 + (isX ? 0 : off),
          z: wz + dirZ * 0.38 + (isX ? off : 0),
          col: (idx % 2 === 0) ? 0xb91c1c : 0x78350f
        });
      });
    }
  }

  // Flush all merged static builders & instanced arrays into the scene group
  function flushSapporoEnvContext(group, env) {
    const g = env.grad;
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    addBuiltMesh(group, env.snowB, new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: g }));
    addBuiltMesh(group, env.snowShadeB, new THREE.MeshToonMaterial({ color: 0xcbe3f6, gradientMap: g }));
    addBuiltMesh(group, env.iceB, new THREE.MeshToonMaterial({ color: 0x7cc4e8, gradientMap: g }));
    addBuiltMesh(group, env.whiteClapboardB, new THREE.MeshToonMaterial({ map: makeClapboardTexture(), gradientMap: g }));
    addBuiltMesh(group, env.redRoofB, new THREE.MeshToonMaterial({ color: 0xb91c1c, gradientMap: g }));
    addBuiltMesh(group, env.steelRedB, new THREE.MeshToonMaterial({ color: 0xdc2626, gradientMap: g }));
    addBuiltMesh(group, env.steelWhiteB, new THREE.MeshToonMaterial({ color: 0xe2e8f0, gradientMap: g }));
    addBuiltMesh(group, env.darkSteelB, new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: g }));
    addBuiltMesh(group, env.woodWarmB, new THREE.MeshToonMaterial({ color: 0x5c3824, gradientMap: g }));
    addBuiltMesh(group, env.greenBaseB, new THREE.MeshToonMaterial({ color: 0x0f766e, gradientMap: g }));
    addBuiltMesh(group, env.towerFacadeB, new THREE.MeshToonMaterial({ map: makeSusukinoTowerTexture(), gradientMap: g }));
    addBuiltMesh(group, env.signAtlasB, new THREE.MeshBasicMaterial({ map: env.signAtlas.tex, side: THREE.DoubleSide }));
    addBuiltMesh(group, env.neonBladeAtlasB, new THREE.MeshBasicMaterial({ map: env.neonAtlas.tex, side: THREE.DoubleSide }));
    addBuiltMesh(group, env.glowWarmB, new THREE.MeshBasicMaterial({ color: 0xffe4a3, side: THREE.DoubleSide }));
    addBuiltMesh(group, env.floodConeB, new THREE.MeshBasicMaterial({
      color: 0xbae6fd, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false
    }));
    addBuiltMesh(group, env.steamB, new THREE.MeshBasicMaterial({
      color: 0xf8fafc, transparent: true, opacity: 0.30, depthWrite: false
    }));

    // 1. Layered Susukino Neon Bars, LED Dots, Traffic Signals & TV Tower Accents (1 instanced DC)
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

    // 2. Ramen Yokocho & Alley Barrel Chochin Lanterns + Caps (2 instanced DCs)
    if (env.chochins.length > 0) {
      const n = env.chochins.length;
      const bodyInst = new THREE.InstancedMesh(
        makeChochinGeo(0.26, 0.13, 0.56, 8, 5),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
        n
      );
      const capInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.06, 7),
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

        dummy.position.set(c.x, c.y + 0.28 * sc, c.z);
        dummy.updateMatrix();
        capInst.setMatrixAt(i * 2, dummy.matrix);
        dummy.position.set(c.x, c.y - 0.28 * sc, c.z);
        dummy.updateMatrix();
        capInst.setMatrixAt(i * 2 + 1, dummy.matrix);
      });
      bodyInst.instanceMatrix.needsUpdate = true;
      capInst.instanceMatrix.needsUpdate = true;
      if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
      group.add(bodyInst, capInst);
    }

    // 3. Ramen Yokocho Wooden/Red Counter Stools (1 instanced DC)
    if (env.stools.length > 0) {
      const stoolInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.20, 0.15, 0.54, 7),
        new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: g }),
        env.stools.length
      );
      env.stools.forEach((st, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.position.set(st.x, 0.27, st.z);
        dummy.updateMatrix();
        stoolInst.setMatrixAt(i, dummy.matrix);
        colTmp.setHex(st.col);
        stoolInst.setColorAt(i, colTmp);
      });
      stoolInst.instanceMatrix.needsUpdate = true;
      if (stoolInst.instanceColor) stoolInst.instanceColor.needsUpdate = true;
      group.add(stoolInst);
    }

    // 4. Sapporo Shiden Streetcar Tramway Paving Sleepers (1 instanced DC)
    if (env.sleepers.length > 0) {
      const slInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.24, 0.03, 1.65),
        new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: g }),
        env.sleepers.length
      );
      env.sleepers.forEach((sl, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.position.set(sl.x, 0.02, sl.z);
        dummy.updateMatrix();
        slInst.setMatrixAt(i, dummy.matrix);
      });
      slInst.instanceMatrix.needsUpdate = true;
      group.add(slInst);
    }

    // 5. Odori Park Citizen Snow Statues Row (1 instanced DC)
    if (env.miniStatues.length > 0) {
      const stInst = new THREE.InstancedMesh(
        makeCitizenSnowmanGeo(),
        new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: g }),
        env.miniStatues.length
      );
      env.miniStatues.forEach((ms, i) => {
        dummy.rotation.set(0, ms.ry || 0, 0);
        dummy.scale.setScalar(ms.s || 1);
        dummy.position.set(ms.x, 0, ms.z);
        dummy.updateMatrix();
        stInst.setMatrixAt(i, dummy.matrix);
      });
      stInst.instanceMatrix.needsUpdate = true;
      group.add(stInst);
    }
  }

  // 1. New Chitose Airport Arrival Gate, Odori Snow Festival Arch & 4 Detailed Odori Snow Sculptures
  function buildAirportAndSnowFestival(group, grad, env) {
    const uvs = env.signAtlas.uvs;
    const bannerUv = env.neonAtlas.bannerUv;

    // --- New Chitose Airport Flight Gate Canopy (z = 49.0, exact boxCollider preserved) ---
    env.darkSteelB.box(0, 2.2, 49.0, 11.8, 4.4, 2.2);
    env.iceB.box(0, 4.1, 49.0, 12.0, 0.52, 2.35);
    env.neonRects.push({ x: 0, y: 3.55, z: 47.82, sx: 11.9, sy: 0.24, sz: 0.14, ry: 0, col: 0xfbbf24 });
    env.snowB.box(0, 4.68, 49.0, 12.8, 0.62, 3.6);
    env.glowWarmB.box(-4.2, 1.65, 47.85, 2.1, 2.4, 0.08);
    env.glowWarmB.box(4.2, 1.65, 47.85, 2.1, 2.4, 0.08);
    env.signAtlasB.signQuad(0, 2.65, 47.80, 6.4, 1.55, '-z', uvs.airport[0], uvs.airport[1], uvs.airport[2], uvs.airport[3]);
    boxColliders.push({ minX: -6.2, maxX: 6.2, minZ: 47.6, maxZ: 50.8 });

    // --- Odori Park Snow Festival Entrance Arch (大通雪まつり アーチ, z = 25, exact colliders preserved) ---
    const az = ODORI_ARCH_POS.z;
    [-1, 1].forEach((side) => {
      const px = side * 6.0;
      // Stepped carved ice-block pedestal + snow tower column + illuminated light strip
      env.iceB.box(px, 0.45, az, 1.05, 0.9, 1.05);
      env.snowB.box(px, 3.4, az, 0.66, 5.8, 0.66);
      env.snowShadeB.box(px, 6.45, az, 0.88, 0.4, 0.88);
      env.neonRects.push({ x: px, y: 3.3, z: az + 0.36, sx: 0.20, sy: 5.1, sz: 0.10, ry: 0, col: side < 0 ? 0x7cc4e8 : 0xf6a84c });
      env.neonRects.push({ x: px, y: 3.3, z: az - 0.36, sx: 0.20, sy: 5.1, sz: 0.10, ry: 0, col: side < 0 ? 0x7cc4e8 : 0xf6a84c });
      colliders.push({ x: px, z: az, r: 0.64 });
    });
    // Double-tiered sculpted snow & ice festival beam + illuminated double-sided marquee
    env.iceB.box(0, 6.25, az, 13.6, 0.72, 0.78);
    env.snowB.box(0, 6.72, az, 13.9, 0.34, 0.96);
    env.neonRects.push({ x: 0, y: 6.60, z: az + 0.44, sx: 13.0, sy: 0.14, sz: 0.10, ry: 0, col: 0xbae6fd });
    env.signAtlasB.signQuad(0, 5.30, az + 0.40, 5.8, 1.55, '+z', uvs.odoriArch[0], uvs.odoriArch[1], uvs.odoriArch[2], uvs.odoriArch[3]);
    env.signAtlasB.signQuad(0, 5.30, az - 0.40, 5.8, 1.55, '-z', uvs.odoriArch[0], uvs.odoriArch[1], uvs.odoriArch[2], uvs.odoriArch[3]);

    // --- Odori Festival Banners/Flags & Illuminated Park Info Boards (tucked near existing props, 0 walk blockage) ---
    [
      [-7.2, 29.0], [7.2, 29.0], [-7.2, 21.0], [7.2, 21.0],
      [-7.2, -21.0], [7.2, -21.0], [-7.2, -29.0], [7.2, -29.0]
    ].forEach(([fx, fz]) => {
      const side = fx < 0 ? 1 : -1;
      env.steelWhiteB.cyl(fx, 2.3, fz, 0.045, 0.06, 4.6, 6);
      env.steelWhiteB.box(fx + side * 0.48, 4.15, fz, 0.95, 0.05, 0.05);
      env.neonBladeAtlasB.signQuad(fx + side * 0.48, 3.25, fz, 0.88, 1.65, '+z', bannerUv[0], bannerUv[1], bannerUv[2], bannerUv[3]);
      env.neonBladeAtlasB.signQuad(fx + side * 0.48, 3.25, fz, 0.88, 1.65, '-z', bannerUv[0], bannerUv[1], bannerUv[2], bannerUv[3]);
    });
    // 2 Odori Park Info Map Boards beside the festival entrance corners
    [[-7.5, 22.8, '+z'], [7.5, 22.8, '+z']].forEach(([ix, iz, f]) => {
      env.woodWarmB.box(ix - 0.82, 1.15, iz, 0.12, 2.3, 0.12);
      env.woodWarmB.box(ix + 0.82, 1.15, iz, 0.12, 2.3, 0.12);
      env.woodWarmB.box(ix, 1.65, iz, 1.82, 1.28, 0.14);
      env.snowB.box(ix, 2.38, iz, 2.02, 0.22, 0.44);
      env.signAtlasB.signQuad(ix, 1.65, iz + 0.09, 1.64, 1.12, f, uvs.infoBoard[0], uvs.infoBoard[1], uvs.infoBoard[2], uvs.infoBoard[3]);
    });

    // --- Odori Park Snow-Block Path Edging & Citizen Snow Statues Row (perimeter fringes, zero path obstruction) ---
    for (let sx = -20; sx <= 20; sx += 4.0) {
      if (Math.abs(sx) < 7.2) continue;
      // Low carved snow-block edging along Odori north-park & south-park plaza borders
      env.snowB.box(sx, 0.18, 34.8, 3.6, 0.36, 0.48);
      env.snowB.box(sx, 0.18, -32.8, 3.6, 0.36, 0.48);
    }
    // 22 Instanced Citizen Snow Statues lining the Odori Snow Festival fringes
    const citizenSpots = [
      [-19.5, 35.6, 0.2, 0.95], [-16.2, 35.6, -0.1, 1.05], [-12.5, 35.6, 0.3, 0.9], [-9.2, 35.6, -0.2, 1.0],
      [9.2, 35.6, 0.2, 1.0], [12.5, 35.6, -0.3, 0.92], [16.2, 35.6, 0.1, 1.08], [19.5, 35.6, -0.2, 0.94],
      [-23.2, 28.5, 1.4, 1.0], [-23.2, 25.0, 1.5, 0.92], [23.2, 28.5, -1.4, 1.0], [23.2, 25.0, -1.5, 0.92],
      [-23.2, -16.5, 1.5, 0.98], [-23.2, -20.0, 1.3, 0.9], [23.2, -16.5, -1.5, 0.98], [23.2, -20.0, -1.3, 0.9],
      [-19.0, -30.0, 0.3, 0.92], [-15.2, -30.5, 0.1, 1.02], [15.2, -30.5, -0.1, 1.02], [19.0, -30.0, -0.3, 0.92],
      [-24.2, 31.8, 1.2, 0.88], [24.2, 31.8, -1.2, 0.88]
    ];
    citizenSpots.forEach(([cx, cz, ry, s]) => {
      env.miniStatues.push({ x: cx, z: cz, ry, s });
    });

    // --- 4 Detailed Procedural Odori Snow Sculptures (exact coords & r = 2.8 colliders preserved!) ---
    const sculptureCoords = [
      SNOW_SCULPTURE_CASTLE,
      SNOW_SCULPTURE_SHIBA,
      SNOW_SCULPTURE_OWL,
      SNOW_SCULPTURE_SWAN
    ];
    sculptureCoords.forEach((sc, idx) => {
      // Multi-tiered carved ice/snow projection-mapping stage plinth
      env.iceB.box(sc.x, 0.26, sc.z, 5.1, 0.52, 5.1);
      env.snowB.box(sc.x, 0.66, sc.z, 4.5, 0.36, 4.5);
      env.snowShadeB.box(sc.x, 0.88, sc.z, 4.15, 0.12, 4.15);
      // 4 Corner stage floodlights + upward translucent illumination cones
      [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([ox, oz]) => {
        env.darkSteelB.box(sc.x + ox, 0.62, sc.z + oz, 0.24, 0.24, 0.28);
        env.neonRects.push({
          x: sc.x + ox * 0.95, y: 0.74, z: sc.z + oz * 0.95,
          sx: 0.18, sy: 0.12, sz: 0.18, ry: 0,
          col: (idx % 2 === 0) ? 0xbae6fd : 0xfde68a
        });
      });
      // Soft upward light wash cone illuminating the giant snow sculpture
      env.floodConeB.cyl(sc.x, 3.0, sc.z, 2.55, 1.55, 4.5, 10);
      colliders.push({ x: sc.x, z: sc.z, r: 2.8 });
    });

    // Sculpture 1: Giant Odori Snow Castle Replica (雪の城 at -14.5, 28.5 — tiered keep, 4 towers, arches, stairs, relief)
    {
      const cx = SNOW_SCULPTURE_CASTLE.x, cz = SNOW_SCULPTURE_CASTLE.z, y0 = 0.92;
      // Wide lower palace hall with horizontal cornice bands
      env.snowB.box(cx, y0 + 1.15, cz, 3.6, 2.3, 2.8);
      env.snowShadeB.box(cx, y0 + 2.32, cz, 3.76, 0.18, 2.96);
      // Grand carved front staircase & recessed arched castle portal facing +z
      for (let st = 0; st < 4; st++) {
        env.snowB.box(cx, y0 + 0.12 + st * 0.18, cz + 1.85 - st * 0.18, 1.5 - st * 0.12, 0.18, 0.34);
      }
      env.snowShadeB.box(cx, y0 + 1.05, cz + 1.42, 0.92, 1.35, 0.14);
      env.snowB.box(cx - 0.62, y0 + 1.15, cz + 1.44, 0.24, 2.2, 0.24);
      env.snowB.box(cx + 0.62, y0 + 1.15, cz + 1.44, 0.24, 2.2, 0.24);
      // Recessed gothic arched window relief bays across front & sides
      [-1.15, 1.15].forEach((wx) => {
        env.snowShadeB.box(cx + wx, y0 + 1.45, cz + 1.41, 0.42, 0.92, 0.12);
        env.snowShadeB.box(cx + wx, y0 + 1.45, cz - 1.41, 0.42, 0.92, 0.12);
      });
      // Mid stepped palace tier + parapet crenellations
      env.snowB.box(cx, y0 + 3.15, cz, 2.45, 1.65, 2.05);
      for (let m = -1.0; m <= 1.01; m += 0.5) {
        env.snowB.box(cx + m, y0 + 4.08, cz + 0.98, 0.28, 0.26, 0.22);
        env.snowB.box(cx + m, y0 + 4.08, cz - 0.98, 0.28, 0.26, 0.22);
      }
      // Upper central belfry keep + ice-blue steep spire
      env.snowB.box(cx, y0 + 4.55, cz, 1.45, 1.25, 1.45);
      env.snowShadeB.box(cx, y0 + 4.55, cz + 0.74, 0.46, 0.72, 0.10);
      env.iceB.cyl(cx, y0 + 6.05, cz, 0.04, 1.12, 1.85, 4, 0, Math.PI / 4, 0);
      // 4 Corner cylindrical castle turrets with conical ice spires
      [[-1.62, 1.12, 4.1], [1.62, 1.12, 4.1], [-1.62, -1.12, 3.6], [1.62, -1.12, 3.6]].forEach(([tx, tz, th]) => {
        env.snowB.cyl(cx + tx, y0 + th * 0.5, cz + tz, 0.44, 0.52, th, 8);
        env.snowShadeB.cyl(cx + tx, y0 + th + 0.08, cz + tz, 0.50, 0.50, 0.16, 8);
        env.iceB.cyl(cx + tx, y0 + th + 0.78, cz + tz, 0.03, 0.54, 1.28, 8);
      });
    }

    // Sculpture 2: Giant Shiba Inu Snow Sculpture (柴犬雪像 at +14.5, 28.5 — carved fur relief, snout, tail, scarf)
    {
      const sx = SNOW_SCULPTURE_SHIBA.x, sz = SNOW_SCULPTURE_SHIBA.z, y0 = 0.92;
      // Seated body & rounded haunches + tucked front paws
      env.snowB.ellipsoid(sx, y0 + 1.15, sz - 0.25, 1.25, 1.18, 1.42, 10, 7);
      env.snowB.ellipsoid(sx, y0 + 1.35, sz + 0.58, 0.96, 1.05, 0.92, 9, 6);
      env.snowB.cyl(sx - 0.52, y0 + 0.68, sz + 1.12, 0.28, 0.34, 1.28, 8);
      env.snowB.cyl(sx + 0.52, y0 + 0.68, sz + 1.12, 0.28, 0.34, 1.28, 8);
      env.snowShadeB.ellipsoid(sx - 0.52, y0 + 0.18, sz + 1.35, 0.32, 0.18, 0.38, 7, 5);
      env.snowShadeB.ellipsoid(sx + 0.52, y0 + 0.18, sz + 1.35, 0.32, 0.18, 0.38, 7, 5);
      // Iconic curled fluffy Shiba donut tail at back
      env.snowB.ellipsoid(sx, y0 + 1.78, sz - 1.52, 0.48, 0.62, 0.46, 8, 6);
      env.snowShadeB.ellipsoid(sx, y0 + 1.85, sz - 1.32, 0.24, 0.28, 0.22, 6, 5);
      // Expressive Shiba head, broad cheeks, tapered snout, carved button nose & eyes
      env.snowB.ellipsoid(sx, y0 + 2.85, sz + 0.58, 1.12, 0.98, 1.02, 10, 8);
      env.snowB.ellipsoid(sx, y0 + 2.66, sz + 1.44, 0.44, 0.34, 0.46, 8, 6);
      env.darkSteelB.ellipsoid(sx, y0 + 2.74, sz + 1.86, 0.14, 0.11, 0.10, 6, 5);
      env.darkSteelB.ellipsoid(sx - 0.42, y0 + 3.02, sz + 1.46, 0.11, 0.10, 0.08, 6, 5);
      env.darkSteelB.ellipsoid(sx + 0.42, y0 + 3.02, sz + 1.46, 0.11, 0.10, 0.08, 6, 5);
      // Upright triangular Shiba ears with carved inner-ear ice facets
      [-0.62, 0.62].forEach((ex) => {
        const tilt = ex < 0 ? 0.22 : -0.22;
        env.snowB.cyl(sx + ex, y0 + 3.88, sz + 0.52, 0.04, 0.36, 0.92, 5, 0.1, 0, tilt);
        env.iceB.cyl(sx + ex * 0.96, y0 + 3.82, sz + 0.68, 0.02, 0.20, 0.62, 4, 0.1, 0, tilt);
      });
      // Festive sculpted amber-red winter scarf wrapped around neck + dangling scarf end
      env.redRoofB.cyl(sx, y0 + 2.02, sz + 0.58, 0.98, 1.04, 0.36, 12);
      env.redRoofB.box(sx + 0.72, y0 + 1.42, sz + 1.15, 0.38, 1.12, 0.18, 0.15, 0.2, -0.15);
      env.glowWarmB.box(sx + 0.72, y0 + 0.95, sz + 1.24, 0.36, 0.12, 0.12);
    }

    // Sculpture 3: Hokkaido Fish Owl / Shima-Fukuro (シマフクロウ雪像 at -15.5, -16.5 — feathered relief, ear tufts, talons)
    {
      const ox = SNOW_SCULPTURE_OWL.x, oz = SNOW_SCULPTURE_OWL.z, y0 = 0.92;
      // Carved snow stump perch
      env.snowShadeB.cyl(ox, y0 + 0.35, oz, 1.28, 1.45, 0.70, 10);
      // Broad upright owl torso + layered carved folded wings
      env.snowB.ellipsoid(ox, y0 + 1.95, oz, 1.18, 1.52, 1.08, 10, 8);
      [-1, 1].forEach((side) => {
        env.snowShadeB.ellipsoid(ox + side * 1.05, y0 + 1.85, oz - 0.12, 0.42, 1.25, 0.85, 8, 6);
        env.snowB.ellipsoid(ox + side * 1.14, y0 + 2.15, oz - 0.08, 0.28, 0.82, 0.68, 7, 5);
        // Perched talons gripping snow stump
        env.iceB.box(ox + side * 0.42, y0 + 0.72, oz + 0.85, 0.34, 0.18, 0.44);
      });
      // Carved breast feather chevron ridges
      for (let fr = 0; fr < 3; fr++) {
        env.snowShadeB.box(ox, y0 + 1.35 + fr * 0.42, oz + 1.02 - fr * 0.04, 1.15 - fr * 0.14, 0.10, 0.12);
      }
      // Large rounded owl head + iconic Hokkaido Fish Owl ear-tufts (羽角)
      env.snowB.ellipsoid(ox, y0 + 3.55, oz + 0.08, 1.02, 0.88, 0.94, 10, 8);
      [-1, 1].forEach((side) => {
        env.snowB.cyl(ox + side * 0.78, y0 + 4.35, oz + 0.12, 0.04, 0.30, 0.95, 5, 0, 0, -side * 0.58);
        // Carved facial discs + glowing amber owl eyes
        env.snowShadeB.cyl(ox + side * 0.42, y0 + 3.58, oz + 0.88, 0.36, 0.36, 0.14, 10, Math.PI / 2, 0, 0);
        env.glowWarmB.ellipsoid(ox + side * 0.40, y0 + 3.58, oz + 0.98, 0.17, 0.17, 0.09, 7, 5);
        env.darkSteelB.ellipsoid(ox + side * 0.40, y0 + 3.58, oz + 1.05, 0.08, 0.08, 0.06, 6, 4);
      });
      // Curved golden-amber beak
      env.glowWarmB.cyl(ox, y0 + 3.32, oz + 1.12, 0.03, 0.24, 0.56, 5, Math.PI * 0.56, 0, 0);
    }

    // Sculpture 4: Ice Swan (氷の白鳥像 at +15.5, -16.5 — sculpted wave base, double-tiered arched wings, S-curved neck)
    {
      const wx = SNOW_SCULPTURE_SWAN.x, wz = SNOW_SCULPTURE_SWAN.z, y0 = 0.92;
      // Sculpted frozen wave crest base
      env.iceB.ellipsoid(wx, y0 + 0.35, wz, 1.75, 0.42, 1.95, 10, 6);
      // Graceful ice-crystal swan body + upturned carved tail feathers
      env.snowB.ellipsoid(wx, y0 + 1.15, wz - 0.10, 1.12, 0.82, 1.62, 10, 7);
      env.iceB.slopedBox(wx, y0 + 1.15, y0 + 2.15, wz - 1.55, 0.85, 0.65, 0.25, 0.22);
      // Sweeping outspread double-tiered feathered wings curving up & back
      [-1, 1].forEach((side) => {
        for (let f = 0; f < 4; f++) {
          const lx = wx + side * (0.92 + f * 0.24);
          const ly = y0 + 1.55 + f * 0.46;
          const lz = wz - 0.15 - f * 0.32;
          env.snowB.box(lx, ly, lz, 0.22, 0.85 + f * 0.18, 1.35 - f * 0.14, 0.24, side * -0.18, -side * (0.45 + f * 0.12));
          env.iceB.box(lx + side * 0.06, ly + 0.18, lz - 0.12, 0.14, 0.72, 1.12 - f * 0.12, 0.24, side * -0.18, -side * (0.45 + f * 0.12));
        }
      });
      // Elegant S-curved segmented neck rising to poised head + ice crown + amber beak
      env.snowB.cyl(wx, y0 + 1.85, wz + 1.12, 0.28, 0.38, 1.05, 8, 0.32, 0, 0);
      env.snowB.cyl(wx, y0 + 2.68, wz + 1.24, 0.23, 0.28, 1.05, 8, -0.18, 0, 0);
      env.snowB.cyl(wx, y0 + 3.42, wz + 1.12, 0.20, 0.24, 0.82, 8, 0.28, 0, 0);
      env.snowB.ellipsoid(wx, y0 + 3.78, wz + 1.34, 0.38, 0.34, 0.52, 8, 6);
      env.iceB.cyl(wx, y0 + 4.18, wz + 1.28, 0.03, 0.18, 0.36, 5);
      env.glowWarmB.cyl(wx, y0 + 3.68, wz + 1.88, 0.03, 0.16, 0.48, 5, Math.PI * 0.54, 0, 0);
    }
  }

  // 2. Susukino Neon Crossing + Tramway + Ramen Yokocho + Sapporo Clock Tower + Snow Pines & Snow Lanterns
  function buildShopsClockAndFlora(group, grad, env) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const n = SAPPORO_SHOPS.length;
    const uvs = env.signAtlas.uvs;
    const blades = env.neonAtlas.bladeUvs;

    const wallInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.4, 5.8, 8.6),
      new THREE.MeshToonMaterial({ color: 0x1e293b, gradientMap: grad }),
      n
    );
    const snowRoofInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.9, 0.62, 9.0),
      new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad }),
      n
    );
    const awningInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.55, 0.34, 8.4),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      n
    );

    const upperHeights = [6.4, 7.6, 8.8, 6.8, 7.4, 9.2]; // Varied 3F-5F Susukino tower heights above 5.8m base!
    const neonColors = [0xf59e0b, 0xf97316, 0x38bdf8, 0x0ea5e9, 0x818cf8, 0xec4899];

    SAPPORO_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);
      const facing = faceDir > 0 ? '+x' : '-x';

      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(sh.x, 2.9, sh.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      // Snow-covered setback parapet above the multi-storey tower top
      const topY = 5.8 + upperHeights[i];
      dummy.position.set(sh.x, topY + 0.28, sh.z);
      dummy.updateMatrix();
      snowRoofInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, faceDir * -0.22);
      if (sh.id === 'sp_miso_ramen_shop') {
        dummy.scale.set(0.55, 0.85, 1.0);
        dummy.position.set(frontX + faceDir * 0.42, 3.55, sh.z);
      } else {
        dummy.scale.setScalar(1);
        dummy.position.set(frontX + faceDir * 0.65, 3.1, sh.z);
      }
      dummy.updateMatrix();
      awningInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.awningColor);
      awningInst.setColorAt(i, colTmp);

      // Multi-storey Susukino upper entertainment tower (2F-5F window grid) directly on shop footprint!
      env.towerFacadeB.box(sh.x, 5.8 + upperHeights[i] * 0.5, sh.z, 6.2, upperHeights[i], 8.3, 0, 0, 0, 0.17);
      // Warm ground-floor storefront window glow + snow bank along curb edge (inside shop collider!)
      if (sh.id !== 'sp_miso_ramen_shop') {
        env.glowWarmB.box(frontX + faceDir * 0.08, 1.55, sh.z, 0.08, 1.85, 5.8);
      }
      env.snowB.box(frontX + faceDir * 0.34, 0.22, sh.z, 0.56, 0.44, 8.2);

      // Main horizontal shop marquee sign (packed into single 512x512 master atlas!)
      const sUv = uvs[sh.id];
      env.signAtlasB.signQuad(frontX + faceDir * 0.24, 4.35, sh.z, 5.2, 1.45, facing, sUv[0], sUv[1], sUv[2], sUv[3]);
      // Layered neon horizontal trim bars (eave + mid-tower + rooftop crown)
      env.neonRects.push({ x: frontX + faceDir * 0.16, y: 5.45, z: sh.z, sx: 0.20, sy: 0.26, sz: 8.4, ry: 0, col: sh.awningColor });
      env.neonRects.push({ x: frontX + faceDir * 0.12, y: topY - 0.35, z: sh.z, sx: 0.18, sy: 0.24, sz: 8.1, ry: 0, col: neonColors[(i + 2) % neonColors.length] });

      // 4 Protruding Vertical Susukino Sode-Kanban Neon Blade Signs per building (24 layered blades!)
      [-3.1, -1.0, 1.1, 3.1].forEach((zOff, bi) => {
        const bH = 2.6 + ((i + bi) % 3) * 0.85;
        const bY = 6.2 + ((i * 2 + bi) % 3) * 2.1;
        const bOut = 0.88 + (bi % 2) * 0.34;
        const bx = frontX + faceDir * bOut;
        const bz = sh.z + zOff;
        const bUv = blades[(i * 3 + bi) % blades.length];
        // Mounting bracket & neon frame
        env.darkSteelB.box(frontX + faceDir * (bOut * 0.5), bY, bz, bOut, 0.12, 0.12);
        env.darkSteelB.box(bx, bY, bz, 0.88, bH + 0.14, 0.16);
        env.neonBladeAtlasB.signQuad(bx, bY, bz + 0.10, 0.80, bH, '+z', bUv[0], bUv[1], bUv[2], bUv[3]);
        env.neonBladeAtlasB.signQuad(bx, bY, bz - 0.10, 0.80, bH, '-z', bUv[0], bUv[1], bUv[2], bUv[3]);
        // Glowing vertical neon edge accent along outer blade rim
        env.neonRects.push({
          x: bx + faceDir * 0.46, y: bY, z: bz,
          sx: 0.10, sy: bH, sz: 0.18, ry: 0,
          col: neonColors[(i + bi) % neonColors.length]
        });
      });

      boxColliders.push({
        minX: sh.x - sh.w / 2 - 0.65,
        maxX: sh.x + sh.w / 2 + 0.65,
        minZ: sh.z - sh.d / 2 - 0.45,
        maxZ: sh.z + sh.d / 2 + 0.45
      });
    });

    wallInst.instanceMatrix.needsUpdate = true;
    snowRoofInst.instanceMatrix.needsUpdate = true;
    awningInst.instanceMatrix.needsUpdate = true;
    if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;
    group.add(wallInst, snowRoofInst, awningInst);

    // --- Susukino Crossing Giant Fictional Corner Neon Billboards (strictly fictional winter/ramen motifs, zero real brands) ---
    // Mounted high atop the crossing corner buildings (z = -7, facing the Susukino intersection!)
    const bbUv = env.neonAtlas.billboardUv;
    [
      { x: 9.6, z: -11.35, y: 10.2, f: '-z', w: 5.6, h: 4.8 },
      { x: -9.6, z: -11.35, y: 9.8, f: '-z', w: 5.4, h: 4.6 },
      { x: 6.25, z: -7.0, y: 9.6, f: '-x', w: 5.2, h: 4.4 }
    ].forEach((bb, bi) => {
      const isX = bb.f === '+x' || bb.f === '-x';
      env.darkSteelB.box(bb.x, bb.y, bb.z, isX ? 0.28 : bb.w + 0.4, bb.h + 0.4, isX ? bb.w + 0.4 : 0.28);
      env.neonBladeAtlasB.signQuad(
        bb.x + (bb.f === '-x' ? -0.18 : 0),
        bb.y,
        bb.z + (bb.f === '-z' ? -0.18 : 0),
        bb.w, bb.h, bb.f, bbUv[0], bbUv[1], bbUv[2], bbUv[3]
      );
      // Glowing neon frame bars around the big crossing billboard
      const cA = bi % 2 === 0 ? 0x38bdf8 : 0xec4899;
      const cB = bi % 2 === 0 ? 0xfde047 : 0x38bdf8;
      env.neonRects.push({
        x: bb.x + (bb.f === '-x' ? -0.18 : 0), y: bb.y + bb.h * 0.5 + 0.22, z: bb.z + (bb.f === '-z' ? -0.18 : 0),
        sx: isX ? 0.16 : bb.w + 0.4, sy: 0.22, sz: isX ? bb.w + 0.4 : 0.16, ry: 0, col: cA
      });
      env.neonRects.push({
        x: bb.x + (bb.f === '-x' ? -0.18 : 0), y: bb.y - bb.h * 0.5 - 0.22, z: bb.z + (bb.f === '-z' ? -0.18 : 0),
        sx: isX ? 0.16 : bb.w + 0.4, sy: 0.22, sz: isX ? bb.w + 0.4 : 0.16, ry: 0, col: cB
      });
    });

    // --- Susukino Winter Skyline Backdrop Towers (strictly outside PLAY_MIN_X/MAX_X/MIN_Z — 0 collider conflict!) ---
    const bgTowers = [
      [-62.5, -26.0, 8.2, 18.0, 9.0], [-63.0, -10.0, 8.0, 16.5, 11.0], [-63.0, 28.0, 8.5, 15.0, 10.0], // cycle 490: west towers beyond PLAY_MIN_X = -56
      [62.5, -26.0, 8.2, 19.0, 9.0], [63.0, -2.0, 8.0, 17.5, 11.0], [63.0, 14.0, 8.0, 16.0, 11.0],
      [63.0, 28.0, 8.5, 15.5, 10.0], // cycle 376: east towers beyond PLAY_MAX_X = 56 [-24.0, -46.5, 9.0, 17.0, 7.0], [24.0, -46.5, 9.0, 18.0, 7.0]
    ];
    bgTowers.forEach(([tx, tz, tw, th, td], bi) => {
      env.towerFacadeB.box(tx, th * 0.5, tz, tw, th, td, 0, 0, 0, 0.15);
      env.snowB.box(tx, th + 0.35, tz, tw + 0.4, 0.70, td + 0.4);
      env.neonRects.push({
        x: tx + (tx < 0 ? tw * 0.5 + 0.1 : -tw * 0.5 - 0.1),
        y: th - 1.2, z: tz,
        sx: 0.20, sy: 0.45, sz: td * 0.72, ry: 0,
        col: neonColors[bi % neonColors.length]
      });
    });

    // --- Susukino Crossing Cantilevered Traffic Lights (poles inside shop corner colliders, arms overhead!) ---
    [
      [-6.25, -11.35, 1, 0x22c55e],
      [6.25, -11.35, -1, 0xef4444],
      [-6.25, 12.6, 1, 0x22c55e],
      [6.25, 12.6, -1, 0xef4444]
    ].forEach(([tx, tz, dir, litCol]) => {
      env.steelWhiteB.cyl(tx, 2.8, tz, 0.10, 0.13, 5.6, 7);
      env.steelWhiteB.box(tx + dir * 1.9, 5.25, tz, 3.8, 0.12, 0.12);
      // Horizontal Japanese traffic signal head + snowy visor + red/yellow/green lenses
      const hx = tx + dir * 2.55;
      env.darkSteelB.box(hx, 5.18, tz, 1.38, 0.46, 0.34);
      env.snowB.box(hx, 5.45, tz, 1.40, 0.12, 0.36);
      [-0.40, 0, 0.40].forEach((ox, li) => {
        const col = li === 0 ? 0x22c55e : (li === 1 ? 0xfbbf24 : 0xef4444);
        env.neonRects.push({
          x: hx + ox, y: 5.18, z: tz + (tz < 0 ? -0.18 : 0.18),
          sx: 0.24, sy: 0.24, sz: 0.08, ry: 0,
          col: (col === litCol || li === 1) ? col : 0x334155
        });
      });
    });

    // --- Sapporo Shiden Streetcar Tramway (Tracks + Sleepers + Overhead Catenary + Low-Floor Polaris Tram Car!) ---
    const tz = -13.2;
    // Flush steel double rails running E-W across Susukino crossing (y = 0.03, fully walkable!)
    env.darkSteelB.box(0, 0.03, tz - 0.56, 114.0, 0.04, 0.09); // cycle 490: rails cross Tanukikoji too
    env.darkSteelB.box(0, 0.03, tz + 0.56, 114.0, 0.04, 0.09);
    for (let rx = -55; rx <= 55; rx += 1.4) { // cycle 490
      env.sleepers.push({ x: rx, z: tz });
    }
    // Overhead catenary contact wire spanning across Susukino crossing (y = 5.45m, supported outside playable bounds)
    env.darkSteelB.box(0, 5.45, tz, 112.0, 0.05, 0.05); // cycle 490
    [-54.5, -26.8, 26.8, 54.5].forEach((cx) => { // cycle 490
      env.steelWhiteB.cyl(cx, 3.0, tz - 1.65, 0.11, 0.14, 6.0, 7);
      env.steelWhiteB.box(cx, 5.55, tz - 0.8, 0.10, 0.10, 1.9);
      colliders.push({ x: cx, z: tz - 1.65, r: 0.42 }); // cycle 490: all poles inside play area
    });
    // Detailed Low-Floor Sapporo Shiden Tram Car (Polaris-style 2-section articulated tram at east crossing approach, x = 26.2..34.4, facing -x!)
    {
      const tx = 30.3; // cycle 376: tram now inside play area (PLAY_MAX_X = 56) — collider below
      // Bogies & dark charcoal low-floor skirt
      env.darkSteelB.box(tx, 0.38, tz, 8.0, 0.52, 2.08);
      // Articulated 2-section white/silver body + Sapporo winter teal-green lower accent band
      env.steelWhiteB.box(tx - 2.05, 1.55, tz, 3.85, 2.05, 2.18);
      env.steelWhiteB.box(tx + 2.05, 1.55, tz, 3.85, 2.05, 2.18);
      env.darkSteelB.box(tx, 1.55, tz, 0.42, 1.95, 1.98); // flexible bellows joint
      env.greenBaseB.box(tx, 0.85, tz, 8.15, 0.46, 2.24);
      // Sleek sloped aerodynamic Polaris front nose facing West (-x) toward Susukino crossing
      env.darkSteelB.slopedBox(tx - 4.02, 0.55, 2.48, tz, 0.52, 2.12, 0.18, 1.95);
      // Warm glowing panoramic passenger windows along both sides + front driver windshield
      [-3.15, -2.05, -0.95, 0.95, 2.05, 3.15].forEach((wx) => {
        env.glowWarmB.box(tx + wx, 1.72, tz + 1.11, 0.84, 1.02, 0.05);
        env.glowWarmB.box(tx + wx, 1.72, tz - 1.11, 0.84, 1.02, 0.05);
      });
      env.glowWarmB.box(tx - 4.18, 1.76, tz, 0.08, 1.04, 1.72);
      // Dual warm LED headlights + glowing amber destination board (すすきの 循環)
      env.neonRects.push({ x: tx - 4.28, y: 0.92, z: tz - 0.62, sx: 0.12, sy: 0.22, sz: 0.28, ry: 0, col: 0xfef9c3 });
      env.neonRects.push({ x: tx - 4.28, y: 0.92, z: tz + 0.62, sx: 0.12, sy: 0.22, sz: 0.28, ry: 0, col: 0xfef9c3 });
      env.neonRects.push({ x: tx - 4.15, y: 2.38, z: tz, sx: 0.10, sy: 0.22, sz: 1.25, ry: 0, col: 0xf97316 });
      // Fresh snow cap piled along the tram roof + HVAC unit
      env.snowB.box(tx, 2.74, tz, 7.75, 0.28, 2.04);
      env.steelWhiteB.box(tx + 1.6, 2.96, tz, 1.8, 0.26, 1.35);
      // Diamond steel pantograph reaching from roof up to catenary wire at y = 5.45m
      const px = tx - 1.6;
      env.darkSteelB.strut([px, 2.86, tz], [px + 0.72, 4.12, tz], 0.07);
      env.darkSteelB.strut([px, 2.86, tz], [px - 0.72, 4.12, tz], 0.07);
      env.darkSteelB.strut([px + 0.72, 4.12, tz], [px, 5.42, tz], 0.07);
      env.darkSteelB.strut([px - 0.72, 4.12, tz], [px, 5.42, tz], 0.07);
      env.steelWhiteB.box(px, 5.44, tz, 0.18, 0.07, 1.35);
      // Tram headlight snow-wash cone onto crossing tracks
      env.floodConeB.cyl(tx - 5.6, 0.75, tz, 0.95, 0.38, 2.8, 8, 0, 0, Math.PI / 2);
      // Covered Sapporo Shiden tram stop shelter beside platform (cycle 376: inside play area, collided)
      env.darkSteelB.box(27.8, 1.45, tz + 2.05, 3.2, 2.9, 0.14);
      env.steelWhiteB.box(27.8, 2.88, tz + 1.65, 3.4, 0.16, 1.15);
      env.snowB.box(27.8, 3.04, tz + 1.65, 3.45, 0.16, 1.18);
      env.neonRects.push({ x: 26.25, y: 2.35, z: tz + 1.65, sx: 0.12, sy: 0.55, sz: 0.92, ry: 0, col: 0x38bdf8 });
      // Cycle 376: tram car + shelter are solid; walk around via z -11 / -15.5
      boxColliders.push({ minX: 26.1, maxX: 34.5, minZ: tz - 1.15, maxZ: tz + 1.15 });
      boxColliders.push({ minX: 26.2, maxX: 29.4, minZ: tz + 1.1, maxZ: tz + 2.2 });
    }
    // Snow-dusted Sapporo winter taxi paused at West crossing signal (cycle 490: inside Tanukikoji expansion, collided)
    {
      const cx = -28.4, cz = -11.85;
      env.darkSteelB.box(cx, 0.62, cz, 3.6, 0.68, 1.62);
      env.steelWhiteB.box(cx - 0.15, 1.22, cz, 1.95, 0.62, 1.48);
      env.glowWarmB.box(cx + 0.84, 1.20, cz, 0.06, 0.44, 1.28);
      env.snowB.box(cx - 0.15, 1.58, cz, 1.85, 0.14, 1.38);
      env.neonRects.push({ x: cx - 0.15, y: 1.72, z: cz, sx: 0.36, sy: 0.22, sz: 0.44, ry: 0, col: 0xfbbf24 }); // taxi roof lamp
      env.neonRects.push({ x: cx + 1.82, y: 0.68, z: cz - 0.52, sx: 0.08, sy: 0.18, sz: 0.24, ry: 0, col: 0xfef9c3 });
      env.neonRects.push({ x: cx + 1.82, y: 0.68, z: cz + 0.52, sx: 0.08, sy: 0.18, sz: 0.24, ry: 0, col: 0xfef9c3 });
      boxColliders.push({ minX: cx - 1.9, maxX: cx + 1.9, minZ: cz - 0.9, maxZ: cz + 0.9 }); // cycle 490: taxi inside play area
    }

    // --- 4. Ganso Sapporo Ramen Yokocho (17 Tiny Miso-Ramen Shops, Narrow Alley, Noren, Chochin, Steam, Stools!) ---
    // (a) Main Street Showcase Front of sp_miso_ramen_shop (3 tiny stalls at x = -6.4, z = 14.1 / 17.0 / 19.9)
    [14.1, 17.0, 19.9].forEach((rz, ri) => {
      addRamenYokochoStall(env, -6.4, rz, '+x', ri, true);
    });
    // (b) Rear West Wall of sp_miso_ramen_shop (3 tiny stalls at x = -12.8, z = 14.1 / 17.0 / 19.9)
    [14.1, 17.0, 19.9].forEach((rz, ri) => {
      addRamenYokochoStall(env, -12.8, rz, '-x', ri + 3, true);
    });
    // (c) Narrow Two-Sided Ramen Yokocho Cross-Alley between Miso Ramen (z = 12.7) & Jingisukan (z = 9.3)!
    // Both walls ALREADY collided — 2 tiny stalls on north side + 2 tiny stalls on south side + overhead chochin strings!
    [-11.2, -8.2].forEach((rx, ri) => {
      addRamenYokochoStall(env, rx, 12.7, '-z', ri + 6, true);
      addRamenYokochoStall(env, rx, 9.3, '+z', ri + 8, true);
    });
    // (d) North End of sp_miso_ramen_shop facing Odori Plaza (2 tiny stalls at z = 21.3)
    [-11.2, -8.2].forEach((rx, ri) => {
      addRamenYokochoStall(env, rx, 21.3, '+z', ri + 10, false);
    });
    // (e) Outer West Ramen Yokocho Row along PLAY_MIN_X = -26.2 (5 tiny shops at z = 12.4..23.2 -> 17 stalls total!)
    // Cycle 490: now inside the Tanukikoji expansion; explicit collider above.
    env.woodWarmB.box(-27.8, 2.6, 17.8, 3.2, 5.2, 13.8);
    env.snowB.box(-27.8, 5.42, 17.8, 3.6, 0.56, 14.2);
    boxColliders.push({ minX: -29.4, maxX: -26.2, minZ: 10.9, maxZ: 24.7 }); // cycle 490: outer ramen row inside play area
    [12.4, 15.1, 17.8, 20.5, 23.2].forEach((rz, ri) => {
      addRamenYokochoStall(env, -26.2, rz, '+x', ri + 12, true);
    });
    // Overhead Ramen Yokocho Entrance Arch (spanning narrow cross-alley at x = -8.6, z = 9.3..12.7 + overhead corner arch!)
    env.woodWarmB.box(-8.6, 3.95, 11.0, 0.36, 0.42, 3.5);
    env.snowB.box(-8.6, 4.24, 11.0, 0.44, 0.18, 3.6);
    env.signAtlasB.signQuad(-8.40, 3.85, 11.0, 2.85, 0.88, '+x', uvs.ramenArch[0], uvs.ramenArch[1], uvs.ramenArch[2], uvs.ramenArch[3]);
    env.signAtlasB.signQuad(-8.80, 3.85, 11.0, 2.85, 0.88, '-x', uvs.ramenArch[0], uvs.ramenArch[1], uvs.ramenArch[2], uvs.ramenArch[3]);
    // Second glowing Ramen Yokocho Alley Arch framing the west ramen entrance at z = 21.5, x = -15.6..-13.0 (high overhead y = 3.85)
    env.woodWarmB.box(-14.3, 4.15, 21.5, 3.2, 0.36, 0.34);
    env.snowB.box(-14.3, 4.42, 21.5, 3.4, 0.18, 0.44);
    env.signAtlasB.signQuad(-14.3, 3.85, 21.70, 2.85, 0.88, '+z', uvs.ramenArch[0], uvs.ramenArch[1], uvs.ramenArch[2], uvs.ramenArch[3]);
    env.signAtlasB.signQuad(-14.3, 3.85, 21.30, 2.85, 0.88, '-z', uvs.ramenArch[0], uvs.ramenArch[1], uvs.ramenArch[2], uvs.ramenArch[3]);
    // Overhead festoon strings of glowing red & white chochin lanterns crisscrossing Ramen Yokocho
    [-12.2, -10.6, -9.2, -7.8].forEach((lx, li) => {
      env.darkSteelB.box(lx, 3.55, 11.0, 0.04, 0.04, 3.4);
      [-0.75, 0.75].forEach((oz, oi) => {
        env.chochins.push({ x: lx, y: 3.30, z: 11.0 + oz, s: 0.68, col: (li + oi) % 2 === 0 ? 0xef4444 : 0xfef3c7 });
      });
    });

    // --- Sapporo Clock Tower (1878 Former Agricultural College Drill Hall at x = -19.5, z = 4, exact collider preserved!) ---
    {
      const cx = CLOCK_TOWER_POS.x, cz = CLOCK_TOWER_POS.z;
      const bw = 6.2, bh = 5.1, bd = 8.8; // sits cleanly inside collider [-23.4..-15.6, -1.0..9.0]
      // Low gray stone foundation plinth
      env.darkSteelB.box(cx, 0.22, cz, bw + 0.3, 0.44, bd + 0.3);
      // 2-Storey White Horizontal Clapboard Wooden Hall
      env.whiteClapboardB.box(cx, 0.44 + bh * 0.5, cz, bw, bh, bd, 0, 0, 0, 0.42);
      // Crisp vertical corner pilasters & horizontal mid-storey belt cornice
      [[-bw * 0.5, -bd * 0.5], [bw * 0.5, -bd * 0.5], [-bw * 0.5, bd * 0.5], [bw * 0.5, bd * 0.5]].forEach(([ox, oz]) => {
        env.steelWhiteB.box(cx + ox, 0.44 + bh * 0.5, cz + oz, 0.22, bh + 0.06, 0.22);
      });
      env.steelWhiteB.box(cx, 3.02, cz, bw + 0.18, 0.14, bd + 0.18);
      env.steelWhiteB.box(cx, 5.56, cz, bw + 0.32, 0.18, bd + 0.32);

      // Steep RED Gable Roof (ridge along Z) + White Soffit + White Gable Pediments + Thick Snow Cap!
      const ry0 = 5.54, ryTop = 8.45, rhw = bw * 0.5 + 0.48, rhd = bd * 0.5 + 0.38;
      env.steelWhiteB.box(cx, ry0 - 0.05, cz, rhw * 2.0, 0.12, rhd * 2.0); // solid underside eave soffit
      // East (+x) & West (-x) steep red pitched roof slopes
      env.redRoofB.quad([cx + rhw, ry0, cz + rhd], [cx + rhw, ry0, cz - rhd], [cx, ryTop, cz - rhd], [cx, ryTop, cz + rhd]);
      env.redRoofB.quad([cx - rhw, ry0, cz - rhd], [cx - rhw, ry0, cz + rhd], [cx, ryTop, cz + rhd], [cx, ryTop, cz - rhd]);
      // Thick white winter snow cap resting over both steep red roof slopes (leaving vibrant red eaves visible!)
      env.snowB.quad([cx + rhw * 0.88, ry0 + 0.44, cz + rhd * 0.96], [cx + rhw * 0.88, ry0 + 0.44, cz - rhd * 0.96], [cx + 0.08, ryTop + 0.24, cz - rhd * 0.96], [cx + 0.08, ryTop + 0.24, cz + rhd * 0.96]);
      env.snowB.quad([cx - rhw * 0.88, ry0 + 0.44, cz - rhd * 0.96], [cx - rhw * 0.88, ry0 + 0.44, cz + rhd * 0.96], [cx - 0.08, ryTop + 0.24, cz + rhd * 0.96], [cx - 0.08, ryTop + 0.24, cz - rhd * 0.96]);
      env.snowB.box(cx, ryTop + 0.18, cz, 0.42, 0.26, rhd * 1.94); // snow ridge drift
      // White clapboard triangular North (+z) & South (-z) gable walls + red bargeboards
      env.whiteClapboardB.tri(cx - bw * 0.5, ry0, cz + bd * 0.5, cx + bw * 0.5, ry0, cz + bd * 0.5, cx, ryTop, cz + bd * 0.5, 0, 0, 2, 0, 1, 1.2);
      env.whiteClapboardB.tri(cx + bw * 0.5, ry0, cz - bd * 0.5, cx - bw * 0.5, ry0, cz - bd * 0.5, cx, ryTop, cz - bd * 0.5, 0, 0, 2, 0, 1, 1.2);
      env.redRoofB.strut([cx - rhw, ry0, cz + rhd], [cx, ryTop + 0.05, cz + rhd], 0.18);
      env.redRoofB.strut([cx + rhw, ry0, cz + rhd], [cx, ryTop + 0.05, cz + rhd], 0.18);
      env.redRoofB.strut([cx - rhw, ry0, cz - rhd], [cx, ryTop + 0.05, cz - rhd], 0.18);
      env.redRoofB.strut([cx + rhw, ry0, cz - rhd], [cx, ryTop + 0.05, cz - rhd], 0.18);

      // Tall Plain 2-Storey Wooden Windows with Warm Interior Glow & Peaked Lintels (East, West, North, South)
      [-2.8, -0.95, 0.95, 2.8].forEach((wz, wi) => {
        [1.75, 4.15].forEach((wy, floorIdx) => {
          // Skip East 1F center where entrance porch sits
          if (!(floorIdx === 0 && (wi === 1 || wi === 2))) {
            env.darkSteelB.box(cx + bw * 0.5 + 0.04, wy, cz + wz, 0.08, 1.48, 0.88);
            env.glowWarmB.box(cx + bw * 0.5 + 0.08, wy, cz + wz, 0.04, 1.32, 0.74);
            env.steelWhiteB.box(cx + bw * 0.5 + 0.10, wy, cz + wz, 0.04, 1.34, 0.05);
            env.steelWhiteB.box(cx + bw * 0.5 + 0.10, wy, cz + wz, 0.04, 0.05, 0.76);
            env.steelWhiteB.box(cx + bw * 0.5 + 0.08, wy + 0.80, cz + wz, 0.14, 0.10, 0.98);
          }
          // West wall windows
          env.darkSteelB.box(cx - bw * 0.5 - 0.04, wy, cz + wz, 0.08, 1.48, 0.88);
          env.glowWarmB.box(cx - bw * 0.5 - 0.08, wy, cz + wz, 0.04, 1.32, 0.74);
          env.steelWhiteB.box(cx - bw * 0.5 - 0.10, wy, cz + wz, 0.04, 1.34, 0.05);
        });
      });
      // North & South end windows (2F + 1F)
      [-1.55, 0, 1.55].forEach((wx) => {
        [1.75, 4.15].forEach((wy) => {
          [bd * 0.5 + 0.04, -bd * 0.5 - 0.04].forEach((oz) => {
            const sgn = oz > 0 ? 1 : -1;
            env.darkSteelB.box(cx + wx, wy, cz + oz, 0.84, 1.44, 0.08);
            env.glowWarmB.box(cx + wx, wy, cz + oz + sgn * 0.04, 0.70, 1.28, 0.04);
            env.steelWhiteB.box(cx + wx, wy, cz + oz + sgn * 0.06, 0.05, 1.30, 0.04);
          });
        });
      });

      // Covered Front Entrance Porch & 3 Steps facing East (+x, strictly inside maxX = -15.6!)
      const px = cx + bw * 0.5 + 0.42;
      env.darkSteelB.box(px, 0.36, cz, 0.78, 0.24, 2.5);
      env.snowB.box(px + 0.26, 0.18, cz, 0.32, 0.16, 2.2);
      env.snowB.box(px + 0.44, 0.08, cz, 0.24, 0.12, 2.0);
      env.woodWarmB.box(cx + bw * 0.5 + 0.06, 1.48, cz, 0.12, 2.1, 1.32); // warm double front door
      [-1.08, 1.08].forEach((pz) => {
        env.steelWhiteB.box(px + 0.22, 1.65, cz + pz, 0.18, 2.45, 0.18);
      });
      // Mini steep red gable porch roof (outward/upward normals!) + white snow cap + soffit
      env.steelWhiteB.box(px, 2.91, cz, 0.92, 0.10, 2.70);
      env.redRoofB.quad([px + 0.46, 2.95, cz + 1.35], [px + 0.46, 3.88, cz], [px - 0.46, 3.88, cz], [px - 0.46, 2.95, cz + 1.35]);
      env.redRoofB.quad([px - 0.46, 2.95, cz - 1.35], [px - 0.46, 3.88, cz], [px + 0.46, 3.88, cz], [px + 0.46, 2.95, cz - 1.35]);
      env.snowB.quad([px + 0.40, 3.16, cz + 1.15], [px + 0.40, 3.98, cz], [px - 0.40, 3.98, cz], [px - 0.40, 3.16, cz + 1.15]);
      env.snowB.quad([px - 0.40, 3.16, cz - 1.15], [px - 0.40, 3.98, cz], [px + 0.40, 3.98, cz], [px + 0.40, 3.16, cz - 1.15]);
      env.whiteClapboardB.tri(px + 0.38, 2.95, cz + 1.25, px + 0.38, 2.95, cz - 1.25, px + 0.38, 3.82, cz, 0, 0, 1, 0, 0.5, 0.5);
      env.snowB.box(px, 3.96, cz, 0.86, 0.14, 0.28);

      // Central Square Belfry / 4-Faced Boston 1881 Clock Tower rising from roof ridge
      const tx = cx + 0.35; // slight front offset like real Clock Tower!
      env.whiteClapboardB.box(tx, 9.75, cz, 2.35, 3.6, 2.35, 0, 0, 0, 0.5);
      env.steelWhiteB.box(tx, 11.58, cz, 2.65, 0.20, 2.65);
      env.steelWhiteB.box(tx, 8.65, cz, 2.55, 0.16, 2.55);
      // 4 Readable Circular Boston 1881 Clock Faces on ALL 4 sides (+x, -x, +z, -z)!
      const cdUv = uvs.clockDial;
      env.signAtlasB.signQuad(tx + 1.21, 10.18, cz, 1.62, 1.62, '+x', cdUv[0], cdUv[1], cdUv[2], cdUv[3]);
      env.signAtlasB.signQuad(tx - 1.21, 10.18, cz, 1.62, 1.62, '-x', cdUv[0], cdUv[1], cdUv[2], cdUv[3]);
      env.signAtlasB.signQuad(tx, 10.18, cz + 1.21, 1.62, 1.62, '+z', cdUv[0], cdUv[1], cdUv[2], cdUv[3]);
      env.signAtlasB.signQuad(tx, 10.18, cz - 1.21, 1.62, 1.62, '-z', cdUv[0], cdUv[1], cdUv[2], cdUv[3]);
      // Steep Red Pyramidal Spire + Snow Drifts + Wrought-Iron Weathervane Finial
      env.redRoofB.cyl(tx, 12.95, cz, 0.05, 1.92, 2.72, 4, 0, Math.PI / 4, 0);
      env.snowB.cyl(tx, 13.38, cz, 0.06, 1.22, 1.68, 4, 0, Math.PI / 4, 0);
      env.darkSteelB.cyl(tx, 14.75, cz, 0.04, 0.06, 1.15, 6);
      env.redRoofB.box(tx, 14.95, cz, 0.72, 0.08, 0.08);

      // Authentic 17 Red Five-Pointed Goryo Star (五稜星) Emblems across Gables, Belfry & Facades!
      addRedStar(env.redRoofB, px + 0.42, 3.36, cz, 0.24, '+x'); // 1: Front porch pediment
      addRedStar(env.redRoofB, cx, 6.75, cz + bd * 0.5 + 0.06, 0.44, '+z'); // 2: North main gable
      addRedStar(env.redRoofB, cx, 6.75, cz - bd * 0.5 - 0.06, 0.44, '-z'); // 3: South main gable
      // 4-7: 4 sides of belfry below clock dials
      addRedStar(env.redRoofB, tx + 1.21, 9.05, cz, 0.22, '+x');
      addRedStar(env.redRoofB, tx - 1.21, 9.05, cz, 0.22, '-x');
      addRedStar(env.redRoofB, tx, 9.05, cz + 1.21, 0.22, '+z');
      addRedStar(env.redRoofB, tx, 9.05, cz - 1.21, 0.22, '-z');
      // 8-13: East & West cornice frieze stars (3 each side)
      [-2.8, 0, 2.8].forEach((sz) => {
        addRedStar(env.redRoofB, cx + bw * 0.5 + 0.08, 5.25, cz + sz, 0.18, '+x');
        addRedStar(env.redRoofB, cx - bw * 0.5 - 0.08, 5.25, cz + sz, 0.18, '-x');
      });
      // 14-17: North & South cornice flanking stars (2 each side)
      [-1.7, 1.7].forEach((sx) => {
        addRedStar(env.redRoofB, cx + sx, 5.25, cz + bd * 0.5 + 0.08, 0.18, '+z');
        addRedStar(env.redRoofB, cx + sx, 5.25, cz - bd * 0.5 - 0.08, 0.18, '-z');
      });

      // Low Snow-Dusted Decorative Perimeter Fence hugging exact collider boundary (open at front steps!)
      env.darkSteelB.box(cx, 0.52, cz + 4.85, 7.4, 0.08, 0.08);
      env.darkSteelB.box(cx, 0.52, cz - 4.85, 7.4, 0.08, 0.08);
      env.darkSteelB.box(cx - 3.7, 0.52, cz, 0.08, 0.08, 9.7);
      env.darkSteelB.box(cx + 3.7, 0.52, cz + 3.25, 0.08, 0.08, 3.2);
      env.darkSteelB.box(cx + 3.7, 0.52, cz - 3.25, 0.08, 0.08, 3.2);
      [-3.7, 0, 3.7].forEach((fx) => {
        env.steelWhiteB.box(cx + fx, 0.42, cz + 4.85, 0.16, 0.84, 0.16);
        env.steelWhiteB.box(cx + fx, 0.42, cz - 4.85, 0.16, 0.84, 0.16);
      });
      env.snowB.box(cx, 0.18, cz + 4.7, 7.0, 0.36, 0.58);
      env.snowB.box(cx, 0.18, cz - 4.7, 7.0, 0.36, 0.58);
    }
    boxColliders.push({ minX: -23.4, maxX: -15.6, minZ: -1.0, maxZ: 9.0 });

    // --- Instanced Snow-Laden Hokkaido Pines (18 pines, richer 2-tier spruce silhouette = 3 draw calls!) ---
    const pineSpots = [
      [-13.5, 38], [13.5, 38], [-21.5, 34], [21.5, 34],
      [-5.9, 11], [5.9, 11], [-5.9, -1], [5.9, -1],
      [-21.5, -10], [21.5, -10], [-21.5, -24], [21.5, -24],
      [-18.5, -33], [18.5, -33], [-9.5, -36], [9.5, -36],
      [-21.5, 18], [20.5, 16],
      // Cycle 359 (G3 edge props): south airport plaza + side snow-path pines
      [-22, 42], [22, 42], [-23, 2], [23, 8]
    ];
    const pTrunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.34, 3.0, 7),
      new THREE.MeshToonMaterial({ color: 0x5c3d28, gradientMap: grad }),
      pineSpots.length
    );
    const pFoliageInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.1, 3.8, 7),
      new THREE.MeshToonMaterial({ color: 0x1e5631, gradientMap: grad }),
      pineSpots.length * 2
    );
    const pSnowCapInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.65, 1.85, 7),
      new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad }),
      pineSpots.length * 2
    );
    pineSpots.forEach(([px, pz], i) => {
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(px, 1.5, pz);
      dummy.updateMatrix();
      pTrunkInst.setMatrixAt(i, dummy.matrix);

      // Lower & upper Hokkaido spruce bough tiers with layered snow caps
      dummy.scale.set(1.05, 1.0, 1.05);
      dummy.position.set(px, 3.7, pz);
      dummy.updateMatrix();
      pFoliageInst.setMatrixAt(i * 2, dummy.matrix);

      dummy.scale.set(0.76, 0.92, 0.76);
      dummy.position.set(px, 5.65, pz);
      dummy.updateMatrix();
      pFoliageInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      dummy.scale.set(1.06, 0.95, 1.06);
      dummy.position.set(px, 4.65, pz);
      dummy.updateMatrix();
      pSnowCapInst.setMatrixAt(i * 2, dummy.matrix);

      dummy.scale.set(0.75, 0.92, 0.75);
      dummy.position.set(px, 6.62, pz);
      dummy.updateMatrix();
      pSnowCapInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      colliders.push({ x: px, z: pz, r: 0.56 });
    });
    pTrunkInst.instanceMatrix.needsUpdate = true;
    pFoliageInst.instanceMatrix.needsUpdate = true;
    pSnowCapInst.instanceMatrix.needsUpdate = true;
    group.add(pTrunkInst, pFoliageInst, pSnowCapInst);

    // --- Instanced Warm Snow Lanterns (雪灯籠, 16 lanterns = 2 draw calls!) ---
    const lanternSpots = [
      [-6.8, 35], [6.8, 35], [-6.8, 29], [6.8, 29],
      [-6.8, 21], [6.8, 21], [-6.8, 12], [6.8, 12],
      [-6.8, 0], [6.8, 0], [-6.8, -12], [6.8, -12],
      [-6.8, -21], [6.8, -21], [-6.8, -29], [6.8, -29],
      // Cycle 359 (G3 edge props): snow lanterns flanking the entry plaza
      [-16, 42], [16, 42]
    ];
    const lBaseInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.42, 0.5, 1.1, 8),
      new THREE.MeshToonMaterial({ color: 0xe6f2fa, gradientMap: grad }),
      lanternSpots.length
    );
    const lGlowInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.28, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xf6a84c }),
      lanternSpots.length
    );
    lanternSpots.forEach(([lx, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 0.55, lz);
      dummy.updateMatrix();
      lBaseInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 1.28, lz);
      dummy.updateMatrix();
      lGlowInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.48 });
    });
    lBaseInst.instanceMatrix.needsUpdate = true;
    lGlowInst.instanceMatrix.needsUpdate = true;
    group.add(lBaseInst, lGlowInst);
  }

  // 3. Sapporo TV Tower Steel Lattice Silhouette (さっぽろテレビ塔, north focal point at z = -34, walkable underpass!)
  function buildTvTower(group, grad, env) {
    const tx = TV_TOWER_POS.x, tz = TV_TOWER_POS.z;
    const uvs = env.signAtlas.uvs;

    // Exact 4-leg ground colliders preserved (center (0, -34) wide open & walkable!)
    [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]].forEach(([lx, lz]) => {
      colliders.push({ x: tx + lx, z: tz + lz, r: 0.72 });
      // Concrete snow-dusted anchor footings
      env.darkSteelB.box(tx + lx, 0.45, tz + lz, 1.05, 0.9, 1.05);
      env.snowB.box(tx + lx, 0.96, tz + lz, 1.12, 0.16, 1.12);
    });

    // Tapered 4-Leg Steel Lattice Profile from ground (y = 0) up to Observation Deck (y = 22.8)
    const levels = [
      { y: 0.2, r: 3.2 },
      { y: 5.6, r: 2.55 },
      { y: 9.2, r: 2.15 },
      { y: 13.0, r: 1.72 },
      { y: 16.8, r: 1.38 },
      { y: 20.2, r: 1.12 },
      { y: 22.8, r: 0.98 }
    ];
    const cornerSigns = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

    for (let li = 0; li < levels.length - 1; li++) {
      const a = levels[li], b = levels[li + 1];
      const legThick = li < 2 ? 0.42 : (li < 4 ? 0.34 : 0.28);
      const braceThick = li < 2 ? 0.16 : 0.13;
      const aPts = cornerSigns.map(([sx, sz]) => [tx + sx * a.r, a.y, tz + sz * a.r]);
      const bPts = cornerSigns.map(([sx, sz]) => [tx + sx * b.r, b.y, tz + sz * b.r]);

      // 4 Tapered Main Steel Corner Legs
      for (let c = 0; c < 4; c++) {
        env.steelRedB.strut(aPts[c], bPts[c], legThick);
      }
      // Horizontal Steel Ring Girders & Cross-Bracing X-Trusses on all 4 faces (keep y < 5.6 arch open to walk under!)
      for (let c = 0; c < 4; c++) {
        const cn = (c + 1) % 4;
        const ringBuilder = (li % 2 === 1) ? env.steelWhiteB : env.steelRedB;
        ringBuilder.strut(bPts[c], bPts[cn], 0.20);
        if (li >= 1) {
          env.steelRedB.strut(aPts[c], bPts[cn], braceThick);
          env.steelRedB.strut(aPts[cn], bPts[c], braceThick);
        } else {
          // Graceful high arch collar bracing above headroom (y = 3.8..5.6)
          const midA = [
            tx + cornerSigns[c][0] * 2.8, 3.8, tz + cornerSigns[c][1] * 2.8
          ];
          const midB = [
            tx + cornerSigns[cn][0] * 2.8, 3.8, tz + cornerSigns[cn][1] * 2.8
          ];
          env.steelRedB.strut(midA, bPts[cn], 0.16);
          env.steelRedB.strut(midB, bPts[c], 0.16);
        }
      }
      // Warm & red architectural tower illumination accents along main lattice joints
      if (li >= 1) {
        env.neonRects.push({
          x: tx, y: b.y, z: tz + b.r + 0.08,
          sx: b.r * 1.9, sy: 0.16, sz: 0.14, ry: 0,
          col: (li % 2 === 0) ? 0xfbbf24 : 0xef4444
        });
      }
    }

    // Iconic Dark-Teal Lower Base Pavilion Deck (y = 6.2..8.2, clears walk underpass underneath!)
    env.greenBaseB.box(tx, 7.2, tz, 6.2, 1.9, 6.2);
    env.glowWarmB.box(tx, 7.25, tz + 3.13, 5.2, 0.85, 0.06);
    env.glowWarmB.box(tx, 7.25, tz - 3.13, 5.2, 0.85, 0.06);
    env.glowWarmB.box(tx + 3.13, 7.25, tz, 0.06, 0.85, 5.2);
    env.glowWarmB.box(tx - 3.13, 7.25, tz, 0.06, 0.85, 5.2);
    env.snowB.box(tx, 8.26, tz, 6.5, 0.24, 6.5);

    // Famous Illuminated Digital Clock Displays (19:30) mounted prominently at y = 12.6 on South, East & West faces!
    const ckUv = uvs.tvClock;
    env.darkSteelB.box(tx, 12.6, tz + 2.02, 4.7, 1.95, 0.36);
    env.signAtlasB.signQuad(tx, 12.6, tz + 2.24, 4.4, 1.68, '+z', ckUv[0], ckUv[1], ckUv[2], ckUv[3]);
    env.darkSteelB.box(tx + 2.02, 12.6, tz, 0.36, 1.95, 4.2);
    env.signAtlasB.signQuad(tx + 2.24, 12.6, tz, 3.9, 1.60, '+x', ckUv[0], ckUv[1], ckUv[2], ckUv[3]);
    env.darkSteelB.box(tx - 2.02, 12.6, tz, 0.36, 1.95, 4.2);
    env.signAtlasB.signQuad(tx - 2.24, 12.6, tz, 3.9, 1.60, '-x', ckUv[0], ckUv[1], ckUv[2], ckUv[3]);

    // Panoramic Observation Deck (~90m scale -> y = 22.8..25.4) with warm illuminated windows, mullions & snow cap
    env.darkSteelB.box(tx, 23.0, tz, 5.8, 0.45, 5.8);
    env.glowWarmB.box(tx, 24.05, tz, 5.3, 1.65, 5.3);
    // Vertical steel window mullions framing the panoramic glass observation deck
    [-2.5, -1.25, 0, 1.25, 2.5].forEach((m) => {
      env.darkSteelB.box(tx + m, 24.05, tz + 2.68, 0.14, 1.72, 0.12);
      env.darkSteelB.box(tx + m, 24.05, tz - 2.68, 0.14, 1.72, 0.12);
      env.darkSteelB.box(tx + 2.68, 24.05, tz + m, 0.12, 1.72, 0.14);
      env.darkSteelB.box(tx - 2.68, 24.05, tz + m, 0.12, 1.72, 0.14);
    });
    env.steelWhiteB.box(tx, 25.05, tz, 6.2, 0.42, 6.2);
    env.snowB.box(tx, 25.38, tz, 6.0, 0.24, 6.0);
    env.neonRects.push({ x: tx, y: 22.78, z: tz + 2.95, sx: 5.9, sy: 0.18, sz: 0.14, ry: 0, col: 0xfbbf24 });

    // Upper Tapered Red-and-White Steel Lattice Antenna Spire (y = 25.4..35.4) + Summit Aviation Beacon
    const spireLevels = [
      { y: 25.4, r: 0.92 },
      { y: 28.4, r: 0.62 },
      { y: 31.4, r: 0.34 },
      { y: 34.0, r: 0.14 }
    ];
    for (let si = 0; si < spireLevels.length - 1; si++) {
      const a = spireLevels[si], b = spireLevels[si + 1];
      const aP = cornerSigns.map(([sx, sz]) => [tx + sx * a.r, a.y, tz + sz * a.r]);
      const bP = cornerSigns.map(([sx, sz]) => [tx + sx * b.r, b.y, tz + sz * b.r]);
      const segB = (si % 2 === 0) ? env.steelRedB : env.steelWhiteB;
      for (let c = 0; c < 4; c++) {
        const cn = (c + 1) % 4;
        segB.strut(aP[c], bP[c], 0.16);
        segB.strut(bP[c], bP[cn], 0.12);
        segB.strut(aP[c], bP[cn], 0.09);
      }
    }
    env.steelWhiteB.cyl(tx, 34.9, tz, 0.06, 0.12, 1.9, 6);
    env.neonRects.push({ x: tx, y: 35.95, z: tz, sx: 0.46, sy: 0.46, sz: 0.46, ry: 0, col: 0xef4444 });
    // Warm upward illumination halo at tower base
    env.floodConeB.cyl(tx, 12.5, tz, 1.8, 3.4, 15.0, 8);
  }

  // Shared NPC & pedestrian geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
      shadowPlane: new THREE.PlaneGeometry(1, 1),
      leg: new THREE.CylinderGeometry(0.09, 0.1, 0.66, 7),
      torso: new THREE.CylinderGeometry(0.27, 0.35, 0.82, 9),
      apron: new THREE.BoxGeometry(0.44, 0.72, 0.14),
      arm: new THREE.CapsuleGeometry(0.08, 0.3, 4, 6),
      head: new THREE.SphereGeometry(0.29, 10, 8),
      hair: new THREE.SphereGeometry(0.315, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      cap: new THREE.CylinderGeometry(0.24, 0.29, 0.14, 10),
      beanie: new THREE.SphereGeometry(0.31, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55),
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
    if (n.beanieSlot >= 0 && npcInst.beanie) {
      setInstPart(npcInst.beanie, n.beanieSlot, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.14, 0, 0, 0, 0);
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

  // Cycle 376 (user feedback): Sapporo playable width was only x -26..26,
  // far smaller than Shibuya. East expands to x 56: Nijo seafood market
  // street (lane x 37..45, z -32..40) with snow-roofed shop rows, a giant
  // snow-crab sculpture plaza, seafood stalls and a Moiwa viewpoint deck
  // at the north end. Virtual shop names only; merged builders +
  // instancing keep draw calls inside the <=150 zone budget.
  // Bosses stay dungeon-only (crab is a field word-battle NPC).
  function buildNijoDistrict(group, grad) {
    const dummy = new THREE.Object3D();
    const wallCream = createGeoBuilder();
    const wallBlue = createGeoBuilder();
    const wallWarm = createGeoBuilder();
    const snowB = createGeoBuilder();
    const darkB = createGeoBuilder();
    const whiteB = createGeoBuilder();
    const glassB = createGeoBuilder();
    const redB = createGeoBuilder();
    const tealB = createGeoBuilder();
    const goldB = createGeoBuilder();
    const greenB = createGeoBuilder();
    const woodB = createGeoBuilder();
    const iceB = createGeoBuilder();
    const silverB = createGeoBuilder();
    const walls = [wallCream, wallBlue, wallWarm];
    const signCols = [redB, tealB, goldB, iceB];

    // Shop rows: east row faces west (-x), west row faces east (+x).
    // West row leaves the south (z22..29) and north (z-20..-13, tram
    // crossing) connectors open; east row leaves the crab plaza open.
    const rows = [];
    for (const z of [25, 15, 5, -5, -15, -25]) rows.push({ x: 49.2, z, face: -1, h: 5.6 + (Math.abs(z) % 3) * 0.5 });
    for (const z of [12, 2, -8]) rows.push({ x: 33.8, z, face: 1, h: 5.4 + (Math.abs(z) % 2) * 0.5 });
    rows.forEach((r, idx) => {
      const wb = walls[idx % walls.length];
      const frontX = r.x + r.face * 3.2;
      wb.box(r.x, r.h * 0.5, r.z, 6.4, r.h, 8.6);
      // Steep snow-loaded gable roof: sloped slab + thick snow cap + ridge
      darkB.slopedBox(r.x, r.h, r.h + 1.2, r.z, 7.2, 9.4, 4.4, 6.6);
      snowB.slopedBox(r.x, r.h + 0.32, r.h + 1.42, r.z, 6.9, 9.1, 4.2, 6.4);
      snowB.cyl(r.x, r.h + 1.5, r.z, 0.24, 0.24, 6.4, 7, Math.PI / 2, 0, 0);
      const sb = signCols[idx % signCols.length];
      sb.box(frontX + r.face * 0.12, r.h - 0.7, r.z, 0.24, 1.0, 7.6); // sign band
      glassB.box(frontX + r.face * 0.06, 1.5, r.z - 1.7, 0.12, 2.7, 4.4);
      darkB.box(frontX + r.face * 0.06, 1.35, r.z + 2.3, 0.12, 2.7, 1.5);
      for (let i = 0; i < 3; i++) sb.box(frontX + r.face * 0.22, 2.45, r.z + 1.75 + i * 0.55, 0.1, 1.15, 0.48); // noren
      snowB.box(frontX + r.face * 0.7, 3.12, r.z - 1.2, 1.5, 0.16, 6.0, 0, 0, r.face * -0.2); // snowy awning
      // Seafood crates with crab piles displayed in front of every shop
      for (const cz of [-3.4, 3.6]) {
        woodB.box(frontX + r.face * 0.85, 0.4, r.z + cz, 1.1, 0.8, 1.3);
        iceB.box(frontX + r.face * 0.85, 0.86, r.z + cz, 1.0, 0.14, 1.2);
        redB.ellipsoid(frontX + r.face * 0.85, 1.05, r.z + cz - 0.25, 0.34, 0.2, 0.42, 8, 6);
        redB.ellipsoid(frontX + r.face * 0.85, 1.05, r.z + cz + 0.3, 0.3, 0.18, 0.36, 8, 6);
        colliders.push({ x: frontX + r.face * 0.85, z: r.z + cz, r: 0.72 });
      }
      for (const wz of [-2.6, 0, 2.6]) {
        glassB.box(frontX + r.face * 0.06, 4.3, r.z + wz, 0.12, 1.05, 1.45);
        whiteB.box(frontX + r.face * 0.03, 3.72, r.z + wz, 0.1, 0.12, 1.65);
      }
      boxColliders.push({ minX: r.x - 3.2, maxX: r.x + 3.2, minZ: r.z - 4.3, maxZ: r.z + 4.3 });
    });

    // Giant snow-crab sculpture (south plaza x50 z35): snow body, raised
    // claws, jointed legs, red scarf. Fictional festival sculpture.
    whiteB.box(50, 0.45, 35, 5.6, 0.9, 4.6); // snow plinth
    iceB.box(50, 0.98, 35, 5.9, 0.18, 4.9);
    snowB.ellipsoid(50, 2.0, 35, 1.9, 1.05, 1.45, 10, 7); // carapace
    snowB.ellipsoid(48.6, 2.35, 35, 0.7, 0.55, 0.9, 8, 6); // head front (west)
    for (const sgn of [-1, 1]) {
      // Raised claw arms + big pincers
      snowB.strut([48.9, 1.9, 35 + sgn * 1.0], [47.6, 3.1, 35 + sgn * 1.7], 0.42);
      snowB.ellipsoid(47.4, 3.55, 35 + sgn * 1.85, 0.55, 0.75, 0.5, 8, 6);
      snowB.ellipsoid(47.0, 4.15, 35 + sgn * 1.6, 0.34, 0.5, 0.3, 7, 5);
      // Three jointed walking legs per side
      for (let i = 0; i < 3; i++) {
        const lz = 33.9 + i * 1.1;
        snowB.strut([50.4, 1.6, lz], [51.9, 2.3, lz + sgn * 0.4], 0.3);
        snowB.strut([51.9, 2.3, lz + sgn * 0.4], [52.6, 0.95, lz + sgn * 0.9], 0.24);
      }
      // Eye stalks
      darkB.cyl(48.3, 3.0, 35 + sgn * 0.4, 0.07, 0.07, 0.7, 5);
      darkB.ellipsoid(48.3, 3.42, 35 + sgn * 0.4, 0.16, 0.16, 0.16, 7, 5);
    }
    redB.box(49.1, 2.15, 35, 0.5, 0.42, 1.7); // festival scarf band
    redB.box(49.3, 1.55, 35.75, 0.34, 0.9, 0.4); // scarf tail
    boxColliders.push({ minX: 47.0, maxX: 53.0, minZ: 32.5, maxZ: 37.5 });

    // Moiwa viewpoint deck (north end x44 z-31): stepped snow terrace,
    // railing, telescope silhouette, night-view sign board.
    whiteB.box(47.5, 0.35, -31.5, 9.0, 0.7, 5.0);
    iceB.box(48.5, 0.85, -31.5, 7.0, 0.35, 4.2);
    snowB.box(49.5, 1.2, -31.5, 5.0, 0.35, 3.4);
    for (let i = 0; i < 6; i++) darkB.cyl(52.2, 1.9, -33.2 + i * 0.68, 0.06, 0.06, 1.1, 5);
    darkB.box(52.2, 2.45, -31.5, 0.1, 0.1, 3.6); // railing top bar
    darkB.cyl(50.6, 2.1, -31.5, 0.16, 0.22, 1.5, 7, 0, 0, 0.7); // telescope tube
    darkB.cyl(50.6, 1.55, -31.5, 0.09, 0.12, 0.9, 6);
    goldB.ellipsoid(50.0, 2.62, -31.5, 0.2, 0.2, 0.2, 7, 5);
    boxColliders.push({ minX: 46.8, maxX: 52.6, minZ: -34.2, maxZ: -28.8 });

    // Seafood market stalls along lane edges and plazas (ice beds).
    const stallSpots = [
      [45.8, 19, -1], [45.8, -2, -1], [36.2, 16, 1],
      [36.2, -6, 1], [45.8, -27, -1], [36.2, 33, 1]
    ];
    for (const [sx, sz, face] of stallSpots) {
      woodB.box(sx, 0.95, sz, 1.5, 1.9, 2.6);
      redB.box(sx + face * 0.35, 2.35, sz, 2.3, 0.14, 3.0, 0, 0, face * -0.18);
      snowB.box(sx + face * 0.35, 2.48, sz, 2.2, 0.12, 2.9, 0, 0, face * -0.18);
      iceB.box(sx + face * 0.55, 1.55, sz, 0.8, 0.22, 2.3); // crushed-ice bed
      for (let i = 0; i < 3; i++) {
        redB.ellipsoid(sx + face * 0.55, 1.78, sz - 0.75 + i * 0.75, 0.3, 0.2, 0.34, 7, 5); // crab
        silverB.ellipsoid(sx + face * 0.55, 1.72, sz - 0.38 + i * 0.75, 0.16, 0.12, 0.34, 7, 5); // fish
      }
      for (let i = 0; i < 3; i++) goldB.ellipsoid(sx + face * 0.95, 1.98, sz - 0.9 + i * 0.9, 0.2, 0.26, 0.2, 7, 5);
      colliders.push({ x: sx, z: sz, r: 1.15 });
    }

    // Benches + snow planters filling lane edges and connectors.
    const benchSpots = [
      [44.4, 28], [37.6, 10], [44.4, 0], [37.6, -16], [44.4, -19],
      [41, 38.8], [38.6, -33.4], [27, 27.8], [27, -18.8]
    ];
    for (const [bx, bz] of benchSpots) {
      const alongX = bz === 38.8 || bz === -33.4;
      woodB.box(bx, 0.5, bz, alongX ? 2.2 : 0.6, 0.14, alongX ? 0.6 : 2.2);
      snowB.box(bx, 0.62, bz, alongX ? 2.1 : 0.55, 0.1, alongX ? 0.55 : 2.1);
      darkB.box(bx, 0.22, bz, alongX ? 1.9 : 0.45, 0.44, alongX ? 0.45 : 1.9);
      colliders.push({ x: bx, z: bz, r: 0.8 });
    }
    const planterSpots = [];
    for (let i = 0; i < 6; i++) { planterSpots.push([44.6, 31 - i * 11]); planterSpots.push([37.4, 27 - i * 11]); }
    for (let i = 0; i < 4; i++) planterSpots.push([24.5, 24 - i * 13]);
    for (const [px, pz] of planterSpots) {
      whiteB.box(px, 0.32, pz, 0.9, 0.64, 0.9);
      greenB.ellipsoid(px, 0.95, pz, 0.55, 0.45, 0.55, 8, 6);
      snowB.ellipsoid(px, 1.26, pz, 0.42, 0.28, 0.42, 8, 6); // snow cap
      colliders.push({ x: px, z: pz, r: 0.62 });
    }

    const addB = (b, mat) => group.add(new THREE.Mesh(b.build(), mat));
    addB(wallCream, new THREE.MeshToonMaterial({ color: 0xf3ead8, gradientMap: grad }));
    addB(wallBlue, new THREE.MeshToonMaterial({ color: 0xd7e6f2, gradientMap: grad }));
    addB(wallWarm, new THREE.MeshToonMaterial({ color: 0xf0ddc4, gradientMap: grad }));
    addB(snowB, new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad }));
    addB(darkB, new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad }));
    addB(whiteB, new THREE.MeshToonMaterial({ color: 0xe6f2fa, gradientMap: grad }));
    addB(glassB, new THREE.MeshBasicMaterial({ color: 0xffe4a3 }));
    addB(redB, new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    addB(tealB, new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
    addB(goldB, new THREE.MeshToonMaterial({ color: 0xe6b95c, gradientMap: grad }));
    addB(greenB, new THREE.MeshToonMaterial({ color: 0x1e5631, gradientMap: grad }));
    addB(woodB, new THREE.MeshToonMaterial({ color: 0x5c3824, gradientMap: grad }));
    addB(iceB, new THREE.MeshToonMaterial({ color: 0x7cc4e8, gradientMap: grad }));
    addB(silverB, new THREE.MeshToonMaterial({ color: 0xcbd5e1, gradientMap: grad }));

    // Snow-laden pines (instanced, two canopy tones via color).
    const treeSpots = [];
    for (let i = 0; i < 5; i++) { treeSpots.push([44.8, 26 - i * 13]); treeSpots.push([37.2, 19 - i * 13]); }
    treeSpots.push([39, 37], [54, -33], [38, -33], [20, 27]);
    const trunkB = createGeoBuilder();
    trunkB.cyl(0, 1.5, 0, 0.17, 0.26, 3.0, 7);
    const canopyB = createGeoBuilder();
    canopyB.cyl(0, 3.9, 0, 0.25, 1.7, 3.4, 8);
    canopyB.cyl(0, 5.6, 0, 0.12, 1.15, 2.6, 8);
    const snowCapB = createGeoBuilder();
    snowCapB.cyl(0, 4.7, 0, 0.3, 1.35, 2.2, 8);
    snowCapB.cyl(0, 6.35, 0, 0.14, 0.85, 1.7, 8);
    const trunks = new THREE.InstancedMesh(trunkB.build(),
      new THREE.MeshToonMaterial({ color: 0x5c3d28, gradientMap: grad }), treeSpots.length);
    const canopies = new THREE.InstancedMesh(canopyB.build(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), treeSpots.length);
    const snowCaps = new THREE.InstancedMesh(snowCapB.build(),
      new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad }), treeSpots.length);
    const colTmp = new THREE.Color();
    const canopyCols = [0x1e5631, 0x256b45, 0x1e6b3c, 0x2e7d4f];
    treeSpots.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      canopies.setMatrixAt(i, dummy.matrix);
      snowCaps.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(canopyCols[i % canopyCols.length]);
      canopies.setColorAt(i, colTmp);
      colliders.push({ x: tx, z: tz, r: 0.58 });
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    snowCaps.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    group.add(trunks, canopies, snowCaps);

    // Street lamps (instanced poles + warm bulbs).
    const lampSpots = [];
    for (let i = 0; i < 6; i++) { lampSpots.push([43.8, 34 - i * 12]); lampSpots.push([38.2, 28 - i * 12]); }
    lampSpots.push([24, 27.6], [24, -18.6], [54, 37.8], [54, 32.2]);
    const poleB = createGeoBuilder();
    poleB.cyl(0, 1.6, 0, 0.09, 0.14, 3.2, 6);
    const poles = new THREE.InstancedMesh(poleB.build(),
      new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad }), lampSpots.length);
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

    // Chochin lantern rows strung across the market street (instanced).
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
      { x: 45.9, z: 5, ry: -Math.PI / 2, title: '二条ことば海鮮通り', sub: 'NIJO SEAFOOD STREET · 蟹・海鮮', bg: '#2e0d08', fg: '#ffd166', bd: '#dc2626' },
      { x: 36.9, z: 2, ry: Math.PI / 2, title: '雪まつり海鮮横丁', sub: 'SNOW FESTIVAL SEAFOOD ALLEY', bg: '#0c1e33', fg: '#bae6fd', bd: '#0ea5e9' },
      { x: 41, z: 39.6, ry: 0, title: '二条 · 蟹雪像広場', sub: 'NIJO · SNOW CRAB PLAZA', bg: '#26140c', fg: '#fde047', bd: '#f97316' }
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

  // Cycle 490 (G2/G3): Sapporo was the last village still expanded on
  // one side only (playable x -26..56 vs 112m for Osaka/Kyoto/Okinawa;
  // Harajuku/Asakusa are at the 150 draw-call cap, Sapporo had 27 to
  // spare). West expands to x -56 as a loop mirroring Nijo: Tanukikoji
  // covered shopping arcade lane, Susukino giant tanuki snow-sculpture
  // plaza south, Nakajima Park frozen-pond promenade north — real
  // Sapporo place motifs, virtual shop names only. Merged/instanced
  // dressing keeps the zone within the 150 draw-call budget.
  function buildTanukikojiDistrict(group, grad) {
    const dummy = new THREE.Object3D();
    const wallB = createGeoBuilder();
    const snowB = createGeoBuilder();
    const darkB = createGeoBuilder();
    const glassB = createGeoBuilder();
    const pinkB = createGeoBuilder();
    const tealB = createGeoBuilder();
    const goldB = createGeoBuilder();
    const greenB = createGeoBuilder();
    const woodB = createGeoBuilder();
    const signCols = [pinkB, tealB, goldB, pinkB];

    // Shop rows: west row faces east (+x), east row faces west (-x).
    // East row leaves both connectors open; west row leaves both
    // plazas open (same loop grammar as the Nijo east district).
    const rows = [];
    for (const z of [25, 15, 5, -5, -15, -25]) rows.push({ x: -49.2, z, face: 1, h: 5.6 + (Math.abs(z) % 3) * 0.5 });
    for (const z of [12, 2, -8]) rows.push({ x: -33.8, z, face: -1, h: 5.4 + (Math.abs(z) % 2) * 0.5 });
    rows.forEach((r, idx) => {
      const frontX = r.x + r.face * 3.2;
      wallB.box(r.x, r.h * 0.5, r.z, 6.4, r.h, 8.6);
      darkB.slopedBox(r.x, r.h, r.h + 1.2, r.z, 7.2, 9.4, 4.4, 6.6);
      snowB.slopedBox(r.x, r.h + 0.32, r.h + 1.42, r.z, 6.9, 9.1, 4.2, 6.4);
      snowB.cyl(r.x, r.h + 1.5, r.z, 0.24, 0.24, 6.4, 7, Math.PI / 2, 0, 0);
      const sb = signCols[idx % signCols.length];
      sb.box(frontX + r.face * 0.12, r.h - 0.7, r.z, 0.24, 1.0, 7.6); // sign band
      glassB.box(frontX + r.face * 0.06, 1.5, r.z - 1.7, 0.12, 2.7, 4.4);
      darkB.box(frontX + r.face * 0.06, 1.35, r.z + 2.3, 0.12, 2.7, 1.5);
      for (let i = 0; i < 3; i++) sb.box(frontX + r.face * 0.22, 2.45, r.z + 1.75 + i * 0.55, 0.1, 1.15, 0.48); // noren
      snowB.box(frontX + r.face * 0.7, 3.12, r.z - 1.2, 1.5, 0.16, 6.0, 0, 0, r.face * -0.2); // snowy awning
      // Souvenir sweet crates displayed in front of every shop
      for (const cz of [-3.4, 3.6]) {
        woodB.box(frontX + r.face * 0.85, 0.4, r.z + cz, 1.1, 0.8, 1.3);
        snowB.box(frontX + r.face * 0.85, 0.86, r.z + cz, 1.0, 0.14, 1.2);
        goldB.ellipsoid(frontX + r.face * 0.85, 1.05, r.z + cz - 0.25, 0.34, 0.2, 0.42, 8, 6);
        tealB.ellipsoid(frontX + r.face * 0.85, 1.05, r.z + cz + 0.3, 0.3, 0.18, 0.36, 8, 6);
        colliders.push({ x: frontX + r.face * 0.85, z: r.z + cz, r: 0.72 });
      }
      for (const wz of [-2.6, 0, 2.6]) {
        glassB.box(frontX + r.face * 0.06, 4.3, r.z + wz, 0.12, 1.05, 1.45);
        snowB.box(frontX + r.face * 0.03, 3.72, r.z + wz, 0.1, 0.12, 1.65);
      }
      boxColliders.push({ minX: r.x - 3.2, maxX: r.x + 3.2, minZ: r.z - 4.3, maxZ: r.z + 4.3 });
    });

    // Covered arcade roof over the lane (Tanukikoji motif): paired
    // sloped glass slabs on dark supports, snow along the ridge.
    for (let z = -28; z <= 32; z += 10) {
      glassB.box(-43.4, 5.55, z, 4.9, 0.12, 9.2, 0, 0, 0.16);
      glassB.box(-38.6, 5.55, z, 4.9, 0.12, 9.2, 0, 0, -0.16);
      snowB.box(-41, 5.98, z, 0.7, 0.16, 9.2);
      for (const sx of [-45.2, -36.8]) {
        darkB.cyl(sx, 2.6, z - 4.4, 0.13, 0.17, 5.2, 6);
        colliders.push({ x: sx, z: z - 4.4, r: 0.38 });
      }
    }

    // Giant tanuki snow sculpture (south plaza x-50 z35): snow body,
    // round belly, ears, snout, big tail, pink festival scarf.
    // Fictional festival sculpture, monster-shaped like the crab.
    snowB.box(-50, 0.45, 35, 5.6, 0.9, 4.6); // snow plinth
    tealB.box(-50, 0.98, 35, 5.9, 0.18, 4.9);
    snowB.ellipsoid(-50.4, 2.1, 35, 1.7, 1.5, 1.5, 10, 7); // body
    snowB.ellipsoid(-49.2, 1.9, 35, 0.85, 1.05, 1.0, 9, 7); // round belly (east)
    snowB.ellipsoid(-50.2, 3.85, 35, 1.05, 0.9, 1.0, 10, 7); // head
    snowB.ellipsoid(-49.3, 3.6, 35, 0.55, 0.42, 0.55, 8, 6); // snout
    darkB.ellipsoid(-48.85, 3.72, 35, 0.16, 0.14, 0.16, 7, 5); // nose
    for (const sgn of [-1, 1]) {
      snowB.cyl(-50.4, 4.85, 35 + sgn * 0.62, 0.08, 0.34, 0.75, 7); // ears
      darkB.ellipsoid(-49.45, 4.05, 35 + sgn * 0.42, 0.15, 0.18, 0.15, 7, 5); // eyes
      snowB.strut([-50.2, 2.7, 35 + sgn * 1.25], [-49.3, 1.7, 35 + sgn * 1.75], 0.34); // arms
      snowB.ellipsoid(-50.1, 1.05, 35 + sgn * 1.15, 0.75, 0.4, 0.55, 8, 6); // feet
    }
    snowB.ellipsoid(-52.1, 1.6, 35, 0.85, 1.15, 0.8, 9, 7); // big tail (west)
    pinkB.box(-50.2, 3.18, 35, 1.15, 0.4, 1.9); // festival scarf band
    pinkB.box(-49.6, 2.6, 35.8, 0.34, 0.9, 0.4); // scarf tail
    boxColliders.push({ minX: -53.0, maxX: -47.0, minZ: 32.5, maxZ: 37.5 });

    // Nakajima frozen pond (north end): walkable ice ellipse with a
    // snow ring, concert-hall silhouette and snow lanterns west.
    snowB.ellipsoid(-44.5, 0.0, -31.5, 3.9, 0.1, 2.6, 18, 5); // snow ring
    tealB.ellipsoid(-44.5, 0.05, -31.5, 3.6, 0.12, 2.3, 18, 5); // frozen pond ice
    wallB.box(-51.5, 2.2, -31.5, 4.4, 4.4, 5.6); // concert hall
    darkB.slopedBox(-51.5, 4.4, 5.6, -31.5, 5.2, 6.4, 3.2, 4.8);
    snowB.slopedBox(-51.5, 4.72, 5.92, -31.5, 4.9, 6.1, 3.0, 4.6);
    glassB.box(-49.25, 1.9, -31.5, 0.12, 2.6, 3.6);
    goldB.box(-49.2, 3.9, -31.5, 0.14, 0.5, 4.2);
    boxColliders.push({ minX: -53.7, maxX: -49.3, minZ: -34.3, maxZ: -28.7 });
    for (const [lx, lz] of [[-48.6, -34.6], [-48.6, -28.4], [-40.6, -34.6]]) {
      snowB.cyl(lx, 0.55, lz, 0.34, 0.44, 1.1, 7); // snow lantern body
      goldB.box(lx, 1.3, lz, 0.5, 0.42, 0.5); // warm light chamber
      snowB.cyl(lx, 1.68, lz, 0.08, 0.5, 0.4, 7); // snow cap
      colliders.push({ x: lx, z: lz, r: 0.55 });
    }

    // Souvenir stalls along lane edges and plazas.
    const stallSpots = [
      [-45.8, 19, 1], [-45.8, -2, 1], [-36.2, 16, -1],
      [-36.2, -6, -1], [-45.8, -27, 1], [-36.2, 33, -1]
    ];
    for (const [sx, sz, face] of stallSpots) {
      woodB.box(sx, 0.95, sz, 1.5, 1.9, 2.6);
      pinkB.box(sx + face * 0.35, 2.35, sz, 2.3, 0.14, 3.0, 0, 0, face * -0.18);
      snowB.box(sx + face * 0.35, 2.48, sz, 2.2, 0.12, 2.9, 0, 0, face * -0.18);
      glassB.box(sx + face * 0.55, 1.55, sz, 0.8, 0.22, 2.3); // display case
      for (let i = 0; i < 3; i++) {
        goldB.ellipsoid(sx + face * 0.55, 1.78, sz - 0.75 + i * 0.75, 0.3, 0.2, 0.34, 7, 5); // sweets
        tealB.ellipsoid(sx + face * 0.55, 1.72, sz - 0.38 + i * 0.75, 0.16, 0.12, 0.34, 7, 5);
      }
      for (let i = 0; i < 3; i++) pinkB.ellipsoid(sx + face * 0.95, 1.98, sz - 0.9 + i * 0.9, 0.2, 0.26, 0.2, 7, 5);
      colliders.push({ x: sx, z: sz, r: 1.15 });
    }

    // Benches + snow planters filling lane edges and connectors.
    const benchSpots = [
      [-44.4, 28], [-37.6, 10], [-44.4, 0], [-37.6, -16], [-44.4, -19],
      [-41, 38.8], [-41.4, -34.6], [-27, 27.8], [-27, -18.8]
    ];
    for (const [bx, bz] of benchSpots) {
      const alongX = bz === 38.8 || bz === -34.6;
      woodB.box(bx, 0.5, bz, alongX ? 2.2 : 0.6, 0.14, alongX ? 0.6 : 2.2);
      snowB.box(bx, 0.62, bz, alongX ? 2.1 : 0.55, 0.1, alongX ? 0.55 : 2.1);
      darkB.box(bx, 0.22, bz, alongX ? 1.9 : 0.45, 0.44, alongX ? 0.45 : 1.9);
      colliders.push({ x: bx, z: bz, r: 0.8 });
    }
    const planterSpots = [];
    for (let i = 0; i < 6; i++) { planterSpots.push([-44.6, 31 - i * 11]); planterSpots.push([-37.4, 27 - i * 11]); }
    for (let i = 0; i < 4; i++) planterSpots.push([-24.5, 24 - i * 13]);
    for (const [px, pz] of planterSpots) {
      snowB.box(px, 0.32, pz, 0.9, 0.64, 0.9);
      greenB.ellipsoid(px, 0.95, pz, 0.55, 0.45, 0.55, 8, 6);
      snowB.ellipsoid(px, 1.26, pz, 0.42, 0.28, 0.42, 8, 6); // snow cap
      colliders.push({ x: px, z: pz, r: 0.62 });
    }

    const addB = (b, mat) => group.add(new THREE.Mesh(b.build(), mat));
    addB(wallB, new THREE.MeshToonMaterial({ color: 0xf3ead8, gradientMap: grad }));
    addB(snowB, new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad }));
    addB(darkB, new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad }));
    addB(glassB, new THREE.MeshBasicMaterial({ color: 0xffe4a3 }));
    addB(pinkB, new THREE.MeshBasicMaterial({ color: 0xec4899 }));
    addB(tealB, new THREE.MeshToonMaterial({ color: 0x7cc4e8, gradientMap: grad }));
    addB(goldB, new THREE.MeshToonMaterial({ color: 0xe6b95c, gradientMap: grad }));
    addB(greenB, new THREE.MeshToonMaterial({ color: 0x1e5631, gradientMap: grad }));
    addB(woodB, new THREE.MeshToonMaterial({ color: 0x5c3824, gradientMap: grad }));

    // Snow-laden pines (instanced, two canopy tones via color).
    const treeSpots = [];
    for (let i = 0; i < 5; i++) { treeSpots.push([-44.8, 26 - i * 13]); treeSpots.push([-37.2, 19 - i * 13]); }
    treeSpots.push([-39, 37], [-54, -33], [-38, -33], [-20, 27]);
    const trunkB = createGeoBuilder();
    trunkB.cyl(0, 1.5, 0, 0.17, 0.26, 3.0, 7);
    const canopyB = createGeoBuilder();
    canopyB.cyl(0, 3.9, 0, 0.25, 1.7, 3.4, 8);
    canopyB.cyl(0, 5.6, 0, 0.12, 1.15, 2.6, 8);
    const snowCapB = createGeoBuilder();
    snowCapB.cyl(0, 4.7, 0, 0.3, 1.35, 2.2, 8);
    snowCapB.cyl(0, 6.35, 0, 0.14, 0.85, 1.7, 8);
    const trunks = new THREE.InstancedMesh(trunkB.build(),
      new THREE.MeshToonMaterial({ color: 0x5c3d28, gradientMap: grad }), treeSpots.length);
    const canopies = new THREE.InstancedMesh(canopyB.build(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), treeSpots.length);
    const snowCaps = new THREE.InstancedMesh(snowCapB.build(),
      new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad }), treeSpots.length);
    const colTmp = new THREE.Color();
    const canopyCols = [0x1e5631, 0x256b45, 0x1e6b3c, 0x2e7d4f];
    treeSpots.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      canopies.setMatrixAt(i, dummy.matrix);
      snowCaps.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(canopyCols[i % canopyCols.length]);
      canopies.setColorAt(i, colTmp);
      colliders.push({ x: tx, z: tz, r: 0.58 });
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    snowCaps.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    group.add(trunks, canopies, snowCaps);

    // Street lamps (instanced poles + warm bulbs).
    const lampSpots = [];
    for (let i = 0; i < 6; i++) { lampSpots.push([-43.8, 34 - i * 12]); lampSpots.push([-38.2, 28 - i * 12]); }
    lampSpots.push([-24, 27.6], [-24, -18.6], [-54, 37.8], [-54, 32.2]);
    const poleB = createGeoBuilder();
    poleB.cyl(0, 1.6, 0, 0.09, 0.14, 3.2, 6);
    const poles = new THREE.InstancedMesh(poleB.build(),
      new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad }), lampSpots.length);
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

    // Chochin lantern rows strung across the arcade lane (instanced).
    const lanternSpots = [];
    for (const lz of [30, 18, 6, -6, -18, -29]) {
      for (let i = 0; i < 5; i++) lanternSpots.push([-44.2 + i * 1.65, 4.5 - Math.abs(i - 2) * 0.2, lz]);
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
      { x: -45.9, z: 5, ry: Math.PI / 2, title: '狸小路ことば商店街', sub: 'TANUKIKOJI ARCADE · お土産', bg: '#2b0d1e', fg: '#f9a8d4', bd: '#ec4899' },
      { x: -36.9, z: 2, ry: -Math.PI / 2, title: '雪まつりお土産横丁', sub: 'SNOW FESTIVAL SOUVENIR ALLEY', bg: '#0c1e33', fg: '#bae6fd', bd: '#0ea5e9' },
      { x: -41, z: 39.6, ry: 0, title: 'すすきの · 狸雪像広場', sub: 'SUSUKINO · TANUKI SNOW PLAZA', bg: '#26140c', fg: '#fde047', bd: '#f59e0b' }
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

  // Cycle 336/376: Batch all 15 Sapporo NPCs (shadow, legs, torso, aprons, arms, head, hair, 5 hat types, rings, gems) into 14 InstancedMeshes!
  function buildSapporoNpcs(group, grad) {
    const G = getCharGeo();
    const nN = SAPPORO_NPCS.length;
    const mCounts = Toon.monsterNpcPoolCounts ? Toon.monsterNpcPoolCounts(SAPPORO_NPCS) : { leg: 0, torso: 0, arm: 0, hair: 0 }; // cycle 487
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const skinMat = Toon.toonMat(0xffe1c6);
    const capMat = Toon.toonMat(0x0284c7);
    const beanieMat = Toon.toonMat(0xe11d48);
    const hachimakiMat = Toon.toonMat(0xf8fafc);
    const glassesMat = Toon.toonMat(0x2d2424);
    const shadowMat = Toon.makeContactShadow(0.65, 0.65).material;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.68 });
    const gemMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    let apronCount = 0;
    let capCount = 0;
    let beanieCount = 0;
    let hachimakiCount = 0;
    let bunCount = 0;
    let glassesCount = 0;

    npcs = SAPPORO_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const apronSlot = def.apron ? apronCount++ : -1;
      const capSlot = def.hat === 'cap' ? capCount++ : -1;
      const beanieSlot = def.hat === 'beanie' ? beanieCount++ : -1;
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
        beanieSlot,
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
    const nBeanie = beanieCount ? new THREE.InstancedMesh(G.beanie, beanieMat, beanieCount) : null;
    const nHachimaki = hachimakiCount ? new THREE.InstancedMesh(G.hachimaki, hachimakiMat, hachimakiCount) : null;
    const nBun = bunCount ? new THREE.InstancedMesh(G.bun, whiteToon, bunCount) : null;
    const nGlasses = glassesCount ? new THREE.InstancedMesh(G.glasses, glassesMat, glassesCount) : null;
    const nRing = new THREE.InstancedMesh(G.ring, ringMat, nN);
    const nGem = new THREE.InstancedMesh(G.gem, gemMat, nN);

    npcInst = {
      shadow: nShadow, leg: nLeg, torso: nTorso, apron: nApron,
      arm: nArm, head: nHead, hair: nHair,
      cap: nCap, beanie: nBeanie, hachimaki: nHachimaki, bun: nBun, glasses: nGlasses,
      ring: nRing, gem: nGem
    };
    if (Toon.assignMonsterNpcParts) Toon.assignMonsterNpcParts(npcs, npcInst, mCounts, THREE.Color); // cycle 487

    const colTmp = new THREE.Color();
    npcs.forEach((n, i) => {
      colTmp.setHex(n.pantsColor || 0x1e293b);
      nLeg.setColorAt(i * 2, colTmp);
      nLeg.setColorAt(i * 2 + 1, colTmp);

      const outfitCol = n.outfit || 0x7cc4e8;
      colTmp.setHex(outfitCol);
      nTorso.setColorAt(i, colTmp);
      nArm.setColorAt(i * 2, colTmp);
      nArm.setColorAt(i * 2 + 1, colTmp);

      if (n.apronSlot >= 0 && nApron) {
        colTmp.setHex(n.apronColor || 0xf4f9fd);
        nApron.setColorAt(n.apronSlot, colTmp);
      }

      colTmp.setHex(n.hair || 0x27272a);
      nHair.setColorAt(i, colTmp);

      if (n.bunSlot >= 0 && nBun) {
        colTmp.setHex(n.hair || 0x1c1917);
        nBun.setColorAt(n.bunSlot, colTmp);
      }

      const ringColor = n.done ? 0x38bdf8 : (n.grade === 'C' ? 0xf6a84c : 0x818cf8);
      colTmp.setHex(ringColor);
      nRing.setColorAt(i, colTmp);
      nGem.setColorAt(i, colTmp);

      syncNpcPose(n, i, n.yaw || 0, 1.02, 0, -0.14, 2.62, 0);
    });

    const allNpcMeshes = [
      nShadow, nLeg, nTorso, nApron, nArm, nHead, nHair,
      nCap, nBeanie, nHachimaki, nBun, nGlasses, nRing, nGem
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

  // Cycle 336/376: Batch all 15 strolling Sapporo pedestrians into instanced pools!

  // Cycle 374: Polyfork free GLB props in the village (user feedback:
  // apply Polyfork more widely). GLB only, CC BY 4.0 / Polyfork license;
  // credits in game/assets/models/POLYFORK-CREDITS.md + in-game credits.
  // Async mount via ShibuyaAssets; failure keeps the procedural scene.
  // glbDraws (prims x mounts) counted in stats for the <=150 budget.
  const POLYFORK_VILLAGE_PROPS = Object.freeze([
      { file: 'pf_spirit-lantern', src: 'spirit-lantern-8d1bfc', bytes: 96612, tris: 732, prims: 7, r: 0.5,
        mounts: [{ x: 10.2, z: -24.5, scale: 1, rotY: 0 }, { x: 14.2, z: -29, scale: 1, rotY: 1.4 },
          { x: 46.3, z: 30.6, scale: 1, rotY: 0.6 }] },
      { file: 'pf_vending-machine', src: 'vending-machine-471c29', bytes: 81448, tris: 692, prims: 2, r: 0.7,
        mounts: [{ x: -22, z: 22, scale: 1, rotY: 1.57 }, { x: 45.9, z: 12, scale: 1, rotY: -1.57 },
          { x: 24, z: 30, scale: 1, rotY: Math.PI }] }, // cycle 448 south connector
      // Cycle 376: Nijo district Polyfork props (snowman reused from roads,
      // seafood ice platter new GLB; CC BY 4.0 credits in POLYFORK-CREDITS.md)
      { file: 'pf_snowman', src: 'snowman-18c02d', bytes: 87820, tris: 727, prims: 2, r: 0.6,
        mounts: [{ x: 38.5, z: 36, scale: 1.2, rotY: 0.8 }, { x: 43.5, z: -32.5, scale: 1.1, rotY: 2.4 },
          { x: -38.2, z: 33.5, scale: 1.2, rotY: 2.2 }] }, // cycle 490 tanuki plaza
      { file: 'pf_seafood-platter', src: 'seafood-ice-platter-625a4f', bytes: 147156, tris: 1268, prims: 2, r: 0.7,
        mounts: [{ x: 44.9, z: 8.5, scale: 2.2, rotY: 0.4 }, { x: 37.6, z: -10, scale: 2.2, rotY: 1.9 }] },
      // Cycle 448: Sapporo was the last village in the Polyfork
      // expansion queue (9 mounts, 4 unique GLBs; 113/150 draws).
      // Seven mounts of already-credited GLBs dress the Nijo lane
      // edges, crab plaza, Moiwa deck approach and both connectors,
      // clear of stroller lanes (x 38.6/41.2/43.6), connector routes
      // (z 25.8/-15.4), deck route (z -32.5), stalls, planters,
      // trees, crab sculpture, deck and west shop row.
      { file: 'pf_park-bench', src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, r: 0.8,
        mounts: [{ x: 36.4, z: -24, scale: 1, rotY: Math.PI / 2 }, { x: 45.9, z: 16, scale: 1, rotY: -Math.PI / 2 },
          { x: -36.4, z: -24, scale: 1, rotY: -Math.PI / 2 }, { x: -45.9, z: 16, scale: 1, rotY: Math.PI / 2 }] }, // cycle 490
      { file: 'pf_cafe-table', src: 'cafe-table-set-1868d1', bytes: 63772, tris: 540, prims: 2, r: 0.9,
        mounts: [{ x: 40.5, z: 34.5, scale: 1, rotY: 0.4 }, { x: 48.5, z: -34.6, scale: 1, rotY: 1.9 }] },
      { file: 'pf_street-lamp', src: 'street-lamp-b4fa26', bytes: 49772, tris: 422, prims: 1, r: 0.45,
        mounts: [{ x: 24, z: -21, scale: 1, rotY: 0 }, { x: 36.4, z: 21.5, scale: 1, rotY: 0 },
          { x: -36.4, z: 21.5, scale: 1, rotY: 0 }] } // cycle 490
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
      { ax: -2.0, az: 22, bx: -2.0, bz: -18, outfit: 0x0284c7, hair: 0x1c1917, speed: 1.22 },
      { ax: 2.0, az: -18, bx: 2.0, bz: 22, outfit: 0xe11d48, hair: 0x292524, speed: 1.2 },
      { ax: -1.6, az: -16, bx: -1.6, bz: -28, outfit: 0xf59e0b, hair: 0x1f1924, speed: 1.18 },
      { ax: 1.6, az: -28, bx: 1.6, bz: -16, outfit: 0x6366f1, hair: 0x3b271c, speed: 1.2 },
      { ax: -3.6, az: 33, bx: 3.6, bz: 33, outfit: 0x38bdf8, hair: 0x78350f, speed: 1.16 },
      { ax: -10.5, az: 24, bx: 10.5, bz: 24, outfit: 0xf43f5e, hair: 0x292524, speed: 1.18 },
      { ax: -10.5, az: -22, bx: 10.5, bz: -22, outfit: 0x14b8a6, hair: 0x1e293b, speed: 1.2 },
      { ax: -14.8, az: 12, bx: -14.8, bz: -4, outfit: 0xf97316, hair: 0x1c1917, speed: 1.16 },
      // Cycle 348 (G3 edge life): east Odori snow-path stroller (z=25.4, clear of shiba sculpture)
      { ax: 8.0, az: 25.4, bx: 19.0, bz: 25.4, outfit: 0x818cf8, hair: 0x292524, speed: 1.12 },
      // Cycle 376: Nijo lane / connector / deck strollers
      { ax: 43.6, az: 36, bx: 43.6, bz: -26, outfit: 0xdc2626, hair: 0x1c1917, speed: 1.24 },
      { ax: 38.6, az: -27, bx: 38.6, bz: 35, outfit: 0x0ea5e9, hair: 0x3b271c, speed: 1.28 },
      { ax: 41.2, az: 22, bx: 41.2, bz: -18, outfit: 0xf59e0b, hair: 0x27272a, speed: 1.22 },
      { ax: 18, az: 25.8, bx: 42, bz: 25.8, outfit: 0xec4899, hair: 0x1e293b, speed: 1.2 },
      { ax: 42, az: -15.4, bx: 18, bz: -15.4, outfit: 0x38bdf8, hair: 0x292524, speed: 1.18 },
      { ax: 39.5, az: -32.5, bx: 45, bz: -32.5, outfit: 0xa3e635, hair: 0x1c1917, speed: 1.16 },
      // Cycle 415 (G2/G3): entry/TV-tower/ice-dungeon approach strollers.
      // Sapporo had the fewest peds (15); entry spawn was 7m, TV tower
      // 6.2m and the dungeon entrance 5.1m from the nearest route.
      { ax: -2.2, az: 45.5, bx: -2.2, bz: 34.5, outfit: 0x0ea5e9, hair: 0x292524, speed: 1.18 },
      { ax: 2.2, az: 34.5, bx: 2.2, bz: 45.5, outfit: 0xf43f5e, hair: 0x1c1917, speed: 1.2 },
      { ax: -6.0, az: -30.5, bx: 6.0, bz: -30.5, outfit: 0x14b8a6, hair: 0x3b271c, speed: 1.14 },
      { ax: 9.2, az: -24.5, bx: 15.2, bz: -24.5, outfit: 0xf59e0b, hair: 0x1f1924, speed: 1.16 },
      // Cycle 490: Tanukikoji lane / connector / pond strollers
      { ax: -43.6, az: 36, bx: -43.6, bz: -26, outfit: 0xec4899, hair: 0x1c1917, speed: 1.24 },
      { ax: -38.6, az: -27, bx: -38.6, bz: 35, outfit: 0x0ea5e9, hair: 0x3b271c, speed: 1.28 },
      { ax: -41.2, az: 22, bx: -41.2, bz: -18, outfit: 0xf59e0b, hair: 0x27272a, speed: 1.22 },
      { ax: -18, az: 25.8, bx: -42, bz: 25.8, outfit: 0x38bdf8, hair: 0x1e293b, speed: 1.2 },
      { ax: -42, az: -15.4, bx: -18, bz: -15.4, outfit: 0xa3e635, hair: 0x292524, speed: 1.18 },
      { ax: -39.5, az: -32.5, bx: -45, bz: -32.5, outfit: 0xf43f5e, hair: 0x1c1917, speed: 1.16 },
      // Cycle 532 (G2/G3): Sapporo fewest village peds (25). Crab/
      // Tanukikoji plaza outer edges and both shop-row back alleys
      // were 4-10m+ from nearest route; lanes clear sculpture boxes,
      // crates, lamps, benches and snow pines.
      { ax: 55.2, az: 29, bx: 55.2, bz: 39, outfit: 0x38bdf8, hair: 0x1c1917, speed: 1.14 },
      { ax: 37.5, az: 39.8, bx: 44.5, bz: 39.8, outfit: 0xf43f5e, hair: 0x292524, speed: 1.12 },
      { ax: -55.2, az: 39, bx: -55.2, bz: 29, outfit: 0xf59e0b, hair: 0x1f1924, speed: 1.14 },
      { ax: -44.5, az: 39.8, bx: -37.5, bz: 39.8, outfit: 0x14b8a6, hair: 0x3b271c, speed: 1.12 },
      { ax: 54.8, az: -20, bx: 54.8, bz: 20, outfit: 0x818cf8, hair: 0x27272a, speed: 1.18 },
      { ax: -54.8, az: 20, bx: -54.8, bz: -20, outfit: 0xec4899, hair: 0x1e293b, speed: 1.18 },
      // Cycle 539 (G2/G3): Sapporo fewest village peds (31). North/south
      // aprons and both mid side streets were 9-16m from nearest route;
      // lanes clear clock tower, ramen row, tram car and central shops.
      { ax: 16, az: 42, bx: 32, bz: 42, outfit: 0x0284c7, hair: 0x1c1917, speed: 1.14 },
      { ax: -32, az: 42, bx: -16, bz: 42, outfit: 0xe11d48, hair: 0x292524, speed: 1.14 },
      { ax: 24, az: -6, bx: 24, bz: 16, outfit: 0xf59e0b, hair: 0x1f1924, speed: 1.16 },
      { ax: -24.8, az: 16, bx: -24.8, bz: -6, outfit: 0x14b8a6, hair: 0x3b271c, speed: 1.16 },
      { ax: 32, az: -35, bx: 16, bz: -35, outfit: 0x818cf8, hair: 0x27272a, speed: 1.12 },
      { ax: -16, az: -35, bx: -32, bz: -35, outfit: 0xec4899, hair: 0x1e293b, speed: 1.12 },
      // Cycle 548 (G2/G3): Sapporo fewest village peds (37). Odori/TV
      // plaza far wings were 7-14m and both deck promenade ends 6m
      // from nearest route; lanes clear sculpture plinths, citizen
      // statues, spirit lanterns, snowman and cafe table.
      { ax: 20.5, az: 23.5, bx: 20.5, bz: 33, outfit: 0x0284c7, hair: 0x292524, speed: 1.14 },
      { ax: -20.5, az: 33, bx: -20.5, bz: 23.5, outfit: 0xe11d48, hair: 0x1c1917, speed: 1.14 },
      { ax: 20.5, az: -31, bx: 20.5, bz: -21, outfit: 0xf59e0b, hair: 0x3b271c, speed: 1.16 },
      { ax: -20.5, az: -21, bx: -20.5, bz: -31, outfit: 0x14b8a6, hair: 0x1f1924, speed: 1.16 },
      { ax: 45.5, az: -32.5, bx: 51.5, bz: -32.5, outfit: 0x818cf8, hair: 0x27272a, speed: 1.12 },
      { ax: -51.5, az: -32.5, bx: -45.5, bz: -32.5, outfit: 0xec4899, hair: 0x1e293b, speed: 1.12 }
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

  // Cycle 317 unified pedestrian speech bubble (recorded audio with TTS fallback)
  function spawnPedBubble(ped, isBump) {
    if (!bubbleLayer || labelsHidden || activeBubbles.length >= 1) return; // cycle 435: one bubble at a time
    const pool = isBump ? SAPPORO_BUMP_LINES : SAPPORO_PED_LINES;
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
    snowPoints = null;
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
      labelLayer.id = 'sapporo-labels';
      labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden;';
      fxLayer.appendChild(labelLayer);

      bubbleLayer = document.createElement('div');
      bubbleLayer.id = 'sapporo-bubbles';
      bubbleLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden;';
      fxLayer.appendChild(bubbleLayer);
    }

    const grad = Toon.getToonGradient();

    // 1. Ground plane (canvas texture <= 512px)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF_X * 2, WORLD_HALF_Z * 2),
      new THREE.MeshToonMaterial({ map: makeSapporoGroundTexture(), gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // 2. Airport Plaza, Odori Snow Festival + 4 Snow Sculptures, Susukino Neon Crossing + Tram + Ramen Yokocho, Clock Tower & TV Tower
    const env = createSapporoEnvContext(grad);
    buildAirportAndSnowFestival(group, grad, env);
    buildShopsClockAndFlora(group, grad, env);
    buildTvTower(group, grad, env);
    buildNijoDistrict(group, grad); // cycle 376 east expansion
    buildTanukikojiDistrict(group, grad); // cycle 490 west expansion
    flushSapporoEnvContext(group, env);

    // 3. Gently Falling Snowflakes (96 particles <= 110 budget)
    const pCount = 96;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 104; // cycle 490: snow over both districts
      pPos[i * 3 + 1] = 0.6 + Math.random() * 14.0;
      pPos[i * 3 + 2] = -40 + Math.random() * 90;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    snowPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.32, transparent: true, opacity: 0.88, depthWrite: false })
    );
    group.add(snowPoints);

    // 4. Instanced Portal Pads (Okinawa flight, Shibuya flight, Ice Cave 15F, Snow Trail Road)
    const padSpecs = [
      { x: AIRPORT_EXIT_OKINAWA.x, z: AIRPORT_EXIT_OKINAWA.z, s: 1.0, fill: 0xff6b81, ring: 0xfde047 },
      { x: AIRPORT_EXIT_SHIBUYA.x, z: AIRPORT_EXIT_SHIBUYA.z, s: 1.0, fill: 0x0284c7, ring: 0x7cc4e8 },
      { x: ICE_DUNGEON_ENTRANCE.x, z: ICE_DUNGEON_ENTRANCE.z + 0.5, s: 0.92, fill: 0x38bdf8, ring: 0xe0f2fe },
      { x: SNOW_ROAD_EXIT.x, z: SNOW_ROAD_EXIT.z + 0.5, s: 0.92, fill: 0x7cc4e8, ring: 0xf6a84c }
    ];
    const padDummy = new THREE.Object3D();
    const padCol = new THREE.Color();
    const padFillInst = new THREE.InstancedMesh(
      new THREE.CircleGeometry(2.1, 22),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, side: THREE.DoubleSide }),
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

    const pOkinawa = {
      id: 'return_okinawa_flight',
      targetZone: 'okinawa',
      from: 'sapporo',
      flightTransition: true,
      x: AIRPORT_EXIT_OKINAWA.x,
      z: AIRPORT_EXIT_OKINAWA.z,
      r: 3.8,
      jpLabel: '航空便',
      subLabel: '비행기로 오키나와 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">新千歳空港 那覇行き (오키나와 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
      )
    };
    pOkinawa.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pOkinawa });
      }
    });

    const pShibuya = {
      id: 'return_shibuya_from_sapporo',
      targetZone: 'world',
      from: 'sapporo',
      flightTransition: true,
      x: AIRPORT_EXIT_SHIBUYA.x,
      z: AIRPORT_EXIT_SHIBUYA.z,
      r: 3.8,
      jpLabel: '航空便',
      subLabel: '비행기로 시부야 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">新千歳空港 羽田行き (시부야 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
      )
    };
    pShibuya.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pShibuya });
      }
    });

    // 4b. 15F Ice Cave / Snow Underground Corridor Dungeon Entrance (2 draw calls)
    const iceBaseMat = new THREE.MeshToonMaterial({ color: 0x0c4a6e, gradientMap: grad });
    const crystalArchMat = new THREE.MeshToonMaterial({ color: 0x7cc4e8, gradientMap: grad });
    const caveMouth = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 2.2), iceBaseMat);
    caveMouth.position.set(ICE_DUNGEON_ENTRANCE.x, 0.12, ICE_DUNGEON_ENTRANCE.z);
    const iceArchInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.45, 2.8, 6), crystalArchMat, 2);
    [-1.45, 1.45].forEach((ox, i) => {
      padDummy.rotation.set(0, 0, ox < 0 ? -0.14 : 0.14);
      padDummy.scale.setScalar(1);
      padDummy.position.set(ICE_DUNGEON_ENTRANCE.x + ox, 1.4, ICE_DUNGEON_ENTRANCE.z - 0.5);
      padDummy.updateMatrix();
      iceArchInst.setMatrixAt(i, padDummy.matrix);
    });
    iceArchInst.instanceMatrix.needsUpdate = true;
    group.add(caveMouth, iceArchInst);

    const pIceDungeon = {
      id: 'enter_ice_dungeon',
      targetZone: 'dungeon',
      dungeonId: 'sapporo',
      from: 'sapporo',
      x: ICE_DUNGEON_ENTRANCE.x,
      z: ICE_DUNGEON_ENTRANCE.z,
      r: 4.0,
      jpLabel: '氷雪回廊',
      subLabel: '빙설 지하 회랑 (15층)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('flame')}</span><span class="nb-name">氷雪地下回廊 (빙설 지하 회랑 15F)</span><span class="nb-title">삿포로 던전 입장</span>`
      )
    };
    pIceDungeon.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pIceDungeon });
      }
    });

    // 4c. Snow Trail Road Return Portal (road_sapporo_snow, 1 instanced draw call)
    const roadGatePostInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.26, 3.0, 7),
      new THREE.MeshToonMaterial({ color: 0x6f4e37, gradientMap: grad }),
      2
    );
    [-1.6, 1.6].forEach((ox, i) => {
      padDummy.rotation.set(0, 0, 0);
      padDummy.scale.setScalar(1);
      padDummy.position.set(SNOW_ROAD_EXIT.x + ox, 1.5, SNOW_ROAD_EXIT.z - 0.5);
      padDummy.updateMatrix();
      roadGatePostInst.setMatrixAt(i, padDummy.matrix);
    });
    roadGatePostInst.instanceMatrix.needsUpdate = true;
    group.add(roadGatePostInst);

    const pSnowRoad = {
      id: 'sapporo_to_road_sapporo_snow',
      targetZone: 'road_sapporo_snow',
      from: 'sapporo',
      x: SNOW_ROAD_EXIT.x,
      z: SNOW_ROAD_EXIT.z,
      r: 4.2,
      jpLabel: '雪道',
      subLabel: '삿포로 설원 눈길 (옛 가도 방면)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('map')}</span><span class="nb-name">白樺雪道 (삿포로 설원 눈길)</span><span class="nb-title">도보 이동 · 옛 가도 방면</span>`
      )
    };
    pSnowRoad.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pSnowRoad });
      }
    });

    portals.push(pOkinawa, pShibuya, pIceDungeon, pSnowRoad);

    // 5. Physical Shop Counters (cycle 305 category rules — 0 extra 3D meshes!)
    const openSapporoShop = (shopCfg) => {
      const openNow = () => {
        // Cycle 456: enter the shop interior (owner + guests inside);
        // modal-only fallback if the game bridge is unavailable.
        if (window.KotobaGame && window.KotobaGame.enterVillageShop) {
          window.KotobaGame.enterVillageShop(shopCfg, 'sapporo');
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
        id: 'sp_miso_ramen_shop', x: RAMEN_COUNTER_POS.x, z: RAMEN_COUNTER_POS.z,
        jpLabel: '味噌ラーメン', subLabel: '유키미 미소라멘 (버터콘 미소라멘 주문)',
        badge: '🍜 유키미 미소라멘 (삿포로)', badgeSub: '음식점 · 미소라멘 버프',
        cfg: { id: 'sp_miso_ramen_shop', nameKo: '유키미 미소라멘 (삿포로)', nameJa: '雪見みそラーメン', icon: '🍜' }
      },
      {
        id: 'sp_jingisukan_shop', x: JINGISUKAN_COUNTER_POS.x, z: JINGISUKAN_COUNTER_POS.z,
        jpLabel: 'ジンギスカン', subLabel: '북성 징기스칸 (양고기 철판 정식 주문)',
        badge: '🥩 북성 징기스칸 (삿포로)', badgeSub: '음식점 · 징기스칸 버프',
        cfg: { id: 'sp_jingisukan_shop', nameKo: '북성 징기스칸 (삿포로)', nameJa: '北星ジンギスカン', icon: '🥩' }
      },
      {
        id: 'sp_snow_market_shop', x: MARKET_COUNTER_POS.x, z: MARKET_COUNTER_POS.z,
        jpLabel: '市場・道具', subLabel: '니조풍 코토바 시장 (아이템 상점)',
        badge: '🦀 니조풍 코토바 시장', badgeSub: '아이템 상점 · 구매·판매·제작',
        cfg: { id: 'sp_snow_market_shop', nameKo: '니조풍 코토바 시장 (삿포로)', nameJa: '二条風ことば市場', icon: '🦀' }
      },
      {
        id: 'sp_winter_wear_shop', x: WINTER_WEAR_COUNTER_POS.x, z: WINTER_WEAR_COUNTER_POS.z,
        jpLabel: '防寒衣裳', subLabel: '백은 방한 의상점 (옷가게)',
        badge: '🧥 백은 방한 의상점 (삿포로)', badgeSub: '옷가게 · 의상 & 코스튬',
        cfg: { id: 'sp_winter_wear_shop', nameKo: '백은 방한 의상점 (삿포로)', nameJa: '白銀防寒衣裳店', icon: '🧥' }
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
        onInteract: () => openSapporoShop(sd.cfg)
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

    // 6. 15 Sapporo NPCs (instanced pool)
    buildSapporoNpcs(group, grad);

    // 7. 15 Strolling Sapporo Pedestrians (instanced pool)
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
      pedLineCount: SAPPORO_PED_LINES.length,
      bumpLineCount: SAPPORO_BUMP_LINES.length,
      shopCount: SAPPORO_SHOPS.length,
      sculptureCount: 4,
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
    return { x: ICE_DUNGEON_ENTRANCE.x, z: ICE_DUNGEON_ENTRANCE.z };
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
      const col = done ? 0x38bdf8 : (n.grade === 'C' ? 0xf6a84c : 0x818cf8);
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
      ctx.fillStyle = '#e7f2fa';
      ctx.fillRect(0, 0, w, h);
    }

    const toMx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * w;
    const toMz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * h;

    // Shop footprints
    ctx.fillStyle = 'rgba(30, 58, 95, 0.78)';
    for (const sh of SAPPORO_SHOPS) {
      const rx = toMx(sh.x - sh.w / 2);
      const rz = toMz(sh.z - sh.d / 2);
      const rw = (sh.w / (WORLD_HALF_X * 2)) * w;
      const rd = (sh.d / (WORLD_HALF_Z * 2)) * h;
      ctx.fillRect(rx, rz, rw, rd);
    }

    // Cycle 376: Nijo shop rows + snow-crab plaza + Moiwa deck
    ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
    for (const [rx, rz] of [[49.2, 25], [49.2, 15], [49.2, 5], [49.2, -5], [49.2, -15], [49.2, -25], [33.8, 12], [33.8, 2], [33.8, -8]]) {
      ctx.fillRect(toMx(rx - 3.2), toMz(rz - 4.3), (6.4 / (WORLD_HALF_X * 2)) * w, (8.6 / (WORLD_HALF_Z * 2)) * h);
    }
    ctx.fillStyle = '#f97316';
    ctx.fillRect(toMx(47.0), toMz(32.5), (6.0 / (WORLD_HALF_X * 2)) * w, (5.0 / (WORLD_HALF_Z * 2)) * h);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(toMx(46.8), toMz(-34.2), (5.8 / (WORLD_HALF_X * 2)) * w, (5.4 / (WORLD_HALF_Z * 2)) * h);
    // Cycle 490: Tanukikoji shop rows + tanuki plaza + Nakajima hall
    ctx.fillStyle = 'rgba(219, 39, 119, 0.72)';
    for (const [rx, rz] of [[-49.2, 25], [-49.2, 15], [-49.2, 5], [-49.2, -5], [-49.2, -15], [-49.2, -25], [-33.8, 12], [-33.8, 2], [-33.8, -8]]) {
      ctx.fillRect(toMx(rx - 3.2), toMz(rz - 4.3), (6.4 / (WORLD_HALF_X * 2)) * w, (8.6 / (WORLD_HALF_Z * 2)) * h);
    }
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(toMx(-53.0), toMz(32.5), (6.0 / (WORLD_HALF_X * 2)) * w, (5.0 / (WORLD_HALF_Z * 2)) * h);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(toMx(-53.7), toMz(-34.3), (4.4 / (WORLD_HALF_X * 2)) * w, (5.6 / (WORLD_HALF_Z * 2)) * h);

    // Portals (ice dungeon cyan, snow road amber, Okinawa coral, Shibuya blue)
    for (const p of portals) {
      ctx.fillStyle = p.id === 'enter_ice_dungeon' ? '#38bdf8'
        : (p.id === 'sapporo_to_road_sapporo_snow' ? '#f6a84c'
          : (p.id === 'return_okinawa_flight' ? '#ff6b81' : '#0284c7'));
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMx(p.x), toMz(p.z), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 15 NPC dots
    for (const n of npcs) {
      ctx.fillStyle = n.done ? '#38bdf8' : (n.grade === 'C' ? '#f6a84c' : '#818cf8');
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
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#ffffff';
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

    // 1. Gently falling Sapporo snowflakes
    if (snowPoints) {
      const arr = snowPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(time * 0.85 + i) * 0.32 * dt;
        arr[i + 1] -= 1.35 * dt;
        if (arr[i + 1] < 0.3) {
          arr[i + 1] = 12.5 + Math.random() * 2.5;
          arr[i] = 13 + (Math.random() - 0.5) * 84; // cycle 376
          arr[i + 2] = -40 + Math.random() * 90;
        }
      }
      snowPoints.geometry.attributes.position.needsUpdate = true;
    }

    let nearest = null;
    let bestD = 4.6;

    // 2. Portals (airport fast-travel, Ice Cave 15F dungeon, Snow Trail road)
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

    // 2b. Physical shop counters (miso ramen / jingisukan / market / winter wear)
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

    // 3. 12 Sapporo NPCs idle animation, wave, and label projection (instanced pool)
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
      if (npcInst.beanie) npcInst.beanie.instanceMatrix.needsUpdate = true;
      if (npcInst.hachimaki) npcInst.hachimaki.instanceMatrix.needsUpdate = true;
      if (npcInst.bun) npcInst.bun.instanceMatrix.needsUpdate = true;
      if (npcInst.glasses) npcInst.glasses.instanceMatrix.needsUpdate = true;
      npcInst.ring.instanceMatrix.needsUpdate = true;
      npcInst.gem.instanceMatrix.needsUpdate = true;
    }

    // 4. Strolling Sapporo pedestrians + dedicated winter speech bubbles (instanced pool)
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
      titleKo: '삿포로 오도리 · 스스키노 지도',
      subtitleKo: '오도리 눈 축제 · TV타워 · 시계탑 · 니조 해산물 거리 · 타누키코지 상점가',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#e7f2fa',
      rects: [
        ...SAPPORO_SHOPS.map((sh) => ({
          x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(30, 58, 95, 0.78)'
        })),
        ...[25, 15, 5, -5, -15, -25].map((z) => ({ x: 49.2, z, w: 6.4, d: 8.6, color: 'rgba(220, 38, 38, 0.72)' })),
        ...[12, 2, -8].map((z) => ({ x: 33.8, z, w: 6.4, d: 8.6, color: 'rgba(220, 38, 38, 0.72)' })),
        { x: 50, z: 35, w: 6.0, d: 5.0, color: '#f97316' },
        { x: 49.7, z: -31.5, w: 5.8, d: 5.4, color: '#0284c7' },
        ...[25, 15, 5, -5, -15, -25].map((z) => ({ x: -49.2, z, w: 6.4, d: 8.6, color: 'rgba(219, 39, 119, 0.72)' })),
        ...[12, 2, -8].map((z) => ({ x: -33.8, z, w: 6.4, d: 8.6, color: 'rgba(219, 39, 119, 0.72)' })),
        { x: -50, z: 35, w: 6.0, d: 5.0, color: '#f59e0b' },
        { x: -51.5, z: -31.5, w: 4.4, d: 5.6, color: '#0ea5e9' }
      ],
      landmarks: [
        { x: TV_TOWER_POS.x, z: TV_TOWER_POS.z, label: '삿포로 TV타워', kind: 'landmark', color: '#dc2626' },
        { x: ICE_DUNGEON_ENTRANCE.x, z: ICE_DUNGEON_ENTRANCE.z, label: '빙설 지하 회랑 (던전)', kind: 'dungeon', color: '#0ea5e9' },
        { x: CLOCK_TOWER_POS.x, z: CLOCK_TOWER_POS.z, label: '삿포로 시계탑', kind: 'landmark', color: '#b91c1c' },
        { x: 0, z: 0, label: '오도리 눈 조각 광장', kind: 'landmark', color: '#2563eb' },
        { x: ODORI_ARCH_POS.x, z: ODORI_ARCH_POS.z, label: '오도리 아치 입구', kind: 'landmark', color: '#f59e0b' },
        { x: NIJO_POS.x, z: NIJO_POS.z, label: '니조 해산물 거리', kind: 'landmark', color: '#dc2626' },
        { x: SNOW_CRAB_POS.x, z: SNOW_CRAB_POS.z, label: '대게 눈조각 광장', kind: 'landmark', color: '#f97316' },
        { x: MOIWA_DECK_POS.x, z: MOIWA_DECK_POS.z, label: '모이와 전망 데크', kind: 'landmark', color: '#0284c7' },
        { x: TANUKI_POS.x, z: TANUKI_POS.z, label: '타누키코지 상점가', kind: 'landmark', color: '#ec4899' },
        { x: TANUKI_SNOW_POS.x, z: TANUKI_SNOW_POS.z, label: '타누키 눈조각 광장', kind: 'landmark', color: '#f59e0b' },
        { x: NAKAJIMA_POS.x, z: NAKAJIMA_POS.z, label: '나카지마 얼음 연못', kind: 'landmark', color: '#0ea5e9' },
        ...portals.filter((p) => p.id !== 'enter_ice_dungeon').map((p) => ({
          x: p.x, z: p.z,
          label: p.id === 'sapporo_to_road_sapporo_snow' ? '삿포로 설원길 입구'
            : p.id === 'return_okinawa_flight' ? '오키나와행 항공편'
            : p.id === 'return_shibuya_flight' ? '시부야행 항공편'
            : (p.subLabel || '포털'),
          kind: 'portal',
          color: p.id === 'sapporo_to_road_sapporo_snow' ? '#f59e0b' : '#0284c7'
        }))
      ],
      npcs: npcs.map((n) => ({
        x: n.x, z: n.z, name: n.name, role: n.role, done: !!n.done,
        color: n.done ? '#38bdf8' : (n.grade === 'C' ? '#f6a84c' : '#818cf8')
      })),
      legend: [
        { label: '빙설 던전', color: '#0ea5e9' },
        { label: '공항·길 포털', color: '#f59e0b' },
        { label: '삿포로 명소', color: '#dc2626' },
        { label: '미완료 NPC', color: '#f6a84c' },
        { label: '완료 NPC', color: '#38bdf8' }
      ]
    };
  }

  window.ShibuyaSapporo = {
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
    ICE_DUNGEON_ENTRANCE,
    ICE_DUNGEON_RETURN,
    SNOW_ROAD_EXIT,
    spawnFor,
    // Airport Flight Ticket unlock quest APIs (also stub-testable)
    FLIGHT_TICKET_LESSON,
    isSapporoUnlocked,
    getFlightQuestStatus,
    completeFlightUnlock,
    isActive: () => active,
    getStats: () => (buildStats ? { ...buildStats } : null),
    getMetadata: () => ({
      entrySpawn: { ...ENTRY_SPAWN },
      exitPortal: { ...AIRPORT_EXIT_OKINAWA },
      exitPortalShibuya: { ...AIRPORT_EXIT_SHIBUYA },
      iceDungeonEntrance: { ...ICE_DUNGEON_ENTRANCE },
      iceDungeonReturn: { ...ICE_DUNGEON_RETURN },
      snowRoadExit: { ...SNOW_ROAD_EXIT },
      bounds: { minX: PLAY_MIN_X, maxX: PLAY_MAX_X, minZ: PLAY_MIN_Z, maxZ: PLAY_MAX_Z },
      landmarks: {
        odoriArch: { ...ODORI_ARCH_POS },
        tvTower: { ...TV_TOWER_POS },
        clockTower: { ...CLOCK_TOWER_POS },
        nijo: { ...NIJO_POS },
        snowCrab: { ...SNOW_CRAB_POS },
        moiwaDeck: { ...MOIWA_DECK_POS },
        tanukikoji: { ...TANUKI_POS },
        tanukiSnow: { ...TANUKI_SNOW_POS },
        nakajimaPond: { ...NAKAJIMA_POS },
        snowSculptures: [
          { ...SNOW_SCULPTURE_CASTLE },
          { ...SNOW_SCULPTURE_SHIBA },
          { ...SNOW_SCULPTURE_OWL },
          { ...SNOW_SCULPTURE_SWAN }
        ]
      },
      shops: SAPPORO_SHOPS.map((s) => ({ id: s.id, signJa: s.signJa, signSub: s.signSub })),
      foodShopIds: ['sp_miso_ramen_shop', 'sp_jingisukan_shop'],
      itemShopIds: ['sp_snow_market_shop'],
      clothingShopIds: ['sp_winter_wear_shop'],
      dungeonImplemented: true,
      npcs: SAPPORO_NPCS.map((n) => ({
        id: n.id, grade: n.grade, name: n.name, role: n.role, titleKo: n.titleKo,
        x: n.x, z: n.z,
        type: n.type, refId: n.refId, speakerMap: n.speakerMap || null,
        customLesson: n.customLesson || null
      })),
      flightQuestLesson: FLIGHT_TICKET_LESSON,
      pedLines: SAPPORO_PED_LINES.slice(),
      bumpLines: SAPPORO_BUMP_LINES.slice()
    })
  };
})();
