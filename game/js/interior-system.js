(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;
  // Cycle 191: canvas textures bypass the i18n DOM observer, so
  // Korean canvas labels must go through KotobaI18n.t() at draw time
  // (locale switch reloads the page, so creation-time is exact).
  const tKo = (s) => (window.KotobaI18n ? window.KotobaI18n.t(String(s == null ? '' : s)) : String(s == null ? '' : s));

  let currentShop = null;
  let indoorNpcs = [];
  let indoorGuests = [];
  let indoorLabelLayer = null;
  let exitMatPos = { x: 0, z: 5.5 };
  let wallGroups = null;
  // Cycle 17: indoor prop registry (board/display anchors + one seat per
  // shop) and big-furniture AABB colliders. Layout is keyed by shop id
  // (not theme: salon's theme is 'cafe' for wallpaper only). Anchors sit
  // on the player side of the counter so they are reachable; colliders
  // cover big furniture only — chairs/stools/plants/NPCs stay passable
  // so sitting down and standing up can never wedge the player.
  // board: [x, z, boardNameJa, boardNameKo], display: [x, z],
  // seat: [x, z, yaw(facing), labelKo, addChair?1:0],
  // colliders: [cx, cz, w, d] matching populateThemeFurniture boxes.
  const INDOOR_LAYOUTS = {
    shop_ramen: {
      board: [-5.6, -1.2, 'お品書き', '메뉴판'], display: [5.6, -1.2],
      seat: [0, -1.35, Math.PI, '카운터 스툴에 앉기', 0],
      colliders: [[0, -2.55, 9.6, 1.25], [0, -6.1, 8.2, 0.9], [-7.2, 3.6, 1.15, 0.85], [7.2, 3.6, 0.85, 0.72]],
      word: { word: '食券', reading: 'しょっけん', meaning: '식권', exampleJa: '食券を買ってから並びます。', exampleKo: '식권을 사고 나서 줄을 섭니다.' }
    },
    shop_109: {
      board: [-2.6, -1.55, '新作案内', '신상품 안내판'], display: [2.6, -1.55],
      seat: [-6.4, 4.2, Math.PI / 2, '휴게 의자에 앉기', 1],
      colliders: [[0, -2.9, 6.8, 1.15], [-7.9, 0.4, 0.8, 3.2], [7.9, 0.4, 0.8, 3.2]],
      word: { word: '試着', reading: 'しちゃく', meaning: '피팅(입어보기)', exampleJa: '試着室はあちらです。', exampleKo: '피팅룸은 저쪽입니다.' }
    },
    shop_seibu: {
      board: [-2.6, -1.55, 'フロア案内', '층 안내판'], display: [2.6, -1.55],
      seat: [-6.8, -3.6, Math.PI / 2, '휴게 의자에 앉기', 1],
      colliders: [[0, -2.9, 7.2, 1.2], [-5.8, 2.1, 2.6, 1.25], [5.8, 2.1, 2.6, 1.25]],
      word: { word: '免税', reading: 'めんぜい', meaning: '면세', exampleJa: '免税手続きはこちらです。', exampleKo: '면세 수속은 이쪽입니다.' }
    },
    shop_bic: {
      board: [-2.6, -1.55, '特価案内', '특가 안내판'], display: [2.6, -1.55],
      seat: [-6.6, 4.4, Math.PI / 2, '휴게 의자에 앉기', 1],
      colliders: [[0, -2.9, 6.8, 1.15], [-5.8, -1.0, 2.5, 1.0], [5.8, -1.0, 2.5, 1.0], [-5.8, 2.4, 2.5, 1.0], [5.8, 2.4, 2.5, 1.0]],
      word: { word: '保証書', reading: 'ほしょうしょ', meaning: '보증서', exampleJa: '保証書を大切に保管してください。', exampleKo: '보증서를 소중히 보관해 주세요.' }
    },
    shop_pharmacy: {
      board: [-2.6, -1.55, '処方箋受付', '처방전 접수 안내'], display: [2.6, -1.55],
      seat: [-5.8, 4.0, Math.PI, '대기 의자에 앉기', 1],
      colliders: [[0, -2.9, 7.0, 1.15], [-5.8, -5.85, 2.2, 0.8], [5.8, -5.85, 2.2, 0.8], [-7.5, 0.8, 0.8, 2.4], [7.5, 0.8, 0.8, 2.4]],
      word: { word: '処方箋', reading: 'しょほうせん', meaning: '처방전', exampleJa: '処方箋を持ってきました。', exampleKo: '처방전을 가져왔습니다.' }
    },
    shop_bank: {
      board: [-2.6, -1.5, '窓口案内', '창구 안내판'], display: [2.6, -1.5],
      seat: [4.8, 2.0, Math.PI, '대기 의자에 앉기', 1],
      colliders: [[0, -2.85, 7.6, 1.25], [6.4, -2.2, 1.0, 1.2], [6.4, 0.2, 1.0, 1.2], [-6.4, -6.35, 1.8, 0.9]],
      word: { word: '為替', reading: 'かわせ', meaning: '환율·외환', exampleJa: '本日の為替レートを確認します。', exampleKo: '오늘의 환율을 확인합니다.' }
    },
    shop_cinema: {
      board: [-2.6, -1.55, '上映案内', '상영 안내판'], display: [2.6, -1.55],
      seat: [5.2, 1.5, Math.PI, '극장 좌석에 앉기', 0],
      colliders: [[0, -2.9, 6.8, 1.15], [-6.8, -2.6, 1.4, 1.4]],
      word: { word: '字幕', reading: 'じまく', meaning: '자막', exampleJa: '日本語字幕つきで上映します。', exampleKo: '일본어 자막으로 상영합니다.' }
    },
    shop_salon: {
      board: [-2.6, -1.55, 'サロンメニュー', '살롱 메뉴판'], display: [2.6, -1.55],
      seat: [-5.8, 2.6, Math.PI / 2, '스타일링 의자에 앉기', 0],
      colliders: [[0, -3.0, 6.0, 1.05], [8.2, 2.6, 0.55, 2.2]],
      word: { word: '予約', reading: 'よやく', meaning: '예약', exampleJa: 'カットの予約をお願いします。', exampleKo: '커트 예약을 부탁합니다.' }
    },
    shop_hotel: {
      board: [-2.6, -1.5, '館内案内', '관내 안내판'], display: [2.6, -1.5],
      seat: [6.4, 4.3, Math.PI, '로비 의자에 앉기', 1],
      colliders: [[0, -2.85, 7.4, 1.25], [-4.8, 2.75, 1.5, 0.75], [4.8, 2.75, 1.5, 0.75]],
      word: { word: '朝食', reading: 'ちょうしょく', meaning: '조식', exampleJa: '朝食は七時からです。', exampleKo: '조식은 7시부터입니다.' }
    },
    shop_ryokan: {
      board: [-3.4, -3.4, '夕食案内', '저녁 식사 안내판'], display: [3.4, -3.4],
      seat: [0, -1.15, Math.PI, '자부톤에 앉기', 0],
      colliders: [[-4.2, 1.2, 1.95, 1.4], [0, -2.2, 1.95, 1.4], [4.2, 1.2, 1.95, 1.4]],
      word: { word: '温泉', reading: 'おんせん', meaning: '온천', exampleJa: '温泉でゆっくり休みました。', exampleKo: '온천에서 푹 쉬었습니다.' }
    },
    shop_clinic: {
      board: [-2.6, -1.5, '診療案内', '진료 안내판'], display: [2.6, -1.5],
      seat: [4.6, 1.6, 0, '대기 벤치에 앉기', 0],
      colliders: [[0, -2.85, 6.8, 1.2], [-5.6, 0.4, 2.6, 1.25], [6.4, -5.8, 2.0, 0.8]],
      word: { word: '保険証', reading: 'ほけんしょう', meaning: '보험증', exampleJa: '保険証をご提示ください。', exampleKo: '보험증을 제시해 주세요.' }
    },
    shop_hikarie: {
      board: [-2.7, -2.0, '進捗ボード', '진척 보드'], display: [2.7, -2.0],
      seat: [-2.8, 3.8, Math.PI, '회의 의자에 앉기', 1],
      colliders: [[0, -3.5, 3.4, 1.1], [-5.2, -1.6, 2.4, 1.0], [5.2, -1.6, 2.4, 1.0], [-4.8, 2.4, 2.4, 1.0], [4.8, 2.4, 2.4, 1.0], [0, 1.55, 3.4, 1.8], [6.8, 4.8, 1.8, 1.0]],
      word: { word: '会議', reading: 'かいぎ', meaning: '회의', exampleJa: '会議は三時から始まります。', exampleKo: '회의는 3시부터 시작합니다.' }
    },
    shop_markcity: {
      board: [-2.6, -1.55, 'メニュー', '카페 메뉴판'], display: [2.6, -1.55],
      seat: [5.35, 3.4, -Math.PI / 2, '카페 의자에 앉기', 0],
      colliders: [[0, -2.9, 8.0, 1.2], [-4.6, 0.2, 1.7, 1.7], [4.6, 0.2, 1.7, 1.7], [-4.2, 3.4, 1.7, 1.7], [4.2, 3.4, 1.7, 1.7]],
      word: { word: '持ち帰り', reading: 'もちかえり', meaning: '포장(테이크아웃)', exampleJa: '持ち帰りでお願いします。', exampleKo: '포장으로 부탁합니다.' }
    },
    shop_station: {
      board: [-2.6, -1.5, '路線案内', '노선 안내판'], display: [2.6, -1.5],
      seat: [6.2, 4.2, Math.PI, '대기 의자에 앉기', 1],
      colliders: [[0, -2.85, 7.2, 1.25], [-8.1, -0.4, 0.75, 3.2], [-4.2, 2.4, 1.6, 2.2], [4.2, 2.4, 1.6, 2.2]],
      word: { word: '忘れ物', reading: 'わすれもの', meaning: '분실물', exampleJa: '忘れ物はこちらで預かっています。', exampleKo: '분실물은 여기서 맡고 있습니다.' }
    },
    shop_dojo: {
      board: [-2.6, -4.6, '道場案内', '도장 안내판'], display: [2.6, -4.6],
      seat: [-6.8, 0.4, Math.PI, '독서 의자에 앉기', 1],
      colliders: [[0, -6.2, 14.6, 0.65], [-5.2, -1.2, 2.2, 1.3], [5.2, -1.2, 2.2, 1.3], [2.8, 1.6, 2.2, 1.3]],
      word: { word: '漫画', reading: 'まんが', meaning: '만화', exampleJa: '好きな漫画を読みました。', exampleKo: '좋아하는 만화를 읽었습니다.' }
    }
  };
  // Cycle 182 (user feedback): board words were only 5 per shop
  // (board word + 4 menu items, 75 total) with no topic grouping.
  // Each shop now teaches 12 words: board word + 11 menu items in
  // 3 topic groups (menu / ordering / payment-facilities style),
  // 180 total. [word, reading, meaningKo, priceYen, topicKo]
  const SHOP_MENUS = {
    shop_ramen: [['醤油ラーメン', 'しょうゆらーめん', '간장 라멘', 980, '메뉴'], ['味噌ラーメン', 'みそらーめん', '된장 라멘', 1080, '메뉴'], ['餃子', 'ぎょうざ', '교자(군만두)', 450, '메뉴'], ['替え玉', 'かえだま', '면 추가', 200, '메뉴'], ['味玉', 'あじたま', '맛달걀', 150, '메뉴'], ['チャーシュー', 'ちゃーしゅー', '차슈(돼지고기)', 300, '메뉴'], ['麺の硬さ', 'めんのかたさ', '면의 단단함', 0, '주문'], ['大盛り', 'おおもり', '곱빼기', 150, '주문'], ['トッピング', 'とっぴんぐ', '토핑 추가', 0, '주문'], ['券売機', 'けんばいき', '식권 자판기', 0, '계산·시설'], ['カウンター席', 'かうんたーせき', '카운터 자리', 0, '계산·시설']],
    shop_109: [['ワンピース', 'わんぴーす', '원피스', 6900, '패션'], ['スニーカー', 'すにーかー', '운동화', 8900, '패션'], ['バッグ', 'ばっぐ', '가방', 5900, '패션'], ['帽子', 'ぼうし', '모자', 2900, '패션'], ['新作', 'しんさく', '신상품', 0, '패션'], ['サイズ', 'さいず', '사이즈', 0, '피팅·구매'], ['色違い', 'いろちがい', '다른 색상', 0, '피팅·구매'], ['試着室', 'しちゃくしつ', '피팅룸', 0, '피팅·구매'], ['セール', 'せーる', '세일', 0, '계산·혜택'], ['ポイント', 'ぽいんと', '포인트', 0, '계산·혜택'], ['返品', 'へんぴん', '반품', 0, '계산·혜택']],
    shop_seibu: [['化粧品', 'けしょうひん', '화장품', 4500, '상품'], ['お菓子', 'おかし', '과자', 1200, '상품'], ['靴', 'くつ', '신발', 9800, '상품'], ['時計', 'とけい', '시계', 19800, '상품'], ['贈り物', 'おくりもの', '선물', 0, '상품'], ['地下食品売り場', 'ちかしょくひんうりば', '지하 식품 매장', 0, '층·시설'], ['案内所', 'あんないじょ', '안내소', 0, '층·시설'], ['休憩所', 'きゅうけいじょ', '휴게소', 0, '층·시설'], ['包装', 'ほうそう', '포장', 0, '서비스'], ['配送', 'はいそう', '배송', 0, '서비스'], ['免税カウンター', 'めんぜいかうんたー', '면세 카운터', 0, '서비스']],
    shop_bic: [['冷蔵庫', 'れいぞうこ', '냉장고', 89800, '가전'], ['洗濯機', 'せんたくき', '세탁기', 69800, '가전'], ['イヤホン', 'いやほん', '이어폰', 12800, '가전'], ['充電器', 'じゅうでんき', '충전기', 2980, '가전'], ['電池', 'でんち', '건전지', 0, '가전'], ['型番', 'かたばん', '모델 번호', 0, '구매 상담'], ['在庫', 'ざいこ', '재고', 0, '구매 상담'], ['値引き', 'ねびき', '할인', 0, '구매 상담'], ['修理', 'しゅうり', '수리', 0, '애프터서비스'], ['延長保証', 'えんちょうほしょう', '연장 보증', 0, '애프터서비스'], ['設置工事', 'せっちこうじ', '설치 공사', 0, '애프터서비스']],
    shop_pharmacy: [['風邪薬', 'かぜぐすり', '감기약', 1280, '약·용품'], ['絆創膏', 'ばんそうこう', '반창고', 380, '약·용품'], ['日焼け止め', 'ひやけどめ', '선크림', 1480, '약·용품'], ['目薬', 'めぐすり', '안약', 780, '약·용품'], ['マスク', 'ますく', '마스크', 0, '약·용품'], ['症状', 'しょうじょう', '증상', 0, '상담'], ['アレルギー', 'あれるぎー', '알레르기', 0, '상담'], ['副作用', 'ふくさよう', '부작용', 0, '상담'], ['お薬手帳', 'おくすりてちょう', '약 수첩', 0, '처방·복용'], ['食後', 'しょくご', '식후', 0, '처방·복용'], ['一日三回', 'いちにちさんかい', '하루 세 번', 0, '처방·복용']],
    shop_bank: [['口座', 'こうざ', '계좌', 0, '계좌·송금'], ['振り込み', 'ふりこみ', '송금', 220, '계좌·송금'], ['両替', 'りょうがえ', '환전', 0, '계좌·송금'], ['通帳', 'つうちょう', '통장', 0, '계좌·송금'], ['手数料', 'てすうりょう', '수수료', 0, '계좌·송금'], ['本人確認', 'ほんにんかくにん', '본인 확인', 0, '창구 절차'], ['印鑑', 'いんかん', '도장(인감)', 0, '창구 절차'], ['番号札', 'ばんごうふだ', '번호표', 0, '창구 절차'], ['預金', 'よきん', '예금', 0, '저축·기타'], ['引き出し', 'ひきだし', '출금', 0, '저축·기타'], ['暗証番号', 'あんしょうばんごう', '비밀번호(PIN)', 0, '저축·기타']],
    shop_cinema: [['前売り券', 'まえうりけん', '예매권', 1600, '티켓'], ['ポップコーン', 'ぽっぷこーん', '팝콘', 600, '티켓'], ['座席', 'ざせき', '좌석', 0, '티켓'], ['上映時間', 'じょうえいじかん', '상영 시간', 0, '티켓'], ['吹き替え', 'ふきかえ', '더빙', 0, '티켓'], ['満席', 'まんせき', '만석', 0, '상영 안내'], ['予告編', 'よこくへん', '예고편', 0, '상영 안내'], ['途中入場', 'とちゅうにゅうじょう', '중간 입장', 0, '상영 안내'], ['ドリンク', 'どりんく', '음료', 0, '매점·시설'], ['パンフレット', 'ぱんふれっと', '팸플릿', 0, '매점·시설'], ['トイレ', 'といれ', '화장실', 0, '매점·시설']],
    shop_salon: [['カット', 'かっと', '커트', 4500, '시술'], ['カラー', 'からー', '염색', 7000, '시술'], ['パーマ', 'ぱーま', '파마', 8000, '시술'], ['シャンプー', 'しゃんぷー', '샴푸', 1000, '시술'], ['前髪', 'まえがみ', '앞머리', 0, '시술'], ['長さ', 'ながさ', '길이', 0, '상담'], ['毛先', 'けさき', '머리카락 끝', 0, '상담'], ['写真を見せる', 'しゃしんをみせる', '사진 보여주기', 0, '상담'], ['指名', 'しめい', '담당 지정', 0, '예약·계산'], ['所要時間', 'しょようじかん', '소요 시간', 0, '예약·계산'], ['次回予約', 'じかいよやく', '다음 예약', 0, '예약·계산']],
    shop_hotel: [['宿泊', 'しゅくはく', '숙박', 12000, '숙박'], ['ルームサービス', 'るーむさーびす', '룸서비스', 2500, '숙박'], ['荷物預かり', 'にもつあずかり', '짐 보관', 0, '숙박'], ['チェックアウト', 'ちぇっくあうと', '체크아웃', 0, '숙박'], ['連泊', 'れんぱく', '연박', 0, '숙박'], ['フロント', 'ふろんと', '프런트', 0, '시설·요청'], ['大浴場', 'だいよくじょう', '대욕장', 0, '시설·요청'], ['タオル', 'たおる', '수건', 0, '시설·요청'], ['モーニングコール', 'もーにんぐこーる', '모닝콜', 0, '서비스'], ['タクシーを呼ぶ', 'たくしーをよぶ', '택시 부르기', 0, '서비스'], ['領収書', 'りょうしゅうしょ', '영수증', 0, '서비스']],
    shop_ryokan: [['露天風呂', 'ろてんぶろ', '노천탕', 0, '온천·객실'], ['懐石料理', 'かいせきりょうり', '가이세키 요리', 8000, '온천·객실'], ['浴衣', 'ゆかた', '유카타', 0, '온천·객실'], ['布団', 'ふとん', '이불', 0, '온천·객실'], ['貸切風呂', 'かしきりぶろ', '대절탕(프라이빗 온천)', 0, '온천·객실'], ['夕食の時間', 'ゆうしょくのじかん', '저녁 식사 시간', 0, '식사'], ['朝ごはん', 'あさごはん', '아침밥', 0, '식사'], ['苦手な食材', 'にがてなしょくざい', '못 먹는 식재료', 0, '식사'], ['仲居さん', 'なかいさん', '객실 담당 직원', 0, '서비스'], ['送迎バス', 'そうげいばす', '송영 버스', 0, '서비스'], ['お土産', 'おみやげ', '기념품', 0, '서비스']],
    shop_clinic: [['診察', 'しんさつ', '진찰', 3000, '진료'], ['予防接種', 'よぼうせっしゅ', '예방접종', 3500, '진료'], ['血液検査', 'けつえきけんさ', '혈액검사', 2000, '진료'], ['待合室', 'まちあいしつ', '대기실', 0, '진료'], ['問診票', 'もんしんひょう', '문진표', 0, '진료'], ['熱', 'ねつ', '열', 0, '증상'], ['咳', 'せき', '기침', 0, '증상'], ['痛み', 'いたみ', '통증', 0, '증상'], ['紹介状', 'しょうかいじょう', '소견서(소개장)', 0, '수속'], ['診察券', 'しんさつけん', '진찰권', 0, '수속'], ['次回の予約', 'じかいのよやく', '다음 예약', 0, '수속']],
    shop_hikarie: [['資料', 'しりょう', '자료', 0, '업무'], ['残業', 'ざんぎょう', '야근', 0, '업무'], ['打ち合わせ', 'うちあわせ', '협의·미팅', 0, '업무'], ['名刺', 'めいし', '명함', 0, '업무'], ['締め切り', 'しめきり', '마감', 0, '업무'], ['会議室', 'かいぎしつ', '회의실', 0, '오피스'], ['受付', 'うけつけ', '접수처', 0, '오피스'], ['入館証', 'にゅうかんしょう', '출입증', 0, '오피스'], ['共有', 'きょうゆう', '공유', 0, '협업'], ['確認お願いします', 'かくにんおねがいします', '확인 부탁드립니다', 0, '협업'], ['進捗', 'しんちょく', '진척', 0, '협업']],
    shop_markcity: [['コーヒー', 'こーひー', '커피', 550, '메뉴'], ['ケーキ', 'けーき', '케이크', 680, '메뉴'], ['紅茶', 'こうちゃ', '홍차', 500, '메뉴'], ['窓際の席', 'まどぎわのせき', '창가 자리', 0, '메뉴'], ['季節限定', 'きせつげんてい', '계절 한정', 0, '메뉴'], ['店内で', 'てんないで', '매장에서', 0, '주문'], ['砂糖なし', 'さとうなし', '설탕 없이', 0, '주문'], ['サイズ変更', 'さいずへんこう', '사이즈 변경', 0, '주문'], ['Wi-Fi', 'わいふぁい', '와이파이', 0, '시설'], ['コンセント', 'こんせんと', '콘센트', 0, '시설'], ['長居', 'ながい', '오래 머무르기', 0, '시설']],
    shop_station: [['定期券', 'ていきけん', '정기권', 8000, '승차권'], ['切符', 'きっぷ', '표', 200, '승차권'], ['乗り換え', 'のりかえ', '환승', 0, '승차권'], ['改札', 'かいさつ', '개찰구', 0, '승차권'], ['ICカード', 'あいしーかーど', '교통카드', 0, '승차권'], ['ホーム', 'ほーむ', '승강장', 0, '안내'], ['発車時刻', 'はっしゃじこく', '출발 시각', 0, '안내'], ['遅延', 'ちえん', '지연', 0, '안내'], ['コインロッカー', 'こいんろっかー', '코인 로커', 0, '시설'], ['駅員さん', 'えきいんさん', '역무원', 0, '시설'], ['出口', 'でぐち', '출구', 0, '시설']],
    shop_dojo: [['新刊', 'しんかん', '신간', 0, '만화·책'], ['個室', 'こしつ', '개인실', 1200, '만화·책'], ['飲み放題', 'のみほうだい', '음료 무한리필', 0, '만화·책'], ['延長', 'えんちょう', '연장', 300, '만화·책'], ['続き', 'つづき', '다음 권(이어서)', 0, '만화·책'], ['会員証', 'かいいんしょう', '회원증', 0, '이용'], ['料金', 'りょうきん', '요금', 0, '이용'], ['時間制', 'じかんせい', '시간제', 0, '이용'], ['シャワー', 'しゃわー', '샤워', 0, '시설'], ['毛布', 'もうふ', '담요', 0, '시설'], ['静かに', 'しずかに', '조용히', 0, '시설']]
  };
  // Cycle 456 (user feedback): village shops were street counters
  // that only opened a modal. They now enter a real interior like
  // Shibuya shops: generic layout by shop category (board/display/
  // seat/colliders), an owner NPC behind the counter, ambient guests
  // with speech bubbles, and a category menu board.
  const VILLAGE_SHOP_MENUS = {
    clothing: [['試着', 'しちゃく', '피팅(입어보기)', 0, '피팅·구매'], ['サイズ', 'さいず', '사이즈', 0, '피팅·구매'], ['色違い', 'いろちがい', '다른 색상', 0, '피팅·구매'], ['新作', 'しんさく', '신상품', 6900, '상품'], ['帽子', 'ぼうし', '모자', 2900, '상품'], ['バッグ', 'ばっぐ', '가방', 5900, '상품'], ['セール', 'せーる', '세일', 0, '계산·혜택'], ['返品', 'へんぴん', '반품', 0, '계산·혜택']],
    items: [['お土産', 'おみやげ', '기념품', 1200, '상품'], ['贈り物', 'おくりもの', '선물', 2500, '상품'], ['在庫', 'ざいこ', '재고', 0, '구매 상담'], ['値引き', 'ねびき', '할인', 0, '구매 상담'], ['包装', 'ほうそう', '포장', 0, '서비스'], ['配送', 'はいそう', '배송', 0, '서비스'], ['領収書', 'りょうしゅうしょ', '영수증', 0, '계산'], ['現金', 'げんきん', '현금', 0, '계산']],
    ramen: [['おすすめ', 'おすすめ', '추천 메뉴', 0, '주문'], ['大盛り', 'おおもり', '곱빼기', 150, '주문'], ['持ち帰り', 'もちかえり', '포장(테이크아웃)', 0, '주문'], ['辛さ', 'からさ', '매운맛 정도', 0, '주문'], ['温かい', 'あたたかい', '따뜻한', 0, '메뉴'], ['冷たい', 'つめたい', '차가운', 0, '메뉴'], ['会計', 'かいけい', '계산', 0, '계산'], ['割り勘', 'わりかん', '더치페이', 0, '계산']]
  };
  const VILLAGE_GUEST_LINES = [
    { jp: 'この店、雰囲気がいいですね。', ko: '이 가게 분위기가 좋네요.' },
    { jp: 'おすすめを聞いてみましょう。', ko: '추천 메뉴를 물어봐요.' },
    { jp: 'ゆっくり見て回ります。', ko: '천천히 둘러볼게요.' }
  ];
  function villageShopCategory(shop) {
    if (shop && shop.category) return shop.category;
    const study = window.KotobaStudy;
    const cats = study && study.getShopCategories && shop ? study.getShopCategories(shop.id) : [];
    return cats[0] || 'items';
  }
  function villageLayoutFor(shop) {
    const cat = villageShopCategory(shop);
    const words = {
      clothing: { word: '試着室', reading: 'しちゃくしつ', meaning: '피팅룸', exampleJa: '試着室はあちらです。', exampleKo: '피팅룸은 저쪽입니다.' },
      items: { word: 'お土産', reading: 'おみやげ', meaning: '기념품', exampleJa: 'お土産を買いました。', exampleKo: '기념품을 샀어요.' },
      ramen: { word: 'おすすめ', reading: 'おすすめ', meaning: '추천', exampleJa: 'おすすめは何ですか。', exampleKo: '추천 메뉴는 뭐예요?' }
    };
    return {
      board: [-2.6, -1.55, 'お品書き', '메뉴·안내판'], display: [2.6, -1.55],
      seat: [-5.8, 2.6, Math.PI / 2, '휴게 의자에 앉기', 1],
      colliders: [[0, -2.9, 6.8, 1.15], [-5.8, 0.4, 2.5, 1.0], [5.8, 0.4, 2.5, 1.0]],
      word: words[cat] || words.items
    };
  }
  function villageGuestsFor(shop) {
    return [
      { ix: -3.6, iz: 2.8, iyaw: 0.5, pose: 'stand', outfit: 0x4dabf7, hat: 'none' }, // cycle 709: clear of village seat
      { ix: 4.8, iz: 2.6, iyaw: -0.6, pose: 'stand', outfit: 0xff8fab, hat: 'beret' }
    ];
  }
  let indoorProps = [];
  let indoorSeats = [];
  let indoorColliders = [];
  let indoorPropRings = [];
  const PLAYER_RADIUS = 0.45;

  function isInteriorBlocked(x, z) {
    for (const c of indoorColliders) {
      if (Math.abs(x - c.cx) < c.w / 2 + PLAYER_RADIUS
        && Math.abs(z - c.cz) < c.d / 2 + PLAYER_RADIUS) return true;
    }
    return false;
  }

  function makeFloorTexture(theme) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');

    if (theme === 'ryokan') {
      // Authentic woven Japanese tatami mats!
      g.fillStyle = '#c9d99a';
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = 'rgba(120, 140, 70, 0.25)';
      g.lineWidth = 2;
      for (let y = 0; y < 512; y += 6) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
      }
      g.strokeStyle = '#3a5a40';
      g.lineWidth = 10;
      g.strokeRect(8, 8, 240, 160);
      g.strokeRect(264, 8, 240, 160);
      g.strokeRect(8, 176, 240, 160);
      g.strokeRect(264, 176, 240, 160);
      g.strokeRect(8, 344, 240, 160);
      g.strokeRect(264, 344, 240, 160);
    } else if (theme === 'seibu_marble') {
      // Upscale Warm Ivory & Champagne-Gold Luxury Marble Tiles for Seibu Department Store!
      g.fillStyle = '#fcf8f0';
      g.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          g.fillStyle = (r + col) % 2 === 0 ? '#fffdf7' : '#f3e7d3';
          g.fillRect(col * 128 + 3, r * 128 + 3, 122, 122);
          g.strokeStyle = '#d9b982';
          g.lineWidth = 3;
          g.strokeRect(col * 128 + 3, r * 128 + 3, 122, 122);
        }
      }
    } else if (theme === 'shop') {
      // Cute boutique pastel checkerboard tiles
      for (let r = 0; r < 8; r++) {
        for (let col = 0; col < 8; col++) {
          g.fillStyle = (r + col) % 2 === 0 ? '#fff9ef' : '#fce8ef';
          g.fillRect(col * 64, r * 64, 64, 64);
        }
      }
    } else if (theme === 'office' || theme === 'lobby') {
      // Warm cream terrazzo / modern office tiles
      g.fillStyle = '#f3efe6';
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = '#ddd5c7';
      g.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
      }
    } else {
      // Cozy warm honey wood planks (ramen, cafe, hideout)
      g.fillStyle = '#deb887';
      g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 32) {
        g.fillStyle = (y / 32) % 2 === 0 ? '#d9ae78' : '#e4be8d';
        g.fillRect(0, y, 512, 30);
        g.fillStyle = '#b08452';
        g.fillRect(0, y + 30, 512, 2);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function makeShopBannerTex(shop) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 140;
    const g = c.getContext('2d');
    g.fillStyle = '#fffdf7';
    g.fillRect(0, 0, 512, 140);
    g.fillStyle = shop.accentHex || '#e63946';
    g.fillRect(0, 0, 512, 18);
    g.fillRect(0, 122, 512, 18);
    g.strokeStyle = '#3b2f2f';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 132);
    g.fillStyle = '#2d2424';
    const titleStr = `${shop.icon || ''} ${shop.nameJa}`;
    g.font = titleStr.length > 10 ? '900 36px "Hiragino Sans", sans-serif' : '900 42px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(titleStr, 256, 60, 444);
    g.fillStyle = shop.accentHex || '#e63946';
    g.font = '800 20px sans-serif';
    g.fillText(`いらっしゃいませ · ${tKo(shop.nameKo)}`, 256, 102, 444);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildPottedPlant(x, z, scale) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale || 1);
    g.add(Toon.makeContactShadow(0.55, 0.5));
    const pot = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 8), 0xd97757, {}, 1.06);
    pot.position.y = 0.28;
    const leaf = Toon.makeOutlinedMesh(new THREE.DodecahedronGeometry(0.55, 1), 0x52b788, {}, 1.06);
    leaf.position.y = 0.95;
    g.add(pot, leaf);
    return g;
  }


  // NPC life pass: every indoor NPC gets a shop-appropriate activity so
  // nobody just stands frozen in the room. Staff behind the counter work
  // (stir/type/wipe/fold/pour...), seated guests read / sip / eat / type /
  // chat on the phone, standing guests browse, lean, carry, stretch...
  // Assignment is deterministic (hash + index) so a shop always shows the
  // same lively mix, and dialogue/affinity data is untouched.
  const COUNTER_MOTIONS = {
    shop_ramen: 'stir', shop_salon: 'snip', shop_markcity: 'pour',
    shop_ryokan: 'tea', shop_pharmacy: 'count', shop_bic: 'repair',
    shop_cinema: 'scoop', shop_109: 'fold', shop_seibu: 'fold',
    shop_bank: 'type', shop_station: 'type', shop_hotel: 'type',
    shop_clinic: 'write', shop_hikarie: 'type', shop_dojo: 'shelve'
  };
  const SIT_ACTIVITIES = {
    shop_ramen: ['sit_eat', 'sit_chat', 'sit_phone'],
    shop_hikarie: ['sit_laptop', 'sit_write', 'sit_call', 'sit_chat', 'sit_coffee'],
    shop_markcity: ['sit_coffee', 'sit_read', 'sit_call', 'sit_chat'],
    shop_salon: ['sit_phone', 'sit_read', 'sit_call'],
    shop_hotel: ['sit_coffee', 'sit_read', 'sit_relax'],
    shop_ryokan: ['sit_coffee', 'sit_read', 'sit_relax'],
    shop_dojo: ['sit_read', 'sit_laptop', 'sit_phone', 'sit_chat'],
    shop_bank: ['sit_read', 'sit_phone'],
    shop_station: ['sit_phone', 'sit_relax'],
    shop_clinic: ['sit_phone', 'sit_read'],
    shop_109: ['sit_phone', 'sit_chat', 'sit_relax'],
    shop_seibu: ['sit_phone', 'sit_read', 'sit_relax'],
    shop_bic: ['sit_phone', 'sit_read'],
    shop_pharmacy: ['sit_phone', 'sit_read'],
    shop_cinema: ['sit_phone', 'sit_chat', 'sit_relax']
  };
  const STAND_ACTIVITIES = {
    shop_109: ['stand_browse', 'stand_phone', 'stand_pose', 'stand_chat'],
    shop_seibu: ['stand_browse', 'stand_pose', 'stand_phone'],
    shop_bic: ['stand_browse', 'stand_think', 'stand_phone'],
    shop_pharmacy: ['stand_browse', 'stand_shelve', 'stand_phone'],
    shop_cinema: ['stand_phone', 'stand_chat', 'stand_lean'],
    shop_dojo: ['stand_stretch', 'stand_chat', 'stand_pose', 'stand_read'],
    shop_hikarie: ['stand_chat', 'stand_call', 'stand_carry'],
    shop_markcity: ['stand_think', 'stand_chat'],
    shop_salon: ['stand_sweep', 'stand_browse'],
    shop_ramen: ['stand_tray', 'stand_chat'],
    shop_clinic: ['stand_phone', 'stand_lean', 'stand_chat'],
    shop_bank: ['stand_phone', 'stand_lean', 'stand_think'],
    shop_station: ['stand_phone', 'stand_lean', 'stand_chat'],
    shop_hotel: ['stand_phone', 'stand_chat', 'stand_lean'],
    shop_ryokan: ['stand_chat', 'stand_lean', 'stand_phone']
  };
  // Cycle 380 (G2 indoor audit): lesson NPC counts per shop were
  // clinic 1, bank/pharmacy/station 2, seven shops 3 — those rooms
  // read empty next to hikarie/dojo (6). Ambient guests (no label,
  // ring, gem, dialogue or affinity) fill every shop to >=4
  // occupants with the same activity poses. Positions were checked
  // against INDOOR_LAYOUTS colliders and lesson NPC spots.
  const INDOOR_GUESTS = {
    shop_clinic: [
      { ix: -6.2, iz: 2.8, iyaw: 0.6, pose: 'sit', outfit: 0x90e0ef, hat: 'none' },
      { ix: 6.2, iz: 2.8, iyaw: -0.6, pose: 'sit', outfit: 0xffb4a2, hat: 'beret' },
      { ix: 6.8, iz: -1.8, iyaw: -1.2, pose: 'stand', outfit: 0xb7e4c7, hat: 'cap' } // cycle 709: clear of clinic guest column
    ],
    shop_bank: [
      { ix: 6.2, iz: 2.8, iyaw: -0.6, pose: 'stand', outfit: 0x4361ee, hat: 'glasses' },
      { ix: -6.2, iz: -0.6, iyaw: 1.2, pose: 'sit', outfit: 0xf4a261, hat: 'none' }
    ],
    shop_pharmacy: [
      { ix: -6.4, iz: 2.6, iyaw: 1.2, pose: 'stand', outfit: 0x2a9d8f, hat: 'none' }, // cycle 709: clear of pharmacy lesson NPC
      { ix: 6.2, iz: 2.8, iyaw: -0.6, pose: 'sit', outfit: 0xe76f51, hat: 'beret' }
    ],
    shop_station: [
      { ix: 6.2, iz: -0.6, iyaw: -1.2, pose: 'stand', outfit: 0x7209b7, hat: 'cap' },
      { ix: -6.2, iz: -0.6, iyaw: 1.2, pose: 'sit', outfit: 0x4cc9f0, hat: 'none' }
    ],
    shop_ramen: [
      { ix: -5.6, iz: 4.4, iyaw: 0.3, pose: 'stand', outfit: 0xe63946, hat: 'cap' } // cycle 709: clear of ramen seated column
    ],
    shop_seibu: [
      { ix: 6.8, iz: 0.8, iyaw: -1.2, pose: 'stand', outfit: 0xf72585, hat: 'beret' } // cycle 709: clear of seibu lesson NPC
    ],
    shop_bic: [
      { ix: -3.4, iz: 4.6, iyaw: 0.3, pose: 'stand', outfit: 0x3a86ff, hat: 'glasses' }
    ],
    shop_cinema: [
      { ix: -6.2, iz: 2.8, iyaw: 0.6, pose: 'sit', outfit: 0xffbe0b, hat: 'none' }
    ],
    shop_salon: [
      { ix: 6.2, iz: 2.8, iyaw: -0.6, pose: 'stand', outfit: 0xff70a6, hat: 'beret' }
    ],
    shop_hotel: [
      { ix: 6.2, iz: -0.6, iyaw: -1.2, pose: 'sit', outfit: 0x8338ec, hat: 'glasses' }
    ],
    shop_ryokan: [
      { ix: -6.2, iz: 2.8, iyaw: 0.6, pose: 'sit', outfit: 0x06d6a0, hat: 'none' }
    ]
  };
  // Cycle 382 (G2 indoor life): ambient guests added in cycle 380
  // filled the room visually but stayed silent, unlike pedestrians
  // outside. Each guest shop gets three short scene-appropriate
  // lines (Japanese + Korean, English via the locale pack). Bubbles
  // are non-interactive, have no lesson marker or voice button, and
  // are scheduled so at most one guest speaks at a time.
  const INDOOR_GUEST_LINES = {
    shop_clinic: [
      { jp: '予約の時間まで、もう少し待ちます。', ko: '예약 시간까지 조금 더 기다릴게요.' },
      { jp: '保険証を忘れずに持ってきました。', ko: '보험증을 잊지 않고 가져왔어요.' },
      { jp: '待合室が静かで落ち着きます。', ko: '대기실이 조용해서 마음이 놓여요.' }
    ],
    shop_bank: [
      { jp: '番号が呼ばれるまで座って待ちます。', ko: '번호가 불릴 때까지 앉아서 기다릴게요.' },
      { jp: '振り込みの手数料を確認しました。', ko: '송금 수수료를 확인했어요.' },
      { jp: '通帳を新しくしたいです。', ko: '통장을 새로 만들고 싶어요.' }
    ],
    shop_pharmacy: [
      { jp: '風邪薬は食後に飲みます。', ko: '감기약은 식후에 먹어요.' },
      { jp: '絆創膏を一箱ください。', ko: '반창고 한 상자 주세요.' },
      { jp: 'お薬手帳を持ってきました。', ko: '약 수첩을 가져왔어요.' }
    ],
    shop_station: [
      { jp: '次の電車まで少し時間があります。', ko: '다음 전철까지 시간이 조금 있어요.' },
      { jp: '出口はあちらですね。', ko: '출구는 저쪽이네요.' },
      { jp: '忘れ物をしないように気をつけます。', ko: '분실물이 생기지 않게 조심할게요.' }
    ],
    shop_ramen: [
      { jp: '替え玉をお願いしようかな。', ko: '면 추가를 부탁할까 봐요.' },
      { jp: 'スープが熱くておいしいです。', ko: '국물이 뜨겁고 맛있어요.' },
      { jp: '食券を買ってから並びました。', ko: '식권을 사고 나서 줄을 섰어요.' }
    ],
    shop_seibu: [
      { jp: '贈り物に合う包みを探しています。', ko: '선물에 어울리는 포장을 찾고 있어요.' },
      { jp: '地下の食品売り場も見てみましょう。', ko: '지하 식품 매장도 구경해 봐요.' },
      { jp: '免税の手続きはどこですか。', ko: '면세 수속은 어디인가요?' }
    ],
    shop_bic: [
      { jp: '充電器の在庫を確認しています。', ko: '충전기 재고를 확인하고 있어요.' },
      { jp: '保証書は箱の中に入れました。', ko: '보증서는 상자 안에 넣었어요.' },
      { jp: '新しいイヤホンを試してみたいです。', ko: '새 이어폰을 써 보고 싶어요.' }
    ],
    shop_cinema: [
      { jp: '予告編が始まる前に席に着きます。', ko: '예고편이 시작하기 전에 자리에 앉을게요.' },
      { jp: '日本語字幕つきで見られます。', ko: '일본어 자막으로 볼 수 있어요.' },
      { jp: 'ポップコーンは塩味にしました。', ko: '팝콘은 소금 맛으로 했어요.' }
    ],
    shop_salon: [
      { jp: '前髪だけ少し切ってください。', ko: '앞머리만 조금 잘라 주세요.' },
      { jp: '次回の予約もお願いします。', ko: '다음 예약도 부탁해요.' },
      { jp: '写真の髪型に近づけたいです。', ko: '사진 속 헤어스타일에 가깝게 하고 싶어요.' }
    ],
    shop_hotel: [
      { jp: '朝食は七時からだそうです。', ko: '조식은 7시부터라고 해요.' },
      { jp: '荷物をフロントに預けました。', ko: '짐을 프런트에 맡겼어요.' },
      { jp: '部屋から夜景が見えるといいですね。', ko: '방에서 야경이 보이면 좋겠네요.' }
    ],
    shop_ryokan: [
      { jp: '温泉に入ってから夕食にします。', ko: '온천에 들어갔다가 저녁을 먹을게요.' },
      { jp: '浴衣のサイズがちょうどいいです。', ko: '유카타 사이즈가 딱 맞아요.' },
      { jp: '露天風呂は星が見えるそうです。', ko: '노천탕에서는 별이 보인다고 해요.' }
    ]
  };
  // Pure schedule: guests take turns in 12s slots (4.8s visible,
  // cycle 435 — half the old duty cycle so rooms stay quiet), only
  // while the player is in the room's near half. The line rotates
  // every full cycle so a long stay hears all three.
  function guestBubbleDecision(opts) {
    const o = opts || {};
    const count = Math.max(1, o.guestCount || 1);
    const idx = Math.max(0, Math.min(count - 1, o.guestIndex || 0));
    const lineCount = Math.max(1, o.lineCount || 1);
    const period = 24 + (count - 1) * 12;
    const start = 1 + idx * 12;
    const t = Math.max(0, o.time || 0);
    const local = ((t - start) % period + period) % period;
    const visible = (o.distance == null || o.distance <= 7.5) && local < 4.8;
    const round = Math.floor(Math.max(0, t - start) / period);
    return { visible, lineIndex: (round + idx) % lineCount, period };
  }
  // Cycle 384 (G2/G3 audit + Polyfork expansion): interiors were the
  // only dressed spaces with zero Polyfork props (procedural prop_*
  // only) and both front corners of every shop stood empty past the
  // potted plants. Two shop-appropriate GLB props now flank the exit
  // side corners (x=+-8.15, z=5.9; clear of plants, seats, guests,
  // board/display anchors, colliders and the exit mat). New free
  // GLBs: armchair/bookcase/potted-shrub/floor-lamp (prims 1/4/2/1);
  // cafe-table/vending-machine/stone-lantern reuse existing files.
  // CC BY 4.0 / Polyfork license, credits in POLYFORK-CREDITS.md.
  // Async mount via ShibuyaAssets; failure keeps the procedural room.
  // Big props get AABB colliders; shrub/lamp stay passable like the
  // procedural potted plants.
  const POLYFORK_INTERIOR_DEFS = Object.freeze({
    pf_armchair: { src: 'armchair-980c7c', bytes: 33084, tris: 276, prims: 1, scale: 1.15, collider: [0.95, 0.9] },
    pf_bookcase: { src: 'alcove-bookcase-83894d', bytes: 62284, tris: 520, prims: 4, scale: 1.1, collider: [0.75, 1.15] },
    pf_potted_shrub: { src: 'potted-shrub-43bd21', bytes: 62148, tris: 530, prims: 2, scale: 0.9, file: 'pf_potted-shrub' },
    pf_floor_lamp: { src: 'floor-lamp-f0ba3f', bytes: 33168, tris: 276, prims: 1, scale: 1, file: 'pf_floor-lamp' },
    pf_cafe_table: { src: 'cafe-table-set-1868d1', bytes: 63772, tris: 540, prims: 2, scale: 0.95, file: 'pf_cafe-table', collider: [1.5, 1.5] },
    pf_vending_machine: { src: 'vending-machine-471c29', bytes: 81448, tris: 692, prims: 2, scale: 1, file: 'pf_vending-machine', collider: [0.75, 1.0] },
    pf_stone_lantern: { src: 'stone-lantern-d56d0a', bytes: 61864, tris: 528, prims: 1, scale: 0.9, file: 'pf_stone-lantern', collider: [0.7, 0.7] }
  });
  // [defKey, side] per shop: L = (-8.15, 5.9), R = (8.15, 5.9).
  const INDOOR_POLYFORK = Object.freeze({
    shop_ramen: [['pf_vending_machine', 'L'], ['pf_potted_shrub', 'R']],
    shop_109: [['pf_armchair', 'L'], ['pf_floor_lamp', 'R']],
    shop_seibu: [['pf_potted_shrub', 'L'], ['pf_armchair', 'R']],
    shop_bic: [['pf_floor_lamp', 'L'], ['pf_vending_machine', 'R']],
    shop_pharmacy: [['pf_potted_shrub', 'L'], ['pf_armchair', 'R']],
    shop_bank: [['pf_floor_lamp', 'L'], ['pf_potted_shrub', 'R']],
    shop_cinema: [['pf_armchair', 'L'], ['pf_vending_machine', 'R']],
    shop_salon: [['pf_bookcase', 'L'], ['pf_potted_shrub', 'R']],
    shop_hotel: [['pf_armchair', 'L'], ['pf_floor_lamp', 'R']],
    shop_ryokan: [['pf_potted_shrub', 'L'], ['pf_stone_lantern', 'R']],
    shop_clinic: [['pf_armchair', 'L'], ['pf_potted_shrub', 'R']],
    shop_hikarie: [['pf_potted_shrub', 'L'], ['pf_bookcase', 'R']],
    shop_markcity: [['pf_cafe_table', 'L'], ['pf_potted_shrub', 'R']],
    shop_station: [['pf_vending_machine', 'L'], ['pf_potted_shrub', 'R']],
    shop_dojo: [['pf_bookcase', 'L'], ['pf_bookcase', 'R']]
  });
  // Cycle 461: village shop interiors (cycle 456) had no Polyfork
  // props; dress their corners by category like Shibuya shops.
  const VILLAGE_INDOOR_POLYFORK = Object.freeze({
    clothing: [['pf_armchair', 'L'], ['pf_floor_lamp', 'R']],
    items: [['pf_bookcase', 'L'], ['pf_potted_shrub', 'R']],
    ramen: [['pf_vending_machine', 'L'], ['pf_cafe_table', 'R']]
  });
  function interiorPolyforkPlan(shopId, shop) {
    const rows = INDOOR_POLYFORK[shopId]
      || VILLAGE_INDOOR_POLYFORK[villageShopCategory(shop || { id: shopId })]
      || [];
    return rows.map(([key, side]) => {
      const def = POLYFORK_INTERIOR_DEFS[key];
      const left = side === 'L';
      // Wall-hugging props face into the room; armchairs angle toward
      // the counter; shrub/lamp orientation is cosmetic.
      const wallFacing = key === 'pf_bookcase' || key === 'pf_vending_machine';
      const rotY = wallFacing ? (left ? Math.PI / 2 : -Math.PI / 2)
        : key === 'pf_armchair' ? (left ? 2.19 : -2.19)
        : (left ? 0.4 : -0.4);
      return {
        key, file: def.file || key, src: def.src, prims: def.prims,
        x: left ? -8.15 : 8.15, z: 5.9, rotY, scale: def.scale,
        collider: def.collider ? { cx: left ? -8.15 : 8.15, cz: 5.9, w: def.collider[0], d: def.collider[1] } : null
      };
    });
  }
  function buildPolyforkInteriorProps(group, shopId, shop) {
    const Assets = (typeof window !== 'undefined' && window.ShibuyaAssets) || null;
    let draws = 0;
    for (const m of interiorPolyforkPlan(shopId, shop)) {
      draws += m.prims;
      if (m.collider) indoorColliders.push(m.collider);
      if (Assets && Assets.mount) {
        Assets.mount(m.file, group, { x: m.x, y: 0, z: m.z, rotY: m.rotY, scale: m.scale });
      }
    }
    return draws;
  }
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function npcHash(str) {
    let h = 0;
    for (let i = 0; i < (str || '').length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }
  function pickIndoorActivity(cfg, idx, shopId) {
    const seated = cfg.pose === 'sit';
    const behindCounter = !seated && (cfg.iz || 0) < -3.4 && Math.abs(cfg.ix || 0) < 1.2;
    if (behindCounter) return { kind: 'counter', motion: COUNTER_MOTIONS[shopId] || 'wipe' };
    if (seated && shopId === 'shop_ramen' && idx === 1) return { kind: 'sit_eat', motion: null };
    const list = seated
      ? (SIT_ACTIVITIES[shopId] || ['sit_read', 'sit_phone', 'sit_coffee', 'sit_relax'])
      : (STAND_ACTIVITIES[shopId] || ['stand_phone', 'stand_chat', 'stand_lean', 'stand_browse']);
    return { kind: list[(npcHash(cfg.id) + idx) % list.length], motion: null };
  }

  function buildActivityProp(kind) {
    const g = new THREE.Group();
    const dark = Toon.toonMat(0x2d2424);
    const white = Toon.toonMat(0xfffdf7);
    if (kind.endsWith('_phone') || kind.endsWith('_call')) {
      const phone = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.3, 0.035), dark);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.24),
        new THREE.MeshBasicMaterial({ color: 0x9be7ff }));
      scr.position.z = 0.02;
      g.add(phone, scr);
    } else if (kind.endsWith('_read')) {
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.3), Toon.toonMat(0xe76f51));
      Toon.addOutline(cover, 1.06, 0x2d2424);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.26), white);
      pages.position.y = 0.025;
      g.add(cover, pages);
    } else if (kind.endsWith('_coffee')) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.18, 10), white);
      Toon.addOutline(cup, 1.07, 0x2d2424);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.09, 0.08, 10), Toon.toonMat(0xc08552));
      g.add(cup, sleeve);
    } else if (kind === 'sit_eat') {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.12, 0.14, 12), Toon.toonMat(0xe63946));
      Toon.addOutline(bowl, 1.06, 0x2d2424);
      const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 12),
        new THREE.MeshBasicMaterial({ color: 0xe9b44c }));
      soup.position.y = 0.06;
      g.add(bowl, soup);
    } else if (kind === 'sit_laptop') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.36), dark);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.36, 0.03), dark);
      lid.position.set(0, 0.17, -0.18);
      lid.rotation.x = -0.28;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28),
        new THREE.MeshBasicMaterial({ color: 0x90e0ef }));
      scr.position.set(0, 0.17, -0.16);
      scr.rotation.x = -0.28;
      g.add(base, lid, scr);
    } else if (kind === 'sit_write' || kind === 'stand_think') {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.035), Toon.toonMat(0xb07d52));
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.37), white);
      paper.position.z = 0.02;
      g.add(board, paper);
    } else if (kind === 'stand_carry' || kind === 'stand_shelve') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.42), Toon.toonMat(0xd9a066));
      Toon.addOutline(box, 1.05, 0x2d2424);
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.1), Toon.toonMat(0xfff3d6));
      tape.position.y = 0.12;
      g.add(box, tape);
    } else if (kind === 'stand_tray') {
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.035, 14), dark);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 10), white);
      cup.position.set(0.1, 0.1, 0);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.11, 12), Toon.toonMat(0xe63946));
      bowl.position.set(-0.13, 0.07, 0.05);
      g.add(tray, cup, bowl);
    } else if (kind === 'stand_sweep') {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), Toon.toonMat(0xb07d52));
      stick.rotation.z = 0.5;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.12), Toon.toonMat(0xe9c46a));
      head.position.set(-0.38, -0.72, 0);
      g.add(stick, head);
    } else if (kind === 'stand_browse') {
      const item = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.14), Toon.toonMat(0xff8fab));
      Toon.addOutline(item, 1.06, 0x2d2424);
      g.add(item);
    }
    return g.children.length ? g : null;
  }

  function buildIndoorNpcModel(cfg, completed, activity, shopId) {
    const root = new THREE.Group();
    root.position.set(cfg.ix || 0, 0, cfg.iz || -2);
    root.rotation.y = cfg.iyaw || 0;
    root.add(Toon.makeContactShadow(0.55, 0.7));

    const isSeated = cfg.pose === 'sit';
    const act = activity || { kind: isSeated ? 'sit_read' : 'stand_phone', motion: null };
    const outfitMat = Toon.toonMat(cfg.outfit || 0x6fa8bd);
    const skinMat = Toon.toonMat(0xffe1c6);
    const darkMat = Toon.toonMat(0x2d2424);
    const pantsMat = Toon.toonMat(0x4a5568);

    // Two legs so seated / leaning silhouettes read as a pose, not a peg.
    const legGeo = new THREE.CylinderGeometry(0.095, 0.11, 0.68, 7);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    const legR = new THREE.Mesh(legGeo, pantsMat);
    if (isSeated) {
      legL.rotation.x = Math.PI / 2.2;
      legL.position.set(-0.13, 0.48, 0.22);
      legR.rotation.x = Math.PI / 2.2;
      legR.position.set(0.13, 0.48, 0.22);
      if (act.kind === 'sit_relax' || act.kind === 'sit_read') {
        legR.rotation.z = 0.35; // crossed ankle, settled in
        legR.position.x = 0.05;
      }
    } else {
      legL.position.set(-0.12, 0.34, 0);
      legR.position.set(0.12, 0.34, 0);
      if (act.kind === 'stand_lean') { legL.rotation.z = 0.14; legR.position.z = 0.1; }
      if (act.kind === 'stand_pose') { legL.position.x = -0.18; legR.position.x = 0.18; }
    }
    root.add(legL, legR);

    // A chair under seated guests in shops without aligned seating
    // (ramen stools / hotel sofas / ryokan zabuton already sit right).
    if (isSeated && !['shop_ramen', 'shop_hotel', 'shop_ryokan'].includes(shopId)) {
      const chairMat = Toon.toonMat(0x8d6e63);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 0.72), chairMat);
      seat.position.set(0, 0.46, -0.08);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.85, 0.1), chairMat);
      back.position.set(0, 0.9, -0.42);
      root.add(seat, back);
      for (const [lx, lz] of [[-0.32, 0.22], [0.32, 0.22], [-0.32, -0.36], [0.32, -0.36]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.46, 6), chairMat);
        leg.position.set(lx, 0.23, lz);
        root.add(leg);
      }
    }

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = isSeated ? 0.88 : 1.04;
    root.add(bodyGroup);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.82, 9), outfitMat);
    Toon.addOutline(torso, 1.06, 0x2d2424);
    bodyGroup.add(torso);

    if (cfg.hat === 'cape') {
      const cape = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 9, 1, true),
        new THREE.MeshToonMaterial({ color: 0x3b2d5c, gradientMap: Toon.getToonGradient(), side: THREE.DoubleSide }));
      cape.position.set(0, -0.18, -0.24);
      cape.rotation.x = 0.16;
      bodyGroup.add(cape);
    }

    const armGeo = new THREE.CapsuleGeometry(0.085, 0.32, 4, 6);
    const armL = new THREE.Mesh(armGeo, outfitMat);
    armL.position.set(-0.34, 0.08, 0);
    const armR = new THREE.Mesh(armGeo, outfitMat);
    armR.position.set(0.34, 0.08, 0);
    bodyGroup.add(armL, armR);

    // Head group so gaze / nod / bow animate independently of the body.
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.68;
    bodyGroup.add(headGroup);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), skinMat);
    Toon.addOutline(head, 1.07, 0x2d2424);
    headGroup.add(head);
    const eyeGeo = new THREE.SphereGeometry(0.044, 6, 6);
    const eyeL = new THREE.Mesh(eyeGeo, darkMat);
    eyeL.position.set(-0.1, 0.04, 0.27);
    const eyeR = new THREE.Mesh(eyeGeo, darkMat);
    eyeR.position.set(0.1, 0.04, 0.27);
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xff8fab });
    const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), blushMat);
    blushL.position.set(-0.16, -0.03, 0.25);
    const blushR = blushL.clone(); blushR.position.x = 0.16;
    headGroup.add(eyeL, eyeR, blushL, blushR);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.325, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      Toon.toonMat(cfg.type === 'anime' ? (cfg.outfit || 0x3b2f2f) : 0x3d2c2e)
    );
    hair.position.set(0, 0.04, -0.02);
    hair.rotation.x = -0.32;
    headGroup.add(hair);

    if (cfg.hat === 'chef') {
      const chef = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.36, 10), Toon.toonMat(0xfffdf7));
      chef.position.y = 0.4;
      headGroup.add(chef);
    } else if (cfg.hat === 'cap') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.14, 10), darkMat);
      cap.position.y = 0.28;
      headGroup.add(cap);
    } else if (cfg.hat === 'beret') {
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.14, 10), Toon.toonMat(0xd96c75));
      beret.position.set(0.05, 0.3, 0);
      beret.rotation.z = -0.2;
      headGroup.add(beret);
    } else if (cfg.hat === 'glasses') {
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.07), darkMat);
      gl.position.set(0, 0.04, 0.28);
      headGroup.add(gl);
    }

    const prop = buildActivityProp(act.kind);
    if (prop) bodyGroup.add(prop);

    // Ambient guests carry no lesson marker (ring/gem) so players
    // never mistake them for an interactable NPC.
    let ringMat = null;
    let gem = null;
    let gemMat = null;
    if (!cfg.ambient) {
      const col = completed ? 0x40c057 : (cfg.type === 'anime' ? 0xd96c75 : 0xffb703);
      ringMat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.9, 20), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      root.add(ring);

      gemMat = new THREE.MeshBasicMaterial({ color: col });
      gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gemMat);
      gem.position.y = 2.52;
      root.add(gem);
    }

    return {
      root, bodyGroup, headGroup, armL, armR, eyeL, eyeR, prop,
      ringMat, gem, gemMat, activity: act,
      baseY: isSeated ? 0.88 : 1.04, isSeated,
      baseYaw: cfg.iyaw || 0, baseX: cfg.ix || 0
    };
  }


  // Pose targets per activity, blended with a greeting pose as the
  // player approaches (attend 0..1): staff bow, seated guests nod and
  // wave a little, standing guests turn and wave. Activity resumes
  // when the player walks away. All cheap sines — max 6 NPCs indoors.
  function indoorPoseTargets(n, time) {
    const t = time + n.phase * 3.1;
    const kind = n.model.activity.kind;
    const motion = n.model.activity.motion;
    const P = {
      armLx: 0.08, armLz: 0.14, armRx: 0.08, armRz: -0.14,
      headX: 0, headY: Math.sin(t * 0.45) * 0.22,
      bodyX: 0, bodyZ: Math.sin(t * 0.8) * 0.02, bob: Math.sin(t * 2.5) * 0.03,
      rootX: 0, propPos: null, propRotX: 0
    };
    const cyc = (period, from, to) => { // smooth 0..1 window inside a cycle
      const u = ((t % period) + period) % period / period;
      if (u < from || u > to) return 0;
      const v = (u - from) / (to - from);
      return Math.sin(v * Math.PI);
    };
    if (kind === 'counter') {
      P.bodyX = 0.14; P.headX = 0.3; P.headY = Math.sin(t * 0.6) * 0.3;
      P.rootX = Math.sin(t * 0.35) * 0.55; // pacing behind the counter
      if (motion === 'stir') {
        P.armRx = -0.95 + Math.sin(t * 3.4) * 0.22; P.armRz = -0.25 + Math.cos(t * 3.4) * 0.22;
        P.armLx = -0.55; P.bodyZ = Math.sin(t * 1.7) * 0.05;
      } else if (motion === 'type' || motion === 'write') {
        P.armLx = -0.85 + Math.sin(t * 11) * 0.07; P.armRx = -0.85 + Math.cos(t * 11) * 0.07;
        P.headX = 0.38 - cyc(7, 0.8, 1) * 0.3;
      } else if (motion === 'fold') {
        const f = Math.sin(t * 1.9);
        P.armLx = -0.8; P.armRx = -0.8; P.armLz = 0.55 + f * 0.4; P.armRz = -0.55 - f * 0.4;
      } else if (motion === 'pour' || motion === 'tea') {
        P.armRx = -1.25; P.armRz = -0.5 + Math.sin(t * 0.9) * 0.12;
        P.armLx = -0.7; P.headX = 0.42; P.rootX = Math.sin(t * 0.3) * 0.3;
      } else if (motion === 'snip') {
        P.armRx = -1.05 + Math.sin(t * 9) * 0.06; P.armLx = -1.15 + Math.sin(t * 1.4) * 0.15;
        P.headY = Math.sin(t * 1.4) * 0.35;
      } else if (motion === 'count') {
        P.armRx = -0.8 + Math.abs(Math.sin(t * 4.2)) * -0.25; P.armLx = -0.6;
        P.headX = 0.4 + Math.sin(t * 4.2) * 0.05;
      } else if (motion === 'scoop') {
        P.armRx = -0.7 - cyc(2.6, 0, 0.55) * 0.65; P.armLx = -0.75;
        P.bodyX = 0.14 + cyc(2.6, 0, 0.55) * 0.16;
      } else if (motion === 'repair') {
        P.armRx = -0.95; P.armRz = -0.3 + Math.sin(t * 5.2) * 0.16;
        P.armLx = -0.85; P.headX = 0.48; P.rootX = 0;
      } else if (motion === 'shelve') {
        const reach = cyc(4.4, 0.1, 0.6);
        P.armRx = -0.5 - reach * 1.5; P.armLx = -0.65;
        P.headX = 0.15 - reach * 0.45; P.bodyX = 0.06 - reach * 0.1;
      } else { // wipe
        P.armRx = -0.9; P.armRz = -0.2 + Math.sin(t * 2.6) * 0.55;
        P.armLx = -0.35; P.bodyZ = Math.sin(t * 2.6) * 0.07;
      }
    } else if (kind === 'sit_read' || kind === 'stand_read') {
      P.armLx = -0.85; P.armRx = -0.85; P.armLz = 0.32; P.armRz = -0.32;
      P.headX = 0.42; P.headY = Math.sin(t * 0.7) * 0.12;
      P.armRx -= cyc(6.5, 0.85, 1) * 0.55; // page turn flick
      P.propPos = [0, -0.12, 0.38]; P.propRotX = 0.5;
    } else if (kind === 'sit_phone' || kind === 'stand_phone') {
      P.armLx = -0.95; P.armRx = -0.95; P.armLz = 0.3; P.armRz = -0.3;
      P.headX = 0.46 - cyc(9, 0.82, 1) * 0.42; // occasional look up
      P.armRx += Math.sin(t * 13) * 0.03; // thumb tapping
      P.propPos = [0, 0.02, 0.42]; P.propRotX = -0.35;
    } else if (kind === 'sit_call' || kind === 'stand_call') {
      P.armRx = -2.35; P.armRz = -0.55; // phone to ear
      P.armLx = -0.5 + Math.sin(t * 2.2) * 0.3; P.armLz = 0.4;
      P.headX = 0.08; P.headY = Math.sin(t * 1.1) * 0.25;
      P.bob += cyc(8, 0.6, 0.85) * Math.abs(Math.sin(t * 10)) * 0.035; // laugh
      P.propPos = [0.34, 0.66, 0.08];
    } else if (kind === 'sit_coffee') {
      const sip = cyc(6, 0.55, 0.9);
      P.armRx = -0.55 - sip * 1.25; P.armRz = -0.25;
      P.armLx = -0.3; P.headX = 0.18 - sip * 0.38;
      P.propPos = [0.3, -0.28 + sip * 0.78, 0.34 - sip * 0.1];
    } else if (kind === 'sit_eat') {
      const bite = cyc(3.2, 0.45, 0.85);
      P.armLx = -0.8; P.armLz = 0.3;
      P.armRx = -0.75 - bite * 1.05; P.armRz = -0.3;
      P.headX = 0.34 - bite * 0.2 + Math.sin(t * 7) * 0.02 * bite; // chewing
      P.propPos = [-0.18, -0.22, 0.4];
    } else if (kind === 'sit_laptop') {
      P.armLx = -0.8 + Math.sin(t * 12) * 0.06; P.armRx = -0.8 + Math.cos(t * 12) * 0.06;
      P.headX = 0.4 - cyc(8, 0.85, 1) * 0.35;
      P.propPos = [0, -0.3, 0.42]; P.propRotX = 0.12;
    } else if (kind === 'sit_write') {
      P.armLx = -0.75; P.armRx = -0.85 + Math.sin(t * 9) * 0.05;
      P.armRz = -0.3 + Math.cos(t * 9) * 0.05; P.headX = 0.45;
      P.propPos = [-0.08, -0.26, 0.4]; P.propRotX = 0.65;
    } else if (kind === 'sit_chat' || kind === 'stand_chat') {
      P.armLx = -0.55 + Math.sin(t * 2.6) * 0.35;
      P.armRx = -0.55 + Math.cos(t * 2.3) * 0.35;
      P.armLz = 0.45; P.armRz = -0.45;
      P.headX = Math.sin(t * 2.6) * 0.09; P.headY = Math.sin(t * 0.9) * 0.3;
      P.bob += cyc(7, 0.55, 0.8) * Math.abs(Math.sin(t * 11)) * 0.04;
    } else if (kind === 'sit_relax') {
      const stretch = cyc(11, 0.8, 1);
      P.bodyX = -0.13 + stretch * 0.1;
      P.armLx = -0.45 - stretch * 2.1; P.armRx = -0.45 - stretch * 2.1;
      P.armLz = 0.5; P.armRz = -0.5;
      P.headX = 0.12 - stretch * 0.3; P.bob = Math.sin(t * 1.6) * 0.022;
    } else if (kind === 'stand_browse') {
      const reach = cyc(5, 0.15, 0.65);
      P.armRx = -0.65 - reach * 1.15; P.armLx = -0.55;
      P.headX = 0.22 - reach * 0.4; P.headY = Math.sin(t * 0.8) * 0.4;
      P.rootX = Math.sin(t * 0.45) * 0.3;
      P.propPos = [-0.3, -0.3, 0.3];
    } else if (kind === 'stand_shelve') {
      const lift = cyc(4.6, 0.1, 0.6);
      P.armLx = -0.85 - lift * 1.3; P.armRx = -0.85 - lift * 1.3;
      P.armLz = 0.35; P.armRz = -0.35;
      P.headX = 0.1 - lift * 0.5; P.bob += lift * 0.05;
      P.propPos = [0, -0.25 + lift * 0.95, 0.42];
    } else if (kind === 'stand_carry') {
      P.armLx = -0.9; P.armRx = -0.9; P.armLz = 0.38; P.armRz = -0.38;
      P.bodyX = 0.08; P.bob = Math.abs(Math.sin(t * 3.4)) * 0.035;
      P.headY = Math.sin(t * 0.7) * 0.35;
      P.propPos = [0, -0.28, 0.45];
    } else if (kind === 'stand_tray') {
      P.armRx = -1.05; P.armRz = -0.35;
      P.armLx = Math.sin(t * 3.2) * 0.3;
      P.bob = Math.abs(Math.sin(t * 3.2)) * 0.04;
      P.headY = Math.sin(t * 0.9) * 0.4;
      P.propPos = [0.42, -0.18, 0.3];
    } else if (kind === 'stand_sweep') {
      P.armLx = -0.75; P.armRx = -0.95;
      P.bodyX = 0.22; P.bodyZ = Math.sin(t * 1.8) * 0.1;
      P.headX = 0.4; P.rootX = Math.sin(t * 1.8) * 0.22;
      P.propPos = [0.15, -0.35, 0.5]; P.propRotX = 0.4;
    } else if (kind === 'stand_lean') {
      P.bodyZ = 0.13; P.armLx = -0.55; P.armRx = -0.55;
      P.armLz = 0.62; P.armRz = -0.62; // arms crossed
      P.headX = 0.1; P.headY = Math.sin(t * 0.4) * 0.45;
      P.bob = Math.sin(t * 2.1) * 0.018;
    } else if (kind === 'stand_pose') {
      P.armLx = -0.6; P.armRx = -0.6; P.armLz = 0.7; P.armRz = -0.7;
      P.headX = -0.16; P.bodyX = -0.06;
      P.headY = Math.sin(t * 0.35) * 0.18;
      P.bob = Math.sin(t * 1.9) * 0.02;
    } else if (kind === 'stand_think') {
      P.armLx = -0.55; P.armLz = 0.6;
      P.armRx = -2.15; P.armRz = -0.35; // hand to chin
      P.headX = 0.24 + Math.sin(t * 1.3) * 0.05;
      P.headY = Math.sin(t * 0.5) * 0.2;
      P.propPos = [-0.32, -0.3, 0.28]; P.propRotX = 0.3;
    } else if (kind === 'stand_stretch') {
      const side = Math.sin(t * 1.15);
      P.armLx = -2.6 + side * 0.5; P.armRx = -2.6 - side * 0.5;
      P.armLz = 0.35; P.armRz = -0.35;
      P.bodyZ = side * 0.14; P.headX = -0.2;
      P.bob = Math.abs(Math.sin(t * 2.3)) * 0.045;
    }
    return P;
  }

  function animateIndoorNpc(n, dt, time, player) {
    const m = n.model;
    const dx = player.x - n.x;
    const dz = player.z - n.z;
    const dist = Math.hypot(dx, dz);
    const attendTarget = dist < 5.2 ? Math.min(1, (5.2 - dist) / 2.6) : 0;
    n.attend = (n.attend || 0) + (attendTarget - (n.attend || 0)) * Toon.rateDampFactor(4, dt);
    const a = n.attend;
    const P = indoorPoseTargets(n, time);
    const t = time + n.phase * 3.1;

    // Greeting pose blended in by attend.
    const isStaff = m.activity.kind === 'counter';
    const bow = isStaff ? (0.32 + Math.sin(t * 2.2) * 0.1) : 0.06;
    const G = {
      armLx: m.isSeated ? -0.4 : 0.08, armLz: 0.16,
      armRx: m.isSeated ? -1.7 : 2.25, // wave (arm up, oscillation below)
      armRz: (m.isSeated ? -0.3 : -0.25) + Math.sin(time * 8 + n.phase) * 0.32,
      headX: isStaff ? 0.3 : 0.02, headY: 0,
      bodyX: bow, bodyZ: 0, bob: Math.abs(Math.sin(time * 4 + n.phase)) * 0.025,
      rootX: 0
    };
    if (isStaff) { G.armRx = -0.5; G.armRz = -0.2; } // staff bow instead of wave
    const mix = (k) => P[k] * (1 - a) + G[k] * a;
    const damp = Toon.rateDampFactor(8, dt);
    const setRot = (obj, axis, target) => { obj.rotation[axis] += (target - obj.rotation[axis]) * damp; };
    setRot(m.armL, 'x', mix('armLx')); setRot(m.armL, 'z', mix('armLz'));
    setRot(m.armR, 'x', mix('armRx')); setRot(m.armR, 'z', mix('armRz'));
    setRot(m.bodyGroup, 'x', mix('bodyX')); setRot(m.bodyGroup, 'z', mix('bodyZ'));
    m.bodyGroup.position.y = m.baseY + mix('bob');
    m.root.position.x = m.baseX + P.rootX * (1 - a);

    // Gaze: head tracks the player when close, wanders otherwise.
    let headYaw = P.headY * (1 - a);
    if (a > 0.02) {
      let rel = Math.atan2(dx, dz) - m.root.rotation.y;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      headYaw += Math.max(-0.75, Math.min(0.75, rel)) * a;
    }
    setRot(m.headGroup, 'y', headYaw);
    setRot(m.headGroup, 'x', mix('headX'));

    // Standing NPCs turn toward the player; seated keep their chair.
    if (!m.isSeated) {
      const playerYaw = Math.atan2(dx, dz);
      let diff = playerYaw - m.baseYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const targetYaw = m.baseYaw + diff * a * 0.9;
      let cur = targetYaw - m.root.rotation.y;
      while (cur > Math.PI) cur -= Math.PI * 2;
      while (cur < -Math.PI) cur += Math.PI * 2;
      m.root.rotation.y += cur * Toon.rateDampFactor(5, dt);
    }

    // Blink.
    const blink = ((time * 0.9 + n.phase * 2.7) % 3.4) > 3.28 ? 0.12 : 1;
    m.eyeL.scale.y = blink;
    m.eyeR.scale.y = blink;

    if (m.prop && P.propPos) {
      m.prop.position.set(P.propPos[0], P.propPos[1] - a * 0.12, P.propPos[2]);
      m.prop.rotation.x = P.propRotX || 0;
    }
    if (m.gem) {
      m.gem.rotation.y += dt * 2.4;
      m.gem.position.y = 2.52 + Math.sin(time * 3.0 + n.phase) * 0.09;
    }
    return dist;
  }

  function makeWallTexture(shop) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    const sid = (shop && shop.id) || '';
    const theme = (shop && shop.theme) || 'shop';

    if (sid === 'shop_bank') {
      g.fillStyle = '#f6f2e9'; g.fillRect(0, 0, 512, 165);
      g.fillStyle = '#1e3a8a'; g.fillRect(0, 165, 512, 91);
      g.fillStyle = '#f59e0b'; g.fillRect(0, 160, 512, 8);
      g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 3;
      for (let x = 16; x < 512; x += 64) g.strokeRect(x, 178, 48, 64);
    } else if (sid === 'shop_pharmacy') {
      g.fillStyle = '#f8fffc'; g.fillRect(0, 0, 512, 256);
      g.strokeStyle = '#d1fae5'; g.lineWidth = 2;
      for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
      for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
      g.fillStyle = '#16a34a'; g.fillRect(0, 170, 512, 12);
    } else if (sid === 'shop_salon') {
      for (let x = 0; x < 512; x += 32) {
        g.fillStyle = (x / 32) % 2 === 0 ? '#fff5f8' : '#fce7f3';
        g.fillRect(x, 0, 32, 170);
      }
      g.fillStyle = '#fbcfe8'; g.fillRect(0, 170, 512, 86);
      g.fillStyle = '#ec4899'; g.fillRect(0, 166, 512, 7);
    } else if (sid === 'shop_cinema') {
      g.fillStyle = '#3b1024'; g.fillRect(0, 0, 512, 256);
      g.fillStyle = 'rgba(255,209,102,0.18)';
      for (let x = 16; x < 512; x += 48) g.fillRect(x, 0, 5, 256);
      g.fillStyle = '#f59e0b'; g.fillRect(0, 176, 512, 8);
      g.fillStyle = '#240915'; g.fillRect(0, 184, 512, 72);
    } else if (sid === 'shop_hotel') {
      g.fillStyle = '#4c1d3d'; g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#3b122e'; g.fillRect(0, 165, 512, 91);
      g.fillStyle = '#fbbf24'; g.fillRect(0, 160, 512, 8);
      g.strokeStyle = 'rgba(251,191,36,0.28)'; g.lineWidth = 3;
      for (let x = 20; x < 512; x += 80) g.strokeRect(x, 28, 60, 118);
    } else if (sid === 'shop_clinic') {
      g.fillStyle = '#f8fcff'; g.fillRect(0, 0, 512, 165);
      g.fillStyle = '#bae6fd'; g.fillRect(0, 165, 512, 91);
      g.fillStyle = '#0284c7'; g.fillRect(0, 162, 512, 7);
    } else if (sid === 'shop_station') {
      g.fillStyle = '#f8fafc'; g.fillRect(0, 0, 512, 256);
      g.strokeStyle = '#e2e8f0'; g.lineWidth = 2;
      for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
      for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
      g.fillStyle = '#84cc16'; g.fillRect(0, 148, 512, 16);
      g.fillStyle = '#65a30d'; g.fillRect(0, 164, 512, 6);
    } else if (sid === 'shop_markcity') {
      g.fillStyle = '#fff7e8'; g.fillRect(0, 0, 512, 162);
      g.fillStyle = '#b56547'; g.fillRect(0, 162, 512, 94);
      g.strokeStyle = '#e6ccb2'; g.lineWidth = 2;
      for (let r = 0; r < 5; r++) {
        const y = 164 + r * 19;
        g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
        const off = (r % 2) * 20;
        for (let x = off; x < 512; x += 40) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 19); g.stroke(); }
      }
      g.fillStyle = '#5c3a21'; g.fillRect(0, 156, 512, 8);
    } else if (theme === 'ramen') {
      g.fillStyle = '#fdf4e3'; g.fillRect(0, 0, 512, 152);
      g.fillStyle = '#7f5539'; g.fillRect(0, 152, 512, 104);
      g.fillStyle = '#5c3a21';
      for (let x = 0; x < 512; x += 24) g.fillRect(x, 152, 4, 104);
      g.fillRect(0, 148, 512, 8);
    } else if (theme === 'ryokan') {
      g.fillStyle = '#ede3cf'; g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#6f4e37';
      for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 12, 256);
      g.fillRect(0, 178, 512, 10);
      g.fillRect(0, 240, 512, 16);
    } else if (theme === 'office') {
      g.fillStyle = '#eef6fc'; g.fillRect(0, 0, 512, 172);
      g.fillStyle = '#cbd5e1'; g.fillRect(0, 172, 512, 84);
      g.fillStyle = '#0284c7'; g.fillRect(0, 168, 512, 6);
    } else if (theme === 'hideout') {
      g.fillStyle = '#f5f0ff'; g.fillRect(0, 0, 512, 158);
      g.fillStyle = '#4c1d95'; g.fillRect(0, 158, 512, 98);
      g.fillStyle = '#f59e0b'; g.fillRect(0, 154, 512, 7);
    } else {
      g.fillStyle = sid === 'shop_109' ? '#fff0f6' : sid === 'shop_seibu' ? '#fdf6e7' : '#f8fafc';
      g.fillRect(0, 0, 512, 172);
      g.fillStyle = sid === 'shop_109' ? '#fbcfe8' : sid === 'shop_seibu' ? '#f3e1c0' : '#dbeafe';
      g.fillRect(0, 172, 512, 84);
      g.fillStyle = (shop && shop.accentHex) || '#ff5c8a';
      g.fillRect(0, 168, 512, 7);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    return tex;
  }

  function makeBoardTexture(title, lines, bg, border, titleCol, bodyCol) {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 240;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 384, 240);
    g.strokeStyle = border;
    g.lineWidth = 10;
    g.strokeRect(5, 5, 374, 230);
    g.fillStyle = titleCol;
    g.font = '900 28px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.fillText(title, 192, 48, 344);
    g.fillStyle = border;
    g.fillRect(28, 64, 328, 3);
    g.fillStyle = bodyCol;
    g.font = '800 22px "Hiragino Sans", sans-serif';
    (lines || []).forEach((ln, i) => {
      g.fillText(ln, 192, 102 + i * 38, 344);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeYamanoteMapTex() {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 240;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 384, 240);
    g.strokeStyle = '#65a30d'; g.lineWidth = 8; g.strokeRect(4, 4, 376, 232);
    g.fillStyle = '#1e293b'; g.font = '900 22px "Hiragino Sans", sans-serif'; g.textAlign = 'center';
    g.fillText('JR 山手線 路線図 · SHIBUYA', 192, 34);
    // Iconic Yamanote lime-green loop!
    g.strokeStyle = '#84cc16'; g.lineWidth = 12;
    g.beginPath(); g.ellipse(192, 134, 128, 68, 0, 0, Math.PI * 2); g.stroke();
    // Secondary Tokyo Metro lines
    g.strokeStyle = '#f97316'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(42, 165); g.lineTo(342, 105); g.stroke();
    g.strokeStyle = '#0ea5e9'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(110, 58); g.lineTo(295, 205); g.stroke();
    // Station dots + Highlighted Shibuya
    const pts = [[64, 134, '渋谷', true], [120, 74, '新宿', false], [264, 74, '上野', false], [320, 134, '東京', false], [192, 202, '品川', false]];
    for (const [x, y, nm, hi] of pts) {
      g.fillStyle = hi ? '#ef4444' : '#ffffff';
      g.strokeStyle = '#1e293b'; g.lineWidth = 3;
      g.beginPath(); g.arc(x, y, hi ? 10 : 7, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = hi ? '#dc2626' : '#1e293b';
      g.font = hi ? '900 18px "Hiragino Sans", sans-serif' : '700 15px "Hiragino Sans", sans-serif';
      g.fillText(nm, x, y + (y > 160 ? 22 : -13));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeFujiScrollTex() {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = '#9f1239'; g.fillRect(0, 0, 192, 320);
    g.fillStyle = '#fef9ef'; g.fillRect(16, 26, 160, 268);
    // Warm rising sun
    g.fillStyle = '#ef4444'; g.beginPath(); g.arc(128, 86, 24, 0, Math.PI * 2); g.fill();
    // Mt. Fuji silhouette + snow cap
    g.fillStyle = '#3b82f6';
    g.beginPath(); g.moveTo(22, 245); g.lineTo(96, 128); g.lineTo(170, 245); g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(74, 162); g.lineTo(96, 128); g.lineTo(118, 162); g.lineTo(106, 155); g.lineTo(96, 166); g.lineTo(86, 155); g.closePath(); g.fill();
    // Sakura blossoms
    g.fillStyle = '#ff8fab';
    for (const [sx, sy] of [[42, 74], [58, 66], [48, 92], [148, 152], [156, 138]]) {
      g.beginPath(); g.arc(sx, sy, 8, 0, Math.PI * 2); g.fill();
    }
    // Wood roller rods
    g.fillStyle = '#5c3a21'; g.fillRect(4, 14, 184, 12); g.fillRect(4, 294, 184, 12);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeWallArtPanel(tex, w, h, x, y, z, rotY) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), new THREE.MeshBasicMaterial({ map: tex }));
    Toon.addOutline(m, 1.03, 0x3b2f2f);
    m.position.set(x, y, z);
    if (rotY) m.rotation.y = rotY;
    return m;
  }

  function buildWoodChair(x, z, rotY, colHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY || 0;
    const seat = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.62, 0.09, 0.62), colHex || 0xd97706, {}, 1.06);
    seat.position.y = 0.48;
    const back = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.62, 0.54, 0.09), colHex || 0xd97706, {}, 1.06);
    back.position.set(0, 0.78, -0.26);
    const legMat = Toon.toonMat(0x5c3a21);
    for (const lx of [-0.24, 0.24]) {
      for (const lz of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.48, 6), legMat);
        leg.position.set(lx, 0.24, lz);
        g.add(leg);
      }
    }
    g.add(seat, back);
    return g;
  }

  function populateThemeFurniture(group, shop, walls) {
    const Assets = window.ShibuyaAssets;
    const sid = shop.id || '';
    const theme = shop.theme || 'shop';
    const accent = new THREE.Color(shop.accentHex || '#ff8fab').getHex();
    const woodDark = Toon.toonMat(0x7f5539);
    const whiteMat = Toon.toonMat(0xfffdf7);
    const accentMat = Toon.toonMat(accent);
    const backW = (walls && walls.back) || group;
    const leftW = (walls && walls.left) || group;
    const rightW = (walls && walls.right) || group;

    if (sid === 'shop_bank') {
      // BANK INTERIOR: Marble Teller Counter + Monitors + FX Rate Board + Queue Stanchions + Vault + 2 ATMs!
      const desk = Toon.makeOutlinedMesh(new THREE.BoxGeometry(7.6, 1.15, 1.25), 0xf4efe6, {}, 1.03);
      desk.position.set(0, 0.58, -2.85);
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(7.75, 0.14, 1.35), Toon.toonMat(0x1d4ed8));
      topTrim.position.set(0, 1.18, -2.85);
      group.add(desk, topTrim);
      for (const [idx, gx] of [-2.4, 0, 2.4].entries()) {
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.95, 0.08), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.48 }));
        glass.position.set(gx, 1.72, -2.55);
        const mon = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.56, 0.42, 0.08), 0x1e293b, {}, 1.06);
        mon.position.set(gx + 0.45, 1.44, -3.1);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.34), new THREE.MeshBasicMaterial({ color: 0x6fa8bd }));
        scr.position.set(gx + 0.45, 1.44, -3.05);
        const num = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.26, 0.06), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
        num.position.set(gx, 2.28, -2.55);
        group.add(glass, mon, scr, num);
      }
      // Foreign Exchange Rate LED Board on back-right wall + Bank Wall Clock on left wall!
      const fxTex = makeBoardTexture('💱 本日の為替レート', ['USD  150.20 円', 'KRW   10.85 円', 'EUR  162.40 円'], '#0f172a', '#f59e0b', '#fbbf24', '#4ade80');
      backW.add(makeWallArtPanel(fxTex, 3.2, 1.95, 5.6, 3.1, -6.72, 0));
      const bankRuleTex = makeBoardTexture('🏦 窓口ご案内', ['1番 · 口座開設', '2番 · お振込', '3番 · 外貨両替'], '#f8fafc', '#1d4ed8', '#1e3a8a', '#334155');
      leftW.add(makeWallArtPanel(bankRuleTex, 2.8, 1.8, -8.72, 2.9, -1.6, Math.PI / 2));
      // Velvet queue stanchions guiding to teller desk
      for (const sx of [-2.2, 2.2]) {
        const post = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.06, 0.14, 0.92, 10), 0xf59e0b, {}, 1.06);
        post.position.set(sx, 0.46, 0.2);
        group.add(post);
      }
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.4, 8), Toon.toonMat(0xbe123c));
      rope.rotation.z = Math.PI / 2; rope.position.set(0, 0.72, 0.2);
      group.add(rope);
      if (Assets) {
        Assets.mount('prop_bank_vault', group, { x: -6.4, y: 0, z: -6.35, scale: 1.08 });
        Assets.mount('prop_bank_atm', group, { x: 6.4, y: 0, z: -2.2, rotY: -Math.PI / 2, scale: 1.08 });
        Assets.mount('prop_bank_atm', group, { x: 6.4, y: 0, z: 0.2, rotY: -Math.PI / 2, scale: 1.08 });
      }
      const sofa = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.2, 0.72, 1.05), 0x1d4ed8, {}, 1.04);
      sofa.position.set(-4.8, 0.36, 2.0);
      group.add(sofa, buildPottedPlant(-7.5, 4.4, 1.2), buildPottedPlant(7.5, 4.4, 1.2));
    } else if (sid === 'shop_pharmacy') {
      // PHARMACY INTERIOR: Dispensing Counter + Prescriptions Board + 4 Blender Stocked Medicine Shelves + Green Cross!
      const counter = Toon.makeOutlinedMesh(new THREE.BoxGeometry(7.0, 1.08, 1.15), 0xffffff, {}, 1.03);
      counter.position.set(0, 0.54, -2.9);
      const mintTop = new THREE.Mesh(new THREE.BoxGeometry(7.15, 0.12, 1.25), Toon.toonMat(0x22c55e));
      mintTop.position.set(0, 1.12, -2.9);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.78, 0.06), new THREE.MeshBasicMaterial({ color: 0xd1fae5, transparent: true, opacity: 0.5 }));
      shield.position.set(0, 1.56, -2.55);
      group.add(counter, mintTop, shield);
      // Colorful OTC medicine baskets on counter
      for (const [bx, col] of [[-2.3, 0x22c55e], [2.3, 0x6fa8bd]]) {
        const basket = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.75, 0.34, 0.55), col, {}, 1.06);
        basket.position.set(bx, 1.35, -2.85);
        group.add(basket);
      }
      const rxTex = makeBoardTexture('💊 処方箋受付', ['風邪薬 · ビタミン', '胃腸薬 · 目薬', '薬剤師に相談OK'], '#f0fdf4', '#16a34a', '#15803d', '#1e293b');
      backW.add(makeWallArtPanel(rxTex, 3.1, 1.85, -5.6, 3.35, -6.72, 0));
      const saleTex = makeBoardTexture('✨ ドラッグ特売', ['ビタミンC  ¥680', 'のど飴     ¥220', 'マスク     ¥490'], '#ffffff', '#ef4444', '#dc2626', '#1e293b');
      backW.add(makeWallArtPanel(saleTex, 3.1, 1.85, 5.6, 3.35, -6.72, 0));
      if (Assets) {
        Assets.mount('prop_pharmacy_shelf', group, { x: -5.8, y: 0, z: -5.85, scale: 1.06 });
        Assets.mount('prop_pharmacy_shelf', group, { x: 5.8, y: 0, z: -5.85, scale: 1.06 });
        Assets.mount('prop_pharmacy_shelf', group, { x: -7.5, y: 0, z: 0.8, rotY: Math.PI / 2, scale: 1.05 });
        Assets.mount('prop_pharmacy_shelf', group, { x: 7.5, y: 0, z: 0.8, rotY: -Math.PI / 2, scale: 1.05 });
        Assets.mount('prop_pharmacy_cross', group, { x: 0, y: 1.18, z: -2.9, scale: 0.45 });
      }
      group.add(buildPottedPlant(-7.2, 4.5, 1.1), buildPottedPlant(7.2, 4.5, 1.1));
    } else if (sid === 'shop_salon') {
      // HAIR SALON INTERIOR: Reception + Lookbook Posters + Product Shelf + 3 Hollywood Styling Chairs + Barber Pole!
      const bar = Toon.makeOutlinedMesh(new THREE.BoxGeometry(6.0, 1.02, 1.05), 0xfff1f5, {}, 1.03);
      bar.position.set(0, 0.51, -3.0);
      const pinkTop = new THREE.Mesh(new THREE.BoxGeometry(6.15, 0.12, 1.15), Toon.toonMat(0xec4899));
      pinkTop.position.set(0, 1.06, -3.0);
      const vase = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.16, 0.12, 0.36, 10), 0xfbbf24, {}, 1.06);
      vase.position.set(2.1, 1.28, -3.0);
      const flw = Toon.makeOutlinedMesh(new THREE.DodecahedronGeometry(0.28, 1), 0xd96c75, {}, 1.05);
      flw.position.set(2.1, 1.62, -3.0);
      group.add(bar, pinkTop, vase, flw);
      const menuTex = makeBoardTexture('✂️ SALON MENU', ['カット      ¥4,500', 'カラー      ¥6,800', 'トリートメント ¥3,200'], '#fff5f8', '#ec4899', '#db2777', '#3b2f2f');
      backW.add(makeWallArtPanel(menuTex, 3.0, 1.85, -5.6, 3.25, -6.72, 0));
      const lookTex = makeBoardTexture('✨ SPRING STYLE', ['シブヤ ボブ', 'ナチュラル ウェーブ', 'メンズ カット'], '#fdf2f8', '#f59e0b', '#be185d', '#4c1d3d');
      backW.add(makeWallArtPanel(lookTex, 3.0, 1.85, 5.6, 3.25, -6.72, 0));
      // Shampoo & haircare display shelf on right side
      const prodShelf = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.55, 2.1, 2.2), 0xfffdf7, {}, 1.04);
      prodShelf.position.set(8.2, 1.05, 2.6);
      group.add(prodShelf);
      for (let i = 0; i < 4; i++) {
        const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.34, 8), Toon.toonMat([0xd96c75, 0x6fa8bd, 0xfbbf24, 0x83759a][i]));
        bot.position.set(7.95, 1.55, 1.9 + i * 0.45);
        group.add(bot);
      }
      if (Assets) {
        Assets.mount('prop_salon_chair', group, { x: -6.6, y: 0, z: -0.4, rotY: Math.PI / 2, scale: 1.05 }); // cycle 709
        Assets.mount('prop_salon_chair', group, { x: 6.6, y: 0, z: -0.4, rotY: -Math.PI / 2, scale: 1.05 }); // cycle 709
        Assets.mount('prop_salon_chair', group, { x: -5.8, y: 0, z: 2.6, rotY: Math.PI / 2, scale: 1.05 });
        Assets.mount('prop_salon_barberpole', group, { x: 7.2, y: 0, z: -5.4, scale: 1.05, spinY: 2.2 });
      }
      group.add(buildPottedPlant(-7.3, -5.4, 1.15), buildPottedPlant(7.3, 4.4, 1.15));
    } else if (sid === 'shop_cinema') {
      // CINEMA INTERIOR: Giant Movie Preview Screen + Framed Posters + Popcorn Cart + Red Velvet Seats!
      const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 12.6), new THREE.MeshBasicMaterial({ color: 0xbe123c, side: THREE.DoubleSide }));
      carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.04, 0);
      const booth = Toon.makeOutlinedMesh(new THREE.BoxGeometry(6.8, 1.08, 1.15), 0x4c1d3d, {}, 1.03);
      booth.position.set(0, 0.54, -2.9);
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.14, 1.25), new THREE.MeshBasicMaterial({ color: 0xe9b44c }));
      goldTrim.position.set(0, 1.12, -2.9);
      // Giant Glowing Cinema Poster/Trailer Boards on back & side walls!
      const mov1 = makeBoardTexture('🎬 NOW SHOWING', ['渋谷大冒険 THE MOVIE', 'SCREEN 1 · 14:30', 'IMAX 3D 公開中！'], '#1e1b4b', '#fbbf24', '#fde047', '#ffffff');
      const mov2 = makeBoardTexture('⚔️ 言霊の剣', ['SCREEN 2 · 15:10', '日本語字幕つき', '大ヒット上映中！'], '#7f1d1d', '#fbbf24', '#fef08a', '#ffffff');
      backW.add(makeWallArtPanel(mov1, 3.2, 2.0, -5.7, 3.15, -6.72, 0));
      backW.add(makeWallArtPanel(mov2, 3.2, 2.0, 5.7, 3.15, -6.72, 0));
      leftW.add(makeWallArtPanel(mov1, 2.6, 1.75, -8.72, 2.8, 1.2, Math.PI / 2));
      rightW.add(makeWallArtPanel(mov2, 2.6, 1.75, 8.72, 2.8, 1.2, -Math.PI / 2));
      // Popcorn buckets & soda cups on concession counter
      for (const cx of [-2.4, 2.4]) {
        const cup = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.16, 0.12, 0.36, 10), 0xe11d48, {}, 1.06);
        cup.position.set(cx, 1.36, -2.85);
        group.add(cup);
      }
      group.add(carpet, booth, goldTrim);
      if (Assets) {
        Assets.mount('prop_popcorn_cart', group, { x: -6.8, y: 0, z: -2.6, rotY: 0.55, scale: 1.12 });
        Assets.mount('prop_cinema_marquee', group, { x: 0, y: 1.2, z: -2.9, scale: 0.68 });
      }
      // Sculpted Crimson Plush Theater Seats (with tall curved backrests & dark armrests, clear of NPCs!)
      for (const rz of [1.5, 3.2]) {
        for (const rx of [3.8, 5.2, 6.6]) {
          const base = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.92, 0.44, 0.78), 0xbe123c, {}, 1.04);
          base.position.set(rx, 0.22, rz);
          const back = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.92, 0.82, 0.22), 0x9f1239, {}, 1.04);
          back.position.set(rx, 0.68, rz + 0.32);
          const armL = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.12, 0.52, 0.72), 0x271822, {}, 1.05);
          armL.position.set(rx - 0.46, 0.44, rz);
          const armR = armL.clone(); armR.position.x = rx + 0.46;
          group.add(base, back, armL, armR);
        }
      }
    } else if (sid === 'shop_hotel') {
      // HOTEL LOBBY INTERIOR: Concierge Desk + Brass Key Cubbies + World Clocks + Trolley + Plush Sofas!
      const desk = Toon.makeOutlinedMesh(new THREE.BoxGeometry(7.4, 1.12, 1.25), 0x4c1d3d, {}, 1.03);
      desk.position.set(0, 0.56, -2.85);
      const goldTop = new THREE.Mesh(new THREE.BoxGeometry(7.55, 0.14, 1.35), new THREE.MeshBasicMaterial({ color: 0xe9b44c }));
      goldTop.position.set(0, 1.16, -2.85);
      const bell = Toon.makeOutlinedMesh(new THREE.SphereGeometry(0.14, 10, 8), 0xfbbf24, {}, 1.06);
      bell.scale.set(1, 0.6, 1); bell.position.set(1.6, 1.28, -2.55);
      const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 11.5), new THREE.MeshBasicMaterial({ color: 0x881337, side: THREE.DoubleSide }));
      carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.04, 0.5);
      // Luxury Key Rack Board & World Time Clocks on back wall!
      const keyTex = makeBoardTexture('🔑 ROOM KEYS', ['201  202  203  204', '301  302  303  304', '401  402  SUITE'], '#3b122e', '#fbbf24', '#fde047', '#fef3c7');
      const clkTex = makeBoardTexture('🕰️ WORLD TIME', ['TOKYO   14:00', 'SEOUL   14:00', 'LONDON  05:00'], '#1e1b4b', '#fbbf24', '#fde047', '#e0f2fe');
      backW.add(makeWallArtPanel(keyTex, 3.1, 1.85, -5.6, 3.25, -6.72, 0));
      backW.add(makeWallArtPanel(clkTex, 3.1, 1.85, 5.6, 3.25, -6.72, 0));
      group.add(desk, goldTop, bell, carpet);
      if (Assets) {
        Assets.mount('prop_hotel_trolley', group, { x: -5.8, y: 0, z: -4.4, rotY: 0.4, scale: 1.08 });
      }
      // Plush Velvet Lounge Sofas aligned precisely underneath seated NPCs (x: ±4.8, z: 1.2, facing +Z!)
      for (const sx of [-4.8, 4.8]) {
        const sofa = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.8, 0.46, 1.08), 0x7c3aed, {}, 1.04);
        sofa.position.set(sx, 0.23, 1.08);
        const back = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.8, 0.88, 0.26), 0x6d28d9, {}, 1.04);
        back.position.set(sx, 0.66, 0.56);
        const armL = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.24, 0.62, 1.08), 0x6d28d9, {}, 1.04);
        armL.position.set(sx - 1.38, 0.34, 1.08);
        const armR = armL.clone(); armR.position.x = sx + 1.38;
        const cTbl = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.5, 0.42, 0.75), 0x5c3a21, {}, 1.04);
        cTbl.position.set(sx, 0.21, 2.75);
        group.add(sofa, back, armL, armR, cTbl);
      }
      group.add(buildPottedPlant(-7.4, 4.5, 1.25), buildPottedPlant(7.4, -5.2, 1.25));
    } else if (sid === 'shop_clinic') {
      // CLINIC INTERIOR: Sky-Blue Clinical Desk + Vision Chart + Schedule Board + Exam Bed + Waiting Bench!
      const desk = Toon.makeOutlinedMesh(new THREE.BoxGeometry(6.8, 1.1, 1.2), 0xffffff, {}, 1.03);
      desk.position.set(0, 0.55, -2.85);
      const skyTop = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.12, 1.3), Toon.toonMat(0x0284c7));
      skyTop.position.set(0, 1.14, -2.85);
      const mon = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.65, 0.48, 0.08), 0x1e293b, {}, 1.06);
      mon.position.set(1.8, 1.44, -2.9);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.38), new THREE.MeshBasicMaterial({ color: 0x6fa8bd }));
      scr.position.set(1.8, 1.44, -2.85);
      const eyeTex = makeBoardTexture('👁️ 視力検査表', ['C    Ɔ    ∩', 'C  ∪  Ɔ  ∩', 'c ɔ ∩ ∪ c ɔ'], '#ffffff', '#0284c7', '#0369a1', '#0f172a');
      const hrsTex = makeBoardTexture('🏥 診療案内', ['受付 9:00 - 18:00', '内科 · 小児科', '保険証をご提示ください'], '#f0f9ff', '#0284c7', '#0369a1', '#1e293b');
      const healthTex = makeBoardTexture('🩺 健康チェック', ['手洗い・うがい', '予防接種 受付中', 'お大事にどうぞ'], '#ffffff', '#38bdf8', '#0284c7', '#334155');
      backW.add(makeWallArtPanel(eyeTex, 2.8, 1.9, -5.6, 3.2, -6.72, 0));
      backW.add(makeWallArtPanel(hrsTex, 2.8, 1.9, 5.6, 3.2, -6.72, 0));
      leftW.add(makeWallArtPanel(healthTex, 2.6, 1.75, -8.72, 2.85, -1.6, Math.PI / 2));
      rightW.add(makeWallArtPanel(hrsTex, 2.6, 1.75, 8.72, 2.85, -1.6, -Math.PI / 2));
      group.add(desk, skyTop, mon, scr);
      if (Assets) {
        Assets.mount('prop_clinic_emblem', group, { x: -2.6, y: 1.2, z: -2.85, scale: 0.45 });
        Assets.mount('prop_pharmacy_shelf', group, { x: 6.4, y: 0, z: -5.8, scale: 1.0 });
      }
      const bed = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 0.72, 1.25), 0xbae6fd, {}, 1.04);
      bed.position.set(-5.6, 0.36, 0.4);
      const pillow = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.65, 0.22, 0.92), 0xffffff, {}, 1.06);
      pillow.position.set(-6.45, 0.82, 0.4);
      const bench = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.8, 0.65, 0.95), 0x0284c7, {}, 1.04);
      bench.position.set(5.2, 0.33, 1.6);
      group.add(bed, pillow, bench, buildPottedPlant(-7.4, 4.4, 1.1), buildPottedPlant(7.4, 4.4, 1.1));
    } else if (sid === 'shop_station') {
      // JR STATION OFFICE INTERIOR: Yamanote Route Map + LED Departure Board + Lost & Found Rack + 2 IC Ticket Gates!
      const desk = Toon.makeOutlinedMesh(new THREE.BoxGeometry(7.2, 1.12, 1.25), 0xf8fafc, {}, 1.03);
      desk.position.set(0, 0.56, -2.85);
      const jrTop = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.16, 1.35), Toon.toonMat(0x65a30d));
      jrTop.position.set(0, 1.18, -2.85);
      const mon = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.75, 0.52, 0.08), 0x1e293b, {}, 1.06);
      mon.position.set(2.1, 1.5, -2.9);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.42), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
      scr.position.set(2.1, 1.5, -2.85);
      group.add(desk, jrTop, mon, scr);
      // Giant Tokyo Yamanote Route Map + Glowing LED Departure Board on Back Wall!
      backW.add(makeWallArtPanel(makeYamanoteMapTex(), 3.6, 2.2, -5.6, 3.25, -6.72, 0));
      const ledTex = makeBoardTexture('🚉 渋谷駅 発車標', ['1番 山手線 内  2分', '2番 山手線 外  4分', '3番 湘南新宿  6分'], '#0f172a', '#84cc16', '#a3e635', '#4ade80');
      backW.add(makeWallArtPanel(ledTex, 3.6, 2.2, 5.6, 3.25, -6.72, 0));
      // Lost & Found Storage Rack (忘れ物保管棚) on left wall with colorful umbrellas & bags!
      const lfRack = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.75, 2.2, 3.2), 0x64748b, {}, 1.03);
      lfRack.position.set(-8.1, 1.1, -0.4);
      group.add(lfRack);
      const bagCols = [0xef4444, 0x6fa8bd, 0xf59e0b, 0x22c55e, 0x83759a];
      for (let i = 0; i < 5; i++) {
        const item = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.45, 0.42, 0.48), bagCols[i], {}, 1.06);
        item.position.set(-7.9, 0.65 + (i % 2) * 0.85, -1.5 + i * 0.65);
        group.add(item);
      }
      if (Assets) {
        Assets.mount('prop_station_gate', group, { x: -4.2, y: 0, z: 2.4, scale: 1.12 });
        Assets.mount('prop_station_gate', group, { x: 4.2, y: 0, z: 2.4, scale: 1.12 });
      }
      group.add(buildPottedPlant(-7.4, -5.2, 1.2), buildPottedPlant(7.4, -5.2, 1.2));
    } else if (sid === 'shop_bic') {
      // ELECTRONICS SUPERSTORE INTERIOR: Promo Banners + Giant Blender DSLR Camera + 4 TV Demo Tables!
      const counter = Toon.makeOutlinedMesh(new THREE.BoxGeometry(6.8, 1.05, 1.15), 0xf8fafc, {}, 1.03);
      counter.position.set(0, 0.52, -2.9);
      const blueTop = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.14, 1.25), Toon.toonMat(0x0ea5e9));
      blueTop.position.set(0, 1.08, -2.9);
      group.add(counter, blueTop);
      const b1 = makeBoardTexture('📸 カメラ大特価', ['一眼レフ 10%OFF', 'レンズ交換フェア', 'ポイント10%還元'], '#e11d48', '#fde047', '#fef08a', '#ffffff');
      const b2 = makeBoardTexture('🔌 最新家電・免税', ['4K有機ELテレビ', 'ノートPC・ゲーム', 'TAX FREE 受付'], '#0284c7', '#fde047', '#fef08a', '#ffffff');
      backW.add(makeWallArtPanel(b1, 3.2, 1.9, -5.6, 3.25, -6.72, 0));
      backW.add(makeWallArtPanel(b2, 3.2, 1.9, 5.6, 3.25, -6.72, 0));
      leftW.add(makeWallArtPanel(b1, 2.7, 1.75, -8.72, 2.9, 0.6, Math.PI / 2));
      rightW.add(makeWallArtPanel(b2, 2.7, 1.75, 8.72, 2.9, 0.6, -Math.PI / 2));
      if (Assets) {
        Assets.mount('prop_bic_camera', group, { x: 0, y: 1.15, z: -2.9, scale: 0.68, spinY: 0.4 });
      }
      for (const [rx, rz] of [[-5.8, -1.0], [5.8, -1.0], [-5.8, 2.4], [5.8, 2.4]]) {
        const tbl = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.5, 0.9, 1.0), 0xe2e8f0, {}, 1.04);
        tbl.position.set(rx, 0.45, rz);
        const tv = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.75, 1.05, 0.12), 0x1e293b, {}, 1.05);
        tv.position.set(rx, 1.48, rz);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.85), new THREE.MeshBasicMaterial({ color: 0x6fa8bd }));
        scr.position.set(rx, 1.48, rz + 0.08);
        group.add(tbl, tv, scr);
      }
    } else if (sid === 'shop_109') {
      // SHIBUYA 109 TRENDY FASHION BOUTIQUE: Pastel Pink Boutique + Clothing Racks + 4 Mannequins!
      const counter = Toon.makeOutlinedMesh(new THREE.BoxGeometry(6.8, 1.05, 1.15), 0xfff0f6, {}, 1.03);
      counter.position.set(0, 0.52, -2.9);
      const accentTop = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.12, 1.25), accentMat);
      accentTop.position.set(0, 1.08, -2.9);
      group.add(counter, accentTop);
      const fTex1 = makeBoardTexture('🛍️ 109 SPRING', ['新作コレクション', '全品試着OK！', '限定ショッパー進呈'], '#fff0f6', '#d96c75', '#db2777', '#3b2f2f');
      backW.add(makeWallArtPanel(fTex1, 3.2, 1.9, -5.6, 3.25, -6.72, 0));
      backW.add(makeWallArtPanel(fTex1, 3.2, 1.9, 5.6, 3.25, -6.72, 0));
      for (const rx of [-7.9, 7.9]) {
        const bar = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), 0xd96c75, {}, 1.05);
        bar.rotation.x = Math.PI / 2; bar.position.set(rx, 1.9, 0.4);
        group.add(bar);
        [0xd96c75, 0x6fa8bd, 0xfbbf24, 0x83759a].forEach((c, i) => {
          const item = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.38, 1.05, 0.52), c, {}, 1.05);
          item.position.set(rx, 1.28, -0.75 + i * 0.72);
          group.add(item);
        });
      }
      if (Assets) {
        Assets.mount('prop_fashion_mannequin', group, { x: -6.6, y: 0, z: -1.6, rotY: 0.5, scale: 1.12 }); // cycle 709
        Assets.mount('prop_fashion_mannequin', group, { x: 6.6, y: 0, z: -1.6, rotY: -0.5, scale: 1.12 }); // cycle 709
        Assets.mount('prop_fashion_mannequin', group, { x: -6.4, y: 0, z: 2.6, rotY: 0.35, scale: 1.12 }); // cycle 709
        Assets.mount('prop_fashion_mannequin', group, { x: 6.4, y: 0, z: 2.6, rotY: -0.35, scale: 1.12 }); // cycle 709
      }
      group.add(buildPottedPlant(-7.4, -5.4, 1.15), buildPottedPlant(7.4, -5.4, 1.15));
    } else if (sid === 'shop_seibu') {
      // SEIBU LUXURY DEPARTMENT STORE: Completely Bespoke Champagne & Gold Marble Hall + Glass Jewelry/Gift Showcases!
      const counter = Toon.makeOutlinedMesh(new THREE.BoxGeometry(7.2, 1.08, 1.2), 0x4c1d3d, {}, 1.03);
      counter.position.set(0, 0.54, -2.9);
      const goldTop = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.14, 1.3), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      goldTop.position.set(0, 1.12, -2.9);
      const runner = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 11.4), new THREE.MeshBasicMaterial({ color: 0xb45309, side: THREE.DoubleSide }));
      runner.rotation.x = -Math.PI / 2; runner.position.set(0, 0.04, 0.6);
      group.add(counter, goldTop, runner);
      // Luxury Department Store Directory & Cosmetics Boards on Back & Side Walls!
      const sTex1 = makeBoardTexture('🎁 SEIBU LUXURY', ['1F コスメ・時計', '2F ブランドバッグ', '免税・ギフト包装'], '#4c1d3d', '#fbbf24', '#fde047', '#fffbeb');
      const sTex2 = makeBoardTexture('💎 JEWELRY & GIFT', ['限定フレグランス', 'プレミアムギフト', 'ラッピング無料'], '#fffbeb', '#d97706', '#b45309', '#4c1d3d');
      backW.add(makeWallArtPanel(sTex1, 3.2, 1.9, -5.6, 3.25, -6.72, 0));
      backW.add(makeWallArtPanel(sTex2, 3.2, 1.9, 5.6, 3.25, -6.72, 0));
      leftW.add(makeWallArtPanel(sTex2, 2.7, 1.75, -8.72, 2.9, 0.4, Math.PI / 2));
      rightW.add(makeWallArtPanel(sTex1, 2.7, 1.75, 8.72, 2.9, 0.4, -Math.PI / 2));
      // Twin Illuminated Glass Jewelry & Luxury Cosmetics Display Showcases (flanking the gold carpet!)
      for (const sx of [-5.8, 5.8]) {
        const base = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 0.82, 1.25), 0xf3e7d3, {}, 1.03);
        base.position.set(sx, 0.41, 2.1);
        const glassCase = new THREE.Mesh(
          new THREE.BoxGeometry(2.5, 0.56, 1.15),
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.48 })
        );
        glassCase.position.set(sx, 1.10, 2.1);
        const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.08, 1.28), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
        goldFrame.position.set(sx, 1.40, 2.1);
        // Luxury gift boxes & golden perfume bottles inside glass showcase!
        const box1 = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.45, 0.36, 0.45), 0xe11d48, {}, 1.06);
        box1.position.set(sx - 0.65, 1.02, 2.1);
        const box2 = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.38, 0.32, 0.38), 0xfbbf24, {}, 1.06);
        box2.position.set(sx + 0.62, 1.00, 2.1);
        const perf = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10), 0xfde68a, {}, 1.06);
        perf.position.set(sx, 1.02, 2.1);
        group.add(base, glassCase, goldFrame, box1, box2, perf);
      }
      if (Assets) {
        // Giant Blender Luxury Gift Crown centerpiece atop concierge desk + 2 sculpted corner display mannequins!
        Assets.mount('prop_seibu_crown', group, { x: 0, y: 1.18, z: -2.9, scale: 0.62 });
        Assets.mount('prop_fashion_mannequin', group, { x: -7.1, y: 0, z: -4.4, rotY: 0.55, scale: 1.08 });
        Assets.mount('prop_fashion_mannequin', group, { x: 7.1, y: 0, z: -4.4, rotY: -0.55, scale: 1.08 });
      }
      group.add(buildPottedPlant(-7.5, 4.6, 1.15), buildPottedPlant(7.5, 4.6, 1.15));
    } else if (theme === 'ramen') {
      // RAMEN SHOP INTERIOR: Wooden Menu Strips (木札) + Noren + Counter + 5 Red Stools + 3 Blender Ramen Bowls!
      const counter = Toon.makeOutlinedMesh(new THREE.BoxGeometry(9.6, 1.05, 1.25), 0xb07d52, {}, 1.03);
      counter.position.set(0, 0.52, -2.55);
      group.add(counter);
      for (const sx of [-3.4, -1.7, 0, 1.7, 3.4]) {
        const stool = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.28, 0.62, 10), 0xe63946, {}, 1.06);
        stool.position.set(sx, 0.31, -1.35);
        group.add(stool);
      }
      if (Assets) {
        for (const bx of [-3.2, 0, 3.0]) {
          Assets.mount('prop_ramen_bowl', group, { x: bx, y: 1.06, z: -2.35, scale: 0.42 });
        }
      }
      // Authentic Japanese Ramen Wooden Menu Boards (木札) on back wall!
      const rMenu1 = makeBoardTexture('🍜 お品書き', ['豚骨ラーメン ¥980', '特製味噌     ¥950', 'チャーシュー ¥300'], '#fef3c7', '#7f5539', '#b91c1c', '#3b2314');
      const rMenu2 = makeBoardTexture('🥟 トッピング', ['半熟味玉     ¥150', '替玉         ¥180', '焼き餃子     ¥450'], '#fef3c7', '#7f5539', '#b91c1c', '#3b2314');
      backW.add(makeWallArtPanel(rMenu1, 3.2, 1.9, -5.6, 3.25, -6.72, 0));
      backW.add(makeWallArtPanel(rMenu2, 3.2, 1.9, 5.6, 3.25, -6.72, 0));
      const shelf = Toon.makeOutlinedMesh(new THREE.BoxGeometry(8.2, 1.2, 0.9), 0x8d6346, {}, 1.03);
      shelf.position.set(0, 0.6, -6.1);
      group.add(shelf);
      for (const nx of [-2.4, -0.8, 0.8, 2.4]) {
        const noren = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.06), accentMat);
        noren.position.set(nx, 3.6, -2.55);
        group.add(noren);
      }
      for (const lx of [-4.4, 4.4]) {
        const lnt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: 0xe9b44c }));
        lnt.scale.set(0.85, 1.3, 0.85);
        lnt.position.set(lx, 3.6, -2.55);
        group.add(lnt);
      }
      // Authentic Japanese Ramen Ticket Vending Machine (券売機) on front-left corner + Water Dispenser on right!
      const kenTex = makeBoardTexture('🎫 食券機', ['豚骨 ¥980', '味噌 ¥950', '餃子 ¥450'], '#dc2626', '#fef08a', '#ffffff', '#fef9c3');
      const kenBody = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.15, 2.05, 0.85), 0xb91c1c, {}, 1.04);
      kenBody.position.set(-7.2, 1.02, 3.6);
      const kenFace = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.05), new THREE.MeshBasicMaterial({ map: kenTex }));
      kenFace.position.set(-7.2, 1.32, 4.04);
      const waterDisp = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.85, 1.65, 0.72), 0xe2e8f0, {}, 1.04);
      waterDisp.position.set(7.2, 0.82, 3.6);
      const jug = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.52, 12), 0x6fa8bd, {}, 1.05);
      jug.position.set(7.2, 1.92, 3.6);
      group.add(kenBody, kenFace, waterDisp, jug);
    } else if (theme === 'office') {
      // HIKARIE OFFICE INTERIOR: Kanban Board + Skyline Posters + Workstations + Conference Table + Espresso Bar!
      const deskCoords = [
        [0, -3.5, 3.4, 1.1], [-5.2, -1.6, 2.4, 1.0], [5.2, -1.6, 2.4, 1.0],
        [-4.8, 2.4, 2.4, 1.0], [4.8, 2.4, 2.4, 1.0]
      ];
      deskCoords.forEach(([dx, dz, dw, dd]) => {
        const desk = Toon.makeOutlinedMesh(new THREE.BoxGeometry(dw, 0.85, dd), 0xf5efe6, {}, 1.03);
        desk.position.set(dx, 0.43, dz);
        const mon = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.75, 0.5, 0.08), 0x334155, {}, 1.06);
        mon.position.set(dx, 1.18, dz - 0.12);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.4), new THREE.MeshBasicMaterial({ color: 0x90e0ef }));
        screen.position.set(dx, 1.18, dz - 0.07);
        group.add(desk, mon, screen);
      });
      const kanban = makeBoardTexture('📊 プロジェクト進捗', ['企画会議   ✓ 完了', 'デザイン   ▶ 進行中', '渋谷発表   ★ 明日'], '#ffffff', '#0284c7', '#0369a1', '#1e293b');
      const kpi = makeBoardTexture('🏢 HIKARIE 20F', ['会議室 A · 利用中', '来客応接 · 15:00', '名刺交換マナー'], '#0f172a', '#38bdf8', '#7dd3fc', '#f8fafc');
      backW.add(makeWallArtPanel(kanban, 3.2, 1.9, -5.6, 3.25, -6.72, 0));
      backW.add(makeWallArtPanel(kpi, 3.2, 1.9, 5.6, 3.25, -6.72, 0));
      const conf = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.4, 0.8, 1.8), 0xd4a373, {}, 1.03);
      conf.position.set(0, 0.4, 1.55);
      group.add(conf, buildPottedPlant(-7.4, -5.5, 1.25), buildPottedPlant(7.4, -5.5, 1.25));
      if (Assets) {
        const coffeeCab = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.8, 0.9, 1.0), 0x7f5539, {}, 1.04);
        coffeeCab.position.set(6.8, 0.45, 4.8);
        group.add(coffeeCab);
        Assets.mount('prop_espresso_machine', group, { x: 6.8, y: 0.92, z: 4.8, rotY: -Math.PI * 0.75, scale: 0.85 });
      }
    } else if (theme === 'cafe') {
      // MARK CITY CAFE INTERIOR: Chalkboard Menu + Pendant Lamps + Espresso Machine + 4 Tables with Twin Chairs & Tableware!
      const bar = Toon.makeOutlinedMesh(new THREE.BoxGeometry(8.0, 1.05, 1.2), 0x9c6644, {}, 1.03);
      bar.position.set(0, 0.52, -2.9);
      const pastryCase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.85), new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.78 }));
      pastryCase.position.set(-2.3, 1.4, -2.9);
      group.add(bar, pastryCase);
      // Warm hanging pendant lamps above bar!
      for (const lx of [-2.4, 0, 2.4]) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6), woodDark);
        cord.position.set(lx, 4.4, -2.7);
        const shade = Toon.makeOutlinedMesh(new THREE.ConeGeometry(0.32, 0.28, 12), 0xf59e0b, {}, 1.05);
        shade.position.set(lx, 3.7, -2.7);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
        bulb.position.set(lx, 3.55, -2.7);
        group.add(cord, shade, bulb);
      }
      // Handwritten Cafe Menu Chalkboards on back wall!
      const cMenu1 = makeBoardTexture('☕ COFFEE MENU', ['ブレンド珈琲 ¥450', 'カフェラテ   ¥520', '抹茶ラテ     ¥560'], '#1e293b', '#b45309', '#fde047', '#fef3c7');
      const cMenu2 = makeBoardTexture('🍰 SWEETS', ['チーズケーキ ¥580', 'パンケーキ   ¥780', 'モーニング   ¥650'], '#1e293b', '#b45309', '#fde047', '#fef3c7');
      backW.add(makeWallArtPanel(cMenu1, 3.2, 1.9, -5.6, 3.25, -6.72, 0));
      backW.add(makeWallArtPanel(cMenu2, 3.2, 1.9, 5.6, 3.25, -6.72, 0));
      if (Assets) {
        Assets.mount('prop_espresso_machine', group, { x: 2.2, y: 1.06, z: -2.9, scale: 1.05 });
        Assets.mount('prop_cafe_cup', group, { x: 0.2, y: 1.06, z: -2.75, scale: 0.42 });
      }
      const tbls = [[-4.6, 0.2], [4.6, 0.2], [-4.2, 3.4], [4.2, 3.4]];
      tbls.forEach(([tx, tz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.78, 8), woodDark);
        leg.position.set(tx, 0.39, tz);
        const top = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 14), 0xfff8eb, {}, 1.04);
        top.position.set(tx, 0.8, tz);
        // Porcelain cup + cake plate on EVERY table!
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 8), whiteMat);
        cup.position.set(tx + 0.24, 0.94, tz - 0.14);
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.04, 12), Toon.toonMat(0xfde68a));
        plate.position.set(tx - 0.22, 0.87, tz + 0.14);
        // Two matching wooden chairs facing each table!
        group.add(
          leg, top, cup, plate,
          buildWoodChair(tx - 1.15, tz, Math.PI / 2, 0xd97706),
          buildWoodChair(tx + 1.15, tz, -Math.PI / 2, 0xd97706)
        );
      });
      group.add(buildPottedPlant(-7.5, -5.4, 1.2), buildPottedPlant(7.5, -5.4, 1.2));
    } else if (theme === 'ryokan') {
      // RYOKAN INTERIOR: Shoji Screens + Mt. Fuji Hanging Scroll (掛け軸) + Tea Sets + Zabuton + Stone Lantern!
      for (const sx of [-5.8, 5.8]) {
        const shoji = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.4, 2.7, 0.12), 0xfffdf2, {}, 1.02);
        shoji.position.set(sx, 1.45, -6.68);
        backW.add(shoji);
        for (let gy = 0.6; gy <= 2.4; gy += 0.6) {
          const barH = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.06, 0.16), woodDark);
          barH.position.set(sx, gy, -6.64);
          backW.add(barH);
        }
        for (let gx = -1.2; gx <= 1.2; gx += 0.8) {
          const barV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.72, 0.16), woodDark);
          barV.position.set(sx + gx, 1.45, -6.64);
          backW.add(barV);
        }
      }
      // Traditional Mt. Fuji & Sakura Hanging Scroll (掛け軸) on side walls!
      const scrollTex = makeFujiScrollTex();
      leftW.add(makeWallArtPanel(scrollTex, 1.45, 2.4, -8.72, 2.7, -1.2, Math.PI / 2));
      rightW.add(makeWallArtPanel(scrollTex, 1.45, 2.4, 8.72, 2.7, -1.2, -Math.PI / 2));
      for (const tx of [-4.2, 0, 4.2]) {
        const tz = tx === 0 ? -2.2 : 1.2;
        const tbl = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.95, 0.38, 1.4), 0x7f5539, {}, 1.04);
        tbl.position.set(tx, 0.19, tz);
        // Traditional ceramic teapot + 2 green tea cups on every table!
        const pot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), Toon.toonMat(0x2d6a4f));
        pot.position.set(tx, 0.50, tz);
        const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.14, 8), whiteMat);
        cup1.position.set(tx - 0.38, 0.46, tz + 0.22);
        const cup2 = cup1.clone(); cup2.position.set(tx + 0.38, 0.46, tz - 0.22);
        // Twin traditional red/indigo zabuton cushions!
        const zabu1 = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.88, 0.12, 0.88), 0xbe185d, {}, 1.05);
        zabu1.position.set(tx, 0.06, tz - 1.05);
        const zabu2 = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.88, 0.12, 0.88), 0x1e3a8a, {}, 1.05);
        zabu2.position.set(tx, 0.06, tz + 1.05);
        group.add(tbl, pot, cup1, cup2, zabu1, zabu2);
      }
      if (Assets) {
        Assets.mount('prop_stone_lantern', group, { x: 7.0, y: 0, z: -4.8, scale: 0.95 });
      }
      const bonsai = buildPottedPlant(-7.0, -5.2, 1.45);
      bonsai.children[2].material = Toon.toonMat(0xffb7c5);
      group.add(bonsai);
    } else {
      // MANGA CAFE & DOJO HIDEOUT: Calligraphy Scrolls + 6 Colorful Bookshelves + Blender Manga Stack & Katana!
      const shelfCols = [0xd96c75, 0x6fa8bd, 0xe9b44c, 0x7fb98e, 0xa97884];
      for (let i = 0; i < 4; i++) {
        const sx = -6.0 + i * 4.0;
        const caseMesh = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 2.8, 0.65), 0x6f4e37, {}, 1.03);
        caseMesh.position.set(sx, 1.4, -6.2);
        group.add(caseMesh);
        for (let r = 0; r < 3; r++) {
          const books = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.45), Toon.toonMat(shelfCols[(i + r) % shelfCols.length]));
          books.position.set(sx, 0.7 + r * 0.8, -6.05);
          group.add(books);
        }
      }
      const dojoTex = makeBoardTexture('📚 言霊道場・漫画喫茶', ['名作マンガ 50,000冊', '名台詞マスター道場', 'フリードリンク付'], '#2e1065', '#fbbf24', '#fde047', '#f5f3ff');
      leftW.add(makeWallArtPanel(dojoTex, 3.0, 1.85, -8.72, 2.9, 0.2, Math.PI / 2));
      rightW.add(makeWallArtPanel(dojoTex, 3.0, 1.85, 8.72, 2.9, 0.2, -Math.PI / 2));
      for (const [tx, tz] of [[-5.2, -1.2], [5.2, -1.2], [2.8, 1.6]]) { // cycle 709: center table follows pilot NPC
        const tbl = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.2, 0.55, 1.3), 0xb07d52, {}, 1.04);
        tbl.position.set(tx, 0.28, tz);
        group.add(tbl);
      }
      if (Assets) {
        Assets.mount('prop_dojo_books', group, { x: 2.8, y: 0.56, z: 1.6, scale: 0.85 }); // cycle 709
      }
      group.add(buildPottedPlant(-7.4, 4.4, 1.15), buildPottedPlant(7.4, 4.4, 1.15));
    }
  }

  function buildInterior(interiorGroup, fxLayer, shop, allNpcs, study) {
    if (Toon && Toon.disposeTree) Toon.disposeTree(interiorGroup);
    while (interiorGroup.children.length > 0) interiorGroup.remove(interiorGroup.children[0]);
    if (indoorLabelLayer && indoorLabelLayer.parentNode) indoorLabelLayer.parentNode.removeChild(indoorLabelLayer);

    currentShop = shop;
    const W = 18;
    const D = 14;
    const H = 5.4;

    // 1) Warm Floor + Cozy Tabletop Diorama Outer Backdrop Apron (Seibu gets bespoke luxury marble floor!)
    const floorTex = makeFloorTexture(shop.id === 'shop_seibu' ? 'seibu_marble' : shop.theme);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshToonMaterial({ map: floorTex, gradientMap: Toon.getToonGradient() })
    );
    floor.rotation.x = -Math.PI / 2;
    const stageApron = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshBasicMaterial({ color: 0x2a2433 })
    );
    stageApron.rotation.x = -Math.PI / 2;
    stageApron.position.y = -0.06;
    interiorGroup.add(stageApron, floor);

    // 2) Smart Cutaway Cozy Walls with Bespoke Per-Shop Wallpaper & Wainscoting!
    const wallTex = makeWallTexture(shop);
    const wallMat = new THREE.MeshToonMaterial({ map: wallTex, gradientMap: Toon.getToonGradient() });
    const trimMat = Toon.toonMat(new THREE.Color(shop.accentHex || '#ff8fab').getHex());

    const backWallGroup = new THREE.Group();
    const leftWallGroup = new THREE.Group();
    const rightWallGroup = new THREE.Group();

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, H, 0.4), wallMat);
    backWall.position.set(0, H / 2, -D / 2);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, H, D), wallMat);
    leftWall.position.set(-W / 2, H / 2, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, H, D), wallMat);
    rightWall.position.set(W / 2, H / 2, 0);

    const topTrimB = new THREE.Mesh(new THREE.BoxGeometry(W + 0.7, 0.25, 0.5), trimMat);
    topTrimB.position.set(0, H + 0.1, -D / 2);
    const topTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, D), trimMat);
    topTrimL.position.set(-W / 2, H + 0.1, 0);
    const topTrimR = topTrimL.clone(); topTrimR.position.x = W / 2;

    // Shop interior welcome banner on back wall!
    const bannerTex = makeShopBannerTex(shop);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.75), new THREE.MeshBasicMaterial({ map: bannerTex }));
    banner.position.set(0, 3.85, -D / 2 + 0.24);

    backWallGroup.add(backWall, topTrimB, banner);
    leftWallGroup.add(leftWall, topTrimL);
    rightWallGroup.add(rightWall, topTrimR);
    wallGroups = { back: backWallGroup, left: leftWallGroup, right: rightWallGroup };

    // Warm indoor lights
    const roomLight = new THREE.PointLight(0xfff3d6, 1.35, 30);
    roomLight.position.set(0, 4.8, 0);
    interiorGroup.add(backWallGroup, leftWallGroup, rightWallGroup, roomLight);

    // 3) Theme-specific handcrafted 3D furniture & wall storytelling!
    populateThemeFurniture(interiorGroup, shop, wallGroups);

    // 3b) Cycle 17: prop registry from the per-shop layout table.
    // Discovery is context button + floor ring only (no DOM label, so
    // no distance-free clicking like the NPC/exit labels).
    indoorProps = [];
    indoorSeats = [];
    indoorColliders = [];
    indoorPropRings = [];
    const layout = INDOOR_LAYOUTS[shop.id] || villageLayoutFor(shop);
    if (layout) {
      indoorColliders = layout.colliders.map(([cx, cz, w, d]) => ({ cx, cz, w, d }));
      const ring = (x, z, color) => {
        const m = new THREE.Mesh(
          new THREE.RingGeometry(0.52, 0.7, 24),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
        );
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.06, z);
        interiorGroup.add(m);
        indoorPropRings.push(m);
        return m;
      };
      const [bx, bz, boardJa, boardKo] = layout.board;
      let questHint = '';
      try {
        const nq0 = window.KotobaRpg && window.KotobaRpg.getNpcQuests
          ? window.KotobaRpg.getNpcQuests(shop.id) : null;
        if (nq0 && (nq0.ready.length || nq0.available.length)) questHint = ' · 의뢰 대화';
      } catch (e) { /* decorative */ }
      indoorProps.push({
        id: shop.id + '_board', kind: 'board', shopId: shop.id, x: bx, z: bz,
        jpLabel: `読む · ${boardJa}`, subLabel: `${boardKo} 읽기 · 단어 등록${questHint}`,
        boardJa, boardKo, word: layout.word
      });
      ring(bx, bz, 0xe9b44c);
      const [dx, dz] = layout.display;
      const DISPLAY_SHOP_LABELS = {
        shop_109: ['買い物 · 服屋', '옷가게 상점 열기 · 진열대'],
        shop_seibu: ['買い物 · 服屋', '옷가게 상점 열기 · 진열대'],
        shop_dojo: ['鍛冶 · 武器屋', '무기 가게 · 대장간 열기'],
        shop_pharmacy: ['買い物 · アイテム屋', '아이템 상점 · 판매 · 공방'],
        shop_ramen: ['注文 · ラーメン', '라멘 주문 · 진열대']
      };
      const dispLbl = DISPLAY_SHOP_LABELS[shop.id] || ['見る · 本日のおすすめ', '진열대 보기 · 오늘의 단어'];
      indoorProps.push({
        id: shop.id + '_display', kind: 'display', shopId: shop.id, x: dx, z: dz,
        jpLabel: dispLbl[0], subLabel: dispLbl[1] + questHint
      });
      ring(dx, dz, 0x4dabf7);
      const [sx, sz, syaw, seatLabel, addChair] = layout.seat;
      if (addChair) interiorGroup.add(buildWoodChair(sx, sz, syaw, 0x8d6e63));
      indoorSeats.push({
        id: shop.id + '_seat', x: sx, z: sz, yaw: syaw, label: seatLabel,
        indoor: true, jpLabel: '座る', subLabel: seatLabel
      });
      ring(sx, sz, 0x69db7c);
    }

    // 3c) Cycle 384: Polyfork GLB props in the front corners
    // (colliders appended after the layout table above).
    buildPolyforkInteriorProps(interiorGroup, shop.id, shop); // cycle 461 village categories

    // 4) Glowing Front Exit Mat (🚪 나가기)
    exitMatPos = { x: 0, z: 5.5 };
    const exitMat = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 1.5),
      new THREE.MeshBasicMaterial({ color: 0x40c057, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    exitMat.rotation.x = -Math.PI / 2;
    exitMat.position.set(exitMatPos.x, 0.05, exitMatPos.z);
    const exitRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0xe9b44c, side: THREE.DoubleSide })
    );
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(exitMatPos.x, 0.07, exitMatPos.z);
    interiorGroup.add(exitMat, exitRing);

    // 5) Spawn this shop's indoor voiced NPCs + floating cream speech bubbles!
    indoorLabelLayer = document.createElement('div');
    indoorLabelLayer.id = 'indoor-label-layer';
    indoorLabelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden;';
    fxLayer.appendChild(indoorLabelLayer);

    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const exitLabel = document.createElement('div');
    exitLabel.className = 'world-marker interactive-marker';
    exitLabel.innerHTML = `${ico('door')} 나가기`;
    exitLabel.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'shop_exit', x: exitMatPos.x, z: exitMatPos.z });
      }
    });
    indoorLabelLayer.appendChild(exitLabel);

    let shopNpcs = (allNpcs || []).filter((n) => n.shopId === shop.id);
    if (!shopNpcs.length) {
      // Cycle 456: village shop owner behind the counter.
      shopNpcs = [{
        id: shop.id + '_owner', shopId: shop.id, kind: 'village_shop_owner',
        name: shop.ownerName || '店主さん', title: (shop.nameKo || '상점') + ' 점주',
        type: 'owner', ix: 0, iz: -4.3, iyaw: 0, pose: 'stand',
        outfit: 0x2a9d8f, hat: 'none'
      }];
    }
    // Cycle 564 (play audit): one quest giver per shop. The !/? marker
    // used to sit on every NPC in the shop and quest talk blocked every
    // lesson there. The giver is the first keigo (staff-role) NPC, or
    // the first NPC when a shop has none (dojo); village shops have a
    // single owner. Other NPCs keep their lessons untouched.
    const questGiverCfg = shopNpcs.find((n) => n.type === 'keigo') || shopNpcs[0];
    indoorNpcs = shopNpcs.map((cfg, idx) => {
      const isQuestGiver = cfg === questGiverCfg;
      const done = study && study.profile && study.profile.completed && (
        cfg.type === 'keigo'
          ? (study.profile.completed.keigo || []).includes(cfg.refId)
          : (study.profile.completed.quotes || []).includes(cfg.refId)
      );
      const model = buildIndoorNpcModel(cfg, done, pickIndoorActivity(cfg, idx, shop.id), shop.id);
      interiorGroup.add(model.root);

      const labelEl = document.createElement('div');
      labelEl.className = `world-marker interactive-marker npc-bubble ${cfg.type === 'anime' ? 'anime' : 'keigo'}${done ? ' done' : ''}`;
      // Cycle 555 (play audit): quest marker on the giver NPC label so
      // the accept/report entry point is visible in Shibuya shops too
      // (? = report ready, ! = new request; talk via board/display).
      const questMark = isQuestGiver ? questMarkHtml(shop.id) : '';
      labelEl.innerHTML = `<span class="nb-ico">${ico(done ? 'check' : (cfg.type === 'anime' ? 'film' : 'mic'))}</span><span class="nb-name">${cfg.name}</span><span class="nb-title">${cfg.title}</span>${questMark}`;
      indoorLabelLayer.appendChild(labelEl);

      const entry = { ...cfg, isQuestGiver, x: cfg.ix || 0, z: cfg.iz || -2, completed: done, questMark, phase: idx * 0.8, model, labelEl };
      labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract(entry);
        }
      });
      return entry;
    });

    // Cycle 380: ambient guests fill sparse rooms (see INDOOR_GUESTS).
    // Cycle 382: each guest also gets a non-interactive speech bubble
    // (see INDOOR_GUEST_LINES); it lives in the label layer and is
    // positioned in updateInterior, one guest at a time.
    indoorGuests = (INDOOR_GUESTS[shop.id] || villageGuestsFor(shop)).map((g, idx) => {
      const cfg = { ...g, id: `guest_${shop.id}_${idx}`, ambient: true, type: 'guest' };
      const model = buildIndoorNpcModel(cfg, false,
        pickIndoorActivity(cfg, idx + shopNpcs.length, shop.id), shop.id);
      interiorGroup.add(model.root);
      const bubbleEl = document.createElement('div');
      bubbleEl.className = 'ped-chat-bubble indoor-guest-bubble';
      bubbleEl.style.display = 'none';
      indoorLabelLayer.appendChild(bubbleEl);
      return {
        ...cfg, x: cfg.ix, z: cfg.iz, phase: idx * 1.7 + 0.4, model,
        bubbleEl, bubbleLineKey: null
      };
    });

    indoorLabelLayer._exitLabel = exitLabel;
    return { spawnPos: { x: 0, z: 3.9 }, npcs: indoorNpcs };
  }

  // Cycle 17: room clamp + big-furniture AABB, axis-separated so the
  // player slides along counters/tables. Movement is substepped
  // (<=0.3m) so a dash cannot tunnel through a thin shelf. If the
  // previous point is already inside a box (auto-talk landing, a chair
  // tucked at a table), that box does not block — escape always works.
  function resolveInteriorCollision(nx, nz, px, pz) {
    const clampX = (v) => Math.max(-7.8, Math.min(7.8, v));
    const clampZ = (v) => Math.max(-5.6, Math.min(5.9, v));
    if (typeof px !== 'number' || typeof pz !== 'number' || !indoorColliders.length) {
      return { x: clampX(nx), z: clampZ(nz) };
    }
    const inside = (x, z, c) => Math.abs(x - c.cx) < c.w / 2 + PLAYER_RADIUS
      && Math.abs(z - c.cz) < c.d / 2 + PLAYER_RADIUS;
    let x = px;
    let z = pz;
    const dist = Math.hypot(nx - px, nz - pz);
    const steps = Math.max(1, Math.ceil(dist / 0.3));
    for (let i = 1; i <= steps; i++) {
      const tx = px + ((nx - px) * i) / steps;
      const tz = pz + ((nz - pz) * i) / steps;
      // X axis first, then Z (sliding).
      let candX = clampX(tx);
      for (const c of indoorColliders) {
        if (inside(candX, z, c) && !inside(x, z, c)) { candX = x; break; }
      }
      x = candX;
      let candZ = clampZ(tz);
      for (const c of indoorColliders) {
        if (inside(x, candZ, c) && !inside(x, z, c)) { candZ = z; break; }
      }
      z = candZ;
    }
    return { x, z };
  }

  // Cycle 561: live !/? marker so accepting/reporting in the talk
  // window updates the NPC label without re-entering the shop.
  function questMarkHtml(shopId) {
    // Cycle 567: shared marker from quest-system (door badges use it too).
    try {
      if (window.KotobaRpg && window.KotobaRpg.questMarkHtml) {
        return window.KotobaRpg.questMarkHtml(shopId);
      }
    } catch (e) { /* quest marker is decorative */ }
    return '';
  }

  function refreshIndoorCompletion(study) {
    for (const n of indoorNpcs) {
      const done = study && study.profile && study.profile.completed && (
        n.type === 'keigo'
          ? (study.profile.completed.keigo || []).includes(n.refId)
          : (study.profile.completed.quotes || []).includes(n.refId)
      );
      const mark = n.isQuestGiver ? questMarkHtml(n.shopId) : '';
      if (done !== n.completed || mark !== (n.questMark || '')) {
        n.completed = done;
        n.questMark = mark;
        const col = done ? 0x40c057 : (n.type === 'anime' ? 0xd96c75 : 0xffb703);
        n.model.ringMat.color.setHex(col);
        n.model.gemMat.color.setHex(col);
        n.labelEl.classList.toggle('done', done);
        const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
        n.labelEl.innerHTML = `<span class="nb-ico">${ico(done ? 'check' : (n.type === 'anime' ? 'film' : 'mic'))}</span><span class="nb-name">${n.name}</span><span class="nb-title">${n.title}</span>${mark}`;
      }
    }
  }

  function updateInterior(dt, time, player, projectToScreen, hideLabels) {
    let nearestNpc = null;
    let bestD = 3.8;

    // Cycle 382: guest speech bubbles — scheduled one at a time,
    // hidden with the other labels (dialogue/combat overlays).
    const guestLines = currentShop ? (INDOOR_GUEST_LINES[currentShop.id] || VILLAGE_GUEST_LINES) : [];
    indoorGuests.forEach((g, idx) => {
      const dist = animateIndoorNpc(g, dt, time, player);
      if (!g.bubbleEl) return;
      const decision = guestLines.length
        ? guestBubbleDecision({
          time, guestIndex: idx, guestCount: indoorGuests.length,
          distance: dist, lineCount: guestLines.length
        })
        : { visible: false, lineIndex: 0 };
      if (hideLabels || !decision.visible) {
        g.bubbleEl.style.display = 'none';
        return;
      }
      const line = guestLines[decision.lineIndex];
      if (g.bubbleLineKey !== line.jp) {
        g.bubbleLineKey = line.jp;
        const Study = window.KotobaStudy;
        const jpHtml = (Study && Study.annotateKanjiHtml)
          ? Study.annotateKanjiHtml(line.jp, Study.profile.pitchAccentOn)
          : escHtml(line.jp);
        g.bubbleEl.innerHTML = `<div class="ped-bubble-row"><div class="ped-bubble-texts"><div class="ped-jp">${jpHtml}</div><div class="ped-ko">${escHtml(line.ko)}</div></div></div>`;
      }
      const p = projectToScreen(new THREE.Vector3(
        g.model.root.position.x, g.model.isSeated ? 2.35 : 2.55, g.z));
      if (p.visible) {
        g.bubbleEl.style.display = 'flex';
        g.bubbleEl.style.left = p.x + 'px';
        g.bubbleEl.style.top = p.y + 'px';
      } else g.bubbleEl.style.display = 'none';
    });

    for (const n of indoorNpcs) {
      const dist = animateIndoorNpc(n, dt, time, player);

      if (dist < bestD) { bestD = dist; nearestNpc = n; }

      if (!hideLabels) {
        const p = projectToScreen(new THREE.Vector3(n.x, 2.95, n.z));
        if (p.visible) {
          n.labelEl.style.display = 'flex';
          n.labelEl.style.left = p.x + 'px';
          n.labelEl.style.top = p.y + 'px';
        } else n.labelEl.style.display = 'none';
      } else {
        n.labelEl.style.display = 'none';
      }
    }

    // Cycle 17: nearest prop/seat for the distance competition in
    // game.js (NPC radius stays 3.8 for counter-side dialogue).
    let nearestProp = null;
    let propDist = 2.6;
    for (const p of indoorProps) {
      const d = Math.hypot(player.x - p.x, player.z - p.z);
      if (d < propDist) { propDist = d; nearestProp = p; }
    }
    let nearestSeat = null;
    let seatDist = 2.6;
    for (const s of indoorSeats) {
      const d = Math.hypot(player.x - s.x, player.z - s.z);
      if (d < seatDist) { seatDist = d; nearestSeat = s; }
    }
    for (let i = 0; i < indoorPropRings.length; i++) {
      const s = 1 + Math.sin(time * 3.2 + i * 1.1) * 0.08;
      indoorPropRings[i].scale.set(s, s, 1);
    }

    const exitDist = Math.hypot(player.x - exitMatPos.x, player.z - exitMatPos.z);
    if (indoorLabelLayer && indoorLabelLayer._exitLabel) {
      if (!hideLabels) {
        const ep = projectToScreen(new THREE.Vector3(exitMatPos.x, 0.8, exitMatPos.z));
        if (ep.visible) {
          indoorLabelLayer._exitLabel.style.display = 'block';
          indoorLabelLayer._exitLabel.style.left = ep.x + 'px';
          indoorLabelLayer._exitLabel.style.top = ep.y + 'px';
        } else indoorLabelLayer._exitLabel.style.display = 'none';
      } else {
        indoorLabelLayer._exitLabel.style.display = 'none';
      }
    }

    return {
      nearestNpc,
      npcDist: nearestNpc ? bestD : null,
      nearestProp,
      propDist: nearestProp ? propDist : null,
      nearestSeat,
      seatDist: nearestSeat ? seatDist : null,
      nearExit: exitDist < 2.2,
      exitDist,
      exitPos: { x: exitMatPos.x, z: exitMatPos.z }
    };
  }

  function hideLabels() {
    if (!indoorLabelLayer) return;
    indoorLabelLayer.style.display = 'none';
  }

  function showLabels() {
    if (!indoorLabelLayer) return;
    indoorLabelLayer.style.display = 'block';
  }

  function updateWallCutaway(camPos) {
    if (!wallGroups || !camPos) return;
    wallGroups.left.visible = camPos.x > -7.8;
    wallGroups.right.visible = camPos.x < 7.8;
    wallGroups.back.visible = camPos.z > -5.8;
  }

  function clearInterior(interiorGroup) {
    if (Toon && Toon.disposeTree) Toon.disposeTree(interiorGroup);
    while (interiorGroup.children.length > 0) interiorGroup.remove(interiorGroup.children[0]);
    if (indoorLabelLayer && indoorLabelLayer.parentNode) {
      indoorLabelLayer.parentNode.removeChild(indoorLabelLayer);
      indoorLabelLayer = null;
    }
    indoorNpcs = [];
    indoorGuests = [];
    indoorProps = [];
    indoorSeats = [];
    indoorColliders = [];
    indoorPropRings = [];
    currentShop = null;
    wallGroups = null;
  }

  window.ShibuyaInteriors = {
    buildInterior,
    resolveInteriorCollision,
    isInteriorBlocked,
    refreshIndoorCompletion,
    updateInterior,
    updateWallCutaway,
    hideLabels,
    showLabels,
    clearInterior,
    getCurrentShop: () => currentShop,
    getIndoorNpcs: () => indoorNpcs,
    getIndoorGuests: () => indoorGuests,
    pickIndoorActivity,
    INDOOR_GUESTS,
    INDOOR_GUEST_LINES,
    guestBubbleDecision,
    POLYFORK_INTERIOR_DEFS,
    INDOOR_POLYFORK,
    VILLAGE_INDOOR_POLYFORK,
    interiorPolyforkPlan,
    getIndoorProps: () => indoorProps,
    getIndoorSeats: () => indoorSeats,
    getIndoorColliders: () => indoorColliders,
    getIndoorLayout: (shopId) => INDOOR_LAYOUTS[shopId] || villageLayoutFor({ id: shopId }),
    getShopMenu: (shopId) => SHOP_MENUS[shopId] || VILLAGE_SHOP_MENUS[villageShopCategory({ id: shopId })] || [],
    INDOOR_LAYOUTS,
    SHOP_MENUS,
    villageLayoutFor,
    villageGuestsFor,
    VILLAGE_SHOP_MENUS
  };
})();
