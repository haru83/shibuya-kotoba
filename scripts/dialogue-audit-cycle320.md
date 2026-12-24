# Cycle 320 Audit Log — 큰 지도 오버레이 · 대사 전수 감사 · 요미가나 전수 검사

> 제약 준수: 기존 git diff 유지 / SW 범프 금지 / 커밋·푸시 금지 / 음성 재녹음 금지

---

## 1. 미니맵 탭 시 큰 지도 오버레이 (전 구역 대응 · 모바일 최적화)

- **배경**: 기존 `#minimap-wrap` 클릭 핸들러가 `state.mode === 'world'`(시부야)만 처리하고, 요요기 숲길·하라주쿠·아사쿠사·교토·오사카·오키나와·삿포로·연결 도로 4곳에서는 탭해도 반응이 없었음.
- **구현 내용**:
  - `game/index.html`: `<dialog id="zone-map-dialog" class="study-dialog zone-map-dialog" closedby="any">` 추가 (닫기 버튼 `#zone-map-close`, 640×640 캔버스 `#zone-map-canvas`, 범례 `#zone-map-legend`, 주요 지점 거리 칩 `#zone-map-places`).
  - `game/css/style.css`: 모바일 최적화 스타일(`width: min(560px, 94vw)`, `max-height: 90dvh`, `aspect-ratio: 1/1` 반응형 캔버스, 야간 테마 대응, 소형 화면 미디어쿼리).
  - `game/js/game.js`:
    - `openZoneMapModal()` / `renderZoneMapCanvas()` 구현: 구역 전체 지형(원형 크롭 해제), 건물·상점 풋프린트, NPC 완료/미완료 마커, 충돌 회피 pill 라벨(주요 명소·포털·던전), 플레이어 위치(파란 헤일로 + 방향 화살표 + `나` 라벨), 북쪽 나침반 `N`, 거리순 주요 지점 칩 및 NPC 진행률 표시.
    - 닫기 버튼 + 바깥 탭(`closedby="any"` + Safari `pointerdown`/`pointerup` 폴백) + `Esc` 키 지원, 기존 `pauseDialogEls`로 지도 표시 중 게임 자동 일시정지.
    - 구역 이동 시 `#minimap-wrap` 툴팁/`aria-label` 동적 갱신.
  - `game/js/npc-system.js`: 시부야 전체 지도(`renderFullMapCanvas`)에도 플레이어 헤일로 및 `나` 라벨 추가.
  - **구역별 `getMapOverview()` 추가 (8개 시스템 / 11개 비시부야 야외·도로 구역)**:
    - `game/js/outskirts-system.js` (요요기 공원 숲길: 포털 6곳, 명소 도장, 채집물, 몬스터)
    - `game/js/harajuku-system.js` (하라주쿠 · 메이지신궁: 배전·도리이·에마·오미쿠지·다케시타 거리·출구·NPC 7명)
    - `game/js/asakusa-system.js` (아사쿠사 · 스카이트리: 센소지 본당·오층탑·상향로·나카미세·가미나리몬·스미다강·출구·NPC 8명)
    - `game/js/kyoto-system.js` (교토 기온 · 후시미: 후시미 던전·천본 도리이·대나무 숲·이끼 정원·하나미코지·역/가도 포털·NPC 12명)
    - `game/js/osaka-system.js` (오사카 도톤보리: 오사카성 전망·에비스바시·도톤보리 던전·아케이드·역/항구 포털·NPC 12명)
    - `game/js/okinawa-system.js` (오키나와 국제거리 · 산호해변: 산호 잔교·산호 동굴 던전·슈리성 문·마키시 시장·국제거리·공항/선착장·NPC 12명)
    - `game/js/sapporo-system.js` (삿포로 오도리 · 스스키노: TV타워·빙설 던전·시계탑·오도리 눈 조각 광장·공항/설원길·NPC 12명)
    - `game/js/roads-system.js` (스미다강 산책로 / 옛 가도 / 오키나와 항구길 / 삿포로 설원길: 열림·잠김 관문 및 이정표)

---

## 2. 대사 전수 감사 및 전 구역 역할 일관성

### 2-1. 구역별 NPC · 커스텀 레슨 수정 (이전 diff 유지 + 보완)
- **`game/js/asakusa-system.js`**:
  - `as_lesson_kimono_photo` turn 2 (기존 diff 유지): 사진 촬영을 부탁하는 기모노 체험 관광객이 `はい、チーズ！`(촬영자 대사)를 말하던 어색함을 `準備できました、お願いします！`("준비됐어요, 부탁드립니다!")로 수정.
  - `as_elderly_local` (`refId: 'senior-favor'`): `titleKo`를 `'나카미세 북쪽 쉼터 · 어르신께 정중히 말하기'` → `'나카미세 북쪽 쉼터 · 어르신 짐 들어 드리기'`로 실제 대사 내용과 일치시킴.
- **`game/js/okinawa-system.js`**:
  - `ok_elder` (`refId: 'senior-favor'`): `titleKo`를 `'슈리성 붉은 문 광장 · 어르신께 정중히 여쭙기'` → `'슈리성 붉은 문 광장 · 어르신 짐 들어 드리기'`로 실제 대사 내용과 일치시킴.
- **`game/js/osaka-system.js`** (기존 diff 유지):
  - `os_station_staff`: `refId`를 `tour-guide` → `lost-property`로 변경, `titleKo` 및 `speakerMap`(`역무원 곰 -> 오사카 역무원`)을 역무원 역할에 맞게 정합화.
- **`game/js/sapporo-system.js`** (기존 diff 유지):
  - `sp_ski_reception`: `role`을 `스키장 안내원` → `스포츠 시설 안내원`, `titleKo` 및 `speakerMap`을 `sports-venue`(테니스 코트 예약) 내용에 맞게 정합화.
- **`game/data/shibuya_npcs.json`** (기존 diff 유지):
  - `npc_keigo_apology-delay`, `npc_keigo_tour-guide`, `npc_keigo_flower-shop` 인사말(`greeting`)을 수정된 대사 첫 줄에 동기화.

### 2-2. `game/data/keigo.json` 전수 감사 (총 45개 레슨 수정)
- **이전 세션 diff 유지 (33개 레슨)**:
  - `meeting-room`, `signature`, `apology-delay`, `deadline-negotiation`, `permission-request`, `senior-favor`, `lost-property`, `email-writing`, `client-visit`, `promotion-congratulation`, `team-dinner`, `post-office`, `pharmacy`, `train-seat`, `spa-reservation`, `gift-shop`, `clothing-alteration`, `flower-shop`, `food-allergy`, `hotel-complaint`, `tour-guide`, `sports-venue`, `graduation-congratulation`, `condolence`, `club-application`, `hobby-intro`, `farewell-friend`, `photography-studio`, `charity-donation`, `keigo-156`, `keigo-164`, `keigo-165`, `keigo-219`.
- **이번 세션 추가 수정 및 보완**:
  - `senior-favor`: 제목 `"어른께 부탁드리기"` → `"어르신 짐 들어 드리기"` 수정; turn 2 `"駅の前まで"` → `"あちらのベンチまで"`로 변경하여 아사쿠사 쉼터·오키나와 슈리성 광장·시부야 어디서나 자연스럽게 맞도록 정합화.
  - `meeting-room` turn 3: 발음 오타 `つかわさせて` → `つかわせて` 수정 (ruby alignment fatal 해소).
  - `condolence` turn 2: turn 1과 문구 중복(cycle 292 fatal)을 해소하고 자연스러운 조문 답례(`生前は大変お世話になりました。温かいお気持ちがとても励みになります。`)로 개선.
  - `business-report` turn 2: 동일 화자(`곰 부장`)의 `ご苦労様でした。` 연속 반복 제거.
  - `feedback-request` turn 2: 이미 피드백을 준 뒤 다시 `拝見しました。全体的によくまとまっていますが`를 반복하던 흐름을 `加えて、導入部分をもう少し明確にするとさらに良くなると思います。`로 자연스럽게 연결.
  - `library-inquiry` turn 2: 도서 연장 요청 직후 뜬금없이 책 장르를 묻던 흐름을 `延長手続きをいたしました。ほかに何かお探しの本はございますか。`로 연결.
  - `hospital-visit` turn 2~3: 한국어 번역 내 미번역 일본어(`わざわざ`) 제거(`일부러 찾아와 주셔서`); turn 0에서 이미 물어본 안부 질문을 turn 3에서 중복 질문하던 것을 퇴원 일정 질문(`無理をなさらず、ゆっくり休んでくださいね。退院の目処は立ちましたか。`)으로 수정하여 turn 4와 연결.
  - `art-gallery` turn 1: 답변 없이 넘어가던 `フラッシュなしならよろしいでしょうか？`를 `承知いたしました。フラッシュも使わず、カメラはしまっておきます。`로 수정 (`フラッシュ` 어휘 예문 커버리지 907/907 유지).
  - `keigo-170` turn 1: 한국어 번역 내 미번역 가타카나(`クリア(해결)`) → `해결`로 정리.
  - **발음 오타 전수 교정 (6건)**:
    - `greeting-boss` t3: `ごよううい` → `ごようい`
    - `airport-checkin` t1: `ごようういただけますか` → `ごよういいただけますか`
    - `keigo-115` t3: `おいのおり` → `おいのり`
    - `keigo-155` t0: `おいのおり` → `おいのり`
    - `keigo-176` t2: `きっちゃく` → `けっちゃく`
    - `keigo-192` t3: `くうかんにですね` → `くうかんですね`

### 2-3. `game/data/diaries.json` 및 `game/js/locales/en.js`
- `game/data/diaries.json` (`ld-230`): 깨진 루비 토큰 `町並(ちなみ)` → `町並(まちな)` 수정.
- `game/js/locales/en.js`: 수정된 `keigo.json` 번역 68건 + 구역 NPC/큰 지도 오버레이 신규 영문 문자열 57건 동기화 (cycle 184 누락 0건).

---

## 3. 요미가나 전수 검사 · 오버라이드 핀 · validate 가드 강화

### 3-1. 발견된 근본 원인 및 알고리즘 수정 (`game/js/study-engine.js`)
1. **인덱스 오염 차단 (`kanjiReadingIndex` → `add`)**:
   - 모라 전용 가나로 시작하는 정렬 오류(`/^[んっゃゅょぁぃぅぇぉー]/`: `人形焼=>んぎょうやき`, `入会する=>ゅうかいする`, `則り=>っとのっとり`) 차단.
   - 조사 `を`로 시작하는 파편(`を通=>をつう`, `を通わせ=>をつうわせ`) 차단.
   - 앞·뒤 히라가나 불일치 항목(일기 토큰 `お湯=>ゆ`, `お店=>みせ`, `ご飯=>はん`, `言い返し=>いいかえ` 등 70여 건) 차단.
2. **복합어 내부 단일 한자 오분할 방지 (`annotatePlainKanji`)**:
   - 미등록 한자 복합어 앞·뒤에 다른 한자가 붙어 있을 때 단일 한자 독음으로 쪼개거나(`常香炉` → `常(つね)香炉`, `明治神宮` → `明+治(なお)+神宮`, `柏手` → `柏+手(て)`, `除雪` → `除+雪(ゆき)`), 앞선 미매칭 한자 뒤에서 복합어 꼬리를 잘라 매칭하는 현상(`特急が` → `特+急(いそ)が`, `完全防水` → `完全+防+水(みず)`, `商店街` → `商店+街(まち)`, `黒門風` → `黒門+風(かぜ)`) 차단.
3. **핵심 오버라이드 핀 추가 (`overrides`)**:
   - **아사쿠사 향·참배 문장 및 명소**: `常香炉(じょうこうろ)`, `お線香(おせんこう)`, `線香(せんこう)`, `煙(けむり)`, `浴びる/浴びて/浴び`, `賢く/賢い`, `柏手(かしわで)`, `浅草寺(せんそうじ)`, `浅草(あさくさ)`, `仲見世(なかみせ)`, `仲見世通り(なかみせどおり)`, `雷門(かみなりもん)`, `五重塔(ごじゅうのとう)`, `人力車(じんりきしゃ)`, `人形焼き/人形焼(にんぎょうやき)`, `焼きたて(やきたて)`, `食べ歩き(たべあるき)`, `突き当たり(つきあたり)`, `本堂(ほんどう)`, `隅田川(すみだがわ)`, `下町(したまち)`, `展望台(てんぼうだい)`, `富士山(ふじさん)`, `一袋(ひとふくろ)`, `何番線/一番線/銀座線`, `手を合わせる/手を合わせて`.
   - **오염·연탁 교정 핀**: `氷(こおり)` (일기 `かき氷(ごおり)` 오염 해소), `かき氷(かきごおり)`, `落ち着いた/落ち着い/落ち着く/落ち着`, `町並み/街並み/町並`, `通って(とおって)`, `通る(とおる)`, `ゴミ箱(ごみばこ)`, `通り沿い(とおりぞい)`, `川沿い(かわぞい)`, `兄ちゃん(にいちゃん)`, `十分ほど(じゅっぷんほど)`.
   - **하라주쿠·교토·오사카·오키나와·삿포로 전 구역 주요 복합어**: `原宿`, `明治神宮`, `竹下通り`, `代々木公園`, `路地`, `祇園`, `祇園祭`, `花見小路`, `千本鳥居`, `御朱印`, `道頓堀`, `戎橋`, `阪急線`, `京阪線`, `特急`, `商店街`, `那覇空港`, `関西空港`, `保安検査`, `搭乗券`, `札幌`, `新千歳空港`, `大通公園`, `雪像(せつぞう)`, `吹雪い(ふぶい)`, `除雪(じょせつ)`, `防水(ぼうすい)`, `時計台`, `手袋`, `屋根` 등.

### 3-2. `scripts/validate-content.mjs` 가드 강화 (Cycle 320)
- 큰 지도 오버레이 마커 검증 (`index.html` `#zone-map-dialog`/`closedby="any"`, `game.js` `openZoneMapModal`/`renderZoneMapCanvas`, 8개 구역 시스템 `getMapOverview()` export).
- 아사쿠사 향 문장(`常香炉の煙を頭に浴びると賢くなるんだって。`, `お線香の煙`, `柏手`, `五重塔`) 및 전 구역 주요 요미가나 28개 회귀 핀 검증.
- 전 6개 지역 구역의 모든 커스텀 레슨·해금 퀘스트·퀴즈 보기·행인 대사에 대해:
  - 모라 전용 가나 시작 `<rt>` 0건
  - 복합어 내 단일 한자 오분할 0건
  - 레슨 루비 정렬 실패 0건
  - 자동-원본 요미가나 불일치(문장부호 제외) 0건
