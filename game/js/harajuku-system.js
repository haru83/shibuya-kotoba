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

  const WORLD_HALF_X = 36;
  const WORLD_HALF_Z = 68;
  const PLAY_MIN_X = -26;
  const PLAY_MAX_X = 24;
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
        delBtn.addEventListener('click', () => o.onDelete(item.id, ownTokens[item.id], delBtn));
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

  function openEmaModal() {
    const dialog = document.getElementById('shrine-dialog');
    const titleEl = document.getElementById('shrine-dialog-title');
    const body = document.getElementById('shrine-dialog-body');
    if (!dialog || !body) return;
    if (titleEl) titleEl.textContent = tKo('메이지신궁 · 에마 소원 걸기 (絵馬)');

    let selectedPresetId = null;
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
      btn.className = 'shrine-ema-btn';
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
          boardState.loadingMore = false;
          if (seq !== boardSeq) return;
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
          boardState.loadingMore = false;
          if (seq !== boardSeq) return;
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
            if (btnEl) btnEl.disabled = false;
            if (window.KotobaGame && window.KotobaGame.showToast) {
              window.KotobaGame.showToast(tKo('에마를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.'), 3200);
            }
          }
        })
        .catch(() => {
          if (btnEl) btnEl.disabled = false;
        });
    };

    // Event wiring
    presetList.querySelectorAll('.shrine-ema-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wish = getWishById(btn.dataset.wish);
        if (!wish) return;
        selectedPresetId = wish.id;
        textarea.value = wish.jp;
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
    });

    nickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        textarea.focus();
      }
    });

    refreshBtn.addEventListener('click', () => refreshBoard());

    hangBtn.addEventListener('click', () => {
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

      if (window.KotobaSound && window.KotobaSound.reward) window.KotobaSound.reward();
      if (/[\u3040-\u30ff\u3400-\u9fff]/.test(res.entry.text)) {
        speakJapanese(res.entry.text, null);
      }
      if (window.KotobaGame && window.KotobaGame.showToast) {
        window.KotobaGame.showToast(tKo(`에마를 걸었어요! 「${res.entry.text}」`), 4000);
      }

      showFeedback(tKo('에마를 소원판에 걸었어요!'), false);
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
      ensureEmaBoardClient()
        .then((client) => client.postEma({ text: localEntryRef.text, nickname: localEntryRef.nickname }, authorToken))
        .then((postRes) => {
          if (postRes.ok && postRes.item) {
            emaSaveOwnToken(postRes.item.id, authorToken);
            localEntryRef.remoteId = postRes.item.id;
            persistShrineState();
            boardState.status = 'ready';
            boardState.items = emaMergePage([postRes.item], boardState.items);
            renderBoard();
          } else if (postRes.reason === 'preparing' || postRes.reason === 'offline'
            || postRes.reason === 'timeout' || postRes.reason === 'error') {
            boardState.status = postRes.reason === 'preparing' ? 'preparing' : 'offline';
            renderBoard();
          } else if (postRes.reason === 'blocked' || postRes.reason === 'rate') {
            if (window.KotobaGame && window.KotobaGame.showToast) {
              window.KotobaGame.showToast(emaReasonMessage(postRes), 3500);
            }
          }
        })
        .catch(() => {
          boardState.status = 'offline';
          renderBoard();
        });
    });

    updateFooter();
    refreshBoard();
    if (!dialog.open) dialog.showModal();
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
        });
      }
      const openBookBtn = body.querySelector('[data-action="open-book"]');
      if (openBookBtn) {
        openBookBtn.addEventListener('click', () => {
          mode = 'collection';
          render();
        });
      }
      const backBookBtn = body.querySelector('[data-action="back-book"]');
      if (backBookBtn) {
        backBookBtn.addEventListener('click', () => {
          mode = 'collection';
          render();
        });
      }
      const drawBtn = body.querySelector('[data-action="draw"]');
      if (drawBtn) {
        drawBtn.addEventListener('click', () => {
          const res = drawOmikuji();
          lastDrawRes = res;
          if (window.KotobaSound && window.KotobaSound.reward) window.KotobaSound.reward();
          if (res.waka) {
            speakJapanese(res.waka.reading.replace(/\n/g, '、'), getWakaAudioPath(res.waka));
          }
          mode = 'daily';
          render();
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
          }
        });
      });
    };

    render();
    if (!dialog.open) dialog.showModal();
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

    // 2. Meiji Jingu Forest Shade (Expanded Northern Precinct: z < -25)
    const forestGrad = ctx.createRadialGradient(toX(-6), toZ(-45), 10, toX(-6), toZ(-45), 34 * scX);
    forestGrad.addColorStop(0, '#366f51');
    forestGrad.addColorStop(0.7, '#5a9c76');
    forestGrad.addColorStop(1, 'rgba(90, 156, 118, 0)');
    ctx.fillStyle = forestGrad;
    ctx.beginPath();
    ctx.arc(toX(-6), toZ(-45), 34 * scX, 0, Math.PI * 2);
    ctx.fill();

    // Northern deep cedar canopy floor
    ctx.fillStyle = 'rgba(46, 102, 73, 0.78)';
    ctx.fillRect(0, 0, size, toZ(-27));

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

    // 5. Expanded Meiji Jingu gravel approach (参道) & wide shrine courtyard
    // Outer stone curbing along the approach path
    ctx.strokeStyle = '#a7a093';
    ctx.lineWidth = 8.4 * scX;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(toX(0), toZ(-24));
    ctx.lineTo(toX(-6), toZ(-30));
    ctx.lineTo(toX(-6), toZ(-54));
    ctx.stroke();

    // Inner bright raked gravel approach
    ctx.strokeStyle = '#e2dccb';
    ctx.lineWidth = 6.8 * scX;
    ctx.beginPath();
    ctx.moveTo(toX(0), toZ(-24));
    ctx.lineTo(toX(-6), toZ(-30));
    ctx.lineTo(toX(-6), toZ(-54));
    ctx.stroke();

    // Wide Meiji Jingu Shrine Courtyard (x: -18..+7, z: -34..-56)
    ctx.fillStyle = '#dfd8c7';
    ctx.fillRect(toX(-18), toZ(-56), 25 * scX, 22 * scZ);
    ctx.strokeStyle = '#9f988a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(toX(-18), toZ(-56), 25 * scX, 22 * scZ);

    // Subtle gravel pebble texture speckles inside shrine precinct
    ctx.fillStyle = 'rgba(130, 122, 108, 0.28)';
    for (let gx = -17; gx <= 6; gx += 1.6) {
      for (let gz = -55; gz <= -31; gz += 1.8) {
        const jx = ((gx * 13 + gz * 7) % 5) * 0.14;
        const jz = ((gx * 5 + gz * 11) % 5) * 0.14;
        ctx.fillRect(toX(gx + jx), toZ(gz + jz), 1.6, 1.6);
      }
    }

    // Central stone flagstone path (参道石畳) straight to the Haiden steps
    ctx.fillStyle = '#cdc7ba';
    ctx.fillRect(toX(-8.2), toZ(-54), 4.4 * scX, 23 * scZ);
    ctx.strokeStyle = 'rgba(110, 104, 94, 0.35)';
    ctx.lineWidth = 1;
    for (let sz = -53; sz <= -32; sz += 2.2) {
      ctx.beginPath();
      ctx.moveTo(toX(-8.2), toZ(sz));
      ctx.lineTo(toX(-3.8), toZ(sz));
      ctx.stroke();
    }

    // Stone pads under Temizuya (west), Ema rack & Omikuji stand (east)
    ctx.fillStyle = '#c8c3b6';
    ctx.fillRect(toX(-17.2), toZ(-41.2), 5.4 * scX, 5.4 * scZ);
    ctx.fillRect(toX(1.2), toZ(-46.0), 4.8 * scX, 5.0 * scZ);
    ctx.fillRect(toX(2.0), toZ(-52.2), 5.2 * scX, 5.2 * scZ);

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

  // Landmark 2: Expanded Meiji Jingu Precinct (Otorii, gravel sando, 8 instanced stone
  // lanterns, Temizuya water pavilion, Haiden main hall with shimenawa, Ema rack,
  // Omikuji stand & tying rack, and 48 instanced cedar trees).
  function buildMeijiForestEntrance(group, grad) {
    const tx = SHRINE_TORII_POS.x;
    const tz = SHRINE_TORII_POS.z;
    const tyaw = SHRINE_TORII_POS.yaw;
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // Shared shrine materials (low draw calls & texture-free code geometry)
    const woodColor = 0xb5895a;
    const hinokiMat = new THREE.MeshToonMaterial({ color: woodColor, gradientMap: grad });
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x6f4e32, gradientMap: grad });
    const copperRoofMat = new THREE.MeshToonMaterial({ color: 0x3b6054, gradientMap: grad });
    const bronzeMat = new THREE.MeshToonMaterial({ color: 0x3b332b, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0xbdb9ad, gradientMap: grad });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xe9b44c });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe4a3 });
    const paperMat = new THREE.MeshBasicMaterial({ color: 0xfffdf7, side: THREE.DoubleSide });
    const ropeMat = new THREE.MeshToonMaterial({ color: 0xd9b86c, gradientMap: grad });

    // 1. Grand unpainted Hinoki cypress Otorii
    const torii = new THREE.Group();
    torii.position.set(tx, 0, tz);
    torii.rotation.y = tyaw;
    for (const sx of [-3.6, 3.6]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.9, 10), bronzeMat);
      base.position.set(sx, 0.45, 0);
      const pillar = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.38, 0.48, 7.6, 10), woodColor, {}, 1.04);
      pillar.position.set(sx, 4.3, 0);
      pillar.rotation.z = sx < 0 ? -0.04 : 0.04;
      torii.add(base, pillar);
      const wx = tx + Math.cos(tyaw) * sx;
      const wz = tz - Math.sin(tyaw) * sx;
      colliders.push({ x: wx, z: wz, r: 0.85 });
    }
    const kasagi = Toon.makeOutlinedMesh(new THREE.BoxGeometry(10.2, 0.72, 0.95), woodColor, {}, 1.03);
    kasagi.position.set(0, 8.15, 0);
    const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.22, 1.05), bronzeMat);
    kasagiCap.position.set(0, 8.58, 0);
    const nuki = Toon.makeOutlinedMesh(new THREE.BoxGeometry(9.0, 0.46, 0.56), woodColor, {}, 1.03);
    nuki.position.set(0, 6.45, 0);
    const gakuzuka = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, 0.52), hinokiMat);
    gakuzuka.position.set(0, 7.3, 0);
    const crest = new THREE.Mesh(new THREE.CircleGeometry(0.34, 14), goldMat);
    crest.position.set(0, 7.32, 0.28);
    torii.add(kasagi, kasagiCap, nuki, gakuzuka, crest);
    group.add(torii);

    // 2. Traditional wooden shrine noticeboard beside the approach
    const board = new THREE.Group();
    board.position.set(-0.2, 0, -28.6);
    board.rotation.y = 0.24;
    const bPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6), bronzeMat);
    bPostL.position.set(-1.1, 1.1, 0);
    const bPostR = bPostL.clone();
    bPostR.position.x = 1.1;
    const bRoof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 0.72), copperRoofMat);
    bRoof.position.set(0, 2.32, 0);
    const bTex = makeSignTexture('明治神宮', 'MEIJI JINGU SHRINE', '#f5f0e4', '#1f4d36', '#8b6a46');
    const bPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.05),
      new THREE.MeshBasicMaterial({ map: bTex, side: THREE.DoubleSide })
    );
    bPanel.position.set(0, 1.65, 0.04);
    board.add(bPostL, bPostR, bRoof, bPanel);
    group.add(board);
    colliders.push({ x: -0.2, z: -28.6, r: 0.95 });

    // 3. 8 Instanced Stone Lanterns (石灯籠) lining the sando & courtyard (4 draw calls total!)
    const lanternSpots = [
      [-11.2, -28.2], [-1.0, -25.6],
      [-11.6, -34.2], [-0.4, -34.2],
      [-12.4, -44.2], [0.6, -40.2],
      [-12.6, -51.4], [0.6, -51.8]
    ];
    const lnCount = lanternSpots.length;
    const lnBaseInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.38, 0.48, 0.4, 6), stoneMat, lnCount);
    const lnShaftInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.24, 1.25, 6), stoneMat, lnCount);
    const lnFireInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.48, 0.46), glowMat, lnCount);
    const lnRoofInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.68, 0.46, 6), stoneMat, lnCount);
    lanternSpots.forEach(([lx, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 0.2, lz); dummy.updateMatrix(); lnBaseInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 1.0, lz); dummy.updateMatrix(); lnShaftInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 1.85, lz); dummy.updateMatrix(); lnFireInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 2.32, lz); dummy.updateMatrix(); lnRoofInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.68 });
    });
    lnBaseInst.instanceMatrix.needsUpdate = true;
    lnShaftInst.instanceMatrix.needsUpdate = true;
    lnFireInst.instanceMatrix.needsUpdate = true;
    lnRoofInst.instanceMatrix.needsUpdate = true;
    group.add(lnBaseInst, lnShaftInst, lnFireInst, lnRoofInst);

    // 4. Temizuya (手水舎 — Water Purification Pavilion with ladles, west courtyard)
    const tem = new THREE.Group();
    tem.position.set(SHRINE_TEMIZUYA_POS.x, 0, SHRINE_TEMIZUYA_POS.z);
    const temPillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), hinokiMat, 4);
    [[-1.6, -1.3], [1.6, -1.3], [-1.6, 1.3], [1.6, 1.3]].forEach(([px, pz], i) => {
      dummy.position.set(px, 1.6, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      temPillars.setMatrixAt(i, dummy.matrix);
    });
    temPillars.instanceMatrix.needsUpdate = true;
    const temRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.35, 4), copperRoofMat);
    temRoof.rotation.y = Math.PI / 4;
    temRoof.position.y = 3.85;
    const basin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 1.25), stoneMat);
    basin.position.y = 0.45;
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.92),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.92;
    const bambooMat = new THREE.MeshToonMaterial({ color: 0x6ba368, gradientMap: grad });
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 6), bambooMat);
    spout.rotation.z = Math.PI / 2;
    spout.position.set(0, 1.06, -0.45);
    // 2 instanced wooden hishaku ladles resting on the basin rail (1 draw call)
    const ladleCup = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.07, 0.11, 7), hinokiMat, 2);
    const ladleHandle = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 5), hinokiMat, 2);
    [-0.48, 0.48].forEach((lx, i) => {
      dummy.position.set(lx, 0.98, 0.18); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
      dummy.updateMatrix(); ladleCup.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 0.98, -0.1); dummy.rotation.set(Math.PI / 2, 0, 0); dummy.scale.setScalar(1);
      dummy.updateMatrix(); ladleHandle.setMatrixAt(i, dummy.matrix);
    });
    ladleCup.instanceMatrix.needsUpdate = true;
    ladleHandle.instanceMatrix.needsUpdate = true;
    tem.add(temPillars, temRoof, basin, water, spout, ladleCup, ladleHandle);
    group.add(tem);
    boxColliders.push({
      minX: SHRINE_TEMIZUYA_POS.x - 1.9, maxX: SHRINE_TEMIZUYA_POS.x + 1.9,
      minZ: SHRINE_TEMIZUYA_POS.z - 1.6, maxZ: SHRINE_TEMIZUYA_POS.z + 1.6
    });

    // 5. Haiden (拝殿 — Main Shrine Hall silhouette at north end of courtyard)
    const haiden = new THREE.Group();
    haiden.position.set(SHRINE_HAIDEN_POS.x, 0, SHRINE_HAIDEN_POS.z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.85, 7.6), stoneMat);
    plinth.position.y = 0.42;
    const steps = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.55, 1.5), hinokiMat);
    steps.position.set(0, 0.28, 4.45);
    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(14.2, 4.6, 5.2), darkWoodMat);
    hallBody.position.set(0, 3.15, -0.4);
    // 6 stout unpainted hinoki facade pillars (1 instanced draw call)
    const hallPillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.28, 4.8, 8), hinokiMat, 6);
    [-6.6, -4.0, -1.6, 1.6, 4.0, 6.6].forEach((px, i) => {
      dummy.position.set(px, 3.2, 2.75);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      hallPillars.setMatrixAt(i, dummy.matrix);
    });
    hallPillars.instanceMatrix.needsUpdate = true;
    // Double-tier copper-green traditional roof + ridge + katsuogi roof beams
    const roofLow = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.55, 8.8), copperRoofMat);
    roofLow.position.set(0, 5.75, 0.35);
    const roofHigh = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 6.8, 3.1, 4), copperRoofMat);
    roofHigh.rotation.y = Math.PI / 4;
    roofHigh.scale.set(1.9, 1.0, 0.92);
    roofHigh.position.set(0, 7.55, -0.2);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.42, 0.52), bronzeMat);
    ridge.position.set(0, 9.05, -0.2);
    const katsuogi = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.18, 1.35, 6), goldMat, 5);
    [-4.2, -2.1, 0, 2.1, 4.2].forEach((kx, i) => {
      dummy.position.set(kx, 9.35, -0.2);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      katsuogi.setMatrixAt(i, dummy.matrix);
    });
    katsuogi.instanceMatrix.needsUpdate = true;
    // Sacred Shimenawa (注連縄) straw rope & 5 instanced white Shide (紙垂) zigzag papers
    const shimenawa = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 8, 20, Math.PI), ropeMat);
    shimenawa.rotation.z = Math.PI;
    shimenawa.scale.set(1.5, 0.35, 1.0);
    shimenawa.position.set(0, 5.15, 2.95);
    const shideInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.68), paperMat, 5);
    [-3.2, -1.6, 0, 1.6, 3.2].forEach((sx, i) => {
      const sag = Math.cos((sx / 3.6) * 1.1) * 0.45;
      dummy.position.set(sx, 4.35 - sag * 0.4, 3.05);
      dummy.rotation.set(0, 0, (i % 2 === 0 ? 0.14 : -0.14));
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      shideInst.setMatrixAt(i, dummy.matrix);
    });
    shideInst.instanceMatrix.needsUpdate = true;
    // Saisenbako offering box + hanging bell rope + gold shrine crest
    const saisen = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 1.05), darkWoodMat);
    saisen.position.set(0, 1.32, 3.35);
    const bellRope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.4, 7), new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad }));
    bellRope.position.set(0, 3.45, 3.3);
    const hallCrest = new THREE.Mesh(new THREE.CircleGeometry(0.46, 14), goldMat);
    hallCrest.position.set(0, 6.45, 3.85);
    haiden.add(plinth, steps, hallBody, hallPillars, roofLow, roofHigh, ridge, katsuogi, shimenawa, shideInst, saisen, bellRope, hallCrest);
    group.add(haiden);
    boxColliders.push({
      minX: SHRINE_HAIDEN_POS.x - 8.6, maxX: SHRINE_HAIDEN_POS.x + 8.6,
      minZ: SHRINE_HAIDEN_POS.z - 4.4, maxZ: SHRINE_HAIDEN_POS.z + 4.4
    });

    // 6. Ema Rack (絵馬掛け, east courtyard) — interactive wish plaque display
    emaRackGroup = new THREE.Group();
    emaRackGroup.position.set(SHRINE_EMA_POS.x, 0, SHRINE_EMA_POS.z);
    emaRackGroup.rotation.y = SHRINE_EMA_POS.yaw;
    const emaPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.1, 2.65, 7), hinokiMat, 2);
    [-1.65, 1.65].forEach((px, i) => {
      dummy.position.set(px, 1.32, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
      dummy.updateMatrix(); emaPosts.setMatrixAt(i, dummy.matrix);
    });
    emaPosts.instanceMatrix.needsUpdate = true;
    const emaRoof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.24, 1.05), copperRoofMat);
    emaRoof.position.y = 2.68;
    const emaRails = new THREE.InstancedMesh(new THREE.BoxGeometry(3.3, 0.08, 0.08), darkWoodMat, 3);
    [2.18, 1.74, 1.3].forEach((ry, i) => {
      dummy.position.set(0, ry, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
      dummy.updateMatrix(); emaRails.setMatrixAt(i, dummy.matrix);
    });
    emaRails.instanceMatrix.needsUpdate = true;
    // 18 pre-hung decorative wooden ema plaques (1 instanced draw call)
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
    // Dynamic player-hung ema plaques (1 instanced draw call, grows as player hangs wishes)
    emaDynamicMesh = new THREE.InstancedMesh(emaGeo, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), 24);
    emaDynamicMesh.count = 0;
    emaRackGroup.add(emaPosts, emaRoof, emaRails, preEma, emaDynamicMesh);
    group.add(emaRackGroup);
    syncPlayerEmaPlaques(getShrineState());
    colliders.push({ x: SHRINE_EMA_POS.x, z: SHRINE_EMA_POS.z, r: 1.45 });

    // 7. Omikuji Stand (おみくじ授与所) & Tying Rack (結び所, east-north courtyard)
    const omi = new THREE.Group();
    omi.position.set(SHRINE_OMIKUJI_POS.x, 0, SHRINE_OMIKUJI_POS.z);
    omi.rotation.y = SHRINE_OMIKUJI_POS.yaw;
    const omiCounter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 1.3), hinokiMat);
    omiCounter.position.y = 0.52;
    const omiBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.35, 0.18), new THREE.MeshToonMaterial({ color: 0xf8f3e6, gradientMap: grad }));
    omiBack.position.set(0, 1.5, -0.55);
    const omiRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 1.85), copperRoofMat);
    omiRoof.position.y = 2.85;
    const omiValance = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.34, 0.12), new THREE.MeshToonMaterial({ color: 0xb91c1c, gradientMap: grad }));
    omiValance.position.set(0, 2.52, 0.62);
    const omiTex = makeSignTexture('おみくじ', 'WAKA · 和歌', '#fffbf0', '#991b1b', '#c59b5f');
    const omiSign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.72), new THREE.MeshBasicMaterial({ map: omiTex, side: THREE.DoubleSide }));
    omiSign.position.set(0, 2.02, 0.66);
    // Hexagonal fortune shaker box (みくじ筒) on counter
    const shaker = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.44, 6), darkWoodMat);
    shaker.position.set(0.42, 1.26, 0.18);
    // Small omikuji tying rack right beside the stand
    const tieFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.08), darkWoodMat);
    tieFrame.position.set(-2.35, 1.42, 0.15);
    const tiePosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 6), darkWoodMat, 2);
    [-3.12, -1.58].forEach((txp, i) => {
      dummy.position.set(txp, 0.75, 0.15); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
      dummy.updateMatrix(); tiePosts.setMatrixAt(i, dummy.matrix);
    });
    tiePosts.instanceMatrix.needsUpdate = true;
    // Instanced tied white paper fortunes (結びおみくじ, 1 draw call)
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
    omi.add(omiCounter, omiBack, omiRoof, omiValance, omiSign, shaker, tieFrame, tiePosts, omikujiTiedMesh);
    group.add(omi);
    colliders.push({ x: SHRINE_OMIKUJI_POS.x, z: SHRINE_OMIKUJI_POS.z, r: 1.55 });

    // 8. Instanced Meiji Jingu Cedar & Deep-Forest Canopy Grove (48 trees in 3 draw calls!)
    const treeSpots = [
      // Far northern cedar wall behind Haiden
      [-26, -63, 1.45], [-20, -64, 1.5], [-13, -64, 1.45], [-6, -65, 1.55], [1, -64, 1.45], [8, -63, 1.4], [15, -62, 1.35], [22, -59, 1.3],
      // West Meiji Jingu forest border
      [-26, -55, 1.4], [-24, -48, 1.35], [-25, -41, 1.35], [-22, -35, 1.3], [-21, -29, 1.3], [-17, -28, 1.2],
      [-22, -59, 1.4], [-19, -53, 1.25], [-20, -44, 1.2],
      // East Meiji Jingu forest border
      [14, -56, 1.35], [19, -51, 1.35], [15, -45, 1.25], [20, -40, 1.3], [13, -36, 1.2], [19, -32, 1.25], [11, -30, 1.2], [17, -26, 1.15],
      [10, -59, 1.35], [16, -54, 1.3], [11, -48, 1.2],
      // Mid & South Harajuku framing trees
      [-23, -22, 1.25], [-18, -21, 1.1], [20, -20, 1.15],
      [-24, -10, 1.15], [-23, 4, 1.1], [-24, 18, 1.15], [-21, 30, 1.1],
      [22, -8, 1.1], [22, 8, 1.15], [22, 24, 1.1], [19, 34, 1.05],
      [-14, 38, 1.1], [13, 38, 1.1], [-16, -33, 1.15], [7, -33, 1.15], [24, -46, 1.35], [-27, -34, 1.35],
      [23, -55, 1.3], [-27, -47, 1.4], [24, -36, 1.25]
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
    treeSpots.forEach(([x, z, sc], i) => {
      dummy.rotation.set(0, 0, 0);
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
        colliders.push({ x, z, r: 1.05 * sc });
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

  // Shared NPC, cosplay pedestrian & manga reader geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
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
      { ax: 0.4, az: 24, bx: 0.4, bz: -19, outfit: 0x8ee3c8, hair: 0x7c4a2d, speed: 1.45 }
    ];
    const legMat = Toon.toonMat(0x475569);
    const skinMat = Toon.toonMat(0xffe1c6);

    peds = routes.map((r, idx) => {
      const root = new THREE.Group();
      const t0 = (idx * 0.21) % 1;
      const x = r.ax + (r.bx - r.ax) * t0;
      const z = r.az + (r.bz - r.az) * t0;
      root.position.set(x, 0, z);
      root.add(Toon.makeContactShadow(0.5, 0.52));

      const legL = new THREE.Mesh(G.leg, legMat);
      legL.position.set(-0.11, 0.33, 0);
      const legR = new THREE.Mesh(G.leg, legMat);
      legR.position.set(0.11, 0.33, 0);

      const outfitMat = Toon.toonMat(r.outfit);
      const isDress = r.cosplay === 'maid' || r.cosplay === 'idol' || r.cosplay === 'lolita';
      const torso = new THREE.Mesh(isDress ? G.dress : G.torso, outfitMat);
      torso.position.y = isDress ? 0.98 : 1.02;

      const head = new THREE.Mesh(G.head, skinMat);
      head.position.y = 1.66;
      const hairMat = Toon.toonMat(r.hair);
      const hair = new THREE.Mesh(G.hair, hairMat);
      hair.position.y = 1.7;
      root.add(legL, legR, torso, head, hair);

      // Cosplay costume silhouettes & head props (reusing shared G.* geometries)
      if (r.cosplay === 'maid') {
        const apron = new THREE.Mesh(G.apron, Toon.toonMat(r.propColor));
        apron.position.set(0, 0.92, 0.27);
        const earMat = Toon.toonMat(r.accentColor);
        const earL = new THREE.Mesh(G.catEar, earMat);
        earL.position.set(-0.16, 1.98, 0.02);
        earL.rotation.z = 0.24;
        const earR = new THREE.Mesh(G.catEar, earMat);
        earR.position.set(0.16, 1.98, 0.02);
        earR.rotation.z = -0.24;
        root.add(apron, earL, earR);
      } else if (r.cosplay === 'idol') {
        const band = new THREE.Mesh(G.headband, Toon.toonMat(r.propColor));
        band.position.set(0, 1.74, 0.02);
        const bunL = new THREE.Mesh(G.twintail, hairMat);
        bunL.position.set(-0.34, 1.68, -0.06);
        const bunR = new THREE.Mesh(G.twintail, hairMat);
        bunR.position.set(0.34, 1.68, -0.06);
        root.add(band, bunL, bunR);
      } else if (r.cosplay === 'lolita') {
        const bowMat = Toon.toonMat(r.propColor);
        const bowL = new THREE.Mesh(G.bowWing, bowMat);
        bowL.position.set(-0.14, 1.99, 0.04);
        bowL.rotation.z = Math.PI / 2;
        const bowR = new THREE.Mesh(G.bowWing, bowMat);
        bowR.position.set(0.14, 1.99, 0.04);
        bowR.rotation.z = -Math.PI / 2;
        const lace = new THREE.Mesh(G.apron, Toon.toonMat(r.accentColor));
        lace.scale.set(0.75, 0.65, 1);
        lace.position.set(0, 0.98, 0.26);
        root.add(bowL, bowR, lace);
      } else if (r.cosplay === 'hero') {
        const cape = new THREE.Mesh(G.cape, Toon.toonMat(r.propColor));
        cape.position.set(0, 1.04, -0.32);
        cape.rotation.x = 0.22;
        const visor = new THREE.Mesh(G.headband, Toon.toonMat(r.accentColor));
        visor.position.set(0, 1.76, 0.04);
        root.add(cape, visor);
      }

      group.add(root);

      return {
        root, legL, legR, x, z,
        ax: r.ax, az: r.az, bx: r.bx, bz: r.bz,
        cosplay: r.cosplay || null,
        dir: idx % 2 === 0 ? 1 : -1,
        t: t0, speed: r.speed,
        phase: idx * 1.3,
        bubbleCd: 2.2 + idx * 0.95
      };
    });
  }

  // Cycle 301: 3 seated manga-reading NPCs on instanced benches holding code-generated open manga.
  function buildMangaReaders(group, grad) {
    const G = getCharGeo();
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // Shared instanced benches (2 draw calls total for all 3 benches!)
    const benchCount = MANGA_READERS.length;
    const benchSeatInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.55, 0.14, 0.62),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      benchCount
    );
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

    mangaReaders = MANGA_READERS.map((def, idx) => {
      const root = new THREE.Group();
      root.position.set(def.x, 0, def.z);
      root.rotation.y = def.yaw || 0;

      const pantsMat = Toon.toonMat(def.pants || 0x475569);
      const legL = new THREE.Mesh(G.seatedLeg, pantsMat);
      legL.position.set(-0.13, 0.56, 0.24);
      const legR = new THREE.Mesh(G.seatedLeg, pantsMat);
      legR.position.set(0.13, 0.56, 0.24);

      const outfitMat = Toon.toonMat(def.outfit || 0x60a5fa);
      const torso = new THREE.Mesh(G.torso, outfitMat);
      torso.scale.set(0.95, 0.88, 0.95);
      torso.position.set(0, 0.96, 0);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.54, 0.04);
      headGroup.rotation.x = 0.26; // Looking down at manga
      const head = new THREE.Mesh(G.head, skinMat);
      const hair = new THREE.Mesh(G.hair, Toon.toonMat(def.hair || 0x2d2424));
      hair.position.y = 0.04;
      headGroup.add(head, hair);

      // Open manga book held in front of chest with animated page-flip leaf
      const bookGroup = new THREE.Group();
      bookGroup.position.set(0, 1.05, 0.44);
      bookGroup.rotation.x = -0.58;
      const cover = new THREE.Mesh(G.bookCover, Toon.toonMat(def.bookColor || 0xf43f5e));
      const pageL = new THREE.Mesh(G.bookPage, pageMat);
      pageL.position.set(-0.11, 0.032, 0);
      pageL.rotation.z = 0.14;
      const pageR = new THREE.Mesh(G.bookPage, pageMat);
      pageR.position.set(0.11, 0.032, 0);
      pageR.rotation.z = -0.14;
      const flipPivot = new THREE.Group();
      flipPivot.position.set(0, 0.048, 0);
      const pageLeaf = new THREE.Mesh(G.pageLeaf, pageMat);
      pageLeaf.rotation.x = -Math.PI / 2;
      pageLeaf.position.set(0.1, 0, 0);
      flipPivot.add(pageLeaf);
      bookGroup.add(cover, pageL, pageR, flipPivot);

      root.add(legL, legR, torso, headGroup, bookGroup);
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
        headGroup,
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
    activeBubbles.push({ el, ped: anchor, lineId: uniqueId || line.id, life: 4.8 });
  }

  function spawnPedBubble(ped, isBump) {
    if (!bubbleLayer || labelsHidden || activeBubbles.length >= 2) return;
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

    // 6. 10 Strolling Harajuku Pedestrians (4 cosplay variants + 6 fashion peds)
    buildPedestrians(group);

    // 7. 3 Seated Manga Readers on benches/edges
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

    // 8b. Harajuku fashion shop storefront counters (zero extra 3D meshes)
    const openHarajukuFashionShop = (shopCfg) => {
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
    const hjFashionDefs = [
      {
        id: 'hj_closet',
        nameKo: '파스텔 클로젯 (하라주쿠)',
        nameJa: 'パステルクロゼット',
        x: -6.2,
        z: 4.5,
        r: 4.0,
        jpLabel: '買い物 · 服屋',
        subLabel: '파스텔 클로젯 옷가게'
      },
      {
        id: 'hj_ribbon',
        nameKo: '리본 부티크 (하라주쿠)',
        nameJa: 'リボンブティック',
        x: 6.2,
        z: 2.0,
        r: 4.0,
        jpLabel: '買い物 · 服屋',
        subLabel: '리본 부티크 옷가게'
      }
    ];
    shopInteractables = hjFashionDefs.map((cfg) => {
      const target = {
        id: cfg.id,
        x: cfg.x,
        z: cfg.z,
        r: cfg.r,
        jpLabel: cfg.jpLabel,
        subLabel: cfg.subLabel,
        labelEl: makeLabel(
          'world-marker interactive-marker shop-door-badge',
          `<span class="nb-name">🛍️ ${cfg.nameKo}</span><span class="nb-title">옷가게 · 의상 & 코스튬</span>`
        ),
        onInteract: () => openHarajukuFashionShop({
          id: cfg.id, nameKo: cfg.nameKo, nameJa: cfg.nameJa, icon: '🛍️'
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
      approxDrawCalls: meshCount + instancedCount + pointsCount,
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

    // 3b. Seated manga readers: cheap head-bob + periodic page-flip + proximity interact
    for (const r of mangaReaders) {
      const t = time + r.phase;
      r.headGroup.rotation.x = 0.26 + Math.sin(t * 1.4) * 0.05;
      r.headGroup.rotation.y = Math.sin(t * 0.55) * 0.08;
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

  function getMapOverview() {
    if (!active) return null;
    return {
      titleKo: '하라주쿠 · 메이지신궁 지도',
      subtitleKo: '다케시타 거리 · 에마·오미쿠지 · 메이지신궁',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#f6edf2',
      rects: [
        ...HARAJUKU_SHOPS.map((sh) => ({
          x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(244, 167, 193, 0.78)'
        })),
        { x: SHRINE_HAIDEN_POS.x, z: SHRINE_HAIDEN_POS.z, w: 16.8, d: 7.6, color: '#3b6054' }
      ],
      landmarks: [
        { x: SHRINE_HAIDEN_POS.x, z: SHRINE_HAIDEN_POS.z, label: '메이지신궁 배전', kind: 'landmark', color: '#15803d' },
        { x: SHRINE_TORII_POS.x, z: SHRINE_TORII_POS.z, label: '신궁 도리이', kind: 'landmark', color: '#16a34a' },
        { x: SHRINE_EMA_POS.x, z: SHRINE_EMA_POS.z, label: '에마 소원판', kind: 'landmark', color: '#d97706' },
        { x: SHRINE_OMIKUJI_POS.x, z: SHRINE_OMIKUJI_POS.z, label: '와카 오미쿠지', kind: 'landmark', color: '#dc2626' },
        { x: 0, z: 6, label: '다케시타 거리', kind: 'landmark', color: '#ec4899' },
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
      isMissingSchema: emaIsMissingSchema
    },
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
