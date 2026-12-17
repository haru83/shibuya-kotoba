(function () {
  window.KotobaData = {
    elements: [
      { id: 'fire', kanji: '火', kana: 'ひ', label: '불', beats: 'ice', color: 0xff4d4d, hex: '#ff4d4d' },
      { id: 'ice', kanji: '氷', kana: 'こおり', label: '얼음', beats: 'wind', color: 0x38e8ff, hex: '#38e8ff' },
      { id: 'thunder', kanji: '雷', kana: 'かみなり', label: '번개', beats: 'fire', color: 0xffd53d, hex: '#ffd53d' },
      { id: 'wind', kanji: '風', kana: 'かぜ', label: '바람', beats: 'thunder', color: 0x47ff9c, hex: '#47ff9c' }
    ],

    purgeSlots: [
      { id: 'shou', kanji: '衝', label: '충격', power: 1.15, radius: 1.5, color: 0x00f0ff },
      { id: 'ha', kanji: '破', label: '파쇄', power: 1.5, radius: 2.0, color: 0xff2a7a },
      { id: 'kai', kanji: '解', label: '해독', power: 1.3, radius: 2.3, color: 0x47ff9c },
      { id: 'baku', kanji: '爆', label: '폭발', power: 2.0, radius: 2.9, color: 0xffa62b },
      { id: 'zan', kanji: '斬', label: '참격', power: 1.4, radius: 1.8, color: 0xc084fc }
    ],

    buildings: [
      // SHIBUYA 109 Cylindrical Landmark (North-West)
      { id: 'shibuya109', type: 'cylinder', x: -24, z: -22, r: 8.5, h: 30, color: 0x263159, accent: 0xff2a7a, sign: '109 言葉', sub: 'SHIBUYA FASHION' },
      // QFRONT Giant Screen Building (North-East)
      { id: 'qfront', type: 'box', x: 24, z: -22, w: 18, d: 14, h: 28, color: 0x1b2547, accent: 0x00f0ff, sign: '渋谷 言葉街', sub: 'KOTOBA VISION' },
      // Shibuya Station South-East (Purge Gate)
      { id: 'station', type: 'box', x: 26, z: 22, w: 20, d: 14, h: 20, color: 0x22294a, accent: 0xff2a7a, sign: '渋谷駅 閉', sub: 'SUBWAY GATE' },
      // Ramen Alley Building (South-West)
      { id: 'ramen_bldg', type: 'box', x: -25, z: 21, w: 16, d: 14, h: 18, color: 0x2a2344, accent: 0xffb703, sign: '一蘭 ラーメン', sub: 'RAMEN TAISHO' },
      // Outer Skyline Towers
      { id: 'tower_n', type: 'box', x: 0, z: -38, w: 22, d: 12, h: 36, color: 0x161f3d, accent: 0x38e8ff, sign: '電脳書道', sub: 'CYBER CALLIGRAPHY' },
      { id: 'tower_w', type: 'box', x: -40, z: 0, w: 12, d: 22, h: 26, color: 0x1e2545, accent: 0xc084fc, sign: '言葉マート', sub: '24H KONBINI' },
      { id: 'tower_e', type: 'box', x: 40, z: 0, w: 12, d: 22, h: 30, color: 0x1b2342, accent: 0x47ff9c, sign: '渋谷センター', sub: 'CENTER GAI' }
    ],

    interactables: [
      {
        id: 'bb_shibuya',
        kind: 'billboard',
        x: 15, z: -13,
        jpLabel: '解読',
        subLabel: '간판 해독',
        marker: '⚠ [渋谷] 글리치 간판',
        speaker: 'AI DRONE // AR SCAN',
        hint: '渋谷(しぶや)는 시부야를 뜻합니다. 올바른 읽기를 고르세요!',
        jpHtml: '汚染看板: <ruby>渋谷<rt>しぶや</rt></ruby>スクランブル<ruby>交差点<rt>こうさてん</rt></ruby>',
        tts: 'しぶやスクランブルこうさてん',
        kr: '오염된 간판: 시부야 스크램블 교차로',
        choices: [
          { jp: 'しぶや (시부야)', kr: '정확한 읽기', correct: true, reply: '해독 완료! 시부야 교차로의 노이즈가 정화되었습니다. (+¥2,500)' },
          { jp: 'しんじゅく (신주쿠)', kr: '다른 지역 이름', correct: false, reply: '오답! 渋谷는 しぶや라고 읽습니다.' },
          { jp: 'あきはばら (아키하바라)', kr: '다른 지역 이름', correct: false, reply: '오답! 渋谷는 しぶや입니다.' }
        ]
      },
      {
        id: 'npc_ramen',
        kind: 'npc',
        x: -15, z: 15,
        jpLabel: '会話',
        subLabel: '라멘 주문',
        marker: '🍜 大将 (라멘집 주문)',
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

    initialEnemies: [
      { id: 'e1', name: '氷のモジバケ', weak: 'ice', x: -7, z: -8, hp: 120 },
      { id: 'e2', name: '火のモジバケ', weak: 'fire', x: 9, z: -4, hp: 120 },
      { id: 'e3', name: '雷のモジバケ', weak: 'thunder', x: -10, z: 6, hp: 130 },
      { id: 'e4', name: '風のモジバケ', weak: 'wind', x: 6, z: 10, hp: 130 }
    ],

    ougiSentences: [
      {
        meaning: '나는 검을 휘두른다',
        tts: 'わたしはけんをふる',
        tokens: ['私', 'は', '剣', 'を', '振る']
      },
      {
        meaning: '빛이 어둠을 가른다',
        tts: 'ひかりがやみをさく',
        tokens: ['光', 'が', '闇', 'を', '裂く']
      }
    ],

    bossParries: [
      {
        bossHtml: '<ruby>貴様<rt>きさま</rt></ruby>、<ruby>何者<rt>なにもの</rt></ruby>だ！ここを<ruby>通<rt>とお</rt></ruby>すわけにはいかん！',
        tts: 'きさま、なにものだ！ここをとおすわけにはいかん！',
        kr: '네놈, 누구냐! 여기를 지나가게 둘 수는 없다!',
        choices: [
          { tag: '정중 반박 (PERFECT)', jp: '失礼ですが、この街を解放しに来ました！', correct: true },
          { tag: '상황 불일치', jp: 'ラーメンを一つください。', correct: false },
          { tag: '약한 대응', jp: 'すみません、帰ります…', correct: false }
        ]
      },
      {
        bossHtml: '<ruby>渋谷<rt>しぶや</rt></ruby>の<ruby>言葉<rt>ことば</rt></ruby>はすべて<ruby>消<rt>け</rt></ruby>え去るのだ！',
        tts: 'しぶやのことばはすべてきえさるのだ！',
        kr: '시부야의 말은 모두 사라질 것이다!',
        choices: [
          { tag: '강경 패링 (PERFECT)', jp: '言葉の力は絶対に消させない！', correct: true },
          { tag: '무관한 대답', jp: '天気は晴れですね。', correct: false },
          { tag: '포기', jp: 'わかりました、諦めます。', correct: false }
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
