# 04. Unity / Unreal Engine UI 구현 명세서

본 문서는 《코토바 시부야(KOTOBA: SHIBUYA)》의 6개 시나리오·시점별 화면 설계를 **Unity (UGUI / UI Toolkit + Cinemachine)** 또는 **Unreal Engine 5 (UMG / CommonUI + Enhanced Input)** 환경에서 구현하기 위한 기술 명세서입니다.

## 1. 화면 해상도, 레이어 계층 및 Safe Area

- **기준 해상도:** `1920 × 1080` (16:9), `Scale With Screen Size` (Match Width/Height = 0.5) 또는 UMG `DPI Scale Rule: Shortest Side`
- **울트라와이드(21:9) 대응:** 4코너 HUD는 `SafeZone (마진 좌우 48px, 상하 36px)` 내부에 고정하여 시선 이동 거리를 제한합니다.
- **UI 레이어(Z-Order / Sort Order) 구조:**

| 레이어 순서 | 레이어 명칭 | 포함 요소 |
| :--- | :--- | :--- |
| `0` | `WorldSpace_Diegetic` | 간판 AR 스캔 박스, 적 코어 한자(`火`), 보스 언령 파동 텍스트 |
| `10` | `HUD_Persistent` | 좌측 상단 3단 상태 바(HP/STM/Focus), 좌측 하단 3D 미니맵, 퀘스트 트래커 |
| `20` | `HUD_Contextual` | 전투 문장 오의 체인 바, 방사형 코토바 휠, 1인칭 5슬롯 런처, 정화 타이머 |
| `30` | `HUD_Dialogue_QTE` | 시네마틱 자막 박스, 우측 세로 선택지 스택, 보스 원형 패링 타이머, STT 파형 |
| `40` | `Overlay_Smartphone` | 인게임 스마트폰 OS(`KOTOBA CODEX`) 및 배경 가우시안 블러 |
| `50` | `System_Toast_DDA` | `AI DRONE HINT` 배지, 도감 자동 등록 토스트, `PERFECT PARRY!` 피드백 |

## 2. 카메라 시점 전환 스펙 (Cinemachine / UE5 CameraRig)

| 상태 ID | 카메라 타입 | 기본 FOV | 전환 블렌드 | 특수 효과 |
| :--- | :--- | :--- | :--- | :--- |
| `Exploration_3P` | 3인칭 숄더 팔로우 (우측 오프셋 `0.55m`, 거리 `2.2m`) | `68°` | `0.35s EaseInOut` | 비전투 5초 후 HUD Alpha `0.2` 페이드 |
| `Combat_3P` | 동적 락온/프리 액션 캠 (거리 `3.0m`) | `75°` | `0.20s EaseOut` | 한자 브레이크 시 `TimeScale 0.25` (0.6초) + FOV `62°` 펀치 |
| `Purge_1P_FPS` | 1인칭 FPS + 우측 하단 건틀릿 뷰모델 | `80°` | `0.25s Cubic` | 복셀 파쇄 시 미세 카메라 셰이크 + 엣지 스피드라인 |
| `Dialogue_OTS` | 주인공 어깨 너머 NPC 2-Shot | `50°` | `0.45s EaseInOut` | 배경 Depth of Field(F-stop 2.2) 활성화 |
| `Boss_Parry_QTE` | 로우앵글 대치 캠 (보스·주인공 동시 프레이밍) | `62°` | `0.15s Snap` | `TimeScale 0.18` 슬로모션 + 퍼플 비네트 |
| `Smartphone_Overlay` | 1인칭 오른손 스마트폰 클로즈업 | `55°` | `0.30s EaseOut` | 배경 실시간 블러(UI Blur Material), 월드 시간 유지 |

## 3. 스마트 후리가나(루비 텍스트) 렌더링 설계

일본어 한자 위에 정확한 정렬로 후리가나를 표시하고, 숙련도 설정에 따라 즉시 토글하기 위해 **토큰화된 루비 마크업 포맷**을 사용합니다.

### 데이터 포맷 예시
```json
{
  "id": "dlg_ramen_001",
  "speaker": "大将",
  "segments": [
    { "base": "麺", "ruby": "めん", "wordId": "n4_men" },
    { "base": "の", "ruby": null },
    { "base": "硬", "ruby": "かた", "wordId": "n4_katasa" },
    { "base": "さはどうしますか？", "ruby": null }
  ],
  "koTranslation": "면의 익힘 정도는 어떻게 하시겠습니까?"
}
```

### 엔진별 구현 포인트
- **Unity:** `TextMeshPro` 커스텀 파서 또는 `UI Toolkit` Flexbox 컨테이너(`RubyTokenVisualElement`: 세로 정렬 `Label(ruby, 48% size)` + `Label(base, 100% size)`)로 구성해 줄바꿈 시 한자와 후리가나가 분리되지 않도록 처리합니다.
- **Unreal Engine 5:** `URichTextBlock` 커스텀 데코레이터(`FRubyTextDecorator`) 또는 `UWrapBox` 내부에 `UW_RubyChar` 위젯을 동적 생성해 루비 토글 시 `Visibility`만 `Collapsed` / `Visible`로 즉시 전환합니다.
- **토글 규칙:**
  - `ALL`: 모든 `ruby != null` 표시
  - `FIRST_TIME`: `CodexService.GetMastery(wordId) < 3`일 때만 표시
  - `NONE`: 기본 숨김 (`R1` 힌트 홀드 중 임시 표시)

## 4. 코토바 도감 & 적응형 학습(DDA / STT) 데이터 스키마

```json
{
  "wordId": "n4_katasa",
  "jlptLevel": "N4",
  "kanji": "硬さ",
  "kana": "かたさ",
  "meaningKo": "단단함 / 익힘 정도",
  "zoneId": "zone_2_center_gai",
  "audioClip": "vo_ja_n4_katasa.wav",
  "exampleJa": "麺の硬さはどうしますか？",
  "exampleKo": "면의 익힘 정도는 어떻게 하시겠습니까?",
  "masteryStars": 3,
  "encounterCount": 5,
  "wrongStreak": 0
}
```

### DDA & STT 이벤트 버스
- **DDA 트리거 (`OnLearningMistake` / `OnDecisionTimeout`):**
  - 연속 오답 `>= 2` 또는 패링/회화 제한 시간 `50%` 경과 시 `OnRequestDroneHint(contextId)` 발행
  - UI는 우측 상단 `AI DRONE HINT` 배지를 점등하고, 전투 문장 체인에서는 정답 조사 슬롯에 시안 펄스 애니메이션을 부여
- **STT 파이프라인 (`ISpeechRecognizer`):**
  - 온디바이스 경량 일본어 ASR(Whisper.cpp / Vosk `ja` 모델)로 실시간 음성 스트림을 카나(히라가나) 문자열로 정규화
  - 현재 화면의 선택지/영창 목표와 **레벤슈타인 유사도 `>= 0.75`** 달성 시 해당 액션을 즉시 실행하고 `VOICE BONUS (+15% Focus/Stagger)` 부여

## 5. 구현 체크리스트

- [ ] **3D 위성 미니맵:** 시부야 로우폴리 건물 메시 전용 `Orthographic/Perspective RenderTexture` 카메라 + 네온 핑크 `LineRenderer` 경로선
- [ ] **입력 아이콘 자동 스위칭:** 키보드/마우스(`[E]`, `[1]~[5]`)와 게임패드(`△`, `R1`, D-pad) 입력 감지 시 모든 프롬프트 글리프 실시간 교체
- [ ] **색각 이상·가독성 대응:** 타격/패링 피드백을 색상(화이트/시안/골드/레드)뿐 아니라 아이콘 형태와 사운드 피치로 이중 전달
- [ ] **Aftershock식 1인칭 복셀 파괴 최적화:** `Closed(閉)` 봉인 장벽 파쇄 시 오브젝트 풀링(Object Pooling) + GPU 인스턴싱으로 60fps 유지
