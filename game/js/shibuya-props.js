(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  let propGroup = null;
  const _animDummy = new THREE.Object3D();
  let clouds = [];
  let cloudsInst = null;
  let vehicles = [];
  let pedestrians = [];
  let pedInst = null;
  let birds = [];
  let birdInst = null;
  let cats = [];
  let catInst = null;
  let seats = [];
  let streetProps = []; // cycle 13: interactable street furniture
  let trafficSignals = [];
  let petalsPoints = null;
  let cullChunks = new Map(); // "cx,cz" -> { x, z, objs: [] } small-prop chunks
  let populateStats = null;
  let polyforkStats = { glbBytes: 0, glbDraws: 0, glbMounts: 0 };

  // Cycle 392 (Polyfork expansion): Shibuya itself was the only zone
  // with zero Polyfork props -- every village, road, the Yoyogi field
  // and the interiors already had them, yet the start zone (first
  // 30 seconds) had none. Reuse already-credited GLBs only (CC BY,
  // see assets/models/POLYFORK-CREDITS.md): cafe table by Center-gai,
  // street lamps + park bench at scramble corners, cherry tree by
  // Hachiko Square. Anchors go through tryPlace/canPlace so building
  // clearance, vehicular roads and occupied spacing still rule.
  const POLYFORK_SHIBUYA_PROPS = Object.freeze([
    { file: 'pf_cafe-table', src: 'cafe-table-set-1868d1', bytes: 63772, tris: 540, prims: 2, r: 0.9,
      mounts: [{ x: -11, z: -30, rotY: 0.6 }] },
    { file: 'pf_street-lamp', src: 'street-lamp-b4fa26', bytes: 49772, tris: 422, prims: 1, r: 0.45,
      // Cycle 454: edge anchors join the start-area pair so the outer
      // bands (100m+) get hero props too, not only procedural furniture.
      mounts: [{ x: 24, z: -20, rotY: -0.7 }, { x: -24, z: 20, rotY: 2.4 },
        { x: -123, z: 78, rotY: 0.9, edge: true }, { x: -143, z: -34, rotY: 1.6, edge: true }] },
    { file: 'pf_cherry-tree', src: 'cherry-blossom-tree-3f7ab7', bytes: 72332, tris: 619, prims: 1, r: 0.8,
      mounts: [{ x: 26, z: 50, scale: 1.05 },
        { x: -70, z: -125, scale: 1.1, edge: true }] },
    { file: 'pf_park-bench', src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, r: 0.8,
      mounts: [{ x: -20, z: 24, rotY: 0.8 },
        { x: 133, z: -134, rotY: -2.2, edge: true }, { x: 119, z: 116, rotY: 2.6, edge: true }] }
  ]);
  let cullTimer = 0;
  let lampGlowMats = [];
  let lampPoolMats = [];
  let cachedVendTex = null;
  let cachedLampPoolTex = null;
  let cachedPetalTex = null;
  let cachedBusTex = null;
  let cachedArchTex = null;

  // Speech bubble overlay layer & non-repeating shuffled decks
  let bubbleLayer = null;
  let activeBubbles = []; // { el, target, offsetY, timer, textKey }

  const PED_BUMP_LINES = [
    { id: 'bump_01', jp: 'あっ、すみません！', pronunciation: 'あっ、すみません！', ko: '앗, 죄송해요!', audio: 'assets/audio/ped/bump_01.mp3' },
    { id: 'bump_02', jp: 'おっと、危ない！', pronunciation: 'おっと、あぶない！', ko: '어이쿠, 조심!', audio: 'assets/audio/ped/bump_02.mp3' },
    { id: 'bump_03', jp: 'ごめんなさい、急いでて！', pronunciation: 'ごめんなさい、いそいでて！', ko: '죄송해요, 급하게 가느라!', audio: 'assets/audio/ped/bump_03.mp3' },
    { id: 'bump_04', jp: 'わっ、びっくりした〜！', pronunciation: 'わっ、びっくりした〜！', ko: '와, 깜짝 놀랐어요~!', audio: 'assets/audio/ped/bump_04.mp3' },
    { id: 'bump_05', jp: '失礼しました！', pronunciation: 'しつれいしました！', ko: '실례했습니다!', audio: 'assets/audio/ped/bump_05.mp3' },
    { id: 'bump_06', jp: '大丈夫ですか？', pronunciation: 'だいじょうぶですか？', ko: '괜찮으세요?', audio: 'assets/audio/ped/bump_06.mp3' },
    { id: 'bump_07', jp: 'あ、ぶつかっちゃった！', pronunciation: 'あ、ぶつかっちゃった！', ko: '어, 부딪혀 버렸네요!', audio: 'assets/audio/ped/bump_07.mp3' },
    { id: 'bump_08', jp: 'すみません、通りますね！', pronunciation: 'すみません、とおりますね！', ko: '잠시 지나갈게요!', audio: 'assets/audio/ped/bump_08.mp3' }
  ];

  const PED_CHAT_LINES = [
    { id: 'chat_01', jp: 'かわいいワンちゃんですね！', pronunciation: 'かわいいワンちゃんですね！', ko: '강아지가 정말 귀엽네요!', audio: 'assets/audio/ped/chat_01.mp3' },
    { id: 'chat_02', jp: '今日の渋谷、いい天気だね！', pronunciation: 'きょうのしぶや、いいてんきだね！', ko: '오늘 시부야 날씨 진짜 좋다!', audio: 'assets/audio/ped/chat_02.mp3', when: { weathers: ['clear'] } },
    { id: 'chat_03', jp: '桜がきれいに咲いてるよ〜', pronunciation: 'さくらがきれいにさいてるよ〜', ko: '벚꽃이 예쁘게 피었네~', audio: 'assets/audio/ped/chat_03.mp3', when: { seasons: ['spring'] } },
    { id: 'chat_04', jp: 'ハチ公前で待ち合わせなんだ', pronunciation: 'ハチこうまえでまちあわせなんだ', ko: '하치코 앞에서 약속이 있어', audio: 'assets/audio/ped/chat_04.mp3' },
    { id: 'chat_05', jp: '109で春服セールやってるって！', pronunciation: '109ではるふくセールやってるって！', ko: '109에서 봄옷 세일 중이래!', audio: 'assets/audio/ped/chat_05.mp3', when: { seasons: ['spring'] } },
    { id: 'chat_06', jp: 'お腹すいた…ラーメン食べようかな', pronunciation: 'おなかすいた…ラーメンたべようかな', ko: '배고파… 라멘 먹을까?', audio: 'assets/audio/ped/chat_06.mp3' },
    { id: 'chat_07', jp: 'スクランブル交差点、やっぱり広いね', pronunciation: 'スクランブルこうさてん、やっぱりひろいね', ko: '스크램블 교차로 역시 넓다', audio: 'assets/audio/ped/chat_07.mp3' },
    { id: 'chat_08', jp: 'センター街のカフェ、新作出たよ！', pronunciation: 'センターがいのカフェ、しんさくでたよ！', ko: '센터가이 카페에 신메뉴 나왔대!', audio: 'assets/audio/ped/chat_08.mp3' },
    { id: 'chat_09', jp: 'ヒカリエの展望台、景色いいよね', pronunciation: 'ヒカリエのてんぼうだい、けしきいいよね', ko: '히카리에 전망대 경치 좋지', audio: 'assets/audio/ped/chat_09.mp3' },
    { id: 'chat_10', jp: 'あ、スズメが飛んでる！', pronunciation: 'あ、スズメがとんでる！', ko: '어, 참새가 날아가고 있어!', audio: 'assets/audio/ped/chat_10.mp3' },
    { id: 'chat_11', jp: 'さっき路地で猫ちゃん見たよ♪', pronunciation: 'さっきろじでねこちゃんみたよ♪', ko: '아까 골목에서 고양이 봤어♪', audio: 'assets/audio/ped/chat_11.mp3' },
    { id: 'chat_12', jp: '日本語の勉強、がんばってね！', pronunciation: 'にほんごのべんきょう、がんばってね！', ko: '일본어 공부 파이팅이에요!', audio: 'assets/audio/ped/chat_12.mp3' },
    { id: 'chat_13', jp: 'お散歩日和だね〜', pronunciation: 'おさんぽびよりだね〜', ko: '산책하기 딱 좋은 날이네~', audio: 'assets/audio/ped/chat_13.mp3', when: { modes: ['day', 'sunset'], weathers: ['clear'] } },
    { id: 'chat_14', jp: '道玄坂のほう、美味しそうなお店多いよ', pronunciation: 'どうげんざかのほう、おいしそうなおみせおおいよ', ko: '도겐자카 쪽에 맛집이 많아', audio: 'assets/audio/ped/chat_14.mp3' },
    { id: 'chat_15', jp: '自販機で冷たいお茶買おうっと', pronunciation: 'じはんきでつめたいおちゃかおうっと', ko: '자판기에서 시원한 차 뽑아 마셔야지', audio: 'assets/audio/ped/chat_15.mp3', when: { seasons: ['spring', 'summer', 'autumn'] } },
    { id: 'chat_16', jp: '代々木公園のほう、緑がいっぱいだよ', pronunciation: 'よよぎこうえんのほう、みどりがいっぱいだよ', ko: '요요기 공원 쪽은 숲이 우거져 있어', audio: 'assets/audio/ped/chat_16.mp3', when: { seasons: ['spring', 'summer'] } },
    { id: 'chat_17', jp: 'ベンチでちょっと休憩しようかな', pronunciation: 'ベンチでちょっときゅうけいしようかな', ko: '벤치에서 잠깐 쉴까?', audio: 'assets/audio/ped/chat_17.mp3' },
    { id: 'chat_18', jp: 'QFRONTの画面、大きいね！', pronunciation: 'QFRONTのがめん、おおきいね！', ko: 'QFRONT 전광판 엄청 크다!', audio: 'assets/audio/ped/chat_18.mp3' },
    { id: 'chat_19', jp: '映画館で新作アニメやってるよ！', pronunciation: 'えいがかんでしんさくアニメやってるよ！', ko: '영화관에서 신작 애니 상영 중이래!', audio: 'assets/audio/ped/chat_19.mp3' },
    { id: 'chat_20', jp: '西武デパートでプレゼント探してるの', pronunciation: 'せいぶデパートでプレゼントさがしてるの', ko: '세이부 백화점에서 선물 찾는 중이야', audio: 'assets/audio/ped/chat_20.mp3' },
    { id: 'chat_21', jp: '山手線、もうすぐ来るかな？', pronunciation: 'やまのてせん、もうすぐくるかな？', ko: '야마노테선 곧 오려나?', audio: 'assets/audio/ped/chat_21.mp3' },
    { id: 'chat_22', jp: 'こんにちは！いい一日を！', pronunciation: 'こんにちは！いいいちにちを！', ko: '안녕하세요! 좋은 하루 보내세요!', audio: 'assets/audio/ped/chat_22.mp3', when: { modes: ['day', 'sunset'] } },
    { id: 'chat_23', jp: 'ワンちゃん、しっぽ振ってる〜！', pronunciation: 'ワンちゃん、しっぽふってる〜！', ko: '강아지가 꼬리를 흔들고 있네~!', audio: 'assets/audio/ped/chat_23.mp3' },
    { id: 'chat_24', jp: '抹茶ラテが飲みたくなってきた', pronunciation: 'まっちゃラテがのみたくなってきた', ko: '말차 라떼가 마시고 싶어졌어', audio: 'assets/audio/ped/chat_24.mp3' },
    { id: 'chat_25', jp: 'あのお店、いつも人気だよね', pronunciation: 'あのおみせ、いつもにんきだよね', ko: '저 가게는 늘 인기가 많더라', audio: 'assets/audio/ped/chat_25.mp3' },
    { id: 'chat_26', jp: '渋谷って歩いてるだけで楽しい！', pronunciation: 'しぶやってあるいてるだけでたのしい！', ko: '시부야는 걷기만 해도 즐거워!', audio: 'assets/audio/ped/chat_26.mp3' },
    { id: 'chat_27', jp: '今日はちょっと風が気持ちいいね', pronunciation: 'きょうはちょっとかぜがきもちいいね', ko: '오늘은 바람이 참 기분 좋네', audio: 'assets/audio/ped/chat_27.mp3', when: { weathers: ['clear'] } },
    { id: 'chat_28', jp: '漫画道場、すごい品揃えらしいよ', pronunciation: 'まんがどうじょう、すごいしなぞろえらしいよ', ko: '만화 도장에 책이 엄청 많다더라', audio: 'assets/audio/ped/chat_28.mp3' },
    { id: 'chat_29', jp: 'ハトがのんびり歩いてるね', pronunciation: 'ハトがのんびりあるいてるね', ko: '비둘기가 느긋하게 걷고 있네', audio: 'assets/audio/ped/chat_29.mp3' },
    { id: 'chat_30', jp: '桜の花びら、ひらひら舞ってる〜', pronunciation: 'さくらのはなびら、ひらひらまってる〜', ko: '벚꽃잎이 팔랑팔랑 흩날리네~', audio: 'assets/audio/ped/chat_30.mp3', when: { seasons: ['spring'], weathers: ['clear'] } },
    { id: 'chat_31', jp: '写真撮るなら交差点の角がいいよ！', pronunciation: 'しゃしんとるならこうさてんのかどがいいよ！', ko: '사진 찍으려면 교차로 모퉁이가 좋아!', audio: 'assets/audio/ped/chat_31.mp3' },
    { id: 'chat_32', jp: 'お疲れさまです！', pronunciation: 'おつかれさまです！', ko: '수고 많으세요!', audio: 'assets/audio/ped/chat_32.mp3' },
    { id: 'chat_33', jp: 'タピオカとクレープ、どっちにしよう', pronunciation: 'タピオカとクレープ、どっちにしよう', ko: '버블티랑 크레페 중 뭘 먹을까', audio: 'assets/audio/ped/chat_33.mp3' },
    { id: 'chat_34', jp: '薬局でリップ買っていかなきゃ', pronunciation: 'やっきょくでリップかっていかなきゃ', ko: '약국에서 립밤 사 가야지', audio: 'assets/audio/ped/chat_34.mp3' },
    { id: 'chat_35', jp: 'お買い物、たくさん歩いたな〜', pronunciation: 'おかいもの、たくさんあるいたな〜', ko: '쇼핑하느라 많이 걸었네~', audio: 'assets/audio/ped/chat_35.mp3' },
    { id: 'chat_36', jp: '夜の渋谷もネオンがきれいだよ！', pronunciation: 'よるのしぶやもネオンがきれいだよ！', ko: '밤의 시부야도 네온이 예뻐요!', audio: 'assets/audio/ped/chat_36.mp3', when: { modes: ['sunset', 'night'] } },
    // Cycle 180: context lines (season/weather/time). Recorded MP3s
    // live under assets/audio/ped/chat_37..52.mp3 (generated via
    // scripts/generate_ped_voices.mjs).
    { id: 'chat_37', jp: '寒いね！コート着てきてよかった', pronunciation: 'さむいね！コートきてきてよかった', ko: '춥다! 코트 입고 오길 잘했어', audio: 'assets/audio/ped/chat_37.mp3', when: { seasons: ['winter'] } },
    { id: 'chat_38', jp: '温かい飲み物が恋しい季節だね', pronunciation: 'あたたかいのみものがこいしいきせつだね', ko: '따뜻한 음료가 그리운 계절이네', audio: 'assets/audio/ped/chat_38.mp3', when: { seasons: ['winter'] } },
    { id: 'chat_39', jp: 'イルミネーションがきれいだね', pronunciation: 'イルミネーションがきれいだね', ko: '일루미네이션이 예쁘네', audio: 'assets/audio/ped/chat_39.mp3', when: { seasons: ['winter'], modes: ['sunset', 'night'] } },
    { id: 'chat_40', jp: 'メリークリスマス！素敵な一日を！', pronunciation: 'メリークリスマス！すてきないちにちを！', ko: '메리 크리스마스! 멋진 하루 보내세요!', audio: 'assets/audio/ped/chat_40.mp3', when: { christmasWeek: true } },
    { id: 'chat_41', jp: '暑いね〜、アイス食べたいな', pronunciation: 'あついね〜、アイスたべたいな', ko: '덥다~, 아이스크림 먹고 싶네', audio: 'assets/audio/ped/chat_41.mp3', when: { seasons: ['summer'] } },
    { id: 'chat_42', jp: '夏祭りの季節だね、楽しみ！', pronunciation: 'なつまつりのきせつだね、たのしみ！', ko: '여름 축제 시즌이네, 기대돼!', audio: 'assets/audio/ped/chat_42.mp3', when: { seasons: ['summer'] } },
    { id: 'chat_43', jp: '紅葉がきれいな季節だね', pronunciation: 'こうようがきれいなきせつだね', ko: '단풍이 예쁜 계절이네', audio: 'assets/audio/ped/chat_43.mp3', when: { seasons: ['autumn'] } },
    { id: 'chat_44', jp: '秋の風が気持ちいいね', pronunciation: 'あきのかぜがきもちいいね', ko: '가을바람이 기분 좋네', audio: 'assets/audio/ped/chat_44.mp3', when: { seasons: ['autumn'], weathers: ['clear'] } },
    { id: 'chat_45', jp: '雨だね、傘持ってきてよかった', pronunciation: 'あめだね、かさもってきてよかった', ko: '비 오네, 우산 챙겨 오길 잘했어', audio: 'assets/audio/ped/chat_45.mp3', when: { weathers: ['rain'] } },
    { id: 'chat_46', jp: '雨の渋谷も雰囲気あるよね', pronunciation: 'あめのしぶやもふんいきあるよね', ko: '비 오는 시부야도 분위기 있지', audio: 'assets/audio/ped/chat_46.mp3', when: { weathers: ['rain'] } },
    { id: 'chat_47', jp: '雪だ！真っ白できれいだね', pronunciation: 'ゆきだ！まっしろできれいだね', ko: '눈이다! 새하얗고 예쁘네', audio: 'assets/audio/ped/chat_47.mp3', when: { weathers: ['snow'] } },
    { id: 'chat_48', jp: '雪で滑るから足元に気をつけて', pronunciation: 'ゆきですべるからあしもとにきをつけて', ko: '눈 때문에 미끄러우니 발밑 조심해', audio: 'assets/audio/ped/chat_48.mp3', when: { weathers: ['snow'] } },
    { id: 'chat_49', jp: 'こんばんは！夜の散歩ですか？', pronunciation: 'こんばんは！よるのさんぽですか？', ko: '안녕하세요! 밤 산책 중이세요?', audio: 'assets/audio/ped/chat_49.mp3', when: { modes: ['night'] } },
    { id: 'chat_50', jp: '夕焼けがきれいだね〜', pronunciation: 'ゆうやけがきれいだね〜', ko: '노을이 예쁘네~', audio: 'assets/audio/ped/chat_50.mp3', when: { modes: ['sunset'], weathers: ['clear'] } },
    { id: 'chat_51', jp: '星が見えるかな？', pronunciation: 'ほしがみえるかな？', ko: '별이 보일까?', audio: 'assets/audio/ped/chat_51.mp3', when: { modes: ['night'], weathers: ['clear'] } },
    { id: 'chat_52', jp: '今日もいい一日になりそう！', pronunciation: 'きょうもいいいちにちになりそう！', ko: '오늘도 좋은 하루가 될 것 같아!', audio: 'assets/audio/ped/chat_52.mp3', when: { modes: ['day'], weathers: ['clear'] } }
  ];

  const CAT_LINES = [
    { jp: 'にゃ〜♪', ko: '야옹~♪' },
    { jp: 'ごろごろ…', ko: '골골골…' },
    { jp: 'みゃあ！', ko: '냐앙!' },
    { jp: 'ふぁ〜あ…ねむいニャ', ko: '하암… 졸리다냥' },
    { jp: 'にゃん？（なでて？）', ko: '냥? (쓰다듬어 줄래?)' },
    { jp: 'しっぽゆらゆら〜', ko: '꼬리 살랑살랑~' },
    { jp: 'ぽかぽか気持ちいいニャ', pronunciation: 'ぽかぽかきもちいいニャ', ko: '따끈따끈 기분 좋다냥' },
    { jp: 'あ、ワンちゃん発見ニャ！', pronunciation: 'あ、ワンちゃんはっけんニャ！', ko: '앗, 강아지 발견이다냥!' },
    { jp: 'おやつ持ってるニャ？', pronunciation: 'おやつもってるニャ？', ko: '간식 가지고 있냥?' },
    { jp: 'くるん♪', ko: '데구르르♪' }
  ];

  function createUniqueDeck(source) {
    let deck = [];
    let lastKey = null;

    function refill() {
      deck = source.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = deck[i];
        deck[i] = deck[j];
        deck[j] = tmp;
      }
      // Avoid immediate back-to-back repeat across reshuffle boundary
      if (deck.length > 1 && deck[deck.length - 1].jp === lastKey) {
        const tmp = deck[0];
        deck[0] = deck[deck.length - 1];
        deck[deck.length - 1] = tmp;
      }
    }

    return {
      // eligibleFn (cycle 180): when given, only entries passing it
      // are drawn — pedestrian chat lines carry season/weather/time
      // conditions, so a December street never hears about sakura.
      // If the remaining deck has no eligible entry it refills from
      // the eligible subset of the source (non-repeating within the
      // subset); if the source itself has none, falls back to any.
      next(activeKeysSet, eligibleFn) {
        if (deck.length === 0) refill();
        const ok = (entry) => !eligibleFn || eligibleFn(entry);
        if (eligibleFn && !deck.some(ok)) {
          const subset = source.filter(ok);
          if (subset.length) {
            deck = subset.slice();
            for (let i = deck.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const tmp = deck[i];
              deck[i] = deck[j];
              deck[j] = tmp;
            }
            if (deck.length > 1 && deck[deck.length - 1].jp === lastKey) {
              const tmp = deck[0];
              deck[0] = deck[deck.length - 1];
              deck[deck.length - 1] = tmp;
            }
          }
        }
        // Pick an eligible entry not currently displayed in another
        // active bubble and not the line just drawn (a refill can
        // re-add it at any position, so the end-swap guard alone no
        // longer prevents a back-to-back repeat once eligibility
        // filtering scans past the deck end). Relax the
        // active-bubble rule first, then the last-drawn rule, and
        // the eligibility rule last.
        let pickIdx = -1;
        const passes = [
          (e) => ok(e) && e.jp !== lastKey && !(activeKeysSet && activeKeysSet.has(e.jp)),
          (e) => ok(e) && e.jp !== lastKey,
          (e) => ok(e)
        ];
        for (const pass of passes) {
          for (let i = deck.length - 1; i >= 0; i--) {
            if (pass(deck[i])) { pickIdx = i; break; }
          }
          if (pickIdx >= 0) break;
        }
        if (pickIdx < 0) pickIdx = deck.length - 1;
        const item = deck.splice(pickIdx, 1)[0];
        lastKey = item.jp;
        return item;
      },
      reset() {
        deck = [];
        lastKey = null;
      }
    };
  }

  const bumpDeck = createUniqueDeck(PED_BUMP_LINES);
  const chatDeck = createUniqueDeck(PED_CHAT_LINES);
  const catDeck = createUniqueDeck(CAT_LINES);
  // Cycle 674 (user feedback): happy lines when a street cat is fed.
  const CAT_HAPPY_LINES = [
    { jp: 'ありがとうニャ！おいしい♪', pronunciation: 'ありがとうニャ！おいしい♪', ko: '고맙다냥! 맛있다냥♪' },
    { jp: 'ごろごろごろ…しあわせニャ', ko: '골골골골… 행복하다냥' },
    { jp: 'もぐもぐ、うれしいニャ♪', ko: '냠냠, 기쁘다냥♪' },
    { jp: 'また来てニャ♪', pronunciation: 'またきてニャ♪', ko: '또 와 달라냥♪' }
  ];
  const catHappyDeck = createUniqueDeck(CAT_HAPPY_LINES);

  // Cycle 180: pedestrian chat context. Season/christmasWeek use the
  // same device-date rule as game.js (winter Dec-Feb, Christmas
  // week Dec 20-26); game.js also passes its seasonState through
  // setTimeOfDay so both stay in sync across midnight. Mode/weather
  // arrive via setTimeOfDay.
  function pedSeasonFromDate(now) {
    const m = now.getMonth() + 1;
    const season = (m === 12 || m <= 2) ? 'winter'
      : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
    return { season, christmasWeek: m === 12 && now.getDate() >= 20 && now.getDate() <= 26 };
  }
  let pedChatContext = {
    mode: 'day', weather: 'clear', ...pedSeasonFromDate(new Date())
  };
  function pedChatLineEligible(line, ctx) {
    const w = line && line.when;
    if (!w) return true;
    const c = ctx || pedChatContext;
    if (w.seasons && !w.seasons.includes(c.season)) return false;
    if (w.modes && !w.modes.includes(c.mode)) return false;
    if (w.weathers && !w.weathers.includes(c.weather)) return false;
    if (w.christmasWeek && !c.christmasWeek) return false;
    return true;
  }
  function drawPedChatLine(activeKeysSet) {
    return chatDeck.next(activeKeysSet, (line) => pedChatLineEligible(line));
  }
  function setPedChatContext(ctx) {
    if (!ctx) return { ...pedChatContext };
    pedChatContext = { ...pedChatContext, ...ctx };
    return { ...pedChatContext };
  }

  function getLampPoolTexture() {
    if (cachedLampPoolTex) return cachedLampPoolTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(255, 232, 145, 0.92)');
    grad.addColorStop(0.35, 'rgba(255, 214, 102, 0.48)');
    grad.addColorStop(0.7, 'rgba(255, 196, 86, 0.14)');
    grad.addColorStop(1.0, 'rgba(255, 196, 86, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    cachedLampPoolTex = new THREE.CanvasTexture(c);
    cachedLampPoolTex.colorSpace = THREE.SRGBColorSpace;
    return cachedLampPoolTex;
  }

  function getPetalSpriteTexture() {
    if (cachedPetalTex) return cachedPetalTex;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 26);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.65, 'rgba(255, 224, 236, 0.85)');
    grad.addColorStop(1.0, 'rgba(255, 200, 220, 0.0)');
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(32, 32, 22, 14, 0.4, 0, Math.PI * 2);
    g.fill();
    cachedPetalTex = new THREE.CanvasTexture(c);
    cachedPetalTex.colorSpace = THREE.SRGBColorSpace;
    return cachedPetalTex;
  }

  function getVendingTexture() {
    if (cachedVendTex) return cachedVendTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#f8fafc';
    g.fillRect(0, 0, 128, 160);
    const rowCols = [
      ['#22c55e', '#22c55e', '#38bdf8', '#38bdf8', '#f59e0b', '#ef4444'],
      ['#ef4444', '#f59e0b', '#fbbf24', '#38bdf8', '#0284c7', '#22c55e'],
      ['#78350f', '#92400e', '#ec4899', '#83759a', '#38bdf8', '#ef4444']
    ];
    for (let r = 0; r < 3; r++) {
      const y = 12 + r * 48;
      g.fillStyle = '#e2e8f0';
      g.fillRect(6, y + 32, 116, 10);
      for (let col = 0; col < 6; col++) {
        g.fillStyle = rowCols[r][col];
        g.fillRect(10 + col * 18, y + 4, 13, 27);
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.fillRect(12 + col * 18, y + 7, 4, 18);
        g.fillStyle = (r === 2 && col < 2) ? '#ef4444' : '#0284c7';
        g.fillRect(11 + col * 18, y + 35, 11, 5);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    cachedVendTex = tex;
    return tex;
  }

  function getBusSignTexture() {
    if (cachedBusTex) return cachedBusTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0284c7';
    g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 8;
    g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffffff';
    g.font = '900 30px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.fillText('渋谷', 64, 58);
    g.fillStyle = '#fde047';
    g.font = '900 22px sans-serif';
    g.fillText('BUS', 64, 92);
    cachedBusTex = new THREE.CanvasTexture(c);
    cachedBusTex.colorSpace = THREE.SRGBColorSpace;
    return cachedBusTex;
  }

  function getCenterGaiArchTexture() {
    if (cachedArchTex) return cachedArchTex;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#c94f42');
    grad.addColorStop(0.5, '#e07a5f');
    grad.addColorStop(1, '#5b9db8');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 160);
    // Illuminated warm paper marquee field with crimson-gold double frame
    g.fillStyle = '#fffdf7';
    g.fillRect(10, 12, 492, 136);
    g.strokeStyle = '#c94f42';
    g.lineWidth = 6;
    g.strokeRect(16, 18, 480, 124);
    g.strokeStyle = '#f59e0b';
    g.lineWidth = 2.5;
    g.strokeRect(23, 25, 466, 110);
    // Decorative corner marquee stars
    g.fillStyle = '#f59e0b';
    for (const [sx, sy] of [[38, 42], [474, 42], [38, 118], [474, 118]]) {
      g.beginPath(); g.arc(sx, sy, 6, 0, Math.PI * 2); g.fill();
    }
    // Bold iconic Japanese Center Gai title
    g.fillStyle = '#1e293b';
    g.font = '900 46px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('渋谷センター街', 256, 66, 420);
    g.fillStyle = '#c94f42';
    g.font = '900 18px sans-serif';
    g.fillText('SHIBUYA CENTER-GAI · カフェ · 音楽 · グルメ', 256, 114, 420);
    cachedArchTex = new THREE.CanvasTexture(c);
    cachedArchTex.colorSpace = THREE.SRGBColorSpace;
    return cachedArchTex;
  }

  let cachedArchCrestTex = null;
  function getCenterGaiCrestTexture() {
    if (cachedArchCrestTex) return cachedArchCrestTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, 256, 64);
    g.strokeStyle = '#ffd166';
    g.lineWidth = 5;
    g.strokeRect(4, 4, 248, 56);
    g.fillStyle = '#ffd166';
    g.font = '900 22px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ようこそ センター街', 128, 33, 232);
    cachedArchCrestTex = new THREE.CanvasTexture(c);
    cachedArchCrestTex.colorSpace = THREE.SRGBColorSpace;
    return cachedArchCrestTex;
  }

  let cachedScramblePlacardTex = null;
  function getScramblePlacardTexture() {
    if (cachedScramblePlacardTex) return cachedScramblePlacardTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 64);
    g.strokeStyle = '#0284c7';
    g.lineWidth = 6;
    g.strokeRect(4, 4, 248, 56);
    g.fillStyle = '#0f172a';
    g.font = '900 26px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('歩車分離 · 渋谷', 128, 34, 230);
    cachedScramblePlacardTex = new THREE.CanvasTexture(c);
    cachedScramblePlacardTex.colorSpace = THREE.SRGBColorSpace;
    return cachedScramblePlacardTex;
  }

  // Shared geometries for ultra-fast mobile rendering
  const GEO = {
    trunk: new THREE.CylinderGeometry(0.18, 0.28, 2.3, 7),
    puffLg: new THREE.DodecahedronGeometry(1.45, 0),
    puffMd: new THREE.DodecahedronGeometry(1.05, 0),
    puffSm: new THREE.DodecahedronGeometry(0.75, 0),
    flowerHead: new THREE.SphereGeometry(0.16, 6, 5),
    bush: new THREE.DodecahedronGeometry(0.55, 0),
    lampBase: new THREE.CylinderGeometry(0.18, 0.24, 0.45, 8),
    lampPole: new THREE.CylinderGeometry(0.075, 0.11, 4.6, 8),
    lampArm: new THREE.BoxGeometry(0.09, 0.09, 0.95),
    lampShade: new THREE.ConeGeometry(0.38, 0.28, 8),
    lampGlobe: new THREE.SphereGeometry(0.24, 8, 8),
    lampFlag: new THREE.PlaneGeometry(0.52, 1.05),
    postBody: new THREE.BoxGeometry(0.55, 1.3, 0.45),
    postCap: new THREE.BoxGeometry(0.64, 0.16, 0.54),
    benchSeat: new THREE.BoxGeometry(1.9, 0.12, 0.58),
    benchBack: new THREE.BoxGeometry(1.9, 0.45, 0.1),
    benchLeg: new THREE.BoxGeometry(0.1, 0.45, 0.48),
    vendBody: new THREE.BoxGeometry(1.15, 2.1, 0.78),
    vendGlass: new THREE.PlaneGeometry(0.88, 1.05),
    binBody: new THREE.BoxGeometry(0.46, 0.92, 0.46),
    planterBox: new THREE.BoxGeometry(2.3, 0.58, 0.95),
    planterSoil: new THREE.BoxGeometry(2.1, 0.1, 0.76),
    guardPost: new THREE.CylinderGeometry(0.045, 0.045, 0.82, 6),
    guardRail: new THREE.BoxGeometry(3.2, 0.08, 0.08),
    // Strolling pedestrians
    pedLeg: new THREE.CylinderGeometry(0.11, 0.12, 0.62, 6),
    pedTorso: new THREE.CylinderGeometry(0.22, 0.26, 0.74, 8),
    pedHead: new THREE.SphereGeometry(0.24, 8, 6),
    pedHair: new THREE.SphereGeometry(0.26, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
    pedBag: new THREE.BoxGeometry(0.26, 0.34, 0.12),
    pedArm: new THREE.CapsuleGeometry(0.07, 0.26, 4, 6),
    pedPhone: new THREE.BoxGeometry(0.14, 0.24, 0.03),
    pedCup: new THREE.CylinderGeometry(0.075, 0.06, 0.15, 8),
    // Sparrows & Pigeons
    birdBody: new THREE.SphereGeometry(0.18, 8, 6),
    birdHead: new THREE.SphereGeometry(0.12, 7, 6),
    birdBeak: new THREE.ConeGeometry(0.045, 0.12, 5),
    birdWing: new THREE.BoxGeometry(0.32, 0.035, 0.16),
    birdWingL: new THREE.BoxGeometry(0.32, 0.035, 0.16).translate(-0.15, 0, 0),
    birdWingR: new THREE.BoxGeometry(0.32, 0.035, 0.16).translate(0.15, 0, 0),
    birdTail: new THREE.BoxGeometry(0.12, 0.03, 0.18),
    // Neighborhood Cats
    catBody: new THREE.CapsuleGeometry(0.16, 0.34, 4, 7),
    catHead: new THREE.SphereGeometry(0.17, 8, 6),
    catEar: new THREE.ConeGeometry(0.06, 0.13, 4),
    catLeg: new THREE.CylinderGeometry(0.042, 0.036, 0.22, 6),
    catTail: new THREE.CylinderGeometry(0.028, 0.036, 0.36, 6).rotateX(-0.45).translate(0, 0.16, -0.06),
    shadowPlane: new THREE.PlaneGeometry(1, 1)
  };

  // Compact vertex-colored BufferGeometry builder for merged rigid props/vehicles/animals
  const _propCol = new THREE.Color();
  function propHexRgb(hex) {
    const h = typeof hex === 'number' ? hex : 0xffffff;
    if (typeof _propCol.setHex === 'function' && typeof _propCol.r === 'number') {
      _propCol.setHex(h);
      return [_propCol.r, _propCol.g, _propCol.b];
    }
    return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  }

  function createPropGeoBuilder() {
    const pos = [], norm = [], col = [];
    let cr = 1, cg = 1, cb = 1;
    function setColor(hex) {
      const rgb = propHexRgb(hex);
      cr = rgb[0]; cg = rgb[1]; cb = rgb[2];
    }
    function pushV(x, y, z, nx, ny, nz) {
      pos.push(x, y, z); norm.push(nx, ny, nz); col.push(cr, cg, cb);
    }
    function tri(a, b, c) {
      const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
      const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
      let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      pushV(a[0], a[1], a[2], nx, ny, nz);
      pushV(b[0], b[1], b[2], nx, ny, nz);
      pushV(c[0], c[1], c[2], nx, ny, nz);
    }
    function quad(p0, p1, p2, p3) { tri(p0, p1, p2); tri(p0, p2, p3); }
    function makeXf(cx, cy, cz, rx, ry, rz) {
      const cX = Math.cos(rx || 0), sX = Math.sin(rx || 0);
      const cY = Math.cos(ry || 0), sY = Math.sin(ry || 0);
      const cZ = Math.cos(rz || 0), sZ = Math.sin(rz || 0);
      return (x, y, z) => {
        const y1 = y * cX - z * sX, z1 = y * sX + z * cX;
        const x2 = x * cY + z1 * sY, z2 = -x * sY + z1 * cY;
        const x3 = x2 * cZ - y1 * sZ, y3 = x2 * sZ + y1 * cZ;
        return [cx + x3, cy + y3, cz + z2];
      };
    }
    function box(cx, cy, cz, w, h, d, rx, ry, rz) {
      const xf = makeXf(cx, cy, cz, rx, ry, rz);
      const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
      const v = [
        xf(-hx, -hy, hz), xf(hx, -hy, hz), xf(hx, hy, hz), xf(-hx, hy, hz),
        xf(hx, -hy, -hz), xf(-hx, -hy, -hz), xf(-hx, hy, -hz), xf(hx, hy, -hz)
      ];
      quad(v[0], v[1], v[2], v[3]); quad(v[4], v[5], v[6], v[7]);
      quad(v[1], v[4], v[7], v[2]); quad(v[5], v[0], v[3], v[6]);
      quad(v[3], v[2], v[7], v[6]); quad(v[5], v[4], v[1], v[0]);
    }
    function cyl(cx, cy, cz, rt, rb, h, segs, rx, ry, rz) {
      const s = segs || 8, hy = h * 0.5;
      const xf = makeXf(cx, cy, cz, rx, ry, rz);
      const topC = xf(0, hy, 0), botC = xf(0, -hy, 0);
      for (let i = 0; i < s; i++) {
        const a0 = (i / s) * Math.PI * 2, a1 = ((i + 1) / s) * Math.PI * 2;
        const b0 = xf(Math.cos(a0) * rb, -hy, Math.sin(a0) * rb);
        const b1 = xf(Math.cos(a1) * rb, -hy, Math.sin(a1) * rb);
        const t0 = xf(Math.cos(a0) * rt, hy, Math.sin(a0) * rt);
        const t1 = xf(Math.cos(a1) * rt, hy, Math.sin(a1) * rt);
        quad(b0, b1, t1, t0);
        if (rt > 0.001) tri(topC, t0, t1);
        if (rb > 0.001) tri(botC, b1, b0);
      }
    }
    function sphere(cx, cy, cz, rxR, ryR, rzR, sw, sh) {
      const wSeg = sw || 7, hSeg = sh || 5;
      const rx = rxR, ry = ryR !== undefined ? ryR : rxR, rz = rzR !== undefined ? rzR : rxR;
      for (let j = 0; j < hSeg; j++) {
        const t0 = (j / hSeg) * Math.PI, t1 = ((j + 1) / hSeg) * Math.PI;
        const y0 = Math.cos(t0), r0 = Math.sin(t0), y1 = Math.cos(t1), r1 = Math.sin(t1);
        for (let i = 0; i < wSeg; i++) {
          const p0 = (i / wSeg) * Math.PI * 2, p1 = ((i + 1) / wSeg) * Math.PI * 2;
          const a = [cx + Math.cos(p0) * r0 * rx, cy + y0 * ry, cz + Math.sin(p0) * r0 * rz];
          const b = [cx + Math.cos(p1) * r0 * rx, cy + y0 * ry, cz + Math.sin(p1) * r0 * rz];
          const c = [cx + Math.cos(p1) * r1 * rx, cy + y1 * ry, cz + Math.sin(p1) * r1 * rz];
          const d = [cx + Math.cos(p0) * r1 * rx, cy + y1 * ry, cz + Math.sin(p0) * r1 * rz];
          if (j > 0) tri(a, c, b);
          if (j < hSeg - 1) tri(a, d, c);
        }
      }
    }
    function toGeometry() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norm), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      if (geo.computeBoundingSphere) geo.computeBoundingSphere();
      return geo;
    }
    return { setColor, box, cyl, sphere, toGeometry };
  }

  function buildBirdBodyGeo(isPigeon) {
    const b = createPropGeoBuilder();
    const s = isPigeon ? 1.25 : 0.88;
    b.setColor(isPigeon ? 0x94a3b8 : 0x8d5b3c);
    b.sphere(0, 0, 0, 0.18 * 0.85 * s, 0.18 * 0.78 * s, 0.18 * 1.35 * s, 7, 5);
    if (!isPigeon) {
      b.setColor(0xf5ebe0);
      b.sphere(0, -0.05 * s, 0, 0.18 * 0.75 * s, 0.18 * 0.65 * s, 0.18 * 1.15 * s, 6, 4);
    } else {
      b.setColor(0x14b8a6);
      b.cyl(0, 0.07 * s, 0.16 * s, 0.085 * s, 0.11 * s, 0.08 * s, 6);
    }
    b.setColor(isPigeon ? 0x475569 : 0x8d5b3c);
    b.sphere(0, 0.13 * s, 0.21 * s, 0.12 * s, 0.12 * s, 0.12 * s, 6, 5);
    b.setColor(0xf59e0b);
    b.cyl(0, 0.11 * s, 0.35 * s, 0.002, 0.045 * s, 0.12 * s, 5, Math.PI / 2, 0, 0);
    b.setColor(isPigeon ? 0x475569 : 0x8d5b3c);
    b.box(0, 0.04 * s, -0.27 * s, 0.12 * s, 0.03 * s, 0.18 * s, 0.22, 0, 0);
    return b.toGeometry();
  }

  function buildCatHeadGeo() {
    const b = createPropGeoBuilder();
    b.setColor(0xffffff);
    b.sphere(0, 0, 0, 0.17, 0.17, 0.17, 7, 5);
    b.cyl(-0.1, 0.16, 0.02, 0.004, 0.06, 0.13, 4, 0, 0, 0.22);
    b.cyl(0.1, 0.16, 0.02, 0.004, 0.06, 0.13, 4, 0, 0, -0.22);
    b.setColor(0x1e293b);
    b.sphere(-0.065, 0.03, 0.15, 0.026, 0.026, 0.026, 5, 4);
    b.sphere(0.065, 0.03, 0.15, 0.026, 0.026, 0.026, 5, 4);
    b.setColor(0xf472b6);
    b.sphere(0, -0.01, 0.165, 0.02, 0.02, 0.02, 4, 3);
    b.setColor(0xef4444);
    b.cyl(0, -0.1, -0.04, 0.115, 0.115, 0.04, 8);
    return b.toGeometry();
  }

  GEO.sparrowBody = buildBirdBodyGeo(false);
  GEO.pigeonBody = buildBirdBodyGeo(true);
  GEO.catHeadFull = buildCatHeadGeo();

  const MAT = {
    trunk: Toon.toonMat(0x8d6346),
    sakura1: Toon.toonMat(0xe8a7b8),
    sakura2: Toon.toonMat(0xf3c6c0),
    sakura3: Toon.toonMat(0xd98aa0),
    leaf1: Toon.toonMat(0x7fb98e),
    leaf2: Toon.toonMat(0xa8d5b5),
    leaf3: Toon.toonMat(0x5f9e6e),
    wood: Toon.toonMat(0xb07d52),
    iron: Toon.toonMat(0x334155),
    ironLight: Toon.toonMat(0x64748b),
    guardWhite: Toon.toonMat(0xf8fafc),
    brick: Toon.toonMat(0xc88a65),
    soil: Toon.toonMat(0x5c4033),
    postRed: Toon.toonMat(0xc94f42),
    white: Toon.toonMat(0xfffdf7),
    skin: Toon.toonMat(0xffe1c6),
    pantsDark: Toon.toonMat(0x334155),
    pantsBlue: Toon.toonMat(0x3b5998),
    beak: Toon.toonMat(0xf59e0b),
    sparrowBack: Toon.toonMat(0x8d5b3c),
    sparrowBelly: Toon.toonMat(0xf5ebe0),
    pigeonGray: Toon.toonMat(0x94a3b8),
    pigeonDark: Toon.toonMat(0x475569),
    pigeonNeck: Toon.toonMat(0x14b8a6),
    darkEye: Toon.toonMat(0x1e293b),
    pinkNose: Toon.toonMat(0xf472b6),
    cloud: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
    flowers: [0xd98aa0, 0xffd166, 0xffffff, 0xc8b6ff, 0x90e0ef].map((c) => Toon.toonMat(c)),
    banners: [0xff5c8a, 0x38bdf8, 0xf59e0b, 0x5f9e6e].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })),
    pedOutfits: [0xff6b8b, 0x38bdf8, 0xf59e0b, 0x7fb98e, 0x83759a, 0x1e293b, 0xf472b6, 0x0ea5e9, 0xec4899, 0x64748b].map((c) => Toon.toonMat(c)),
    pedHairs: [0x2d2424, 0x5c3a21, 0x1e293b, 0x8d5524, 0x4a3222].map((c) => Toon.toonMat(c))
  };

  // Static prop batch collector used during populate() to turn ~3,400 repeated
  // individual meshes into ~45 InstancedMeshes with 100% identical colliders/seats/props.
  let staticBatch = null;
  function beginStaticBatch() {
    staticBatch = {
      trees: [], flowers: [], planters: [], benches: [], guardrails: [],
      postboxes: [], vendings: [], bikes: [], parasols: [], lamps: [],
      traffic: [], buses: [],
      bandLog: []
    };
  }
  function logBandProp(kind, x, z) {
    if (staticBatch) staticBatch.bandLog.push({ kind, x, z });
  }

  function makeTree(x, z, isSakura, scale) {
    const s = scale || 1.0;
    addPropCollider({ type: 'circle', x, z, r: 0.55 * s, label: 'tree' });
    if (staticBatch) {
      staticBatch.trees.push({ x, z, isSakura: !!isSakura, s });
      logBandProp('tree', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    g.add(Toon.makeContactShadow(1.75, 0.65));
    const curb = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 1.15), MAT.brick);
    curb.position.y = 0.08;
    const dirt = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.92), MAT.soil);
    dirt.position.y = 0.09;
    g.add(curb, dirt);
    const trunk = new THREE.Mesh(GEO.trunk, MAT.trunk);
    trunk.position.y = 1.18;
    g.add(trunk);
    const m1 = isSakura ? MAT.sakura1 : MAT.leaf1;
    const m2 = isSakura ? MAT.sakura2 : MAT.leaf2;
    const m3 = isSakura ? MAT.sakura3 : MAT.leaf3;
    const p1 = new THREE.Mesh(GEO.puffLg, m1); p1.position.set(0, 2.95, 0);
    const p2 = new THREE.Mesh(GEO.puffMd, m2); p2.position.set(0.85, 2.55, 0.45);
    const p3 = new THREE.Mesh(GEO.puffMd, m3); p3.position.set(-0.82, 2.6, -0.35);
    const p4 = new THREE.Mesh(GEO.puffSm, m2); p4.position.set(0.1, 3.85, -0.2);
    g.add(p1, p2, p3, p4);
    g.userData.propKind = 'tree';
    return g;
  }

  function makeFlowerCluster(x, z, seed) {
    if (staticBatch) {
      staticBatch.flowers.push({ x, z, seed });
      logBandProp('flower', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const bush = new THREE.Mesh(GEO.bush, seed % 2 === 0 ? MAT.leaf1 : MAT.leaf2);
    bush.position.y = 0.25;
    bush.scale.set(1.3, 0.65, 1.2);
    g.add(bush);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + seed;
      const fl = new THREE.Mesh(GEO.flowerHead, MAT.flowers[(seed + i) % MAT.flowers.length]);
      fl.position.set(Math.cos(ang) * 0.45, 0.42 + (i % 2) * 0.08, Math.sin(ang) * 0.45);
      g.add(fl);
    }
    g.userData.propKind = 'flower';
    return g;
  }

  function makePlanterBox(x, z, yaw, seed) {
    registerStreetProp('planter', x, z, yaw);
    addPropCollider({ type: 'box', x, z, w: 2.3, d: 0.95, yaw: yaw || 0, label: 'planter' });
    if (staticBatch) {
      staticBatch.planters.push({ x, z, yaw: yaw || 0, seed: seed || 0 });
      logBandProp('planter', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(1.35, 0.48));
    const box = new THREE.Mesh(GEO.planterBox, MAT.brick);
    Toon.addOutline(box, 1.04, 0x3b2f2f);
    box.position.y = 0.29;
    const soil = new THREE.Mesh(GEO.planterSoil, MAT.soil);
    soil.position.y = 0.56;
    g.add(box, soil);
    for (let i = -1; i <= 1; i++) {
      const b = new THREE.Mesh(GEO.bush, (seed + i) % 2 === 0 ? MAT.leaf1 : MAT.leaf2);
      b.scale.set(0.82, 0.68, 0.72);
      b.position.set(i * 0.68, 0.78, 0);
      g.add(b);
      const fl = new THREE.Mesh(GEO.flowerHead, MAT.flowers[(seed + i + 4) % MAT.flowers.length]);
      fl.position.set(i * 0.68 + 0.14, 1.05, 0.12);
      g.add(fl);
    }
    g.userData.propKind = 'planter';
    return g;
  }

  function makePostbox(x, z, yaw) {
    registerStreetProp('postbox', x, z, yaw);
    addPropCollider({ type: 'circle', x, z, r: 0.36, label: 'postbox' });
    if (staticBatch) {
      staticBatch.postboxes.push({ x, z, yaw: yaw || 0 });
      logBandProp('postbox', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(0.55, 0.65));
    const body = new THREE.Mesh(GEO.postBody, MAT.postRed);
    Toon.addOutline(body, 1.07, 0x3b2f2f);
    body.position.y = 0.72;
    const cap = new THREE.Mesh(GEO.postCap, MAT.postRed);
    cap.position.y = 1.42;
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.04), MAT.white);
    slot.position.set(0, 1.15, 0.24);
    g.add(body, cap, slot);
    g.userData.propKind = 'postbox';
    return g;
  }

  function makeStreetLamp(x, z, yaw, bannerIdx) {
    addPropCollider({ type: 'circle', x, z, r: 0.3, label: 'street lamp' });
    if (staticBatch) {
      staticBatch.lamps.push({ x, z, yaw: yaw || 0, bannerIdx });
      logBandProp('lamp', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(0.6, 0.5));
    const base = new THREE.Mesh(GEO.lampBase, MAT.iron);
    base.position.y = 0.22;
    const pole = new THREE.Mesh(GEO.lampPole, MAT.iron);
    pole.position.y = 2.4;
    const arm = new THREE.Mesh(GEO.lampArm, MAT.iron);
    arm.position.set(0, 4.68, 0.42);
    const shade = new THREE.Mesh(GEO.lampShade, MAT.iron);
    shade.position.set(0, 4.55, 0.85);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    lampGlowMats.push(glowMat);
    const globe = new THREE.Mesh(GEO.lampGlobe, glowMat);
    globe.position.set(0, 4.35, 0.85);
    if (bannerIdx !== undefined && bannerIdx >= 0) {
      const flag = new THREE.Mesh(GEO.lampFlag, MAT.banners[bannerIdx % MAT.banners.length]);
      flag.position.set(0, 3.45, 0.34);
      flag.rotation.y = Math.PI / 2;
      g.add(flag);
    }
    const poolMat = new THREE.MeshBasicMaterial({
      map: getLampPoolTexture(),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    lampPoolMats.push(poolMat);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.07, 0.5);
    g.add(base, pole, arm, shade, globe, pool);
    g.userData.propKind = 'lamp';
    return g;
  }

  function makeTrafficLight(x, z, yaw, phaseOffset, isScramble) {
    addPropCollider({ type: 'circle', x, z, r: 0.3, label: 'traffic light' });
    if (staticBatch) {
      staticBatch.traffic.push({ x, z, yaw: yaw || 0, phase: phaseOffset || 0, isScramble: !!isScramble });
      logBandProp('traffic', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(0.6, 0.55));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 5.6, 8), MAT.iron);
    pole.position.y = 2.8;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 2.5), MAT.iron);
    arm.position.set(0, 5.25, 1.18);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 1.52), MAT.iron);
    box.position.set(0, 5.15, 1.75);
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const yelMat = new THREE.MeshBasicMaterial({ color: 0x52525b });
    const grnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const pedRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const pedGrnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const lensGeo = new THREE.SphereGeometry(0.135, 8, 6);
    const lRed = new THREE.Mesh(lensGeo, redMat); lRed.position.set(0.18, 5.15, 1.28);
    const lYel = new THREE.Mesh(lensGeo, yelMat); lYel.position.set(0.18, 5.15, 1.75);
    const lGrn = new THREE.Mesh(lensGeo, grnMat); lGrn.position.set(0.18, 5.15, 2.22);
    const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.82, 0.30), MAT.iron);
    pedBox.position.set(0, 3.12, 0.24);
    const pedRedLamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.06), pedRedMat);
    pedRedLamp.position.set(0, 3.30, 0.39);
    const pedGrnLamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.06), pedGrnMat);
    pedGrnLamp.position.set(0, 2.94, 0.39);
    g.add(pole, arm, box, lRed, lYel, lGrn, pedBox, pedRedLamp, pedGrnLamp);
    if (isScramble) {
      const placard = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.36, 1.38),
        new THREE.MeshBasicMaterial({ map: getScramblePlacardTexture() })
      );
      placard.position.set(0.06, 4.56, 1.72);
      g.add(placard);
    }
    trafficSignals.push({ redMat, yelMat, grnMat, pedRedMat, pedGrnMat, phase: phaseOffset || 0, isScramble: !!isScramble });
    g.userData.propKind = 'traffic';
    return g;
  }

  function makeGuardrail(x, z, yaw) {
    addPropCollider({ type: 'box', x, z, w: 3.2, d: 0.22, yaw: yaw || 0, label: 'guardrail' });
    if (staticBatch) {
      staticBatch.guardrails.push({ x, z, yaw: yaw || 0 });
      logBandProp('guardrail', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    const topRail = new THREE.Mesh(GEO.guardRail, MAT.guardWhite); topRail.position.y = 0.78;
    const midRail = new THREE.Mesh(GEO.guardRail, MAT.guardWhite); midRail.position.y = 0.44;
    for (const px of [-1.45, 0, 1.45]) {
      const p = new THREE.Mesh(GEO.guardPost, MAT.guardWhite); p.position.set(px, 0.41, 0); g.add(p);
    }
    g.add(topRail, midRail);
    g.userData.propKind = 'guardrail';
    return g;
  }

  function makeCozyVendingMachine(x, z, yaw, colorHex) {
    registerStreetProp('vending', x, z, yaw);
    const [vx, vz] = localOffset(x, z, yaw, 0.3, 0);
    addPropCollider({ type: 'box', x: vx, z: vz, w: 1.95, d: 0.85, yaw: yaw || 0, label: 'vending machine' });
    if (staticBatch) {
      staticBatch.vendings.push({ x, z, yaw: yaw || 0, colorHex: colorHex || 0xff6b6b });
      logBandProp('vending', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(1.05, 0.65));
    const body = new THREE.Mesh(GEO.vendBody, Toon.toonMat(colorHex || 0xff6b6b));
    Toon.addOutline(body, 1.05, 0x3b2f2f);
    body.position.y = 1.05;
    const glass = new THREE.Mesh(GEO.vendGlass, new THREE.MeshBasicMaterial({ map: getVendingTexture() }));
    glass.position.set(0, 1.32, 0.405);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.05), MAT.iron);
    slot.position.set(0, 0.42, 0.405);
    const bin = new THREE.Mesh(GEO.binBody, MAT.white);
    Toon.addOutline(bin, 1.06, 0x3b2f2f);
    bin.position.set(0.88, 0.46, 0.05);
    const binLid = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.14, 0.50), Toon.toonMat(0x0ea5e9));
    binLid.position.set(0.88, 0.96, 0.05);
    g.add(body, glass, slot, bin, binLid);
    g.userData.propKind = 'vending';
    return g;
  }

  // Cycle 13: street furniture that answers back. kind drives the
  // interaction in game.js (vending/postbox/bike/bus/planter).
  const STREET_PROP_LABELS = {
    vending: { jpLabel: '自販機', subLabel: '자동판매기에서 음료 사기' },
    postbox: { jpLabel: '郵便', subLabel: '우체통 편지 확인' },
    bike: { jpLabel: '自転車', subLabel: '자전거 벨 울리기' },
    bus: { jpLabel: 'バス停', subLabel: '버스 시간표 · 명소 안내' },
    planter: { jpLabel: '花', subLabel: '꽃 향기 맡기' }
  };
  // Street props are solid (cycle 29): makers register a prop-scope
  // collider so the player cannot walk through vending machines, trees,
  // benches etc. Prop scope never blocks vehicles or pedestrian routes.
  function addPropCollider(spec) {
    if (window.ShibuyaMap && window.ShibuyaMap.addStaticCollider) {
      window.ShibuyaMap.addStaticCollider(Object.assign({}, spec, { group: 'props', scope: 'prop' }));
    }
  }
  function localOffset(x, z, yaw, lx, lz) {
    const cos = Math.cos(yaw || 0), sin = Math.sin(yaw || 0);
    return [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
  }

  function registerStreetProp(kind, x, z, yaw) {
    const meta = STREET_PROP_LABELS[kind] || { jpLabel: '調べる', subLabel: '살펴보기' };
    streetProps.push({
      id: 'prop_' + kind + '_' + streetProps.length,
      kind, x, z, yaw: yaw || 0,
      jpLabel: meta.jpLabel, subLabel: meta.subLabel
    });
  }

  function registerSeat(x, z, yaw, label) {
    seats.push({
      id: 'seat_' + seats.length,
      x,
      z,
      yaw: yaw || 0,
      label: label || '벤치에 앉기'
    });
  }

  function makeParkBench(x, z, yaw) {
    registerSeat(x, z, yaw, '벤치에 앉기');
    addPropCollider({ type: 'box', x, z, w: 1.9, d: 0.6, yaw: yaw || 0, label: 'bench' });
    if (staticBatch) {
      staticBatch.benches.push({ x, z, yaw: yaw || 0 });
      logBandProp('bench', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(1.1, 0.55));
    const seat = new THREE.Mesh(GEO.benchSeat, MAT.wood);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(GEO.benchBack, MAT.wood);
    back.position.set(0, 0.78, -0.24);
    const l1 = new THREE.Mesh(GEO.benchLeg, MAT.iron);
    l1.position.set(-0.75, 0.24, 0);
    const l2 = l1.clone(); l2.position.x = 0.75;
    g.add(seat, back, l1, l2);
    g.userData.propKind = 'bench';
    return g;
  }

  function makeCafeParasol(x, z, colorHex) {
    for (const sx of [-0.92, 0.92]) {
      registerSeat(x + sx, z, sx > 0 ? -Math.PI / 2 : Math.PI / 2, '카페 의자에 앉기');
      addPropCollider({ type: 'circle', x: x + sx, z, r: 0.3, label: 'cafe chair' });
    }
    addPropCollider({ type: 'circle', x, z, r: 0.72, label: 'cafe table' });
    if (staticBatch) {
      staticBatch.parasols.push({ x, z, colorHex: colorHex || 0xd98aa0 });
      logBandProp('parasol', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.add(Toon.makeContactShadow(1.5, 0.55));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.45, 8), MAT.wood);
    pole.position.y = 1.22;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 12), MAT.white);
    Toon.addOutline(table, 1.04, 0x3b2f2f);
    table.position.y = 0.78;
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.62, 10), Toon.toonMat(colorHex || 0xd98aa0));
    Toon.addOutline(umb, 1.03, 0x3b2f2f);
    umb.position.y = 2.48;
    g.add(pole, table, umb);
    for (const sx of [-0.92, 0.92]) {
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.46, 8), MAT.wood);
      ch.position.set(sx, 0.23, 0);
      g.add(ch);
    }
    g.userData.propKind = 'parasol';
    return g;
  }

  function makeBusShelter(x, z, yaw) {
    const cosY = Math.cos(yaw || 0), sinY = Math.sin(yaw || 0);
    registerSeat(x - 0.2 * cosY - 0.25 * sinY, z + 0.2 * sinY - 0.25 * cosY, yaw, '정류장 벤치에 앉기');
    registerStreetProp('bus', x + 2.15 * cosY + 0.25 * sinY, z - 2.15 * sinY + 0.25 * cosY, yaw);
    const [bgx, bgz] = localOffset(x, z, yaw, 0, -0.64);
    addPropCollider({ type: 'box', x: bgx, z: bgz, w: 3.5, d: 0.22, yaw: yaw || 0, label: 'bus shelter glass' });
    const [bbx, bbz] = localOffset(x, z, yaw, -0.2, -0.25);
    addPropCollider({ type: 'box', x: bbx, z: bbz, w: 2.4, d: 0.46, yaw: yaw || 0, label: 'bus shelter bench' });
    const [bpx, bpz] = localOffset(x, z, yaw, 2.15, 0.25);
    addPropCollider({ type: 'circle', x: bpx, z: bpz, r: 0.22, label: 'bus sign pole' });
    if (staticBatch) {
      staticBatch.buses.push({ x, z, yaw: yaw || 0 });
      logBandProp('bus', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.userData.propKind = 'bus';
    return g;
  }

  function makeBikeRack(x, z, yaw) {
    registerStreetProp('bike', x, z, yaw);
    addPropCollider({ type: 'box', x, z, w: 2.5, d: 0.95, yaw: yaw || 0, label: 'bike rack' });
    if (staticBatch) {
      staticBatch.bikes.push({ x, z, yaw: yaw || 0 });
      logBandProp('bike', x, z);
      return null;
    }
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.75), MAT.ironLight);
    base.position.y = 0.04;
    g.add(base);
    const bikeCols = [0xef4444, 0x38bdf8, 0xf59e0b];
    const whGeo = new THREE.TorusGeometry(0.28, 0.04, 6, 12);
    for (let i = 0; i < 3; i++) {
      const bx = -0.8 + i * 0.8;
      const bMat = Toon.toonMat(bikeCols[i]);
      const w1 = new THREE.Mesh(whGeo, MAT.iron); w1.rotation.y = Math.PI / 2; w1.position.set(bx, 0.3, -0.45);
      const w2 = w1.clone(); w2.position.z = 0.45;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.92), bMat); frame.position.set(bx, 0.58, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.06), MAT.iron); bar.position.set(bx, 0.92, 0.35);
      g.add(w1, w2, frame, bar);
    }
    g.userData.propKind = 'bike';
    return g;
  }

  function makeCenterGaiArch(x, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    // Batched multi-layered Shibuya Center Gai entrance arch (3 draw calls instead of 14!)
    const solid = createPropGeoBuilder();
    for (const sx of [-3.6, 3.6]) {
      solid.setColor(0x64748b);
      solid.cyl(sx, 0.36, 0, 0.32, 0.36, 0.72, 8);
      solid.setColor(0xc94f42);
      solid.cyl(sx, 3.05, 0, 0.22, 0.26, 5.7, 8);
      solid.setColor(0xffd166);
      solid.cyl(sx, 4.35, 0, 0.29, 0.29, 0.28, 8);
    }
    solid.setColor(0x334155);
    solid.box(0, 4.62, 0, 8.1, 0.32, 0.62);
    solid.setColor(0xc94f42);
    solid.box(0, 6.48, 0, 8.2, 0.26, 0.58);
    solid.setColor(0xffd166);
    solid.box(0, 4.44, 0, 6.8, 0.14, 0.22);
    const frameMesh = new THREE.Mesh(
      solid.toGeometry(),
      new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: Toon.getToonGradient() })
    );
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(7.9, 1.78, 0.46),
      new THREE.MeshBasicMaterial({ map: getCenterGaiArchTexture() })
    );
    sign.position.set(0, 5.55, 0);
    const crest = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.82, 0.36),
      new THREE.MeshBasicMaterial({ map: getCenterGaiCrestTexture() })
    );
    crest.position.set(0, 6.96, 0);
    g.add(frameMesh, sign, crest);
    g.userData.propKind = 'arch';
    for (const sx of [-3.6, 3.6]) {
      const [ax, az] = localOffset(x, z, yaw, sx, 0);
      addPropCollider({ type: 'circle', x: ax, z: az, r: 0.36, label: 'centergai arch pillar' });
    }
    return g;
  }

  // Flush all queued static repeated street props into InstancedMeshes (~45 draw calls instead of ~3,400!)
  function flushStaticBatch(group) {
    if (!staticBatch) return;
    const b = staticBatch;
    staticBatch = null;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const whiteToon = Toon.toonMat(0xffffff);
    const whiteBasic = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    const shadowMat = Toon.makeContactShadow(1, 0.58).material;

    const addInst = (geo, mat, items, applyFn, withColor) => {
      if (!items.length) return null;
      const inst = new THREE.InstancedMesh(geo, mat, items.length);
      for (let i = 0; i < items.length; i++) {
        applyFn(items[i], i, dummy, col);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        if (withColor) inst.setColorAt(i, col);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (withColor && inst.instanceColor) inst.instanceColor.needsUpdate = true;
      group.add(inst);
      return inst;
    };

    const placeLocal = (x, z, yaw, lx, ly, lz, rx, ry, rz, sx, sy, sz) => {
      const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
      dummy.position.set(x + lx * c + lz * s, ly, z - lx * s + lz * c);
      dummy.rotation.set(rx || 0, (yaw || 0) + (ry || 0), rz || 0);
      dummy.scale.set(sx !== undefined ? sx : 1, sy !== undefined ? sy : 1, sz !== undefined ? sz : 1);
    };

    // Cycle 339: solid-color box parts across prop categories share
    // one unit-box pool with per-instance color instead of one
    // InstancedMesh per part size (tree curb/dirt, planter box/soil,
    // bench seat/back/legs, guard rail, postbox body/cap/slot:
    // 11 pools -> 1). Dimensions/colors/positions unchanged.
    const unitBoxes = [];
    const queueBox = (x, z, yaw, lx, ly, lz, sx, sy, sz, hex) => {
      unitBoxes.push({ x, z, yaw: yaw || 0, lx, ly, lz, sx, sy, sz, hex });
    };

    // 1) Trees (curb, dirt, trunk, shadow, 3 foliage tiers -> 7 draw calls for ALL ~117 trees!)
    if (b.trees.length) {
      addInst(shadowGeo, shadowMat, b.trees, (t) => {
        placeLocal(t.x, t.z, 0, 0, 0.04, 0, -Math.PI / 2, 0, 0, 3.5 * t.s, 3.5 * t.s, 1);
      });
      for (const t of b.trees) {
        queueBox(t.x, t.z, 0, 0, 0.08 * t.s, 0, 1.15 * t.s, 0.16 * t.s, 1.15 * t.s, 0xc88a65);
        queueBox(t.x, t.z, 0, 0, 0.09 * t.s, 0, 0.92 * t.s, 0.18 * t.s, 0.92 * t.s, 0x5c4033);
      }
      addInst(GEO.trunk, MAT.trunk, b.trees, (t) => {
        placeLocal(t.x, t.z, 0, 0, 1.18 * t.s, 0, 0, 0, 0, t.s, t.s, t.s);
      });
      addInst(GEO.puffLg, whiteToon, b.trees, (t) => {
        placeLocal(t.x, t.z, 0, 0, 2.95 * t.s, 0, 0, 0, 0, t.s, t.s, t.s);
        col.setHex(t.isSakura ? 0xe8a7b8 : 0x7fb98e);
      }, true);
      const mdEntries = [];
      for (const t of b.trees) {
        mdEntries.push({ x: t.x, z: t.z, s: t.s, ox: 0.85, oy: 2.55, oz: 0.45, hex: t.isSakura ? 0xf3c6c0 : 0xa8d5b5 });
        mdEntries.push({ x: t.x, z: t.z, s: t.s, ox: -0.82, oy: 2.6, oz: -0.35, hex: t.isSakura ? 0xd98aa0 : 0x5f9e6e });
      }
      addInst(GEO.puffMd, whiteToon, mdEntries, (m) => {
        placeLocal(m.x, m.z, 0, m.ox * m.s, m.oy * m.s, m.oz * m.s, 0, 0, 0, m.s, m.s, m.s);
        col.setHex(m.hex);
      }, true);
      addInst(GEO.puffSm, whiteToon, b.trees, (t) => {
        placeLocal(t.x, t.z, 0, 0.1 * t.s, 3.85 * t.s, -0.2 * t.s, 0, 0, 0, t.s, t.s, t.s);
        col.setHex(t.isSakura ? 0xf3c6c0 : 0xa8d5b5);
      }, true);
    }

    // 2) Flower clusters + Planter bushes & blooms combined (2 draw calls for ALL bushes + blooms!)
    const flowerHexes = [0xd98aa0, 0xffd166, 0xffffff, 0xc8b6ff, 0x90e0ef];
    const allBushes = [];
    const allHeads = [];
    for (const f of b.flowers) {
      allBushes.push({ x: f.x, z: f.z, yaw: 0, lx: 0, ly: 0.25, lz: 0, sx: 1.3, sy: 0.65, sz: 1.2, hex: f.seed % 2 === 0 ? 0x7fb98e : 0xa8d5b5 });
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + f.seed;
        allHeads.push({ x: f.x, z: f.z, yaw: 0, lx: Math.cos(ang) * 0.45, ly: 0.42 + (i % 2) * 0.08, lz: Math.sin(ang) * 0.45, hex: flowerHexes[(f.seed + i) % flowerHexes.length] });
      }
    }
    for (const p of b.planters) {
      for (let i = -1; i <= 1; i++) {
        allBushes.push({ x: p.x, z: p.z, yaw: p.yaw, lx: i * 0.68, ly: 0.78, lz: 0, sx: 0.82, sy: 0.68, sz: 0.72, hex: (p.seed + i) % 2 === 0 ? 0x7fb98e : 0xa8d5b5 });
        allHeads.push({ x: p.x, z: p.z, yaw: p.yaw, lx: i * 0.68 + 0.14, ly: 1.05, lz: 0.12, hex: flowerHexes[(p.seed + i + 4) % flowerHexes.length] });
      }
    }
    addInst(GEO.bush, whiteToon, allBushes, (u) => {
      placeLocal(u.x, u.z, u.yaw, u.lx, u.ly, u.lz, 0, 0, 0, u.sx, u.sy, u.sz);
      col.setHex(u.hex);
    }, true);
    addInst(GEO.flowerHead, whiteToon, allHeads, (u) => {
      placeLocal(u.x, u.z, u.yaw, u.lx, u.ly, u.lz);
      col.setHex(u.hex);
    }, true);

    // 3) Planter boxes (unit-box pool)
    for (const p of b.planters) {
      queueBox(p.x, p.z, p.yaw, 0, 0.29, 0, 2.3, 0.58, 0.95, 0xc88a65);
      queueBox(p.x, p.z, p.yaw, 0, 0.56, 0, 2.1, 0.1, 0.76, 0x5c4033);
    }

    // 4) Park benches (unit-box pool)
    for (const p of b.benches) {
      queueBox(p.x, p.z, p.yaw, 0, 0.48, 0, 1.9, 0.12, 0.58, 0xb07d52);
      queueBox(p.x, p.z, p.yaw, 0, 0.78, -0.24, 1.9, 0.45, 0.1, 0xb07d52);
      queueBox(p.x, p.z, p.yaw, -0.75, 0.24, 0, 0.1, 0.45, 0.48, 0x334155);
      queueBox(p.x, p.z, p.yaw, 0.75, 0.24, 0, 0.1, 0.45, 0.48, 0x334155);
    }

    // 5) Guardrails (rails + posts -> 2 draw calls!)
    if (b.guardrails.length) {
      const rails = [], posts = [];
      for (const g of b.guardrails) {
        rails.push({ x: g.x, z: g.z, yaw: g.yaw, ly: 0.78 }, { x: g.x, z: g.z, yaw: g.yaw, ly: 0.44 });
        for (const px of [-1.45, 0, 1.45]) posts.push({ x: g.x, z: g.z, yaw: g.yaw, lx: px });
      }
      for (const r of rails) queueBox(r.x, r.z, r.yaw, 0, r.ly, 0, 3.2, 0.08, 0.08, 0xf8fafc);
      addInst(GEO.guardPost, MAT.guardWhite, posts, (p) => { placeLocal(p.x, p.z, p.yaw, p.lx, 0.41, 0); });
    }

    // 6) Postboxes (body, cap, slot -> 3 draw calls!)
    for (const p of b.postboxes) {
      queueBox(p.x, p.z, p.yaw, 0, 0.72, 0, 0.55, 1.3, 0.45, 0xc94f42);
      queueBox(p.x, p.z, p.yaw, 0, 1.42, 0, 0.64, 0.16, 0.54, 0xc94f42);
      queueBox(p.x, p.z, p.yaw, 0, 1.15, 0.24, 0.32, 0.06, 0.04, 0xfffdf7);
    }

    // 7) Vending machines + recycle bins (5 draw calls!)
    if (b.vendings.length) {
      addInst(GEO.vendBody, whiteToon, b.vendings, (v) => {
        placeLocal(v.x, v.z, v.yaw, 0, 1.05, 0);
        col.setHex(v.colorHex);
      }, true);
      addInst(GEO.vendGlass, new THREE.MeshBasicMaterial({ map: getVendingTexture() }), b.vendings, (v) => {
        placeLocal(v.x, v.z, v.yaw, 0, 1.32, 0.405);
      });
      addInst(new THREE.BoxGeometry(0.75, 0.28, 0.05), MAT.iron, b.vendings, (v) => {
        placeLocal(v.x, v.z, v.yaw, 0, 0.42, 0.405);
      });
      addInst(GEO.binBody, MAT.white, b.vendings, (v) => {
        placeLocal(v.x, v.z, v.yaw, 0.88, 0.46, 0.05);
      });
      addInst(new THREE.BoxGeometry(0.50, 0.14, 0.50), Toon.toonMat(0x0ea5e9), b.vendings, (v) => {
        placeLocal(v.x, v.z, v.yaw, 0.88, 0.96, 0.05);
      });
    }

    // 8) Bike racks (base, wheels, frames, bars -> 4 draw calls!)
    if (b.bikes.length) {
      const bikeCols = [0xef4444, 0x38bdf8, 0xf59e0b];
      const whs = [], frms = [], bars = [];
      for (const rk of b.bikes) {
        for (let i = 0; i < 3; i++) {
          const bx = -0.8 + i * 0.8;
          whs.push({ x: rk.x, z: rk.z, yaw: rk.yaw, lx: bx, lz: -0.45 }, { x: rk.x, z: rk.z, yaw: rk.yaw, lx: bx, lz: 0.45 });
          frms.push({ x: rk.x, z: rk.z, yaw: rk.yaw, lx: bx, hex: bikeCols[i] });
          bars.push({ x: rk.x, z: rk.z, yaw: rk.yaw, lx: bx });
        }
      }
      addInst(new THREE.BoxGeometry(2.5, 0.08, 0.75), MAT.ironLight, b.bikes, (rk) => { placeLocal(rk.x, rk.z, rk.yaw, 0, 0.04, 0); });
      addInst(new THREE.TorusGeometry(0.28, 0.04, 6, 12), MAT.iron, whs, (w) => { placeLocal(w.x, w.z, w.yaw, w.lx, 0.3, w.lz, 0, Math.PI / 2, 0); });
      addInst(new THREE.BoxGeometry(0.08, 0.42, 0.92), whiteToon, frms, (f) => {
        placeLocal(f.x, f.z, f.yaw, f.lx, 0.58, 0);
        col.setHex(f.hex);
      }, true);
      addInst(new THREE.BoxGeometry(0.45, 0.06, 0.06), MAT.iron, bars, (br) => { placeLocal(br.x, br.z, br.yaw, br.lx, 0.92, 0.35); });
    }

    // 9) Cafe parasols (pole, table, umbrella, chairs -> 4 draw calls!)
    if (b.parasols.length) {
      addInst(new THREE.CylinderGeometry(0.05, 0.06, 2.45, 8), MAT.wood, b.parasols, (p) => { placeLocal(p.x, p.z, 0, 0, 1.22, 0); });
      addInst(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 12), MAT.white, b.parasols, (p) => { placeLocal(p.x, p.z, 0, 0, 0.78, 0); });
      addInst(new THREE.ConeGeometry(1.55, 0.62, 10), whiteToon, b.parasols, (p) => {
        placeLocal(p.x, p.z, 0, 0, 2.48, 0);
        col.setHex(p.colorHex);
      }, true);
      const chairs = [];
      for (const p of b.parasols) {
        chairs.push({ x: p.x - 0.92, z: p.z }, { x: p.x + 0.92, z: p.z });
      }
      addInst(new THREE.CylinderGeometry(0.26, 0.22, 0.46, 8), MAT.wood, chairs, (c) => { placeLocal(c.x, c.z, 0, 0, 0.23, 0); });
    }

    // 10) Street lamps (base, pole, arm, shade, shared glowMat globe, shared poolMat pool, banner flags -> 7 draw calls!)
    if (b.lamps.length) {
      const sharedGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
      lampGlowMats.push(sharedGlowMat);
      const sharedPoolMat = new THREE.MeshBasicMaterial({
        map: getLampPoolTexture(),
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      lampPoolMats.push(sharedPoolMat);
      addInst(GEO.lampBase, MAT.iron, b.lamps, (l) => { placeLocal(l.x, l.z, l.yaw, 0, 0.22, 0); });
      addInst(GEO.lampPole, MAT.iron, b.lamps, (l) => { placeLocal(l.x, l.z, l.yaw, 0, 2.4, 0); });
      addInst(GEO.lampArm, MAT.iron, b.lamps, (l) => { placeLocal(l.x, l.z, l.yaw, 0, 4.68, 0.42); });
      addInst(GEO.lampShade, MAT.iron, b.lamps, (l) => { placeLocal(l.x, l.z, l.yaw, 0, 4.55, 0.85); });
      addInst(GEO.lampGlobe, sharedGlowMat, b.lamps, (l) => { placeLocal(l.x, l.z, l.yaw, 0, 4.35, 0.85); });
      addInst(new THREE.PlaneGeometry(10.5, 10.5), sharedPoolMat, b.lamps, (l) => {
        placeLocal(l.x, l.z, l.yaw, 0, 0.07, 0.5, -Math.PI / 2, 0, 0);
      });
      const bannerHexes = [0xd96c75, 0x38bdf8, 0xf59e0b, 0x5f9e6e];
      const flagged = b.lamps.filter((l) => l.bannerIdx !== undefined && l.bannerIdx >= 0);
      addInst(GEO.lampFlag, whiteBasic, flagged, (l) => {
        placeLocal(l.x, l.z, l.yaw, 0, 3.45, 0.34, 0, Math.PI / 2, 0);
        col.setHex(bannerHexes[l.bannerIdx % bannerHexes.length]);
      }, true);
    }

    // 11) Traffic lights (batched poles/housings + 4 shared phase-group signal materials!)
    if (b.traffic.length) {
      addInst(new THREE.CylinderGeometry(0.1, 0.13, 5.6, 7), MAT.iron, b.traffic, (t) => { placeLocal(t.x, t.z, t.yaw, 0, 2.8, 0); });
      addInst(new THREE.BoxGeometry(0.11, 0.11, 2.5), MAT.iron, b.traffic, (t) => { placeLocal(t.x, t.z, t.yaw, 0, 5.25, 1.18); });
      addInst(new THREE.BoxGeometry(0.38, 0.56, 1.52), MAT.iron, b.traffic, (t) => { placeLocal(t.x, t.z, t.yaw, 0, 5.15, 1.75); });
      addInst(new THREE.BoxGeometry(0.34, 0.82, 0.30), MAT.iron, b.traffic, (t) => { placeLocal(t.x, t.z, t.yaw, 0, 3.12, 0.24); });
      const scrambleList = b.traffic.filter((t) => t.isScramble);
      if (scrambleList.length) {
        addInst(new THREE.BoxGeometry(0.08, 0.36, 1.38), new THREE.MeshBasicMaterial({ map: getScramblePlacardTexture() }), scrambleList, (t) => {
          placeLocal(t.x, t.z, t.yaw, 0.06, 4.56, 1.72);
        });
      }
      const lensGeo = new THREE.SphereGeometry(0.135, 6, 5);
      const pedLampGeo = new THREE.BoxGeometry(0.22, 0.24, 0.06);
      const buckets = new Map();
      for (const t of b.traffic) {
        const key = (t.isScramble ? 'S' : 'R') + (t.phase ? '1' : '0');
        if (!buckets.has(key)) buckets.set(key, { isScramble: t.isScramble, phase: t.phase ? 1 : 0, items: [] });
        buckets.get(key).items.push(t);
      }
      let sharedScramblePedRed = null;
      let sharedScramblePedGrn = null;
      for (const bk of buckets.values()) {
        const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        const yelMat = new THREE.MeshBasicMaterial({ color: 0x52525b });
        const grnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        let pedRedMat, pedGrnMat;
        if (bk.isScramble) {
          if (!sharedScramblePedRed) sharedScramblePedRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
          if (!sharedScramblePedGrn) sharedScramblePedGrn = new THREE.MeshBasicMaterial({ color: 0x22c55e });
          pedRedMat = sharedScramblePedRed;
          pedGrnMat = sharedScramblePedGrn;
        } else {
          pedRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
          pedGrnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        }
        addInst(lensGeo, redMat, bk.items, (t) => { placeLocal(t.x, t.z, t.yaw, 0.18, 5.15, 1.28); });
        addInst(lensGeo, yelMat, bk.items, (t) => { placeLocal(t.x, t.z, t.yaw, 0.18, 5.15, 1.75); });
        addInst(lensGeo, grnMat, bk.items, (t) => { placeLocal(t.x, t.z, t.yaw, 0.18, 5.15, 2.22); });
        if (!bk.isScramble) {
          addInst(pedLampGeo, pedRedMat, bk.items, (t) => { placeLocal(t.x, t.z, t.yaw, 0, 3.30, 0.39); });
          addInst(pedLampGeo, pedGrnMat, bk.items, (t) => { placeLocal(t.x, t.z, t.yaw, 0, 2.94, 0.39); });
        }
        trafficSignals.push({ redMat, yelMat, grnMat, pedRedMat, pedGrnMat, phase: bk.phase, isScramble: bk.isScramble });
      }
      if (scrambleList.length && sharedScramblePedRed && sharedScramblePedGrn) {
        addInst(pedLampGeo, sharedScramblePedRed, scrambleList, (t) => { placeLocal(t.x, t.z, t.yaw, 0, 3.30, 0.39); });
        addInst(pedLampGeo, sharedScramblePedGrn, scrambleList, (t) => { placeLocal(t.x, t.z, t.yaw, 0, 2.94, 0.39); });
      }
    }

    // 12) Bus shelters (6 draw calls total for all shelters!)
    if (b.buses.length) {
      addInst(new THREE.BoxGeometry(3.8, 0.16, 1.55), Toon.toonMat(0x0284c7), b.buses, (bs) => { placeLocal(bs.x, bs.z, bs.yaw, 0, 2.55, 0); });
      addInst(new THREE.BoxGeometry(3.5, 2.1, 0.08), new THREE.MeshToonMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65, gradientMap: Toon.getToonGradient() }), b.buses, (bs) => { placeLocal(bs.x, bs.z, bs.yaw, 0, 1.32, -0.64); });
      const bPoles = [];
      for (const bs of b.buses) bPoles.push({ x: bs.x, z: bs.z, yaw: bs.yaw, lx: -1.72 }, { x: bs.x, z: bs.z, yaw: bs.yaw, lx: 1.72 });
      addInst(new THREE.CylinderGeometry(0.07, 0.07, 2.5, 7), MAT.iron, bPoles, (p) => { placeLocal(p.x, p.z, p.yaw, p.lx, 1.25, -0.62); });
      addInst(new THREE.BoxGeometry(2.4, 0.12, 0.46), MAT.wood, b.buses, (bs) => { placeLocal(bs.x, bs.z, bs.yaw, -0.2, 0.52, -0.25); });
      addInst(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 7), MAT.white, b.buses, (bs) => { placeLocal(bs.x, bs.z, bs.yaw, 2.15, 1.18, 0.25); });
      addInst(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), new THREE.MeshBasicMaterial({ map: getBusSignTexture() }), b.buses, (bs) => { placeLocal(bs.x, bs.z, bs.yaw, 2.15, 2.25, 0.25, Math.PI / 2, 0, 0); });
    }

    // Flush the shared unit-box pool (cycle 339).
    addInst(new THREE.BoxGeometry(1, 1, 1), whiteToon, unitBoxes, (u) => {
      placeLocal(u.x, u.z, u.yaw, u.lx, u.ly, u.lz, 0, 0, 0, u.sx, u.sy, u.sz);
      col.setHex(u.hex);
    }, true);

    return b.bandLog;
  }

  function makeBirdMesh(species) {
    const isPigeon = species === 'pigeon';
    const g = new THREE.Group();
    const scale = isPigeon ? 1.25 : 0.88;
    g.scale.setScalar(scale);

    const bodyMat = isPigeon ? MAT.pigeonGray : MAT.sparrowBack;
    const wingMat = isPigeon ? MAT.pigeonDark : MAT.sparrowBack;
    const headMat = isPigeon ? MAT.pigeonDark : MAT.sparrowBack;

    const body = new THREE.Mesh(GEO.birdBody, bodyMat);
    body.scale.set(0.85, 0.78, 1.35);
    g.add(body);

    if (!isPigeon) {
      // Cute cream sparrow belly
      const belly = new THREE.Mesh(GEO.birdBody, MAT.sparrowBelly);
      belly.scale.set(0.75, 0.65, 1.15);
      belly.position.y = -0.05;
      g.add(belly);
    } else {
      // Iridescent teal pigeon neck band
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.08, 7), MAT.pigeonNeck);
      neck.position.set(0, 0.07, 0.16);
      g.add(neck);
    }

    const head = new THREE.Mesh(GEO.birdHead, headMat);
    head.position.set(0, 0.13, 0.21);
    const beak = new THREE.Mesh(GEO.birdBeak, MAT.beak);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.11, 0.35);
    const tail = new THREE.Mesh(GEO.birdTail, wingMat);
    tail.position.set(0, 0.04, -0.27);
    tail.rotation.x = 0.22;
    g.add(head, beak, tail);

    // Articulated wing pivots
    const wingL = new THREE.Group();
    wingL.position.set(-0.12, 0.05, 0.02);
    const wMeshL = new THREE.Mesh(GEO.birdWing, wingMat);
    wMeshL.position.x = -0.15;
    wingL.add(wMeshL);

    const wingR = new THREE.Group();
    wingR.position.set(0.12, 0.05, 0.02);
    const wMeshR = new THREE.Mesh(GEO.birdWing, wingMat);
    wMeshR.position.x = 0.15;
    wingR.add(wMeshR);

    g.add(wingL, wingR);
    return { group: g, wingL, wingR };
  }

  function makeCatMesh(coat) {
    // Coats: 'calico', 'tabby', 'tuxedo', 'black', 'white'
    const g = new THREE.Group();
    g.add(Toon.makeContactShadow(0.42, 0.52));

    const palettes = {
      calico: { body: 0xfff8f0, head: 0xfff8f0, patch1: 0xf59e0b, patch2: 0x2d2424, collar: 0xef4444 },
      tabby:  { body: 0xf4a261, head: 0xf4a261, patch1: 0xe76f51, patch2: 0xfff3d6, collar: 0x38bdf8 },
      tuxedo: { body: 0x1e293b, head: 0x1e293b, patch1: 0xfffdf7, patch2: 0xfffdf7, collar: 0xff5c8a },
      black:  { body: 0x222636, head: 0x222636, patch1: 0x222636, patch2: 0x334155, collar: 0xfbbf24 },
      white:  { body: 0xfffdf7, head: 0xfffdf7, patch1: 0xfde68a, patch2: 0xe8a7b8, collar: 0x22c55e }
    };
    const pal = palettes[coat] || palettes.calico;
    const bodyMat = Toon.toonMat(pal.body);
    const headMat = Toon.toonMat(pal.head);
    const p1Mat = Toon.toonMat(pal.patch1);

    const body = new THREE.Mesh(GEO.catBody, bodyMat);
    Toon.addOutline(body, 1.07, 0x2d2424);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.28, 0);
    g.add(body);

    if (coat === 'calico' || coat === 'tabby') {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 6), p1Mat);
      patch.scale.set(1.1, 0.7, 1.2);
      patch.position.set(0.05, 0.34, -0.05);
      g.add(patch);
    }

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.44, 0.28);
    const head = new THREE.Mesh(GEO.catHead, headMat);
    Toon.addOutline(head, 1.08, 0x2d2424);
    const earL = new THREE.Mesh(GEO.catEar, coat === 'calico' ? p1Mat : headMat);
    earL.position.set(-0.1, 0.16, 0.02);
    earL.rotation.z = 0.22;
    const earR = new THREE.Mesh(GEO.catEar, headMat);
    earR.position.set(0.1, 0.16, 0.02);
    earR.rotation.z = -0.22;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 5), coat === 'black' ? Toon.toonMat(0xfde047) : MAT.darkEye);
    eyeL.position.set(-0.065, 0.03, 0.15);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.065;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 5), MAT.pinkNose);
    nose.position.set(0, -0.01, 0.165);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 6, 12), Toon.toonMat(pal.collar));
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, -0.1, -0.04);
    headGroup.add(head, earL, earR, eyeL, eyeR, nose, collar);
    g.add(headGroup);

    const legCoords = [[-0.09, 0.12, 0.16], [0.09, 0.12, 0.16], [-0.09, 0.12, -0.16], [0.09, 0.12, -0.16]];
    const legs = legCoords.map(([lx, ly, lz]) => {
      const lg = new THREE.Mesh(GEO.catLeg, coat === 'tuxedo' ? MAT.white : bodyMat);
      lg.position.set(lx, ly, lz);
      g.add(lg);
      return lg;
    });

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.32, -0.26);
    const tail = new THREE.Mesh(GEO.catTail, coat === 'calico' ? Toon.toonMat(pal.patch2) : bodyMat);
    tail.position.set(0, 0.16, -0.06);
    tail.rotation.x = -0.45;
    tailPivot.add(tail);
    g.add(tailPivot);

    return { group: g, headGroup, legs, tailPivot };
  }

  function makeMiniVehicle(style) {
    // Merged rigid vehicle body (2 draws & 2 materials per vehicle instead of 11!)
    const g = new THREE.Group();
    const shadow = Toon.makeContactShadow(style === 'bus' ? 2.4 : 1.65, 0.65);
    if (shadow.material && shadow.material.clone) shadow.material = shadow.material.clone();
    g.add(shadow);

    const isBus = style === 'bus';
    const colors = { bus: 0x7fb98e, taxi: 0xffd166, van: 0x90e0ef, pink: 0xe8a7b8 };
    const len = isBus ? 4.8 : 3.0;
    const wid = isBus ? 1.85 : 1.55;
    const h = isBus ? 1.95 : 1.05;

    const b = createPropGeoBuilder();
    b.setColor(colors[style] || 0xffd166);
    b.box(0, 0.35 + h / 2, 0, wid, h, len);
    if (!isBus) {
      b.setColor(0xfffdf7);
      b.box(0, 1.65, -0.1, wid * 0.86, 0.75, len * 0.54);
      if (style === 'taxi') {
        b.setColor(0xff5c8a);
        b.box(0, 2.1, 0.1, 0.45, 0.2, 0.24);
      }
    } else {
      b.setColor(0x8ecae6);
      b.box(0, 1.68, 0.1, wid + 0.05, 0.62, len * 0.84);
    }
    b.setColor(0xfff3b0);
    b.sphere(-wid * 0.32, 0.75, len / 2 + 0.02, 0.14, 0.14, 0.14, 6, 4);
    b.sphere(wid * 0.32, 0.75, len / 2 + 0.02, 0.14, 0.14, 0.14, 6, 4);
    b.setColor(0x334155);
    const wheelOffsets = [[-wid * 0.48, 0.32, len * 0.3], [wid * 0.48, 0.32, len * 0.3], [-wid * 0.48, 0.32, -len * 0.3], [wid * 0.48, 0.32, -len * 0.3]];
    wheelOffsets.forEach(([wx, wy, wz]) => {
      b.cyl(wx, wy, wz, 0.32, 0.32, 0.22, 8, 0, 0, Math.PI / 2);
    });

    const bodyMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      vertexColors: true,
      gradientMap: Toon.getToonGradient()
    });
    g.add(new THREE.Mesh(b.toGeometry(), bodyMat));
    g.userData.isVehicle = true;
    return g;
  }

  function makeStrollingPedestrian(idx) {
    const g = new THREE.Group();
    g.add(Toon.makeContactShadow(0.48, 0.5));
    const pantsMat = idx % 2 === 0 ? MAT.pantsDark : MAT.pantsBlue;
    const outfitMat = MAT.pedOutfits[idx % MAT.pedOutfits.length];
    const hairMat = MAT.pedHairs[idx % MAT.pedHairs.length];

    const legL = new THREE.Mesh(GEO.pedLeg, pantsMat);
    legL.position.set(-0.11, 0.32, 0);
    const legR = new THREE.Mesh(GEO.pedLeg, pantsMat);
    legR.position.set(0.11, 0.32, 0);
    const torso = new THREE.Mesh(GEO.pedTorso, outfitMat);
    Toon.addOutline(torso, 1.06, 0x2d2424);
    torso.position.y = 0.96;
    // Arms (they had none — walking looked like gliding pegs) plus a
    // per-pedestrian habit: phone / coffee / bag / free arm swing.
    const armL = new THREE.Mesh(GEO.pedArm, outfitMat);
    armL.position.set(-0.28, 1.05, 0);
    const armR = new THREE.Mesh(GEO.pedArm, outfitMat);
    armR.position.set(0.28, 1.05, 0);
    const habit = ['swing', 'phone', 'coffee', 'bag', 'swing', 'call'][idx % 6];
    let prop = null;
    if (habit === 'phone' || habit === 'call') {
      prop = new THREE.Mesh(GEO.pedPhone, MAT.dark || Toon.toonMat(0x2d2424));
    } else if (habit === 'coffee') {
      prop = new THREE.Mesh(GEO.pedCup, MAT.white || Toon.toonMat(0xfffdf7));
    } else if (habit === 'bag') {
      prop = new THREE.Mesh(GEO.pedBag, MAT.flowers[idx % MAT.flowers.length]);
      prop.position.set(0.34, 0.72, 0.05);
    }
    if (prop) g.add(prop);
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.54;
    const head = new THREE.Mesh(GEO.pedHead, MAT.skin);
    Toon.addOutline(head, 1.07, 0x2d2424);
    const hair = new THREE.Mesh(GEO.pedHair, hairMat);
    hair.position.y = 0.04;
    headGroup.add(head, hair);
    g.add(legL, legR, torso, armL, armR, headGroup);
    return { group: g, legL, legR, torso, armL, armR, headGroup, habit, prop };
  }

  function makeCloud(x, y, z, scale) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale || 1);
    const offsets = [[0, 0, 0, 4.2], [3.6, -0.5, 0.8, 3.1], [-3.4, -0.4, -0.6, 3.0], [1.4, 1.4, -0.3, 2.7]];
    for (const [ox, oy, oz, r] of offsets) {
      const m = new THREE.Mesh(GEO.puffMd, MAT.cloud);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(r / 1.05);
      g.add(m);
    }
    return g;
  }

  function showSpeechBubble(targetObj, line, offsetY, isCat, owner) {
    if (!bubbleLayer || !line) return null;
    // Cycle 434: never evict a bubble whose voice is being listened to.
    while (activeBubbles.length >= 2) { // cycle 435: at most two bubbles
      const idx = activeBubbles.findIndex((b) => !b.hold);
      if (idx < 0) break;
      const old = activeBubbles.splice(idx, 1)[0];
      if (old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el);
    }
    const el = document.createElement('div');
    const hasAudio = !isCat; // cycle 180: TTS fallback when no MP3
    el.className = 'ped-chat-bubble' + (isCat ? ' cat-bubble' : ' has-listen');
    const spkIco = window.KotobaIcon ? window.KotobaIcon('volume') : '🔊';
    // Cycle 293: furigana on the sentence itself (engine index),
    // consistent with quest/pet dialogue surfaces.
    const Study = window.KotobaStudy;
    // Cycle 457: authored pronunciation wins over the kanji index
    // (index readings are context-bound and can disagree with voice).
    const jpHtml = (line.pronunciation && Study && Study.buildRubyHtml)
      ? Study.buildRubyHtml(line.jp, line.pronunciation, Study.profile.pitchAccentOn)
      : (Study && Study.annotateKanjiHtml)
        ? Study.annotateKanjiHtml(line.jp, Study.profile.pitchAccentOn)
        : line.jp;
    if (hasAudio) {
      el.innerHTML = `
        <div class="ped-bubble-row">
          <div class="ped-bubble-texts">
            <span class="ped-chat-jp">${jpHtml}</span>
            <span class="ped-chat-ko">${line.ko}</span>
          </div>
          <button type="button" class="ped-listen-btn" aria-label="성우 음성 듣기" title="성우 음성 듣기">${spkIco}</button>
        </div>
      `;
    } else {
      el.innerHTML = `<span class="ped-chat-jp">${jpHtml}</span><span class="ped-chat-ko">${line.ko}</span>`;
    }
    el.style.display = 'none';
    bubbleLayer.appendChild(el);
    const entry = { el, target: targetObj, offsetY: offsetY || 2.15, timer: hasAudio ? 4.8 : 3.3, textKey: line.jp, audio: line.audio || null, hold: false, holdT: 0, owner: owner || null };
    if (hasAudio) {
      const playHandler = (e) => {
        e.stopPropagation();
        e.preventDefault();
        // Cycle 434: hold the bubble and stop the ped facing the
        // player until the voice ends (20s cap in the bubble loop).
        entry.hold = true;
        entry.holdT = 0;
        if (owner) owner.listenHold = true;
        const btn = el.querySelector('.ped-listen-btn');
        if (btn) btn.classList.add('playing');
        const release = () => {
          entry.hold = false;
          entry.timer = Math.max(entry.timer, 1.2);
          if (owner) owner.listenHold = false;
          if (btn) btn.classList.remove('playing');
        };
        if (window.KotobaSound && window.KotobaSound.playVoice) {
          window.KotobaSound.playVoice(line.audio || null, line.jp, release, 2);
        } else release();
      };
      el.addEventListener('pointerdown', playHandler);
    }
    activeBubbles.push(entry);
    return entry;
  }

  function hideChatBubbles() {
    for (const b of activeBubbles) {
      if (b.owner) b.owner.listenHold = false; // cycle 434
      if (b.el && b.el.parentNode) b.el.parentNode.removeChild(b.el);
    }
    activeBubbles = [];
  }

  function populate(worldGroup, osm, npcs, fxLayer) {
    if (propGroup && propGroup.parent) propGroup.parent.remove(propGroup);
    if (bubbleLayer && bubbleLayer.parentNode) bubbleLayer.parentNode.removeChild(bubbleLayer);
    propGroup = new THREE.Group();
    worldGroup.add(propGroup);

    const layerParent = fxLayer || document.getElementById('world-fx-layer');
    if (layerParent) {
      bubbleLayer = document.createElement('div');
      bubbleLayer.id = 'ped-bubble-layer';
      bubbleLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden;';
      layerParent.appendChild(bubbleLayer);
    }

    clouds = [];
    cloudsInst = null;
    vehicles = [];
    pedestrians = [];
    pedInst = null;
    birds = [];
    birdInst = null;
    cats = [];
    catInst = null;
    seats = [];
    streetProps = [];
    activeBubbles = [];
    trafficSignals = [];
    lampGlowMats = [];
    lampPoolMats = [];
    bumpDeck.reset();
    chatDeck.reset();
    catDeck.reset();

    const mapApi = window.ShibuyaMap;
    if (mapApi && mapApi.clearStaticColliders) mapApi.clearStaticColliders('props');
    cullChunks = new Map();
    beginStaticBatch();
    const addIf = (obj) => { if (obj) propGroup.add(obj); };
    const cleanData = mapApi && mapApi.getCleanRoads ? mapApi.getCleanRoads() : null;
    const vehRoads = cleanData ? cleanData.vehRoads : [];
    const walkRoads = cleanData ? cleanData.walkRoads : [];
    const intersections = cleanData ? cleanData.intersections : [];
    const roadList = vehRoads.length ? vehRoads.concat(walkRoads) : (osm.roads || []);

    const occupied = (npcs || []).map((n) => [n.x, n.z]);
    const dbShops = (window.KotobaStudy && window.KotobaStudy.db && window.KotobaStudy.db.shops) || [];
    for (const s of dbShops) {
      occupied.push([s.wx, s.wz], [s.doorX, s.doorZ], [s.doorX + Math.sin(s.yaw) * 3.2, s.doorZ + Math.cos(s.yaw) * 3.2]);
    }
    occupied.push([0, 0], [0, 6], [18, 46], [38, 56], [28, 16], [0, -21], [0, -24], [0, -27], [13.5, -13.5], [-15.5, 13.5]);

    function canPlace(x, z, minClear, roadPad, clearMargin) {
      if (Math.abs(x) > 166 || Math.abs(z) > 166) return false;
      // Cycle 710: the east block (x>=128.5, z 73.5..99.5) is a sealed
      // pocket -- walkable inside but walled off from spawn, so an
      // interactable postbox placed there could never be reached.
      // Keep street props out of it (BFS audit in test-city-reachability).
      if (x >= 128.5 && z >= 73.5 && z <= 99.5) return false;
      // Building-scope clearance: prop colliders are handled by the
      // occupied-spacing check below (checking them here would also make
      // every placed prop block its neighbours twice).
      if (mapApi && !mapApi.isPointClear(x, z, clearMargin !== undefined ? clearMargin : 1.25, 'building')) return false;
      if (mapApi && mapApi.isOnVehicularRoad && mapApi.isOnVehicularRoad(x, z, roadPad !== undefined ? roadPad : 0.75)) return false;
      for (const [ox, oz] of occupied) {
        if (Math.hypot(x - ox, z - oz) < minClear) return false;
      }
      return true;
    }

    // Road segments nearest-to-spawn first, so every prop quota (lamps,
    // trees, furniture) fills the start area before the far map — data
    // order used to spend the caps wherever OSM listed roads first.
    function sortedSegments(roads) {
      const segs = [];
      for (const r of roads) {
        if (!r.pts || r.pts.length < 2) continue;
        for (let pi = 0; pi < r.pts.length - 1; pi++) {
          const a = r.pts[pi], b = r.pts[pi + 1];
          const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
          segs.push({ r, a, b, mx, mz, distSpawn: Math.hypot(mx, mz - 6) });
        }
      }
      segs.sort((p, q) => p.distSpawn - q.distSpawn);
      return segs;
    }

    // Cycle 29 edge vitality: quotas are split by distance band and
    // candidates retry several positions along both sides of a segment.
    // The old nearest-first, one-candidate-per-segment pass filled every
    // quota near spawn and silently dropped most edge candidates.
    function bandOf(x, z) {
      const d = Math.hypot(x, z - 6);
      return d < 50 ? 0 : d < 100 ? 1 : d < 150 ? 2 : 3;
    }
    function segmentBands(roads) {
      const bands = [[], [], [], []];
      for (const seg of sortedSegments(roads)) bands[bandOf(seg.mx, seg.mz)].push(seg);
      return bands;
    }
    // placeOne(seg) -> true when it placed something for that segment.
    function runStratified(bands, quotas, placeOne) {
      const counts = [0, 0, 0, 0];
      const ptr = [0, 0, 0, 0];
      let progress = true;
      while (progress) {
        progress = false;
        for (let band = 0; band < 4; band++) {
          if (counts[band] >= quotas[band]) continue;
          while (ptr[band] < bands[band].length) {
            const seg = bands[band][ptr[band]++];
            if (placeOne(seg)) { counts[band]++; progress = true; break; }
          }
        }
      }
      return counts;
    }
    // Candidate points along a segment at a lateral offset, both sides.
    function segmentCandidates(seg, offset, preferSide) {
      const a = seg.a, b = seg.b;
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len, nz = dx / len;
      const out = [];
      for (const side of [preferSide, -preferSide]) {
        for (const t of [0.5, 0.25, 0.75, 0.12, 0.88]) {
          out.push({
            x: a[0] + dx * t + nx * offset * side,
            z: a[1] + dz * t + nz * offset * side,
            side, nx, nz, len
          });
        }
      }
      return out;
    }

    // 1) Iconic Shibuya Scramble Crossing 4 Corner Traffic Lights (all pedestrian lights green simultaneously!)
    const scrambleCorners = [
      { x: -16.2, z: -14.8, yaw: Math.PI * 0.25 },
      { x: 16.4, z: -15.2, yaw: -Math.PI * 0.25 },
      { x: -16.8, z: 14.8, yaw: Math.PI * 0.75 },
      { x: 16.8, z: 15.2, yaw: -Math.PI * 0.75 }
    ];
    scrambleCorners.forEach((sc, idx) => {
      if (mapApi && mapApi.isPointClear(sc.x, sc.z, 1.0)) {
        addIf(makeTrafficLight(sc.x, sc.z, sc.yaw, idx % 2 === 0 ? 0 : 1, true));
        occupied.push([sc.x, sc.z]);
      }
    });

    let sigCount = 0;
    for (const ix of intersections) {
      if (sigCount >= 14) break;
      const off = Math.max(5.5, ix.w * 0.5 + 2.2);
      const sx = ix.x + Math.cos(ix.ang1 + 0.78) * off;
      const sz = ix.z + Math.sin(ix.ang1 + 0.78) * off;
      if (canPlace(sx, sz, 6.5, 0.3)) {
        addIf(makeTrafficLight(sx, sz, Math.atan2(ix.x - sx, ix.z - sz), sigCount % 2));
        occupied.push([sx, sz]);
        sigCount++;
      }
    }

    // 2) Shibuya Center-gai Iconic Welcome Arch spanning cleanly ACROSS the brick shopping street!
    const archPos = { x: -14.1, z: -27.25 };
    if (mapApi && mapApi.isPointClear(archPos.x, archPos.z, 1.0)) {
      propGroup.add(makeCenterGaiArch(archPos.x, archPos.z, 0.78));
      occupied.push([archPos.x, archPos.z]);
    }

    // 2.5) Scramble corner clusters: the spawn disc (r~16m) is prop-free by
    // road rules, so each crossing corner just outside the zebra bands gets
    // a dense planter / bench / vending-or-postbox / lamp / tree / flower
    // grouping. tryPlace ring-searches around the anchor until canPlace
    // passes (outside zebra + real wall clearance), so a kiosk or board at
    // one corner shifts items instead of dropping them.
    const clusterVendCols = [0xff6b6b, 0x4ea8de, 0x7fb98e, 0xfff3d6];
    function tryPlace(make, x, z, minClear, roadPad, clearMargin) {
      const offsets = [[0, 0], [1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7],
        [2.9, 1.3], [-2.9, 1.3], [2.9, -1.3], [-2.9, -1.3], [1.3, 2.9], [-1.3, 2.9], [1.3, -2.9], [-1.3, -2.9],
        [4.2, 0], [-4.2, 0], [0, 4.2], [0, -4.2],
        [5.6, 2.6], [-5.6, 2.6], [5.6, -2.6], [-5.6, -2.6], [2.6, 5.6], [-2.6, 5.6], [2.6, -5.6], [-2.6, -5.6],
        [7.4, 0], [-7.4, 0], [0, 7.4], [0, -7.4]];
      for (const [ox, oz] of offsets) {
        const px = x + ox, pz = z + oz;
        if (canPlace(px, pz, minClear, roadPad, clearMargin)) {
          addIf(make(px, pz));
          occupied.push([px, pz]);
          return true;
        }
      }
      return false;
    }
    let clusterLampCount = 0;
    [[1, -1], [-1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], ci) => {
      const faceCenter = (x, z) => Math.atan2(-x, -z);
      tryPlace((x, z) => makePlanterBox(x, z, faceCenter(x, z), ci * 3 + 1),
        sx * 19.5, sz * 15.0, 3.4, 0.35, 1.0);
      tryPlace((x, z) => makeParkBench(x, z, faceCenter(x, z)),
        sx * 16.8, sz * 19.8, 3.4, 0.35, 1.0);
      if (ci % 2 === 0) {
        tryPlace((x, z) => makeCozyVendingMachine(x, z, faceCenter(x, z), clusterVendCols[ci]),
          sx * 21.8, sz * 18.6, 3.6, 0.35, 1.05);
      } else {
        tryPlace((x, z) => makePostbox(x, z, faceCenter(x, z)),
          sx * 21.8, sz * 18.6, 3.6, 0.35, 1.0);
      }
      if (tryPlace((x, z) => makeStreetLamp(x, z, faceCenter(x, z), ci),
        sx * 20.8, sz * 12.2, 4.2, 0.3, 0.9)) clusterLampCount++;
      tryPlace((x, z) => makeTree(x, z, ci % 2 === 0, 0.95),
        sx * 24.2, sz * 15.8, 4.6, 0.8, 1.35);
      tryPlace((x, z) => makeFlowerCluster(x, z, ci * 7 + 2),
        sx * 18.4, sz * 22.6, 2.8, 0.3, 0.8);
    });

    // 3) Sidewalk Guardrails & Arched Streetlamps with Shibuya Flags
    // along Major Avenues (band quotas + candidate retry, cycle 29)
    let railCount = 0;
    let lampCount = clusterLampCount;
    runStratified(segmentBands(vehRoads), [10, 16, 18, 14], (seg) => {
      const r = seg.r;
      const hw = Math.max(r.w, 6.6) * 0.5;
      const segYaw = Math.atan2(seg.b[0] - seg.a[0], seg.b[1] - seg.a[1]);
      let placed = false;
      if (railCount < 58) {
        for (const c of segmentCandidates(seg, hw + 1.15, 1)) {
          if (c.len < 9.0) break;
          if (canPlace(c.x, c.z, 6.5, 0.2, 0.9)) {
            addIf(makeGuardrail(c.x, c.z, segYaw + Math.PI / 2));
            occupied.push([c.x, c.z]);
            railCount++;
            placed = true;
            break;
          }
        }
      }
      if (lampCount < 62) {
        for (const c of segmentCandidates(seg, hw + 1.7, -1)) {
          if (canPlace(c.x, c.z, 10.0, 0.5, 0.9)) {
            const faceRoadYaw = Math.atan2(-c.nx * c.side, -c.nz * c.side);
            addIf(makeStreetLamp(c.x, c.z, faceRoadYaw, lampCount));
            occupied.push([c.x, c.z]);
            lampCount++;
            placed = true;
            break;
          }
        }
      }
      return placed;
    });

    // 4) Lush Sakura & Spring Green Street Trees along Sidewalks & Parks
    let treeCount = 0;
    runStratified(segmentBands(roadList), [16, 30, 36, 28], (seg) => {
      const offset = Math.max(seg.r.w, 6.4) * 0.5 + 2.7;
      for (const c of segmentCandidates(seg, offset, treeCount % 2 === 0 ? 1 : -1)) {
        if (c.len < 4) return false;
        if (canPlace(c.x, c.z, 8.8, 1.3, 1.35)) {
          const isSakura = (treeCount % 3 !== 0);
          addIf(makeTree(c.x, c.z, isSakura, 0.92 + (treeCount % 4) * 0.14));
          occupied.push([c.x, c.z]);
          treeCount++;
          return true;
        }
      }
      return false;
    });

    const parkSpots = [
      [78, -68], [88, -82], [68, -84], [96, -60], [108, -85], [116, -104], [84, -106], [70, -48],
      [112, 42], [126, 28], [108, 60], [26, 54], [10, 52], [28, 38], [-22, 18], [-24, -14], [22, -16]
    ];
    parkSpots.forEach(([px, pz], idx) => {
      if (canPlace(px, pz, 5.5, 1.2)) {
        addIf(makeTree(px, pz, idx % 2 === 0, 1.05 + (idx % 3) * 0.12));
        occupied.push([px, pz]);
      }
    });

    // 5) Rich Tokyo Street Furniture (Sittable Benches, Cafe Parasols, Bus Shelters, Planters, Vending+Bins, Bike Racks, Postboxes)
    let furnCount = 0;
    let busCount = 0;
    const vendColors = [0xff6b6b, 0x4ea8de, 0xfff3d6, 0x7fb98e];
    const parasolCols = [0xd98aa0, 0x38bdf8, 0xfbbf24, 0x7fb98e];

    // Guaranteed prominent sittable benches right near Scramble & Hachiko for immediate cozy discovery!
    const heroBenches = [
      [-22.5, 10.0, Math.PI * 0.42],
      [17.5, -18.5, -Math.PI * 0.72],
      [13.5, 43.0, Math.PI * 0.25],
      [22.5, 43.0, -Math.PI * 0.25]
    ];
    for (const [bx, bz, byaw] of heroBenches) {
      if (canPlace(bx, bz, 3.0, 0.8)) {
        addIf(makeParkBench(bx, bz, byaw));
        occupied.push([bx, bz]);
      }
    }

    // Cycle 13: guaranteed interactable furniture near the scramble /
    // Hachiko start so the first minute already has something to touch.
    const heroProps = [
      ['vending', -20.5, -13.0, Math.PI * 0.75],
      ['vending', 21.5, 13.0, -Math.PI * 0.75],
      ['postbox', -19.0, 16.5, Math.PI * 0.5]
    ];
    for (const [kind, hx, hz, hyaw] of heroProps) {
      if (!canPlace(hx, hz, 3.0, 0.8)) continue;
      if (kind === 'vending') addIf(makeCozyVendingMachine(hx, hz, hyaw, 0xff6b6b));
      else addIf(makePostbox(hx, hz, hyaw));
      occupied.push([hx, hz]);
    }

    // Furniture quota is band-stratified with candidate retry: the old
    // pass placed 26 of 96 and almost none past 100m.
    runStratified(segmentBands(roadList), [30, 42, 46, 32], (seg) => {
      const r = seg.r;
      const offset = Math.max(r.w, 6.2) * 0.5 + 2.05;
      for (const c of segmentCandidates(seg, offset, furnCount % 2 === 0 ? 1 : -1)) {
        if (c.len < 4.5) return false;
        if (!canPlace(c.x, c.z, 5.6, 0.9)) continue;
        const faceRoadYaw = Math.atan2(-c.nx * c.side, -c.nz * c.side);
        const kind = furnCount % 7;
        if (kind === 0 || kind === 3) {
          addIf(makePlanterBox(c.x, c.z, faceRoadYaw, furnCount));
        } else if (kind === 1) {
          addIf(makeCozyVendingMachine(c.x, c.z, faceRoadYaw, vendColors[furnCount % vendColors.length]));
        } else if (kind === 2) {
          addIf(makeParkBench(c.x, c.z, faceRoadYaw));
        } else if (kind === 4) {
          addIf(makeBikeRack(c.x, c.z, faceRoadYaw));
        } else if (kind === 5 && busCount < 8 && (r.t === 'tertiary' || r.t === 'secondary')) {
          addIf(makeBusShelter(c.x, c.z, faceRoadYaw));
          busCount++;
        } else if (kind === 6) {
          addIf(makePostbox(c.x, c.z, faceRoadYaw));
        } else {
          addIf(makeCafeParasol(c.x, c.z, parasolCols[furnCount % parasolCols.length]));
        }
        occupied.push([c.x, c.z]);
        furnCount++;
        return true;
      }
      return false;
    });

    const plazaFurniture = [
      [14, 42, 'parasol'], [15, 51, 'bench'], [23, 50, 'parasol'],
      [76, -74, 'parasol'], [84, -76, 'bench'], [90, -68, 'parasol'],
      [-20, 12, 'planter'], [-20, 18, 'bench'], [21, -12, 'planter']
    ];
    plazaFurniture.forEach(([fx, fz, kind], idx) => {
      if (!canPlace(fx, fz, 3.6, 0.8)) return;
      if (kind === 'parasol') addIf(makeCafeParasol(fx, fz, parasolCols[idx % parasolCols.length]));
      else if (kind === 'bench') addIf(makeParkBench(fx, fz, idx * 0.9));
      else addIf(makePlanterBox(fx, fz, idx * 0.6, idx));
      occupied.push([fx, fz]);
    });

    // 5.5) Edge anchor clusters (cycle 29): the scramble-corner recipe
    // repeated at the emptiest outer cells, so every quadrant edge has a
    // lit, sittable, interactable destination (near the new edge stamps).
    const edgeAnchors = [
      [-130, 84], [-130, -130], [-84, -140], [140, -140],
      [112, 122], [0, 140], [28, -140], [-150, -28]
    ];
    edgeAnchors.forEach(([ax, az], ci) => {
      const faceCenter = (x, z) => Math.atan2(-x, -(z - 6));
      tryPlace((x, z) => makePlanterBox(x, z, faceCenter(x, z), ci * 3 + 2), ax, az, 3.4, 0.35, 1.0);
      tryPlace((x, z) => makeParkBench(x, z, faceCenter(x, z)), ax + 3.2, az + 2.4, 3.4, 0.35, 1.0);
      if (ci % 2 === 0) {
        tryPlace((x, z) => makeCozyVendingMachine(x, z, faceCenter(x, z), clusterVendCols[ci % 4]),
          ax - 3.4, az + 2.2, 3.6, 0.35, 1.05);
      } else {
        tryPlace((x, z) => makePostbox(x, z, faceCenter(x, z)), ax - 3.4, az + 2.2, 3.6, 0.35, 1.0);
      }
      tryPlace((x, z) => makeStreetLamp(x, z, faceCenter(x, z), ci + 4), ax + 2.6, az - 3.0, 4.2, 0.3, 0.9);
      tryPlace((x, z) => makeTree(x, z, ci % 2 === 0, 1.0), ax - 3.0, az - 3.2, 4.6, 0.8, 1.35);
      tryPlace((x, z) => makeFlowerCluster(x, z, ci * 11 + 3), ax + 0.6, az + 4.4, 2.8, 0.3, 0.8);
    });

    // 6) Wildflower Clusters & Bushes
    let flowerCount = 0;
    for (let i = 0; i < 560 && flowerCount < 115; i++) {
      const ang = i * 2.39996;
      // Flatter curve than before (was pow 1.55, centre-concentrated):
      // edge alleys get flower clusters too.
      const rad = 16.5 + Math.pow(i / 560, 0.82) * 152;
      const fx = Math.cos(ang) * rad;
      const fz = 6 + Math.sin(ang) * rad;
      if (canPlace(fx, fz, 4.2, 1.1, 0.9)) {
        addIf(makeFlowerCluster(fx, fz, i));
        occupied.push([fx, fz]);
        flowerCount++;
      }
    }

    // Flush all queued static props into InstancedMeshes (massive draw-call reduction!)
    const batchedBandLog = flushStaticBatch(propGroup) || [];

    // Cycle 392: Polyfork hero props (see POLYFORK_SHIBUYA_PROPS).
    // Placed after the quota furniture so the hero props never displace
    // band-stratified placements; tryPlace ring-searches each anchor
    // until canPlace passes, so a blocked anchor shifts instead of
    // dropping or clipping a wall.
    polyforkStats = { glbBytes: 0, glbDraws: 0, glbMounts: 0 };
    for (const def of POLYFORK_SHIBUYA_PROPS) {
      let placedAny = false;
      for (const m of def.mounts) {
        const placed = tryPlace((x, z) => {
          addPropCollider({ type: 'circle', x, z, r: def.r, label: 'polyfork ' + def.file });
          if (window.ShibuyaAssets && window.ShibuyaAssets.mount) {
            window.ShibuyaAssets.mount(def.file, propGroup, {
              x, y: 0, z, rotY: m.rotY || 0, scale: m.scale || 1
            });
          }
          return null;
        }, m.x, m.z, 3.2, 0.5, 1.0);
        if (placed) {
          placedAny = true;
          polyforkStats.glbDraws += def.prims;
          polyforkStats.glbMounts++;
        }
      }
      if (placedAny) polyforkStats.glbBytes += def.bytes;
    }

    // 7) Solo Flying & Plaza-Hopping Sparrows (참새) & Pigeons (비둘기) — batched into 4 InstancedMeshes!
    const skyBirdSpecs = [
      { species: 'sparrow', cx: 0, cz: 0, rx: 32, rz: 24, alt: 6.2, speed: 0.42, phase: 0.0 },
      { species: 'pigeon',  cx: 12, cz: -18, rx: 46, rz: 36, alt: 9.0, speed: -0.32, phase: 1.3 },
      { species: 'sparrow', cx: -24, cz: -28, rx: 38, rz: 28, alt: 5.8, speed: 0.48, phase: 2.5 },
      { species: 'pigeon',  cx: 22, cz: 38, rx: 42, rz: 34, alt: 8.2, speed: 0.34, phase: 3.7 },
      { species: 'sparrow', cx: -45, cz: 18, rx: 40, rz: 32, alt: 7.4, speed: -0.44, phase: 4.8 },
      { species: 'pigeon',  cx: 65, cz: -40, rx: 52, rz: 44, alt: 10.5, speed: 0.28, phase: 0.7 },
      { species: 'sparrow', cx: -65, cz: -55, rx: 48, rz: 38, alt: 7.0, speed: 0.45, phase: 1.9 },
      { species: 'pigeon',  cx: 35, cz: 15, rx: 58, rz: 42, alt: 11.8, speed: -0.30, phase: 3.1 },
      { species: 'sparrow', cx: 8, cz: -60, rx: 44, rz: 30, alt: 6.6, speed: 0.46, phase: 5.4 },
      { species: 'pigeon',  cx: -15, cz: 55, rx: 50, rz: 36, alt: 9.6, speed: 0.33, phase: 4.2 }
    ];
    let spIdx = 0, pgIdx = 0;
    for (const sp of skyBirdSpecs) {
      const isPigeon = sp.species === 'pigeon';
      birds.push({
        mode: 'fly', ...sp,
        isPigeon, scale: isPigeon ? 1.25 : 0.88,
        bodyIdx: isPigeon ? pgIdx++ : spIdx++,
        wingIdx: birds.length,
        x: sp.cx, y: sp.alt, z: sp.cz, yaw: 0, flap: 0.1
      });
    }

    const groundBirdAnchors = [
      [-12.5, -16.5, 'pigeon'],
      [15.0, 44.5, 'pigeon'],
      [-17.2, 11.2, 'sparrow'],
      [14.5, -16.2, 'sparrow'],
      [78.0, -72.0, 'pigeon'],
      [-128.0, -126.0, 'sparrow'],
      [114.0, 124.0, 'pigeon'],
      [-128.0, 86.0, 'sparrow']
    ];
    groundBirdAnchors.forEach(([bx, bz, species], idx) => {
      const safe = mapApi && mapApi.findSidewalkPos ? mapApi.findSidewalkPos(bx, bz, 8) : { x: bx, z: bz };
      const isPigeon = species === 'pigeon';
      birds.push({
        species, isPigeon, scale: isPigeon ? 1.25 : 0.88,
        bodyIdx: isPigeon ? pgIdx++ : spIdx++,
        wingIdx: birds.length,
        mode: 'ground',
        homeX: safe.x, homeZ: safe.z,
        x: safe.x, y: 0.14, z: safe.z,
        yaw: idx * 1.4, flap: 0.08,
        scaredTimer: 0, hopPhase: idx * 1.7
      });
    });

    if (birds.length) {
      const vcToonMat = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: Toon.getToonGradient() });
      const whiteWingMat = Toon.toonMat(0xffffff);
      const sparrowMesh = spIdx ? new THREE.InstancedMesh(GEO.sparrowBody, vcToonMat, spIdx) : null;
      const pigeonMesh = pgIdx ? new THREE.InstancedMesh(GEO.pigeonBody, vcToonMat, pgIdx) : null;
      const wingLMesh = new THREE.InstancedMesh(GEO.birdWingL, whiteWingMat, birds.length);
      const wingRMesh = new THREE.InstancedMesh(GEO.birdWingR, whiteWingMat, birds.length);
      const tmpC = new THREE.Color();
      for (const b of birds) {
        tmpC.setHex(b.isPigeon ? 0x475569 : 0x8d5b3c);
        wingLMesh.setColorAt(b.wingIdx, tmpC);
        wingRMesh.setColorAt(b.wingIdx, tmpC);
      }
      if (wingLMesh.instanceColor) wingLMesh.instanceColor.needsUpdate = true;
      if (wingRMesh.instanceColor) wingRMesh.instanceColor.needsUpdate = true;
      if (sparrowMesh) propGroup.add(sparrowMesh);
      if (pigeonMesh) propGroup.add(pigeonMesh);
      propGroup.add(wingLMesh, wingRMesh);
      birdInst = { sparrow: sparrowMesh, pigeon: pigeonMesh, wingL: wingLMesh, wingR: wingRMesh };
    }

    // 8) 12 Neighborhood Shibuya Cats (고양이) — batched into 5 InstancedMeshes!
    const catPalettes = {
      calico: { body: 0xfff8f0, head: 0xfff8f0, leg: 0xfff8f0, tail: 0x2d2424 },
      tabby:  { body: 0xf4a261, head: 0xf4a261, leg: 0xf4a261, tail: 0xf4a261 },
      tuxedo: { body: 0x1e293b, head: 0x1e293b, leg: 0xfffdf7, tail: 0x1e293b },
      black:  { body: 0x222636, head: 0x222636, leg: 0x222636, tail: 0x222636 },
      white:  { body: 0xfffdf7, head: 0xfffdf7, leg: 0xfffdf7, tail: 0xfffdf7 }
    };
    const catSpecs = [
      { coat: 'calico', x: -20.8, z: 12.2, stroll: true },
      { coat: 'tabby',  x: 15.2,  z: -16.8, stroll: false },
      { coat: 'tuxedo', x: 20.5,  z: 44.2, stroll: true },
      { coat: 'white',  x: -18.5, z: -26.0, stroll: true },
      { coat: 'black',  x: -44.0, z: -48.0, stroll: false },
      { coat: 'calico', x: 78.0,  z: -74.0, stroll: true },
      { coat: 'tabby',  x: -64.0, z: 22.0, stroll: false },
      { coat: 'tuxedo', x: 42.0,  z: 30.0, stroll: true },
      { coat: 'calico', x: -126.0, z: -126.0, stroll: true },
      { coat: 'tabby',  x: 136.0,  z: -136.0, stroll: false },
      { coat: 'white',  x: -126.0, z: 80.0,   stroll: true },
      { coat: 'black',  x: 108.0,  z: 118.0,  stroll: false }
    ];
    catSpecs.forEach((cs, idx) => {
      const safe = mapApi && mapApi.findSidewalkPos ? mapApi.findSidewalkPos(cs.x, cs.z, 12) : { x: cs.x, z: cs.z };
      const anchor = new THREE.Object3D();
      anchor.position.set(safe.x, 0, safe.z);
      anchor.rotation.y = idx * 1.1;
      propGroup.add(anchor);
      cats.push({
        group: anchor,
        idx,
        pal: catPalettes[cs.coat] || catPalettes.calico,
        coat: cs.coat,
        homeX: safe.x, homeZ: safe.z,
        x: safe.x, z: safe.z,
        yaw: idx * 1.1,
        headRx: 0, tailRz: 0, legSw: 0,
        stroll: cs.stroll, phase: idx * 1.5, chatCd: 0, happyTimer: 0, fedCd: 0
      });
    });
    if (cats.length) {
      const nC = cats.length;
      const whiteToon = Toon.toonMat(0xffffff);
      const vcHeadMat = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: Toon.getToonGradient() });
      const shMat = Toon.makeContactShadow(1, 0.52).material;
      const cShadow = new THREE.InstancedMesh(GEO.shadowPlane, shMat, nC);
      const cBody = new THREE.InstancedMesh(GEO.catBody, whiteToon, nC);
      const cHead = new THREE.InstancedMesh(GEO.catHeadFull, vcHeadMat, nC);
      const cLegs = new THREE.InstancedMesh(GEO.catLeg, whiteToon, nC * 4);
      const cTail = new THREE.InstancedMesh(GEO.catTail, whiteToon, nC);
      const tmpC = new THREE.Color();
      cats.forEach((c, i) => {
        tmpC.setHex(c.pal.body); cBody.setColorAt(i, tmpC);
        tmpC.setHex(c.pal.head); cHead.setColorAt(i, tmpC);
        tmpC.setHex(c.pal.tail); cTail.setColorAt(i, tmpC);
        tmpC.setHex(c.pal.leg);
        for (let l = 0; l < 4; l++) cLegs.setColorAt(i * 4 + l, tmpC);
      });
      if (cBody.instanceColor) cBody.instanceColor.needsUpdate = true;
      if (cHead.instanceColor) cHead.instanceColor.needsUpdate = true;
      if (cLegs.instanceColor) cLegs.instanceColor.needsUpdate = true;
      if (cTail.instanceColor) cTail.instanceColor.needsUpdate = true;
      propGroup.add(cShadow, cBody, cHead, cLegs, cTail);
      catInst = { shadow: cShadow, body: cBody, head: cHead, legs: cLegs, tail: cTail };
    }

    // 9) Strolling Shibuya Pedestrians — batched into 8 InstancedMeshes!
    const pedOutfitHexes = [0xff6b8b, 0x38bdf8, 0xf59e0b, 0x7fb98e, 0x83759a, 0x1e293b, 0xf472b6, 0x0ea5e9, 0xec4899, 0x64748b];
    const pedHairHexes = [0x2d2424, 0x5c3a21, 0x1e293b, 0x8d5524, 0x4a3222];
    const flowerHexes = [0xd98aa0, 0xffd166, 0xffffff, 0xc8b6ff, 0x90e0ef];
    const pedHabits = ['swing', 'phone', 'coffee', 'bag', 'swing', 'call'];
    const registerPed = (styleIdx, extra) => {
      const anchor = new THREE.Object3D();
      propGroup.add(anchor);
      const habit = pedHabits[styleIdx % 6];
      const ped = {
        group: anchor,
        idx: pedestrians.length,
        habit,
        pantsHex: styleIdx % 2 === 0 ? 0x334155 : 0x3b5998,
        outfitHex: pedOutfitHexes[styleIdx % pedOutfitHexes.length],
        hairHex: pedHairHexes[styleIdx % pedHairHexes.length],
        propHex: habit === 'bag' ? flowerHexes[styleIdx % flowerHexes.length] : 0x2d2424,
        propSlot: -1,
        legSw: 0, armLRx: 0, armRRx: 0, armLRz: 0.12, armRRz: -0.12,
        torsoY: 0.96, headRx: 0, headRy: 0, headRz: 0,
        propX: 0.34, propY: 0.72, propZ: 0.05,
        ...extra
      };
      pedestrians.push(ped);
    };

    const scramblePaths = [
      [[-14, -11], [14, -11]],
      [[14, 11], [-14, 11]],
      [[-11, -13], [-11, 13]],
      [[11, 13], [11, -13]],
      [[-12, -12], [12, 12]],
      [[12, -12], [-12, 12]],
      [[-13, -10], [12, -10]],
      [[13, 10], [-12, 10]],
      [[-13, -17.2], [15, -17.2]],
      [[18, -16], [18, 16]],
      [[15, 18], [-14, 18]],
      [[-18, 15], [-18, -13]],
      [[-13, -14], [-14.5, -25]],
      [[15, 15], [17, 32], [17, 43]],
      [[6, -14], [4.5, -19.5]]
    ];
    for (let i = 0; i < scramblePaths.length; i++) {
      registerPed(i, {
        pts: scramblePaths[i],
        seg: 0, dir: 1,
        t: (i * 0.19) % 0.9,
        speed: 1.85 + (i % 3) * 0.35,
        phase: i * 1.1,
        chatCd: 0, reactTimer: 0
      });
    }

    const pedPlan = (mapApi && mapApi.planPedestrianRoutes)
      ? mapApi.planPedestrianRoutes(walkRoads, vehRoads) : [];
    pedPlan.forEach((route, i) => {
      registerPed(i + 8, {
        pts: route.pts,
        band: route.band,
        source: route.source,
        seg: i % Math.max(1, route.pts.length - 1),
        dir: i % 2 === 0 ? 1 : -1,
        t: (i * 0.23) % 0.95,
        speed: 1.7 + (i % 4) * 0.3,
        phase: i * 0.9,
        chatCd: 0, reactTimer: 0
      });
    });

    if (pedestrians.length) {
      const nP = pedestrians.length;
      const whiteToon = Toon.toonMat(0xffffff);
      const pShMat = Toon.makeContactShadow(1, 0.5).material;
      const pShadow = new THREE.InstancedMesh(GEO.shadowPlane, pShMat, nP);
      const pLeg = new THREE.InstancedMesh(GEO.pedLeg, whiteToon, nP * 2);
      const pTorso = new THREE.InstancedMesh(GEO.pedTorso, whiteToon, nP);
      const pArm = new THREE.InstancedMesh(GEO.pedArm, whiteToon, nP * 2);
      const pHead = new THREE.InstancedMesh(GEO.pedHead, MAT.skin, nP);
      const pHair = new THREE.InstancedMesh(GEO.pedHair, whiteToon, nP);
      const boxProps = [];
      const cupProps = [];
      const tmpC = new THREE.Color();
      pedestrians.forEach((p, i) => {
        tmpC.setHex(p.pantsHex); pLeg.setColorAt(i * 2, tmpC); pLeg.setColorAt(i * 2 + 1, tmpC);
        tmpC.setHex(p.outfitHex); pTorso.setColorAt(i, tmpC); pArm.setColorAt(i * 2, tmpC); pArm.setColorAt(i * 2 + 1, tmpC);
        tmpC.setHex(p.hairHex); pHair.setColorAt(i, tmpC);
        if (p.habit === 'phone' || p.habit === 'call' || p.habit === 'bag') {
          p.propSlot = boxProps.length;
          boxProps.push(p);
        } else if (p.habit === 'coffee') {
          p.propSlot = cupProps.length;
          cupProps.push(p);
        }
      });
      if (pLeg.instanceColor) pLeg.instanceColor.needsUpdate = true;
      if (pTorso.instanceColor) pTorso.instanceColor.needsUpdate = true;
      if (pArm.instanceColor) pArm.instanceColor.needsUpdate = true;
      if (pHair.instanceColor) pHair.instanceColor.needsUpdate = true;
      const pPropBox = boxProps.length ? new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), whiteToon, boxProps.length) : null;
      if (pPropBox) {
        boxProps.forEach((p, bi) => { tmpC.setHex(p.propHex); pPropBox.setColorAt(bi, tmpC); });
        if (pPropBox.instanceColor) pPropBox.instanceColor.needsUpdate = true;
      }
      const pPropCup = cupProps.length ? new THREE.InstancedMesh(GEO.pedCup, MAT.white, cupProps.length) : null;
      propGroup.add(pShadow, pLeg, pTorso, pArm, pHead, pHair);
      if (pPropBox) propGroup.add(pPropBox);
      if (pPropCup) propGroup.add(pPropCup);
      pedInst = { shadow: pShadow, leg: pLeg, torso: pTorso, arm: pArm, head: pHead, hair: pHair, propBox: pPropBox, propCup: pPropCup };
    }

    // 10) Fluffy 3D Drifting Clouds — batched into 1 InstancedMesh (56 puffs -> 1 draw call!)
    const cloudOffsets = [[0, 0, 0, 4.2], [3.6, -0.5, 0.8, 3.1], [-3.4, -0.4, -0.6, 3.0], [1.4, 1.4, -0.3, 2.7]];
    for (let i = 0; i < 14; i++) {
      clouds.push({
        x: (i * 53 % 320) - 160,
        y: 48 + (i % 4) * 7,
        z: (i * 89 % 320) - 160,
        scale: 0.9 + (i % 3) * 0.35,
        speed: 1.2 + (i % 3) * 0.5
      });
    }
    cloudsInst = new THREE.InstancedMesh(GEO.puffMd, MAT.cloud, clouds.length * cloudOffsets.length);
    propGroup.add(cloudsInst);
    {
      const dm = new THREE.Object3D();
      let ci = 0;
      for (const c of clouds) {
        for (const [ox, oy, oz, r] of cloudOffsets) {
          dm.position.set(c.x + ox * c.scale, c.y + oy * c.scale, c.z + oz * c.scale);
          dm.rotation.set(0, 0, 0);
          dm.scale.setScalar((r / 1.05) * c.scale);
          dm.updateMatrix();
          cloudsInst.setMatrixAt(ci++, dm.matrix);
        }
      }
      cloudsInst.instanceMatrix.needsUpdate = true;
    }

    // 11) Drifting Pink Sakura Petals
    const pCount = 240;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 260;
      pPos[i * 3 + 1] = 1 + Math.random() * 24;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 260;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xe8a7b8,
      map: getPetalSpriteTexture(),
      size: 0.34,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    petalsPoints = new THREE.Points(pGeo, pMat);
    propGroup.add(petalsPoints);

    // 12) Moving Cute Mini Shibuya Vehicles.
    // Raw OSM routes run up to ~155m past the ±175 map edge and straight
    // through buildings (神宮通り B ~59m of facade). Each route is clipped
    // to the map box, lane-offset with mitered corner normals (no offset
    // jump at vertices), then cut into building-clear runs; the longest
    // run becomes the drivable route. End of route hides the vehicle and
    // respawn is gated on distance / off-camera instead of wrap-teleport.
    // Cycle 295: runs are also cut at pedestrian-only ground painted
    // over the asphalt (scramble start village, Hachiko plaza) — the
    // 神宮通り routes drove 28m across the scramble past the spawn
    // point and 21m across the plaza. The longest remaining run still
    // clears the 28m minimum for every vehicle.
    const longRoutes = (osm.vehicleRoutes && osm.vehicleRoutes.length)
      ? osm.vehicleRoutes
      : vehRoads.filter((r) => (r.t === 'primary' || r.t === 'secondary' || r.t === 'tertiary') && r.pts && r.pts.length >= 6);
    const styles = ['bus', 'taxi', 'van', 'pink', 'taxi', 'bus'];
    const routeLimit = (mapApi && mapApi.getHalfSize ? mapApi.getHalfSize() : 175) - 6.5; // fade before the boundary hedge

    function clipChainToBox(pts, lim) {
      const chains = [];
      let cur = null;
      const pushPt = (pt) => {
        if (!cur) { cur = [pt]; chains.push(cur); return; }
        const last = cur[cur.length - 1];
        if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 0.01) cur.push(pt);
      };
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
        const dx = bx - ax, dz = bz - az;
        let t0 = 0, t1 = 1, ok = true;
        const clip = (p, q) => {
          if (Math.abs(p) < 1e-9) return q >= 0;
          const t = q / p;
          if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
          else { if (t < t0) return false; if (t < t1) t1 = t; }
          return true;
        };
        ok = clip(-dx, ax + lim) && clip(dx, lim - ax) && clip(-dz, az + lim) && clip(dz, lim - az);
        if (!ok || t1 < t0) { cur = null; continue; }
        const startPt = [ax + dx * t0, az + dz * t0];
        if (cur) {
          const last = cur[cur.length - 1];
          if (Math.hypot(startPt[0] - last[0], startPt[1] - last[1]) > 0.05) cur = null;
        }
        pushPt(startPt);
        pushPt([ax + dx * t1, az + dz * t1]);
        if (t1 < 1) cur = null;
      }
      return chains.filter((c) => c.length >= 2);
    }

    function offsetChain(pts, lane) {
      const segN = [];
      for (let k = 0; k < pts.length - 1; k++) {
        const dx = pts[k + 1][0] - pts[k][0], dz = pts[k + 1][1] - pts[k][1];
        const len = Math.max(0.001, Math.hypot(dx, dz));
        segN.push([dz / len, -dx / len]); // left-hand lane (Japan)
      }
      return pts.map((pt, k) => {
        const n0 = segN[Math.max(0, k - 1)], n1 = segN[Math.min(segN.length - 1, k)];
        let nx = n0[0] + n1[0], nz = n0[1] + n1[1];
        const nl = Math.hypot(nx, nz);
        if (nl < 0.01) { nx = n1[0]; nz = n1[1]; }
        else { nx /= nl; nz /= nl; }
        // Miter scale, capped so sharp corners don't fling the lane out.
        const miter = Math.min(1.38, 1 / Math.max(0.72, nx * n1[0] + nz * n1[1]));
        return [pt[0] + nx * lane * miter, pt[1] + nz * lane * miter];
      });
    }

    function clearRuns(pts) {
      const runs = [];
      let cur = [];
      const flush = () => { if (cur.length >= 2) runs.push(cur); cur = []; };
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
        const len = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(1, Math.ceil(len / 1.0));
        for (let sIdx = k === 0 ? 0 : 1; sIdx <= steps; sIdx++) {
          const t = sIdx / steps;
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          const clear = (!mapApi || mapApi.isPointClear(x, z, 0.9, 'building'))
            && !(mapApi && mapApi.isPedestrianZone && mapApi.isPedestrianZone(x, z, 1.0));
          if (clear) cur.push([x, z]);
          else flush();
        }
      }
      flush();
      return runs;
    }

    function buildVehicleRoute(rawPts, lane) {
      let best = null, bestLen = 0;
      for (const chain of clipChainToBox(rawPts, routeLimit)) {
        for (const run of clearRuns(offsetChain(chain, lane))) {
          let len = 0;
          for (let k = 1; k < run.length; k++) len += Math.hypot(run[k][0] - run[k - 1][0], run[k][1] - run[k - 1][1]);
          if (len > bestLen) { bestLen = len; best = run; }
        }
      }
      if (!best || bestLen < 28) return null;
      const cum = [0];
      for (let k = 1; k < best.length; k++) {
        cum.push(cum[k - 1] + Math.hypot(best[k][0] - best[k - 1][0], best[k][1] - best[k - 1][1]));
      }
      return { pts: best, cum, total: bestLen };
    }

    function sampleRoute(route, s) {
      const clamped = Math.max(0, Math.min(route.total, s));
      let lo = 0, hi = route.cum.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (route.cum[mid] <= clamped) lo = mid; else hi = mid;
      }
      const segLen = Math.max(0.001, route.cum[lo + 1] - route.cum[lo]);
      const t = (clamped - route.cum[lo]) / segLen;
      const a = route.pts[lo], b = route.pts[lo + 1];
      return {
        x: a[0] + (b[0] - a[0]) * t,
        z: a[1] + (b[1] - a[1]) * t,
        heading: Math.atan2(b[0] - a[0], b[1] - a[1])
      };
    }

    for (let i = 0; i < Math.min(6, longRoutes.length * 2); i++) {
      const baseRoute = longRoutes[i % longRoutes.length];
      if (!baseRoute || !baseRoute.pts || baseRoute.pts.length < 2) continue;
      const forward = i < longRoutes.length;
      const rawPts = forward ? baseRoute.pts : baseRoute.pts.slice().reverse();
      const route = buildVehicleRoute(rawPts, 2.0);
      if (!route) continue;
      const mesh = makeMiniVehicle(styles[i % styles.length]);
      let s0 = route.total * ((i * 0.23 + 0.08) % 1);
      let startPos = sampleRoute(route, s0);
      if (Math.hypot(startPos.x, startPos.z - 6) < 28) {
        s0 = (s0 + route.total * 0.4) % route.total;
        startPos = sampleRoute(route, s0);
      }
      // Spawn with lane offset already applied (no first-frame snap).
      mesh.position.set(startPos.x, 0, startPos.z);
      mesh.rotation.y = startPos.heading;
      propGroup.add(mesh);
      // Record each material's base opacity/transparent: the contact
      // shadow is a transparent radial-alpha plane (opacity 0.65), and
      // overwriting those during the respawn fade turned it into an
      // opaque square plate on the road once the fade completed.
      const mats = [];
      mesh.traverse((o) => {
        if (!o.material) return;
        for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
          if (!mats.some((entry) => entry.m === m)) {
            mats.push({ m, baseOpacity: m.opacity, baseTransparent: !!m.transparent });
          }
        }
      });
      vehicles.push({
        mesh, route, mats,
        s: s0,
        speed: styles[i % styles.length] === 'bus' ? 5.6 : 7.4,
        state: 'drive',
        fade: 1,
        heading: startPos.heading,
        sampleRoute
      });
    }

    // 13) Chunk culling + populate stats (cycle 29). Small props are
    // grouped into 56m chunks hidden beyond 95m from the player; trees,
    // lamps, traffic lights and the arch stay as far silhouettes. This
    // offsets the mesh growth from the higher edge quotas.
    const keepFar = new Set(['tree', 'lamp', 'traffic', 'arch']);
    const bandCounts = {};
    let meshCount = 0;
    propGroup.traverse((o) => { if (o.isMesh || o.isInstancedMesh) meshCount++; });
    for (const item of batchedBandLog) {
      const band = bandOf(item.x, item.z);
      if (!bandCounts[item.kind]) bandCounts[item.kind] = [0, 0, 0, 0];
      bandCounts[item.kind][band]++;
    }
    for (const child of propGroup.children) {
      const kind = child.userData && child.userData.propKind;
      if (!kind) continue;
      const band = bandOf(child.position.x, child.position.z);
      if (!bandCounts[kind]) bandCounts[kind] = [0, 0, 0, 0];
      bandCounts[kind][band]++;
      const cx = Math.floor(child.position.x / 56), cz = Math.floor(child.position.z / 56);
      const key = cx + ',' + cz;
      if (!cullChunks.has(key)) {
        cullChunks.set(key, { x: cx * 56 + 28, z: cz * 56 + 28, small: [], far: [] });
      }
      // Trees/lamps/traffic lights are far silhouettes (culled later);
      // small furniture/flowers/guardrails hide sooner (fog starts 95m).
      cullChunks.get(key)[keepFar.has(kind) ? 'far' : 'small'].push(child);
    }
    populateStats = {
      meshes: meshCount,
      bandCounts,
      pedestriansByBand: [0, 0, 0, 0].map((_, b) =>
        pedestrians.filter((pd) => pd.band === b).length),
      pedestrianSources: pedestrians.reduce((acc, pd) => {
        if (pd.source) acc[pd.source] = (acc[pd.source] || 0) + 1;
        return acc;
      }, {}),
      vehicles: vehicles.map((v) => Math.round(v.route.total))
    };
    // Initialize instanced matrices for birds, cats, and pedestrians on frame 0
    update(0, 0, null, null);
  }

  function findNearestSeat(px, pz, maxD) {
    let best = null;
    let bestDist = maxD || 2.8;
    for (const s of seats) {
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best ? { seat: best, dist: bestDist } : null;
  }

  function findNearestStreetProp(px, pz, maxD) {
    let best = null;
    let bestDist = maxD || 3.2;
    for (const p of streetProps) {
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best ? { prop: best, dist: bestDist } : null;
  }

  function update(dt, time, player, projectToScreen) {
    // Small-prop chunk culling (checked a few times a second).
    cullTimer -= dt;
    if (cullTimer <= 0 && player) {
      cullTimer = 0.3;
      for (const chunk of cullChunks.values()) {
        const dist = Math.hypot(chunk.x - player.x, chunk.z - player.z);
        const smallVisible = dist < 118;
        const farVisible = dist < 175;
        for (const obj of chunk.small) {
          if (obj.visible !== smallVisible) obj.visible = smallVisible;
        }
        for (const obj of chunk.far) {
          if (obj.visible !== farVisible) obj.visible = farVisible;
        }
      }
    }
    // Animate Shibuya landmark dynamics (elevated station commuter train)
    if (window.ShibuyaMap && window.ShibuyaMap.updateLandmarks) {
      window.ShibuyaMap.updateLandmarks(dt, time);
    }

    // Reusable Object3D for zero-alloc per-frame InstancedMesh updates
    const dm = _animDummy;
    const setPart = (inst, idx, x, y, z, yaw, lx, ly, lz, rx, lry, rz, sx, sy, sz) => {
      const cY = Math.cos(yaw), sY = Math.sin(yaw);
      dm.position.set(x + lx * cY + lz * sY, y + ly, z - lx * sY + lz * cY);
      dm.rotation.order = 'YXZ';
      dm.rotation.set(rx || 0, yaw + (lry || 0), rz || 0);
      dm.scale.set(sx !== undefined ? sx : 1, sy !== undefined ? sy : 1, sz !== undefined ? sz : 1);
      dm.updateMatrix();
      inst.setMatrixAt(idx, dm.matrix);
    };

    // Drift clouds gently (single InstancedMesh!)
    if (cloudsInst && clouds.length) {
      const cloudOffsets = [[0, 0, 0, 4.2], [3.6, -0.5, 0.8, 3.1], [-3.4, -0.4, -0.6, 3.0], [1.4, 1.4, -0.3, 2.7]];
      let ci = 0;
      for (const c of clouds) {
        c.x += c.speed * dt;
        if (c.x > 180) c.x = -180;
        for (const [ox, oy, oz, r] of cloudOffsets) {
          dm.position.set(c.x + ox * c.scale, c.y + oy * c.scale, c.z + oz * c.scale);
          dm.rotation.set(0, 0, 0);
          dm.scale.setScalar((r / 1.05) * c.scale);
          dm.updateMatrix();
          cloudsInst.setMatrixAt(ci++, dm.matrix);
        }
      }
      cloudsInst.instanceMatrix.needsUpdate = true;
    }

    // Cycle Tokyo Traffic Lights — Scramble Crossing runs authentic 1973
    // synchronized all-pedestrian-green phase (all 4 corners ped green while all vehicles red!)
    const sigCycle = time % 12;
    for (const s of trafficSignals) {
      if (s.isScramble) {
        const pedAllGreen = sigCycle < 4.8;
        const pedBlink = sigCycle >= 4.8 && sigCycle < 6.0;
        const blinkOn = Math.floor(time * 5) % 2 === 0;
        const vehWindow = sigCycle >= 6.0;
        const vehMyTurn = vehWindow && ((s.phase === 0 && sigCycle < 9.0) || (s.phase !== 0 && sigCycle >= 9.0));
        const vehYel = vehMyTurn && ((s.phase === 0 && sigCycle >= 8.3) || (s.phase !== 0 && sigCycle >= 11.3));
        const vehGrn = vehMyTurn && !vehYel;
        s.grnMat.color.setHex(vehGrn ? 0x22c55e : 0x1e293b);
        s.yelMat.color.setHex(vehYel ? 0xfacc15 : 0x1e293b);
        s.redMat.color.setHex(!vehGrn && !vehYel ? 0xef4444 : 0x1e293b);
        if (s.pedGrnMat) s.pedGrnMat.color.setHex(pedAllGreen || (pedBlink && blinkOn) ? 0x22c55e : 0x1e293b);
        if (s.pedRedMat) s.pedRedMat.color.setHex(!pedAllGreen && !pedBlink ? 0xef4444 : 0x1e293b);
      } else {
        const localT = (sigCycle + s.phase * 6) % 12;
        const isGreen = localT < 5.2;
        const isYellow = localT >= 5.2 && localT < 6.4;
        s.grnMat.color.setHex(isGreen ? 0x22c55e : 0x1e293b);
        s.yelMat.color.setHex(isYellow ? 0xfacc15 : 0x1e293b);
        s.redMat.color.setHex(!isGreen && !isYellow ? 0xef4444 : 0x1e293b);
        if (s.pedGrnMat) s.pedGrnMat.color.setHex(isGreen ? 0x22c55e : 0x1e293b);
        if (s.pedRedMat) s.pedRedMat.color.setHex(!isGreen ? 0xef4444 : 0x1e293b);
      }
    }

    // Animate Solo Flying & Plaza-Hopping Sparrows / Pigeons (4 InstancedMeshes!)
    if (birdInst && birds.length) {
      for (const b of birds) {
        if (b.mode === 'fly') {
          const ang = time * b.speed + b.phase;
          const nx = b.cx + Math.cos(ang) * b.rx;
          const nz = b.cz + Math.sin(ang) * b.rz + Math.sin(ang * 2) * 5.0;
          const ny = b.alt + Math.sin(time * 1.4 + b.phase) * 1.25;
          const vx = -Math.sin(ang) * b.rx * b.speed;
          const vz = (Math.cos(ang) * b.rz + Math.cos(ang * 2) * 10.0) * b.speed;
          b.x = nx; b.y = ny; b.z = nz;
          b.yaw = Math.atan2(vx, vz);
          const glideWindow = Math.sin(time * 1.8 + b.phase);
          b.flap = glideWindow > -0.25 ? Math.sin(time * (b.species === 'sparrow' ? 22 : 14) + b.phase) * 0.72 : 0.12;
        } else {
          const distP = player ? Math.hypot(b.x - player.x, b.z - player.z) : 99;
          if (b.scaredTimer <= 0 && distP < 4.0) {
            b.scaredTimer = 4.2;
            b.escapeAng = Math.atan2(b.x - player.x, b.z - player.z);
          }
          if (b.scaredTimer > 0) {
            b.scaredTimer -= dt;
            const prog = 1 - b.scaredTimer / 4.2;
            const arcY = Math.sin(prog * Math.PI) * 5.8 + 0.14;
            const orbit = prog * Math.PI * 2;
            b.x = b.homeX + Math.sin(b.escapeAng + orbit) * Math.sin(prog * Math.PI) * 7.5;
            b.z = b.homeZ + Math.cos(b.escapeAng + orbit) * Math.sin(prog * Math.PI) * 7.5;
            b.y = arcY;
            b.yaw = b.escapeAng + orbit + Math.PI * 0.5;
            b.flap = Math.sin(time * 24 + b.hopPhase) * 0.8;
          } else {
            const hopT = Math.abs(Math.sin(time * 3.8 + b.hopPhase));
            const wanderA = time * 0.45 + b.hopPhase;
            b.x = b.homeX + Math.cos(wanderA) * 1.25;
            b.z = b.homeZ + Math.sin(wanderA * 0.8) * 1.25;
            b.y = 0.14 + (hopT > 0.72 ? (hopT - 0.72) * 0.45 : 0);
            b.yaw = wanderA + Math.PI * 0.5;
            b.flap = 0.08;
          }
        }
        const bodyMesh = b.isPigeon ? birdInst.pigeon : birdInst.sparrow;
        if (bodyMesh) setPart(bodyMesh, b.bodyIdx, b.x, b.y, b.z, b.yaw, 0, 0, 0, 0, 0, 0, 1, 1, 1);
        const sc = b.scale;
        setPart(birdInst.wingL, b.wingIdx, b.x, b.y, b.z, b.yaw, -0.12 * sc, 0.05 * sc, 0.02 * sc, 0, 0, b.flap, sc, sc, sc);
        setPart(birdInst.wingR, b.wingIdx, b.x, b.y, b.z, b.yaw, 0.12 * sc, 0.05 * sc, 0.02 * sc, 0, 0, -b.flap, sc, sc, sc);
      }
      if (birdInst.sparrow) birdInst.sparrow.instanceMatrix.needsUpdate = true;
      if (birdInst.pigeon) birdInst.pigeon.instanceMatrix.needsUpdate = true;
      birdInst.wingL.instanceMatrix.needsUpdate = true;
      birdInst.wingR.instanceMatrix.needsUpdate = true;
    }

    // Active bubble keys set for duplicate prevention
    const activeKeys = new Set(activeBubbles.map((ab) => ab.textKey));

    // Animate Neighborhood Shibuya Cats (5 InstancedMeshes!)
    if (catInst && cats.length) {
      const catLegOffsets = [[-0.09, 0.12, 0.16], [0.09, 0.12, 0.16], [-0.09, 0.12, -0.16], [0.09, 0.12, -0.16]];
      for (const c of cats) {
        if (c.chatCd > 0) c.chatCd -= dt;
        if (c.fedCd > 0) c.fedCd -= dt;
        if (c.happyTimer > 0) c.happyTimer -= dt;
        const happy = c.happyTimer > 0;
        c.tailRz = Math.sin(time * (happy ? 9 : 3.4) + c.phase) * (happy ? 0.6 : 0.42);
        const hopY = happy ? Math.abs(Math.sin(time * 7 + c.phase)) * 0.16 : 0;

        const distP = player ? Math.hypot(c.x - player.x, c.z - player.z) : 99;
        if (distP < 4.5 && player) {
          const targetYaw = Math.atan2(player.x - c.x, player.z - c.z);
          c.yaw += (targetYaw - c.yaw) * Toon.rateDampFactor(6, dt);
          c.headRx = -0.18 + Math.sin(time * 5 + c.phase) * 0.08;
          c.legSw *= Toon.decayFactor(0.85, dt);
          if (c.chatCd <= 0 && projectToScreen) {
            c.chatCd = 24.0; // cycle 435
            const line = catDeck.next(activeKeys);
            activeKeys.add(line.jp);
            showSpeechBubble(c.group, line, 1.05, true);
          }
        } else {
          c.headRx = Math.sin(time * 1.8 + c.phase) * 0.08;
          if (c.stroll) {
            const a = time * 0.35 + c.phase;
            const nx = c.homeX + Math.cos(a) * 2.1;
            const nz = c.homeZ + Math.sin(a * 0.7) * 2.1;
            const dx = nx - c.x, dz = nz - c.z;
            c.x = nx; c.z = nz;
            if (Math.hypot(dx, dz) > 0.001) c.yaw = Math.atan2(dx, dz);
            c.legSw = Math.sin(time * 6.5 + c.phase) * 0.35;
          }
        }
        c.group.position.set(c.x, hopY, c.z);
        c.group.rotation.y = c.yaw;
        setPart(catInst.shadow, c.idx, c.x, 0, c.z, 0, 0, 0.04, 0, -Math.PI / 2, 0, 0, 0.84, 0.84, 1);
        setPart(catInst.body, c.idx, c.x, hopY, c.z, c.yaw, 0, 0.28, 0, Math.PI / 2, 0, 0, 1, 1, 1);
        setPart(catInst.head, c.idx, c.x, hopY, c.z, c.yaw, 0, 0.44, 0.28, c.headRx, 0, 0, 1, 1, 1);
        setPart(catInst.tail, c.idx, c.x, hopY, c.z, c.yaw, 0, 0.32, -0.26, 0, 0, c.tailRz, 1, 1, 1);
        for (let l = 0; l < 4; l++) {
          const [lx, ly, lz] = catLegOffsets[l];
          const sw = (l === 0 || l === 3) ? c.legSw : -c.legSw;
          setPart(catInst.legs, c.idx * 4 + l, c.x, hopY, c.z, c.yaw, lx, ly, lz, sw, 0, 0, 1, 1, 1);
        }
      }
      catInst.shadow.instanceMatrix.needsUpdate = true;
      catInst.body.instanceMatrix.needsUpdate = true;
      catInst.head.instanceMatrix.needsUpdate = true;
      catInst.legs.instanceMatrix.needsUpdate = true;
      catInst.tail.instanceMatrix.needsUpdate = true;
    }

    // Animate Strolling Shibuya Pedestrians (8 InstancedMeshes!)
    if (pedInst && pedestrians.length) {
      for (const p of pedestrians) {
        if (p.chatCd > 0) p.chatCd -= dt;
        if (p.reactTimer > 0) p.reactTimer -= dt;

        const a = p.pts[p.seg];
        const b = p.pts[p.seg + 1];
        if (!a || !b) { p.seg = 0; p.t = 0; continue; }
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const segLen = Math.max(0.5, Math.hypot(dx, dz));
        const curX = a[0] + dx * p.t;
        const curZ = a[1] + dz * p.t;
        const distPlayer = player ? Math.hypot(curX - player.x, curZ - player.z) : 99;

        if (player && projectToScreen && distPlayer < 3.9 && p.chatCd <= 0) {
          const isBump = distPlayer < 2.1;
          // Cycle 435: intermittent speech — bump always speaks,
          // passing by only 40%, then a long cooldown.
          if (isBump || Math.random() < 0.4) {
            const line = isBump ? bumpDeck.next(activeKeys) : drawPedChatLine(activeKeys);
            activeKeys.add(line.jp);
            showSpeechBubble(p.group, line, 2.25, false, p);
            p.chatCd = 28.0;
          } else p.chatCd = 9.0;
          p.reactTimer = isBump ? 1.4 : 0.9;
        }

        let px = curX, pz = curZ, pyaw = p.group.rotation.y || 0;
        if (distPlayer > 2.2 && p.reactTimer <= 0 && !p.listenHold) {
          p.t += p.dir * (p.speed / segLen) * dt;
          if (p.t >= 1) {
            if (p.seg < p.pts.length - 2) { p.seg++; p.t = 0; }
            else { p.t = 1; p.dir = -1; }
          } else if (p.t <= 0) {
            if (p.seg > 0) { p.seg--; p.t = 1; }
            else { p.t = 0; p.dir = 1; }
          }
          const walkSwing = Math.sin(time * 7.5 + p.phase) * 0.45;
          p.legSw = walkSwing;
          p.torsoY = 0.96 + Math.abs(Math.cos(time * 7.5 + p.phase)) * 0.035;
          p.armLRx = -walkSwing * 0.8;
          p.armRRx = walkSwing * 0.8;
          p.armLRz = 0.12;
          p.armRRz = -0.12;
          p.headRx = Math.sin(time * 3.75 + p.phase) * 0.04;
          p.headRy = Math.sin(time * 0.5 + p.phase) * 0.3;
          p.headRz = 0;
          if (p.habit === 'phone') {
            p.armRRx = -1.0; p.headRx = 0.42;
            p.propX = 0.16; p.propY = 1.08; p.propZ = 0.34;
          } else if (p.habit === 'call') {
            p.armRRx = -2.3; p.armRRz = -0.5; p.headRz = 0.1;
            p.propX = 0.27; p.propY = 1.52; p.propZ = 0.05;
          } else if (p.habit === 'coffee') {
            const sip = Math.max(0, Math.sin(time * 0.55 + p.phase)) ** 6;
            p.armRRx = -0.55 - sip * 1.15; p.headRx = 0.08 - sip * 0.3;
            p.propX = 0.3; p.propY = 0.78 + sip * 0.62; p.propZ = 0.3 - sip * 0.08;
          } else if (p.habit === 'bag') {
            p.armRRx = walkSwing * 0.25;
            p.propX = 0.34; p.propY = 0.72 + Math.abs(Math.cos(time * 7.5 + p.phase)) * 0.03; p.propZ = 0.05;
          }
          px = a[0] + dx * p.t;
          pz = a[1] + dz * p.t;
          pyaw = Math.atan2(dx * p.dir, dz * p.dir);
        } else {
          const legSettle = Toon.decayFactor(0.82, dt);
          const armSettle = Toon.decayFactor(0.85, dt);
          p.legSw *= legSettle;
          p.armLRx *= armSettle;
          if (p.reactTimer > 0) {
            p.armRRx = 2.2 + Math.sin(time * 10 + p.phase) * 0.3;
            p.armRRz = -0.3;
          } else {
            p.armRRx *= armSettle;
          }
          p.headRx *= armSettle;
          p.headRz = 0;
          p.torsoY = 0.96 + (p.reactTimer > 0 ? Math.abs(Math.sin(time * 12)) * 0.08 : 0);
          if (player) {
            const faceYaw = Math.atan2(player.x - curX, player.z - curZ);
            let diff = faceYaw - pyaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            pyaw += diff * Toon.rateDampFactor(8, dt);
          }
        }
        p.group.position.set(px, 0, pz);
        p.group.rotation.y = pyaw;

        setPart(pedInst.shadow, p.idx, px, 0, pz, 0, 0, 0.04, 0, -Math.PI / 2, 0, 0, 0.96, 0.96, 1);
        setPart(pedInst.leg, p.idx * 2, px, 0, pz, pyaw, -0.11, 0.32, 0, p.legSw, 0, 0, 1, 1, 1);
        setPart(pedInst.leg, p.idx * 2 + 1, px, 0, pz, pyaw, 0.11, 0.32, 0, -p.legSw, 0, 0, 1, 1, 1);
        setPart(pedInst.torso, p.idx, px, 0, pz, pyaw, 0, p.torsoY, 0, 0, 0, 0, 1, 1, 1);
        setPart(pedInst.arm, p.idx * 2, px, 0, pz, pyaw, -0.28, 1.05, 0, p.armLRx, 0, p.armLRz, 1, 1, 1);
        setPart(pedInst.arm, p.idx * 2 + 1, px, 0, pz, pyaw, 0.28, 1.05, 0, p.armRRx, 0, p.armRRz, 1, 1, 1);
        setPart(pedInst.head, p.idx, px, 0, pz, pyaw, 0, 1.54, 0, p.headRx, p.headRy, p.headRz, 1, 1, 1);
        setPart(pedInst.hair, p.idx, px, 0, pz, pyaw, 0, 1.58, 0, p.headRx, p.headRy, p.headRz, 1, 1, 1);
        if (p.propSlot >= 0) {
          if (p.habit === 'coffee' && pedInst.propCup) {
            setPart(pedInst.propCup, p.propSlot, px, 0, pz, pyaw, p.propX, p.propY, p.propZ, 0, 0, 0, 1, 1, 1);
          } else if (pedInst.propBox) {
            const isBag = p.habit === 'bag';
            setPart(pedInst.propBox, p.propSlot, px, 0, pz, pyaw, p.propX, p.propY, p.propZ, 0, 0, 0,
              isBag ? 0.26 : 0.14, isBag ? 0.34 : 0.24, isBag ? 0.12 : 0.03);
          }
        }
      }
      pedInst.shadow.instanceMatrix.needsUpdate = true;
      pedInst.leg.instanceMatrix.needsUpdate = true;
      pedInst.torso.instanceMatrix.needsUpdate = true;
      pedInst.arm.instanceMatrix.needsUpdate = true;
      pedInst.head.instanceMatrix.needsUpdate = true;
      pedInst.hair.instanceMatrix.needsUpdate = true;
      if (pedInst.propBox) pedInst.propBox.instanceMatrix.needsUpdate = true;
      if (pedInst.propCup) pedInst.propCup.instanceMatrix.needsUpdate = true;
    }

    // Update & project active speech bubbles cleanly
    for (let i = activeBubbles.length - 1; i >= 0; i--) {
      const ab = activeBubbles[i];
      // Cycle 434: held bubbles never expire while the voice plays.
      if (ab.hold) {
        ab.holdT = (ab.holdT || 0) + dt;
        if (ab.holdT > 20) {
          ab.hold = false;
          ab.timer = Math.max(ab.timer, 1.2);
          if (ab.owner) ab.owner.listenHold = false;
        }
      } else ab.timer -= dt;
      if ((ab.timer <= 0 && !ab.hold) || !ab.target || !ab.target.parent) {
        if (ab.el && ab.el.parentNode) ab.el.parentNode.removeChild(ab.el);
        activeBubbles.splice(i, 1);
        continue;
      }
      if (projectToScreen) {
        const pos = ab.target.position;
        const sp = projectToScreen(new THREE.Vector3(pos.x, pos.y + ab.offsetY, pos.z));
        if (sp.visible) {
          ab.el.style.display = 'flex';
          ab.el.style.left = sp.x + 'px';
          ab.el.style.top = sp.y + 'px';
          ab.el.style.opacity = ab.timer < 0.45 ? String(Math.max(0, ab.timer / 0.45)) : '1';
        } else {
          ab.el.style.display = 'none';
        }
      }
    }

    // Swirl falling sakura petals
    if (petalsPoints) {
      const arr = petalsPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += (Math.sin(time + i) * 0.45 + 0.65) * dt;
        arr[i + 1] -= 0.75 * dt;
        arr[i + 2] += Math.cos(time * 0.8 + i) * 0.35 * dt;
        if (arr[i + 1] < 0.3) {
          arr[i + 1] = 22 + Math.random() * 5;
          arr[i] = (player ? player.x : 0) + (Math.random() - 0.5) * 120;
          arr[i + 2] = (player ? player.z : 0) + (Math.random() - 0.5) * 120;
        }
      }
      petalsPoints.geometry.attributes.position.needsUpdate = true;
    }

    // One-way Japanese left-lane cruising on pre-clipped, building-clear
    // routes. Reaching the end fades out and hides the vehicle; respawn
    // waits until the entry point is >100m from the player or off-camera,
    // so there is no wrap-teleport pop-in inside the view.
    for (const v of vehicles) {
      const setFade = (opacity) => {
        v.fade = opacity;
        for (const entry of v.mats) {
          // Multiply the base opacity and keep base transparency, so
          // the contact shadow stays a soft translucent ellipse that
          // blends into the road instead of an opaque square.
          entry.m.transparent = entry.baseTransparent || opacity < 1;
          entry.m.opacity = entry.baseOpacity * opacity;
        }
      };
      if (v.state === 'wait') {
        const entry = v.sampleRoute(v.route, 0);
        const distEntry = player ? Math.hypot(entry.x - player.x, entry.z - player.z) : 999;
        let offCamera = false;
        if (projectToScreen) {
          const sp = projectToScreen(new THREE.Vector3(entry.x, 1, entry.z));
          // Cycle 100: projectToScreen.visible now also requires the
          // anchor inside the viewport and clamps x/y for labels, so
          // !visible alone means off-camera here; the rectangle check
          // below stays as a belt-and-braces guard.
          const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
          const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
          offCamera = !sp.visible || (vw > 0 && (sp.x < -60 || sp.x > vw + 60 || sp.y < -60 || sp.y > vh + 60));
        }
        if (distEntry > 100 || offCamera) {
          v.state = 'drive';
          v.s = 0;
          v.heading = entry.heading;
          v.mesh.visible = true;
          v.mesh.position.set(entry.x, 0, entry.z);
          v.mesh.rotation.y = entry.heading;
          setFade(0);
        }
        continue;
      }
      const distPlayer = player ? Math.hypot(v.mesh.position.x - player.x, v.mesh.position.z - player.z) : 99;
      const remaining = v.route.total - v.s;
      if (distPlayer < 6.5 && remaining > 8) continue; // politely stop for the player
      v.s += v.speed * dt;
      if (v.s >= v.route.total) {
        v.state = 'wait';
        v.mesh.visible = false;
        setFade(0);
        continue;
      }
      const pos = v.sampleRoute(v.route, v.s);
      // Smooth heading through corners (offset path is mitered, so the
      // position itself never jumps; this just eases the yaw).
      let diff = pos.heading - v.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      v.heading += diff * Toon.rateDampFactor(4, dt);
      v.mesh.position.set(pos.x, 0, pos.z);
      v.mesh.rotation.y = v.heading;
      const fadeTarget = Math.min(1, (v.route.total - v.s) / 6);
      if (v.fade < fadeTarget) setFade(Math.min(fadeTarget, v.fade + dt / 0.9));
      else if (v.fade > fadeTarget) setFade(fadeTarget);
    }
  }

  function setTimeOfDay(mode, weather, seasonInfo) {
    // Cycle 180: keep the pedestrian-chat context in sync.
    setPedChatContext({
      mode: mode || pedChatContext.mode,
      weather: weather || pedChatContext.weather,
      ...(seasonInfo && seasonInfo.season
        ? { season: seasonInfo.season, christmasWeek: !!seasonInfo.christmasWeek }
        : pedSeasonFromDate(new Date()))
    });
    const lampHex = mode === 'night' ? 0xffe066 : mode === 'sunset' ? 0xffcb77 : 0xfffdf2;
    for (const m of lampGlowMats) m.color.setHex(lampHex);
    let poolOp = mode === 'night' ? 0.78 : mode === 'sunset' ? 0.30 : 0.0;
    if (weather === 'rain') poolOp = Math.max(poolOp, 0.38); // wet-street lamp reflections
    if (weather === 'snow') poolOp = Math.max(poolOp, 0.22); // soft glow on snow, weaker than rain
    for (const pm of lampPoolMats) pm.opacity = poolOp;
    if (MAT.cloud) {
      if (mode === 'night') {
        MAT.cloud.color.setHex(0x2d3263);
        MAT.cloud.opacity = 0.58;
      } else if (mode === 'sunset') {
        MAT.cloud.color.setHex(0xffd6b0);
        MAT.cloud.opacity = 0.85;
      } else {
        MAT.cloud.color.setHex(0xffffff);
        MAT.cloud.opacity = 0.92;
      }
    }
    if (petalsPoints) {
      petalsPoints.material.color.setHex(mode === 'night' ? 0x90e0ef : 0xe8a7b8);
      petalsPoints.visible = weather !== 'rain' && weather !== 'snow'; // petals don't fall in rain/snow
    }
  }

  // Cycle 674 (user feedback): the snack button fed the pet even in
  // front of a street cat. game.js asks here first; a cat within
  // bubble range (4.5m) gets the snack and reacts happily, and the
  // pet is fed only when no cat is near. fedCd keeps a full cat
  // from silently eating the whole snack stock.
  function findNearestCat(px, pz, maxD) {
    let best = null;
    let bestDist = maxD || 4.5;
    for (const c of cats) {
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d < bestDist) { bestDist = d; best = c; }
    }
    return best ? { cat: best, dist: bestDist } : null;
  }
  function feedNearestCat(px, pz, maxD) {
    const found = findNearestCat(px, pz, maxD);
    if (!found) return null;
    const c = found.cat;
    if (c.fedCd > 0) return { ok: false, reason: 'full', dist: found.dist, x: c.x, z: c.z };
    c.fedCd = 30;
    c.happyTimer = 2.4;
    c.chatCd = Math.max(c.chatCd, 12);
    c.yaw = Math.atan2(px - c.x, pz - c.z);
    const line = catHappyDeck.next(new Set(activeBubbles.map((ab) => ab.textKey)));
    showSpeechBubble(c.group, line, 1.05, true);
    return { ok: true, dist: found.dist, x: c.x, z: c.z, line };
  }

  window.ShibuyaProps = {
    populate,
    update,
    setTimeOfDay,
    hideChatBubbles,
    getSeats: () => seats,
    findNearestSeat,
    findNearestCat,
    feedNearestCat,
    getStreetProps: () => streetProps,
    findNearestStreetProp,
    getVehicleStats: () => vehicles.map((v) => ({
      routeLen: Math.round(v.route.total),
      state: v.state,
      x: Math.round(v.mesh.position.x),
      z: Math.round(v.mesh.position.z)
    })),
    getPopulateStats: () => populateStats,
    getPolyforkStats: () => ({ ...polyforkStats }),
    getLivingStats: () => ({
      birds: birds.length,
      cats: cats.length,
      seats: seats.length,
      streetProps: streetProps.length,
      pedestrians: pedestrians.length,
      activeBubbles: activeBubbles.map((b) => b.textKey)
    }),
    // Cycle 180: pedestrian chat context (season/weather/time).
    getPedChatContext: () => ({ ...pedChatContext }),
    setPedChatContext,
    pedChatLineEligible,
    drawPedChatLine,
    getPedChatLines: () => PED_CHAT_LINES.slice(),
    debugShowPedBubble: (line) => {
      let best = null;
      let bestDist = Infinity;
      for (const p of pedestrians) {
        const d = Math.hypot(p.group.position.x, p.group.position.z - 5);
        if (d < bestDist) { bestDist = d; best = p; }
      }
      if (!best || !line) return false;
      return !!showSpeechBubble(best.group, line, 2.25, false);
    }
  };
})();
