// Phase 2: Asakusa / Skytree Adjacent District (아사쿠사 · 스카이트리 인접 구역)
// Lazy-loaded via KotobaZones + KotobaLazy when unlocking/entering zone 'asakusa'.
// Features:
//   - Landmarks: Kaminarimon gate & giant red lantern (雷門), Nakamise shopping street
//     (8 virtual stalls, zero real brand/shop copies), Senso-ji main hall silhouette,
//     Five-Story Pagoda (五重塔), Sumida riverbank & vermilion bridge, distant Tokyo Skytree
//   - Vermilion / gold lantern palette, distinct from Shibuya neon and Harajuku pastel
//   - 8 Asakusa NPCs (6 dedicated lessons + 2 role-matched existing keigo lessons)
//   - 18 Asakusa-only pedestrian lines + 4 bump lines (zero overlap with Shibuya/Harajuku)
//   - Ginza Line Train Ticket unlock quest lesson & pure unlock-state helpers
//   - 0 new GLB files, canvas textures <= 512px, instanced repeating props
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const WORLD_HALF_X = 48;
  const WORLD_HALF_Z = 72;
  const PLAY_MIN_X = -26;
  const PLAY_MAX_X = 26;
  const PLAY_MIN_Z = -58;
  const PLAY_MAX_Z = 50;

  const STATION_EXIT = { x: 0, z: 46 };
  const ENTRY_SPAWN = { x: 0, z: 40, yaw: Math.PI };
  const RIVER_ROAD_EXIT = { x: 14.5, z: 43.0 };
  const RIVER_ROAD_SPAWN = { x: 11.5, z: 40.5, yaw: -Math.PI * 0.75 };

  function spawnFor(from) {
    if (from === 'road_asakusa') {
      return { x: RIVER_ROAD_SPAWN.x, z: RIVER_ROAD_SPAWN.z, yaw: RIVER_ROAD_SPAWN.yaw };
    }
    return { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: ENTRY_SPAWN.yaw };
  }

  // Landmark reference coordinates
  const KAMINARIMON_POS = { x: 0, z: 30 };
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
    }
  };

  // 8 Asakusa NPCs: 6 dedicated C-grade lessons + 2 B-grade role-matched keigo lessons.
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
  let activeBubbles = [];
  let ambientPoints = null;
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

  function makeLanternTexture(kanjiTop, kanjiBot) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Deep vermilion paper body with horizontal bamboo ribs
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(120, 18, 18, 0.42)';
    ctx.lineWidth = 3;
    for (let y = 18; y < 256; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    // White calligraphy cartouche on front & back of cylinder (x=64 and x=192)
    for (const cx of [64, 192]) {
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(cx, 128, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 46px serif';
      ctx.textAlign = 'center';
      ctx.fillText(kanjiTop, cx, 118);
      ctx.fillText(kanjiBot, cx, 168);
    }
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

    // Warm traditional shitamachi stone base
    ctx.fillStyle = '#e8dfd1';
    ctx.fillRect(0, 0, 512, 512);

    // West temple pine garden soil
    ctx.fillStyle = '#cbd5bd';
    ctx.fillRect(0, 0, toPx(-13), 512);

    // Temple north courtyard (pale granite paving)
    ctx.fillStyle = '#dcd4c6';
    ctx.fillRect(toPx(-26), toPz(-60), toPx(16) - toPx(-26), toPz(-26) - toPz(-60));

    // Nakamise warm terracotta-brick pedestrian street
    ctx.fillStyle = '#d6a488';
    ctx.fillRect(toPx(-6.2), toPz(-28), toPx(6.2) - toPx(-6.2), toPz(48) - toPz(-28));

    // Central vermilion-gold stone runner strip
    ctx.fillStyle = '#c8886b';
    ctx.fillRect(toPx(-2.1), toPz(-28), toPx(2.1) - toPx(-2.1), toPz(44) - toPz(-28));

    // Subtle stone grid lines along Nakamise
    ctx.strokeStyle = 'rgba(110, 68, 48, 0.22)';
    ctx.lineWidth = 1.5;
    for (let z = -26; z <= 46; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-6.2), py);
      ctx.lineTo(toPx(6.2), py);
      ctx.stroke();
    }

    // East cross-walkway connecting Nakamise to Sumida Riverbank
    ctx.fillStyle = '#d9ccb9';
    ctx.fillRect(toPx(6), toPz(-4), toPx(27) - toPx(6), toPz(16) - toPz(-4));
    ctx.fillRect(toPx(6), toPz(24), toPx(27) - toPx(6), toPz(42) - toPz(24));

    // Sumida Riverbank promenade (x = 17..27)
    ctx.fillStyle = '#d5cec0';
    ctx.fillRect(toPx(17), toPz(-46), toPx(27.5) - toPx(17), toPz(48) - toPz(-46));
    // Stone embankment lip
    ctx.fillStyle = '#8b8378';
    ctx.fillRect(toPx(26.8), 0, toPx(28.0) - toPx(26.8), 512);

    // Sumida River water strip (x = 28..48)
    ctx.fillStyle = '#3b82a6';
    ctx.fillRect(toPx(28), 0, 512 - toPx(28), 512);

    // Subtle river highlight streaks
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    for (let y = 20; y < 500; y += 34) {
      ctx.fillRect(toPx(31), y, 24, 3);
      ctx.fillRect(toPx(38), y + 14, 28, 3);
    }

    minimapCanvas = cv;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 1. Kaminarimon Gate (雷門) with Giant Red Lantern + Asakusa Station Kiosk + Rickshaw
  function buildSouthLandmarks(group, grad) {
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xc83e2b, gradientMap: grad });
    const darkRedMat = new THREE.MeshToonMaterial({ color: 0x991b1b, gradientMap: grad });
    const roofMat = new THREE.MeshToonMaterial({ color: 0x262936, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xeab308, gradientMap: grad });
    const creamMat = new THREE.MeshToonMaterial({ color: 0xfef3e2, gradientMap: grad });
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x2c1e18, gradientMap: grad });
    const bronzeMat = new THREE.MeshToonMaterial({ color: 0x4b3d35, gradientMap: grad });

    // --- Kaminarimon Gate (z = 30) ---
    const gate = new THREE.Group();
    gate.position.set(KAMINARIMON_POS.x, 0, KAMINARIMON_POS.z);

    // Left & right vermilion side halls housing Fūjin & Raijin silhouettes
    for (const side of [-1, 1]) {
      const sx = side * 5.6;
      const wing = Toon.makeOutlinedMesh(new THREE.BoxGeometry(4.4, 5.4, 3.6), 0xc83e2b, {}, 1.02);
      wing.position.set(sx, 2.7, 0);
      const alcove = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 0.35), darkWoodMat);
      alcove.position.set(sx, 2.2, 1.72);
      // Guardian deity silhouette statue (Fūjin/Raijin)
      const statue = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.9, 8), bronzeMat);
      statue.position.set(sx, 1.9, 1.88);
      const statueHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), bronzeMat);
      statueHead.position.set(sx, 3.05, 1.88);
      gate.add(wing, alcove, statue, statueHead);

      boxColliders.push({
        minX: sx - 2.35, maxX: sx + 2.35,
        minZ: KAMINARIMON_POS.z - 2.0, maxZ: KAMINARIMON_POS.z + 2.0
      });
    }

    // Upper gate beam, gold tie-beam, and majestic tiered dark-tiled roof
    const lintel = Toon.makeOutlinedMesh(new THREE.BoxGeometry(16.2, 1.15, 3.8), 0xc83e2b, {}, 1.02);
    lintel.position.set(0, 5.85, 0);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.28, 4.05), goldMat);
    goldBand.position.set(0, 5.3, 0);

    const roofLow = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.72, 6.2), roofMat);
    roofLow.position.set(0, 6.75, 0);
    const roofHigh = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 7.6, 3.2, 4), roofMat);
    roofHigh.rotation.y = Math.PI / 4;
    roofHigh.scale.set(1.75, 1.0, 0.65);
    roofHigh.position.set(0, 8.65, 0);
    const roofRidge = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.42, 0.55), goldMat);
    roofRidge.position.set(0, 10.2, 0);

    // Sign plaque "風雷神門" above the lantern
    const plaqueTex = makeSignTexture('風雷神門', 'KAMINARIMON', '#1c1917', '#facc15', '#eab308');
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.25), new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide }));
    plaque.position.set(0, 6.1, 2.02);

    // Giant Iconic Red Lantern (雷門 大提灯)
    const lanternTex = makeLanternTexture('雷', '門');
    const lanternBody = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.48, 3.15, 18),
      new THREE.MeshBasicMaterial({ map: lanternTex })
    );
    lanternBody.position.set(0, 3.65, 0);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.42, 0.42, 14), darkWoodMat);
    capTop.position.set(0, 5.35, 0);
    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.0, 0.42, 14), darkWoodMat);
    capBot.position.set(0, 1.95, 0);
    const goldRimTop = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.09, 6, 18), goldMat);
    goldRimTop.rotation.x = Math.PI / 2;
    goldRimTop.position.set(0, 5.14, 0);
    const goldRimBot = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.09, 6, 18), goldMat);
    goldRimBot.rotation.x = Math.PI / 2;
    goldRimBot.position.set(0, 2.16, 0);

    gate.add(lintel, goldBand, roofLow, roofHigh, roofRidge, plaque, lanternBody, capTop, capBot, goldRimTop, goldRimBot);
    group.add(gate);

    // --- Asakusa Ginza Line Station Canopy (z = 48.2, behind return pad) ---
    const st = new THREE.Group();
    st.position.set(0, 0, 48.8);
    const stWall = Toon.makeOutlinedMesh(new THREE.BoxGeometry(8.8, 4.2, 2.2), 0x8c3b2b, {}, 1.02);
    stWall.position.y = 2.1;
    const stBand = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.55, 2.4), goldMat); // Ginza Line orange-gold band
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

    // --- Traditional Rickshaw (人力車) parked near Kaminarimon Plaza ---
    const rick = new THREE.Group();
    rick.position.set(RICKSHAW_POS.x, 0, RICKSHAW_POS.z);
    rick.rotation.y = -0.35;
    const wheelGeo = new THREE.TorusGeometry(0.75, 0.08, 7, 16);
    const wheelL = new THREE.Mesh(wheelGeo, darkWoodMat);
    wheelL.rotation.y = Math.PI / 2;
    wheelL.position.set(-0.78, 0.75, 0);
    const wheelR = wheelL.clone();
    wheelR.position.x = 0.78;
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 1.1), darkRedMat);
    carriage.position.set(0, 1.1, 0);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.9, 0.72), roofMat);
    hood.position.set(0, 1.85, -0.2);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 0.8), creamMat);
    cushion.position.set(0, 1.15, 0.14);
    const shaftGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6);
    const shaftL = new THREE.Mesh(shaftGeo, darkWoodMat);
    shaftL.rotation.x = Math.PI / 2;
    shaftL.position.set(-0.42, 0.75, 1.45);
    const shaftR = shaftL.clone();
    shaftR.position.x = 0.42;
    rick.add(wheelL, wheelR, carriage, hood, cushion, shaftL, shaftR);
    group.add(rick);
    colliders.push({ x: RICKSHAW_POS.x, z: RICKSHAW_POS.z, r: 1.55 });
  }

  // 2. Nakamise Shopping Street (8 virtual stalls — heavily instanced!)
  function buildNakamiseStreet(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const n = ASAKUSA_SHOPS.length;

    const wallInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.4, 5.2, 8.6),
      new THREE.MeshToonMaterial({ color: 0xf6ead7, gradientMap: grad }),
      n
    );
    const roofInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(7.2, 0.72, 9.2),
      new THREE.MeshToonMaterial({ color: 0x2a2d3a, gradientMap: grad }),
      n
    );
    const beamInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.32, 0.42, 8.8),
      new THREE.MeshToonMaterial({ color: 0xc83e2b, gradientMap: grad }),
      n
    );
    const counterInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.95, 1.05, 6.8),
      new THREE.MeshToonMaterial({ color: 0x7c4a2d, gradientMap: grad }),
      n
    );
    const norenInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 1.0, 5.4),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      n
    );
    const postInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.12, 0.13, 3.8, 7),
      new THREE.MeshToonMaterial({ color: 0xc83e2b, gradientMap: grad }),
      n * 2
    );

    ASAKUSA_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);

      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(sh.x, 2.6, sh.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sh.x + faceDir * 0.25, 5.55, sh.z);
      dummy.rotation.set(0, 0, faceDir * -0.14);
      dummy.updateMatrix();
      roofInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(frontX + faceDir * 0.15, 3.75, sh.z);
      dummy.updateMatrix();
      beamInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(frontX + faceDir * 0.35, 0.52, sh.z);
      dummy.updateMatrix();
      counterInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(frontX + faceDir * 0.32, 3.05, sh.z);
      dummy.updateMatrix();
      norenInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.norenColor);
      norenInst.setColorAt(i, colTmp);

      // 2 vermilion front posts per stall
      for (let k = 0; k < 2; k++) {
        dummy.position.set(frontX + faceDir * 0.25, 1.9, sh.z + (k === 0 ? -3.8 : 3.8));
        dummy.updateMatrix();
        postInst.setMatrixAt(i * 2 + k, dummy.matrix);
      }

      // Storefront canvas signboard (<= 256x128, virtual name only)
      const sTex = makeSignTexture(sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signFg);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.3),
        new THREE.MeshBasicMaterial({ map: sTex })
      );
      sign.position.set(frontX + faceDir * 0.22, 4.45, sh.z);
      sign.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(sign);

      boxColliders.push({
        minX: sh.x - sh.w / 2 - 0.7,
        maxX: sh.x + sh.w / 2 + 0.7,
        minZ: sh.z - sh.d / 2 - 0.45,
        maxZ: sh.z + sh.d / 2 + 0.45
      });
    });

    wallInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    beamInst.instanceMatrix.needsUpdate = true;
    counterInst.instanceMatrix.needsUpdate = true;
    norenInst.instanceMatrix.needsUpdate = true;
    if (norenInst.instanceColor) norenInst.instanceColor.needsUpdate = true;
    postInst.instanceMatrix.needsUpdate = true;
    group.add(wallInst, roofInst, beamInst, counterInst, norenInst, postInst);

    // 24 Instanced Vermilion & Gold Chochin Lanterns lining Nakamise (3 draw calls total!)
    const lanternSpots = [];
    for (let z = 22; z >= -22; z -= 4) {
      lanternSpots.push([-5.55, 4.05, z]);
      lanternSpots.push([5.55, 4.05, z]);
    }
    const ln = lanternSpots.length;
    const lBodyInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.28, 0.26, 0.74, 10),
      new THREE.MeshBasicMaterial({ color: 0xe11d2a }),
      ln
    );
    const lGoldInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.29, 0.29, 0.14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      ln
    );
    const lCapInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.2, 0.24, 0.14, 8),
      new THREE.MeshToonMaterial({ color: 0x1c1917, gradientMap: grad }),
      ln
    );
    lanternSpots.forEach(([lx, ly, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, ly, lz);
      dummy.updateMatrix();
      lBodyInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, ly, lz);
      dummy.updateMatrix();
      lGoldInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, ly + 0.4, lz);
      dummy.updateMatrix();
      lCapInst.setMatrixAt(i, dummy.matrix);
    });
    lBodyInst.instanceMatrix.needsUpdate = true;
    lGoldInst.instanceMatrix.needsUpdate = true;
    lCapInst.instanceMatrix.needsUpdate = true;
    group.add(lBodyInst, lGoldInst, lCapInst);
  }

  // 3. Senso-ji Main Hall Silhouette, Incense Cauldron & Five-Story Pagoda (五重塔)
  function buildTemplePrecinct(group, grad) {
    const dummy = new THREE.Object3D();
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xc83e2b, gradientMap: grad });
    const roofMat = new THREE.MeshToonMaterial({ color: 0x262936, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xeab308, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x9ca3af, gradientMap: grad });
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x3b271c, gradientMap: grad });
    const bronzeMat = new THREE.MeshToonMaterial({ color: 0x4b5563, gradientMap: grad });

    // --- Incense Cauldron (常香炉, Jōkōro) at (0, -34) ---
    const jokoro = new THREE.Group();
    jokoro.position.set(JOKORO_POS.x, 0, JOKORO_POS.z);
    const jBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.55, 12), stoneMat);
    jBase.position.y = 0.28;
    const jBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.82, 0.95, 12), bronzeMat);
    jBowl.position.y = 1.0;
    const jRim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.1, 6, 16), goldMat);
    jRim.rotation.x = Math.PI / 2;
    jRim.position.y = 1.48;
    const jAsh = new THREE.Mesh(new THREE.CircleGeometry(1.02, 12), new THREE.MeshBasicMaterial({ color: 0xd6d3d1 }));
    jAsh.rotation.x = -Math.PI / 2;
    jAsh.position.y = 1.44;
    jokoro.add(jBase, jBowl, jRim, jAsh);
    group.add(jokoro);
    colliders.push({ x: JOKORO_POS.x, z: JOKORO_POS.z, r: 1.75 });

    // --- Senso-ji Main Hall (浅草寺 本堂) Silhouette at (0, -52) ---
    const hall = new THREE.Group();
    hall.position.set(SENSOJI_POS.x, 0, SENSOJI_POS.z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(24.0, 1.4, 11.2), stoneMat);
    plinth.position.y = 0.7;
    const stairs = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.9, 2.2), stoneMat);
    stairs.position.set(0, 0.45, 6.4);
    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(20.6, 6.2, 8.2), vermilionMat);
    hallBody.position.set(0, 4.5, -0.4);
    // 8 Instanced vermilion facade pillars (1 draw call)
    const pillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.32, 6.4, 8), vermilionMat, 8);
    [-9.2, -6.6, -4.0, -1.6, 1.6, 4.0, 6.6, 9.2].forEach((px, i) => {
      dummy.position.set(px, 4.5, 4.15);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pillars.setMatrixAt(i, dummy.matrix);
    });
    pillars.instanceMatrix.needsUpdate = true;
    // Swooping massive hip-and-gable roof + gold ridge
    const roofLower = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.9, 13.0), roofMat);
    roofLower.position.set(0, 8.0, 0.2);
    const roofMain = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 10.6, 5.4, 4), roofMat);
    roofMain.rotation.y = Math.PI / 4;
    roofMain.scale.set(1.85, 1.0, 0.88);
    roofMain.position.set(0, 11.1, -0.2);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.55, 0.72), goldMat);
    ridge.position.set(0, 13.8, -0.2);
    const hallSignTex = makeSignTexture('浅草寺 本堂', 'SENSO-JI MAIN HALL', '#1c1917', '#facc15', '#eab308');
    const hallSign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.6), new THREE.MeshBasicMaterial({ map: hallSignTex }));
    hallSign.position.set(0, 7.15, 4.45);
    const saisen = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.25), darkWoodMat);
    saisen.position.set(0, 1.9, 4.55);

    hall.add(plinth, stairs, hallBody, pillars, roofLower, roofMain, ridge, hallSign, saisen);
    group.add(hall);
    boxColliders.push({
      minX: SENSOJI_POS.x - 12.2, maxX: SENSOJI_POS.x + 12.2,
      minZ: SENSOJI_POS.z - 6.0, maxZ: SENSOJI_POS.z + 6.8
    });

    // --- Five-Story Pagoda (五重塔) at (-17.5, -42) — instanced 5 tiers (3 draw calls!) ---
    const pag = new THREE.Group();
    pag.position.set(PAGODA_POS.x, 0, PAGODA_POS.z);
    const pPlinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.1, 7.2), stoneMat);
    pPlinth.position.y = 0.55;

    const tierCoreInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), vermilionMat, 5);
    const tierEaveInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.42, 1), roofMat, 5);
    const tierGoldInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.16, 1), goldMat, 5);
    for (let t = 0; t < 5; t++) {
      const yBase = 1.1 + t * 3.1;
      const coreW = 4.6 - t * 0.48;
      const eaveW = 7.0 - t * 0.68;

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(0, yBase + 1.35, 0);
      dummy.scale.set(coreW, 2.7, coreW);
      dummy.updateMatrix();
      tierCoreInst.setMatrixAt(t, dummy.matrix);

      dummy.position.set(0, yBase + 2.82, 0);
      dummy.scale.set(eaveW, 1, eaveW);
      dummy.updateMatrix();
      tierEaveInst.setMatrixAt(t, dummy.matrix);

      dummy.position.set(0, yBase + 2.55, 0);
      dummy.scale.set(coreW + 0.35, 1, coreW + 0.35);
      dummy.updateMatrix();
      tierGoldInst.setMatrixAt(t, dummy.matrix);
    }
    tierCoreInst.instanceMatrix.needsUpdate = true;
    tierEaveInst.instanceMatrix.needsUpdate = true;
    tierGoldInst.instanceMatrix.needsUpdate = true;

    const topCap = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.9, 4), roofMat);
    topCap.rotation.y = Math.PI / 4;
    topCap.position.y = 17.6;
    const sorin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 5.2, 8), goldMat);
    sorin.position.y = 20.8;

    pag.add(pPlinth, tierCoreInst, tierEaveInst, tierGoldInst, topCap, sorin);
    group.add(pag);
    boxColliders.push({
      minX: PAGODA_POS.x - 4.0, maxX: PAGODA_POS.x + 4.0,
      minZ: PAGODA_POS.z - 4.0, maxZ: PAGODA_POS.z + 4.0
    });
  }

  // 4. Sumida Riverbank, Vermilion Bridge, Trees/Lamps & Distant Tokyo Skytree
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

    // --- Vermilion Arched Bridge across Sumida River (Azuma-bashi inspired) ---
    const bridge = new THREE.Group();
    bridge.position.set(BRIDGE_POS.x, 0, BRIDGE_POS.z);
    const bDeck = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.85, 6.2), stoneMat);
    bDeck.position.y = 1.4;
    const bSideL = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.9, 0.28), vermilionMat);
    bSideL.position.set(0, 2.25, -2.95);
    const bSideR = bSideL.clone();
    bSideR.position.z = 2.95;
    const archGeo = new THREE.TorusGeometry(9.6, 0.45, 8, 22, Math.PI);
    const archL = new THREE.Mesh(archGeo, vermilionMat);
    archL.position.set(0, 1.5, -2.95);
    const archR = archL.clone();
    archR.position.z = 2.95;
    const bPierL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 6.6), stoneMat);
    bPierL.position.set(-9.6, 0.6, 0);
    const bPierR = bPierL.clone();
    bPierR.position.x = 9.6;
    bridge.add(bDeck, bSideL, bSideR, archL, archR, bPierL, bPierR);
    group.add(bridge);

    // --- Distant Tokyo Skytree Silhouette across the river (66, -18) ---
    const tree = new THREE.Group();
    tree.position.set(SKYTREE_POS.x, 0, SKYTREE_POS.z);
    const skySilverMat = new THREE.MeshToonMaterial({ color: 0xdce6f2, gradientMap: grad });
    const skySteelMat = new THREE.MeshToonMaterial({ color: 0x94a3b8, gradientMap: grad });
    const skyGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    // Tripod base + tapered lower & upper tower shafts
    const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.8, 12, 3), skySilverMat);
    baseFoot.position.y = 6;
    const shaftLow = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 2.7, 22, 12), skySilverMat);
    shaftLow.position.y = 22;
    const temboDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.55, 3.4, 16), skySteelMat);
    temboDeck.position.y = 33.5;
    const temboGlow = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.22, 6, 20), skyGlowMat);
    temboGlow.rotation.x = Math.PI / 2;
    temboGlow.position.y = 33.6;
    const shaftMid = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, 11, 12), skySilverMat);
    shaftMid.position.y = 40.5;
    const galleria = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.65, 2.2, 16), skySteelMat);
    galleria.position.y = 46.5;
    const galleriaGlow = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.16, 6, 18), goldMat);
    galleriaGlow.rotation.x = Math.PI / 2;
    galleriaGlow.position.y = 46.5;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.72, 13.5, 10), skySilverMat);
    spire.position.y = 54.0;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    beacon.position.y = 60.9;
    tree.add(baseFoot, shaftLow, temboDeck, temboGlow, shaftMid, galleria, galleriaGlow, spire, beacon);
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
    const lampSpots = [
      [-6.0, 38], [6.0, 38], [-6.0, 26], [6.0, 26],
      [-6.0, -27], [6.0, -27], [17.5, 16], [17.5, -2],
      [24.2, 12], [24.2, -10], [24.2, -22], [14.5, -36]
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
      [-11.5, -30, 0], [11.5, -30, 0]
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

  // Shared NPC & pedestrian geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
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

  function buildAsakusaNpcMesh(def, done) {
    const G = getCharGeo();
    const root = new THREE.Group();
    root.position.set(def.x, 0, def.z);
    root.rotation.y = def.yaw || 0;
    root.add(Toon.makeContactShadow(0.65, 0.65));

    const pantsMat = Toon.toonMat(def.pantsColor || 0x334155);
    const legL = new THREE.Mesh(G.leg, pantsMat);
    legL.position.set(-0.12, 0.33, 0);
    const legR = new THREE.Mesh(G.leg, pantsMat);
    legR.position.set(0.12, 0.33, 0);
    root.add(legL, legR);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 1.02;
    root.add(bodyGroup);

    const outfitMat = Toon.toonMat(def.outfit || 0xc83e2b);
    const isKimono = def.id === 'as_kimono_tourist' || def.id === 'as_worshipper';
    const torso = new THREE.Mesh(isKimono ? G.kimono : G.torso, outfitMat);
    Toon.addOutline(torso, 1.06, 0x2d2424);
    bodyGroup.add(torso);
    if (isKimono) {
      const obi = new THREE.Mesh(G.obi, Toon.toonMat(0xfacc15));
      obi.position.y = 0.06;
      bodyGroup.add(obi);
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
    Toon.addOutline(head, 1.06, 0x2d2424);
    const hair = new THREE.Mesh(G.hair, Toon.toonMat(def.hair || 0x27272a));
    hair.position.y = 0.04;
    headGroup.add(head, hair);

    if (def.hat === 'cap') {
      const cap = new THREE.Mesh(G.cap, Toon.toonMat(0x1e293b));
      cap.position.y = 0.27;
      headGroup.add(cap);
    } else if (def.hat === 'beret') {
      const beret = new THREE.Mesh(G.cap, Toon.toonMat(0xb91c1c));
      beret.position.set(0.05, 0.29, 0);
      beret.rotation.z = -0.2;
      headGroup.add(beret);
    } else if (def.hat === 'glasses') {
      const gl = new THREE.Mesh(G.glasses, Toon.toonMat(0x2d2424));
      gl.position.set(0, 0.02, 0.27);
      headGroup.add(gl);
    }

    const ringColor = done ? 0x5f9e6e : (def.grade === 'C' ? 0xdc2626 : 0xeab308);
    const ringMat = new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.62 });
    const ring = new THREE.Mesh(G.ring, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    const gemMat = new THREE.MeshBasicMaterial({ color: ringColor });
    const gem = new THREE.Mesh(G.gem, gemMat);
    gem.position.y = 2.65;
    root.add(ring, gem);

    return { root, bodyGroup, headGroup, armL, armR, ringMat, gem, gemMat };
  }

  function buildPedestrians(group) {
    const G = getCharGeo();
    const routes = [
      { ax: -2.2, az: 24, bx: -2.2, bz: -22, outfit: 0xe11d48, hair: 0x1c1917, kimono: true, obi: 0xfde047, speed: 1.25 },
      { ax: 2.2, az: -20, bx: 2.2, bz: 23, outfit: 0x2563eb, hair: 0x3b271c, kimono: true, obi: 0xfb923c, speed: 1.3 },
      { ax: -1.1, az: -14, bx: -1.1, bz: 20, outfit: 0x059669, hair: 0x27272a, kimono: false, speed: 1.42 },
      { ax: 1.3, az: 18, bx: 1.3, bz: -18, outfit: 0xd97706, hair: 0x451a03, kimono: false, speed: 1.38 },
      { ax: -3.4, az: 36, bx: 3.4, bz: 36, outfit: 0x9333ea, hair: 0x1e293b, kimono: true, obi: 0xf472b6, speed: 1.18 },
      { ax: -7.5, az: -30, bx: 7.5, bz: -30, outfit: 0x0f766e, hair: 0x334155, kimono: false, speed: 1.22 },
      { ax: 20.5, az: 22, bx: 20.5, bz: -20, outfit: 0xb91c1c, hair: 0x1c1917, kimono: true, obi: 0xfacc15, speed: 1.28 },
      { ax: 10.5, az: 6, bx: 22.0, bz: 6, outfit: 0x334155, hair: 0x57534e, kimono: false, speed: 1.32 }
    ];
    const legMat = Toon.toonMat(0x334155);
    const skinMat = Toon.toonMat(0xffe1c6);

    peds = routes.map((r, idx) => {
      const root = new THREE.Group();
      const t0 = (idx * 0.19) % 1;
      const x = r.ax + (r.bx - r.ax) * t0;
      const z = r.az + (r.bz - r.az) * t0;
      root.position.set(x, 0, z);
      root.add(Toon.makeContactShadow(0.5, 0.52));

      const legL = new THREE.Mesh(G.leg, legMat);
      legL.position.set(-0.11, 0.33, 0);
      const legR = new THREE.Mesh(G.leg, legMat);
      legR.position.set(0.11, 0.33, 0);

      const torso = new THREE.Mesh(r.kimono ? G.kimono : G.torso, Toon.toonMat(r.outfit));
      torso.position.y = r.kimono ? 0.96 : 1.02;

      const head = new THREE.Mesh(G.head, skinMat);
      head.position.y = 1.66;
      const hair = new THREE.Mesh(G.hair, Toon.toonMat(r.hair));
      hair.position.y = 1.7;
      root.add(legL, legR, torso, head, hair);

      if (r.kimono) {
        const obi = new THREE.Mesh(G.obi, Toon.toonMat(r.obi || 0xfacc15));
        obi.position.y = 1.02;
        root.add(obi);
      }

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
    colliders = [];
    boxColliders = [];
    ambientPoints = null;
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

    // 3. Drifting golden lantern motes & soft incense wisps (84 particles <= 110 budget)
    const pCount = 84;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 48;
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

    // 5. 8 Asakusa NPCs
    npcs = ASAKUSA_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const model = buildAsakusaNpcMesh(def, done);
      group.add(model.root);
      colliders.push({ x: def.x, z: def.z, r: 0.72 });
      const labelEl = makeLabel(
        'world-marker npc-bubble interactive-marker' + (done ? ' done' : ''),
        `<span class="nb-name">${def.name} (${def.role})${done ? ' ✓' : ''}</span><span class="nb-title">${def.titleKo}</span>`
      );
      const entry = {
        ...def,
        done,
        phase: idx * 1.13,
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

    // 6. 8 Strolling Asakusa Pedestrians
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

  function refreshCompletionStates(study) {
    for (const n of npcs) {
      const done = isNpcDone(n, study);
      n.done = done;
      const col = done ? 0x5f9e6e : (n.grade === 'C' ? 0xdc2626 : 0xeab308);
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

    // Kaminarimon lantern marker
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(toMx(KAMINARIMON_POS.x), toMz(KAMINARIMON_POS.z), 4.0, 0, Math.PI * 2);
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
          arr[i] = (Math.random() - 0.5) * 46;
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

    // 3. 8 Asakusa NPCs idle animation, greeting wave, and label projection
    for (const n of npcs) {
      const m = n.model;
      const dx = player.x - n.x;
      const dz = player.z - n.z;
      const d = Math.hypot(dx, dz);
      const t = time + n.phase;
      m.bodyGroup.position.y = 1.02 + Math.sin(t * 2.3) * 0.024;
      m.headGroup.rotation.y = Math.sin(t * 0.65) * 0.17;
      if (d < 6.0) {
        m.armR.rotation.z = -2.1 + Math.sin(time * 7 + n.phase) * 0.35;
        m.root.rotation.y = Math.atan2(dx, dz);
      } else {
        m.armR.rotation.z = -0.14;
        m.root.rotation.y = n.yaw || 0;
      }
      m.gem.position.y = 2.65 + Math.sin(t * 3.0) * 0.12;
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

    // 4. Strolling Asakusa pedestrians + dedicated shitamachi speech bubbles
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
      const sw = Math.sin(time * 6.2 + p.phase) * 0.4;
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
      titleKo: '아사쿠사 · 스카이트리 지도',
      subtitleKo: '가미나리몬 · 나카미세 · 센소지 · 스미다강',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#e8dfd1',
      rects: [
        ...ASAKUSA_SHOPS.map((sh) => ({
          x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(185, 28, 28, 0.72)'
        })),
        { x: SENSOJI_POS.x, z: SENSOJI_POS.z, w: 22, d: 10, color: '#991b1b' },
        { x: PAGODA_POS.x, z: PAGODA_POS.z, w: 7.2, d: 7.2, color: '#b91c1c' }
      ],
      landmarks: [
        { x: SENSOJI_POS.x, z: SENSOJI_POS.z, label: '센소지 본당', kind: 'landmark', color: '#b91c1c' },
        { x: PAGODA_POS.x, z: PAGODA_POS.z, label: '오층탑', kind: 'landmark', color: '#dc2626' },
        { x: JOKORO_POS.x, z: JOKORO_POS.z, label: '상향로 (향로)', kind: 'landmark', color: '#d97706' },
        { x: 0, z: 0, label: '나카미세 거리', kind: 'landmark', color: '#ea580c' },
        { x: KAMINARIMON_POS.x, z: KAMINARIMON_POS.z, label: '가미나리몬', kind: 'landmark', color: '#dc2626' },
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
        jokoro: { ...JOKORO_POS },
        sensoji: { ...SENSOJI_POS },
        pagoda: { ...PAGODA_POS },
        rickshaw: { ...RICKSHAW_POS },
        bridge: { ...BRIDGE_POS },
        skytree: { ...SKYTREE_POS }
      },
      shops: ASAKUSA_SHOPS.map((s) => ({ id: s.id, signJa: s.signJa, signSub: s.signSub })),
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
