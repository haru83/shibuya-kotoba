// Phase 2: Asakusa / Skytree Adjacent District (아사쿠사 · 스카이트리 인접 구역)
// Lazy-loaded via KotobaZones + KotobaLazy when unlocking/entering zone 'asakusa'.
// Features:
//   - Landmarks: Kaminarimon gate & giant red lantern (雷門), Nakamise shopping street
//     (8 virtual stalls, zero real brand/shop copies), Senso-ji main hall silhouette,
//     Five-Story Pagoda (五重塔), Sumida riverbank & vermilion bridge, distant Tokyo Skytree
//   - Vermilion / gold lantern palette, distinct from Shibuya neon and Harajuku pastel
//   - 11 Asakusa NPCs (9 dedicated lessons + 2 role-matched existing keigo lessons)
//   - Cycle 371: west Denpoin-dori / Rokku amusement district (rakugo theatre,
//     mini ferris wheel, carousel, food stalls) — playable x -56..26
//   - 18 Asakusa-only pedestrian lines + 4 bump lines (zero overlap with Shibuya/Harajuku)
//   - Ginza Line Train Ticket unlock quest lesson & pure unlock-state helpers
//   - 0 new GLB files, canvas textures <= 512px, instanced repeating props
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const WORLD_HALF_X = 64; // cycle 371: Denpoin/Rokku west expansion
  const WORLD_HALF_Z = 72;
  const PLAY_MIN_X = -56; // cycle 371
  const PLAY_MAX_X = 26;
  const PLAY_MIN_Z = -58;
  const PLAY_MAX_Z = 50;

  const STATION_EXIT = { x: 0, z: 46 };
  const ENTRY_SPAWN = { x: 0, z: 40, yaw: Math.PI };
  const RIVER_ROAD_EXIT = { x: 14.5, z: 43.0 };
  const RIVER_ROAD_SPAWN = { x: 11.5, z: 40.5, yaw: -Math.PI * 0.75 };
  // Cycle 347: Sumida Underground Channel 10F dungeon entrance on the
  // riverbank parapet by the vermilion bridge (east edge, z=6).
  const SUMIDA_DUNGEON_ENTRANCE = { x: 24.5, z: 6.0 };
  const SUMIDA_DUNGEON_RETURN = { x: 21.5, z: 6.0, yaw: -Math.PI / 2 };

  function spawnFor(from) {
    if (from === 'dungeon' || from === 'sumida') {
      return { x: SUMIDA_DUNGEON_RETURN.x, z: SUMIDA_DUNGEON_RETURN.z, yaw: SUMIDA_DUNGEON_RETURN.yaw };
    }
    if (from === 'road_asakusa') {
      return { x: RIVER_ROAD_SPAWN.x, z: RIVER_ROAD_SPAWN.z, yaw: RIVER_ROAD_SPAWN.yaw };
    }
    return { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: ENTRY_SPAWN.yaw };
  }

  // Landmark reference coordinates
  const KAMINARIMON_POS = { x: 0, z: 30 };
  const HOZOMON_POS = { x: 0, z: -27.0 };
  const JOKORO_POS = { x: 0, z: -34 };
  const SENSOJI_POS = { x: 0, z: -52 };
  const PAGODA_POS = { x: -17.5, z: -42 };
  const RICKSHAW_POS = { x: 7.0, z: 35.0 };
  const BRIDGE_POS = { x: 38.0, z: 6.0 };
  const SKYTREE_POS = { x: 66.0, z: -18.0 };

  // 18 Dedicated Asakusa-only pedestrian chat lines (zero overlap
  // with Shibuya PED_CHAT_LINES/PED_BUMP_LINES or Harajuku pools).
  const ASAKUSA_PED_LINES = [
    {
      id: 'as_ped_01',
      jp: '雷門の大提灯、近くで見るとすごい迫力だね！',
      pronunciation: 'かみなりもんのおおぢょうちん、ちかくでみるとすごいはくりょくだね！',
      ko: '가미나리몬 대형 제등, 가까이서 보니 엄청난 박력이네!',
      audio: 'assets/audio/asakusa/as_ped_01.mp3'
    },
    {
      id: 'as_ped_02',
      jp: '仲見世通りから焼きたての人形焼きのいい匂いがするよ。',
      pronunciation: 'なかみせどおりからやきたてのにんぎょうやきのいいにおいがするよ。',
      ko: '나카미세 거리에서 갓 구운 닌교야키 좋은 냄새가 나네.',
      audio: 'assets/audio/asakusa/as_ped_02.mp3'
    },
    {
      id: 'as_ped_03',
      jp: '人力車に乗って下町を回ってみたいなあ。',
      pronunciation: 'じんりきしゃにのってしたまちをまわってみたいなあ。',
      ko: '인력거를 타고 시타마치를 둘러보고 싶다.',
      audio: 'assets/audio/asakusa/as_ped_03.mp3'
    },
    {
      id: 'as_ped_04',
      jp: '五重塔と赤い提灯の組み合わせが浅草らしいね。',
      pronunciation: 'ごじゅうのとうとあかいちょうちんのくみあわせがあさくさらしいね。',
      ko: '오층탑과 붉은 제등의 조화가 정말 아사쿠사답네.',
      audio: 'assets/audio/asakusa/as_ped_04.mp3'
    },
    {
      id: 'as_ped_05',
      jp: '隅田川の川沿いは風が涼しくて歩きやすいよ！',
      pronunciation: 'すみだがわのかわぞいはかぜがすずしくてあるきやすいよ！',
      ko: '스미다강 강변은 바람이 시원해서 걷기 좋네!',
      audio: 'assets/audio/asakusa/as_ped_05.mp3'
    },
    {
      id: 'as_ped_06',
      jp: '川の向こうに東京スカイツリーがくっきり見えるね！',
      pronunciation: 'かわのむこうにとうきょうスカイツリーがくっきりみえるね！',
      ko: '강 너머로 도쿄 스카이트리가 또렷하게 보이네!',
      audio: 'assets/audio/asakusa/as_ped_06.mp3'
    },
    {
      id: 'as_ped_07',
      jp: '着物姿で仲見世を歩くと、江戸時代にタイムスリップした気分！',
      pronunciation: 'きものすがたでなかみせをあるくと、えどじだいにタイムスリップしたきぶん！',
      ko: '기모노 차림으로 나카미세를 걸으니 에도 시대로 시간 여행 온 기분이야!',
      audio: 'assets/audio/asakusa/as_ped_07.mp3'
    },
    {
      id: 'as_ped_08',
      jp: '常香炉の煙を頭に浴びると賢くなるんだって。',
      pronunciation: 'じょうこうろのけむりをあたまにあびるとかしこくなるんだって。',
      ko: '향로 연기를 머리에 쐬면 똑똑해진대.',
      audio: 'assets/audio/asakusa/as_ped_08.mp3'
    },
    {
      id: 'as_ped_09',
      jp: '展望台から東京の街を一望したら気持ちよさそうだね。',
      pronunciation: 'てんぼうだいからとうきょうのまちをいちぼうしたらきもちよさそうだね。',
      ko: '전망대에서 도쿄 시내를 한눈에 내려다보면 상쾌할 것 같아.',
      audio: 'assets/audio/asakusa/as_ped_09.mp3'
    },
    {
      id: 'as_ped_10',
      jp: 'お土産に雷おこしと扇子を買っていこうかな。',
      pronunciation: 'おみやげにかみなりおこしとせんすをかっていこうかな。',
      ko: '기념품으로 가미나리 오코시랑 부채를 사 갈까.',
      audio: 'assets/audio/asakusa/as_ped_10.mp3'
    },
    {
      id: 'as_ped_11',
      jp: '銀座線で渋谷から浅草まで乗り換えなしで行けるの便利だね！',
      pronunciation: 'ぎんざせんでしぶやからあさくさまでのりかえなしでいけるのべんりだね！',
      ko: '긴자선으로 시부야에서 아사쿠사까지 환승 없이 올 수 있어서 편하네!',
      audio: 'assets/audio/asakusa/as_ped_11.mp3'
    },
    {
      id: 'as_ped_12',
      jp: '浅草寺の本堂、屋根のカーブがとても立派だね。',
      pronunciation: 'せんそうじのほんどう、やねのカーブがとてもりっぱだね。',
      ko: '센소지 본당, 지붕 곡선이 정말 웅장하네.',
      audio: 'assets/audio/asakusa/as_ped_12.mp3'
    },
    {
      id: 'as_ped_13',
      jp: '食べ歩きはマナーを守って、お店の横でいただこうね。',
      pronunciation: 'たべあるきはマナーをまもって、おみせのよこでいただこうね。',
      ko: '길거리 음식은 예절을 지켜서 가게 옆에서 먹자.',
      audio: 'assets/audio/asakusa/as_ped_13.mp3'
    },
    {
      id: 'as_ped_14',
      jp: '夕暮れの赤い橋と隅田川、絵葉書みたいにきれいだよ。',
      pronunciation: 'ゆうぐれのあかいはしとすみだがわ、えはがきみたいにきれいだよ。',
      ko: '해 질 녘 붉은 다리와 스미다강, 그림엽서처럼 예쁘다.',
      audio: 'assets/audio/asakusa/as_ped_14.mp3'
    },
    {
      id: 'as_ped_15',
      jp: '下町の人って気さくで道を聞いても親切だね。',
      pronunciation: 'したまちのひとってきさくでみちをきいてもしんせつだね。',
      ko: '시타마치 사람들은 소탈해서 길을 물어봐도 친절하네.',
      audio: 'assets/audio/asakusa/as_ped_15.mp3'
    },
    {
      id: 'as_ped_16',
      jp: '参拝のあとに抹茶だんごでひと休みしようよ！',
      pronunciation: 'さんぱいのあとにまっちゃだんごでひとやすみしようよ！',
      ko: '참배한 뒤에 말차 당고 먹으면서 잠깐 쉬자!',
      audio: 'assets/audio/asakusa/as_ped_16.mp3'
    },
    {
      id: 'as_ped_17',
      jp: '橋を渡ってそのままスカイツリーまで散歩できそうだよ。',
      pronunciation: 'はしをわたってそのままスカイツリーまでさんぽできそうだよ。',
      ko: '다리를 건너서 그대로 스카이트리까지 산책할 수 있을 것 같아.',
      audio: 'assets/audio/asakusa/as_ped_17.mp3'
    },
    {
      id: 'as_ped_18',
      jp: '浅草の提灯に灯りがともると、ぐっと風情が増すね。',
      pronunciation: 'あさくさのちょうちんにあかりがともると、ぐっとふぜいがますね。',
      ko: '아사쿠사 제등에 불이 켜지면 운치가 훨씬 깊어지네.',
      audio: 'assets/audio/asakusa/as_ped_18.mp3'
    }
  ];

  // 4 Asakusa-only pedestrian bump lines (zero overlap with Shibuya/Harajuku).
  const ASAKUSA_BUMP_LINES = [
    {
      id: 'as_bump_01',
      jp: 'おっと失礼！人形焼きの袋、大丈夫だった？',
      pronunciation: 'おっとしつれい！にんぎょうやきのふくろ、だいじょうぶだった？',
      ko: '어이쿠 실례! 닌교야키 봉지 괜찮았어?',
      audio: 'assets/audio/asakusa/as_bump_01.mp3'
    },
    {
      id: 'as_bump_02',
      jp: 'あ、ごめんなさい！雷門の写真を撮るのに夢中で。',
      pronunciation: 'あ、ごめんなさい！かみなりもんのしゃしんをとるのにむちゅうで。',
      ko: '앗, 죄송해요! 가미나리몬 사진 찍는 데 정신이 팔려서요.',
      audio: 'assets/audio/asakusa/as_bump_02.mp3'
    },
    {
      id: 'as_bump_03',
      jp: 'すみません、仲見世はにぎやかですね！お気をつけて。',
      pronunciation: 'すみません、なかみせはにぎやかですね！おきをつけて。',
      ko: '죄송해요, 나카미세가 참 북적이네요! 조심하세요.',
      audio: 'assets/audio/asakusa/as_bump_03.mp3'
    },
    {
      id: 'as_bump_04',
      jp: 'わっ、すみません！人力車が通りますよ。',
      pronunciation: 'わっ、すみません！じんりきしゃがとおりますよ。',
      ko: '앗, 죄송해요! 인력거가 지나갑니다.',
      audio: 'assets/audio/asakusa/as_bump_04.mp3'
    }
  ];

  // Train Unlock Quest Lesson (Shibuya Station -> Asakusa Ginza Line)
  // Covers: 切符, 乗り換え, 何番線, 片道/往復, ICカード.
  const TRAIN_TICKET_LESSON = {
    id: 'as_quest_train_ticket',
    completionKind: 'zoneLessons',
    title: '시부야역 개찰구: 아사쿠사행 전철표 사기',
    category: 'hospitality',
    level: 1,
    audioFiles: [
      'assets/audio/asakusa/as_quest_train_ticket_t1.mp3',
      'assets/audio/asakusa/as_quest_train_ticket_t2.mp3',
      'assets/audio/asakusa/as_quest_train_ticket_t3.mp3',
      'assets/audio/asakusa/as_quest_train_ticket_t4.mp3'
    ],
    dialogue: [
      {
        speaker: '승객',
        text: 'すみません、浅草駅までの切符を買いたいのですが、乗り換えは必要ですか？',
        pronunciation: 'すみません、あさくさえきまでのきっぷをかいたいのですが、のりかえはひつようですか？',
        translation: '실례합니다, 아사쿠사역까지 표를 사고 싶은데 환승이 필요한가요?'
      },
      {
        speaker: '역무원',
        text: '銀座線なら乗り換えなしで浅草まで行けますよ。片道ですか、往復ですか？',
        pronunciation: 'ぎんざせんならのりかえなしであさくさまでいけますよ。かたみちですか、おうふくですか？',
        translation: '긴자선을 타시면 환승 없이 아사쿠사까지 가실 수 있어요. 편도인가요, 왕복인가요?'
      },
      {
        speaker: '승객',
        text: '往復でお願いします。あ、ICカードでも乗れますか？何番線から出ますか？',
        pronunciation: 'おうふくでおねがいします。あ、ICカードでものれますか？なんばんせんからでますか？',
        translation: '왕복으로 부탁드려요. 아, IC카드로도 탈 수 있나요? 몇 번 승강장에서 출발하나요?'
      },
      {
        speaker: '역무원',
        text: 'はい、ICカードを改札にタッチして、一番線へお進みくださいませ！',
        pronunciation: 'はい、ICカードをかいさつにタッチして、いちばんせんへおすすみくださいませ！',
        translation: '네, IC카드를 개찰구에 대시고 1번 승강장으로 들어가시면 됩니다!'
      }
    ],
    grammarPoints: [
      {
        rule: '片道 (かたみち) vs 往復 (おうふく)',
        explanation: '「片道」는 가는 표 한 장(편도), 「往復」은 갈 때와 돌아올 때 표(왕복)를 뜻합니다. 매표기나 역무원에게 자주 쓰는 필수 표현입니다.'
      },
      {
        rule: '何番線 (なんばんせん) · 乗り換え (のりかえ)',
        explanation: '전철을 탈 승강장 번호를 물을 때는 「何番線から出ますか(몇 번 홈에서 출발하나요?)」, 갈아타기가 필요한지는 「乗り換えは必要ですか」로 묻습니다.'
      }
    ],
    vocab: [
      { word: '切符', reading: 'きっぷ', meaning: '표, 승차권' },
      { word: '乗り換え', reading: 'のりかえ', meaning: '환승, 갈아타기' },
      { word: '何番線', reading: 'なんばんせん', meaning: '몇 번 승강장(홈)' },
      { word: '片道', reading: 'かたみち', meaning: '편도' },
      { word: '往復', reading: 'おうふく', meaning: '왕복' },
      { word: 'ICカード', reading: 'アイシーカード', meaning: '교통 IC카드' }
    ],
    quiz: [
      {
        question: '역무원에게 "아사쿠사행 전철이 몇 번 승강장에서 출발하나요?"라고 물어볼 때 알맞은 표현은?',
        options: [
          '何番線から出ますか？',
          '片道でお願いします。',
          'お土産はどこですか？',
          'お会計をお願いします。'
        ],
        answer: '何番線から出ますか？',
        explanation: '승강장 번호를 물을 때는 「何番線(なんばんせん)から出ますか」라고 묻습니다.\n주요 단어\n・何番線(なんばんせん): 몇 번 승강장\n・切符(きっぷ): 승차권\n・乗り換え(のりかえ): 환승'
      },
      {
        question: '갈 때와 돌아올 때 표를 함께 사는 "왕복"을 일본어로 바르게 고르면?',
        options: ['往復', '片道', '乗り換え', '改札'],
        answer: '往復',
        explanation: '「往復(おうふく)」은 왕복, 「片道(かたみち)」는 편도를 뜻합니다.\n주요 단어\n・往復(おうふく): 왕복\n・片道(かたみち): 편도\n・ICカード: 교통 IC카드'
      }
    ]
  };

  // 6 Dedicated Asakusa lessons (tourism, directions, traditional snacks,
  // temple worship etiquette, kimono rental, Sumida riverbank & Skytree).
  const CUSTOM_LESSONS = {
    as_lesson_info_guide: {
      id: 'as_lesson_info_guide',
      completionKind: 'zoneLessons',
      title: '아사쿠사 관광 안내: 가미나리몬과 나카미세 길 찾기',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_info_guide_t1.mp3',
        'assets/audio/asakusa/as_lesson_info_guide_t2.mp3',
        'assets/audio/asakusa/as_lesson_info_guide_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '여행객',
          text: 'すみません、浅草寺の本堂へはどう行けばいいですか？',
          pronunciation: 'すみません、せんそうじのほんどうへはどういけばいいですか？',
          translation: '실례합니다, 센소지 본당으로는 어떻게 가면 되나요?'
        },
        {
          speaker: '관광 안내원',
          text: '雷門をくぐって、仲見世通りをまっすぐお進みくださいませ。',
          pronunciation: 'かみなりもんをくぐって、なかみせどおりをまっすぐおすすみくださいませ。',
          translation: '가미나리몬을 지나서 나카미세 거리를 쭉 직진하시면 됩니다.'
        },
        {
          speaker: '관광 안내원',
          text: '突き当たりに大きな本堂があり、左手に五重塔が見えてまいります。',
          pronunciation: 'つきあたりにおおきなほんどうがあり、ひだりてにごじゅうのとうがみえてまいります。',
          translation: '길 끝에 커다란 본당이 있고, 왼편에 오층탑이 보일 것입니다.'
        }
      ],
      grammarPoints: [
        {
          rule: '〜をくぐる / まっすぐ進む',
          explanation: '「門をくぐる」는 문 아래를 지나간다는 뜻이며, 길 안내에서는 「まっすぐお進みください(곧장 가세요)」를 자주 씁니다.'
        },
        {
          rule: '突き当たり (つきあたり)',
          explanation: '길의 막다른 끝을 「突き当たり」라고 합니다. 관광지 길 안내에서 매우 자주 들을 수 있는 핵심 어휘입니다.'
        }
      ],
      vocab: [
        { word: '雷門', reading: 'かみなりもん', meaning: '가미나리몬 (아사쿠사 상징 대문)' },
        { word: '仲見世', reading: 'なかみせ', meaning: '나카미세 (센소지 참배 상점가)' },
        { word: '突き当たり', reading: 'つきあたり', meaning: '길의 끝, 막다른 곳' }
      ],
      quiz: [
        {
          question: '관광 안내원이 "나카미세 거리의 막다른 끝에 본당이 있다"고 안내할 때 쓰는 단어는?',
          options: ['突き当たり', '乗り換え', '食べ歩き', '片道'],
          answer: '突き当たり',
          explanation: '「突き当たり(つきあたり)」는 길의 끝을 뜻합니다.\n주요 단어\n・突き当たり(つきあたり): 길의 끝\n・仲見世(なかみせ): 나카미세 상점가'
        }
      ]
    },
    as_lesson_rickshaw: {
      id: 'as_lesson_rickshaw',
      completionKind: 'zoneLessons',
      title: '인력거 투어: 시타마치 명소 안내와 탑승 문의',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_rickshaw_t1.mp3',
        'assets/audio/asakusa/as_lesson_rickshaw_t2.mp3',
        'assets/audio/asakusa/as_lesson_rickshaw_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '인력거꾼',
          text: 'いらっしゃいませ！人力車で浅草の下町をご案内いたしましょうか？',
          pronunciation: 'いらっしゃいませ！じんりきしゃであさくさのしたまちをごあんないいたしましょうか？',
          translation: '어서 오세요! 인력거로 아사쿠사 시타마치를 안내해 드릴까요?'
        },
        {
          speaker: '여행객',
          text: 'わあ、楽しそう！おすすめのコースはどのくらい時間がかかりますか？',
          pronunciation: 'わあ、たのしそう！おすすめのコースはどのくらいじかんがかかりますか？',
          translation: '우와, 재밌겠어요! 추천 코스는 시간이 얼마나 걸리나요?'
        },
        {
          speaker: '인력거꾼',
          text: '三十分コースで雷門と隅田川の橋を回ります。お写真もお撮りしますよ！',
          pronunciation: 'さんじゅっぷんコースでかみなりもんとすみだがわのはしをまわります。おしゃしんもおとりしますよ！',
          translation: '30분 코스로 가미나리몬과 스미다강 다리를 돕니다. 사진도 찍어 드려요!'
        }
      ],
      grammarPoints: [
        {
          rule: 'どのくらい時間がかかりますか',
          explanation: '투어나 이동에 걸리는 소요 시간을 물을 때 쓰는 실용 표현입니다.'
        },
        {
          rule: 'ご案内いたしましょうか',
          explanation: '「ご案内する」에 겸양 보조동사 「いたす」를 붙여 손님에게 정중하게 안내를 제안합니다.'
        }
      ],
      vocab: [
        { word: '人力車', reading: 'じんりきしゃ', meaning: '인력거' },
        { word: '下町', reading: 'したまち', meaning: '시타마치 (전통 서민 거리)' },
        { word: 'ご案内', reading: 'ごあんない', meaning: '안내 (정중 표현)' }
      ],
      quiz: [
        {
          question: '인력거꾼에게 "추천 코스는 얼마나 걸리나요?"라고 소요 시간을 물을 때 알맞은 말은?',
          options: [
            'どのくらい時間がかかりますか？',
            '何番線から出ますか？',
            'お持ち帰りでお願いします。',
            '煙を浴びてもいいですか？'
          ],
          answer: 'どのくらい時間がかかりますか？',
          explanation: '소요 시간을 물을 때는 「どのくらい時間がかかりますか」를 사용합니다.\n주요 단어\n・人力車(じんりきしゃ): 인력거\n・下町(したまち): 전통 서민 거리'
        }
      ]
    },
    as_lesson_ningyoyaki: {
      id: 'as_lesson_ningyoyaki',
      completionKind: 'zoneLessons',
      title: '나카미세 닌교야키: 갓 구운 간식 주문과 에티켓',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_ningyoyaki_t1.mp3',
        'assets/audio/asakusa/as_lesson_ningyoyaki_t2.mp3',
        'assets/audio/asakusa/as_lesson_ningyoyaki_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '닌교야키 노점 상인',
          text: 'いらっしゃい！焼きたての人形焼き、あつあつで美味しいですよ！',
          pronunciation: 'いらっしゃい！やきたてのにんぎょうやき、あつあつでおいしいですよ！',
          translation: '어서 오세요! 갓 구운 닌교야키, 따끈따끈해서 맛있어요!'
        },
        {
          speaker: '손님',
          text: '一袋ください。こちらでお召し上がりスペースはありますか？',
          pronunciation: 'ひとふくろください。こちらでおめしあがりスペースはありますか？',
          translation: '한 봉지 주세요. 여기 옆에서 먹을 수 있는 공간이 있나요?'
        },
        {
          speaker: '닌교야키 노점 상인',
          text: 'はい、仲見世は食べ歩きをご遠慮いただいているので、お店の横でどうぞ！',
          pronunciation: 'はい、なかみせはたべあるきをごえんりょいただいているので、おみせのよこでどうぞ！',
          translation: '네, 나카미세는 걸으면서 먹는 걸 삼가 주시길 부탁드리고 있어서 가게 옆에서 드세요!'
        }
      ],
      grammarPoints: [
        {
          rule: '焼きたて (〜たて)',
          explanation: '동사 ます형에 「たて」를 붙이면 "방금 ~한"이라는 뜻이 됩니다. 「焼きたて」는 "갓 구운"이라는 뜻입니다.'
        },
        {
          rule: 'ご遠慮いただいております',
          explanation: '공공장소나 관광지에서 "~을 삼가 주시기 바랍니다"라고 부드럽고 정중하게 금지·안내하는 표현입니다.'
        }
      ],
      vocab: [
        { word: '人形焼き', reading: 'にんぎょうやき', meaning: '닌교야키 (아사쿠사 명물 팥빵)' },
        { word: '焼きたて', reading: 'やきたて', meaning: '갓 구운 것' },
        { word: '食べ歩き', reading: 'たべあるき', meaning: '걸어 다니며 음식을 먹는 것' }
      ],
      quiz: [
        {
          question: '나카미세 안내 문구에서 "걸어 다니며 먹는 것"을 뜻하는 일본어 단어는?',
          options: ['食べ歩き', '焼きたて', 'お持ち帰り', '突き当たり'],
          answer: '食べ歩き',
          explanation: '「食べ歩き(たべあるき)」는 걸으며 먹는 것을 뜻하며, 나카미세에서는 가게 옆 지정 공간에서 먹는 것이 매너입니다.\n주요 단어\n・食べ歩き(たべあるき): 걸으며 먹기\n・焼きたて(やきたて): 갓 구운 것'
        }
      ]
    },
    as_lesson_sensoji_worship: {
      id: 'as_lesson_sensoji_worship',
      completionKind: 'zoneLessons',
      title: '센소지 참배 예절: 향로 연기와 본당 합장',
      category: 'social',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_sensoji_worship_t1.mp3',
        'assets/audio/asakusa/as_lesson_sensoji_worship_t2.mp3',
        'assets/audio/asakusa/as_lesson_sensoji_worship_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '여행객',
          text: '浅草寺を参拝するのが初めてなんです。お線香の煙はどうするんですか？',
          pronunciation: 'せんそうじをさんぱいするのがはじめてなんです。おせんこうのけむりはどうするんですか？',
          translation: '센소지 참배가 처음이에요. 향 연기는 어떻게 하는 건가요?'
        },
        {
          speaker: '센소지 참배객',
          text: '常香炉の煙を体の良くなってほしい場所に軽くかけるといいですよ。',
          pronunciation: 'じょうこうろのけむりをからだのよくなってほしいばしょにかるくかけるといいですよ。',
          translation: '향로 연기를 몸에서 좋아졌으면 하는 곳에 가볍게 쐬면 좋아요.'
        },
        {
          speaker: '센소지 참배객',
          text: 'お寺の本堂では柏手を打たずに、静かに手を合わせてお祈りします。',
          pronunciation: 'おてらのほんどうではかしわでをうたずに、しずかにてをあわせておいのりします。',
          translation: '절 본당에서는 박수를 치지 않고 조용히 두 손을 모아 기도해요.'
        }
      ],
      grammarPoints: [
        {
          rule: 'お寺 (사찰) vs 神社 (신사) 참배 예절',
          explanation: '신사에서는 박수(柏手)를 치지만, 센소지 같은 절(お寺)에서는 박수를 치지 않고 조용히 합장(手を合わせる)합니다.'
        },
        {
          rule: '〜ずに (〜하지 않고)',
          explanation: '「打たずに」는 "치지 않고"라는 뜻으로, 「〜ないで」보다 조금 더 정돈된 표현입니다.'
        }
      ],
      vocab: [
        { word: '参拝', reading: 'さんぱい', meaning: '참배' },
        { word: 'お線香', reading: 'おせんこう', meaning: '향' },
        { word: '本堂', reading: 'ほんどう', meaning: '본당 (절의 중심 법당)' }
      ],
      quiz: [
        {
          question: '센소지(お寺) 본당에서 참배할 때 올바른 예절을 나타내는 표현은?',
          options: [
            '静かに手を合わせる',
            '大きく柏手を打つ',
            '食べ歩きをする',
            '改札にタッチする'
          ],
          answer: '静かに手を合わせる',
          explanation: '절에서는 박수(柏手)를 치지 않고 조용히 두 손을 모아(手を合わせる) 기도합니다.\n주요 단어\n・参拝(さんぱい): 참배\n・本堂(ほんどう): 본당\n・お線香(おせんこう): 향'
        }
      ]
    },
    as_lesson_kimono_photo: {
      id: 'as_lesson_kimono_photo',
      completionKind: 'zoneLessons',
      title: '기모노 체험 관광객: 칭찬과 사진 촬영 부탁',
      category: 'social',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_kimono_photo_t1.mp3',
        'assets/audio/asakusa/as_lesson_kimono_photo_t2.mp3',
        'assets/audio/asakusa/as_lesson_kimono_photo_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '기모노 체험 관광객',
          text: 'すみません、五重塔を背景に一枚写真を撮っていただけますか？',
          pronunciation: 'すみません、ごじゅうのとうをはいけいにいちまいしゃしんをとっていただけますか？',
          translation: '실례지만, 오층탑을 배경으로 사진 한 장 찍어 주실 수 있을까요?'
        },
        {
          speaker: '나',
          text: 'もちろんです！その赤い着物、浅草の街にとてもお似合いですね。',
          pronunciation: 'もちろんです！そのあかいきもの、あさくさのまちにとてもおにあいですね。',
          translation: '물론이죠! 그 빨간 기모노가 아사쿠사 거리와 정말 잘 어울리시네요.'
        },
        {
          speaker: '기모노 체험 관광객',
          text: 'ありがとうございます！仲見世の近くでレンタルしたんです。準備できました、お願いします！',
          pronunciation: 'ありがとうございます！なかみせのちかくでレンタルしたんです。じゅんびできました、おねがいします！',
          translation: '감사합니다! 나카미세 근처에서 대여했어요. 준비됐어요, 부탁드립니다!'
        }
      ],
      grammarPoints: [
        {
          rule: '〜を背景に (〜을 배경으로)',
          explanation: '관광지에서 사진을 부탁할 때 「五重塔を背景に(오층탑을 배경으로)」처럼 쓸 수 있는 유용한 표현입니다.'
        },
        {
          rule: 'お似合いですね (정말 잘 어울리시네요)',
          explanation: '「似合う」에 「お」를 붙여 처음 만난 사람이나 관광객에게도 정중하게 옷차림을 칭찬할 수 있습니다.'
        }
      ],
      vocab: [
        { word: '着物', reading: 'きもの', meaning: '기모노' },
        { word: '五重塔', reading: 'ごじゅうのとう', meaning: '오층탑' },
        { word: 'お似合い', reading: 'おにあい', meaning: '잘 어울림 (정중한 칭찬)' }
      ],
      quiz: [
        {
          question: '관광지에서 기모노를 입은 사람에게 정중하게 "정말 잘 어울리시네요"라고 칭찬할 때 알맞은 표현은?',
          options: [
            'とてもお似合いですね',
            '乗り換えが必要ですね',
            '食べ歩きですね',
            '片道ですね'
          ],
          answer: 'とてもお似合いですね',
          explanation: '「とてもお似合いですね」는 상대의 옷차림을 정중하게 칭찬하는 표현입니다.\n주요 단어\n・着物(きもの): 기모노\n・五重塔(ごじゅうのとう): 오층탑'
        }
      ]
    },
    as_lesson_skytree_river: {
      id: 'as_lesson_skytree_river',
      completionKind: 'zoneLessons',
      title: '스미다강 강변: 스카이트리 전망대 가는 길 안내',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_skytree_river_t1.mp3',
        'assets/audio/asakusa/as_lesson_skytree_river_t2.mp3',
        'assets/audio/asakusa/as_lesson_skytree_river_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '여행객',
          text: 'あの高い塔が東京スカイツリーですか？歩いて行けますか？',
          pronunciation: 'あのたかいとうがとうきょうスカイツリーですか？あるいていけますか？',
          translation: '저 높은 탑이 도쿄 스카이트리인가요? 걸어서 갈 수 있나요?'
        },
        {
          speaker: '스카이트리 안내원',
          text: 'はい！隅田川の赤い橋を渡って、川沿いをまっすぐ十五分ほどです。',
          pronunciation: 'はい！すみだがわのあかいはしをわたって、かわぞいをまっすぐじゅうごふんほどです。',
          translation: '네! 스미다강의 붉은 다리를 건너서 강변을 따라 쭉 15분 정도 걸으시면 됩니다.'
        },
        {
          speaker: '스카이트리 안내원',
          text: '展望台からは浅草の街並みと富士山まで見渡せるのでおすすめですよ。',
          pronunciation: 'てんぼうだいからはあさくさのまちなみとふじさんまでみわたせるのでおすすめですよ。',
          translation: '전망대에서는 아사쿠사 거리 풍경과 후지산까지 한눈에 내려다보여서 추천해요.'
        }
      ],
      grammarPoints: [
        {
          rule: '橋を渡る (다리를 건너다) · 川沿い (강변)',
          explanation: '강이나 다리가 있는 도시에서 길을 안내할 때 「橋を渡って(다리를 건너서)」, 「川沿いをまっすぐ(강변을 따라 직진)」를 함께 자주 씁니다.'
        },
        {
          rule: '〜ほどです (약 ~정도입니다)',
          explanation: '「十五分ほどです」는 "약 15분 정도입니다"라는 정중한 어림 표현입니다.'
        }
      ],
      vocab: [
        { word: '展望台', reading: 'てんぼうだい', meaning: '전망대' },
        { word: '川沿い', reading: 'かわぞい', meaning: '강변, 강가를 따라' },
        { word: '橋を渡る', reading: 'はしをわたる', meaning: '다리를 건너다' }
      ],
      quiz: [
        {
          question: '스카이트리 안내원이 "스미다강 강변을 따라 걸어가라"고 말할 때 사용한 단어는?',
          options: ['川沿い', '突き当たり', '人力車', '切符'],
          answer: '川沿い',
          explanation: '「川沿い(かわぞい)」는 강변, 강가를 따라 이어진 길을 뜻합니다.\n주요 단어\n・川沿い(かわぞい): 강변\n・展望台(てんぼうだい): 전망대\n・橋を渡る(はしをわたる): 다리를 건너다'
        }
      ]
    },
    as_lesson_rakugo: {
      id: 'as_lesson_rakugo',
      completionKind: 'zoneLessons',
      title: '덴포인 거리 라쿠고 극장: 개연 시간과 좌석 안내',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_rakugo_t1.mp3',
        'assets/audio/asakusa/as_lesson_rakugo_t2.mp3',
        'assets/audio/asakusa/as_lesson_rakugo_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '라쿠고 극장 안내원',
          text: 'いらっしゃいませ。落語の寄席へようこそ。',
          pronunciation: 'いらっしゃいませ。らくごのよせへようこそ。',
          translation: '어서 오세요. 라쿠고 극장에 잘 오셨습니다.'
        },
        {
          speaker: '손님',
          text: '開演は何時ですか。席はまだありますか？',
          pronunciation: 'かいえんはなんじですか。せきはまだありますか？',
          translation: '개연은 몇 시인가요? 좌석은 아직 있나요?'
        },
        {
          speaker: '라쿠고 극장 안내원',
          text: '三時からです。前の席が空いていますよ。笑いの準備をどうぞ。',
          pronunciation: 'さんじからです。まえのせきがあいていますよ。わらいのじゅんびをどうぞ。',
          translation: '3시부터입니다. 앞자리가 비어 있어요. 웃을 준비를 하세요.'
        }
      ],
      grammarPoints: [
        {
          rule: '落語 (らくご) · 寄席 (よせ)',
          explanation: '「落語」는 한 사람이 앉아서 여러 인물을 연기하는 전통 만담이고, 그 공연장을 「寄席」라고 합니다.'
        },
        {
          rule: '席が空いています',
          explanation: '좌석이 비어 있을 때는 「席が空いています」라고 합니다. 극장·식당에서 자주 쓰는 표현입니다.'
        }
      ],
      vocab: [
        { word: '落語', reading: 'らくご', meaning: '라쿠고 (전통 만담)' },
        { word: '開演', reading: 'かいえん', meaning: '개연, 공연 시작' },
        { word: '席', reading: 'せき', meaning: '좌석, 자리' }
      ],
      quiz: [
        {
          question: '극장에서 "앞자리가 비어 있어요"라고 안내할 때 알맞은 말은?',
          options: ['前の席が空いています', '席をください', '笑ってください', '開演をください'],
          answer: '前の席が空いています',
          explanation: '「席が空いています」는 자리가 비어 있다는 뜻입니다.\n주요 단어\n・落語(らくご): 라쿠고\n・席(せき): 좌석'
        }
      ]
    },
    as_lesson_amusement: {
      id: 'as_lesson_amusement',
      completionKind: 'zoneLessons',
      title: '로쿠 놀이공원: 관람차 탑승과 안전 안내',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_amusement_t1.mp3',
        'assets/audio/asakusa/as_lesson_amusement_t2.mp3',
        'assets/audio/asakusa/as_lesson_amusement_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '놀이기구 직원',
          text: '観覧車へようこそ。一周で浅草の景色が見えますよ。',
          pronunciation: 'かんらんしゃへようこそ。いっしゅうであさくさのけしきがみえますよ。',
          translation: '관람차에 잘 오셨습니다. 한 바퀴 돌면 아사쿠사 경치가 보여요.'
        },
        {
          speaker: '손님',
          text: 'やった！写真を撮ってもいいですか？',
          pronunciation: 'やった！しゃしんをとってもいいですか？',
          translation: '신난다! 사진을 찍어도 되나요?'
        },
        {
          speaker: '놀이기구 직원',
          text: 'はい。安全ベルトを締めて、ゆっくり楽しんでください。',
          pronunciation: 'はい。あんぜんベルトをしめて、ゆっくりたのしんでください。',
          translation: '네. 안전벨트를 매고 천천히 즐겨 주세요.'
        }
      ],
      grammarPoints: [
        {
          rule: '一周 (いっしゅう)',
          explanation: '관람차나 회전목마가 한 바퀴 도는 것을 「一周」라고 합니다.'
        },
        {
          rule: '安全ベルトを締める',
          explanation: '안전벨트를 매는 동작은 「締める」를 씁니다. 놀이기구와 비행기에서 자주 듣는 안내입니다.'
        }
      ],
      vocab: [
        { word: '観覧車', reading: 'かんらんしゃ', meaning: '관람차' },
        { word: '景色', reading: 'けしき', meaning: '경치, 풍경' },
        { word: '安全', reading: 'あんぜん', meaning: '안전' }
      ],
      quiz: [
        {
          question: '놀이기구 직원이 "안전벨트를 매 주세요"라고 할 때 쓰는 말은?',
          options: ['安全ベルトを締めてください', '安全ベルトを食べてください', '景色を締めてください', '一周をください'],
          answer: '安全ベルトを締めてください',
          explanation: '벨트를 매는 것은 「締める」입니다.\n주요 단어\n・観覧車(かんらんしゃ): 관람차\n・安全(あんぜん): 안전'
        }
      ]
    },
    as_lesson_tanuki: {
      id: 'as_lesson_tanuki',
      completionKind: 'zoneLessons',
      title: '몬스터 단어 대결: 덴포인 거리의 너구리',
      category: 'monster',
      level: 1,
      audioFiles: [
        'assets/audio/asakusa/as_lesson_tanuki_t1.mp3',
        'assets/audio/asakusa/as_lesson_tanuki_t2.mp3',
        'assets/audio/asakusa/as_lesson_tanuki_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '너구리',
          text: 'ぽんぽこ。伝法院通りの屋台は私の縄張りだよ。',
          pronunciation: 'ぽんぽこ。でんぽういんどおりのやたいはわたしのなわばりだよ。',
          translation: '퐁포코. 덴포인 거리의 노점은 내 영역이야.'
        },
        {
          speaker: '여행객',
          text: '通ってもいい？言葉を教えてくれたら嬉しいな。',
          pronunciation: 'とおってもいい？ことばをおしえてくれたらうれしいな。',
          translation: '지나가도 돼? 단어를 가르쳐 주면 기쁘겠어.'
        },
        {
          speaker: '너구리',
          text: 'いいよ。「屋台」は外で食べ物を売る小さな店のことだぽん。',
          pronunciation: 'いいよ。「やたい」はそとでたべものをうるちいさなみせのことだぽん。',
          translation: '좋아. 「屋台」는 밖에서 음식을 파는 작은 가게라는 뜻이다퐁.'
        }
      ],
      grammarPoints: [
        {
          rule: '屋台 (やたい)',
          explanation: '「屋台」는 길가에서 음식이나 물건을 파는 작은 노점입니다. 축제와 번화가에서 자주 볼 수 있습니다.'
        },
        {
          rule: '縄張り (なわばり)',
          explanation: '「縄張り」는 동물이나 사람이 차지한 영역을 뜻합니다. 몬스터가 자기 구역을 주장할 때 자주 쓰는 말입니다.'
        }
      ],
      vocab: [
        { word: '屋台', reading: 'やたい', meaning: '노점, 포장마차' },
        { word: '縄張り', reading: 'なわばり', meaning: '영역, 세력권' },
        { word: '伝法院通り', reading: 'でんぽういんどおり', meaning: '덴포인 거리' }
      ],
      quiz: [
        {
          question: '길가에서 음식을 파는 작은 노점을 뜻하는 단어는?',
          options: ['屋台', '本堂', '展望台', '橋'],
          answer: '屋台',
          explanation: '「屋台(やたい)」는 노점입니다.\n주요 단어\n・屋台(やたい): 노점\n・縄張り(なわばり): 영역'
        }
      ]
    }
  };

  // 11 Asakusa NPCs: 9 dedicated C-grade lessons + 2 B-grade role-matched keigo lessons.
  // Every NPC role appears in its lesson's speaker list (cycle 292 coherence).
  const ASAKUSA_NPCS = [
    {
      id: 'as_info_guide',
      grade: 'C',
      name: '미사키',
      role: '관광 안내원',
      titleKo: '가미나리몬 안내소 · 나카미세 길 찾기',
      x: 5.8, z: 24.5, yaw: -Math.PI * 0.62,
      outfit: 0xb91c1c, pantsColor: 0x1e293b, hair: 0x292524, hat: 'beret',
      type: 'zone_custom',
      refId: 'as_lesson_info_guide',
      customLesson: CUSTOM_LESSONS.as_lesson_info_guide
    },
    {
      id: 'as_rickshaw_puller',
      grade: 'C',
      name: '켄타',
      role: '인력거꾼',
      titleKo: '가미나리몬 광장 · 인력거 투어 안내',
      x: 4.8, z: 34.8, yaw: -Math.PI * 0.52,
      outfit: 0x1e3a5f, pantsColor: 0x1e293b, hair: 0x1c1917, hat: 'cap',
      type: 'zone_custom',
      refId: 'as_lesson_rickshaw',
      customLesson: CUSTOM_LESSONS.as_lesson_rickshaw
    },
    {
      id: 'as_souvenir_staff',
      grade: 'B',
      name: '유키',
      role: '나카미세 기념품 점원',
      titleKo: '에도 미야게도코로 · 화과자 선물 포장',
      x: 5.8, z: 12.0, yaw: -Math.PI / 2,
      outfit: 0xd97706, pantsColor: 0x3f2e21, hair: 0x3b271c, hat: null,
      type: 'keigo',
      refId: 'gift-shop',
      speakerMap: { '토끼': '손님', '직원 곰': '나카미세 기념품 점원' }
    },
    {
      id: 'as_snack_staff',
      grade: 'C',
      name: '타로',
      role: '닌교야키 노점 상인',
      titleKo: '아사쿠사 닌교야키 · 간식 주문과 에티켓',
      x: -5.8, z: 16.5, yaw: Math.PI / 2,
      outfit: 0xc2410c, pantsColor: 0x334155, hair: 0x27272a, hat: 'cap',
      type: 'zone_custom',
      refId: 'as_lesson_ningyoyaki',
      customLesson: CUSTOM_LESSONS.as_lesson_ningyoyaki
    },
    {
      id: 'as_worshipper',
      grade: 'C',
      name: '사쿠라',
      role: '센소지 참배객',
      titleKo: '센소지 본당 앞 · 참배와 향로 예절',
      x: 3.4, z: -36.5, yaw: -Math.PI * 0.72,
      outfit: 0xe11d48, pantsColor: 0x881337, hair: 0x1f1924, hat: null,
      type: 'zone_custom',
      refId: 'as_lesson_sensoji_worship',
      customLesson: CUSTOM_LESSONS.as_lesson_sensoji_worship
    },
    {
      id: 'as_kimono_tourist',
      grade: 'C',
      name: '에마',
      role: '기모노 체험 관광객',
      titleKo: '오층탑 앞 광장 · 기모노 체험과 사진 부탁',
      x: -8.6, z: -33.0, yaw: Math.PI * 0.36,
      outfit: 0xf43f5e, pantsColor: 0x9f1239, hair: 0x92400e, hat: null,
      type: 'zone_custom',
      refId: 'as_lesson_kimono_photo',
      customLesson: CUSTOM_LESSONS.as_lesson_kimono_photo
    },
    {
      id: 'as_skytree_guide',
      grade: 'C',
      name: '하야토',
      role: '스카이트리 안내원',
      titleKo: '스미다강 산책로 · 스카이트리 전망대 안내',
      x: 21.5, z: 2.0, yaw: -Math.PI * 0.5,
      outfit: 0x0284c7, pantsColor: 0x1e293b, hair: 0x1e293b, hat: 'cap',
      type: 'zone_custom',
      refId: 'as_lesson_skytree_river',
      customLesson: CUSTOM_LESSONS.as_lesson_skytree_river
    },
    {
      id: 'as_elderly_local',
      grade: 'B',
      name: '시게루',
      role: '아사쿠사 어르신',
      titleKo: '나카미세 북쪽 쉼터 · 어르신 짐 들어 드리기',
      x: -5.8, z: -14.5, yaw: Math.PI * 0.45,
      outfit: 0x475569, pantsColor: 0x1e293b, hair: 0xd4d4d8, hat: 'glasses',
      type: 'keigo',
      refId: 'senior-favor',
      speakerMap: { '토끼': '여행객', '할아버지 곰': '아사쿠사 어르신' }
    },
    {
      id: 'as_rakugo_guide',
      grade: 'C',
      name: '하나',
      role: '라쿠고 극장 안내원',
      titleKo: '덴포인 거리 라쿠고 극장 · 개연 안내',
      x: -37.2, z: 10.0, yaw: -Math.PI / 2,
      outfit: 0x7c2d12, pantsColor: 0x1e293b, hair: 0x292524, hat: 'beret',
      type: 'zone_custom',
      refId: 'as_lesson_rakugo',
      customLesson: CUSTOM_LESSONS.as_lesson_rakugo
    },
    {
      id: 'as_ride_staff',
      grade: 'C',
      name: '소라',
      role: '놀이기구 직원',
      titleKo: '로쿠 놀이공원 · 관람차 안전 안내',
      x: -45.4, z: -6.0, yaw: Math.PI / 2,
      outfit: 0xdb2777, pantsColor: 0x1e293b, hair: 0x3b271c, hat: 'cap',
      type: 'zone_custom',
      refId: 'as_lesson_amusement',
      customLesson: CUSTOM_LESSONS.as_lesson_amusement
    },
    {
      id: 'as_tanuki',
      monsterForm: 'tanuki',
      grade: 'C',
      name: '너구리',
      role: '너구리',
      titleKo: '덴포인 거리 몬스터 · 단어 대결',
      x: -42.0, z: -29.5, yaw: 0,
      outfit: 0x92400e, pantsColor: 0x451a03, hair: 0x292524, hat: null,
      type: 'zone_custom',
      refId: 'as_lesson_tanuki',
      customLesson: CUSTOM_LESSONS.as_lesson_tanuki
    },
    // Cycle 377: shonen-manga-motif quote NPCs (transformed lines, fictional characters)
    {
      id: 'as_quote_breath_swordsman',
      grade: 'A',
      name: '렌',
      role: '호흡의 검사',
      titleKo: '덴포인 거리 명대사 · 마음을 불태우기',
      x: -40.3, z: 17, yaw: -Math.PI / 2,
      outfit: 0xdc2626, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x7c2d12,
      apron: false, hat: 'cap',
      type: 'anime',
      refId: 'aq-village-as-01'
    },
    {
      id: 'as_quote_bond_sister',
      grade: 'A',
      name: '유키',
      role: '가족을 지키는 소녀',
      titleKo: '덴포인 거리 명대사 · 가족의 인연',
      x: -43.7, z: -17, yaw: Math.PI / 2,
      outfit: 0xec4899, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: false, hat: 'beret',
      type: 'anime',
      refId: 'aq-village-as-02'
    }
  ];

  // 8 virtual Nakamise traditional shops (strictly virtual names — zero real trademarks).
  const ASAKUSA_SHOPS = [
    {
      id: 'as_ningyoyaki', side: 'west', x: -9.4, z: 17, w: 6.4, d: 8.6, h: 5.4,
      norenColor: 0xb91c1c, signJa: 'あさくさ人形焼', signSub: 'NINGYO-YAKI · 焼きたて',
      signBg: '#fff7ed', signFg: '#9a3412'
    },
    {
      id: 'as_sensu', side: 'west', x: -9.4, z: 5, w: 6.4, d: 8.6, h: 5.4,
      norenColor: 0x1e3a5f, signJa: 'ことば扇子堂', signSub: 'KOTOBA FANS · 扇子',
      signBg: '#f8fafc', signFg: '#1e3a5f'
    },
    {
      id: 'as_kimono', side: 'west', x: -9.4, z: -7, w: 6.4, d: 8.6, h: 5.4,
      norenColor: 0xbe123c, signJa: '浅草きもの小町', signSub: 'KIMONO RENTAL · 着物',
      signBg: '#fff1f2', signFg: '#9f1239'
    },
    {
      id: 'as_okoshi', side: 'west', x: -9.4, z: -19, w: 6.4, d: 8.6, h: 5.4,
      norenColor: 0x92400e, signJa: '雷おこし茶屋', signSub: 'OKOSHI TEA · 甘味処',
      signBg: '#fefce8', signFg: '#854d0e'
    },
    {
      id: 'as_souvenir', side: 'east', x: 9.4, z: 17, w: 6.4, d: 8.6, h: 5.4,
      norenColor: 0xb45309, signJa: '江戸みやげ処', signSub: 'EDO SOUVENIRS · お土産',
      signBg: '#fffbeb', signFg: '#92400e'
    },
    {
      id: 'as_dango', side: 'east', x: 9.4, z: 5, w: 6.4, d: 8.6, h: 5.4,
      norenColor: 0x166534, signJa: '下町だんご屋', signSub: 'SHITAMACHI DANGO · 団子',
      signBg: '#f0fdf4', signFg: '#166534'
    },
    {
      id: 'as_info', side: 'east', x: 9.4, z: -7, w: 6.4, d: 8.6, h: 5.4,
      norenColor: 0x991b1b, signJa: '浅草観光案内所', signSub: 'TOURIST INFO · 案内',
      signBg: '#fef2f2', signFg: '#991b1b'
    },
    {
      id: 'as_kanzashi', side: 'east', x: 9.4, z: -19, w: 6.4, d: 8.6, h: 5.4,
      norenColor: 0x6b21a8, signJa: '金鈴かんざし屋', signSub: 'KINREI CRAFTS · 雑貨',
      signBg: '#faf5ff', signFg: '#6b21a8'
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
  let pedDeckIdx = 0;
  let bumpDeckIdx = 0;
  let buildStats = null;
  let labelsHidden = false;
  // Cycle 333: Instanced character pools (8 NPCs, 9 pedestrians)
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

  // Pure train unlock quest helpers (used by game.js & stub tests)
  function isAsakusaUnlocked(study) {
    const S = study || window.KotobaStudy;
    if (!S) return false;
    if (typeof S.isZoneUnlocked === 'function') return !!S.isZoneUnlocked('asakusa');
    return !!(S.profile && Array.isArray(S.profile.unlockedZones) && S.profile.unlockedZones.includes('asakusa'));
  }

  function getTrainQuestStatus(study) {
    const unlocked = isAsakusaUnlocked(study);
    return {
      unlocked,
      action: unlocked ? 'fast_travel' : 'train_quest',
      targetZone: 'asakusa',
      lessonId: TRAIN_TICKET_LESSON.id
    };
  }

  function completeTrainUnlock(study) {
    const S = study || window.KotobaStudy;
    if (!S) return { ok: false, newlyUnlocked: false };
    let newlyUnlocked = false;
    if (typeof S.unlockZone === 'function') {
      newlyUnlocked = !!S.unlockZone('asakusa');
    } else if (S.profile) {
      if (!Array.isArray(S.profile.unlockedZones)) S.profile.unlockedZones = ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'];
      if (!S.profile.unlockedZones.includes('asakusa')) {
        S.profile.unlockedZones.push('asakusa');
        newlyUnlocked = true;
      }
      if (typeof S.saveProfile === 'function') S.saveProfile();
    }
    if (typeof S.updateTownProgress === 'function') {
      S.updateTownProgress('asakusa', { unlocked: true, waypointUnlocked: true, questsDone: 1 });
    }
    if (typeof S.markCompleted === 'function') {
      S.markCompleted('zoneLessons', TRAIN_TICKET_LESSON.id);
    }
    return { ok: true, newlyUnlocked, unlocked: isAsakusaUnlocked(S) };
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
    return ASAKUSA_NPCS.filter((n) => isNpcDone(n, study)).length;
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
    ctx.fillStyle = bg || '#fff7ed';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = border || fg || '#b91c1c';
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 246, 118);
    ctx.fillStyle = fg || '#991b1b';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mainText, 128, 60);
    if (subText) {
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(subText, 128, 96);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makePlaqueTexture(chars, vertical, bg, fg, border) {
    const cv = document.createElement('canvas');
    cv.width = vertical ? 128 : 256;
    cv.height = vertical ? 256 : 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = bg || '#161210';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = border || '#eab308';
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, cv.width - 10, cv.height - 10);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, cv.width - 24, cv.height - 24);
    ctx.fillStyle = fg || '#facc15';
    ctx.textAlign = 'center';
    if (vertical) {
      const list = Array.from(chars);
      const step = Math.floor((cv.height - 44) / Math.max(1, list.length));
      const fSize = Math.min(44, Math.max(26, step - 4));
      ctx.font = `bold ${fSize}px serif`;
      list.forEach((ch, idx) => {
        ctx.fillText(ch, cv.width / 2, 26 + fSize * 0.85 + idx * step);
      });
    } else {
      ctx.font = 'bold 42px serif';
      ctx.fillText(chars, cv.width / 2, 78);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeRoofTileTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Traditional hongawara dark slate-charcoal clay roof tiles
    ctx.fillStyle = '#242834';
    ctx.fillRect(0, 0, 256, 256);
    // Vertical rounded tile ribs (kawara)
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = '#181b24';
      ctx.fillRect(x, 0, 4, 256);
      ctx.fillStyle = '#33394a';
      ctx.fillRect(x + 5, 0, 5, 256);
      ctx.fillStyle = '#2a3040';
      ctx.fillRect(x + 10, 0, 6, 256);
    }
    // Horizontal tile course overlap shadows
    ctx.fillStyle = 'rgba(10, 12, 18, 0.36)';
    for (let y = 0; y < 256; y += 24) {
      ctx.fillRect(0, y, 256, 3);
    }
    // Subtle lighter eave tile roundels along the lower edge
    ctx.fillStyle = '#475066';
    for (let x = 8; x < 256; x += 16) {
      ctx.beginPath();
      ctx.arc(x, 246, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (THREE.RepeatWrapping) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    return tex;
  }

  function makeLanternTexture(frontChars, backChars) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Deep crimson-vermilion chochin paper with warm illuminated center
    ctx.fillStyle = '#c81919';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 28, 256, 200);
    ctx.fillStyle = '#ef332b';
    ctx.fillRect(0, 64, 256, 128);
    // Crisp horizontal bamboo rib lines
    ctx.strokeStyle = 'rgba(90, 10, 10, 0.55)';
    ctx.lineWidth = 2.5;
    for (let y = 14; y < 256; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    // Black & white calligraphic border bands top and bottom
    ctx.fillStyle = '#181412';
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 240, 256, 16);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 16, 256, 4);
    ctx.fillRect(0, 236, 256, 4);

    // Draw bold vertical black brush kanji with crisp white outline halo
    // u = 0.25 (x=64) faces South (+Z), u = 0.75 (x=192) faces North (-Z)
    const drawSide = (cx, text) => {
      const chars = Array.from(text);
      const count = chars.length;
      const fSize = count <= 2 ? 70 : (count === 3 ? 52 : 40);
      const span = count <= 2 ? 84 : (count === 3 ? 58 : 44);
      const startY = 128 - ((count - 1) * span) / 2 + fSize * 0.34;
      ctx.font = `bold ${fSize}px serif`;
      ctx.textAlign = 'center';
      // Thin white accent lines flanking the kanji column (authentic Asakusa chochin motif)
      ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
      ctx.fillRect(cx - 42, 34, 3, 188);
      ctx.fillRect(cx + 39, 34, 3, 188);
      chars.forEach((ch, idx) => {
        const cy = startY + idx * span;
        ctx.fillStyle = '#fffbeb';
        for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) {
          ctx.fillText(ch, cx + ox, cy + oy);
        }
        ctx.fillStyle = '#111111';
        ctx.fillText(ch, cx, cy);
      });
    };
    drawSide(64, frontChars || '雷門');
    drawSide(192, backChars || frontChars || '雷門');

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeAsakusaGroundTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    const toPx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * 512;
    const toPz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * 512;

    // Warm shitamachi stone base
    ctx.fillStyle = '#ded6c8';
    ctx.fillRect(0, 0, 512, 512);

    // West temple pine garden soil & moss
    ctx.fillStyle = '#bfc8b0';
    ctx.fillRect(0, 0, toPx(-13), 512);

    // North Senso-ji temple courtyard: crushed pale-gray gravel (jari)
    const courtL = toPx(-26);
    const courtT = toPz(-60);
    const courtW = toPx(17) - courtL;
    const courtH = toPz(-25) - courtT;
    ctx.fillStyle = '#d3cec4';
    ctx.fillRect(courtL, courtT, courtW, courtH);
    // Deterministic gravel speckle texture for courtyard contrast
    for (let gy = 0; gy < 44; gy++) {
      for (let gx = 0; gx < 38; gx++) {
        const h = (gx * 73 + gy * 139) % 17;
        ctx.fillStyle = h < 6 ? 'rgba(92, 88, 82, 0.24)' : (h > 11 ? 'rgba(248, 245, 238, 0.34)' : 'rgba(130, 126, 118, 0.16)');
        const px = courtL + 3 + (gx / 38) * (courtW - 6) + (h % 3);
        const py = courtT + 3 + (gy / 44) * (courtH - 6) + ((h * 3) % 3);
        ctx.fillRect(px, py, 2.2, 2.2);
      }
    }

    // Kaminarimon south plaza gray interlocking stone pavers
    ctx.fillStyle = '#c8c3ba';
    ctx.fillRect(toPx(-15), toPz(27), toPx(16) - toPx(-15), toPz(49) - toPz(27));
    ctx.strokeStyle = 'rgba(71, 76, 86, 0.28)';
    ctx.lineWidth = 1;
    for (let z = 28; z <= 48; z += 3) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-15), py);
      ctx.lineTo(toPx(16), py);
      ctx.stroke();
    }

    // Nakamise side walkways: warm charcoal-slate brick strips flanking the stone slabs
    ctx.fillStyle = '#9e978f';
    ctx.fillRect(toPx(-6.2), toPz(-27), toPx(6.2) - toPx(-6.2), toPz(30) - toPz(-27));
    // Subtle dark terracotta border runners along shopfronts
    ctx.fillStyle = '#8b6e61';
    ctx.fillRect(toPx(-6.2), toPz(-26), toPx(-4.6) - toPx(-6.2), toPz(29) - toPz(-26));
    ctx.fillRect(toPx(4.6), toPz(-26), toPx(6.2) - toPx(4.6), toPz(29) - toPz(-26));

    // Central approach stone-slab pavement (ishidatami): Kaminarimon -> Nakamise -> Hozomon -> Jokoro -> Main Hall
    const slabL = toPx(-2.8);
    const slabR = toPx(2.8);
    const slabW = slabR - slabL;
    ctx.fillStyle = '#b4b8bf';
    ctx.fillRect(slabL, toPz(-46), slabW, toPz(45) - toPz(-46));
    // Alternating gray granite slab tones + crisp dark mortar lines
    let rowIdx = 0;
    for (let z = -46; z < 45; z += 2.2) {
      const py0 = toPz(z);
      const py1 = toPz(z + 2.2);
      const rh = py1 - py0;
      const cols = 3;
      const cw = slabW / cols;
      for (let c = 0; c < cols; c++) {
        const tone = (rowIdx + c) % 3;
        ctx.fillStyle = tone === 0 ? '#aeb3bc' : (tone === 1 ? '#c2c6ce' : '#9ea4ae');
        ctx.fillRect(slabL + c * cw + 1, py0 + 1, cw - 2, Math.max(1, rh - 1.5));
      }
      ctx.strokeStyle = 'rgba(42, 46, 56, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(slabL, py0);
      ctx.lineTo(slabR, py0);
      ctx.stroke();
      rowIdx++;
    }
    // Crisp stone curb lines framing the central stone-slab axis
    ctx.fillStyle = '#6c727e';
    ctx.fillRect(slabL - 2, toPz(-46), 2, toPz(45) - toPz(-46));
    ctx.fillRect(slabR, toPz(-46), 2, toPz(45) - toPz(-46));

    // Circular stone apron around Jokoro incense cauldron & branch path to Pagoda
    ctx.fillStyle = '#b6bac2';
    ctx.beginPath();
    ctx.arc(toPx(JOKORO_POS.x), toPz(JOKORO_POS.z), 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(55, 60, 70, 0.48)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Stone approach path branching west to Five-Story Pagoda
    ctx.fillStyle = '#b2b6be';
    ctx.fillRect(toPx(-17.5), toPz(-43.5), toPx(-2.8) - toPx(-17.5), toPz(-40.5) - toPz(-43.5));

    // Horizontal paving lines on Nakamise side lanes
    ctx.strokeStyle = 'rgba(58, 52, 48, 0.25)';
    ctx.lineWidth = 1;
    for (let z = -26; z <= 28; z += 3.2) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-6.2), py);
      ctx.lineTo(slabL, py);
      ctx.moveTo(slabR, py);
      ctx.lineTo(toPx(6.2), py);
      ctx.stroke();
    }

    // East cross-walkway connecting Nakamise to Sumida Riverbank
    ctx.fillStyle = '#cfc7ba';
    ctx.fillRect(toPx(6), toPz(-4), toPx(27) - toPx(6), toPz(16) - toPz(-4));
    ctx.fillRect(toPx(6), toPz(24), toPx(27) - toPx(6), toPz(42) - toPz(24));

    // Sumida Riverbank promenade (x = 17..27)
    ctx.fillStyle = '#ccc6ba';
    ctx.fillRect(toPx(17), toPz(-46), toPx(27.5) - toPx(17), toPz(48) - toPz(-46));
    // Stone embankment lip
    ctx.fillStyle = '#7c766d';
    ctx.fillRect(toPx(26.8), 0, toPx(28.0) - toPx(26.8), 512);

    // Sumida River water strip (x = 28..48)
    ctx.fillStyle = '#3b82a6';
    ctx.fillRect(toPx(28), 0, 512 - toPx(28), 512);

    // Subtle river highlight streaks
    ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
    for (let y = 20; y < 500; y += 34) {
      ctx.fillRect(toPx(31), y, 24, 3);
      ctx.fillRect(toPx(38), y + 14, 28, 3);
    }


    // Cycle 371: Denpoin-dori / Rokku west district ground painting —
    // lane x -46..-38 (z -32..40), south/north connectors into the
    // existing garden/plaza, shop aprons and amusement plaza.
    ctx.fillStyle = '#e3d5c3';
    ctx.fillRect(toPx(-56), toPz(-40), toPx(-26) - toPx(-56), toPz(46) - toPz(-40));
    ctx.fillStyle = '#f0e2d4';
    ctx.fillRect(toPx(-46), toPz(-32), toPx(-38) - toPx(-46), toPz(40) - toPz(-32)); // Denpoin lane
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(toPx(-46), toPz(-32), toPx(-45.3) - toPx(-46), toPz(40) - toPz(-32));
    ctx.fillRect(toPx(-38.7), toPz(-32), toPx(-38) - toPx(-38.7), toPz(40) - toPz(-32));
    let denRow = 0;
    for (let wz = -31; wz < 39; wz += 1.9) {
      for (let wx = -44.8; wx < -39; wx += 1.9) {
        const h = ((denRow * 11 + Math.floor(-wx * 3)) % 4);
        ctx.fillStyle = h === 0 ? '#f6e8da' : (h === 1 ? '#eeddc9' : (h === 2 ? '#f9efe2' : '#e8d8c4'));
        ctx.fillRect(toPx(wx + (denRow % 2) * 0.45), toPz(wz) + 0.5,
          Math.max(1.5, (toPx(wx + 1.75) - toPx(wx)) - 1), Math.max(1.5, (toPz(wz + 1.7) - toPz(wz)) - 1));
      }
      denRow++;
    }
    ctx.fillStyle = '#e9dcc8';
    ctx.fillRect(toPx(-46), toPz(37), toPx(-13) - toPx(-46), toPz(43) - toPz(37)); // south connector
    ctx.fillRect(toPx(-46), toPz(-33), toPx(-11) - toPx(-46), toPz(-27) - toPz(-33)); // north connector
    ctx.fillStyle = '#d9cbb4';
    ctx.fillRect(toPx(-38), toPz(-32), toPx(-31) - toPx(-38), toPz(40) - toPz(-32)); // east apron
    ctx.fillRect(toPx(-53), toPz(-32), toPx(-46) - toPx(-53), toPz(40) - toPz(-32)); // west apron
    ctx.fillStyle = '#f3dfe4';
    ctx.fillRect(toPx(-54), toPz(-20), toPx(-46) - toPx(-54), toPz(10) - toPz(-20)); // amusement plaza
    ctx.fillStyle = '#cfc0a8';
    ctx.fillRect(toPx(-31), toPz(-26), toPx(-26) - toPx(-31), toPz(36) - toPz(-26)); // back lane

    minimapCanvas = cv;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Lightweight procedural BufferGeometry builder (merges parts per material -> low draw calls,
  // 100% compatible with custom three.min.js and Node mock tests).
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

    function box(cx, cy, cz, w, h, d, rx, ry, rz) {
      const xf = makeXform(cx, cy, cz, rx, ry, rz);
      const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
      const v = [
        xf.pt(-hx, -hy, hz), xf.pt(hx, -hy, hz), xf.pt(hx, hy, hz), xf.pt(-hx, hy, hz),
        xf.pt(hx, -hy, -hz), xf.pt(-hx, -hy, -hz), xf.pt(-hx, hy, -hz), xf.pt(hx, hy, -hz)
      ];
      quad(v[0], v[1], v[2], v[3], 0, 0, w * 0.5, h * 0.5); // +Z
      quad(v[4], v[5], v[6], v[7], 0, 0, w * 0.5, h * 0.5); // -Z
      quad(v[1], v[4], v[7], v[2], 0, 0, d * 0.5, h * 0.5); // +X
      quad(v[5], v[0], v[3], v[6], 0, 0, d * 0.5, h * 0.5); // -X
      quad(v[3], v[2], v[7], v[6], 0, 0, w * 0.5, d * 0.5); // +Y
      quad(v[5], v[4], v[1], v[0], 0, 0, w * 0.5, d * 0.5); // -Y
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

    function torus(cx, cy, cz, R, r, rSegs, tSegs, rx, ry, rz) {
      const rs = rSegs || 6, ts = tSegs || 14;
      const xf = makeXform(cx, cy, cz, rx, ry, rz);
      for (let i = 0; i < ts; i++) {
        const u0 = (i / ts) * Math.PI * 2, u1 = ((i + 1) / ts) * Math.PI * 2;
        const cu0 = Math.cos(u0), su0 = Math.sin(u0);
        const cu1 = Math.cos(u1), su1 = Math.sin(u1);
        for (let j = 0; j < rs; j++) {
          const v0 = (j / rs) * Math.PI * 2, v1 = ((j + 1) / rs) * Math.PI * 2;
          const cv0 = Math.cos(v0), sv0 = Math.sin(v0);
          const cv1 = Math.cos(v1), sv1 = Math.sin(v1);
          const p = (cu, su, cv, sv) => xf.pt((R + r * cv) * cu, (R + r * cv) * su, r * sv);
          const n = (cu, su, cv, sv) => xf.dir(cv * cu, cv * su, sv);
          const a = p(cu0, su0, cv0, sv0), b = p(cu1, su1, cv0, sv0);
          const c = p(cu1, su1, cv1, sv1), d = p(cu0, su0, cv1, sv1);
          const na = n(cu0, su0, cv0, sv0), nb = n(cu1, su1, cv0, sv0);
          const nc = n(cu1, su1, cv1, sv1), nd = n(cu0, su0, cv1, sv1);
          pushVert(a[0], a[1], a[2], na[0], na[1], na[2], 0, 0);
          pushVert(b[0], b[1], b[2], nb[0], nb[1], nb[2], 1, 0);
          pushVert(c[0], c[1], c[2], nc[0], nc[1], nc[2], 1, 1);
          pushVert(a[0], a[1], a[2], na[0], na[1], na[2], 0, 0);
          pushVert(c[0], c[1], c[2], nc[0], nc[1], nc[2], 1, 1);
          pushVert(d[0], d[1], d[2], nd[0], nd[1], nd[2], 0, 1);
        }
      }
    }

    function build() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norm), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      return geo;
    }

    return { tri, quad, box, cyl, ellipsoid, torus, build };
  }

  // Barrel-profile Japanese Chochin lantern geometry (custom BufferGeometry lathe,
  // with subtle bamboo rib corrugation and non-mirrored South/North UV alignment).
  function makeChochinGeo(maxR, capR, h, rSegs, hSegs) {
    const rs = rSegs || 20, hs = hSegs || 12;
    const pos = [], norm = [], uv = [];
    const hy = h * 0.5;
    const radAt = (v) => {
      // Smooth barrel bulge (sin curve) + subtle bamboo rib modulation
      const arch = Math.sin(v * Math.PI);
      const base = capR + (maxR - capR) * Math.pow(arch, 0.72);
      const rib = Math.sin(v * Math.PI * 10) * (maxR * 0.018);
      return base + rib;
    };
    const push = (x, y, z, nx, ny, nz, u, v) => {
      pos.push(x, y, z);
      norm.push(nx, ny, nz);
      uv.push(u, v);
    };
    for (let j = 0; j < hs; j++) {
      const v0 = j / hs, v1 = (j + 1) / hs;
      const y0 = -hy + v0 * h, y1 = -hy + v1 * h;
      const r0 = radAt(v0), r1 = radAt(v1);
      const dr = (r0 - r1) / ((y1 - y0) || 1);
      for (let i = 0; i < rs; i++) {
        const u0 = i / rs, u1 = (i + 1) / rs;
        // Shift theta by -PI/2 so u=0.25 faces South (+Z) and u=0.75 faces North (-Z)
        const t0 = (u0 - 0.25) * Math.PI * 2;
        const t1 = (u1 - 0.25) * Math.PI * 2;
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

  // Authentic Japanese Irimoya (hip-and-gable) temple roof with sweeping concave eaves,
  // upturned corners (sori), recessed white gable tympanums, gold bargeboards, and onigawara ridge ends.
  function addIrimoyaRoof(roofB, whiteB, goldB, darkB, opts) {
    const yBase = opts.yBase;
    const eW = opts.eaveW, eD = opts.eaveD;
    const gW = opts.gableW, gD = opts.gableD;
    const rW = opts.ridgeW || (gW + 0.6);
    const hSkirt = opts.hSkirt;
    const hGable = opts.hGable;
    const lift = opts.cornerLift || 0.42;
    const zOff = opts.zOff || 0;
    const yShoulder = yBase + hSkirt;
    const yTop = yShoulder + hGable;
    const lerp = (a, b, t) => a + (b - a) * t;

    // Thick eave fascia rim + underside soffit (dark wood rafters / solid ceiling)
    const eaveThick = opts.eaveThick || 0.24;
    if (darkB) {
      darkB.box(0, yBase - eaveThick * 0.45, zOff, eW - 0.6, eaveThick, eD - 0.6);
    }

    // 1. Lower concave sweeping hip skirt (4 sides, 3 vertical rings x 4 horizontal segments)
    const vSteps = 3, uSteps = 4;
    const ringPt = (side, t, s) => {
      const hw = lerp(eW * 0.5, gW * 0.5, t);
      const hd = lerp(eD * 0.5, gD * 0.5, t);
      const yCurve = yBase + hSkirt * Math.pow(t, 1.48);
      const sori = lift * Math.pow(1 - t, 1.8) * (s * s);
      const y = yCurve + sori;
      if (side === 0) return [s * hw, y, zOff + hd];       // South (+Z): left->right is -X->+X
      if (side === 1) return [-s * hw, y, zOff - hd];      // North (-Z): left->right is +X->-X
      if (side === 2) return [hw, y, zOff - s * hd];       // East (+X): left->right is +Z->-Z
      return [-hw, y, zOff + s * hd];                      // West (-X): left->right is -Z->+Z
    };

    for (let side = 0; side < 4; side++) {
      const span = (side < 2 ? eW : eD) * 0.22;
      for (let j = 0; j < vSteps; j++) {
        const t0 = j / vSteps, t1 = (j + 1) / vSteps;
        for (let i = 0; i < uSteps; i++) {
          const s0 = -1 + (i / uSteps) * 2;
          const s1 = -1 + ((i + 1) / uSteps) * 2;
          const p00 = ringPt(side, t0, s0);
          const p10 = ringPt(side, t0, s1);
          const p11 = ringPt(side, t1, s1);
          const p01 = ringPt(side, t1, s0);
          roofB.quad(p00, p10, p11, p01, i * span * 0.25, t0 * 1.4, (i + 1) * span * 0.25, t1 * 1.4);
          // Eave edge lip along bottom ring
          if (j === 0) {
            const b0 = [p00[0], p00[1] - eaveThick, p00[2]];
            const b1 = [p10[0], p10[1] - eaveThick, p10[2]];
            roofB.quad(b0, b1, p10, p00, 0, 0, 1, 0.2);
          }
        }
      }
    }

    // 2. Upper concave gable roof slopes (South +Z and North -Z)
    const gSteps = 3;
    const gablePt = (isNorth, t, s) => {
      const hw = lerp(gW * 0.5, rW * 0.5, t);
      const zAbs = lerp(gD * 0.5, 0.22, t);
      const y = yShoulder + hGable * Math.pow(t, 1.22);
      return isNorth ? [-s * hw, y, zOff - zAbs] : [s * hw, y, zOff + zAbs];
    };
    for (const isNorth of [false, true]) {
      for (let j = 0; j < gSteps; j++) {
        const t0 = j / gSteps, t1 = (j + 1) / gSteps;
        const p00 = gablePt(isNorth, t0, -1);
        const p10 = gablePt(isNorth, t0, 1);
        const p11 = gablePt(isNorth, t1, 1);
        const p01 = gablePt(isNorth, t1, -1);
        roofB.quad(p00, p10, p11, p01, 0, t0 * 1.6, gW * 0.35, t1 * 1.6);
      }
    }

    // 3. East (+X) and West (-X) recessed white plaster gable pediments (tsuma) + bargeboards (hafu)
    const tsumaX = gW * 0.5 - 0.32;
    const gHalfD = gD * 0.5 - 0.12;
    if (whiteB) {
      // East (+X) triangle
      whiteB.tri(tsumaX, yShoulder - 0.05, zOff + gHalfD, tsumaX, yShoulder - 0.05, zOff - gHalfD, tsumaX, yTop - 0.12, zOff);
      // West (-X) triangle
      whiteB.tri(-tsumaX, yShoulder - 0.05, zOff - gHalfD, -tsumaX, yShoulder - 0.05, zOff + gHalfD, -tsumaX, yTop - 0.12, zOff);
    }
    // Thick sloped bargeboards (hafu) & gold finial trim along both gable ends
    const slopeLen = Math.hypot(gD * 0.5, hGable);
    const slopeAng = Math.atan2(hGable, gD * 0.5);
    for (const side of [-1, 1]) {
      const gx = side * (gW * 0.5 + 0.05);
      for (const zSign of [-1, 1]) {
        const midZ = zOff + zSign * (gD * 0.25);
        const midY = yShoulder + hGable * 0.5;
        roofB.box(gx, midY, midZ, 0.36, 0.32, slopeLen + 0.35, zSign * slopeAng, 0, 0);
        if (goldB) {
          goldB.box(gx + side * 0.08, midY - 0.12, midZ, 0.16, 0.12, slopeLen + 0.15, zSign * slopeAng, 0, 0);
        }
      }
      // Pendant gable ornament (gegyo) under apex
      if (goldB) {
        goldB.box(side * (tsumaX + 0.16), yTop - 0.65, zOff, 0.24, 0.72, 0.44);
      }
    }

    // 4. Prominent Main Ridge Beam (omune) + Onigawara demon-tile end finials
    roofB.box(0, yTop + 0.22, zOff, rW + 0.2, 0.52, 0.68);
    roofB.box(0, yTop + 0.56, zOff, rW + 0.5, 0.24, 0.48);
    if (goldB) {
      goldB.box(0, yTop + 0.46, zOff, rW - 0.4, 0.14, 0.56);
    }
    for (const side of [-1, 1]) {
      const ox = side * (rW * 0.5 + 0.32);
      roofB.box(ox, yTop + 0.62, zOff, 0.44, 0.96, 0.64, 0, 0, -side * 0.18);
      if (goldB) {
        goldB.cyl(ox + side * 0.12, yTop + 0.68, zOff, 0.2, 0.2, 0.24, 8, 0, 0, Math.PI / 2);
      }
    }

    // 5. Four Diagonal Hip Ridges (kudari-mune) running from gable shoulders to upturned corners
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x0 = sx * gW * 0.5, y0 = yShoulder + 0.08, z0 = zOff + sz * gD * 0.5;
        const x1 = sx * eW * 0.5, y1 = yBase + lift + 0.06, z1 = zOff + sz * eD * 0.5;
        const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
        const len = Math.hypot(dx, dy, dz);
        const horiz = Math.hypot(dx, dz) || 1;
        const yaw = Math.atan2(dx, dz);
        const pitch = -Math.atan2(dy, horiz);
        roofB.box((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.06, (z0 + z1) * 0.5, 0.24, 0.24, len, pitch, yaw, 0);
        // Corner ridge finial tile
        if (goldB) {
          goldB.box(x1, y1 + 0.16, z1, 0.22, 0.28, 0.22);
        }
      }
    }
  }

  // Unit curved 4-sided Japanese Pagoda tier roof (1x1 footprint, instanced 5x)
  function makePagodaRoofGeo() {
    const b = createGeoBuilder();
    const vSteps = 3, uSteps = 4;
    const lift = 0.22, h = 0.92;
    const topHalf = 0.26, botHalf = 0.5;
    const lerp = (a, c, t) => a + (c - a) * t;
    const pt = (side, t, s) => {
      const hw = lerp(botHalf, topHalf, t);
      const y = h * Math.pow(t, 1.55) + lift * Math.pow(1 - t, 1.8) * (s * s);
      if (side === 0) return [s * hw, y, hw];
      if (side === 1) return [-s * hw, y, -hw];
      if (side === 2) return [hw, y, -s * hw];
      return [-hw, y, s * hw];
    };
    for (let side = 0; side < 4; side++) {
      for (let j = 0; j < vSteps; j++) {
        const t0 = j / vSteps, t1 = (j + 1) / vSteps;
        for (let i = 0; i < uSteps; i++) {
          const s0 = -1 + (i / uSteps) * 2, s1 = -1 + ((i + 1) / uSteps) * 2;
          const p00 = pt(side, t0, s0), p10 = pt(side, t0, s1);
          const p11 = pt(side, t1, s1), p01 = pt(side, t1, s0);
          b.quad(p00, p10, p11, p01, i * 0.5, t0, (i + 1) * 0.5, t1);
          if (j === 0) {
            const b0 = [p00[0], p00[1] - 0.14, p00[2]];
            const b1 = [p10[0], p10[1] - 0.14, p10[2]];
            b.quad(b0, b1, p10, p00, 0, 0, 1, 0.2);
          }
        }
      }
    }
    // Underside soffit
    b.box(0, -0.05, 0, 0.92, 0.1, 0.92);
    return b.build();
  }

  // Unit 4-sided Pagoda balustrade / railing (instanced per tier)
  function makePagodaRailGeo() {
    const b = createGeoBuilder();
    const hw = 0.5;
    // Top & bottom rail bars on all 4 sides
    for (const ry of [0.34, 0.14]) {
      b.box(0, ry, hw, 1.04, 0.055, 0.055);
      b.box(0, ry, -hw, 1.04, 0.055, 0.055);
      b.box(hw, ry, 0, 0.055, 0.055, 1.04);
      b.box(-hw, ry, 0, 0.055, 0.055, 1.04);
    }
    // Corner & mid vertical rail posts
    for (const sx of [-hw, 0, hw]) {
      for (const sz of [-hw, 0, hw]) {
        if (sx === 0 && sz === 0) continue;
        b.box(sx, 0.2, sz, 0.065, 0.42, 0.065);
      }
    }
    return b.build();
  }

  // Guardian deity statue builder (Fūjin, Raijin, Tenryū/Kinryū, Niō) using muscular low-poly primitives
  function addGuardianStatue(bodyB, accentB, cx, baseY, cz, faceDir, kind, scale) {
    const sc = scale || 1.0;
    const fz = faceDir; // +1 faces South (+Z), -1 faces North (-Z)
    // Pedestal base
    bodyB.box(cx, baseY + 0.16 * sc, cz, 1.45 * sc, 0.32 * sc, 1.15 * sc);
    // Wide dynamic warrior stance legs
    bodyB.cyl(cx - 0.36 * sc, baseY + 0.8 * sc, cz + fz * 0.08 * sc, 0.19 * sc, 0.22 * sc, 1.05 * sc, 7, 0, 0, 0.14);
    bodyB.cyl(cx + 0.36 * sc, baseY + 0.8 * sc, cz - fz * 0.05 * sc, 0.19 * sc, 0.22 * sc, 1.05 * sc, 7, 0, 0, -0.14);
    // Flowing waist loincloth / sash
    accentB.cyl(cx, baseY + 1.28 * sc, cz, 0.42 * sc, 0.56 * sc, 0.52 * sc, 8);
    // Broad muscular chest & shoulders
    bodyB.ellipsoid(cx, baseY + 1.92 * sc, cz, 0.56 * sc, 0.54 * sc, 0.38 * sc, 8, 6);
    bodyB.ellipsoid(cx - 0.46 * sc, baseY + 2.2 * sc, cz, 0.24 * sc, 0.22 * sc, 0.22 * sc, 6, 5);
    bodyB.ellipsoid(cx + 0.46 * sc, baseY + 2.2 * sc, cz, 0.24 * sc, 0.22 * sc, 0.22 * sc, 6, 5);
    // Fierce sculpted head + wild hair / topknot
    bodyB.ellipsoid(cx, baseY + 2.66 * sc, cz + fz * 0.05 * sc, 0.28 * sc, 0.32 * sc, 0.28 * sc, 8, 6);
    bodyB.ellipsoid(cx, baseY + 2.98 * sc, cz - fz * 0.04 * sc, 0.26 * sc, 0.2 * sc, 0.22 * sc, 7, 5);
    // Fierce golden eyes & brow ridge
    accentB.box(cx - 0.1 * sc, baseY + 2.7 * sc, cz + fz * 0.31 * sc, 0.08 * sc, 0.06 * sc, 0.05 * sc);
    accentB.box(cx + 0.1 * sc, baseY + 2.7 * sc, cz + fz * 0.31 * sc, 0.08 * sc, 0.06 * sc, 0.05 * sc);

    if (kind === 'fujin') {
      // Raised arms gripping the billowing wind bag (futai) arching over shoulders
      bodyB.cyl(cx - 0.62 * sc, baseY + 2.55 * sc, cz + fz * 0.16 * sc, 0.14 * sc, 0.16 * sc, 0.82 * sc, 6, 0.2 * fz, 0, 0.45);
      bodyB.cyl(cx + 0.62 * sc, baseY + 2.55 * sc, cz + fz * 0.16 * sc, 0.14 * sc, 0.16 * sc, 0.82 * sc, 6, 0.2 * fz, 0, -0.45);
      // Iconic arched billowing wind bag over head & shoulders
      accentB.ellipsoid(cx, baseY + 3.24 * sc, cz - fz * 0.08 * sc, 0.92 * sc, 0.42 * sc, 0.44 * sc, 10, 7);
      accentB.ellipsoid(cx - 0.78 * sc, baseY + 2.86 * sc, cz + fz * 0.06 * sc, 0.36 * sc, 0.36 * sc, 0.34 * sc, 7, 5);
      accentB.ellipsoid(cx + 0.78 * sc, baseY + 2.86 * sc, cz + fz * 0.06 * sc, 0.36 * sc, 0.36 * sc, 0.34 * sc, 7, 5);
    } else if (kind === 'raijin') {
      // Dynamic raised arms wielding drumsticks (bachi)
      bodyB.cyl(cx - 0.64 * sc, baseY + 2.38 * sc, cz + fz * 0.22 * sc, 0.14 * sc, 0.16 * sc, 0.84 * sc, 6, 0.35 * fz, 0, 0.65);
      bodyB.cyl(cx + 0.64 * sc, baseY + 2.15 * sc, cz + fz * 0.24 * sc, 0.14 * sc, 0.16 * sc, 0.82 * sc, 6, 0.45 * fz, 0, -0.5);
      accentB.cyl(cx - 0.88 * sc, baseY + 2.75 * sc, cz + fz * 0.36 * sc, 0.04 * sc, 0.05 * sc, 0.62 * sc, 5, 0, 0, 0.4);
      accentB.cyl(cx + 0.86 * sc, baseY + 2.48 * sc, cz + fz * 0.36 * sc, 0.04 * sc, 0.05 * sc, 0.62 * sc, 5, 0, 0, -0.4);
      // Iconic circular ring of taiko drums behind back & shoulders!
      const ringY = baseY + 2.45 * sc;
      const ringZ = cz - fz * 0.36 * sc;
      bodyB.torus(cx, ringY, ringZ, 1.02 * sc, 0.07 * sc, 6, 16, 0, 0, 0);
      for (let d = 0; d < 8; d++) {
        const ang = (d / 8) * Math.PI * 2;
        const dx = Math.cos(ang) * 1.02 * sc;
        const dy = Math.sin(ang) * 1.02 * sc;
        accentB.cyl(cx + dx, ringY + dy, ringZ + fz * 0.02 * sc, 0.2 * sc, 0.2 * sc, 0.16 * sc, 8, Math.PI / 2, 0, 0);
      }
    } else if (kind === 'nio_agyo' || kind === 'nio_ungyo') {
      // Heroic Niō temple guardian (Agyō raised fist / Ungyō guarding stance + flowing celestial scarf)
      const isAgyo = kind === 'nio_agyo';
      bodyB.cyl(cx - 0.62 * sc, baseY + (isAgyo ? 2.55 : 2.1) * sc, cz + fz * 0.24 * sc, 0.15 * sc, 0.17 * sc, 0.9 * sc, 6, 0.35 * fz, 0, isAgyo ? 0.55 : 0.35);
      bodyB.cyl(cx + 0.62 * sc, baseY + (isAgyo ? 2.15 : 2.55) * sc, cz + fz * 0.24 * sc, 0.15 * sc, 0.17 * sc, 0.9 * sc, 6, 0.35 * fz, 0, isAgyo ? -0.35 : -0.55);
      // Flowing celestial ribbon (tenne) arching over shoulders
      accentB.torus(cx, baseY + 2.5 * sc, cz - fz * 0.18 * sc, 0.88 * sc, 0.08 * sc, 5, 14, 0.18, 0, 0);
      // Vajra club held in raised hand
      accentB.cyl(cx + (isAgyo ? -0.84 : 0.84) * sc, baseY + 2.9 * sc, cz + fz * 0.34 * sc, 0.07 * sc, 0.07 * sc, 0.85 * sc, 6, 0, 0, isAgyo ? 0.25 : -0.25);
    } else {
      // Tenryū / Kinryū north-side dragon-god guardians (upright robed figures with dragon halo)
      bodyB.cyl(cx - 0.52 * sc, baseY + 2.18 * sc, cz + fz * 0.18 * sc, 0.14 * sc, 0.16 * sc, 0.78 * sc, 6, 0.25 * fz, 0, 0.35);
      bodyB.cyl(cx + 0.52 * sc, baseY + 2.18 * sc, cz + fz * 0.18 * sc, 0.14 * sc, 0.16 * sc, 0.78 * sc, 6, 0.25 * fz, 0, -0.35);
      accentB.torus(cx, baseY + 2.62 * sc, cz - fz * 0.22 * sc, 0.66 * sc, 0.08 * sc, 5, 12, 0, 0, 0);
    }
  }

  // 1. Kaminarimon Gate (雷門) with Giant Barrel Lantern, Irimoya Roof, Fūjin/Raijin + Station + Rickshaw
  function buildSouthLandmarks(group, grad) {
    const roofTileTex = makeRoofTileTexture();
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xc83824, gradientMap: grad });
    const darkRedMat = new THREE.MeshToonMaterial({ color: 0x991b1b, gradientMap: grad });
    const roofMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: roofTileTex, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xeab308, gradientMap: grad });
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xf7f1e3, gradientMap: grad });
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x261a14, gradientMap: grad });
    const bronzePatinaMat = new THREE.MeshToonMaterial({ color: 0x3b5244, gradientMap: grad });
    const bronzeCrimsonMat = new THREE.MeshToonMaterial({ color: 0x5c2e26, gradientMap: grad });
    const creamMat = new THREE.MeshToonMaterial({ color: 0xfef3dc, gradientMap: grad });

    // --- Kaminarimon Gate (z = 30, single-story grand gate with irimoya roof) ---
    const gate = new THREE.Group();
    gate.position.set(KAMINARIMON_POS.x, 0, KAMINARIMON_POS.z);

    const kVerm = createGeoBuilder();
    const kRoof = createGeoBuilder();
    const kWhite = createGeoBuilder();
    const kGold = createGeoBuilder();
    const kDark = createGeoBuilder();
    const kFujin = createGeoBuilder();
    const kRaijin = createGeoBuilder();
    const kStatueAcc = createGeoBuilder();

    // Left (West, Raijin) & Right (East, Fūjin) open vermilion guardian niches + lattice frames
    for (const side of [-1, 1]) {
      const sx = side * 5.6;
      // Stone plinth base under wing
      kDark.box(sx, 0.28, 0, 4.5, 0.56, 3.85);
      // 4 sturdy vermilion corner pillars per bay + center divider pillar
      for (const px of [sx - 2.05, sx + 2.05]) {
        for (const pz of [-1.62, 1.62]) {
          kVerm.cyl(px, 3.35, pz, 0.27, 0.31, 6.2, 10);
          kDark.cyl(px, 0.52, pz, 0.35, 0.39, 0.36, 10); // dark stone pillar footing
          kGold.cyl(px, 5.75, pz, 0.3, 0.3, 0.14, 10);   // gold collar band
        }
      }
      // Solid outer flank wall + inner passage flank wall + white upper frieze
      kVerm.box(sx + side * 2.08, 2.9, 0, 0.36, 4.9, 3.2);
      kVerm.box(sx - side * 2.08, 2.9, 0, 0.36, 4.9, 3.2);
      kWhite.box(sx + side * 2.1, 5.65, 0, 0.42, 0.9, 3.15);
      kWhite.box(sx, 5.65, 1.62, 3.9, 0.85, 0.24);
      kWhite.box(sx, 5.65, -1.62, 3.9, 0.85, 0.24);
      // Central partition wall separating South (Fūjin/Raijin) and North (Tenryū/Kinryū) niches
      kDark.box(sx, 2.85, 0, 3.95, 4.9, 0.36);

      // Low vermilion waist wall (koshi-kabe) + open vermilion lattice bars (kōshi) on South & North niche fronts
      for (const fz of [1.62, -1.62]) {
        kVerm.box(sx, 0.82, fz, 3.95, 0.82, 0.24);
        kVerm.box(sx, 5.05, fz, 4.1, 0.32, 0.28);
        // Side vertical lattice bars framing the open center view of each guardian statue
        for (const lx of [-1.68, -1.4, 1.4, 1.68]) {
          kVerm.box(sx + lx, 2.95, fz, 0.09, 3.9, 0.12);
        }
        // Horizontal lattice rails across side framing
        for (const ly of [1.85, 3.05, 4.25]) {
          kVerm.box(sx - 1.54, ly, fz, 0.65, 0.08, 0.12);
          kVerm.box(sx + 1.54, ly, fz, 0.65, 0.08, 0.12);
        }
      }

      // Preserve exact gameplay boxColliders for Kaminarimon piers
      boxColliders.push({
        minX: sx - 2.35, maxX: sx + 2.35,
        minZ: KAMINARIMON_POS.z - 2.0, maxZ: KAMINARIMON_POS.z + 2.0
      });
    }

    // Guardian statues:
    // South (+Z) East (+5.6): Fūjin (wind god holding wind bag overhead)
    addGuardianStatue(kFujin, kStatueAcc, 5.6, 0.56, 0.82, 1, 'fujin', 1.05);
    // South (+Z) West (-5.6): Raijin (thunder god with ring of taiko drums behind back)
    addGuardianStatue(kRaijin, kStatueAcc, -5.6, 0.56, 0.82, 1, 'raijin', 1.05);
    // North (-Z) back side: Tenryū (east) & Kinryū (west) dragon-god guardians
    addGuardianStatue(kFujin, kStatueAcc, 5.6, 0.56, -0.82, -1, 'dragon', 0.98);
    addGuardianStatue(kRaijin, kStatueAcc, -5.6, 0.56, -0.82, -1, 'dragon', 0.98);

    // Upper gate lintel, tie-beams (nuki), bracket complexes (masugumi), and center lantern beam
    kVerm.box(0, 6.45, 0, 16.4, 0.85, 3.7);
    kVerm.box(0, 5.82, 1.62, 7.2, 0.36, 0.34);
    kVerm.box(0, 5.82, -1.62, 7.2, 0.36, 0.34);
    kGold.box(0, 6.08, 0, 16.0, 0.18, 3.92);
    // Under-eave bracket blocks along front & back
    for (let bx = -7.2; bx <= 7.21; bx += 1.8) {
      for (const bz of [-1.92, 1.92]) {
        kVerm.box(bx, 6.68, bz, 0.42, 0.42, 0.65);
        kDark.box(bx, 6.95, bz * 1.18, 0.52, 0.24, 0.95);
      }
    }

    // Proper Japanese Irimoya Roof (sweeping concave eaves + gable pediments + ridge + onigawara)
    addIrimoyaRoof(kRoof, kWhite, kGold, kDark, {
      yBase: 7.05,
      eaveW: 19.6, eaveD: 7.2,
      gableW: 13.8, gableD: 4.1,
      ridgeW: 14.4,
      hSkirt: 1.55,
      hGable: 2.35,
      cornerLift: 0.48,
      eaveThick: 0.26
    });

    // Hanging iron rod + black lacquer top/bottom caps + gold lotus rims for Giant Chochin Lantern
    // Bottom clearance at y = 2.22m (fully walkable beneath lantern!)
    kDark.cyl(0, 6.18, 0, 0.11, 0.11, 0.72, 8);        // iron hanging rod
    kDark.cyl(0, 5.72, 0, 0.98, 1.18, 0.38, 16);       // black lacquer top cap
    kDark.cyl(0, 2.40, 0, 1.18, 0.94, 0.36, 16);       // black lacquer bottom cap (bottom y = 2.22)
    kGold.torus(0, 5.54, 0, 1.12, 0.08, 6, 18, Math.PI / 2, 0, 0);
    kGold.torus(0, 2.58, 0, 1.12, 0.08, 6, 18, Math.PI / 2, 0, 0);
    kGold.cyl(0, 2.21, 0, 0.68, 0.68, 0.05, 12);       // carved dragon-medallion underside disc

    gate.add(
      new THREE.Mesh(kVerm.build(), vermilionMat),
      new THREE.Mesh(kRoof.build(), roofMat),
      new THREE.Mesh(kWhite.build(), whiteMat),
      new THREE.Mesh(kGold.build(), goldMat),
      new THREE.Mesh(kDark.build(), darkWoodMat),
      new THREE.Mesh(kFujin.build(), bronzePatinaMat),
      new THREE.Mesh(kRaijin.build(), bronzeCrimsonMat),
      new THREE.Mesh(kStatueAcc.build(), creamMat)
    );

    // Giant Barrel Chochin Lantern (diameter 2.86m = ~42% of 6.8m opening, height 3.16m)
    const lanternTex = makeLanternTexture('雷門', '風雷神門');
    const lanternBody = new THREE.Mesh(
      makeChochinGeo(1.43, 1.04, 3.16, 22, 12),
      new THREE.MeshBasicMaterial({ map: lanternTex })
    );
    lanternBody.position.set(0, 4.06, 0);

    // Traditional vertical gold-on-black plaque "風雷神門" mounted above lantern under eaves
    const plaqueTex = makePlaqueTexture('風雷神門', true, '#161210', '#facc15', '#eab308');
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.06, 1.62),
      new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide })
    );
    plaque.position.set(0, 6.18, 2.08);

    gate.add(lanternBody, plaque);
    group.add(gate);

    // --- Asakusa Ginza Line Station Canopy (z = 48.8, behind return pad) ---
    const st = new THREE.Group();
    st.position.set(0, 0, 48.8);
    const stWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.2, 2.2), new THREE.MeshToonMaterial({ color: 0x8c3b2b, gradientMap: grad }));
    stWall.position.y = 2.1;
    const stBand = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.55, 2.4), goldMat);
    stBand.position.y = 3.85;
    const stRoof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.5, 3.4), roofMat);
    stRoof.position.y = 4.45;
    const stSignTex = makeSignTexture('浅草駅 · 銀座線', 'G19 ASAKUSA · 渋谷行き', '#fef3c7', '#b91c1c', '#eab308');
    const stSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.45), new THREE.MeshBasicMaterial({ map: stSignTex, side: THREE.DoubleSide }));
    stSign.position.set(0, 3.05, -1.16);
    stSign.rotation.y = Math.PI;
    st.add(stWall, stBand, stRoof, stSign);
    group.add(st);
    boxColliders.push({ minX: -4.8, maxX: 4.8, minZ: 47.4, maxZ: 50.6 });

    // --- Traditional Rickshaw (人力車) parked near Kaminarimon Plaza (merged by material) ---
    const rick = new THREE.Group();
    rick.position.set(RICKSHAW_POS.x, 0, RICKSHAW_POS.z);
    rick.rotation.y = -0.35;
    const rWood = createGeoBuilder();
    rWood.torus(-0.78, 0.75, 0, 0.75, 0.08, 6, 14, 0, Math.PI / 2, 0);
    rWood.torus(0.78, 0.75, 0, 0.75, 0.08, 6, 14, 0, Math.PI / 2, 0);
    rWood.cyl(-0.42, 0.75, 1.45, 0.04, 0.04, 1.9, 6, Math.PI / 2, 0, 0);
    rWood.cyl(0.42, 0.75, 1.45, 0.04, 0.04, 1.9, 6, Math.PI / 2, 0, 0);
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 1.1), darkRedMat);
    carriage.position.set(0, 1.1, 0);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.9, 0.72), roofMat);
    hood.position.set(0, 1.85, -0.2);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 0.8), creamMat);
    cushion.position.set(0, 1.15, 0.14);
    rick.add(new THREE.Mesh(rWood.build(), darkWoodMat), carriage, hood, cushion);
    group.add(rick);
    colliders.push({ x: RICKSHAW_POS.x, z: RICKSHAW_POS.z, r: 1.55 });
  }

  // 2. Nakamise Shopping Street (8 virtual stalls — low-slung continuous arcade feel, heavily instanced!)
  function buildNakamiseStreet(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const n = ASAKUSA_SHOPS.length;
    const roofTileTex = makeRoofTileTexture();
    const roofMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: roofTileTex, gradientMap: grad });
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xc83824, gradientMap: grad });
    const whiteWallMat = new THREE.MeshToonMaterial({ color: 0xf7f2e7, gradientMap: grad });
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x3b261c, gradientMap: grad });

    // Low 1.5-story white stucco shop volumes (lowered from 5.2m -> 3.85m, extended to 9.4m along Z
    // to tighten gaps into narrow authentic yokocho side alleys while keeping shop colliders intact)
    const wallInst = new THREE.InstancedMesh(new THREE.BoxGeometry(6.4, 3.85, 9.4), whiteWallMat, n);
    // Dark-wood recessed shopfront opening backing + waist wainscot
    const alcoveInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 2.75, 7.6), darkWoodMat, n);
    // Wooden storefront display counters
    const counterInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.92, 7.2), new THREE.MeshToonMaterial({ color: 0x7c4a2d, gradientMap: grad }), n);
    // Split 3-panel Noren curtains per shop (24 panels in 1 draw call!)
    const norenInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.88, 1.85), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), n * 3);
    // Perpendicular hanging side signboards (sode-kanban) projecting into Nakamise street (16 boards, 1 draw call!)
    const sideSignInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.72, 0.12), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), n * 2);
    // Colorful display goods trays/boxes on every shop counter (32 items in 1 draw call!)
    const goodsInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.34, 0.68), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), n * 4);

    // Continuous Nakamise vermilion frame + continuous sloped dark-tiled arcade roof along both sides
    // (bridges overhead at y >= 3.25m over the narrow yokocho alleys so player walkability is preserved!)
    const runLen = 46.2; // z = +22.4 down to z = -23.8
    const runMidZ = -0.7;
    const contRoofB = createGeoBuilder();
    const contVermB = createGeoBuilder();
    for (const side of [-1, 1]) {
      const faceDir = -side; // west (-1) faces +X; east (+1) faces -X
      const cx = side * 9.4;
      const frontX = side * 6.2;
      // Continuous pitched hongawara roof slope + overhanging front eave + top ridge cap
      contRoofB.box(cx + faceDir * 0.42, 4.42, runMidZ, 7.6, 0.42, runLen, 0, 0, faceDir * -0.18);
      contRoofB.box(cx - faceDir * 2.8, 5.18, runMidZ, 0.46, 0.42, runLen); // uniform back ridge
      contRoofB.box(frontX + faceDir * 0.58, 3.68, runMidZ, 1.35, 0.18, runLen, 0, 0, faceDir * -0.14); // deep front eave
      // Continuous upper & lower vermilion fascia beams running the full length of the arcade
      contVermB.box(frontX + faceDir * 0.12, 3.62, runMidZ, 0.28, 0.38, runLen);
      contVermB.box(frontX + faceDir * 0.14, 2.95, runMidZ, 0.22, 0.18, runLen);
    }
    group.add(
      new THREE.Mesh(contRoofB.build(), roofMat),
      new THREE.Mesh(contVermB.build(), vermilionMat)
    );

    // Uniform vermilion structural colonnade posts along every shop frontage (4 posts per shop = 32 posts, 1 draw call!)
    const postInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.12, 3.65, 7), vermilionMat, n * 4);
    const goodsPalette = [0xf59e0b, 0xef4444, 0x22c55e, 0xf472b6, 0xfef08a, 0x38bdf8, 0xe879f9, 0xfb923c];

    ASAKUSA_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);

      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(sh.x, 1.92, sh.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(frontX - faceDir * 0.04, 1.48, sh.z);
      dummy.updateMatrix();
      alcoveInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(frontX + faceDir * 0.36, 0.46, sh.z);
      dummy.updateMatrix();
      counterInst.setMatrixAt(i, dummy.matrix);

      // 3 split noren fabric panels per shopfront
      colTmp.setHex(sh.norenColor);
      for (let p = 0; p < 3; p++) {
        dummy.position.set(frontX + faceDir * 0.34, 2.52, sh.z + (p - 1) * 2.15);
        dummy.updateMatrix();
        norenInst.setMatrixAt(i * 3 + p, dummy.matrix);
        norenInst.setColorAt(i * 3 + p, colTmp);
      }

      // 4 rhythmic vermilion facade posts per shop
      [-4.4, -1.5, 1.5, 4.4].forEach((dz, k) => {
        dummy.position.set(frontX + faceDir * 0.16, 1.82, sh.z + dz);
        dummy.updateMatrix();
        postInst.setMatrixAt(i * 4 + k, dummy.matrix);
      });

      // 2 perpendicular hanging signboards (sode-kanban) projecting under the eaves
      for (let s = 0; s < 2; s++) {
        dummy.position.set(frontX + faceDir * 0.72, 3.05, sh.z + (s === 0 ? -3.1 : 3.1));
        dummy.updateMatrix();
        sideSignInst.setMatrixAt(i * 2 + s, dummy.matrix);
        colTmp.setHex(s === 0 ? sh.norenColor : 0xfef3c7);
        sideSignInst.setColorAt(i * 2 + s, colTmp);
      }

      // 4 colorful display goods boxes arranged along each shop counter
      for (let g = 0; g < 4; g++) {
        dummy.position.set(frontX + faceDir * 0.38, 1.09, sh.z - 2.4 + g * 1.6);
        dummy.scale.set(0.85 + (g % 2) * 0.25, 0.8 + ((i + g) % 3) * 0.25, 0.9 + (g % 2) * 0.2);
        dummy.updateMatrix();
        goodsInst.setMatrixAt(i * 4 + g, dummy.matrix);
        colTmp.setHex(goodsPalette[(i * 3 + g) % goodsPalette.length]);
        goodsInst.setColorAt(i * 4 + g, colTmp);
      }
      dummy.scale.setScalar(1);

      // Storefront canvas signboard (<= 256x128, virtual name only) mounted neatly on upper vermilion fascia
      const sTex = makeSignTexture(sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signFg);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.8, 1.08),
        new THREE.MeshBasicMaterial({ map: sTex })
      );
      sign.position.set(frontX + faceDir * 0.3, 3.42, sh.z);
      sign.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(sign);

      // Preserve exact gameplay boxColliders for Nakamise shops
      boxColliders.push({
        minX: sh.x - sh.w / 2 - 0.7,
        maxX: sh.x + sh.w / 2 + 0.7,
        minZ: sh.z - sh.d / 2 - 0.45,
        maxZ: sh.z + sh.d / 2 + 0.45
      });
    });

    wallInst.instanceMatrix.needsUpdate = true;
    alcoveInst.instanceMatrix.needsUpdate = true;
    counterInst.instanceMatrix.needsUpdate = true;
    norenInst.instanceMatrix.needsUpdate = true;
    if (norenInst.instanceColor) norenInst.instanceColor.needsUpdate = true;
    postInst.instanceMatrix.needsUpdate = true;
    sideSignInst.instanceMatrix.needsUpdate = true;
    if (sideSignInst.instanceColor) sideSignInst.instanceColor.needsUpdate = true;
    goodsInst.instanceMatrix.needsUpdate = true;
    if (goodsInst.instanceColor) goodsInst.instanceColor.needsUpdate = true;
    group.add(wallInst, alcoveInst, counterInst, norenInst, postInst, sideSignInst, goodsInst);

    // Overhead seasonal Nakamise decorations spanning the street (wires + sakura/festive garland clusters)
    const spanZs = [20.5, 14.5, 8.5, 2.5, -3.5, -9.5, -15.5, -21.5];
    const wireInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(11.6, 0.05, 0.05),
      darkWoodMat,
      spanZs.length
    );
    const garlandColors = [0xf9a8d4, 0xfda4af, 0xfef3c7, 0xef4444, 0xfbbf24];
    const clusterPerSpan = 7;
    const garlandInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      spanZs.length * clusterPerSpan
    );
    spanZs.forEach((sz, si) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(0, 4.42, sz);
      dummy.updateMatrix();
      wireInst.setMatrixAt(si, dummy.matrix);

      for (let c = 0; c < clusterPerSpan; c++) {
        const u = (c / (clusterPerSpan - 1)) * 2 - 1; // -1..+1 across street
        const gx = u * 4.6;
        const sag = (1 - u * u) * 0.34;
        dummy.position.set(gx, 4.32 - sag, sz);
        dummy.scale.set(1.15, 0.9, 1.15);
        dummy.updateMatrix();
        garlandInst.setMatrixAt(si * clusterPerSpan + c, dummy.matrix);
        colTmp.setHex(garlandColors[(si + c) % garlandColors.length]);
        garlandInst.setColorAt(si * clusterPerSpan + c, colTmp);
      }
    });
    wireInst.instanceMatrix.needsUpdate = true;
    garlandInst.instanceMatrix.needsUpdate = true;
    if (garlandInst.instanceColor) garlandInst.instanceColor.needsUpdate = true;
    group.add(wireInst, garlandInst);

    // 24 Instanced Vermilion & Gold Chochin Lanterns lining Nakamise eaves (2 draw calls total!)
    const lanternSpots = [];
    for (let z = 22; z >= -22; z -= 4) {
      lanternSpots.push([-5.42, 3.38, z]);
      lanternSpots.push([5.42, 3.38, z]);
    }
    const ln = lanternSpots.length;
    const lBodyInst = new THREE.InstancedMesh(
      makeChochinGeo(0.28, 0.18, 0.68, 10, 6),
      new THREE.MeshBasicMaterial({ color: 0xe11d2a }),
      ln
    );
    const lCapInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.12, 8),
      new THREE.MeshToonMaterial({ color: 0x1c1917, gradientMap: grad }),
      ln * 2
    );
    lanternSpots.forEach(([lx, ly, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, ly, lz);
      dummy.updateMatrix();
      lBodyInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, ly + 0.36, lz);
      dummy.updateMatrix();
      lCapInst.setMatrixAt(i * 2, dummy.matrix);
      dummy.position.set(lx, ly - 0.36, lz);
      dummy.updateMatrix();
      lCapInst.setMatrixAt(i * 2 + 1, dummy.matrix);
    });
    lBodyInst.instanceMatrix.needsUpdate = true;
    lCapInst.instanceMatrix.needsUpdate = true;
    group.add(lBodyInst, lCapInst);
  }

  // 3. Hōzōmon Gate (宝蔵門), Incense Cauldron, Senso-ji Main Hall, Omikuji Stands & Five-Story Pagoda
  function buildTemplePrecinct(group, grad) {
    const dummy = new THREE.Object3D();
    const roofTileTex = makeRoofTileTexture();
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xc83824, gradientMap: grad });
    const roofMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: roofTileTex, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xeab308, gradientMap: grad });
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xf7f1e3, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x9ca3af, gradientMap: grad });
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x2a1c15, gradientMap: grad });
    const bronzeMat = new THREE.MeshToonMaterial({ color: 0x435147, gradientMap: grad });
    const strawMat = new THREE.MeshToonMaterial({ color: 0xd9b86c, gradientMap: grad });
    const creamMat = new THREE.MeshToonMaterial({ color: 0xfef3dc, gradientMap: grad });

    // --- Hōzōmon Two-Story Gate (宝蔵門) at (0, -27.0) ---
    // Placed cleanly between Nakamise north end (z=-23.75) and courtyard/Jokoro (z=-34).
    // Walkable 6.8m center passage; colliders on side bays ONLY.
    const hozo = new THREE.Group();
    hozo.position.set(HOZOMON_POS.x, 0, HOZOMON_POS.z);

    const hVerm = createGeoBuilder();
    const hRoof = createGeoBuilder();
    const hWhite = createGeoBuilder();
    const hGold = createGeoBuilder();
    const hDark = createGeoBuilder();
    const hNio = createGeoBuilder();
    const hNioAcc = createGeoBuilder();
    const hStraw = createGeoBuilder();
    const hStrap = createGeoBuilder();

    // Lower story side bays (x = ±6.2, width 5.4, depth 3.2 -> center opening 6.8m walkable!)
    for (const side of [-1, 1]) {
      const sx = side * 6.2;
      // Stone plinth under bay
      hDark.box(sx, 0.28, 0, 5.45, 0.56, 3.35);
      // 4 sturdy vermilion pillars + footings + gold collars
      for (const px of [sx - 2.48, sx + 2.48]) {
        for (const pz of [-1.42, 1.42]) {
          hVerm.cyl(px, 3.3, pz, 0.28, 0.32, 6.1, 10);
          hDark.cyl(px, 0.52, pz, 0.36, 0.4, 0.34, 10);
          hGold.cyl(px, 5.7, pz, 0.31, 0.31, 0.14, 10);
        }
      }
      // Side flank walls + central divider + white upper frieze
      hVerm.box(sx + side * 2.5, 3.0, 0, 0.36, 5.1, 2.85);
      hVerm.box(sx - side * 2.5, 3.0, 0, 0.36, 5.1, 2.85);
      hDark.box(sx, 2.95, -0.05, 4.9, 5.0, 0.36);
      hWhite.box(sx, 5.65, 1.42, 4.7, 0.78, 0.22);
      hWhite.box(sx, 5.65, -1.42, 4.7, 0.78, 0.22);

      // South bay open vermilion lattice frame for Niō guardian statue
      hVerm.box(sx, 0.85, 1.42, 4.85, 0.82, 0.24);
      hVerm.box(sx, 5.05, 1.42, 4.95, 0.32, 0.26);
      for (const lx of [-2.12, -1.78, 1.78, 2.12]) {
        hVerm.box(sx + lx, 2.95, 1.42, 0.09, 3.9, 0.12);
      }
      for (const ly of [1.85, 3.0, 4.15]) {
        hVerm.box(sx - 1.95, ly, 1.42, 0.76, 0.08, 0.12);
        hVerm.box(sx + 1.95, ly, 1.42, 0.76, 0.08, 0.12);
      }

      // North (back) bay wooden mounting wall & Giant Waraji Straw Sandal (大わらじ, 3.85m tall!)
      hDark.box(sx, 3.0, -1.44, 4.7, 4.95, 0.2);
      // Giant woven golden-straw waraji sole hanging vertically on north face (z = -1.64)
      hStraw.box(sx, 3.15, -1.66, 1.62, 3.45, 0.26);
      hStraw.ellipsoid(sx, 4.82, -1.66, 0.82, 0.42, 0.15, 8, 5); // rounded top toe
      hStraw.ellipsoid(sx, 1.48, -1.66, 0.74, 0.36, 0.15, 8, 5); // rounded heel
      // Raised woven straw rope rim + horizontal weave ribs
      for (let ry = 1.65; ry <= 4.65; ry += 0.42) {
        hStraw.cyl(sx, ry, -1.78, 0.07, 0.07, 1.56, 6, 0, 0, Math.PI / 2);
      }
      // Iconic thick red-and-white braided V-shaped thong straps (hanao) across the sandal
      hStrap.cyl(sx - 0.38, 3.72, -1.86, 0.11, 0.11, 1.72, 7, 0, 0, 0.44);
      hStrap.cyl(sx + 0.38, 3.72, -1.86, 0.11, 0.11, 1.72, 7, 0, 0, -0.44);
      hStrap.cyl(sx, 2.38, -1.86, 0.09, 0.09, 1.48, 6, 0, 0, Math.PI / 2);
      hGold.cyl(sx, 4.46, -1.86, 0.16, 0.16, 0.18, 8, Math.PI / 2, 0, 0); // top binding knot

      // Colliders on Hozomon side bays ONLY (center x = -3.5..+3.5 stays completely open!)
      boxColliders.push({
        minX: sx - 2.8, maxX: sx + 2.8,
        minZ: HOZOMON_POS.z - 1.75, maxZ: HOZOMON_POS.z + 1.75
      });
    }

    // Heroic Niō Guardian Statues (Agyō east, Ungyō west) in south bays
    addGuardianStatue(hNio, hNioAcc, 6.2, 0.56, 0.68, 1, 'nio_agyo', 1.15);
    addGuardianStatue(hNio, hNioAcc, -6.2, 0.56, 0.68, 1, 'nio_ungyo', 1.15);

    // Lower story main lintel + center passage lantern rod/caps + flanking bronze lanterns
    hVerm.box(0, 6.25, 0, 18.2, 0.78, 3.25);
    hGold.box(0, 5.9, 0, 17.8, 0.16, 3.45);
    // Center giant red lantern hanging hardware (bottom clearance y = 2.35m walkable!)
    hDark.cyl(0, 5.95, 0, 0.1, 0.1, 0.65, 8);
    hDark.cyl(0, 5.56, 0, 0.9, 1.08, 0.32, 14);
    hDark.cyl(0, 2.52, 0, 1.08, 0.88, 0.32, 14);
    hGold.torus(0, 5.4, 0, 1.04, 0.07, 6, 16, Math.PI / 2, 0, 0);
    hGold.torus(0, 2.68, 0, 1.04, 0.07, 6, 16, Math.PI / 2, 0, 0);
    // Two flanking bronze lanterns (銅灯籠) hanging on inner passage flanks (bottom y = 2.55m)
    for (const fx of [-2.45, 2.45]) {
      hDark.cyl(fx, 5.4, 0, 0.06, 0.06, 1.4, 6);
      hNio.cyl(fx, 4.05, 0, 0.44, 0.38, 1.25, 6);     // hexagonal patina-bronze lantern body
      hNio.cyl(fx, 4.78, 0, 0.14, 0.62, 0.34, 6);     // lantern pagoda cap
      hNio.cyl(fx, 3.28, 0, 0.52, 0.22, 0.34, 6);     // base pedestal
      hGold.cyl(fx, 4.05, 0, 0.32, 0.32, 0.58, 6);    // warm glowing inner core
    }

    // First-story skirt roof (mokoshi) wrapping all 4 sides (y = 6.55..7.65)
    for (const side of [-1, 1]) {
      hRoof.box(0, 7.12, side * 2.15, 20.6, 0.28, 1.75, side * 0.26, 0, 0);
      hRoof.box(side * 9.5, 7.12, 0, 1.75, 0.28, 5.9, 0, 0, -side * 0.26);
    }
    hDark.box(0, 6.72, 0, 19.6, 0.24, 5.2);

    // Upper story treasury chamber (y = 7.55..10.55) with perimeter vermilion balustrade railing!
    hVerm.box(0, 9.05, 0, 15.6, 3.0, 2.85);
    hWhite.box(0, 10.12, 0, 15.72, 0.68, 2.95);
    // Shuttered dark-wood upper doors across front & back
    for (const dx of [-5.2, -2.6, 0, 2.6, 5.2]) {
      hDark.box(dx, 8.85, 1.46, 1.65, 1.85, 0.12);
      hDark.box(dx, 8.85, -1.46, 1.65, 1.85, 0.12);
    }
    // Perimeter balcony railing / balustrade (kōran) wrapping the upper story (y = 7.6..8.45)
    for (const fz of [-1.98, 1.98]) {
      hVerm.box(0, 8.38, fz, 17.4, 0.14, 0.14);
      hVerm.box(0, 7.98, fz, 17.4, 0.1, 0.1);
      for (let rx = -8.4; rx <= 8.41; rx += 2.1) {
        hVerm.box(rx, 8.02, fz, 0.14, 0.88, 0.14);
        hGold.cyl(rx, 8.54, fz, 0.08, 0.11, 0.18, 6); // gold giboshi finials
      }
    }
    for (const fx of [-8.65, 8.65]) {
      hVerm.box(fx, 8.38, 0, 0.14, 0.14, 4.0);
      hVerm.box(fx, 7.98, 0, 0.1, 0.1, 4.0);
    }
    // Under-eave upper brackets
    for (let bx = -7.2; bx <= 7.21; bx += 1.8) {
      for (const bz of [-1.62, 1.62]) {
        hVerm.box(bx, 10.48, bz, 0.4, 0.4, 0.58);
      }
    }

    // Upper story grand sweeping Irimoya Roof (ridge reaches ~15.4m!)
    addIrimoyaRoof(hRoof, hWhite, hGold, hDark, {
      yBase: 10.68,
      eaveW: 21.4, eaveD: 7.0,
      gableW: 15.2, gableD: 4.0,
      ridgeW: 15.8,
      hSkirt: 1.65,
      hGable: 2.5,
      cornerLift: 0.52,
      eaveThick: 0.28
    });

    hozo.add(
      new THREE.Mesh(hVerm.build(), vermilionMat),
      new THREE.Mesh(hRoof.build(), roofMat),
      new THREE.Mesh(hWhite.build(), whiteMat),
      new THREE.Mesh(hGold.build(), goldMat),
      new THREE.Mesh(hDark.build(), darkWoodMat),
      new THREE.Mesh(hNio.build(), bronzeMat),
      new THREE.Mesh(hNioAcc.build(), creamMat),
      new THREE.Mesh(hStraw.build(), strawMat),
      new THREE.Mesh(hStrap.build(), vermilionMat)
    );

    // Giant Center Red Chochin Lantern ("小舟町" Kobunacho) + "浅草寺" Upper Plaque
    const hozoLanternTex = makeLanternTexture('小舟町', '宝蔵門');
    const hozoLantern = new THREE.Mesh(
      makeChochinGeo(1.32, 0.94, 2.86, 20, 12),
      new THREE.MeshBasicMaterial({ map: hozoLanternTex })
    );
    hozoLantern.position.set(0, 4.04, 0);

    const hozoPlaqueTex = makePlaqueTexture('浅草寺', true, '#161210', '#facc15', '#eab308');
    const hozoPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.95),
      new THREE.MeshBasicMaterial({ map: hozoPlaqueTex, side: THREE.DoubleSide })
    );
    hozoPlaque.position.set(0, 9.55, 1.66);

    hozo.add(hozoLantern, hozoPlaque);
    group.add(hozo);

    // --- Incense Cauldron (常香炉, Jōkōro) at (0, -34) (merged into 2 meshes) ---
    const jokoro = new THREE.Group();
    jokoro.position.set(JOKORO_POS.x, 0, JOKORO_POS.z);
    const jBody = createGeoBuilder();
    const jGold = createGeoBuilder();
    jBody.cyl(0, 0.24, 0, 1.48, 1.62, 0.48, 8);        // octagonal stone base
    jBody.cyl(0, 0.56, 0, 1.28, 1.42, 0.22, 8);        // upper pedestal lip
    jBody.cyl(0, 1.12, 0, 1.18, 0.86, 0.96, 12);       // bronze incense cauldron bowl
    jBody.cyl(0, 1.54, 0, 1.02, 1.02, 0.08, 12);       // ash bed top
    // Twin decorative side lion handles
    jGold.torus(-1.24, 1.18, 0, 0.22, 0.06, 6, 10, 0, 0, 0);
    jGold.torus(1.24, 1.18, 0, 0.22, 0.06, 6, 10, 0, 0, 0);
    jGold.torus(0, 1.58, 0, 1.15, 0.09, 6, 16, Math.PI / 2, 0, 0);
    jGold.cyl(0, 1.62, 0, 0.05, 0.05, 0.32, 6);        // smoking incense bundle hint
    jokoro.add(
      new THREE.Mesh(jBody.build(), bronzeMat),
      new THREE.Mesh(jGold.build(), goldMat)
    );
    group.add(jokoro);
    colliders.push({ x: JOKORO_POS.x, z: JOKORO_POS.z, r: 1.75 });

    // --- Senso-ji Main Hall (浅草寺 本堂 / Kannondo) at (0, -52) ---
    const hall = new THREE.Group();
    hall.position.set(SENSOJI_POS.x, 0, SENSOJI_POS.z);

    const mStone = createGeoBuilder();
    const mVerm = createGeoBuilder();
    const mRoof = createGeoBuilder();
    const mDark = createGeoBuilder();
    const mWhite = createGeoBuilder();
    const mGold = createGeoBuilder();

    // Raised stone foundation plinth + wide 6-step center stone stairs with stepped side cheeks
    mStone.box(0, 0.85, -0.3, 24.4, 1.7, 10.6);
    for (let st = 0; st < 6; st++) {
      const sy = 0.14 + st * 0.28;
      const sz = 6.72 - st * 0.36;
      const sd = 0.42 + (5 - st) * 0.36;
      mStone.box(0, sy, sz - sd * 0.5 + 0.21, 8.2, 0.28, sd);
    }
    // Wide stair side rail walls (cheek walls) + vermilion handrails + gold giboshi finials
    for (const sx of [-4.25, 4.25]) {
      mStone.box(sx, 0.92, 5.72, 0.42, 1.55, 2.35, 0.52, 0, 0);
      mVerm.box(sx, 1.58, 5.72, 0.24, 0.18, 2.45, 0.52, 0, 0);
      mVerm.cyl(sx, 1.05, 6.78, 0.16, 0.18, 1.15, 8);
      mGold.cyl(sx, 1.72, 6.78, 0.12, 0.15, 0.26, 8);  // bottom giboshi
      mVerm.cyl(sx, 2.22, 4.78, 0.16, 0.18, 1.05, 8);
      mGold.cyl(sx, 2.82, 4.78, 0.12, 0.15, 0.26, 8);  // top giboshi
    }

    // Veranda balustrade railing (kōran) flanking both sides of the central staircase
    for (const side of [-1, 1]) {
      const bx = side * 8.15;
      mVerm.box(bx, 2.45, 4.82, 7.6, 0.14, 0.14);
      mVerm.box(bx, 2.08, 4.82, 7.6, 0.1, 0.1);
      for (let px = 4.6; px <= 11.8; px += 1.8) {
        mVerm.box(side * px, 2.12, 4.82, 0.14, 0.82, 0.14);
        mGold.cyl(side * px, 2.6, 4.82, 0.08, 0.1, 0.18, 6);
      }
    }

    // Main Hall vermilion sanctuary walls + white upper frieze + 8 stately front pillars + brackets
    mVerm.box(0, 4.95, -0.6, 21.4, 6.5, 8.2);
    mWhite.box(0, 7.65, -0.6, 21.6, 1.05, 8.36);
    mGold.box(0, 7.12, -0.6, 21.7, 0.18, 8.48);

    const pillarXs = [-9.6, -6.9, -4.2, -1.65, 1.65, 4.2, 6.9, 9.6];
    pillarXs.forEach((px) => {
      mVerm.cyl(px, 4.95, 4.18, 0.3, 0.34, 6.5, 10);
      mStone.cyl(px, 1.85, 4.18, 0.4, 0.44, 0.3, 10);
      mGold.cyl(px, 7.52, 4.18, 0.34, 0.34, 0.16, 10);
      mVerm.box(px, 8.12, 4.35, 0.48, 0.52, 0.85);
    });
    // Heavy upper front lintel & cornice beam
    mVerm.box(0, 7.95, 4.18, 22.0, 0.65, 0.72);
    mGold.box(0, 7.62, 4.28, 21.4, 0.14, 0.56);

    // Dark-wood lattice doors (kōshido) across front bays + warm gold sanctuary inner frame
    for (const dx of [-8.25, -5.55, -2.9, 0, 2.9, 5.55, 8.25]) {
      const dw = dx === 0 ? 2.6 : 2.1;
      mDark.box(dx, 4.15, 3.55, dw, 4.4, 0.2);
      // Vertical & horizontal lattice mullions
      for (let lx = -dw * 0.36; lx <= dw * 0.36 + 0.01; lx += dw * 0.24) {
        mVerm.box(dx + lx, 4.15, 3.68, 0.07, 4.3, 0.08);
      }
      for (const ly of [2.8, 3.7, 4.6, 5.5]) {
        mVerm.box(dx, ly, 3.68, dw - 0.12, 0.07, 0.08);
      }
    }
    // Warm golden sanctuary altar trim inside central opening
    mGold.box(0, 4.3, 3.62, 2.15, 3.4, 0.06);

    // Slatted wooden Saisen offering box (賽銭箱) at top of center stairs
    mDark.box(0, 2.32, 4.38, 4.5, 1.12, 1.22);
    for (let sx = -1.9; sx <= 1.91; sx += 0.48) {
      mDark.box(sx, 2.92, 4.38, 0.12, 0.1, 1.14);
    }
    mGold.box(0, 2.86, 4.98, 4.56, 0.14, 0.1);
    mGold.box(-2.22, 2.32, 4.98, 0.14, 1.14, 0.14);
    mGold.box(2.22, 2.32, 4.98, 0.14, 1.14, 0.14);

    // Hanging bronze/gold temple lanterns (tsuri-dōrō) under front eaves + center red lantern caps
    for (const lx of [-8.25, -5.55, 5.55, 8.25]) {
      mDark.cyl(lx, 7.15, 4.35, 0.05, 0.05, 1.5, 6);
      mGold.cyl(lx, 6.1, 4.35, 0.36, 0.3, 0.85, 6);
      mDark.cyl(lx, 6.62, 4.35, 0.12, 0.5, 0.26, 6);
    }
    // Center hanging red lantern rod & black caps
    mDark.cyl(0, 7.52, 4.35, 0.08, 0.08, 0.65, 6);
    mDark.cyl(0, 7.12, 4.35, 0.65, 0.78, 0.26, 12);
    mDark.cyl(0, 4.92, 4.35, 0.78, 0.62, 0.26, 12);
    mGold.torus(0, 6.98, 4.35, 0.74, 0.06, 6, 14, Math.PI / 2, 0, 0);
    mGold.torus(0, 5.06, 4.35, 0.74, 0.06, 6, 14, Math.PI / 2, 0, 0);

    // Massive Sweeping Irimoya Roof (replaces pyramid cone!)
    addIrimoyaRoof(mRoof, mWhite, mGold, mDark, {
      yBase: 8.32,
      zOff: -0.15,
      eaveW: 28.4, eaveD: 14.8,
      gableW: 20.8, gableD: 8.4,
      ridgeW: 21.6,
      hSkirt: 2.35,
      hGable: 4.25,
      cornerLift: 0.62,
      eaveThick: 0.32
    });

    const hallLanternTex = makeLanternTexture('志ん橋', '浅草寺');
    const hallLantern = new THREE.Mesh(
      makeChochinGeo(0.95, 0.68, 2.02, 16, 10),
      new THREE.MeshBasicMaterial({ map: hallLanternTex })
    );
    hallLantern.position.set(0, 6.02, 4.35);

    const hallSignTex = makePlaqueTexture('浅草寺 本堂', false, '#161210', '#facc15', '#eab308');
    const hallSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 1.08),
      new THREE.MeshBasicMaterial({ map: hallSignTex, side: THREE.DoubleSide })
    );
    hallSign.position.set(0, 7.68, 4.65);

    hall.add(
      new THREE.Mesh(mStone.build(), stoneMat),
      new THREE.Mesh(mVerm.build(), vermilionMat),
      new THREE.Mesh(mRoof.build(), roofMat),
      new THREE.Mesh(mDark.build(), darkWoodMat),
      new THREE.Mesh(mWhite.build(), whiteMat),
      new THREE.Mesh(mGold.build(), goldMat),
      hallLantern,
      hallSign
    );
    group.add(hall);
    boxColliders.push({
      minX: SENSOJI_POS.x - 12.2, maxX: SENSOJI_POS.x + 12.2,
      minZ: SENSOJI_POS.z - 6.0, maxZ: SENSOJI_POS.z + 6.8
    });

    // --- Flanking Omikuji (おみくじ) Fortune Stands beside the courtyard (3 baked meshes total!) ---
    const omiVerm = createGeoBuilder();
    const omiRoof = createGeoBuilder();
    const omiPaper = createGeoBuilder();
    const omiSpots = [
      { x: 12.6, z: -42.5, yaw: -Math.PI * 0.5 },
      { x: -11.4, z: -39.5, yaw: Math.PI * 0.5 }
    ];
    omiSpots.forEach(({ x, z, yaw }) => {
      const dir = yaw < 0 ? -1 : 1; // faces inward toward courtyard center
      // Vermilion canopy frame + wooden fortune-slip drawer chest (hikidashi)
      omiVerm.box(x, 0.62, z, 1.35, 1.24, 3.2);
      for (const dz of [-1.45, 1.45]) {
        omiVerm.cyl(x - 0.52, 1.5, z + dz, 0.08, 0.09, 3.0, 6);
        omiVerm.cyl(x + 0.52, 1.5, z + dz, 0.08, 0.09, 3.0, 6);
      }
      // Small dark-tiled canopy roof
      omiRoof.box(x, 3.05, z, 2.05, 0.28, 3.85, 0, 0, dir * -0.14);
      omiRoof.box(x, 3.28, z, 0.24, 0.22, 3.9);
      // Tied-paper fortune rack (omikuji-musubidokoro) standing right beside stall
      const rx = x + dir * 0.1;
      const rz = z + 2.35;
      omiVerm.cyl(rx, 0.95, rz - 0.65, 0.05, 0.05, 1.9, 6);
      omiVerm.cyl(rx, 0.95, rz + 0.65, 0.05, 0.05, 1.9, 6);
      for (const wy of [0.85, 1.25, 1.65]) {
        omiPaper.box(rx, wy, rz, 0.14, 0.24, 1.22); // rows of folded white fortune papers
      }
      // Fortune slip drawer face panels
      omiPaper.box(x + dir * 0.69, 0.72, z, 0.05, 0.76, 2.7);
    });
    group.add(
      new THREE.Mesh(omiVerm.build(), vermilionMat),
      new THREE.Mesh(omiRoof.build(), roofMat),
      new THREE.Mesh(omiPaper.build(), whiteMat)
    );

    // --- Five-Story Pagoda (五重塔) at (-17.5, -42) — instanced 5 tiers + balustrades + ornate Sōrin ---
    const pag = new THREE.Group();
    pag.position.set(PAGODA_POS.x, 0, PAGODA_POS.z);
    // Double-tiered stone foundation plinth
    const pBaseB = createGeoBuilder();
    pBaseB.box(0, 0.42, 0, 7.6, 0.84, 7.6);
    pBaseB.box(0, 1.02, 0, 6.4, 0.38, 6.4);
    const pPlinth = new THREE.Mesh(pBaseB.build(), stoneMat);

    const tierCoreInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), vermilionMat, 5);
    const tierRailInst = new THREE.InstancedMesh(makePagodaRailGeo(), vermilionMat, 5);
    const tierRoofInst = new THREE.InstancedMesh(makePagodaRoofGeo(), roofMat, 5);
    const tierTrimInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.34, 1), whiteMat, 5);
    for (let t = 0; t < 5; t++) {
      const yBase = 1.22 + t * 3.18;
      const coreW = 4.55 - t * 0.44;
      const railW = coreW + 0.72;
      const roofW = 7.4 - t * 0.68;

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(0, yBase + 1.32, 0);
      dummy.scale.set(coreW, 2.64, coreW);
      dummy.updateMatrix();
      tierCoreInst.setMatrixAt(t, dummy.matrix);

      // Perimeter vermilion balustrade railing wrapping each tier
      dummy.position.set(0, yBase + 0.04, 0);
      dummy.scale.set(railW, 1.2, railW);
      dummy.updateMatrix();
      tierRailInst.setMatrixAt(t, dummy.matrix);

      // White/gold under-eave bracket frieze
      dummy.position.set(0, yBase + 2.52, 0);
      dummy.scale.set(coreW + 0.42, 1, coreW + 0.42);
      dummy.updateMatrix();
      tierTrimInst.setMatrixAt(t, dummy.matrix);

      // Curved concave upturned pagoda roof per tier
      dummy.position.set(0, yBase + 2.64, 0);
      dummy.scale.set(roofW, 1.05, roofW);
      dummy.updateMatrix();
      tierRoofInst.setMatrixAt(t, dummy.matrix);
    }
    tierCoreInst.instanceMatrix.needsUpdate = true;
    tierRailInst.instanceMatrix.needsUpdate = true;
    tierRoofInst.instanceMatrix.needsUpdate = true;
    tierTrimInst.instanceMatrix.needsUpdate = true;

    // Top curved roof cap + ornate golden Sōrin spire (with 9 kurin rings + suien + sacred jewel!)
    const topCap = new THREE.Mesh(makePagodaRoofGeo(), roofMat);
    topCap.position.set(0, 17.12, 0);
    topCap.scale.set(3.85, 2.15, 3.85);

    const sorinB = createGeoBuilder();
    sorinB.box(0, 19.15, 0, 0.95, 0.42, 0.95);          // roban square base
    sorinB.ellipsoid(0, 19.45, 0, 0.45, 0.25, 0.45, 8, 5); // fukubachi inverted bowl
    sorinB.cyl(0, 22.15, 0, 0.09, 0.19, 5.4, 8);         // central golden shaft
    // 9 traditional stacked golden Sōrin rings (kurin)
    for (let r = 0; r < 9; r++) {
      const ry = 19.95 + r * 0.36;
      const rr = 0.44 - r * 0.015;
      sorinB.torus(0, ry, 0, rr, 0.075, 6, 12, Math.PI / 2, 0, 0);
    }
    // Water-flame filigree (suien) + sacred jewel (hōju) finial at summit (~25.2m)
    sorinB.box(0, 23.85, 0, 0.82, 0.72, 0.1);
    sorinB.box(0, 23.85, 0, 0.1, 0.72, 0.82);
    sorinB.ellipsoid(0, 24.85, 0, 0.24, 0.36, 0.24, 8, 6);
    const sorin = new THREE.Mesh(sorinB.build(), goldMat);

    pag.add(pPlinth, tierCoreInst, tierRailInst, tierTrimInst, tierRoofInst, topCap, sorin);
    group.add(pag);
    boxColliders.push({
      minX: PAGODA_POS.x - 4.0, maxX: PAGODA_POS.x + 4.0,
      minZ: PAGODA_POS.z - 4.0, maxZ: PAGODA_POS.z + 4.0
    });
  }

  // 4. Sumida Riverbank, Vermilion Bridge (Azumabashi), Trees/Lamps & Distant Tokyo Skytree
  function buildRiverbankAndSkytree(group, grad) {
    const dummy = new THREE.Object3D();
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xd6362c, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0xa8a29e, gradientMap: grad });
    const railMat = new THREE.MeshToonMaterial({ color: 0x44403c, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xfacc15, gradientMap: grad });

    // --- Riverbank Parapet Posts (instanced, 2 draw calls) ---
    const postCount = 19;
    const paraPosts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 1.1, 0.32), stoneMat, postCount);
    const paraRail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 84), railMat);
    paraRail.position.set(26.8, 0.96, 0);
    for (let i = 0; i < postCount; i++) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(26.8, 0.55, -40 + i * 4.5);
      dummy.updateMatrix();
      paraPosts.setMatrixAt(i, dummy.matrix);
    }
    paraPosts.instanceMatrix.needsUpdate = true;
    group.add(paraPosts, paraRail);

    // --- Sumida River Shimmering Water Glints (1 instanced draw call) ---
    const glintInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(3.2, 0.45),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.48, side: THREE.DoubleSide }),
      14
    );
    for (let i = 0; i < 14; i++) {
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(32 + (i % 3) * 5.5, 0.08, -46 + i * 7.2);
      dummy.updateMatrix();
      glintInst.setMatrixAt(i, dummy.matrix);
    }
    glintInst.instanceMatrix.needsUpdate = true;
    group.add(glintInst);

    // --- Vermilion Arched Bridge across Sumida River (Azumabashi — baked into 2 draw calls!) ---
    const bridge = new THREE.Group();
    bridge.position.set(BRIDGE_POS.x, 0, BRIDGE_POS.z);
    const brStone = createGeoBuilder();
    const brVerm = createGeoBuilder();
    brStone.box(0, 1.4, 0, 24.0, 0.85, 6.2);
    brStone.box(-9.6, 0.6, 0, 1.8, 2.4, 6.6);
    brStone.box(9.6, 0.6, 0, 1.8, 2.4, 6.6);
    for (const sz of [-2.95, 2.95]) {
      brVerm.box(0, 2.25, sz, 24.0, 0.9, 0.28);
      // Segmented vermilion steel arch rib + vertical suspender struts
      const segs = 14;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI;
        const a1 = ((i + 1) / segs) * Math.PI;
        const x0 = -Math.cos(a0) * 9.6, y0 = 1.65 + Math.sin(a0) * 7.8;
        const x1 = -Math.cos(a1) * 9.6, y1 = 1.65 + Math.sin(a1) * 7.8;
        const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
        const len = Math.hypot(x1 - x0, y1 - y0) + 0.16;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        brVerm.box(mx, my, sz, len, 0.52, 0.44, 0, 0, ang);
        if (i > 0 && i < segs) {
          const sh = Math.max(0.4, y0 - 1.8);
          brVerm.box(x0, 1.8 + sh * 0.5, sz, 0.18, sh, 0.18);
        }
      }
    }
    // Overhead vermilion portal bracing tying the two arches together
    for (const bx of [-4.2, 0, 4.2]) {
      const by = 1.65 + Math.sqrt(Math.max(0, 1 - (bx / 9.6) * (bx / 9.6))) * 7.8;
      brVerm.box(bx, by, 0, 0.34, 0.34, 5.9);
    }
    bridge.add(
      new THREE.Mesh(brStone.build(), stoneMat),
      new THREE.Mesh(brVerm.build(), vermilionMat)
    );
    group.add(bridge);

    // --- Distant Tokyo Skytree Silhouette across the river (66, -18, baked into 4 draw calls!) ---
    const tree = new THREE.Group();
    tree.position.set(SKYTREE_POS.x, 0, SKYTREE_POS.z);
    const skySilverMat = new THREE.MeshToonMaterial({ color: 0xdce6f2, gradientMap: grad });
    const skySteelMat = new THREE.MeshToonMaterial({ color: 0x94a3b8, gradientMap: grad });
    const skyGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const skSilver = createGeoBuilder();
    const skSteel = createGeoBuilder();
    skSilver.cyl(0, 6, 0, 2.6, 4.8, 12, 3);
    skSilver.cyl(0, 22, 0, 1.55, 2.7, 22, 12);
    skSilver.cyl(0, 40.5, 0, 1.0, 1.5, 11, 12);
    skSilver.cyl(0, 54.0, 0, 0.14, 0.72, 13.5, 10);
    skSteel.cyl(0, 33.5, 0, 2.9, 2.55, 3.4, 16);
    skSteel.cyl(0, 46.5, 0, 1.85, 1.65, 2.2, 16);
    const skGlow = createGeoBuilder();
    skGlow.torus(0, 33.6, 0, 2.85, 0.22, 6, 18, Math.PI / 2, 0, 0);
    skGlow.torus(0, 46.5, 0, 1.82, 0.16, 6, 16, Math.PI / 2, 0, 0);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    beacon.position.y = 60.9;
    tree.add(
      new THREE.Mesh(skSilver.build(), skySilverMat),
      new THREE.Mesh(skSteel.build(), skySteelMat),
      new THREE.Mesh(skGlow.build(), skyGlowMat),
      beacon
    );
    group.add(tree);

    // --- Instanced Riverbank & Temple Trees (22 trees in 3 draw calls!) ---
    const treeSpots = [
      // Sumida riverbank weeping willows & cherry trees
      [23.8, 30, 1.15], [23.8, 19, 1.2], [23.8, -5, 1.2], [23.8, -16, 1.15], [23.8, -28, 1.2],
      [18.2, 34, 1.05], [18.2, -26, 1.1],
      // West temple garden pines & maples
      [-22, 36, 1.2], [-21, 22, 1.15], [-22, 8, 1.15], [-21, -6, 1.2], [-22, -20, 1.2],
      [-24, -34, 1.3], [-24, -48, 1.35], [-16, -54, 1.3],
      // North backdrop pines behind Senso-ji
      [-8, -60, 1.35], [0, -61, 1.4], [8, -60, 1.35], [16, -56, 1.3],
      // South plaza framing trees
      [-15, 42, 1.1], [15, 42, 1.1], [16, -38, 1.2]
    ];
    const tn = treeSpots.length;
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.36, 3.2, 7),
      new THREE.MeshToonMaterial({ color: 0x5c3d2e, gradientMap: grad }),
      tn
    );
    const foliageLow = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.9, 0),
      new THREE.MeshToonMaterial({ color: 0x3b7a57, gradientMap: grad }),
      tn
    );
    const foliageTop = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.35, 0),
      new THREE.MeshToonMaterial({ color: 0x5da271, gradientMap: grad }),
      tn
    );
    treeSpots.forEach(([x, z, sc], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(sc);
      dummy.position.set(x, 1.6 * sc, z);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 3.8 * sc, z);
      dummy.updateMatrix();
      foliageLow.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 5.2 * sc, z);
      dummy.updateMatrix();
      foliageTop.setMatrixAt(i, dummy.matrix);

      if (x >= PLAY_MIN_X - 1 && x <= PLAY_MAX_X + 1 && z >= PLAY_MIN_Z - 1 && z <= PLAY_MAX_Z + 1) {
        colliders.push({ x, z, r: 0.95 * sc });
      }
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    foliageLow.instanceMatrix.needsUpdate = true;
    foliageTop.instanceMatrix.needsUpdate = true;
    group.add(trunkInst, foliageLow, foliageTop);

    // --- Instanced Traditional Street Lamps & Riverbank Benches (4 draw calls) ---
    // Note: Hozomon flanking lamps sit cleanly outside the gate wings at x = ±10.4
    const lampSpots = [
      [-6.0, 38], [6.0, 38], [-6.0, 26], [6.0, 26],
      [-10.4, -27], [10.4, -27], [17.5, 16], [17.5, -2],
      [24.2, 12], [24.2, -10], [24.2, -22], [14.5, -36],
      // Cycle 359 (G3 edge props): west temple-garden walkway had no lamps
      [-14, 8], [-14, -22]
    ];
    const lampPoleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.08, 0.11, 3.8, 7),
      railMat,
      lampSpots.length
    );
    const lampGlowInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.42, 0.52, 0.42),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      lampSpots.length
    );
    lampSpots.forEach(([lx, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 1.9, lz);
      dummy.updateMatrix();
      lampPoleInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 3.95, lz);
      dummy.updateMatrix();
      lampGlowInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.38 });
    });
    lampPoleInst.instanceMatrix.needsUpdate = true;
    lampGlowInst.instanceMatrix.needsUpdate = true;
    group.add(lampPoleInst, lampGlowInst);

    const benchSpots = [
      [22.5, 24, -Math.PI / 2], [22.5, -12, -Math.PI / 2],
      [-11.5, -30, 0], [11.5, -30, 0],
      // Cycle 359 (G3 edge props): garden benches + south plaza corners
      [-14, 18, 0], [-14, -14, 0], [-19, 44, 0], [20, 45, 0]
    ];
    const benchSeatInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.1, 0.16, 0.72),
      new THREE.MeshToonMaterial({ color: 0xb91c1c, gradientMap: grad }),
      benchSpots.length
    );
    const benchBaseInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.75, 0.45, 0.56),
      railMat,
      benchSpots.length
    );
    benchSpots.forEach(([bx, bz, yaw], i) => {
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(bx, 0.5, bz);
      dummy.updateMatrix();
      benchSeatInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(bx, 0.22, bz);
      dummy.updateMatrix();
      benchBaseInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: bx, z: bz, r: 0.95 });
    });
    benchSeatInst.instanceMatrix.needsUpdate = true;
    benchBaseInst.instanceMatrix.needsUpdate = true;
    group.add(benchSeatInst, benchBaseInst);
  }

  // Cycle 371 (user feedback): Asakusa playable width was only x -26..26
  // with the Sumida river locking the east side, so the west expands to
  // x -56: Denpoin-dori lane (x -46..-38, z -32..40) toward the Rokku
  // amusement quarter — rakugo theatre, mini ferris wheel, carousel,
  // food stalls and lantern rows, all virtual names, merged builders +
  // instancing keep added draw calls within the <=150 zone budget.
  function buildDenpoinDistrict(group, grad) {
    const dummy = new THREE.Object3D();
    const wallCream = createGeoBuilder();
    const wallSand = createGeoBuilder();
    const wallRose = createGeoBuilder();
    const vermB = createGeoBuilder();
    const whiteB = createGeoBuilder();
    const glassB = createGeoBuilder();
    const darkB = createGeoBuilder();
    const goldB = createGeoBuilder();
    const greenB = createGeoBuilder();
    const pinkB = createGeoBuilder();
    const walls = [wallCream, wallSand, wallRose];

    // Shopfront rows: east row faces west (-x), west row faces east.
    // East z=-30 slot stays open as the north connector plaza.
    const rows = [];
    for (let i = 0; i < 6; i++) rows.push({ x: -34.5, z: 30 - i * 10, face: -1, h: 6.4 + (i % 3) * 0.8 });
    for (const z of [25, 15, -25]) rows.push({ x: -49.5, z, face: 1, h: 6.8 });
    rows.forEach((r, idx) => {
      const wb = walls[idx % walls.length];
      const frontX = r.x + r.face * 3.4;
      wb.box(r.x, r.h * 0.5, r.z, 6.8, r.h, 9.2);
      vermB.box(r.x, r.h + 0.22, r.z, 7.0, 0.44, 9.4); // vermilion roof band
      darkB.box(r.x, r.h + 0.62, r.z, 5.6, 0.36, 7.6); // tiled roof cap
      whiteB.box(frontX + r.face * 0.05, 3.4, r.z, 0.16, 0.2, 9.0);
      glassB.box(frontX + r.face * 0.06, 1.5, r.z - 1.6, 0.12, 2.7, 4.6);
      darkB.box(frontX + r.face * 0.06, 1.35, r.z + 2.2, 0.12, 2.7, 1.5);
      vermB.box(frontX + r.face * 0.75, 3.05, r.z - 1.2, 1.6, 0.12, 6.4, 0, 0, r.face * -0.22); // awning
      for (const wy of [4.6, 6.0]) {
        if (wy > r.h - 0.8) continue;
        for (const wz of [-2.8, 0, 2.8]) {
          glassB.box(frontX + r.face * 0.06, wy, r.z + wz, 0.12, 1.1, 1.5);
          whiteB.box(frontX + r.face * 0.03, wy - 0.62, r.z + wz, 0.1, 0.12, 1.7);
        }
      }
      boxColliders.push({ minX: r.x - 3.4, maxX: r.x + 3.4, minZ: r.z - 4.6, maxZ: r.z + 4.6 });
    });

    // Rakugo theatre dressing on the east row z=10 building: noren
    // curtain strips, gold trim and a lantern pair flanking the door.
    for (let i = 0; i < 5; i++) {
      vermB.box(-38.05, 2.45, 7.6 + i * 1.2, 0.14, 1.5, 1.05);
    }
    goldB.box(-38.1, 3.35, 10, 0.18, 0.3, 6.4);
    for (const lz of [6.2, 13.8]) {
      darkB.cyl(-37.6, 1.1, lz, 0.09, 0.11, 2.2, 6);
      pinkB.ellipsoid(-37.6, 2.55, lz, 0.42, 0.55, 0.42, 9, 7);
      colliders.push({ x: -37.6, z: lz, r: 0.4 });
    }

    // Mini ferris wheel silhouette (west plaza, z=3): torus rim in the
    // YZ plane facing the lane, spokes, gondolas and support legs.
    const fw = { x: -50.6, y: 6.4, z: 3, R: 4.6 };
    pinkB.torus(fw.x, fw.y, fw.z, fw.R, 0.16, 6, 28, 0, Math.PI / 2, 0);
    goldB.torus(fw.x, fw.y, fw.z, fw.R * 0.62, 0.09, 5, 22, 0, Math.PI / 2, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const gy = fw.y + Math.sin(a) * fw.R;
      const gz = fw.z + Math.cos(a) * fw.R;
      whiteB.box(fw.x, (fw.y + gy) / 2, (fw.z + gz) / 2, 0.12, fw.R, 0.12, a + Math.PI / 2, 0, 0);
      const gb = [vermB, goldB, greenB, pinkB][i % 4];
      gb.ellipsoid(fw.x, gy - 0.55, gz, 0.55, 0.62, 0.55, 8, 6);
      darkB.box(fw.x, gy - 0.05, gz, 0.1, 0.5, 0.1);
    }
    whiteB.cyl(fw.x, fw.y, fw.z, 0.5, 0.5, 0.7, 10, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      darkB.box(fw.x, 3.0, fw.z + s * 1.9, 0.34, 6.6, 0.34, s * 0.3, 0, 0);
    }
    vermB.box(fw.x + 1.8, 0.9, fw.z, 2.2, 1.8, 3.2); // ticket booth
    whiteB.box(fw.x + 1.8, 2.0, fw.z, 2.6, 0.22, 3.6);
    boxColliders.push({ minX: fw.x - 1.2, maxX: fw.x + 3.0, minZ: fw.z - 3.4, maxZ: fw.z + 3.4 });

    // Carousel (west plaza, z=-13): cone roof, platform, poles, horses.
    const ca = { x: -49.8, z: -13 };
    pinkB.cyl(ca.x, 4.6, ca.z, 0.25, 3.9, 1.7, 14);
    goldB.ellipsoid(ca.x, 5.75, ca.z, 0.42, 0.42, 0.42, 8, 6);
    whiteB.cyl(ca.x, 3.55, ca.z, 3.55, 3.55, 0.35, 14);
    vermB.cyl(ca.x, 0.28, ca.z, 3.6, 3.8, 0.56, 14);
    darkB.cyl(ca.x, 1.9, ca.z, 0.55, 0.7, 3.2, 10);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const hx = ca.x + Math.cos(a) * 2.7;
      const hz = ca.z + Math.sin(a) * 2.7;
      goldB.cyl(hx, 2.0, hz, 0.05, 0.05, 2.9, 5);
      const hb = [whiteB, pinkB, greenB, goldB][i % 4];
      hb.ellipsoid(hx, 1.45 + (i % 2) * 0.35, hz, 0.62, 0.42, 0.34, 8, 6);
      hb.ellipsoid(hx + Math.cos(a + 1.57) * 0.55, 1.85 + (i % 2) * 0.35, hz + Math.sin(a + 1.57) * 0.55, 0.26, 0.3, 0.24, 7, 5);
    }
    colliders.push({ x: ca.x, z: ca.z, r: 3.9 });

    // Food stalls (yatai) along both lane edges and the connectors.
    const stallSpots = [
      [-37.3, 24, -1], [-37.3, -4, -1], [-37.3, -18, -1],
      [-46.7, 33, 1], [-46.7, -21, 1], [-46.7, 8.5, 1]
    ];
    for (const [sx, sz, face] of stallSpots) {
      darkB.box(sx, 0.95, sz, 1.5, 1.9, 2.6);
      vermB.box(sx + face * 0.35, 2.35, sz, 2.3, 0.14, 3.0, 0, 0, face * -0.18);
      goldB.box(sx + face * 0.78, 1.25, sz, 0.1, 0.5, 2.4);
      for (let i = 0; i < 3; i++) {
        pinkB.ellipsoid(sx + face * 0.95, 1.95, sz - 0.9 + i * 0.9, 0.2, 0.26, 0.2, 7, 5);
      }
      colliders.push({ x: sx, z: sz, r: 1.15 });
    }

    // Benches + planters filling lane edges, back lane and plazas.
    const benchSpots = [
      [-38.6, 33], [-45.4, 19], [-38.6, 2], [-45.4, -9], [-38.6, -24],
      [-42, 38.6], [-42, -33.4], [-28.6, 14], [-28.6, -12]
    ];
    for (const [bx, bz] of benchSpots) {
      const alongX = bz === 38.6 || bz === -33.4;
      vermB.box(bx, 0.5, bz, alongX ? 2.2 : 0.6, 0.14, alongX ? 0.6 : 2.2);
      darkB.box(bx, 0.22, bz, alongX ? 1.9 : 0.45, 0.44, alongX ? 0.45 : 1.9);
      colliders.push({ x: bx, z: bz, r: 0.8 });
    }
    const planterSpots = [];
    for (let i = 0; i < 7; i++) { planterSpots.push([-38.4, 35 - i * 10.5]); planterSpots.push([-45.6, 29 - i * 10.5]); }
    for (let i = 0; i < 5; i++) planterSpots.push([-28.6, 28 - i * 13]);
    for (const [px, pz] of planterSpots) {
      darkB.box(px, 0.32, pz, 0.9, 0.64, 0.9);
      greenB.ellipsoid(px, 0.95, pz, 0.55, 0.45, 0.55, 8, 6);
      colliders.push({ x: px, z: pz, r: 0.62 });
    }

    const addB = (b, mat) => group.add(new THREE.Mesh(b.build(), mat));
    addB(wallCream, new THREE.MeshToonMaterial({ color: 0xf7ead7, gradientMap: grad }));
    addB(wallSand, new THREE.MeshToonMaterial({ color: 0xecd9bd, gradientMap: grad }));
    addB(wallRose, new THREE.MeshToonMaterial({ color: 0xf6d9d4, gradientMap: grad }));
    addB(vermB, new THREE.MeshToonMaterial({ color: 0xc0392b, gradientMap: grad }));
    addB(whiteB, new THREE.MeshToonMaterial({ color: 0xfffdf7, gradientMap: grad }));
    addB(glassB, new THREE.MeshBasicMaterial({ color: 0xbfe8f5 }));
    addB(darkB, new THREE.MeshToonMaterial({ color: 0x44403c, gradientMap: grad }));
    addB(goldB, new THREE.MeshToonMaterial({ color: 0xf2b544, gradientMap: grad }));
    addB(greenB, new THREE.MeshToonMaterial({ color: 0x4e9a63, gradientMap: grad }));
    addB(pinkB, new THREE.MeshToonMaterial({ color: 0xf28bb4, gradientMap: grad }));

    // Street trees + lamps (instanced)
    const treeSpots = [];
    for (let i = 0; i < 6; i++) { treeSpots.push([-38.3, 31 - i * 12]); treeSpots.push([-45.7, 24 - i * 12]); }
    treeSpots.push([-52.5, 36], [-52.5, -30], [-30, 38.4], [-30, -28.4]);
    const trunkB = createGeoBuilder();
    trunkB.cyl(0, 1.4, 0, 0.16, 0.24, 2.8, 7);
    const canopyB = createGeoBuilder();
    canopyB.ellipsoid(0, 3.9, 0, 1.7, 1.25, 1.7, 9, 6);
    canopyB.ellipsoid(0.9, 3.3, 0.4, 1.0, 0.8, 1.0, 7, 5);
    const trunks = new THREE.InstancedMesh(trunkB.build(),
      new THREE.MeshToonMaterial({ color: 0x6b5c52, gradientMap: grad }), treeSpots.length);
    const canopies = new THREE.InstancedMesh(canopyB.build(),
      new THREE.MeshToonMaterial({ color: 0x5da271, gradientMap: grad }), treeSpots.length);
    treeSpots.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      canopies.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: tx, z: tz, r: 0.55 });
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    group.add(trunks, canopies);

    const lampSpots = [];
    for (let i = 0; i < 7; i++) { lampSpots.push([-39.2, 36 - i * 11]); lampSpots.push([-44.8, 30 - i * 11]); }
    lampSpots.push([-24, 38.2], [-34, 38.2], [-24, -32.6], [-34, -32.6]);
    const poleB = createGeoBuilder();
    poleB.cyl(0, 1.9, 0, 0.06, 0.08, 3.8, 6);
    const poles = new THREE.InstancedMesh(poleB.build(),
      new THREE.MeshToonMaterial({ color: 0x57534e, gradientMap: grad }), lampSpots.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), lampSpots.length);
    lampSpots.forEach(([lx, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 0, lz);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 3.95, lz);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.35 });
    });
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    group.add(poles, bulbs);

    // Lantern rows strung across the lane (instanced chochin bodies).
    const lanternSpots = [];
    for (const lz of [32, 20, 8, -4, -16, -27]) {
      for (let i = 0; i < 5; i++) lanternSpots.push([-45.2 + i * 1.8, 4.6 - Math.abs(i - 2) * 0.22, lz]);
    }
    const lanterns = new THREE.InstancedMesh(makeChochinGeo(0.34, 0.16, 0.72, 10, 8),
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

    // Virtual shop / district signs (no real shop names).
    const signs = [
      { x: -37.95, z: 10, ry: -Math.PI / 2, title: 'ことば寄席', sub: 'RAKUGO THEATRE · 落語', bg: '#fff7ed', fg: '#9a3412' },
      { x: -45.9, z: -6, ry: Math.PI / 2, title: '六区あそび広場', sub: 'ROKKU AMUSEMENT', bg: '#fdf2f8', fg: '#be185d' },
      { x: -42, z: 39.5, ry: 0, title: '伝法院通り', sub: 'DENPOIN-DORI · 六区', bg: '#fef2f2', fg: '#991b1b' }
    ];
    for (const sg of signs) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 1.15),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(sg.title, sg.sub, sg.bg, sg.fg, '#c0392b'), side: THREE.DoubleSide })
      );
      mesh.position.set(sg.x, 4.1, sg.z);
      mesh.rotation.y = sg.ry;
      group.add(mesh);
    }
  }


  // Shared NPC & pedestrian geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
      shadowPlane: new THREE.PlaneGeometry(1, 1),
      leg: new THREE.CylinderGeometry(0.09, 0.1, 0.66, 7),
      torso: new THREE.CylinderGeometry(0.25, 0.33, 0.8, 9),
      kimono: new THREE.ConeGeometry(0.42, 1.05, 10),
      obi: new THREE.CylinderGeometry(0.32, 0.34, 0.22, 10),
      arm: new THREE.CapsuleGeometry(0.08, 0.3, 4, 6),
      head: new THREE.SphereGeometry(0.29, 10, 8),
      hair: new THREE.SphereGeometry(0.315, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      cap: new THREE.CylinderGeometry(0.24, 0.29, 0.14, 10),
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
    if (n.kimonoSlot >= 0) {
      if (npcInst.kimono) setInstPart(npcInst.kimono, n.kimonoSlot, n.x, bodyY, n.z, yaw, 0, 0, 0, 0, 0, 0);
      if (npcInst.kimonoOut) setInstPart(npcInst.kimonoOut, n.kimonoSlot, n.x, bodyY, n.z, yaw, 0, 0, 0, 0, 0, 0, 1.06, 1.06, 1.06);
      if (npcInst.obi) setInstPart(npcInst.obi, n.kimonoSlot, n.x, bodyY, n.z, yaw, 0, 0.06, 0, 0, 0, 0);
    } else if (n.torsoSlot >= 0) {
      if (npcInst.torso) setInstPart(npcInst.torso, n.torsoSlot, n.x, bodyY, n.z, yaw, 0, 0, 0, 0, 0, 0);
      if (npcInst.torsoOut) setInstPart(npcInst.torsoOut, n.torsoSlot, n.x, bodyY, n.z, yaw, 0, 0, 0, 0, 0, 0, 1.06, 1.06, 1.06);
    }
    setInstPart(npcInst.arm, i * 2, n.x, bodyY, n.z, yaw, -0.33, 0.08, 0, pose ? pose.armLx : 0, 0, pose ? pose.armLz : 0);
    setInstPart(npcInst.arm, i * 2 + 1, n.x, bodyY, n.z, yaw, 0.33, 0.08, 0, pose ? pose.armRx : 0, 0, pose ? pose.armRz : armRRz);
    setInstPart(npcInst.head, i, n.x, bodyY + 0.66, n.z, headYaw, 0, 0, 0, pose ? pose.headX : 0, 0, 0);
    setInstPart(npcInst.headOut, i, n.x, bodyY + 0.66, n.z, headYaw, 0, 0, 0, 0, 0, 0, 1.06, 1.06, 1.06);
    setInstPart(npcInst.hair, i, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.04, 0, pose ? pose.headX : 0, 0, 0);
    if (n.capSlot >= 0 && npcInst.cap) {
      if (n.hat === 'beret') {
        setInstPart(npcInst.cap, n.capSlot, n.x, bodyY + 0.66, n.z, headYaw, 0.05, 0.29, 0, pose ? pose.headX : 0, 0, -0.2);
      } else {
        setInstPart(npcInst.cap, n.capSlot, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.27, 0, pose ? pose.headX : 0, 0, 0);
      }
    }
    if (n.glassesSlot >= 0 && npcInst.glasses) {
      setInstPart(npcInst.glasses, n.glassesSlot, n.x, bodyY + 0.66, n.z, headYaw, 0, 0.02, 0.27, pose ? pose.headX : 0, 0, 0);
    }
    setInstPart(npcInst.ring, i, n.x, 0, n.z, yaw, 0, 0.06, 0, -Math.PI / 2, 0, 0);
    setInstPart(npcInst.gem, i, n.x, 0, n.z, yaw, 0, gemY, 0, 0, gemRy, 0);
  }

  // Cycle 333: Batch all 8 Asakusa NPCs (kimono + non-kimono, outlines, hats, rings, gems) into 15 InstancedMeshes!
  function buildAsakusaNpcs(group, grad) {
    const G = getCharGeo();
    const nN = ASAKUSA_NPCS.length;
    const mCounts = Toon.monsterNpcPoolCounts ? Toon.monsterNpcPoolCounts(ASAKUSA_NPCS) : { leg: 0, torso: 0, arm: 0, hair: 0 }; // cycle 487
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const skinMat = Toon.toonMat(0xffe1c6);
    const obiMat = Toon.toonMat(0xfacc15);
    const glassesMat = Toon.toonMat(0x2d2424);
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x2d2424, side: THREE.BackSide });
    const shadowMat = Toon.makeContactShadow(0.65, 0.65).material;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.62 });
    const gemMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    let kimonoCount = 0;
    let torsoCount = 0;
    let capCount = 0;
    let glassesCount = 0;

    npcs = ASAKUSA_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const isKimono = def.id === 'as_kimono_tourist' || def.id === 'as_worshipper';
      const kimonoSlot = isKimono ? kimonoCount++ : -1;
      const torsoSlot = isKimono ? -1 : torsoCount++;
      const capSlot = (def.hat === 'cap' || def.hat === 'beret') ? capCount++ : -1;
      const glassesSlot = def.hat === 'glasses' ? glassesCount++ : -1;

      colliders.push({ x: def.x, z: def.z, r: 0.72 });
      const labelEl = makeLabel(
        'world-marker npc-bubble interactive-marker' + (done ? ' done' : ''),
        `<span class="nb-name">${def.name} (${def.role})${done ? ' ✓' : ''}</span><span class="nb-title">${def.titleKo}</span>`
      );
      const entry = {
        ...def,
        done,
        phase: idx * 1.13,
        kimonoSlot,
        torsoSlot,
        capSlot,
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
    const nTorso = torsoCount ? new THREE.InstancedMesh(G.torso, whiteToon, (torsoCount) + mCounts.torso) : null;
    const nTorsoOut = torsoCount ? new THREE.InstancedMesh(G.torso, outlineMat, torsoCount) : null;
    const nKimono = kimonoCount ? new THREE.InstancedMesh(G.kimono, whiteToon, kimonoCount) : null;
    const nKimonoOut = kimonoCount ? new THREE.InstancedMesh(G.kimono, outlineMat, kimonoCount) : null;
    const nObi = kimonoCount ? new THREE.InstancedMesh(G.obi, obiMat, kimonoCount) : null;
    const nArm = new THREE.InstancedMesh(G.arm, whiteToon, (nN * 2) + mCounts.arm);
    const nHead = new THREE.InstancedMesh(G.head, skinMat, nN);
    const nHeadOut = new THREE.InstancedMesh(G.head, outlineMat, nN);
    const nHair = new THREE.InstancedMesh(G.hair, whiteToon, (nN) + mCounts.hair);
    const nCap = capCount ? new THREE.InstancedMesh(G.cap, whiteToon, capCount) : null;
    const nGlasses = glassesCount ? new THREE.InstancedMesh(G.glasses, glassesMat, glassesCount) : null;
    const nRing = new THREE.InstancedMesh(G.ring, ringMat, nN);
    const nGem = new THREE.InstancedMesh(G.gem, gemMat, nN);

    npcInst = {
      shadow: nShadow, leg: nLeg, torso: nTorso, torsoOut: nTorsoOut,
      kimono: nKimono, kimonoOut: nKimonoOut, obi: nObi,
      arm: nArm, head: nHead, headOut: nHeadOut, hair: nHair,
      cap: nCap, glasses: nGlasses, ring: nRing, gem: nGem
    };
    if (Toon.assignMonsterNpcParts) Toon.assignMonsterNpcParts(npcs, npcInst, mCounts, THREE.Color); // cycle 487

    const colTmp = new THREE.Color();
    npcs.forEach((n, i) => {
      colTmp.setHex(n.pantsColor || 0x334155);
      nLeg.setColorAt(i * 2, colTmp);
      nLeg.setColorAt(i * 2 + 1, colTmp);

      const outfitCol = n.outfit || 0xc83e2b;
      colTmp.setHex(outfitCol);
      if (n.kimonoSlot >= 0) {
        if (nKimono) nKimono.setColorAt(n.kimonoSlot, colTmp);
      } else if (n.torsoSlot >= 0) {
        if (nTorso) nTorso.setColorAt(n.torsoSlot, colTmp);
      }
      nArm.setColorAt(i * 2, colTmp);
      nArm.setColorAt(i * 2 + 1, colTmp);

      colTmp.setHex(n.hair || 0x27272a);
      nHair.setColorAt(i, colTmp);

      if (n.capSlot >= 0 && nCap) {
        colTmp.setHex(n.hat === 'beret' ? 0xb91c1c : 0x1e293b);
        nCap.setColorAt(n.capSlot, colTmp);
      }

      const ringColor = n.done ? 0x5f9e6e : (n.grade === 'C' ? 0xdc2626 : 0xeab308);
      colTmp.setHex(ringColor);
      nRing.setColorAt(i, colTmp);
      nGem.setColorAt(i, colTmp);

      syncNpcPose(n, i, n.yaw || 0, 1.02, 0, -0.14, 2.65, 0);
    });

    const allNpcMeshes = [
      nShadow, nLeg, nTorso, nTorsoOut, nKimono, nKimonoOut, nObi,
      nArm, nHead, nHeadOut, nHair, nCap, nGlasses, nRing, nGem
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
    if (p.kimonoSlot >= 0) {
      if (pedInst.kimono) setInstPart(pedInst.kimono, p.kimonoSlot, p.x, by, p.z, yaw, 0, 0.96, 0, 0, 0, 0);
      if (pedInst.obi) setInstPart(pedInst.obi, p.kimonoSlot, p.x, by, p.z, yaw, 0, 1.02, 0, 0, 0, 0);
    } else if (p.torsoSlot >= 0) {
      if (pedInst.torso) setInstPart(pedInst.torso, p.torsoSlot, p.x, by, p.z, yaw, 0, 1.02, 0, 0, 0, 0);
    }
    setInstPart(pedInst.head, i, p.x, by, p.z, yaw, 0, 1.66, 0, pose.headX, pose.headY, 0);
    setInstPart(pedInst.hair, i, p.x, by, p.z, yaw, 0, 1.7, 0, pose.headX, pose.headY, 0);
    if (pedInst.arm) {
      setInstPart(pedInst.arm, i * 2, p.x, by, p.z, yaw, -0.34, 1.08, 0, pose.armLx, 0, pose.armLz);
      setInstPart(pedInst.arm, i * 2 + 1, p.x, by, p.z, yaw, 0.34, 1.08, 0, pose.armRx, 0, pose.armRz);
    }
  }

  // Cycle 333: Batch all 9 strolling Asakusa pedestrians into 7 InstancedMeshes!

  // Cycle 374: Polyfork free GLB props in the village (user feedback:
  // apply Polyfork more widely). GLB only, CC BY 4.0 / Polyfork license;
  // credits in game/assets/models/POLYFORK-CREDITS.md + in-game credits.
  // Async mount via ShibuyaAssets; failure keeps the procedural scene.
  // glbDraws (prims x mounts) counted in stats for the <=150 budget.
  const POLYFORK_VILLAGE_PROPS = Object.freeze([
      { file: 'pf_spirit-lantern', src: 'spirit-lantern-8d1bfc', bytes: 96612, tris: 732, prims: 7, r: 0.5,
        mounts: [{ x: 22.5, z: 2.5, scale: 1, rotY: 0 }] },
      { file: 'pf_vending-machine', src: 'vending-machine-471c29', bytes: 81448, tris: 692, prims: 2, r: 0.7,
        mounts: [{ x: 5.0, z: 19.8, scale: 1, rotY: 1.57 }] },
      // Cycle 444: Denpoin/Rokku west district had no Polyfork props
      // (Asakusa was the sparsest village at 2 mounts). Bench/lamp are
      // 1-prim GLBs, so 3 mounts fit the 147->150 draw budget exactly.
      // Spots clear the lane routes (x -40.2..-44.2), stalls, planters,
      // trees, lamps, carousel collider and west shop boxes.
      { file: 'pf_park-bench', src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, r: 0.8,
        mounts: [{ x: -46.3, z: 20, scale: 1, rotY: Math.PI / 2 },
          { x: -46.3, z: -8.5, scale: 1, rotY: Math.PI / 2 }] },
      { file: 'pf_street-lamp', src: 'street-lamp-b4fa26', bytes: 49772, tris: 422, prims: 1, r: 0.45,
        mounts: [{ x: -36.5, z: -34.5, scale: 1, rotY: 0.6 }] }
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
      { ax: -2.2, az: 24, bx: -2.2, bz: -22, outfit: 0xe11d48, hair: 0x1c1917, kimono: true, obi: 0xfde047, speed: 1.25 },
      { ax: 2.2, az: -20, bx: 2.2, bz: 23, outfit: 0x2563eb, hair: 0x3b271c, kimono: true, obi: 0xfb923c, speed: 1.3 },
      { ax: -1.1, az: -14, bx: -1.1, bz: 20, outfit: 0x059669, hair: 0x27272a, kimono: false, speed: 1.42 },
      { ax: 1.3, az: 18, bx: 1.3, bz: -18, outfit: 0xd97706, hair: 0x451a03, kimono: false, speed: 1.38 },
      { ax: -3.4, az: 36, bx: 3.4, bz: 36, outfit: 0x9333ea, hair: 0x1e293b, kimono: true, obi: 0xf472b6, speed: 1.18 },
      { ax: -7.5, az: -30, bx: 7.5, bz: -30, outfit: 0x0f766e, hair: 0x334155, kimono: false, speed: 1.22 },
      { ax: 20.5, az: 22, bx: 20.5, bz: -20, outfit: 0xb91c1c, hair: 0x1c1917, kimono: true, obi: 0xfacc15, speed: 1.28 },
      { ax: 10.5, az: 6, bx: 22.0, bz: 6, outfit: 0x334155, hair: 0x57534e, kimono: false, speed: 1.32 },
      // Cycle 348 (G3 edge life): west pagoda approach path stroller (z=-42, clear of pagoda collider)
      { ax: -12.5, az: -42, bx: -4.0, bz: -42, outfit: 0x7c3aed, hair: 0x1c1917, kimono: true, obi: 0xfde68a, speed: 1.12 },
      // Cycle 371: Denpoin-dori / Rokku strollers (west expansion)
      { ax: -40.2, az: 36, bx: -40.2, bz: -26, outfit: 0xdc2626, hair: 0x1c1917, kimono: true, obi: 0xfacc15, speed: 1.24 },
      { ax: -43.8, az: -25, bx: -43.8, bz: 35, outfit: 0x0ea5e9, hair: 0x3b271c, kimono: false, speed: 1.36 },
      { ax: -41.6, az: 22, bx: -41.6, bz: -16, outfit: 0xf59e0b, hair: 0x27272a, kimono: false, speed: 1.3 },
      { ax: -44.2, az: 30, bx: -44.2, bz: -20, outfit: 0xec4899, hair: 0x451a03, kimono: true, obi: 0x67e8f9, speed: 1.2 },
      { ax: -16, az: 40.5, bx: -42, bz: 40.5, outfit: 0x16a34a, hair: 0x1e293b, kimono: false, speed: 1.32 },
      { ax: -42, az: -30.5, bx: -16, bz: -30.5, outfit: 0x9333ea, hair: 0x292524, kimono: true, obi: 0xfda4af, speed: 1.22 },
      // Cycle 414 (G2/G3): Sensoji hall approach strollers past the
      // jokoro (hall front z=-45.2 was 10.8m from the nearest route)
      { ax: -3.2, az: -31, bx: -3.2, bz: -43.5, outfit: 0xb45309, hair: 0x1c1917, kimono: true, obi: 0xfde047, speed: 1.16 },
      { ax: 3.2, az: -43.5, bx: 3.2, bz: -31, outfit: 0x0f766e, hair: 0x334155, kimono: true, obi: 0xfb923c, speed: 1.2 },
      // Cycle 527 (G2/G3): Asakusa had the fewest village pedestrians
      // (17 vs 21-25 elsewhere). The Sumida promenade is painted
      // z -46..48 but its only lane covered z -20..22, and the west
      // pine garden had lamps/benches with nobody walking between the
      // two connectors. Six lanes reuse the instanced pools, so the
      // 150 draw-call budget is unchanged. Lanes clear the riverbank
      // trees/benches/lamps, the omikuji stand and garden pines.
      { ax: 19.4, az: 43.5, bx: 19.4, bz: 27, outfit: 0x0284c7, hair: 0x1c1917, kimono: false, speed: 1.26 },
      { ax: 9, az: 31.5, bx: 20, bz: 31.5, outfit: 0xbe185d, hair: 0x3b271c, kimono: true, obi: 0xfde68a, speed: 1.18 },
      { ax: 21.6, az: -23, bx: 21.6, bz: -44, outfit: 0x65a30d, hair: 0x27272a, kimono: false, speed: 1.3 },
      { ax: 14, az: -40, bx: 20, bz: -40, outfit: 0x7c2d12, hair: 0x1f1924, kimono: true, obi: 0x67e8f9, speed: 1.14 },
      { ax: -16, az: 28, bx: -16, bz: -18, outfit: 0x0f766e, hair: 0x292524, kimono: true, obi: 0xfda4af, speed: 1.16 },
      { ax: -18.5, az: -20, bx: -18.5, bz: 24, outfit: 0x475569, hair: 0x451a03, kimono: false, speed: 1.22 },
      // Cycle 533 (G2/G3): Asakusa still had the fewest village
      // pedestrians (23 vs 27-31 elsewhere). South plaza edges,
      // temple courtyard side walks, the Rokku back alley and the
      // Denpoin back lane were 4.6-9.8m from the nearest route.
      // Six lanes reuse the instanced pools, so the 150 draw-call
      // budget is unchanged. Lanes clear plaza trees, courtyard
      // benches/lamps/omikuji stands, shop boxes, the ferris wheel,
      // carousel and back-lane planters.
      { ax: -12.5, az: 30, bx: -12.5, bz: 45, outfit: 0xbe185d, hair: 0x1c1917, kimono: true, obi: 0xfde68a, speed: 1.18 },
      { ax: 12.8, az: 45, bx: 12.8, bz: 30, outfit: 0x0284c7, hair: 0x3b271c, kimono: false, speed: 1.24 },
      { ax: 7, az: -33, bx: 15, bz: -33, outfit: 0x65a30d, hair: 0x27272a, kimono: true, obi: 0xfda4af, speed: 1.16 },
      { ax: -15, az: -33, bx: -7, bz: -33, outfit: 0x7c2d12, hair: 0x1f1924, kimono: false, speed: 1.2 },
      { ax: -54.8, az: 32, bx: -54.8, bz: -32, outfit: 0xec4899, hair: 0x1e293b, kimono: false, speed: 1.18 },
      { ax: -27.2, az: -22, bx: -27.2, bz: 28, outfit: 0x0f766e, hair: 0x292524, kimono: true, obi: 0x67e8f9, speed: 1.14 },
      // Cycle 536 (G2/G3): Asakusa still had the fewest village
      // pedestrians (29 vs 30-35 elsewhere). South plaza south strip,
      // the east shop back lane, Denpoin south apron, Rokku NW apron,
      // the SW garden connector and the east cross-walkway gap were
      // 5.5-10m from the nearest route. Six lanes reuse the instanced
      // pools, so the 150 draw-call budget is unchanged. Lanes clear
      // plaza trees/benches, shop colliders, back-lane lamps, stalls,
      // planters and the garden pine.
      { ax: -10, az: 44.5, bx: 10, bz: 44.5, outfit: 0xb91c1c, hair: 0x1c1917, kimono: true, obi: 0xfacc15, speed: 1.16 },
      { ax: 15.5, az: -22, bx: 15.5, bz: 20, outfit: 0x334155, hair: 0x57534e, kimono: false, speed: 1.28 },
      { ax: -51, az: -36, bx: -39, bz: -36, outfit: 0x9333ea, hair: 0x292524, kimono: true, obi: 0xfda4af, speed: 1.18 },
      { ax: -50.5, az: 31, bx: -50.5, bz: 39.5, outfit: 0x0284c7, hair: 0x3b271c, kimono: false, speed: 1.22 },
      { ax: -25, az: 33.5, bx: -13.5, bz: 33.5, outfit: 0x65a30d, hair: 0x27272a, kimono: true, obi: 0xfde68a, speed: 1.2 },
      { ax: 7.5, az: 23, bx: 16.5, bz: 23, outfit: 0xbe185d, hair: 0x1f1924, kimono: false, speed: 1.26 },
      // Cycle 542 (G2/G3): Asakusa tied Kyoto for fewest village
      // pedestrians (35 vs 36-39 elsewhere). Painted-ground audit:
      // NW temple-garden corner 14.1m, SW south strip 11.9m, SE
      // promenade south end ~5.5m and NE courtyard corner ~4.7m
      // from the nearest route. Six lanes reuse the instanced
      // pools, so the 150 draw-call budget is unchanged. Lanes
      // clear the pagoda box, garden pines, plaza bench and the
      // courtyard pine/lamp.
      { ax: -23.5, az: -45, bx: -23.5, bz: -37, outfit: 0x7c2d12, hair: 0x1c1917, kimono: true, obi: 0xfde68a, speed: 1.12 },
      { ax: -25.5, az: -38, bx: -25.5, bz: -29, outfit: 0x0f766e, hair: 0x334155, kimono: false, speed: 1.18 },
      { ax: -54, az: 47.5, bx: -44, bz: 47.5, outfit: 0xbe185d, hair: 0x3b271c, kimono: true, obi: 0x67e8f9, speed: 1.2 },
      { ax: -42, az: 47.5, bx: -30, bz: 47.5, outfit: 0x0284c7, hair: 0x1f1924, kimono: false, speed: 1.24 },
      { ax: 24.5, az: 38, bx: 24.5, bz: 47, outfit: 0x65a30d, hair: 0x27272a, kimono: false, speed: 1.26 },
      { ax: 17.5, az: -45, bx: 17.5, bz: -39, outfit: 0x9333ea, hair: 0x292524, kimono: true, obi: 0xfda4af, speed: 1.14 },
      // Cycle 550 (G2/G3): Asakusa tied Kyoto for fewest village
      // pedestrians (41 vs 42-45 elsewhere). Painted-ground audit
      // (shop/hall/pagoda boxes excluded): NW temple-garden north
      // strip 8.7m, SW south edge 8.5m, Denpoin north apron 7.3m,
      // Hozomon west walk 7.2m, NE promenade north end 6.9m and
      // east courtyard north strip 6.7m from the nearest route.
      // Six lanes reuse the instanced pools, so the 150 draw-call
      // budget is unchanged. Lanes clear the hall/pagoda/shop
      // boxes, garden bench, plaza bench and courtyard pine/lamp.
      { ax: -20, az: -49.5, bx: -13.5, bz: -49.5, outfit: 0xb91c1c, hair: 0x1c1917, kimono: true, obi: 0xfacc15, speed: 1.12 },
      { ax: -26, az: 48.5, bx: -16, bz: 48.5, outfit: 0x0284c7, hair: 0x3b271c, kimono: false, speed: 1.22 },
      { ax: -38, az: -39, bx: -28, bz: -39, outfit: 0x9333ea, hair: 0x292524, kimono: true, obi: 0xfda4af, speed: 1.18 },
      { ax: -14, az: -26, bx: -14, bz: -16, outfit: 0x65a30d, hair: 0x27272a, kimono: false, speed: 1.2 },
      { ax: 24.8, az: -40, bx: 24.8, bz: -49, outfit: 0xbe185d, hair: 0x1f1924, kimono: true, obi: 0x67e8f9, speed: 1.24 },
      { ax: 13.5, az: -49.5, bx: 20, bz: -49.5, outfit: 0x0f766e, hair: 0x334155, kimono: false, speed: 1.16 }
    ];
    const nP = routes.length;
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const legMat = Toon.toonMat(0x334155);
    const skinMat = Toon.toonMat(0xffe1c6);
    const shadowMat = Toon.makeContactShadow(0.5, 0.52).material;

    let kimonoCount = 0;
    let torsoCount = 0;

    peds = routes.map((r, idx) => {
      const t0 = (idx * 0.19) % 1;
      const x = r.ax + (r.bx - r.ax) * t0;
      const z = r.az + (r.bz - r.az) * t0;
      const dir = idx % 2 === 0 ? 1 : -1;
      const yaw = Math.atan2((r.bx - r.ax) * dir, (r.bz - r.az) * dir);

      return {
        x, z, yaw,
        ax: r.ax, az: r.az, bx: r.bx, bz: r.bz,
        outfit: r.outfit, hair: r.hair,
        kimono: !!r.kimono, obi: r.obi || 0xfacc15,
        kimonoSlot: r.kimono ? kimonoCount++ : -1,
        torsoSlot: r.kimono ? -1 : torsoCount++,
        dir, t: t0, speed: r.speed,
        phase: idx * 1.35,
        bubbleCd: 2.0 + idx * 0.9
      };
    });

    const pShadow = new THREE.InstancedMesh(G.shadowPlane, shadowMat, nP);
    const pLeg = new THREE.InstancedMesh(G.leg, legMat, nP * 2);
    const pKimono = kimonoCount ? new THREE.InstancedMesh(G.kimono, whiteToon, kimonoCount) : null;
    const pObi = kimonoCount ? new THREE.InstancedMesh(G.obi, whiteToon, kimonoCount) : null;
    const pTorso = torsoCount ? new THREE.InstancedMesh(G.torso, whiteToon, torsoCount) : null;
    const pHead = new THREE.InstancedMesh(G.head, skinMat, nP);
    const pHair = new THREE.InstancedMesh(G.hair, whiteToon, nP);
    const pArm = new THREE.InstancedMesh(G.arm, whiteToon, nP * 2); // cycle 366

    pedInst = {
      shadow: pShadow, leg: pLeg, kimono: pKimono, obi: pObi,
      torso: pTorso, head: pHead, hair: pHair, arm: pArm
    };

    const colTmp = new THREE.Color();
    peds.forEach((p, i) => {
      if (p.kimonoSlot >= 0) {
        if (pKimono) { colTmp.setHex(p.outfit); pKimono.setColorAt(p.kimonoSlot, colTmp); }
        if (pObi) { colTmp.setHex(p.obi); pObi.setColorAt(p.kimonoSlot, colTmp); }
      } else if (p.torsoSlot >= 0) {
        if (pTorso) { colTmp.setHex(p.outfit); pTorso.setColorAt(p.torsoSlot, colTmp); }
      }
      colTmp.setHex(p.hair);
      pHair.setColorAt(i, colTmp);
      colTmp.setHex(p.outfit); pArm.setColorAt(i * 2, colTmp); pArm.setColorAt(i * 2 + 1, colTmp);
      syncPedPose(p, i, 0);
    });

    const allPedMeshes = [pShadow, pLeg, pKimono, pObi, pTorso, pHead, pHair, pArm];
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
    const pool = isBump ? ASAKUSA_BUMP_LINES : ASAKUSA_PED_LINES;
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
      labelLayer.id = 'asakusa-labels';
      labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden;';
      fxLayer.appendChild(labelLayer);

      bubbleLayer = document.createElement('div');
      bubbleLayer.id = 'asakusa-bubbles';
      bubbleLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden;';
      fxLayer.appendChild(bubbleLayer);
    }

    const grad = Toon.getToonGradient();

    // 1. Ground plane (canvas texture <= 512px)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF_X * 2, WORLD_HALF_Z * 2),
      new THREE.MeshToonMaterial({ map: makeAsakusaGroundTexture(), gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // 2. Landmarks, Nakamise Street, Temple Precinct, Riverbank & Skytree
    buildSouthLandmarks(group, grad);
    buildNakamiseStreet(group, grad);
    buildTemplePrecinct(group, grad);
    buildRiverbankAndSkytree(group, grad);
    buildDenpoinDistrict(group, grad); // cycle 371 west expansion

    // 3. Drifting golden lantern motes & soft incense wisps (84 particles <= 110 budget)
    const pCount = 84;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = -14 + (Math.random() - 0.5) * 76;
      pPos[i * 3 + 1] = 0.8 + Math.random() * 9.0;
      pPos[i * 3 + 2] = -52 + Math.random() * 96;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    ambientPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xfde68a, size: 0.3, transparent: true, opacity: 0.78, depthWrite: false })
    );
    group.add(ambientPoints);

    // 4. South Return Portal: Asakusa Station -> Shibuya Station (fast travel both ways)
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xeab308, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(STATION_EXIT.x, 0.06, STATION_EXIT.z);
    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(2.25, 2.65, 28),
      new THREE.MeshBasicMaterial({ color: 0xc83e2b, side: THREE.DoubleSide })
    );
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(STATION_EXIT.x, 0.08, STATION_EXIT.z);
    group.add(pad, padRing);

    const pShibuya = {
      id: 'return_shibuya_station',
      targetZone: 'world',
      from: 'asakusa',
      trainTransition: true,
      x: STATION_EXIT.x,
      z: STATION_EXIT.z,
      r: 4.2,
      jpLabel: '銀座線',
      subLabel: '전철로 시부야역 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">浅草駅 · 銀座線 (시부야행 전철)</span><span class="nb-title">빠른 이동</span>`
      )
    };
    pShibuya.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pShibuya });
      }
    });
    portals.push(pShibuya);

    // 4b. Cycle 318: Sumida Riverbank Road return entrance (2 draw calls -> stays <= 260 budget)
    const roadRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.3, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    roadRing.rotation.x = -Math.PI / 2;
    roadRing.position.set(RIVER_ROAD_EXIT.x, 0.08, RIVER_ROAD_EXIT.z);
    const roadPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 2.5, 0.32),
      new THREE.MeshToonMaterial({ color: 0xc83e2b, gradientMap: grad })
    );
    roadPost.position.set(RIVER_ROAD_EXIT.x + 2.2, 1.25, RIVER_ROAD_EXIT.z);
    group.add(roadRing, roadPost);

    const pRiverRoad = {
      id: 'asakusa_to_road_asakusa',
      targetZone: 'road_asakusa',
      from: 'asakusa',
      x: RIVER_ROAD_EXIT.x,
      z: RIVER_ROAD_EXIT.z,
      r: 4.0,
      jpLabel: '遊歩道',
      subLabel: '스미다강 강변길 (요요기 방면)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('map')}</span><span class="nb-name">隅田川遊歩道 (아사쿠사 강변길)</span><span class="nb-title">도보 이동 · 요요기 숲길 방면</span>`
      )
    };
    pRiverRoad.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pRiverRoad });
      }
    });
    portals.push(pRiverRoad);

    // 4c. Cycle 347: Sumida Underground Channel 10F dungeon portal
    // (vermilion gate posts + water pad, 5 meshes, 0 GLBs).
    const dngPostMat = new THREE.MeshToonMaterial({ color: 0xc83726, gradientMap: grad });
    const dngPostGeo = new THREE.CylinderGeometry(0.17, 0.2, 2.8, 8);
    const dngPostL = new THREE.Mesh(dngPostGeo, dngPostMat);
    dngPostL.position.set(SUMIDA_DUNGEON_ENTRANCE.x, 1.4, SUMIDA_DUNGEON_ENTRANCE.z - 1.5);
    const dngPostR = new THREE.Mesh(dngPostGeo, dngPostMat);
    dngPostR.position.set(SUMIDA_DUNGEON_ENTRANCE.x, 1.4, SUMIDA_DUNGEON_ENTRANCE.z + 1.5);
    const dngTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 3.9), dngPostMat);
    dngTop.position.set(SUMIDA_DUNGEON_ENTRANCE.x, 2.85, SUMIDA_DUNGEON_ENTRANCE.z);
    const dngPad = new THREE.Mesh(
      new THREE.CircleGeometry(1.85, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
    );
    dngPad.rotation.x = -Math.PI / 2;
    dngPad.position.set(SUMIDA_DUNGEON_ENTRANCE.x - 0.5, 0.07, SUMIDA_DUNGEON_ENTRANCE.z);
    const dngRing = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.02, 26),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide })
    );
    dngRing.rotation.x = -Math.PI / 2;
    dngRing.position.set(SUMIDA_DUNGEON_ENTRANCE.x - 0.5, 0.09, SUMIDA_DUNGEON_ENTRANCE.z);
    group.add(dngPostL, dngPostR, dngTop, dngPad, dngRing);

    const pSumidaDungeon = {
      id: 'enter_sumida_dungeon',
      targetZone: 'dungeon',
      dungeonId: 'sumida',
      from: 'asakusa',
      x: SUMIDA_DUNGEON_ENTRANCE.x,
      z: SUMIDA_DUNGEON_ENTRANCE.z,
      r: 4.0,
      jpLabel: '地下水路',
      subLabel: '스미다강 지하 수로 (10층)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('flame')}</span><span class="nb-name">隅田川地下水路 (스미다강 지하 수로 10F)</span><span class="nb-title">아사쿠사 던전 입장</span>`
      )
    };
    pSumidaDungeon.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pSumidaDungeon });
      }
    });
    portals.push(pSumidaDungeon);

    // 5. Physical shop counters (cycle 378, zero extra 3D meshes).
    // Asakusa previously had shopfronts but no commerce counters.
    const openAsakusaShop = (shopCfg) => {
      const openNow = () => {
        // Cycle 456: enter the shop interior (owner + guests inside);
        // modal-only fallback if the game bridge is unavailable.
        if (window.KotobaGame && window.KotobaGame.enterVillageShop) {
          window.KotobaGame.enterVillageShop(shopCfg, 'asakusa');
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
    const asShopDefs = [
      {
        id: 'as_ningyoyaki', x: -5.8, z: 15.5, jpLabel: '人形焼',
        subLabel: '아사쿠사 인형야키 (인형야키 주문)',
        badge: '🍡 아사쿠사 인형야키 (아사쿠사)', badgeSub: '음식점 · 인형야키 버프',
        cfg: { id: 'as_ningyoyaki', nameKo: '아사쿠사 인형야키 (아사쿠사)', nameJa: 'あさくさ人形焼', icon: '🍡' }
      },
      {
        id: 'as_souvenir', x: 5.8, z: 15.5, jpLabel: '土産・道具',
        subLabel: '에도 기념품점 (아이템 상점)',
        badge: '🎐 에도 기념품점 (아사쿠사)', badgeSub: '아이템 상점 · 구매·판매·제작',
        cfg: { id: 'as_souvenir', nameKo: '에도 기념품점 (아사쿠사)', nameJa: '江戸みやげ処', icon: '🎐' }
      },
      {
        id: 'as_kimono', x: -5.8, z: -8.5, jpLabel: '着物 · 服屋',
        subLabel: '아사쿠사 기모노 코마치 (옷가게)',
        badge: '👘 아사쿠사 기모노 코마치 (아사쿠사)', badgeSub: '옷가게 · 의상 & 코스튬',
        cfg: { id: 'as_kimono', nameKo: '아사쿠사 기모노 코마치 (아사쿠사)', nameJa: '浅草きもの小町', icon: '👘' }
      }
    ];
    shopInteractables = asShopDefs.map((sd) => {
      const target = {
        id: sd.id, questShopId: sd.cfg.id,
        labelBaseHtml: `<span class=\"nb-name\">${sd.badge}</span><span class=\"nb-title\">${sd.badgeSub}</span>`, x: sd.x, z: sd.z, r: 3.6,
        jpLabel: sd.jpLabel, subLabel: sd.subLabel,
        labelEl: makeLabel(
          'world-marker interactive-marker shop-door-badge',
          `<span class="nb-name">${sd.badge}</span><span class="nb-title">${sd.badgeSub}</span>`
        ),
        onInteract: () => openAsakusaShop(sd.cfg)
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

    // 6. 8 Asakusa NPCs (instanced pool)
    buildAsakusaNpcs(group, grad);

    // 6. 9 Strolling Asakusa Pedestrians (instanced pool)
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
      pedLineCount: ASAKUSA_PED_LINES.length,
      bumpLineCount: ASAKUSA_BUMP_LINES.length,
      shopCount: ASAKUSA_SHOPS.length,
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
    return { x: SUMIDA_DUNGEON_ENTRANCE.x, z: SUMIDA_DUNGEON_ENTRANCE.z };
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
      const col = done ? 0x5f9e6e : (n.grade === 'C' ? 0xdc2626 : 0xeab308);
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
      ctx.fillStyle = '#e8dfd1';
      ctx.fillRect(0, 0, w, h);
    }

    const toMx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * w;
    const toMz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * h;

    // Nakamise shop footprints
    ctx.fillStyle = 'rgba(185, 28, 28, 0.68)';
    for (const sh of ASAKUSA_SHOPS) {
      const rx = toMx(sh.x - sh.w / 2);
      const rz = toMz(sh.z - sh.d / 2);
      const rw = (sh.w / (WORLD_HALF_X * 2)) * w;
      const rd = (sh.d / (WORLD_HALF_Z * 2)) * h;
      ctx.fillRect(rx, rz, rw, rd);
    }

    // Cycle 371: Denpoin district shop rows
    ctx.fillStyle = 'rgba(192, 57, 43, 0.55)';
    ctx.fillRect(toMx(-37.9), toMz(-24.6), (6.8 / (WORLD_HALF_X * 2)) * w, (59.2 / (WORLD_HALF_Z * 2)) * h);
    ctx.fillStyle = 'rgba(219, 39, 119, 0.45)';
    ctx.fillRect(toMx(-52.9), toMz(-29.6), (6.8 / (WORLD_HALF_X * 2)) * w, (59.2 / (WORLD_HALF_Z * 2)) * h);

    // Senso-ji Main Hall & Pagoda
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(
      toMx(SENSOJI_POS.x - 11),
      toMz(SENSOJI_POS.z - 5),
      (22 / (WORLD_HALF_X * 2)) * w,
      (10 / (WORLD_HALF_Z * 2)) * h
    );
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(
      toMx(PAGODA_POS.x - 3.6),
      toMz(PAGODA_POS.z - 3.6),
      (7.2 / (WORLD_HALF_X * 2)) * w,
      (7.2 / (WORLD_HALF_Z * 2)) * h
    );

    // Kaminarimon & Hozomon gate markers
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(toMx(KAMINARIMON_POS.x), toMz(KAMINARIMON_POS.z), 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(toMx(HOZOMON_POS.x), toMz(HOZOMON_POS.z), 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Return station portal
    for (const p of portals) {
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMx(p.x), toMz(p.z), 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 8 NPC dots
    for (const n of npcs) {
      ctx.fillStyle = n.done ? '#5f9e6e' : (n.grade === 'C' ? '#dc2626' : '#eab308');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(toMx(n.x), toMz(n.z), 3.0, 0, Math.PI * 2);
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

    // 1. Drifting golden lantern motes & soft incense wisps
    if (ambientPoints) {
      const arr = ambientPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(time * 0.7 + i) * 0.25 * dt;
        arr[i + 1] += 0.28 * dt;
        if (arr[i + 1] > 10.5) {
          arr[i + 1] = 0.7 + Math.random() * 1.4;
          arr[i] = -14 + (Math.random() - 0.5) * 74;
          arr[i + 2] = -52 + Math.random() * 96;
        }
      }
      ambientPoints.geometry.attributes.position.needsUpdate = true;
    }

    let nearest = null;
    let bestD = 4.6;

    // 2. Return station portal projection & proximity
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

    // 2b. Physical shop counter labels + proximity (cycle 378)
    for (const s of shopInteractables) {
      const d = Math.hypot(player.x - s.x, player.z - s.z);
      const sp = projectToScreen(new THREE.Vector3(s.x, 2.75, s.z));
      if (!labelsHidden && sp.visible && d < 26) {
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

    // 3. 8 Asakusa NPCs idle animation, greeting wave, and label projection (instanced pool)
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
      const gemY = 2.65 + Math.sin(t * 3.0) * 0.12;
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
      if (npcInst.torso) npcInst.torso.instanceMatrix.needsUpdate = true;
      if (npcInst.torsoOut) npcInst.torsoOut.instanceMatrix.needsUpdate = true;
      if (npcInst.kimono) npcInst.kimono.instanceMatrix.needsUpdate = true;
      if (npcInst.kimonoOut) npcInst.kimonoOut.instanceMatrix.needsUpdate = true;
      if (npcInst.obi) npcInst.obi.instanceMatrix.needsUpdate = true;
      npcInst.arm.instanceMatrix.needsUpdate = true;
      npcInst.head.instanceMatrix.needsUpdate = true;
      npcInst.headOut.instanceMatrix.needsUpdate = true;
      npcInst.hair.instanceMatrix.needsUpdate = true;
      if (npcInst.cap) npcInst.cap.instanceMatrix.needsUpdate = true;
      if (npcInst.glasses) npcInst.glasses.instanceMatrix.needsUpdate = true;
      npcInst.ring.instanceMatrix.needsUpdate = true;
      npcInst.gem.instanceMatrix.needsUpdate = true;
    }

    // 4. Strolling Asakusa pedestrians + dedicated shitamachi speech bubbles (instanced pool)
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
      const sw = p.listenHold ? 0 : Math.sin(time * 6.2 + p.phase) * 0.4;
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
      if (pedInst.kimono) pedInst.kimono.instanceMatrix.needsUpdate = true;
      if (pedInst.obi) pedInst.obi.instanceMatrix.needsUpdate = true;
      if (pedInst.torso) pedInst.torso.instanceMatrix.needsUpdate = true;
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
      titleKo: '아사쿠사 · 스카이트리 지도',
      subtitleKo: '가미나리몬 · 나카미세 · 센소지 · 덴포인 거리 · 스미다강',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#e8dfd1',
      rects: [
        ...ASAKUSA_SHOPS.map((sh) => ({
          x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(185, 28, 28, 0.72)'
        })),
        { x: SENSOJI_POS.x, z: SENSOJI_POS.z, w: 22, d: 10, color: '#991b1b' },
        { x: PAGODA_POS.x, z: PAGODA_POS.z, w: 7.2, d: 7.2, color: '#b91c1c' },
        { x: -34.5, z: 5, w: 6.8, d: 60, color: 'rgba(192, 57, 43, 0.55)' },
        { x: -49.5, z: 5, w: 6.8, d: 60, color: 'rgba(219, 39, 119, 0.45)' }
      ],
      landmarks: [
        { x: SENSOJI_POS.x, z: SENSOJI_POS.z, label: '센소지 본당', kind: 'landmark', color: '#b91c1c' },
        { x: PAGODA_POS.x, z: PAGODA_POS.z, label: '오층탑', kind: 'landmark', color: '#dc2626' },
        { x: JOKORO_POS.x, z: JOKORO_POS.z, label: '상향로 (향로)', kind: 'landmark', color: '#d97706' },
        { x: HOZOMON_POS.x, z: HOZOMON_POS.z, label: '호조몬 (보장문)', kind: 'landmark', color: '#dc2626' },
        { x: 0, z: 0, label: '나카미세 거리', kind: 'landmark', color: '#ea580c' },
        { x: KAMINARIMON_POS.x, z: KAMINARIMON_POS.z, label: '가미나리몬', kind: 'landmark', color: '#dc2626' },
        { x: -42, z: 10, label: '덴포인 거리 · 라쿠고 극장', kind: 'landmark', color: '#c0392b' },
        { x: -49.8, z: -6, label: '로쿠 놀이공원 (관람차·회전목마)', kind: 'landmark', color: '#db2777' },
        { x: Math.min(WORLD_HALF_X - 4, BRIDGE_POS.x), z: BRIDGE_POS.z, label: '스미다강 · 스카이트리', kind: 'landmark', color: '#0284c7' },
        ...portals.map((p) => ({
          x: p.x, z: p.z,
          label: p.id === 'asakusa_to_road_asakusa' ? '스미다강 산책로' : '아사쿠사역 (복귀)',
          kind: 'portal',
          color: '#eab308'
        }))
      ],
      npcs: npcs.map((n) => ({
        x: n.x, z: n.z, name: n.name, role: n.role, done: !!n.done,
        color: n.done ? '#22c55e' : (n.grade === 'C' ? '#dc2626' : '#eab308')
      })),
      legend: [
        { label: '명소·사찰', color: '#dc2626' },
        { label: '역·길 포털', color: '#eab308' },
        { label: '미완료 NPC', color: '#dc2626' },
        { label: '완료 NPC', color: '#22c55e' }
      ]
    };
  }

  window.ShibuyaAsakusa = {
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
    RIVER_ROAD_EXIT,
    spawnFor,
    // Train unlock quest APIs (also stub-testable)
    TRAIN_TICKET_LESSON,
    isAsakusaUnlocked,
    getTrainQuestStatus,
    completeTrainUnlock,
    isActive: () => active,
    getStats: () => (buildStats ? { ...buildStats } : null),
    getMetadata: () => ({
      entrySpawn: { ...ENTRY_SPAWN },
      exitPortal: { ...STATION_EXIT },
      bounds: { minX: PLAY_MIN_X, maxX: PLAY_MAX_X, minZ: PLAY_MIN_Z, maxZ: PLAY_MAX_Z },
      landmarks: {
        kaminarimon: { ...KAMINARIMON_POS },
        hozomon: { ...HOZOMON_POS },
        jokoro: { ...JOKORO_POS },
        sensoji: { ...SENSOJI_POS },
        pagoda: { ...PAGODA_POS },
        rickshaw: { ...RICKSHAW_POS },
        bridge: { ...BRIDGE_POS },
        skytree: { ...SKYTREE_POS }
      },
      shops: ASAKUSA_SHOPS.map((s) => ({ id: s.id, signJa: s.signJa, signSub: s.signSub })),
      foodShopIds: ['as_ningyoyaki'],
      itemShopIds: ['as_souvenir'],
      clothingShopIds: ['as_kimono'],
      npcs: ASAKUSA_NPCS.map((n) => ({
        id: n.id, grade: n.grade, name: n.name, role: n.role, titleKo: n.titleKo,
        x: n.x, z: n.z,
        type: n.type, refId: n.refId, speakerMap: n.speakerMap || null,
        customLesson: n.customLesson || null
      })),
      trainQuestLesson: TRAIN_TICKET_LESSON,
      pedLines: ASAKUSA_PED_LINES.slice(),
      bumpLines: ASAKUSA_BUMP_LINES.slice()
    })
  };
})();
