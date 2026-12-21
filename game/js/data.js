(function () {
  window.KotobaData = {
    // Cycle 62: `weak` means the element to ATTACK WITH in every mode
    // (world/boss/dungeon/outskirts). There is no beats-table anymore:
    // world/boss used to store the enemy's own element and break with
    // the element that beats it, the exact opposite of dungeon labels.
    elements: [
      { id: 'fire', kanji: '火', kana: 'ひ', label: '불', color: 0xff4d4d, hex: '#ff4d4d' },
      { id: 'ice', kanji: '氷', kana: 'こおり', label: '얼음', color: 0x38e8ff, hex: '#38e8ff' },
      { id: 'thunder', kanji: '雷', kana: 'かみなり', label: '번개', color: 0xffd53d, hex: '#ffd53d' },
      { id: 'wind', kanji: '風', kana: 'かぜ', label: '바람', color: 0x47ff9c, hex: '#47ff9c' }
    ],

    purgeSlots: [
      { id: 'shou', kanji: '衝', label: '충격', power: 1.15, radius: 1.5, color: 0x00f0ff },
      { id: 'ha', kanji: '破', label: '파쇄', power: 1.5, radius: 2.0, color: 0xff2a7a },
      { id: 'kai', kanji: '解', label: '해독', power: 1.3, radius: 2.3, color: 0x47ff9c },
      { id: 'baku', kanji: '爆', label: '폭발', power: 2.0, radius: 2.9, color: 0xffa62b },
      { id: 'zan', kanji: '斬', label: '참격', power: 1.4, radius: 1.8, color: 0xc084fc }
    ],

    buildings: [
      { id: 'shibuya109', type: 'cylinder', x: -24, z: -22, r: 8.5, h: 30, color: 0x263159, accent: 0xff2a7a, sign: '109 言葉', sub: 'ANIME RIVAL' },
      { id: 'qfront', type: 'box', x: 24, z: -22, w: 18, d: 14, h: 28, color: 0x1b2547, accent: 0x00f0ff, sign: '渋谷 言葉街', sub: 'KOTOBA VISION' },
      { id: 'station', type: 'box', x: 26, z: 22, w: 20, d: 14, h: 20, color: 0x22294a, accent: 0xff2a7a, sign: '渋谷駅 閉', sub: 'SUBWAY GATE' },
      { id: 'ramen_bldg', type: 'box', x: -25, z: 21, w: 16, d: 14, h: 18, color: 0x2a2344, accent: 0xffb703, sign: '一蘭 ラーメン', sub: 'RAMEN TAISHO' },
      { id: 'tower_n', type: 'box', x: 0, z: -38, w: 22, d: 12, h: 36, color: 0x161f3d, accent: 0x38e8ff, sign: '電脳書道', sub: 'BOSS ARENA' },
      { id: 'tower_w', type: 'box', x: -40, z: 0, w: 12, d: 22, h: 26, color: 0x1e2545, accent: 0xc084fc, sign: '言葉マート', sub: '24H KONBINI' },
      { id: 'tower_e', type: 'box', x: 40, z: 0, w: 12, d: 22, h: 30, color: 0x1b2342, accent: 0x47ff9c, sign: '渋谷センター', sub: 'BUSINESS KEIGO' }
    ],

    interactables: [
      {
        id: 'bb_shibuya',
        kind: 'billboard',
        dynamicSign: true,
        x: 15, z: -13,
        jpLabel: '解読',
        subLabel: '간판 해독',
        marker: '⚠ [渋谷] 글리치 간판 (무한 퀴즈)',
        speaker: 'AI WANGWANG // AR SCAN',
        hint: '渋谷(しぶや)는 시부야를 뜻합니다. 올바른 읽기를 고르세요!',
        jpHtml: '汚染看板: <ruby>渋谷<rt>しぶや</rt></ruby>スクランブル<ruby>交差点<rt>こうさてん</rt></ruby>',
        tts: 'しぶやスクランブルこうさてん',
        kr: '오염된 간판: 시부야 스크램블 교차로',
        choices: [
          { jp: 'しぶや (시부야)', kr: '지명', correct: true, reply: '해독 완료! 시부야 교차로의 노이즈가 정화되었습니다.' },
          { jp: 'しんじゅく (신주쿠)', kr: '지명', correct: false, reply: '오답! 渋谷는 しぶや라고 읽습니다.' },
          { jp: 'あきはばら (아키하바라)', kr: '지명', correct: false, reply: '오답! 渋谷는 しぶや입니다.' }
        ]
      },
      {
        id: 'npc_ramen',
        kind: 'npc',
        venue: 'ramen',
        x: -15, z: 15,
        jpLabel: '会話',
        subLabel: '접객 경어 회화',
        marker: '🍜 一蘭 라멘·식당 (성우 경어)',
        speaker: '大将 | TAISHO',
        hint: '麺の硬さ(めんのかたさ) = 면의 익힘 정도! 단단하게(かため) 주문해 보세요.',
        jpHtml: 'いらっしゃい！<ruby>麺<rt>めん</rt></ruby>の<ruby>硬<rt>かた</rt></ruby>さはどうしますか？',
        tts: 'いらっしゃい！めんのかたさはどうしますか？',
        kr: '어서 오세요! 면의 익힘 정도는 어떻게 하시겠어요?',
        choices: [
          { jp: 'かためでお願いします', kr: '단단하게(꼬들면) 부탁합니다', correct: true, reply: 'あいよ！かため一丁！HP가 완전히 회복되었습니다! (+HP 100%)' },
          { jp: 'お会計お願いします', kr: '계산 부탁합니다 (주문 전)', correct: false, reply: '아직 주문 전이잖아요! 면 익힘 정도를 골라주세요.' },
          { jp: '駅はどこですか', kr: '역은 어디인가요?', correct: false, reply: '라멘 주문부터 하시죠! かため / ふつう 중에 골라보세요.' }
        ]
      },
      {
        id: 'npc_konbini',
        kind: 'npc',
        venue: 'konbini',
        x: -29, z: 2,
        jpLabel: '買物',
        subLabel: '편의점·쇼핑 경어',
        marker: '🏪 言葉マート (쇼핑·생활 경어)',
        speaker: '言葉マート 점원'
      },
      {
        id: 'npc_109',
        kind: 'anime_npc',
        x: -15, z: -14,
        jpLabel: '名言',
        subLabel: '애니 성우 명대사',
        marker: '🎬 109 라이벌 (성우 연기 퀴즈)',
        speaker: '109 RIVAL'
      },
      {
        id: 'npc_office',
        kind: 'npc',
        venue: 'office',
        x: 28, z: -1,
        jpLabel: '敬語',
        subLabel: '비즈니스 경어',
        marker: '🏢 渋谷センター (비즈니스 경어)',
        speaker: '곰 부장님'
      },
      {
        id: 'seal_subway',
        kind: 'seal',
        x: 15, z: 15,
        jpLabel: '浄化',
        subLabel: '1인칭 복셀 파괴',
        marker: '⛔ [閉] 지하철 봉인 (1P 파괴)',
        action: 'purge'
      },
      {
        id: 'gate_boss',
        kind: 'boss_gate',
        x: 0, z: -28,
        jpLabel: '決戦',
        subLabel: '보스전 입장',
        marker: '🔥 METRO OVERLORD (보스전)',
        action: 'boss'
      }
    ],

    // element = the enemy's own element (body/projectile color);
    // weak = element to attack with (badge kanji + auto-select + BREAK).
    // Weak values preserve the pre-cycle-62 break element per enemy.
    initialEnemies: [
      { id: 'e1', name: '氷のモジバケ', element: 'ice', weak: 'fire', x: -7, z: -8, hp: 120 },
      { id: 'e2', name: '火のモジバケ', element: 'fire', weak: 'thunder', x: 9, z: -4, hp: 120 },
      { id: 'e3', name: '雷のモジバケ', element: 'thunder', weak: 'wind', x: -10, z: 6, hp: 130 },
      { id: 'e4', name: '風のモジバケ', element: 'wind', weak: 'ice', x: 6, z: 10, hp: 130 }
    ],

    ougiSentences: [
      { meaning: '나는 검을 휘두른다', tts: 'わたしはけんをふる', tokens: ['私', 'は', '剣', 'を', '振る'] },
      { meaning: '빛이 어둠을 가른다', tts: 'ひかりがやみをさく', tokens: ['光', 'が', '闇', 'を', '裂く'] },
      { meaning: '시부야에서 친구를 만났다', tts: 'しぶやでともだちにあった', tokens: ['渋谷', 'で', '友達', 'に', '会った'] },
      { meaning: '내일도 일본어를 공부한다', tts: 'あしたもにほんごをべんきょうする', tokens: ['明日', 'も', '日本語', 'を', '勉強する'] },
      { meaning: '라멘을 단단하게 부탁합니다', tts: 'ラーメンをかためでおねがいします', tokens: ['ラーメン', 'を', 'かため', 'で', 'お願いします'] },
      { meaning: '세계 최고의 모험가가 되겠다', tts: 'せかいいちのぼうけんしゃになる', tokens: ['世界一', 'の', '冒険者', 'に', 'なる'] },
      { meaning: '말의 힘으로 거리를 지킨다', tts: 'ことばのちからでまちをまもる', tokens: ['言葉', 'の', '力で', '街', 'を', '守る'] },
      { meaning: '감기에 걸리지 않도록 따뜻하게 잔다', tts: 'かぜをひかないようにあたたかくねる', tokens: ['風邪', 'を', '引かない', 'ように', '寝る'] },
      { meaning: '전철을 타고 시부야역에 간다', tts: 'でんしゃにのってしぶやえきにいく', tokens: ['電車', 'に', '乗って', '渋谷駅', 'へ行く'] },
      { meaning: '오늘도 잘 부탁드립니다', tts: 'きょうもよろしくおねがいいたします', tokens: ['今日', 'も', 'よろしく', 'お願い', 'いたします'] }
    ],

    bossParries: [
      {
        bossHtml: '<ruby>貴様<rt>きさま</rt></ruby>、<ruby>何者<rt>なにもの</rt></ruby>だ！ここを<ruby>通<rt>とお</rt></ruby>すわけにはいかん！',
        tts: 'きさま、なにものだ！ここをとおすわけにはいかん！',
        kr: '네놈, 누구냐! 여기를 지나가게 둘 수는 없다!',
        choices: [
          { tag: '言霊 COUNTER', jp: '失礼ですが、この街を解放しに来ました！', correct: true },
          { tag: '言霊 COUNTER', jp: 'ラーメンを一つください。', correct: false },
          { tag: '言霊 COUNTER', jp: 'すみません、帰ります…', correct: false }
        ]
      },
      {
        bossHtml: '<ruby>渋谷<rt>しぶや</rt></ruby>の<ruby>言葉<rt>ことば</rt></ruby>はすべて<ruby>消<rt>け</rt></ruby>え去るのだ！',
        tts: 'しぶやのことばはすべてきえさるのだ！',
        kr: '시부야의 말은 모두 사라질 것이다!',
        choices: [
          { tag: '言霊 COUNTER', jp: '言葉の力は絶対に消させない！', correct: true },
          { tag: '言霊 COUNTER', jp: '天気は晴れですね。', correct: false },
          { tag: '言霊 COUNTER', jp: 'わかりました、諦めます。', correct: false }
        ]
      }
    ],

    codexWords: [
      { jlpt: 'N5', jp: '渋谷 (しぶや)', kr: '시부야', ex: '渋谷スクランブル交差点を歩く。' },
      { jlpt: 'N4', jp: '硬さ (かたさ)', kr: '단단함, 면 익힘 정도', ex: '麺の硬さはどうしますか？' },
      { jlpt: 'N4', jp: '言葉 (ことば)', kr: '말, 언어, 언령', ex: '言葉の力でノイズを浄化する。' },
      { jlpt: 'N3', jp: '解放 (かいほう)', kr: '해방', ex: 'この街を解放しに来ました！' },
      { jlpt: 'N3', jp: '運休 (うんきゅう)', kr: '운행 중단', ex: '地下鉄がノイズで運休している。' }
    ],

    codexGrammar: [
      { jlpt: 'N5', jp: '〜は〜を + 동사', kr: '주어(は) + 목적어(を) + 서술어', ex: '私(は) + 剣(を) + 振る (나는 검을 휘두른다)' },
      { jlpt: 'N4', jp: '〜わけにはいかない', kr: '~할 수는 없다 (강한 불가)', ex: 'ここを通すわけにはいかん！' },
      { jlpt: 'N4', jp: '〜でお願いします', kr: '~(으)로 부탁합니다 (주문 표현)', ex: 'かためでお願いします。' }
    ]
  };
})();
