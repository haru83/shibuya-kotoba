// Phase 3: Kyoto Traditional Village (교토 마을 · city:kyoto)
// Lazy-loaded via KotobaZones + KotobaLazy when unlocking/entering zone 'kyoto'.
// Features:
//   - Landmarks: Gion Machiya wooden lattice street (6 virtual shops, zero real brands),
//     Fushimi Inari red Senbon Torii tunnel entrance + fox statues + Fushimi Underground Corridor
//     (후시미 지하 회랑 15F dungeon portal at the north end of the torii tunnel, cycle 311),
//     Kagetsu Ryokan & East Moss Garden brook footbridge, Uji Matcha Tea House,
//     Kotoba Kimono Rental (cycle 305 clothing shop category), Arashiyama-inspired Bamboo Forest
//   - Calm wood brown / moss green / evening lantern amber palette (distinct from Shibuya/Harajuku/Asakusa)
//   - 12 Kyoto NPCs (8 dedicated lessons: advanced keigo sonkeigo/kenjougo, ryokan hospitality,
//     tea ceremony, kimono fitting, Kyoto euphemisms + explanations; 4 role-matched keigo lessons)
//   - 18 Kyoto-only pedestrian lines + 4 bump lines (zero overlap with Shibuya/Harajuku/Asakusa)
//   - Shinkansen Ticket Unlock Quest (指定席/自由席/のぞみ/片道/往復/特急券) & pure unlock helpers
//   - Dedicated recorded Kyoto voices (18 ped + 4 bump + 8 custom lessons + Shinkansen quest = 50 MP3s)
//   - 0 new GLB files, canvas textures <= 512px, instanced repeating props within draw-call budget
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const WORLD_HALF_X = 54;
  const WORLD_HALF_Z = 76;
  const PLAY_MIN_X = -26;
  const PLAY_MAX_X = 26;
  const PLAY_MIN_Z = -56;
  const PLAY_MAX_Z = 50;

  const STATION_EXIT = { x: 0, z: 46 };
  const ENTRY_SPAWN = { x: 0, z: 40, yaw: Math.PI };
  const OSAKA_TICKET_POS = { x: -7.6, z: 43.2 };
  const OSAKA_RETURN_SPAWN = { x: -5.4, z: 39.8, yaw: Math.PI };
  const KAIDO_ROAD_EXIT = { x: 12.5, z: 43.0 };
  const KAIDO_ROAD_SPAWN = { x: 10.5, z: 40.2, yaw: Math.PI };
  // Cycle 311: Fushimi Underground Corridor 15F dungeon entrance at north end of Senbon Torii tunnel
  const FUSHIMI_DUNGEON_ENTRANCE = { x: 0, z: -55.0 };
  const FUSHIMI_DUNGEON_RETURN = { x: 0, z: -50.0, yaw: 0 };

  function spawnFor(from) {
    if (from === 'dungeon' || from === 'fushimi') {
      return { x: FUSHIMI_DUNGEON_RETURN.x, z: FUSHIMI_DUNGEON_RETURN.z, yaw: FUSHIMI_DUNGEON_RETURN.yaw };
    }
    if (from === 'osaka') {
      return { x: OSAKA_RETURN_SPAWN.x, z: OSAKA_RETURN_SPAWN.z, yaw: OSAKA_RETURN_SPAWN.yaw };
    }
    if (from === 'road_kaido') {
      return { x: KAIDO_ROAD_SPAWN.x, z: KAIDO_ROAD_SPAWN.z, yaw: KAIDO_ROAD_SPAWN.yaw };
    }
    return { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: ENTRY_SPAWN.yaw };
  }

  // Landmark reference coordinates
  const GION_GATE_POS = { x: 0, z: 27 };
  const FUSHIMI_TORII_POS = { x: 0, z: -31 };
  const BAMBOO_PATH_POS = { x: -20, z: 0 };
  const MOSS_GARDEN_POS = { x: 18, z: 4 };
  const RICKSHAW_POS = { x: 7.4, z: 34.0 };
  const KIMONO_COUNTER_POS = { x: -5.6, z: 3.6 };

  // 18 Dedicated Kyoto-only pedestrian chat lines (zero overlap with
  // Shibuya, Harajuku, or Asakusa pools).
  const KYOTO_PED_LINES = [
    {
      id: 'ky_ped_01',
      jp: '祇園の石畳に夕方の行灯がともると、とても落ち着いた雰囲気ですね。',
      pronunciation: 'ぎおんのいしだたみにゆうがたのあんどんがともると、とてもおちついたふんいきですね。',
      ko: '기온 돌바닥에 저녁 등롱이 켜지면 참 차분한 분위기가 나네요.',
      audio: 'assets/audio/kyoto/ky_ped_01.mp3'
    },
    {
      id: 'ky_ped_02',
      jp: '伏見稲荷の赤い千本鳥居、奥までずっと続いていて圧巻ですね！',
      pronunciation: 'ふしみいなりのあかいせんぼんとりい、おくまでずっとつづいていてあっかんですね！',
      ko: '후시미이나리의 붉은 천본 도리이, 안쪽까지 끝없이 이어져 있어서 압권이네요!',
      audio: 'assets/audio/kyoto/ky_ped_02.mp3'
    },
    {
      id: 'ky_ped_03',
      jp: '京都の町家は木の格子が細かくて、見るだけで心が和みます。',
      pronunciation: 'きょうとのまちやはきのこうしがこまかくて、みるだけでこころがなごみます。',
      ko: '교토 마치야는 나무 격자가 섬세해서 보기만 해도 마음이 편안해져요.',
      audio: 'assets/audio/kyoto/ky_ped_03.mp3'
    },
    {
      id: 'ky_ped_04',
      jp: '西の竹林からサラサラと葉が揺れる音が聞こえて心地よいですね。',
      pronunciation: 'にしのちくりんからサラサラとはがゆれるおとがきこえてここちよいですね。',
      ko: '서쪽 대나무 숲에서 사각사각 잎사귀 흔들리는 소리가 들려서 기분이 좋네요.',
      audio: 'assets/audio/kyoto/ky_ped_04.mp3'
    },
    {
      id: 'ky_ped_05',
      jp: '宇治抹茶と季節の和菓子をいただきながら、苔庭を眺めたいです。',
      pronunciation: 'うじまっちゃときせつのわがしをいただきながら、こけにわをながめたいです。',
      ko: '우지 말차와 계절 화과자를 먹으면서 이끼 정원을 바라보고 싶어요.',
      audio: 'assets/audio/kyoto/ky_ped_05.mp3'
    },
    {
      id: 'ky_ped_06',
      jp: '東京からのぞみ号に乗ったら、京都まであっという間でしたね！',
      pronunciation: 'とうきょうからのぞみごうにのったら、きょうとまであっというまでしたね！',
      ko: '도쿄에서 노조미호를 타니 교토까지 금세 도착했네요!',
      audio: 'assets/audio/kyoto/ky_ped_06.mp3'
    },
    {
      id: 'ky_ped_07',
      jp: '花見小路で舞妓さんをお見かけしても、静かに見守るのがマナーですよ。',
      pronunciation: 'はなみこうじでまいこさんをおみかけしても、しずかにみまもるのがマナーですよ。',
      ko: '하나미코지에서 마이코를 마주쳐도 조용히 지켜보는 게 예절이에요.',
      audio: 'assets/audio/kyoto/ky_ped_07.mp3'
    },
    {
      id: 'ky_ped_08',
      jp: '老舗旅館の女将さんは、本当に美しい敬語でお迎えくださいますね。',
      pronunciation: 'しにせりょかんのおかみさんは、ほんとうにうつくしいけいごでおむかえくださいますね。',
      ko: '노포 료칸의 오카미님은 정말 아름다운 경어로 맞이해 주시네요.',
      audio: 'assets/audio/kyoto/ky_ped_08.mp3'
    },
    {
      id: 'ky_ped_09',
      jp: '京都の言葉はやわらかくて、「おこしやす」と聞くと旅の実感が湧きます。',
      pronunciation: 'きょうとのことばはやわらかくて、「おこしやす」ときくとたびのじっかんがわきます。',
      ko: '교토 말씨는 부드러워서 "오코시야스"라고 들으면 여행 온 실감이 나요.',
      audio: 'assets/audio/kyoto/ky_ped_09.mp3'
    },
    {
      id: 'ky_ped_10',
      jp: '小川に架かる木の橋と苔の緑が、京都らしい静けさですね。',
      pronunciation: 'おがわにかかるきのはしとこけのみどりが、きょうとらしいしずけさですね。',
      ko: '개울 위에 놓인 나무 다리와 이끼 초록빛이 교토다운 고즈넉함이네요.',
      audio: 'assets/audio/kyoto/ky_ped_10.mp3'
    },
    {
      id: 'ky_ped_11',
      jp: '茶道庵でお茶を一服いただく前に、一礼する所作が素敵ですね。',
      pronunciation: 'さどうあんでおちゃをいっぷくいただくまえに、いちれいするしょさがすてきですね。',
      ko: '다도암에서 차 한 잔을 받기 전에 가볍게 인사하는 몸가짐이 멋지네요.',
      audio: 'assets/audio/kyoto/ky_ped_11.mp3'
    },
    {
      id: 'ky_ped_12',
      jp: '落ち着いた色合いの着物を借りて、竹林の小道を散歩しましょうか。',
      pronunciation: 'おちついたいろあいのきものをかりて、ちくりんのこみちをさんぽしましょうか。',
      ko: '차분한 색감의 기모노를 빌려서 대나무 숲 오솔길을 산책해 볼까요.',
      audio: 'assets/audio/kyoto/ky_ped_12.mp3'
    },
    {
      id: 'ky_ped_13',
      jp: '伏見の狐の像には、赤い前掛けが丁寧に結ばれていますね。',
      pronunciation: 'ふしみのきつねのぞうには、あかいまえかけがていねいにむすばれていますね。',
      ko: '후시미 여우 석상에는 붉은 턱받이가 정성스레 묶여 있네요.',
      audio: 'assets/audio/kyoto/ky_ped_13.mp3'
    },
    {
      id: 'ky_ped_14',
      jp: '京都の甘味処で、わらび餅とほうじ茶を味わって帰りたいなあ。',
      pronunciation: 'きょうとのかんみどころで、わらびもちとほうじちゃをあじわってかえりたいなあ。',
      ko: '교토 화과자점에서 와라비모치와 호지차를 맛보고 돌아가고 싶네요.',
      audio: 'assets/audio/kyoto/ky_ped_14.mp3'
    },
    {
      id: 'ky_ped_15',
      jp: '古い京扇子や清水焼を眺めていると、職人の技に感心しますね。',
      pronunciation: 'ふるいきょうせんすやきよみずやきをながめていると、しょくにんのわざにかんしんしますね。',
      ko: '고풍스러운 교토 부채와 기요미즈 도자기를 구경하니 장인의 솜씨에 감탄하게 돼요.',
      audio: 'assets/audio/kyoto/ky_ped_15.mp3'
    },
    {
      id: 'ky_ped_16',
      jp: '京都では遠回しな言い方にも、相手を気遣う心が込められているそうです。',
      pronunciation: 'きょうとではとおまわしないいかたにも、あいてをきづかうこころがこめられているそうです。',
      ko: '교토에서는 완곡한 말투에도 상대를 배려하는 마음이 담겨 있다고 해요.',
      audio: 'assets/audio/kyoto/ky_ped_16.mp3'
    },
    {
      id: 'ky_ped_17',
      jp: '帰りの新幹線は指定席を取っておいたので、窓側でゆっくり休めます。',
      pronunciation: 'かえりのしんかんせんはしていせきをとっておいたので、まどがわでゆっくりやすめます。',
      ko: '돌아가는 신칸센은 지정석을 잡아 두어서 창가에서 느긋하게 쉴 수 있어요.',
      audio: 'assets/audio/kyoto/ky_ped_17.mp3'
    },
    {
      id: 'ky_ped_18',
      jp: '苔むした石灯籠に灯る明かりが、古都の夕暮れを優しく照らしています。',
      pronunciation: 'こけむしたいしどうろうにともるあかりが、ことのゆうぐれをやさしくてらしています。',
      ko: '이끼 낀 석등에 켜진 불빛이 고도의 저녁놀을 부드럽게 비추고 있어요.',
      audio: 'assets/audio/kyoto/ky_ped_18.mp3'
    }
  ];

  // 4 Kyoto-only pedestrian bump lines (zero overlap with Shibuya/Harajuku/Asakusa).
  const KYOTO_BUMP_LINES = [
    {
      id: 'ky_bump_01',
      jp: 'あら、すみません！祇園の格子戸に見とれてしまいました。',
      pronunciation: 'あら、すみません！ぎおんのこうしどにみとれてしまいました。',
      ko: '어머, 죄송합니다! 기온 격자문에 넋을 잃고 보고 있었네요.',
      audio: 'assets/audio/kyoto/ky_bump_01.mp3'
    },
    {
      id: 'ky_bump_02',
      jp: '大変失礼いたしました。お怪我はございませんか？',
      pronunciation: 'たいへんしつれいいたしました。おけがはございませんか？',
      ko: '대단히 실례했습니다. 다치신 곳은 없으신가요?',
      audio: 'assets/audio/kyoto/ky_bump_02.mp3'
    },
    {
      id: 'ky_bump_03',
      jp: 'あっ、申し訳ありません！抹茶の包み、無事でしたか？',
      pronunciation: 'あっ、もうしわけありません！まっちゃのつつみ、ぶじでしたか？',
      ko: '앗, 죄송합니다! 말차 꾸러미는 무사한가요?',
      audio: 'assets/audio/kyoto/ky_bump_03.mp3'
    },
    {
      id: 'ky_bump_04',
      jp: '失礼いたしました！石畳は少し滑りやすいのでお気をつけくださいね。',
      pronunciation: 'しつれいいたしました！いしだたみはすこしすべりやすいのでおきをつけくださいね。',
      ko: '실례했습니다! 돌바닥이 조금 미끄러우니 조심하세요.',
      audio: 'assets/audio/kyoto/ky_bump_04.mp3'
    }
  ];

  // Shinkansen Unlock Quest Lesson (Shibuya/Tokyo Station -> Kyoto Station)
  // Covers: 新幹線, のぞみ, 指定席, 自由席, 片道, 往復, 特急券.
  const SHINKANSEN_TICKET_LESSON = {
    id: 'ky_quest_shinkansen_ticket',
    completionKind: 'zoneLessons',
    title: '신칸센 매표소: 교토행 노조미 표 사기',
    category: 'hospitality',
    level: 2,
    audioFiles: [
      'assets/audio/kyoto/ky_quest_shinkansen_ticket_t1.mp3',
      'assets/audio/kyoto/ky_quest_shinkansen_ticket_t2.mp3',
      'assets/audio/kyoto/ky_quest_shinkansen_ticket_t3.mp3',
      'assets/audio/kyoto/ky_quest_shinkansen_ticket_t4.mp3'
    ],
    dialogue: [
      {
        speaker: '승객',
        text: 'すみません、京都行きの新幹線の切符を購入したいのですが。',
        pronunciation: 'すみません、きょうといきのしんかんせんのきっぷをこうにゅうしたいのですが。',
        translation: '실례합니다, 교토행 신칸센 표를 구매하고 싶은데요.'
      },
      {
        speaker: '신칸센 역무원',
        text: 'かしこまりました。のぞみ号をご利用ですか？片道と往復のどちらになさいますか？',
        pronunciation: 'かしこまりました。のぞみごうをごりようですか？かたみちとおうふくのどちらになさいますか？',
        translation: '알겠습니다. 노조미호를 이용하시나요? 편도와 왕복 중 어느 쪽으로 하시겠습니까?'
      },
      {
        speaker: '승객',
        text: '往復でお願いします。指定席と自由席、どちらがおすすめでしょうか？',
        pronunciation: 'おうふくでおねがいします。していせきとじゆうせき、どちらがおすすめでしょうか？',
        translation: '왕복으로 부탁드립니다. 지정석과 자유석 중 어느 쪽이 좋을까요?'
      },
      {
        speaker: '신칸센 역무원',
        text: '本日は混み合っておりますので、指定席の特急券が安心でございます。窓側をお取りいたしました！',
        pronunciation: 'ほんじつはこみあっておりますので、していせきのとっきゅうけんがあんしんでございます。まどがわをおとりいたしました！',
        translation: '오늘은 혼잡하므로 지정석 특급권이 안심됩니다. 창가 좌석으로 예약해 드렸습니다!'
      }
    ],
    grammarPoints: [
      {
        rule: '指定席 (していせき) vs 自由席 (じゆうせき)',
        explanation: '신칸센 좌석은 자리가 정해진 「指定席(지정석)」과 빈자리에 앉는 「自由席(자유석)」으로 나뉩니다. 혼잡한 날에는 지정석 예약이 안전합니다.'
      },
      {
        rule: 'のぞみ号 · 特急券 (とっきゅうけん)',
        explanation: '도쿄–교토 구간의 가장 빠른 신칸센이 「のぞみ(노조미)」이며, 승차권 외에 특급 요금표인 「特急券(특급권)」이 함께 필요합니다.'
      }
    ],
    vocab: [
      { word: '新幹線', reading: 'しんかんせん', meaning: '신칸센 (일본 고속철도)' },
      { word: 'のぞみ', reading: 'のぞみ', meaning: '노조미 (도카이도 신칸센 최속 열차)' },
      { word: '指定席', reading: 'していせき', meaning: '지정석' },
      { word: '自由席', reading: 'じゆうせき', meaning: '자유석' },
      { word: '片道', reading: 'かたみち', meaning: '편도' },
      { word: '往復', reading: 'おうふく', meaning: '왕복' },
      { word: '特急券', reading: 'とっきゅうけん', meaning: '특급권' }
    ],
    quiz: [
      {
        question: '신칸센에서 미리 좌석 번호를 배정받아 안심하고 앉을 수 있는 좌석을 뜻하는 단어는?',
        options: ['指定席', '自由席', '片道', '改札'],
        answer: '指定席',
        explanation: '「指定席(していせき)」은 좌석이 지정된 자리이고, 「自由席(じゆうせき)」은 빈자리에 자유롭게 앉는 좌석입니다.\n주요 단어\n・指定席(していせき): 지정석\n・自由席(じゆうせき): 자유석\n・特急券(とっきゅうけん): 특급권'
      },
      {
        question: '도쿄에서 교토까지 가장 빠르게 운행하는 도카이도 신칸센 열차 이름은?',
        options: ['のぞみ', '片道', '往復', '普通'],
        answer: 'のぞみ',
        explanation: '「のぞみ(노조미)」는 도쿄–교토–신오사카 구간을 가장 빠르게 잇는 신칸센 열차입니다.\n주요 단어\n・新幹線(しんかんせん): 신칸센\n・のぞみ: 노조미호\n・往復(おうふく): 왕복'
      }
    ]
  };

  // 8 Dedicated Kyoto Custom Lessons (advanced keigo sonkeigo/kenjougo,
  // ryokan hospitality, tea ceremony, kimono rental, Kyoto euphemisms + explanations,
  // Fushimi shrine worship, Uji matcha tea house, bamboo forest seasons).
  const CUSTOM_LESSONS = {
    ky_lesson_ryokan_okami: {
      id: 'ky_lesson_ryokan_okami',
      completionKind: 'zoneLessons',
      title: '카게츠 료칸: 오카미의 영접과 존경어·겸양어 심화',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/kyoto/ky_lesson_ryokan_okami_t1.mp3',
        'assets/audio/kyoto/ky_lesson_ryokan_okami_t2.mp3',
        'assets/audio/kyoto/ky_lesson_ryokan_okami_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '료칸 오카미',
          text: '本日は花月旅館へお越しいただき、誠にありがとうございます。お部屋へご案内いたします。',
          pronunciation: 'ほんじつはかげつりょかんへおこしいただき、まことにありがとうございます。おへやへごあんないいたします。',
          translation: '오늘 카게츠 료칸을 찾아 주셔서 진심으로 감사드립니다. 객실로 안내해 드리겠습니다.'
        },
        {
          speaker: '투숙객',
          text: '素敵なお庭ですね。夕食は何時からいただけますか？',
          pronunciation: 'すてきなおにわですね。ゆうしょくはなんじからいただけますか？',
          translation: '멋진 정원이네요. 저녁 식사는 몇 시부터 먹을 수 있을까요?'
        },
        {
          speaker: '료칸 오카미',
          text: '六時半にお部屋へお持ちいたします。どうぞごゆっくりお寛ぎくださいませ。',
          pronunciation: 'ろくじはんにおへやへおもちいたします。どうぞごゆっくりおくつろぎくださいませ。',
          translation: '6시 반에 객실로 가져다드리겠습니다. 부디 편안히 쉬시기 바랍니다.'
        }
      ],
      grammarPoints: [
        {
          rule: 'お越しいただく (존경어) vs ご案内いたす (겸양어)',
          explanation: '상대의 방문을 높일 때는 「お越しいただく」, 나의 안내 행위를 낮출 때는 「ご案内いたす」를 씁니다. 료칸 응대의 핵심 경어 쌍입니다.'
        },
        {
          rule: 'お寛ぎくださいませ (편안히 쉬세요)',
          explanation: '「寛ぐ(くつろぐ, 편히 쉬다)」의 극존칭으로, 료칸이나 고급 호텔에서 손님에게 자주 건네는 격식 있는 인사입니다.'
        }
      ],
      vocab: [
        { word: '旅館', reading: 'りょかん', meaning: '료칸 (일본 전통 여관)' },
        { word: 'お越しいただく', reading: 'おこしいただく', meaning: '방문해 주시다 (고급 경어)' },
        { word: 'お寛ぎください', reading: 'おくつろぎください', meaning: '편안히 쉬세요' }
      ],
      quiz: [
        {
          question: '료칸 오카미가 "객실로 안내해 드리겠습니다"라고 겸양어로 정중히 말할 때 알맞은 표현은?',
          options: [
            'お部屋へご案内いたします。',
            'お部屋へお越しください。',
            'お部屋へいらっしゃいます。',
            'お部屋を召し上がります。'
          ],
          answer: 'お部屋へご案内いたします。',
          explanation: '자신의 행동을 낮추어 말할 때는 「ご〜いたします(겸양어)」를 써서 「ご案内いたします」라고 합니다.\n주요 단어\n・旅館(りょかん): 료칸\n・ご案内いたす(ごあんないいたす): 안내해 드리다\n・お寛ぎください(おくつろぎください): 편히 쉬세요'
        }
      ]
    },
    ky_lesson_tea_ceremony: {
      id: 'ky_lesson_tea_ceremony',
      completionKind: 'zoneLessons',
      title: '정심 다도암: 一期一会와 다실의 예절 표현',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/kyoto/ky_lesson_tea_ceremony_t1.mp3',
        'assets/audio/kyoto/ky_lesson_tea_ceremony_t2.mp3',
        'assets/audio/kyoto/ky_lesson_tea_ceremony_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '다도 선생',
          text: 'ようこそ静心茶道庵へ。茶の湯では「一期一会」の心を大切にいたします。',
          pronunciation: 'ようこそせいしんさどうあんへ。ちゃのゆでは「いちごいちえ」のこころをたいせつにいたします。',
          translation: '정심 다도암에 잘 오셨습니다. 다도에서는 "일기일회(평생 단 한 번의 만남)"의 마음을 소중히 여깁니다.'
        },
        {
          speaker: '제자',
          text: 'お先に失礼いたします。お点前頂戴いたします。',
          pronunciation: 'おさきにしつれいいたします。おてまえちょうだいいたします。',
          translation: '먼저 실례하겠습니다. 정성껏 타 주신 차를 감사히 받겠습니다.'
        },
        {
          speaker: '다도 선생',
          text: 'お椀を二度回してからお召し上がりくださいませ。お菓子もご一緒にどうぞ。',
          pronunciation: 'おわんをにどまわしてからおめしあがりくださいませ。おかしもごいっしょにどうぞ。',
          translation: '찻잔을 두 번 돌린 뒤 드시기 바랍니다. 화과자도 함께 드세요.'
        }
      ],
      grammarPoints: [
        {
          rule: '一期一会 (いちごいちえ)',
          explanation: '다도에서 유래한 사자성어로 "평생에 단 한 번뿐인 만남이니 매 순간 정성을 다한다"는 뜻을 담고 있습니다.'
        },
        {
          rule: 'お点前頂戴いたします · お召し上がりください',
          explanation: '차를 받을 때는 겸양어 「頂戴いたします(감사히 받겠습니다)」, 차를 권할 때는 존경어 「お召し上がりください(드세요)」를 사용합니다.'
        }
      ],
      vocab: [
        { word: '一期一会', reading: 'いちごいちえ', meaning: '일기일회 (평생 단 한 번의 소중한 만남)' },
        { word: 'お点前', reading: 'おてまえ', meaning: '차를 달이고 내어주는 솜씨·예법' },
        { word: '頂戴いたします', reading: 'ちょうだいいたします', meaning: '감사히 받겠습니다 (겸양어)' }
      ],
      quiz: [
        {
          question: '다도에서 "평생 단 한 번의 만남이므로 정성을 다한다"는 마음을 뜻하는 사자성어는?',
          options: ['一期一会', '千本鳥居', '自由席', '食べ歩き'],
          answer: '一期一会',
          explanation: '「一期一会(いちごいちえ)」는 다도 정신을 상징하는 대표적인 표현입니다.\n주요 단어\n・一期一会(いちごいちえ): 일기일회\n・お点前(おてまえ): 다도 예법\n・頂戴いたします(ちょうだいいたします): 감사히 받겠습니다'
        }
      ]
    },
    ky_lesson_kimono_rental: {
      id: 'ky_lesson_kimono_rental',
      completionKind: 'zoneLessons',
      title: '코토바 기모노 대여점: 기모노 선택과 존경어 「お召しになる」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/kyoto/ky_lesson_kimono_rental_t1.mp3',
        'assets/audio/kyoto/ky_lesson_kimono_rental_t2.mp3',
        'assets/audio/kyoto/ky_lesson_kimono_rental_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '기모노 대여 직원',
          text: 'いらっしゃいませ。今日はどのようなお色のお着物をお召しになりますか？',
          pronunciation: 'いらっしゃいませ。きょうはどのようなおいろのおきものをおめしになりますか？',
          translation: '어서 오세요. 오늘은 어떤 색상의 기모노를 입으시겠습니까?'
        },
        {
          speaker: '손님',
          text: '京都の街に合う、落ち着いた苔色か紺色を探しています。',
          pronunciation: 'きょうとのまちにあう、おちついたこけいろかこんいろをさがしています。',
          translation: '교토 거리에 어울리는 차분한 이끼색이나 남색을 찾고 있어요.'
        },
        {
          speaker: '기모노 대여 직원',
          text: 'こちらの帯を合わせますと素敵でございますよ。奥で着付けを承ります。',
          pronunciation: 'こちらのおびをあわせますとすてきでございますよ。おくできつけをうけたまわります。',
          translation: '이 오비를 맞추시면 정말 멋집니다. 안쪽에서 기모노 착장을 도와드리겠습니다.'
        }
      ],
      grammarPoints: [
        {
          rule: 'お召しになる (着る의 존경어)',
          explanation: '손님이 옷을 입는 동작을 높일 때는 「着る」 대신 존경어 「お召しになる」를 씁니다. 의류 매장이나 기모노 대여점에서 자주 쓰입니다.'
        },
        {
          rule: '承る (うけたまわる · 受ける/聞く의 겸양어)',
          explanation: '「着付けを承ります」는 "기모노 착장을 맡아 도와드리겠습니다"라는 격식 있는 겸양 표현입니다.'
        }
      ],
      vocab: [
        { word: 'お召しになる', reading: 'おめしになる', meaning: '입으시다 (着る의 존경어)' },
        { word: '着付け', reading: 'きつけ', meaning: '기모노를 차려입기(착장)' },
        { word: '承る', reading: 'うけたまわる', meaning: '삼가 받다, 맡다 (겸양어)' }
      ],
      quiz: [
        {
          question: '기모노 대여 직원이 손님에게 "어떤 기모노를 입으시겠습니까?"라고 존경어로 물을 때 동사 「着る」 대신 쓰는 말은?',
          options: ['お召しになる', '承る', '頂戴する', '拝見する'],
          answer: 'お召しになる',
          explanation: '「着る(입다)」의 존경어는 「お召しになる(おめしになる)」입니다.\n주요 단어\n・お召しになる(おめしになる): 입으시다\n・着付け(きつけ): 기모노 착장\n・承る(うけたまわる): 맡다(겸양어)'
        }
      ]
    },
    ky_lesson_maiko_euphemism: {
      id: 'ky_lesson_maiko_euphemism',
      completionKind: 'zoneLessons',
      title: '기온의 마이코: 교토 완곡 표현 「ぶぶ漬け」 맛보기와 해설',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/kyoto/ky_lesson_maiko_euphemism_t1.mp3',
        'assets/audio/kyoto/ky_lesson_maiko_euphemism_t2.mp3',
        'assets/audio/kyoto/ky_lesson_maiko_euphemism_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '마이코',
          text: 'おこしやす。祇園の花見小路へようこそいらっしゃいました。',
          pronunciation: 'おこしやす。ぎおんのはなみこうじへようこそいらっしゃいました。',
          translation: '어서 오세요(교토 인사). 기온 하나미코지에 잘 오셨습니다.'
        },
        {
          speaker: '여행객',
          text: '京都には「ぶぶ漬けでもどうどす」という遠回しな表現があると聞きました！',
          pronunciation: 'きょうとには「ぶぶづけでもどうどす」というとおまわしなひょうげんがあるとききました！',
          translation: '교토에는 "차즈케(부부즈케)라도 드실래요?"라는 완곡한 표현이 있다고 들었어요!'
        },
        {
          speaker: '마이코',
          text: 'ふふ、それは「そろそろお帰りの時間ですよ」を優しく伝える昔からの言い回しなんですよ。',
          pronunciation: 'ふふ、それは「そろそろおかえりのじかんですよ」をやさしくつたえるむかしからのいいまわしなんですよ。',
          translation: '후후, 그건 "슬슬 돌아가실 시간이에요"를 부드럽게 전하는 옛날부터 내려온 완곡 화법이랍니다.'
        }
      ],
      grammarPoints: [
        {
          rule: '교토 완곡 표현 맛보기: 「ぶぶ漬けでもどうどす？」',
          explanation: '교토에서 ぶぶ漬け(오차즈케)를 권하는 말은 직접 "돌아가 주세요"라고 말하지 않고 완곡하게 배웅 의사를 전하는 문화적 비유로 유명합니다. 일상 표준어에서는 그대로 쓰기보다 뉘앙스를 이해하는 용도로 알아 두세요.'
        },
        {
          rule: 'おこしやす (교토 방언 환영 인사)',
          explanation: '표준어의 「いらっしゃいませ / ようこそ」에 해당하는 교토의 부드러운 환영 인사입니다.'
        }
      ],
      vocab: [
        { word: 'おこしやす', reading: 'おこしやす', meaning: '어서 오세요 (교토 환영 인사)' },
        { word: '遠回し', reading: 'とおまわし', meaning: '완곡함, 둘러 말하기' },
        { word: '言い回し', reading: 'いいまわし', meaning: '표현 방식, 말투' }
      ],
      quiz: [
        {
          question: '교토의 유명한 완곡 화법 「ぶぶ漬けでもどうどす？」에 담긴 전통적인 속뜻(해설)으로 가장 알맞은 것은?',
          options: [
            '슬슬 돌아가실 시간임을 부드럽게 전하는 말',
            '지금 당장 신칸센 표를 사라는 뜻',
            '기모노 색깔을 골라 달라는 뜻',
            '다도에서 차를 먼저 마시겠다는 인사'
          ],
          answer: '슬슬 돌아가실 시간임을 부드럽게 전하는 말',
          explanation: '교토의 ぶぶ漬け 화법은 상대를 무안하게 하지 않으면서 「そろそろお帰りの時間ですよ」를 완곡하게 전하는 전통 표현입니다.\n주요 단어\n・遠回し(とおまわし): 완곡함\n・言い回し(いいまわし): 표현 방식\n・おこしやす: 어서 오세요(교토 인사)'
        }
      ]
    },
    ky_lesson_fushimi_miko: {
      id: 'ky_lesson_fushimi_miko',
      completionKind: 'zoneLessons',
      title: '후시미 신사 무녀: 천본 도리이 참배와 신사 경어',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/kyoto/ky_lesson_fushimi_miko_t1.mp3',
        'assets/audio/kyoto/ky_lesson_fushimi_miko_t2.mp3',
        'assets/audio/kyoto/ky_lesson_fushimi_miko_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '후시미 신사 무녀',
          text: 'ようこそお参りくださいました。こちらの千本鳥居は願いが通る証でございます。',
          pronunciation: 'ようこそおまいりくださいました。こちらのせんぼんとりいはねがいがとおるあかしでございます。',
          translation: '참배하러 와 주셔서 감사합니다. 이 천본 도리이는 소원이 이루어졌다는 증표입니다.'
        },
        {
          speaker: '참배객',
          text: '赤い鳥居がとても美しいですね。御朱印をいただくことはできますか？',
          pronunciation: 'あかいとりいがとてもうつくしいですね。ごしゅいんをいただくことはできますか？',
          translation: '붉은 도리이가 정말 아름답네요. 고슈인(참배 도장)을 받을 수 있을까요?'
        },
        {
          speaker: '후시미 신사 무녀',
          text: 'はい、まず鳥居をくぐってお参りになってから、授与所へお越しくださいませ。',
          pronunciation: 'はい、まずとりいをくぐっておまいりになってから、じゅよしょへおこしくださいませ。',
          translation: '네, 먼저 도리이를 지나 참배하신 뒤에 수여소로 와 주시기 바랍니다.'
        }
      ],
      grammarPoints: [
        {
          rule: 'お参りになる (参る의 존경어)',
          explanation: '상대가 신사에 참배하는 것을 높여 「お参りになる」, 감사 인사로 「ようこそお参りくださいました」라고 합니다.'
        },
        {
          rule: '千本鳥居 (せんぼんとりい) · 御朱印 (ごしゅいん)',
          explanation: '소원 성취를 기원하며 봉납한 수많은 붉은 도리이 터널을 「千本鳥居」, 참배 기념 묵서와 도장을 「御朱印」이라 합니다.'
        }
      ],
      vocab: [
        { word: '千本鳥居', reading: 'せんぼんとりい', meaning: '천본 도리이 (연이어 선 붉은 도리이)' },
        { word: '御朱印', reading: 'ごしゅいん', meaning: '고슈인 (신사·사찰 참배 인증 도장)' },
        { word: 'お参りになる', reading: 'おまいりになる', meaning: '참배하시다 (존경어)' }
      ],
      quiz: [
        {
          question: '후시미 신사 무녀가 참배객에게 "먼저 참배하신 뒤에 오세요"라고 존경어로 말할 때 사용한 표현은?',
          options: [
            'お参りになってから',
            '頂戴してから',
            '拝見してから',
            '申し上げてから'
          ],
          answer: 'お参りになってから',
          explanation: '상대의 참배 행위를 높이는 존경어는 「お参りになる(おまいりになる)」입니다.\n주요 단어\n・千本鳥居(せんぼんとりい): 천본 도리이\n・御朱印(ごしゅいん): 고슈인\n・お参りになる(おまいりになる): 참배하시다'
        }
      ]
    },
    ky_lesson_teahouse_kenjougo: {
      id: 'ky_lesson_teahouse_kenjougo',
      completionKind: 'zoneLessons',
      title: '이끼정원 찻집: 우지 말차 주문과 겸양어 「拝見·頂戴·申し上げる」',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/kyoto/ky_lesson_teahouse_kenjougo_t1.mp3',
        'assets/audio/kyoto/ky_lesson_teahouse_kenjougo_t2.mp3',
        'assets/audio/kyoto/ky_lesson_teahouse_kenjougo_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '찻집 주인',
          text: 'いらっしゃいませ。苔庭茶寮へようこそ。本日の宇治抹茶と生菓子のお品書きでございます。',
          pronunciation: 'いらっしゃいませ。こけにわさりょうへようこそ。ほんじつのうじまっちゃとなまがしのおしながきでございます。',
          translation: '어서 오세요. 이끼정원 찻집에 잘 오셨습니다. 오늘의 우지 말차와 생과자 메뉴판입니다.'
        },
        {
          speaker: '손님',
          text: 'ありがとうございます。お品書きを拝見いたします。お抹茶のセットを頂戴できますか？',
          pronunciation: 'ありがとうございます。おしながきをはいけんいたします。おまっちゃのセットをちょうだいできますか？',
          translation: '감사합니다. 메뉴판을 살펴보겠습니다. 말차 세트를 주문해도 될까요?'
        },
        {
          speaker: '찻집 주인',
          text: 'かしこまりました。ただいまお点てしてまいりますので、少々お待ちくださいませ。',
          pronunciation: 'かしこまりました。ただいまおたてしてまいりますので、しょうしょうおまちくださいませ。',
          translation: '알겠습니다. 지금 바로 정성껏 타서 가져오겠사오니 잠시만 기다려 주세요.'
        }
      ],
      grammarPoints: [
        {
          rule: '拝見する (見る의 겸양어) · 頂戴する (もらう/食べる의 겸양어)',
          explanation: '고급 찻집이나 격식 있는 자리에서 "보다"를 낮추면 「拝見する」, "받다/먹다"를 낮추면 「頂戴する」를 씁니다.'
        },
        {
          rule: 'お品書き (おしながき)',
          explanation: '전통 일식당이나 교토 찻집에서는 메뉴판(メニュー)을 격식 있게 「お品書き」라고 부릅니다.'
        }
      ],
      vocab: [
        { word: '拝見する', reading: 'はいけんする', meaning: '삼가 보다 (見る의 겸양어)' },
        { word: 'お品書き', reading: 'おしながき', meaning: '전통 메뉴판, 차림표' },
        { word: '宇治抹茶', reading: 'うじまっちゃ', meaning: '우지 말차 (교토 명산 녹차)' }
      ],
      quiz: [
        {
          question: '찻집에서 "메뉴판을 살펴보겠습니다"라고 「見る」의 겸양어를 바르게 쓴 표현은?',
          options: [
            'お品書きを拝見いたします。',
            'お品書きをご覧になります。',
            'お品書きをお召しになります。',
            'お品書きにお越しになります。'
          ],
          answer: 'お品書きを拝見いたします。',
          explanation: '「見る」의 겸양어는 「拝見する(はいけんする)」이며, 「ご覧になる」는 상대의 행동을 높이는 존경어입니다.\n주요 단어\n・拝見する(はいけんする): 삼가 보다\n・お品書き(おしながき): 메뉴판\n・宇治抹茶(うじまっちゃ): 우지 말차'
        }
      ]
    },
    ky_lesson_kyoto_rickshaw: {
      id: 'ky_lesson_kyoto_rickshaw',
      completionKind: 'zoneLessons',
      title: '교토 인력거: 대나무 숲과 사계절 풍정 안내',
      category: 'hospitality',
      level: 2,
      audioFiles: [
        'assets/audio/kyoto/ky_lesson_kyoto_rickshaw_t1.mp3',
        'assets/audio/kyoto/ky_lesson_kyoto_rickshaw_t2.mp3',
        'assets/audio/kyoto/ky_lesson_kyoto_rickshaw_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '교토 인력거꾼',
          text: 'いらっしゃいませ！人力車で祇園の町並みと竹林の小道へお連れいたしましょうか？',
          pronunciation: 'いらっしゃいませ！じんりきしゃでぎおんのまちなみとちくりんのこみちへおつれいたしましょうか？',
          translation: '어서 오세요! 인력거로 기온 거리와 대나무 숲 오솔길까지 모셔다 드릴까요?'
        },
        {
          speaker: '여행객',
          text: 'ぜひお願いします！京都は四季折々の風情があって本当に綺麗ですね。',
          pronunciation: 'ぜひおねがいします！きょうとはしきおりおりのふぜいがあってほんとうにきれいですね。',
          translation: '꼭 부탁드려요! 교토는 사계절마다 운치가 있어서 정말 아름답네요.'
        },
        {
          speaker: '교토 인력거꾼',
          text: 'おっしゃる通りです。春の桜、秋の紅葉、どの季節も違った表情を見せてくれますよ。',
          pronunciation: 'おっしゃるとおりです。はるのさくら、あきのもみじ、どのきせつもちがったひょうじょうをみせてくれますよ。',
          translation: '말씀하신 그대로입니다. 봄 벚꽃, 가을 단풍, 어느 계절이든 각기 다른 모습을 보여 준답니다.'
        }
      ],
      grammarPoints: [
        {
          rule: 'お連れいたす (連れて行く의 겸양어) · おっしゃる通り (言う의 존경어)',
          explanation: '손님을 모시고 갈 때는 「お連れいたす」, 손님의 말씀에 동의할 때는 「おっしゃる通りです(말씀하신 대로입니다)」를 씁니다.'
        },
        {
          rule: '四季折々 (しきおりおり) · 風情 (ふぜい)',
          explanation: '계절마다 다른 아름다움을 뜻하는 「四季折々」와 고즈넉한 운치를 뜻하는 「風情」은 교토 여행 회화의 단골 어휘입니다.'
        }
      ],
      vocab: [
        { word: '竹林', reading: 'ちくりん', meaning: '대나무 숲' },
        { word: '四季折々', reading: 'しきおりおり', meaning: '사계절 각각, 계절마다' },
        { word: 'おっしゃる通り', reading: 'おっしゃるとおり', meaning: '말씀하신 대로입니다 (존경어)' }
      ],
      quiz: [
        {
          question: '상대의 말에 정중히 맞장구치며 "말씀하신 그대로입니다"라고 존경어로 답할 때 알맞은 표현은?',
          options: [
            'おっしゃる通りです。',
            '申し上げる通りです。',
            '拝見する通りです。',
            '頂戴する通りです。'
          ],
          answer: 'おっしゃる通りです。',
          explanation: '「言う」의 존경어 「おっしゃる」를 써서 「おっしゃる通りです」라고 답합니다.\n주요 단어\n・おっしゃる通り(おっしゃるとおり): 말씀하신 대로\n・竹林(ちくりん): 대나무 숲\n・四季折々(しきおりおり): 사계절마다'
        }
      ]
    },
    ky_lesson_bamboo_euphemism: {
      id: 'ky_lesson_bamboo_euphemism',
      completionKind: 'zoneLessons',
      title: '대나무 숲 쉼터: 교토 완곡 표현 심화와 배려의 말투',
      category: 'social',
      level: 2,
      audioFiles: [
        'assets/audio/kyoto/ky_lesson_bamboo_euphemism_t1.mp3',
        'assets/audio/kyoto/ky_lesson_bamboo_euphemism_t2.mp3',
        'assets/audio/kyoto/ky_lesson_bamboo_euphemism_t3.mp3'
      ],
      dialogue: [
        {
          speaker: '교토 지역 어르신',
          text: '竹林の風は涼しいでしょう。ところで、京都の遠回しな褒め方をご存じですか？',
          pronunciation: 'ちくりんのかぜはすずしいでしょう。ところで、きょうとのとおまわしなほめかたをごぞんじですか？',
          translation: '대나무 숲 바람이 시원하지요. 그런데 교토의 완곡한 칭찬 표현을 아시나요?'
        },
        {
          speaker: '여행객',
          text: 'いいえ、存じ上げません。どのような表現でしょうか？',
          pronunciation: 'いいえ、ぞんじあげません。どのようなひょうげんでしょうか？',
          translation: '아니요, 잘 모릅니다. 어떤 표현인가요?'
        },
        {
          speaker: '교토 지역 어르신',
          text: '「いい時計をしてはりますね」は、話が長い時に時間をそっと意識してもらう言い方なんですよ。おおきに、聞いてくれて。',
          pronunciation: '「いいとけいをしてはりますね」は、はなしがながいときにじかんをそっといしきしてもらういいかたなんですよ。おおきに、きいてくれて。',
          translation: '"멋진 시계를 차셨네요"는 이야기가 길어질 때 슬쩍 시간을 의식하게 해 주는 말투랍니다. 들어 줘서 고마워요(오오키니).'
        }
      ],
      grammarPoints: [
        {
          rule: 'ご存じですか (존경어) vs 存じ上げません (겸양어)',
          explanation: '「知る(알다)」를 상대에게 높여 물을 때는 「ご存じですか」, 내가 모른다고 낮출 때는 「存じません / 存じ上げません」을 씁니다.'
        },
        {
          rule: '교토 완곡 화법 해설: 「いい時計をしてはりますね」',
          explanation: '직접 "시간이 늦었어요"라고 말하지 않고 시계를 칭찬해 시간을 떠올리게 하는 교토식 우회 표현의 예시입니다. (「〜はる」는 부드러운 교토 경어, 「おおきに」는 감사의 방언)'
        }
      ],
      vocab: [
        { word: 'ご存じ', reading: 'ごぞんじ', meaning: '아심 (知る의 존경어)' },
        { word: '存じ上げる', reading: 'ぞんじあげる', meaning: '알고 있다 (知る의 겸양어)' },
        { word: 'おおきに', reading: 'おおきに', meaning: '고맙습니다 (교토·간사이 인사)' }
      ],
      quiz: [
        {
          question: '어르신이 "교토의 완곡한 표현을 아시나요?(ご存じですか)"라고 물었을 때, "아니요, 잘 모릅니다"를 겸양어로 바르게 답한 것은?',
          options: [
            'いいえ、存じ上げません。',
            'いいえ、ご存じありません。',
            'いいえ、お召しになりません。',
            'いいえ、お越しになりません。'
          ],
          answer: 'いいえ、存じ上げません。',
          explanation: '자신이 모른다는 뜻의 겸양어는 「存じません / 存じ上げません」이며, 「ご存じ」는 상대에게 쓰는 존경어입니다.\n주요 단어\n・ご存じ(ごぞんじ): 아심(존경어)\n・存じ上げる(ぞんじあげる): 알고 있다(겸양어)\n・おおきに: 고맙습니다(교토·간사이)'
        }
      ]
    }
  };

  // 12 Kyoto NPCs: 8 dedicated C-grade custom Kyoto lessons + 4 B-grade role-matched keigo lessons.
  // Every NPC role appears in its lesson's speaker list (cycle 292 coherence).
  const KYOTO_NPCS = [
    {
      id: 'ky_okami',
      grade: 'C',
      name: '하루코',
      role: '료칸 오카미',
      titleKo: '카게츠 료칸 · 료칸 영접과 존경어·겸양어',
      x: -5.2, z: 17.0, yaw: Math.PI / 2,
      outfit: 0x5c3d28, obiColor: 0xd4a359, pantsColor: 0x3a261a, hair: 0x1c1917,
      kimono: true, hat: 'bun',
      type: 'zone_custom',
      refId: 'ky_lesson_ryokan_okami',
      customLesson: CUSTOM_LESSONS.ky_lesson_ryokan_okami
    },
    {
      id: 'ky_teahouse_owner',
      grade: 'C',
      name: '신지',
      role: '찻집 주인',
      titleKo: '이끼정원 찻집 · 우지 말차와 겸양어 심화',
      x: 5.2, z: 17.0, yaw: -Math.PI / 2,
      outfit: 0x3b6647, obiColor: 0x8d6346, pantsColor: 0x26382b, hair: 0x292524,
      kimono: true, hat: null,
      type: 'zone_custom',
      refId: 'ky_lesson_teahouse_kenjougo',
      customLesson: CUSTOM_LESSONS.ky_lesson_teahouse_kenjougo
    },
    {
      id: 'ky_kimono_staff',
      grade: 'C',
      name: '아야카',
      role: '기모노 대여 직원',
      titleKo: '코토바 기모노 대여점 · 기모노 선택과 존경어',
      x: -5.2, z: 7.4, yaw: Math.PI / 2,
      outfit: 0x8f3a4a, obiColor: 0xe6c17a, pantsColor: 0x4c1d28, hair: 0x271c19,
      kimono: true, hat: 'kanzashi',
      type: 'zone_custom',
      refId: 'ky_lesson_kimono_rental',
      customLesson: CUSTOM_LESSONS.ky_lesson_kimono_rental
    },
    {
      id: 'ky_tea_master',
      grade: 'C',
      name: '소엔',
      role: '다도 선생',
      titleKo: '정심 다도암 · 一期一会와 다도 표현',
      x: 5.2, z: 5.0, yaw: -Math.PI / 2,
      outfit: 0x4a5d4e, obiColor: 0xc9b07a, pantsColor: 0x2d3a30, hair: 0xd4d4d8,
      kimono: true, hat: 'glasses',
      type: 'zone_custom',
      refId: 'ky_lesson_tea_ceremony',
      customLesson: CUSTOM_LESSONS.ky_lesson_tea_ceremony
    },
    {
      id: 'ky_maiko',
      grade: 'C',
      name: '코하루',
      role: '마이코',
      titleKo: '기온 하나미코지 · 교토 완곡 표현 맛보기',
      x: -2.8, z: -16.5, yaw: Math.PI * 0.25,
      outfit: 0xb9384f, obiColor: 0xf3c677, pantsColor: 0x7f1d2e, hair: 0x111827,
      kimono: true, hat: 'kanzashi',
      type: 'zone_custom',
      refId: 'ky_lesson_maiko_euphemism',
      customLesson: CUSTOM_LESSONS.ky_lesson_maiko_euphemism
    },
    {
      id: 'ky_miko',
      grade: 'C',
      name: '미즈키',
      role: '후시미 신사 무녀',
      titleKo: '후시미 천본 도리이 · 신사 참배와 존경어',
      x: 3.6, z: -28.2, yaw: -Math.PI * 0.35,
      outfit: 0xf8fafc, obiColor: 0xc83726, pantsColor: 0xc83726, hair: 0x18181b,
      kimono: true, hat: null,
      type: 'zone_custom',
      refId: 'ky_lesson_fushimi_miko',
      customLesson: CUSTOM_LESSONS.ky_lesson_fushimi_miko
    },
    {
      id: 'ky_rickshaw_puller',
      grade: 'C',
      name: '다이키',
      role: '교토 인력거꾼',
      titleKo: '기온 남쪽 광장 · 대나무 숲 인력거와 계절 표현',
      x: 4.8, z: 33.5, yaw: -Math.PI * 0.52,
      outfit: 0x263547, obiColor: 0x8d6346, pantsColor: 0x1e293b, hair: 0x1c1917,
      kimono: false, hat: 'cap',
      type: 'zone_custom',
      refId: 'ky_lesson_kyoto_rickshaw',
      customLesson: CUSTOM_LESSONS.ky_lesson_kyoto_rickshaw
    },
    {
      id: 'ky_bamboo_poet',
      grade: 'C',
      name: '후미코',
      role: '교토 지역 어르신',
      titleKo: '서쪽 대나무 숲길 · 교토 완곡 화법 해설',
      x: -18.5, z: -2.0, yaw: Math.PI * 0.48,
      outfit: 0x6b5b4b, obiColor: 0x4a7c59, pantsColor: 0x3f352c, hair: 0xd6d3d1,
      kimono: true, hat: 'glasses',
      type: 'zone_custom',
      refId: 'ky_lesson_bamboo_euphemism',
      customLesson: CUSTOM_LESSONS.ky_lesson_bamboo_euphemism
    },
    {
      id: 'ky_ryokan_attendant',
      grade: 'B',
      name: '나오미',
      role: '료칸 직원',
      titleKo: '동쪽 이끼 정원 · 료칸 숙박 예절',
      x: 17.2, z: 10.5, yaw: -Math.PI * 0.65,
      outfit: 0x7a543e, obiColor: 0x6a9a6c, pantsColor: 0x462f20, hair: 0x292524,
      kimono: true, hat: null,
      type: 'keigo',
      refId: 'ryokan-etiquette',
      speakerMap: { '료칸 직원 곰': '료칸 직원', '토끼': '투숙객' }
    },
    {
      id: 'ky_tourist',
      grade: 'B',
      name: '리사',
      role: '교토 관광객',
      titleKo: '기온 입구 광장 · 정중하게 길 안내 요청하기',
      x: -4.8, z: 31.0, yaw: Math.PI * 0.42,
      outfit: 0x5c7c66, obiColor: 0xe6a95b, pantsColor: 0x334155, hair: 0x78350f,
      kimono: false, hat: null,
      type: 'keigo',
      refId: 'direction-polite',
      speakerMap: { '행인 곰': '교토 주민', '토끼': '교토 관광객' }
    },
    {
      id: 'ky_wagashi_staff',
      grade: 'B',
      name: '유토',
      role: '화과자 점원',
      titleKo: '가모가와 화과자점 · 교토 선물 포장 응대',
      x: -5.2, z: -7.0, yaw: Math.PI / 2,
      outfit: 0x6f4e37, obiColor: 0xd9a05b, pantsColor: 0x3e2c20, hair: 0x27272a,
      kimono: false, hat: 'cap',
      type: 'keigo',
      refId: 'gift-shop',
      speakerMap: { '직원 곰': '화과자 점원', '토끼': '손님' }
    },
    {
      id: 'ky_antique_guide',
      grade: 'B',
      name: '켄지',
      role: '기온 문화 해설사',
      titleKo: '기온 골동품·부채당 · 고도 역사 관광 안내',
      x: 5.2, z: -7.0, yaw: -Math.PI / 2,
      outfit: 0x475569, obiColor: 0xb45309, pantsColor: 0x1e293b, hair: 0x44403c,
      kimono: false, hat: 'glasses',
      type: 'keigo',
      refId: 'tour-guide',
      speakerMap: { '가이드 곰': '기온 문화 해설사', '토끼': '여행객' }
    }
  ];

  // 6 Fictional Gion Machiya traditional shops/facilities (strictly virtual names — zero real brands).
  const KYOTO_SHOPS = [
    {
      id: 'ky_ryokan', side: 'west', x: -9.6, z: 17, w: 6.4, d: 8.6, h: 5.6,
      norenColor: 0x3b2f26, signJa: '花月旅館', signSub: 'KAGETSU RYOKAN · 旅館',
      signBg: '#f5efe6', signFg: '#4a3222'
    },
    {
      id: 'ky_kimono_shop', side: 'west', x: -9.6, z: 5, w: 6.4, d: 8.6, h: 5.6,
      norenColor: 0x7c2d3b, signJa: 'ことば呉服・着物処', signSub: 'KOTOBA KIMONO · レンタル',
      signBg: '#faf2ed', signFg: '#7c2d3b'
    },
    {
      id: 'ky_wagashi', side: 'west', x: -9.6, z: -7, w: 6.4, d: 8.6, h: 5.6,
      norenColor: 0x4a6b4e, signJa: '鴨川甘味処', signSub: 'KAMOGAWA SWEETS · 和菓子',
      signBg: '#f2f7f1', signFg: '#2f5233'
    },
    {
      id: 'ky_teahouse', side: 'east', x: 9.6, z: 17, w: 6.4, d: 8.6, h: 5.6,
      norenColor: 0x3b6647, signJa: '苔庭茶寮', signSub: 'KOKENIWA TEA · 宇治抹茶',
      signBg: '#eff5ee', signFg: '#2d5238'
    },
    {
      id: 'ky_tea_school', side: 'east', x: 9.6, z: 5, w: 6.4, d: 8.6, h: 5.6,
      norenColor: 0x5c4632, signJa: '静心茶道庵', signSub: 'SEISHIN SADO · 茶道',
      signBg: '#f6f1e7', signFg: '#4a3623'
    },
    {
      id: 'ky_craft', side: 'east', x: 9.6, z: -7, w: 6.4, d: 8.6, h: 5.6,
      norenColor: 0x2c3e50, signJa: '祇園古道具・扇堂', signSub: 'GION CRAFTS · 骨董・扇子',
      signBg: '#f4f3ef', signFg: '#2c3e50'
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

  // Pure Shinkansen unlock quest helpers (used by game.js & stub tests)
  function isKyotoUnlocked(study) {
    const S = study || window.KotobaStudy;
    if (!S) return false;
    if (typeof S.isZoneUnlocked === 'function') return !!S.isZoneUnlocked('kyoto');
    return !!(S.profile && Array.isArray(S.profile.unlockedZones) && S.profile.unlockedZones.includes('kyoto'));
  }

  function getShinkansenQuestStatus(study) {
    const unlocked = isKyotoUnlocked(study);
    return {
      unlocked,
      action: unlocked ? 'fast_travel' : 'shinkansen_quest',
      targetZone: 'kyoto',
      lessonId: SHINKANSEN_TICKET_LESSON.id
    };
  }

  function completeShinkansenUnlock(study) {
    const S = study || window.KotobaStudy;
    if (!S) return { ok: false, newlyUnlocked: false };
    let newlyUnlocked = false;
    if (typeof S.unlockZone === 'function') {
      newlyUnlocked = !!S.unlockZone('kyoto');
    } else if (S.profile) {
      if (!Array.isArray(S.profile.unlockedZones)) {
        S.profile.unlockedZones = ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'];
      }
      if (!S.profile.unlockedZones.includes('kyoto')) {
        S.profile.unlockedZones.push('kyoto');
        newlyUnlocked = true;
      }
      if (typeof S.saveProfile === 'function') S.saveProfile();
    }
    if (typeof S.updateTownProgress === 'function') {
      S.updateTownProgress('kyoto', { unlocked: true, waypointUnlocked: true, questsDone: 1 });
    }
    if (typeof S.markCompleted === 'function') {
      S.markCompleted('zoneLessons', SHINKANSEN_TICKET_LESSON.id);
    }
    return { ok: true, newlyUnlocked, unlocked: isKyotoUnlocked(S) };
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
    return KYOTO_NPCS.filter((n) => isNpcDone(n, study)).length;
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
    ctx.fillStyle = bg || '#f5efe6';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = border || fg || '#5c3d28';
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 246, 118);
    ctx.fillStyle = fg || '#3a261a';
    ctx.font = 'bold 26px serif';
    ctx.textAlign = 'center';
    ctx.fillText(mainText, 128, 58);
    if (subText) {
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = '#5c5248';
      ctx.fillText(subText, 128, 96);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeKyotoGroundTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    const toPx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * 512;
    const toPz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * 512;

    // Calm Kyoto earthen-moss base
    ctx.fillStyle = '#cfd2c1';
    ctx.fillRect(0, 0, 512, 512);

    // West Arashiyama-inspired Bamboo Forest moss floor (x = -54..-13.5)
    ctx.fillStyle = '#738f69';
    ctx.fillRect(0, 0, toPx(-13.5), 512);
    // Bamboo stroll gravel path (x = -21..-16.5)
    ctx.fillStyle = '#d4cbb8';
    ctx.fillRect(toPx(-21.2), toPz(-26), toPx(-16.2) - toPx(-21.2), toPz(28) - toPz(-26));

    // East Ryokan Moss Garden (x = 13.5..54)
    ctx.fillStyle = '#809b74';
    ctx.fillRect(toPx(13.5), 0, 512 - toPx(13.5), 512);
    // Zen raked pale gravel garden patch
    ctx.fillStyle = '#dfd9cc';
    ctx.fillRect(toPx(14.5), toPz(-18), toPx(21.5) - toPx(14.5), toPz(24) - toPz(-18));
    // Shirakawa-style narrow calm brook (x = 22.0..26.5)
    ctx.fillStyle = '#4e7f8c';
    ctx.fillRect(toPx(22.0), toPz(-32), toPx(27.0) - toPx(22.0), toPz(44) - toPz(-32));
    // Stone brook bank edging
    ctx.fillStyle = '#7d776d';
    ctx.fillRect(toPx(21.5), toPz(-32), toPx(22.2) - toPx(21.5), toPz(44) - toPz(-32));
    ctx.fillRect(toPx(26.8), toPz(-32), toPx(27.5) - toPx(26.8), toPz(44) - toPz(-32));

    // Cross connectors from Gion avenue to Bamboo path & East Moss Garden
    ctx.fillStyle = '#cec5b4';
    ctx.fillRect(toPx(-21), toPz(-20), toPx(22) - toPx(-21), toPz(-12) - toPz(-20));
    ctx.fillRect(toPx(-21), toPz(22), toPx(22) - toPx(-21), toPz(29) - toPz(22));

    // Central Gion Hanamikoji stone-paved street (x = -6.2..6.2)
    ctx.fillStyle = '#9e978b';
    ctx.fillRect(toPx(-6.2), toPz(-26), toPx(6.2) - toPx(-6.2), toPz(48) - toPz(-26));
    // Warm slate flagstone center strip
    ctx.fillStyle = '#8b8479';
    ctx.fillRect(toPx(-2.6), toPz(-26), toPx(2.6) - toPx(-2.6), toPz(46) - toPz(-26));
    // Subtle cobble grid lines
    ctx.strokeStyle = 'rgba(58, 48, 38, 0.24)';
    ctx.lineWidth = 1.4;
    for (let z = -24; z <= 46; z += 4) {
      const py = toPz(z);
      ctx.beginPath();
      ctx.moveTo(toPx(-6.2), py);
      ctx.lineTo(toPx(6.2), py);
      ctx.stroke();
    }

    // North Fushimi Inari shrine approach & Torii tunnel stone path
    ctx.fillStyle = '#bfb7a8';
    ctx.fillRect(toPx(-14), toPz(-33), toPx(14) - toPx(-14), toPz(-24) - toPz(-33));
    ctx.fillStyle = '#a89f91';
    ctx.fillRect(toPx(-3.6), toPz(-58), toPx(3.6) - toPx(-3.6), toPz(-31) - toPz(-58));

    minimapCanvas = cv;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 1. Kyoto Station Shinkansen Concourse, Gion Wooden Entrance Gate & Kyoto Rickshaw
  function buildSouthPlaza(group, grad) {
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x462f20, gradientMap: grad });
    const slateRoofMat = new THREE.MeshToonMaterial({ color: 0x2d3238, gradientMap: grad });
    const plasterMat = new THREE.MeshToonMaterial({ color: 0xefe7da, gradientMap: grad });
    const shinkansenBlueMat = new THREE.MeshToonMaterial({ color: 0x1d4ed8, gradientMap: grad });
    const amberGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const mossMat = new THREE.MeshToonMaterial({ color: 0x4a7c59, gradientMap: grad });

    // --- Kyoto Station Shinkansen Concourse Canopy (z = 49.0) ---
    const st = new THREE.Group();
    st.position.set(0, 0, 49.0);
    const stWall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.3, 2.2), plasterMat);
    stWall.position.y = 2.15;
    const stTimber = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.52, 2.4), darkWoodMat);
    stTimber.position.y = 4.15;
    const stBlueBand = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.34, 2.35), shinkansenBlueMat);
    stBlueBand.position.y = 3.65;
    const stRoof = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.55, 3.6), slateRoofMat);
    stRoof.position.y = 4.65;
    const stSignTex = makeSignTexture('京都駅 · 東海道新幹線', 'KYOTO STA. · 東京・渋谷行き', '#eff6ff', '#1e3a8a', '#1d4ed8');
    const stSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.45),
      new THREE.MeshBasicMaterial({ map: stSignTex, side: THREE.DoubleSide })
    );
    stSign.position.set(0, 2.75, -1.18);
    stSign.rotation.y = Math.PI;
    st.add(stWall, stTimber, stBlueBand, stRoof, stSign);
    group.add(st);
    boxColliders.push({ minX: -5.2, maxX: 5.2, minZ: 47.6, maxZ: 50.8 });

    // --- Hankyu / Keihan Osaka Ticket Machine beside Kyoto Station (Phase 4, 3 meshes) ---
    const osakaKiosk = new THREE.Group();
    osakaKiosk.position.set(OSAKA_TICKET_POS.x, 0, OSAKA_TICKET_POS.z);
    const kioskBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.35, 0.9),
      new THREE.MeshToonMaterial({ color: 0x6b1d3a, gradientMap: grad })
    );
    kioskBody.position.y = 1.18;
    const kioskSignTex = makeSignTexture('阪急・京阪 大阪行き', 'HANKYU / KEIHAN · 券売機', '#260b1d', '#fde047', '#00d2c8');
    const kioskSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 0.95),
      new THREE.MeshBasicMaterial({ map: kioskSignTex, side: THREE.DoubleSide })
    );
    kioskSign.position.set(0, 1.55, -0.48);
    kioskSign.rotation.y = Math.PI;
    const kioskPad = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.42, 20),
      new THREE.MeshBasicMaterial({ color: 0xff4d8d, side: THREE.DoubleSide })
    );
    kioskPad.rotation.x = -Math.PI / 2;
    kioskPad.position.set(0, 0.07, -1.25);
    osakaKiosk.add(kioskBody, kioskSign, kioskPad);
    group.add(osakaKiosk);
    colliders.push({ x: OSAKA_TICKET_POS.x, z: OSAKA_TICKET_POS.z, r: 1.15 });

    // --- Gion Hanamikoji Wooden Entry Arch (祇園 花見小路, z = 27) ---
    const gionGate = new THREE.Group();
    gionGate.position.set(GION_GATE_POS.x, 0, GION_GATE_POS.z);
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), darkWoodMat);
      post.position.set(side * 5.6, 2.6, 0);
      const lant = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.82, 0.48), amberGlowMat);
      lant.position.set(side * 5.6, 3.9, 0.42);
      gionGate.add(post, lant);
      colliders.push({ x: side * 5.6, z: GION_GATE_POS.z, r: 0.55 });
    }
    const gBeam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.58, 0.65), darkWoodMat);
    gBeam.position.set(0, 5.15, 0);
    const gRoof = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.48, 1.45), slateRoofMat);
    gRoof.position.set(0, 5.62, 0);
    const gSignTex = makeSignTexture('祇園 · 花見小路', 'GION HANAMIKOJI', '#3a261a', '#fde68a', '#b8864b');
    const gSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.15),
      new THREE.MeshBasicMaterial({ map: gSignTex, side: THREE.DoubleSide })
    );
    gSign.position.set(0, 4.35, 0.36);
    gionGate.add(gBeam, gRoof, gSign);
    group.add(gionGate);

    // --- Kyoto Wooden Rickshaw (人力車) parked at South Gion Plaza ---
    const rick = new THREE.Group();
    rick.position.set(RICKSHAW_POS.x, 0, RICKSHAW_POS.z);
    rick.rotation.y = -0.4;
    const wheelGeo = new THREE.TorusGeometry(0.74, 0.075, 7, 16);
    const wheelL = new THREE.Mesh(wheelGeo, darkWoodMat);
    wheelL.rotation.y = Math.PI / 2;
    wheelL.position.set(-0.78, 0.74, 0);
    const wheelR = wheelL.clone();
    wheelR.position.x = 0.78;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.85, 1.08), darkWoodMat);
    cab.position.set(0, 1.1, 0);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.88, 0.7), mossMat);
    hood.position.set(0, 1.82, -0.2);
    const shaftGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.85, 6);
    const shaftL = new THREE.Mesh(shaftGeo, darkWoodMat);
    shaftL.rotation.x = Math.PI / 2;
    shaftL.position.set(-0.42, 0.74, 1.42);
    const shaftR = shaftL.clone();
    shaftR.position.x = 0.42;
    rick.add(wheelL, wheelR, cab, hood, shaftL, shaftR);
    group.add(rick);
    colliders.push({ x: RICKSHAW_POS.x, z: RICKSHAW_POS.z, r: 1.55 });
  }

  // 2. Gion Machiya Wooden Townhouse Street (6 virtual facilities — heavily instanced!)
  function buildMachiyaStreet(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const n = KYOTO_SHOPS.length;

    const wallInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.4, 5.6, 8.6),
      new THREE.MeshToonMaterial({ color: 0x5c3d28, gradientMap: grad }),
      n
    );
    const upperPlasterInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.5, 2.2, 8.65),
      new THREE.MeshToonMaterial({ color: 0xeae0cf, gradientMap: grad }),
      n
    );
    const roofInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(7.6, 0.78, 9.3),
      new THREE.MeshToonMaterial({ color: 0x2d3238, gradientMap: grad }),
      n
    );
    const eaveInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.4, 0.24, 8.9),
      new THREE.MeshToonMaterial({ color: 0x3a261a, gradientMap: grad }),
      n
    );
    const latticeInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.16, 2.4, 6.2),
      new THREE.MeshToonMaterial({ color: 0x462f20, gradientMap: grad }),
      n
    );
    const norenInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 1.05, 4.6),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      n
    );

    KYOTO_SHOPS.forEach((sh, i) => {
      const faceDir = sh.side === 'west' ? 1 : -1;
      const frontX = sh.x + faceDir * (sh.w / 2);

      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(sh.x, 2.8, sh.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sh.x, 4.5, sh.z);
      dummy.updateMatrix();
      upperPlasterInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(sh.x + faceDir * 0.25, 5.95, sh.z);
      dummy.rotation.set(0, 0, faceDir * -0.15);
      dummy.updateMatrix();
      roofInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, faceDir * -0.18);
      dummy.position.set(frontX + faceDir * 0.55, 3.35, sh.z);
      dummy.updateMatrix();
      eaveInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(frontX + faceDir * 0.14, 1.5, sh.z);
      dummy.updateMatrix();
      latticeInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(frontX + faceDir * 0.42, 2.65, sh.z);
      dummy.updateMatrix();
      norenInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(sh.norenColor);
      norenInst.setColorAt(i, colTmp);

      // Virtual wooden signboard (canvas <= 256x128)
      const sTex = makeSignTexture(sh.signJa, sh.signSub, sh.signBg, sh.signFg, sh.signFg);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.8, 1.2),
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
    upperPlasterInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    eaveInst.instanceMatrix.needsUpdate = true;
    latticeInst.instanceMatrix.needsUpdate = true;
    norenInst.instanceMatrix.needsUpdate = true;
    if (norenInst.instanceColor) norenInst.instanceColor.needsUpdate = true;
    group.add(wallInst, upperPlasterInst, roofInst, eaveInst, latticeInst, norenInst);

    // 20 Instanced Evening Gion Wooden Lanterns (行灯 / 提灯) — 3 draw calls total!
    const lanternSpots = [];
    for (let z = 22; z >= -18; z -= 4.4) {
      lanternSpots.push([-5.7, z]);
      lanternSpots.push([5.7, z]);
    }
    const ln = lanternSpots.length;
    const lPostInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.16, 2.9, 0.16),
      new THREE.MeshToonMaterial({ color: 0x3a261a, gradientMap: grad }),
      ln
    );
    const lGlowInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.42, 0.64, 0.42),
      new THREE.MeshBasicMaterial({ color: 0xfde68a }),
      ln
    );
    const lRoofInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.42, 0.28, 4),
      new THREE.MeshToonMaterial({ color: 0x2d3238, gradientMap: grad }),
      ln
    );
    lanternSpots.forEach(([lx, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 1.45, lz);
      dummy.updateMatrix();
      lPostInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lx, 3.05, lz);
      dummy.updateMatrix();
      lGlowInst.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.position.set(lx, 3.52, lz);
      dummy.updateMatrix();
      lRoofInst.setMatrixAt(i, dummy.matrix);
    });
    lPostInst.instanceMatrix.needsUpdate = true;
    lGlowInst.instanceMatrix.needsUpdate = true;
    lRoofInst.instanceMatrix.needsUpdate = true;
    group.add(lPostInst, lGlowInst, lRoofInst);
  }

  // 3. Fushimi Inari Red Torii Tunnel Entrance & Twin Fox Statues (scenic shrine landmark)
  function buildFushimiToriiEntrance(group, grad) {
    const dummy = new THREE.Object3D();
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xc83726, gradientMap: grad });
    const darkBaseMat = new THREE.MeshToonMaterial({ color: 0x1f2428, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0xa8a29e, gradientMap: grad });
    const bibMat = new THREE.MeshToonMaterial({ color: 0xdc2626, gradientMap: grad });

    // Grand Front Inari Torii at z = -31
    const front = new THREE.Group();
    front.position.set(FUSHIMI_TORII_POS.x, 0, FUSHIMI_TORII_POS.z);
    for (const side of [-1, 1]) {
      const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.2, 10), darkBaseMat);
      pBase.position.set(side * 3.6, 0.6, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.4, 10), vermilionMat);
      pillar.position.set(side * 3.6, 3.9, 0);
      front.add(pBase, pillar);
      colliders.push({ x: side * 3.6, z: FUSHIMI_TORII_POS.z, r: 0.6 });
    }
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.56, 0.82), vermilionMat);
    kasagi.position.set(0, 7.25, 0);
    const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.22, 0.92), darkBaseMat);
    kasagiCap.position.set(0, 7.62, 0);
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.42, 0.48), vermilionMat);
    nuki.position.set(0, 5.85, 0);
    const plaqueTex = makeSignTexture('伏見稲荷', 'SENBON TORII', '#1c1917', '#facc15', '#c83726');
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.35),
      new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide })
    );
    plaque.position.set(0, 6.52, 0.34);
    front.add(kasagi, kasagiCap, nuki, plaque);
    group.add(front);

    // 16 Instanced Senbon Torii Tunnel Gates marching north (z = -34..-58) — 4 draw calls!
    const gateCount = 16;
    const tPillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.22, 4.4, 8), vermilionMat, gateCount * 2);
    const tBases = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.72, 8), darkBaseMat, gateCount * 2);
    const tKasagi = new THREE.InstancedMesh(new THREE.BoxGeometry(6.4, 0.38, 0.54), vermilionMat, gateCount);
    const tNuki = new THREE.InstancedMesh(new THREE.BoxGeometry(5.6, 0.28, 0.34), vermilionMat, gateCount);

    for (let i = 0; i < gateCount; i++) {
      const gz = -34.2 - i * 1.55;
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);

      for (let s = 0; s < 2; s++) {
        const sx = s === 0 ? -2.45 : 2.45;
        dummy.position.set(sx, 2.35, gz);
        dummy.updateMatrix();
        tPillars.setMatrixAt(i * 2 + s, dummy.matrix);

        dummy.position.set(sx, 0.36, gz);
        dummy.updateMatrix();
        tBases.setMatrixAt(i * 2 + s, dummy.matrix);
      }

      dummy.position.set(0, 4.65, gz);
      dummy.updateMatrix();
      tKasagi.setMatrixAt(i, dummy.matrix);

      dummy.position.set(0, 3.75, gz);
      dummy.updateMatrix();
      tNuki.setMatrixAt(i, dummy.matrix);
    }
    tPillars.instanceMatrix.needsUpdate = true;
    tBases.instanceMatrix.needsUpdate = true;
    tKasagi.instanceMatrix.needsUpdate = true;
    tNuki.instanceMatrix.needsUpdate = true;
    group.add(tPillars, tBases, tKasagi, tNuki);

    // Side colliders along the torii corridor so player walks cleanly through the red tunnel
    boxColliders.push({ minX: -3.2, maxX: -2.0, minZ: -59, maxZ: -33.5 });
    boxColliders.push({ minX: 2.0, maxX: 3.2, minZ: -59, maxZ: -33.5 });

    // Twin Guardian Fox Statues (狐像) flanking the grand torii entrance
    for (const side of [-1, 1]) {
      const fx = side * 5.6;
      const fz = -29.2;
      const fox = new THREE.Group();
      fox.position.set(fx, 0, fz);
      fox.rotation.y = side > 0 ? -0.25 : 0.25;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 1.3), stoneMat);
      ped.position.y = 0.52;
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.25, 7), stoneMat);
      body.position.y = 1.65;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 6), stoneMat);
      head.rotation.x = Math.PI * 0.42;
      head.position.set(0, 2.25, 0.14);
      const bib = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.12), bibMat);
      bib.position.set(0, 1.78, 0.28);
      fox.add(ped, body, head, bib);
      group.add(fox);
      colliders.push({ x: fx, z: fz, r: 0.95 });
    }
  }

  // 4. Bamboo Forest Silhouette (West), East Moss Garden, Brook Footbridge & Stone Lanterns
  function buildBambooAndMossGarden(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x5c3d28, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x9ca3af, gradientMap: grad });
    const mossStoneMat = new THREE.MeshToonMaterial({ color: 0x5f7d5b, gradientMap: grad });
    const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // --- 56 Instanced Tall Bamboo Stalks + Canopy Tufts (West Bamboo Forest, 2 draw calls!) ---
    const bambooSpots = [];
    // Dense west forest behind & beside the bamboo path
    for (let i = 0; i < 42; i++) {
      const row = Math.floor(i / 7);
      const col = i % 7;
      const bx = -22.8 - col * 3.1 + ((row % 2) * 1.1);
      const bz = -46 + row * 14.5 + ((col % 3) - 1) * 2.2;
      const h = 11.5 + ((i * 7) % 5) * 1.4;
      bambooSpots.push([bx, bz, h]);
    }
    // Inner east border of the bamboo path (x = -14.2..-15.6)
    for (let z = -34; z <= 34; z += 5.2) {
      bambooSpots.push([-14.8 - (Math.abs(z) % 2) * 0.7, z, 10.5 + (Math.abs(z) % 4)]);
    }
    const bn = bambooSpots.length;
    const stalkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.18, 1, 7),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      bn
    );
    const leafInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.55, 0),
      new THREE.MeshToonMaterial({ color: 0x4a7c59, gradientMap: grad }),
      bn
    );
    const bambooPalette = [0x4a7c59, 0x588b61, 0x3f6e4c, 0x679a6b];
    bambooSpots.forEach(([bx, bz, bh], i) => {
      dummy.rotation.set(0, (i * 0.7) % Math.PI, ((i % 3) - 1) * 0.03);
      dummy.scale.set(1, bh, 1);
      dummy.position.set(bx, bh / 2, bz);
      dummy.updateMatrix();
      stalkInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(bambooPalette[i % bambooPalette.length]);
      stalkInst.setColorAt(i, colTmp);

      dummy.rotation.set(0, i * 0.5, 0);
      dummy.scale.set(1.15, 0.72, 1.15);
      dummy.position.set(bx, bh - 0.8, bz);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);

      if (bx >= PLAY_MIN_X - 1 && bx <= PLAY_MAX_X + 1 && bz >= PLAY_MIN_Z - 1 && bz <= PLAY_MAX_Z + 1) {
        colliders.push({ x: bx, z: bz, r: 0.42 });
      }
    });
    stalkInst.instanceMatrix.needsUpdate = true;
    if (stalkInst.instanceColor) stalkInst.instanceColor.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    group.add(stalkInst, leafInst);

    // --- East Brook Calm Wooden Footbridge at (24.4, 4.0) ---
    const bridge = new THREE.Group();
    bridge.position.set(24.4, 0, MOSS_GARDEN_POS.z);
    const bDeck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.36, 3.2), darkWoodMat);
    bDeck.position.y = 0.65;
    const bRailL = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 0.16), darkWoodMat);
    bRailL.position.set(0, 1.55, -1.45);
    const bRailR = bRailL.clone();
    bRailR.position.z = 1.45;
    const bPostGeo = new THREE.BoxGeometry(0.2, 1.35, 0.2);
    for (const px of [-2.8, 0, 2.8]) {
      for (const pz of [-1.45, 1.45]) {
        const p = new THREE.Mesh(bPostGeo, darkWoodMat);
        p.position.set(px, 1.0, pz);
        bridge.add(p);
      }
    }
    bridge.add(bDeck, bRailL, bRailR);
    group.add(bridge);
    // Keep player safely on west bank of brook (x <= 21.5)
    boxColliders.push({ minX: 21.6, maxX: 28.5, minZ: -32, maxZ: 44 });

    // --- Brook Shimmer Glints (1 instanced draw call) ---
    const glintInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.8, 0.36),
      new THREE.MeshBasicMaterial({ color: 0xcbe7ee, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
      12
    );
    for (let i = 0; i < 12; i++) {
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(23.5 + (i % 2) * 1.8, 0.08, -28 + i * 6.0);
      dummy.updateMatrix();
      glintInst.setMatrixAt(i, dummy.matrix);
    }
    glintInst.instanceMatrix.needsUpdate = true;
    group.add(glintInst);

    // --- 22 Instanced Kyoto Maples, Pines & Moss Garden Trees (3 draw calls) ---
    const treeSpots = [
      // East moss garden & brook edge
      [29.5, 28, 1.25, 0x3b6647], [29.5, 16, 1.2, 0xb84a39], [29.5, -6, 1.3, 0x4a7c59],
      [29.5, -18, 1.25, 0xc2593f], [29.5, -30, 1.3, 0x3b6647],
      [17.5, 32, 1.1, 0x4a7c59], [18.5, -16, 1.15, 0xb84a39], [16.5, -28, 1.2, 0x3b6647],
      // Fushimi shrine hillside framing pines & autumn maples
      [-10, -34, 1.3, 0x3b6647], [10, -34, 1.3, 0x3b6647],
      [-12, -44, 1.35, 0xb84a39], [12, -44, 1.35, 0x4a7c59],
      [-10, -54, 1.4, 0x3b6647], [10, -54, 1.4, 0xc2593f],
      [-18, -50, 1.35, 0x3b6647], [18, -50, 1.35, 0x4a7c59],
      [0, -61, 1.45, 0x3b6647],
      // South station & Gion framing trees
      [-15, 41, 1.15, 0x4a7c59], [15, 41, 1.15, 0xb84a39],
      [-14, 28, 1.1, 0x3b6647], [15, 26, 1.15, 0x4a7c59], [19, -4, 1.05, 0x4a7c59]
    ];
    const tn = treeSpots.length;
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.35, 3.2, 7),
      new THREE.MeshToonMaterial({ color: 0x523828, gradientMap: grad }),
      tn
    );
    const folLow = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.9, 0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      tn
    );
    const folTop = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.3, 0),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      tn
    );
    treeSpots.forEach(([x, z, sc, col], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(sc);
      dummy.position.set(x, 1.6 * sc, z);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 3.8 * sc, z);
      dummy.updateMatrix();
      folLow.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(col);
      folLow.setColorAt(i, colTmp);

      dummy.position.set(x, 5.1 * sc, z);
      dummy.updateMatrix();
      folTop.setMatrixAt(i, dummy.matrix);
      folTop.setColorAt(i, colTmp);

      if (x >= PLAY_MIN_X - 1 && x <= PLAY_MAX_X + 1 && z >= PLAY_MIN_Z - 1 && z <= PLAY_MAX_Z + 1) {
        colliders.push({ x, z, r: 0.95 * sc });
      }
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    folLow.instanceMatrix.needsUpdate = true;
    folTop.instanceMatrix.needsUpdate = true;
    if (folLow.instanceColor) folLow.instanceColor.needsUpdate = true;
    if (folTop.instanceColor) folTop.instanceColor.needsUpdate = true;
    group.add(trunkInst, folLow, folTop);

    // --- 12 Instanced Moss Stone Lanterns (石灯籠, 3 draw calls) ---
    const stoneLanternSpots = [
      [-16.4, 16], [-16.4, 2], [-16.4, -12], [-21.2, -18],
      [15.6, 18], [15.6, -2], [15.6, -14], [19.8, 12],
      [-7.2, -26], [7.2, -26], [-6.2, 37], [6.2, 37]
    ];
    const sln = stoneLanternSpots.length;
    const slBase = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.34, 1.5, 7), stoneMat, sln);
    const slFire = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), lanternGlowMat, sln);
    const slCap = new THREE.InstancedMesh(new THREE.ConeGeometry(0.56, 0.42, 6), mossStoneMat, sln);
    stoneLanternSpots.forEach(([x, z], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(x, 0.75, z);
      dummy.updateMatrix();
      slBase.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.72, z);
      dummy.updateMatrix();
      slFire.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 2.14, z);
      dummy.updateMatrix();
      slCap.setMatrixAt(i, dummy.matrix);

      colliders.push({ x, z, r: 0.45 });
    });
    slBase.instanceMatrix.needsUpdate = true;
    slFire.instanceMatrix.needsUpdate = true;
    slCap.instanceMatrix.needsUpdate = true;
    group.add(slBase, slFire, slCap);

    // --- 10 Instanced Zen Moss Boulders & 4 Traditional Tea Benches (縁台, 3 draw calls) ---
    const rockSpots = [
      [18.8, 16, 1.1], [19.6, 6, 0.9], [17.8, -8, 1.2], [19.5, -12, 0.85],
      [-21.8, 12, 1.05], [-22.0, -8, 1.15], [-10.5, -28, 1.0], [10.5, -28, 1.0],
      [-15.5, 34, 0.9], [15.5, 34, 0.95]
    ];
    const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.85, 0), mossStoneMat, rockSpots.length);
    rockSpots.forEach(([rx, rz, sc], i) => {
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.set(sc * 1.2, sc * 0.65, sc);
      dummy.position.set(rx, 0.35 * sc, rz);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: rx, z: rz, r: 0.78 * sc });
    });
    rockInst.instanceMatrix.needsUpdate = true;
    group.add(rockInst);

    const benchSpots = [
      [16.2, 2.0, -Math.PI / 2], [16.2, -10.0, -Math.PI / 2],
      [-20.4, 8.0, Math.PI / 2], [-9.2, -24.5, 0]
    ];
    const benchClothInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.1, 0.16, 0.76),
      new THREE.MeshToonMaterial({ color: 0xa63429, gradientMap: grad }),
      benchSpots.length
    );
    const benchLegInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.8, 0.44, 0.58),
      darkWoodMat,
      benchSpots.length
    );
    benchSpots.forEach(([bx, bz, yaw], i) => {
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(bx, 0.5, bz);
      dummy.updateMatrix();
      benchClothInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(bx, 0.22, bz);
      dummy.updateMatrix();
      benchLegInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: bx, z: bz, r: 0.95 });
    });
    benchClothInst.instanceMatrix.needsUpdate = true;
    benchLegInst.instanceMatrix.needsUpdate = true;
    group.add(benchClothInst, benchLegInst);
  }

  // Shared NPC & pedestrian geometry cache
  let CHAR_GEO = null;
  function getCharGeo() {
    if (CHAR_GEO) return CHAR_GEO;
    CHAR_GEO = {
      leg: new THREE.CylinderGeometry(0.09, 0.1, 0.66, 7),
      torso: new THREE.CylinderGeometry(0.25, 0.33, 0.8, 9),
      kimono: new THREE.ConeGeometry(0.42, 1.38, 10),
      obi: new THREE.CylinderGeometry(0.32, 0.35, 0.24, 10),
      arm: new THREE.CapsuleGeometry(0.08, 0.3, 4, 6),
      head: new THREE.SphereGeometry(0.29, 10, 8),
      hair: new THREE.SphereGeometry(0.315, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      cap: new THREE.CylinderGeometry(0.24, 0.29, 0.14, 10),
      bun: new THREE.SphereGeometry(0.14, 7, 6),
      glasses: new THREE.BoxGeometry(0.38, 0.1, 0.08),
      ring: new THREE.RingGeometry(0.75, 0.94, 20),
      gem: new THREE.OctahedronGeometry(0.18, 0)
    };
    return CHAR_GEO;
  }

  function buildKyotoNpcMesh(def, done) {
    const G = getCharGeo();
    const root = new THREE.Group();
    root.position.set(def.x, 0, def.z);
    root.rotation.y = def.yaw || 0;
    root.add(Toon.makeContactShadow(0.65, 0.65));

    const outfitMat = Toon.toonMat(def.outfit || 0x5c3d28);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 1.02;
    root.add(bodyGroup);

    if (def.kimono) {
      const robe = new THREE.Mesh(G.kimono, outfitMat);
      robe.position.y = -0.32;
      bodyGroup.add(robe);
      const obi = new THREE.Mesh(G.obi, Toon.toonMat(def.obiColor || 0xd4a359));
      obi.position.y = 0.04;
      bodyGroup.add(obi);
    } else {
      const pantsMat = Toon.toonMat(def.pantsColor || 0x334155);
      const legL = new THREE.Mesh(G.leg, pantsMat);
      legL.position.set(-0.12, 0.33, 0);
      const legR = new THREE.Mesh(G.leg, pantsMat);
      legR.position.set(0.12, 0.33, 0);
      root.add(legL, legR);
      const torso = new THREE.Mesh(G.torso, outfitMat);
      bodyGroup.add(torso);
    }

    const armL = new THREE.Mesh(G.arm, outfitMat);
    armL.position.set(-0.33, 0.08, 0);
    const armR = new THREE.Mesh(G.arm, outfitMat);
    armR.position.set(0.33, 0.08, 0);
    bodyGroup.add(armL, armR);

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.66;
    bodyGroup.add(headGroup);
    const head = new THREE.Mesh(G.head, Toon.toonMat(def.id === 'ky_maiko' ? 0xfff5ee : 0xffe1c6));
    const hair = new THREE.Mesh(G.hair, Toon.toonMat(def.hair || 0x27272a));
    hair.position.y = 0.04;
    headGroup.add(head, hair);

    if (def.hat === 'cap') {
      const cap = new THREE.Mesh(G.cap, Toon.toonMat(0x1e293b));
      cap.position.y = 0.27;
      headGroup.add(cap);
    } else if (def.hat === 'bun' || def.hat === 'kanzashi') {
      const bun = new THREE.Mesh(G.bun, Toon.toonMat(def.hat === 'kanzashi' ? 0xe11d48 : (def.hair || 0x1c1917)));
      bun.position.set(def.hat === 'kanzashi' ? 0.22 : 0, 0.26, def.hat === 'kanzashi' ? 0.08 : -0.14);
      headGroup.add(bun);
    } else if (def.hat === 'glasses') {
      const gl = new THREE.Mesh(G.glasses, Toon.toonMat(0x2d2424));
      gl.position.set(0, 0.02, 0.27);
      headGroup.add(gl);
    }

    const ringColor = done ? 0x5f9e6e : (def.grade === 'C' ? 0xc86b3c : 0x4a7c59);
    const ringMat = new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.62 });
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
      { ax: -2.0, az: 22, bx: -2.0, bz: -20, outfit: 0x6b4c35, hair: 0x1c1917, kimono: true, obi: 0xe6a95b, speed: 1.15 },
      { ax: 2.0, az: -18, bx: 2.0, bz: 21, outfit: 0x4a7c59, hair: 0x292524, kimono: true, obi: 0xd4a359, speed: 1.18 },
      { ax: -1.1, az: -14, bx: -1.1, bz: 18, outfit: 0x8f3a4a, hair: 0x1f1924, kimono: true, obi: 0xf3c677, speed: 1.22 },
      { ax: 1.3, az: 16, bx: 1.3, bz: -16, outfit: 0x3b4d61, hair: 0x3b271c, kimono: false, speed: 1.28 },
      { ax: -3.2, az: 35, bx: 3.2, bz: 35, outfit: 0x5d4c6b, hair: 0x1e293b, kimono: true, obi: 0xe6c17a, speed: 1.12 },
      { ax: -18.5, az: 16, bx: -18.5, bz: -14, outfit: 0x3b6647, hair: 0x292524, kimono: true, obi: 0xc9b07a, speed: 1.1 },
      { ax: 16.5, az: 18, bx: 16.5, bz: -12, outfit: 0x7c5c43, hair: 0x57534e, kimono: false, speed: 1.16 },
      { ax: -6.5, az: -24, bx: 6.5, bz: -24, outfit: 0xa63429, hair: 0x1c1917, kimono: true, obi: 0xfde68a, speed: 1.14 }
    ];
    const legMat = Toon.toonMat(0x334155);
    const skinMat = Toon.toonMat(0xffe1c6);

    peds = routes.map((r, idx) => {
      const root = new THREE.Group();
      const t0 = (idx * 0.17) % 1;
      const x = r.ax + (r.bx - r.ax) * t0;
      const z = r.az + (r.bz - r.az) * t0;
      root.position.set(x, 0, z);
      root.add(Toon.makeContactShadow(0.5, 0.52));

      let legL = null;
      let legR = null;
      if (r.kimono) {
        const robe = new THREE.Mesh(G.kimono, Toon.toonMat(r.outfit));
        robe.position.y = 0.7;
        const obi = new THREE.Mesh(G.obi, Toon.toonMat(r.obi || 0xe6a95b));
        obi.position.y = 1.04;
        root.add(robe, obi);
      } else {
        legL = new THREE.Mesh(G.leg, legMat);
        legL.position.set(-0.11, 0.33, 0);
        legR = new THREE.Mesh(G.leg, legMat);
        legR.position.set(0.11, 0.33, 0);
        const torso = new THREE.Mesh(G.torso, Toon.toonMat(r.outfit));
        torso.position.y = 1.02;
        root.add(legL, legR, torso);
      }

      const head = new THREE.Mesh(G.head, skinMat);
      head.position.y = 1.66;
      const hair = new THREE.Mesh(G.hair, Toon.toonMat(r.hair));
      hair.position.y = 1.7;
      root.add(head, hair);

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
    const pool = isBump ? KYOTO_BUMP_LINES : KYOTO_PED_LINES;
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
      labelLayer.id = 'kyoto-labels';
      labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden;';
      fxLayer.appendChild(labelLayer);

      bubbleLayer = document.createElement('div');
      bubbleLayer.id = 'kyoto-bubbles';
      bubbleLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden;';
      fxLayer.appendChild(bubbleLayer);
    }

    const grad = Toon.getToonGradient();

    // 1. Ground plane (canvas texture <= 512px)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF_X * 2, WORLD_HALF_Z * 2),
      new THREE.MeshToonMaterial({ map: makeKyotoGroundTexture(), gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // 2. South Kyoto Station & Gion Arch, Machiya Street, Fushimi Torii Tunnel, Bamboo & Moss Garden
    buildSouthPlaza(group, grad);
    buildMachiyaStreet(group, grad);
    buildFushimiToriiEntrance(group, grad);
    buildBambooAndMossGarden(group, grad);

    // 3. Drifting warm evening lantern motes & soft moss fireflies (80 particles <= 110 budget)
    const pCount = 80;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 52;
      pPos[i * 3 + 1] = 0.7 + Math.random() * 8.5;
      pPos[i * 3 + 2] = -52 + Math.random() * 98;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    ambientPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xf3c677, size: 0.28, transparent: true, opacity: 0.75, depthWrite: false })
    );
    group.add(ambientPoints);

    // 4. South Return Portal: Kyoto Station -> Shibuya Station (Shinkansen fast travel both ways)
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 24),
      new THREE.MeshBasicMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(STATION_EXIT.x, 0.06, STATION_EXIT.z);
    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(2.25, 2.65, 28),
      new THREE.MeshBasicMaterial({ color: 0xe6a95b, side: THREE.DoubleSide })
    );
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(STATION_EXIT.x, 0.08, STATION_EXIT.z);
    group.add(pad, padRing);

    const pShibuya = {
      id: 'return_shibuya_shinkansen',
      targetZone: 'world',
      from: 'kyoto',
      shinkansenTransition: true,
      x: STATION_EXIT.x,
      z: STATION_EXIT.z,
      r: 4.2,
      jpLabel: '新幹線',
      subLabel: '신칸센으로 시부야역 돌아가기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('door')}</span><span class="nb-name">京都駅 · 新幹線 (시부야행 노조미)</span><span class="nb-title">빠른 이동</span>`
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

    // 4a-2. Cycle 318: Old Kaido Road return entrance (2 draw calls -> stays <= 260 budget)
    const kaidoRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.3, 24),
      new THREE.MeshBasicMaterial({ color: 0xe6a95b, side: THREE.DoubleSide })
    );
    kaidoRing.rotation.x = -Math.PI / 2;
    kaidoRing.position.set(KAIDO_ROAD_EXIT.x, 0.08, KAIDO_ROAD_EXIT.z);
    const kaidoPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 2.6, 0.32),
      new THREE.MeshToonMaterial({ color: 0x5c3d28, gradientMap: grad })
    );
    kaidoPost.position.set(KAIDO_ROAD_EXIT.x + 2.1, 1.3, KAIDO_ROAD_EXIT.z);
    group.add(kaidoRing, kaidoPost);

    const pKaidoRoad = {
      id: 'kyoto_to_road_kaido',
      targetZone: 'road_kaido',
      from: 'kyoto',
      x: KAIDO_ROAD_EXIT.x,
      z: KAIDO_ROAD_EXIT.z,
      r: 4.0,
      jpLabel: '旧街道',
      subLabel: '옛 가도 (오사카·시부야 방면)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('compass')}</span><span class="nb-name">東海道・旧街道 (교토·오사카 옛 가도)</span><span class="nb-title">도보 이동 · 오사카·시부야 방면</span>`
      )
    };
    pKaidoRoad.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pKaidoRoad });
      }
    });
    portals.push(pKaidoRoad);

    // 4b. North Fushimi Underground Corridor 15F Dungeon Portal (cycle 311; 5 meshes, 0 GLBs)
    const dngBaseMat = new THREE.MeshToonMaterial({ color: 0x261717, gradientMap: grad });
    const dngRimMat = new THREE.MeshToonMaterial({ color: 0xc83726, gradientMap: grad });
    const dngStairMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 2.2), dngBaseMat);
    dngStairMesh.position.set(FUSHIMI_DUNGEON_ENTRANCE.x, 0.11, FUSHIMI_DUNGEON_ENTRANCE.z);
    const dngArchL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.4, 0.42), dngRimMat);
    dngArchL.position.set(FUSHIMI_DUNGEON_ENTRANCE.x - 1.45, 1.2, FUSHIMI_DUNGEON_ENTRANCE.z - 0.6);
    const dngArchR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.4, 0.42), dngRimMat);
    dngArchR.position.set(FUSHIMI_DUNGEON_ENTRANCE.x + 1.45, 1.2, FUSHIMI_DUNGEON_ENTRANCE.z - 0.6);
    const dngPad = new THREE.Mesh(
      new THREE.CircleGeometry(1.85, 24),
      new THREE.MeshBasicMaterial({ color: 0xd94826, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
    );
    dngPad.rotation.x = -Math.PI / 2;
    dngPad.position.set(FUSHIMI_DUNGEON_ENTRANCE.x, 0.07, FUSHIMI_DUNGEON_ENTRANCE.z + 0.5);
    const dngRing = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.02, 26),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide })
    );
    dngRing.rotation.x = -Math.PI / 2;
    dngRing.position.set(FUSHIMI_DUNGEON_ENTRANCE.x, 0.09, FUSHIMI_DUNGEON_ENTRANCE.z + 0.5);
    group.add(dngStairMesh, dngArchL, dngArchR, dngPad, dngRing);

    const pFushimiDungeon = {
      id: 'enter_fushimi_dungeon',
      targetZone: 'dungeon',
      dungeonId: 'fushimi',
      from: 'kyoto',
      x: FUSHIMI_DUNGEON_ENTRANCE.x,
      z: FUSHIMI_DUNGEON_ENTRANCE.z,
      r: 4.0,
      jpLabel: '地下回廊',
      subLabel: '후시미 지하 회랑 (15층)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-ico">${ico('flame')}</span><span class="nb-name">伏見地下回廊 (후시미 지하 회랑 15F)</span><span class="nb-title">교토 던전 입장</span>`
      )
    };
    pFushimiDungeon.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: pFushimiDungeon });
      }
    });
    portals.push(pFushimiDungeon);

    // 5. Kyoto Kimono Rental Clothing Shop Counter (cycle 305 clothing shop category; 0 extra 3D meshes)
    const openKyotoClothingShop = (shopCfg) => {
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
    const kimonoTarget = {
      id: 'ky_kimono_shop',
      x: KIMONO_COUNTER_POS.x,
      z: KIMONO_COUNTER_POS.z,
      r: 3.8,
      jpLabel: '着物 · 服屋',
      subLabel: '코토바 기모노 대여점 (옷가게)',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        `<span class="nb-name">👘 코토바 기모노 대여점 (교토)</span><span class="nb-title">옷가게 · 의상 & 코스튬</span>`
      ),
      onInteract: () => openKyotoClothingShop({
        id: 'ky_kimono_shop',
        nameKo: '코토바 기모노 대여점 (교토)',
        nameJa: 'ことば呉服・着物処',
        icon: '👘'
      })
    };
    kimonoTarget.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: kimonoTarget });
      }
    });

    // 5b. Hankyu/Keihan Osaka Ticket Kiosk interactable (Phase 4 unlock quest / fast travel)
    const osakaUnlockedNow = !!(window.KotobaStudy && window.KotobaStudy.isZoneUnlocked
      && window.KotobaStudy.isZoneUnlocked('osaka'));
    const osakaKioskTarget = {
      id: 'ky_osaka_ticket_machine',
      x: OSAKA_TICKET_POS.x,
      z: OSAKA_TICKET_POS.z - 1.2,
      r: 3.8,
      jpLabel: '阪急・京阪',
      subLabel: osakaUnlockedNow ? '오사카 빠른 이동' : '오사카행 표 사기',
      labelEl: makeLabel(
        'world-marker interactive-marker shop-door-badge',
        osakaUnlockedNow
          ? `<span class="nb-ico">${ico('door')}</span><span class="nb-name">阪急・京阪 大阪行き (오사카 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
          : `<span class="nb-ico">${ico('door')}</span><span class="nb-name">阪急・京阪 券売機 (오사카행 표 사기)</span><span class="nb-title">해금 퀘스트</span>`
      ),
      onInteract: () => {
        if (window.KotobaGame && window.KotobaGame.triggerOsakaStation) {
          window.KotobaGame.triggerOsakaStation();
        }
      }
    };
    osakaKioskTarget.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: osakaKioskTarget });
      }
    });
    shopInteractables = [kimonoTarget, osakaKioskTarget];

    // 6. 12 Kyoto NPCs
    npcs = KYOTO_NPCS.map((def, idx) => {
      const done = isNpcDone(def);
      const model = buildKyotoNpcMesh(def, done);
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

    // 7. 8 Strolling Kyoto Pedestrians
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
      pedLineCount: KYOTO_PED_LINES.length,
      bumpLineCount: KYOTO_BUMP_LINES.length,
      shopCount: KYOTO_SHOPS.length,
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
      const col = done ? 0x5f9e6e : (n.grade === 'C' ? 0xc86b3c : 0x4a7c59);
      if (n.model && n.model.ringMat) n.model.ringMat.color.setHex(col);
      if (n.model && n.model.gemMat) n.model.gemMat.color.setHex(col);
      if (n.labelEl) {
        n.labelEl.classList.toggle('done', done);
        n.labelEl.innerHTML = `<span class="nb-name">${n.name} (${n.role})${done ? ' ✓' : ''}</span><span class="nb-title">${n.titleKo}</span>`;
      }
    }
    const osakaKiosk = shopInteractables.find((s) => s.id === 'ky_osaka_ticket_machine');
    if (osakaKiosk) {
      const S = study || window.KotobaStudy;
      const unlocked = !!(S && S.isZoneUnlocked && S.isZoneUnlocked('osaka'));
      osakaKiosk.subLabel = unlocked ? '오사카 빠른 이동' : '오사카행 표 사기';
      if (osakaKiosk.labelEl) {
        osakaKiosk.labelEl.innerHTML = unlocked
          ? `<span class="nb-ico">${ico('door')}</span><span class="nb-name">阪急・京阪 大阪行き (오사카 빠른 이동)</span><span class="nb-title">빠른 이동</span>`
          : `<span class="nb-ico">${ico('door')}</span><span class="nb-name">阪急・京阪 券売機 (오사카행 표 사기)</span><span class="nb-title">해금 퀘스트</span>`;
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
      ctx.fillStyle = '#cfd2c1';
      ctx.fillRect(0, 0, w, h);
    }

    const toMx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * w;
    const toMz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * h;

    // Gion Machiya shop footprints
    ctx.fillStyle = 'rgba(92, 61, 40, 0.78)';
    for (const sh of KYOTO_SHOPS) {
      const rx = toMx(sh.x - sh.w / 2);
      const rz = toMz(sh.z - sh.d / 2);
      const rw = (sh.w / (WORLD_HALF_X * 2)) * w;
      const rd = (sh.d / (WORLD_HALF_Z * 2)) * h;
      ctx.fillRect(rx, rz, rw, rd);
    }

    // Fushimi Inari Torii tunnel strip
    ctx.fillStyle = '#c83726';
    ctx.fillRect(
      toMx(-2.6),
      toMz(-58),
      (5.2 / (WORLD_HALF_X * 2)) * w,
      (27 / (WORLD_HALF_Z * 2)) * h
    );

    // Portals (Shinkansen station blue, Fushimi dungeon vermilion-gold)
    for (const p of portals) {
      ctx.fillStyle = p.id === 'enter_fushimi_dungeon' ? '#ea580c' : '#1d4ed8';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMx(p.x), toMz(p.z), 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 12 NPC dots
    for (const n of npcs) {
      ctx.fillStyle = n.done ? '#5f9e6e' : (n.grade === 'C' ? '#c86b3c' : '#4a7c59');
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

    // 1. Drifting warm evening lantern motes
    if (ambientPoints) {
      const arr = ambientPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(time * 0.65 + i) * 0.22 * dt;
        arr[i + 1] += 0.24 * dt;
        if (arr[i + 1] > 10.0) {
          arr[i + 1] = 0.6 + Math.random() * 1.4;
          arr[i] = (Math.random() - 0.5) * 50;
          arr[i + 2] = -52 + Math.random() * 98;
        }
      }
      ambientPoints.geometry.attributes.position.needsUpdate = true;
    }

    let nearest = null;
    let bestD = 4.6;

    // 2. Return Shinkansen station portal projection & proximity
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

    // 2b. Kimono clothing shop storefront counter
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

    // 3. 12 Kyoto NPCs idle animation, greeting bow/wave, and label projection
    for (const n of npcs) {
      const m = n.model;
      const dx = player.x - n.x;
      const dz = player.z - n.z;
      const d = Math.hypot(dx, dz);
      const t = time + n.phase;
      m.bodyGroup.position.y = 1.02 + Math.sin(t * 2.1) * 0.022;
      m.headGroup.rotation.y = Math.sin(t * 0.6) * 0.16;
      if (d < 6.0) {
        m.armR.rotation.z = -1.9 + Math.sin(time * 6 + n.phase) * 0.28;
        m.root.rotation.y = Math.atan2(dx, dz);
      } else {
        m.armR.rotation.z = -0.14;
        m.root.rotation.y = n.yaw || 0;
      }
      m.gem.position.y = 2.62 + Math.sin(t * 2.8) * 0.11;
      m.gem.rotation.y = t * 1.3;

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

    // 4. Strolling Kyoto pedestrians + dedicated Gion speech bubbles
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
      if (p.legL && p.legR) {
        const sw = Math.sin(time * 5.8 + p.phase) * 0.38;
        p.legL.rotation.x = sw;
        p.legR.rotation.x = -sw;
      }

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
      titleKo: '교토 기온 · 후시미 지도',
      subtitleKo: '하나미코지 · 대나무 숲 · 이끼정원 · 천본 도리이',
      bounds: { halfX: WORLD_HALF_X, halfZ: WORLD_HALF_Z },
      baseCanvas: minimapCanvas,
      bgColor: '#cfd2c1',
      rects: [
        ...KYOTO_SHOPS.map((sh) => ({
          x: sh.x, z: sh.z, w: sh.w, d: sh.d, color: 'rgba(92, 61, 40, 0.78)'
        })),
        { x: 0, z: -44.5, w: 5.2, d: 27, color: '#c83726' }
      ],
      landmarks: [
        { x: FUSHIMI_DUNGEON_ENTRANCE.x, z: FUSHIMI_DUNGEON_ENTRANCE.z, label: '후시미 지하 회랑 (던전)', kind: 'dungeon', color: '#ea580c' },
        { x: FUSHIMI_TORII_POS.x, z: FUSHIMI_TORII_POS.z, label: '천본 도리이', kind: 'landmark', color: '#dc2626' },
        { x: BAMBOO_PATH_POS.x, z: BAMBOO_PATH_POS.z, label: '대나무 숲길', kind: 'landmark', color: '#15803d' },
        { x: MOSS_GARDEN_POS.x, z: MOSS_GARDEN_POS.z, label: '이끼 정원', kind: 'landmark', color: '#4d7c0f' },
        { x: GION_GATE_POS.x, z: GION_GATE_POS.z, label: '기온 하나미코지', kind: 'landmark', color: '#b45309' },
        ...portals.filter((p) => p.id !== 'enter_fushimi_dungeon').map((p) => ({
          x: p.x, z: p.z,
          label: p.id === 'kyoto_to_road_kaido' ? '옛 가도 입구'
            : (p.id === 'osaka_ticket_kiosk' ? '오사카행 매표기' : '교토역 (시부야 복귀)'),
          kind: 'portal',
          color: '#2563eb'
        }))
      ],
      npcs: npcs.map((n) => ({
        x: n.x, z: n.z, name: n.name, role: n.role, done: !!n.done,
        color: n.done ? '#22c55e' : (n.grade === 'C' ? '#c86b3c' : '#4a7c59')
      })),
      legend: [
        { label: '후시미 던전', color: '#ea580c' },
        { label: '역·길 포털', color: '#2563eb' },
        { label: '교토 명소', color: '#15803d' },
        { label: '미완료 NPC', color: '#c86b3c' },
        { label: '완료 NPC', color: '#22c55e' }
      ]
    };
  }

  window.ShibuyaKyoto = {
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
    FUSHIMI_DUNGEON_ENTRANCE,
    FUSHIMI_DUNGEON_RETURN,
    OSAKA_TICKET_POS,
    KAIDO_ROAD_EXIT,
    spawnFor,
    // Shinkansen unlock quest APIs (also stub-testable)
    SHINKANSEN_TICKET_LESSON,
    isKyotoUnlocked,
    getShinkansenQuestStatus,
    completeShinkansenUnlock,
    isActive: () => active,
    getStats: () => (buildStats ? { ...buildStats } : null),
    getMetadata: () => ({
      entrySpawn: { ...ENTRY_SPAWN },
      exitPortal: { ...STATION_EXIT },
      fushimiDungeonEntrance: { ...FUSHIMI_DUNGEON_ENTRANCE },
      fushimiDungeonReturn: { ...FUSHIMI_DUNGEON_RETURN },
      bounds: { minX: PLAY_MIN_X, maxX: PLAY_MAX_X, minZ: PLAY_MIN_Z, maxZ: PLAY_MAX_Z },
      landmarks: {
        gionGate: { ...GION_GATE_POS },
        fushimiTorii: { ...FUSHIMI_TORII_POS },
        bambooPath: { ...BAMBOO_PATH_POS },
        mossGarden: { ...MOSS_GARDEN_POS },
        rickshaw: { ...RICKSHAW_POS },
        kimonoShop: { ...KIMONO_COUNTER_POS }
      },
      shops: KYOTO_SHOPS.map((s) => ({ id: s.id, signJa: s.signJa, signSub: s.signSub })),
      clothingShopIds: ['ky_kimono_shop'],
      dungeonImplemented: true,
      npcs: KYOTO_NPCS.map((n) => ({
        id: n.id, grade: n.grade, name: n.name, role: n.role, titleKo: n.titleKo,
        x: n.x, z: n.z,
        type: n.type, refId: n.refId, speakerMap: n.speakerMap || null,
        customLesson: n.customLesson || null
      })),
      shinkansenQuestLesson: SHINKANSEN_TICKET_LESSON,
      pedLines: KYOTO_PED_LINES.slice(),
      bumpLines: KYOTO_BUMP_LINES.slice()
    })
  };
})();
