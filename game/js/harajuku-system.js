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

  const WORLD_HALF_X = 62; // cycle 370: Cat Street east expansion
  const WORLD_HALF_Z = 68;
  const PLAY_MIN_X = -26;
  const PLAY_MAX_X = 54; // cycle 370
  const PLAY_MIN_Z = -60;
  const PLAY_MAX_Z = 42;

  const OUTSKIRTS_EXIT = { x: 0, z: 40 };
  const ENTRY_SPAWN = { x: 0, z: 34, yaw: Math.PI };

  // Cycle 301: Meiji Jingu interactive coordinates (inside widened northern precinct).
  const SHRINE_EMA_POS = { x: 3.5, z: -43.5, yaw: -0.35 };
  const SHRINE_OMIKUJI_POS = { x: 4.5, z: -49.5, yaw: -0.42 };
  const SHRINE_HAIDEN_POS = { x: -6.0, z: -56.8 };
  const SHRINE_TEMIZUYA_POS = { x: -14.5, z: -38.5 };
  const SHRINE_TORII_POS = { x: -6.0, z: -30.0, yaw: 0.22 };
  // Cycle 379: Meiji Forest Underground Hall 10F dungeon entrance on the
  // west forest edge of the sando (clear of torii/noticeboard/shrubs).
  const MEIJI_DUNGEON_ENTRANCE = { x: -12, z: -22 };
  const MEIJI_DUNGEON_RETURN = { x: -9, z: -22, yaw: Math.PI / 2 };

  function spawnFor(from) {
    if (from === 'dungeon' || from === 'meiji') {
      return { x: MEIJI_DUNGEON_RETURN.x, z: MEIJI_DUNGEON_RETURN.z, yaw: MEIJI_DUNGEON_RETURN.yaw };
    }
    return { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: ENTRY_SPAWN.yaw };
  }

  // Dedicated Harajuku youth-slang pedestrian lines (zero overlap with Shibuya).
  const HARAJUKU_PED_LINES = [
    { id: 'hj_ped_01', jp: 'このクレープ、めっちゃ映えるじゃん！', pronunciation: 'このクレープ、めっちゃはえるじゃん！', ko: '이 크레페 완전 사진 잘 나오네!', audio: 'assets/audio/harajuku/hj_ped_01.mp3' },
    { id: 'hj_ped_02', jp: '竹下通り、今日もカラフルでテンション上がる〜！', pronunciation: 'たけしたどおり、きょうもカラフルでテンションあがる〜！', ko: '다케시타도리 오늘도 알록달록해서 텐션 올라가~!', audio: 'assets/audio/harajuku/hj_ped_02.mp3' },
    { id: 'hj_ped_03', jp: 'あのリボン、マジで可愛すぎない？', pronunciation: 'あのリボン、マジでかわいすぎない？', ko: '저 리본 진짜 너무 귀엽지 않아?', audio: 'assets/audio/harajuku/hj_ped_03.mp3' },
    { id: 'hj_ped_04', jp: 'プリクラ撮ってからカフェ行こうよ！', pronunciation: 'プリクラとってからカフェいこうよ！', ko: '스티커 사진 찍고 카페 가자!', audio: 'assets/audio/harajuku/hj_ped_04.mp3' },
    { id: 'hj_ped_05', jp: 'そのパステルコーデ、めっちゃ似合ってる！', pronunciation: 'そのパステルコーデ、めっちゃにあってる！', ko: '그 파스텔 코디 완전 잘 어울려!', audio: 'assets/audio/harajuku/hj_ped_05.mp3' },
    { id: 'hj_ped_06', jp: '明治神宮の森、涼しくてエモい雰囲気だね', pronunciation: 'めいじじんぐうのもり、すずしくてエモいふんいきだね', ko: '메이지신궁 숲 시원하고 감성적인 분위기네', audio: 'assets/audio/harajuku/hj_ped_06.mp3' },
    { id: 'hj_ped_07', jp: '新作のいちごラテ、バズってるらしいよ！', pronunciation: 'しんさくのいちごラテ、バズってるらしいよ！', ko: '신메뉴 딸기 라떼 요즘 엄청 유행이래!', audio: 'assets/audio/harajuku/hj_ped_07.mp3' },
    { id: 'hj_ped_08', jp: '推し色のバッグ見つけちゃった♪', pronunciation: 'おしいろのバッグみつけちゃった♪', ko: '최애 컬러 가방 찾아버렸어♪', audio: 'assets/audio/harajuku/hj_ped_08.mp3' },
    { id: 'hj_ped_09', jp: '原宿の路地って宝探しみたいでワクワクする！', pronunciation: 'はらじゅくのろじってたからさがしみたいでワクワクする！', ko: '하라주쿠 골목은 보물찾기 같아서 설레!', audio: 'assets/audio/harajuku/hj_ped_09.mp3' },
    { id: 'hj_ped_10', jp: 'やばい、限定スイーツ売り切れちゃうかも！', pronunciation: 'やばい、げんていスイーツうりきれちゃうかも！', ko: '큰일났다, 한정 디저트 품절될지도!', audio: 'assets/audio/harajuku/hj_ped_10.mp3' },
    { id: 'hj_ped_11', jp: '鳥居の向こう、急に静かになるのが不思議だね', pronunciation: 'とりいのむこう、きゅうにしずかになるのがふしぎだね', ko: '도리이 너머는 갑자기 조용해지는 게 신기하네', audio: 'assets/audio/harajuku/hj_ped_11.mp3' },
    { id: 'hj_ped_12', jp: 'ワンちゃんも原宿ファッション似合いそう！', pronunciation: 'ワンちゃんもはらじゅくファッションにあいそう！', ko: '강아지도 하라주쿠 패션 잘 어울릴 것 같아!', audio: 'assets/audio/harajuku/hj_ped_12.mp3' },
    { id: 'hj_ped_13', jp: 'バイト先の敬語と友達言葉、切り替えムズいよね', pronunciation: 'バイトさきのけいごとともだちことば、きりかえムズいよね', ko: '알바 경어랑 친구 말투 전환하기 어렵지', audio: 'assets/audio/harajuku/hj_ped_13.mp3' },
    { id: 'hj_ped_14', jp: '代々木公園から歩いて来られるの最高じゃん！', pronunciation: 'よよぎこうえんからあるいてこられるのさいこうじゃん！', ko: '요요기 공원에서 걸어올 수 있어서 최고다!', audio: 'assets/audio/harajuku/hj_ped_14.mp3' }
  ];

  const HARAJUKU_BUMP_LINES = [
    { id: 'hj_bump_01', jp: 'おっと、ごめんね！大丈夫？', pronunciation: 'おっと、ごめんね！だいじょうぶ？', ko: '어이쿠, 미안해! 괜찮아?', audio: 'assets/audio/harajuku/hj_bump_01.mp3' },
    { id: 'hj_bump_02', jp: 'わっ、クレープ落とすとこだった！', pronunciation: 'わっ、クレープおとすとこだった！', ko: '앗, 크레페 떨어뜨릴 뻔했어!', audio: 'assets/audio/harajuku/hj_bump_02.mp3' },
    { id: 'hj_bump_03', jp: 'あ、びっくりした〜！気をつけてね！', pronunciation: 'あ、びっくりした〜！きをつけてね！', ko: '앗, 깜짝이야~! 조심해!', audio: 'assets/audio/harajuku/hj_bump_03.mp3' },
    { id: 'hj_bump_04', jp: 'ごめんごめん、通りまーす！', pronunciation: 'ごめんごめん、とおりまーす！', ko: '미안 미안, 지나갈게~!', audio: 'assets/audio/harajuku/hj_bump_04.mp3' }
  ];

  // Cycle 301: Dedicated cosplay pedestrian lines (wired to recorded Harajuku MP3s).
  const COSPLAY_PED_LINES = [
    {
      id: 'hj_cos_01',
      jp: 'ウィッグの色、めっちゃ綺麗に撮れたよ！',
      pronunciation: 'ウィッグのいろ、めっちゃきれいにとれたよ！',
      ko: '가발 색깔 진짜 예쁘게 찍혔어!',
      audio: 'assets/audio/harajuku/hj_cos_01.mp3'
    },
    {
      id: 'hj_cos_02',
      jp: '猫耳カチューシャ、竹下通りで見つけたんだ♪',
      pronunciation: 'ねこみみカチューシャ、たけしたどおりでみつけたんだ♪',
      ko: '고양이 귀 머리띠 다케시타도리에서 찾았어♪',
      audio: 'assets/audio/harajuku/hj_cos_02.mp3'
    },
    {
      id: 'hj_cos_03',
      jp: '推しキャラの衣装、やっと完成したの！',
      pronunciation: 'おしキャラのいしょう、やっとかんせいしたの！',
      ko: '최애 캐릭터 의상 드디어 완성했어!',
      audio: 'assets/audio/harajuku/hj_cos_03.mp3'
    },
    {
      id: 'hj_cos_04',
      jp: 'メイド服のフリル、風に揺れるとかわいいよね！',
      pronunciation: 'メイドふくのフリル、かぜにゆれるとかわいいよね！',
      ko: '메이드복 프릴이 바람에 날리면 귀엽지!',
      audio: 'assets/audio/harajuku/hj_cos_04.mp3'
    },
    {
      id: 'hj_cos_05',
      jp: '「写真撮ってもいい？」って言われて嬉しい〜！',
      pronunciation: '「しゃしんとってもいい？」っていわれてうれしい〜！',
      ko: '"사진 찍어도 돼?"라고 물어봐 줘서 기뻐~!',
      audio: 'assets/audio/harajuku/hj_cos_05.mp3'
    },
    {
      id: 'hj_cos_06',
      jp: '今日はアニメの併せ撮影で原宿に来たんだ！',
      pronunciation: 'きょうはアニメのあわせさつえいではらじゅくにきたんだ！',
      ko: '오늘은 애니 코스프레 합동 촬영으로 하라주쿠에 왔어!',
      audio: 'assets/audio/harajuku/hj_cos_06.mp3'
    }
  ];

  // Cycle 301: Seated manga-reading ambient NPCs tucked along benches/edges.
  const MANGA_READERS = [
    {
      id: 'hj_reader_plaza',
      name: '하루',
      role: '만화 독자',
      x: -4.8, z: 23.6, yaw: Math.PI * 0.48,
      outfit: 0x60a5fa, pants: 0x334155, hair: 0x27272a, bookColor: 0xf43f5e,
      benchColor: 0xfde2eb,
      lines: [
        {
          id: 'hj_manga_01',
          jp: 'この漫画の展開、マジでアツい…！',
          pronunciation: 'このまんがのてんかい、マジでアツい…！',
          ko: '이 만화 전개 진짜 뜨겁다…!',
          audio: 'assets/audio/harajuku/hj_manga_01.mp3'
        },
        {
          id: 'hj_manga_02',
          jp: '次の巻が気になってベンチから動けないよ。',
          pronunciation: 'つぎのまきがきになってベンチからうごけないよ。',
          ko: '다음 권이 궁금해서 벤치에서 못 일어나겠어.',
          audio: 'assets/audio/harajuku/hj_manga_02.mp3'
        }
      ]
    },
    {
      id: 'hj_reader_alley',
      name: '렌',
      role: '만화 팬',
      x: 5.1, z: -4.8, yaw: -Math.PI * 0.5,
      outfit: 0xfb7185, pants: 0x312e81, hair: 0x9b66e8, bookColor: 0x38bdf8,
      benchColor: 0xe0f2fe,
      lines: [
        {
          id: 'hj_manga_03',
          jp: '新刊やっと買えた！ページめくる手が止まらないよ！',
          pronunciation: 'しんかんやっとかえた！ページめくるてがとまらないよ！',
          ko: '신간 드디어 샀어! 책장 넘기는 손이 안 멈춰!',
          audio: 'assets/audio/harajuku/hj_manga_03.mp3'
        },
        {
          id: 'hj_manga_04',
          jp: '原宿の路地で読むと、主人公になった気分だね♪',
          pronunciation: 'はらじゅくのろじでよむと、しゅじんこうになったきぶんだね♪',
          ko: '하라주쿠 골목에서 읽으니까 주인공이 된 기분이야♪',
          audio: 'assets/audio/harajuku/hj_manga_04.mp3'
        }
      ]
    },
    {
      id: 'hj_reader_shrine',
      name: '카나',
      role: '산책 독자',
      x: 2.4, z: -26.2, yaw: -Math.PI * 0.68,
      outfit: 0x86efac, pants: 0x475569, hair: 0x5c3a21, bookColor: 0xf59e0b,
      benchColor: 0xc8a477,
      lines: [
        {
          id: 'hj_manga_05',
          jp: '木陰で漫画を読むの、最高に贅沢な時間だね。',
          pronunciation: 'こかげでまんがをよむの、さいこうにぜいたくなじかんだね。',
          ko: '나무 그늘에서 만화 읽는 거 정말 호화로운 시간이야.',
          audio: 'assets/audio/harajuku/hj_manga_05.mp3'
        },
        {
          id: 'hj_manga_06',
          jp: '鳥居の向こうから涼しい風が吹いてくるよ。',
          pronunciation: 'とりいのむこうからすずしいかぜがふいてくるよ。',
          ko: '도리이 너머에서 시원한 바람이 불어와.',
          audio: 'assets/audio/harajuku/hj_manga_06.mp3'
        }
      ]
    }
  ];

  // Cycle 301: Meiji Jingu Ema (絵馬) wish plaque choices (4 expressions).
  const EMA_WISHES = [
    {
      id: 'goukaku',
      jp: '合格祈願',
      reading: 'ごうかくきがん',
      ko: '합격 기원',
      nuance: '시험·자격증·입시에 합격하기를 비는 대표적인 소원 표현이에요.',
      accent: 0xf472b6
    },
    {
      id: 'kenkou',
      jp: '健康祈願',
      reading: 'けんこうきがん',
      ko: '건강 기원',
      nuance: '가족과 자신의 몸과 마음이 건강하기를 비는 표현이에요.',
      accent: 0x34d399
    },
    {
      id: 'ryouen',
      jp: '良縁祈願',
      reading: 'りょうえんきがん',
      ko: '좋은 인연 기원',
      nuance: '좋은 사람·친구·소중한 인연을 만나기를 비는 표현이에요.',
      accent: 0xfb7185
    },
    {
      id: 'shoubai',
      jp: '商売繁盛',
      reading: 'しょうばいはんじょう',
      ko: '사업 번창',
      nuance: '하는 일이나 가게가 번성하고 잘 풀리기를 비는 사자성어예요.',
      accent: 0xf59e0b
    }
  ];

  // Meiji Jingu Omikuji (おみくじ) Waka collection table (30 public-domain classical waka).
  // Modeled on Meiji Jingu's grade-free omigokoro style: no fortune grades, only a classical
  // poem with commentary and vocabulary. All poems are public-domain classics (Man'yoshu,
  // Kokinshu, Shinkokinshu, Hyakunin Isshu); translations and commentaries are original.
  const WAKA_TABLE = [
    {
      id: 'haru_sugite',
      poemJp: '春過ぎて\n夏来るらし\n白妙の\n衣干したり\n天の香具山',
      reading: 'はるすぎて\nなつきたるらし\nしろたえの\nころもほしたり\nあめのかぐやま',
      authorJp: '持統天皇',
      authorReading: 'じとうてんのう',
      authorKo: '지토 천황',
      authorEn: 'Empress Jito',
      translationKo: '봄이 지나고 여름이 찾아온 듯하구나. 새하얀 옷을 널어 말리고 있네, 하늘의 가구산에.',
      translationEn: 'Spring has passed and summer seems to have arrived—pure white robes are hung out to dry on Mount Kagu.',
      commentaryKo: '푸른 산자락에 눈부시게 빛나는 흰 옷에서 계절의 바뀜을 알아차리는 노래입니다. 거창한 신호가 없어도 일상의 작은 변화에 눈을 돌리면 새로운 계절이 이미 시작되었음을 깨닫게 됩니다. 오늘의 배움에서도 작은 변화를 기쁘게 맞이해 보세요.',
      commentaryEn: 'This poem notices the turn of the seasons through bright white garments drying against a green mountainside. Even without grand announcements, paying attention to small shifts in daily life reveals that a new chapter has already begun. Welcome the quiet signs of growth in your studies today.',
      vocab: [
        { word: '白妙', reading: 'しろたえ', ko: '새하얀 빛깔, 흰 천', en: 'pure white, white cloth' },
        { word: '衣', reading: 'ころも', ko: '옷, 의복', en: 'garment, robe' },
        { word: '干す', reading: 'ほす', ko: '널어 말리다', en: 'to hang out to dry' }
      ]
    },
    {
      id: 'waga_sono_ni',
      poemJp: 'わが園に\n梅の花散る\nひさかたの\n天より雪の\n流れ来るかも',
      reading: 'わがそのに\nうめのはなちる\nひさかたの\nあめよりゆきの\nながれくるかも',
      authorJp: '大伴旅人',
      authorReading: 'おおとものたびと',
      authorKo: '오토모노 다비토',
      authorEn: 'Otomo no Tabito',
      translationKo: '내 뜰에 매화꽃이 흩날리네. 저 먼 하늘에서 눈이 흘러내려 오는 것일까.',
      translationEn: 'Plum blossoms scatter across my garden—could it be snow drifting down from the distant sky?',
      commentaryKo: '이른 봄 정원에 흩날리는 매화 꽃잎을 하늘에서 내려오는 눈으로 바라본 맑은 시선입니다. 익숙한 풍경도 마음을 열고 바라보면 전혀 새로운 아름다움으로 다가옵니다. 오늘은 평소에 지나치던 단어 하나도 호기심을 담아 바라보세요.',
      commentaryEn: 'Watching early spring plum petals drift through a garden, the poet imagines them as snow flowing from the heavens. When we look with an open mind, even familiar scenes take on fresh wonder. Pause today to look closely at something you might usually pass by.',
      vocab: [
        { word: '園', reading: 'その', ko: '뜰, 정원', en: 'garden, courtyard' },
        { word: '梅の花', reading: 'うめのはな', ko: '매화꽃', en: 'plum blossom' },
        { word: '散る', reading: 'ちる', ko: '꽃잎이 지다, 흩날리다', en: 'to scatter, to fall (petals)' }
      ]
    },
    {
      id: 'tago_no_ura',
      poemJp: '田子の浦に\nうち出でて見れば\n白妙の\n富士の高嶺に\n雪は降りつつ',
      reading: 'たごのうらに\nうちいでてみれば\nしろたえの\nふじのたかねに\nゆきはふりつつ',
      authorJp: '山部赤人',
      authorReading: 'やまべのあかひと',
      authorKo: '야마베노 아카히토',
      authorEn: 'Yamabe no Akahito',
      translationKo: '다고의 포구로 탁 트인 곳에 나와 바라보니, 새하얀 후지산 높은 봉우리에 눈이 쉬지 않고 내리고 있구나.',
      translationEn: 'Stepping out into the open shore of Tago Bay, I see snow still falling upon the pure white peak of Mount Fuji.',
      commentaryKo: '좁은 길을 벗어나 드넓은 바다로 나왔을 때 눈앞에 펼쳐진 설산의 장관을 담았습니다. 눈앞의 일에 갇혀 답답할 때는 한 걸음 물러나 시야를 넓혀 보세요. 넓은 풍경을 바라보는 여유가 마음을 다시 단단하게 세워 줍니다.',
      commentaryEn: 'Stepping out from a narrow path onto the open coast, the poet is met by the majesty of snow-covered Mount Fuji. Whenever a task feels confining, stepping back for a wider view restores perspective and calm. Give yourself room to breathe and see the whole horizon.',
      vocab: [
        { word: '浦', reading: 'うら', ko: '포구, 바닷가 만', en: 'bay, inlet, shore' },
        { word: '高嶺', reading: 'たかね', ko: '높은 산봉우리', en: 'high mountain peak' },
        { word: '降る', reading: 'ふる', ko: '눈·비가 내리다', en: 'to fall (snow/rain)' }
      ]
    },
    {
      id: 'miwataseba',
      poemJp: '見渡せば\n柳桜を\nこきまぜて\n都ぞ春の\n錦なりける',
      reading: 'みわたせば\nやなぎさくらを\nこきまぜて\nみやこぞはるの\nにしきなりける',
      authorJp: '素性法師',
      authorReading: 'そせいほうし',
      authorKo: '소세이 법사',
      authorEn: 'Monk Sosei',
      translationKo: '두루 바라보니 버드나무와 벚꽃을 곱게 섞어 짜 놓은 듯, 도성이 그대로 봄의 비단이 되었구나.',
      translationEn: 'Gazing across the city, green willows and pink cherry blossoms interweave until the whole capital becomes spring brocade.',
      commentaryKo: '버드나무의 연둣빛과 벚꽃의 분홍빛이 어우러져 비단처럼 빛나는 봄날의 풍경입니다. 서로 다른 색과 개성이 모일 때 세상은 더욱 풍성하고 아름다워집니다. 다양한 표현과 사람들을 열린 마음으로 만나면 나만의 비단이 짜여 갑니다.',
      commentaryEn: 'Pale green willows and rosy cherry blossoms blend together into a tapestry of spring across the capital. Beauty grows richer when contrasting colors and voices weave together. Embrace varied words and perspectives today to enrich your own craft.',
      vocab: [
        { word: '見渡す', reading: 'みわたす', ko: '두루 바라보다', en: 'to look out over' },
        { word: '柳', reading: 'やなぎ', ko: '버드나무', en: 'willow tree' },
        { word: '錦', reading: 'にしき', ko: '비단, 화려한 직물', en: 'brocade, rich tapestry' }
      ]
    },
    {
      id: 'hisakata_no',
      poemJp: '久方の\n光のどけき\n春の日に\n静心なく\n花の散るらむ',
      reading: 'ひさかたの\nひかりのどけき\nはるのひに\nしずごころなく\nはなのちるらむ',
      authorJp: '紀友則',
      authorReading: 'きのとものり',
      authorKo: '기노 도모노리',
      authorEn: 'Ki no Tomonori',
      translationKo: '햇살이 이토록 평온하고 따스한 봄날에, 어찌하여 차분한 마음 없이 벚꽃은 저리도 흩날려 지는가.',
      translationEn: 'On a spring day bathed in such tranquil sunlight, why do the cherry blossoms scatter with such restless haste?',
      commentaryKo: '따스하고 고요한 봄햇살과 쉼 없이 지는 꽃잎을 대비하며 아쉬운 마음을 노래했습니다. 세상이 분주하게 흘러가는 듯 느껴질수록 내 안의 차분한 마음을 지키는 것이 소중합니다. 서두르지 않고 지금 이 순간의 배움에 마음을 머물러 보세요.',
      commentaryEn: 'The poem contrasts serene spring sunshine with petals tumbling down in a hurry. The faster the world seems to rush past, the more precious a steady heart becomes. Slow down and let your attention rest calmly on what is right in front of you.',
      vocab: [
        { word: '光', reading: 'ひかり', ko: '햇빛, 빛', en: 'light, sunlight' },
        { word: 'のどけき', reading: 'のどけき', ko: '평온하고 따스한', en: 'tranquil, mild, peaceful' },
        { word: '静心', reading: 'しずごころ', ko: '차분하고 고요한 마음', en: 'calm heart, peaceful mind' }
      ]
    },
    {
      id: 'takasago_no',
      poemJp: '高砂の\n尾上の桜\n咲きにけり\n外山の霞\n立たずもあらなむ',
      reading: 'たかさごの\nおのえのさくら\nさきにけり\nとやまのかすみ\nたたずもあらなむ',
      authorJp: '大江匡房',
      authorReading: 'おおえのまさふさ',
      authorKo: '오에노 마사후사',
      authorEn: 'Oe no Masafusa',
      translationKo: '높은 산마루의 벚꽃이 활짝 피었구나. 앞산의 봄안개여, 부디 피어올라 가리지 말아 다오.',
      translationEn: 'Cherry blossoms have bloomed along the high ridge—may the mist of the nearer hills not rise to veil them from view.',
      commentaryKo: '멀리 산등성이에 핀 벚꽃을 오래 바라보고 싶은 간절한 바람을 담았습니다. 모처럼 다가온 맑은 깨달음과 기쁨이 조급함이라는 안개에 가려지지 않도록 마음을 맑게 가꾸어 보세요. 선명한 목표는 멀리서도 길을 밝혀 줍니다.',
      commentaryEn: 'Seeing blossoms open on a distant peak, the poet wishes the lower mist would stay still so nothing obscures the sight. Clear away the fog of distraction so your hard-won insights remain bright. A clear goal lights the path even from afar.',
      vocab: [
        { word: '尾上', reading: 'おのえ', ko: '산마루, 능선', en: 'mountain ridge, summit' },
        { word: '桜', reading: 'さくら', ko: '벚꽃', en: 'cherry blossom' },
        { word: '霞', reading: 'かすみ', ko: '봄안개, 아지랑이', en: 'spring mist, haze' }
      ]
    },
    {
      id: 'kimi_ga_tame',
      poemJp: '君がため\n春の野に出でて\n若菜つむ\nわが衣手に\n雪は降りつつ',
      reading: 'きみがため\nはるののにいでて\nわかなつむ\nわがころもでに\nゆきはふりつつ',
      authorJp: '光孝天皇',
      authorReading: 'こうこうてんのう',
      authorKo: '고코 천황',
      authorEn: 'Emperor Koko',
      translationKo: '그대를 위해 봄 들판에 나와 어린 나물을 뜯는 내 옷소매 위로 눈이 소리 없이 내려 쌓이네.',
      translationEn: 'For your sake I step into the spring fields to gather young greens, while snow keeps falling lightly on my sleeves.',
      commentaryKo: '아직 잔설이 내리는 이른 봄, 소중한 이에게 건넬 봄나물을 캐는 따뜻한 정성을 노래했습니다. 누군가를 생각하는 마음은 추위마저 잊게 하는 큰 힘이 됩니다. 작은 배려와 정성이 쌓여 깊은 신뢰와 인연을 만듭니다.',
      commentaryEn: 'Even as late snow dusts his sleeves, the poet gathers tender spring herbs as a gift for someone dear. Thoughtfulness for others warms even the coldest morning. Quiet acts of care build lasting bonds and inner strength.',
      vocab: [
        { word: '若菜', reading: 'わかな', ko: '어린 봄나물', en: 'young spring herbs/greens' },
        { word: '衣手', reading: 'ころもで', ko: '옷소매', en: 'sleeve of a robe' }
      ]
    },
    {
      id: 'hana_no_iro',
      poemJp: '花の色は\n移りにけりな\nいたづらに\nわが身世にふる\nながめせしまに',
      reading: 'はなのいろは\nうつりにけりな\nいたづらに\nわがみよにふる\nながめせしまに',
      authorJp: '小野小町',
      authorReading: 'おののこまち',
      authorKo: '오노노 고마치',
      authorEn: 'Ono no Komachi',
      translationKo: '꽃의 빛깔은 어느새 바래고 말았구나. 덧없이 세월 속에 잠겨 봄비 내리는 밖을 물끄러미 바라보는 사이에.',
      translationEn: 'The color of the blossoms has faded away in vain, while I watched the long rains fall and the years drift by.',
      commentaryKo: '장맛비에 바래는 꽃빛에 세월의 흐름을 겹쳐 본 섬세한 성찰의 노래입니다. 시간은 붙잡아 둘 수 없기에 흘러간 날을 아쉬워하기보다 오늘 하루를 소중히 채우는 마음이 중요합니다. 지금 피어 있는 오늘의 시간을 정성껏 살아가 보세요.',
      commentaryEn: 'Blending the long spring rain with gazing in reflection, the poet laments how swiftly color and youth slip away. Because time cannot be paused, cherishing the present hour matters far more than regretting what passed. Tend carefully to the day blooming right now.',
      vocab: [
        { word: '花の色', reading: 'はなのいろ', ko: '꽃의 빛깔', en: 'color of the blossoms' },
        { word: '移る', reading: 'うつる', ko: '빛이 바래다, 옮겨가다', en: 'to fade, to shift' },
        { word: 'ながめ', reading: 'ながめ', ko: '물끄러미 바라봄 · 장마비(중의어)', en: 'long gaze / long rain (wordplay)' }
      ]
    },
    {
      id: 'natsu_no_yo_wa',
      poemJp: '夏の夜は\nまだ宵ながら\n明けぬるを\n雲のいづこに\n月宿るらむ',
      reading: 'なつのよは\nまだよいながら\nあけぬるを\nくものいづこに\nつきやどるらむ',
      authorJp: '清原深養父',
      authorReading: 'きよはらのふかやぶ',
      authorKo: '기요하라노 후카야부',
      authorEn: 'Kiyohara no Fukayabu',
      translationKo: '여름밤은 아직 초저녁인 듯한데 벌써 동이 터 버렸으니, 저 구름 어느 자락에 달이 숨어 쉬고 있을까.',
      translationEn: 'The summer night has already dawned while it still felt like early evening—where among the clouds is the moon resting now?',
      commentaryKo: '유난히 짧은 여름밤이 금세 밝아버린 놀라움을 구름 너머 달의 행방에 빗댄 재치 있는 노래입니다. 보이지 않는다고 사라진 것이 아니라, 구름 뒤편에서 조용히 다음 밤을 준비하고 있을 뿐입니다. 겉으로 드러나지 않는 노력도 분명 제자리에 쌓이고 있어요.',
      commentaryEn: 'Surprised by how swiftly a brief summer night turns to dawn, the poet wonders where the moon has tucked itself among the clouds. What leaves our sight has not vanished—it simply rests until its next turn to shine. Unseen effort is still quietly taking root.',
      vocab: [
        { word: '宵', reading: 'よい', ko: '초저녁', en: 'early evening' },
        { word: '明ける', reading: 'あける', ko: '날이 밝다, 새벽이 되다', en: 'to dawn, to grow light' },
        { word: '宿る', reading: 'やどる', ko: '머무르다, 깃들다', en: 'to lodge, to dwell' }
      ]
    },
    {
      id: 'hototogisu',
      poemJp: 'ほととぎす\n鳴きつる方を\nながむれば\nただ有明の\n月ぞ残れる',
      reading: 'ほととぎす\nなきつるかたを\nながむれば\nただありあけの\nつきぞのこれる',
      authorJp: '後徳大寺左大臣',
      authorReading: 'ごとくだいじのさだいじん',
      authorKo: '고토쿠다이지 좌대신',
      authorEn: 'Fujiwara no Sanesada',
      translationKo: '두견새가 울고 지나간 쪽을 바라보니, 새의 모습은 없고 다만 새벽녘 지는 달만이 하늘에 남아 있구나.',
      translationEn: 'Looking toward where the cuckoo just cried out, I find only the pale moon of daybreak lingering in the sky.',
      commentaryKo: '찰나의 울음소리를 따라 고개를 들었을 때 마주한 고요한 새벽달의 여운을 그렸습니다. 기대했던 것과 조금 다른 풍경을 만나더라도 그 안에 또 다른 깊은 아름다움이 숨어 있습니다. 뜻밖의 여운에 마음을 열어 두면 하루가 더 깊어집니다.',
      commentaryEn: 'Turning to glimpse a fleeting summer bird, the poet discovers the quiet radiance of the morning moon instead. Even when reality differs from what we chased, an unexpected stillness often awaits. Stay open to the quiet gifts left behind.',
      vocab: [
        { word: '有明', reading: 'ありあけ', ko: '새벽달이 떠 있는 무렵', en: 'daybreak with the moon still visible' },
        { word: '残る', reading: 'のこる', ko: '남다', en: 'to remain, to linger' }
      ]
    },
    {
      id: 'michi_no_be_ni',
      poemJp: '道のべに\n清水流るる\n柳かげ\nしばしとてこそ\n立ちどまりつれ',
      reading: 'みちのべに\nしみずながるる\nやなぎかげ\nしばしとてこそ\nたちどまりつれ',
      authorJp: '西行法師',
      authorReading: 'さいぎょうほうし',
      authorKo: '사이교 법사',
      authorEn: 'Priest Saigyo',
      translationKo: '길가에 맑은 샘물 흐르는 버드나무 그늘 아래, 잠시만 쉬어가려 했을 뿐인데 그만 오래 머물고 말았네.',
      translationEn: 'By the roadside where clear spring water runs beneath a willow\'s shade, I meant to pause for just a moment—yet stayed on.',
      commentaryKo: '더운 여행길에 만난 시원한 물소리와 버들 그늘의 편안함을 노래했습니다. 먼 길을 걷는 사람일수록 잠시 멈추어 숨을 고르는 쉼표가 필요합니다. 무리해서 달리기보다 오늘 하루 짧은 휴식으로 마음을 맑게 채워 보세요.',
      commentaryEn: 'Along a warm journey, cool water and willow shade invite the traveler to linger longer than planned. Those walking a long road need moments of genuine rest to keep their spirit clear. Give yourself a refreshing pause so you can walk further tomorrow.',
      vocab: [
        { word: '清水', reading: 'しみず', ko: '맑은 샘물', en: 'clear spring water' },
        { word: '柳かげ', reading: 'やなぎかげ', ko: '버드나무 그늘', en: 'shade of a willow tree' },
        { word: '立ちどまる', reading: 'たちどまる', ko: '걸음을 멈추다', en: 'to stop and pause' }
      ]
    },
    {
      id: 'kaze_soyogu',
      poemJp: '風そよぐ\nならの小川の\n夕暮れは\nみそぎぞ夏の\nしるしなりける',
      reading: 'かぜそよぐ\nならのおがわの\nゆうぐれは\nみそぎぞなつの\nしるしなりける',
      authorJp: '藤原家隆',
      authorReading: 'ふじわらのいえたか',
      authorKo: '후지와라노 이에타카',
      authorEn: 'Fujiwara no Ietaka',
      translationKo: '바람이 살랑이는 나라 시냇가의 저녁 무렵은 마치 가을처럼 서늘해, 물가에서 올리는 정화 의식만이 여름의 표식이 되었구나.',
      translationEn: 'At dusk beside Nara Stream where cool breezes rustle the oaks, only the purification rite reveals that it is still summer.',
      commentaryKo: '선선한 저녁바람 속에서 마음을 씻어내는 정화 의식(みそぎ)을 바라보며 계절의 숨결을 느낀 노래입니다. 바쁜 하루 끝에도 잠시 마음을 씻어내고 새로 시작하는 작은 의식이 큰 평온을 줍니다. 어제의 피로는 물에 흘려보내고 가볍게 나아가세요.',
      commentaryEn: 'Cool breezes make the riverside feel like autumn, leaving the shrine purification rite as the sole sign of late summer. Even a brief daily ritual of letting go can rinse away fatigue and restore clarity. Release yesterday\'s worries and step forward refreshed.',
      vocab: [
        { word: '小川', reading: 'おがわ', ko: '시냇물, 작은 개울', en: 'brook, small stream' },
        { word: '夕暮れ', reading: 'ゆうぐれ', ko: '해 질 녘, 저녁 무렵', en: 'dusk, twilight' },
        { word: 'しるし', reading: 'しるし', ko: '표시, 증거', en: 'sign, mark, token' }
      ]
    },
    {
      id: 'aki_kinu_to',
      poemJp: '秋来ぬと\n目にはさやかに\n見えねども\n風の音にぞ\nおどろかれぬる',
      reading: 'あききぬと\nめにはさやかに\nみえねども\nかぜのおとにぞ\nおどろかれぬる',
      authorJp: '藤原敏行',
      authorReading: 'ふじわらのとしゆき',
      authorKo: '후지와라노 도시유키',
      authorEn: 'Fujiwara no Toshiyuki',
      translationKo: '가을이 왔다고 눈으로는 또렷이 보이지 않건만, 문득 들려온 바람 소리에 소스라치게 깨닫고 말았네.',
      translationEn: 'Though autumn\'s arrival is not yet clearly visible to the eye, the sudden sound of the wind startles me into knowing it is here.',
      commentaryKo: '눈에 띄는 변화가 아직 없을 때도 바람의 결로 계절을 먼저 감지하는 예민한 감수성을 담았습니다. 실력이나 성장도 겉으로 바로 드러나지 않지만, 어느 날 문득 들리는 한 마디에서 훌쩍 자란 자신을 발견하게 됩니다. 조용히 쌓이는 변화에 귀를 기울여 보세요.',
      commentaryEn: 'Before a single leaf turns color, a crisp shift in the wind announces the new season. Growth in learning works the same way—often invisible day by day, until one clear moment reveals how far you have come. Listen closely for the subtle signs of progress.',
      vocab: [
        { word: 'さやかに', reading: 'さやかに', ko: '또렷하게, 선명하게', en: 'clearly, distinctly' },
        { word: '風の音', reading: 'かぜのおと', ko: '바람 소리', en: 'sound of the wind' },
        { word: 'おどろく', reading: 'おどろく', ko: '문득 깨닫다, 놀라다', en: 'to realize suddenly, to be startled' }
      ]
    },
    {
      id: 'aki_no_ta',
      poemJp: '秋の田の\nかりほの庵の\n苫をあらみ\nわが衣手は\n露にぬれつつ',
      reading: 'あきのたの\nかりほのいおの\nとまをあらみ\nわがころもでは\nつゆにぬれつつ',
      authorJp: '天智天皇',
      authorReading: 'てんじてんのう',
      authorKo: '덴지 천황',
      authorEn: 'Emperor Tenji',
      translationKo: '가을 들판 임시 오두막의 이엉이 성글어, 밤새 내린 이슬에 내 옷소매가 촉촉이 젖어만 가는구나.',
      translationEn: 'In the rough thatch hut beside the autumn rice fields, the weave is loose and my sleeves grow damp with falling dew.',
      commentaryKo: '수확철 들판을 지키는 소박한 오두막에서 밤이슬을 맞으며 백성의 노고를 헤아리는 마음을 담았습니다. 넉넉한 결실 뒤에는 언제나 묵묵히 밤을 지새우는 정성과 수고가 있습니다. 오늘의 작은 수고가 가을의 알찬 수확으로 돌아올 것입니다.',
      commentaryEn: 'From a humble harvest hut open to the night dew, the poem honors the quiet labor behind a full autumn crop. Every abundant harvest rests on patient, unseen care through chilly hours. Trust that today\'s steady effort is nurturing tomorrow\'s reward.',
      vocab: [
        { word: '秋の田', reading: 'あきのた', ko: '가을 논', en: 'autumn rice field' },
        { word: '庵', reading: 'いお', ko: '오두막, 초가', en: 'humble hut, shelter' },
        { word: '露', reading: 'つゆ', ko: '이슬', en: 'dew' }
      ]
    },
    {
      id: 'okuyama_ni',
      poemJp: '奥山に\n紅葉ふみわけ\n鳴く鹿の\n声きく時ぞ\n秋はかなしき',
      reading: 'おくやまに\nもみじふみわけ\nなくしかの\nこえきくときぞ\nあきはかなしき',
      authorJp: '猿丸大夫',
      authorReading: 'さるまるだゆう',
      authorKo: '사루마루 다유',
      authorEn: 'Sarumaru Dayu',
      translationKo: '깊은 산속에서 떨어진 단풍을 헤치며 우는 사슴의 소리를 들을 때야말로, 가을이 사무치게 애틋하구나.',
      translationEn: 'Deep in the mountains, hearing a deer call as it treads through fallen maple leaves—that is when autumn touches the heart most deeply.',
      commentaryKo: '깊은 산속 낙엽 밟는 소리와 사슴의 울음에서 가을의 깊은 정취를 길어 올린 노래입니다. 고요함 속에 귀를 기울일 때 비로소 들리는 진심의 목소리가 있습니다. 때로는 분주함을 잠시 내려놓고 마음 깊은 곳의 소리를 들어 보세요.',
      commentaryEn: 'Amid rustling red leaves deep in the hills, a solitary deer\'s cry captures the tender melancholy of autumn. Certain truths can only be heard when we step away from noise and listen with empathy. Make space for quiet reflection today.',
      vocab: [
        { word: '奥山', reading: 'おくやま', ko: '깊은 산속', en: 'deep mountains' },
        { word: '紅葉', reading: 'もみじ', ko: '단풍, 붉게 물든 잎', en: 'autumn leaves, maple foliage' },
        { word: '鹿', reading: 'しか', ko: '사슴', en: 'deer' }
      ]
    },
    {
      id: 'chihayaburu',
      poemJp: 'ちはやぶる\n神代も聞かず\n竜田川\n唐紅に\n水くくるとは',
      reading: 'ちはやぶる\nかみよもきかず\nたつたがわ\nからくれないに\nみずくくるとは',
      authorJp: '在原業平',
      authorReading: 'ありわらのなりひら',
      authorKo: '아리와라노 나리히라',
      authorEn: 'Ariwara no Narihira',
      translationKo: '신들의 시대에도 들어본 적 없으리라, 다쓰타강이 붉은 단풍으로 물결을 진홍빛 홀치기염색으로 물들인다는 이야기는.',
      translationEn: 'Not even in the age of the gods was such a wonder heard—Tatsuta River tie-dyed in vivid crimson with floating autumn leaves.',
      commentaryKo: '강물 위를 뒤덮은 단풍을 진홍빛 염색 천에 비유한 대담하고 화사한 상상력입니다. 자연이 빚어내는 경이로움처럼, 평범해 보이는 배움 속에서도 감탄할 순간은 언제든 찾아옵니다. 새로운 표현을 만날 때의 설렘과 경탄을 오래 간직해 보세요.',
      commentaryEn: 'Comparing a leaf-strewn river to bold crimson tie-dye, the poet celebrates a sight dazzling enough to amaze the ancient gods. Wonder is alive whenever we let ourselves be surprised by vivid detail. Keep that spark of delight as you explore new language.',
      vocab: [
        { word: '神代', reading: 'かみよ', ko: '신들의 시대', en: 'age of the gods' },
        { word: '唐紅', reading: 'からくれない', ko: '선명한 진홍빛', en: 'vivid crimson' },
        { word: '水', reading: 'みず', ko: '물, 강물', en: 'water, stream' }
      ]
    },
    {
      id: 'tsuki_mireba',
      poemJp: '月見れば\nちぢに物こそ\nかなしけれ\nわが身ひとつの\n秋にはあらねど',
      reading: 'つきみれば\nちぢにものこそ\nかなしけれ\nわがみひとつの\nあきにはあらねど',
      authorJp: '大江千里',
      authorReading: 'おおえのちさと',
      authorKo: '오에노 지사토',
      authorEn: 'Oe no Chisato',
      translationKo: '가을 달을 바라보니 천 갈래 만 갈래로 애잔한 마음이 밀려드네. 나 혼자만을 찾아온 가을이 아니건만.',
      translationEn: 'Gazing at the moon fills me with a thousand tender sorrows—even though autumn has not come for me alone.',
      commentaryKo: '달빛 아래 솟아오르는 외로움을 느끼면서도, 이 계절을 모든 이가 함께 지나고 있음을 떠올리는 따뜻한 시선입니다. 마음이 흔들리는 날에도 나 혼자만 겪는 어려움이 아니라는 생각은 큰 위로가 됩니다. 같은 하늘 아래 함께 걷는 이들을 떠올려 보세요.',
      commentaryEn: 'Stirred by solitary feelings beneath the autumn moon, the poet gently reminds himself that everyone shares this same season. Remembering we are not alone in our doubts softens heavy moments. Look up at the shared sky and take heart.',
      vocab: [
        { word: '月', reading: 'つき', ko: '달', en: 'moon' },
        { word: 'ちぢに', reading: 'ちぢに', ko: '천 갈래로, 온갖 모양으로', en: 'in a thousand ways' },
        { word: 'わが身', reading: 'わがみ', ko: '나 자신, 내 몸', en: 'myself, my own person' }
      ]
    },
    {
      id: 'shiratsuyu_ni',
      poemJp: '白露に\n風の吹きしく\n秋の野は\nつらぬきとめぬ\n玉ぞ散りける',
      reading: 'しらつゆに\nかぜのふきしく\nあきののは\nつらぬきとめぬ\nたまぞちりける',
      authorJp: '文屋朝康',
      authorReading: 'ふんやのあさやす',
      authorKo: '훈야노 아사야스',
      authorEn: 'Fun\'ya no Asayasu',
      translationKo: '하얀 이슬 위로 바람이 쉴 새 없이 불어오는 가을 들판은, 실에 꿰지 못한 구슬들이 반짝이며 흩어지는 듯하구나.',
      translationEn: 'Across the autumn field where gusts sweep over white dew, unstrung jewels scatter and sparkle in every direction.',
      commentaryKo: '풀잎 끝의 작은 이슬방울이 바람에 흩날리는 찰나를 보석으로 포착한 맑은 노래입니다. 하나하나의 작은 기억과 단어는 흩어진 구슬 같지만, 꾸준히 꿰어 나가면 빛나는 목걸이가 됩니다. 오늘 마주한 작은 반짝임을 소중히 모아 보세요.',
      commentaryEn: 'As wind shakes white dewdrops from autumn grass, each droplet flashes like a loose pearl. Individual words and daily lessons may seem tiny on their own, yet threading them together creates something luminous. Gather today\'s small sparkles with care.',
      vocab: [
        { word: '白露', reading: 'しらつゆ', ko: '하얀 이슬', en: 'white dew' },
        { word: '秋の野', reading: 'あきのの', ko: '가을 들판', en: 'autumn field' },
        { word: '玉', reading: 'たま', ko: '구슬, 보석', en: 'jewel, bead, gem' }
      ]
    },
    {
      id: 'arashi_fuku',
      poemJp: '嵐吹く\n三室の山の\n紅葉葉は\n竜田の川の\n錦なりけり',
      reading: 'あらしふく\nみむろのやまの\nもみじばは\nたつたのかわの\nにしきなりけり',
      authorJp: '能因法師',
      authorReading: 'のういんほうし',
      authorKo: '노인 법사',
      authorEn: 'Monk Noin',
      translationKo: '거센 산바람이 불어오는 미무로산의 단풍잎들은, 그대로 다쓰타강 위에 펼쳐진 화려한 비단이 되었구나.',
      translationEn: 'Autumn leaves swept from Mount Mimuro by mountain winds become a gleaming brocade drifting upon the Tatsuta River.',
      commentaryKo: '세찬 바람에 떨어진 나뭇잎이 강 위에서 새로운 아름다움으로 피어나는 장면을 그렸습니다. 때로는 예상치 못한 바람이나 시련이 우리를 더 멋진 풍경으로 이끌어 주기도 합니다. 흔들림마저 아름다운 무늬로 바꿀 수 있는 유연함을 길러 보세요.',
      commentaryEn: 'Leaves shaken loose by brisk mountain winds settle onto the water as an exquisite floating tapestry. Unexpected gusts and setbacks can rearrange our path into something unexpectedly rich. Meet change with grace and see what new pattern emerges.',
      vocab: [
        { word: '嵐', reading: 'あらし', ko: '세찬 산바람, 폭풍', en: 'mountain gust, storm wind' },
        { word: '紅葉葉', reading: 'もみじば', ko: '단풍잎', en: 'autumn maple leaves' },
        { word: '川', reading: 'かわ', ko: '강', en: 'river' }
      ]
    },
    {
      id: 'sabishisa_ni',
      poemJp: '寂しさに\n宿を立ち出でて\nながむれば\nいづこも同じ\n秋の夕暮れ',
      reading: 'さびしさに\nやどをたちいでて\nながむれば\nいづこもおなじ\nあきのゆうぐれ',
      authorJp: '良暹法師',
      authorReading: 'りょうぜんほうし',
      authorKo: '료젠 법사',
      authorEn: 'Monk Ryozen',
      translationKo: '쓸쓸함을 견디지 못해 거처를 나서 바라보니, 어디를 보아도 한결같은 가을의 해 질 녘이구나.',
      translationEn: 'Stepping outside my dwelling to escape loneliness, I look around and find the same quiet autumn twilight everywhere.',
      commentaryKo: '마음의 쓸쓸함을 피해 문밖으로 나왔다가 온 세상에 고르게 내려앉은 저녁빛을 마주합니다. 환경만 바꾼다고 마음이 단번에 달라지지는 않지만, 있는 그대로의 풍경을 담담히 받아들일 때 비로소 평온이 찾아옵니다. 오늘의 감정도 조용히 안아 주세요.',
      commentaryEn: 'Leaving his room in search of relief from solitude, the poet meets the same tranquil dusk stretching across every hill. Changing scenery alone cannot erase every ache, yet accepting the moment gently brings unexpected peace. Sit kindly with your feelings today.',
      vocab: [
        { word: '寂しさ', reading: 'さびしさ', ko: '쓸쓸함, 외로움', en: 'loneliness, quiet solitude' },
        { word: '宿', reading: 'やど', ko: '거처, 숙소', en: 'dwelling, lodging' },
        { word: '同じ', reading: 'おなじ', ko: '같다, 한결같다', en: 'the same, alike' }
      ]
    },
    {
      id: 'yuusareba',
      poemJp: '夕されば\n門田の稲葉\nおとづれて\n蘆のまろやに\n秋風ぞ吹く',
      reading: 'ゆうされば\nかどたのいなば\nおとづれて\nあしのまろやに\nあきかぜぞふく',
      authorJp: '源経信',
      authorReading: 'みなもとのつねのぶ',
      authorKo: '미나모토노 쓰네노부',
      authorEn: 'Minamoto no Tsunenobu',
      translationKo: '저녁이 다가오니 문 앞 논의 벼 이파리를 스치며 찾아온 가을바람이, 갈대 지붕 오두막으로 불어 들어오네.',
      translationEn: 'As evening draws near, the autumn wind visits the rice leaves by the gate and blows softly into the reed-thatched hut.',
      commentaryKo: '논밭의 벼 잎을 살며시 두드리고 소박한 오두막까지 찾아오는 바람을 반가운 손님처럼 그렸습니다. 사소한 일상 속에서도 마음을 기울이면 자연과 사람의 따뜻한 방문을 느낄 수 있습니다. 오늘 곁을 스치는 소소한 인사에도 정겹게 화답해 보세요.',
      commentaryEn: 'Like a courteous guest, the evening breeze brushes the rice stalks outside before entering the simple reed cottage. When we live attentively, even ordinary moments arrive like welcome visitors. Greet the small encounters of your day with warmth.',
      vocab: [
        { word: '稲葉', reading: 'いなば', ko: '벼 이파리', en: 'rice plant leaves' },
        { word: 'おとづれる', reading: 'おとづれる', ko: '소리를 내며 찾아오다, 방문하다', en: 'to visit, to arrive with a rustle' },
        { word: '秋風', reading: 'あきかぜ', ko: '가을바람', en: 'autumn breeze' }
      ]
    },
    {
      id: 'akikaze_ni',
      poemJp: '秋風に\nたなびく雲の\n絶え間より\nもれ出づる月の\n影のさやけさ',
      reading: 'あきかぜに\nたなびくくもの\nたえまより\nもれいづるつきの\nかげのさやけさ',
      authorJp: '藤原顕輔',
      authorReading: 'ふじわらのあきすけ',
      authorKo: '후지와라노 아키스케',
      authorEn: 'Fujiwara no Akisuke',
      translationKo: '가을바람에 길게 흐르는 구름의 틈새 사이로 새어 나오는 달빛의 그 맑고 눈부신 빛깔이여.',
      translationEn: 'How crisp and radiant is the moonlight streaming through a break in the clouds trailing across the autumn wind!',
      commentaryKo: '구름이 완전히 걷히지 않아도 작은 틈새만 열리면 달빛은 한없이 맑게 쏟아집니다. 모든 것이 완벽히 풀리지 않았더라도 포기하지 않고 이어가면 반드시 빛이 비치는 틈이 열립니다. 오늘의 작은 돌파구를 기쁘게 맞이해 보세요.',
      commentaryEn: 'The sky need not be spotless for moonlight to shine brightly—a single gap in drifting clouds is enough. Even when challenges linger, steady patience opens spaces where clarity pours through. Celebrate every small breakthrough along the way.',
      vocab: [
        { word: '雲', reading: 'くも', ko: '구름', en: 'cloud' },
        { word: '絶え間', reading: 'たえま', ko: '끊어진 틈, 사이', en: 'break, gap, interval' },
        { word: '月の影', reading: 'つきのかげ', ko: '달빛', en: 'moonlight' }
      ]
    },
    {
      id: 'murasame_no',
      poemJp: '村雨の\n露もまだひぬ\n槇の葉に\n霧立ちのぼる\n秋の夕暮れ',
      reading: 'むらさめの\nつゆもまだひぬ\nまきのはに\nきりたちのぼる\nあきのゆうぐれ',
      authorJp: '寂蓮法師',
      authorReading: 'じゃくれんほうし',
      authorKo: '자쿠렌 법사',
      authorEn: 'Priest Jakuren',
      translationKo: '소나기가 남긴 빗방울도 아직 마르지 않은 삼나무 잎 위로, 하얀 안개가 피어오르는 가을 해 질 녘이구나.',
      translationEn: 'While droplets from a passing shower have not yet dried on the cedar leaves, evening mist rises into the autumn dusk.',
      commentaryKo: '한바탕 소나기가 지나간 뒤 젖은 숲에서 조용히 안개가 피어오르는 깊고 서늘한 풍경입니다. 비 온 뒤의 공기가 한층 맑아지듯, 어려움을 통과한 마음은 더 단단하고 고요해집니다. 지나간 소나기 뒤에 찾아오는 맑은 고요를 느껴 보세요.',
      commentaryEn: 'Just after a brief rain shower, mist curls softly upward through damp evergreen needles at twilight. Just as air turns crisp after rain, a heart that weathers difficulty grows calmer and deeper. Breathe in the quiet clarity that follows the storm.',
      vocab: [
        { word: '村雨', reading: 'むらさめ', ko: '지나가는 소나기', en: 'passing autumn shower' },
        { word: '霧', reading: 'きり', ko: '안개', en: 'mist, fog' },
        { word: '立ちのぼる', reading: 'たちのぼる', ko: '피어오르다', en: 'to rise up (mist/smoke)' }
      ]
    },
    {
      id: 'kasasagi_no',
      poemJp: 'かささぎの\n渡せる橋に\nおく霜の\n白きを見れば\n夜ぞふけにける',
      reading: 'かささぎの\nわたせるはしに\nおくしもの\nしろきをみれば\nよぞふけにける',
      authorJp: '大伴家持',
      authorReading: 'おおとものやかもち',
      authorKo: '오토모노 야카모치',
      authorEn: 'Otomo no Yakamochi',
      translationKo: '까치가 놓아준 다리 위로 하얗게 내려앉은 서리를 바라보니, 밤이 어느덧 이토록 깊어졌구나.',
      translationEn: 'Seeing white frost settled upon the magpie bridge, I realize how deeply the night has worn on.',
      commentaryKo: '깊어가는 겨울밤 궁궐 계단에 내린 하얀 서리를 은하수의 오작교에 빗댄 우아한 노래입니다. 고요한 밤에 내려앉는 서리처럼, 눈에 보이지 않는 꾸준함은 어느새 하얗고 선명한 흔적을 남깁니다. 차분한 하루의 마무리가 내일의 맑은 아침을 엽니다.',
      commentaryEn: 'Imagining frost-covered palace steps as the celestial magpie bridge, the poet senses the quiet depth of winter night. Like frost forming silently while the world sleeps, patient consistency leaves an unmistakable mark. End your day calmly to greet a bright morning.',
      vocab: [
        { word: '橋', reading: 'はし', ko: '다리', en: 'bridge' },
        { word: '霜', reading: 'しも', ko: '서리', en: 'frost' },
        { word: '夜がふける', reading: 'よがふける', ko: '밤이 깊어지다', en: 'night grows deep' }
      ]
    },
    {
      id: 'asaborake_yoshino',
      poemJp: '朝ぼらけ\n有明の月と\n見るまでに\n吉野の里に\n降れる白雪',
      reading: 'あさぼらけ\nありあけのつきと\nみるまでに\nよしののさとに\nふれるしらゆき',
      authorJp: '坂上是則',
      authorReading: 'さかのうえのこれのり',
      authorKo: '사카노우에노 고레노리',
      authorEn: 'Sakanoue no Korenori',
      translationKo: '동틀 녘 어스름에 새벽달빛인가 착각할 만큼, 요시노 마을에 환하게 내려 쌓인 흰 눈이여.',
      translationEn: 'At the pale break of dawn, snow has fallen across Yoshino village so brightly that it looks like lingering moonlight.',
      commentaryKo: '이른 아침 마을을 환하게 비추는 백설의 순백함을 새벽달빛에 빗대어 노래했습니다. 맑고 정직한 마음으로 하루를 열면 낯선 길 앞에서도 은은한 빛이 길을 비추어 줍니다. 새 눈 위에 첫 발자국을 남기듯 오늘의 한 걸음을 내디뎌 보세요.',
      commentaryEn: 'In the hush of first light, fresh snow makes Yoshino glow as softly as the morning moon. Beginning the day with a clear, sincere spirit brings quiet illumination to unfamiliar roads. Step forward like leaving the first clean footprints in new snow.',
      vocab: [
        { word: '朝ぼらけ', reading: 'あさぼらけ', ko: '동틀 녘, 여명', en: 'break of dawn' },
        { word: '里', reading: 'さと', ko: '마을, 고향', en: 'village, hometown' },
        { word: '白雪', reading: 'しらゆき', ko: '흰 눈', en: 'white snow' }
      ]
    },
    {
      id: 'ama_no_hara',
      poemJp: '天の原\nふりさけ見れば\n春日なる\n三笠の山に\n出でし月かも',
      reading: 'あまのはら\nふりさけみれば\nかすがなる\nみかさのやまに\nいでしつきかも',
      authorJp: '安倍仲麿',
      authorReading: 'あべのなかまろ',
      authorKo: '아베노 나카마로',
      authorEn: 'Abe no Nakamaro',
      translationKo: '드넓은 하늘을 멀리 우러러보니, 저 달은 옛날 고향 가스가의 미카사산 너머로 떠오르던 바로 그 달이구나.',
      translationEn: 'Looking far across the wide vault of heaven, could this be the very same moon that once rose over Mount Mikasa in Kasuga?',
      commentaryKo: '먼 타국에서 밤하늘의 달을 올려다보며 고향을 그리워한 깊은 향수의 노래입니다. 아무리 멀리 떨어져 있어도 우리가 소중히 여기는 기억과 배움의 뿌리는 늘 마음속에서 함께 빛납니다. 새로운 곳을 향해 나아가면서도 소중한 인연을 기억해 보세요.',
      commentaryEn: 'Far from home across the sea, the poet recognizes the same familiar moon that shone above his homeland. No matter how far our journeys take us, our roots and cherished memories shine steadily beside us. Carry gratitude for where you began as you explore new horizons.',
      vocab: [
        { word: '天の原', reading: 'あまのはら', ko: '드넓은 하늘', en: 'wide expanse of sky' },
        { word: '山', reading: 'やま', ko: '산', en: 'mountain' },
        { word: '出る', reading: 'いでる', ko: '떠오르다, 나오다', en: 'to rise, to emerge' }
      ]
    },
    {
      id: 'wada_no_hara',
      poemJp: 'わたの原\n八十島かけて\n漕ぎ出でぬと\n人には告げよ\n海人の釣舟',
      reading: 'わたのはら\nやそしまかけて\nこぎいでぬと\nひとにはつげよ\nあまのつりぶね',
      authorJp: '小野篁',
      authorReading: 'おののたかむら',
      authorKo: '오노노 다카무라',
      authorEn: 'Ono no Takamura',
      translationKo: '드넓은 바다 수많은 섬을 향해 노를 저어 떠났다고 도성의 그리운 이에게 전해 다오, 어부의 고깃배여.',
      translationEn: 'Tell those I love that I have rowed out across the vast sea toward the countless islands, O fishing boats along the shore.',
      commentaryKo: '먼 바다로 떠나는 길에 마주친 고깃배에 안부를 부탁하는 의연하고도 애틋한 노래입니다. 낯선 세계로 첫 노를 젓는 일은 두렵지만, 나를 응원하는 사람들을 떠올리면 용기가 솟아납니다. 오늘도 새로운 배움의 바다로 힘차게 나아가 보세요.',
      commentaryEn: 'Setting sail into open waters, the poet asks passing fishing boats to carry word back to loved ones. Rowing out into unfamiliar territory takes courage, yet remembering those who care for us steadies the oar. Launch boldly into today\'s discovery.',
      vocab: [
        { word: 'わたの原', reading: 'わたのはら', ko: '드넓은 바다', en: 'vast open sea' },
        { word: '告げる', reading: 'つげる', ko: '전하다, 알리다', en: 'to tell, to convey word' },
        { word: '釣舟', reading: 'つりぶね', ko: '고깃배, 낚싯배', en: 'fishing boat' }
      ]
    },
    {
      id: 'tare_wo_kamo',
      poemJp: '誰をかも\n知る人にせむ\n高砂の\n松も昔の\n友ならなくに',
      reading: 'たれをかも\nしるひとにせむ\nたかさごの\nまつもむかしの\nともならなくに',
      authorJp: '藤原興風',
      authorReading: 'ふじわらのおきかぜ',
      authorKo: '후지와라노 오키카제',
      authorEn: 'Fujiwara no Okikaze',
      translationKo: '이제 누구를 오랜 벗으로 삼으리오. 세월을 견딘 다카사고의 늙은 소나무조차 옛날부터의 친구는 아니건만.',
      translationEn: 'Whom now can I call an old friend? Even the ancient pine of Takasago is not a companion from my bygone days.',
      commentaryKo: '세월이 흘러도 늘 푸른 소나무를 바라보며 변치 않는 벗의 소중함을 되새기는 노래입니다. 지금 곁에서 함께 웃고 이야기를 나눌 수 있는 인연은 결코 당연하지 않은 선물입니다. 오늘 만나는 사람들에게 따뜻한 말 한마디를 건네 보세요.',
      commentaryEn: 'Looking at a famed ancient pine, the poet reflects on how rare and precious longtime companions are. The people walking beside us today are a gift never to be taken lightly. Share a kind word with a friend or fellow learner today.',
      vocab: [
        { word: '松', reading: 'まつ', ko: '소나무', en: 'pine tree' },
        { word: '昔', reading: 'むかし', ko: '옛날, 지나간 시절', en: 'old times, the past' },
        { word: '友', reading: 'とも', ko: '벗, 친구', en: 'friend, companion' }
      ]
    },
    {
      id: 'oeyama',
      poemJp: '大江山\nいく野の道の\n遠ければ\nまだふみも見ず\n天の橋立',
      reading: 'おおえやま\nいくののみちの\nとおければ\nまだふみもみず\nあまのはしだて',
      authorJp: '小式部内侍',
      authorReading: 'こしきぶのないし',
      authorKo: '고시키부노 나이시',
      authorEn: 'Koshikibu no Naishi',
      translationKo: '오에산을 넘어 이쿠노로 가는 길이 너무 멀기에, 아직 발을 디뎌 보지도 편지를 받아 보지도 못했답니다, 아마노하시다테의 소식은.',
      translationEn: 'Because the road past Mount Oe and Ikuno Plain is so far, I have neither set foot on Amanohashidate nor seen a letter from there.',
      commentaryKo: '‘발을 딛다(踏み)’와 ‘편지(文)’를 겹친 재치 있는 즉흥시로 스스로의 실력을 당당히 증명한 노래입니다. 꾸준히 갈고닦은 실력은 뜻밖의 순간에 가장 빛나는 자신감이 되어 돌아옵니다. 남의 시선에 흔들리지 말고 나만의 언어를 믿고 써 보세요.',
      commentaryEn: 'With a brilliant play on fumi ("treading" and "letter"), the young poet proved her own talent on the spot. Skill practiced faithfully becomes calm confidence right when it matters most. Trust the voice you have built and express yourself boldly.',
      vocab: [
        { word: '道', reading: 'みち', ko: '길', en: 'road, path' },
        { word: '遠い', reading: 'とおい', ko: '멀다', en: 'far, distant' },
        { word: 'ふみ', reading: 'ふみ', ko: '편지 · 발걸음(중의어)', en: 'letter / footstep (wordplay)' }
      ]
    },
    {
      id: 'yo_no_naka_wa',
      poemJp: '世の中は\n常にもがもな\n渚こぐ\n海人の小舟の\n綱手かなしも',
      reading: 'よのなかは\nつねにもがもな\nなぎさこぐ\nあまのおぶねの\nつなでかなしも',
      authorJp: '源実朝',
      authorReading: 'みなもとのさねとも',
      authorKo: '미나모토노 사네토모',
      authorEn: 'Minamoto no Sanetomo',
      translationKo: '이 세상이 언제까지나 변함없기를 바라노라. 물가를 노 저어 가는 어부의 작은 배를 끄는 밧줄이 이토록 정겹고 애틋하구나.',
      translationEn: 'May this world endure unchanging forever—how deeply moving is the sight of fishermen towing their small boat along the shore.',
      commentaryKo: '바닷가에서 배를 끄는 소박한 일상의 풍경이 오래도록 평화롭게 이어지기를 기원하는 노래입니다. 거창한 성취보다 평온한 하루를 감사히 누리는 마음이 삶을 가장 풍요롭게 만듭니다. 오늘 주어진 평범하고 소중한 일상에 감사를 담아 보세요.',
      commentaryEn: 'Moved by the humble scene of a small boat being drawn along the water\'s edge, the poet wishes such peaceful days would last forever. Gratitude for quiet, ordinary life nourishes the spirit more than grand ambition. Cherish the simple peace of today.',
      vocab: [
        { word: '世の中', reading: 'よのなか', ko: '세상, 인간 세상', en: 'the world, society' },
        { word: '渚', reading: 'なぎさ', ko: '물가, 파도가 밀려오는 해변', en: 'water\'s edge, shoreline' },
        { word: '小舟', reading: 'おぶね', ko: '작은 배', en: 'small boat' }
      ]
    }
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
    },
    hj_lesson_vintage: {
      id: 'hj_lesson_vintage',
      completionKind: 'zoneLessons',
      title: '캣스트리트 빈티지숍: 시착 허락 구하기',
      category: 'shopping',
      level: 1,
      audioFiles: [
        'assets/audio/harajuku/hj_lesson_vintage_t1.mp3',
        'assets/audio/harajuku/hj_lesson_vintage_t2.mp3',
        'assets/audio/harajuku/hj_lesson_vintage_t3.mp3'
      ],
      dialogue: [
        { speaker: '빈티지숍 직원', text: 'いらっしゃいませ。キャットストリートの古着のお店です。', pronunciation: 'いらっしゃいませ。キャットストリートのふるぎのおみせです。', translation: '어서 오세요. 캣스트리트의 빈티지 옷 가게입니다.' },
        { speaker: '손님', text: 'このジャケット、試着してもよろしいですか？', pronunciation: 'このジャケット、しちゃくしてもよろしいですか？', translation: '이 재킷, 입어 봐도 될까요?' },
        { speaker: '빈티지숍 직원', text: 'どうぞ。試着ルームは奥にございます。', pronunciation: 'どうぞ。しちゃくルームはおくにございます。', translation: '그러세요. 피팅룸은 안쪽에 있습니다.' }
      ],
      grammarPoints: [
        { rule: '試着してもよろしいですか', explanation: '「試着する」는 옷을 입어 본다는 뜻이고, 「〜てもよろしいですか」는 정중하게 허락을 구하는 표현입니다.' }
      ],
      vocab: [
        { word: '古着', reading: 'ふるぎ', meaning: '빈티지 옷, 헌옷' },
        { word: '試着', reading: 'しちゃく', meaning: '시착, 입어 보기' },
        { word: '奥', reading: 'おく', meaning: '안쪽' }
      ],
      quiz: [
        { question: '가게에서 옷을 입어 봐도 되는지 정중하게 묻는 말은?', options: ['試着してもよろしいですか', '着るね', 'マジで着たい', '試着ちょうだい'], answer: '試着してもよろしいですか', explanation: '「試着してもよろしいですか」가 정중한 시착 허락 표현입니다.' }
      ]
    },
    hj_lesson_catcafe: {
      id: 'hj_lesson_catcafe',
      completionKind: 'zoneLessons',
      title: '캣스트리트 고양이 카페: 주의 사항 듣기',
      category: 'hospitality',
      level: 1,
      audioFiles: [
        'assets/audio/harajuku/hj_lesson_catcafe_t1.mp3',
        'assets/audio/harajuku/hj_lesson_catcafe_t2.mp3',
        'assets/audio/harajuku/hj_lesson_catcafe_t3.mp3'
      ],
      dialogue: [
        { speaker: '고양이 카페 직원', text: 'ようこそ。猫を抱っこする前に、手を洗ってください。', pronunciation: 'ようこそ。ねこをだっこするまえに、てをあらってください。', translation: '어서 오세요. 고양이를 안기 전에 손을 씻어 주세요.' },
        { speaker: '손님', text: '分かりました。写真を撮ってもいいですか？', pronunciation: 'わかりました。しゃしんをとってもいいですか？', translation: '알겠습니다. 사진을 찍어도 되나요?' },
        { speaker: '고양이 카페 직원', text: 'はい、フラッシュなしでお願いします。', pronunciation: 'はい、フラッシュなしでおねがいします。', translation: '네, 플래시 없이 부탁드립니다.' }
      ],
      grammarPoints: [
        { rule: '〜する前に', explanation: '「抱っこする前に」처럼 어떤 행동을 하기 전을 나타낼 때는 동사 기본형 뒤에 「前に」를 붙입니다.' }
      ],
      vocab: [
        { word: '抱っこ', reading: 'だっこ', meaning: '안기, 안아 주기' },
        { word: '洗う', reading: 'あらう', meaning: '씻다' },
        { word: 'なし', reading: 'なし', meaning: '없이, 없음' }
      ],
      quiz: [
        { question: '「猫を抱っこする前に手を洗ってください」의 뜻은?', options: ['고양이를 안기 전에 손을 씻어 주세요', '고양이를 씻겨 주세요', '손을 안아 주세요', '고양이 사진을 찍어 주세요'], answer: '고양이를 안기 전에 손을 씻어 주세요', explanation: '「〜する前に」는 하기 전이라는 뜻입니다.' }
      ]
    },
    hj_lesson_nekomata: {
      id: 'hj_lesson_nekomata',
      completionKind: 'zoneLessons',
      title: '몬스터 단어 대결: 캣스트리트의 네코마타',
      category: 'monster',
      level: 1,
      audioFiles: [
        'assets/audio/harajuku/hj_lesson_nekomata_t1.mp3',
        'assets/audio/harajuku/hj_lesson_nekomata_t2.mp3',
        'assets/audio/harajuku/hj_lesson_nekomata_t3.mp3'
      ],
      dialogue: [
        { speaker: '네코마타', text: 'にゃあ。キャットストリートは私の縄張りだよ。', pronunciation: 'にゃあ。キャットストリートはわたしのなわばりだよ。', translation: '냐아. 캣스트리트는 내 영역이야.' },
        { speaker: '여행객', text: '通ってもいい？言葉を教えてくれたら嬉しいな。', pronunciation: 'とおってもいい？ことばをおしえてくれたらうれしいな。', translation: '지나가도 돼? 단어를 가르쳐 주면 기쁘겠어.' },
        { speaker: '네코마타', text: 'いいよ。「路地」は狭い道のことだにゃ。', pronunciation: 'いいよ。「ろじ」はせまいみちのことだにゃ。', translation: '좋아. 「路地」는 좁은 골목이라는 뜻이다냥.' }
      ],
      grammarPoints: [
        { rule: '路地 (ろじ)', explanation: '「路地」는 건물 사이의 좁은 골목길을 뜻합니다. 캣스트리트 같은 뒷골목 거리를 말할 때 씁니다.' }
      ],
      vocab: [
        { word: '路地', reading: 'ろじ', meaning: '골목' },
        { word: '縄張り', reading: 'なわばり', meaning: '영역, 세력권' },
        { word: '狭い', reading: 'せまい', meaning: '좁다' }
      ],
      quiz: [
        { question: '좁은 골목을 뜻하는 단어는?', options: ['路地', '大通り', '広場', '橋'], answer: '路地', explanation: '「路地(ろじ)」는 좁은 골목입니다.' }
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
      x: -1.4, z: -46.2, yaw: -0.42,
      outfit: 0xf8fafc, pantsColor: 0xdc2626, hair: 0x1e1b2e, hat: null,
      type: 'keigo',
      refId: 'shrine-visit',
      speakerMap: { '토끼': '참배객', '신사 직원 곰': '무녀' }
    },
    {
      id: 'hj_vintage_clerk',
      grade: 'C',
      name: '모모',
      role: '빈티지숍 직원',
      titleKo: '캣스트리트 빈티지숍 · 시착 허락',
      x: 37.8, z: 8.0, yaw: Math.PI / 2,
      outfit: 0xb45309, hair: 0x292524, hat: 'beret',
      type: 'zone_custom',
      refId: 'hj_lesson_vintage',
      customLesson: CUSTOM_LESSONS.hj_lesson_vintage
    },
    {
      id: 'hj_catcafe_staff',
      grade: 'C',
      name: '유키',
      role: '고양이 카페 직원',
      titleKo: '캣스트리트 고양이 카페 · 주의 사항',
      x: 46.2, z: -6.0, yaw: -Math.PI / 2,
      outfit: 0xf9a8d4, hair: 0x7c4a2d, hat: 'cap',
      type: 'zone_custom',
      refId: 'hj_lesson_catcafe',
      customLesson: CUSTOM_LESSONS.hj_lesson_catcafe
    },
    {
      id: 'hj_nekomata',
      monsterForm: 'nekomata',
      grade: 'C',
      name: '네코마타',
      role: '네코마타',
      titleKo: '캣스트리트 몬스터 · 단어 대결',
      x: 42.0, z: -24.0, yaw: 0,
      outfit: 0x334155, hair: 0x111827, hat: null,
      type: 'zone_custom',
      refId: 'hj_lesson_nekomata',
      customLesson: CUSTOM_LESSONS.hj_lesson_nekomata
    },
    // Cycle 377: shonen-manga-motif quote NPCs (transformed lines, fictional characters)
    {
      id: 'hj_quote_future_friend',
      grade: 'A',
      name: '미라이',
      role: '미래에서 온 친구',
      titleKo: '캣스트리트 명대사 · 미래 도구와 용기',
      x: 40.3, z: 17, yaw: Math.PI / 2,
      outfit: 0x38bdf8, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x1c1917,
      apron: false, hat: 'cap',
      type: 'anime',
      refId: 'aq-village-hj-01'
    },
    {
      id: 'hj_quote_think_boy',
      grade: 'A',
      name: '소라',
      role: '생각하는 소년',
      titleKo: '캣스트리트 명대사 · 스스로 생각하기',
      x: 43.7, z: -17, yaw: -Math.PI / 2,
      outfit: 0xf59e0b, apronColor: 0xf8fafc, pantsColor: 0x1e293b, hair: 0x292524,
      apron: false, hat: 'glasses',
      type: 'anime',
      refId: 'aq-village-hj-02'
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
  let mangaReaders = [];
  let shrineInteractables = [];
  let shopInteractables = [];
  let portals = [];
  let activeBubbles = [];
  let ambientPoints = null;
  let pedDeckIdx = 0;
  let cosDeckIdx = 0;
  let bumpDeckIdx = 0;
  let buildStats = null;
  let labelsHidden = false;
  // Cycle 301: 3D references for dynamic ema plaque hanging & omikuji tying visuals
  let emaDynamicMesh = null;
  let emaRackGroup = null;
  let emaHangAnim = null;
  let omikujiTiedMesh = null;
  let omikujiTiedBaseCount = 12;
  // Cycle 331: Instanced character pools (7 NPCs, 11 pedestrians, 3 manga readers)
  let npcInst = null;
  let pedInst = null;
  let readerInst = null;
  let _animDummy = null;
  let fallbackShrineState = { emaWishes: [], omikujiDate: '', omikujiLast: null, wakaCollection: {} };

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

  // Cycle 687: single-tap irreversible deletes (ema here, board/
  // diary/writing elsewhere) fired on one tap with no undo. First
  // tap arms (label 정말 삭제), a second tap after the 600ms dwell
  // confirms; the arm expires after 6s.
  function deleteConfirmArmed(btn, armedLabel) {
    const now = performance.now();
    const armedAt = Number(btn.dataset.deleteArmedAt) || 0;
    if (!armedAt || now - armedAt > 6000) {
      btn.dataset.deleteArmedAt = String(now);
      if (!btn.dataset.deleteOrigLabel) btn.dataset.deleteOrigLabel = btn.textContent;
      btn.textContent = armedLabel;
      setTimeout(() => {
        if (Number(btn.dataset.deleteArmedAt) === now) {
          delete btn.dataset.deleteArmedAt;
          btn.textContent = btn.dataset.deleteOrigLabel || btn.textContent;
        }
      }, 6000);
      return false;
    }
    if (now - armedAt < 600) return false;
    delete btn.dataset.deleteArmedAt;
    return true;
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

  function speakJapanese(text, audioPath) {
    if (window.KotobaSound && window.KotobaSound.playVoice) {
      window.KotobaSound.playVoice(audioPath || null, text, null, 2);
    } else if (window.KotobaSound && window.KotobaSound.speakJP) {
      window.KotobaSound.speakJP(text, null, 2);
    }
  }

  function getKstDateStr(now) {
    const d = now instanceof Date ? now : (now ? new Date(now) : new Date());
    if (window.KotobaStudy && typeof window.KotobaStudy.toDateStr === 'function') {
      return window.KotobaStudy.toDateStr(d);
    }
    const shifted = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    const y = shifted.getUTCFullYear();
    const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const day = String(shifted.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isEnLocale() {
    return !!(window.KotobaI18n && window.KotobaI18n.locale === 'en');
  }

  function getShrineState(study) {
    const S = study || window.KotobaStudy;
    let st;
    if (S && S.profile) {
      if (!S.profile.harajukuShrine || typeof S.profile.harajukuShrine !== 'object') {
        S.profile.harajukuShrine = { emaWishes: [], omikujiDate: '', omikujiLast: null, wakaCollection: {} };
      }
      st = S.profile.harajukuShrine;
    } else {
      st = fallbackShrineState;
    }
    if (!Array.isArray(st.emaWishes)) st.emaWishes = [];
    if (typeof st.omikujiDate !== 'string') st.omikujiDate = '';
    if (!st.wakaCollection || typeof st.wakaCollection !== 'object' || Array.isArray(st.wakaCollection)) {
      st.wakaCollection = {};
    }
    // Legacy save migration: old { gradeId, tied } entries keep omikujiDate intact
    // (cannot redraw that day) while treating omikujiLast as null for waka display.
    if (st.omikujiLast && (typeof st.omikujiLast !== 'object' || typeof st.omikujiLast.wakaId !== 'string' || !st.omikujiLast.wakaId)) {
      st.omikujiLast = null;
    }
    return st;
  }

  function persistShrineState(study) {
    const S = study || window.KotobaStudy;
    if (S && typeof S.saveProfile === 'function') {
      S.saveProfile();
    }
  }

  function getWishById(wishId) {
    return EMA_WISHES.find((w) => w.id === wishId) || null;
  }

  function getWakaById(wakaId) {
    return WAKA_TABLE.find((w) => w.id === wakaId) || null;
  }

  function getWakaAudioPath(waka) {
    return waka && waka.id ? `assets/audio/waka/${waka.id}.mp3` : null;
  }

  function getWakaCollectionCount(shrineState) {
    const col = shrineState && shrineState.wakaCollection;
    if (!col || typeof col !== 'object') return 0;
    let count = 0;
    for (const w of WAKA_TABLE) {
      if (typeof col[w.id] === 'string' && col[w.id]) count++;
    }
    return count;
  }

  // Cycle 306: Shared Ema (絵馬) custom writing & Supabase board constants
  const EMA_TEXT_MAX = 60;
  const EMA_NICK_MAX = 12;
  const EMA_PAGE_SIZE = 20;
  const EMA_COOLDOWN_MS = 60 * 1000; // 1 per minute
  const EMA_DAILY_CAP = 10; // per KST day
  const EMA_TIMEOUT_MS = 10000;
  const EMA_DEFAULT_NICK = '참배객';
  const EMA_CUSTOM_ACCENTS = [0xf59e0b, 0xf472b6, 0x34d399, 0x60a5fa];
  const EMA_TOKENS_KEY = 'kotoba_ema_tokens_v1';
  const EMA_AUTHOR_SECRET_KEY = 'kotoba_diary_author_secret_v1';
  const EMA_RATE_KEY = 'kotoba_ema_rate_v1';
  const EMA_NICK_KEY = 'kotoba_ema_nick_v1';
  // Cycle 717: ema compose draft autosave (device-local, like the
  // diary/board drafts; excluded from the save export).
  const EMA_DRAFT_KEY = 'kotoba_ema_draft_v1';
  const EMA_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const EMA_PROFANITY_WORDS = [
    '씨발', '시발', '씨팔', '씨이발', '시이발', 'ㅅㅂ', '병신', '개새끼', '새끼야',
    '좆', '지랄', '니미', '엠창', '썅', '보지', '자지', '섹스',
    'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dickhead',
    'pussy', 'nigger', 'faggot', 'whore', 'slut',
    '死ね', '殺すぞ', 'くそったれ', 'ちくしょう', 'まんこ', 'ちんこ'
  ];

  let emaScriptVersion = '';
  try {
    const vm = typeof document !== 'undefined' && document.currentScript
      && document.currentScript.src && document.currentScript.src.match(/[?&]v=([^&]+)/);
    if (vm) emaScriptVersion = '?v=' + vm[1];
  } catch (e) { /* unversioned */ }
  let emaSdkPromise = null;
  let emaSdkAttempt = 0;
  let emaSupabaseClient = null;
  let emaBoardClient = null;

  function emaDfCore() {
    return (window.KotobaDiaryFeed && window.KotobaDiaryFeed.core) || null;
  }

  function emaMpFilter() {
    const mp = window.KotobaMultiplayer && window.KotobaMultiplayer.core;
    return mp && typeof mp.filterProfanity === 'function' ? mp.filterProfanity : null;
  }

  function emaIsUuid(s) {
    return typeof s === 'string'
      && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  }

  function emaClampGraphemes(s, max) {
    const core = emaDfCore();
    if (core && core.clampGraphemes) return core.clampGraphemes(s, max);
    const str = String(s == null ? '' : s);
    if (!(max > 0)) return '';
    const cps = Array.from(str);
    if (cps.length <= max) return str;
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      let out = '';
      let used = 0;
      for (const part of seg.segment(str)) {
        const n = Array.from(part.segment).length;
        if (used + n > max) break;
        out += part.segment;
        used += n;
      }
      return out;
    }
    return cps.slice(0, max).join('');
  }

  function emaMaxLengthUnits(max) {
    return max > 0 ? Math.floor(max) * 2 : 0;
  }

  function emaCodePointLen(s) {
    return Array.from(String(s == null ? '' : s)).length;
  }

  function emaNormalizeForCheck(raw) {
    const str = String(raw == null ? '' : raw);
    let out = '';
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if ((code >= 0x200b && code <= 0x200f) || (code >= 0x202a && code <= 0x202e)
        || code === 0x2060 || (code >= 0x2066 && code <= 0x2069) || code === 0xfeff) {
        continue;
      }
      if (code >= 0xff01 && code <= 0xff5e) out += String.fromCharCode(code - 0xfee0);
      else if (code === 0x3000) out += ' ';
      else out += str[i];
    }
    return out.toLowerCase();
  }

  function emaHasLink(raw) {
    const norm = emaNormalizeForCheck(raw);
    if (!norm) return false;
    if (/(https?:\/\/|www\.|javascript:|data:)/.test(norm)) return true;
    return /[a-z0-9][a-z0-9-]*\.(com|net|org|io|kr|jp|xyz|top|click|link|site|online|co|me|gg|tv|app|dev|info|biz)([^a-z]|$)/.test(norm);
  }

  function emaCollapseRepeats(s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      if (!out || out[out.length - 1] !== s[i]) out += s[i];
    }
    return out;
  }

  function emaHasProfanity(raw, externalFilterFn) {
    const str = String(raw == null ? '' : raw);
    if (!str.trim()) return false;
    const filterFn = typeof externalFilterFn === 'function' ? externalFilterFn : emaMpFilter();
    if (filterFn && filterFn(str) !== str) return true;
    const compact = emaCollapseRepeats(emaNormalizeForCheck(str).replace(/[\s.\-_~*]+/g, ''));
    for (let i = 0; i < EMA_PROFANITY_WORDS.length; i++) {
      const w = emaCollapseRepeats(EMA_PROFANITY_WORDS[i].toLowerCase());
      if (w && compact.indexOf(w) !== -1) return true;
    }
    return false;
  }

  function emaMaskProfanity(raw, externalFilterFn) {
    const str = String(raw == null ? '' : raw);
    const filterFn = typeof externalFilterFn === 'function' ? externalFilterFn : emaMpFilter();
    if (filterFn) return filterFn(str);
    return emaHasProfanity(str) ? '***' : str;
  }

  function emaSanitizeText(raw) {
    return String(raw == null ? '' : raw)
      .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function emaSanitizeNickname(raw) {
    return String(raw == null ? '' : raw)
      .replace(/[<>&"'`\\]/g, '')
      .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /*EMA-DRAFT-CORE-START*/
  // Cycle 717: the ema compose box was the last writing surface
  // without a draft -- openEmaModal rebuilds the dialog body on
  // every open, so closing the shrine dialog (X / backdrop / Esc),
  // walking away, reloading, or a crash ate a half-written wish
  // and the edited nickname (only saved on a hang attempt). The
  // diary (233) and board (234) drafts already autosave; mirror
  // them: save on every edit, restore on open, clear on a
  // successful hang, discard after 7 days.
  function emaDraftRecord(text, presetId, nowMs) {
    const body = typeof text === 'string' ? text.slice(0, EMA_TEXT_MAX * 2) : '';
    if (!body.trim() || !isFinite(nowMs)) return null;
    return {
      text: body,
      presetId: typeof presetId === 'string' ? presetId.slice(0, 64) : '',
      at: nowMs
    };
  }

  function emaDraftDecision(raw, nowMs) {
    if (!raw) return { action: 'none' };
    let rec = null;
    try { rec = JSON.parse(raw); } catch (e) { return { action: 'discard' }; }
    if (!rec || typeof rec.text !== 'string' || !rec.text.trim()
        || !isFinite(rec.at) || !isFinite(nowMs)
        || nowMs - rec.at > EMA_DRAFT_TTL_MS
        || rec.at - nowMs > EMA_DRAFT_TTL_MS) {
      return { action: 'discard' };
    }
    return {
      action: 'restore',
      text: rec.text.slice(0, EMA_TEXT_MAX * 2),
      presetId: typeof rec.presetId === 'string' ? rec.presetId : ''
    };
  }
  /*EMA-DRAFT-CORE-END*/

  function saveEmaDraft(text, presetId) {
    try {
      const rec = emaDraftRecord(text, presetId, Date.now());
      if (rec) localStorage.setItem(EMA_DRAFT_KEY, JSON.stringify(rec));
      else localStorage.removeItem(EMA_DRAFT_KEY);
    } catch (e) { /* private mode / quota: draft is best-effort */ }
  }

  function clearEmaDraft() {
    try { localStorage.removeItem(EMA_DRAFT_KEY); } catch (e) { /* ignore */ }
  }

  function loadEmaDraft() {
    let raw = null;
    try { raw = localStorage.getItem(EMA_DRAFT_KEY); } catch (e) { /* ignore */ }
    const decision = emaDraftDecision(raw, Date.now());
    if (decision.action === 'discard') clearEmaDraft();
    return decision.action === 'restore' ? decision : null;
  }

  function validateEmaInput(input, opts) {
    const cleanText = emaSanitizeText(input && input.text);
    if (!cleanText) return { ok: false, reason: 'empty' };
    const textLen = emaCodePointLen(cleanText);
    if (textLen > EMA_TEXT_MAX) {
      return { ok: false, reason: 'too_long', max: EMA_TEXT_MAX, length: textLen };
    }
    const rawNick = emaSanitizeNickname(input && input.nickname);
    const cleanNick = rawNick ? emaClampGraphemes(rawNick, EMA_NICK_MAX).trim() : EMA_DEFAULT_NICK;
    const filterFn = opts && opts.filterFn;
    if (emaHasLink(cleanText) || emaHasLink(cleanNick)) {
      return { ok: false, reason: 'link' };
    }
    if (emaHasProfanity(cleanText, filterFn) || emaHasProfanity(cleanNick, filterFn)) {
      return { ok: false, reason: 'profanity' };
    }
    return { ok: true, text: cleanText, nickname: cleanNick || EMA_DEFAULT_NICK };
  }

  function checkEmaRateLimit(rateState, nowMs, dateStr) {
    const now = typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();
    const st = rateState && typeof rateState === 'object' ? rateState : {};
    const lastAt = typeof st.lastAt === 'number' && Number.isFinite(st.lastAt) ? st.lastAt : 0;
    const sameDay = st.dateStr === dateStr;
    const count = sameDay && typeof st.count === 'number' && Number.isFinite(st.count) ? st.count : 0;
    if (lastAt > 0 && now >= lastAt && now - lastAt < EMA_COOLDOWN_MS) {
      return {
        ok: false,
        reason: 'cooldown',
        retryAfterSec: Math.max(1, Math.ceil((EMA_COOLDOWN_MS - (now - lastAt)) / 1000))
      };
    }
    if (count >= EMA_DAILY_CAP) {
      return { ok: false, reason: 'daily_cap', limit: EMA_DAILY_CAP };
    }
    return { ok: true, count };
  }

  function recordEmaRate(rateState, nowMs, dateStr) {
    const now = typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();
    const st = rateState && typeof rateState === 'object' ? rateState : {};
    const prevCount = st.dateStr === dateStr && typeof st.count === 'number' && Number.isFinite(st.count)
      ? st.count : 0;
    return { lastAt: now, dateStr, count: prevCount + 1 };
  }

  function emaLoadJson(key, fallback) {
    try {
      if (typeof localStorage === 'undefined') return fallback;
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function emaSaveJson(key, value) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* private mode / quota */ }
  }

  function emaDefaultRateStore() {
    return {
      get: () => emaLoadJson(EMA_RATE_KEY, {}),
      set: (val) => emaSaveJson(EMA_RATE_KEY, val)
    };
  }

  function emaRandomToken() {
    const core = emaDfCore();
    if (core && core.randomToken) return core.randomToken();
    const bytes = new Uint8Array(24);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 24; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes).map((b) => ('0' + (b & 255).toString(16)).slice(-2)).join('');
  }

  function emaSha256Hex(text) {
    const core = emaDfCore();
    if (core && core.sha256Hex) return core.sha256Hex(text);
    const subtle = typeof crypto !== 'undefined' && crypto.subtle;
    if (!subtle) return Promise.reject(new Error('crypto unavailable'));
    return subtle.digest('SHA-256', new TextEncoder().encode(text))
      .then((buf) => Array.from(new Uint8Array(buf))
        .map((b) => ('0' + b.toString(16)).slice(-2)).join(''));
  }

  function emaGetAuthorSecret() {
    let s = null;
    try {
      if (typeof localStorage !== 'undefined') s = localStorage.getItem(EMA_AUTHOR_SECRET_KEY);
    } catch (e) { /* ignore */ }
    if (!s || s.length < 16) {
      s = emaRandomToken();
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(EMA_AUTHOR_SECRET_KEY, s);
      } catch (e) { /* ignore */ }
    }
    return s;
  }

  function emaLoadOwnTokens() {
    const m = emaLoadJson(EMA_TOKENS_KEY, {});
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  }

  function emaSaveOwnToken(id, token) {
    if (!emaIsUuid(id) || !token) return;
    const m = emaLoadOwnTokens();
    m[id] = token;
    const keys = Object.keys(m);
    if (keys.length > 200) {
      keys.slice(0, keys.length - 200).forEach((k) => { delete m[k]; });
    }
    emaSaveJson(EMA_TOKENS_KEY, m);
  }

  function emaRemoveOwnToken(id) {
    const m = emaLoadOwnTokens();
    if (id in m) {
      delete m[id];
      emaSaveJson(EMA_TOKENS_KEY, m);
    }
  }

  function emaGetDefaultNickname() {
    if (window.KotobaMultiplayer && typeof window.KotobaMultiplayer.getNickname === 'function') {
      const mpNick = emaSanitizeNickname(window.KotobaMultiplayer.getNickname());
      if (mpNick) return emaClampGraphemes(mpNick, EMA_NICK_MAX).trim();
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = emaSanitizeNickname(localStorage.getItem(EMA_NICK_KEY));
        if (saved) return emaClampGraphemes(saved, EMA_NICK_MAX).trim();
      }
    } catch (e) { /* ignore */ }
    return EMA_DEFAULT_NICK;
  }

  function emaHasMpNickname() {
    return !!(window.KotobaMultiplayer && typeof window.KotobaMultiplayer.getNickname === 'function'
      && emaSanitizeNickname(window.KotobaMultiplayer.getNickname()));
  }

  function emaIsMissingSchema(error) {
    const core = emaDfCore();
    if (core && core.isMissingSchema) return core.isMissingSchema(error);
    if (!error) return false;
    const code = String(error.code || '');
    const msg = String(error.message || '');
    return code === '42P01' || code === 'PGRST205' || code === 'PGRST202'
      || /does not exist|could not find the table|schema cache/i.test(msg);
  }

  function emaIsRateLimited(error) {
    if (!error) return false;
    return /rate_limited/i.test(String(error.message || ''));
  }

  function emaIsContentBlocked(error) {
    if (!error) return false;
    return /content_blocked/i.test(String(error.message || ''));
  }

  function emaWithTimeout(promise, ms) {
    const core = emaDfCore();
    if (core && core.withTimeout) return core.withTimeout(promise, ms);
    let timer = null;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        const e = new Error('timeout');
        e.code = 'timeout';
        reject(e);
      }, ms);
    });
    return Promise.race([promise, timeout]).then(
      (v) => { clearTimeout(timer); return v; },
      (e) => { clearTimeout(timer); throw e; }
    );
  }

  function emaIsTimeout(error) {
    return !!(error && (error.code === 'timeout' || error.message === 'timeout'));
  }

  function emaValidCursor(cursor) {
    return !!cursor && emaIsUuid(cursor.id)
      && typeof cursor.createdAt === 'string'
      && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:?\d{2})$/.test(cursor.createdAt);
  }

  function emaCursorFilter(cursor) {
    const core = emaDfCore();
    if (core && core.cursorFilter) return core.cursorFilter(cursor);
    if (!emaValidCursor(cursor)) return null;
    const ts = '"' + cursor.createdAt + '"';
    return 'created_at.lt.' + ts + ',and(created_at.eq.' + ts + ',id.lt.' + cursor.id + ')';
  }

  // Cycle 641: a hang-post that lands after the user refreshed
  // the board must not overwrite the newer fetch. Success asks
  // for a fresh fetch (which now includes the new ema); failure
  // keeps whatever the newer refresh decided instead of forcing
  // the board offline/preparing.
  function emaPostBoardDecision(startSeq, currentSeq, ok) {
    if (startSeq === currentSeq) return 'apply';
    return ok ? 'refresh' : 'keep';
  }

  function emaMergePage(existing, page) {
    const seen = {};
    const out = [];
    (existing || []).concat(page || []).forEach((row) => {
      if (!row || !row.id || seen[row.id]) return;
      seen[row.id] = 1;
      out.push(row);
    });
    return out;
  }

  function emaDecodeRow(raw, filterFn) {
    if (!raw || typeof raw !== 'object' || !emaIsUuid(raw.id)) return null;
    const text = emaClampGraphemes(emaMaskProfanity(emaSanitizeText(raw.text), filterFn), EMA_TEXT_MAX).trim();
    if (!text) return null;
    const rawNick = emaSanitizeNickname(raw.nickname);
    const nick = rawNick
      ? emaClampGraphemes(emaMaskProfanity(rawNick, filterFn), EMA_NICK_MAX).trim()
      : EMA_DEFAULT_NICK;
    return {
      id: raw.id,
      text,
      nickname: nick || EMA_DEFAULT_NICK,
      createdAt: typeof raw.created_at === 'string' ? raw.created_at : ''
    };
  }

  function EmaBoardClient(opts) {
    const o = opts || {};
    this.client = o.client;
    this.hashFn = o.hashFn || emaSha256Hex;
    this.filterFn = o.filterFn || null;
    this.timeoutMs = o.timeoutMs || EMA_TIMEOUT_MS;
    this.pageSize = o.pageSize || EMA_PAGE_SIZE;
  }

  EmaBoardClient.prototype._fail = function (error) {
    if (emaIsTimeout(error)) return { ok: false, reason: 'timeout', error };
    if (emaIsMissingSchema(error)) return { ok: false, reason: 'preparing', error };
    if (emaIsRateLimited(error)) return { ok: false, reason: 'rate', error };
    if (emaIsContentBlocked(error)) return { ok: false, reason: 'blocked', error };
    return { ok: false, reason: 'error', error };
  };

  EmaBoardClient.prototype.fetchPage = function (cursor) {
    const self = this;
    if (!this.client) return Promise.resolve({ ok: false, reason: 'offline' });
    let query;
    try {
      query = this.client.from('ema_board')
        .select('id,text,nickname,created_at')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false });
    } catch (e) {
      return Promise.resolve(self._fail(e));
    }
    const filter = emaCursorFilter(cursor);
    if (filter) query = query.or(filter);
    return emaWithTimeout(
      query.limit(this.pageSize + 1)
        .then((res) => {
          if (res.error) return self._fail(res.error);
          const raw = res.data || [];
          const hasMore = raw.length > self.pageSize;
          const pageRows = raw.slice(0, self.pageSize);
          const last = pageRows[pageRows.length - 1];
          const nextCursor = last ? { createdAt: last.created_at, id: last.id } : null;
          const items = pageRows.map((r) => emaDecodeRow(r, self.filterFn)).filter(Boolean);
          return { ok: true, items, hasMore, nextCursor };
        })
        .catch((e) => self._fail(e)),
      this.timeoutMs
    ).catch((e) => self._fail(e));
  };

  EmaBoardClient.prototype.postEma = function (entry, authorToken) {
    const self = this;
    const v = validateEmaInput(entry, { filterFn: this.filterFn });
    if (!v.ok) return Promise.resolve(v);
    if (!authorToken || String(authorToken).length < 16) {
      return Promise.resolve({ ok: false, reason: 'invalid' });
    }
    if (!this.client) return Promise.resolve({ ok: false, reason: 'offline' });
    return emaWithTimeout(
      Promise.resolve()
        .then(() => self.hashFn(authorToken))
        .then((hash) => self.client.from('ema_board').insert({
          text: v.text,
          nickname: v.nickname,
          author_token_hash: hash
        }).select('id,text,nickname,created_at').single())
        .then((res) => {
          if (res && res.error) return self._fail(res.error);
          const item = emaDecodeRow(res && res.data, self.filterFn);
          return { ok: true, item };
        })
        .catch((e) => self._fail(e)),
      this.timeoutMs
    ).catch((e) => self._fail(e));
  };

  EmaBoardClient.prototype.deleteEma = function (emaId, authorToken) {
    const self = this;
    if (!emaIsUuid(emaId) || !authorToken || String(authorToken).length < 16) {
      return Promise.resolve({ ok: false, reason: 'invalid' });
    }
    if (!this.client) return Promise.resolve({ ok: false, reason: 'offline' });
    return emaWithTimeout(
      this.client.rpc('delete_ema', { p_id: emaId, p_token: authorToken })
        .then((res) => {
          if (res.error) return self._fail(res.error);
          return { ok: true, removed: res.data === true };
        })
        .catch((e) => self._fail(e)),
      this.timeoutMs
    ).catch((e) => self._fail(e));
  };

  function emaLoadSupabaseSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    if (emaSdkPromise) return emaSdkPromise;
    if (typeof document === 'undefined' || !document.head) {
      return Promise.reject(new Error('no dom'));
    }
    emaSdkPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      let settled = false;
      const timer = setTimeout(() => fail(new Error('timeout')), EMA_TIMEOUT_MS);
      function fail(err) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        emaSdkPromise = null;
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(err);
      }
      s.src = 'js/lib/supabase.min.js' + emaScriptVersion
        + (emaSdkAttempt ? (emaScriptVersion ? '&r=' : '?r=') + emaSdkAttempt : '');
      emaSdkAttempt++;
      s.async = true;
      s.onload = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      s.onerror = () => fail(new Error('supabase sdk load failed'));
      document.head.appendChild(s);
    });
    return emaSdkPromise;
  }

  function emaIsConfigured() {
    const cfg = window.KotobaMultiplayerConfig || {};
    return !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  }

  function ensureEmaBoardClient() {
    if (emaBoardClient) return Promise.resolve(emaBoardClient);
    if (!emaIsConfigured()) return Promise.reject(new Error('unconfigured'));
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return Promise.reject(new Error('offline'));
    }
    const cfg = window.KotobaMultiplayerConfig;
    return emaLoadSupabaseSdk().then(() => {
      if (!emaSupabaseClient) {
        emaSupabaseClient = window.supabase.createClient(
          cfg.supabaseUrl,
          cfg.supabaseAnonKey,
          { auth: { persistSession: false, autoRefreshToken: false } }
        );
      }
      emaBoardClient = new EmaBoardClient({
        client: emaSupabaseClient,
        filterFn: emaMpFilter()
      });
      return emaBoardClient;
    });
  }

  function resolveLocalEmaEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const wish = getWishById(entry.id);
    const text = (typeof entry.text === 'string' && entry.text.trim())
      ? entry.text.trim()
      : (wish ? `${wish.jp} (${wish.ko})` : String(entry.id || ''));
    if (!text) return null;
    const nickname = (typeof entry.nickname === 'string' && entry.nickname.trim())
      ? entry.nickname.trim()
      : EMA_DEFAULT_NICK;
    return {
      id: entry.remoteId || `local-${entry.id}-${entry.dateStr || ''}`,
      remoteId: entry.remoteId || null,
      text,
      nickname,
      dateStr: entry.dateStr || '',
      isLocal: true
    };
  }

  // Pure ema logic: appends preset wish (capped at 24), persists in save, updates 3D rack.
  // Preserved backward-compatibly for cycle 301 callers & tests.
  function hangEmaWish(wishId, opts) {
    const wish = getWishById(wishId);
    if (!wish) return { ok: false, error: 'unknown_wish' };
    const study = opts && opts.study ? opts.study : window.KotobaStudy;
    const dateStr = (opts && opts.dateStr) || getKstDateStr(opts && opts.now);
    const st = getShrineState(study);
    if (st.emaWishes.length >= 24) st.emaWishes.shift();
    st.emaWishes.push({ id: wish.id, dateStr });
    persistShrineState(study);
    const newestIdx = st.emaWishes.length - 1;
    syncPlayerEmaPlaques(st, newestIdx);
    return {
      ok: true,
      wish,
      dateStr,
      totalHung: st.emaWishes.length,
      hungIds: st.emaWishes.map((e) => e.id)
    };
  }

  // Cycle 306: custom free-text ema hang + validation + local rate limit + local save persist.
  function hangCustomEma(input, opts) {
    const o = opts || {};
    const v = validateEmaInput(input, { filterFn: o.filterFn });
    if (!v.ok) return v;
    const nowMs = typeof o.now === 'number' && Number.isFinite(o.now) ? o.now : Date.now();
    const dateStr = o.dateStr || getKstDateStr(nowMs);
    const rateStore = o.rateStore || emaDefaultRateStore();
    if (!o.skipRateLimit) {
      const rateRes = checkEmaRateLimit(rateStore.get(), nowMs, dateStr);
      if (!rateRes.ok) return rateRes;
    }
    const study = o.study ? o.study : window.KotobaStudy;
    const st = getShrineState(study);
    const preset = input && input.presetId ? getWishById(input.presetId) : null;
    const entry = {
      id: preset ? preset.id : 'custom',
      dateStr,
      text: v.text,
      nickname: v.nickname
    };
    if (st.emaWishes.length >= 24) st.emaWishes.shift();
    st.emaWishes.push(entry);
    persistShrineState(study);
    const newestIdx = st.emaWishes.length - 1;
    syncPlayerEmaPlaques(st, newestIdx);
    if (!o.skipRateLimit) {
      rateStore.set(recordEmaRate(rateStore.get(), nowMs, dateStr));
    }
    return {
      ok: true,
      entry,
      preset,
      dateStr,
      index: newestIdx,
      totalHung: st.emaWishes.length
    };
  }

  // Pure waka draw (injectable rng for deterministic tests).
  // With 85% probability picks uniformly from not-yet-collected waka (if any remain);
  // otherwise picks uniformly from all 30 waka (duplicates possible).
  function pickWaka(collectedOrRng, maybeRng) {
    let collected = collectedOrRng;
    let rng = maybeRng;
    if (typeof collectedOrRng === 'function') {
      rng = collectedOrRng;
      collected = null;
    }
    const fn = typeof rng === 'function' ? rng : Math.random;
    const clamp01 = (v) => Math.max(0, Math.min(0.999999, Number(v) || 0));
    const hasId = (id) => {
      if (!collected) return false;
      if (collected instanceof Set) return collected.has(id);
      if (Array.isArray(collected)) return collected.includes(id);
      return Boolean(collected[id]);
    };
    const uncollected = WAKA_TABLE.filter((w) => !hasId(w.id));
    if (uncollected.length > 0 && clamp01(fn()) < 0.85) {
      const idx = Math.floor(clamp01(fn()) * uncollected.length);
      return uncollected[idx];
    }
    const idx = Math.floor(clamp01(fn()) * WAKA_TABLE.length);
    return WAKA_TABLE[idx];
  }

  // Pure once-per-KST-day Meiji Jingu omikuji waka draw logic.
  function drawOmikuji(opts) {
    const study = opts && opts.study ? opts.study : window.KotobaStudy;
    const dateStr = (opts && opts.dateStr) || getKstDateStr(opts && opts.now);
    const st = getShrineState(study);
    const totalCount = WAKA_TABLE.length;
    if (st.omikujiDate === dateStr) {
      const existing = st.omikujiLast && st.omikujiLast.wakaId
        ? getWakaById(st.omikujiLast.wakaId)
        : null;
      return {
        ok: true,
        alreadyToday: true,
        dateStr,
        waka: existing,
        isNew: !!(existing && st.omikujiLast && st.omikujiLast.isNew === true),
        collectionCount: getWakaCollectionCount(st),
        totalCount
      };
    }
    const waka = pickWaka(st.wakaCollection, opts && opts.rng);
    const isNew = !st.wakaCollection[waka.id];
    if (isNew && Object.keys(st.wakaCollection).length < totalCount) {
      st.wakaCollection[waka.id] = dateStr;
    }
    st.omikujiDate = dateStr;
    st.omikujiLast = { wakaId: waka.id, isNew };
    persistShrineState(study);
    syncOmikujiTiedStrips(st);
    return {
      ok: true,
      alreadyToday: false,
      dateStr,
      waka,
      isNew,
      collectionCount: getWakaCollectionCount(st),
      totalCount
    };
  }

  function emaSlotTransform(index) {
    const row = Math.floor(index / 8) % 3;
    const col = index % 8;
    const x = -1.25 + col * 0.36;
    const y = 1.98 - row * 0.44;
    const z = (index % 2 === 0 ? 0.16 : -0.16);
    return { x, y, z };
  }

  function syncPlayerEmaPlaques(shrineState, animateIdx) {
    if (!emaDynamicMesh || !THREE || !THREE.Object3D) return;
    const st = shrineState || getShrineState();
    const list = Array.isArray(st.emaWishes) ? st.emaWishes.slice(0, 24) : [];
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    for (let i = 0; i < list.length; i++) {
      const slot = emaSlotTransform(i);
      const wish = getWishById(list[i].id);
      dummy.position.set(slot.x, slot.y, slot.z);
      dummy.rotation.set(0, 0, ((i % 3) - 1) * 0.05);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      emaDynamicMesh.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(wish ? wish.accent : EMA_CUSTOM_ACCENTS[i % EMA_CUSTOM_ACCENTS.length]);
      emaDynamicMesh.setColorAt(i, colTmp);
    }
    emaDynamicMesh.count = list.length;
    emaDynamicMesh.instanceMatrix.needsUpdate = true;
    if (emaDynamicMesh.instanceColor) emaDynamicMesh.instanceColor.needsUpdate = true;
    if (typeof animateIdx === 'number' && animateIdx >= 0 && animateIdx < list.length) {
      emaHangAnim = { idx: animateIdx, t: 0, slot: emaSlotTransform(animateIdx) };
    }
  }

  function syncOmikujiTiedStrips(shrineState) {
    if (!omikujiTiedMesh) return;
    const st = shrineState || getShrineState();
    const collected = getWakaCollectionCount(st);
    omikujiTiedMesh.count = Math.min(24, omikujiTiedBaseCount + collected);
  }

  function formatEmaDate(isoOrDate) {
    if (!isoOrDate) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) return isoOrDate;
    const d = new Date(isoOrDate);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(
      window.KotobaI18n && window.KotobaI18n.locale === 'en' ? 'en-US' : 'ko-KR'
    );
  }

  function emaReasonMessage(res) {
    if (!res) return '';
    if (res.reason === 'empty') return tKo('에마에 적을 소원을 입력해 주세요.');
    if (res.reason === 'too_long') return tKo(`에마 소원은 최대 ${EMA_TEXT_MAX}자까지 적을 수 있어요.`);
    if (res.reason === 'link') return tKo('링크(URL)는 입력할 수 없어요.');
    if (res.reason === 'profanity' || res.reason === 'blocked') return tKo('부적절한 표현은 입력할 수 없어요.');
    if (res.reason === 'cooldown') {
      return tKo(`에마는 1분에 한 번 걸 수 있어요. (${res.retryAfterSec || 60}초 후 다시 시도해 주세요)`);
    }
    if (res.reason === 'daily_cap') return tKo(`하루 최대 ${EMA_DAILY_CAP}개의 에마를 걸 수 있어요.`);
    if (res.reason === 'rate') return tKo('잠시 후 다시 시도해 주세요.');
    return tKo('소원판에 연결하지 못했어요. 내 기기에만 저장되었습니다.');
  }

  // XSS-safe DOM builder for shared & local ema board cards (textContent only, never innerHTML).
  function renderEmaBoardList(container, items, opts) {
    if (!container) return;
    const o = opts || {};
    const ownTokens = o.ownTokens || {};
    container.textContent = '';

    if (o.notice) {
      const noticeEl = document.createElement('div');
      noticeEl.className = 'shrine-ema-notice';
      noticeEl.textContent = tKo(o.notice);
      container.appendChild(noticeEl);
    }

    if (o.loading) {
      const loadEl = document.createElement('div');
      loadEl.className = 'shrine-ema-empty';
      loadEl.textContent = tKo('모두의 에마를 불러오는 중이에요…');
      container.appendChild(loadEl);
      return;
    }

    const list = Array.isArray(items) ? items : [];
    if (!list.length) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'shrine-ema-empty';
      emptyEl.textContent = tKo('아직 걸린 에마가 없어요. 첫 소원을 걸어보세요!');
      container.appendChild(emptyEl);
      return;
    }

    const cardsWrap = document.createElement('div');
    cardsWrap.className = 'shrine-ema-board-cards';
    for (const item of list) {
      if (!item || !item.text) continue;
      const card = document.createElement('div');
      card.className = 'shrine-ema-card' + (item.isLocal ? ' is-local' : '');

      const textEl = document.createElement('div');
      textEl.className = 'shrine-ema-card-text';
      textEl.textContent = item.text;
      card.appendChild(textEl);

      const meta = document.createElement('div');
      meta.className = 'shrine-ema-card-meta';

      const nickEl = document.createElement('span');
      nickEl.className = 'shrine-ema-card-nick';
      nickEl.textContent = item.nickname || EMA_DEFAULT_NICK;
      meta.appendChild(nickEl);

      if (item.isLocal) {
        const localTag = document.createElement('span');
        localTag.className = 'shrine-ema-card-tag';
        localTag.textContent = tKo('내 기기');
        meta.appendChild(localTag);
      }

      const dateEl = document.createElement('span');
      dateEl.className = 'shrine-ema-card-date';
      dateEl.textContent = formatEmaDate(item.createdAt || item.dateStr || '');
      meta.appendChild(dateEl);

      if (!item.isLocal && ownTokens[item.id] && typeof o.onDelete === 'function') {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'shrine-ema-del-btn';
        delBtn.textContent = tKo('삭제');
        delBtn.addEventListener('click', () => {
          if (!deleteConfirmArmed(delBtn, tKo('정말 삭제'))) return; // cycle 687
          o.onDelete(item.id, ownTokens[item.id], delBtn);
        });
        meta.appendChild(delBtn);
      }

      card.appendChild(meta);
      cardsWrap.appendChild(card);
    }
    container.appendChild(cardsWrap);

    if (o.hasMore && typeof o.onLoadMore === 'function') {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'shrine-action-btn shrine-ema-more-btn';
      moreBtn.disabled = !!o.loadingMore;
      moreBtn.textContent = o.loadingMore ? tKo('불러오는 중이에요…') : tKo('이전 에마 더 보기');
      moreBtn.addEventListener('click', () => o.onLoadMore());
      container.appendChild(moreBtn);
    }
  }

  // Cycle 570: closing the shrine dialog stops its TTS (ema wish
  // examples / waka readings kept playing over the world).
  function bindShrineCloseVoiceStop(dialog) {
    if (!dialog || dialog.dataset.voiceStopBound) return;
    dialog.dataset.voiceStopBound = '1';
    dialog.addEventListener('close', () => {
      if (window.KotobaSound && window.KotobaSound.stopVoice) {
        window.KotobaSound.stopVoice();
      }
    });
  }

  // Cycle 722: the context button opens the shrine dialogs on
  // pointerdown, so the opening tap's click could land on a
  // consequential button rendered under the finger — hang a
  // restored ema draft (717) to the shared board, or spend the
  // once-a-day omikuji draw — before the player chose anything.
  // Same 450ms + own-pointerdown arm as the quiz guards (683);
  // keyboard clicks (detail 0) pass on the time guard alone.
  function bindShrineGhostGuard(btn, openedAtMs) {
    let armed = false;
    btn.addEventListener('pointerdown', () => {
      armed = performance.now() - openedAtMs >= 450;
    });
    return (e) => performance.now() - openedAtMs >= 450
      && (!e || e.detail === 0 || armed);
  }

  function openEmaModal() {
    const dialog = document.getElementById('shrine-dialog');
    bindShrineCloseVoiceStop(dialog);
    const titleEl = document.getElementById('shrine-dialog-title');
    const body = document.getElementById('shrine-dialog-body');
    if (!dialog || !body) return;
    if (titleEl) titleEl.textContent = tKo('메이지신궁 · 에마 소원 걸기 (絵馬)');

    // Cycle 717: restore an autosaved wish draft (dialog close /
    // reload / crash no longer eats a half-written ema). A preset
    // selection only survives while the text still matches it.
    const emaDraft = loadEmaDraft();
    const emaDraftWish = emaDraft ? getWishById(emaDraft.presetId) : null;
    let selectedPresetId = emaDraftWish && emaDraft.text.trim() === emaDraftWish.jp
      ? emaDraftWish.id : null;
    let boardSeq = 0;
    const boardState = {
      status: 'loading', // 'loading' | 'ready' | 'offline' | 'preparing'
      items: [],
      hasMore: false,
      nextCursor: null,
      loadingMore: false
    };

    body.textContent = '';

    // 1. Intro note
    const noteEl = document.createElement('p');
    noteEl.className = 'shrine-note';
    noteEl.textContent = tKo('나만의 소원을 나무판(絵馬・えま)에 직접 적어 걸어보세요. 아래 일본어 예시를 누르면 입력창에 채워지고 읽기와 뜻을 배울 수 있어요.');
    body.appendChild(noteEl);

    // 2. Preset learning templates (fill input + speak JP)
    const presetLabel = document.createElement('div');
    presetLabel.className = 'shrine-ema-section-label';
    presetLabel.textContent = tKo('소원 표현 예시 (누르면 입력창에 채워져요)');
    body.appendChild(presetLabel);

    const presetList = document.createElement('div');
    presetList.className = 'shrine-ema-list shrine-ema-presets';
    for (const w of EMA_WISHES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shrine-ema-btn' + (w.id === selectedPresetId ? ' selected' : '');
      btn.dataset.wish = w.id;
      const jpRuby = buildRubyText(w.jp, w.reading);
      btn.innerHTML = `<span class="shrine-ema-main">`
        + `<span class="shrine-ema-jp">${jpRuby}</span>`
        + `<span class="shrine-ema-ko">${escHtml(tKo(w.ko))} (${escHtml(w.reading)})</span>`
        + `<span class="shrine-ema-nuance">${escHtml(tKo(w.nuance))}</span>`
        + `</span>`
        + `<span class="shrine-ema-badge">${escHtml(tKo('예시 넣기'))}</span>`;
      presetList.appendChild(btn);
    }
    body.appendChild(presetList);

    // 3. Custom Ema writing form
    const compose = document.createElement('div');
    compose.className = 'shrine-ema-compose';

    const textarea = document.createElement('textarea');
    textarea.className = 'shrine-ema-input';
    textarea.rows = 2;
    textarea.maxLength = emaMaxLengthUnits(EMA_TEXT_MAX);
    textarea.placeholder = tKo('소원을 자유롭게 적어보세요 (일본어·한국어·영어, 최대 60자)');
    textarea.setAttribute('aria-label', tKo('에마 소원 입력'));
    textarea.setAttribute('autocomplete', 'off');
    textarea.setAttribute('spellcheck', 'false');
    if (emaDraft) textarea.value = emaDraft.text; // cycle 717
    compose.appendChild(textarea);

    const metaRow = document.createElement('div');
    metaRow.className = 'shrine-ema-meta-row';

    const nickWrap = document.createElement('label');
    nickWrap.className = 'shrine-ema-nick-wrap';
    const nickLbl = document.createElement('span');
    nickLbl.className = 'shrine-ema-nick-label';
    nickLbl.textContent = tKo('작성자');
    nickWrap.appendChild(nickLbl);

    const nickInput = document.createElement('input');
    nickInput.type = 'text';
    nickInput.className = 'shrine-ema-nick-input';
    nickInput.maxLength = emaMaxLengthUnits(EMA_NICK_MAX);
    nickInput.value = emaGetDefaultNickname();
    nickInput.placeholder = tKo('닉네임 (최대 12자)');
    nickInput.setAttribute('aria-label', tKo('닉네임'));
    nickInput.setAttribute('autocomplete', 'off');
    if (emaHasMpNickname()) {
      nickInput.readOnly = true;
      nickInput.classList.add('is-synced');
    }
    nickWrap.appendChild(nickInput);
    metaRow.appendChild(nickWrap);

    const counterEl = document.createElement('span');
    counterEl.className = 'shrine-ema-counter';
    counterEl.textContent = `0 / ${EMA_TEXT_MAX}`;
    metaRow.appendChild(counterEl);
    compose.appendChild(metaRow);

    const privacyEl = document.createElement('p');
    privacyEl.className = 'shrine-ema-privacy';
    privacyEl.textContent = tKo('※ 이름·연락처 등 개인정보는 입력하지 마세요. 걸어둔 에마는 다른 방문객에게도 보입니다.');
    compose.appendChild(privacyEl);

    const feedbackEl = document.createElement('div');
    feedbackEl.className = 'shrine-ema-feedback';
    feedbackEl.style.display = 'none';
    compose.appendChild(feedbackEl);

    const submitRow = document.createElement('div');
    submitRow.className = 'shrine-actions';
    const hangBtn = document.createElement('button');
    hangBtn.type = 'button';
    hangBtn.className = 'shrine-action-btn primary';
    hangBtn.textContent = tKo('에마 걸기');
    submitRow.appendChild(hangBtn);
    compose.appendChild(submitRow);
    body.appendChild(compose);

    // 4. Shared Ema Board section
    const boardSection = document.createElement('div');
    boardSection.className = 'shrine-ema-board';
    const boardHead = document.createElement('div');
    boardHead.className = 'shrine-ema-board-head';
    const boardTitle = document.createElement('span');
    boardTitle.className = 'shrine-ema-board-title';
    boardTitle.textContent = tKo('모두의 에마 소원판');
    boardHead.appendChild(boardTitle);

    const refreshBtn = document.createElement('button');
    refreshBtn.type = 'button';
    refreshBtn.className = 'shrine-ema-refresh-btn';
    refreshBtn.textContent = tKo('새로고침');
    boardHead.appendChild(refreshBtn);
    boardSection.appendChild(boardHead);

    const boardListEl = document.createElement('div');
    boardListEl.className = 'shrine-ema-board-list';
    boardSection.appendChild(boardListEl);
    body.appendChild(boardSection);

    const footEl = document.createElement('p');
    footEl.className = 'shrine-status-foot';
    body.appendChild(footEl);

    const updateFooter = () => {
      const st = getShrineState();
      footEl.textContent = st.emaWishes.length
        ? tKo(`현재 걸어둔 에마: ${st.emaWishes.length}개`)
        : tKo('아직 걸어둔 에마가 없어요. 첫 소원을 걸어보세요!');
    };

    const showFeedback = (msg, isError) => {
      if (!msg) {
        feedbackEl.style.display = 'none';
        feedbackEl.textContent = '';
        return;
      }
      feedbackEl.style.display = 'block';
      feedbackEl.className = 'shrine-ema-feedback' + (isError ? ' is-error' : ' is-ok');
      feedbackEl.textContent = msg;
    };

    const updateCounter = () => {
      const len = emaCodePointLen(emaSanitizeText(textarea.value));
      counterEl.textContent = `${len} / ${EMA_TEXT_MAX}`;
      counterEl.classList.toggle('over', len > EMA_TEXT_MAX);
    };
    if (emaDraft) { // cycle 717
      updateCounter();
      showFeedback(tKo('작성 중이던 초안을 복원했어요. 제출하면 지워져요.'), false);
    }

    const getLocalFallbackItems = () => {
      const st = getShrineState();
      return (st.emaWishes || []).slice().reverse().map(resolveLocalEmaEntry).filter(Boolean);
    };

    const renderBoard = () => {
      updateFooter();
      if (boardState.status === 'loading') {
        renderEmaBoardList(boardListEl, [], { loading: true });
        return;
      }
      if (boardState.status === 'offline' || boardState.status === 'preparing') {
        const notice = boardState.status === 'preparing'
          ? '공유 소원판을 준비 중이어서 내 기기에만 저장돼요.'
          : '공유 소원판에 연결할 수 없어 내 기기에만 저장돼요.';
        renderEmaBoardList(boardListEl, getLocalFallbackItems(), { notice });
        return;
      }
      renderEmaBoardList(boardListEl, boardState.items, {
        ownTokens: emaLoadOwnTokens(),
        hasMore: boardState.hasMore,
        loadingMore: boardState.loadingMore,
        onLoadMore: loadMoreBoard,
        onDelete: handleDeleteOwn
      });
    };

    const refreshBoard = () => {
      const seq = ++boardSeq;
      boardState.status = 'loading';
      boardState.hasMore = false;
      boardState.nextCursor = null;
      boardState.loadingMore = false;
      renderBoard();
      ensureEmaBoardClient()
        .then((client) => client.fetchPage())
        .then((res) => {
          if (seq !== boardSeq) return;
          if (res.ok) {
            boardState.status = 'ready';
            boardState.items = res.items;
            boardState.hasMore = !!res.hasMore;
            boardState.nextCursor = res.nextCursor || null;
          } else {
            boardState.status = res.reason === 'preparing' ? 'preparing' : 'offline';
            boardState.items = [];
          }
          renderBoard();
        })
        .catch(() => {
          if (seq !== boardSeq) return;
          boardState.status = 'offline';
          boardState.items = [];
          renderBoard();
        });
    };

    const loadMoreBoard = () => {
      if (boardState.loadingMore || !boardState.hasMore || !boardState.nextCursor) return;
      boardState.loadingMore = true;
      renderBoard();
      const seq = boardSeq;
      const cursor = boardState.nextCursor;
      ensureEmaBoardClient()
        .then((client) => client.fetchPage(cursor))
        .then((res) => {
          if (seq !== boardSeq) return;
          boardState.loadingMore = false;
          if (res.ok) {
            boardState.items = emaMergePage(boardState.items, res.items);
            boardState.hasMore = !!res.hasMore;
            boardState.nextCursor = res.nextCursor || null;
          } else if (window.KotobaGame && window.KotobaGame.showToast) {
            window.KotobaGame.showToast(tKo('이전 에마를 불러오지 못했어요.'), 3200);
          }
          renderBoard();
        })
        .catch(() => {
          if (seq !== boardSeq) return;
          boardState.loadingMore = false;
          renderBoard();
        });
    };

    const handleDeleteOwn = (emaId, token, btnEl) => {
      if (btnEl) btnEl.disabled = true;
      ensureEmaBoardClient()
        .then((client) => client.deleteEma(emaId, token))
        .then((res) => {
          if (res.ok && res.removed) {
            emaRemoveOwnToken(emaId);
            boardState.items = boardState.items.filter((it) => it.id !== emaId);
            const st = getShrineState();
            const idx = (st.emaWishes || []).findIndex((e) => e.remoteId === emaId);
            if (idx >= 0) {
              st.emaWishes.splice(idx, 1);
              persistShrineState();
              syncPlayerEmaPlaques(st);
            }
            if (window.KotobaGame && window.KotobaGame.showToast) {
              window.KotobaGame.showToast(tKo('내 에마를 삭제했어요.'), 3000);
            }
            renderBoard();
          } else {
            if (btnEl) { btnEl.disabled = false; btnEl.textContent = btnEl.dataset.deleteOrigLabel || tKo('삭제'); }
            if (window.KotobaGame && window.KotobaGame.showToast) {
              window.KotobaGame.showToast(tKo('에마를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.'), 3200);
            }
          }
        })
        .catch(() => {
          if (btnEl) { btnEl.disabled = false; btnEl.textContent = btnEl.dataset.deleteOrigLabel || tKo('삭제'); }
        });
    };

    // Event wiring
    presetList.querySelectorAll('.shrine-ema-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wish = getWishById(btn.dataset.wish);
        if (!wish) return;
        selectedPresetId = wish.id;
        textarea.value = wish.jp;
        saveEmaDraft(textarea.value, selectedPresetId); // cycle 717
        updateCounter();
        showFeedback('', false);
        presetList.querySelectorAll('.shrine-ema-btn').forEach((b) => {
          b.classList.toggle('selected', b === btn);
        });
        speakJapanese(wish.jp, null);
        textarea.focus();
      });
    });

    textarea.addEventListener('input', () => {
      updateCounter();
      showFeedback('', false);
      if (selectedPresetId) {
        const w = getWishById(selectedPresetId);
        if (!w || textarea.value.trim() !== w.jp) {
          selectedPresetId = null;
          presetList.querySelectorAll('.shrine-ema-btn').forEach((b) => b.classList.remove('selected'));
        }
      }
      saveEmaDraft(textarea.value, selectedPresetId); // cycle 717
    });

    // Cycle 717: persist an edited nickname as it is typed, not
    // only on a hang attempt, so closing the dialog keeps it.
    nickInput.addEventListener('input', () => {
      if (nickInput.readOnly) return;
      try {
        const cleanN = emaSanitizeNickname(nickInput.value);
        if (cleanN) {
          localStorage.setItem(EMA_NICK_KEY, emaClampGraphemes(cleanN, EMA_NICK_MAX).trim());
        } else {
          localStorage.removeItem(EMA_NICK_KEY);
        }
      } catch (e) { /* private mode / quota */ }
    });

    nickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        textarea.focus();
      }
    });

    refreshBtn.addEventListener('click', () => refreshBoard());

    const emaOpenedAt = performance.now(); // cycle 722
    const hangGhostGuard = bindShrineGhostGuard(hangBtn, emaOpenedAt);
    hangBtn.addEventListener('click', (e) => {
      if (!hangGhostGuard(e)) return; // cycle 722
      const nickVal = nickInput.value;
      if (!nickInput.readOnly) {
        const cleanN = emaSanitizeNickname(nickVal);
        if (cleanN) {
          try { localStorage.setItem(EMA_NICK_KEY, emaClampGraphemes(cleanN, EMA_NICK_MAX).trim()); } catch (e) { /* ignore */ }
        }
      }
      const res = hangCustomEma({
        text: textarea.value,
        nickname: nickVal,
        presetId: selectedPresetId
      });
      if (!res.ok) {
        showFeedback(emaReasonMessage(res), true);
        return;
      }

      // Cycle 471: celebrate the hung ema (queued VFX + applause on
      // dialog close); validation/rate-limit failures returned above.
      window.dispatchEvent(new CustomEvent('kotoba:ema-hung', {
        detail: { hung: true, totalHung: res.totalHung }
      }));
      if (/[\u3040-\u30ff\u3400-\u9fff]/.test(res.entry.text)) {
        speakJapanese(res.entry.text, null);
      }
      if (window.KotobaGame && window.KotobaGame.showToast) {
        window.KotobaGame.showToast(tKo(`에마를 걸었어요! 「${res.entry.text}」`), 4000);
      }

      showFeedback(tKo('에마를 소원판에 걸었어요!'), false);
      clearEmaDraft(); // cycle 717: submitted draft is spent
      textarea.value = '';
      selectedPresetId = null;
      presetList.querySelectorAll('.shrine-ema-btn').forEach((b) => b.classList.remove('selected'));
      updateCounter();
      updateFooter();
      if (boardState.status === 'offline' || boardState.status === 'preparing') {
        renderBoard();
      }

      // Fire-and-forget post to shared Supabase ema_board (local hang already succeeded)
      const authorToken = emaGetAuthorSecret();
      const localEntryRef = res.entry;
      const postSeq = boardSeq;
      ensureEmaBoardClient()
        .then((client) => client.postEma({ text: localEntryRef.text, nickname: localEntryRef.nickname }, authorToken))
        .then((postRes) => {
          if (postRes.ok && postRes.item) {
            emaSaveOwnToken(postRes.item.id, authorToken);
            localEntryRef.remoteId = postRes.item.id;
            persistShrineState();
            if (emaPostBoardDecision(postSeq, boardSeq, true) === 'refresh') {
              refreshBoard();
            } else {
              boardState.status = 'ready';
              boardState.items = emaMergePage([postRes.item], boardState.items);
              renderBoard();
            }
          } else if (postRes.reason === 'preparing' || postRes.reason === 'offline'
            || postRes.reason === 'timeout' || postRes.reason === 'error') {
            if (emaPostBoardDecision(postSeq, boardSeq, false) === 'apply') {
              boardState.status = postRes.reason === 'preparing' ? 'preparing' : 'offline';
              renderBoard();
            }
          } else if (postRes.reason === 'blocked' || postRes.reason === 'rate') {
            if (window.KotobaGame && window.KotobaGame.showToast) {
              window.KotobaGame.showToast(emaReasonMessage(postRes), 3500);
            }
          }
        })
        .catch(() => {
          if (emaPostBoardDecision(postSeq, boardSeq, false) === 'apply') {
            boardState.status = 'offline';
            renderBoard();
          }
        });
    });

    updateFooter();
    refreshBoard();
    if (!dialog.open) dialog.showModal();
    body.scrollTop = 0; // cycle 719: new surface, top
  }

  function renderWakaPoemLines(waka) {
    const jpLines = String(waka.poemJp || '').split('\n');
    const rdLines = String(waka.reading || '').split('\n');
    return jpLines.map((line, i) => (
      `<span class="shrine-waka-line">${buildRubyText(line, rdLines[i] || '')}</span>`
    )).join('');
  }

  function openOmikujiModal() {
    const dialog = document.getElementById('shrine-dialog');
    bindShrineCloseVoiceStop(dialog);
    const titleEl = document.getElementById('shrine-dialog-title');
    const body = document.getElementById('shrine-dialog-body');
    if (!dialog || !body) return;
    if (titleEl) titleEl.textContent = tKo('메이지신궁 · 오미쿠지 (おみくじ)');

    const totalCount = WAKA_TABLE.length;
    const en = isEnLocale();
    let mode = 'daily'; // 'daily' | 'collection' | 'reread'
    let rereadWaka = null;
    let lastDrawRes = null;

    const getDailyState = () => {
      const today = getKstDateStr();
      const st = getShrineState();
      const collectionCount = getWakaCollectionCount(st);
      if (lastDrawRes && lastDrawRes.dateStr === today) {
        return { ...lastDrawRes, collectionCount, totalCount };
      }
      if (st.omikujiDate === today) {
        const waka = st.omikujiLast && st.omikujiLast.wakaId ? getWakaById(st.omikujiLast.wakaId) : null;
        return {
          ok: true,
          alreadyToday: true,
          dateStr: today,
          waka,
          isNew: !!(waka && st.omikujiLast && st.omikujiLast.isNew === true),
          collectionCount,
          totalCount
        };
      }
      return {
        ok: true,
        alreadyToday: false,
        dateStr: today,
        waka: null,
        isNew: false,
        collectionCount,
        totalCount
      };
    };

    const renderTopBar = (collectionCount) => {
      const pct = Math.round((collectionCount / totalCount) * 100);
      const toggleLabel = mode === 'daily'
        ? tKo('와카 도감 보기')
        : tKo('오늘의 오미쿠지');
      const completeBadge = collectionCount >= totalCount
        ? `<div class="shrine-waka-complete">${escHtml(tKo('30수의 와카를 모두 모았어요!'))}</div>`
        : '';
      return `<div class="shrine-waka-header">`
        + `<div class="shrine-waka-head-row">`
        + `<div class="shrine-waka-title-wrap">`
        + `<span class="shrine-waka-title-jp">${buildRubyText('御神籤', 'おみくじ')}</span>`
        + `<span class="shrine-waka-count">${escHtml(tKo('와카 도감'))} <strong>${collectionCount} / ${totalCount}</strong></span>`
        + `</div>`
        + `<button type="button" class="shrine-waka-book-btn" data-action="toggle-book">${escHtml(toggleLabel)}</button>`
        + `</div>`
        + `<div class="shrine-waka-bar" role="progressbar" aria-valuenow="${collectionCount}" aria-valuemin="0" aria-valuemax="${totalCount}">`
        + `<div class="shrine-waka-bar-fill" style="width:${pct}%"></div>`
        + `</div>`
        + completeBadge
        + `</div>`;
    };

    const renderWakaCard = (waka, opts) => {
      const o = opts || {};
      const st = getShrineState();
      const idx = WAKA_TABLE.indexOf(waka) + 1;
      const authorLabel = en ? (waka.authorEn || tKo(waka.authorKo)) : waka.authorKo;
      const translation = en ? waka.translationEn : waka.translationKo;
      const commentary = en ? waka.commentaryEn : waka.commentaryKo;
      const collectedDate = st.wakaCollection && st.wakaCollection[waka.id];

      let badgeHtml = '';
      if (o.isReread) {
        const datePart = collectedDate ? ` · ${escHtml(collectedDate)}` : '';
        badgeHtml = `<div class="shrine-waka-badge is-reread">${escHtml(tKo('도감 다시 읽기'))}${datePart}</div>`;
      } else if (o.isNew) {
        badgeHtml = `<div class="shrine-waka-badge is-new">${escHtml(tKo('새로 모은 와카!'))}</div>`;
      } else {
        badgeHtml = `<div class="shrine-waka-badge is-dup">${escHtml(tKo('이미 모은 수예요'))}</div>`;
      }

      const vocabHtml = (waka.vocab || []).map((v) => (
        `<li class="shrine-waka-vocab-item">`
        + `<span class="shrine-waka-vocab-word">${buildRubyText(v.word, v.reading)}</span>`
        + `<span class="shrine-waka-vocab-meaning">${escHtml(en ? v.en : v.ko)}</span>`
        + `</li>`
      )).join('');

      return `<div class="shrine-omikuji-card shrine-waka-card">`
        + `<div class="shrine-waka-card-top">`
        + `<span class="shrine-waka-num">No.${String(idx).padStart(2, '0')}</span>`
        + badgeHtml
        + `</div>`
        + `<div class="shrine-waka-poem">${renderWakaPoemLines(waka)}</div>`
        + `<div class="shrine-waka-author">${buildRubyText(waka.authorJp, waka.authorReading)} <span class="shrine-waka-author-sub">(${escHtml(authorLabel)})</span></div>`
        + `<div class="shrine-waka-trans">${escHtml(translation)}</div>`
        + `<div class="shrine-waka-commentary">`
        + `<div class="shrine-waka-section-label">${escHtml(tKo('해설 · 마음의 한마디'))}</div>`
        + `<p>${escHtml(commentary)}</p>`
        + `</div>`
        + `<div class="shrine-omikuji-tip shrine-waka-vocab">`
        + `<div class="shrine-waka-section-label">${escHtml(tKo('주요 어휘'))}</div>`
        + `<ul class="shrine-waka-vocab-list">${vocabHtml}</ul>`
        + `</div>`
        + `<div class="shrine-actions">`
        + `<button type="button" class="shrine-action-btn" data-action="listen">${ico('volume')} ${escHtml(tKo('와카 듣기'))}</button>`
        + (o.isReread
          ? `<button type="button" class="shrine-action-btn" data-action="back-book">${escHtml(tKo('도감으로 돌아가기'))}</button>`
          : `<button type="button" class="shrine-action-btn" data-action="open-book">${escHtml(tKo('와카 도감 보기'))}</button>`)
        + `</div>`
        + `</div>`;
    };

    const renderCollectionGrid = (st) => {
      const col = st.wakaCollection || {};
      const slots = WAKA_TABLE.map((w, i) => {
        const num = String(i + 1).padStart(2, '0');
        const date = col[w.id];
        if (date) {
          const firstLine = String(w.poemJp || '').split('\n')[0];
          return `<button type="button" class="shrine-waka-slot is-collected" data-waka-id="${escHtml(w.id)}">`
            + `<span class="shrine-waka-slot-num">#${num}</span>`
            + `<span class="shrine-waka-slot-line">${escHtml(firstLine)}</span>`
            + `<span class="shrine-waka-slot-author">${escHtml(w.authorJp)}</span>`
            + `</button>`;
        }
        return `<div class="shrine-waka-slot is-locked" aria-label="${escHtml(tKo('아직 모으지 않은 와카'))}">`
          + `<span class="shrine-waka-slot-num">#${num}</span>`
          + `<span class="shrine-waka-slot-q">？</span>`
          + `</div>`;
      }).join('');
      return `<p class="shrine-note">${escHtml(tKo('수집한 와카를 누르면 언제든 다시 읽을 수 있어요. 다시 읽기는 하루 뽑기 횟수를 쓰지 않아요.'))}</p>`
        + `<div class="shrine-waka-grid">${slots}</div>`;
    };

    const render = () => {
      const omikujiRenderedAt = performance.now(); // cycle 722
      const st = getShrineState();
      const daily = getDailyState();
      let html = renderTopBar(daily.collectionCount);

      if (mode === 'collection') {
        html += renderCollectionGrid(st);
      } else if (mode === 'reread' && rereadWaka) {
        html += renderWakaCard(rereadWaka, { isReread: true });
      } else if (daily.waka) {
        const statusMsg = daily.alreadyToday
          ? '오늘의 와카를 이미 뽑았어요. 내일 자정(KST)에 다시 뽑을 수 있어요.'
          : '오늘의 와카를 뽑았어요! 하루에 한 번(KST 기준) 뽑을 수 있어요.';
        html += `<p class="shrine-note">${escHtml(tKo(statusMsg))}</p>`
          + renderWakaCard(daily.waka, { isNew: daily.isNew, isReread: false });
      } else if (daily.alreadyToday) {
        // Legacy migration case: already drew an old fortune-grade omikuji earlier today
        html += `<p class="shrine-note">${escHtml(tKo('오늘의 오미쿠지를 이미 뽑았어요. 내일 자정(KST)에 새 와카를 뽑을 수 있어요.'))}</p>`
          + `<div class="shrine-omikuji-card">`
          + `<div class="shrine-omikuji-grade">${buildRubyText('御神籤', 'おみくじ')}</div>`
          + `<div class="shrine-omikuji-ko">${escHtml(tKo('메이지신궁의 오미쿠지에는 길흉 등급 대신 마음을 비추는 와카(和歌)와 풀이가 담겨 있어요. 하루 1회(KST 기준) 뽑아 30수의 와카를 모아보세요.'))}</div>`
          + `<div class="shrine-actions">`
          + `<button type="button" class="shrine-action-btn" data-action="open-book">${escHtml(tKo('와카 도감 보기'))}</button>`
          + `</div></div>`;
      } else {
        html += `<p class="shrine-note">${escHtml(tKo('메이지신궁의 오미쿠지에는 길흉 등급 대신 마음을 비추는 와카(和歌)와 풀이가 담겨 있어요. 하루 1회(KST 기준) 뽑아 30수의 와카를 모아보세요.'))}</p>`
          + `<div class="shrine-omikuji-card">`
          + `<div class="shrine-omikuji-grade">${buildRubyText('御神籤', 'おみくじ')}</div>`
          + `<div class="shrine-omikuji-ko-grade">${escHtml(tKo('고전 와카 30수 · 길흉 없는 오미고코로(大御心) 방식'))}</div>`
          + `<div class="shrine-actions">`
          + `<button type="button" class="shrine-action-btn primary" data-action="draw">${escHtml(tKo('오늘의 와카 뽑기'))}</button>`
          + `<button type="button" class="shrine-action-btn" data-action="open-book">${escHtml(tKo('와카 도감 보기'))}</button>`
          + `</div></div>`;
      }

      body.innerHTML = html;

      const toggleBtn = body.querySelector('[data-action="toggle-book"]');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
          mode = mode === 'daily' ? 'collection' : 'daily';
          render();
          body.scrollTop = 0; // cycle 719: mode switch, top
        });
      }
      const openBookBtn = body.querySelector('[data-action="open-book"]');
      if (openBookBtn) {
        openBookBtn.addEventListener('click', () => {
          mode = 'collection';
          render();
          body.scrollTop = 0; // cycle 719: mode switch, top
        });
      }
      const backBookBtn = body.querySelector('[data-action="back-book"]');
      if (backBookBtn) {
        backBookBtn.addEventListener('click', () => {
          mode = 'collection';
          render();
          body.scrollTop = 0; // cycle 719: mode switch, top
        });
      }
      const drawBtn = body.querySelector('[data-action="draw"]');
      if (drawBtn) {
        const drawGhostGuard = bindShrineGhostGuard(drawBtn, omikujiRenderedAt);
        drawBtn.addEventListener('click', (e) => {
          if (!drawGhostGuard(e)) return; // cycle 722
          const res = drawOmikuji();
          lastDrawRes = res;
          // Cycle 470: celebrate the actual daily draw (queued VFX +
          // applause on dialog close); already-today stays quiet.
          window.dispatchEvent(new CustomEvent('kotoba:omikuji-draw', {
            detail: {
              drawn: true,
              alreadyToday: !!res.alreadyToday,
              isNew: !!res.isNew,
              collectionCount: res.collectionCount,
              totalCount: res.totalCount
            }
          }));
          if (res.waka) {
            speakJapanese(res.waka.reading.replace(/\n/g, '、'), getWakaAudioPath(res.waka));
          }
          mode = 'daily';
          render();
          body.scrollTop = 0; // cycle 719: mode switch, top
        });
      }
      const listenBtn = body.querySelector('[data-action="listen"]');
      if (listenBtn) {
        const activeWaka = mode === 'reread' ? rereadWaka : daily.waka;
        if (activeWaka) {
          listenBtn.addEventListener('click', () => {
            speakJapanese(activeWaka.reading.replace(/\n/g, '、'), getWakaAudioPath(activeWaka));
          });
        }
      }
      const slotBtns = body.querySelectorAll('[data-waka-id]');
      slotBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const found = getWakaById(btn.getAttribute('data-waka-id'));
          if (found) {
            rereadWaka = found;
            mode = 'reread';
            render();
            body.scrollTop = 0; // cycle 719: mode switch, top
          }
        });
      });
    };

    render();
    if (!dialog.open) dialog.showModal();
    body.scrollTop = 0; // cycle 719: new surface, top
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
    if (npc.type === 'anime') {
      return Array.isArray(S.profile.completed.quotes) && S.profile.completed.quotes.includes(npc.refId);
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
    // Soft pastel top/bottom accent stripes
    ctx.fillStyle = accent || fg || '#db2777';
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillRect(0, 118, 256, 10);
    ctx.strokeStyle = accent || fg || '#db2777';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 12, 240, 104);
    // Decorative corner dots (Harajuku pop-kawaii border)
    ctx.fillStyle = accent || fg || '#db2777';
    for (const [dx, dy] of [[20, 24], [236, 24], [20, 104], [236, 104]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = fg || '#db2777';
    ctx.font = 'bold 25px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 62);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(sub || '', 128, 94);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Lightweight procedural BufferGeometry builder (merges parts per material -> low draw calls,
  // 100% compatible with custom three.min.js and Node mock tests).
  function createGeoBuilder() {
    const pos = [];
    const norm = [];
    const uv = [];
    let hasOrigin = false;
    let ox = 0, oy = 0, oz = 0, cO = 1, sO = 0;

    function setOrigin(x, y, z, yaw) {
      ox = x || 0;
      oy = y || 0;
      oz = z || 0;
      const yw = yaw || 0;
      cO = Math.cos(yw);
      sO = Math.sin(yw);
      hasOrigin = ox !== 0 || oy !== 0 || oz !== 0 || yw !== 0;
    }

    function clearOrigin() {
      hasOrigin = false;
      ox = 0; oy = 0; oz = 0; cO = 1; sO = 0;
    }

    function pushVert(x, y, z, nx, ny, nz, u, v) {
      if (hasOrigin) {
        pos.push(ox + x * cO + z * sO, oy + y, oz - x * sO + z * cO);
        norm.push(nx * cO + nz * sO, ny, -nx * sO + nz * cO);
      } else {
        pos.push(x, y, z);
        norm.push(nx, ny, nz);
      }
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
      const us = uvScale || 0.35;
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
          pushVert(u0[0], u0[1], u0[2], nTop[0], nTop[1], nTop[2], 0.5 + 0.45 * s0, 0.5 + 0.45 * c0);
          pushVert(u1[0], u1[1], u1[2], nTop[0], nTop[1], nTop[2], 0.5 + 0.45 * s1, 0.5 + 0.45 * c1);
        }
        if (rb > 0.001) {
          pushVert(botC[0], botC[1], botC[2], nBot[0], nBot[1], nBot[2], 0.5, 0.5);
          pushVert(b1[0], b1[1], b1[2], nBot[0], nBot[1], nBot[2], 0.5 + 0.45 * s1, 0.5 + 0.45 * c1);
          pushVert(b0[0], b0[1], b0[2], nBot[0], nBot[1], nBot[2], 0.5 + 0.45 * s0, 0.5 + 0.45 * c0);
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

    function curvedBeam(cx, cy, cz, spanW, h, d, endLift, segs, endTaper) {
      const n = segs || 12;
      const taper = endTaper || 0;
      const sec = (t) => {
        const s = -1 + t * 2; // -1..+1
        const x = cx + s * (spanW * 0.5);
        const sori = endLift * Math.pow(Math.abs(s), 2.25);
        const y = cy + sori;
        const hh = h * 0.5 * (1 + taper * Math.abs(s));
        const hd = d * 0.5 * (1 + taper * 0.35 * Math.abs(s));
        // Slight outward slant on top edges (authentic Myojin kasagi cross-section)
        const flare = hd * 0.16;
        return [
          [x, y - hh, cz + hd],          // 0: bottom-front
          [x, y + hh, cz + hd + flare],  // 1: top-front
          [x, y + hh, cz - hd - flare],  // 2: top-back
          [x, y - hh, cz - hd]           // 3: bottom-back
        ];
      };
      let prev = sec(0);
      // Left end cap (-X)
      quad(prev[3], prev[0], prev[1], prev[2], 0, 0, 1, 1);
      for (let i = 1; i <= n; i++) {
        const t0 = (i - 1) / n, t1 = i / n;
        const cur = sec(t1);
        quad(prev[0], cur[0], cur[1], prev[1], t0 * 4, 0, t1 * 4, 1); // front (+Z)
        quad(prev[1], cur[1], cur[2], prev[2], t0 * 4, 0, t1 * 4, 1); // top (+Y)
        quad(prev[2], cur[2], cur[3], prev[3], t0 * 4, 0, t1 * 4, 1); // back (-Z)
        quad(prev[3], cur[3], cur[0], prev[0], t0 * 4, 0, t1 * 4, 1); // bottom (-Y)
        prev = cur;
      }
      // Right end cap (+X)
      quad(prev[0], prev[3], prev[2], prev[1], 0, 0, 1, 1);
    }

    function count() { return pos.length; }

    function build() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norm), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      return geo;
    }

    return { tri, quad, box, cyl, ellipsoid, curvedBeam, setOrigin, clearOrigin, count, build };
  }

  function addBuiltMesh(parent, builder, mat) {
    if (!builder || builder.count() === 0) return null;
    const m = new THREE.Mesh(builder.build(), mat);
    parent.add(m);
    return m;
  }

  // Authentic Japanese Irimoya (hip-and-gable) roof with sweeping concave eaves, upturned corners,
  // gable tympanums, optional Shinto chigi crossed rafters & katsuogi ridge logs.
  function addIrimoyaRoof(roofB, woodB, whiteB, goldB, darkB, opts) {
    const yBase = opts.yBase;
    const eW = opts.eaveW, eD = opts.eaveD;
    const gW = opts.gableW, gD = opts.gableD;
    const rW = opts.ridgeW || (gW + 0.5);
    const hSkirt = opts.hSkirt;
    const hGable = opts.hGable;
    const lift = opts.cornerLift || 0.38;
    const zOff = opts.zOff || 0;
    const yShoulder = yBase + hSkirt;
    const yTop = yShoulder + hGable;
    const lerp = (a, b, t) => a + (b - a) * t;
    const eaveThick = opts.eaveThick || 0.22;

    if (darkB) {
      darkB.box(0, yBase - eaveThick * 0.45, zOff, eW - 0.5, eaveThick, eD - 0.5);
    }

    const vSteps = 3, uSteps = 4;
    const ringPt = (side, t, s) => {
      const hw = lerp(eW * 0.5, gW * 0.5, t);
      const hd = lerp(eD * 0.5, gD * 0.5, t);
      const yCurve = yBase + hSkirt * Math.pow(t, 1.45);
      const sori = lift * Math.pow(1 - t, 1.8) * (s * s);
      const y = yCurve + sori;
      if (side === 0) return [s * hw, y, zOff + hd];
      if (side === 1) return [-s * hw, y, zOff - hd];
      if (side === 2) return [hw, y, zOff - s * hd];
      return [-hw, y, zOff + s * hd];
    };

    for (let side = 0; side < 4; side++) {
      const span = (side < 2 ? eW : eD) * 0.28;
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
          if (j === 0) {
            const b0 = [p00[0], p00[1] - eaveThick, p00[2]];
            const b1 = [p10[0], p10[1] - eaveThick, p10[2]];
            (woodB || roofB).quad(b0, b1, p10, p00, 0, 0, 1, 0.25);
          }
        }
      }
    }

    const gSteps = 3;
    const gablePt = (isNorth, t, s) => {
      const hw = lerp(gW * 0.5, rW * 0.5, t);
      const zAbs = lerp(gD * 0.5, 0.22, t);
      const y = yShoulder + hGable * Math.pow(t, 1.2);
      return isNorth ? [-s * hw, y, zOff - zAbs] : [s * hw, y, zOff + zAbs];
    };
    for (const isNorth of [false, true]) {
      for (let j = 0; j < gSteps; j++) {
        const t0 = j / gSteps, t1 = (j + 1) / gSteps;
        const p00 = gablePt(isNorth, t0, -1);
        const p10 = gablePt(isNorth, t0, 1);
        const p11 = gablePt(isNorth, t1, 1);
        const p01 = gablePt(isNorth, t1, -1);
        roofB.quad(p00, p10, p11, p01, 0, t0 * 1.5, gW * 0.35, t1 * 1.5);
      }
    }

    const tsumaX = gW * 0.5 - 0.28;
    const gHalfD = gD * 0.5 - 0.12;
    if (whiteB) {
      whiteB.tri(tsumaX, yShoulder - 0.05, zOff + gHalfD, tsumaX, yShoulder - 0.05, zOff - gHalfD, tsumaX, yTop - 0.1, zOff);
      whiteB.tri(-tsumaX, yShoulder - 0.05, zOff - gHalfD, -tsumaX, yShoulder - 0.05, zOff + gHalfD, -tsumaX, yTop - 0.1, zOff);
    }

    const slopeLen = Math.hypot(gD * 0.5, hGable);
    const slopeAng = Math.atan2(hGable, gD * 0.5);
    for (const side of [-1, 1]) {
      const gx = side * (gW * 0.5 + 0.04);
      for (const zSign of [-1, 1]) {
        const midZ = zOff + zSign * (gD * 0.25);
        const midY = yShoulder + hGable * 0.5;
        (woodB || roofB).box(gx, midY, midZ, 0.32, 0.28, slopeLen + 0.3, zSign * slopeAng, 0, 0);
      }
      if (goldB) {
        goldB.box(side * (tsumaX + 0.14), yTop - 0.55, zOff, 0.22, 0.62, 0.38);
      }
    }

    // Main ridge beam + metallic ridge caps
    (darkB || roofB).box(0, yTop + 0.2, zOff, rW + 0.25, 0.44, 0.56);
    if (goldB) {
      goldB.box(0, yTop + 0.44, zOff, rW + 0.35, 0.14, 0.44);
    }
    for (const side of [-1, 1]) {
      const ox = side * (rW * 0.5 + 0.24);
      (darkB || roofB).box(ox, yTop + 0.46, zOff, 0.38, 0.72, 0.56, 0, 0, -side * 0.14);
      if (goldB) {
        goldB.cyl(ox + side * 0.1, yTop + 0.5, zOff, 0.17, 0.17, 0.22, 8, 0, 0, Math.PI / 2);
      }
    }

    // Optional Shinto Chigi crossed gable rafters
    if (opts.chigi && woodB) {
      for (const side of [-1, 1]) {
        const cx = side * (rW * 0.44);
        woodB.box(cx, yTop + 0.78, zOff - 0.28, 0.16, 1.55, 0.22, 0.48, 0, 0);
        woodB.box(cx, yTop + 0.78, zOff + 0.28, 0.16, 1.55, 0.22, -0.48, 0, 0);
        if (goldB) {
          goldB.box(cx, yTop + 1.38, zOff - 0.56, 0.19, 0.24, 0.25, 0.48, 0, 0);
          goldB.box(cx, yTop + 1.38, zOff + 0.56, 0.19, 0.24, 0.25, -0.48, 0, 0);
        }
      }
    }

    // Diagonal hip ridges
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x0 = sx * gW * 0.5, y0 = yShoulder + 0.06, z0 = zOff + sz * gD * 0.5;
        const x1 = sx * eW * 0.5, y1 = yBase + lift + 0.05, z1 = zOff + sz * eD * 0.5;
        const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
        const len = Math.hypot(dx, dy, dz);
        const horiz = Math.hypot(dx, dz) || 1;
        roofB.box((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.05, (z0 + z1) * 0.5, 0.22, 0.22, len, -Math.atan2(dy, horiz), Math.atan2(dx, dz), 0);
      }
    }
  }

  // Procedural canvas textures (all <= 512px, zero photo textures, zero real brands)
  function makeTakeshitaArchSignTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff9fc';
    ctx.fillRect(0, 0, 512, 192);
    // Pastel rainbow top & bottom ribbon stripes
    const stripes = ['#ff6b9d', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#9b6ee6'];
    const sw = 512 / stripes.length;
    stripes.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(i * sw, 0, sw + 1, 14);
      ctx.fillRect(i * sw, 178, sw + 1, 14);
    });
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 18, 496, 156);

    // Rainbow TAKESHITA block lettering (iconic Harajuku entrance silhouette)
    const letters = 'TAKESHITA';
    const rainbow = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e'];
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    const startX = 64;
    const stepX = 48;
    for (let i = 0; i < letters.length; i++) {
      const lx = startX + i * stepX;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(letters[i], lx + 2, 92);
      ctx.fillStyle = rainbow[i % rainbow.length];
      ctx.fillText(letters[i], lx, 89);
    }
    // Subtitle bar: 竹下通り · HARAJUKU STREET
    ctx.fillStyle = '#fdf2f8';
    ctx.fillRect(58, 114, 396, 44);
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 3;
    ctx.strokeRect(58, 114, 396, 44);
    ctx.fillStyle = '#be185d';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('竹下通り  ·  STREET', 256, 145);

    // Decorative pastel bubbles at corners
    const dots = [[30, 44, '#ff8fab'], [482, 44, '#5eead4'], [30, 148, '#fde047'], [482, 148, '#c084fc']];
    for (const [dx, dy, dc] of dots) {
      ctx.fillStyle = dc;
      ctx.beginPath();
      ctx.arc(dx, dy, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeArchLedTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    // Deep matte-black LED screen housing
    ctx.fillStyle = '#11131a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    // Subtle dark LED pixel grid scanlines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let y = 12; y < 118; y += 6) ctx.fillRect(10, y, 492, 2);
    // Neon glowing welcome message & pixel accents
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(20, 18, 472, 4);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(20, 106, 472, 4);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✿ WELCOME TO HARAJUKU ✿', 256, 62);
    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SWEETS · KAWAII FASHION · WALK LANE', 256, 94);
    // Glowing corner status LEDs
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#5eead4';
      ctx.beginPath();
      ctx.arc(32 + i * 12, 34, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(480 - i * 12, 34, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeArchPillarFlowerTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff9fc';
    ctx.fillRect(0, 0, 128, 512);
    // Vertical pastel trim edges
    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(0, 0, 10, 512);
    ctx.fillRect(118, 0, 10, 512);
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(10, 0, 4, 512);
    ctx.fillRect(114, 0, 4, 512);

    // 5-petal flower cutouts / decals climbing the entrance pillars
    const flowerSpecs = [
      [64, 72, 26, '#ff8fab', '#fde047'],
      [64, 174, 24, '#5eead4', '#fffbeb'],
      [64, 274, 27, '#c084fc', '#fde047'],
      [64, 374, 24, '#facc15', '#ff8fab'],
      [64, 462, 22, '#60a5fa', '#fff8fb']
    ];
    for (const [fx, fy, fr, petalCol, centerCol] of flowerSpecs) {
      // Subtle recessed cutout shadow halo
      ctx.fillStyle = 'rgba(100, 116, 139, 0.22)';
      ctx.beginPath();
      ctx.arc(fx + 2, fy + 3, fr + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = petalCol;
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(ang) * (fr * 0.56), fy + Math.sin(ang) * (fr * 0.56), fr * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = centerCol;
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeHinokiWoodTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    // Unpainted natural Japanese hinoki cypress honey-tan base
    ctx.fillStyle = '#c49b6c';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 4) {
      const h = (x * 37) % 19;
      ctx.fillStyle = h < 6 ? 'rgba(148, 106, 62, 0.24)' : (h > 13 ? 'rgba(232, 206, 168, 0.22)' : 'rgba(176, 134, 88, 0.14)');
      ctx.fillRect(x, 0, 3, 256);
    }
    // Fine vertical wood grain fibers
    ctx.strokeStyle = 'rgba(112, 78, 44, 0.22)';
    ctx.lineWidth = 1.2;
    for (let x = 8; x < 256; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + ((x % 28 === 8) ? 3 : -3), 128);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    // Subtle weathering bands
    ctx.fillStyle = 'rgba(92, 68, 42, 0.1)';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillRect(0, 238, 256, 18);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (THREE.RepeatWrapping) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    return tex;
  }

  function makeCopperRoofTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    // Meiji Jingu patinated verdigris-copper roof sheeting
    ctx.fillStyle = '#3b6658';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = '#2c4f44';
      ctx.fillRect(x, 0, 3, 256);
      ctx.fillStyle = '#4e8372';
      ctx.fillRect(x + 3, 0, 4, 256);
      ctx.fillStyle = '#3e6d5e';
      ctx.fillRect(x + 7, 0, 9, 256);
    }
    // Horizontal copper sheet overlap seams & patina variation
    ctx.fillStyle = 'rgba(26, 46, 40, 0.34)';
    for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgba(130, 198, 174, 0.14)';
    for (let i = 0; i < 24; i++) {
      ctx.fillRect((i * 43) % 236, (i * 67) % 236, 18, 10);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (THREE.RepeatWrapping) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    return tex;
  }

  function makeKikumonTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    // Dark weathered cypress/bronze backing disc
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#2d2219';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.stroke();
    // 16-petal golden imperial chrysanthemum crest (Kikumon)
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const px = 64 + Math.cos(ang) * 30;
      const py = 64 + Math.sin(ang) * 30;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(ang) * 10, 64 + Math.sin(ang) * 10);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(64, 64, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSakeBarrelTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    // Straw-wrapped komodaru sake barrel face & side pattern (zero real brewery brands)
    ctx.fillStyle = '#e5cfa0';
    ctx.fillRect(0, 0, 256, 256);
    // Woven rice-straw horizontal striations
    ctx.strokeStyle = 'rgba(146, 114, 64, 0.42)';
    ctx.lineWidth = 2;
    for (let y = 8; y < 256; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    // Braided hemp rope binding bands top & bottom
    ctx.fillStyle = '#8b683c';
    ctx.fillRect(0, 22, 256, 14);
    ctx.fillRect(0, 220, 256, 14);
    // Festive auspicious circular sake emblem in center (寿 / 奉納)
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(128, 128, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 60, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 58px serif';
    ctx.textAlign = 'center';
    ctx.fillText('寿', 128, 146);
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 18px serif';
    ctx.fillText('奉納清酒', 128, 92);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeWineBarrelTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    // Aged French oak wine barrel staves + dark iron hoops (zero real winery brands)
    ctx.fillStyle = '#6c4930';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = (x % 48 === 0) ? '#7c5539' : '#5e3e27';
      ctx.fillRect(x, 0, 22, 256);
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(x + 22, 0, 2, 256);
    }
    // Iron barrel hoops
    ctx.fillStyle = '#1f242c';
    ctx.fillRect(0, 18, 256, 16);
    ctx.fillRect(0, 222, 256, 16);
    // Subtle burgundy crest stamp on barrel head
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(128, 128, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 28px serif';
    ctx.textAlign = 'center';
    ctx.fillText('VIN', 128, 126);
    ctx.font = 'bold 16px serif';
    ctx.fillText('奉納葡萄酒', 128, 152);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSodeKanbanTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    // 4 generic Harajuku vertical sode-kanban sign panels packed into 1 atlas (no real brands)
    const strips = [
      { bg: '#fff1f5', border: '#ec4899', fg: '#be185d', chars: ['ク', 'レ', 'ー', 'プ'] },
      { bg: '#ecfdf5', border: '#14b8a6', fg: '#0f766e', chars: ['雑', '貨', '２', 'Ｆ'] },
      { bg: '#faf5ff', border: '#9b6ee6', fg: '#6b21a8', chars: ['写', '真', '館', '★'] },
      { bg: '#fefce8', border: '#f59e0b', fg: '#b45309', chars: ['カ', 'フ', 'ェ', '♪'] }
    ];
    strips.forEach((s, idx) => {
      const x0 = idx * 64;
      ctx.fillStyle = s.bg;
      ctx.fillRect(x0, 0, 64, 256);
      ctx.strokeStyle = s.border;
      ctx.lineWidth = 5;
      ctx.strokeRect(x0 + 3, 4, 58, 248);
      ctx.fillStyle = s.fg;
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      s.chars.forEach((ch, ci) => {
        ctx.fillText(ch, x0 + 32, 54 + ci * 54);
      });
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeOverheadBannerTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff5f8';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#ff8fab';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(0, 110, 256, 18);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 22, 240, 84);
    ctx.fillStyle = '#db2777';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✿ 原宿 · 竹下通り ✿', 128, 62);
    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('KAWAII WALK · SWEETS & FASHION', 128, 92);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeFlagshipGlassTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    // Omotesando contemporary low-rise architectural curtain wall glass
    ctx.fillStyle = '#9bb5c9';
    ctx.fillRect(0, 0, 256, 256);
    // Warm sunlit gallery interior glow behind ground & upper glass panes
    ctx.fillStyle = 'rgba(255, 244, 214, 0.34)';
    ctx.fillRect(10, 148, 236, 98);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.36)';
    ctx.fillRect(10, 16, 236, 112);
    // Diagonal subtle sky reflection bands
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(28, 20, 44, 220);
    ctx.fillRect(164, 20, 32, 220);
    // Sleek charcoal architectural steel mullions & floor slab spandrel
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 126, 256, 16);
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillRect(0, 246, 256, 10);
    for (let x = 0; x <= 256; x += 64) {
      ctx.fillRect(Math.min(250, x), 0, 6, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (THREE.RepeatWrapping) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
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

    // 1. Base Harajuku urban stone-blush ground
    ctx.fillStyle = '#ede5ea';
    ctx.fillRect(0, 0, size, size);

    // 2. Meiji Jingu 70ha Evergreen Forest Floor (Northern & Western Precinct: z < -24)
    const forestGrad = ctx.createRadialGradient(toX(-6), toZ(-45), 14, toX(-6), toZ(-45), 38 * scX);
    forestGrad.addColorStop(0, '#27523a');
    forestGrad.addColorStop(0.68, '#3d7455');
    forestGrad.addColorStop(1, 'rgba(61, 116, 85, 0)');
    ctx.fillStyle = forestGrad;
    ctx.beginPath();
    ctx.arc(toX(-6), toZ(-45), 38 * scX, 0, Math.PI * 2);
    ctx.fill();

    // Dense northern cedar/evergreen forest carpet
    ctx.fillStyle = 'rgba(34, 78, 54, 0.84)';
    ctx.fillRect(0, 0, toX(18), toZ(-26));
    ctx.fillStyle = 'rgba(42, 86, 61, 0.56)';
    ctx.fillRect(0, toZ(-26), toX(-14), toZ(38) - toZ(-26));

    // 3. Omotesando Keyaki Boulevard (East flank x: +14.5..+36, z: -26..+44 + South connector)
    // Wide granite-tiled sidewalks on both sides of the avenue
    ctx.fillStyle = '#d8d5cf';
    ctx.fillRect(toX(14.0), toZ(-26), 22.0 * scX, 72 * scZ);
    // South station promenade linking Harajuku Station / Takeshita Plaza to Omotesando
    ctx.fillStyle = '#e0dcd5';
    ctx.fillRect(toX(-22), toZ(28.5), 56 * scX, 15.5 * scZ);
    // Sleek charcoal-asphalt Omotesando carriageway (x: 17.6..22.6)
    ctx.fillStyle = '#4c525c';
    ctx.fillRect(toX(17.6), toZ(-26), 5.0 * scX, 70 * scZ);
    // Crisp stone curb lines & central landscaped median strip
    ctx.fillStyle = '#a3a098';
    ctx.fillRect(toX(17.2), toZ(-26), 0.45 * scX, 70 * scZ);
    ctx.fillRect(toX(22.55), toZ(-26), 0.45 * scX, 70 * scZ);
    ctx.fillStyle = '#5c7c5a';
    ctx.fillRect(toX(19.75), toZ(-22), 0.7 * scX, 58 * scZ);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1;
    for (let oz = -22; oz <= 38; oz += 4.5) {
      ctx.beginPath();
      ctx.moveTo(toX(18.7), toZ(oz));
      ctx.lineTo(toX(18.7), toZ(oz + 2.2));
      ctx.moveTo(toX(21.5), toZ(oz));
      ctx.lineTo(toX(21.5), toZ(oz + 2.2));
      ctx.stroke();
    }
    // Granite paving grid on Omotesando sidewalks
    ctx.strokeStyle = 'rgba(100, 104, 112, 0.25)';
    ctx.lineWidth = 0.8;
    for (let oz = -24; oz <= 42; oz += 3.0) {
      const py = toZ(oz);
      ctx.beginPath();
      ctx.moveTo(toX(14.2), py);
      ctx.lineTo(toX(17.2), py);
      ctx.moveTo(toX(23.0), py);
      ctx.lineTo(toX(28.0), py);
      ctx.stroke();
    }

    // 4. Takeshita-dori narrow paved cobblestone pedestrian lane (x: -6.8..+6.8, z: -26..+32)
    ctx.fillStyle = '#f8eff3';
    ctx.fillRect(toX(-6.8), toZ(-26), 13.6 * scX, 58 * scZ);
    // Procedural staggered cobblestone / interlocking brick texture
    let cobRow = 0;
    for (let wz = -25; wz < 31; wz += 1.6) {
      const y0 = toZ(wz);
      const rh = Math.max(1.5, 1.5 * scZ);
      const off = (cobRow % 2) * 0.9;
      for (let wx = -5.6; wx < 5.6; wx += 1.8) {
        const h = ((cobRow * 17 + Math.floor((wx + 8) * 5)) % 5);
        ctx.fillStyle = h === 0 ? '#f4dde6' : (h === 1 ? '#ebe4ec' : (h === 2 ? '#e2f1ed' : '#f7edf1'));
        ctx.fillRect(toX(wx + off * 0.4), y0 + 0.5, 1.65 * scX, rh - 1);
      }
      cobRow++;
    }
    // Subtle dark-rose drainage gutters & pastel sidewalk border strips along shopfronts
    ctx.fillStyle = '#e5a4bd';
    ctx.fillRect(toX(-6.8), toZ(-25), 0.75 * scX, 54 * scZ);
    ctx.fillRect(toX(6.05), toZ(-25), 0.75 * scX, 54 * scZ);
    ctx.fillStyle = '#86dbc4';
    ctx.fillRect(toX(-5.9), toZ(-25), 0.35 * scX, 54 * scZ);
    ctx.fillRect(toX(5.55), toZ(-25), 0.35 * scX, 54 * scZ);

    // 5. South Entry Plaza (Station end around Takeshita arch & Yoyogi exit)
    ctx.fillStyle = '#f8f2f5';
    ctx.beginPath();
    ctx.arc(toX(0), toZ(34.5), 9.6 * scX, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e89bb8';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Subtle zebra crosswalk hint in front of Takeshita arch
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let cx = -4.5; cx <= 4.5; cx += 1.5) {
      ctx.fillRect(toX(cx - 0.35), toZ(28.5), 0.7 * scX, 2.6 * scZ);
    }

    // 6. Meiji Jingu Wide Gravel Sando (参道) & Sanctuary Courtyard
    ctx.strokeStyle = '#928c80';
    ctx.lineWidth = 9.4 * scX;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(toX(0), toZ(-24));
    ctx.lineTo(toX(-6), toZ(-30));
    ctx.lineTo(toX(-6), toZ(-54));
    ctx.stroke();

    // Inner bright raked pale-gray/buff shrine gravel (tamajari)
    ctx.strokeStyle = '#e0d9c8';
    ctx.lineWidth = 7.8 * scX;
    ctx.beginPath();
    ctx.moveTo(toX(0), toZ(-24));
    ctx.lineTo(toX(-6), toZ(-30));
    ctx.lineTo(toX(-6), toZ(-54));
    ctx.stroke();

    // Wide Meiji Jingu Shrine Courtyard (x: -18.5..+7.5, z: -33..-56)
    ctx.fillStyle = '#dcd5c4';
    ctx.fillRect(toX(-18.5), toZ(-56.5), 26.0 * scX, 23.5 * scZ);
    ctx.strokeStyle = '#8f887a';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(toX(-18.5), toZ(-56.5), 26.0 * scX, 23.5 * scZ);

    // Deterministic raked gravel pebble speckles across sando & courtyard
    for (let gx = -17.5; gx <= 6.8; gx += 1.4) {
      for (let gz = -55.5; gz <= -27; gz += 1.5) {
        const hash = Math.abs(Math.floor(gx * 17 + gz * 31)) % 7;
        ctx.fillStyle = hash < 2 ? 'rgba(110, 102, 90, 0.32)' : (hash > 4 ? 'rgba(255, 252, 245, 0.42)' : 'rgba(155, 148, 134, 0.22)');
        ctx.fillRect(toX(gx + (hash % 3) * 0.16), toZ(gz + ((hash * 2) % 3) * 0.16), 1.6, 1.6);
      }
    }

    // Central granite flagstone strip (参道石畳) through Otorii & Shinmon to Haiden steps
    ctx.fillStyle = '#c8c2b5';
    ctx.fillRect(toX(-8.2), toZ(-54.5), 4.4 * scX, 25.5 * scZ);
    ctx.strokeStyle = 'rgba(92, 86, 76, 0.42)';
    ctx.lineWidth = 1;
    for (let sz = -54; sz <= -29.5; sz += 2.0) {
      ctx.beginPath();
      ctx.moveTo(toX(-8.2), toZ(sz));
      ctx.lineTo(toX(-3.8), toZ(sz));
      ctx.stroke();
    }

    // Stone pads under Temizuya, Sake/Wine barrel racks, Ema rack, and Omikuji stand
    ctx.fillStyle = '#bfb9ab';
    ctx.fillRect(toX(-17.2), toZ(-41.2), 5.4 * scX, 5.4 * scZ);
    ctx.fillRect(toX(-15.0), toZ(-36.0), 4.6 * scX, 4.8 * scZ);
    ctx.fillRect(toX(-0.8), toZ(-37.4), 5.0 * scX, 5.2 * scZ);
    ctx.fillRect(toX(1.2), toZ(-46.0), 4.8 * scX, 5.0 * scZ);
    ctx.fillRect(toX(2.0), toZ(-52.2), 5.2 * scX, 5.2 * scZ);


    // 7. Cycle 370: Cat Street (キャットストリート) east expansion —
    // back-street lane x 38..46 from the south promenade to the north
    // gap behind the Omotesando flagships, with two side plazas.
    ctx.fillStyle = '#e8e2da';
    ctx.fillRect(toX(24), toZ(34), 30 * scX, 10 * scZ); // south connector
    ctx.fillStyle = '#f3e9ee';
    ctx.fillRect(toX(38), toZ(-32), 8 * scX, 72 * scZ); // Cat Street lane
    ctx.fillStyle = '#e5a4bd';
    ctx.fillRect(toX(38), toZ(-32), 0.7 * scX, 72 * scZ);
    ctx.fillRect(toX(45.3), toZ(-32), 0.7 * scX, 72 * scZ);
    let catRow = 0;
    for (let wz = -31; wz < 39; wz += 1.8) {
      const y0 = toZ(wz);
      for (let wx = 39.2; wx < 45; wx += 1.9) {
        const h = ((catRow * 13 + Math.floor(wx * 3)) % 4);
        ctx.fillStyle = h === 0 ? '#f6dfe9' : (h === 1 ? '#e9e4f2' : (h === 2 ? '#dff2ec' : '#f8eef2'));
        ctx.fillRect(toX(wx + (catRow % 2) * 0.45), y0 + 0.5, 1.75 * scX, Math.max(1.5, 1.6 * scZ) - 1);
      }
      catRow++;
    }
    ctx.fillStyle = '#efe7dd';
    ctx.fillRect(toX(24), toZ(-34), 30 * scX, 8 * scZ); // north connector
    ctx.fillStyle = '#d8d5cf';
    ctx.fillRect(toX(46), toZ(-32), 8 * scX, 72 * scZ); // east shopfront apron
    ctx.fillRect(toX(30), toZ(-32), 8 * scX, 72 * scZ); // west shopfront apron

    minimapCanvas = c;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Landmark 1: Photo-accurate Takeshita-dori Entrance Arch (z = 26)
  // Substantial twin pillars with flower cutouts/decals, rainbow TAKESHITA STREET top sign,
  // dark LED screen beneath lettering, green/pastel balloon sphere clusters, seasonal garland.
  // Fully walkable central opening; colliders strictly on the two pillars.
  function buildTakeshitaArch(group, grad) {
    const arch = new THREE.Group();
    arch.position.set(0, 0, 26);

    const frameB = createGeoBuilder(); // Crisp white architectural structure
    const pinkB = createGeoBuilder();  // Pastel coral-pink trim & floral reliefs
    const mintB = createGeoBuilder();  // Pastel mint-green & teal accents
    const darkB = createGeoBuilder();  // Dark LED screen frame & truss supports
    const goldB = createGeoBuilder();  // Warm yellow flower centers & finials

    // 1. Two substantial square-profile architectural pillars (clear ~11.6m central passage!)
    const flowerTex = makeArchPillarFlowerTexture();
    const flowerMat = new THREE.MeshBasicMaterial({ map: flowerTex, side: THREE.DoubleSide });
    for (const sx of [-6.9, 6.9]) {
      // Heavy stepped pedestal plinth
      pinkB.box(sx, 0.35, 0, 1.65, 0.7, 1.65);
      mintB.box(sx, 0.78, 0, 1.48, 0.18, 1.48);
      // Substantial rectangular pillar core (1.18m x 5.8m x 1.18m)
      frameB.box(sx, 3.75, 0, 1.18, 5.8, 1.18);
      // Stepped pillar capital + decorative top cap
      pinkB.box(sx, 6.76, 0, 1.48, 0.28, 1.48);
      frameB.box(sx, 7.12, 0, 1.32, 0.44, 1.32);
      goldB.ellipsoid(sx, 7.62, 0, 0.42, 0.42, 0.42, 8, 6);

      // 3D sculpted flower-cutout relief rings protruding from pillar faces
      for (const fy of [2.1, 4.0, 5.7]) {
        for (const fz of [0.61, -0.61]) {
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            const bTarget = fy === 4.0 ? mintB : pinkB;
            bTarget.ellipsoid(sx + Math.cos(a) * 0.22, fy + Math.sin(a) * 0.22, fz, 0.14, 0.14, 0.05, 6, 4);
          }
          goldB.ellipsoid(sx, fy, fz + (fz > 0 ? 0.02 : -0.02), 0.12, 0.12, 0.05, 6, 4);
        }
      }
      colliders.push({ x: sx, z: 26, r: 0.98 });
    }

    // Flower cutout/decal panels wrapping front & back of both pillars (1 merged BufferGeometry)
    const decalB = createGeoBuilder();
    for (const sx of [-6.9, 6.9]) {
      const hw = 0.57;
      // Front (+Z)
      decalB.quad([sx - hw, 0.9, 0.605], [sx + hw, 0.9, 0.605], [sx + hw, 6.6, 0.605], [sx - hw, 6.6, 0.605], 0, 0, 1, 1);
      // Rear (-Z)
      decalB.quad([sx + hw, 0.9, -0.605], [sx - hw, 0.9, -0.605], [sx - hw, 6.6, -0.605], [sx + hw, 6.6, -0.605], 0, 0, 1, 1);
      // Inner alley-facing side
      const inX = sx < 0 ? sx + 0.605 : sx - 0.605;
      if (sx < 0) {
        decalB.quad([inX, 0.9, 0.57], [inX, 0.9, -0.57], [inX, 6.6, -0.57], [inX, 6.6, 0.57], 0, 0, 1, 1);
      } else {
        decalB.quad([inX, 0.9, -0.57], [inX, 0.9, 0.57], [inX, 6.6, 0.57], [inX, 6.6, -0.57], 0, 0, 1, 1);
      }
    }
    addBuiltMesh(arch, decalB, flowerMat);

    // 2. Overhead Arch Truss, Top Sign Board Backing & Dark LED Screen Housing
    frameB.box(0, 6.85, 0, 14.9, 0.55, 0.82);
    mintB.box(0, 6.46, 0, 14.5, 0.2, 0.88);
    pinkB.box(0, 7.22, 0, 14.5, 0.22, 0.88);
    // Top sign board structural casing (width 9.4m x height 2.75m, y = 7.4..10.15)
    frameB.box(0, 8.75, 0, 9.5, 2.75, 0.52);
    pinkB.box(0, 10.22, 0, 9.8, 0.26, 0.62);
    // Dark recessed LED screen housing directly under TAKESHITA lettering (y = 5.45..6.45)
    darkB.box(0, 5.92, 0, 8.2, 1.18, 0.58);
    // Side brace struts tying arch truss to pillars (high overhead y = 5.2..6.5)
    for (const side of [-1, 1]) {
      frameB.box(side * 5.65, 5.85, 0, 1.4, 0.24, 0.45, 0, 0, side * 0.62);
      // Seasonal greenery garland vine swags hanging gently beneath side spans
      for (let g = 0; g < 6; g++) {
        const gt = g / 5;
        const gx = side * (4.15 + gt * 2.15);
        const sag = Math.sin(gt * Math.PI) * 0.42;
        mintB.ellipsoid(gx, 5.45 - sag, 0.24, 0.24, 0.16, 0.16, 6, 4);
        mintB.ellipsoid(gx, 5.45 - sag, -0.24, 0.24, 0.16, 0.16, 6, 4);
      }
    }

    addBuiltMesh(arch, frameB, new THREE.MeshToonMaterial({ color: 0xfff9fc, gradientMap: grad }));
    addBuiltMesh(arch, pinkB, new THREE.MeshToonMaterial({ color: 0xf472b6, gradientMap: grad }));
    addBuiltMesh(arch, mintB, new THREE.MeshToonMaterial({ color: 0x4ade80, gradientMap: grad }));
    addBuiltMesh(arch, darkB, new THREE.MeshToonMaterial({ color: 0x1e2430, gradientMap: grad }));
    addBuiltMesh(arch, goldB, new THREE.MeshBasicMaterial({ color: 0xfde047 }));

    // 3. Double-sided Rainbow TAKESHITA STREET Top Sign (1 merged mesh)
    const signB = createGeoBuilder();
    signB.quad([-4.55, 7.52, 0.28], [4.55, 7.52, 0.28], [4.55, 9.98, 0.28], [-4.55, 9.98, 0.28], 0, 0, 1, 1);
    signB.quad([4.55, 7.52, -0.28], [-4.55, 7.52, -0.28], [-4.55, 9.98, -0.28], [4.55, 9.98, -0.28], 0, 0, 1, 1);
    addBuiltMesh(arch, signB, new THREE.MeshBasicMaterial({ map: makeTakeshitaArchSignTexture(), side: THREE.DoubleSide }));

    // 4. Double-sided Dark LED Screen Panel directly below the lettering (1 merged mesh)
    const ledB = createGeoBuilder();
    ledB.quad([-3.92, 5.42, 0.31], [3.92, 5.42, 0.31], [3.92, 6.42, 0.31], [-3.92, 6.42, 0.31], 0, 0, 1, 1);
    ledB.quad([3.92, 5.42, -0.31], [-3.92, 5.42, -0.31], [-3.92, 6.42, -0.31], [3.92, 6.42, -0.31], 0, 0, 1, 1);
    addBuiltMesh(arch, ledB, new THREE.MeshBasicMaterial({ map: makeArchLedTexture(), side: THREE.DoubleSide }));

    // 5. Iconic Balloon Sculptures & Green/Pastel Sphere Clusters crowning the arch (1 InstancedMesh = 1 draw call!)
    const sphereSpecs = [];
    const greenAndPop = [0x4ade80, 0x86efac, 0x22c55e, 0xff8fab, 0xfde047, 0x60a5fa, 0xc084fc, 0x5eead4];
    // Lush balloon cluster arch crowning above top signboard (18 spheres)
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const ang = Math.PI * (0.04 + t * 0.92);
      const bx = -Math.cos(ang) * 5.25;
      const by = 9.95 + Math.sin(ang) * 2.15 + (i % 2 === 0 ? 0.18 : -0.14);
      const bz = (i % 3 - 1) * 0.24;
      const r = 0.42 + (i % 3) * 0.14;
      // Emphasize iconic Harajuku bright-green balloon spheres mixed with pastel pop accents
      const col = (i % 3 === 0) ? 0x4ade80 : greenAndPop[i % greenAndPop.length];
      sphereSpecs.push([bx, by, bz, r, r * 1.06, r, col]);
    }
    // Dense left & right balloon sculpture clusters flanking the signboard & pillar tops (20 spheres)
    for (const side of [-1, 1]) {
      const offsets = [
        [5.15, 7.65, 0.28, 0.54, 0x4ade80],
        [5.75, 8.25, -0.16, 0.62, 0x86efac],
        [6.35, 7.75, 0.24, 0.48, 0xff8fab],
        [5.45, 8.95, 0.18, 0.46, 0xfde047],
        [6.15, 8.75, -0.22, 0.44, 0x22c55e],
        [6.85, 8.3, 0.15, 0.52, 0x5eead4],
        [4.85, 9.55, 0.05, 0.42, 0xc084fc],
        [5.95, 7.25, -0.32, 0.40, 0x60a5fa],
        [6.65, 7.2, 0.34, 0.38, 0x86efac],
        [5.1, 6.75, 0.42, 0.34, 0xff8fab]
      ];
      for (const [ox, oy, oz, r, col] of offsets) {
        sphereSpecs.push([side * ox, oy, oz, r, r * 1.05, r, col]);
      }
    }
    const balloonGeo = new THREE.SphereGeometry(1, 10, 8);
    const balloonMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const balloons = new THREE.InstancedMesh(balloonGeo, balloonMat, sphereSpecs.length);
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    sphereSpecs.forEach(([bx, by, bz, sx, sy, sz, hex], i) => {
      dummy.position.set(bx, by, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      balloons.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(hex);
      balloons.setColorAt(i, colTmp);
    });
    balloons.instanceMatrix.needsUpdate = true;
    if (balloons.instanceColor) balloons.instanceColor.needsUpdate = true;
    arch.add(balloons);

    // 6. Seasonal Garland Blossoms along side swags (1 InstancedMesh, count 24 != 12)
    const garlandColors = [0xff8fab, 0xfde047, 0xffffff, 0xc084fc, 0x5eead4];
    const garlandInst = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      24
    );
    let gi = 0;
    for (const side of [-1, 1]) {
      for (const fz of [0.36, -0.36]) {
        for (let k = 0; k < 6; k++) {
          const t = k / 5;
          const gx = side * (4.15 + t * 2.15);
          const sag = Math.sin(t * Math.PI) * 0.42;
          dummy.position.set(gx, 5.36 - sag, fz);
          dummy.rotation.set(0, k * 0.5, k * 0.3);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          garlandInst.setMatrixAt(gi, dummy.matrix);
          colTmp.setHex(garlandColors[gi % garlandColors.length]);
          garlandInst.setColorAt(gi, colTmp);
          gi++;
        }
      }
    }
    garlandInst.instanceMatrix.needsUpdate = true;
    if (garlandInst.instanceColor) garlandInst.instanceColor.needsUpdate = true;
    arch.add(garlandInst);

    group.add(arch);
  }

  // Landmark 2: Photo-accurate Meiji Jingu Precinct
  // - Grand Myojin-style Hinoki Otorii (height:width ~12:17.1, curved kasagi & shimaki, nuki, gakuzuka, kikumon)
  // - Wide gravel forest sando lined by Sake barrels (kazaridaru, east) & Wine barrels (west)
  // - Stone lanterns, Temizuya with copper irimoya roof, Shinmon inner gate (walkable center),
  //   Haiden main hall with irimoya copper roof + chigi/katsuogi + lattice doors + shimenawa,
  //   interactive Ema rack & Omikuji stand (preserved), and dense 70ha evergreen forest canopy walls.
  function buildMeijiForestEntrance(group, grad) {
    const tx = SHRINE_TORII_POS.x;
    const tz = SHRINE_TORII_POS.z;
    const tyaw = SHRINE_TORII_POS.yaw;
    const dummy = new THREE.Object3D();

    // Shared procedural shrine materials (low draw calls, zero photo textures)
    const hinokiTex = makeHinokiWoodTexture();
    const copperTex = makeCopperRoofTexture();
    const kikumonTex = makeKikumonTexture();
    const hinokiMat = new THREE.MeshToonMaterial({ map: hinokiTex, color: 0xf4e3cc, gradientMap: grad });
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x62452b, gradientMap: grad });
    const copperRoofMat = new THREE.MeshToonMaterial({ map: copperTex, color: 0xcbe8dc, gradientMap: grad });
    const bronzeMat = new THREE.MeshToonMaterial({ color: 0x332c25, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0xbcb7aa, gradientMap: grad });
    const plasterMat = new THREE.MeshToonMaterial({ color: 0xf5f1e6, gradientMap: grad });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xebb948 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe4a3 });
    const paperMat = new THREE.MeshBasicMaterial({ color: 0xfffdf7, side: THREE.DoubleSide });
    const ropeMat = new THREE.MeshToonMaterial({ color: 0xd9b86c, gradientMap: grad });
    const kikumonMat = new THREE.MeshBasicMaterial({ map: kikumonTex, side: THREE.DoubleSide });

    // Shared merged builders across all static Meiji Jingu structures (1 draw call per material!)
    const shrineWood = createGeoBuilder();
    const shrineRoof = createGeoBuilder();
    const shrineDark = createGeoBuilder();
    const shrineBronze = createGeoBuilder();
    const shrineStone = createGeoBuilder();
    const shrineWhite = createGeoBuilder();
    const shrineGold = createGeoBuilder();
    const shrineCrest = createGeoBuilder();
    const shrineBuilders = [
      shrineWood, shrineRoof, shrineDark, shrineBronze,
      shrineStone, shrineWhite, shrineGold, shrineCrest
    ];
    const setSubOrigin = (x, y, z, yaw) => {
      for (const b of shrineBuilders) b.setOrigin(x, y, z, yaw);
    };
    const clearSubOrigin = () => {
      for (const b of shrineBuilders) b.clearOrigin();
    };

    // 1. Grand Meiji Jingu Otorii (Myojin style, height ~10.2m, width ~14.5m -> exact 12:17.1 ratio!)
    setSubOrigin(tx, 0, tz, tyaw);
    // Stout tapered unpainted cypress pillars (scaled 1.2m dia -> ~1.04m dia, slight korobi inward lean)
    for (const sx of [-4.35, 4.35]) {
      const lean = sx < 0 ? -0.042 : 0.042;
      // Dark bronze/charred-wood root protective sheath (nemaki) + stone footing
      shrineBronze.cyl(sx, 0.55, 0, 0.58, 0.68, 1.1, 12);
      shrineBronze.cyl(sx, 1.18, 0, 0.56, 0.59, 0.18, 12);
      // Tapered unpainted hinoki shaft
      shrineWood.cyl(sx * 0.96, 4.95, 0, 0.45, 0.54, 7.9, 12, 0, 0, lean);
      // Daiwa collar ring at top of pillar beneath shimaki
      shrineBronze.cyl(sx * 0.92, 8.78, 0, 0.56, 0.56, 0.28, 12);
      // Nuki piercing wedges (kusabi) on both inner/outer faces of pillar
      shrineDark.box(sx * 0.94, 7.02, 0, 1.38, 0.26, 0.72);
      const wx = tx + Math.cos(tyaw) * sx;
      const wz = tz - Math.sin(tyaw) * sx;
      colliders.push({ x: wx, z: wz, r: 0.92 });
    }
    // Curved upper lintel (kasagi: 14.5m span, graceful upward sori ends) + copper/bronze cap
    shrineWood.curvedBeam(0, 9.48, 0, 14.5, 0.68, 1.14, 0.72, 14, 0.14);
    shrineBronze.curvedBeam(0, 9.9, 0, 14.8, 0.2, 1.26, 0.74, 14, 0.14);
    // Secondary curved sub-lintel (shimaki) nestled under kasagi
    shrineWood.curvedBeam(0, 8.98, 0, 13.6, 0.4, 0.88, 0.56, 14, 0.1);
    // Horizontal tie beam (nuki) piercing both pillars with protruding beveled ends
    shrineWood.box(0, 7.02, 0, 12.1, 0.56, 0.54);
    // Central strut (gakuzuka) with carved side brackets between nuki and shimaki
    shrineWood.box(0, 8.0, 0, 0.96, 1.62, 0.62);
    shrineBronze.box(0, 8.74, 0, 1.16, 0.16, 0.74);
    // 16-petal Golden Chrysanthemum Crest (Kikumon) on both front & back of gakuzuka
    shrineCrest.quad([-0.44, 7.56, 0.34], [0.44, 7.56, 0.34], [0.44, 8.44, 0.34], [-0.44, 8.44, 0.34], 0, 0, 1, 1);
    shrineCrest.quad([0.44, 7.56, -0.34], [-0.44, 7.56, -0.34], [-0.44, 8.44, -0.34], [0.44, 8.44, -0.34], 0, 0, 1, 1);

    // 2. Traditional Wooden Shrine Noticeboard beside approach (merged into shared shrine builders)
    setSubOrigin(-0.2, 0, -28.6, 0.24);
    shrineWood.cyl(-1.1, 1.15, 0, 0.09, 0.1, 2.3, 6);
    shrineWood.cyl(1.1, 1.15, 0, 0.09, 0.1, 2.3, 6);
    shrineWood.box(0, 1.65, 0, 2.32, 1.15, 0.12);
    shrineRoof.box(0, 2.42, 0, 2.9, 0.18, 0.85);
    shrineRoof.box(0, 2.58, 0, 2.6, 0.16, 0.38);
    const bTex = makeSignTexture('明治神宮', 'MEIJI JINGU SHRINE', '#f5f0e4', '#1f4d36', '#8b6a46');
    const bPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.16, 1.02),
      new THREE.MeshBasicMaterial({ map: bTex, side: THREE.DoubleSide })
    );
    bPanel.position.set(-0.2 + 0.08 * Math.sin(0.24), 1.65, -28.6 + 0.08 * Math.cos(0.24));
    bPanel.rotation.y = 0.24;
    group.add(bPanel);
    colliders.push({ x: -0.2, z: -28.6, r: 0.95 });

    // 2b. Iconic Meiji Jingu Offering Barrels along the Sando:
    //     East side: Straw-wrapped Sake Barrels (Kazaridaru, 3 tiers x 6 = 18 barrels)
    //     West side opposite: Oak Wine Barrels (Bourgogne motif, 3 tiers x 4 = 12 barrels)
    {
      setSubOrigin(1.6, 0, -34.8, -Math.PI * 0.56);
      const srBarrels = createGeoBuilder();
      srBarrels.setOrigin(1.6, 0, -34.8, -Math.PI * 0.56);
      // Timber shelter posts, horizontal cross-beams & sloped copper eaves roof
      for (const px of [-2.45, 0, 2.45]) {
        shrineWood.cyl(px, 1.55, -0.45, 0.1, 0.11, 3.1, 7);
        shrineWood.cyl(px, 1.4, 0.45, 0.09, 0.1, 2.8, 7);
      }
      shrineWood.box(0, 0.22, 0, 5.1, 0.22, 0.95);
      shrineWood.box(0, 2.95, 0, 5.2, 0.16, 1.05);
      shrineRoof.box(0, 3.22, 0.04, 5.65, 0.18, 1.55, 0.16, 0, 0);
      // 3 stacked tiers x 6 straw-wrapped sake barrels (horizontal cylinders facing the sando)
      for (let tier = 0; tier < 3; tier++) {
        const by = 0.72 + tier * 0.72;
        for (let col = 0; col < 6; col++) {
          const bx = -1.95 + col * 0.78;
          srBarrels.cyl(bx, by, 0, 0.34, 0.34, 0.68, 10, Math.PI / 2, 0, 0);
        }
      }
      addBuiltMesh(group, srBarrels, new THREE.MeshToonMaterial({ map: makeSakeBarrelTexture(), gradientMap: grad }));
      boxColliders.push({ minX: 0.4, maxX: 2.8, minZ: -37.5, maxZ: -32.1 });

      setSubOrigin(-12.9, 0, -33.6, Math.PI * 0.48);
      const wrBarrels = createGeoBuilder();
      wrBarrels.setOrigin(-12.9, 0, -33.6, Math.PI * 0.48);
      for (const px of [-1.75, 0, 1.75]) {
        shrineDark.cyl(px, 1.5, -0.45, 0.1, 0.11, 3.0, 7);
        shrineDark.cyl(px, 1.35, 0.45, 0.09, 0.1, 2.7, 7);
      }
      shrineDark.box(0, 0.22, 0, 3.7, 0.22, 0.95);
      shrineDark.box(0, 2.88, 0, 3.85, 0.16, 1.05);
      shrineRoof.box(0, 3.14, 0.04, 4.25, 0.18, 1.55, 0.16, 0, 0);
      // 3 stacked tiers x 4 oak wine barrels facing the sando
      for (let tier = 0; tier < 3; tier++) {
        const by = 0.7 + tier * 0.72;
        for (let col = 0; col < 4; col++) {
          const bx = -1.2 + col * 0.8;
          wrBarrels.cyl(bx, by, 0, 0.33, 0.33, 0.74, 10, Math.PI / 2, 0, 0);
        }
      }
      addBuiltMesh(group, wrBarrels, new THREE.MeshToonMaterial({ map: makeWineBarrelTexture(), gradientMap: grad }));
      boxColliders.push({ minX: -14.1, maxX: -11.7, minZ: -35.8, maxZ: -31.4 });
    }

    // 3. 8 Detailed Stone Lanterns (石灯籠: stone bodies merged into shrineStone + 1 InstancedMesh firebox!)
    const lanternSpots = [
      [-11.8, -28.0], [-0.8, -25.4],
      [-11.0, -37.2], [-1.0, -37.4],
      [-11.4, -46.8], [0.6, -40.2],
      [-12.6, -51.4], [0.6, -51.8]
    ];
    const lnCount = lanternSpots.length;
    const lnFireInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), glowMat, lnCount);
    lanternSpots.forEach(([lx, lz], i) => {
      shrineStone.setOrigin(lx, 0, lz, 0);
      shrineStone.cyl(0, 0.16, 0, 0.48, 0.56, 0.32, 6);     // hexagonal plinth
      shrineStone.cyl(0, 0.38, 0, 0.36, 0.44, 0.16, 6);     // lower lotus collar
      shrineStone.cyl(0, 1.04, 0, 0.2, 0.24, 1.18, 8);      // shaft
      shrineStone.cyl(0, 1.66, 0, 0.42, 0.3, 0.18, 6);      // middle platform (chudai)
      // 4 slim corner stone mullions around firebox
      for (const mx of [-0.21, 0.21]) {
        for (const mz of [-0.21, 0.21]) {
          shrineStone.box(mx, 1.98, mz, 0.07, 0.46, 0.07);
        }
      }
      shrineStone.cyl(0, 2.38, 0, 0.14, 0.72, 0.42, 6);     // hexagonal flared umbrella roof (kasa)
      shrineStone.ellipsoid(0, 2.66, 0, 0.14, 0.18, 0.14, 6, 4); // lotus jewel finial (hoju)

      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 1.98, lz); dummy.updateMatrix(); lnFireInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.65 });
    });
    lnFireInst.instanceMatrix.needsUpdate = true;
    group.add(lnFireInst);

    // 4. Temizuya (手水舎 — Hinoki Pavilion with Copper Irimoya Roof, Granite Basin & Ladles)
    setSubOrigin(SHRINE_TEMIZUYA_POS.x, 0, SHRINE_TEMIZUYA_POS.z, 0);
    for (const [px, pz] of [[-1.65, -1.35], [1.65, -1.35], [-1.65, 1.35], [1.65, 1.35]]) {
      shrineWood.cyl(px, 1.62, pz, 0.15, 0.18, 3.25, 8);
    }
    // Timber tie beams & brackets beneath eaves
    shrineWood.box(0, 3.05, -1.35, 3.5, 0.22, 0.22);
    shrineWood.box(0, 3.05, 1.35, 3.5, 0.22, 0.22);
    shrineWood.box(-1.65, 3.05, 0, 0.22, 0.22, 2.9);
    shrineWood.box(1.65, 3.05, 0, 0.22, 0.22, 2.9);
    addIrimoyaRoof(shrineRoof, shrineWood, null, null, shrineDark, {
      yBase: 3.3, eaveW: 5.2, eaveD: 4.5, gableW: 2.8, gableD: 2.3, ridgeW: 3.1,
      hSkirt: 0.72, hGable: 0.78, cornerLift: 0.2, eaveThick: 0.14
    });
    // Stepped granite drainage apron + carved stone water trough (chozubachi)
    shrineStone.box(0, 0.08, 0, 3.8, 0.16, 3.1);
    shrineStone.box(0, 0.54, 0, 2.25, 0.88, 1.35);
    shrineDark.box(0, 0.99, 0.34, 2.0, 0.05, 0.08); // wooden ladle rest rail
    // 2 wooden hishaku ladles resting on the basin rail
    for (const lx of [-0.48, 0.48]) {
      shrineWood.cyl(lx, 1.05, 0.22, 0.08, 0.07, 0.11, 7);
      shrineWood.cyl(lx, 1.05, -0.06, 0.018, 0.018, 0.56, 5, Math.PI / 2, 0, 0);
    }
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1.86, 0.98),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.86 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(SHRINE_TEMIZUYA_POS.x, 0.99, SHRINE_TEMIZUYA_POS.z);
    const bambooMat = new THREE.MeshToonMaterial({ color: 0x6ba368, gradientMap: grad });
    const spoutB = createGeoBuilder();
    spoutB.setOrigin(SHRINE_TEMIZUYA_POS.x, 0, SHRINE_TEMIZUYA_POS.z, 0);
    spoutB.cyl(0, 1.18, -0.42, 0.055, 0.055, 2.0, 6, 0, 0, Math.PI / 2);
    spoutB.cyl(-0.85, 0.96, -0.42, 0.04, 0.045, 0.45, 6);
    spoutB.cyl(0.85, 0.96, -0.42, 0.04, 0.045, 0.45, 6);
    addBuiltMesh(group, spoutB, bambooMat);
    group.add(water);
    boxColliders.push({
      minX: SHRINE_TEMIZUYA_POS.x - 1.9, maxX: SHRINE_TEMIZUYA_POS.x + 1.9,
      minZ: SHRINE_TEMIZUYA_POS.z - 1.6, maxZ: SHRINE_TEMIZUYA_POS.z + 1.6
    });

    // 4b. Meiji Jingu Shinmon (神門 — Inner Sanctuary Gate at x=-6.0, z=-43.2)
    // Walkable 5.4m center passage; colliders strictly on left & right side bays.
    {
      setSubOrigin(-6.0, 0, -43.2, 0);
      // 4 main gate columns framing open center bay (x = ±2.85) + outer bay columns (x = ±4.35)
      for (const side of [-1, 1]) {
        for (const zOff of [-1.1, 1.1]) {
          shrineBronze.cyl(side * 2.85, 0.22, zOff, 0.3, 0.34, 0.44, 8);
          shrineWood.cyl(side * 2.85, 2.35, zOff, 0.24, 0.28, 4.1, 8);
          shrineBronze.cyl(side * 4.35, 0.2, zOff, 0.24, 0.28, 0.4, 8);
          shrineWood.cyl(side * 4.35, 2.15, zOff, 0.2, 0.23, 3.8, 8);
        }
        // Timber lattice screen side-bays & short cloister wing stubs
        shrineWood.box(side * 3.6, 1.55, 0, 1.45, 2.75, 0.32);
        shrineBronze.box(side * 3.6, 2.15, 0, 1.2, 1.1, 0.38);
        shrineWood.box(side * 5.2, 1.4, -0.35, 1.6, 2.4, 0.36);
        shrineRoof.box(side * 5.2, 2.78, -0.35, 2.0, 0.2, 1.45);
        // Hanging bronze shrine lanterns flanking the center opening
        shrineBronze.cyl(side * 2.15, 3.65, 1.05, 0.03, 0.03, 0.75, 6);
        shrineBronze.cyl(side * 2.15, 3.22, 1.05, 0.28, 0.22, 0.48, 6);
        shrineGold.cyl(side * 2.15, 3.22, 1.05, 0.17, 0.17, 0.28, 6);
      }
      // Overhead lintel crossbeams (head clearance > 3.7m)
      shrineWood.box(0, 4.2, 1.1, 9.2, 0.34, 0.34);
      shrineWood.box(0, 4.2, -1.1, 9.2, 0.34, 0.34);
      shrineWood.box(0, 4.35, 0, 9.0, 0.36, 2.4);
      // Sweeping copper irimoya roof atop Shinmon
      addIrimoyaRoof(shrineRoof, shrineWood, shrineWhite, shrineGold, shrineBronze, {
        yBase: 4.65, eaveW: 11.4, eaveD: 5.2, gableW: 6.4, gableD: 2.6, ridgeW: 7.0,
        hSkirt: 1.05, hGable: 1.25, cornerLift: 0.34, eaveThick: 0.18
      });
      // Chrysanthemum crest medallion on Shinmon South & North lintel
      shrineCrest.quad([-0.42, 3.85, 1.29], [0.42, 3.85, 1.29], [0.42, 4.69, 1.29], [-0.42, 4.69, 1.29], 0, 0, 1, 1);
      shrineCrest.quad([0.42, 3.85, -1.29], [-0.42, 3.85, -1.29], [-0.42, 4.69, -1.29], [0.42, 4.69, -1.29], 0, 0, 1, 1);
      // Side-bay colliders ONLY (center x in [-8.6, -3.4] stays completely walkable!)
      boxColliders.push({ minX: -11.4, maxX: -8.75, minZ: -44.6, maxZ: -41.8 });
      boxColliders.push({ minX: -3.25, maxX: -1.1, minZ: -44.6, maxZ: -41.8 });
    }

    // 5. Haiden (拝殿 — Monumental Meiji Jingu Main Hall with Copper Irimoya Roof, Chigi & Katsuogi)
    setSubOrigin(SHRINE_HAIDEN_POS.x, 0, SHRINE_HAIDEN_POS.z, 0);
    // Multi-tiered stone plinth + broad ceremonial wooden steps & balustrades (koran)
    shrineStone.box(0, 0.45, 0, 17.6, 0.9, 8.2);
    shrineStone.box(0, 0.94, 0, 16.8, 0.16, 7.6);
    for (let st = 0; st < 4; st++) {
      shrineWood.box(0, 0.18 + st * 0.22, 4.85 - st * 0.36, 6.2, 0.22, 0.44);
    }
    // Step handrails & bronze giboshi finials
    for (const sx of [-3.2, 3.2]) {
      shrineWood.box(sx, 0.95, 4.35, 0.18, 0.16, 1.85, 0.42, 0, 0);
      shrineWood.cyl(sx, 0.55, 5.1, 0.1, 0.11, 1.1, 8);
      shrineGold.ellipsoid(sx, 1.18, 5.1, 0.13, 0.16, 0.13, 6, 4);
    }
    // Main timber sanctuary hall + recessed wooden shitomido lattice doors + veranda railings
    shrineDark.box(0, 3.25, -0.5, 14.8, 4.6, 5.4);
    shrineWood.box(0, 5.45, 2.4, 15.6, 0.38, 0.42); // upper tie beam
    // 5 wooden lattice bays across front facade
    for (let b = -2; b <= 2; b++) {
      const bx = b * 2.5;
      shrineWood.box(bx, 3.1, 2.24, 2.1, 3.7, 0.14);
      // Horizontal lattice rails
      for (let ly = 1.65; ly <= 4.55; ly += 0.58) {
        shrineDark.box(bx, ly, 2.34, 1.85, 0.08, 0.08);
      }
      // Vertical lattice mullions
      for (const lx of [-0.6, 0, 0.6]) {
        shrineDark.box(bx + lx, 3.1, 2.34, 0.08, 3.4, 0.08);
      }
    }
    // Veranda perimeter balustrades flanking the central worship opening
    for (const side of [-1, 1]) {
      shrineWood.box(side * 5.8, 1.48, 3.45, 4.8, 0.14, 0.14);
      shrineWood.box(side * 5.8, 1.15, 3.45, 4.8, 0.1, 0.1);
      for (const rx of [3.5, 5.8, 8.1]) {
        shrineWood.cyl(side * rx, 1.25, 3.45, 0.09, 0.1, 0.72, 7);
      }
      // Short flanking cloister walls (kairo) extending west & east from Haiden
      shrineWood.box(side * 10.6, 2.2, -0.8, 4.4, 3.2, 1.4);
      shrineWhite.box(side * 10.6, 2.6, -0.06, 3.8, 1.6, 0.12);
      shrineRoof.box(side * 10.6, 4.05, -0.8, 4.8, 0.28, 2.4);
    }

    // Lower worship portico veranda roof (hisashi)
    shrineRoof.box(0, 5.72, 2.75, 16.4, 0.28, 2.6, 0.14, 0, 0);
    // Grand sweeping patinated-copper Irimoya main roof with Chigi crossed rafters!
    addIrimoyaRoof(shrineRoof, shrineWood, shrineWhite, shrineGold, shrineDark, {
      yBase: 5.95, eaveW: 20.6, eaveD: 10.4, gableW: 13.4, gableD: 5.6, ridgeW: 14.4,
      hSkirt: 1.95, hGable: 2.35, cornerLift: 0.56, eaveThick: 0.28, zOff: -0.35, chigi: true
    });
    // Slatted wooden Saisenbako offering box
    shrineDark.box(0, 1.38, 3.4, 3.1, 0.96, 1.12);
    for (let sx = -1.2; sx <= 1.2; sx += 0.4) {
      shrineWood.box(sx, 1.88, 3.4, 0.08, 0.08, 0.96);
    }
    // Hanging brass suzu bell above offering box
    shrineGold.ellipsoid(0, 4.65, 3.32, 0.24, 0.24, 0.24, 8, 6);
    // 6 stout unpainted hinoki veranda pillars
    for (const px of [-7.1, -4.4, -1.75, 1.75, 4.4, 7.1]) {
      shrineWood.cyl(px, 3.35, 3.15, 0.26, 0.3, 4.9, 10);
    }
    // 5 golden Katsuogi ridge logs crowning the Irimoya ridge
    for (const kx of [-4.6, -2.3, 0, 2.3, 4.6]) {
      shrineGold.cyl(kx, 10.62, -0.35, 0.2, 0.2, 1.55, 8, Math.PI / 2, 0, 0);
    }
    // Kikumon crest medallion on Haiden portico fascia
    shrineCrest.quad([-0.56, 6.16, 4.22], [0.56, 6.16, 4.22], [0.56, 7.28, 4.22], [-0.56, 7.28, 4.22], 0, 0, 1, 1);

    // Sacred Shimenawa straw rope + 7 instanced white Shide zigzag streamers + bell rope
    const haiden = new THREE.Group();
    haiden.position.set(SHRINE_HAIDEN_POS.x, 0, SHRINE_HAIDEN_POS.z);
    const shimenawa = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.24, 8, 20, Math.PI), ropeMat);
    shimenawa.rotation.z = Math.PI;
    shimenawa.scale.set(1.55, 0.36, 1.0);
    shimenawa.position.set(0, 5.2, 3.25);
    const shideInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 0.68), paperMat, 7);
    [-3.9, -2.6, -1.3, 0, 1.3, 2.6, 3.9].forEach((sx, i) => {
      const sag = Math.cos((sx / 4.2) * 1.1) * 0.45;
      dummy.position.set(sx, 4.4 - sag * 0.42, 3.35);
      dummy.rotation.set(0, 0, (i % 2 === 0 ? 0.14 : -0.14));
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      shideInst.setMatrixAt(i, dummy.matrix);
    });
    shideInst.instanceMatrix.needsUpdate = true;
    const bellRope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 2.35, 7),
      new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad })
    );
    bellRope.position.set(0, 3.45, 3.32);
    haiden.add(shimenawa, shideInst, bellRope);
    group.add(haiden);
    boxColliders.push({
      minX: SHRINE_HAIDEN_POS.x - 8.8, maxX: SHRINE_HAIDEN_POS.x + 8.8,
      minZ: SHRINE_HAIDEN_POS.z - 4.4, maxZ: SHRINE_HAIDEN_POS.z + 4.4
    });

    // 6. Ema Rack (絵馬掛け, east courtyard) — static frame merged; interactive plaques stay instanced
    setSubOrigin(SHRINE_EMA_POS.x, 0, SHRINE_EMA_POS.z, SHRINE_EMA_POS.yaw);
    for (const px of [-1.65, 1.65]) {
      shrineWood.cyl(px, 1.32, 0, 0.09, 0.1, 2.65, 7);
    }
    shrineRoof.box(0, 2.68, 0, 3.95, 0.26, 1.15);
    for (const ry of [2.18, 1.74, 1.3]) {
      shrineDark.box(0, ry, 0, 3.3, 0.08, 0.08);
    }
    emaRackGroup = new THREE.Group();
    emaRackGroup.position.set(SHRINE_EMA_POS.x, 0, SHRINE_EMA_POS.z);
    emaRackGroup.rotation.y = SHRINE_EMA_POS.yaw;
    const emaGeo = new THREE.BoxGeometry(0.24, 0.19, 0.03);
    const preEma = new THREE.InstancedMesh(emaGeo, new THREE.MeshToonMaterial({ color: 0xf4dca9, gradientMap: grad }), 18);
    for (let i = 0; i < 18; i++) {
      const row = Math.floor(i / 6);
      const col = i % 6;
      dummy.position.set(-1.18 + col * 0.47, 1.98 - row * 0.44, (i % 2 === 0 ? 0.09 : -0.09));
      dummy.rotation.set(0, 0, ((i % 3) - 1) * 0.06);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      preEma.setMatrixAt(i, dummy.matrix);
    }
    preEma.instanceMatrix.needsUpdate = true;
    emaDynamicMesh = new THREE.InstancedMesh(emaGeo, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), 24);
    emaDynamicMesh.count = 0;
    emaRackGroup.add(preEma, emaDynamicMesh);
    group.add(emaRackGroup);
    syncPlayerEmaPlaques(getShrineState());
    colliders.push({ x: SHRINE_EMA_POS.x, z: SHRINE_EMA_POS.z, r: 1.45 });

    // 7. Omikuji Stand (おみくじ授与所) & Tying Rack (結び所, east-north courtyard, preserved logic)
    setSubOrigin(SHRINE_OMIKUJI_POS.x, 0, SHRINE_OMIKUJI_POS.z, SHRINE_OMIKUJI_POS.yaw);
    shrineWood.box(0, 0.52, 0, 2.8, 1.05, 1.3);
    shrineWood.cyl(-1.25, 1.45, 0.52, 0.08, 0.09, 2.6, 6);
    shrineWood.cyl(1.25, 1.45, 0.52, 0.08, 0.09, 2.6, 6);
    shrineDark.cyl(0.42, 1.26, 0.18, 0.14, 0.14, 0.44, 6); // hexagonal fortune shaker box
    shrineDark.box(-2.35, 1.42, 0.15, 1.65, 0.08, 0.08);   // tying rack top bar
    for (const txp of [-3.12, -1.58]) {
      shrineDark.cyl(txp, 0.75, 0.15, 0.05, 0.06, 1.5, 6);
    }
    shrineWhite.box(0, 1.5, -0.55, 2.6, 2.35, 0.18);
    shrineRoof.box(0, 2.86, 0, 3.55, 0.3, 1.95);
    clearSubOrigin();

    // Commit all 8 merged shrine material meshes!
    addBuiltMesh(group, shrineWood, hinokiMat);
    addBuiltMesh(group, shrineRoof, copperRoofMat);
    addBuiltMesh(group, shrineDark, darkWoodMat);
    addBuiltMesh(group, shrineBronze, bronzeMat);
    addBuiltMesh(group, shrineStone, stoneMat);
    addBuiltMesh(group, shrineWhite, plasterMat);
    addBuiltMesh(group, shrineGold, goldMat);
    addBuiltMesh(group, shrineCrest, kikumonMat);

    const omi = new THREE.Group();
    omi.position.set(SHRINE_OMIKUJI_POS.x, 0, SHRINE_OMIKUJI_POS.z);
    omi.rotation.y = SHRINE_OMIKUJI_POS.yaw;
    const omiValance = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.34, 0.12), new THREE.MeshToonMaterial({ color: 0xb91c1c, gradientMap: grad }));
    omiValance.position.set(0, 2.52, 0.62);
    const omiTex = makeSignTexture('おみくじ', 'WAKA · 和歌', '#fffbf0', '#991b1b', '#c59b5f');
    const omiSign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.72), new THREE.MeshBasicMaterial({ map: omiTex, side: THREE.DoubleSide }));
    omiSign.position.set(0, 2.02, 0.66);
    // Instanced tied white paper fortunes (ONLY InstancedMesh starting at count=12, scales to 24)
    omikujiTiedMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.08, 0.26), paperMat, 24);
    for (let i = 0; i < 24; i++) {
      const row = i < 12 ? 0 : 1;
      const col = i % 12;
      dummy.position.set(-2.98 + col * 0.115, 1.28 - row * 0.26, 0.17 + (i % 2) * 0.03);
      dummy.rotation.set(0, 0, ((i % 3) - 1) * 0.08);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      omikujiTiedMesh.setMatrixAt(i, dummy.matrix);
    }
    omikujiTiedMesh.instanceMatrix.needsUpdate = true;
    syncOmikujiTiedStrips(getShrineState());
    omi.add(omiValance, omiSign, omikujiTiedMesh);
    group.add(omi);
    colliders.push({ x: SHRINE_OMIKUJI_POS.x, z: SHRINE_OMIKUJI_POS.z, r: 1.55 });

    // 8. Dense 70ha Meiji Jingu Evergreen Forest Canopy Walls (Broadleaf camphor/oak/cedar clusters)
    // Built as multi-lobe organic evergreen crowns + gnarled branching trunks (4 instanced draw calls!)
    const forestSpots = [
      // Dense far-northern forest canopy wall behind Haiden
      [-31, -64, 1.55], [-25, -65, 1.65], [-19, -65, 1.7], [-13, -65, 1.65], [-7, -66, 1.75],
      [-1, -65, 1.65], [5, -65, 1.6], [11, -64, 1.55], [17, -63, 1.5], [23, -61, 1.45],
      [-28, -60, 1.5], [-21, -60, 1.45], [12, -59, 1.5], [18, -57, 1.45],
      // Deep western Meiji Jingu evergreen wall
      [-30, -56, 1.55], [-26, -54, 1.5], [-29, -49, 1.55], [-24, -47, 1.45], [-29, -42, 1.55],
      [-24, -40, 1.4], [-28, -35, 1.5], [-23, -34, 1.4], [-26, -29, 1.45], [-21, -28, 1.35],
      [-18, -52, 1.35], [-19, -45, 1.3], [-17, -27, 1.25],
      // Twin sacred courtyard guardian camphor trees (Meoto-kusu motif, framing west of Haiden)
      [-15.6, -50.2, 1.35], [-17.4, -48.6, 1.25],
      // Eastern Meiji Jingu evergreen wall framing shrine precinct & separating from Omotesando
      [15, -55, 1.5], [20, -52, 1.55], [14, -49, 1.4], [20, -45, 1.5], [13, -43, 1.35],
      [19, -39, 1.45], [12, -37, 1.35], [18, -33, 1.4], [11, -31, 1.3], [16, -28, 1.3],
      [9, -58, 1.45], [15, -59, 1.45], [24, -48, 1.5], [25, -40, 1.45], [24, -33, 1.35],
      // Western urban-forest transition behind West Takeshita shops
      [-25, -22, 1.35], [-20, -21, 1.25], [-26, -14, 1.35], [-22, -9, 1.25],
      [-26, -2, 1.35], [-22, 5, 1.25], [-26, 12, 1.35], [-22, 19, 1.25],
      [-25, 26, 1.3], [-20, 32, 1.2], [-15, 38, 1.15],
      // Extra forest depth fillers along outer NW/NE rim
      [-32, -38, 1.6], [-32, -28, 1.55], [-31, -46, 1.6], [-31, -18, 1.45],
      [27, -56, 1.5], [27, -45, 1.45], [27, -36, 1.4], [-17, -33, 1.25]
    ];
    const fn = forestSpots.length; // 63 (!= 12)
    // Merged organic broadleaf evergreen trunk + forked upper boughs
    const fTrunkB = createGeoBuilder();
    fTrunkB.cyl(0, 2.2, 0, 0.28, 0.46, 4.4, 7);
    fTrunkB.cyl(-0.45, 4.0, 0.2, 0.14, 0.22, 1.9, 6, 0.18, 0, 0.42);
    fTrunkB.cyl(0.42, 4.1, -0.18, 0.14, 0.22, 1.8, 6, -0.16, 0, -0.38);
    // Dense multi-lobe broadleaf evergreen canopy (deep shaded lower layer + sunlit upper layer)
    const fCanLowB = createGeoBuilder();
    fCanLowB.ellipsoid(0, 4.8, 0, 2.45, 1.65, 2.35, 8, 6);
    fCanLowB.ellipsoid(-1.35, 4.55, 0.75, 1.55, 1.25, 1.45, 7, 5);
    fCanLowB.ellipsoid(1.3, 4.65, -0.65, 1.6, 1.25, 1.5, 7, 5);
    const fCanHighB = createGeoBuilder();
    fCanHighB.ellipsoid(0.1, 6.25, 0.1, 2.05, 1.55, 1.95, 8, 6);
    fCanHighB.ellipsoid(-0.95, 5.9, -0.85, 1.35, 1.15, 1.3, 7, 5);
    fCanHighB.ellipsoid(0.95, 6.0, 0.85, 1.3, 1.1, 1.25, 7, 5);

    const trunkMesh = new THREE.InstancedMesh(
      fTrunkB.build(),
      new THREE.MeshToonMaterial({ color: 0x4f3a2c, gradientMap: grad }),
      fn
    );
    const canopyLow = new THREE.InstancedMesh(
      fCanLowB.build(),
      new THREE.MeshToonMaterial({ color: 0x204d37, gradientMap: grad }),
      fn
    );
    const canopyHigh = new THREE.InstancedMesh(
      fCanHighB.build(),
      new THREE.MeshToonMaterial({ color: 0x326f4f, gradientMap: grad }),
      fn
    );
    forestSpots.forEach(([x, z, sc], i) => {
      const yaw = (i * 1.37) % (Math.PI * 2);
      dummy.rotation.set(0, yaw, 0);
      dummy.position.set(x, 0, z);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
      canopyLow.setMatrixAt(i, dummy.matrix);
      canopyHigh.setMatrixAt(i, dummy.matrix);
      if (x >= PLAY_MIN_X - 1 && x <= PLAY_MAX_X + 1 && z >= PLAY_MIN_Z - 1 && z <= PLAY_MAX_Z + 1) {
        colliders.push({ x, z, r: 1.0 * sc });
      }
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyLow.instanceMatrix.needsUpdate = true;
    canopyHigh.instanceMatrix.needsUpdate = true;

    // Evergreen forest understory hedgerow lining the sando & shrine forest border (1 InstancedMesh)
    const shrubSpots = [
      [-15, -29], [-18, -32], [-19, -37], [-19, -43], [-19, -51], [-18, -58],
      [-13, -61], [-6, -62], [1, -61], [7, -59], [11, -55], [11, -48],
      [11, -41], [10, -35], [8, -30], [5, -27], [-12, -25], [-16, -24],
      [-21, -25], [-21, -33], [-21, -40], [-21, -49], [14, -32], [14, -40],
      [14, -48], [14, -54], [-15, -55], [8, -54],
      // Cycle 359 (G3 edge props): frame the south entry corners
      [-23, 37], [22, 37]
    ];
    const shrubB = createGeoBuilder();
    shrubB.ellipsoid(0, 0.85, 0, 1.55, 0.95, 1.35, 7, 5);
    shrubB.ellipsoid(0.95, 0.65, 0.45, 0.95, 0.72, 0.95, 6, 4);
    const shrubInst = new THREE.InstancedMesh(
      shrubB.build(),
      new THREE.MeshToonMaterial({ color: 0x2a5f42, gradientMap: grad }),
      shrubSpots.length // 28 (!= 12)
    );
    shrubSpots.forEach(([sx, sz], i) => {
      dummy.position.set(sx, 0, sz);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.set(1.0 + (i % 3) * 0.18, 0.95 + (i % 2) * 0.25, 1.0);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(i, dummy.matrix);
    });
    shrubInst.instanceMatrix.needsUpdate = true;

    group.add(trunkMesh, canopyLow, canopyHigh, shrubInst);
  }

  // Continuous pastel Takeshita-dori shop row (6 hero shops + 8 continuous 2-3 story pastel
  // infill storefronts), stacked generic signage (vertical sode-kanban, horizontal boards, awnings),
  // recessed display windows with generic 3D goods silhouettes (crepes, clothes, accessories, photo),
  // noren & projecting flags. Heavily merged per material for low draw calls.
  function buildAlleyShops(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // Shared merged builders across ALL 14 continuous Takeshita storefronts (tiny draw call budget!)
    const wallBuckets = {
      pink: createGeoBuilder(),
      mint: createGeoBuilder(),
      lavender: createGeoBuilder(),
      butter: createGeoBuilder(),
      sky: createGeoBuilder(),
      peach: createGeoBuilder()
    };
    const trimPinkB = createGeoBuilder();
    const trimMintB = createGeoBuilder();
    const trimYellowB = createGeoBuilder();
    const trimLilacB = createGeoBuilder();
    const whiteB = createGeoBuilder();
    const glassB = createGeoBuilder();
    const darkB = createGeoBuilder();
    const warmAlcoveB = createGeoBuilder();
    const sodeB = createGeoBuilder();

    const pickWallBucket = (hex) => {
      if (hex === 0xffe4ec || hex === 0xfce7f3 || hex === 0xffdfe9) return wallBuckets.pink;
      if (hex === 0xe6fbf4 || hex === 0xecfeff || hex === 0xdff7ee) return wallBuckets.mint;
      if (hex === 0xf3e8ff || hex === 0xede9fe) return wallBuckets.lavender;
      if (hex === 0xfffbeb || hex === 0xfef3c7) return wallBuckets.butter;
      if (hex === 0xe0f2fe) return wallBuckets.sky;
      return wallBuckets.peach;
    };
    const pickTrimBucket = (hex) => {
      if (hex === 0xff8fab || hex === 0xf472b6 || hex === 0xffb3c6 || hex === 0xfda4af) return trimPinkB;
      if (hex === 0x7de2c6 || hex === 0x5eead4 || hex === 0x99f6e4 || hex === 0x6ee7b7) return trimMintB;
      if (hex === 0xfcd34d || hex === 0xfde68a || hex === 0xfef08a) return trimYellowB;
      return trimLilacB;
    };

    // Helper: add vertical sode-kanban sign quad (double-sided, UV mapped to one of 4 atlas strips)
    const addSodeSign = (x, y, z, faceDir, stripIdx, h) => {
      const sh = h || 2.15;
      const w = 0.72;
      const u0 = (stripIdx % 4) * 0.25 + 0.005;
      const u1 = u0 + 0.24;
      const xIn = x;
      const xOut = x + faceDir * w;
      const y0 = y - sh * 0.5, y1 = y + sh * 0.5;
      // Thin metal bracket struts tying sode-kanban to facade
      darkB.box(x + faceDir * 0.14, y0 + 0.28, z, 0.3, 0.06, 0.08);
      darkB.box(x + faceDir * 0.14, y1 - 0.28, z, 0.3, 0.06, 0.08);
      // South-facing (+Z) & North-facing (-Z) sign faces
      if (faceDir > 0) {
        sodeB.quad([xIn, y0, z + 0.05], [xOut, y0, z + 0.05], [xOut, y1, z + 0.05], [xIn, y1, z + 0.05], u0, 0, u1, 1);
        sodeB.quad([xOut, y0, z - 0.05], [xIn, y0, z - 0.05], [xIn, y1, z - 0.05], [xOut, y1, z - 0.05], u0, 0, u1, 1);
      } else {
        sodeB.quad([xOut, y0, z + 0.05], [xIn, y0, z + 0.05], [xIn, y1, z + 0.05], [xOut, y1, z + 0.05], u0, 0, u1, 1);
        sodeB.quad([xIn, y0, z - 0.05], [xOut, y0, z - 0.05], [xOut, y1, z - 0.05], [xIn, y1, z - 0.05], u0, 0, u1, 1);
      }
      whiteB.box(x + faceDir * (w * 0.5), y, z, w + 0.06, sh + 0.06, 0.08);
    };

    // Helper: articulate any multi-story Harajuku storefront facade (2-3 stories, windows, balconies, awnings, goods)
    const addFacadeDetails = (cfg, idx) => {
      const faceDir = cfg.side === 'west' ? 1 : -1;
      const frontX = cfg.x + faceDir * (cfg.w * 0.5);
      const wb = pickWallBucket(cfg.wallColor);
      const tb = pickTrimBucket(cfg.trimColor);
      const ab = pickTrimBucket(cfg.awningColor || cfg.trimColor);

      // Main multi-story building block + decorative roof cornice & stepped parapet
      wb.box(cfg.x, cfg.h * 0.5, cfg.z, cfg.w, cfg.h, cfg.d);
      tb.box(cfg.x, cfg.h + 0.24, cfg.z, cfg.w + 0.22, 0.48, cfg.d + 0.22);
      whiteB.box(frontX + faceDir * 0.06, cfg.h - 0.08, cfg.z, 0.22, 0.24, cfg.d + 0.14);
      // Corner pilasters framing each storefront bay for crisp continuous rhythm
      for (const ez of [-cfg.d * 0.46, cfg.d * 0.46]) {
        whiteB.box(frontX + faceDir * 0.04, cfg.h * 0.5, cfg.z + ez, 0.18, cfg.h, 0.28);
      }
      // Horizontal floor-divider belt course between 1F and 2F (+ 3F if tall)
      whiteB.box(frontX + faceDir * 0.06, 3.45, cfg.z, 0.18, 0.22, cfg.d);
      if (cfg.h >= 8.2) {
        whiteB.box(frontX + faceDir * 0.06, 6.25, cfg.z, 0.18, 0.18, cfg.d);
      }

      // Ground-floor scalloped pastel awning over display window (high clearance y = 3.15)
      const awnLen = cfg.d - 0.55;
      ab.box(frontX + faceDir * 0.68, 3.18, cfg.z, 1.45, 0.14, awnLen, 0, 0, faceDir * -0.24);
      // Alternating white awning stripe ribs + front valance drop
      const stripeCount = Math.max(3, Math.floor(awnLen / 1.1));
      for (let s = 0; s < stripeCount; s++) {
        const sz = cfg.z - awnLen * 0.44 + (s / Math.max(1, stripeCount - 1)) * (awnLen * 0.88);
        whiteB.box(frontX + faceDir * 0.68, 3.24, sz, 1.4, 0.08, 0.36, 0, 0, faceDir * -0.24);
      }
      tb.box(frontX + faceDir * 1.32, 2.94, cfg.z, 0.08, 0.24, awnLen);

      // Recessed boutique display window bay + warm lit showcase backdrop + generic 3D goods silhouettes
      const winLen = Math.max(2.2, cfg.d - 2.0);
      warmAlcoveB.box(frontX - faceDir * 0.04, 1.48, cfg.z, 0.12, 2.05, winLen);
      glassB.box(frontX + faceDir * 0.06, 1.48, cfg.z, 0.06, 2.0, winLen);
      whiteB.box(frontX + faceDir * 0.12, 0.42, cfg.z, 0.34, 0.26, winLen + 0.36);
      whiteB.box(frontX + faceDir * 0.1, 2.54, cfg.z, 0.22, 0.16, winLen + 0.36);
      // Display window mullions
      for (const mz of [-winLen * 0.32, winLen * 0.32]) {
        whiteB.box(frontX + faceDir * 0.11, 1.48, cfg.z + mz, 0.08, 2.04, 0.08);
      }

      // Generic 3D goods silhouettes visible along showcase sill (crepes, clothes, accessories, cafe, photo)
      const gx = frontX + faceDir * 0.16;
      if (cfg.motif === 'crepe' || cfg.motif === 'sweets') {
        // Tiered crepe & sweets showcase silhouettes
        for (const oz of [-1.2, 0, 1.2]) {
          trimYellowB.cyl(gx, 0.86, cfg.z + oz, 0.16, 0.04, 0.44, 7);
          whiteB.ellipsoid(gx, 1.14, cfg.z + oz, 0.17, 0.14, 0.17, 6, 4);
          trimPinkB.ellipsoid(gx + faceDir * 0.04, 1.28, cfg.z + oz, 0.08, 0.08, 0.08, 6, 4);
        }
      } else if (cfg.motif === 'fashion' || cfg.motif === 'boutique') {
        // Stylized dress-form mannequin & folded garment stack silhouettes
        for (const oz of [-1.4, 1.4]) {
          darkB.cyl(gx, 0.72, cfg.z + oz, 0.04, 0.14, 0.44, 6);
          trimPinkB.cyl(gx, 1.28, cfg.z + oz, 0.16, 0.26, 0.72, 7);
          whiteB.ellipsoid(gx, 1.76, cfg.z + oz, 0.12, 0.14, 0.12, 6, 4);
        }
        trimMintB.box(gx, 0.78, cfg.z, 0.22, 0.42, 0.85);
        trimLilacB.box(gx, 1.14, cfg.z, 0.18, 0.24, 0.72);
      } else if (cfg.motif === 'ribbon' || cfg.motif === 'acc') {
        // Gift boxes, ribbon bows & accessory stands
        trimPinkB.box(gx, 0.84, cfg.z - 1.1, 0.24, 0.46, 0.46);
        trimMintB.box(gx, 0.78, cfg.z, 0.22, 0.36, 0.42);
        trimYellowB.box(gx, 0.88, cfg.z + 1.1, 0.24, 0.52, 0.44);
        trimLilacB.ellipsoid(gx, 1.25, cfg.z - 1.1, 0.16, 0.12, 0.22, 6, 4);
      } else if (cfg.motif === 'cafe') {
        // Parfait / berry latte cup silhouettes + dessert stand
        for (const oz of [-1.1, 0.2, 1.3]) {
          whiteB.cyl(gx, 0.92, cfg.z + oz, 0.14, 0.1, 0.46, 7);
          trimPinkB.ellipsoid(gx, 1.2, cfg.z + oz, 0.15, 0.11, 0.15, 6, 4);
        }
      } else if (cfg.motif === 'music') {
        // Vinyl sleeves & speaker silhouettes in showcase
        darkB.box(gx, 0.96, cfg.z - 1.2, 0.2, 0.7, 0.56);
        darkB.box(gx, 0.96, cfg.z + 1.2, 0.2, 0.7, 0.56);
        trimMintB.cyl(gx + faceDir * 0.04, 1.05, cfg.z, 0.28, 0.28, 0.08, 10, 0, 0, Math.PI / 2);
      }

      // Upper 2F (& 3F) windows + miniature Juliet balcony railings
      const floors = cfg.h >= 8.2 ? [4.75, 7.25] : [4.95];
      const winCols = cfg.d >= 7.5 ? [-2.3, 0, 2.3] : [-1.1, 1.1];
      floors.forEach((fy, fi) => {
        for (const wz of winCols) {
          // Skip center 2F window on hero shops where the main signboard sits
          if (cfg.isHero && fi === 0 && Math.abs(wz) < 1.5) continue;
          glassB.box(frontX + faceDir * 0.05, fy, cfg.z + wz, 0.08, 1.35, 1.18);
          whiteB.box(frontX + faceDir * 0.09, fy - 0.72, cfg.z + wz, 0.22, 0.12, 1.36);
          whiteB.box(frontX + faceDir * 0.09, fy + 0.72, cfg.z + wz, 0.18, 0.12, 1.36);
          // Juliet balcony railing on alternating upper bays
          if ((idx + fi) % 2 === 0) {
            tb.box(frontX + faceDir * 0.26, fy - 0.44, cfg.z + wz, 0.28, 0.08, 1.36);
            tb.box(frontX + faceDir * 0.36, fy - 0.58, cfg.z + wz - 0.55, 0.06, 0.32, 0.06);
            tb.box(frontX + faceDir * 0.36, fy - 0.58, cfg.z + wz + 0.55, 0.06, 0.32, 0.06);
          }
        }
      });

      // Vertical projecting sode-kanban sign layer on storefront corner (y = 4.6..6.7)
      addSodeSign(frontX + faceDir * 0.12, Math.min(cfg.h - 0.7, 5.45), cfg.z + (idx % 2 === 0 ? cfg.d * 0.38 : -cfg.d * 0.38), faceDir, idx, 2.05);
      // Secondary higher sode-kanban on taller 3-story buildings for authentic stacked Harajuku skyline
      if (cfg.h >= 7.4) {
        addSodeSign(frontX + faceDir * 0.12, cfg.h - 1.05, cfg.z + (idx % 2 === 0 ? -cfg.d * 0.36 : cfg.d * 0.36), faceDir, idx + 2, 1.75);
      }
    };

    // 1. All 6 Hero Harajuku Shops (exact preserved positions, colliders & motifs)
    HARAJUKU_SHOPS.forEach((sh, idx) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w * 0.5);
      addFacadeDetails({ ...sh, isHero: true }, idx);

      // Canvas storefront signboard (preserved unique shop title/sub, 1 mesh per hero shop = 6 draw calls)
      const sTex = makeSignTexture(sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signFg);
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(5.5, 1.48),
        new THREE.MeshBasicMaterial({ map: sTex })
      );
      signMesh.position.set(frontX + faceDir * 0.16, 4.7, sh.z);
      signMesh.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(signMesh);
      whiteB.box(frontX + faceDir * 0.09, 4.7, sh.z, 0.14, 1.62, 5.68);

      // Distinct shop-specific 3D rooftop / facade silhouette motif (merged into shared builders!)
      if (sh.motif === 'crepe') {
        trimYellowB.cyl(frontX + faceDir * 0.3, sh.h + 1.15, sh.z + 1.8, 0.65, 0.05, 1.7, 10);
        whiteB.ellipsoid(frontX + faceDir * 0.3, sh.h + 2.1, sh.z + 1.8, 0.68, 0.62, 0.68, 10, 7);
        trimPinkB.ellipsoid(frontX + faceDir * 0.36, sh.h + 2.7, sh.z + 1.8, 0.28, 0.26, 0.28, 8, 6);
      } else if (sh.motif === 'ribbon') {
        trimPinkB.ellipsoid(frontX + faceDir * 0.22, sh.h + 1.25, sh.z, 0.42, 0.42, 0.42, 8, 6);
        trimPinkB.cyl(frontX + faceDir * 0.22, sh.h + 1.28, sh.z - 0.98, 0.06, 0.72, 1.45, 7, Math.PI / 2, 0, 0);
        trimPinkB.cyl(frontX + faceDir * 0.22, sh.h + 1.28, sh.z + 0.98, 0.06, 0.72, 1.45, 7, -Math.PI / 2, 0, 0);
      } else if (sh.motif === 'photo') {
        for (const bz of [-1.8, 1.8]) {
          trimLilacB.box(frontX + faceDir * 0.48, 1.25, sh.z + bz, 0.92, 2.48, 1.84);
          trimPinkB.box(frontX + faceDir * 0.94, 1.18, sh.z + bz, 0.08, 2.02, 1.42);
        }
        trimLilacB.cyl(frontX + faceDir * 0.26, sh.h + 1.25, sh.z, 0.68, 0.68, 0.24, 12, 0, 0, Math.PI / 2);
        glassB.cyl(frontX + faceDir * 0.34, sh.h + 1.25, sh.z, 0.44, 0.44, 0.2, 10, 0, 0, Math.PI / 2);
      } else if (sh.motif === 'cafe') {
        darkB.cyl(frontX + faceDir * 1.05, 1.22, sh.z - 2.6, 0.06, 0.07, 2.44, 6);
        trimPinkB.cyl(frontX + faceDir * 1.05, 2.48, sh.z - 2.6, 0.08, 1.15, 0.52, 10);
      } else if (sh.motif === 'music') {
        darkB.cyl(frontX + faceDir * 0.26, sh.h + 1.38, sh.z, 1.0, 1.0, 0.16, 14, 0, 0, Math.PI / 2);
        trimMintB.cyl(frontX + faceDir * 0.28, sh.h + 1.38, sh.z, 0.36, 0.36, 0.2, 10, 0, 0, Math.PI / 2);
      } else if (sh.motif === 'fashion') {
        trimPinkB.ellipsoid(frontX + faceDir * 0.22, sh.h + 1.28, sh.z, 0.62, 0.72, 0.62, 6, 4);
      }

      // Preserved AABB collider covering the shop footprint + awning margin (leaves x in [-6.0, 6.0] clear!)
      boxColliders.push({
        minX: sh.x - sh.w / 2 - 0.65,
        maxX: sh.x + sh.w / 2 + 0.65,
        minZ: sh.z - sh.d / 2 - 0.55,
        maxZ: sh.z + sh.d / 2 + 0.55
      });
    });

    // 2. 8 Continuous Pastel 2-3 Story Infill Townhouses filling gaps along both sides of Takeshita-dori
    // Front walls align strictly at |x| = 7.0 (zero intrusion on NPCs, manga readers, lamps, planters!)
    const infillShops = [
      // West infill row (z=22.9 next to arch, z=9.1 mid-south, z=-5.0 mid-north, z=-19.2 north end)
      { side: 'west', x: -10.3, z: 22.9, w: 6.6, d: 4.8, h: 8.6, wallColor: 0xe0f2fe, trimColor: 0xff8fab, awningColor: 0x99f6e4, motif: 'sweets' },
      { side: 'west', x: -10.3, z: 9.1, w: 6.6, d: 4.8, h: 9.2, wallColor: 0xfef3c7, trimColor: 0xc084fc, awningColor: 0xffb3c6, motif: 'acc' },
      { side: 'west', x: -10.3, z: -5.0, w: 6.6, d: 4.6, h: 6.4, wallColor: 0xffdfe9, trimColor: 0x5eead4, awningColor: 0xfde68a, motif: 'boutique' },
      { side: 'west', x: -10.3, z: -19.2, w: 6.6, d: 5.0, h: 8.4, wallColor: 0xede9fe, trimColor: 0xfcd34d, awningColor: 0xffb3c6, motif: 'cafe' },
      // East infill row
      { side: 'east', x: 10.3, z: 22.9, w: 6.6, d: 4.8, h: 8.8, wallColor: 0xdff7ee, trimColor: 0xf472b6, awningColor: 0xfde68a, motif: 'boutique' },
      { side: 'east', x: 10.3, z: 9.1, w: 6.6, d: 4.8, h: 6.2, wallColor: 0xede9fe, trimColor: 0x7de2c6, awningColor: 0xfda4af, motif: 'sweets' },
      { side: 'east', x: 10.3, z: -5.0, w: 6.6, d: 4.6, h: 9.0, wallColor: 0xe0f2fe, trimColor: 0xfcd34d, awningColor: 0xd8b4fe, motif: 'acc' },
      { side: 'east', x: 10.3, z: -19.2, w: 6.6, d: 5.0, h: 7.4, wallColor: 0xffdfe9, trimColor: 0xc084fc, awningColor: 0x99f6e4, motif: 'cafe' }
    ];
    infillShops.forEach((inf, i) => {
      addFacadeDetails({ ...inf, isHero: false }, 6 + i);
      // Clean building-wall AABB strictly behind x = ±7.0 (keeps all street props & manga readers clear!)
      boxColliders.push({
        minX: inf.side === 'west' ? -13.9 : 6.95,
        maxX: inf.side === 'west' ? -6.95 : 13.9,
        minZ: inf.z - inf.d * 0.5,
        maxZ: inf.z + inf.d * 0.5
      });
    });

    // Commit merged Takeshita shop meshes (only ~15 draw calls for all 14 multi-story buildings!)
    addBuiltMesh(group, wallBuckets.pink, new THREE.MeshToonMaterial({ color: 0xffe4ec, gradientMap: grad }));
    addBuiltMesh(group, wallBuckets.mint, new THREE.MeshToonMaterial({ color: 0xe4faf2, gradientMap: grad }));
    addBuiltMesh(group, wallBuckets.lavender, new THREE.MeshToonMaterial({ color: 0xf1e7ff, gradientMap: grad }));
    addBuiltMesh(group, wallBuckets.butter, new THREE.MeshToonMaterial({ color: 0xfff8dc, gradientMap: grad }));
    addBuiltMesh(group, wallBuckets.sky, new THREE.MeshToonMaterial({ color: 0xe2f2fe, gradientMap: grad }));
    addBuiltMesh(group, wallBuckets.peach, new THREE.MeshToonMaterial({ color: 0xffede4, gradientMap: grad }));
    addBuiltMesh(group, trimPinkB, new THREE.MeshToonMaterial({ color: 0xf472b6, gradientMap: grad }));
    addBuiltMesh(group, trimMintB, new THREE.MeshToonMaterial({ color: 0x6ee7b7, gradientMap: grad }));
    addBuiltMesh(group, trimYellowB, new THREE.MeshToonMaterial({ color: 0xfcd34d, gradientMap: grad }));
    addBuiltMesh(group, trimLilacB, new THREE.MeshToonMaterial({ color: 0xc084fc, gradientMap: grad }));
    addBuiltMesh(group, whiteB, new THREE.MeshToonMaterial({ color: 0xfffdfd, gradientMap: grad }));
    addBuiltMesh(group, glassB, new THREE.MeshToonMaterial({ color: 0xcce4ff, gradientMap: grad }));
    addBuiltMesh(group, darkB, new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad }));
    addBuiltMesh(group, warmAlcoveB, new THREE.MeshBasicMaterial({ color: 0xfff4d9 }));
    addBuiltMesh(group, sodeB, new THREE.MeshBasicMaterial({ map: makeSodeKanbanTexture(), side: THREE.DoubleSide }));

    // 3. Instanced Split Noren Curtains (14 panels) & Angled Projecting Street Flags (16 flags)
    const norenPalette = [0xff8fab, 0x5eead4, 0xc084fc, 0xfcd34d, 0x93c5fd, 0xfda4af];
    const norenInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.46, 0.72),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
      14 // != 12
    );
    const norenZ = [17.8, 17.2, 16.6, 15.2, 3.4, 2.8, 2.2, 17.8, 17.2, 16.6, 3.4, 2.8, -11.4, -12.0];
    const norenSide = [-1, -1, -1, -1, -1, -1, -1, 1, 1, 1, 1, 1, 1, 1];
    for (let i = 0; i < 14; i++) {
      dummy.position.set(norenSide[i] * 6.84, 2.52, norenZ[i]);
      dummy.rotation.set(0, norenSide[i] < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      norenInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(norenPalette[i % norenPalette.length]);
      norenInst.setColorAt(i, colTmp);
    }
    norenInst.instanceMatrix.needsUpdate = true;
    if (norenInst.instanceColor) norenInst.instanceColor.needsUpdate = true;

    const flagInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.68, 0.92),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
      16 // != 12
    );
    const flagZ = [22.5, 16.0, 9.2, 2.0, -5.0, -12.0, -18.8, -21.2];
    let fi = 0;
    for (const side of [-1, 1]) {
      for (const fz of flagZ) {
        dummy.position.set(side * 6.32, 4.18, fz);
        dummy.rotation.set(0, 0, side * 0.14);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        flagInst.setMatrixAt(fi, dummy.matrix);
        colTmp.setHex(norenPalette[fi % norenPalette.length]);
        flagInst.setColorAt(fi, colTmp);
        fi++;
      }
    }
    flagInst.instanceMatrix.needsUpdate = true;
    if (flagInst.instanceColor) flagInst.instanceColor.needsUpdate = true;
    group.add(norenInst, flagInst);
  }

  // Orderly instanced alley streetlamps, overhead Harajuku banners/garlands, and wall-tucked planters.
  function buildAlleyFurniture(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // 1. 10 Vintage-Kawaii Twin-Globe Alley Streetlamps along x = ±6.1 (2 instanced draw calls!)
    const lampSpots = [
      [-6.1, 21.5], [6.1, 21.5], [-6.1, 9.2], [6.1, 9.2],
      [-6.1, -4.8], [6.1, -4.8], [-6.1, -18.5], [6.1, -18.5],
      [-5.6, 32.0], [5.6, 32.0]
    ];
    const lampPoleB = createGeoBuilder();
    lampPoleB.cyl(0, 0.35, 0, 0.16, 0.22, 0.7, 8);
    lampPoleB.cyl(0, 2.25, 0, 0.08, 0.11, 3.8, 8);
    lampPoleB.box(0, 4.05, 0, 0.14, 0.1, 0.92); // decorative twin cross-arm
    const poleInst = new THREE.InstancedMesh(
      lampPoleB.build(),
      new THREE.MeshToonMaterial({ color: 0xfff8fb, gradientMap: grad }),
      lampSpots.length // 10 (!= 12)
    );
    const globeInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.24, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
      lampSpots.length * 2 // 20 (!= 12)
    );
    lampSpots.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 0, lz);
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      for (let g = 0; g < 2; g++) {
        dummy.position.set(lx, 4.25, lz + (g === 0 ? -0.42 : 0.42));
        dummy.updateMatrix();
        globeInst.setMatrixAt(i * 2 + g, dummy.matrix);
      }
      colliders.push({ x: lx, z: lz, r: 0.42 });
    });
    poleInst.instanceMatrix.needsUpdate = true;
    globeInst.instanceMatrix.needsUpdate = true;
    group.add(poleInst, globeInst);

    // 2. Overhead Takeshita Street Banners (5 double-sided banners merged into 1 draw call!)
    const bannerZ = [19.5, 11.2, 2.2, -7.2, -16.5];
    const banB = createGeoBuilder();
    const wireB = createGeoBuilder();
    for (const bz of bannerZ) {
      wireB.box(0, 6.28, bz, 13.8, 0.06, 0.06);
      wireB.box(0, 5.22, bz, 13.8, 0.05, 0.05);
      // Center hanging banner panel (double-sided, clear above lane at y = 5.25..6.25)
      banB.quad([-2.6, 5.25, bz + 0.04], [2.6, 5.25, bz + 0.04], [2.6, 6.25, bz + 0.04], [-2.6, 6.25, bz + 0.04], 0, 0, 1, 1);
      banB.quad([2.6, 5.25, bz - 0.04], [-2.6, 5.25, bz - 0.04], [-2.6, 6.25, bz - 0.04], [2.6, 6.25, bz - 0.04], 0, 0, 1, 1);
    }
    addBuiltMesh(group, wireB, new THREE.MeshBasicMaterial({ color: 0xf4a7c1 }));
    addBuiltMesh(group, banB, new THREE.MeshBasicMaterial({ map: makeOverheadBannerTexture(), side: THREE.DoubleSide }));

    // 3. 36 Overhead Pastel Bunting Pennants & 30 Fairy String Bulbs across Takeshita-dori (2 draw calls!)
    const pennantColors = [0xff8fab, 0x8ee3c8, 0xfde047, 0xc084fc, 0x93c5fd, 0x4ade80];
    const pennantZ = [22.8, 15.6, 6.8, -2.5, -11.8, -20.5];
    const pennantInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.28, 0.56, 3),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      pennantZ.length * 6 // 36 (!= 12)
    );
    const bulbInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.1, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xfff6cc }),
      pennantZ.length * 5 // 30 (!= 12)
    );
    let pi = 0;
    let bi = 0;
    for (const pz of pennantZ) {
      for (let k = 0; k < 6; k++) {
        const px = -4.75 + k * 1.9;
        const sag = Math.sin(((k + 0.5) / 6) * Math.PI) * 0.48;
        dummy.position.set(px, 5.75 - sag, pz);
        dummy.rotation.set(Math.PI, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        pennantInst.setMatrixAt(pi, dummy.matrix);
        colTmp.setHex(pennantColors[pi % pennantColors.length]);
        pennantInst.setColorAt(pi, colTmp);
        pi++;
      }
      for (let k = 0; k < 5; k++) {
        const bx = -3.8 + k * 1.9;
        const sag = Math.sin(((k + 0.5) / 5) * Math.PI) * 0.45;
        dummy.position.set(bx, 5.95 - sag, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        bulbInst.setMatrixAt(bi++, dummy.matrix);
      }
    }
    pennantInst.instanceMatrix.needsUpdate = true;
    if (pennantInst.instanceColor) pennantInst.instanceColor.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    group.add(pennantInst, bulbInst);

    // 4. 8 Wall-tucked Pastel Planters (2 draw calls total, strictly outside walkable lane)
    const planterSpots = [
      [-6.5, 22.8], [6.5, 22.8], [-6.5, 8.2], [6.5, 8.2],
      [-6.5, -5.8], [6.5, -5.8], [-6.5, -19.5], [6.5, -19.5],
      // Cycle 359 (G3 edge props): south entry-plaza corners were empty cells
      [-19, 38], [19, 38]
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

  // Landmark 3: Omotesando Keyaki Boulevard (East flank x = +14.5..+35, z = -24..+39)
  // Wide tree-lined avenue with dual rows of distinct vase-shaped branching zelkova (keyaki) trees,
  // warm winter illumination twinkle hints in the canopy, median/sidewalk curbs, and low-rise
  // contemporary glass flagship pavilions deferring to the tree canopy (zero real brand names).
  function buildOmotesandoBoulevard(group, grad) {
    const dummy = new THREE.Object3D();

    // 1. Custom Vase-Shaped Branching Zelkova (Keyaki) Tree Geometry (NOT generic cones!)
    const zTrunkB = createGeoBuilder();
    // Tall clean gray-brown trunk rising to y=3.2m before splaying into graceful upward V-boughs
    zTrunkB.cyl(0, 1.65, 0, 0.24, 0.36, 3.3, 8);
    // 5 primary splayed vase-shaped boughs reaching outward & upward
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + 0.25;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      zTrunkB.cyl(ca * 0.72, 4.15, sa * 0.72, 0.1, 0.17, 2.55, 6, -sa * 0.56, 0, ca * 0.56);
      // Secondary outer crown twigs fanning higher
      zTrunkB.cyl(ca * 1.48, 5.45, sa * 1.48, 0.05, 0.09, 1.45, 5, -sa * 0.42, 0, ca * 0.42);
    }

    // Broad flat-topped arching vase canopy (high overhead y = 5.4..9.4m so street walks under canopy!)
    const zCanLowB = createGeoBuilder();
    zCanLowB.ellipsoid(0, 6.25, 0, 3.15, 1.35, 3.15, 9, 6);
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + 0.25;
      zCanLowB.ellipsoid(Math.cos(ang) * 1.95, 6.5, Math.sin(ang) * 1.95, 1.7, 1.05, 1.7, 7, 5);
    }
    const zCanHighB = createGeoBuilder();
    zCanHighB.ellipsoid(0, 7.65, 0, 2.85, 1.25, 2.85, 9, 6);
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + 0.6;
      zCanHighB.ellipsoid(Math.cos(ang) * 1.6, 7.55, Math.sin(ang) * 1.6, 1.45, 0.95, 1.45, 7, 5);
    }

    // 22 Keyaki Zelkova trees: dual symmetrical boulevard rows + south promenade framing
    const keyakiSpots = [
      // West Omotesando sidewalk row (x = 15.6)
      [15.6, -21, 1.04], [15.6, -13, 1.08], [15.6, -5, 1.05], [15.6, 3, 1.1],
      [15.6, 11, 1.06], [15.6, 19, 1.08], [15.6, 27, 1.04], [15.6, 35, 1.02],
      // East Omotesando sidewalk row (x = 24.4)
      [24.4, -21, 1.06], [24.4, -13, 1.05], [24.4, -5, 1.1], [24.4, 3, 1.04],
      [24.4, 11, 1.08], [24.4, 19, 1.05], [24.4, 27, 1.08], [24.4, 35, 1.02],
      // Central & South promenade accent keyaki trees (clear of portal & spawn)
      [11.2, 38.5, 0.96], [20.0, 39.5, 0.98], [-11.4, 38.5, 0.96], [-18.2, 34.5, 1.02],
      [24.4, -28, 1.02], [15.6, -28, 0.98]
    ];
    const kn = keyakiSpots.length; // 22 (!= 12)
    const keyakiTrunks = new THREE.InstancedMesh(
      zTrunkB.build(),
      new THREE.MeshToonMaterial({ color: 0x6b5c52, gradientMap: grad }),
      kn
    );
    const keyakiLow = new THREE.InstancedMesh(
      zCanLowB.build(),
      new THREE.MeshToonMaterial({ color: 0x457b4a, gradientMap: grad }),
      kn
    );
    const keyakiHigh = new THREE.InstancedMesh(
      zCanHighB.build(),
      new THREE.MeshToonMaterial({ color: 0x6ea55e, gradientMap: grad }),
      kn
    );
    // Warm champagne-gold winter illumination string light hints twinkling inside upper V-branches (1 draw call!)
    const illumInst = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe9a6 }),
      kn * 3 // 66 (!= 12)
    );

    keyakiSpots.forEach(([kx, kz, sc], i) => {
      const yaw = (i * 1.15) % (Math.PI * 2);
      dummy.position.set(kx, 0, kz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      keyakiTrunks.setMatrixAt(i, dummy.matrix);
      keyakiLow.setMatrixAt(i, dummy.matrix);
      keyakiHigh.setMatrixAt(i, dummy.matrix);

      // 3 warm illumination light clusters nestled in the spreading vase crown of each keyaki tree
      for (let l = 0; l < 3; l++) {
        const la = yaw + (l / 3) * Math.PI * 2;
        dummy.position.set(kx + Math.cos(la) * 1.55 * sc, (5.15 + (l % 2) * 0.55) * sc, kz + Math.sin(la) * 1.55 * sc);
        dummy.rotation.set(0, la, 0);
        dummy.scale.setScalar(1.0 + (l % 2) * 0.25);
        dummy.updateMatrix();
        illumInst.setMatrixAt(i * 3 + l, dummy.matrix);
      }

      if (kx >= PLAY_MIN_X - 1 && kx <= PLAY_MAX_X + 1 && kz >= PLAY_MIN_Z - 1 && kz <= PLAY_MAX_Z + 1) {
        colliders.push({ x: kx, z: kz, r: 0.72 * sc });
      }
    });
    keyakiTrunks.instanceMatrix.needsUpdate = true;
    keyakiLow.instanceMatrix.needsUpdate = true;
    keyakiHigh.instanceMatrix.needsUpdate = true;
    illumInst.instanceMatrix.needsUpdate = true;
    group.add(keyakiTrunks, keyakiLow, keyakiHigh, illumInst);

    // 2. Wide Boulevard Median Planting Bed & Sleek Pedestrian Bollards
    const medianB = createGeoBuilder();
    const curbB = createGeoBuilder();
    // Low granite-curbed central median strip running down the boulevard (x = 20.1, visually clear, low profile)
    curbB.box(20.1, 0.12, 7.0, 0.9, 0.24, 54.0);
    medianB.box(20.1, 0.28, 7.0, 0.62, 0.22, 52.8);
    // Raised sidewalk edge granite curbs flanking both zelkova rows
    curbB.box(17.35, 0.08, 7.0, 0.28, 0.16, 62.0);
    curbB.box(22.75, 0.08, 7.0, 0.28, 0.16, 62.0);
    addBuiltMesh(group, curbB, new THREE.MeshToonMaterial({ color: 0xb8b5ae, gradientMap: grad }));
    addBuiltMesh(group, medianB, new THREE.MeshToonMaterial({ color: 0x4e7c51, gradientMap: grad }));

    // 16 sleek charcoal architectural bollards along Omotesando sidewalk edge (1 draw call)
    const bollardInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.78, 8),
      new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad }),
      16 // != 12
    );
    let bi = 0;
    for (const bx of [17.15, 22.95]) {
      for (let k = 0; k < 8; k++) {
        dummy.position.set(bx, 0.39, -19 + k * 7.6);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        bollardInst.setMatrixAt(bi++, dummy.matrix);
      }
    }
    bollardInst.instanceMatrix.needsUpdate = true;
    group.add(bollardInst);

    // 3. Low-Rise Modernist Glass Flagship Pavilions along East Side (x = 27.6..34.8, deferring to keyaki canopy!)
    // Deliberately height 6.0..7.6m (< 9.5m zelkova crowns), generic contemporary Tokyo architecture.
    const stoneFlagB = createGeoBuilder();
    const glassFlagB = createGeoBuilder();
    const louverFlagB = createGeoBuilder();
    const steelFlagB = createGeoBuilder();

    const flagships = [
      { z: 30.0, d: 10.5, h: 6.4, style: 'gallery' },
      { z: 17.5, d: 11.2, h: 7.2, style: 'louver' },
      { z: 4.5, d: 11.8, h: 6.8, style: 'cantilever' },
      { z: -8.5, d: 11.2, h: 7.4, style: 'gallery' },
      { z: -21.0, d: 10.4, h: 6.2, style: 'louver' }
    ];
    for (const fl of flagships) {
      const fx = 31.2;
      const fw = 6.8;
      const frontX = fx - fw * 0.5; // x = 27.8 facing West toward Omotesando!
      // Architectural limestone/concrete core + slim recessed cornice
      stoneFlagB.box(fx, fl.h * 0.5, fl.z, fw, fl.h, fl.d);
      steelFlagB.box(fx - 0.1, fl.h + 0.16, fl.z, fw + 0.25, 0.32, fl.d + 0.2);
      // Full-height minimalist curtain-wall glass facade facing Omotesando
      glassFlagB.box(frontX - 0.04, fl.h * 0.48, fl.z, 0.14, fl.h - 0.7, fl.d - 1.0);
      // Slender dark-steel entrance canopy
      steelFlagB.box(frontX - 0.65, 3.15, fl.z, 1.25, 0.12, fl.d * 0.46);
      if (fl.style === 'louver') {
        // Contemporary vertical hinoki/cedar architectural timber louver fins across upper glass
        const finCount = 7;
        for (let k = 0; k < finCount; k++) {
          const lz = fl.z - (fl.d - 1.6) * 0.5 + (k / (finCount - 1)) * (fl.d - 1.6);
          louverFlagB.box(frontX - 0.22, fl.h * 0.66, lz, 0.28, fl.h * 0.56, 0.14);
        }
      } else if (fl.style === 'cantilever') {
        // Sculpted cantilevered upper stone gallery volume + terrace railing
        stoneFlagB.box(frontX - 0.35, fl.h - 1.4, fl.z, 1.1, 2.2, fl.d - 1.8);
        glassFlagB.box(frontX - 0.92, fl.h - 1.4, fl.z, 0.12, 1.6, fl.d - 2.6);
      } else {
        // Minimalist framed stone portal pillars & warm illuminated gallery reveal
        stoneFlagB.box(frontX - 0.18, fl.h * 0.5, fl.z - fl.d * 0.46, 0.45, fl.h, 0.6);
        stoneFlagB.box(frontX - 0.18, fl.h * 0.5, fl.z + fl.d * 0.46, 0.45, fl.h, 0.6);
        louverFlagB.box(frontX - 0.14, 0.18, fl.z, 0.5, 0.36, fl.d - 0.4);
      }
    }

    addBuiltMesh(group, stoneFlagB, new THREE.MeshToonMaterial({ color: 0xebe8e1, gradientMap: grad }));
    addBuiltMesh(group, glassFlagB, new THREE.MeshBasicMaterial({ map: makeFlagshipGlassTexture() }));
    addBuiltMesh(group, louverFlagB, new THREE.MeshToonMaterial({ color: 0xc29868, gradientMap: grad }));
    addBuiltMesh(group, steelFlagB, new THREE.MeshToonMaterial({ color: 0x2b3340, gradientMap: grad }));
  }


  // Cycle 370 (user feedback): Harajuku was far smaller than Shibuya
  // (playable x -26..24). Cat Street east expansion: a back-street
  // district behind the Omotesando flagships (lane x 38..46,
  // z -32..40), entered from the south promenade and the north gap.
  // Pastel shopfront rows both sides, cafe terraces, lamps, benches,
  // planters and street trees — merged builders + instancing keep
  // the added draw calls in single digits per pool.
  function buildCatStreet(group, grad) {
    const dummy = new THREE.Object3D();
    const wallPink = createGeoBuilder();
    const wallMint = createGeoBuilder();
    const wallButter = createGeoBuilder();
    const wallLav = createGeoBuilder();
    const trimB = createGeoBuilder();
    const whiteB = createGeoBuilder();
    const glassB = createGeoBuilder();
    const darkB = createGeoBuilder();
    const greenB = createGeoBuilder();
    const walls = [wallPink, wallMint, wallButter, wallLav];

    // Shopfront rows: west row faces east (+x), east row faces west.
    const rows = [];
    for (let i = 0; i < 7; i++) rows.push({ x: 34.5, z: 30 - i * 10, face: 1, h: 6.2 + (i % 3) * 0.9 });
    for (let i = 0; i < 7; i++) rows.push({ x: 49.5, z: 25 - i * 10, face: -1, h: 6.6 + ((i + 1) % 3) * 0.8 });
    rows.forEach((r, idx) => {
      const wb = walls[idx % walls.length];
      const frontX = r.x + r.face * 3.4;
      wb.box(r.x, r.h * 0.5, r.z, 6.8, r.h, 9.2);
      trimB.box(r.x, r.h + 0.22, r.z, 7.0, 0.44, 9.4);
      whiteB.box(frontX + r.face * 0.05, 3.4, r.z, 0.16, 0.2, 9.0);
      // Ground-floor display glass + door
      glassB.box(frontX + r.face * 0.06, 1.5, r.z - 1.6, 0.12, 2.7, 4.6);
      darkB.box(frontX + r.face * 0.06, 1.35, r.z + 2.2, 0.12, 2.7, 1.5);
      // Awning
      trimB.box(frontX + r.face * 0.75, 3.05, r.z - 1.2, 1.6, 0.12, 6.4, 0, 0, r.face * -0.22);
      // Upper windows
      for (const wy of [4.6, 6.0]) {
        if (wy > r.h - 0.8) continue;
        for (const wz of [-2.8, 0, 2.8]) {
          glassB.box(frontX + r.face * 0.06, wy, r.z + wz, 0.12, 1.1, 1.5);
          whiteB.box(frontX + r.face * 0.03, wy - 0.62, r.z + wz, 0.1, 0.12, 1.7);
        }
      }
      boxColliders.push({ minX: r.x - 3.4, maxX: r.x + 3.4, minZ: r.z - 4.6, maxZ: r.z + 4.6 });
    });

    // Cafe terraces + benches + planters along the lane
    const terraceSpots = [[37.2, 18], [46.8, 12], [37.2, -2], [46.8, -14], [37.2, -20], [46.8, 28]];
    for (const [tx, tz] of terraceSpots) {
      whiteB.cyl(tx, 0.72, tz, 0.85, 0.85, 0.08, 12);
      darkB.cyl(tx, 0.36, tz, 0.07, 0.07, 0.72, 6);
      trimB.cyl(tx, 2.15, tz, 0.12, 1.55, 0.5, 10);
      darkB.cyl(tx, 1.35, tz, 0.05, 0.05, 1.7, 6);
      for (const a of [0.6, 2.7, 4.8]) {
        const cx = tx + Math.cos(a) * 1.25, cz = tz + Math.sin(a) * 1.25;
        whiteB.box(cx, 0.46, cz, 0.46, 0.08, 0.46);
        darkB.box(cx, 0.23, cz, 0.4, 0.46, 0.4);
      }
      colliders.push({ x: tx, z: tz, r: 0.95 });
    }
    const benchSpots = [[38.6, 24], [45.4, 2], [38.6, -12], [45.4, -24], [42, 37.5]];
    for (const [bx, bz] of benchSpots) {
      const along = bx === 42;
      whiteB.box(bx, 0.48, bz, along ? 2.2 : 0.55, 0.1, along ? 0.55 : 2.2);
      whiteB.box(bx + (along ? 0 : (bx < 42 ? -0.28 : 0.28)), 0.85, bz + (along ? 0.28 : 0),
        along ? 2.2 : 0.1, 0.65, along ? 0.1 : 2.2);
      darkB.box(bx, 0.24, bz, along ? 1.9 : 0.45, 0.48, along ? 0.45 : 1.9);
      colliders.push({ x: bx, z: bz, r: 0.8 });
    }
    const planterSpots = [];
    for (let i = 0; i < 8; i++) { planterSpots.push([38.4, 32 - i * 9]); planterSpots.push([45.6, 27 - i * 9]); }
    for (const [px, pz] of planterSpots) {
      trimB.box(px, 0.32, pz, 0.9, 0.64, 0.9);
      greenB.ellipsoid(px, 0.95, pz, 0.55, 0.45, 0.55, 8, 6);
      colliders.push({ x: px, z: pz, r: 0.62 });
    }

    addBuiltMesh(group, wallPink, new THREE.MeshToonMaterial({ color: 0xffdfe9, gradientMap: grad }));
    addBuiltMesh(group, wallMint, new THREE.MeshToonMaterial({ color: 0xdff7ee, gradientMap: grad }));
    addBuiltMesh(group, wallButter, new THREE.MeshToonMaterial({ color: 0xfef3c7, gradientMap: grad }));
    addBuiltMesh(group, wallLav, new THREE.MeshToonMaterial({ color: 0xede9fe, gradientMap: grad }));
    addBuiltMesh(group, trimB, new THREE.MeshToonMaterial({ color: 0xff8fab, gradientMap: grad }));
    addBuiltMesh(group, whiteB, new THREE.MeshToonMaterial({ color: 0xfffdf7, gradientMap: grad }));
    addBuiltMesh(group, glassB, new THREE.MeshBasicMaterial({ color: 0xbfe8f5 }));
    addBuiltMesh(group, darkB, new THREE.MeshToonMaterial({ color: 0x334155, gradientMap: grad }));
    addBuiltMesh(group, greenB, new THREE.MeshToonMaterial({ color: 0x52b788, gradientMap: grad }));

    // Street trees + lamps (instanced)
    const treeSpots = [];
    for (let i = 0; i < 6; i++) { treeSpots.push([38.2, 28 - i * 11]); treeSpots.push([45.8, 22 - i * 11]); }
    const trunkB = createGeoBuilder();
    trunkB.cyl(0, 1.4, 0, 0.16, 0.24, 2.8, 7);
    const canopyB = createGeoBuilder();
    canopyB.ellipsoid(0, 3.9, 0, 1.7, 1.25, 1.7, 9, 6);
    canopyB.ellipsoid(0.9, 3.3, 0.4, 1.0, 0.8, 1.0, 7, 5);
    const trunks = new THREE.InstancedMesh(trunkB.build(),
      new THREE.MeshToonMaterial({ color: 0x6b5c52, gradientMap: grad }), treeSpots.length);
    const canopies = new THREE.InstancedMesh(canopyB.build(),
      new THREE.MeshToonMaterial({ color: 0x6ea55e, gradientMap: grad }), treeSpots.length);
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
    for (let i = 0; i < 7; i++) { lampSpots.push([38.8, 33 - i * 10]); lampSpots.push([45.2, 28 - i * 10]); }
    const poleB = createGeoBuilder();
    poleB.cyl(0, 1.9, 0, 0.06, 0.08, 3.8, 6);
    const poles = new THREE.InstancedMesh(poleB.build(),
      new THREE.MeshToonMaterial({ color: 0x475569, gradientMap: grad }), lampSpots.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff2c4 }), lampSpots.length);
    lampSpots.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 0, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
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

    // Shop signs for the three lesson spots + street name arch sign
    const signs = [
      { x: 38.05, z: 8, ry: Math.PI / 2, title: '古着屋モモ', sub: 'VINTAGE · キャットストリート', bg: '#fff7ed', fg: '#9a3412' },
      { x: 45.95, z: -6, ry: -Math.PI / 2, title: '猫カフェゆき', sub: 'CAT CAFE', bg: '#fdf2f8', fg: '#be185d' },
      { x: 42, z: 35.5, ry: 0, title: 'キャットストリート', sub: 'CAT STREET · 裏原宿', bg: '#ecfdf5', fg: '#047857' }
    ];
    for (const sg of signs) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 1.15),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(sg.title, sg.sub, sg.bg, sg.fg, '#ff8fab'), side: THREE.DoubleSide })
      );
      mesh.position.set(sg.x, 3.9, sg.z);
      mesh.rotation.y = sg.ry;
      group.add(mesh);
    }
  }

  // Shared NPC, cosplay pedestrian & manga reader geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
      shadowPlane: new THREE.PlaneGeometry(1, 1),
      leg: new THREE.CylinderGeometry(0.09, 0.1, 0.66, 7),
      seatedLeg: new THREE.BoxGeometry(0.14, 0.14, 0.48),
      torso: new THREE.CylinderGeometry(0.25, 0.33, 0.8, 9),
      dress: new THREE.ConeGeometry(0.46, 0.86, 10),
      apron: new THREE.BoxGeometry(0.36, 0.56, 0.08),
      cape: new THREE.BoxGeometry(0.54, 0.72, 0.07),
      arm: new THREE.CapsuleGeometry(0.08, 0.3, 4, 6),
      head: new THREE.SphereGeometry(0.29, 10, 8),
      hair: new THREE.SphereGeometry(0.315, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      twintail: new THREE.SphereGeometry(0.14, 7, 6),
      catEar: new THREE.ConeGeometry(0.09, 0.2, 4),
      headband: new THREE.TorusGeometry(0.27, 0.035, 6, 14, Math.PI),
      bowWing: new THREE.ConeGeometry(0.12, 0.22, 4),
      cap: new THREE.CylinderGeometry(0.24, 0.29, 0.14, 10),
      glasses: new THREE.BoxGeometry(0.38, 0.1, 0.08),
      bookCover: new THREE.BoxGeometry(0.46, 0.04, 0.32),
      bookPage: new THREE.BoxGeometry(0.21, 0.025, 0.29),
      pageLeaf: new THREE.PlaneGeometry(0.2, 0.28),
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
    setInstPart(npcInst.leg, i * 2, n.x, 0, n.z, yaw, -0.12, 0.33, 0, 0, 0, 0);
    setInstPart(npcInst.leg, i * 2 + 1, n.x, 0, n.z, yaw, 0.12, 0.33, 0, 0, 0, 0);
    setInstPart(npcInst.torso, i, n.x, bodyY, n.z, yaw, 0, 0, 0, 0, 0, 0);
    setInstPart(npcInst.torsoOut, i, n.x, bodyY, n.z, yaw, 0, 0, 0, 0, 0, 0, 1.06, 1.06, 1.06);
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
    setInstPart(npcInst.gem, i, n.x, 0, n.z, 0, 0, gemY, 0, 0, gemRy, 0);
  }

  // Cycle 331: Batch all 7 Harajuku NPCs (including toon outlines, hats, rings, gems) into 12 InstancedMeshes!
  function buildHarajukuNpcs(group, grad) {
    const G = getCharGeo();
    const nN = HARAJUKU_NPCS.length; // 7 (!= 12)
    const mCounts = Toon.monsterNpcPoolCounts ? Toon.monsterNpcPoolCounts(HARAJUKU_NPCS) : { leg: 0, torso: 0, arm: 0, hair: 0 }; // cycle 487
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const skinMat = Toon.toonMat(0xffe1c6);
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x2d2424, side: THREE.BackSide });
    const shadowMat = Toon.makeContactShadow(0.65, 0.65).material;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
    const gemMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glassesMat = Toon.toonMat(0x2d2424);

    let capCount = 0;
    let glassesCount = 0;
    npcs = HARAJUKU_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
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
        phase: idx * 1.17,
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
    const nTorso = new THREE.InstancedMesh(G.torso, whiteToon, (nN) + mCounts.torso);
    const nTorsoOut = new THREE.InstancedMesh(G.torso, outlineMat, nN);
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
      arm: nArm, head: nHead, headOut: nHeadOut, hair: nHair,
      cap: nCap, glasses: nGlasses, ring: nRing, gem: nGem
    };
    if (Toon.assignMonsterNpcParts) Toon.assignMonsterNpcParts(npcs, npcInst, mCounts, THREE.Color); // cycle 487

    const colTmp = new THREE.Color();
    npcs.forEach((n, i) => {
      setInstPart(nShadow, i, n.x, 0, n.z, 0, 0, 0.04, 0, -Math.PI / 2, 0, 0, 1.3, 1.3, 1);
      setInstPart(nRing, i, n.x, 0, n.z, 0, 0, 0.06, 0, -Math.PI / 2, 0, 0);

      colTmp.setHex(n.pantsColor || 0x475569);
      nLeg.setColorAt(i * 2, colTmp);
      nLeg.setColorAt(i * 2 + 1, colTmp);

      colTmp.setHex(n.outfit || 0xff8fab);
      nTorso.setColorAt(i, colTmp);
      nArm.setColorAt(i * 2, colTmp);
      nArm.setColorAt(i * 2 + 1, colTmp);

      colTmp.setHex(n.hair || 0x3d2c2e);
      nHair.setColorAt(i, colTmp);

      if (n.capSlot >= 0 && nCap) {
        colTmp.setHex(n.hat === 'beret' ? 0xf472b6 : 0x334155);
        nCap.setColorAt(n.capSlot, colTmp);
      }

      const ringColor = n.done ? 0x5f9e6e : (n.grade === 'C' ? 0xf472b6 : 0xe9b44c);
      colTmp.setHex(ringColor);
      nRing.setColorAt(i, colTmp);
      nGem.setColorAt(i, colTmp);

      syncNpcPose(n, i, n.yaw || 0, 1.02, 0, -0.14, 2.65, 0);
    });

    nShadow.instanceMatrix.needsUpdate = true;
    nRing.instanceMatrix.needsUpdate = true;
    nLeg.instanceMatrix.needsUpdate = true;
    nTorso.instanceMatrix.needsUpdate = true;
    nTorsoOut.instanceMatrix.needsUpdate = true;
    nArm.instanceMatrix.needsUpdate = true;
    nHead.instanceMatrix.needsUpdate = true;
    nHeadOut.instanceMatrix.needsUpdate = true;
    nHair.instanceMatrix.needsUpdate = true;
    nGem.instanceMatrix.needsUpdate = true;
    if (nCap) nCap.instanceMatrix.needsUpdate = true;
    if (nGlasses) nGlasses.instanceMatrix.needsUpdate = true;
    if (nLeg.instanceColor) nLeg.instanceColor.needsUpdate = true;
    if (nTorso.instanceColor) nTorso.instanceColor.needsUpdate = true;
    if (nArm.instanceColor) nArm.instanceColor.needsUpdate = true;
    if (nHair.instanceColor) nHair.instanceColor.needsUpdate = true;
    if (nCap && nCap.instanceColor) nCap.instanceColor.needsUpdate = true;
    if (nRing.instanceColor) nRing.instanceColor.needsUpdate = true;
    if (nGem.instanceColor) nGem.instanceColor.needsUpdate = true;

    group.add(nShadow, nLeg, nTorso, nTorsoOut, nArm, nHead, nHeadOut, nHair, nRing, nGem);
    if (nCap) group.add(nCap);
    if (nGlasses) group.add(nGlasses);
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
    if (p.dressSlot >= 0 && pedInst.dress) {
      setInstPart(pedInst.dress, p.dressSlot, p.x, by, p.z, yaw, 0, 0.98, 0, 0, 0, 0);
    } else if (p.torsoSlot >= 0 && pedInst.torso) {
      setInstPart(pedInst.torso, p.torsoSlot, p.x, by, p.z, yaw, 0, 1.02, 0, 0, 0, 0);
    }
    setInstPart(pedInst.head, i, p.x, by, p.z, yaw, 0, 1.66, 0, pose.headX, pose.headY, 0);
    setInstPart(pedInst.hair, i, p.x, by, p.z, yaw, 0, 1.7, 0, pose.headX, pose.headY, 0);
    if (p.cosplay === 'maid') {
      if (pedInst.apron) setInstPart(pedInst.apron, p.apronSlot, p.x, by, p.z, yaw, 0, 0.92, 0.27, 0, 0, 0);
      if (pedInst.catEar) {
        setInstPart(pedInst.catEar, p.catEarSlot, p.x, by, p.z, yaw, -0.16, 1.98, 0.02, 0, 0, 0.24);
        setInstPart(pedInst.catEar, p.catEarSlot + 1, p.x, by, p.z, yaw, 0.16, 1.98, 0.02, 0, 0, -0.24);
      }
    } else if (p.cosplay === 'idol') {
      if (pedInst.headband) setInstPart(pedInst.headband, p.headbandSlot, p.x, by, p.z, yaw, 0, 1.74, 0.02, 0, 0, 0);
      if (pedInst.twintail) {
        setInstPart(pedInst.twintail, p.twintailSlot, p.x, by, p.z, yaw, -0.34, 1.68, -0.06, 0, 0, 0);
        setInstPart(pedInst.twintail, p.twintailSlot + 1, p.x, by, p.z, yaw, 0.34, 1.68, -0.06, 0, 0, 0);
      }
    } else if (p.cosplay === 'lolita') {
      if (pedInst.bowWing) {
        setInstPart(pedInst.bowWing, p.bowSlot, p.x, by, p.z, yaw, -0.14, 1.99, 0.04, 0, 0, Math.PI / 2);
        setInstPart(pedInst.bowWing, p.bowSlot + 1, p.x, by, p.z, yaw, 0.14, 1.99, 0.04, 0, 0, -Math.PI / 2);
      }
      if (pedInst.apron) setInstPart(pedInst.apron, p.apronSlot, p.x, by, p.z, yaw, 0, 0.98, 0.26, 0, 0, 0, 0.75, 0.65, 1);
    } else if (p.cosplay === 'hero') {
      if (pedInst.cape) setInstPart(pedInst.cape, p.capeSlot, p.x, by, p.z, yaw, 0, 1.04, -0.32, 0.22, 0, 0);
      if (pedInst.headband) setInstPart(pedInst.headband, p.headbandSlot, p.x, by, p.z, yaw, 0, 1.76, 0.04, 0, 0, 0);
    }
    if (pedInst.arm) {
      setInstPart(pedInst.arm, i * 2, p.x, by, p.z, yaw, -0.34, 1.08, 0, pose.armLx, 0, pose.armLz);
      setInstPart(pedInst.arm, i * 2 + 1, p.x, by, p.z, yaw, 0.34, 1.08, 0, pose.armRx, 0, pose.armRz);
    }
  }

  // Cycle 331: Batch all 11 strolling Harajuku pedestrians (4 cosplay + 6 fashion) into 12 InstancedMeshes!

  // Cycle 374: Polyfork free GLB props in the village (user feedback:
  // apply Polyfork more widely). GLB only, CC BY 4.0 / Polyfork license;
  // credits in game/assets/models/POLYFORK-CREDITS.md + in-game credits.
  // Async mount via ShibuyaAssets; failure keeps the procedural scene.
  // glbDraws (prims x mounts) counted in stats for the <=150 budget.
  const POLYFORK_VILLAGE_PROPS = Object.freeze([
      { file: 'pf_cafe-table', src: 'cafe-table-set-1868d1', bytes: 63772, tris: 540, prims: 2, r: 0.9,
        mounts: [{ x: 44.5, z: 28, scale: 1, rotY: 0.4 }, { x: 39.5, z: -24, scale: 1, rotY: -0.6 }, { x: -5.3, z: 18.8, scale: 0.9, rotY: 0.25 }] },
      { file: 'pf_vending-machine', src: 'vending-machine-471c29', bytes: 81448, tris: 692, prims: 2, r: 0.7,
        mounts: [{ x: 44.8, z: 2, scale: 1, rotY: -1.57 }] },
      // Cycle 379: Polyfork stone lanterns flanking the Meiji dungeon
      // entrance (existing GLB, CC BY credit in credits, prims 1 each).
      { file: 'pf_stone-lantern', src: 'stone-lantern-d56d0a', bytes: 61864, tris: 528, prims: 1, r: 0.45,
        mounts: [{ x: -12, z: -24.2, scale: 1, rotY: 0.3 }, { x: -12, z: -19.8, scale: 1, rotY: -0.3 }] },
      // Cycle 446: Harajuku had 6 mounts and only 2 draws of headroom
      // (148/150). Two 1-prim mounts of already-credited GLBs dress the
      // Cat Street lane edges (bench west, cherry tree east), clear of
      // the stroller routes (x 40.2/41.6/43.8/44.6) and connectors
      // (z 38.5/-30.5).
      { file: 'pf_park-bench', src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, r: 0.8,
        mounts: [{ x: 38.6, z: 14, scale: 1, rotY: Math.PI / 2 }] },
      { file: 'pf_cherry-tree', src: 'cherry-blossom-tree-3f7ab7', bytes: 72332, tris: 619, prims: 1, r: 0.8,
        mounts: [{ x: 46.3, z: -14, scale: 1, rotY: 0.8 }] }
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
    // 4 vivid cosplay pedestrians walking Takeshita alley + 6 regular Harajuku fashion pedestrians
    const routes = [
      // Cosplay 1: Cat-ear Maid (magenta wig, black dress + white apron, cat-ear headband)
      {
        ax: -2.3, az: 22, bx: -2.3, bz: -18,
        outfit: 0x1f2937, hair: 0xf472b6, speed: 1.48,
        cosplay: 'maid', propColor: 0xfff8fb, accentColor: 0xf472b6
      },
      // Cosplay 2: Neon Idol (electric cyan twin-tail wig, lavender flared dress, star headband)
      {
        ax: 2.3, az: -17, bx: 2.3, bz: 21,
        outfit: 0xc084fc, hair: 0x38bdf8, speed: 1.52,
        cosplay: 'idol', propColor: 0xfde047, accentColor: 0x38bdf8
      },
      // Cosplay 3: Gothic Lolita (vivid violet wig, crimson flared dress, giant bow headband)
      {
        ax: -1.1, az: -13, bx: -1.1, bz: 19,
        outfit: 0x9f1239, hair: 0x9b66e8, speed: 1.42,
        cosplay: 'lolita', propColor: 0xff8fab, accentColor: 0xfef2f2
      },
      // Cosplay 4: Anime Hero (emerald spiky wig, royal tunic + crimson cape, headband)
      {
        ax: 1.4, az: 18, bx: 1.4, bz: -15,
        outfit: 0x2563eb, hair: 0x34d399, speed: 1.58,
        cosplay: 'hero', propColor: 0xef4444, accentColor: 0xfacc15
      },
      // 6 Regular Harajuku fashion pedestrians (including shrine approach stroller)
      { ax: -3.2, az: 14, bx: -3.2, bz: -14, outfit: 0x93c5fd, hair: 0x1e293b, speed: 1.35 },
      { ax: 3.1, az: -8, bx: 3.1, bz: 17, outfit: 0xfda4af, hair: 0x5c3a21, speed: 1.4 },
      { ax: -1.8, az: -23, bx: -5.8, bz: -36, outfit: 0xa7f3d0, hair: 0x2d2424, speed: 1.2 },
      { ax: -4.2, az: 31, bx: 4.2, bz: 31, outfit: 0xf9a8d4, hair: 0x6b4226, speed: 1.3 },
      { ax: -9.2, az: -39, bx: -1.6, bz: -39, outfit: 0xfde047, hair: 0x4b3621, speed: 1.1 },
      { ax: 0.4, az: 24, bx: 0.4, bz: -19, outfit: 0x8ee3c8, hair: 0x7c4a2d, speed: 1.45 },
      // Cycle 348 (G3 edge life): Omotesando west sidewalk stroller (x=16.4, clear of keyaki row x=15.6)
      { ax: 16.4, az: 26, bx: 16.4, bz: -18, outfit: 0xf59e0b, hair: 0x292524, speed: 1.28 },
      // Cycle 370: Cat Street strollers (east expansion)
      { ax: 40.2, az: 36, bx: 40.2, bz: -28, outfit: 0xf472b6, hair: 0x292524, speed: 1.32 },
      { ax: 43.8, az: -27, bx: 43.8, bz: 35, outfit: 0x38bdf8, hair: 0x5c3a21, speed: 1.4 },
      { ax: 41.6, az: 20, bx: 41.6, bz: -14, outfit: 0xa78bfa, hair: 0x111827, speed: 1.25 },
      { ax: 44.6, az: 30, bx: 44.6, bz: -20, outfit: 0xfacc15, hair: 0x7c4a2d, speed: 1.36 },
      { ax: 26, az: 38.5, bx: 46, bz: 38.5, outfit: 0x34d399, hair: 0x2d2424, speed: 1.3 },
      { ax: 46, az: -30.5, bx: 26, bz: -30.5, outfit: 0xfb7185, hair: 0x4b3621, speed: 1.28 },
      // Cycle 412 (G2/G3): Meiji Jingu pilgrims. Measured ped-route
      // distance to shrine landmarks: haiden 13.0m, omikuji 12.1m,
      // dungeon entrance 10.0m -- the sando/courtyard was the emptiest
      // walked path left after cycle 411. Lanes stay clear of the
      // barrel boxes (east x 0.4..2.8 z -37.5..-32.1, west x -14.1..-11.7
      // z -35.8..-31.4), haiden box (z <= -52.4) and ema/omikuji colliders.
      { ax: -7.8, az: -34, bx: -7.8, bz: -50, outfit: 0x7c3aed, hair: 0x1e293b, speed: 1.05 },
      { ax: -4.2, az: -50, bx: -4.2, bz: -35, outfit: 0x0ea5e9, hair: 0x5c3a21, speed: 1.12 },
      { ax: 1.5, az: -40, bx: 1.5, bz: -48, outfit: 0xf97316, hair: 0x292524, speed: 1.0 },
      { ax: -9.5, az: -16, bx: -9.5, bz: -28, outfit: 0x65a30d, hair: 0x2d2424, speed: 1.18 },
      // Cycle 528 (G2/G3): Harajuku now had the fewest village
      // pedestrians (21 vs 23-25 elsewhere). Measured nearest-route
      // distance: Omotesando east sidewalk 9.1m along its whole
      // length (only the west sidewalk had a stroller), south station
      // promenade west 12.8-15.8m and mid-east 10.3m, shrine
      // courtyard west 8.2m, Omotesando north end 7.0m. Six lanes
      // reuse the instanced pools, so draw calls are unchanged.
      // East lanes run between the keyaki row (x 24.4) and the
      // flagship fronts (x 27.8); south lanes clear the accent
      // keyaki trees; the courtyard lane clears the temizuya and
      // west barrel box.
      { ax: 26.2, az: -24, bx: 26.2, bz: 4, outfit: 0xec4899, hair: 0x1e293b, speed: 1.34 },
      { ax: 26.2, az: 34, bx: 26.2, bz: 6, outfit: 0x06b6d4, hair: 0x451a03, speed: 1.28 },
      { ax: -20, az: 36.5, bx: -6, bz: 36.5, outfit: 0xf59e0b, hair: 0x292524, speed: 1.22 },
      { ax: 6, az: 36.8, bx: 24, bz: 36.8, outfit: 0x8b5cf6, hair: 0x111827, speed: 1.3 },
      { ax: -10.8, az: -36, bx: -10.8, bz: -51, outfit: 0x0f766e, hair: 0x334155, speed: 1.08 },
      { ax: 16.6, az: -15, bx: 16.6, bz: -27, outfit: 0xdb2777, hair: 0x5c3a21, speed: 1.26 },
      // Cycle 534 (G2/G3): Harajuku again had the fewest village
      // pedestrians (27 vs 29-31 elsewhere). Measured nearest-route
      // distance: shrine courtyard east edge 5.1m and west edge
      // 5.4m, south promenade north-west edge 6.0m and south-west
      // edge 5.0m, Cat Street connector far edges 2.7m. Six lanes
      // reuse the instanced pools, so draw calls are unchanged.
      // Lanes clear the ema/omikuji colliders, temizuya, guardian
      // camphor trees, accent keyaki trees and Cat Street shops.
      { ax: 6.6, az: -36, bx: 6.6, bz: -51, outfit: 0xbe185d, hair: 0x1c1917, speed: 1.08 },
      { ax: -17.2, az: -36, bx: -17.2, bz: -46, outfit: 0x0284c7, hair: 0x3b271c, speed: 1.06 },
      { ax: -18, az: 30.5, bx: -8, bz: 30.5, outfit: 0x65a30d, hair: 0x27272a, speed: 1.24 },
      { ax: 6, az: 41.5, bx: -18, bz: 41.5, outfit: 0xec4899, hair: 0x1e293b, speed: 1.22 },
      { ax: 28, az: 41.2, bx: 48, bz: 41.2, outfit: 0x0f766e, hair: 0x292524, speed: 1.3 },
      { ax: 45.5, az: -33.2, bx: 39.5, bz: -33.2, outfit: 0xf59e0b, hair: 0x451a03, speed: 1.26 },
      // Cycle 540 (G2/G3): Harajuku again had the fewest village
      // pedestrians (33 vs 35-37 elsewhere). Measured nearest-route
      // distance: west Takeshita back alley 10.2-12.8m along its
      // whole length, NW forest edge 8.5m, Cat Street south-east
      // edge 6.9m, Omotesando north apron 6.9m, shrine south-west
      // forest edge 5.4m. Six lanes reuse the instanced pools, so
      // draw calls are unchanged. Lanes clear the west shop backs,
      // forest trees/shrubs and Cat Street east shops.
      { ax: -15.8, az: -18, bx: -15.8, bz: 2, outfit: 0x0284c7, hair: 0x1c1917, speed: 1.24 },
      { ax: -15.8, az: 26, bx: -15.8, bz: 6, outfit: 0xe11d48, hair: 0x292524, speed: 1.24 },
      { ax: -19.2, az: -24, bx: -19.2, bz: -32, outfit: 0x65a30d, hair: 0x27272a, speed: 1.08 },
      { ax: -22.6, az: -38, bx: -22.6, bz: -51.5, outfit: 0x0f766e, hair: 0x334155, speed: 1.06 },
      { ax: 52.5, az: 32, bx: 52.5, bz: 40, outfit: 0xec4899, hair: 0x1e293b, speed: 1.28 },
      { ax: 17, az: -35.2, bx: 23, bz: -35.2, outfit: 0xf59e0b, hair: 0x451a03, speed: 1.22 },
      // Cycle 549 (G2/G3): Harajuku fewest village peds again (39 vs
      // 41-43 elsewhere). Painted-ground audit: west forest far edge
      // 8-9m, Takeshita north-east corner 8.1m, courtyard north-east
      // corner 5m, south promenade south-edge gap 5-6m and Cat Street
      // east back alley 8.7m from nearest route. Six lanes reuse the
      // instanced pools (draw calls unchanged) and clear forest trees,
      // Takeshita planters, the haiden box, promenade keyaki/shrubs
      // and the Cat Street east shop row.
      { ax: -23.2, az: -24, bx: -23.2, bz: -12, outfit: 0x0284c7, hair: 0x292524, speed: 1.1 },
      { ax: -23.8, az: 12, bx: -23.8, bz: -4, outfit: 0xe11d48, hair: 0x1c1917, speed: 1.1 },
      { ax: 5.1, az: -24, bx: 5.1, bz: -15, outfit: 0xf59e0b, hair: 0x3b271c, speed: 1.3 },
      { ax: 3.6, az: -55.2, bx: 6.9, bz: -55.2, outfit: 0x14b8a6, hair: 0x1f1924, speed: 1.0 },
      { ax: 8, az: 41.8, bx: 26, bz: 41.8, outfit: 0x818cf8, hair: 0x27272a, speed: 1.24 },
      { ax: 53.5, az: -16, bx: 53.5, bz: 4, outfit: 0xec4899, hair: 0x1e293b, speed: 1.18 }
    ];
    const nP = routes.length; // 11
    const legMat = Toon.toonMat(0x475569);
    const skinMat = Toon.toonMat(0xffe1c6);
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const shadowMat = Toon.makeContactShadow(0.5, 0.52).material;

    let torsoCount = 0, dressCount = 0, apronCount = 0, headbandCount = 0;
    let catEarCount = 0, twintailCount = 0, bowCount = 0, capeCount = 0;

    peds = routes.map((r, idx) => {
      const t0 = (idx * 0.21) % 1;
      const x = r.ax + (r.bx - r.ax) * t0;
      const z = r.az + (r.bz - r.az) * t0;
      const dir = idx % 2 === 0 ? 1 : -1;
      const yaw = Math.atan2((r.bx - r.ax) * dir, (r.bz - r.az) * dir);
      const isDress = r.cosplay === 'maid' || r.cosplay === 'idol' || r.cosplay === 'lolita';

      const entry = {
        x, z, yaw,
        ax: r.ax, az: r.az, bx: r.bx, bz: r.bz,
        outfit: r.outfit, hair: r.hair,
        propColor: r.propColor || 0xffffff, accentColor: r.accentColor || 0xffffff,
        cosplay: r.cosplay || null,
        torsoSlot: isDress ? -1 : torsoCount++,
        dressSlot: isDress ? dressCount++ : -1,
        apronSlot: (r.cosplay === 'maid' || r.cosplay === 'lolita') ? apronCount++ : -1,
        headbandSlot: (r.cosplay === 'idol' || r.cosplay === 'hero') ? headbandCount++ : -1,
        catEarSlot: r.cosplay === 'maid' ? (catEarCount += 2, catEarCount - 2) : -1,
        twintailSlot: r.cosplay === 'idol' ? (twintailCount += 2, twintailCount - 2) : -1,
        bowSlot: r.cosplay === 'lolita' ? (bowCount += 2, bowCount - 2) : -1,
        capeSlot: r.cosplay === 'hero' ? capeCount++ : -1,
        dir, t: t0, speed: r.speed,
        phase: idx * 1.3,
        bubbleCd: 2.2 + idx * 0.95
      };
      return entry;
    });

    const pShadow = new THREE.InstancedMesh(G.shadowPlane, shadowMat, nP);
    const pLeg = new THREE.InstancedMesh(G.leg, legMat, nP * 2);
    const pTorso = torsoCount ? new THREE.InstancedMesh(G.torso, whiteToon, torsoCount) : null;
    const pDress = dressCount ? new THREE.InstancedMesh(G.dress, whiteToon, dressCount) : null;
    const pHead = new THREE.InstancedMesh(G.head, skinMat, nP);
    const pHair = new THREE.InstancedMesh(G.hair, whiteToon, nP);
    const pArm = new THREE.InstancedMesh(G.arm, whiteToon, nP * 2); // cycle 366
    const pApron = apronCount ? new THREE.InstancedMesh(G.apron, whiteToon, apronCount) : null;
    const pHeadband = headbandCount ? new THREE.InstancedMesh(G.headband, whiteToon, headbandCount) : null;
    const pCatEar = catEarCount ? new THREE.InstancedMesh(G.catEar, whiteToon, catEarCount) : null;
    const pTwintail = twintailCount ? new THREE.InstancedMesh(G.twintail, whiteToon, twintailCount) : null;
    const pBowWing = bowCount ? new THREE.InstancedMesh(G.bowWing, whiteToon, bowCount) : null;
    const pCape = capeCount ? new THREE.InstancedMesh(G.cape, whiteToon, capeCount) : null;

    pedInst = {
      shadow: pShadow, leg: pLeg, torso: pTorso, dress: pDress,
      head: pHead, hair: pHair, arm: pArm, apron: pApron, headband: pHeadband,
      catEar: pCatEar, twintail: pTwintail, bowWing: pBowWing, cape: pCape
    };

    const colTmp = new THREE.Color();
    peds.forEach((p, i) => {
      colTmp.setHex(p.outfit);
      if (p.dressSlot >= 0 && pDress) pDress.setColorAt(p.dressSlot, colTmp);
      if (p.torsoSlot >= 0 && pTorso) pTorso.setColorAt(p.torsoSlot, colTmp);
      colTmp.setHex(p.hair);
      pHair.setColorAt(i, colTmp);
      colTmp.setHex(p.outfit); pArm.setColorAt(i * 2, colTmp); pArm.setColorAt(i * 2 + 1, colTmp);

      if (p.cosplay === 'maid') {
        if (pApron) { colTmp.setHex(p.propColor); pApron.setColorAt(p.apronSlot, colTmp); }
        if (pCatEar) {
          colTmp.setHex(p.accentColor);
          pCatEar.setColorAt(p.catEarSlot, colTmp);
          pCatEar.setColorAt(p.catEarSlot + 1, colTmp);
        }
      } else if (p.cosplay === 'idol') {
        if (pHeadband) { colTmp.setHex(p.propColor); pHeadband.setColorAt(p.headbandSlot, colTmp); }
        if (pTwintail) {
          colTmp.setHex(p.hair);
          pTwintail.setColorAt(p.twintailSlot, colTmp);
          pTwintail.setColorAt(p.twintailSlot + 1, colTmp);
        }
      } else if (p.cosplay === 'lolita') {
        if (pBowWing) {
          colTmp.setHex(p.propColor);
          pBowWing.setColorAt(p.bowSlot, colTmp);
          pBowWing.setColorAt(p.bowSlot + 1, colTmp);
        }
        if (pApron) { colTmp.setHex(p.accentColor); pApron.setColorAt(p.apronSlot, colTmp); }
      } else if (p.cosplay === 'hero') {
        if (pCape) { colTmp.setHex(p.propColor); pCape.setColorAt(p.capeSlot, colTmp); }
        if (pHeadband) { colTmp.setHex(p.accentColor); pHeadband.setColorAt(p.headbandSlot, colTmp); }
      }
      syncPedPose(p, i, 0);
    });

    const allPedMeshes = [pShadow, pLeg, pTorso, pDress, pHead, pHair, pApron, pHeadband, pCatEar, pTwintail, pBowWing, pCape, pArm];
    for (const m of allPedMeshes) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      group.add(m);
    }
  }

  function syncReaderHead(r, i, rx, ry) {
    if (!readerInst) return;
    const yaw = r.yaw || 0;
    setInstPart(readerInst.head, i, r.x, 0, r.z, yaw, 0, 1.54, 0.04, rx, ry, 0);
    setInstPart(readerInst.hair, i, r.x, 0, r.z, yaw, 0, 1.54 + 0.04 * Math.cos(rx), 0.04 + 0.04 * Math.sin(rx), rx, ry, 0);
  }

  // Cycle 301 + 331: 3 seated manga-reading NPCs on instanced benches with instanced bodies/books + animated page-flip.
  function buildMangaReaders(group, grad) {
    const G = getCharGeo();
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // Shared instanced benches (2 draw calls total for all 3 benches!)
    const benchCount = MANGA_READERS.length; // 3 (!= 12)
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const benchSeatInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.55, 0.14, 0.62), whiteToon, benchCount);
    const benchLegInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.3, 0.42, 0.48),
      new THREE.MeshToonMaterial({ color: 0x64748b, gradientMap: grad }),
      benchCount
    );
    MANGA_READERS.forEach((def, i) => {
      dummy.position.set(def.x, 0.46, def.z);
      dummy.rotation.set(0, def.yaw || 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      benchSeatInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(def.benchColor || 0xfde2eb);
      benchSeatInst.setColorAt(i, colTmp);

      dummy.position.set(def.x, 0.21, def.z);
      dummy.updateMatrix();
      benchLegInst.setMatrixAt(i, dummy.matrix);
    });
    benchSeatInst.instanceMatrix.needsUpdate = true;
    if (benchSeatInst.instanceColor) benchSeatInst.instanceColor.needsUpdate = true;
    benchLegInst.instanceMatrix.needsUpdate = true;
    group.add(benchSeatInst, benchLegInst);

    const pageMat = new THREE.MeshBasicMaterial({ color: 0xfffdf7, side: THREE.DoubleSide });
    const skinMat = Toon.toonMat(0xffe1c6);

    const rLeg = new THREE.InstancedMesh(G.seatedLeg, whiteToon, benchCount * 2);
    const rTorso = new THREE.InstancedMesh(G.torso, whiteToon, benchCount);
    const rCover = new THREE.InstancedMesh(G.bookCover, whiteToon, benchCount);
    const rPage = new THREE.InstancedMesh(G.bookPage, pageMat, benchCount * 2);
    const rHead = new THREE.InstancedMesh(G.head, skinMat, benchCount);
    const rHair = new THREE.InstancedMesh(G.hair, whiteToon, benchCount);
    readerInst = { leg: rLeg, torso: rTorso, cover: rCover, page: rPage, head: rHead, hair: rHair };

    const bookTilt = -0.58;
    const pageOffY = 0.032 * Math.cos(bookTilt);
    const pageOffZ = 0.032 * Math.sin(bookTilt);

    mangaReaders = MANGA_READERS.map((def, idx) => {
      const yaw = def.yaw || 0;
      // Static seated legs, torso, manga cover & left/right pages (batched into 4 InstancedMeshes)
      setInstPart(rLeg, idx * 2, def.x, 0, def.z, yaw, -0.13, 0.56, 0.24, 0, 0, 0);
      setInstPart(rLeg, idx * 2 + 1, def.x, 0, def.z, yaw, 0.13, 0.56, 0.24, 0, 0, 0);
      colTmp.setHex(def.pants || 0x475569);
      rLeg.setColorAt(idx * 2, colTmp);
      rLeg.setColorAt(idx * 2 + 1, colTmp);

      setInstPart(rTorso, idx, def.x, 0, def.z, yaw, 0, 0.96, 0, 0, 0, 0, 0.95, 0.88, 0.95);
      colTmp.setHex(def.outfit || 0x60a5fa);
      rTorso.setColorAt(idx, colTmp);

      setInstPart(rCover, idx, def.x, 0, def.z, yaw, 0, 1.05, 0.44, bookTilt, 0, 0);
      colTmp.setHex(def.bookColor || 0xf43f5e);
      rCover.setColorAt(idx, colTmp);

      setInstPart(rPage, idx * 2, def.x, 0, def.z, yaw, -0.11, 1.05 + pageOffY, 0.44 + pageOffZ, bookTilt, 0, 0.14);
      setInstPart(rPage, idx * 2 + 1, def.x, 0, def.z, yaw, 0.11, 1.05 + pageOffY, 0.44 + pageOffZ, bookTilt, 0, -0.14);

      colTmp.setHex(def.hair || 0x2d2424);
      rHair.setColorAt(idx, colTmp);
      syncReaderHead(def, idx, 0.26, 0);

      // Animated page-flip leaf only (1 Mesh per reader -> 3 Meshes total)
      const root = new THREE.Group();
      root.position.set(def.x, 0, def.z);
      root.rotation.y = yaw;
      const bookGroup = new THREE.Group();
      bookGroup.position.set(0, 1.05, 0.44);
      bookGroup.rotation.x = bookTilt;
      const flipPivot = new THREE.Group();
      flipPivot.position.set(0, 0.048, 0);
      const pageLeaf = new THREE.Mesh(G.pageLeaf, pageMat);
      pageLeaf.rotation.x = -Math.PI / 2;
      pageLeaf.position.set(0.1, 0, 0);
      flipPivot.add(pageLeaf);
      bookGroup.add(flipPivot);
      root.add(bookGroup);
      group.add(root);
      colliders.push({ x: def.x, z: def.z, r: 0.95 });

      const labelEl = makeLabel(
        'world-marker npc-bubble interactive-marker',
        `<span class="nb-name">${def.name} (${def.role})</span><span class="nb-title">만화 읽는 중</span>`
      );
      const entry = {
        ...def,
        r: 3.4,
        jpLabel: '読書',
        subLabel: `${def.name} (${def.role})`,
        lineIdx: 0,
        phase: idx * 1.7,
        root,
        flipPivot,
        labelEl,
        onInteract: () => {
          const line = def.lines[entry.lineIdx % def.lines.length];
          entry.lineIdx++;
          spawnTargetBubble(entry, line, `${def.id}_${entry.lineIdx}`);
          speakJapanese(line.jp, line.audio || null);
        }
      };
      labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: entry });
        }
      });
      return entry;
    });

    for (const m of [rLeg, rTorso, rCover, rPage, rHead, rHair]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      group.add(m);
    }
  }

  function spawnTargetBubble(anchor, line, uniqueId) {
    if (!bubbleLayer || labelsHidden || !line) return;
    // Remove older bubble from same speaker if present
    for (let i = activeBubbles.length - 1; i >= 0; i--) {
      if (activeBubbles[i].ped === anchor) {
        if (activeBubbles[i].el && activeBubbles[i].el.parentNode) {
          activeBubbles[i].el.parentNode.removeChild(activeBubbles[i].el);
        }
        activeBubbles.splice(i, 1);
      }
    }
    const el = document.createElement('div');
    el.className = 'ped-chat-bubble has-listen';
    const jpHtml = line.pronunciation
      ? buildRubyText(line.jp, line.pronunciation)
      : ((window.KotobaStudy && window.KotobaStudy.annotateKanjiHtml)
        ? window.KotobaStudy.annotateKanjiHtml(line.jp, window.KotobaStudy.profile && window.KotobaStudy.profile.pitchAccentOn)
        : escHtml(line.jp));
    const koText = tKo(line.ko);

    el.innerHTML = `<div class="ped-bubble-row"><div class="ped-bubble-texts"><div class="ped-jp">${jpHtml}</div><div class="ped-ko">${escHtml(koText)}</div></div><button type="button" class="ped-listen-btn" aria-label="대사 듣기">${ico('volume')}</button></div>`;
    // Cycle 434: listening holds the bubble and stops the ped facing
    // the player until the voice ends (onEnd fires on finish,
    // preemption, drop and mute alike); a 20s cap in the bubble loop
    // guarantees release even if a voice channel ever stalls.
    const entry = { el, ped: anchor, lineId: uniqueId || line.id, life: 4.8, hold: false, holdT: 0 };
    const btn = el.querySelector('.ped-listen-btn');
    if (btn) {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        entry.hold = true;
        entry.holdT = 0;
        if (anchor) anchor.listenHold = true;
        btn.classList.add('playing');
        const release = () => {
          entry.hold = false;
          entry.life = Math.max(entry.life, 1.2);
          if (anchor) anchor.listenHold = false;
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

  function spawnPedBubble(ped, isBump) {
    if (!bubbleLayer || labelsHidden || activeBubbles.length >= 1) return; // cycle 435: one bubble at a time
    const pool = isBump
      ? HARAJUKU_BUMP_LINES
      : (ped.cosplay ? COSPLAY_PED_LINES : HARAJUKU_PED_LINES);
    const idx = isBump
      ? (bumpDeckIdx++ % pool.length)
      : (ped.cosplay ? (cosDeckIdx++ % pool.length) : (pedDeckIdx++ % pool.length));
    const line = pool[idx];
    if (!line || activeBubbles.some((b) => b.lineId === line.id)) return;
    spawnTargetBubble(ped, line, line.id);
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
    mangaReaders = [];
    shrineInteractables = [];
    shopInteractables = [];
    portals = [];
    colliders = [];
    boxColliders = [];
    ambientPoints = null;
    emaDynamicMesh = null;
    emaRackGroup = null;
    emaHangAnim = null;
    omikujiTiedMesh = null;
    npcInst = null;
    pedInst = null;
    readerInst = null;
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
    buildOmotesandoBoulevard(group, grad);
    buildCatStreet(group, grad); // cycle 370 east expansion

    // 3. Drifting pastel blossom petals & forest sun-motes (90 particles <= 110 budget)
    const pCount = 90;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 48;
      pPos[i * 3 + 1] = 1.0 + Math.random() * 9.5;
      pPos[i * 3 + 2] = -58 + Math.random() * 98;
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

    // 4b. Cycle 379: Meiji Forest Underground Hall 10F dungeon portal
    // (hinoki gate posts + leaf-green pad, 5 meshes, 0 new GLBs;
    // Polyfork stone lanterns flank it via POLYFORK_VILLAGE_PROPS).
    const dngPostMat = new THREE.MeshToonMaterial({ color: 0x62452b, gradientMap: grad });
    const dngPostGeo = new THREE.CylinderGeometry(0.17, 0.2, 2.8, 8);
    const dngPostL = new THREE.Mesh(dngPostGeo, dngPostMat);
    dngPostL.position.set(MEIJI_DUNGEON_ENTRANCE.x, 1.4, MEIJI_DUNGEON_ENTRANCE.z - 1.5);
    const dngPostR = new THREE.Mesh(dngPostGeo, dngPostMat);
    dngPostR.position.set(MEIJI_DUNGEON_ENTRANCE.x, 1.4, MEIJI_DUNGEON_ENTRANCE.z + 1.5);
    const dngTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 3.9), dngPostMat);
    dngTop.position.set(MEIJI_DUNGEON_ENTRANCE.x, 2.85, MEIJI_DUNGEON_ENTRANCE.z);
    const dngPad = new THREE.Mesh(
      new THREE.CircleGeometry(1.85, 24),
      new THREE.MeshBasicMaterial({ color: 0x8ee3c8, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
    );
    dngPad.rotation.x = -Math.PI / 2;
    dngPad.position.set(MEIJI_DUNGEON_ENTRANCE.x + 0.5, 0.07, MEIJI_DUNGEON_ENTRANCE.z);
    const dngRing = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.02, 26),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide })
    );
    dngRing.rotation.x = -Math.PI / 2;
    dngRing.position.set(MEIJI_DUNGEON_ENTRANCE.x + 0.5, 0.09, MEIJI_DUNGEON_ENTRANCE.z);
    group.add(dngPostL, dngPostR, dngTop, dngPad, dngRing);

    const pMeijiDungeon = {
      id: 'enter_meiji_dungeon',
      targetZone: 'dungeon',
      dungeonId: 'meiji',
      from: 'harajuku',
      x: MEIJI_DUNGEON_ENTRANCE.x,
      z: MEIJI_DUNGEON_ENTRANCE.z,
      r: 4.0,
      jpLabel: '地下殿',
      subLabel: '메이지 숲 지하전 (10층)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('flame')}</span><span class="nb-name">明治の森地下殿 (메이지 숲 지하전 10F)</span><span class="nb-title">하라주쿠 던전 입장</span>`
      )
    };
    pMeijiDungeon.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pMeijiDungeon });
      }
    });
    portals.push(pMeijiDungeon);

    // 5. 7 Harajuku NPCs (B/C grades, instanced pool)
    buildHarajukuNpcs(group, grad);

    // 6. 10 Strolling Harajuku Pedestrians (4 cosplay variants + 6 fashion peds, instanced pool)
    buildPedestrians(group, grad);
    buildPolyforkVillageProps(group); // cycle 374

    // 7. 3 Seated Manga Readers on benches/edges (instanced pool + page-flip leaf)
    buildMangaReaders(group, grad);

    // 8. Meiji Jingu interactive props: Ema Rack & Omikuji Stand
    const emaTarget = {
      id: 'hj_ema_rack',
      x: SHRINE_EMA_POS.x,
      z: SHRINE_EMA_POS.z,
      r: 4.0,
      jpLabel: '絵馬',
      subLabel: '에마 소원 걸기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-name">絵馬掛け (에마 소원판)</span><span class="nb-title">소원 걸기</span>`
      ),
      onInteract: () => openEmaModal()
    };
    emaTarget.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: emaTarget });
      }
    });

    const omikujiTarget = {
      id: 'hj_omikuji_stand',
      x: SHRINE_OMIKUJI_POS.x,
      z: SHRINE_OMIKUJI_POS.z,
      r: 4.0,
      jpLabel: '和歌',
      subLabel: '오미쿠지 뽑기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-name">おみくじ (오미쿠지)</span><span class="nb-title">오늘의 와카 뽑기</span>`
      ),
      onInteract: () => openOmikujiModal()
    };
    omikujiTarget.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: omikujiTarget });
      }
    });
    shrineInteractables = [emaTarget, omikujiTarget];

    // 8b. Harajuku physical shop counters (zero extra 3D meshes).
    // Cycle 378: food/item counters join the existing clothing counters
    // so Harajuku has the same commerce categories as later villages.
    const openHarajukuShop = (shopCfg) => {
      // Cycle 645: central lazy-entry guard (intent revalidation +
      // failure toast); modal-only fallback if the bridge is absent.
      if (window.KotobaGame && window.KotobaGame.enterVillageShopWhenReady) {
        window.KotobaGame.enterVillageShopWhenReady(shopCfg, 'harajuku');
      } else if (window.KotobaUI && window.KotobaUI.openShopDisplayModal) {
        window.KotobaUI.openShopDisplayModal(shopCfg, { shopOnly: true });
      }
    };
    const hjShopDefs = [
      {
        id: 'hj_crepe',
        nameKo: '밀키 크레페 (하라주쿠)',
        nameJa: 'ミルキークレープ',
        icon: '🍓',
        x: -6.2,
        z: 14.5,
        r: 4.0,
        jpLabel: 'クレープ',
        subLabel: '밀키 크레페 (크레페 주문)',
        badgeSub: '음식점 · 크레페 버프'
      },
      {
        id: 'hj_photo',
        nameKo: '캔디 포토 (하라주쿠)',
        nameJa: 'キャンディフォト',
        icon: '📸',
        x: -6.2,
        z: -13.5,
        r: 4.0,
        jpLabel: '写真・道具',
        subLabel: '캔디 포토 (아이템 상점)',
        badgeSub: '아이템 상점 · 구매·판매·제작'
      },
      {
        id: 'hj_closet',
        nameKo: '파스텔 클로젯 (하라주쿠)',
        nameJa: 'パステルクロゼット',
        x: -6.2,
        z: 4.5,
        r: 4.0,
        icon: '🛍️',
        jpLabel: '買い物 · 服屋',
        subLabel: '파스텔 클로젯 옷가게',
        badgeSub: '옷가게 · 의상 & 코스튬'
      },
      {
        id: 'hj_ribbon',
        nameKo: '리본 부티크 (하라주쿠)',
        nameJa: 'リボンブティック',
        x: 6.2,
        z: 2.0,
        r: 4.0,
        icon: '🛍️',
        jpLabel: '買い物 · 服屋',
        subLabel: '리본 부티크 옷가게',
        badgeSub: '옷가게 · 의상 & 코스튬'
      }
    ];
    shopInteractables = hjShopDefs.map((cfg) => {
      const target = {
        id: cfg.id, questShopId: cfg.id,
        labelBaseHtml: `<span class="nb-name">${cfg.icon} ${cfg.nameKo}</span><span class="nb-title">${cfg.badgeSub}</span>`,
        x: cfg.x,
        z: cfg.z,
        r: cfg.r,
        jpLabel: cfg.jpLabel,
        subLabel: cfg.subLabel,
        labelEl: makeLabel(
          'world-marker interactive-marker shop-door-badge',
          `<span class="nb-name">${cfg.icon} ${cfg.nameKo}</span><span class="nb-title">${cfg.badgeSub}</span>`
        ),
        onInteract: () => openHarajukuShop({
          id: cfg.id, nameKo: cfg.nameKo, nameJa: cfg.nameJa, icon: cfg.icon
        })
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
      approxDrawCalls: meshCount + instancedCount + pointsCount + polyforkGlbDraws,
      npcCount: npcs.length,
      pedCount: peds.length,
      cosplayPedCount: peds.filter((p) => p.cosplay).length,
      mangaReaderCount: mangaReaders.length,
      pedLineCount: HARAJUKU_PED_LINES.length,
      cosplayPedLineCount: COSPLAY_PED_LINES.length,
      bumpLineCount: HARAJUKU_BUMP_LINES.length,
      emaWishCount: EMA_WISHES.length,
      wakaCount: WAKA_TABLE.length,
      particleCount: pCount,
      glbBytes: 0,
      maxTexturePx: 512
    };

    const spawn = spawnFor(opts && opts.from);
    return {
      spawnPos: { x: spawn.x, z: spawn.z },
      spawnYaw: spawn.yaw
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
    return { x: MEIJI_DUNGEON_ENTRANCE.x, z: MEIJI_DUNGEON_ENTRANCE.z };
  }

  // Cycle 582: forest-path exit for the ichigo/honey gather quest,
  // whose materials are gathered in the Yoyogi outskirts.
  function getOutskirtsExit() {
    return { x: OUTSKIRTS_EXIT.x, z: OUTSKIRTS_EXIT.z };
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
      const col = done ? 0x5f9e6e : (n.grade === 'C' ? 0xf472b6 : 0xe9b44c);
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

    // Meiji Jingu Haiden footprint & Torii marker
    ctx.fillStyle = '#3b6054';
    ctx.fillRect(
      toMx(SHRINE_HAIDEN_POS.x - 8.4),
      toMz(SHRINE_HAIDEN_POS.z - 3.8),
      (16.8 / (WORLD_HALF_X * 2)) * w,
      (7.6 / (WORLD_HALF_Z * 2)) * h
    );
    ctx.fillStyle = '#3f8463';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(toMx(SHRINE_TORII_POS.x), toMz(SHRINE_TORII_POS.z), 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shrine interactive markers (Ema amber, Omikuji crimson)
    for (const st of shrineInteractables) {
      ctx.fillStyle = st.id === 'hj_ema_rack' ? '#d97706' : '#dc2626';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(toMx(st.x), toMz(st.z), 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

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
          arr[i] = (Math.random() - 0.5) * 46;
          arr[i + 2] = -58 + Math.random() * 96;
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

    // 3. 7 Harajuku NPCs idle animation, greeting wave, and label projection (instanced pool)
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
      npcInst.leg.instanceMatrix.needsUpdate = true;
      npcInst.torso.instanceMatrix.needsUpdate = true;
      npcInst.torsoOut.instanceMatrix.needsUpdate = true;
      npcInst.arm.instanceMatrix.needsUpdate = true;
      npcInst.head.instanceMatrix.needsUpdate = true;
      npcInst.headOut.instanceMatrix.needsUpdate = true;
      npcInst.hair.instanceMatrix.needsUpdate = true;
      npcInst.gem.instanceMatrix.needsUpdate = true;
      if (npcInst.cap) npcInst.cap.instanceMatrix.needsUpdate = true;
      if (npcInst.glasses) npcInst.glasses.instanceMatrix.needsUpdate = true;
    }

    // 3b. Seated manga readers: cheap head-bob + periodic page-flip + proximity interact
    mangaReaders.forEach((r, i) => {
      const t = time + r.phase;
      const rx = 0.26 + Math.sin(t * 1.4) * 0.05;
      const ry = Math.sin(t * 0.55) * 0.08;
      syncReaderHead(r, i, rx, ry);
      // Smooth occasional page turn every ~4.2s
      const cyc = (t % 4.2);
      const flip = cyc < 0.65 ? Math.sin((cyc / 0.65) * Math.PI) * 2.4 : 0;
      r.flipPivot.rotation.z = flip;

      const d = Math.hypot(player.x - r.x, player.z - r.z);
      const sp = projectToScreen(new THREE.Vector3(r.x, 2.25, r.z));
      if (!labelsHidden && sp.visible && d < 24) {
        r.labelEl.style.display = 'flex';
        r.labelEl.style.left = sp.x + 'px';
        r.labelEl.style.top = sp.y + 'px';
      } else {
        r.labelEl.style.display = 'none';
      }
      if (d < r.r && d < bestD) {
        bestD = d;
        nearest = { kind: 'zone_interact', target: r, jpLabel: r.jpLabel, subLabel: r.subLabel };
      }
    });
    if (readerInst) {
      readerInst.head.instanceMatrix.needsUpdate = true;
      readerInst.hair.instanceMatrix.needsUpdate = true;
    }

    // 3c. Meiji Jingu interactive props (Ema rack & Omikuji stand) + Harajuku fashion shops
    for (const s of shrineInteractables) {
      const d = Math.hypot(player.x - s.x, player.z - s.z);
      const sp = projectToScreen(new THREE.Vector3(s.x, 3.05, s.z));
      if (!labelsHidden && sp.visible && d < 32) {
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

    if (emaHangAnim && emaDynamicMesh) {
      emaHangAnim.t += dt;
      const p = Math.min(1, emaHangAnim.t / 1.1);
      const ease = 1 - Math.pow(1 - p, 3);
      const swing = Math.sin(emaHangAnim.t * 14) * (1 - p) * 0.42;
      const dummy = new THREE.Object3D();
      dummy.position.set(emaHangAnim.slot.x, emaHangAnim.slot.y + (1 - ease) * 0.55, emaHangAnim.slot.z);
      dummy.rotation.set(swing, 0, swing * 0.5);
      dummy.scale.setScalar(0.65 + 0.35 * ease);
      dummy.updateMatrix();
      emaDynamicMesh.setMatrixAt(emaHangAnim.idx, dummy.matrix);
      emaDynamicMesh.instanceMatrix.needsUpdate = true;
      if (p >= 1) emaHangAnim = null;
    }

    // 4. Strolling Harajuku pedestrians + dedicated youth-slang speech bubbles (instanced pool)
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
      const sw = p.listenHold ? 0 : Math.sin(time * 6.5 + p.phase) * 0.42;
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
      pedInst.head.instanceMatrix.needsUpdate = true;
      pedInst.hair.instanceMatrix.needsUpdate = true;
      if (pedInst.arm) pedInst.arm.instanceMatrix.needsUpdate = true;
      if (pedInst.torso) pedInst.torso.instanceMatrix.needsUpdate = true;
      if (pedInst.dress) pedInst.dress.instanceMatrix.needsUpdate = true;
      if (pedInst.apron) pedInst.apron.instanceMatrix.needsUpdate = true;
      if (pedInst.headband) pedInst.headband.instanceMatrix.needsUpdate = true;
      if (pedInst.catEar) pedInst.catEar.instanceMatrix.needsUpdate = true;
      if (pedInst.twintail) pedInst.twintail.instanceMatrix.needsUpdate = true;
      if (pedInst.bowWing) pedInst.bowWing.instanceMatrix.needsUpdate = true;
      if (pedInst.cape) pedInst.cape.instanceMatrix.needsUpdate = true;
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
      titleKo: '하라주쿠 · 메이지신궁 지도',
      subtitleKo: '다케시타 거리 · 캣스트리트 · 에마·오미쿠지 · 메이지신궁 · 메이지 숲 지하전',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#f6edf2',
      rects: [
        ...HARAJUKU_SHOPS.map((sh) => ({
          x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(244, 167, 193, 0.78)'
        })),
        { x: SHRINE_HAIDEN_POS.x, z: SHRINE_HAIDEN_POS.z, w: 16.8, d: 7.6, color: '#3b6054' },
        { x: 42, z: 4, w: 22, d: 76, color: 'rgba(236, 72, 153, 0.28)' }
      ],
      landmarks: [
        { x: SHRINE_HAIDEN_POS.x, z: SHRINE_HAIDEN_POS.z, label: '메이지신궁 배전', kind: 'landmark', color: '#15803d' },
        { x: -6.0, z: -43.2, label: '신몬', kind: 'landmark', color: '#166534' },
        { x: SHRINE_TORII_POS.x, z: SHRINE_TORII_POS.z, label: '신궁 도리이', kind: 'landmark', color: '#16a34a' },
        { x: MEIJI_DUNGEON_ENTRANCE.x, z: MEIJI_DUNGEON_ENTRANCE.z, label: '메이지 숲 지하전', kind: 'landmark', color: '#15803d' },
        { x: SHRINE_EMA_POS.x, z: SHRINE_EMA_POS.z, label: '에마 소원판', kind: 'landmark', color: '#d97706' },
        { x: SHRINE_OMIKUJI_POS.x, z: SHRINE_OMIKUJI_POS.z, label: '와카 오미쿠지', kind: 'landmark', color: '#dc2626' },
        { x: 0, z: 6, label: '다케시타 거리', kind: 'landmark', color: '#ec4899' },
        { x: 20.0, z: 6, label: '오모테산도', kind: 'landmark', color: '#4d7c0f' },
        { x: 42, z: 4, label: '캣스트리트', kind: 'landmark', color: '#db2777' },
        ...portals.map((p) => ({
          x: p.x, z: p.z, label: '요요기 숲길 복귀', kind: 'portal', color: '#22c55e'
        }))
      ],
      npcs: npcs.map((n) => ({
        x: n.x, z: n.z, name: n.name, role: n.role, done: !!n.done,
        color: n.done ? '#22c55e' : (n.grade === 'C' ? '#ec4899' : '#eab308')
      })),
      legend: [
        { label: '신사·명소', color: '#15803d' },
        { label: '출구 포털', color: '#22c55e' },
        { label: '미완료 NPC', color: '#ec4899' },
        { label: '완료 NPC', color: '#22c55e' }
      ]
    };
  }

  window.ShibuyaHarajuku = {
    enter,
    clear,
    update,
    drawMinimap,
    getMapOverview,
    resolveCollision,
    refreshCompletionStates,
    getShopDoor,
    getDungeonEntrance,
    getOutskirtsExit,
    getCompletedNpcCount,
    hideLabels,
    showLabels,
    // Cycle 301: Meiji Jingu interactive shrine APIs (also stub-testable)
    getKstDateStr,
    getShrineState,
    getWakaById,
    getWakaAudioPath,
    getWakaCollectionCount,
    hangEmaWish,
    pickWaka,
    pickOmikuji: pickWaka,
    drawOmikuji,
    syncOmikujiTiedStrips,
    openEmaModal,
    openOmikujiModal,
    // Cycle 306: Custom Ema & shared Supabase board APIs (also stub-testable)
    hangCustomEma,
    validateEmaInput,
    checkEmaRateLimit,
    recordEmaRate,
    resolveLocalEmaEntry,
    renderEmaBoardList,
    EmaBoardClient,
    emaCore: {
      TEXT_MAX: EMA_TEXT_MAX,
      NICK_MAX: EMA_NICK_MAX,
      PAGE_SIZE: EMA_PAGE_SIZE,
      COOLDOWN_MS: EMA_COOLDOWN_MS,
      DAILY_CAP: EMA_DAILY_CAP,
      hasLink: emaHasLink,
      hasProfanity: emaHasProfanity,
      decodeRow: emaDecodeRow,
      cursorFilter: emaCursorFilter,
      mergePage: emaMergePage,
      postBoardDecision: emaPostBoardDecision,
      draftRecord: emaDraftRecord, // cycle 717
      draftDecision: emaDraftDecision,
      DRAFT_TTL_MS: EMA_DRAFT_TTL_MS,
      isMissingSchema: emaIsMissingSchema
    },
    isActive: () => active,
    getStats: () => (buildStats ? { ...buildStats } : null),
    getMetadata: () => ({
      entrySpawn: { ...ENTRY_SPAWN },
      exitPortal: { ...OUTSKIRTS_EXIT },
      bounds: { minX: PLAY_MIN_X, maxX: PLAY_MAX_X, minZ: PLAY_MIN_Z, maxZ: PLAY_MAX_Z },
      shops: HARAJUKU_SHOPS.map((s) => ({ id: s.id, signJa: s.signJa, signSub: s.signSub })),
      dungeonEntrance: { ...MEIJI_DUNGEON_ENTRANCE, dungeonId: 'meiji' },
      foodShopIds: ['hj_crepe'],
      itemShopIds: ['hj_photo'],
      clothingShopIds: ['hj_closet', 'hj_ribbon'],
      npcs: HARAJUKU_NPCS.map((n) => ({
        id: n.id, grade: n.grade, name: n.name, role: n.role, titleKo: n.titleKo,
        type: n.type, refId: n.refId, speakerMap: n.speakerMap || null,
        customLesson: n.customLesson || null
      })),
      pedLines: HARAJUKU_PED_LINES.slice(),
      bumpLines: HARAJUKU_BUMP_LINES.slice(),
      cosplayPedLines: COSPLAY_PED_LINES.slice(),
      mangaReaders: MANGA_READERS.map((r) => ({
        id: r.id, name: r.name, role: r.role, x: r.x, z: r.z,
        lines: r.lines.slice()
      })),
      emaWishes: EMA_WISHES.slice(),
      wakaTable: WAKA_TABLE.slice(),
      shrine: {
        torii: { ...SHRINE_TORII_POS },
        temizuya: { ...SHRINE_TEMIZUYA_POS },
        haiden: { ...SHRINE_HAIDEN_POS },
        emaRack: { ...SHRINE_EMA_POS },
        omikujiStand: { ...SHRINE_OMIKUJI_POS }
      }
    })
  };
})();
