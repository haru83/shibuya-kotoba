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
  const KIYOMIZU_POS = { x: 38.0, z: -8.0 };
  const KIYOMIZU_PAGODA_POS = { x: 35.0, z: -26.0 };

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

  // Procedural BufferGeometry builder (merges parts per material -> disciplined draw calls,
  // 100% compatible with custom three.min.js bundle and Node stub tests).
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

    function curvedBeam(cx, cy, cz, spanW, h, d, endLift, segs, endTaper) {
      const n = segs || 10;
      const taper = endTaper || 0;
      const sec = (t) => {
        const s = -1 + t * 2;
        const x = cx + s * (spanW * 0.5);
        const sori = endLift * Math.pow(Math.abs(s), 2.2);
        const y = cy + sori;
        const hh = h * 0.5 * (1 + taper * Math.abs(s));
        const hd = d * 0.5 * (1 + taper * 0.3 * Math.abs(s));
        const flare = hd * 0.16;
        return [
          [x, y - hh, cz + hd],
          [x, y + hh, cz + hd + flare],
          [x, y + hh, cz - hd - flare],
          [x, y - hh, cz - hd]
        ];
      };
      let prev = sec(0);
      quad(prev[3], prev[0], prev[1], prev[2], 0, 0, 1, 1);
      for (let i = 1; i <= n; i++) {
        const t0 = (i - 1) / n, t1 = i / n;
        const cur = sec(t1);
        quad(prev[0], cur[0], cur[1], prev[1], t0 * 3, 0, t1 * 3, 1);
        quad(prev[1], cur[1], cur[2], prev[2], t0 * 3, 0, t1 * 3, 1);
        quad(prev[2], cur[2], cur[3], prev[3], t0 * 3, 0, t1 * 3, 1);
        quad(prev[3], cur[3], cur[0], prev[0], t0 * 3, 0, t1 * 3, 1);
        prev = cur;
      }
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

    return { tri, quad, box, cyl, ellipsoid, torus, curvedBeam, count, build };
  }

  function addBuiltMesh(parent, builder, mat) {
    if (!builder || builder.count() === 0) return null;
    const m = new THREE.Mesh(builder.build(), mat);
    parent.add(m);
    return m;
  }

  // Barrel-profile Gion paper Chochin lantern geometry
  function makeChochinGeo(maxR, capR, h, rSegs, hSegs) {
    const rs = rSegs || 14, hs = hSegs || 8;
    const pos = [], norm = [], uv = [];
    const hy = h * 0.5;
    const radAt = (v) => {
      const arch = Math.sin(v * Math.PI);
      const base = capR + (maxR - capR) * Math.pow(arch, 0.72);
      const rib = Math.sin(v * Math.PI * 8) * (maxR * 0.02);
      return base + rib;
    };
    const push = (x, y, z, nx, ny, nz, u, v) => {
      pos.push(x, y, z); norm.push(nx, ny, nz); uv.push(u, v);
    };
    for (let j = 0; j < hs; j++) {
      const v0 = j / hs, v1 = (j + 1) / hs;
      const y0 = -hy + v0 * h, y1 = -hy + v1 * h;
      const r0 = radAt(v0), r1 = radAt(v1);
      const dr = (r0 - r1) / ((y1 - y0) || 1);
      for (let i = 0; i < rs; i++) {
        const u0 = i / rs, u1 = (i + 1) / rs;
        const t0 = u0 * Math.PI * 2, t1 = u1 * Math.PI * 2;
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

  // Curved bamboo skirt fence (Inuyarai / 犬矢来) geometry — unit segment along Z facing +X
  function makeInuyaraiGeo(lenZ, depthX, heightY) {
    const b = createGeoBuilder();
    const steps = 6;
    const hz = lenZ * 0.5;
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * (Math.PI * 0.48);
      const a1 = ((i + 1) / steps) * (Math.PI * 0.48);
      // Sweeps smoothly from wall at top (x=0, y=heightY) outward to ground (x=depthX, y=0)
      const x0 = depthX * (1 - Math.cos(a0)), y0 = heightY * (1 - Math.sin(a0));
      const x1 = depthX * (1 - Math.cos(a1)), y1 = heightY * (1 - Math.sin(a1));
      b.quad([x1, y1, -hz], [x1, y1, hz], [x0, y0, hz], [x0, y0, -hz], 0, i / steps, lenZ * 0.9, (i + 1) / steps);
    }
    // End timber cheek caps & horizontal bamboo tie rail
    b.box(depthX * 0.42, heightY * 0.42, -hz, depthX * 0.85, heightY * 0.84, 0.06);
    b.box(depthX * 0.42, heightY * 0.42, hz, depthX * 0.85, heightY * 0.84, 0.06);
    b.box(depthX * 0.14, heightY * 0.94, 0, 0.08, 0.09, lenZ + 0.06);
    return b.build();
  }

  // Sweeping Japanese Irimoya (hip-and-gable) tiled temple roof (used by Kiyomizu-dera Main Hall)
  function addIrimoyaRoof(roofB, woodB, whiteB, goldB, darkB, opts) {
    const yBase = opts.yBase;
    const eW = opts.eaveW, eD = opts.eaveD;
    const gW = opts.gableW, gD = opts.gableD;
    const rW = opts.ridgeW || (gW + 0.6);
    const hSkirt = opts.hSkirt;
    const hGable = opts.hGable;
    const lift = opts.cornerLift || 0.45;
    const xOff = opts.xOff || 0;
    const zOff = opts.zOff || 0;
    const yShoulder = yBase + hSkirt;
    const yTop = yShoulder + hGable;
    const lerp = (a, b, t) => a + (b - a) * t;
    const eaveThick = opts.eaveThick || 0.28;

    if (darkB) {
      darkB.box(xOff, yBase - eaveThick * 0.45, zOff, eW - 0.8, eaveThick, eD - 0.8);
    }

    const vSteps = 3, uSteps = 4;
    const ringPt = (side, t, s) => {
      const hw = lerp(eW * 0.5, gW * 0.5, t);
      const hd = lerp(eD * 0.5, gD * 0.5, t);
      const yCurve = yBase + hSkirt * Math.pow(t, 1.48);
      const sori = lift * Math.pow(1 - t, 1.8) * (s * s);
      const y = yCurve + sori;
      if (side === 0) return [xOff + s * hw, y, zOff + hd];
      if (side === 1) return [xOff - s * hw, y, zOff - hd];
      if (side === 2) return [xOff + hw, y, zOff - s * hd];
      return [xOff - hw, y, zOff + s * hd];
    };

    for (let side = 0; side < 4; side++) {
      const span = (side < 2 ? eW : eD) * 0.25;
      for (let j = 0; j < vSteps; j++) {
        const t0 = j / vSteps, t1 = (j + 1) / vSteps;
        for (let i = 0; i < uSteps; i++) {
          const s0 = -1 + (i / uSteps) * 2, s1 = -1 + ((i + 1) / uSteps) * 2;
          const p00 = ringPt(side, t0, s0), p10 = ringPt(side, t0, s1);
          const p11 = ringPt(side, t1, s1), p01 = ringPt(side, t1, s0);
          roofB.quad(p00, p10, p11, p01, i * span * 0.25, t0 * 1.5, (i + 1) * span * 0.25, t1 * 1.5);
          if (j === 0) {
            const b0 = [p00[0], p00[1] - eaveThick, p00[2]];
            const b1 = [p10[0], p10[1] - eaveThick, p10[2]];
            (woodB || roofB).quad(b0, b1, p10, p00, 0, 0, 1, 0.25);
          }
        }
      }
    }

    // Upper gable slopes (oriented along Z ridge for west-facing Kiyomizu Main Hall if ridgeAlongZ)
    const gSteps = 3;
    if (opts.ridgeAlongZ) {
      const gablePtZ = (isEast, t, s) => {
        const hd = lerp(gD * 0.5, rW * 0.5, t);
        const xAbs = lerp(gW * 0.5, 0.24, t);
        const y = yShoulder + hGable * Math.pow(t, 1.2);
        return isEast ? [xOff + xAbs, y, zOff - s * hd] : [xOff - xAbs, y, zOff + s * hd];
      };
      for (const isEast of [false, true]) {
        for (let j = 0; j < gSteps; j++) {
          const t0 = j / gSteps, t1 = (j + 1) / gSteps;
          const p00 = gablePtZ(isEast, t0, -1), p10 = gablePtZ(isEast, t0, 1);
          const p11 = gablePtZ(isEast, t1, 1), p01 = gablePtZ(isEast, t1, -1);
          roofB.quad(p00, p10, p11, p01, 0, t0 * 1.5, gD * 0.35, t1 * 1.5);
        }
      }
      const tsumaZ = gD * 0.5 - 0.28;
      const gHalfW = gW * 0.5 - 0.12;
      if (whiteB) {
        whiteB.tri(xOff - gHalfW, yShoulder - 0.05, zOff + tsumaZ, xOff + gHalfW, yShoulder - 0.05, zOff + tsumaZ, xOff, yTop - 0.1, zOff + tsumaZ);
        whiteB.tri(xOff + gHalfW, yShoulder - 0.05, zOff - tsumaZ, xOff - gHalfW, yShoulder - 0.05, zOff - tsumaZ, xOff, yTop - 0.1, zOff - tsumaZ);
      }
      (darkB || roofB).box(xOff, yTop + 0.24, zOff, 0.62, 0.54, rW + 0.35);
      if (goldB) goldB.box(xOff, yTop + 0.52, zOff, 0.42, 0.14, rW + 0.2);
      for (const side of [-1, 1]) {
        const oz = zOff + side * (rW * 0.5 + 0.3);
        (darkB || roofB).box(xOff, yTop + 0.62, oz, 0.58, 0.92, 0.44, side * 0.16, 0, 0);
        if (goldB) goldB.cyl(xOff, yTop + 0.68, oz + side * 0.14, 0.18, 0.18, 0.2, 8, Math.PI / 2, 0, 0);
      }
    } else {
      const gablePt = (isNorth, t, s) => {
        const hw = lerp(gW * 0.5, rW * 0.5, t);
        const zAbs = lerp(gD * 0.5, 0.22, t);
        const y = yShoulder + hGable * Math.pow(t, 1.2);
        return isNorth ? [xOff - s * hw, y, zOff - zAbs] : [xOff + s * hw, y, zOff + zAbs];
      };
      for (const isNorth of [false, true]) {
        for (let j = 0; j < gSteps; j++) {
          const t0 = j / gSteps, t1 = (j + 1) / gSteps;
          const p00 = gablePt(isNorth, t0, -1), p10 = gablePt(isNorth, t0, 1);
          const p11 = gablePt(isNorth, t1, 1), p01 = gablePt(isNorth, t1, -1);
          roofB.quad(p00, p10, p11, p01, 0, t0 * 1.5, gW * 0.35, t1 * 1.5);
        }
      }
      (darkB || roofB).box(xOff, yTop + 0.22, zOff, rW + 0.3, 0.48, 0.56);
    }

    // Diagonal hip ridges
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x0 = xOff + sx * gW * 0.5, y0 = yShoulder + 0.08, z0 = zOff + sz * gD * 0.5;
        const x1 = xOff + sx * eW * 0.5, y1 = yBase + lift + 0.06, z1 = zOff + sz * eD * 0.5;
        const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
        const len = Math.hypot(dx, dy, dz);
        const horiz = Math.hypot(dx, dz) || 1;
        roofB.box((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.06, (z0 + z1) * 0.5, 0.24, 0.24, len, -Math.atan2(dy, horiz), Math.atan2(dx, dz), 0);
      }
    }
  }

  // Unit curved 4-sided Pagoda tier roof (1x1 footprint, instanced 3x for Kiyomizu Sanjunoto)
  function makePagodaRoofGeo() {
    const b = createGeoBuilder();
    const vSteps = 3, uSteps = 4;
    const lift = 0.24, h = 0.92;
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
    b.box(0, -0.05, 0, 0.92, 0.1, 0.92);
    return b.build();
  }

  // Procedural Canvas Textures (all strictly <= 512px, zero photo textures, mockCtx-safe!)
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

  function makeKawaraRoofTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Kyoto ibushi-kawara smoked silver-charcoal ceramic roof tiles
    ctx.fillStyle = '#262b33';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = '#181c22';
      ctx.fillRect(x, 0, 4, 256);
      ctx.fillStyle = '#38404c';
      ctx.fillRect(x + 4, 0, 5, 256);
      ctx.fillStyle = '#2d333d';
      ctx.fillRect(x + 9, 0, 7, 256);
    }
    ctx.fillStyle = 'rgba(10, 12, 16, 0.38)';
    for (let y = 0; y < 256; y += 22) {
      ctx.fillRect(0, y, 256, 3);
    }
    // Decorative round eave tiles (nokimaru-gawara) at lower lip
    ctx.fillStyle = '#505866';
    for (let x = 8; x < 256; x += 16) {
      ctx.beginPath();
      ctx.arc(x, 247, 5, 0, Math.PI * 2);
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

  function makeKoshiLatticeTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Warm paper-shoji interior evening glow peeking behind fine bengara-goshi wooden slats
    ctx.fillStyle = '#2b1b13';
    ctx.fillRect(0, 0, 256, 256);
    // Warm amber shoji interior backdrop in middle & upper-middle bays
    const glow = ctx.createRadialGradient(128, 122, 12, 128, 122, 118);
    glow.addColorStop(0, '#f7c873');
    glow.addColorStop(0.58, '#c9853b');
    glow.addColorStop(1, '#3b2114');
    ctx.fillStyle = glow;
    ctx.fillRect(10, 18, 236, 176);
    // Dark lower cedar wainscot base (koshi-ita)
    ctx.fillStyle = '#332018';
    ctx.fillRect(0, 196, 256, 60);
    // Bengara-goshi fine vertical red-brown timber slats (dense Kyoto rhythm)
    for (let x = 0; x < 256; x += 10) {
      ctx.fillStyle = '#59291e';
      ctx.fillRect(x, 12, 6, 188);
      ctx.fillStyle = '#3d1b14';
      ctx.fillRect(x + 5, 12, 2, 188);
    }
    // Horizontal timber transoms & frame rails
    ctx.fillStyle = '#3a1d15';
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 74, 256, 7);
    ctx.fillRect(0, 136, 256, 7);
    ctx.fillRect(0, 190, 256, 14);
    ctx.fillRect(0, 244, 256, 12);
    // Subtle vertical cedar corner posts
    ctx.fillStyle = '#2c1912';
    ctx.fillRect(0, 0, 12, 256);
    ctx.fillRect(244, 0, 12, 256);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (THREE.RepeatWrapping) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    return tex;
  }

  function makeUpperMachiyaTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Traditional Kyoto muted clay-plaster 2nd storey wall (juraku / shikkui)
    ctx.fillStyle = '#dfd5c3';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle plaster texture speckle
    for (let i = 0; i < 64; i++) {
      const px = (i * 47) % 244;
      const py = (i * 83) % 244;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 114, 92, 0.14)' : 'rgba(255, 250, 240, 0.22)';
      ctx.fillRect(px, py, 10, 6);
    }
    // Dark exposed structural timber posts & horizontal lintels
    ctx.fillStyle = '#3a2419';
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 238, 256, 18);
    ctx.fillRect(0, 0, 14, 256);
    ctx.fillRect(122, 0, 12, 256);
    ctx.fillRect(242, 0, 14, 256);
    // Twin traditional Mushiko-mado / Koshi-mado upper lattice windows
    for (const wx of [24, 146]) {
      ctx.fillStyle = '#2b1b14';
      ctx.fillRect(wx, 54, 86, 126);
      // Warm soft interior paper glow
      ctx.fillStyle = 'rgba(235, 182, 104, 0.42)';
      ctx.fillRect(wx + 6, 62, 74, 110);
      // Fine vertical mushiko clay/timber slats
      ctx.fillStyle = '#4e271c';
      for (let sx = wx + 4; sx < wx + 84; sx += 9) {
        ctx.fillRect(sx, 54, 5, 126);
      }
      ctx.strokeStyle = '#331d14';
      ctx.lineWidth = 4;
      ctx.strokeRect(wx, 54, 86, 126);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeGionChochinTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    // Warm glowing Gion vermilion-red paper lantern
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 18, 128, 92);
    ctx.fillStyle = '#ef442f';
    ctx.fillRect(0, 36, 128, 56);
    // Fine bamboo ribs
    ctx.strokeStyle = 'rgba(80, 12, 10, 0.48)';
    ctx.lineWidth = 1.5;
    for (let y = 12; y < 128; y += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    // Black top & bottom lacquer rims
    ctx.fillStyle = '#181412';
    ctx.fillRect(0, 0, 128, 10);
    ctx.fillRect(0, 118, 128, 10);
    // Iconic Gion black circular crest (kamon ring + stylized motif) on front & back
    for (const cx of [32, 96]) {
      ctx.fillStyle = '#fff5e6';
      ctx.beginPath();
      ctx.arc(cx, 64, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14110f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, 64, 16, 0, Math.PI * 2);
      ctx.stroke();
      // Stylized 3-dot plover/petal emblem inside crest circle
      ctx.fillStyle = '#14110f';
      for (let p = 0; p < 3; p++) {
        const a = (p / 3) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 6, 64 + Math.sin(a) * 6, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeToriiInscriptionTexture(isBack) {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Vermilion Inari-nuri lacquer face
    ctx.fillStyle = '#c83726';
    ctx.fillRect(0, 0, 128, 256);
    // Subtle cylindrical lacquer shading
    ctx.fillStyle = 'rgba(255, 160, 120, 0.14)';
    ctx.fillRect(28, 0, 26, 256);
    ctx.fillStyle = 'rgba(60, 10, 6, 0.18)';
    ctx.fillRect(0, 0, 16, 256);
    ctx.fillRect(112, 0, 16, 256);
    ctx.fillStyle = '#161210';
    ctx.strokeStyle = '#161210';
    if (!isBack) {
      // Front face: classic vertical black brush "奉納" (Dedicated)
      ctx.font = 'bold 46px serif';
      ctx.textAlign = 'center';
      ctx.fillText('奉', 64, 96);
      ctx.fillText('納', 64, 166);
    } else {
      // Back face: generic vertical calligraphic brush strokes (NO real donor names!)
      ctx.lineWidth = 4;
      // Right column: larger bold vertical brush glyph marks
      for (let k = 0; k < 7; k++) {
        const y = 32 + k * 28;
        ctx.fillRect(72, y, 22, 4);
        ctx.fillRect(80, y - 3, 5, 18);
        if (k % 2 === 0) ctx.fillRect(70, y + 10, 24, 3);
        else ctx.fillRect(75, y + 9, 15, 4);
      }
      // Left column: finer date-style vertical brush strokes
      for (let k = 0; k < 9; k++) {
        const y = 44 + k * 21;
        ctx.fillRect(34, y, 14, 3);
        ctx.fillRect(39, y - 2, 4, 13);
        if (k % 3 === 0) ctx.fillRect(32, y + 8, 17, 2.5);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeBambooCulmTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Moso bamboo green vertical gradient (rich olive-jade base -> brighter sunlit upper stalk)
    const bands = ['#3f6a3c', '#4a7a42', '#578b4b', '#639a52', '#508245'];
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, Math.floor((i / bands.length) * 256), 128, Math.ceil(256 / bands.length) + 1);
    }
    // Fine vertical vascular culm fibers
    for (let x = 0; x < 128; x += 6) {
      ctx.fillStyle = (x % 12 === 0) ? 'rgba(210, 240, 175, 0.14)' : 'rgba(25, 50, 22, 0.16)';
      ctx.fillRect(x, 0, 3, 256);
    }
    // Iconic horizontal segmented bamboo nodes (fushi) with pale powder ring & dark crease
    const nodeYs = [26, 68, 114, 162, 210];
    for (const ny of nodeYs) {
      ctx.fillStyle = '#233d20';
      ctx.fillRect(0, ny, 128, 3);
      ctx.fillStyle = '#d4e8b4';
      ctx.fillRect(0, ny + 3, 128, 3);
      ctx.fillStyle = 'rgba(35, 61, 32, 0.35)';
      ctx.fillRect(0, ny - 4, 128, 4);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (THREE.RepeatWrapping) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    return tex;
  }

  function makeDappledLightTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0, 'rgba(235, 252, 198, 0.85)');
    g.addColorStop(0.55, 'rgba(182, 232, 148, 0.38)');
    g.addColorStop(1, 'rgba(150, 210, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeHinokiPlankTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    // Kiyomizu-dera weathered hinoki cypress stage deck planks
    ctx.fillStyle = '#9a7856';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      const shade = ((y * 13) % 3);
      ctx.fillStyle = shade === 0 ? '#a3805c' : (shade === 1 ? '#8f6e4d' : '#9c7b59');
      ctx.fillRect(0, y, 256, 15);
      ctx.fillStyle = '#4e3824';
      ctx.fillRect(0, y + 15, 256, 1.5);
    }
    // Subtle wood grain & cross plank joints
    ctx.fillStyle = 'rgba(72, 50, 32, 0.25)';
    for (let i = 0; i < 16; i++) {
      const jy = i * 16;
      const jx = ((i * 73) % 210) + 20;
      ctx.fillRect(jx, jy, 2, 16);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (THREE.RepeatWrapping) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    return tex;
  }

  function makeKyotoGroundTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    const toPx = (x) => ((x + WORLD_HALF_X) / (WORLD_HALF_X * 2)) * 512;
    const toPz = (z) => ((z + WORLD_HALF_Z) / (WORLD_HALF_Z * 2)) * 512;
    const scX = 512 / (WORLD_HALF_X * 2);
    const scZ = 512 / (WORLD_HALF_Z * 2);

    // Calm Kyoto earthen-moss base
    ctx.fillStyle = '#c5c7b5';
    ctx.fillRect(0, 0, 512, 512);

    // 1. West Arashiyama Bamboo Forest mossy floor + fallen bamboo leaf litter (x = -54..-13.5)
    ctx.fillStyle = '#4f6b48';
    ctx.fillRect(0, 0, toPx(-13.5), 512);
    // Dappled mossy glade patches & golden-tan fallen bamboo leaves
    for (let i = 0; i < 140; i++) {
      const lx = ((i * 53) % 185);
      const ly = ((i * 97) % 500);
      ctx.fillStyle = (i % 3 === 0) ? 'rgba(182, 164, 110, 0.42)' : ((i % 3 === 1) ? 'rgba(122, 152, 86, 0.36)' : 'rgba(54, 82, 46, 0.35)');
      ctx.fillRect(lx, ly, 4 + (i % 5), 2 + (i % 3));
    }
    // Arashiyama bamboo stroll gravel path (x = -21.2..-16.2) with pale stone curb edges
    ctx.fillStyle = '#cfc5b0';
    ctx.fillRect(toPx(-21.2), toPz(-26), toPx(-16.2) - toPx(-21.2), toPz(28) - toPz(-26));
    ctx.fillStyle = '#8b8578';
    ctx.fillRect(toPx(-21.5), toPz(-26), 0.35 * scX, toPz(28) - toPz(-26));
    ctx.fillRect(toPx(-16.2), toPz(-26), 0.35 * scX, toPz(28) - toPz(-26));
    // Soft dappled light & fallen leaf flecks on bamboo path
    for (let pz = -24; pz <= 26; pz += 3.2) {
      ctx.fillStyle = 'rgba(244, 248, 224, 0.25)';
      ctx.beginPath();
      ctx.arc(toPx(-18.7 + ((Math.abs(Math.floor(pz)) % 3) - 1) * 0.9), toPz(pz), 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. East Ryokan Moss Garden & Higashiyama Wooded Hillside (x = 13.5..54)
    ctx.fillStyle = '#5e7e52';
    ctx.fillRect(toPx(13.5), 0, 512 - toPx(13.5), 512);
    // Deeper forested Higashiyama mountain slope east of brook under Kiyomizu-dera
    ctx.fillStyle = '#3f5f3c';
    ctx.fillRect(toPx(27.5), 0, 512 - toPx(27.5), 512);
    // Velvety moss mound highlights in east garden
    for (const [mx, mz, mr] of [[15.8, 15, 2.2], [19.4, 7, 2.4], [18.5, -9, 2.6], [16.2, -16, 2.0]]) {
      const mg = ctx.createRadialGradient(toPx(mx), toPz(mz), 1, toPx(mx), toPz(mz), mr * scX);
      mg.addColorStop(0, 'rgba(126, 168, 92, 0.72)');
      mg.addColorStop(1, 'rgba(94, 126, 82, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(toPx(mx), toPz(mz), mr * scX, 0, Math.PI * 2);
      ctx.fill();
    }
    // Zen raked pale gravel garden patch (karesansui ripples)
    const zenL = toPx(14.5), zenT = toPz(-18), zenW = toPx(21.5) - zenL, zenH = toPz(24) - zenT;
    ctx.fillStyle = '#dfd9cb';
    ctx.fillRect(zenL, zenT, zenW, zenH);
    ctx.strokeStyle = 'rgba(148, 140, 126, 0.36)';
    ctx.lineWidth = 1;
    for (let x = zenL + 3; x < zenL + zenW - 2; x += 3.5) {
      ctx.beginPath();
      ctx.moveTo(x, zenT + 2);
      ctx.lineTo(x, zenT + zenH - 2);
      ctx.stroke();
    }
    // Shirakawa-style narrow calm brook (x = 22.0..27.0) with stone embankments
    ctx.fillStyle = '#3e6f7d';
    ctx.fillRect(toPx(22.0), toPz(-32), toPx(27.0) - toPx(22.0), toPz(44) - toPz(-32));
    ctx.fillStyle = 'rgba(176, 224, 234, 0.28)';
    for (let bz = -28; bz <= 40; bz += 6) {
      ctx.fillRect(toPx(23.2 + (Math.abs(bz) % 3) * 0.6), toPz(bz), 1.4 * scX, 2.2);
    }
    ctx.fillStyle = '#756f66';
    ctx.fillRect(toPx(21.5), toPz(-32), toPx(22.2) - toPx(21.5), toPz(44) - toPz(-32));
    ctx.fillRect(toPx(26.8), toPz(-32), toPx(27.5) - toPx(26.8), toPz(44) - toPz(-32));

    // 3. Cross connectors from Gion avenue to Bamboo path & East Moss Garden
    ctx.fillStyle = '#c4bcb0';
    ctx.fillRect(toPx(-21), toPz(-20), toPx(22) - toPx(-21), toPz(-12) - toPz(-20));
    ctx.fillRect(toPx(-21), toPz(22), toPx(22) - toPx(-21), toPz(29) - toPz(22));

    // 4. Central Gion Hanamikoji Granite Flagstone Street (x = -6.2..6.2, z = -26..48)
    // Authentic dark granite ishidatami paving with lighter pale granite side strips & crisp white road edge lines
    const stL = toPx(-6.2), stR = toPx(6.2), stT = toPz(-26), stB = toPz(48);
    ctx.fillStyle = '#6f6c68';
    ctx.fillRect(stL, stT, stR - stL, stB - stT);
    // Staggered large dark granite flagstone slabs across central roadway
    let slabRow = 0;
    for (let z = -26; z < 48; z += 2.2) {
      const y0 = toPz(z);
      const rh = Math.max(1.5, 2.2 * scZ);
      const cols = 4;
      const cw = (toPx(4.4) - toPx(-4.4)) / cols;
      const off = (slabRow % 2) * (cw * 0.45);
      for (let c = 0; c < cols; c++) {
        const tone = (slabRow * 3 + c) % 3;
        ctx.fillStyle = tone === 0 ? '#656360' : (tone === 1 ? '#78746f' : '#5c5a57');
        const sx = toPx(-4.4) + c * cw + (c === 0 ? 0 : off * 0.25);
        ctx.fillRect(sx + 0.6, y0 + 0.5, cw - 1.2, rh - 1.0);
      }
      ctx.strokeStyle = 'rgba(34, 30, 28, 0.46)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(toPx(-4.6), y0);
      ctx.lineTo(toPx(4.6), y0);
      ctx.stroke();
      slabRow++;
    }
    // Lighter pale granite sidewalk edge strips lining the machiya fronts (x = -6.2..-4.6 & 4.6..6.2)
    ctx.fillStyle = '#aba69e';
    ctx.fillRect(toPx(-6.2), stT, toPx(-4.6) - toPx(-6.2), stB - stT);
    ctx.fillRect(toPx(4.6), stT, toPx(6.2) - toPx(4.6), stB - stT);
    // Crisp Gion preservation-district white/cream road-edge lines (no power lines, clean paving)
    ctx.fillStyle = 'rgba(246, 243, 236, 0.78)';
    ctx.fillRect(toPx(-4.65), stT, 1.3, stB - stT);
    ctx.fillRect(toPx(4.55), stT, 1.3, stB - stT);

    // 5. North Fushimi Inari shrine approach & Senbon Torii weathered stone steps path
    ctx.fillStyle = '#b4ada0';
    ctx.fillRect(toPx(-14), toPz(-33), toPx(14) - toPx(-14), toPz(-24) - toPz(-33));
    ctx.fillStyle = '#979085';
    ctx.fillRect(toPx(-3.6), toPz(-58), toPx(3.6) - toPx(-3.6), toPz(-31) - toPz(-58));
    // Stone step treads & risers ascending through the Senbon Torii tunnel
    for (let sz = -57.5; sz <= -31.5; sz += 1.5) {
      const sy = toPz(sz);
      ctx.fillStyle = (Math.floor(Math.abs(sz)) % 2 === 0) ? '#a69f94' : '#8d867c';
      ctx.fillRect(toPx(-2.3), sy, toPx(2.3) - toPx(-2.3), 1.1 * scZ);
      ctx.fillStyle = 'rgba(46, 42, 38, 0.48)';
      ctx.fillRect(toPx(-2.4), sy, toPx(2.4) - toPx(-2.4), 1.1);
    }

    minimapCanvas = cv;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 1. Kyoto Station Shinkansen Concourse, Refined Machiya-Style Gion Gate & Kyoto Rickshaw
  function buildSouthPlaza(group, grad) {
    const kawaraTex = makeKawaraRoofTexture();
    const chochinTex = makeGionChochinTexture();
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x3b261a, gradientMap: grad });
    const kawaraMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: kawaraTex, gradientMap: grad });
    const plasterMat = new THREE.MeshToonMaterial({ color: 0xefe7da, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x8c8780, gradientMap: grad });
    const shinkansenBlueMat = new THREE.MeshToonMaterial({ color: 0x1d4ed8, gradientMap: grad });
    const chochinMat = new THREE.MeshBasicMaterial({ map: chochinTex });
    const mossMat = new THREE.MeshToonMaterial({ color: 0x4a7c59, gradientMap: grad });

    // --- Kyoto Station Shinkansen Concourse Canopy (z = 49.0, merged -> 4 draw calls) ---
    const st = new THREE.Group();
    st.position.set(0, 0, 49.0);
    const stPlaster = createGeoBuilder();
    const stWood = createGeoBuilder();
    stPlaster.box(0, 2.15, 0, 9.6, 4.3, 2.2);
    stWood.box(0, 4.15, 0, 9.8, 0.52, 2.4);
    // Subtle vertical timber louvers framing station facade
    for (const lx of [-4.2, -3.5, 3.5, 4.2]) {
      stWood.box(lx, 2.15, -1.14, 0.14, 3.8, 0.14);
    }
    const stBlueBand = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.34, 2.35), shinkansenBlueMat);
    stBlueBand.position.y = 3.65;
    const stRoof = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.55, 3.6), kawaraMat);
    stRoof.position.y = 4.65;
    const stSignTex = makeSignTexture('京都駅 · 東海道新幹線', 'KYOTO STA. · 東京・渋谷行き', '#eff6ff', '#1e3a8a', '#1d4ed8');
    const stSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.45),
      new THREE.MeshBasicMaterial({ map: stSignTex, side: THREE.DoubleSide })
    );
    stSign.position.set(0, 2.75, -1.18);
    stSign.rotation.y = Math.PI;
    addBuiltMesh(st, stPlaster, plasterMat);
    addBuiltMesh(st, stWood, darkWoodMat);
    st.add(stBlueBand, stRoof, stSign);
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

    // --- Refined Machiya-Style Gion Hanamikoji Gate (祇園 花見小路, z = 27, fully walkable!) ---
    const gionGate = new THREE.Group();
    gionGate.position.set(GION_GATE_POS.x, 0, GION_GATE_POS.z);
    const gWood = createGeoBuilder();
    const gRoof = createGeoBuilder();
    const gStone = createGeoBuilder();
    for (const side of [-1, 1]) {
      const sx = side * 5.6;
      // Dressed granite column base + stout dark-cedar machiya post + flanking brace struts
      gStone.box(sx, 0.34, 0, 0.72, 0.68, 0.72);
      gWood.box(sx, 2.85, 0, 0.44, 4.9, 0.44);
      gWood.box(sx, 2.15, 0.42, 0.22, 3.2, 0.26);
      gWood.box(sx, 2.15, -0.42, 0.22, 3.2, 0.26);
      // Lantern bracket arm & black chochin caps
      gWood.box(sx, 4.18, 0.48, 0.14, 0.12, 0.52);
      gWood.cyl(sx, 3.92, 0.66, 0.22, 0.24, 0.1, 10);
      gWood.cyl(sx, 3.16, 0.66, 0.24, 0.22, 0.1, 10);
      colliders.push({ x: sx, z: GION_GATE_POS.z, r: 0.55 });
    }
    // Overhead dark-timber lintel (kabuki-mon crossbeam) + bracket blocks + rafters
    gWood.box(0, 5.05, 0, 12.6, 0.48, 0.58);
    gWood.box(0, 4.56, 0, 11.4, 0.24, 0.34);
    for (let rx = -5.6; rx <= 5.61; rx += 1.4) {
      gWood.box(rx, 5.38, 0, 0.16, 0.22, 1.85);
    }
    // Sloped Kawara tiled gate roof + prominent ridge cap + gable end tiles
    gRoof.box(0, 5.76, 0.58, 13.6, 0.22, 1.32, 0.28, 0, 0);
    gRoof.box(0, 5.76, -0.58, 13.6, 0.22, 1.32, -0.28, 0, 0);
    gRoof.box(0, 6.12, 0, 13.8, 0.34, 0.46);
    gRoof.box(-6.85, 6.26, 0, 0.26, 0.48, 0.56);
    gRoof.box(6.85, 6.26, 0, 0.26, 0.48, 0.56);

    addBuiltMesh(gionGate, gWood, darkWoodMat);
    addBuiltMesh(gionGate, gRoof, kawaraMat);
    addBuiltMesh(gionGate, gStone, stoneMat);

    // Pair of warm glowing red Gion paper chochin lanterns flanking the gate
    const gateChochinGeo = makeChochinGeo(0.32, 0.21, 0.68, 12, 7);
    const gateLanternInst = new THREE.InstancedMesh(gateChochinGeo, chochinMat, 2);
    const dummy = new THREE.Object3D();
    [-5.6, 5.6].forEach((lx, i) => {
      dummy.position.set(lx, 3.54, 0.66);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      gateLanternInst.setMatrixAt(i, dummy.matrix);
    });
    gateLanternInst.instanceMatrix.needsUpdate = true;

    const gSignTex = makeSignTexture('祇園 · 花見小路', 'GION HANAMIKOJI', '#3a2418', '#fde68a', '#b8864b');
    const gSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.1),
      new THREE.MeshBasicMaterial({ map: gSignTex, side: THREE.DoubleSide })
    );
    gSign.position.set(0, 4.46, 0.32);
    gionGate.add(gateLanternInst, gSign);
    group.add(gionGate);

    // --- Kyoto Wooden Rickshaw (人力車) parked at South Gion Plaza (merged -> 2 draw calls) ---
    const rick = new THREE.Group();
    rick.position.set(RICKSHAW_POS.x, 0, RICKSHAW_POS.z);
    rick.rotation.y = -0.4;
    const rWood = createGeoBuilder();
    rWood.torus(-0.78, 0.74, 0, 0.74, 0.07, 6, 14, 0, Math.PI / 2, 0);
    rWood.torus(0.78, 0.74, 0, 0.74, 0.07, 6, 14, 0, Math.PI / 2, 0);
    // Wheel spokes + axle + shafts + carriage body
    for (const wx of [-0.78, 0.78]) {
      for (let sp = 0; sp < 4; sp++) {
        rWood.cyl(wx, 0.74, 0, 0.025, 0.025, 1.42, 4, (sp / 4) * Math.PI, 0, 0);
      }
    }
    rWood.cyl(0, 0.74, 0, 0.05, 0.05, 1.56, 6, 0, 0, Math.PI / 2);
    rWood.box(0, 1.1, 0, 1.18, 0.84, 1.08);
    rWood.cyl(-0.42, 0.74, 1.42, 0.04, 0.04, 1.85, 6, Math.PI / 2, 0, 0);
    rWood.cyl(0.42, 0.74, 1.42, 0.04, 0.04, 1.85, 6, Math.PI / 2, 0, 0);
    addBuiltMesh(rick, rWood, darkWoodMat);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.88, 0.74), mossMat);
    hood.position.set(0, 1.82, -0.2);
    rick.add(hood);
    group.add(rick);
    colliders.push({ x: RICKSHAW_POS.x, z: RICKSHAW_POS.z, r: 1.55 });
  }

  // 2. Gion Hanamikoji Continuous Machiya Street
  // Preserves all 6 virtual shops + adds 4 infill machiya townhouses for seamless dark-timber
  // frontage, bengara-goshi fine lattice with warm glow, inuyarai curved bamboo fences,
  // split noren curtains, red paper Gion chochin lanterns, unified low eaves & kawara roofs.
  function buildMachiyaStreet(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    const kawaraTex = makeKawaraRoofTexture();
    const koshiTex = makeKoshiLatticeTexture();
    const upperTex = makeUpperMachiyaTexture();
    const chochinTex = makeGionChochinTexture();

    const darkTimberMat = new THREE.MeshToonMaterial({ color: 0x382218, gradientMap: grad });
    const bengaraMat = new THREE.MeshToonMaterial({ color: 0x5c2b20, gradientMap: grad });
    const kawaraMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: kawaraTex, gradientMap: grad });
    const koshiMat = new THREE.MeshBasicMaterial({ map: koshiTex });
    const upperPlasterMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: upperTex, gradientMap: grad });
    const bambooSkirtMat = new THREE.MeshToonMaterial({ color: 0x8f754c, gradientMap: grad });
    const chochinMat = new THREE.MeshBasicMaterial({ map: chochinTex });
    const amberGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

    // 4 Infill Machiya / Ochaya townhouses filling the exact 3.4m gaps between the 6 shops
    // (continuous 32.6m Hanamikoji frontage on both sides from z = -11.3 to z = +21.3,
    // leaving south z=22..29 and north z=-20..-12 cross-connectors 100% walkable!)
    const infillMachiyas = [
      { side: 'west', x: -9.6, z: 11.0, w: 6.4, d: 3.6, plasterTint: 0xe2d6c3 },
      { side: 'west', x: -9.6, z: -1.0, w: 6.4, d: 3.6, plasterTint: 0xd8d2c5 },
      { side: 'east', x: 9.6, z: 11.0, w: 6.4, d: 3.6, plasterTint: 0xdfd3be },
      { side: 'east', x: 9.6, z: -1.0, w: 6.4, d: 3.6, plasterTint: 0xd6cfc0 }
    ];
    const allHouses = [
      ...KYOTO_SHOPS.map((sh, idx) => ({
        ...sh,
        isShop: true,
        plasterTint: [0xeae0cf, 0xe2d7c5, 0xdcd5c6, 0xe8ded0, 0xdfd4c2, 0xd8d2c6][idx % 6]
      })),
      ...infillMachiyas.map((inf) => ({ ...inf, isShop: false }))
    ];

    // Merged static builders for continuous machiya timber structure, kawara roofs & koshi lattice
    const timberB = createGeoBuilder();
    const bengaraB = createGeoBuilder();
    const roofB = createGeoBuilder();
    const koshiB = createGeoBuilder();

    // Continuous unified 2-storey kawara tiled roofs & 1F overhanging eaves along BOTH sides (z = -11.6..+21.6)
    const runLen = 33.4;
    const runMidZ = 5.0;
    for (const side of [-1, 1]) {
      const faceDir = -side; // west(-1) faces +X; east(+1) faces -X
      const cx = side * 9.6;
      const frontX = side * 6.4;
      // 2F main pitched kawara roof (low unified preservation-district eave line at y = 5.45m!)
      roofB.box(cx + faceDir * 0.2, 5.92, runMidZ, 7.6, 0.34, runLen, 0, 0, faceDir * -0.17);
      // Prominent dark ceramic main ridge (mune) & end gable tiles (onigawara)
      roofB.box(cx - faceDir * 2.75, 6.62, runMidZ, 0.44, 0.46, runLen + 0.2);
      roofB.box(cx - faceDir * 2.75, 6.84, runMidZ - runLen * 0.5, 0.52, 0.58, 0.34);
      roofB.box(cx - faceDir * 2.75, 6.84, runMidZ + runLen * 0.5, 0.52, 0.58, 0.34);
      // 1F continuous overhanging eave (hisashi) at y = 3.12m with exposed timber fascia & rafters
      roofB.box(frontX + faceDir * 0.52, 3.18, runMidZ, 1.28, 0.16, runLen - 0.1, 0, 0, faceDir * -0.2);
      timberB.box(frontX + faceDir * 0.1, 3.22, runMidZ, 0.24, 0.24, runLen);
      timberB.box(frontX + faceDir * 0.08, 5.44, runMidZ, 0.24, 0.26, runLen);
      // Exposed dark cedar rafter tails under 1F & 2F eaves every 2.2m
      for (let rz = -11.0; rz <= 21.01; rz += 2.2) {
        timberB.box(frontX + faceDir * 0.48, 3.04, rz, 0.96, 0.09, 0.11, 0, 0, faceDir * -0.2);
        timberB.box(frontX + faceDir * 0.46, 5.38, rz, 0.92, 0.11, 0.12, 0, 0, faceDir * -0.17);
      }
    }

    // Build per-house lower timber & bengara-goshi facades + instanced upper plaster variations
    const hn = allHouses.length; // 10 houses total
    const upperInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 2.22, 1), upperPlasterMat, hn);
    const inuyaraiSpots = [];
    const norenPanels = [];
    const chochinSpots = [];

    allHouses.forEach((h, i) => {
      const faceDir = h.side === 'west' ? 1 : -1;
      const frontX = h.x + faceDir * (h.w * 0.5);

      // Lower 1F dark-timber/bengara core volume (y = 0..3.18)
      bengaraB.box(h.x, 1.59, h.z, h.w, 3.18, h.d);
      // Vertical structural corner posts & doorway pilasters along streetfront
      for (const dz of [-h.d * 0.48, h.d * 0.48]) {
        timberB.box(frontX + faceDir * 0.05, 2.72, h.z + dz, 0.22, 5.44, 0.24);
      }
      // Small traditional wooden nameplate (hyosatsu) beside each entrance
      timberB.box(frontX + faceDir * 0.1, 1.85, h.z + h.d * 0.34, 0.08, 0.44, 0.18);

      // Fine vertical Bengara-goshi lattice panels with warm interior shoji glow (quad facing street!)
      const kx = frontX + faceDir * 0.07;
      const kh0 = 0.22, kh1 = 2.86;
      const kSpan = h.isShop ? (h.d - 1.1) : (h.d - 0.55);
      const kz0 = h.z - kSpan * 0.5, kz1 = h.z + kSpan * 0.5;
      const uRep = Math.max(1, Math.round(kSpan / 2.2));
      if (faceDir > 0) {
        koshiB.quad([kx, kh0, kz1], [kx, kh0, kz0], [kx, kh1, kz0], [kx, kh1, kz1], 0, 0, uRep, 1);
      } else {
        koshiB.quad([kx, kh0, kz0], [kx, kh0, kz1], [kx, kh1, kz1], [kx, kh1, kz0], 0, 0, uRep, 1);
      }
      // Subtle 3D timber lattice sill & mullion frame framing the koshi panel
      timberB.box(frontX + faceDir * 0.08, 0.2, h.z, 0.18, 0.18, kSpan + 0.16);
      timberB.box(frontX + faceDir * 0.08, 2.88, h.z, 0.18, 0.16, kSpan + 0.16);

      // Upper 2F plaster + mushiko-mado lattice window block (instanced with subtle per-house tint)
      dummy.position.set(h.x, 4.3, h.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(h.w + 0.06, 1, h.d - 0.04);
      dummy.updateMatrix();
      upperInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(h.plasterTint);
      upperInst.setColorAt(i, colTmp);

      // Inuyarai curved bamboo skirt fences flanking shop doorway (or full front on infill machiya)
      if (h.isShop) {
        inuyaraiSpots.push([frontX, h.z - 2.65, faceDir, 2.55]);
        inuyaraiSpots.push([frontX, h.z + 2.65, faceDir, 2.55]);
        // 3 split Noren curtain panels hanging under the 1F eave over shop entrance
        for (let p = 0; p < 3; p++) {
          norenPanels.push([frontX + faceDir * 0.42, 2.48, h.z + (p - 1) * 0.86, h.norenColor]);
        }
        // 2 Red Gion paper chochin lanterns hanging under eaves on each shop
        for (const cz of [-3.4, 3.4]) {
          chochinSpots.push([frontX + faceDir * 0.72, 2.54, h.z + cz]);
          // Merge black lantern caps + hanging rod into static timberB (0 extra draw calls!)
          timberB.cyl(frontX + faceDir * 0.72, 2.98, h.z + cz, 0.02, 0.02, 0.36, 5);
          timberB.cyl(frontX + faceDir * 0.72, 2.8, h.z + cz, 0.14, 0.16, 0.07, 8);
          timberB.cyl(frontX + faceDir * 0.72, 2.28, h.z + cz, 0.16, 0.14, 0.07, 8);
        }
        // Preserved virtual shop wooden signboard (clean traditional plaque, minimal signage clutter)
        const sTex = makeSignTexture(h.signJa, h.signSub, h.signBg, h.signFg, h.signFg);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(4.4, 1.05),
          new THREE.MeshBasicMaterial({ map: sTex })
        );
        sign.position.set(frontX + faceDir * 0.24, 4.35, h.z);
        sign.rotation.y = faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        group.add(sign);
        timberB.box(frontX + faceDir * 0.18, 4.35, h.z, 0.1, 1.16, 4.54);

        // Preserve exact existing shop boxColliders
        boxColliders.push({
          minX: h.x - h.w / 2 - 0.65,
          maxX: h.x + h.w / 2 + 0.65,
          minZ: h.z - h.d / 2 - 0.45,
          maxZ: h.z + h.d / 2 + 0.45
        });
      } else {
        // Infill ochaya/machiya: continuous inuyarai fence + 1 hanging red Gion chochin lantern
        inuyaraiSpots.push([frontX, h.z, faceDir, 2.95]);
        chochinSpots.push([frontX + faceDir * 0.72, 2.54, h.z]);
        timberB.cyl(frontX + faceDir * 0.72, 2.98, h.z, 0.02, 0.02, 0.36, 5);
        timberB.cyl(frontX + faceDir * 0.72, 2.8, h.z, 0.14, 0.16, 0.07, 8);
        timberB.cyl(frontX + faceDir * 0.72, 2.28, h.z, 0.16, 0.14, 0.07, 8);
        // Solid side-building collider strictly aligned behind streetfront (never blocks center street!)
        boxColliders.push({
          minX: h.x - h.w / 2 - 0.55,
          maxX: h.x + h.w / 2 + 0.55,
          minZ: h.z - h.d / 2 + 0.05,
          maxZ: h.z + h.d / 2 - 0.05
        });
      }
    });

    // Subtle evening wooden street Andon lanterns lining Gion edges (frames merged into timberB/roofB!)
    const andonSpots = [];
    for (let z = 20.5; z >= -16.5; z -= 7.4) {
      andonSpots.push([-5.85, z]);
      andonSpots.push([5.85, z]);
    }
    const andonGlowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.52, 0.32), amberGlowMat, andonSpots.length);
    andonSpots.forEach(([lx, lz], i) => {
      timberB.box(lx, 0.95, lz, 0.16, 1.9, 0.16);
      timberB.box(lx, 0.12, lz, 0.42, 0.24, 0.42);
      roofB.box(lx, 2.48, lz, 0.58, 0.16, 0.58);
      dummy.position.set(lx, 2.12, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      andonGlowInst.setMatrixAt(i, dummy.matrix);
    });
    andonGlowInst.instanceMatrix.needsUpdate = true;

    // Instanced Inuyarai curved bamboo skirt fences
    const inuyaraiInst = new THREE.InstancedMesh(makeInuyaraiGeo(1.0, 0.42, 0.82), bambooSkirtMat, inuyaraiSpots.length);
    inuyaraiSpots.forEach(([ix, iz, fDir, len], i) => {
      dummy.position.set(ix, 0, iz);
      dummy.rotation.set(0, fDir > 0 ? 0 : Math.PI, 0);
      dummy.scale.set(1, 1, len);
      dummy.updateMatrix();
      inuyaraiInst.setMatrixAt(i, dummy.matrix);
    });
    inuyaraiInst.instanceMatrix.needsUpdate = true;

    // Instanced Split Noren curtains (3 panels per shopfront, Kyoto dyed indigo/crimson/moss colors)
    const norenInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.08, 0.96, 0.74),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      norenPanels.length
    );
    norenPanels.forEach(([nx, ny, nz, col], i) => {
      dummy.position.set(nx, ny, nz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      norenInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(col);
      norenInst.setColorAt(i, colTmp);
    });
    norenInst.instanceMatrix.needsUpdate = true;
    if (norenInst.instanceColor) norenInst.instanceColor.needsUpdate = true;

    // Instanced Red Gion Paper Chochin Lanterns hanging under machiya eaves
    const chochinInst = new THREE.InstancedMesh(makeChochinGeo(0.22, 0.14, 0.48, 12, 6), chochinMat, chochinSpots.length);
    chochinSpots.forEach(([cx, cy, cz], i) => {
      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(0, cx < 0 ? 0 : Math.PI, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      chochinInst.setMatrixAt(i, dummy.matrix);
    });
    chochinInst.instanceMatrix.needsUpdate = true;

    upperInst.instanceMatrix.needsUpdate = true;
    if (upperInst.instanceColor) upperInst.instanceColor.needsUpdate = true;

    addBuiltMesh(group, timberB, darkTimberMat);
    addBuiltMesh(group, bengaraB, bengaraMat);
    addBuiltMesh(group, roofB, kawaraMat);
    addBuiltMesh(group, koshiB, koshiMat);
    group.add(upperInst, inuyaraiInst, norenInst, chochinInst, andonGlowInst);
  }

  // 3. Fushimi Inari Dense Senbon Torii Myojin Tunnel, Kitsune Fox Statues & Small Shrine Altars
  function buildFushimiToriiEntrance(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xcc3422, gradientMap: grad });
    const vermInstMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const darkBaseMat = new THREE.MeshToonMaterial({ color: 0x1c1e22, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0xa49e96, gradientMap: grad });
    const bibMat = new THREE.MeshToonMaterial({ color: 0xdc2626, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xeab308, gradientMap: grad });
    const frontInscMat = new THREE.MeshBasicMaterial({ map: makeToriiInscriptionTexture(false), side: THREE.DoubleSide });
    const backInscMat = new THREE.MeshBasicMaterial({ map: makeToriiInscriptionTexture(true), side: THREE.DoubleSide });

    // --- Grand Front Myojin Inari Torii at z = -31 (merged -> 4 draw calls) ---
    const front = new THREE.Group();
    front.position.set(FUSHIMI_TORII_POS.x, 0, FUSHIMI_TORII_POS.z);
    const fVerm = createGeoBuilder();
    const fDark = createGeoBuilder();
    const fGold = createGeoBuilder();
    for (const side of [-1, 1]) {
      const sx = side * 3.6;
      const lean = side < 0 ? -0.032 : 0.032;
      // Stone footing + black-painted nemaki pillar base + tapered Inari-nuri pillar + daiwa collar ring
      fDark.cyl(sx, 0.62, 0, 0.44, 0.52, 1.24, 12);
      fVerm.cyl(sx * 0.97, 4.05, 0, 0.31, 0.39, 6.2, 12, 0, 0, lean);
      fDark.cyl(sx * 0.94, 7.05, 0, 0.4, 0.4, 0.24, 12);
      // Kusabi black wedges piercing pillars at nuki joint
      fDark.box(sx * 0.96, 5.75, 0, 1.05, 0.22, 0.56);
      colliders.push({ x: sx, z: FUSHIMI_TORII_POS.z, r: 0.6 });
    }
    // Curved Myojin kasagi (with upward sori upturn), black kasagi cap, curved shimaki, nuki, gakuzuka
    fVerm.curvedBeam(0, 7.62, 0, 10.6, 0.54, 0.84, 0.52, 12, 0.14);
    fDark.curvedBeam(0, 7.96, 0, 10.9, 0.18, 0.94, 0.54, 12, 0.14);
    fVerm.curvedBeam(0, 7.22, 0, 9.8, 0.32, 0.66, 0.4, 12, 0.1);
    fVerm.box(0, 5.75, 0, 8.8, 0.44, 0.42);
    fVerm.box(0, 6.48, 0, 0.72, 1.24, 0.46);
    fGold.box(0, 7.06, 0, 0.88, 0.14, 0.56);

    const plaqueTex = makeSignTexture('伏見稲荷', 'SENBON TORII', '#181412', '#facc15', '#c83726');
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 1.38),
      new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide })
    );
    plaque.position.set(0, 6.48, 0.34);
    addBuiltMesh(front, fVerm, vermilionMat);
    addBuiltMesh(front, fDark, darkBaseMat);
    addBuiltMesh(front, fGold, goldMat);
    front.add(plaque);
    group.add(front);

    // --- Dense Senbon Torii Tunnel (34 closely spaced Myojin Torii marching north, z = -33.6..-57.8) ---
    // Built with 4 InstancedMeshes total:
    //  1) Full Myojin vermilion frame (2 tapered pillars + curved kasagi + shimaki + nuki + gakuzuka)
    //  2) Black lacquered parts (2 black bases + 2 daiwa rings + 2 kusabi wedges + curved black kasagi cap)
    //  3) Front pillar "奉納" inscription strips (both pillars)
    //  4) Back pillar generic vertical calligraphic brush stroke strips (both pillars, NO real donor names)
    const gateCount = 34;
    const tVermB = createGeoBuilder();
    const tDarkB = createGeoBuilder();
    const tFrontB = createGeoBuilder();
    const tBackB = createGeoBuilder();

    for (const side of [-1, 1]) {
      const px = side * 2.42;
      const lean = side < 0 ? -0.022 : 0.022;
      tDarkB.cyl(px, 0.42, 0, 0.24, 0.28, 0.84, 8);      // black-painted nemaki base
      tVermB.cyl(px * 0.98, 2.6, 0, 0.18, 0.22, 3.8, 8, 0, 0, lean);
      tDarkB.cyl(px * 0.97, 4.46, 0, 0.24, 0.24, 0.14, 8); // daiwa base ring under shimaki
      tDarkB.box(px * 0.98, 3.74, 0, 0.62, 0.14, 0.34);    // kusabi wedge
      // Front (+Z) 奉納 inscription strip & Back (-Z) generic calligraphic stroke strip
      tFrontB.quad([px - 0.15, 1.35, 0.22], [px + 0.15, 1.35, 0.22], [px + 0.15, 3.25, 0.22], [px - 0.15, 3.25, 0.22], 0, 0, 1, 1);
      tBackB.quad([px + 0.15, 1.15, -0.22], [px - 0.15, 1.15, -0.22], [px - 0.15, 3.35, -0.22], [px + 0.15, 3.35, -0.22], 0, 0, 1, 1);
    }
    // Curved Myojin kasagi + shimaki + nuki + gakuzuka
    tVermB.curvedBeam(0, 4.82, 0, 6.75, 0.32, 0.52, 0.32, 8, 0.12);
    tDarkB.curvedBeam(0, 5.02, 0, 6.92, 0.11, 0.58, 0.34, 8, 0.12);
    tVermB.curvedBeam(0, 4.56, 0, 6.25, 0.2, 0.4, 0.24, 8, 0.08);
    tVermB.box(0, 3.74, 0, 5.75, 0.26, 0.26);
    tVermB.box(0, 4.16, 0, 0.42, 0.66, 0.28);

    const toriiVermInst = new THREE.InstancedMesh(tVermB.build(), vermInstMat, gateCount);
    const toriiDarkInst = new THREE.InstancedMesh(tDarkB.build(), darkBaseMat, gateCount);
    const toriiFrontInst = new THREE.InstancedMesh(tFrontB.build(), frontInscMat, gateCount);
    const toriiBackInst = new THREE.InstancedMesh(tBackB.build(), backInscMat, gateCount);

    // Subtle natural Inari-nuri lacquer age variation (bright fresh vermilion to slightly sun-mellowed coral-red)
    const inariShades = [0xd13622, 0xc83220, 0xda3f26, 0xbf2f1e, 0xd43a24];
    for (let i = 0; i < gateCount; i++) {
      const gz = -33.7 - i * 0.72;
      const sx = 1.0 + ((i % 3) - 1) * 0.025;
      const sy = 0.97 + ((i * 7) % 5) * 0.018;
      dummy.position.set(0, 0, gz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, sy, 1);
      dummy.updateMatrix();
      toriiVermInst.setMatrixAt(i, dummy.matrix);
      toriiDarkInst.setMatrixAt(i, dummy.matrix);
      toriiFrontInst.setMatrixAt(i, dummy.matrix);
      toriiBackInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(inariShades[i % inariShades.length]);
      toriiVermInst.setColorAt(i, colTmp);
    }
    toriiVermInst.instanceMatrix.needsUpdate = true;
    if (toriiVermInst.instanceColor) toriiVermInst.instanceColor.needsUpdate = true;
    toriiDarkInst.instanceMatrix.needsUpdate = true;
    toriiFrontInst.instanceMatrix.needsUpdate = true;
    toriiBackInst.instanceMatrix.needsUpdate = true;
    group.add(toriiVermInst, toriiDarkInst, toriiFrontInst, toriiBackInst);

    // Preserve exact side colliders along the torii corridor (center x in [-2.0, 2.0] stays 100% walkable!)
    boxColliders.push({ minX: -3.2, maxX: -2.0, minZ: -59, maxZ: -33.5 });
    boxColliders.push({ minX: 2.0, maxX: 3.2, minZ: -59, maxZ: -33.5 });

    // --- Twin Sculpted Guardian Kitsune Fox Statues (狐像) with Pointed Ears, Red Bib & Key/Scroll ---
    // Merged across both statues -> only 3 draw calls total!
    const foxStone = createGeoBuilder();
    const foxBib = createGeoBuilder();
    const foxGold = createGeoBuilder();
    for (const side of [-1, 1]) {
      const fx = side * 5.6;
      const fz = -29.2;
      const yaw = side > 0 ? -0.25 : 0.25;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const pt = (lx, ly, lz) => [fx + lx * cy + lz * sy, ly, fz - lx * sy + lz * cy];

      // Stepped carved stone plinth
      foxStone.box(fx, 0.22, fz, 1.52, 0.44, 1.52, 0, yaw, 0);
      foxStone.box(fx, 0.72, fz, 1.24, 0.62, 1.24, 0, yaw, 0);
      foxStone.box(fx, 1.08, fz, 1.38, 0.14, 1.38, 0, yaw, 0);
      // Sitting kitsune haunches + slender arched chest + upright front forelegs
      const haunch = pt(0, 1.42, -0.12);
      foxStone.ellipsoid(haunch[0], haunch[1], haunch[2], 0.34, 0.32, 0.38, 8, 6);
      const chest = pt(0, 1.78, 0.05);
      foxStone.cyl(chest[0], chest[1], chest[2], 0.22, 0.3, 0.72, 8, 0.16, yaw, 0);
      for (const lx of [-0.15, 0.15]) {
        const leg = pt(lx, 1.44, 0.24);
        foxStone.cyl(leg[0], leg[1], leg[2], 0.075, 0.085, 0.64, 6, 0, yaw, 0);
      }
      // Iconic sweeping upright bushy kitsune tail curving gracefully behind the back
      const tailLow = pt(0, 1.62, -0.46);
      foxStone.ellipsoid(tailLow[0], tailLow[1], tailLow[2], 0.2, 0.38, 0.2, 7, 5);
      const tailTop = pt(0, 2.08, -0.42);
      foxStone.cyl(tailTop[0], tailTop[1], tailTop[2], 0.06, 0.2, 0.64, 7, -0.18, yaw, 0);
      // Sculpted fox head + long tapered snout + tall alert pointed ears
      const head = pt(0, 2.24, 0.12);
      foxStone.ellipsoid(head[0], head[1], head[2], 0.22, 0.2, 0.24, 8, 6);
      const snout = pt(0, 2.2, 0.36);
      foxStone.cyl(snout[0], snout[1], snout[2], 0.06, 0.14, 0.34, 7, Math.PI * 0.48, yaw, 0);
      for (const ex of [-0.14, 0.14]) {
        const ear = pt(ex, 2.52, 0.06);
        foxStone.cyl(ear[0], ear[1], ear[2], 0.02, 0.085, 0.34, 6, -0.08, yaw, ex < 0 ? 0.14 : -0.14);
      }
      // Vermilion votive cloth bib (yodarekake) draped neatly across chest + neck tie
      const bib = pt(0, 1.84, 0.29);
      foxBib.box(bib[0], bib[1], bib[2], 0.44, 0.42, 0.09, -0.18, yaw, 0);
      const tie = pt(0, 2.06, 0.08);
      foxBib.torus(tie[0], tie[1], tie[2], 0.22, 0.045, 5, 10, Math.PI / 2, yaw, 0);
      // Sacred Inari treasure held in mouth: West fox holds Granary Key (kagi), East holds Scroll (makimono)
      const mouth = pt(0, 2.16, 0.52);
      if (side < 0) {
        foxGold.cyl(mouth[0], mouth[1], mouth[2], 0.035, 0.035, 0.44, 6, 0, yaw, Math.PI / 2);
        const keyRing = pt(-0.22, 2.16, 0.52);
        foxGold.torus(keyRing[0], keyRing[1], keyRing[2], 0.1, 0.03, 5, 10, 0, yaw, 0);
      } else {
        foxGold.cyl(mouth[0], mouth[1], mouth[2], 0.055, 0.055, 0.46, 7, 0, yaw, Math.PI / 2);
      }
      colliders.push({ x: fx, z: fz, r: 0.95 });
    }
    addBuiltMesh(group, foxStone, stoneMat);
    addBuiltMesh(group, foxBib, bibMat);
    addBuiltMesh(group, foxGold, goldMat);

    // --- Small Fushimi Shrine Mound Altars (Otsuka / お塚) & Miniature Votive Torii flanking tunnel ---
    const altarStone = createGeoBuilder();
    const altarVerm = createGeoBuilder();
    const altarSpots = [
      [-6.2, -39.5, 0.35], [6.2, -39.5, -0.35],
      [-6.2, -48.5, 0.28], [6.2, -48.5, -0.28]
    ];
    for (const [ax, az, ayaw] of altarSpots) {
      altarStone.box(ax, 0.24, az, 1.5, 0.48, 1.15, 0, ayaw, 0);
      altarStone.box(ax, 0.95, az, 0.56, 1.05, 0.28, 0, ayaw, 0);
      // Miniature vermilion votive torii in front of altar stele
      const offX = ax < 0 ? 0.65 : -0.65;
      altarVerm.cyl(ax + offX, 0.58, az - 0.38, 0.05, 0.06, 1.16, 6);
      altarVerm.cyl(ax + offX, 0.58, az + 0.38, 0.05, 0.06, 1.16, 6);
      altarVerm.box(ax + offX, 1.18, az, 0.16, 0.12, 1.18);
      altarVerm.box(ax + offX, 0.96, az, 0.1, 0.09, 1.02);
    }
    addBuiltMesh(group, altarStone, stoneMat);
    addBuiltMesh(group, altarVerm, vermilionMat);
  }

  // 4. Arashiyama Bamboo Grove (Segmented Culms, Takegaki Fences, Dappled Light),
  //    East Moss Garden, Cambered Footbridge, Organic Maples & Sculpted Stone Lanterns
  function buildBambooAndMossGarden(group, grad) {
    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const darkWoodMat = new THREE.MeshToonMaterial({ color: 0x4b3121, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x9c9a92, gradientMap: grad });
    const mossStoneMat = new THREE.MeshToonMaterial({ color: 0x5c7a56, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xd4a44a, gradientMap: grad });
    const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const bambooCulmTex = makeBambooCulmTexture();
    const dappledTex = makeDappledLightTexture();

    // --- 136 Towering Segmented Moso Bamboo Culms + Layered Leaf Frond Canopy (2 instanced draw calls!) ---
    const bambooSpots = [];
    // Dense west Arashiyama bamboo forest wall (x = -22.3..-46, z = -50..36)
    for (let row = 0; row < 15; row++) {
      const bzBase = -48 + row * 6.0;
      for (let col = 0; col < 7; col++) {
        const bx = -22.4 - col * 3.1 + ((row + col) % 3 - 1) * 0.65;
        const bz = bzBase + ((col * 5 + row * 3) % 5 - 2) * 0.85;
        const h = 13.0 + ((row * 11 + col * 7) % 7) * 1.15;
        bambooSpots.push([bx, bz, h]);
      }
    }
    // Inner east wall of the bamboo grove (x = -15.4..-13.9), leaving south (z=21.5..29.5)
    // and north (z=-20.5..-11.5) cross-connectors completely open!
    const innerZs = [-34, -31.5, -28.5, -25.5, -22.5, -10.5, -7.8, -5.0, -2.2, 0.8, 3.6, 6.4, 9.2, 12.0, 14.8, 17.6, 20.2, 31.2, 34.0];
    for (let k = 0; k < innerZs.length; k++) {
      const bz = innerZs[k];
      bambooSpots.push([-15.35 + (k % 2) * 0.45, bz, 12.2 + (k % 5) * 1.3]);
      if (k % 2 === 0) {
        bambooSpots.push([-14.1, bz + 1.1, 13.4 + ((k * 3) % 4) * 1.1]);
      }
    }

    const bn = bambooSpots.length;
    const stalkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.11, 0.16, 1, 7),
      new THREE.MeshToonMaterial({ color: 0xffffff, map: bambooCulmTex, gradientMap: grad }),
      bn
    );
    // Multi-frond arching bamboo leaf canopy cluster (replaces boxy single dodecahedron)
    const bLeafB = createGeoBuilder();
    bLeafB.ellipsoid(0, 0.25, 0, 1.85, 0.62, 1.85, 7, 5);
    bLeafB.ellipsoid(1.1, -0.35, 0.65, 1.25, 0.42, 1.1, 6, 4);
    bLeafB.ellipsoid(-1.05, -0.25, -0.75, 1.3, 0.44, 1.15, 6, 4);
    const leafInst = new THREE.InstancedMesh(
      bLeafB.build(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      bn
    );
    const bambooPalette = [0xdaf0c8, 0xc8e4b6, 0xe4f4d4, 0xb8daaa];
    const canopyPalette = [0x4c7e4c, 0x5d9054, 0x3e6f44, 0x6ba05c];
    bambooSpots.forEach(([bx, bz, bh], i) => {
      const leanX = (((i * 13) % 7) - 3) * 0.016;
      const leanZ = (((i * 17) % 7) - 3) * 0.014;
      const thick = 0.85 + ((i * 5) % 4) * 0.12;
      dummy.rotation.set(leanX, (i * 0.83) % Math.PI, leanZ);
      dummy.scale.set(thick, bh, thick);
      dummy.position.set(bx, bh * 0.5, bz);
      dummy.updateMatrix();
      stalkInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(bambooPalette[i % bambooPalette.length]);
      stalkInst.setColorAt(i, colTmp);

      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(1.0 + (i % 3) * 0.16, 0.9 + (i % 2) * 0.2, 1.0 + (i % 3) * 0.16);
      dummy.position.set(bx + Math.sin(leanZ) * bh * 0.4, bh - 0.6, bz + Math.sin(leanX) * bh * 0.4);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(canopyPalette[i % canopyPalette.length]);
      leafInst.setColorAt(i, colTmp);

      if (bx >= PLAY_MIN_X - 1 && bx <= PLAY_MAX_X + 1 && bz >= PLAY_MIN_Z - 1 && bz <= PLAY_MAX_Z + 1) {
        colliders.push({ x: bx, z: bz, r: 0.38 });
      }
    });
    stalkInst.instanceMatrix.needsUpdate = true;
    if (stalkInst.instanceColor) stalkInst.instanceColor.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    group.add(stalkInst, leafInst);

    // --- Arashiyama Bamboo Fences (Takegaki / 竹垣) edging both sides of bamboo path (2 draw calls) ---
    // Clean openings left at south (z=21.5..29) and north (z=-20..-11.5) cross-connectors!
    const fenceBrushB = createGeoBuilder();
    const fenceFrameB = createGeoBuilder();
    const fenceRuns = [
      // West side of bamboo path (x = -21.7)
      { x: -21.7, z0: -25.5, z1: 26.5 },
      // East side of bamboo path (x = -15.85), broken cleanly at the two east-west connectors
      { x: -15.85, z0: -25.5, z1: -20.6 },
      { x: -15.85, z0: -11.2, z1: 21.2 }
    ];
    for (const run of fenceRuns) {
      const len = run.z1 - run.z0;
      const midZ = (run.z0 + run.z1) * 0.5;
      // Split-bamboo woven brush panel
      fenceBrushB.box(run.x, 0.62, midZ, 0.12, 1.18, len);
      // Horizontal split-bamboo binder poles & top coping rail
      fenceFrameB.box(run.x, 1.24, midZ, 0.2, 0.1, len + 0.1);
      fenceFrameB.box(run.x, 0.88, midZ, 0.18, 0.07, len);
      fenceFrameB.box(run.x, 0.34, midZ, 0.18, 0.07, len);
      // Upright cedar posts every 3.6m
      for (let pz = run.z0; pz <= run.z1 + 0.05; pz += 3.6) {
        fenceFrameB.cyl(run.x, 0.68, pz, 0.07, 0.08, 1.38, 6);
      }
      boxColliders.push({
        minX: run.x - 0.32, maxX: run.x + 0.32,
        minZ: run.z0, maxZ: run.z1
      });
    }
    addBuiltMesh(group, fenceBrushB, new THREE.MeshToonMaterial({ color: 0x8d7b56, gradientMap: grad }));
    addBuiltMesh(group, fenceFrameB, darkWoodMat);

    // --- Soft Dappled Sunlight Shafts & Floor Light Discs in Bamboo Grove (2 instanced draw calls) ---
    const shaftMat = new THREE.MeshBasicMaterial({
      map: dappledTex,
      color: 0xdff7c4,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    if (THREE.AdditiveBlending) shaftMat.blending = THREE.AdditiveBlending;
    const shaftSpots = [
      [-19.5, 18], [-18.0, 12], [-19.8, 5], [-17.8, -1], [-19.4, -7],
      [-18.2, -14], [-20.2, -21], [-23.5, 9], [-24.0, -5], [-23.2, -17]
    ];
    const shaftInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 13.5), shaftMat, shaftSpots.length);
    shaftSpots.forEach(([sx, sz], i) => {
      dummy.position.set(sx, 6.4, sz);
      dummy.rotation.set(0.08, 0.45 + (i % 3) * 0.35, -0.22);
      dummy.scale.set(0.9 + (i % 3) * 0.2, 1, 1);
      dummy.updateMatrix();
      shaftInst.setMatrixAt(i, dummy.matrix);
    });
    shaftInst.instanceMatrix.needsUpdate = true;

    const discMat = new THREE.MeshBasicMaterial({
      map: dappledTex,
      color: 0xeafcd4,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    if (THREE.AdditiveBlending) discMat.blending = THREE.AdditiveBlending;
    const discInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 2.4), discMat, 14);
    for (let i = 0; i < 14; i++) {
      dummy.position.set(-20.2 + (i % 3) * 1.35, 0.06, -23 + i * 3.7);
      dummy.rotation.set(-Math.PI / 2, 0, i * 0.7);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.25);
      dummy.updateMatrix();
      discInst.setMatrixAt(i, dummy.matrix);
    }
    discInst.instanceMatrix.needsUpdate = true;
    group.add(shaftInst, discInst);

    // --- East Brook Cambered Wooden Footbridge at (24.4, 4.0) (merged -> 2 draw calls!) ---
    const bridge = new THREE.Group();
    bridge.position.set(24.4, 0, MOSS_GARDEN_POS.z);
    const brWood = createGeoBuilder();
    const brGold = createGeoBuilder();
    // Gently arched wooden plank deck + under-arch stringers
    brWood.box(-2.1, 0.48, 0, 2.6, 0.28, 3.2, 0, 0, 0.16);
    brWood.box(0, 0.74, 0, 2.4, 0.28, 3.2);
    brWood.box(2.1, 0.48, 0, 2.6, 0.28, 3.2, 0, 0, -0.16);
    for (const pz of [-1.45, 1.45]) {
      brWood.box(-2.1, 1.34, pz, 2.6, 0.14, 0.14, 0, 0, 0.16);
      brWood.box(0, 1.6, pz, 2.4, 0.14, 0.14);
      brWood.box(2.1, 1.34, pz, 2.6, 0.14, 0.14, 0, 0, -0.16);
      for (const [px, py] of [[-2.9, 0.92], [-1.1, 1.18], [1.1, 1.18], [2.9, 0.92]]) {
        brWood.box(px, py, pz, 0.18, 1.12, 0.18);
        brGold.cyl(px, py + 0.64, pz, 0.1, 0.12, 0.2, 8);
      }
    }
    addBuiltMesh(bridge, brWood, darkWoodMat);
    addBuiltMesh(bridge, brGold, goldMat);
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

    // --- 32 Organic Kyoto Maples (Momiji), Pines & Kiyomizu Hillside Trees (3 instanced draw calls) ---
    const treeSpots = [
      // East moss garden & brook edge
      [29.5, 28, 1.25, 0x3b6647], [29.5, 16, 1.2, 0xb84232], [29.5, -34, 1.3, 0x3b6647],
      [17.5, 32, 1.1, 0x4a7c59], [18.5, -16, 1.15, 0xb84232], [16.5, -28, 1.2, 0x3b6647],
      // Iconic autumn momiji maples & pines hugging the Kiyomizu-dera stage hillside!
      [30.2, 2.5, 1.15, 0xc9452e], [30.4, -18.2, 1.25, 0xd45a32], [31.5, -8.5, 1.0, 0xb83828],
      [32.0, -15.5, 1.05, 0xd96b34], [32.2, -1.5, 1.08, 0xc2402b], [44.5, 4.5, 1.4, 0x386144],
      [45.5, -21.0, 1.45, 0xb83e2c], [42.0, -33.5, 1.35, 0x3b6647], [29.8, -22.5, 1.1, 0xc84c30],
      [38.5, 8.5, 1.28, 0x4a7c59],
      // Fushimi shrine hillside framing pines & autumn maples
      [-10, -34, 1.3, 0x3b6647], [10, -34, 1.3, 0x3b6647],
      [-12, -44, 1.35, 0xb84232], [12, -44, 1.35, 0x4a7c59],
      [-10, -54, 1.4, 0x3b6647], [10, -54, 1.4, 0xc85535],
      [-18, -50, 1.35, 0x3b6647], [18, -50, 1.35, 0x4a7c59],
      [0, -61, 1.45, 0x3b6647],
      // South station & Gion framing trees
      [-15, 41, 1.15, 0x4a7c59], [15, 41, 1.15, 0xb84232],
      [-14, 28, 1.1, 0x3b6647], [15, 26, 1.15, 0x4a7c59], [19, -4, 1.05, 0x4a7c59],
      [28.5, 10, 1.15, 0x4a7c59], [28.5, -29, 1.2, 0x3b6647]
    ];
    const tn = treeSpots.length;
    const trB = createGeoBuilder();
    trB.cyl(0, 1.6, 0, 0.2, 0.34, 3.2, 7);
    trB.cyl(-0.38, 2.9, 0.14, 0.1, 0.16, 1.4, 5, 0.15, 0, 0.42);
    trB.cyl(0.36, 3.0, -0.14, 0.1, 0.16, 1.35, 5, -0.15, 0, -0.4);
    const fLowB = createGeoBuilder();
    fLowB.ellipsoid(0, 3.7, 0, 1.95, 1.1, 1.9, 8, 5);
    fLowB.ellipsoid(-1.05, 3.45, 0.55, 1.2, 0.85, 1.15, 6, 4);
    fLowB.ellipsoid(1.0, 3.55, -0.5, 1.25, 0.85, 1.2, 6, 4);
    const fTopB = createGeoBuilder();
    fTopB.ellipsoid(0.1, 4.75, 0.1, 1.45, 0.95, 1.4, 7, 5);
    fTopB.ellipsoid(-0.65, 4.45, -0.6, 0.95, 0.72, 0.95, 6, 4);

    const trunkInst = new THREE.InstancedMesh(
      trB.build(),
      new THREE.MeshToonMaterial({ color: 0x4f3626, gradientMap: grad }),
      tn
    );
    const folLow = new THREE.InstancedMesh(
      fLowB.build(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      tn
    );
    const folTop = new THREE.InstancedMesh(
      fTopB.build(),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      tn
    );
    treeSpots.forEach(([x, z, sc, col], i) => {
      dummy.rotation.set(0, (i * 1.17) % (Math.PI * 2), 0);
      dummy.scale.setScalar(sc);
      dummy.position.set(x, 0, z);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      folLow.setMatrixAt(i, dummy.matrix);
      folTop.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(col);
      folLow.setColorAt(i, colTmp);
      folTop.setColorAt(i, colTmp);

      if (x >= PLAY_MIN_X - 1 && x <= PLAY_MAX_X + 1 && z >= PLAY_MIN_Z - 1 && z <= PLAY_MAX_Z + 1) {
        colliders.push({ x, z, r: 0.92 * sc });
      }
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    folLow.instanceMatrix.needsUpdate = true;
    folTop.instanceMatrix.needsUpdate = true;
    if (folLow.instanceColor) folLow.instanceColor.needsUpdate = true;
    if (folTop.instanceColor) folTop.instanceColor.needsUpdate = true;
    group.add(trunkInst, folLow, folTop);

    // --- 14 Sculpted Kyoto Moss Stone Lanterns (石灯籠, merged body + firebox glow -> 2 draw calls!) ---
    const stoneLanternSpots = [
      [-16.4, 16], [-16.4, 2], [-16.4, -12], [-21.0, -18],
      [15.6, 18], [15.6, -2], [15.6, -14], [19.8, 12],
      [-7.2, -26], [7.2, -26], [-4.5, -32.6], [4.5, -32.6],
      [-6.2, 37], [6.2, 37]
    ];
    const slBodyB = createGeoBuilder();
    slBodyB.cyl(0, 0.14, 0, 0.44, 0.52, 0.28, 6);     // hexagonal plinth
    slBodyB.cyl(0, 0.85, 0, 0.18, 0.22, 1.15, 7);     // carved column shaft
    slBodyB.cyl(0, 1.48, 0, 0.4, 0.28, 0.18, 6);      // middle platform (chudai)
    for (const mx of [-0.18, 0.18]) {
      for (const mz of [-0.18, 0.18]) {
        slBodyB.box(mx, 1.78, mz, 0.06, 0.42, 0.06);  // firebox mullions
      }
    }
    slBodyB.cyl(0, 2.16, 0, 0.12, 0.66, 0.38, 6);     // wide umbrella cap (kasa)
    slBodyB.ellipsoid(0, 2.42, 0, 0.12, 0.16, 0.12, 6, 4); // hoju jewel finial

    const sln = stoneLanternSpots.length;
    const slBodyInst = new THREE.InstancedMesh(slBodyB.build(), stoneMat, sln);
    const slFireInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.36, 0.32), lanternGlowMat, sln);
    stoneLanternSpots.forEach(([x, z], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(x, 0, z);
      dummy.updateMatrix();
      slBodyInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.78, z);
      dummy.updateMatrix();
      slFireInst.setMatrixAt(i, dummy.matrix);

      colliders.push({ x, z, r: 0.45 });
    });
    slBodyInst.instanceMatrix.needsUpdate = true;
    slFireInst.instanceMatrix.needsUpdate = true;
    group.add(slBodyInst, slFireInst);

    // --- 12 Soft Velvety Moss Mounds in East Moss Garden & Bamboo Edge (1 instanced draw call) ---
    const mossMounds = [
      [15.4, 15.0, 1.4, 0.38], [19.8, 17.5, 1.5, 0.42], [20.1, 6.2, 1.35, 0.36],
      [18.8, -6.5, 1.55, 0.44], [19.8, -13.5, 1.4, 0.38], [15.4, -15.5, 1.3, 0.35],
      [20.2, 21.5, 1.35, 0.36], [14.8, 22.0, 1.2, 0.32],
      [-23.2, 14.0, 1.6, 0.4], [-23.4, -4.0, 1.7, 0.42], [-14.2, 12.5, 1.25, 0.32], [-14.2, -8.5, 1.25, 0.32]
    ];
    const mossGeo = new THREE.SphereGeometry(1, 9, 6);
    const mossMoundInst = new THREE.InstancedMesh(
      mossGeo,
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      mossMounds.length
    );
    const mossTones = [0x587d4b, 0x678f54, 0x4c7043, 0x749c5e];
    mossMounds.forEach(([mx, mz, mr, mh], i) => {
      dummy.position.set(mx, mh * 0.25, mz);
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.scale.set(mr, mh, mr * 0.88);
      dummy.updateMatrix();
      mossMoundInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(mossTones[i % mossTones.length]);
      mossMoundInst.setColorAt(i, colTmp);
    });
    mossMoundInst.instanceMatrix.needsUpdate = true;
    if (mossMoundInst.instanceColor) mossMoundInst.instanceColor.needsUpdate = true;
    group.add(mossMoundInst);

    // --- 10 Instanced Zen Moss Boulders & 4 Traditional Red-Cloth Tea Benches (縁台, 3 draw calls) ---
    const rockSpots = [
      [18.8, 16, 1.1], [19.6, 6, 0.9], [17.8, -8, 1.2], [19.5, -12, 0.85],
      [-22.2, 12, 1.05], [-22.4, -8, 1.15], [-10.5, -28, 1.0], [10.5, -28, 1.0],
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

  // 5. Kiyomizu-dera Kake-zukuri Stage & Vermilion Three-Storey Pagoda Landmark (East Higashiyama Slope)
  // Iconic silhouette visible from Moss Garden, Gion Hanamikoji & Fushimi approach:
  // - 18 tall Zelkova (keyaki) pillars + interlocking nuki crossbeams (instanced, no nails)
  // - Hinoki plank overhanging stage floor + perimeter wooden balustrade railing
  // - Main Hall (Hondo) with monumental sweeping Kawara Irimoya hip-and-gable roof
  // - Vermilion Three-Storey Pagoda (Sanjunoto) with curved tiled roofs & golden Sorin spire
  function buildKiyomizuLandmark(group, grad) {
    const dummy = new THREE.Object3D();
    const kawaraTex = makeKawaraRoofTexture();
    const hinokiTex = makeHinokiPlankTexture();

    const zelkovaMat = new THREE.MeshToonMaterial({ color: 0x4b3222, gradientMap: grad });
    const hinokiDeckMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: hinokiTex, gradientMap: grad });
    const kawaraMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: kawaraTex, gradientMap: grad });
    const vermilionMat = new THREE.MeshToonMaterial({ color: 0xc83726, gradientMap: grad });
    const whitePlasterMat = new THREE.MeshToonMaterial({ color: 0xf0e9dc, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xeab308, gradientMap: grad });
    const hillMossMat = new THREE.MeshToonMaterial({ color: 0x486b42, gradientMap: grad });
    const stoneWallMat = new THREE.MeshToonMaterial({ color: 0x868178, gradientMap: grad });

    // --- Kiyomizu-dera Stage & Main Hall (Hondo) perched on east wooded slope at (38, -8) ---
    const kiyo = new THREE.Group();
    kiyo.position.set(KIYOMIZU_POS.x, 0, KIYOMIZU_POS.z);

    // Sculpted mossy Higashiyama slope + stone terrace wall beneath the rear of the Main Hall
    const hillB = createGeoBuilder();
    hillB.ellipsoid(5.5, 1.2, 0, 11.5, 4.6, 16.5, 10, 6);
    hillB.ellipsoid(3.5, 0.5, -16.5, 9.5, 3.2, 10.5, 8, 5);
    addBuiltMesh(kiyo, hillB, hillMossMat);

    const kStone = createGeoBuilder();
    kStone.box(5.6, 3.6, 0, 6.2, 7.2, 15.8); // heavy stone retaining wall anchoring Main Hall into hillside
    addBuiltMesh(kiyo, kStone, stoneWallMat);

    // 18 Tall Zelkova (Keyaki) Stage Support Pillars (3 rows in X x 6 bays in Z, instanced!)
    // Rising ~9.8m above the sloped valley to hold up the iconic overhanging kake-zukuri deck
    const stageY = 9.8;
    const pillarXs = [-4.6, -2.0, 0.6];
    const pillarZs = [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5];
    const pillarInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.3, 1, 8), zelkovaMat, 18);
    let pi = 0;
    for (let xi = 0; xi < pillarXs.length; xi++) {
      const px = pillarXs[xi];
      const baseH = xi === 0 ? 0.0 : (xi === 1 ? 1.2 : 2.8); // follows hillside slope!
      const pLen = stageY - baseH;
      for (let zi = 0; zi < pillarZs.length; zi++) {
        dummy.position.set(px, baseH + pLen * 0.5, pillarZs[zi]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, pLen, 1);
        dummy.updateMatrix();
        pillarInst.setMatrixAt(pi++, dummy.matrix);
      }
    }
    pillarInst.instanceMatrix.needsUpdate = true;

    // Interlocking Horizontal Nuki Crossbeams piercing through the 18 pillars (no-nails joinery grid!)
    // 3 vertical tiers x (3 long Z beams + 6 cross X beams) = 27 instanced timber beams
    const nukiTiers = [3.6, 6.2, 8.6];
    const nukiInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.24, 1), zelkovaMat, nukiTiers.length * (3 + 6));
    let ni = 0;
    for (const ny of nukiTiers) {
      // 3 longitudinal Z crossbeams tying all 6 columns in each row
      for (const px of pillarXs) {
        dummy.position.set(px, ny, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.24, 1, 14.0);
        dummy.updateMatrix();
        nukiInst.setMatrixAt(ni++, dummy.matrix);
      }
      // 6 transverse X tie-beams bracing forward stage pillars back into the stone slope
      for (const pz of pillarZs) {
        dummy.position.set(-1.6, ny, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(7.4, 1, 0.22);
        dummy.updateMatrix();
        nukiInst.setMatrixAt(ni++, dummy.matrix);
      }
    }
    nukiInst.instanceMatrix.needsUpdate = true;

    // Overhanging Hinoki Plank Stage Floor (~9.2m x 15.6m deck at y = 9.8m)
    const stageFloor = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.42, 15.6), hinokiDeckMat);
    stageFloor.position.set(-1.2, stageY + 0.15, 0);

    // Main Hall (Hondo) Dark Timber Structure, Stage Perimeter Balustrade Railing & Sweeping Hip Roof
    const kWood = createGeoBuilder();
    const kRoof = createGeoBuilder();
    const kWhite = createGeoBuilder();
    const kGold = createGeoBuilder();

    // Stage perimeter wooden balustrade railing (kōran) along West front & North/South flanks
    kWood.box(-5.68, stageY + 1.25, 0, 0.18, 0.16, 15.7); // front top rail
    kWood.box(-5.68, stageY + 0.82, 0, 0.14, 0.12, 15.7); // front mid rail
    for (let rz = -7.6; rz <= 7.61; rz += 1.9) {
      kWood.box(-5.68, stageY + 0.85, rz, 0.18, 1.05, 0.18);
    }
    for (const sz of [-7.68, 7.68]) {
      kWood.box(-1.2, stageY + 1.25, sz, 9.1, 0.18, 0.16);
      kWood.box(-1.2, stageY + 0.82, sz, 9.1, 0.14, 0.12);
      for (let rx = -5.4; rx <= 2.6; rx += 2.0) {
        kWood.box(rx, stageY + 0.85, sz, 0.18, 1.05, 0.18);
      }
    }
    // Main Hall sanctuary walls, deep veranda colonnade & heavy eave brackets (behind stage deck)
    kWood.box(4.6, stageY + 2.85, 0, 7.2, 5.4, 14.4);
    for (let cz = -6.4; cz <= 6.41; cz += 2.13) {
      kWood.cyl(0.65, stageY + 2.85, cz, 0.24, 0.28, 5.4, 8);
      kWood.box(0.65, stageY + 5.35, cz, 0.72, 0.42, 0.42);
    }
    kWood.box(0.65, stageY + 5.25, 0, 0.56, 0.46, 14.8);
    // Warm sanctuary upper plaster clerestory frieze
    kWhite.box(1.02, stageY + 4.85, 0, 0.16, 0.75, 13.6);
    kGold.box(0.85, stageY + 4.45, 0, 0.22, 0.14, 14.0);

    // Monumental Sweeping Kawara Irimoya Hip-and-Gable Roof (ridge along Z facing West!)
    addIrimoyaRoof(kRoof, kWood, kWhite, kGold, kWood, {
      yBase: stageY + 5.65,
      xOff: 3.1,
      zOff: 0,
      eaveW: 14.8, eaveD: 21.8,
      gableW: 8.6, gableD: 15.2,
      ridgeW: 15.8,
      hSkirt: 2.35,
      hGable: 3.55,
      cornerLift: 0.62,
      eaveThick: 0.34,
      ridgeAlongZ: true
    });

    addBuiltMesh(kiyo, kWood, zelkovaMat);
    addBuiltMesh(kiyo, kRoof, kawaraMat);
    addBuiltMesh(kiyo, kWhite, whitePlasterMat);
    addBuiltMesh(kiyo, kGold, goldMat);
    kiyo.add(pillarInst, nukiInst, stageFloor);
    group.add(kiyo);

    // --- Vermilion Three-Storey Pagoda (Sanjunoto / 三重塔) beside Kiyomizu Stage at (35, -26) ---
    const pag = new THREE.Group();
    pag.position.set(KIYOMIZU_PAGODA_POS.x, 0, KIYOMIZU_PAGODA_POS.z);

    // Double-tiered stone plinth + ornate golden Sorin spire (2 static meshes)
    const pPlinthB = createGeoBuilder();
    pPlinthB.box(0, 0.9, 0, 6.8, 1.8, 6.8);
    pPlinthB.box(0, 2.05, 0, 5.6, 0.52, 5.6);
    addBuiltMesh(pag, pPlinthB, stoneWallMat);

    // Unit vermilion tier core + perimeter balustrade railing (instanced 3x!)
    const pCoreB = createGeoBuilder();
    pCoreB.box(0, 0.5, 0, 0.82, 1.0, 0.82);
    for (const ry of [0.16, 0.28]) {
      pCoreB.box(0, ry, 0.5, 1.04, 0.04, 0.04);
      pCoreB.box(0, ry, -0.5, 1.04, 0.04, 0.04);
      pCoreB.box(0.5, ry, 0, 0.04, 0.04, 1.04);
      pCoreB.box(-0.5, ry, 0, 0.04, 0.04, 1.04);
    }
    const tierCoreInst = new THREE.InstancedMesh(pCoreB.build(), vermilionMat, 3);
    const tierWhiteInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.38, 1), whitePlasterMat, 3);
    const tierRoofInst = new THREE.InstancedMesh(makePagodaRoofGeo(), kawaraMat, 3);

    for (let t = 0; t < 3; t++) {
      const yBase = 2.3 + t * 4.35;
      const coreW = 4.65 - t * 0.58;
      const roofW = 7.4 - t * 0.85;

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(0, yBase, 0);
      dummy.scale.set(coreW, 3.45, coreW);
      dummy.updateMatrix();
      tierCoreInst.setMatrixAt(t, dummy.matrix);

      dummy.position.set(0, yBase + 3.15, 0);
      dummy.scale.set(coreW * 0.88, 1, coreW * 0.88);
      dummy.updateMatrix();
      tierWhiteInst.setMatrixAt(t, dummy.matrix);

      dummy.position.set(0, yBase + 3.35, 0);
      dummy.scale.set(roofW, t === 2 ? 1.85 : 1.15, roofW);
      dummy.updateMatrix();
      tierRoofInst.setMatrixAt(t, dummy.matrix);
    }
    tierCoreInst.instanceMatrix.needsUpdate = true;
    tierWhiteInst.instanceMatrix.needsUpdate = true;
    tierRoofInst.instanceMatrix.needsUpdate = true;

    // Crowning Golden Sorin Spire (with 9 kurin rings & sacred jewel reaching ~24.5m!)
    const sorinB = createGeoBuilder();
    const sY = 16.05;
    sorinB.box(0, sY, 0, 0.92, 0.44, 0.92);
    sorinB.cyl(0, sY + 3.2, 0, 0.09, 0.19, 6.2, 8);
    for (let r = 0; r < 9; r++) {
      sorinB.torus(0, sY + 0.85 + r * 0.4, 0, 0.42 - r * 0.015, 0.075, 5, 10, Math.PI / 2, 0, 0);
    }
    sorinB.box(0, sY + 5.1, 0, 0.82, 0.72, 0.1);
    sorinB.box(0, sY + 5.1, 0, 0.1, 0.72, 0.82);
    sorinB.ellipsoid(0, sY + 6.1, 0, 0.24, 0.36, 0.24, 7, 5);
    addBuiltMesh(pag, sorinB, goldMat);

    pag.add(tierCoreInst, tierWhiteInst, tierRoofInst);
    group.add(pag);

    // Colliders around Kiyomizu base area (outside playable west bank; never blocks existing routes)
    boxColliders.push({ minX: KIYOMIZU_POS.x - 6.0, maxX: KIYOMIZU_POS.x + 10.0, minZ: KIYOMIZU_POS.z - 8.5, maxZ: KIYOMIZU_POS.z + 8.5 });
    boxColliders.push({ minX: KIYOMIZU_PAGODA_POS.x - 3.6, maxX: KIYOMIZU_PAGODA_POS.x + 3.6, minZ: KIYOMIZU_PAGODA_POS.z - 3.6, maxZ: KIYOMIZU_PAGODA_POS.z + 3.6 });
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

    // 2. South Kyoto Station & Gion Arch, Machiya Street, Fushimi Torii Tunnel, Bamboo & Moss Garden, Kiyomizu Stage
    buildSouthPlaza(group, grad);
    buildMachiyaStreet(group, grad);
    buildFushimiToriiEntrance(group, grad);
    buildBambooAndMossGarden(group, grad);
    buildKiyomizuLandmark(group, grad);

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

    // Kiyomizu-dera Stage & Pagoda silhouette on east hillside
    ctx.fillStyle = 'rgba(110, 62, 34, 0.85)';
    ctx.fillRect(
      toMx(KIYOMIZU_POS.x - 6),
      toMz(KIYOMIZU_POS.z - 8),
      (14 / (WORLD_HALF_X * 2)) * w,
      (16 / (WORLD_HALF_Z * 2)) * h
    );
    ctx.fillStyle = '#c83726';
    ctx.fillRect(
      toMx(KIYOMIZU_PAGODA_POS.x - 3.2),
      toMz(KIYOMIZU_PAGODA_POS.z - 3.2),
      (6.4 / (WORLD_HALF_X * 2)) * w,
      (6.4 / (WORLD_HALF_Z * 2)) * h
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
        { x: 0, z: -44.5, w: 5.2, d: 27, color: '#c83726' },
        { x: KIYOMIZU_POS.x + 1, z: KIYOMIZU_POS.z, w: 14, d: 16, color: 'rgba(110, 62, 34, 0.82)' },
        { x: KIYOMIZU_PAGODA_POS.x, z: KIYOMIZU_PAGODA_POS.z, w: 6.4, d: 6.4, color: '#c83726' }
      ],
      landmarks: [
        { x: FUSHIMI_DUNGEON_ENTRANCE.x, z: FUSHIMI_DUNGEON_ENTRANCE.z, label: '후시미 지하 회랑 (던전)', kind: 'dungeon', color: '#ea580c' },
        { x: FUSHIMI_TORII_POS.x, z: FUSHIMI_TORII_POS.z, label: '천본 도리이', kind: 'landmark', color: '#dc2626' },
        { x: BAMBOO_PATH_POS.x, z: BAMBOO_PATH_POS.z, label: '대나무 숲길', kind: 'landmark', color: '#15803d' },
        { x: MOSS_GARDEN_POS.x, z: MOSS_GARDEN_POS.z, label: '이끼 정원', kind: 'landmark', color: '#4d7c0f' },
        { x: KIYOMIZU_POS.x, z: KIYOMIZU_POS.z, label: '기요미즈데라 무대', kind: 'landmark', color: '#9a3412' },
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
        kiyomizuStage: { ...KIYOMIZU_POS },
        kiyomizuPagoda: { ...KIYOMIZU_PAGODA_POS },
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
