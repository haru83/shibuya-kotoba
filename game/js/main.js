(function(){
// KOTOBA: SHIBUYA — Main Game Controller, State Machine, DDA, STT & Smartphone Codex

const { ZONES, INITIAL_CODEX, GRAMMAR_NOTES, EXPLORATION_SIGNS, COMBAT_ENCOUNTERS, PURGE_SLOTS, DIALOGUE_QUESTS, BOSS_PARRY_ROUNDS } = window.KotobaData;
const sound = window.KotobaSound;
const GameVisualEngine = window.GameVisualEngine;

const state = {
  scene: 1,
  furigana: "all", // all | first | none
  hudHidden: false,
  autoFade: false,
  hp: 95,
  stm: 86,
  focus: 100,
  yen: 98420,
  level: 28,
  codex: JSON.parse(JSON.stringify(INITIAL_CODEX)),
  zones: JSON.parse(JSON.stringify(ZONES)),
  signs: JSON.parse(JSON.stringify(EXPLORATION_SIGNS)),
  activeSign: null,

  // Combat
  encounterIdx: 0,
  enemyHp: 100,
  enemyBroken: false,
  combo: 12,
  chainStep: 0,
  wrongStreak: 0,

  // Purge 1P FPS
  purgeSlot: 2,
  purgePct: 36,
  purgeScore: 148250,
  purgeCombo: 18,
  purgeTime: 165,

  // Dialogue
  questIdx: 0,
  showHint: false,
  npcReply: null,

  // Boss Parry
  bossRoundIdx: 0,
  bossHp: 78,
  bossStagger: 45,
  parryTimeLeft: 3.0,
  parryActive: false,

  // Smartphone
  phoneTab: "words"
};

let engine = null;
let lastFrame = performance.now();
let parryInterval = null;
let purgeInterval = null;
let idleTimer = null;

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._tid);
  el._tid = setTimeout(() => el.classList.remove("show"), 2300);
}

function rubyHTML(base, ruby, mastered = false) {
  if (!ruby) return base;
  return `<ruby data-mastered="${mastered}">${base}<rt>${ruby}</rt></ruby>`;
}

function registerCodex(wordId, deltaMastery = 1) {
  const item = state.codex.find((c) => c.id === wordId);
  if (item) {
    item.discovered = true;
    item.mastery = Math.min(5, item.mastery + deltaMastery);
  }
}

function overallLiberation() {
  const sum = state.zones.reduce((acc, z) => acc + z.progress, 0);
  return Math.round(sum / state.zones.length);
}

function resetIdleFade() {
  const root = document.getElementById("hudRoot");
  root.classList.remove("auto-faded");
  clearTimeout(idleTimer);
  if (state.scene === 1 && state.autoFade) {
    idleTimer = setTimeout(() => root.classList.add("auto-faded"), 4500);
  }
}

function statusHTML() {
  return `
    <div class="hud-status fadeable">
      <div class="status-head">
        <span>REN · LV.${state.level}</span>
        <span>¥${state.yen.toLocaleString()}</span>
      </div>
      <div class="bar-row"><span class="bar-lbl">HP</span><div class="bar-track"><div class="bar-fill hp-fill" style="width:${state.hp}%"></div></div></div>
      <div class="bar-row"><span class="bar-lbl">STM</span><div class="bar-track"><div class="bar-fill stm-fill" style="width:${state.stm}%"></div></div></div>
      <div class="bar-row"><span class="bar-lbl">FCS</span><div class="bar-track"><div class="bar-fill fcs-fill" style="width:${state.focus}%"></div></div></div>
    </div>
  `;
}

function renderHUD() {
  clearInterval(parryInterval);
  clearInterval(purgeInterval);
  const root = document.getElementById("hudRoot");
  const metaEl = document.getElementById("sceneMeta");

  if (state.scene === 1) {
    const decodedCount = state.signs.filter((s) => s.decoded).length;
    const mmLabels = ["3D SATELLITE", "2D FLAT", "COMPASS"];
    metaEl.textContent = "시점: 3인칭 숄더뷰 (FOV 68°) · WASD 이동, 화면의 시안 비콘을 클릭해 시부야 간판을 해독하세요.";
    root.innerHTML = `
      ${statusHTML()}
      <div class="hud-quest fadeable">
        <div class="quest-k">MAIN QUEST · SHIBUYA</div>
        <div class="quest-t">글리치 간판 AR 해독 (${decodedCount}/${state.signs.length})</div>
      </div>
      <div class="hud-minimap fadeable interactive">
        <div class="mm-head">
          <span>SHIBUYA CROSSING</span>
          <button class="ctrl-chip" style="padding:2px 6px;font-size:10px;" id="mmModeBtn">${mmLabels[engine.minimapMode]}</button>
        </div>
        <canvas id="minimapCanvas" width="264" height="122"></canvas>
      </div>
      ${state.activeSign ? `
        <div class="decode-popup interactive">
          <div style="font-size:11px;font-weight:800;color:var(--cyan);">AI DRONE AR SCAN · 간판 해독</div>
          <div class="decode-kanji">${state.activeSign.kanji}</div>
          <div style="font-size:12px;color:var(--muted);">올바른 일본어 읽기(후리가나)를 선택하세요</div>
          <div class="decode-opts">
            ${state.activeSign.options.map((opt, idx) => `<button class="choice-btn" data-sign-opt="${idx}">[${idx + 1}] ${opt}</button>`).join("")}
            <button class="ctrl-chip" id="closeDecodeBtn" style="margin-top:4px;">닫기</button>
          </div>
        </div>
      ` : ""}
    `;
    engine.mmCanvas = document.getElementById("minimapCanvas");
    engine.mmCtx = engine.mmCanvas.getContext("2d");
    document.getElementById("mmModeBtn").onclick = () => {
      sound.sfxClick();
      engine.minimapMode = (engine.minimapMode + 1) % 3;
      renderHUD();
    };
    if (state.activeSign) {
      document.querySelectorAll("[data-sign-opt]").forEach((btn) => {
        btn.onclick = () => handleSignAnswer(Number(btn.dataset.signOpt));
      });
      document.getElementById("closeDecodeBtn").onclick = () => {
        state.activeSign = null;
        renderHUD();
      };
    }
  } else if (state.scene === 2) {
    const enc = COMBAT_ENCOUNTERS[state.encounterIdx];
    metaEl.textContent = "시점: 역동적 3인칭 전투뷰 (FOV 75°) · 우측 코토바 휠로 약점 한자를 파쇄하고 하단 문장 오의를 완성하세요.";
    root.innerHTML = `
      ${statusHTML()}
      <div class="combat-top">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;margin-bottom:5px;">
          <span style="color:var(--crimson);">${enc.name} [LV.${enc.level}]</span>
          <span style="color:var(--cyan);">CORE: ${rubyHTML(enc.coreKanji, enc.coreRuby)} ${state.enemyBroken ? "· BROKEN!" : ""}</span>
        </div>
        <div class="bar-track" style="height:9px;"><div class="bar-fill red-fill" style="width:${state.enemyHp}%"></div></div>
      </div>
      <div class="combo-box">
        <div class="combo-big">${state.combo} HIT</div>
        <div style="font-size:11px;font-weight:800;color:var(--cyan);">${state.enemyBroken ? "KANJI BREAK ACTIVE!" : `약점 속성: ${enc.coreMeaning} 상성`}</div>
        ${state.wrongStreak >= 2 ? `<div style="font-size:11px;color:var(--gold);margin-top:4px;">🤖 DDA 힌트: '${enc.weakness}' &amp; 노란 타일 순서!</div>` : ""}
      </div>
      <div class="sentence-bar interactive">
        <button class="ctrl-chip" id="combatSttBtn">🎤 STT</button>
        ${enc.sentence.map((seg, i) => `
          <button class="s-tile ${i < state.chainStep ? "lit" : ""} ${state.wrongStreak >= 2 && i === state.chainStep ? "dda-pulse" : ""}" data-chain="${i}">
            ${rubyHTML(seg.base, seg.ruby, i === 0)}
          </button>
        `).join('<span style="color:var(--cyan);font-weight:900;">+</span>')}
      </div>
      <div class="kotoba-wheel interactive">
        <div style="font-size:10.5px;font-weight:800;color:var(--cyan);display:flex;justify-content:space-between;">
          <span>KOTOBA WHEEL</span>
          <button class="ctrl-chip" style="padding:1px 6px;font-size:10px;" id="nextEnemyBtn">적 교체</button>
        </div>
        <div class="wheel-grid">
          ${enc.wheelOptions.map((opt, idx) => `
            <button class="wheel-btn" data-wheel="${idx}">
              <div style="font-size:20px;font-weight:900;">${rubyHTML(opt.kanji, opt.ruby)}</div>
              <div style="font-size:10px;color:var(--muted);">${opt.label}</div>
            </button>
          `).join("")}
        </div>
      </div>
    `;
    document.querySelectorAll("[data-wheel]").forEach((btn) => {
      btn.onclick = () => handleWheelStrike(Number(btn.dataset.wheel));
    });
    document.querySelectorAll("[data-chain]").forEach((btn) => {
      btn.onclick = () => handleChainTile(Number(btn.dataset.chain));
    });
    document.getElementById("nextEnemyBtn").onclick = () => {
      state.encounterIdx = (state.encounterIdx + 1) % COMBAT_ENCOUNTERS.length;
      state.enemyHp = 100;
      state.enemyBroken = false;
      state.chainStep = 0;
      renderHUD();
    };
    document.getElementById("combatSttBtn").onclick = () => {
      sound.speakJa(enc.sentenceSpeak);
      toast(`🎤 음성 영창: "${enc.sentenceSpeak}" — ${enc.sentenceKo}`);
      triggerSentenceOugi();
    };
  } else if (state.scene === 3) {
    const slot = PURGE_SLOTS.find((s) => s.key === state.purgeSlot) || PURGE_SLOTS[1];
    engine.activeSlotColor = slot.color;
    const mins = String(Math.floor(state.purgeTime / 60)).padStart(2, "0");
    const secs = String(state.purgeTime % 60).padStart(2, "0");
    metaEl.textContent = "시점: 1인칭 FPS 정화뷰 (FOV 80°) · Aftershock식 물리 파괴! 캔버스 중앙 봉인(閉) 블록을 클릭해 파쇄하세요.";
    root.innerHTML = `
      <div class="purge-hud-top">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:6px;">
          <span style="color:var(--cyan);">PURIFICATION ${state.purgePct}%</span>
          <span id="purgeClock">TIME ${mins}:${secs}</span>
          <span style="color:var(--gold);">SCORE ${state.purgeScore.toLocaleString()}</span>
        </div>
        <div class="bar-track" style="height:10px;"><div class="bar-fill cyan-fill" style="width:${state.purgePct}%"></div></div>
      </div>
      <div class="combo-box">
        <div class="combo-big">x${state.purgeCombo}</div>
        <div style="font-size:11px;font-weight:800;color:${slot.color};">${slot.desc}</div>
      </div>
      <div class="launcher-dock interactive">
        ${PURGE_SLOTS.map((s) => `
          <button class="l-slot ${s.key === state.purgeSlot ? "active" : ""}" data-slot="${s.key}">
            ${rubyHTML(s.kanji, s.ruby)}
            <small>[${s.key}]</small>
          </button>
        `).join("")}
      </div>
    `;
    document.querySelectorAll("[data-slot]").forEach((btn) => {
      btn.onclick = () => {
        sound.sfxClick();
        state.purgeSlot = Number(btn.dataset.slot);
        renderHUD();
      };
    });
    purgeInterval = setInterval(() => {
      if (state.scene !== 3) return;
      state.purgeTime = Math.max(0, state.purgeTime - 1);
      const c = document.getElementById("purgeClock");
      if (c) {
        const m = String(Math.floor(state.purgeTime / 60)).padStart(2, "0");
        const s = String(state.purgeTime % 60).padStart(2, "0");
        c.textContent = `TIME ${m}:${s}`;
      }
    }, 1000);
  } else if (state.scene === 4) {
    const q = DIALOGUE_QUESTS[state.questIdx];
    metaEl.textContent = `시점: 시네마틱 대화 숄더뷰 (FOV 50°) · ${q.location} 실전 회화 미션`;
    root.innerHTML = `
      <div style="position:absolute;top:20px;left:24px;display:flex;gap:8px;" class="interactive">
        <button class="ctrl-chip" id="switchQuestBtn">퀘스트 전환 (${state.questIdx + 1}/${DIALOGUE_QUESTS.length})</button>
        <button class="ctrl-chip" id="dlgSpeakBtn">🔊 대사 다시 듣기</button>
      </div>
      <button class="ctrl-chip interactive" id="droneHintBtn" style="position:absolute;top:20px;right:24px;border-color:var(--gold);color:var(--gold);">🤖 AI DRONE HINT [R1]</button>
      <div class="dlg-box interactive">
        <div class="speaker-pill">${q.speaker}</div>
        <div class="dlg-ja">${q.segments.map((s) => rubyHTML(s.base, s.ruby, s.mastered)).join("")}</div>
        ${state.npcReply ? `<div class="dlg-hint" style="border-color:var(--cyan);color:var(--cyan);background:rgba(0,240,255,0.1);">💬 ${state.npcReply}</div>` : ""}
        ${state.showHint ? `<div class="dlg-hint">💡 ${q.hint}</div>` : ""}
      </div>
      <div class="choice-col interactive">
        ${q.choices.map((c, idx) => `
          <button class="choice-btn" data-dlg-choice="${idx}">
            [${idx + 1}] ${c.jp}
            <span class="choice-sub">${c.sub}</span>
          </button>
        `).join("")}
        <button class="ctrl-chip" id="dlgSttBtn" style="padding:8px;">🎤 음성으로 대답하기 (STT)</button>
      </div>
    `;
    document.getElementById("switchQuestBtn").onclick = () => {
      sound.sfxClick();
      state.questIdx = (state.questIdx + 1) % DIALOGUE_QUESTS.length;
      state.showHint = false;
      state.npcReply = null;
      renderHUD();
    };
    document.getElementById("dlgSpeakBtn").onclick = () => sound.speakJa(q.speakJa);
    document.getElementById("droneHintBtn").onclick = () => {
      sound.sfxScan();
      state.showHint = !state.showHint;
      renderHUD();
    };
    document.querySelectorAll("[data-dlg-choice]").forEach((btn) => {
      btn.onclick = () => handleDialogueChoice(Number(btn.dataset.dlgChoice));
    });
    document.getElementById("dlgSttBtn").onclick = () => {
      sound.startSTT(
        (txt) => toast(`🎤 인식된 발화: "${txt}"`),
        (err) => toast(err)
      );
    };
  } else if (state.scene === 5) {
    const round = BOSS_PARRY_ROUNDS[state.bossRoundIdx];
    state.parryTimeLeft = 3.0;
    state.parryActive = true;
    metaEl.textContent = "시점: 로우앵글 대치 보스뷰 (FOV 62°) · 제한 시간 내 알맞은 반박/경어를 선택해 PERFECT PARRY를 발동하세요!";
    root.innerHTML = `
      ${statusHTML()}
      <div class="combat-top">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;margin-bottom:5px;">
          <span style="color:var(--crimson);">${round.bossName}</span>
          <span style="color:var(--gold);">STAGGER ${state.bossStagger}%</span>
        </div>
        <div class="bar-track" style="height:8px;margin-bottom:5px;"><div class="bar-fill red-fill" style="width:${state.bossHp}%"></div></div>
        <div class="bar-track" style="height:6px;"><div class="bar-fill gold-fill" style="width:${state.bossStagger}%"></div></div>
      </div>
      <button class="ctrl-chip interactive" id="bossRetryBtn" style="position:absolute;top:20px;right:24px;">↻ 패링 라운드 재시작</button>
      <div class="dlg-box interactive" style="border-color:rgba(255,42,85,0.65);">
        <div class="speaker-pill" style="border-color:var(--crimson);color:var(--crimson);background:rgba(255,42,85,0.16);">BOSS 言霊 ATTACK</div>
        <div class="dlg-ja">${round.segments.map((s) => rubyHTML(s.base, s.ruby)).join("")}</div>
        ${state.showHint ? `<div class="dlg-hint">💡 ${round.hint}</div>` : ""}
      </div>
      <div class="parry-timer-ring">
        <div style="font-size:10px;color:var(--muted);font-weight:800;">PARRY WINDOW</div>
        <div id="parryClock" style="font-size:26px;font-weight:900;color:var(--cyan);">3.0s</div>
      </div>
      <div class="choice-col interactive">
        ${round.choices.map((c, idx) => `
          <button class="choice-btn" data-parry="${idx}">
            [${idx + 1}] ${c.jp}
            <span class="choice-sub">${c.tag}</span>
          </button>
        `).join("")}
      </div>
    `;
    document.getElementById("bossRetryBtn").onclick = () => {
      state.bossRoundIdx = (state.bossRoundIdx + 1) % BOSS_PARRY_ROUNDS.length;
      state.showHint = false;
      renderHUD();
    };
    document.querySelectorAll("[data-parry]").forEach((btn) => {
      btn.onclick = () => handleBossParry(Number(btn.dataset.parry));
    });
    parryInterval = setInterval(() => {
      if (!state.parryActive || state.scene !== 5) return;
      state.parryTimeLeft = Math.max(0, +(state.parryTimeLeft - 0.1).toFixed(1));
      const clk = document.getElementById("parryClock");
      if (clk) clk.textContent = state.parryTimeLeft.toFixed(1) + "s";
      if (state.parryTimeLeft === 1.5 && !state.showHint) {
        // DDA auto-hint at 50% remaining time
        state.showHint = true;
        toast("🤖 DDA 자동 힌트 활성화 (+0.8초 연장)");
        state.parryTimeLeft += 0.8;
      }
      if (state.parryTimeLeft <= 0) {
        state.parryActive = false;
        clearInterval(parryInterval);
        sound.sfxError();
        toast("패링 시간 초과! 우측 상단 버튼으로 다시 도전하세요.");
      }
    }, 100);
  } else if (state.scene === 6) {
    metaEl.textContent = "시점: 1인칭 스마트폰 오버레이 (FOV 55°) · 수집한 단어 발음을 듣고 시부야 5개 구역 해방도를 확인하세요.";
    const libPct = overallLiberation();
    let phoneBody = "";
    if (state.phoneTab === "words") {
      phoneBody = state.codex.map((w) => `
        <div class="codex-item">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="background:var(--gold);color:#05070e;font-size:10px;font-weight:900;padding:2px 6px;border-radius:4px;">JLPT ${w.jlpt}</span>
            <button class="ctrl-chip" style="padding:2px 8px;font-size:11px;" data-speak="${w.kana.split("/")[0].trim()}。${w.exampleJa}">🔊 AUDIO</button>
          </div>
          <div style="font-size:18px;font-weight:900;margin-top:6px;">${rubyHTML(w.kanji, w.kana)}</div>
          <div style="font-size:12px;color:var(--muted);">${w.meaning}</div>
          <div style="font-size:11.5px;margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,255,255,0.1);">
            ${w.exampleJa}<br/><span style="color:var(--muted);">${w.exampleKo}</span>
          </div>
          <div style="color:var(--gold);font-size:12px;margin-top:4px;">${"★".repeat(w.mastery)}${"☆".repeat(5 - w.mastery)}</div>
        </div>
      `).join("");
    } else if (state.phoneTab === "grammar") {
      phoneBody = GRAMMAR_NOTES.map((g) => `
        <div class="codex-item">
          <div style="font-size:12.5px;font-weight:800;color:var(--cyan);">[${g.level}] ${g.title}</div>
          <div style="font-size:11.5px;color:var(--muted);margin-top:4px;line-height:1.45;">${g.desc}</div>
          <div style="font-size:12px;margin-top:6px;color:#fff;font-weight:700;">예: ${g.example}</div>
        </div>
      `).join("");
    } else if (state.phoneTab === "map") {
      phoneBody = state.zones.map((z) => `
        <div class="codex-item">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;">
            <span>${z.name}</span>
            <span style="color:${z.accent};">${z.progress}%</span>
          </div>
          <div style="font-size:11px;color:var(--muted);margin:3px 0 6px;">${z.level} · ${z.theme}</div>
          <div class="bar-track" style="height:6px;"><div class="bar-fill cyan-fill" style="width:${z.progress}%;background:${z.accent};"></div></div>
        </div>
      `).join("");
    } else {
      phoneBody = `
        <div class="codex-item">
          <div style="font-size:12px;font-weight:800;color:var(--pink);">MAIN: 시부야역 노이즈 진원지 해방</div>
          <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">시부야 5개 구역의 간판 해독 및 지하 던전 보스 회화 패링 완료</div>
        </div>
        <div class="codex-item">
          <div style="font-size:12px;font-weight:800;color:var(--cyan);">SUB: 센터가이 라멘집 &amp; 편의점 실전 회화</div>
          <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">시나리오 [4]에서 2종 생활 회화 미션 완료 시 보상 ¥5,000</div>
        </div>
      `;
    }

    root.innerHTML = `
      ${statusHTML()}
      <div class="phone-shell interactive">
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);">
          <span>23:42</span><span style="color:var(--cyan);font-weight:900;">KOTOBA CODEX</span><span>5G 94%</span>
        </div>
        <div class="phone-tabs">
          <button class="p-tab ${state.phoneTab === "words" ? "active" : ""}" data-ptab="words">단어장</button>
          <button class="p-tab ${state.phoneTab === "grammar" ? "active" : ""}" data-ptab="grammar">문법</button>
          <button class="p-tab ${state.phoneTab === "map" ? "active" : ""}" data-ptab="map">시부야 맵</button>
          <button class="p-tab ${state.phoneTab === "quest" ? "active" : ""}" data-ptab="quest">퀘스트</button>
        </div>
        <div class="phone-scroll">${phoneBody}</div>
        <div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.12);">
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:4px;">
            <span>시부야 전체 구역 해방도</span><span style="color:var(--cyan);font-weight:800;">${libPct}%</span>
          </div>
          <div class="bar-track" style="height:8px;"><div class="bar-fill cyan-fill" style="width:${libPct}%"></div></div>
        </div>
      </div>
    `;
    document.querySelectorAll("[data-ptab]").forEach((btn) => {
      btn.onclick = () => {
        sound.sfxClick();
        state.phoneTab = btn.dataset.ptab;
        renderHUD();
      };
    });
    document.querySelectorAll("[data-speak]").forEach((btn) => {
      btn.onclick = () => {
        sound.sfxClick();
        sound.speakJa(btn.dataset.speak);
      };
    });
  }
}

function handleSignAnswer(idx) {
  const s = state.activeSign;
  if (!s) return;
  if (idx === s.correct) {
    s.decoded = true;
    state.activeSign = null;
    state.yen += 1200;
    state.zones[0].progress = Math.min(100, state.zones[0].progress + 12);
    registerCodex(s.wordId, 1);
    sound.sfxScan();
    sound.speakJa(s.ruby);
    engine.triggerSlash(s.kanji, "#2ee59d", false);
    toast(`✨ 해독 성공! [${s.kanji} (${s.ruby})] — ${s.meaning} (+¥1,200)`);
  } else {
    sound.sfxError();
    toast("노이즈 간섭! 다시 읽어보세요.");
  }
  renderHUD();
}

function handleWheelStrike(idx) {
  const enc = COMBAT_ENCOUNTERS[state.encounterIdx];
  const opt = enc.wheelOptions[idx];
  sound.speakJa(opt.ruby);
  if (opt.isWeak) {
    state.enemyBroken = true;
    state.enemyHp = Math.max(0, state.enemyHp - 32);
    state.combo += 4;
    state.wrongStreak = 0;
    sound.sfxBreak();
    engine.triggerSlash(opt.kanji, "#00f0ff", true);
    toast(`⚡ 약점 브레이크! ${opt.kanji}(${opt.ruby})로 ${enc.coreKanji} 코어 파쇄!`);
  } else {
    state.enemyHp = Math.max(0, state.enemyHp - 8);
    state.combo += 1;
    state.wrongStreak += 1;
    sound.sfxSlash();
    engine.triggerSlash(opt.kanji, "#9d5cff", false);
    toast(`일반 타격 (${opt.kanji}) — ${enc.coreMeaning}에 강한 상성 한자를 찾아보세요!`);
  }
  if (state.enemyHp <= 0) {
    state.enemyHp = 100;
    state.enemyBroken = false;
    state.zones[2].progress = Math.min(100, state.zones[2].progress + 15);
    toast("🏆 모지바케 격파! 다음 개체가 출현합니다.");
  }
  renderHUD();
}

function triggerSentenceOugi() {
  const enc = COMBAT_ENCOUNTERS[state.encounterIdx];
  state.enemyHp = Math.max(0, state.enemyHp - 48);
  state.combo += 8;
  state.chainStep = 0;
  state.wrongStreak = 0;
  sound.sfxBreak();
  engine.triggerSlash("奥義", "#ffb800", true);
  if (state.enemyHp <= 0) {
    state.enemyHp = 100;
    state.enemyBroken = false;
  }
  renderHUD();
}

function handleChainTile(idx) {
  const enc = COMBAT_ENCOUNTERS[state.encounterIdx];
  if (idx === state.chainStep) {
    sound.sfxClick();
    state.chainStep += 1;
    state.combo += 1;
    if (state.chainStep >= enc.sentence.length) {
      sound.speakJa(enc.sentenceSpeak);
      toast(`🔥 문장 오의 발동! "${enc.sentenceKo}"`);
      triggerSentenceOugi();
      return;
    }
  } else {
    state.wrongStreak += 1;
    sound.sfxError();
    toast("어순이 다릅니다! 주어 → 조사 → 목적어 → 조사 → 동사 순서로 연결하세요.");
  }
  renderHUD();
}

function handleDialogueChoice(idx) {
  const q = DIALOGUE_QUESTS[state.questIdx];
  const ch = q.choices[idx];
  sound.speakJa(ch.speak);
  state.npcReply = ch.reply;
  if (ch.correct) {
    sound.sfxScan();
    state.yen += 2500;
    state.zones[1].progress = Math.min(100, state.zones[1].progress + 18);
    registerCodex(q.wordId, 1);
    toast(`✅ 실전 회화 성공! 도감 숙련도 상승 (+¥2,500)`);
  } else {
    sound.sfxError();
    state.showHint = true;
    toast("🤖 AI 드론 힌트가 활성화되었습니다. 문맥에 맞는 대답을 골라보세요!");
  }
  renderHUD();
}

function handleBossParry(idx) {
  const round = BOSS_PARRY_ROUNDS[state.bossRoundIdx];
  const ch = round.choices[idx];
  state.parryActive = false;
  clearInterval(parryInterval);
  sound.speakJa(ch.speak);

  if (ch.perfect) {
    sound.sfxParry();
    engine.triggerParryBurst(true);
    state.bossStagger = Math.min(100, state.bossStagger + 35);
    state.bossHp = Math.max(0, state.bossHp - 26);
    state.zones[4].progress = Math.min(100, state.zones[4].progress + 25);
    registerCodex(round.wordId, 2);
    toast(`⚡ PERFECT PARRY! [${ch.tag}] 보스 그로기 게이지 대폭 누적!`);
    if (state.bossHp <= 0) {
      state.bossHp = 100;
      state.bossStagger = 0;
      toast("🏆 시부야역 지하 보스 격파! 노이즈 진원지 정화 완료!");
    }
  } else {
    sound.sfxError();
    engine.triggerParryBurst(false);
    state.hp = Math.max(20, state.hp - 15);
    state.showHint = true;
    toast("💥 패링 실패! 상황에 맞는 경어·반박 대사를 선택하세요.");
  }
  renderHUD();
}

function switchScene(id) {
  sound.sfxClick();
  state.scene = id;
  state.activeSign = null;
  state.showHint = false;
  state.npcReply = null;
  engine.setScene(id);
  document.querySelectorAll(".sc-btn").forEach((b, i) => b.classList.toggle("active", i + 1 === id));
  renderHUD();
  resetIdleFade();
}

function bindGlobalEvents() {
  const canvas = document.getElementById("gameCanvas");

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * engine.width;
    const cy = ((e.clientY - rect.top) / rect.height) * engine.height;

    if (state.scene === 1) {
      for (const s of state.signs) {
        const dist = Math.hypot(s.x * engine.width - cx, s.y * engine.height - cy);
        if (dist < 48) {
          sound.sfxScan();
          state.activeSign = s;
          renderHUD();
          return;
        }
      }
    } else if (state.scene === 3) {
      const slot = PURGE_SLOTS.find((s) => s.key === state.purgeSlot) || PURGE_SLOTS[1];
      sound.sfxVoxel();
      engine.triggerVoxelBlast(cx, cy, slot.kanji, slot.color);
      state.purgeScore += slot.power * 220;
      state.purgeCombo += 1;
      state.purgePct = Math.min(100, state.purgePct + 8);
      if (state.purgePct >= 100) {
        state.zones[3].progress = Math.min(100, state.zones[3].progress + 25);
        registerCodex("w_hei", 1);
        toast("✨ 시부야역 봉인(閉) 정화 완료! 다음 웨이브 재구성");
        state.purgePct = 16;
      }
      renderHUD();
    }
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    engine.keys[k] = true;
    resetIdleFade();

    if (k >= "1" && k <= "6" && !state.activeSign) {
      if (state.scene === 3 && Number(k) <= 5) {
        state.purgeSlot = Number(k);
        sound.sfxClick();
        renderHUD();
        return;
      }
      switchScene(Number(k));
    } else if (k === "h") {
      toggleHudOff();
    } else if (k === "tab") {
      e.preventDefault();
      switchScene(state.scene === 6 ? 1 : 6);
    }
  });

  window.addEventListener("keyup", (e) => {
    engine.keys[e.key.toLowerCase()] = false;
  });

  // Top bar controls
  document.querySelectorAll("[data-furi]").forEach((btn) => {
    btn.onclick = () => {
      sound.sfxClick();
      state.furigana = btn.dataset.furi;
      document.body.className = "furi-" + state.furigana;
      document.querySelectorAll("[data-furi]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      toast(`스마트 후리가나: ${btn.textContent}`);
    };
  });

  document.getElementById("btnHudToggle").onclick = toggleHudOff;
  document.getElementById("btnAutoFade").onclick = (e) => {
    state.autoFade = !state.autoFade;
    e.currentTarget.classList.toggle("active", state.autoFade);
    resetIdleFade();
    toast(state.autoFade ? "GTA 6식 탐색 HUD 자동 숨김 ON" : "HUD 상시 표시 ON");
  };
  document.getElementById("btnMute").onclick = (e) => {
    sound.muted = !sound.muted;
    e.currentTarget.classList.toggle("active", sound.muted);
    e.currentTarget.textContent = sound.muted ? "🔇 음소거" : "🔊 사운드";
  };

  document.querySelectorAll(".sc-btn").forEach((btn) => {
    btn.onclick = () => switchScene(Number(btn.dataset.scene));
  });
}

function toggleHudOff() {
  state.hudHidden = !state.hudHidden;
  document.getElementById("hudRoot").classList.toggle("hud-off", state.hudHidden);
  document.getElementById("btnHudToggle").classList.toggle("active", state.hudHidden);
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  engine.update(dt);
  engine.render();
  requestAnimationFrame(loop);
}

function init() {
  const canvas = document.getElementById("gameCanvas");
  engine = new GameVisualEngine(canvas, null);
  engine.signs = state.signs;
  bindGlobalEvents();
  switchScene(1);
  requestAnimationFrame(loop);
}

// Expose for automated QA inspection
window.__KOTOBA_GAME__ = { state, switchScene, handleSignAnswer, handleWheelStrike, handleChainTile, handleDialogueChoice, handleBossParry };

init();

})();
