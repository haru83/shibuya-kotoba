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
//   - 12 Sapporo NPCs (8 dedicated lessons: winter & weather expressions, advanced food ordering,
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

  const WORLD_HALF_X = 54;
  const WORLD_HALF_Z = 76;
  const PLAY_MIN_X = -26;
  const PLAY_MAX_X = 26;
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
    }
  };

  // 12 Sapporo NPCs: 8 Grade-C dedicated custom lessons + 4 Grade-B role-matched keigo lessons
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

  // Canvas textures (strictly <= 512px)
  function makeSignTexture(mainText, subText, bg, fg, border) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = bg || '#0c1e33';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = border || '#7cc4e8';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.strokeStyle = fg || '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 228, 100);
    ctx.fillStyle = fg || '#fde047';
    ctx.font = 'bold 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mainText, 128, 58);
    if (subText) {
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(subText, 128, 96);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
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

    // Susukino & Odori Cleared Ice-Blue Stone Boulevard (x = -6.4..6.4, z = -34..48)
    ctx.fillStyle = '#cfe4f2';
    ctx.fillRect(toPx(-6.4), toPz(-34), toPx(6.4) - toPx(-6.4), toPz(48) - toPz(-34));
    ctx.fillStyle = '#dcecf7';
    ctx.fillRect(toPx(-3.0), toPz(-34), toPx(3.0) - toPx(-3.0), toPz(46) - toPz(-34));

    // Odori Park Snow Festival Plaza (z = 22..34) & North TV Tower Plaza (z = -34..-15)
    ctx.fillStyle = '#d7ecf8';
    ctx.fillRect(toPx(-22), toPz(22), toPx(22) - toPx(-22), toPz(34) - toPz(22));
    ctx.fillRect(toPx(-22), toPz(-32), toPx(22) - toPx(-22), toPz(-15) - toPz(-32));

    // West Clock Tower Courtyard (x = -24..-13, z = -4..12)
    ctx.fillStyle = '#dbeaf5';
    ctx.fillRect(toPx(-24), toPz(-4), toPx(-13) - toPx(-24), toPz(12) - toPz(-4));

    // Subtle icy tile bands & warm lantern glow hints along Susukino
    ctx.strokeStyle = 'rgba(124, 196, 232, 0.34)';
    ctx.lineWidth = 1.4;
    for (let z = -30; z <= 46; z += 4) {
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

  // 1. New Chitose Airport Arrival Gate, Odori Snow Festival Arch & 4 Procedural Snow Sculptures
  function buildAirportAndSnowFestival(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const snowMat = new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad });
    const iceMat = new THREE.MeshToonMaterial({ color: 0x7cc4e8, gradientMap: grad });
    const deepBlueMat = new THREE.MeshToonMaterial({ color: 0x1e3a5f, gradientMap: grad });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const iceGlowMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });

    // --- New Chitose Airport Flight Gate Canopy (z = 49.0) ---
    const ap = new THREE.Group();
    ap.position.set(0, 0, 49.0);
    const apWall = new THREE.Mesh(new THREE.BoxGeometry(11.8, 4.4, 2.2), deepBlueMat);
    apWall.position.y = 2.2;
    const apIceBand = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.52, 2.35), iceMat);
    apIceBand.position.y = 4.1;
    const apWarmBand = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.24, 2.35), lanternMat);
    apWarmBand.position.y = 3.55;
    const apRoof = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.58, 3.6), snowMat);
    apRoof.position.y = 4.68;
    const apSignTex = makeSignTexture('新千歳空港ゲート', '那覇(沖縄) / 羽田(渋谷) フライト', '#0c1e33', '#fde047', '#7cc4e8');
    const apSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 1.55),
      new THREE.MeshBasicMaterial({ map: apSignTex, side: THREE.DoubleSide })
    );
    apSign.position.set(0, 2.55, -1.18);
    apSign.rotation.y = Math.PI;
    ap.add(apWall, apIceBand, apWarmBand, apRoof, apSign);
    group.add(ap);
    boxColliders.push({ minX: -6.2, maxX: 6.2, minZ: 47.6, maxZ: 50.8 });

    // --- Odori Park Snow Festival Entrance Arch (大通雪まつり アーチ, z = 25) ---
    const arch = new THREE.Group();
    arch.position.set(ODORI_ARCH_POS.x, 0, ODORI_ARCH_POS.z);
    const archPostInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.58, 6.2, 0.58), snowMat, 2);
    const archTrimInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 5.2, 0.64), new THREE.MeshBasicMaterial({ color: 0xffffff }), 2);
    [-1, 1].forEach((side, i) => {
      dummy.position.set(side * 6.0, 3.1, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      archPostInst.setMatrixAt(i, dummy.matrix);
      archTrimInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(side < 0 ? 0x7cc4e8 : 0xf6a84c);
      archTrimInst.setColorAt(i, colTmp);
      colliders.push({ x: side * 6.0, z: ODORI_ARCH_POS.z, r: 0.64 });
    });
    archPostInst.instanceMatrix.needsUpdate = true;
    archTrimInst.instanceMatrix.needsUpdate = true;
    if (archTrimInst.instanceColor) archTrimInst.instanceColor.needsUpdate = true;
    arch.add(archPostInst, archTrimInst);
    const aBeam = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.72, 0.72), iceMat);
    aBeam.position.set(0, 6.2, 0);
    const aSignTex = makeSignTexture('さっぽろ大通・雪まつり', 'ODORI SNOW FESTIVAL · なまら綺麗！', '#0c1e33', '#bae6fd', '#f6a84c');
    const aSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.5),
      new THREE.MeshBasicMaterial({ map: aSignTex, side: THREE.DoubleSide })
    );
    aSign.position.set(0, 5.25, 0.4);
    arch.add(aBeam, aSign);
    group.add(arch);

    // --- 4 Procedural Odori Snow Sculptures (instanced shared plinths + sculpted forms!) ---
    const sculptureCoords = [
      SNOW_SCULPTURE_CASTLE,
      SNOW_SCULPTURE_SHIBA,
      SNOW_SCULPTURE_OWL,
      SNOW_SCULPTURE_SWAN
    ];
    const plinthInst = new THREE.InstancedMesh(new THREE.BoxGeometry(4.6, 0.75, 4.6), iceMat, 4);
    sculptureCoords.forEach((sc, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(sc.x, 0.38, sc.z);
      dummy.updateMatrix();
      plinthInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: sc.x, z: sc.z, r: 2.8 });
    });
    plinthInst.instanceMatrix.needsUpdate = true;
    group.add(plinthInst);

    // Sculpture 1: Giant Snow Castle (雪の城 at -14.5, 28.5)
    const castle = new THREE.Group();
    castle.position.set(SNOW_SCULPTURE_CASTLE.x, 0.75, SNOW_SCULPTURE_CASTLE.z);
    const cKeep = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.0, 2.4), snowMat);
    cKeep.position.y = 1.5;
    const cRoof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.8, 4), iceGlowMat);
    cRoof.rotation.y = Math.PI / 4;
    cRoof.position.y = 3.9;
    const cTowerInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.52, 3.4, 8), snowMat, 2);
    [-1.45, 1.45].forEach((tx, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(tx, 1.7, 0.8);
      dummy.updateMatrix();
      cTowerInst.setMatrixAt(i, dummy.matrix);
    });
    cTowerInst.instanceMatrix.needsUpdate = true;
    castle.add(cKeep, cRoof, cTowerInst);
    group.add(castle);

    // Sculpture 2: Giant Shiba Snow Sculpture (柴犬雪像 at +14.5, 28.5)
    const shiba = new THREE.Group();
    shiba.position.set(SNOW_SCULPTURE_SHIBA.x, 0.75, SNOW_SCULPTURE_SHIBA.z);
    const sBody = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.7, 2.6), snowMat);
    sBody.position.y = 0.9;
    const sHead = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), snowMat);
    sHead.position.set(0, 2.35, 0.65);
    const sEarInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.32, 0.75, 5), iceMat, 2);
    [-0.58, 0.58].forEach((ex, i) => {
      dummy.rotation.set(0, 0, ex < 0 ? 0.2 : -0.2);
      dummy.scale.setScalar(1);
      dummy.position.set(ex, 3.3, 0.6);
      dummy.updateMatrix();
      sEarInst.setMatrixAt(i, dummy.matrix);
    });
    sEarInst.instanceMatrix.needsUpdate = true;
    const sScarf = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.22, 6, 14), lanternMat);
    sScarf.rotation.x = Math.PI / 2;
    sScarf.position.set(0, 1.65, 0.5);
    shiba.add(sBody, sHead, sEarInst, sScarf);
    group.add(shiba);

    // Sculpture 3: Hokkaido Fish Owl (シマフクロウ雪像 at -15.5, -16.5)
    const owl = new THREE.Group();
    owl.position.set(SNOW_SCULPTURE_OWL.x, 0.75, SNOW_SCULPTURE_OWL.z);
    const oBody = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 2.6, 10), snowMat);
    oBody.position.y = 1.3;
    const oHead = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), snowMat);
    oHead.position.y = 2.85;
    const oBeak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 5), lanternMat);
    oBeak.rotation.x = Math.PI / 2;
    oBeak.position.set(0, 2.75, 0.95);
    owl.add(oBody, oHead, oBeak);
    group.add(owl);

    // Sculpture 4: Ice Swan (氷の白鳥像 at +15.5, -16.5)
    const swan = new THREE.Group();
    swan.position.set(SNOW_SCULPTURE_SWAN.x, 0.75, SNOW_SCULPTURE_SWAN.z);
    const wBody = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), iceGlowMat);
    wBody.scale.set(1.0, 0.75, 1.45);
    wBody.position.y = 0.95;
    const wNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.9, 8), snowMat);
    wNeck.position.set(0, 2.1, 0.85);
    wNeck.rotation.x = -0.22;
    const wHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 7), snowMat);
    wHead.position.set(0, 3.05, 1.08);
    swan.add(wBody, wNeck, wHead);
    group.add(swan);
  }

  // 2. Susukino Neon Street (6 Virtual Shops), Clock Tower Motif, Snow Pines & Snow Lanterns
  function buildShopsClockAndFlora(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const n = SAPPORO_SHOPS.length;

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
    const neonTrimInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.2, 0.28, 8.4),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      n
    );

    SAPPORO_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);

      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(sh.x, 2.9, sh.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sh.x, 6.05, sh.z);
      dummy.updateMatrix();
      snowRoofInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, faceDir * -0.22);
      dummy.position.set(frontX + faceDir * 0.65, 3.1, sh.z);
      dummy.updateMatrix();
      awningInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.awningColor);
      awningInst.setColorAt(i, colTmp);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(frontX + faceDir * 0.16, 5.45, sh.z);
      dummy.updateMatrix();
      neonTrimInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.awningColor);
      neonTrimInst.setColorAt(i, colTmp);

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
    snowRoofInst.instanceMatrix.needsUpdate = true;
    awningInst.instanceMatrix.needsUpdate = true;
    neonTrimInst.instanceMatrix.needsUpdate = true;
    if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;
    if (neonTrimInst.instanceColor) neonTrimInst.instanceColor.needsUpdate = true;
    group.add(wallInst, snowRoofInst, awningInst, neonTrimInst);

    // --- Sapporo Clock Tower Motif (時計台モチーフ at x = -19.5, z = 4) ---
    const ct = new THREE.Group();
    ct.position.set(CLOCK_TOWER_POS.x, 0, CLOCK_TOWER_POS.z);
    const whiteWoodMat = new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad });
    const redRoofMat = new THREE.MeshToonMaterial({ color: 0xb91c1c, gradientMap: grad });
    const ctBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.0, 9.2), whiteWoodMat);
    ctBody.position.y = 2.5;
    const ctRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), redRoofMat);
    ctRoof.rotation.y = Math.PI / 4;
    ctRoof.position.y = 6.35;
    const ctTurret = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 2.6), whiteWoodMat);
    ctTurret.position.set(0, 8.0, 0);
    const ctSpire = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.4, 4), redRoofMat);
    ctSpire.rotation.y = Math.PI / 4;
    ctSpire.position.set(0, 11.0, 0);
    const clockFaceTex = makeSignTexture('時計台 12:00', 'SAPPORO CLOCK TOWER', '#fefce8', '#991b1b', '#b91c1c');
    const ctFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 1.5),
      new THREE.MeshBasicMaterial({ map: clockFaceTex, side: THREE.DoubleSide })
    );
    ctFace.position.set(1.36, 8.2, 0);
    ctFace.rotation.y = Math.PI / 2;
    ct.add(ctBody, ctRoof, ctTurret, ctSpire, ctFace);
    group.add(ct);
    boxColliders.push({ minX: -23.4, maxX: -15.6, minZ: -1.0, maxZ: 9.0 });

    // --- Instanced Snow-Laden Hokkaido Pines (18 pines = 3 draw calls!) ---
    const pineSpots = [
      [-13.5, 38], [13.5, 38], [-21.5, 34], [21.5, 34],
      [-5.9, 11], [5.9, 11], [-5.9, -1], [5.9, -1],
      [-21.5, -10], [21.5, -10], [-21.5, -24], [21.5, -24],
      [-18.5, -33], [18.5, -33], [-9.5, -36], [9.5, -36],
      [-21.5, 18], [20.5, 16]
    ];
    const pTrunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.34, 3.0, 7),
      new THREE.MeshToonMaterial({ color: 0x5c3d28, gradientMap: grad }),
      pineSpots.length
    );
    const pFoliageInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.1, 4.8, 7),
      new THREE.MeshToonMaterial({ color: 0x1e5631, gradientMap: grad }),
      pineSpots.length
    );
    const pSnowCapInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.55, 2.0, 7),
      new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad }),
      pineSpots.length
    );
    pineSpots.forEach(([px, pz], i) => {
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(px, 1.5, pz);
      dummy.updateMatrix();
      pTrunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 4.4, pz);
      dummy.updateMatrix();
      pFoliageInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 6.0, pz);
      dummy.updateMatrix();
      pSnowCapInst.setMatrixAt(i, dummy.matrix);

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
      [-6.8, -21], [6.8, -21], [-6.8, -29], [6.8, -29]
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

  // 3. Sapporo TV Tower Silhouette (さっぽろテレビ塔, north focal point at z = -34)
  function buildTvTower(group, grad) {
    const dummy = new THREE.Object3D();
    const tower = new THREE.Group();
    tower.position.set(TV_TOWER_POS.x, 0, TV_TOWER_POS.z);

    const redSteelMat = new THREE.MeshToonMaterial({ color: 0xdc2626, gradientMap: grad });
    const greenBaseMat = new THREE.MeshToonMaterial({ color: 0x0f766e, gradientMap: grad });
    const deckMat = new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    // 4 slanted steel legs (1 instanced draw call; wide enough to walk beneath!)
    const legInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.44, 12.5, 6), redSteelMat, 4);
    [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]].forEach(([lx, lz], i) => {
      dummy.position.set(lx, 5.8, lz);
      dummy.rotation.set(lz > 0 ? -0.18 : 0.18, 0, lx > 0 ? 0.18 : -0.18);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      legInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: TV_TOWER_POS.x + lx, z: TV_TOWER_POS.z + lz, r: 0.72 });
    });
    legInst.instanceMatrix.needsUpdate = true;

    const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.4, 6.8), greenBaseMat);
    lowerDeck.position.y = 7.4;
    const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 12.0, 6), redSteelMat);
    upperShaft.position.y = 16.5;
    const obsDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 5.6), deckMat);
    obsDeck.position.y = 22.8;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.9, 9.5, 6), redSteelMat);
    spire.position.y = 28.6;
    const tipBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), beaconMat);
    tipBeacon.position.y = 33.5;

    const clockTex = makeSignTexture('19:30', 'SAPPORO TV TOWER', '#0f172a', '#ef4444', '#f6a84c');
    const clockFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.65),
      new THREE.MeshBasicMaterial({ map: clockTex, side: THREE.DoubleSide })
    );
    clockFace.position.set(0, 12.2, 2.4);

    tower.add(legInst, lowerDeck, upperShaft, obsDeck, spire, tipBeacon, clockFace);
    group.add(tower);
  }

  // Shared NPC & pedestrian geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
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

  function buildSapporoNpcMesh(def, done) {
    const G = getCharGeo();
    const root = new THREE.Group();
    root.position.set(def.x, 0, def.z);
    root.rotation.y = def.yaw || 0;
    root.add(Toon.makeContactShadow(0.65, 0.65));

    const outfitMat = Toon.toonMat(def.outfit || 0x7cc4e8);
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
      const apron = new THREE.Mesh(G.apron, Toon.toonMat(def.apronColor || 0xf4f9fd));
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
    } else if (def.hat === 'beanie') {
      const beanie = new THREE.Mesh(G.beanie, Toon.toonMat(0xe11d48));
      beanie.position.y = 0.14;
      headGroup.add(beanie);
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

    const ringColor = done ? 0x38bdf8 : (def.grade === 'C' ? 0xf6a84c : 0x818cf8);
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
      { ax: -2.0, az: 22, bx: -2.0, bz: -18, outfit: 0x0284c7, hair: 0x1c1917, speed: 1.22 },
      { ax: 2.0, az: -18, bx: 2.0, bz: 22, outfit: 0xe11d48, hair: 0x292524, speed: 1.2 },
      { ax: -1.6, az: -16, bx: -1.6, bz: -28, outfit: 0xf59e0b, hair: 0x1f1924, speed: 1.18 },
      { ax: 1.6, az: -28, bx: 1.6, bz: -16, outfit: 0x6366f1, hair: 0x3b271c, speed: 1.2 },
      { ax: -3.6, az: 33, bx: 3.6, bz: 33, outfit: 0x38bdf8, hair: 0x78350f, speed: 1.16 },
      { ax: -10.5, az: 24, bx: 10.5, bz: 24, outfit: 0xf43f5e, hair: 0x292524, speed: 1.18 },
      { ax: -10.5, az: -22, bx: 10.5, bz: -22, outfit: 0x14b8a6, hair: 0x1e293b, speed: 1.2 },
      { ax: -14.8, az: 12, bx: -14.8, bz: -4, outfit: 0xf97316, hair: 0x1c1917, speed: 1.16 }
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

  // Cycle 317 unified pedestrian speech bubble (recorded audio with TTS fallback)
  function spawnPedBubble(ped, isBump) {
    if (!bubbleLayer || labelsHidden || activeBubbles.length >= 2) return;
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
    snowPoints = null;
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

    // 2. Airport Plaza, Odori Snow Festival + 4 Snow Sculptures, Susukino Shops, Clock Tower & TV Tower
    buildAirportAndSnowFestival(group, grad);
    buildShopsClockAndFlora(group, grad);
    buildTvTower(group, grad);

    // 3. Gently Falling Snowflakes (96 particles <= 110 budget)
    const pCount = 96;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 56;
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

    // 6. 12 Sapporo NPCs
    npcs = SAPPORO_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const model = buildSapporoNpcMesh(def, done);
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

    // 7. 8 Strolling Sapporo Pedestrians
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

  function refreshCompletionStates(study) {
    for (const n of npcs) {
      const done = isNpcDone(n, study);
      n.done = done;
      const col = done ? 0x38bdf8 : (n.grade === 'C' ? 0xf6a84c : 0x818cf8);
      if (n.model && n.model.ringMat) n.model.ringMat.color.setHex(col);
      if (n.model && n.model.gemMat) n.model.gemMat.color.setHex(col);
      if (n.labelEl) {
        n.labelEl.classList.toggle('done', done);
        n.labelEl.innerHTML = `<span class="nb-name">${n.name} (${n.role})${done ? ' ✓' : ''}</span><span class="nb-title">${n.titleKo}</span>`;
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

    // 12 NPC dots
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
          arr[i] = (Math.random() - 0.5) * 56;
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

    // 3. 12 Sapporo NPCs idle animation, wave, and label projection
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

    // 4. Strolling Sapporo pedestrians + dedicated winter speech bubbles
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
      titleKo: '삿포로 오도리 · 스스키노 지도',
      subtitleKo: '오도리 눈 축제 · TV타워 · 시계탑 · 빙설 지하 회랑',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#e7f2fa',
      rects: SAPPORO_SHOPS.map((sh) => ({
        x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(30, 58, 95, 0.78)'
      })),
      landmarks: [
        { x: TV_TOWER_POS.x, z: TV_TOWER_POS.z, label: '삿포로 TV타워', kind: 'landmark', color: '#dc2626' },
        { x: ICE_DUNGEON_ENTRANCE.x, z: ICE_DUNGEON_ENTRANCE.z, label: '빙설 지하 회랑 (던전)', kind: 'dungeon', color: '#0ea5e9' },
        { x: CLOCK_TOWER_POS.x, z: CLOCK_TOWER_POS.z, label: '삿포로 시계탑', kind: 'landmark', color: '#b91c1c' },
        { x: 0, z: 0, label: '오도리 눈 조각 광장', kind: 'landmark', color: '#2563eb' },
        { x: ODORI_ARCH_POS.x, z: ODORI_ARCH_POS.z, label: '오도리 아치 입구', kind: 'landmark', color: '#f59e0b' },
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
