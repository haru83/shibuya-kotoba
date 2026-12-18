(function () {
  const Study = window.KotobaStudy;
  const Sound = window.KotobaSound;
  const ico = (name, cls) => (window.KotobaIcon ? window.KotobaIcon(name, cls) : '');

  function setGaugeRatio(el, pct) {
    if (!el) return;
    const clamped = Math.max(0, Math.min(1, (Number(pct) || 0) / 100));
    el.style.setProperty('--p', clamped.toFixed(4));
  }

  const phoneBody = document.getElementById('phone-body');
  const phoneProgFill = document.getElementById('phone-prog-fill');
  const phoneProgPct = document.getElementById('phone-prog-pct');
  const levelTestDialog = document.getElementById('level-test-dialog');
  const levelTestBody = document.getElementById('level-test-body');
  const encounterDialog = document.getElementById('encounter-dialog');
  const encounterTitle = document.getElementById('encounter-title');
  const encounterBody = document.getElementById('encounter-body');
  const mapDialog = document.getElementById('map-dialog');
  const mapDialogBody = document.getElementById('map-dialog-body');
  const titleShibaSlot = document.getElementById('title-shiba-slot');
  const titleProfileSummary = document.getElementById('title-profile-summary');

  let activePhoneTab = 'home';
  let activeLearnSub = 'vocab';
  let learnFilterCat = 'all';
  let learnQuery = '';
  let learnLimit = 25;
  let reviewFlipped = false;
  let onEncounterCloseCb = null;

  // --- Safari fallback for <dialog closedby="any"> (Modern Web Guidance) ---
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    });
  }

  function toast(msg) {
    if (window.KotobaGame && window.KotobaGame.showToast) window.KotobaGame.showToast(msg);
  }

  function applyRewardFeedback(res, msg) {
    if (window.KotobaGame && window.KotobaGame.handleStudyReward) {
      window.KotobaGame.handleStudyReward(res, msg);
    } else if (msg) {
      toast(msg);
    }
  }

  function updateTitleProfileCard() {
    if (!Study) return;
    const p = Study.profile;
    if (titleShibaSlot) titleShibaSlot.innerHTML = Study.renderShibaAvatarHtml(68, 'title-shiba');
    if (titleProfileSummary) {
      const due = Study.getDueReviews().length;
      titleProfileSummary.innerHTML = `<span>LV.${p.level} ${Study.escapeHtml(Study.getLevelTitle(p.level))}</span><span class="meta-sep"></span><span class="meta-chip">${ico('flame')} ${p.streakDays}일</span><span class="meta-chip">${ico('paw')} ${p.stamps}</span><span class="meta-chip">복습 ${due}</span>`;
    }
    document.body.classList.toggle('furigana-on', p.furiganaOn !== false);
    document.body.classList.toggle('pitch-on', p.pitchAccentOn !== false);
    const btnF = document.getElementById('btn-furigana');
    const btnP = document.getElementById('btn-pitch');
    if (btnF) btnF.classList.toggle('active', p.furiganaOn !== false);
    if (btnP) btnP.classList.toggle('active', p.pitchAccentOn !== false);
  }

  // --- ENCOUNTER DIALOG LIFECYCLE ---
  if (encounterDialog) {
    encounterDialog.addEventListener('close', () => {
      Sound.stopVoice();
      encounterDialog.returnValue = '';
      if (onEncounterCloseCb) {
        const cb = onEncounterCloseCb;
        onEncounterCloseCb = null;
        cb();
      }
    });
  }

  if (levelTestDialog) {
    levelTestDialog.addEventListener('close', () => {
      Sound.stopVoice();
      levelTestDialog.returnValue = '';
    });
  }

  if (mapDialog) {
    mapDialog.addEventListener('close', () => {
      mapDialog.returnValue = '';
    });
  }

  // =========================================================================
  // INTERACTIVE FULL SHIBUYA OSM MAP & 15-SHOP / 55-NPC GPS DIRECTORY (<dialog>)
  // =========================================================================
  function openFullMapModal() {
    if (!mapDialog || !window.ShibuyaNpcs) return;
    const npcsApi = window.ShibuyaNpcs;
    let filter = 'shops';
    let selectedNpc = null;
    let selectedShop = null;

    function render() {
      const player = window.KotobaGame ? window.KotobaGame.getState().player : { x: 0, z: 0 };
      const allNpcs = npcsApi.getAll();
      const allShops = npcsApi.getShops ? npcsApi.getShops() : [];
      const stats = npcsApi.refreshCompletionStates(Study);

      let selHtml = `<div class="map-legend"><span>${ico('home')} 가게 입구 (${allShops.length})</span><span><i class="legend-swatch swatch-keigo"></i> 경어 NPC</span><span><i class="legend-swatch swatch-anime"></i> 애니 NPC</span><span><i class="legend-swatch swatch-done"></i> 완료 (${stats.done}/${stats.total})</span><span><i class="legend-swatch swatch-me"></i> 나</span></div>`;
      if (selectedShop) {
        const members = allNpcs.filter((n) => n.shopId === selectedShop.id);
        const doneInShop = members.filter((n) => n.completed).length;
        selHtml = `
          <div class="map-selected-card">
            <div>
              <strong>${ico('door')} ${Study.escapeHtml(selectedShop.nameKo)} <small>${Study.escapeHtml(selectedShop.zone)}</small></strong>
              <div class="card-kr">${Study.escapeHtml(selectedShop.nameJa)} (실내 NPC ${members.length}명, ${doneInShop}/${members.length} 완료)</div>
              <div class="card-ex">${members.slice(0, 3).map((m) => Study.escapeHtml(m.name)).join(', ')}</div>
            </div>
            <div class="map-sel-actions">
              <button type="button" id="btn-map-shop-gps" class="tool-pill-btn active">${ico('compass')} 문 앞 GPS</button>
              <button type="button" id="btn-map-shop-enter" class="btn-claim-quest">${ico('door')} 바로 입장</button>
            </div>
          </div>
        `;
      } else if (selectedNpc) {
        const locTxt = selectedNpc.shopName ? `${ico('home')} ${Study.escapeHtml(selectedNpc.shopName)}` : Study.escapeHtml(selectedNpc.zone);
        selHtml = `
          <div class="map-selected-card">
            <div>
              <strong>${ico(selectedNpc.type === 'anime' ? 'film' : 'chat')} ${Study.escapeHtml(selectedNpc.name)} <small>${locTxt}</small></strong>
              <div class="card-kr">${Study.escapeHtml(selectedNpc.title)}</div>
              <div class="card-ex">「${Study.escapeHtml(selectedNpc.greeting)}…」</div>
            </div>
            <div class="map-sel-actions">
              <button type="button" id="btn-map-sel-gps" class="tool-pill-btn active">${ico('compass')} GPS 길안내</button>
              <button type="button" id="btn-map-sel-go" class="btn-claim-quest">${selectedNpc.shopId ? `${ico('door')} 입장 및 대화` : `${ico('bolt')} 이동 및 대화`}</button>
            </div>
          </div>
        `;
      }

      let listHtml = '';
      if (filter === 'shops' && allShops.length) {
        const sortedShops = allShops
          .map((s) => {
            const members = allNpcs.filter((n) => n.shopId === s.id);
            const doneCount = members.filter((n) => n.completed).length;
            return {
              ...s,
              members,
              doneCount,
              allDone: members.length > 0 && doneCount === members.length,
              dist: Math.round(Math.hypot(s.doorX - player.x, s.doorZ - player.z))
            };
          })
          .sort((a, b) => a.dist - b.dist);

        listHtml = sortedShops.map((s) => `
          <div class="map-npc-row ${s.allDone ? 'done' : ''}">
            <div class="map-npc-info">
              <strong>${s.allDone ? ico('check', 'ico-ok') : ico('door')} ${Study.escapeHtml(s.nameKo)} <small>(${s.doneCount}/${s.members.length}명, ${s.dist}m)</small></strong>
              <span>${Study.escapeHtml(s.nameJa)} — ${s.members.slice(0, 3).map((m) => Study.escapeHtml(m.name)).join(', ')}</span>
            </div>
            <div class="map-npc-btns">
              <button type="button" class="mini-pill-btn btn-shop-gps" data-sid="${s.id}" title="가게 문 앞 GPS" aria-label="가게 문 앞 GPS">${ico('compass')}</button>
              <button type="button" class="mini-pill-btn btn-shop-door" data-sid="${s.id}" title="가게 문 앞으로 이동" aria-label="가게 문 앞으로 이동">${ico('walk')}</button>
              <button type="button" class="mini-pill-btn btn-shop-enter" data-sid="${s.id}" title="가게 안으로 바로 입장" aria-label="가게 안으로 바로 입장">${ico('door')}</button>
            </div>
          </div>
        `).join('');
      } else {
        const filtered = allNpcs
          .map((n) => ({ ...n, dist: Math.round(Math.hypot(n.x - player.x, n.z - player.z)) }))
          .filter((n) => {
            if (filter === 'todo') return !n.completed;
            if (filter === 'keigo') return n.type === 'keigo';
            if (filter === 'anime') return n.type === 'anime';
            return true;
          })
          .sort((a, b) => a.dist - b.dist);

        listHtml = filtered.map((n) => `
          <div class="map-npc-row ${n.completed ? 'done' : ''}">
            <div class="map-npc-info">
              <strong>${n.completed ? ico('check', 'ico-ok') : ico(n.type === 'anime' ? 'film' : 'chat')} ${Study.escapeHtml(n.name)} <small>(${n.shopName ? Study.escapeHtml(n.shopName) : Study.escapeHtml(n.zone)}, ${n.dist}m)</small></strong>
              <span>${Study.escapeHtml(n.title)}</span>
            </div>
            <div class="map-npc-btns">
              <button type="button" class="mini-pill-btn btn-row-gps" data-nid="${n.id}" title="GPS 길안내" aria-label="GPS 길안내">${ico('compass')}</button>
              <button type="button" class="mini-pill-btn btn-row-go" data-nid="${n.id}" title="${n.shopId ? '가게 입장 및 대화' : '즉시 이동 후 대화'}" aria-label="${n.shopId ? '가게 입장 및 대화' : '즉시 이동 후 대화'}">${n.shopId ? ico('door') : ico('bolt')}</button>
            </div>
          </div>
        `).join('');
      }

      mapDialogBody.innerHTML = `
        <div class="map-canvas-wrap">
          <canvas id="full-shibuya-map" width="520" height="520"></canvas>
        </div>
        ${selHtml}
        <div class="sub-pill-bar">
          <button type="button" class="sub-pill map-flt ${filter === 'shops' ? 'active' : ''}" data-f="shops">${ico('home')} 가게 (${allShops.length})</button>
          <button type="button" class="sub-pill map-flt ${filter === 'all' ? 'active' : ''}" data-f="all">전체 NPC (${allNpcs.length})</button>
          <button type="button" class="sub-pill map-flt ${filter === 'todo' ? 'active' : ''}" data-f="todo">미완료 (${allNpcs.length - stats.done})</button>
          <button type="button" class="sub-pill map-flt ${filter === 'keigo' ? 'active' : ''}" data-f="keigo">${ico('mic')} 경어</button>
          <button type="button" class="sub-pill map-flt ${filter === 'anime' ? 'active' : ''}" data-f="anime">${ico('film')} 애니</button>
        </div>
        <div class="map-npc-list">${listHtml}</div>
      `;

      const canvas = mapDialogBody.querySelector('#full-shibuya-map');
      npcsApi.renderFullMapCanvas(canvas, player);
      canvas.addEventListener('click', (e) => {
        const hitShop = npcsApi.findShopAtMapClick ? npcsApi.findShopAtMapClick(canvas, e.clientX, e.clientY) : null;
        if (hitShop) {
          selectedShop = hitShop;
          selectedNpc = null;
          Sound.ui();
          render();
          return;
        }
        const hitNpc = npcsApi.findNpcAtMapClick(canvas, e.clientX, e.clientY);
        if (hitNpc) {
          selectedNpc = hitNpc;
          selectedShop = null;
          Sound.ui();
          render();
        }
      });

      if (selectedShop) {
        mapDialogBody.querySelector('#btn-map-shop-gps').addEventListener('click', () => {
          window.KotobaGame.setGpsShop(selectedShop);
          mapDialog.close();
        });
        mapDialogBody.querySelector('#btn-map-shop-enter').addEventListener('click', () => {
          const target = selectedShop;
          mapDialog.close();
          window.KotobaGame.enterShop(target);
        });
      } else if (selectedNpc) {
        mapDialogBody.querySelector('#btn-map-sel-gps').addEventListener('click', () => {
          window.KotobaGame.setGpsTarget(selectedNpc);
          mapDialog.close();
        });
        mapDialogBody.querySelector('#btn-map-sel-go').addEventListener('click', () => {
          const target = selectedNpc;
          mapDialog.close();
          window.KotobaGame.teleportToNpc(target, true);
        });
      }

      mapDialogBody.querySelectorAll('.map-flt').forEach((b) => {
        b.addEventListener('click', () => { filter = b.dataset.f; Sound.ui(); render(); });
      });

      mapDialogBody.querySelectorAll('.btn-shop-gps').forEach((b) => {
        b.addEventListener('click', () => {
          const s = allShops.find((x) => x.id === b.dataset.sid);
          if (s) { window.KotobaGame.setGpsShop(s); mapDialog.close(); }
        });
      });

      mapDialogBody.querySelectorAll('.btn-shop-door').forEach((b) => {
        b.addEventListener('click', () => {
          const s = allShops.find((x) => x.id === b.dataset.sid);
          if (s) { mapDialog.close(); window.KotobaGame.teleportToShopDoor(s); }
        });
      });

      mapDialogBody.querySelectorAll('.btn-shop-enter').forEach((b) => {
        b.addEventListener('click', () => {
          const s = allShops.find((x) => x.id === b.dataset.sid);
          if (s) { mapDialog.close(); window.KotobaGame.enterShop(s); }
        });
      });

      mapDialogBody.querySelectorAll('.btn-row-gps').forEach((b) => {
        b.addEventListener('click', () => {
          const npc = allNpcs.find((x) => x.id === b.dataset.nid);
          if (npc) {
            window.KotobaGame.setGpsTarget(npc);
            mapDialog.close();
          }
        });
      });

      mapDialogBody.querySelectorAll('.btn-row-go').forEach((b) => {
        b.addEventListener('click', () => {
          const npc = allNpcs.find((x) => x.id === b.dataset.nid);
          if (npc) {
            mapDialog.close();
            window.KotobaGame.teleportToNpc(npc, true);
          }
        });
      });
    }

    render();
    if (!mapDialog.open) mapDialog.showModal();
  }

  // =========================================================================
  // 1. MULTI-TURN FISH AUDIO KEIGO CONVERSATION MODAL
  // =========================================================================
  function openKeigoModal(lesson, onClose) {
    if (!lesson || !encounterDialog) return;
    onEncounterCloseCb = onClose || null;
    encounterTitle.innerHTML = `${ico('chat')} ${Study.escapeHtml(lesson.title)}`;

    const showPitch = Study.profile.pitchAccentOn;
    let showKr = false;
    let quizAnswered = false;
    let playingLine = -1;

    function render() {
      const seqItems = (lesson.dialogue || []).map((line, i) => ({
        text: line.text,
        audio: lesson.audioFiles ? lesson.audioFiles[i] : null
      }));
      const hasFishAudio = seqItems.some((x) => !!x.audio);

      const dialogueHtml = (lesson.dialogue || []).map((line, i) => {
        const isFirst = i % 2 === 0;
        const activeCls = playingLine === i ? ' speaking' : '';
        return `
          <div class="keigo-line ${isFirst ? 'left' : 'right'}${activeCls}" data-line-idx="${i}">
            <div class="k-line-head">
              <span class="k-speaker"><span class="speaker-tag ${isFirst ? 'a' : 'b'}">${isFirst ? 'A' : 'B'}</span> ${Study.escapeHtml(line.speaker)}</span>
              <button type="button" class="mini-pill-btn btn-play-line" data-idx="${i}" aria-label="대사 듣기">${ico('volume')}</button>
            </div>
            <div class="k-jp">${Study.buildRubyHtml(line.text, line.pronunciation, showPitch)}</div>
            ${showKr ? `<div class="k-kr">${Study.escapeHtml(line.translation)}</div>` : ''}
          </div>
        `;
      }).join('');

      const grammarHtml = (lesson.grammarPoints || []).map((g) => `
        <div class="enc-mini-card">
          <strong>${Study.escapeHtml(g.rule)}</strong>
          <p>${Study.escapeHtml(g.explanation)}</p>
        </div>
      `).join('');

      const vocabHtml = (lesson.vocab || []).map((v) => `
        <div class="enc-vocab-chip">
          <span><strong>${Study.escapeHtml(v.word)}</strong> ${v.reading ? `(${Study.escapeHtml(v.reading)})` : ''} — ${Study.escapeHtml(v.meaning)}</span>
          <button type="button" class="mini-pill-btn btn-add-srs" data-word="${Study.escapeHtml(v.word)}" data-reading="${Study.escapeHtml(v.reading || '')}" data-meaning="${Study.escapeHtml(v.meaning)}">+복습</button>
        </div>
      `).join('');

      const q = lesson.quiz && lesson.quiz[0];
      const quizHtml = q ? `
        <section class="enc-section">
          <h2 class="enc-sec-title">${ico('target')} 실전 확인 퀴즈</h2>
          <p class="enc-q-prompt">${Study.escapeHtml(q.question)}</p>
          <div class="enc-q-opts">
            ${q.options.map((opt, idx) => `
              <button type="button" class="enc-opt-btn" data-opt-idx="${idx}" ${quizAnswered ? 'disabled' : ''}>${Study.escapeHtml(opt)}</button>
            `).join('')}
          </div>
          <div id="keigo-quiz-result" class="enc-q-result" aria-live="polite"></div>
        </section>
      ` : '';

      encounterBody.innerHTML = `
        <div class="enc-toolbar">
          <span class="enc-badge">${hasFishAudio ? `${ico('mic')} Fish Audio 성우 음성` : `${ico('volume')} TTS 음성`}</span>
          <button type="button" id="btn-keigo-playall" class="tool-pill-btn">${ico('play')} 전체 듣기</button>
          <button type="button" id="btn-keigo-kr" class="tool-pill-btn ${showKr ? 'active' : ''}">한국어</button>
        </div>
        <div class="keigo-chat">${dialogueHtml}</div>
        <section class="enc-section">
          <h2 class="enc-sec-title">${ico('book')} 핵심 문법 & 어휘</h2>
          ${grammarHtml}
          <div class="enc-vocab-list">${vocabHtml}</div>
        </section>
        ${quizHtml}
      `;

      encounterBody.querySelector('#btn-keigo-playall').addEventListener('click', () => {
        Sound.playSequence(seqItems, (step) => {
          playingLine = step;
          encounterBody.querySelectorAll('.keigo-line').forEach((el) => {
            el.classList.toggle('speaking', Number(el.dataset.lineIdx) === step);
          });
        });
      });

      encounterBody.querySelector('#btn-keigo-kr').addEventListener('click', () => {
        showKr = !showKr;
        render();
      });

      encounterBody.querySelectorAll('.btn-play-line').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          const item = seqItems[i];
          if (item) Sound.playVoice(item.audio, item.text);
        });
      });

      encounterBody.querySelectorAll('.btn-add-srs').forEach((btn) => {
        btn.addEventListener('click', () => {
          const added = Study.registerWord({
            word: btn.dataset.word,
            reading: btn.dataset.reading,
            meaning: btn.dataset.meaning,
            exampleJa: lesson.dialogue && lesson.dialogue[0] ? lesson.dialogue[0].text : '',
            exampleKo: lesson.dialogue && lesson.dialogue[0] ? lesson.dialogue[0].translation : '',
            source: `경어 (${lesson.title})`
          });
          btn.textContent = added ? '✓ 등록됨' : '이미 있음';
          btn.disabled = true;
          Sound.ui();
        });
      });

      if (q) {
        encounterBody.querySelectorAll('.enc-opt-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const chosen = q.options[Number(btn.dataset.optIdx)];
            const ok = chosen === q.answer;
            const resEl = encounterBody.querySelector('#keigo-quiz-result');
            if (ok) {
              quizAnswered = true;
              btn.classList.add('correct');
              Sound.parryOk();
              // Auto-register lesson vocab into FSRS deck!
              (lesson.vocab || []).forEach((v) => Study.registerWord({
                word: v.word, reading: v.reading || '', meaning: v.meaning,
                exampleJa: lesson.dialogue && lesson.dialogue[0] ? lesson.dialogue[0].text : '',
                exampleKo: lesson.dialogue && lesson.dialogue[0] ? lesson.dialogue[0].translation : '',
                source: `경어 (${lesson.title})`
              }));
              Study.markCompleted('keigo', lesson.id);
              const r = Study.awardReward({ xp: 20, stamps: 2, yen: 2500, purified: 6, questType: 'LESSON' });
              if (resEl) {
                resEl.innerHTML = `<div class="res-ok">${ico('check')} 정답입니다! (+20 XP, 스탬프 +2, 단어 ${lesson.vocab ? lesson.vocab.length : 0}개 복습 덱 등록)</div>`;
              }
              applyRewardFeedback(r, `경어 「${lesson.title}」 완료! (+20 XP, 스탬프 +2)`);
              encounterBody.querySelectorAll('.enc-opt-btn').forEach((b) => { b.disabled = true; });
            } else {
              btn.classList.add('wrong');
              Sound.hit();
              if (resEl) resEl.innerHTML = `<div class="res-bad">${ico('x')} 아쉬워요! 대화를 다시 확인하고 골라보세요.</div>`;
            }
          });
        });
      }
    }

    render();
    if (!encounterDialog.open) encounterDialog.showModal();
    // Play first line automatically with real Fish Audio MP3
    if (lesson.dialogue && lesson.dialogue[0]) {
      Sound.playVoice(lesson.audioFiles ? lesson.audioFiles[0] : null, lesson.dialogue[0].text);
    }
  }

  // =========================================================================
  // 2. ANIME QUOTE ENCOUNTER MODAL (Gemini 3.1 Flash TTS .m4a!)
  // =========================================================================
  function openAnimeModal(quote, onClose) {
    if (!quote || !encounterDialog) return;
    onEncounterCloseCb = onClose || null;
    encounterTitle.innerHTML = `${ico('film')} ${Study.escapeHtml(quote.animeTitleKo)} <small>(${Study.escapeHtml(quote.characterKo)})</small>`;

    const showPitch = Study.profile.pitchAccentOn;
    let answered = false;

    const vocabHtml = (quote.vocabulary || []).map((v) => `
      <div class="enc-vocab-chip">
        <span><strong>${Study.escapeHtml(v.word)}</strong> (${Study.escapeHtml(v.reading)}) — ${Study.escapeHtml(v.meaning)} ${v.jlptLevel ? `<em class="mini-tag">${v.jlptLevel}</em>` : ''}</span>
      </div>
    `).join('');

    const grammarHtml = (quote.grammarPoints || []).map((g) => `
      <div class="enc-mini-card">
        <strong>${Study.escapeHtml(g.pattern)}</strong> — ${Study.escapeHtml(g.meaning)}
        <p>${Study.escapeHtml(g.explanation)}</p>
      </div>
    `).join('');

    encounterBody.innerHTML = `
      <div class="anime-quote-hero">
        <div class="anime-persona-tag">${Study.escapeHtml(quote.animeTitleJa)} / ${Study.escapeHtml(quote.tag)}</div>
        <div class="anime-line-jp">${Study.buildRubyHtml(quote.quoteJa, quote.quoteReading, showPitch)}</div>
        <div class="anime-line-kr">${Study.escapeHtml(quote.quoteKo)}</div>
        <p class="anime-context">${Study.escapeHtml(quote.sceneContext)}</p>
        <div class="enc-toolbar">
          <button type="button" id="btn-anime-voice" class="btn-primary-sm">${ico('mic')} 성우 연기 듣기</button>
          <button type="button" id="btn-anime-bm" class="tool-pill-btn ${Study.isBookmarked('quote', quote.id) ? 'active' : ''}">${ico('bookmark')} 북마크</button>
        </div>
      </div>

      <section class="enc-section">
        <h2 class="enc-sec-title">${ico('book')} 핵심 어휘 & 문법</h2>
        <div class="enc-vocab-list">${vocabHtml}</div>
        ${grammarHtml}
      </section>

      <section class="enc-section">
        <h2 class="enc-sec-title">${ico('bolt')} 명대사 확인 퀴즈</h2>
        <p class="enc-q-prompt">${Study.escapeHtml(quote.quiz.question)}</p>
        <div class="enc-q-opts">
          ${quote.quiz.options.map((opt, idx) => `<button type="button" class="enc-opt-btn" data-idx="${idx}">${Study.escapeHtml(opt)}</button>`).join('')}
        </div>
        <div id="anime-quiz-res" class="enc-q-result" aria-live="polite"></div>
      </section>
    `;

    encounterBody.querySelector('#btn-anime-voice').addEventListener('click', () => {
      Sound.playVoice(quote.audio, quote.quoteJa);
    });

    encounterBody.querySelector('#btn-anime-bm').addEventListener('click', (e) => {
      const saved = Study.toggleBookmark({
        type: 'quote', id: quote.id, title: quote.quoteJa, sub: quote.quoteKo,
        reading: quote.quoteReading, exampleJa: quote.quoteJa, audio: quote.audio
      });
      e.currentTarget.classList.toggle('active', saved);
      Sound.ui();
    });

    encounterBody.querySelectorAll('.enc-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        const idx = Number(btn.dataset.idx);
        const resEl = encounterBody.querySelector('#anime-quiz-res');
        if (idx === quote.quiz.correctIndex) {
          answered = true;
          btn.classList.add('correct');
          Sound.parryOk();
          (quote.vocabulary || []).forEach((v) => Study.registerWord({
            word: v.word, reading: v.reading, meaning: v.meaning,
            exampleJa: quote.quoteJa, exampleKo: quote.quoteKo,
            source: `애니 명대사 (${quote.animeTitleKo})`, audio: quote.audio
          }));
          Study.markCompleted('quotes', quote.id);
          const r = Study.awardReward({ xp: 18, stamps: 1, yen: 2000, purified: 5, questType: 'LESSON' });
          resEl.innerHTML = `<div class="res-ok">${ico('check')} 정답! ${Study.escapeHtml(quote.quiz.explanation)} (+18 XP, 스탬프 +1)</div>`;
          applyRewardFeedback(r, `${quote.animeTitleKo} 명대사 정복! (+18 XP)`);
          encounterBody.querySelectorAll('.enc-opt-btn').forEach((b) => { b.disabled = true; });
        } else {
          btn.classList.add('wrong');
          Sound.hit();
          resEl.innerHTML = `<div class="res-bad">${ico('x')} 오답! 다시 한번 도전해 보세요.</div>`;
        }
      });
    });

    if (!encounterDialog.open) encounterDialog.showModal();
    Sound.playVoice(quote.audio, quote.quoteJa);
  }

  // =========================================================================
  // 3. LEARNING DIARY READING MODAL (300 Diaries!)
  // =========================================================================
  function openDiaryModal(diary) {
    if (!diary || !encounterDialog) return;
    onEncounterCloseCb = null;
    encounterTitle.innerHTML = `${ico('book')} ${Study.escapeHtml(diary.title)} <small>(${Study.escapeHtml(diary.titleKo)})</small>`;

    const showPitch = Study.profile.pitchAccentOn;
    let showKr = false;
    let score = 0;
    const answeredSet = new Set();
    const plainJp = (diary.contentJp || []).map((s) => s.text).join('');

    function render() {
      const bodyHtml = Study.renderRubySegmentsHtml(diary.contentJp, showPitch);
      const quizHtml = (diary.quiz || []).map((q, qi) => `
        <div class="diary-q-block">
          <p class="enc-q-prompt">Q${qi + 1}. ${Study.escapeHtml(q.question)}</p>
          <div class="enc-q-opts">
            ${q.options.map((opt) => `<button type="button" class="enc-opt-btn diary-opt" data-qi="${qi}" data-opt="${Study.escapeHtml(opt)}" ${answeredSet.has(qi) ? 'disabled' : ''}>${Study.escapeHtml(opt)}</button>`).join('')}
          </div>
          <div id="dq-res-${qi}" class="enc-q-result" aria-live="polite"></div>
        </div>
      `).join('');

      encounterBody.innerHTML = `
        <div class="enc-toolbar">
          <span class="enc-badge">${Study.escapeHtml(diary.category)} / ${Study.escapeHtml(diary.level)}</span>
          <button type="button" id="btn-diary-tts" class="tool-pill-btn">${ico('volume')} 듣기</button>
          <button type="button" id="btn-diary-kr" class="tool-pill-btn ${showKr ? 'active' : ''}">한국어</button>
        </div>
        <article class="diary-article">
          <div class="diary-jp">${bodyHtml}</div>
          ${showKr ? `<div class="diary-kr">${Study.escapeHtml(diary.contentKo)}</div>` : ''}
        </article>
        <section class="enc-section">
          <h2 class="enc-sec-title">${ico('book')} 어휘 (${(diary.vocabulary || []).length})</h2>
          <div class="enc-vocab-list">
            ${(diary.vocabulary || []).map((v) => `<div class="enc-vocab-chip"><span><strong>${Study.escapeHtml(v.word)}</strong> (${Study.escapeHtml(v.reading || '')}) — ${Study.escapeHtml(v.meaning)}</span></div>`).join('')}
          </div>
        </section>
        <section class="enc-section">
          <h2 class="enc-sec-title">${ico('target')} 독해 확인 퀴즈</h2>
          ${quizHtml}
        </section>
      `;

      encounterBody.querySelector('#btn-diary-tts').addEventListener('click', () => Sound.speakJP(plainJp));
      encounterBody.querySelector('#btn-diary-kr').addEventListener('click', () => { showKr = !showKr; render(); });

      encounterBody.querySelectorAll('.diary-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          const qi = Number(btn.dataset.qi);
          if (answeredSet.has(qi)) return;
          const q = diary.quiz[qi];
          const ok = btn.dataset.opt === q.answer;
          const resEl = encounterBody.querySelector(`#dq-res-${qi}`);
          answeredSet.add(qi);
          if (ok) {
            score++;
            btn.classList.add('correct');
            Sound.parryOk();
            resEl.innerHTML = `<div class="res-ok">${ico('check')} 정답! ${Study.escapeHtml(q.explanation || '')}</div>`;
          } else {
            btn.classList.add('wrong');
            Sound.hit();
            resEl.innerHTML = `<div class="res-bad">${ico('x')} 정답: ${Study.escapeHtml(q.answer)} — ${Study.escapeHtml(q.explanation || '')}</div>`;
          }
          encounterBody.querySelectorAll(`.diary-opt[data-qi="${qi}"]`).forEach((b) => { b.disabled = true; });

          if (answeredSet.size === diary.quiz.length) {
            const passed = score >= Math.ceil(diary.quiz.length * 0.6);
            if (passed) {
              (diary.vocabulary || []).forEach((v) => Study.registerWord({
                word: v.word, reading: v.reading || '', meaning: v.meaning,
                exampleJa: plainJp.slice(0, 48), exampleKo: diary.titleKo, source: `학습 일기 (${diary.titleKo})`
              }));
              Study.markCompleted('diaries', diary.id);
              const r = Study.awardReward({ xp: 15 + (score === diary.quiz.length ? 5 : 0), stamps: 1, yen: 1500, purified: 4, questType: 'LESSON' });
              applyRewardFeedback(r, `일기 「${diary.titleKo}」 완료! (${score}/${diary.quiz.length})`);
            }
          }
        });
      });
    }

    render();
    if (!encounterDialog.open) encounterDialog.showModal();
  }

  // =========================================================================
  // 4. 1-MINUTE DIAGNOSTIC LEVEL TEST (<dialog>)
  // =========================================================================
  function openLevelTest() {
    if (!levelTestDialog || !Study) return;
    if (!Study.db.loaded) {
      toast('학습 데이터를 불러오는 중입니다. 잠시 후 다시 시도하세요!');
      return;
    }
    const questions = Study.generateLevelTest();
    let idx = 0;
    let score = 0;
    let locked = false;

    function renderStep() {
      if (idx >= questions.length) {
        const res = Study.gradeLevelTest(score, questions.length);
        Sound.levelUp();
        applyRewardFeedback(res.reward, `레벨 테스트 완료! 추천 난이도: ${res.jlpt}`);
        levelTestBody.innerHTML = `
          <div class="lt-result-card">
            <div class="lt-avatar">${Study.renderShibaAvatarHtml(96)}</div>
            <div class="lt-rank">${ico('trophy')} ${Study.escapeHtml(res.rank)}</div>
            <div class="lt-score">${res.score} / ${res.total} (${res.pct}%)</div>
            <p class="lt-comment">${Study.escapeHtml(res.comment)}</p>
            <div class="lt-reward-pill">보상: +${res.reward.xp} XP, ${ico('paw')} +${res.reward.stamps}, +¥${res.reward.yen.toLocaleString()}</div>
            <div class="lt-actions">
              <button type="button" id="btn-lt-play" class="btn-primary-sm">${ico('city')} 시부야로 출격하기</button>
              <button type="button" id="btn-lt-retry" class="tool-pill-btn">다시 테스트</button>
            </div>
          </div>
        `;
        levelTestBody.querySelector('#btn-lt-play').addEventListener('click', () => {
          levelTestDialog.close();
          if (window.KotobaGame && window.KotobaGame.getState().mode === 'title') {
            window.KotobaGame.startGame();
          }
        });
        levelTestBody.querySelector('#btn-lt-retry').addEventListener('click', () => openLevelTest());
        return;
      }

      const q = questions[idx];
      locked = false;
      levelTestBody.innerHTML = `
        <div class="lt-progress-row">
          <span class="enc-badge">${Study.escapeHtml(q.category)}</span>
          <span class="lt-step-num">${idx + 1} / ${questions.length}</span>
        </div>
        <div class="lt-bar-track"><div class="lt-bar-fill" style="--p:${((idx + 1) / questions.length).toFixed(4)}"></div></div>
        <div class="lt-prompt">${q.promptHtml}</div>
        ${q.sub ? `<div class="lt-sub">${Study.escapeHtml(q.sub)}</div>` : ''}
        <div class="enc-q-opts">
          ${q.options.map((opt, oi) => `<button type="button" class="enc-opt-btn lt-opt" data-oi="${oi}">${Study.escapeHtml(opt)}</button>`).join('')}
        </div>
        <div id="lt-exp" class="enc-q-result" aria-live="polite"></div>
      `;

      levelTestBody.querySelectorAll('.lt-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (locked) return;
          locked = true;
          const oi = Number(btn.dataset.oi);
          const ok = oi === q.answerIndex;
          if (ok) { score++; btn.classList.add('correct'); Sound.parryOk(); }
          else {
            btn.classList.add('wrong');
            const corrBtn = levelTestBody.querySelector(`.lt-opt[data-oi="${q.answerIndex}"]`);
            if (corrBtn) corrBtn.classList.add('correct');
            Sound.hit();
          }
          const expEl = levelTestBody.querySelector('#lt-exp');
          expEl.innerHTML = `
            <div class="${ok ? 'res-ok' : 'res-bad'}">${ok ? `${ico('check')} 정답!` : `${ico('x')} 오답!`} ${Study.escapeHtml(q.explanation)}</div>
            <button type="button" id="btn-lt-next" class="btn-primary-sm" style="margin-top:8px">${idx + 1 < questions.length ? `다음 문제 ${ico('chevron')}` : `${ico('trophy')} 결과 보기`}</button>
          `;
          expEl.querySelector('#btn-lt-next').addEventListener('click', () => {
            idx++;
            renderStep();
          });
        });
      });
    }

    renderStep();
    if (!levelTestDialog.open) levelTestDialog.showModal();
  }

  // =========================================================================
  // 5. KOTOBA OS 4.0 SMARTPHONE TABS
  // =========================================================================
  function renderPhoneTab(tab) {
    activePhoneTab = tab || 'home';
    document.querySelectorAll('.p-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === activePhoneTab));
    setGaugeRatio(phoneProgFill, Study.profile.purifiedPct);
    if (phoneProgPct) phoneProgPct.textContent = Study.profile.purifiedPct + '%';
    phoneBody.innerHTML = '';

    if (activePhoneTab === 'home') renderHomeTab();
    else if (activePhoneTab === 'review') renderReviewTab();
    else if (activePhoneTab === 'learn') renderLearnTab();
    else if (activePhoneTab === 'write') renderWriteTab();
    else if (activePhoneTab === 'shiba') renderShibaTab();
    else if (activePhoneTab === 'test') renderTestSettingsTab();
  }

  // --- TAB 1: HOME (Guided CTA + WOTD + Daily Quests + Fast Travel) ---
  function renderHomeTab() {
    const p = Study.profile;
    const rec = Study.getGuidedRecommendation();
    const wotd = Study.getWordOfTheDay();
    const quests = Study.getTodayQuests();

    const wotdHtml = wotd ? `
      <div class="phone-card wotd-card">
        <div class="phone-card-head">
          <span class="mini-tag gold">${ico('star')} 오늘의 단어</span>
          <button type="button" class="mini-pill-btn" id="btn-wotd-speak" aria-label="발음 듣기">${ico('volume')}</button>
        </div>
        <div class="card-jp" style="margin-top:4px">${Study.buildRubyHtml(wotd.word, wotd.reading, p.pitchAccentOn)}</div>
        <div class="card-kr">${Study.escapeHtml(wotd.meaning)}</div>
        <div class="card-ex">${Study.escapeHtml(wotd.exampleJa)} (${Study.escapeHtml(wotd.exampleKo)})</div>
        <button type="button" id="btn-wotd-srs" class="mini-pill-btn" style="margin-top:6px">+ FSRS 복습 덱에 추가</button>
      </div>
    ` : '';

    const questsHtml = quests.map((q) => `
      <div class="quest-row ${q.done ? 'done' : ''}">
        <div class="quest-info">
          <div class="quest-title">${ico(q.icon || 'target')} ${Study.escapeHtml(q.title)} <span class="quest-diff ${q.difficulty.toLowerCase()}">${q.difficulty}</span></div>
          <div class="quest-desc">${Study.escapeHtml(q.description)} (${q.current}/${q.requirement})</div>
        </div>
        ${q.claimed
          ? `<span class="quest-claimed">완료 ${ico('check')}</span>`
          : q.done
            ? `<button type="button" class="btn-claim-quest" data-qid="${q.id}">${ico('paw')} +${q.rewardStamps} 수령</button>`
            : `<span class="quest-rew">${ico('paw')} +${q.rewardStamps}</span>`
        }
      </div>
    `).join('');

    phoneBody.innerHTML = `
      <button type="button" id="btn-guided-cta" class="guided-hero-btn">
        <span class="guided-badge">${ico(rec.icon || 'bolt')} ${Study.escapeHtml(rec.badge)}</span>
        <strong class="guided-cta-row"><span>${Study.escapeHtml(rec.title)}</span>${ico('chevron')}</strong>
      </button>

      ${p.brokenStreak ? `
        <div class="phone-card repair-banner">
          <strong>${ico('flame')} ${p.brokenStreak.previousDays}일 스트릭 복구 퀘스트</strong>
          <p>오늘 단어 복습 ${p.brokenStreak.needed}개 완료 시 복구 (${p.brokenStreak.repairedCount}/${p.brokenStreak.needed})</p>
        </div>
      ` : ''}

      ${wotdHtml}

      <div class="phone-section-label">${ico('list')} 오늘의 일일 퀘스트</div>
      <div class="quest-list">${questsHtml}</div>

      <div class="phone-section-label">${ico('map')} 실제 시부야 오픈월드 & 선택 전투</div>
      <div class="travel-grid">
        <button type="button" class="travel-btn" data-travel="fullmap"><strong>${ico('map')} 시부야 실제 지도 · 55명 NPC GPS</strong><span>OSM 3D 시부야에서 원하는 성우 NPC 찾기 및 길안내</span></button>
        <button type="button" class="travel-btn" data-travel="world"><strong>${ico('city')} 스크램블 교차로 복귀</strong><span>자유 탐험 및 55명 개별 음성 NPC 대화</span></button>
        <button type="button" class="travel-btn" data-travel="combat"><strong>${ico('sword')} 모지바케 전투 소환 (선택)</strong><span>교차로에 속성 모지바케 소환해 카타나 액션 전투</span></button>
        <button type="button" class="travel-btn" data-travel="purge"><strong>${ico('ban')} 渋谷駅 [閉] 봉인 (1P 파괴)</strong><span>1인칭 3D 복셀 물리 파괴</span></button>
        <button type="button" class="travel-btn" data-travel="boss"><strong>${ico('flame')} METRO OVERLORD (보스전)</strong><span>탄막 회피 및 애니/경어 성우 패링 QTE</span></button>
      </div>
    `;

    phoneBody.querySelector('#btn-guided-cta').addEventListener('click', () => {
      if (rec.action === 'review') renderPhoneTab('review');
      else if (rec.action === 'level-test') { window.KotobaGame.closePhone(); openLevelTest(); }
      else if (rec.action === 'learn-keigo') { activeLearnSub = 'keigo'; renderPhoneTab('learn'); }
    });

    if (wotd) {
      phoneBody.querySelector('#btn-wotd-speak').addEventListener('click', () => Sound.speakJP(wotd.exampleJa || wotd.word));
      phoneBody.querySelector('#btn-wotd-srs').addEventListener('click', (e) => {
        Study.registerWord({
          word: wotd.word, reading: wotd.reading, meaning: wotd.meaning,
          exampleJa: wotd.exampleJa, exampleKo: wotd.exampleKo, source: '오늘의 단어'
        });
        e.currentTarget.textContent = '✓ 복습 덱 등록됨';
        e.currentTarget.disabled = true;
        Sound.reward();
      });
    }

    phoneBody.querySelectorAll('.btn-claim-quest').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = Study.claimQuestReward(btn.dataset.qid);
        if (res) {
          Sound.reward();
          applyRewardFeedback(res, `퀘스트 보상 수령! (+${res.xp} XP, 스탬프 +${res.stamps})`);
          renderHomeTab();
        }
      });
    });

    phoneBody.querySelectorAll('.travel-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dest = btn.dataset.travel;
        Sound.ui();
        window.KotobaGame.closePhone();
        if (dest === 'fullmap') openFullMapModal();
        else if (dest === 'world') window.KotobaGame.returnToWorld();
        else if (dest === 'combat') window.KotobaGame.startCombatArena();
        else if (dest === 'purge') window.KotobaGame.enterPurgeMode();
        else if (dest === 'boss') window.KotobaGame.enterBossMode();
        else window.KotobaGame.travelToInteractable(dest);
      });
    });
  }

  // --- TAB 2: FSRS-4.5 REVIEW QUEUE ---
  function renderReviewTab() {
    const due = Study.getDueReviews();
    const allCount = Study.getAllDeckWords().length;

    if (due.length === 0) {
      phoneBody.innerHTML = `
        <div class="phone-card empty-state">
          <div class="empty-ico">${ico('check')}</div>
          <strong>오늘 예정된 FSRS 복습 완료!</strong>
          <p>현재 내 복습 덱에 ${allCount}개 단어가 관리되고 있습니다. 시부야 간판을 해독하거나 경어/애니 레슨을 클리어하면 새 단어가 자동 등록됩니다.</p>
          <button type="button" id="btn-seed-more" class="btn-primary-sm" style="margin-top:10px">+ 추천 단어 5개 복습 덱에 추가</button>
        </div>
      `;
      phoneBody.querySelector('#btn-seed-more').addEventListener('click', () => {
        let added = 0;
        for (const w of Study.db.vocab) {
          if (added >= 5) break;
          if (!Study.profile.fsrsDeck[w.word]) {
            Study.registerWord({
              word: w.word, reading: w.reading, meaning: w.meaning,
              exampleJa: w.exampleJa, exampleKo: w.exampleKo, source: w.categoryLabel
            });
            added++;
          }
        }
        Sound.reward();
        toast(`새 단어 ${added}개가 FSRS 복습 덱에 추가되었습니다!`);
        renderReviewTab();
      });
      return;
    }

    const card = due[0];
    const previews = Study.getFSRSPreviewIntervals(card);
    const p = Study.profile;

    phoneBody.innerHTML = `
      <div class="review-meta-row">
        <span class="enc-badge">FSRS-4.5 기억 엔진</span>
        <span class="review-count">남은 복습: <strong>${due.length}</strong> / 전체 ${allCount}</span>
      </div>

      <div class="fsrs-card">
        <div class="fsrs-src"><span>${Study.escapeHtml(card.source || '시부야')}</span><span>S=${card.stability || 0}d / D=${card.difficulty || 5}</span></div>
        <div class="fsrs-word">${Study.buildRubyHtml(card.word, card.reading, p.pitchAccentOn)}</div>
        <button type="button" id="btn-fsrs-audio" class="mini-pill-btn">${ico('volume')} 발음 듣기</button>

        ${reviewFlipped ? `
          <div class="fsrs-answer">
            <div class="fsrs-reading">${Study.escapeHtml(card.reading)}</div>
            <div class="fsrs-meaning">${Study.escapeHtml(card.meaning)}</div>
            ${card.exampleJa ? `<div class="fsrs-ex">${Study.escapeHtml(card.exampleJa)}<br><span>${Study.escapeHtml(card.exampleKo || '')}</span></div>` : ''}
          </div>
          <div class="fsrs-rating-grid">
            <button type="button" class="fsrs-rate r1" data-r="1">다시<span>${previews[1]}</span></button>
            <button type="button" class="fsrs-rate r2" data-r="2">어려움<span>${previews[2]}</span></button>
            <button type="button" class="fsrs-rate r3" data-r="3">알맞음<span>${previews[3]}</span></button>
            <button type="button" class="fsrs-rate r4" data-r="4">쉬움<span>${previews[4]}</span></button>
          </div>
        ` : `
          <button type="button" id="btn-fsrs-flip" class="btn-primary-sm" style="margin-top:14px">${ico('eye')} 뜻 & 예문 확인하기</button>
        `}
      </div>
    `;

    phoneBody.querySelector('#btn-fsrs-audio').addEventListener('click', () => {
      Sound.playVoice(card.audio || null, card.exampleJa || card.reading || card.word);
    });

    if (!reviewFlipped) {
      phoneBody.querySelector('#btn-fsrs-flip').addEventListener('click', () => {
        reviewFlipped = true;
        Sound.ui();
        renderReviewTab();
      });
    } else {
      phoneBody.querySelectorAll('.fsrs-rate').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rating = Number(btn.dataset.r);
          const res = Study.submitReview(card.word, rating);
          reviewFlipped = false;
          if (res) {
            if (rating >= 3) Sound.parryOk(); else Sound.ui();
            applyRewardFeedback(res.reward, `복습 완료! 다음 복습: ${res.item.intervalDays}일 후 (+${res.reward.xp} XP)`);
          }
          renderReviewTab();
        });
      });
    }
  }

  // --- TAB 3: LEARN CODEX (812 Vocab, 100 Grammar, 100 Idioms, 300 Keigo, 32 Anime, 300 Diaries, Bookmarks) ---
  function renderLearnTab() {
    if (!Study.db.loaded) {
      phoneBody.innerHTML = `<div class="phone-card">학습 데이터베이스 로딩 중...</div>`;
      return;
    }

    const subs = [
      { id: 'vocab', label: `단어(${Study.db.vocab.length})` },
      { id: 'grammar', label: `문법(${Study.db.grammar.length})` },
      { id: 'idioms', label: `관용구(${Study.db.idioms.length})` },
      { id: 'keigo', label: `경어(${Study.db.keigo.length})` },
      { id: 'anime', label: `애니(${Study.db.animeQuotes.length})` },
      { id: 'diaries', label: `일기(${Study.db.diaries.length})` },
      { id: 'bookmarks', label: `${ico('bookmark')} (${Study.profile.bookmarks.length})` }
    ];

    const subBar = `<div class="sub-pill-bar">${subs.map((s) => `<button type="button" class="sub-pill ${activeLearnSub === s.id ? 'active' : ''}" data-sub="${s.id}">${s.label}</button>`).join('')}</div>`;
    const searchBar = activeLearnSub !== 'bookmarks' ? `
      <search>
        <form class="learn-search-form" id="learn-search-form">
          <label for="learn-search-input" class="visually-hidden">학습 항목 검색</label>
          <input id="learn-search-input" name="q" type="search" class="jp-input sm" placeholder="일본어/한국어 검색..." value="${Study.escapeHtml(learnQuery)}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
        </form>
      </search>
    ` : '';

    const p = Study.profile;
    const qLower = learnQuery.trim().toLowerCase();
    let listHtml = '';
    let totalMatched = 0;

    if (activeLearnSub === 'vocab') {
      const catBar = `<div class="cat-chip-bar">${Study.db.vocabCategories.map((c) => `<button type="button" class="cat-chip ${learnFilterCat === c.id ? 'active' : ''}" data-cat="${c.id}">${Study.escapeHtml(c.label)}</button>`).join('')}</div>`;
      const filtered = Study.db.vocab.filter((w) => {
        if (learnFilterCat !== 'all' && w.category !== learnFilterCat) return false;
        if (qLower && !(w.word.toLowerCase().includes(qLower) || w.reading.toLowerCase().includes(qLower) || w.meaning.toLowerCase().includes(qLower))) return false;
        return true;
      });
      totalMatched = filtered.length;
      listHtml = catBar + filtered.slice(0, learnLimit).map((w) => {
        const bm = Study.isBookmarked('vocab', w.id);
        return `
          <div class="phone-card">
            <div class="phone-card-head">
              <span class="card-jp">${Study.buildRubyHtml(w.word, w.reading, p.pitchAccentOn)}</span>
              <div class="card-actions">
                <button type="button" class="mini-pill-btn btn-say" data-text="${Study.escapeHtml(w.exampleJa || w.word)}" aria-label="발음 듣기">${ico('volume')}</button>
                <button type="button" class="mini-pill-btn btn-srs-quick" data-wid="${w.id}">+복습</button>
                <button type="button" class="mini-pill-btn btn-bm ${bm ? 'active' : ''}" data-type="vocab" data-id="${w.id}" data-title="${Study.escapeHtml(w.word)}" data-sub="${Study.escapeHtml(w.meaning)}" data-ex="${Study.escapeHtml(w.exampleJa)}" aria-label="북마크 토글">${ico('bookmark')}</button>
              </div>
            </div>
            <div class="card-kr">${Study.escapeHtml(w.meaning)} <small class="card-cat-tag">${Study.escapeHtml(w.categoryLabel)}</small></div>
            <div class="card-ex">${Study.escapeHtml(w.exampleJa)}<br>${Study.escapeHtml(w.exampleKo)}</div>
          </div>
        `;
      }).join('');
    } else if (activeLearnSub === 'grammar') {
      const filtered = Study.db.grammar.filter((g) => !qLower || g.title.toLowerCase().includes(qLower) || g.summary.toLowerCase().includes(qLower));
      totalMatched = filtered.length;
      listHtml = filtered.slice(0, learnLimit).map((g) => `
        <div class="phone-card">
          <div class="phone-card-head">
            <span class="card-jp">${Study.escapeHtml(g.title)}</span>
            <span class="jlpt-tag">${g.level}</span>
          </div>
          <div class="card-kr">${Study.escapeHtml(g.summary)}</div>
          <div class="card-ex">${Study.escapeHtml(g.coreDifference)}</div>
          ${g.comparisonPoints && g.comparisonPoints[0] ? `<div class="card-ex card-ex-strong">${Study.parseMonoRubyHtml(g.comparisonPoints[0].exampleJa, p.pitchAccentOn)}</div>` : ''}
        </div>
      `).join('');
    } else if (activeLearnSub === 'idioms') {
      const filtered = Study.db.idioms.filter((i) => !qLower || i.idiom.includes(qLower) || i.actualMeaning.toLowerCase().includes(qLower));
      totalMatched = filtered.length;
      listHtml = filtered.slice(0, learnLimit).map((i) => `
        <div class="phone-card">
          <div class="phone-card-head">
            <span class="card-jp">${Study.buildRubyHtml(i.idiom, i.reading, p.pitchAccentOn)}</span>
            <button type="button" class="mini-pill-btn btn-say" data-text="${Study.escapeHtml(i.exampleJa || i.idiom)}" aria-label="발음 듣기">${ico('volume')}</button>
          </div>
          <div class="card-kr">${Study.escapeHtml(i.actualMeaning)} <small class="card-muted-note">(직역: ${Study.escapeHtml(i.literalMeaning)})</small></div>
          <div class="card-ex">${Study.escapeHtml(i.exampleJa)} — ${Study.escapeHtml(i.exampleKo)}</div>
        </div>
      `).join('');
    } else if (activeLearnSub === 'keigo') {
      const filtered = Study.db.keigo.filter((l) => !qLower || l.title.toLowerCase().includes(qLower) || l.category.includes(qLower));
      totalMatched = filtered.length;
      listHtml = filtered.slice(0, learnLimit).map((l) => {
        const done = p.completed.keigo.includes(l.id);
        return `
          <button type="button" class="travel-btn btn-open-keigo" data-kid="${l.id}">
            <strong>${ico('chat')} ${Study.escapeHtml(l.title)} ${l.audioFiles ? ico('mic', 'ico-accent') : ''} ${done ? ico('check', 'ico-ok') : ''}</strong>
            <span>Lv.${l.level} / ${l.category} / 대화 ${(l.dialogue || []).length}문장</span>
          </button>
        `;
      }).join('');
    } else if (activeLearnSub === 'anime') {
      const filtered = Study.db.animeQuotes.filter((a) => !qLower || a.quoteJa.includes(qLower) || a.quoteKo.includes(qLower) || a.animeTitleKo.includes(qLower));
      totalMatched = filtered.length;
      listHtml = filtered.slice(0, learnLimit).map((a) => {
        const done = p.completed.quotes.includes(a.id);
        return `
          <button type="button" class="travel-btn btn-open-anime" data-aid="${a.id}">
            <strong>${ico('film')} [${Study.escapeHtml(a.animeTitleKo)}] ${Study.escapeHtml(a.quoteJa)} ${done ? ico('check', 'ico-ok') : ''}</strong>
            <span>${Study.escapeHtml(a.quoteKo)} (${ico('mic')} 성우 연기)</span>
          </button>
        `;
      }).join('');
    } else if (activeLearnSub === 'diaries') {
      const filtered = Study.db.diaries.filter((d) => !qLower || d.title.includes(qLower) || d.titleKo.toLowerCase().includes(qLower) || d.category.includes(qLower));
      totalMatched = filtered.length;
      listHtml = filtered.slice(0, learnLimit).map((d) => {
        const done = p.completed.diaries.includes(d.id);
        return `
          <button type="button" class="travel-btn btn-open-diary" data-did="${d.id}">
            <strong>${ico('book')} ${Study.escapeHtml(d.title)} (${Study.escapeHtml(d.titleKo)}) ${done ? ico('check', 'ico-ok') : ''}</strong>
            <span>${Study.escapeHtml(d.category)} / ${Study.escapeHtml(d.level)} / 퀴즈 ${(d.quiz || []).length}문제</span>
          </button>
        `;
      }).join('');
    } else if (activeLearnSub === 'bookmarks') {
      totalMatched = p.bookmarks.length;
      listHtml = p.bookmarks.length ? p.bookmarks.map((b) => `
        <div class="phone-card">
          <div class="phone-card-head">
            <span class="card-jp">${Study.escapeHtml(b.title)}</span>
            <button type="button" class="mini-pill-btn btn-say" data-text="${Study.escapeHtml(b.exampleJa || b.title)}" data-audio="${Study.escapeHtml(b.audio || '')}" aria-label="발음 듣기">${ico('volume')}</button>
          </div>
          <div class="card-kr">${Study.escapeHtml(b.sub)}</div>
          ${b.exampleJa ? `<div class="card-ex">${Study.escapeHtml(b.exampleJa)}</div>` : ''}
        </div>
      `).join('') : `<div class="phone-card">${ico('bookmark')} 북마크한 항목이 아직 없습니다. 단어와 애니 명대사에서 북마크 버튼을 눌러 저장해 보세요.</div>`;
    }

    const moreBtn = totalMatched > learnLimit ? `<button type="button" id="btn-learn-more" class="tool-pill-btn" style="width:100%">더 보기 (${learnLimit} / ${totalMatched})</button>` : '';

    phoneBody.innerHTML = subBar + searchBar + listHtml + moreBtn;

    phoneBody.querySelectorAll('.sub-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLearnSub = btn.dataset.sub;
        learnFilterCat = 'all';
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    phoneBody.querySelectorAll('.cat-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        learnFilterCat = btn.dataset.cat;
        learnLimit = 25;
        Sound.ui();
        renderLearnTab();
      });
    });

    const sInput = phoneBody.querySelector('#learn-search-input');
    const sForm = phoneBody.querySelector('#learn-search-form');
    if (sForm) sForm.addEventListener('submit', (e) => { e.preventDefault(); learnQuery = sInput.value; learnLimit = 25; renderLearnTab(); });
    if (sInput) {
      let timer = null;
      sInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          learnQuery = sInput.value;
          learnLimit = 25;
          renderLearnTab();
          const nextEl = phoneBody.querySelector('#learn-search-input');
          if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(nextEl.value.length, nextEl.value.length); }
        }, 220);
      });
    }

    phoneBody.querySelectorAll('.btn-say').forEach((btn) => {
      btn.addEventListener('click', () => Sound.playVoice(btn.dataset.audio || null, btn.dataset.text));
    });

    phoneBody.querySelectorAll('.btn-srs-quick').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = Study.db.vocab.find((x) => x.id === btn.dataset.wid);
        if (!w) return;
        const added = Study.registerWord({
          word: w.word, reading: w.reading, meaning: w.meaning,
          exampleJa: w.exampleJa, exampleKo: w.exampleKo, source: w.categoryLabel
        });
        btn.textContent = added ? '✓' : '있음';
        btn.disabled = true;
        Sound.ui();
      });
    });

    phoneBody.querySelectorAll('.btn-bm').forEach((btn) => {
      btn.addEventListener('click', () => {
        const saved = Study.toggleBookmark({
          type: btn.dataset.type, id: btn.dataset.id, title: btn.dataset.title,
          sub: btn.dataset.sub, exampleJa: btn.dataset.ex
        });
        btn.classList.toggle('active', saved);
        Sound.ui();
      });
    });

    phoneBody.querySelectorAll('.btn-open-keigo').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lesson = Study.db.keigo.find((x) => x.id === btn.dataset.kid);
        if (lesson) openKeigoModal(lesson);
      });
    });

    phoneBody.querySelectorAll('.btn-open-anime').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = Study.db.animeQuotes.find((x) => x.id === btn.dataset.aid);
        if (q) openAnimeModal(q);
      });
    });

    phoneBody.querySelectorAll('.btn-open-diary').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = Study.db.diaries.find((x) => x.id === btn.dataset.did);
        if (d) openDiaryModal(d);
      });
    });

    const moreEl = phoneBody.querySelector('#btn-learn-more');
    if (moreEl) moreEl.addEventListener('click', () => { learnLimit += 30; renderLearnTab(); });
  }

  // --- TAB 4: OFFLINE JAPANESE WRITING & GRAMMAR TUTOR ---
  function renderWriteTab() {
    const prompts = [
      '오늘 시부야에서 먹은 음식이나 간 곳을 써보세요',
      '최근에 재미있게 본 애니메이션이나 취미를 소개해 보세요',
      '내일 하고 싶은 일을 일본어로 적어보세요',
      '좋아하는 일본 음식과 이유를 써보세요'
    ];
    const todayPrompt = prompts[new Date().getDate() % prompts.length];
    const historyHtml = (Study.profile.writings || []).slice(0, 6).map((w) => `
      <div class="phone-card">
        <div class="phone-card-head">
          <span class="mini-tag gold">${w.score}점</span>
          <small style="color:#94a3b8">${new Date(w.createdAt).toLocaleDateString('ko-KR')}</small>
        </div>
        <div class="card-jp" style="font-size:13px;margin-top:4px">${Study.escapeHtml(w.improved || w.original)}</div>
      </div>
    `).join('');

    phoneBody.innerHTML = `
      <div class="phone-card">
        <div class="mini-tag" style="margin-bottom:6px">${ico('pen')} 일본어 한 줄 일기 & 오프라인 문법 첨삭</div>
        <p class="write-prompt-txt">주제: ${Study.escapeHtml(todayPrompt)}</p>
        <form id="diary-write-form" class="write-form">
          <label for="diary-write-area" class="visually-hidden">일본어 일기 입력</label>
          <textarea id="diary-write-area" name="jp_diary" class="jp-input jp-textarea" rows="3" placeholder="예: 今日渋谷でラーメンを食べました。とても美味しかったです！" enterkeyhint="done" required></textarea>
          <div class="write-hint">한글 입력은 자동 차단되며, 로마지/일본어 입력을 지원합니다.</div>
          <button type="submit" class="btn-primary-sm">${ico('search')} 문법 첨삭 및 보상 받기 (+15 XP, 스탬프 +2)</button>
        </form>
        <div id="diary-review-out" aria-live="polite" style="margin-top:10px"></div>
      </div>
      ${historyHtml ? `<div class="phone-section-label">${ico('book')} 최근 작문 기록</div>${historyHtml}` : ''}
    `;

    const area = phoneBody.querySelector('#diary-write-area');
    const form = phoneBody.querySelector('#diary-write-form');
    const out = phoneBody.querySelector('#diary-review-out');

    area.addEventListener('input', () => {
      const filtered = Study.filterRomajiInput(area.value);
      if (filtered !== area.value) area.value = filtered;
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const { review, reward } = Study.saveWritingEntry(todayPrompt, area.value);
      if (!review.valid) {
        Sound.hit();
        out.innerHTML = `<div class="res-bad">${Study.escapeHtml(review.overallComment)}</div>`;
        return;
      }
      Sound.parryOk();
      applyRewardFeedback(reward, `일본어 작문 ${review.overallScore}점! (+${reward.xp} XP, 스탬프 +${reward.stamps})`);
      const issuesHtml = review.reviews.map((r) => `
        <div class="tutor-diff">
          <div class="diff-orig">원문: ${Study.escapeHtml(r.original)}</div>
          <div class="diff-imp">개선: ${Study.escapeHtml(r.improved)}</div>
          <ul>${r.issues.map((i) => `<li>${Study.escapeHtml(i)}</li>`).join('')}</ul>
        </div>
      `).join('');

      out.innerHTML = `
        <div class="res-ok">
          <strong>종합 점수: ${review.overallScore}점</strong> — ${Study.escapeHtml(review.overallComment)}
        </div>
        ${issuesHtml}
        ${review.reviews.length ? `<button type="button" id="btn-apply-imp" class="tool-pill-btn" style="margin-top:6px">${ico('check')} 개선안 적용 및 듣기</button>` : `<button type="button" id="btn-read-imp" class="tool-pill-btn" style="margin-top:6px">${ico('volume')} 내 문장 듣기</button>`}
      `;
      const applyBtn = out.querySelector('#btn-apply-imp');
      if (applyBtn) {
        applyBtn.addEventListener('click', () => {
          area.value = review.improvedText;
          Sound.speakJP(review.improvedText);
        });
      }
      const readBtn = out.querySelector('#btn-read-imp');
      if (readBtn) readBtn.addEventListener('click', () => Sound.speakJP(review.improvedText));
    });
  }

  // --- TAB 5: DOG MASCOT SELECTOR (4 BREEDS) & 20-ITEM COSTUME SHOP ---
  function renderShibaTab() {
    const p = Study.profile;
    const activeChar = Study.getActiveCharacter ? Study.getActiveCharacter() : { id: 'shiba', name: '시바견' };
    const activeId = p.wardrobe.activeItemId || Object.values(p.wardrobe.equipped || {}).find(Boolean) || null;

    const charCardsHtml = (Study.CHARACTERS || []).map((c) => {
      const isSelected = activeChar.id === c.id;
      return `
        <button type="button" class="char-pick-card ${isSelected ? 'active' : ''}" data-cid="${c.id}">
          ${isSelected ? '<span class="char-pick-badge">선택됨</span>' : ''}
          <img src="${c.base}" alt="${Study.escapeHtml(c.name)}" class="char-pick-img">
          <strong>${Study.escapeHtml(c.name)}</strong>
          <span>${Study.escapeHtml(c.description)}</span>
        </button>
      `;
    }).join('');

    const itemsHtml = Study.db.wardrobe.map((it) => {
      const owned = p.wardrobe.owned.includes(it.id);
      const equipped = activeId === it.id;
      const locked = p.level < it.requiredLevel && !owned;
      const thumbSrc = Study.getItemMascotSrc ? Study.getItemMascotSrc(it.id, activeChar.id) : it.mascot;
      return `
        <div class="shop-item ${equipped ? 'equipped' : ''} ${it.isRare ? 'rare' : ''}">
          <div class="shop-item-top">
            <img src="${thumbSrc}" alt="${Study.escapeHtml(it.name)}" class="shop-thumb" style="width:38px;height:38px;object-fit:contain;border-radius:8px;background:rgba(255,255,255,0.08);flex-shrink:0;">
            <div class="shop-meta">
              <strong>${Study.escapeHtml(it.name)} ${it.isRare ? ico('star', 'ico-gold') : ''}</strong>
              <span>Lv.${it.requiredLevel} / ${it.slot}</span>
            </div>
          </div>
          ${owned
            ? `<button type="button" class="shop-btn ${equipped ? 'unequip' : 'equip'}" data-action="equip" data-id="${it.id}">${equipped ? `착용 중 ${ico('check')}` : '착용하기'}</button>`
            : locked
              ? `<button type="button" class="shop-btn locked" disabled>LV.${it.requiredLevel} 해금</button>`
              : `<div class="shop-buy-row">
                  <button type="button" class="shop-btn buy" data-action="buy-stamp" data-id="${it.id}">${ico('paw')} ${it.stampCost}</button>
                  <button type="button" class="shop-btn buy-yen" data-action="buy-yen" data-id="${it.id}">¥${(it.yenCost / 1000)}k</button>
                </div>`
          }
        </div>
      `;
    }).join('');

    phoneBody.innerHTML = `
      <div class="shiba-stage">
        <div id="shiba-preview-box">${Study.renderShibaAvatarHtml(112, 'bounce-in')}</div>
        <div class="shiba-stage-info">
          <strong>${ico('dog')} ${Study.escapeHtml(activeChar.name)} (LV.${p.level})</strong>
          <span>${Study.escapeHtml(Study.getLevelTitle(p.level))}</span>
          <span>보유: ${ico('paw')} ${p.stamps} / ¥${p.yen.toLocaleString()}</span>
          <span>${ico('snowflake')} 스트릭 보호권: ${p.streakFreezes}개</span>
          <button type="button" id="btn-buy-freeze" class="mini-pill-btn" style="margin-top:4px">${ico('snowflake')} 보호권 구매 (${ico('paw')} 3)</button>
        </div>
      </div>
      <div class="phone-section-label">${ico('paw')} 마스코트 강아지 선택 (4종)</div>
      <div class="char-pick-grid">${charCardsHtml}</div>
      <div class="phone-section-label">${ico('bag')} ${Study.escapeHtml(activeChar.name)} 코스튬 상점 (${p.wardrobe.owned.length}/${Study.db.wardrobe.length})</div>
      <div class="shop-grid">${itemsHtml}</div>
    `;

    phoneBody.querySelectorAll('.char-pick-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.cid;
        if (cid === activeChar.id) return;
        if (Study.setActiveCharacter && Study.setActiveCharacter(cid)) {
          const picked = Study.getActiveCharacter();
          Sound.reward();
          toast(`마스코트가 ${picked.name}(으)로 변경되었습니다!`);
          renderShibaTab();
        }
      });
    });

    phoneBody.querySelector('#btn-buy-freeze').addEventListener('click', () => {
      const res = Study.buyStreakFreeze();
      if (res.ok) Sound.reward(); else Sound.hit();
      toast(res.msg);
      renderShibaTab();
    });

    phoneBody.querySelectorAll('.shop-btn[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.action;
        const id = btn.dataset.id;
        if (act === 'equip') {
          Study.toggleEquipItem(id);
          Sound.ui();
          renderShibaTab();
        } else {
          const res = Study.buyWardrobeItem(id, act === 'buy-yen' ? 'yen' : 'stamp');
          if (res.ok) Sound.levelUp(); else Sound.hit();
          toast(res.msg);
          renderShibaTab();
        }
      });
    });
  }

  // --- TAB 6: LEVEL TEST & SETTINGS ---
  function renderTestSettingsTab() {
    const p = Study.profile;
    const lt = p.levelTestResult;
    phoneBody.innerHTML = `
      <div class="phone-card">
        <strong>${ico('bolt')} 1분 일본어 실전 감각 테스트</strong>
        <p class="card-ex" style="margin:6px 0 10px">경어·헷갈리는 문법·관용구·주제 단어 10문제로 내 실력을 진단하고 시부야 난이도를 맞춤 설정합니다.</p>
        ${lt ? `<div class="lt-saved-badge">최근 결과: ${Study.escapeHtml(lt.rank)} (${lt.score}/${lt.total})</div>` : ''}
        <button type="button" id="btn-phone-leveltest" class="btn-primary-sm" style="margin-top:8px">${ico('bolt')} 지금 테스트 시작</button>
      </div>

      <div class="phone-card">
        <strong>${ico('target')} 목표 JLPT 난이도</strong>
        <div class="jlpt-select-row">
          ${['N5', 'N4', 'N3', 'N2'].map((lv) => `<button type="button" class="tool-pill-btn jlpt-opt ${p.jlptLevel === lv ? 'active' : ''}" data-lv="${lv}">${lv}</button>`).join('')}
        </div>
      </div>

      <div class="phone-card">
        <strong>${ico('chart')} 내 시부야 학습 통계</strong>
        <div class="stats-grid">
          <div><span>누적 XP</span><strong>${p.xp}</strong></div>
          <div><span>연속 학습</span><strong>${ico('flame')} ${p.streakDays}일</strong></div>
          <div><span>복습 덱</span><strong>${Study.getAllDeckWords().length}단어</strong></div>
          <div><span>완료 경어</span><strong>${p.completed.keigo.length} / 300</strong></div>
          <div><span>완료 일기</span><strong>${p.completed.diaries.length} / 300</strong></div>
          <div><span>완료 애니</span><strong>${p.completed.quotes.length} / 32</strong></div>
        </div>
      </div>
    `;

    phoneBody.querySelector('#btn-phone-leveltest').addEventListener('click', () => {
      window.KotobaGame.closePhone();
      openLevelTest();
    });

    phoneBody.querySelectorAll('.jlpt-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        Study.profile.jlptLevel = btn.dataset.lv;
        Study.saveProfile();
        Sound.ui();
        toast(`목표 난이도가 JLPT ${btn.dataset.lv}로 설정되었습니다!`);
        renderTestSettingsTab();
      });
    });
  }

  // --- GLOBAL BINDINGS ---
  const btnTitleTest = document.getElementById('btn-title-leveltest');
  if (btnTitleTest) btnTitleTest.addEventListener('click', () => openLevelTest());

  const hudShibaBtn = document.getElementById('hud-shiba-btn');
  if (hudShibaBtn) hudShibaBtn.addEventListener('click', () => {
    if (window.KotobaGame) window.KotobaGame.openPhone('shiba');
  });

  window.addEventListener('kotoba:profile-updated', updateTitleProfileCard);
  window.addEventListener('kotoba:study-ready', () => {
    updateTitleProfileCard();
    if (window.KotobaGame) window.KotobaGame.updateHudBars();
  });

  window.KotobaUI = {
    renderPhoneTab,
    openKeigoModal,
    openAnimeModal,
    openDiaryModal,
    openLevelTest,
    openFullMapModal
  };

  // Boot async JSON data loader immediately
  if (Study) {
    updateTitleProfileCard();
    Study.init();
  }
})();
