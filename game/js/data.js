(function () {
  window.KotobaData = {
    // Cycle 62: `weak` means the element to ATTACK WITH in every mode
    // (world/boss/dungeon/outskirts). There is no beats-table anymore:
    // world/boss used to store the enemy's own element and break with
    // the element that beats it, the exact opposite of dungeon labels.
    elements: [
      { id: 'fire', kanji: '火', kana: 'ひ', label: '불', color: 0xd95d4e, hex: '#d95d4e' },
      { id: 'ice', kanji: '氷', kana: 'こおり', label: '얼음', color: 0x8fb4c2, hex: '#8fb4c2' },
      { id: 'thunder', kanji: '雷', kana: 'かみなり', label: '번개', color: 0xe9b44c, hex: '#e0aa3e' },
      { id: 'wind', kanji: '風', kana: 'かぜ', label: '바람', color: 0x8fc79b, hex: '#6fae7c' }
    ],

    purgeSlots: [
      { id: 'shou', kanji: '衝', label: '충격', power: 1.15, radius: 1.5, color: 0x8fb4c2 },
      { id: 'ha', kanji: '破', label: '파쇄', power: 1.5, radius: 2.0, color: 0xd96c75 },
      { id: 'kai', kanji: '解', label: '해독', power: 1.3, radius: 2.3, color: 0x8fc79b },
      { id: 'baku', kanji: '爆', label: '폭발', power: 2.0, radius: 2.9, color: 0xd98d5f },
      { id: 'zan', kanji: '斬', label: '참격', power: 1.4, radius: 1.8, color: 0xa97884 }
    ],

    buildings: [
      { id: 'shibuya109', type: 'cylinder', x: -24, z: -22, r: 8.5, h: 30, color: 0xf0d9dc, accent: 0xd96c75, sign: '109 言葉', sub: 'SHIBUYA' },
      { id: 'qfront', type: 'box', x: 24, z: -22, w: 18, d: 14, h: 28, color: 0xe8f0f0, accent: 0x5b9db8, sign: '渋谷 言葉街', sub: 'SHIBUYA' },
      { id: 'station', type: 'box', x: 26, z: 22, w: 20, d: 14, h: 20, color: 0xf0e2d0, accent: 0xc96f5a, sign: '渋谷駅', sub: 'STATION' },
      { id: 'ramen_bldg', type: 'box', x: -25, z: 21, w: 16, d: 14, h: 18, color: 0xf3dfc8, accent: 0xd98d5f, sign: 'ラーメン', sub: 'RAMEN' },
      { id: 'tower_n', type: 'box', x: 0, z: -38, w: 22, d: 12, h: 36, color: 0x354b52, accent: 0x9fcddd, sign: '墨書', sub: 'BOSS' },
      { id: 'tower_w', type: 'box', x: -40, z: 0, w: 12, d: 22, h: 26, color: 0xf7ead9, accent: 0xa97884, sign: '言葉マート', sub: 'KONBINI' },
      { id: 'tower_e', type: 'box', x: 40, z: 0, w: 12, d: 22, h: 30, color: 0xfff3d6, accent: 0x5f9e6e, sign: 'センター街', sub: 'KEIGO' }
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
        id: 'scramble_arena',
        kind: 'arena',
        x: -13, z: -6,
        jpLabel: '闘技',
        subLabel: '스크램블 전투 아레나',
        marker: '闘技場 스크램블 전투 아레나',
        action: 'combat_arena'
      },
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
      { meaning: '오늘도 잘 부탁드립니다', tts: 'きょうもよろしくおねがいいたします', tokens: ['今日', 'も', 'よろしく', 'お願い', 'いたします'] },
      // Cycle 179: pool 10 -> 40. The chant is the core combat
      // learning loop, but 10 sentences drawn with replacement
      // repeated constantly (12 draws: 6 distinct, one sentence
      // 4 times). New sentences keep 5 unique tokens (the chip UI
      // disables by token text) and favour vocab headwords so a
      // completed chant actually signals FSRS cards.
      { meaning: '나는 역으로 간다', tts: 'わたしはえきへいく', tokens: ['私', 'は', '駅', 'へ', '行く'] },
      { meaning: '오늘 가게에서 물을 산다', tts: 'きょうみせでみずをかう', tokens: ['今日', '店で', '水', 'を', '買う'] },
      { meaning: '내일은 친구가 온다', tts: 'あしたはともだちがくる', tokens: ['明日', 'は', '友達', 'が', '来る'] },
      { meaning: '나는 물을 마신다', tts: 'わたしはみずをのむ', tokens: ['私', 'は', '水', 'を', '飲む'] },
      { meaning: '친한 친구와 영화를 본다', tts: 'しんゆうとえいがをみる', tokens: ['親友', 'と', '映画', 'を', '見る'] },
      { meaning: '출구는 오른쪽에 있다', tts: 'でぐちはみぎにある', tokens: ['出口', 'は', '右', 'に', 'ある'] },
      { meaning: '화장실은 입구 오른쪽이다', tts: 'といれはいりぐちのみぎだ', tokens: ['トイレ', 'は', '入口', 'の', '右だ'] },
      { meaning: '이 가게는 싸네', tts: 'このみせはやすいね', tokens: ['この', '店', 'は', '安い', 'ね'] },
      { meaning: '저 빌딩은 높다', tts: 'あのびるはたかいよ', tokens: ['あの', 'ビル', 'は', '高い', 'よ'] },
      { meaning: '오늘은 쾌청해서 기분 좋다', tts: 'きょうはかいせいできもちいい', tokens: ['今日', 'は', '快晴', 'で', '気持ちいい'] },
      { meaning: '아침을 먹고 역으로 간다', tts: 'ちょうしょくをたべてえきへいく', tokens: ['朝食', 'を', '食べて', '駅', 'へ行く'] },
      { meaning: '빨래를 개고 방을 치운다', tts: 'せんたくものをたたんでへやをかたづける', tokens: ['洗濯物', 'を', '畳んで', '部屋', 'を片付ける'] },
      { meaning: '막차를 놓쳐 택시로 돌아간다', tts: 'しゅうでんにのりおくれてたくしーでかえる', tokens: ['終電', 'に', '乗り遅れて', 'タクシー', 'で帰る'] },
      { meaning: '신칸센으로 교토에 간다', tts: 'しんかんせんできょうとへいく', tokens: ['新幹線', 'で', '京都', 'へ', '行く'] },
      { meaning: '표를 사서 개찰구를 지난다', tts: 'きっぷをかってかいさつぐちをとおる', tokens: ['切符', 'を', '買って', '改札口', 'を通る'] },
      { meaning: '진통제를 먹고 일찍 잔다', tts: 'ちんつうざいをのんではやくねる', tokens: ['鎮痛剤', 'を', '飲んで', '早く', '寝る'] },
      { meaning: '두통이 있어서 쉰다', tts: 'ずつうがするからやすむ', tokens: ['頭痛', 'が', 'する', 'から', '休む'] },
      { meaning: '보험증을 창구에 낸다', tts: 'ほけんしょうをまどぐちにだす', tokens: ['保険証', 'を', '窓口', 'に', '出す'] },
      { meaning: '회의록을 써서 모두에게 보낸다', tts: 'ぎじろくをかいてみんなにおくる', tokens: ['議事録', 'を', '書いて', '皆', 'に送る'] },
      { meaning: '명함 교환 뒤 인사를 한다', tts: 'めいしこうかんのあとあいさつをする', tokens: ['名刺交換', 'の', 'あと', '挨拶', 'をする'] },
      { meaning: '최애의 주제가를 듣는다', tts: 'おしのしゅだいかをきく', tokens: ['推し', 'の', '主題歌', 'を', '聞く'] },
      { meaning: '단행본 신간을 산다', tts: 'たんこうぼんのしんかんをかう', tokens: ['単行本', 'の', '新刊', 'を', '買う'] },
      { meaning: '기념일에 꽃을 선물한다', tts: 'きねんびにはなをおくる', tokens: ['記念日', 'に', '花', 'を', '贈る'] },
      { meaning: '약속 장소는 역 출구다', tts: 'まちあわせはえきのでぐちだ', tokens: ['待ち合わせ', 'は', '駅', 'の', '出口だ'] },
      { meaning: '발음을 연습하고 음독한다', tts: 'はつおんをれんしゅうしておんどくする', tokens: ['発音', 'を', '練習して', '音読', 'する'] },
      { meaning: '기출문제를 풀어 합격점을 노린다', tts: 'かこもんをといてごうかくてんをめざす', tokens: ['過去問', 'を', '解いて', '合格点', 'を目指す'] },
      { meaning: '장학금 신청을 잊었다', tts: 'しょうがくきんのしんせいをわすれた', tokens: ['奨学金', 'の', '申請', 'を', '忘れた'] },
      { meaning: '닭꼬치와 맥주를 주문한다', tts: 'やきとりとびーるをちゅうもんする', tokens: ['焼き鳥', 'と', 'ビール', 'を', '注文する'] },
      { meaning: '포장으로 도시락을 산다', tts: 'もちかえりでべんとうをかう', tokens: ['持ち帰り', 'で', '弁当', 'を', '買う'] },
      { meaning: '스크램블 교차로를 건너 가게에 들어간다', tts: 'すくらんぶるこうさてんをわたってみせへはいる', tokens: ['スクランブル交差点', 'を', '渡って', '店', 'へ入る'] }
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
