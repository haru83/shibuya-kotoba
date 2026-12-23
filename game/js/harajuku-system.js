// Phase 1: Harajuku Adjacent District (하라주쿠 인접 구역)
// Lazy-loaded via KotobaZones + KotobaLazy when entering zone 'harajuku'.
// Spec (§7.1, §7.3, §7.4):
//   - Landmarks: Takeshita-dori balloon arch (south), Meiji Jingu Hinoki Torii & forest grove (NW)
//   - Narrow pastel fashion alley with 6 virtual shops (canvas signs, zero real trademarks)
//   - 7 Harajuku NPCs (3 B-grade reassigned keigo lessons + 4 C-grade youth-vs-polite lessons)
//   - Dedicated Harajuku youth-slang pedestrian bubble pool (zero overlap with Shibuya)
//   - 0 new GLB files, canvas textures <= 512px, instanced repeating props for low draw calls
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const WORLD_HALF_X = 32;
  const WORLD_HALF_Z = 48;
  const PLAY_MIN_X = -22;
  const PLAY_MAX_X = 22;
  const PLAY_MIN_Z = -38;
  const PLAY_MAX_Z = 42;

  const OUTSKIRTS_EXIT = { x: 0, z: 40 };
  const ENTRY_SPAWN = { x: 0, z: 34, yaw: Math.PI };

  // Dedicated Harajuku youth-slang pedestrian lines (zero overlap with Shibuya).
  const HARAJUKU_PED_LINES = [
    { id: 'hj_ped_01', jp: 'このクレープ、めっちゃ映えるじゃん！', ko: '이 크레페 완전 사진 잘 나오네!', audio: 'assets/audio/harajuku/hj_ped_01.mp3' },
    { id: 'hj_ped_02', jp: '竹下通り、今日もカラフルでテンション上がる〜！', ko: '다케시타도리 오늘도 알록달록해서 텐션 올라가~!', audio: 'assets/audio/harajuku/hj_ped_02.mp3' },
    { id: 'hj_ped_03', jp: 'あのリボン、マジで可愛すぎない？', ko: '저 리본 진짜 너무 귀엽지 않아?', audio: 'assets/audio/harajuku/hj_ped_03.mp3' },
    { id: 'hj_ped_04', jp: 'プリクラ撮ってからカフェ行こうよ！', ko: '스티커 사진 찍고 카페 가자!', audio: 'assets/audio/harajuku/hj_ped_04.mp3' },
    { id: 'hj_ped_05', jp: 'そのパステルコーデ、めっちゃ似合ってる！', ko: '그 파스텔 코디 완전 잘 어울려!', audio: 'assets/audio/harajuku/hj_ped_05.mp3' },
    { id: 'hj_ped_06', jp: '明治神宮の森、涼しくてエモい雰囲気だね', ko: '메이지신궁 숲 시원하고 감성적인 분위기네', audio: 'assets/audio/harajuku/hj_ped_06.mp3' },
    { id: 'hj_ped_07', jp: '新作のいちごラテ、バズってるらしいよ！', ko: '신메뉴 딸기 라떼 요즘 엄청 유행이래!', audio: 'assets/audio/harajuku/hj_ped_07.mp3' },
    { id: 'hj_ped_08', jp: '推し色のバッグ見つけちゃった♪', ko: '최애 컬러 가방 찾아버렸어♪', audio: 'assets/audio/harajuku/hj_ped_08.mp3' },
    { id: 'hj_ped_09', jp: '原宿の路地って宝探しみたいでワクワクする！', ko: '하라주쿠 골목은 보물찾기 같아서 설레!', audio: 'assets/audio/harajuku/hj_ped_09.mp3' },
    { id: 'hj_ped_10', jp: 'やばい、限定スイーツ売り切れちゃうかも！', ko: '큰일났다, 한정 디저트 품절될지도!', audio: 'assets/audio/harajuku/hj_ped_10.mp3' },
    { id: 'hj_ped_11', jp: '鳥居の向こう、急に静かになるのが不思議だね', ko: '도리이 너머는 갑자기 조용해지는 게 신기하네', audio: 'assets/audio/harajuku/hj_ped_11.mp3' },
    { id: 'hj_ped_12', jp: 'ワンちゃんも原宿ファッション似合いそう！', ko: '강아지도 하라주쿠 패션 잘 어울릴 것 같아!', audio: 'assets/audio/harajuku/hj_ped_12.mp3' },
    { id: 'hj_ped_13', jp: 'バイト先の敬語と友達言葉、切り替えムズいよね', ko: '알바 경어랑 친구 말투 전환하기 어렵지', audio: 'assets/audio/harajuku/hj_ped_13.mp3' },
    { id: 'hj_ped_14', jp: '代々木公園から歩いて来られるの最高じゃん！', ko: '요요기 공원에서 걸어올 수 있어서 최고다!', audio: 'assets/audio/harajuku/hj_ped_14.mp3' }
  ];

  const HARAJUKU_BUMP_LINES = [
    { id: 'hj_bump_01', jp: 'おっと、ごめんね！大丈夫？', ko: '어이쿠, 미안해! 괜찮아?', audio: 'assets/audio/harajuku/hj_bump_01.mp3' },
    { id: 'hj_bump_02', jp: 'わっ、クレープ落とすとこだった！', ko: '앗, 크레페 떨어뜨릴 뻔했어!', audio: 'assets/audio/harajuku/hj_bump_02.mp3' },
    { id: 'hj_bump_03', jp: 'あ、びっくりした〜！気をつけてね！', ko: '앗, 깜짝이야~! 조심해!', audio: 'assets/audio/harajuku/hj_bump_03.mp3' },
    { id: 'hj_bump_04', jp: 'ごめんごめん、通りまーす！', ko: '미안 미안, 지나갈게~!', audio: 'assets/audio/harajuku/hj_bump_04.mp3' }
  ];

  // 4 C-grade dedicated Harajuku lessons (youth slang vs polite Japanese contrast).
  // Schema matches keigo.json so Study.buildRubyHtml, Study.keigoQuizExplanation,
  // Study.keigoVocabEntry, and Sound.playSequence (TTS fallback) work automatically.
  const CUSTOM_LESSONS = {
    hj_lesson_crepe: {
      id: 'hj_lesson_crepe',
      completionKind: 'zoneLessons',
      title: '크레페 가게: 젊은이 말 vs 정중한 주문',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/harajuku/hj_lesson_crepe_t1.mp3',
        'assets/audio/harajuku/hj_lesson_crepe_t2.mp3',
        'assets/audio/harajuku/hj_lesson_crepe_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '크레페 직원',
          text: 'いらっしゃいませ！いちごクレープ、今すごくバズってますよ！',
          pronunciation: 'いらっしゃいませ！いちごクレープ、いますごくバズってますよ！',
          translation: '어서 오세요! 딸기 크레페가 요즘 엄청 유행이에요!'
        },
        {
          speaker: '손님',
          text: 'わあ、めっちゃ美味しそう！すみません、いちごクレープを一ついただけますか？',
          pronunciation: 'わあ、めっちゃおいしそう！すみません、いちごクレープをひとついただけますか？',
          translation: '우와, 엄청 맛있어 보여요! 저기, 딸기 크레페 하나 주시겠어요?'
        },
        {
          speaker: '크레페 직원',
          text: 'かしこまりました！少々お待ちくださいませ。',
          pronunciation: 'かしこまりました！しょうしょうおまちくださいませ。',
          translation: '알겠습니다! 잠시만 기다려 주세요.'
        }
      ],
      grammarPoints: [
        {
          rule: 'めっちゃ vs とても・大変',
          explanation: '「めっちゃ」는 젊은이 말(간사이 유래 구어)로 "엄청"이라는 뜻입니다. 정중한 자리나 점원에게 말할 때는 「とても」나 「大変」으로 바꿔 말합니다.'
        },
        {
          rule: 'バズる vs 人気がある',
          explanation: '「バズる」는 SNS에서 폭발적으로 화제가 된다는 유행어입니다. 격식 있는 표현은 「人気がある(인기가 있다)」입니다.'
        }
      ],
      vocab: [
        { word: 'めっちゃ', reading: 'めっちゃ', meaning: '엄청, 매우 (젊은이 말)' },
        { word: 'バズる', reading: 'バズる', meaning: 'SNS에서 크게 유행하다' },
        { word: 'いただけますか', reading: 'いただけますか', meaning: '주시겠어요? (정중한 주문)' }
      ],
      quiz: [
        {
          question: '친구에게 쓰는 젊은이 말 「めっちゃ」를 점원이나 어른에게 정중하게 바꿔 말하면?',
          options: ['とても', 'マジで', 'やばい', 'エモい'],
          answer: 'とても',
          explanation: '「めっちゃ」는 친한 사이의 구어이고, 정중하게 "매우"를 표현할 때는 「とても」나 「大変」을 씁니다.'
        }
      ]
    },
    hj_lesson_fashion_slang: {
      id: 'hj_lesson_fashion_slang',
      completionKind: 'zoneLessons',
      title: '패션 학생: 「エモい・コーデ」와 정중한 칭찬',
      category: 'social',
      level: 1,
      audioFiles: [
        'assets/audio/harajuku/hj_lesson_fashion_slang_t1.mp3',
        'assets/audio/harajuku/hj_lesson_fashion_slang_t2.mp3',
        'assets/audio/harajuku/hj_lesson_fashion_slang_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '패션 학생',
          text: 'ねえ、そのコーデめっちゃエモいね！どこで買ったの？',
          pronunciation: 'ねえ、そのコーデめっちゃエモいね！どこでかったの？',
          translation: '있잖아, 그 코디 완전 감성적이다! 어디서 샀어?'
        },
        {
          speaker: '나',
          text: 'ありがとう！原宿の路地で見つけたんだ。',
          pronunciation: 'ありがとう！はらじゅくのろじでみつけたんだ。',
          translation: '고마워! 하라주쿠 골목에서 찾았어.'
        },
        {
          speaker: '패션 학생',
          text: 'まじで？お店の人に聞くときは「とても素敵ですね」って言うと丁寧だよ！',
          pronunciation: 'まじで？おみせのひとにきくときは「とてもすてきですね」っていうとていねいだよ！',
          translation: '진짜? 가게 직원분께 말할 때는 "정말 멋지네요"라고 하면 정중해!'
        }
      ],
      grammarPoints: [
        {
          rule: 'エモい vs 素敵ですね',
          explanation: '「エモい」는 감성적이고 멋지다는 젊은이 말입니다. 가게 직원이나 어른에게는 「とても素敵ですね(정말 멋지네요)」가 자연스럽습니다.'
        },
        {
          rule: 'まじで？ vs 本当ですか',
          explanation: '「まじで？」는 친한 사이의 "진짜?"이며, 정중하게는 「本当ですか(정말인가요?)」라고 합니다.'
        }
      ],
      vocab: [
        { word: 'コーデ', reading: 'コーデ', meaning: '코디 (コーディネート 줄임말)' },
        { word: 'エモい', reading: 'エモい', meaning: '감성적이다, 멋지다 (유행어)' },
        { word: '素敵', reading: 'すてき', meaning: '멋지다, 근사하다 (정중한 칭찬)' }
      ],
      quiz: [
        {
          question: '젊은이 말 「エモい」와 대비해 가게 직원이나 어른에게 정중하게 칭찬할 때 알맞은 표현은?',
          options: ['とても素敵ですね', 'まじヤバいね', 'めっちゃウケる', 'ちょーエモい'],
          answer: 'とても素敵ですね',
          explanation: '「エモい・ヤバい」는 또래 표현이고, 정중한 자리에서는 「とても素敵ですね」라고 칭찬합니다.'
        }
      ]
    },
    hj_lesson_photo_slang: {
      id: 'hj_lesson_photo_slang',
      completionKind: 'zoneLessons',
      title: '포토 부스: 줄임말 「プリ・盛れる」와 정중한 허가',
      category: 'social',
      level: 1,
      audioFiles: [
        'assets/audio/harajuku/hj_lesson_photo_slang_t1.mp3',
        'assets/audio/harajuku/hj_lesson_photo_slang_t2.mp3',
        'assets/audio/harajuku/hj_lesson_photo_slang_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '포토 부스 친구',
          text: 'ねえ、一緒にプリ撮ろうよ！この機種、めっちゃ盛れるんだって！',
          pronunciation: 'ねえ、いっしょにプリとろうよ！このきしゅ、めっちゃもれるんだって！',
          translation: '있잖아, 같이 스티커 사진 찍자! 이 기계 엄청 잘 나온대!'
        },
        {
          speaker: '나',
          text: 'いいね！あ、お店のスタッフさんにはどう頼めばいい？',
          pronunciation: 'いいね！あ、おみせのスタッフさんにはどうたのめばいい？',
          translation: '좋아! 아, 가게 직원분께는 어떻게 부탁하면 돼?'
        },
        {
          speaker: '포토 부스 친구',
          text: '「写真を撮ってもよろしいですか」って丁寧に聞けばバッチリだよ！',
          pronunciation: '「しゃしんをとってもよろしいですか」ってていねいにきけばバッチリだよ！',
          translation: '"사진을 찍어도 괜찮을까요?"라고 정중하게 여쭤보면 완벽해!'
        }
      ],
      grammarPoints: [
        {
          rule: 'プリ・盛れる (줄임말·유행어)',
          explanation: '「プリ」는 プリクラ(스티커 사진)의 줄임말이고, 「盛れる」는 사진이 실물보다 예쁘게 잘 나온다는 젊은이 말입니다.'
        },
        {
          rule: '〜てもよろしいですか',
          explanation: '「〜てもいい？」의 정중한 허가 표현으로, 가게 안에서 촬영 허락을 구할 때 유용합니다.'
        }
      ],
      vocab: [
        { word: 'プリ', reading: 'プリ', meaning: '스티커 사진 (プリクラ 줄임말)' },
        { word: '盛れる', reading: 'もれる', meaning: '사진이 예쁘게 잘 나오다 (유행어)' },
        { word: '写真', reading: 'しゃしん', meaning: '사진' }
      ],
      quiz: [
        {
          question: '친구 사이의 「プリ撮ろう」와 달리, 직원에게 정중하게 사진 촬영 허락을 구하는 말은?',
          options: ['写真を撮ってもよろしいですか', 'プリ撮っていい？', 'めっちゃ盛れるよ', 'マジで撮ろうよ'],
          answer: '写真を撮ってもよろしいですか',
          explanation: '가게나 시설 직원에게 촬영 허락을 구할 때는 「写真を撮ってもよろしいですか」라고 정중하게 말합니다.'
        }
      ]
    },
    hj_lesson_cafe_order: {
      id: 'hj_lesson_cafe_order',
      completionKind: 'zoneLessons',
      title: '베리 카페: 유행어 「映える」 vs 정중한 메뉴 질문',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/harajuku/hj_lesson_cafe_order_t1.mp3',
        'assets/audio/harajuku/hj_lesson_cafe_order_t2.mp3',
        'assets/audio/harajuku/hj_lesson_cafe_order_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '카페 직원',
          text: 'いらっしゃいませ！新作の抹茶ラテ、写真映えすると人気ですよ。',
          pronunciation: 'いらっしゃいませ！しんさくのまっちゃラテ、しゃしんばえするとにんきですよ。',
          translation: '어서 오세요! 신메뉴 말차 라떼가 사진이 잘 나와서 인기예요.'
        },
        {
          speaker: '손님',
          text: 'おすすめを教えていただけますか？甘さ控えめはできますか？',
          pronunciation: 'おすすめをおしえていただけますか？あまさひかえめはできますか？',
          translation: '추천 메뉴를 알려 주시겠어요? 덜 달게도 가능한가요?'
        },
        {
          speaker: '카페 직원',
          text: 'はい、承知いたしました。氷の量もお選びいただけます。',
          pronunciation: 'はい、しょうちいたしました。こおりのりょうもおえらびいただけます。',
          translation: '네, 알겠습니다. 얼음 양도 고르실 수 있습니다.'
        }
      ],
      grammarPoints: [
        {
          rule: '映える (ばえる) vs 見た目がきれい',
          explanation: '「映える」는 SNS에 올렸을 때 사진빨이 잘 받는다는 유행어입니다. 표준어 설명은 「見た目がきれい(보기에 예쁘다)」입니다.'
        },
        {
          rule: '教えていただけますか',
          explanation: '직원에게 추천 메뉴나 옵션을 정중하게 물을 때 쓰는 표현입니다.'
        }
      ],
      vocab: [
        { word: '映える', reading: 'ばえる', meaning: '사진빨이 잘 받다 (유행어)' },
        { word: '甘さ控えめ', reading: 'あまさひかえめ', meaning: '덜 달게' },
        { word: '承知いたしました', reading: 'しょうちいたしました', meaning: '알겠습니다 (정중한 승낙)' }
      ],
      quiz: [
        {
          question: '카페에서 직원에게 정중하게 추천 메뉴를 물어볼 때 알맞은 표현은?',
          options: ['おすすめを教えていただけますか', '映えるやつちょうだい', 'マジでうまいのある？', 'タピりたいんだけど'],
          answer: 'おすすめを教えていただけますか',
          explanation: '「〜ていただけますか」는 정중한 부탁 표현으로, 카페나 상점에서 추천을 물을 때 가장 자연스럽습니다.'
        }
      ]
    }
  };

  // 7 Harajuku NPCs (3 B-grade reassigned keigo lessons + 4 C-grade custom youth-vs-polite lessons).
  // Every NPC's role matches its dialogue speaker label (cycle 292 coherence).
  const HARAJUKU_NPCS = [
    {
      id: 'hj_crepe_staff',
      grade: 'C',
      name: '하나',
      role: '크레페 직원',
      titleKo: '크레페 가게 · 젊은이 말 vs 정중한 주문',
      x: -6.4, z: 16.0, yaw: Math.PI / 2,
      outfit: 0xff8fab, hair: 0x6b4226, hat: 'cap',
      type: 'zone_custom',
      refId: 'hj_lesson_crepe',
      customLesson: CUSTOM_LESSONS.hj_lesson_crepe
    },
    {
      id: 'hj_cafe_staff',
      grade: 'C',
      name: '유즈',
      role: '카페 직원',
      titleKo: '베리 카페 · 유행어 vs 정중한 주문',
      x: 6.4, z: 16.0, yaw: -Math.PI / 2,
      outfit: 0xfde047, hair: 0x7c4a2d, hat: 'beret',
      type: 'zone_custom',
      refId: 'hj_lesson_cafe_order',
      customLesson: CUSTOM_LESSONS.hj_lesson_cafe_order
    },
    {
      id: 'hj_student',
      grade: 'C',
      name: '리코',
      role: '패션 학생',
      titleKo: '개성 패션 · 에모이 vs 정중한 칭찬',
      x: 3.6, z: 8.5, yaw: -Math.PI * 0.72,
      outfit: 0xc084fc, hair: 0xfcd34d, hat: 'glasses',
      type: 'zone_custom',
      refId: 'hj_lesson_fashion_slang',
      customLesson: CUSTOM_LESSONS.hj_lesson_fashion_slang
    },
    {
      id: 'hj_fashion_clerk',
      grade: 'B',
      name: '미유',
      role: '패션 점원',
      titleKo: '파스텔 클로젯 · 옷 수선 경어',
      x: -6.4, z: 2.0, yaw: Math.PI / 2,
      outfit: 0x7de2c6, hair: 0xff9ebb, hat: 'beret',
      type: 'keigo',
      refId: 'clothing-alteration',
      speakerMap: { '토끼': '손님', '재단사 곰': '패션 점원' }
    },
    {
      id: 'hj_photobooth_friend',
      grade: 'C',
      name: '소라',
      role: '포토 부스 친구',
      titleKo: '캔디 포토 · 줄임말 vs 정중한 허가',
      x: -6.0, z: -10.5, yaw: Math.PI / 2,
      outfit: 0x60a5fa, hair: 0x312e81, hat: 'cap',
      type: 'zone_custom',
      refId: 'hj_lesson_photo_slang',
      customLesson: CUSTOM_LESSONS.hj_lesson_photo_slang
    },
    {
      id: 'hj_tourist',
      grade: 'B',
      name: '케이트',
      role: '관광객',
      titleKo: '하라주쿠 관광객 · 선물 인사 경어',
      x: 6.2, z: -11.5, yaw: -Math.PI / 2,
      outfit: 0xfb7185, hair: 0xb45309, hat: 'cap',
      type: 'keigo',
      refId: 'giving-gift',
      speakerMap: { '토끼': '관광객', '곰': '나' }
    },
    {
      id: 'hj_miko',
      grade: 'B',
      name: '아오이',
      role: '무녀',
      titleKo: '메이지신궁 숲 입구 · 신사 참배 예절',
      x: -4.8, z: -27.5, yaw: 0.45,
      outfit: 0xf8fafc, pantsColor: 0xdc2626, hair: 0x1e1b2e, hat: null,
      type: 'keigo',
      refId: 'shrine-visit',
      speakerMap: { '토끼': '참배객', '신사 직원 곰': '무녀' }
    }
  ];

  // 6 virtual Harajuku shops lining the narrow fashion alley (no real brand names).
  const HARAJUKU_SHOPS = [
    {
      id: 'hj_crepe', side: 'west', x: -10.4, z: 16, w: 6.8, d: 8.8, h: 6.4,
      wallColor: 0xffe4ec, trimColor: 0xff8fab, awningColor: 0xffb3c6,
      signJa: 'ミルキークレープ', signSub: 'MILKY CREPE · いちご', signBg: '#fff0f5', signFg: '#db2777',
      motif: 'crepe'
    },
    {
      id: 'hj_closet', side: 'west', x: -10.4, z: 2, w: 6.8, d: 9.2, h: 7.4,
      wallColor: 0xe6fbf4, trimColor: 0x7de2c6, awningColor: 0x99f6e4,
      signJa: 'パステルクロゼット', signSub: 'PASTEL CLOSET · FASHION', signBg: '#ecfdf5', signFg: '#0f766e',
      motif: 'fashion'
    },
    {
      id: 'hj_photo', side: 'west', x: -10.4, z: -12, w: 6.8, d: 9.2, h: 6.8,
      wallColor: 0xf3e8ff, trimColor: 0xc084fc, awningColor: 0xd8b4fe,
      signJa: 'キャンディフォト', signSub: 'CANDY PHOTO · プリクラ', signBg: '#faf5ff', signFg: '#7e22ce',
      motif: 'photo'
    },
    {
      id: 'hj_cafe', side: 'east', x: 10.4, z: 16, w: 6.8, d: 8.8, h: 6.6,
      wallColor: 0xfffbeb, trimColor: 0xfcd34d, awningColor: 0xfde68a,
      signJa: 'ベリーカフェ', signSub: 'BERRY CAFE · 抹茶ラテ', signBg: '#fefce8', signFg: '#b45309',
      motif: 'cafe'
    },
    {
      id: 'hj_ribbon', side: 'east', x: 10.4, z: 2, w: 6.8, d: 9.2, h: 7.6,
      wallColor: 0xfce7f3, trimColor: 0xf472b6, awningColor: 0xbae6fd,
      signJa: 'リボンブティック', signSub: 'RIBBON BOUTIQUE · 雑貨', signBg: '#fdf2f8', signFg: '#be185d',
      motif: 'ribbon'
    },
    {
      id: 'hj_studio', side: 'east', x: 10.4, z: -12, w: 6.8, d: 9.2, h: 7.0,
      wallColor: 0xecfeff, trimColor: 0x5eead4, awningColor: 0xfda4af,
      signJa: '原宿ポップスタジオ', signSub: 'POP STUDIO · STREET', signBg: '#f0fdfa', signFg: '#0f766e',
      motif: 'music'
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

  function makeLabel(className, html) {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = html;
    el.style.display = 'none';
    if (labelLayer) labelLayer.appendChild(el);
    return el;
  }

  function isNpcDone(npc, study) {
    const S = study || window.KotobaStudy;
    if (!S || !S.profile || !S.profile.completed) return false;
    if (npc.customLesson) {
      const bucket = npc.customLesson.completionKind || 'zoneLessons';
      return Array.isArray(S.profile.completed[bucket]) && S.profile.completed[bucket].includes(npc.customLesson.id);
    }
    return Array.isArray(S.profile.completed.keigo) && S.profile.completed.keigo.includes(npc.refId);
  }

  function getCompletedNpcCount(study) {
    let count = 0;
    for (const def of HARAJUKU_NPCS) {
      if (isNpcDone(def, study)) count++;
    }
    return count;
  }

  function makeSignTexture(title, sub, bg, fg, accent) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg || '#fff0f5';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = accent || fg || '#db2777';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = fg || '#db2777';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 60);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(sub || '', 128, 96);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Ground texture <= 512px per §7.4 asset budget guardrail.
  function makeHarajukuGroundTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const spanX = WORLD_HALF_X * 2;
    const spanZ = WORLD_HALF_Z * 2;
    const toX = (x) => ((x + WORLD_HALF_X) / spanX) * size;
    const toZ = (z) => ((z + WORLD_HALF_Z) / spanZ) * size;
    const scX = size / spanX;
    const scZ = size / spanZ;

    // 1. Base pastel blush/cream urban ground
    ctx.fillStyle = '#f6edf2';
    ctx.fillRect(0, 0, size, size);

    // 2. Meiji Jingu Forest Shade (North-West & North edge)
    const forestGrad = ctx.createRadialGradient(toX(-12), toZ(-34), 8, toX(-12), toZ(-34), 26 * scX);
    forestGrad.addColorStop(0, '#3e7d5c');
    forestGrad.addColorStop(0.65, '#68a982');
    forestGrad.addColorStop(1, 'rgba(104, 169, 130, 0)');
    ctx.fillStyle = forestGrad;
    ctx.beginPath();
    ctx.arc(toX(-12), toZ(-34), 26 * scX, 0, Math.PI * 2);
    ctx.fill();

    // Northern cedar edge strip
    ctx.fillStyle = 'rgba(58, 122, 88, 0.72)';
    ctx.fillRect(0, 0, size, toZ(-29));

    // 3. Narrow Takeshita-dori central pastel cobblestone alley (x: -6..+6, z: -26..+36)
    ctx.fillStyle = '#fdf4f7';
    ctx.fillRect(toX(-6.4), toZ(-26), 12.8 * scX, 62 * scZ);

    // Pastel pink & mint sidewalk curb stripes
    ctx.fillStyle = '#f4a7c1';
    ctx.fillRect(toX(-6.4), toZ(-24), 0.7 * scX, 52 * scZ);
    ctx.fillRect(toX(5.7), toZ(-24), 0.7 * scX, 52 * scZ);
    ctx.fillStyle = '#8ee3c8';
    ctx.fillRect(toX(-5.5), toZ(-24), 0.45 * scX, 52 * scZ);
    ctx.fillRect(toX(5.05), toZ(-24), 0.45 * scX, 52 * scZ);

    // Subtle pastel diamond paving rhythm along the street
    for (let wz = -22; wz <= 30; wz += 4) {
      ctx.fillStyle = (wz % 8 === 0) ? 'rgba(244, 167, 193, 0.25)' : 'rgba(142, 227, 200, 0.25)';
      ctx.fillRect(toX(-3.6), toZ(wz), 7.2 * scX, 1.8 * scZ);
    }

    // 4. South Entry Plaza (around Takeshita entrance & Yoyogi exit)
    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.arc(toX(0), toZ(35), 9.5 * scX, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f4a7c1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 5. Gravel shrine path (参道) from alley north end into Meiji Jingu Torii (-8, -32)
    ctx.strokeStyle = '#dfd8c8';
    ctx.lineWidth = 6.2 * scX;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(toX(0), toZ(-24));
    ctx.lineTo(toX(-8), toZ(-32));
    ctx.lineTo(toX(-10), toZ(-40));
    ctx.stroke();

    // Stone plaza circle around Meiji Jingu Torii entrance
    ctx.fillStyle = '#e7e2d4';
    ctx.beginPath();
    ctx.arc(toX(-8), toZ(-30), 6.2 * scX, 0, Math.PI * 2);
    ctx.fill();

    minimapCanvas = c;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Landmark 1: Iconic Takeshita-dori Balloon Arch Entrance (z = 26)
  function buildTakeshitaArch(group, grad) {
    const arch = new THREE.Group();
    arch.position.set(0, 0, 26);
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xfff8fb, gradientMap: grad });
    const pinkMat = new THREE.MeshToonMaterial({ color: 0xf472b6, gradientMap: grad });
    const mintMat = new THREE.MeshToonMaterial({ color: 0x5eead4, gradientMap: grad });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    // Twin left/right striped gate pillars (clear 12.6m central opening!)
    for (const sx of [-6.9, 6.9]) {
      const base = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.58, 0.7, 0.8, 10), 0xf4a7c1, {}, 1.04);
      base.position.set(sx, 0.4, 0);
      const col = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.42, 0.48, 5.8, 10), 0xfff8fb, {}, 1.04);
      col.position.set(sx, 3.6, 0);
      const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.45, 10), pinkMat);
      band1.position.set(sx, 2.2, 0);
      const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.45, 10), mintMat);
      band2.position.set(sx, 4.4, 0);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), goldMat);
      finial.position.set(sx, 6.85, 0);
      arch.add(base, col, band1, band2, finial);
      colliders.push({ x: sx, z: 26, r: 0.95 });
    }

    // Overhead arched truss & ribbon beams
    const topBeam = Toon.makeOutlinedMesh(new THREE.BoxGeometry(14.8, 0.55, 0.72), 0xf4a7c1, {}, 1.03);
    topBeam.position.set(0, 6.2, 0);
    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.24, 0.8), mintMat);
    subBeam.position.set(0, 5.75, 0);
    const crownArc = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.16, 8, 22, Math.PI), pinkMat);
    crownArc.position.set(0, 6.2, 0);
    arch.add(topBeam, subBeam, crownArc);

    // Instanced iconic Takeshita-dori pastel balloons crowning the arch (1 draw call!)
    const balloonColors = [0xff8fab, 0x8ee3c8, 0xfde047, 0xc084fc, 0x93c5fd];
    const balloonGeo = new THREE.SphereGeometry(0.46, 10, 8);
    const balloonMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const balloons = new THREE.InstancedMesh(balloonGeo, balloonMat, 11);
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const ang = Math.PI * (0.08 + t * 0.84);
      const bx = -Math.cos(ang) * 4.55;
      const by = 6.35 + Math.sin(ang) * 4.25;
      const sc = 0.85 + (i % 3) * 0.18;
      dummy.position.set(bx, by, (i % 2 === 0 ? 0.18 : -0.18));
      dummy.scale.set(sc, sc * 1.12, sc);
      dummy.updateMatrix();
      balloons.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(balloonColors[i % balloonColors.length]);
      balloons.setColorAt(i, colTmp);
    }
    balloons.instanceMatrix.needsUpdate = true;
    if (balloons.instanceColor) balloons.instanceColor.needsUpdate = true;
    arch.add(balloons);

    // Central bright signboard: 竹下通り · TAKESHITA STREET
    const signTex = makeSignTexture('竹下通り', 'TAKESHITA STREET · HARAJUKU', '#fff0f6', '#db2777', '#5eead4');
    const signBack = Toon.makeOutlinedMesh(new THREE.BoxGeometry(7.2, 2.05, 0.34), 0xfff8fb, {}, 1.03);
    signBack.position.set(0, 6.9, 0);
    const signFront = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.8),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    signFront.position.set(0, 6.9, 0.2);
    const signRear = signFront.clone();
    signRear.position.set(0, 6.9, -0.2);
    signRear.rotation.y = Math.PI;
    arch.add(signBack, signFront, signRear);

    group.add(arch);
  }

  // Landmark 2: Meiji Jingu Forest Entrance Motif (unpainted Hinoki cypress Otorii + cedar grove)
  function buildMeijiForestEntrance(group, grad) {
    const tx = -8;
    const tz = -32;
    const torii = new THREE.Group();
    torii.position.set(tx, 0, tz);
    torii.rotation.y = 0.58; // Angled gracefully toward the alley junction

    // Authentic Meiji Jingu unpainted cypress hinoki wood + dark bronze bands
    const woodColor = 0xb5895a;
    const bronzeMat = new THREE.MeshToonMaterial({ color: 0x3b332b, gradientMap: grad });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xe9b44c });

    for (const sx of [-3.4, 3.4]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.9, 10), bronzeMat);
      base.position.set(sx, 0.45, 0);
      const pillar = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.38, 0.48, 7.6, 10), woodColor, {}, 1.04);
      pillar.position.set(sx, 4.3, 0);
      pillar.rotation.z = sx < 0 ? -0.04 : 0.04;
      torii.add(base, pillar);
      const wx = tx + Math.cos(0.58) * sx;
      const wz = tz - Math.sin(0.58) * sx;
      colliders.push({ x: wx, z: wz, r: 0.85 });
    }
    // Kasagi (top lintel) + Shimaki + Nuki (lower tie beam) + Chrysanthemum crest emblem
    const kasagi = Toon.makeOutlinedMesh(new THREE.BoxGeometry(9.8, 0.72, 0.95), woodColor, {}, 1.03);
    kasagi.position.set(0, 8.15, 0);
    const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.22, 1.05), bronzeMat);
    kasagiCap.position.set(0, 8.58, 0);
    const nuki = Toon.makeOutlinedMesh(new THREE.BoxGeometry(8.6, 0.46, 0.56), woodColor, {}, 1.03);
    nuki.position.set(0, 6.45, 0);
    const gakuzuka = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, 0.52), woodColor);
    gakuzuka.position.set(0, 7.3, 0);
    const crest = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), goldMat);
    crest.position.set(0, 7.32, 0.28);
    torii.add(kasagi, kasagiCap, nuki, gakuzuka, crest);
    group.add(torii);

    // Traditional wooden shrine noticeboard beside the forest path
    const board = new THREE.Group();
    board.position.set(-1.6, 0, -29.4);
    board.rotation.y = 0.28;
    const bPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6), bronzeMat);
    bPostL.position.set(-1.1, 1.1, 0);
    const bPostR = bPostL.clone();
    bPostR.position.x = 1.1;
    const bRoof = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.8, 0.2, 0.72), 0x4b5563, {}, 1.04);
    bRoof.position.set(0, 2.32, 0);
    const bTex = makeSignTexture('明治神宮の森', 'MEIJI JINGU FOREST', '#f5f0e4', '#1f4d36', '#8b6a46');
    const bPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.05),
      new THREE.MeshBasicMaterial({ map: bTex, side: THREE.DoubleSide })
    );
    bPanel.position.set(0, 1.65, 0.04);
    board.add(bPostL, bPostR, bRoof, bPanel);
    group.add(board);
    colliders.push({ x: -1.6, z: -29.4, r: 1.0 });

    // Pair of stone lanterns framing the gravel approach
    const stoneMat = new THREE.MeshToonMaterial({ color: 0xbdb9ad, gradientMap: grad });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe4a3 });
    for (const [lx, lz] of [[-11.8, -26.8], [-2.8, -24.5]]) {
      const ln = new THREE.Group();
      ln.position.set(lx, 0, lz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.4, 6), stoneMat);
      base.position.y = 0.2;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.25, 6), stoneMat);
      shaft.position.y = 1.0;
      const fireBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.46), glowMat);
      fireBox.position.y = 1.85;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.44, 6), stoneMat);
      roof.position.y = 2.3;
      ln.add(base, shaft, fireBox, roof);
      group.add(ln);
      colliders.push({ x: lx, z: lz, r: 0.7 });
    }

    // Instanced Meiji Jingu Cedar & Deep-Forest Canopy Grove (28 trees in 3 draw calls!)
    const treeSpots = [
      [-18, -36, 1.35], [-13, -38, 1.4], [-6, -39, 1.3], [1, -38, 1.25], [8, -37, 1.2], [15, -35, 1.15],
      [-21, -30, 1.3], [-16, -29, 1.2], [6, -30, 1.15], [14, -29, 1.2], [20, -28, 1.15],
      [-22, -22, 1.25], [-18, -21, 1.1], [19, -20, 1.1],
      [-22, -10, 1.15], [-21, 4, 1.1], [-22, 18, 1.15], [-20, 30, 1.1],
      [21, -8, 1.1], [21, 8, 1.15], [21, 24, 1.1], [18, 34, 1.05],
      [-14, 38, 1.1], [13, 38, 1.1], [-16, -34, 1.15], [-1, -35, 1.25], [11, -33, 1.15], [-20, -35, 1.2]
    ];
    const n = treeSpots.length;
    const trunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.24, 0.4, 3.6, 7),
      new THREE.MeshToonMaterial({ color: 0x563d2d, gradientMap: grad }),
      n
    );
    const canopyLow = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.15, 3.4, 8),
      new THREE.MeshToonMaterial({ color: 0x2a6049, gradientMap: grad }),
      n
    );
    const canopyHigh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.45, 2.8, 8),
      new THREE.MeshToonMaterial({ color: 0x3f8463, gradientMap: grad }),
      n
    );
    const dummy = new THREE.Object3D();
    treeSpots.forEach(([x, z, sc], i) => {
      dummy.position.set(x, 1.8 * sc, z);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 4.1 * sc, z);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      canopyLow.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 6.2 * sc, z);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      canopyHigh.setMatrixAt(i, dummy.matrix);

      if (x >= PLAY_MIN_X - 1 && x <= PLAY_MAX_X + 1 && z >= PLAY_MIN_Z - 1 && z <= PLAY_MAX_Z + 1) {
        colliders.push({ x, z, r: 1.1 * sc });
      }
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyLow.instanceMatrix.needsUpdate = true;
    canopyHigh.instanceMatrix.needsUpdate = true;
    group.add(trunkMesh, canopyLow, canopyHigh);
  }

  // 6 ordered pastel Harajuku shops with distinct code-generated motifs & canvas signs.
  function buildAlleyShops(group, grad) {
    const glassMat = new THREE.MeshToonMaterial({ color: 0xdbeafe, gradientMap: grad });
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xfffdfd, gradientMap: grad });
    const darkMat = new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad });

    for (const sh of HARAJUKU_SHOPS) {
      const g = new THREE.Group();
      g.position.set(sh.x, 0, sh.z);
      const faceDir = sh.side === 'west' ? 1 : -1; // +1 faces East (+X), -1 faces West (-X)
      const frontX = faceDir * (sh.w / 2);

      // Main pastel building block + roof parapet
      const body = Toon.makeOutlinedMesh(new THREE.BoxGeometry(sh.w, sh.h, sh.d), sh.wallColor, {}, 1.02);
      body.position.y = sh.h / 2;
      const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(sh.w + 0.25, 0.55, sh.d + 0.25),
        new THREE.MeshToonMaterial({ color: sh.trimColor, gradientMap: grad })
      );
      parapet.position.y = sh.h + 0.25;
      g.add(body, parapet);

      // Slanted pastel awning along the alley facade
      const awning = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.5, 0.16, sh.d - 0.8), sh.awningColor, {}, 1.03);
      awning.position.set(frontX + faceDir * 0.65, 3.15, 0);
      awning.rotation.z = faceDir * -0.24;
      g.add(awning);

      // Large boutique display window
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, sh.d - 2.2), glassMat);
      win.position.set(frontX + faceDir * 0.02, 1.5, 0);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, sh.d - 1.8), whiteMat);
      sill.position.set(frontX + faceDir * 0.1, 0.45, 0);
      g.add(win, sill);

      // Canvas storefront signboard (<= 256x128)
      const sTex = makeSignTexture(sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signFg);
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 1.5),
        new THREE.MeshBasicMaterial({ map: sTex })
      );
      signMesh.position.set(frontX + faceDir * 0.14, 4.65, 0);
      signMesh.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(signMesh);

      // Distinct shop-specific 3D silhouette motif (no trademark copies)
      if (sh.motif === 'crepe') {
        // Giant cute crepe-cone emblem on parapet + counter display cones
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.7, 10), new THREE.MeshToonMaterial({ color: 0xfde68a, gradientMap: grad }));
        cone.rotation.x = Math.PI;
        cone.position.set(frontX + faceDir * 0.3, sh.h + 1.15, 1.8);
        const cream = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), whiteMat);
        cream.position.set(frontX + faceDir * 0.3, sh.h + 2.05, 1.8);
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshToonMaterial({ color: 0xf43f5e, gradientMap: grad }));
        berry.position.set(frontX + faceDir * 0.35, sh.h + 2.68, 1.8);
        g.add(cone, cream, berry);
      } else if (sh.motif === 'ribbon') {
        // Giant sculpted pastel ribbon bow atop Ribbon Boutique!
        const bowMat = new THREE.MeshToonMaterial({ color: 0xff8fab, gradientMap: grad });
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), bowMat);
        knot.position.set(frontX + faceDir * 0.2, sh.h + 1.2, 0);
        const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 6), bowMat);
        wingL.rotation.x = Math.PI / 2;
        wingL.position.set(frontX + faceDir * 0.2, sh.h + 1.25, -1.0);
        const wingR = wingL.clone();
        wingR.rotation.x = -Math.PI / 2;
        wingR.position.z = 1.0;
        g.add(knot, wingL, wingR);
      } else if (sh.motif === 'photo') {
        // Purikura Photo Booth twin pastel curtains & lens emblem
        const boothMat = new THREE.MeshToonMaterial({ color: 0xf0abfc, gradientMap: grad });
        const curtainMat = new THREE.MeshToonMaterial({ color: 0xf9a8d4, gradientMap: grad });
        for (const bz of [-1.8, 1.8]) {
          const frame = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.95, 2.45, 1.85), 0xf0abfc, {}, 1.03);
          frame.position.set(frontX + faceDir * 0.5, 1.22, bz);
          const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.0), curtainMat);
          curtain.position.set(frontX + faceDir * 1.0, 1.15, bz);
          curtain.rotation.y = Math.PI / 2;
          g.add(frame, curtain);
        }
        const lensOuter = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 8, 18), boothMat);
        lensOuter.rotation.y = Math.PI / 2;
        lensOuter.position.set(frontX + faceDir * 0.25, sh.h + 1.25, 0);
        g.add(lensOuter);
      } else if (sh.motif === 'cafe') {
        // Sidewalk pastel parasol beside Berry Cafe (tucked against wall, clear of lane!)
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), darkMat);
        pole.position.set(frontX + faceDir * 1.1, 1.2, -2.6);
        const umb = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.5, 10), new THREE.MeshToonMaterial({ color: 0xfda4af, gradientMap: grad }));
        umb.position.set(frontX + faceDir * 1.1, 2.45, -2.6);
        g.add(pole, umb);
      } else if (sh.motif === 'music') {
        // Pop vinyl record emblem atop Pop Studio
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.14, 16), darkMat);
        disc.rotation.z = Math.PI / 2;
        disc.position.set(frontX + faceDir * 0.25, sh.h + 1.35, 0);
        const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 12), new THREE.MeshBasicMaterial({ color: 0x5eead4 }));
        lbl.rotation.z = Math.PI / 2;
        lbl.position.set(frontX + faceDir * 0.25, sh.h + 1.35, 0);
        g.add(disc, lbl);
      } else if (sh.motif === 'fashion') {
        // Pastel boutique display cubes in roof accent
        const acc = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), new THREE.MeshToonMaterial({ color: 0xf4a7c1, gradientMap: grad }));
        acc.position.set(frontX + faceDir * 0.2, sh.h + 1.25, 0);
        g.add(acc);
      }

      group.add(g);
      // Clean AABB collider covering the shop footprint + awning margin (leaves x in [-6.0, 6.0] clear!)
      boxColliders.push({
        minX: sh.x - sh.w / 2 - 0.65,
        maxX: sh.x + sh.w / 2 + 0.65,
        minZ: sh.z - sh.d / 2 - 0.55,
        maxZ: sh.z + sh.d / 2 + 0.55
      });
    }
  }

  // Orderly instanced alley streetlamps, overhead pastel bunting, and wall-tucked planters.
  function buildAlleyFurniture(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // 1. 10 Pastel Alley Streetlamps along x = ±6.1 (3 draw calls total!)
    const lampSpots = [
      [-6.1, 21.5], [6.1, 21.5], [-6.1, 9.2], [6.1, 9.2],
      [-6.1, -4.8], [6.1, -4.8], [-6.1, -18.5], [6.1, -18.5],
      [-5.6, 32.0], [5.6, 32.0]
    ];
    const poleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.08, 0.11, 4.2, 7),
      new THREE.MeshToonMaterial({ color: 0xfff8fb, gradientMap: grad }),
      lampSpots.length
    );
    const globeInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.28, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff4c2 }),
      lampSpots.length
    );
    lampSpots.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 2.1, lz);
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx + (lx < 0 ? 0.35 : -0.35), 4.25, lz);
      dummy.updateMatrix();
      globeInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.42 });
    });
    poleInst.instanceMatrix.needsUpdate = true;
    globeInst.instanceMatrix.needsUpdate = true;
    group.add(poleInst, globeInst);

    // 2. 20 Overhead Pastel Bunting Pennants across Takeshita-dori (1 draw call!)
    const pennantColors = [0xff8fab, 0x8ee3c8, 0xfde047, 0xc084fc, 0x93c5fd];
    const pennantZ = [20, 10, 0, -10, -20];
    const pennantInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.32, 0.62, 3),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      pennantZ.length * 4
    );
    let pi = 0;
    for (const pz of pennantZ) {
      for (let k = 0; k < 4; k++) {
        const px = -3.9 + k * 2.6;
        const sag = Math.sin(((k + 0.5) / 4) * Math.PI) * 0.45;
        dummy.position.set(px, 5.55 - sag, pz);
        dummy.rotation.set(Math.PI, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        pennantInst.setMatrixAt(pi, dummy.matrix);
        colTmp.setHex(pennantColors[pi % pennantColors.length]);
        pennantInst.setColorAt(pi, colTmp);
        pi++;
      }
    }
    pennantInst.instanceMatrix.needsUpdate = true;
    if (pennantInst.instanceColor) pennantInst.instanceColor.needsUpdate = true;
    group.add(pennantInst);

    // 3. 8 Wall-tucked Pastel Planters (2 draw calls total, strictly outside walkable lane)
    const planterSpots = [
      [-6.5, 22.8], [6.5, 22.8], [-6.5, 8.2], [6.5, 8.2],
      [-6.5, -5.8], [6.5, -5.8], [-6.5, -19.5], [6.5, -19.5]
    ];
    const boxInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.7, 0.55, 1.3),
      new THREE.MeshToonMaterial({ color: 0xfde2eb, gradientMap: grad }),
      planterSpots.length
    );
    const bushInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.45, 0),
      new THREE.MeshToonMaterial({ color: 0x6ee7b7, gradientMap: grad }),
      planterSpots.length
    );
    planterSpots.forEach(([px, pz], i) => {
      dummy.position.set(px, 0.28, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      boxInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 0.72, pz);
      dummy.scale.set(1.0, 0.85, 1.35);
      dummy.updateMatrix();
      bushInst.setMatrixAt(i, dummy.matrix);
    });
    boxInst.instanceMatrix.needsUpdate = true;
    bushInst.instanceMatrix.needsUpdate = true;
    group.add(boxInst, bushInst);
  }

  // Shared NPC & pedestrian geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
      leg: new THREE.CylinderGeometry(0.09, 0.1, 0.66, 7),
      torso: new THREE.CylinderGeometry(0.25, 0.33, 0.8, 9),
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

  function buildHarajukuNpcMesh(def, done) {
    const G = getCharGeo();
    const root = new THREE.Group();
    root.position.set(def.x, 0, def.z);
    root.rotation.y = def.yaw || 0;
    root.add(Toon.makeContactShadow(0.65, 0.65));

    const pantsMat = Toon.toonMat(def.pantsColor || 0x475569);
    const legL = new THREE.Mesh(G.leg, pantsMat);
    legL.position.set(-0.12, 0.33, 0);
    const legR = new THREE.Mesh(G.leg, pantsMat);
    legR.position.set(0.12, 0.33, 0);
    root.add(legL, legR);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 1.02;
    root.add(bodyGroup);

    const outfitMat = Toon.toonMat(def.outfit || 0xff8fab);
    const torso = new THREE.Mesh(G.torso, outfitMat);
    Toon.addOutline(torso, 1.06, 0x2d2424);
    bodyGroup.add(torso);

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
    const hair = new THREE.Mesh(G.hair, Toon.toonMat(def.hair || 0x3d2c2e));
    hair.position.y = 0.04;
    headGroup.add(head, hair);

    if (def.hat === 'cap') {
      const cap = new THREE.Mesh(G.cap, Toon.toonMat(0x334155));
      cap.position.y = 0.27;
      headGroup.add(cap);
    } else if (def.hat === 'beret') {
      const beret = new THREE.Mesh(G.cap, Toon.toonMat(0xf472b6));
      beret.position.set(0.05, 0.29, 0);
      beret.rotation.z = -0.2;
      headGroup.add(beret);
    } else if (def.hat === 'glasses') {
      const gl = new THREE.Mesh(G.glasses, Toon.toonMat(0x2d2424));
      gl.position.set(0, 0.02, 0.27);
      headGroup.add(gl);
    }

    const ringColor = done ? 0x5f9e6e : (def.grade === 'C' ? 0xf472b6 : 0xe9b44c);
    const ringMat = new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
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
      { ax: -2.4, az: 22, bx: -2.4, bz: -18, outfit: 0xff8fab, hair: 0x3d2c2e, speed: 1.55 },
      { ax: 2.4, az: -18, bx: 2.4, bz: 22, outfit: 0x8ee3c8, hair: 0x7c4a2d, speed: 1.45 },
      { ax: -1.1, az: -12, bx: -1.1, bz: 20, outfit: 0xc084fc, hair: 0xfcd34d, speed: 1.65 },
      { ax: 1.3, az: 19, bx: 1.3, bz: -15, outfit: 0xfde047, hair: 0x4b3621, speed: 1.5 },
      { ax: -3.2, az: 14, bx: -3.2, bz: -14, outfit: 0x93c5fd, hair: 0x1e293b, speed: 1.35 },
      { ax: 3.1, az: -8, bx: 3.1, bz: 17, outfit: 0xfda4af, hair: 0x5c3a21, speed: 1.4 },
      { ax: -1.8, az: -23, bx: -7.5, bz: -30, outfit: 0xa7f3d0, hair: 0x2d2424, speed: 1.25 },
      { ax: -4.2, az: 31, bx: 4.2, bz: 31, outfit: 0xf9a8d4, hair: 0x6b4226, speed: 1.3 }
    ];
    peds = routes.map((r, idx) => {
      const root = new THREE.Group();
      const t0 = (idx * 0.23) % 1;
      const x = r.ax + (r.bx - r.ax) * t0;
      const z = r.az + (r.bz - r.az) * t0;
      root.position.set(x, 0, z);
      root.add(Toon.makeContactShadow(0.5, 0.52));

      const legMat = Toon.toonMat(0x475569);
      const legL = new THREE.Mesh(G.leg, legMat);
      legL.position.set(-0.11, 0.33, 0);
      const legR = new THREE.Mesh(G.leg, legMat);
      legR.position.set(0.11, 0.33, 0);
      const torso = new THREE.Mesh(G.torso, Toon.toonMat(r.outfit));
      torso.position.y = 1.02;
      const head = new THREE.Mesh(G.head, Toon.toonMat(0xffe1c6));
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
        phase: idx * 1.3,
        bubbleCd: 2.5 + idx * 1.1
      };
    });
  }

  function spawnPedBubble(ped, isBump) {
    if (!bubbleLayer || labelsHidden || activeBubbles.length >= 2) return;
    const pool = isBump ? HARAJUKU_BUMP_LINES : HARAJUKU_PED_LINES;
    const idx = isBump ? (bumpDeckIdx++ % pool.length) : (pedDeckIdx++ % pool.length);
    const line = pool[idx];
    if (!line || activeBubbles.some((b) => b.lineId === line.id)) return;

    const el = document.createElement('div');
    el.className = 'ped-chat-bubble has-listen';
    const esc = (s) => (window.KotobaStudy && window.KotobaStudy.escapeHtml ? window.KotobaStudy.escapeHtml(s) : String(s || ''));
    const jpHtml = (window.KotobaStudy && window.KotobaStudy.annotateKanjiHtml)
      ? window.KotobaStudy.annotateKanjiHtml(line.jp, window.KotobaStudy.profile && window.KotobaStudy.profile.pitchAccentOn)
      : esc(line.jp);
    const koText = (window.KotobaI18n && window.KotobaI18n.locale !== 'ko')
      ? window.KotobaI18n.t(line.ko) : line.ko;

    el.innerHTML = `<div class="ped-bubble-row"><div class="ped-bubble-texts"><div class="ped-jp">${jpHtml}</div><div class="ped-ko">${esc(koText)}</div></div><button type="button" class="ped-listen-btn" aria-label="대사 듣기">${ico('volume')}</button></div>`;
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
    activeBubbles.push({ el, ped, lineId: line.id, life: 4.4 });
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

  function enter(group, fxLayer) {
    clear(group);
    active = true;

    if (fxLayer) {
      labelLayer = document.createElement('div');
      labelLayer.id = 'harajuku-labels';
      labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden;';
      fxLayer.appendChild(labelLayer);

      bubbleLayer = document.createElement('div');
      bubbleLayer.id = 'harajuku-bubbles';
      bubbleLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden;';
      fxLayer.appendChild(bubbleLayer);
    }

    const grad = Toon.getToonGradient();

    // 1. Ground plane (canvas texture <= 512px)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF_X * 2, WORLD_HALF_Z * 2),
      new THREE.MeshToonMaterial({ map: makeHarajukuGroundTexture(), gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // 2. Landmarks & Orderly Street Layout
    buildTakeshitaArch(group, grad);
    buildMeijiForestEntrance(group, grad);
    buildAlleyShops(group, grad);
    buildAlleyFurniture(group, grad);

    // 3. Drifting pastel blossom petals & forest sun-motes (90 particles <= 110 budget)
    const pCount = 90;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 44;
      pPos[i * 3 + 1] = 1.0 + Math.random() * 9.5;
      pPos[i * 3 + 2] = -36 + Math.random() * 76;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    ambientPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xffcce0, size: 0.32, transparent: true, opacity: 0.8, depthWrite: false })
    );
    group.add(ambientPoints);

    // 4. South Return Portal back to Yoyogi Forest Path (0, 40)
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 24),
      new THREE.MeshBasicMaterial({ color: 0x8fc79b, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(OUTSKIRTS_EXIT.x, 0.06, OUTSKIRTS_EXIT.z);
    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(2.25, 2.65, 28),
      new THREE.MeshBasicMaterial({ color: 0x6fae7c, side: THREE.DoubleSide })
    );
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(OUTSKIRTS_EXIT.x, 0.08, OUTSKIRTS_EXIT.z);
    group.add(pad, padRing);

    const pOutskirts = {
      id: 'return_outskirts',
      targetZone: 'outskirts',
      from: 'harajuku',
      x: OUTSKIRTS_EXIT.x,
      z: OUTSKIRTS_EXIT.z,
      r: 4.2,
      jpLabel: '森道',
      subLabel: '요요기 숲길로 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">代々木公園の森 (요요기 숲길)</span><span class="nb-title">돌아가기</span>`
      )
    };
    pOutskirts.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pOutskirts });
      }
    });
    portals.push(pOutskirts);

    // 5. 7 Harajuku NPCs (B/C grades)
    npcs = HARAJUKU_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const model = buildHarajukuNpcMesh(def, done);
      group.add(model.root);
      colliders.push({ x: def.x, z: def.z, r: 0.72 });
      const labelEl = makeLabel(
        'world-marker npc-bubble interactive-marker' + (done ? ' done' : ''),
        `<span class="nb-name">${def.name} (${def.role})${done ? ' ✓' : ''}</span><span class="nb-title">${def.titleKo}</span>`
      );
      const entry = {
        ...def,
        done,
        phase: idx * 1.17,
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

    // 6. 8 Strolling Harajuku Pedestrians
    buildPedestrians(group);

    // Compute exact mesh/instancedMesh draw-call metrics for §7.4 guardrail checks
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
      pedLineCount: HARAJUKU_PED_LINES.length,
      bumpLineCount: HARAJUKU_BUMP_LINES.length,
      particleCount: pCount,
      glbBytes: 0,
      maxTexturePx: 512
    };

    return {
      spawnPos: { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z },
      spawnYaw: ENTRY_SPAWN.yaw
    };
  }

  function resolveCollision(nx, nz) {
    let x = Math.max(PLAY_MIN_X, Math.min(PLAY_MAX_X, nx));
    let z = Math.max(PLAY_MIN_Z, Math.min(PLAY_MAX_Z, nz));

    // AABB shop building colliders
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

    // Circular pillar, tree, lamp & NPC colliders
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
      const col = done ? 0x5f9e6e : (n.grade === 'C' ? 0xf472b6 : 0xe9b44c);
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
      ctx.fillStyle = '#f6edf2';
      ctx.fillRect(0, 0, w, h);
    }

    const toMx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * w;
    const toMz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * h;

    // Shop footprints
    ctx.fillStyle = 'rgba(244, 167, 193, 0.72)';
    for (const sh of HARAJUKU_SHOPS) {
      const rx = toMx(sh.x - sh.w / 2);
      const rz = toMz(sh.z - sh.d / 2);
      const rw = (sh.w / (WORLD_HALF_X * 2)) * w;
      const rd = (sh.d / (WORLD_HALF_Z * 2)) * h;
      ctx.fillRect(rx, rz, rw, rd);
    }

    // Meiji Jingu Torii marker
    ctx.fillStyle = '#3f8463';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(toMx(-8), toMz(-32), 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Exit portal back to Yoyogi
    for (const p of portals) {
      ctx.fillStyle = '#6fae7c';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMx(p.x), toMz(p.z), 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 7 NPC dots
    for (const n of npcs) {
      ctx.fillStyle = n.done ? '#5f9e6e' : (n.grade === 'C' ? '#f472b6' : '#e9b44c');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(toMx(n.x), toMz(n.z), 3.1, 0, Math.PI * 2);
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

    // 1. Ambient drifting pastel petals
    if (ambientPoints) {
      const arr = ambientPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(time * 0.8 + i) * 0.35 * dt;
        arr[i + 1] -= 0.42 * dt;
        if (arr[i + 1] < 0.4) {
          arr[i + 1] = 10 + Math.random() * 2;
          arr[i] = (Math.random() - 0.5) * 40;
          arr[i + 2] = -34 + Math.random() * 72;
        }
      }
      ambientPoints.geometry.attributes.position.needsUpdate = true;
    }

    let nearest = null;
    let bestD = 4.6;

    // 2. Exit portal projection & proximity
    for (const p of portals) {
      const d = Math.hypot(player.x - p.x, player.z - p.z);
      const sp = projectToScreen(new THREE.Vector3(p.x, 2.2, p.z));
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

    // 3. 7 Harajuku NPCs idle animation, greeting wave, and label projection
    for (const n of npcs) {
      const m = n.model;
      const dx = player.x - n.x;
      const dz = player.z - n.z;
      const d = Math.hypot(dx, dz);
      const t = time + n.phase;
      m.bodyGroup.position.y = 1.02 + Math.sin(t * 2.4) * 0.025;
      m.headGroup.rotation.y = Math.sin(t * 0.7) * 0.18;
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

    // 4. Strolling Harajuku pedestrians + dedicated youth-slang speech bubbles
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
      const sw = Math.sin(time * 6.5 + p.phase) * 0.42;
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

  window.ShibuyaHarajuku = {
    enter,
    clear,
    update,
    drawMinimap,
    resolveCollision,
    refreshCompletionStates,
    getCompletedNpcCount,
    hideLabels,
    showLabels,
    isActive: () => active,
    getStats: () => (buildStats ? { ...buildStats } : null),
    getMetadata: () => ({
      entrySpawn: { ...ENTRY_SPAWN },
      exitPortal: { ...OUTSKIRTS_EXIT },
      bounds: { minX: PLAY_MIN_X, maxX: PLAY_MAX_X, minZ: PLAY_MIN_Z, maxZ: PLAY_MAX_Z },
      shops: HARAJUKU_SHOPS.map((s) => ({ id: s.id, signJa: s.signJa, signSub: s.signSub })),
      npcs: HARAJUKU_NPCS.map((n) => ({
        id: n.id, grade: n.grade, name: n.name, role: n.role, titleKo: n.titleKo,
        type: n.type, refId: n.refId, speakerMap: n.speakerMap || null,
        customLesson: n.customLesson || null
      })),
      pedLines: HARAJUKU_PED_LINES.slice(),
      bumpLines: HARAJUKU_BUMP_LINES.slice()
    })
  };
})();
