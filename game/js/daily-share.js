/* KOTOBA:SHIBUYA — P0 바이럴 루프: 오늘의 단어 5개(날짜 시드) + 공유 카드 + 도감 분모
   기존 게임플레이를 건드리지 않는 독립 모듈. 타이틀 화면에 패널을 주입한다. */
(function () {
  'use strict';
  var GAME_URL = 'https://haru83.github.io/shibuya-kotoba/';
  var DAILY_KEY = 'kotoba_daily_words_v1';
  var WORD_COUNT = 5;
  // Cycle 684: daily-word choices had no ghost guard; expanding
  // the summary or tapping 다음 단어 renders choices where the
  // finger already is, so a held/double tap could auto-answer
  // (wrong pick = assisted △ + FSRS miss). Mirror study-ui's
  // bindQuizOptionGhostGuard: own fresh pointerdown after the
  // 450ms opening window; keyboard (detail 0) passes time alone.
  function bindDailyChoiceGhostGuard(btn, openedAtMs) {
    var armed = false;
    btn.addEventListener('pointerdown', function () {
      armed = performance.now() - openedAtMs >= 450;
    });
    return function (e) {
      return performance.now() - openedAtMs >= 450
        && (!e || e.detail === 0 || armed);
    };
  }

  function todayStr(d) {
    // Cycle 92: Asia/Seoul is UTC+9 with no DST in the modern
    // range; fixed-offset arithmetic avoids Intl formatting on
    // every title render. Same rule as study-engine toDateStr.
    var date = d || new Date();
    var ms = date && typeof date.getTime === 'function' ? date.getTime() : NaN;
    if (isFinite(ms)) {
      var shifted = new Date(ms + 9 * 60 * 60 * 1000);
      var year = shifted.getUTCFullYear();
      if (year >= 1989 && year <= 9999) {
        return year + '-' + String(shifted.getUTCMonth() + 1).padStart(2, '0')
          + '-' + String(shifted.getUTCDate()).padStart(2, '0');
      }
    }
    if (!isFinite(ms)) return '';
    try { return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }); }
    catch (e) {
      try { return date.toISOString().slice(0, 10); } catch (e2) { return ''; }
    }
  }
  /*DAY-ROLLOVER-CORE-START*/
  // Cycle 232: a page left open across KST midnight (installed PWA
  // resumed next morning, title left on screen overnight) kept
  // yesterday's panel: the words on screen were stale, and tapping
  // a choice scored it against TODAY's first word, recording a
  // wrong answer for a question the player never saw. Daily
  // quests/plan/streak displays were equally frozen until some
  // other action happened to re-render them.
  function dayRolloverDecision(lastSeenDate, nowMs) {
    if (!lastSeenDate || !isFinite(nowMs)) return 'same';
    var today = todayStr(new Date(nowMs));
    return today && today !== lastSeenDate ? 'rollover' : 'same';
  }
  /*DAY-ROLLOVER-CORE-END*/
  function seedFromDate(dateStr) {
    // FNV-1a 해시 → 결정적 시드 (전원 동일)
    var h = 2166136261;
    var s = 'kotoba-daily-' + dateStr;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; };
  }
  // 날짜 시드로 단어 풀에서 중복 없이 5개 선택 (순수 함수 — 테스트 가능)
  function pickDailyWords(vocab, dateStr, count) {
    var rand = rng(seedFromDate(dateStr));
    var idx = vocab.map(function (_, i) { return i; });
    for (var i = idx.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = idx[i]; idx[i] = idx[j]; idx[j] = t;
    }
    return idx.slice(0, count || WORD_COUNT).map(function (i) { return vocab[i]; });
  }
  // Cycle 70: glosses can list several senses; sharing even one
  // sense with the answer makes a distractor also correct.
  // Cycle 89: normalise noun/verb dress too (개선 vs 개선하기,
  // 정리 정돈 vs 정리정돈) — same rule as study-engine.
  function glossSenses(meaning) {
    return String(meaning || '')
      .replace(/\([^)]*\)/g, ' ')
      .split(/[,/·;|／、]/)
      .map(function (sense) {
        return sense.trim().replace(/\s+/g, '').replace(/[。.]$/, '')
          .replace(/^(~|〜)/, '').replace(/(하다|되다|이다|하기|함)$/, '');
      })
      .filter(Boolean);
  }
  function glossesOverlap(a, b) {
    var senses = {};
    glossSenses(a).forEach(function (sense) { senses[sense] = true; });
    return glossSenses(b).some(function (sense) { return !!senses[sense]; });
  }
  // 오답 보기 3개도 같은 시드로 결정 (전원 동일 화면)
  // Cycle 23: same topic -> same category -> rest, same headword and
  // same/overlapping meaning excluded (never another correct answer).
  function pickChoices(vocab, word, dateStr, pos) {
    var rand = rng(seedFromDate(dateStr + '-' + pos));
    var tiers = [
      vocab.filter(function (w) { return w.topicId && w.topicId === word.topicId; }),
      vocab.filter(function (w) { return w.category === word.category; }),
      vocab
    ];
    var picks = [];
    var seenMeanings = {};
    seenMeanings[word.meaning] = true;
    for (var t = 0; t < tiers.length && picks.length < 3; t++) {
      var pool = tiers[t].filter(function (w) {
        return w.id !== word.id && w.word !== word.word
          && !seenMeanings[w.meaning]
          && !glossesOverlap(word.meaning, w.meaning);
      });
      while (picks.length < 3 && pool.length) {
        var k = Math.floor(rand() * pool.length);
        var cand = pool.splice(k, 1)[0];
        if (seenMeanings[cand.meaning]) continue;
        seenMeanings[cand.meaning] = true;
        picks.push(cand);
      }
    }
    var choices = picks.concat([word]);
    for (var i = choices.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = choices[i]; choices[i] = choices[j]; choices[j] = t;
    }
    return choices;
  }
  function loadDaily() {
    try {
      var raw = localStorage.getItem(DAILY_KEY);
      if (raw) { var p = JSON.parse(raw); if (p && p.date === todayStr()) return p; }
    } catch (e) {}
    return { date: todayStr(), results: [], startedAt: null, finishedSec: null };
  }
  var saveFailureNotified = false;
  function saveDaily(state) {
    try { localStorage.setItem(DAILY_KEY, JSON.stringify(state)); } catch (e) {
      // Cycle 37: surface save failure once per session.
      if (!saveFailureNotified) {
        saveFailureNotified = true;
        try {
          window.dispatchEvent(new CustomEvent('kotoba:storage-recovered', {
            detail: { message: '오늘의 단어 기록 저장에 실패했어요. 브라우저 저장 공간을 확인해 주세요.' }
          }));
        } catch (e2) { /* toast is cosmetic */ }
      }
    }
  }
  function codexStats(vocab) {
    var deck = {};
    var study = null;
    try {
      study = window.KotobaStudy || null;
      deck = (study && study.profile.fsrsDeck) || {};
    } catch (e) {}
    var total = vocab.length, owned = 0, byCat = {};
    // Cycle 92: one headword index for the whole vocab sweep
    // instead of a deck scan per uncollected entry.
    var byWord = study && study.deckCardsByWord ? study.deckCardsByWord() : null;
    vocab.forEach(function (w) {
      var c = w.categoryLabel || w.category || '기타';
      if (!byCat[c]) byCat[c] = { owned: 0, total: 0 };
      byCat[c].total++;
      // Cycle 67: deck keys are card identity keys since cycle 65,
      // so deck[w.word] was always undefined and the share card
      // reported 0 collected forever. Resolve the exact variant;
      // fall back to the headword key for pre-migration decks.
      var ownedCard = byWord && study.cardForEntryWithDeckIndex
        ? study.cardForEntryWithDeckIndex(w, byWord)
        : (study && study.cardForEntry ? study.cardForEntry(w) : deck[w.word]);
      if (ownedCard) { owned++; byCat[c].owned++; }
    });
    return { owned: owned, total: total, byCat: byCat };
  }
  function fmtTime(sec) {
    if (sec == null) return '';
    return Math.floor(sec / 60) + '분 ' + String(sec % 60).padStart(2, '0') + '초';
  }
  // 공유 카드 텍스트 (정답 비노출: 그리드만)
  function buildShareText(state, vocab) {
    var d = state.date.split('-');
    var grid = state.results.map(function (r) { return r === 2 ? '🟩' : r === 1 ? '🟨' : '⬜'; }).join('');
    for (var gi = state.results.length; gi < WORD_COUNT; gi++) grid += '⬜';
    var score = state.results.filter(function (r) { return r > 0; }).length;
    var streak = 1;
    try { streak = window.KotobaStudy.profile.streakDays || 1; } catch (e) {}
    var codex = codexStats(vocab || []);
    var lines = [
      '시부야 코토바 ' + Number(d[1]) + '/' + Number(d[2]) + ' 오늘의 단어',
      grid + ' ' + score + '/' + WORD_COUNT + (state.finishedSec != null ? ' · ' + fmtTime(state.finishedSec) : ''),
      '연속 ' + streak + '일 · 도감 ' + codex.owned + '/' + codex.total,
      GAME_URL
    ];
    return lines.join('\n');
  }
  // 초대 공유 텍스트: 구경만 한 방문자도 공유 가능 (진행 그리드는 있으면 포함, 정답 비노출)
  function buildInviteText(state, vocab) {
    var lines = ['3D 시부야를 돌아다니며 일본어 단어를 모으는 게임, 시부야 코토바'];
    if (state && state.results && state.results.length) {
      var d = state.date.split('-');
      var grid = state.results.map(function (r) { return r === 2 ? '🟩' : r === 1 ? '🟨' : '⬜'; }).join('');
      for (var gi = state.results.length; gi < WORD_COUNT; gi++) grid += '⬜';
      var score = state.results.filter(function (r) { return r > 0; }).length;
      lines.push(Number(d[1]) + '/' + Number(d[2]) + ' 오늘의 단어 ' + grid + ' ' + score + '/' + WORD_COUNT);
    } else {
      lines.push('매일 전원 같은 「오늘의 단어 5개」가 열려요. 가입·설치 없이 바로 플레이!');
    }
    var codex = codexStats(vocab || []);
    if (codex.total) lines.push('단어 도감 ' + codex.owned + '/' + codex.total + ' 수집 중');
    lines.push(GAME_URL);
    return lines.join('\n');
  }
  // Cycle 151: daily-words guide. The panel showed the grid and
  // the quiz, but the rules lived only in this module: the KST
  // date seed makes the same 5 words (and choice order) for
  // everyone, a wrong pick shows a topic/example hint and the
  // eventual correct pick is marked assisted, answers feed the
  // FSRS queue and weakness log, completion pays per-word XP
  // (clean +10, assisted +2; stamp only when all clean, cycle
  // 660) once a day, and the share card carries only the grid.
  // Pure read model over the saved state; nothing is written.
  function buildDailyGuide(state) {
    var results = (state && Array.isArray(state.results) ? state.results : [])
      .slice(0, WORD_COUNT);
    var clean = results.filter(function (r) { return r === 2; }).length;
    var assisted = results.filter(function (r) { return r === 1; }).length;
    var answered = results.length;
    return {
      answered: answered,
      total: WORD_COUNT,
      remaining: Math.max(0, WORD_COUNT - answered),
      clean: clean,
      assisted: assisted,
      done: answered >= WORD_COUNT,
      rows: [
        { label: '전원 같은 단어', note: '날짜(KST) 시드로 오늘의 단어 ' + WORD_COUNT
          + '개와 보기 순서까지 모두 같아요. 내일 자정(KST)에 새 단어가 와요.' },
        { label: '✓와 △', note: '한 번에 맞히면 ✓, 틀리면 주제·예문 힌트를 보고 다시 골라요. '
          + '힌트 뒤에 맞히면 △로 기록되고, 틀린 보기는 비활성화돼요.' },
        { label: '복습 연결', note: '맞힌 단어는 복습 큐에 등록돼요. 처음 틀리면 오답으로 기록돼 '
          + '복습 일정과 약점 분석에 반영돼요.' },
        { label: '완성 보상', note: WORD_COUNT + '개를 모두 맞히면 하루 1회 보상을 받아요. '
          + '한 번에 맞힌 단어(✓)는 개당 XP +10, 힌트 뒤에 맞힌 단어(△)는 개당 XP +2예요. '
          + '스탬프 +1은 전부 ✓일 때만 받아요. 학습한 날로 기록돼 연속 학습 기록에도 반영돼요.' },
        { label: '공유 카드', note: '🟩 ✓ · 🟨 △ · ⬜ 남은 단어로 표시돼요. 걸린 시간은 첫 선택부터 '
          + '완성까지 재고, 정답 단어는 공유 문구에 들어가지 않아요.' },
      ],
    };
  }
  function trackShare(kind) {
    // 분석 도구(F1) 도입 시 연결할 훅 자리: 이벤트만 발행하고 도구는 아직 없음
    try { window.dispatchEvent(new CustomEvent('kotoba:share-click', { detail: { kind: kind } })); } catch (e) {}
  }
  // Cycle 648: one share at a time. The Web Share API allows a
  // single sheet; a double-tap (daily result/invite/ending buttons
  // never disable) made the second navigator.share() reject with
  // InvalidStateError, which the fallback chain treated as a real
  // failure -- copying to the clipboard or downloading the PNG
  // while the first sheet was still open. Guard centrally so every
  // caller inherits it, and never fall back on InvalidStateError.
  var shareInFlight = false;
  function runShareOnce(start) {
    if (shareStartDecision(shareInFlight) === 'busy') return Promise.resolve('busy');
    shareInFlight = true;
    var result;
    try { result = start(); } catch (e) { shareInFlight = false; throw e; }
    return Promise.resolve(result).then(function (value) {
      shareInFlight = false;
      return value;
    }, function (err) {
      shareInFlight = false;
      throw err;
    });
  }
  // Cycle 648: button-label flash. The old code captured
  // textContent when the async share finished and restored it
  // unconditionally 1.8s later, so a re-rendered/relabeled button
  // (or a second flash) got the stale label written back over the
  // current one. Keep the first original across overlapping
  // flashes and restore only while our message is still showing.
  function flashShareLabel(btn, msg) {
    if (!btn) return;
    var prev = btn._kotobaShareLabel;
    var original = (prev && btn.textContent === prev.shown)
      ? prev.original : btn.textContent;
    if (prev && prev.timer) clearTimeout(prev.timer);
    btn.textContent = msg;
    var state = { original: original, shown: msg, timer: null };
    state.timer = setTimeout(function () {
      if (btn._kotobaShareLabel === state) btn._kotobaShareLabel = null;
      if (shareLabelRestoreDecision(btn.textContent, msg) === 'restore') btn.textContent = original;
    }, 1800);
    btn._kotobaShareLabel = state;
  }
  function downloadFile(file, btn) {
    var url = URL.createObjectURL(file);
    var a = document.createElement('a');
    a.href = url;
    a.download = file.name || 'shibuya-kotoba.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    flashShareLabel(btn, 'PNG를 저장했어요');
    return Promise.resolve('downloaded');
  }
  // Cycle 56: file sharing is narrower than text sharing. Validate
  // the exact payload with canShare({files}); unsupported browsers
  // get the PNG download instead of a failed share sheet.
  function shareFile(file, text, btn, kind) {
    return runShareOnce(function () { return shareFileOnce(file, text, btn, kind); });
  }
  function shareFileOnce(file, text, btn, kind) {
    trackShare(kind || 'photo');
    var payload = { title: '시부야 코토바', text: text, files: [file] };
    var canShareFiles = false;
    try {
      canShareFiles = !!(navigator.share && navigator.canShare && navigator.canShare(payload));
    } catch (e) { canShareFiles = false; }
    if (!canShareFiles) return downloadFile(file, btn);
    return navigator.share(payload).then(function () {
      flashShareLabel(btn, '공유 완료!');
      return 'shared';
    }).catch(function (err) {
      // InvalidStateError: another sheet is already open; a PNG
      // download on top of it would duplicate the share.
      if (err && (err.name === 'AbortError' || err.name === 'InvalidStateError')) {
        return 'cancelled';
      }
      return downloadFile(file, btn);
    });
  }
  /*SHARE-CORE-START*/
  // Cycle 220: share fallback decision. A rejected share sheet
  // is only a user cancel when it is AbortError; every other
  // rejection (NotAllowedError, no share target, insecure
  // context) used to be swallowed as a cancel, so the tap did
  // nothing at all. Those fall through to clipboard, and a
  // rejected clipboard write reports failure instead of
  // leaking an unhandled rejection with no feedback.
  function shareFallbackStep(stage, hasShare, hasClipboard, errorName) {
    if (stage === 'start') {
      if (hasShare) return 'share';
      return hasClipboard ? 'clipboard' : 'unsupported';
    }
    if (stage === 'share-error') {
      // AbortError = user closed the sheet; InvalidStateError =
      // a sheet is already open. Neither may fall back to a
      // clipboard copy the player never asked for.
      if (errorName === 'AbortError' || errorName === 'InvalidStateError') return 'cancelled';
      return hasClipboard ? 'clipboard' : 'unsupported';
    }
    if (stage === 'clipboard-error') return 'failed';
    return 'unsupported';
  }
  // Cycle 648: share start gate + label restore decision (pure).
  function shareStartDecision(inFlight) {
    return inFlight ? 'busy' : 'start';
  }
  function shareLabelRestoreDecision(currentText, shownText) {
    return currentText === shownText ? 'restore' : 'keep';
  }
  /*SHARE-CORE-END*/
  function shareText(text, btn, kind) {
    return runShareOnce(function () { return shareTextOnce(text, btn, kind); });
  }
  function shareTextOnce(text, btn, kind) {
    trackShare(kind || 'result');
    function toast(msg) { flashShareLabel(btn, msg); }
    var hasClipboard = !!(navigator.clipboard && navigator.clipboard.writeText);
    function copyFallback() {
      return navigator.clipboard.writeText(text)
        .then(function () { toast('복사됐어요! 붙여넣어 공유하세요'); return 'copied'; })
        .catch(function () { toast('복사에 실패했어요'); return 'failed'; });
    }
    var first = shareFallbackStep('start', !!navigator.share, hasClipboard, '');
    if (first === 'share') {
      return navigator.share({ title: '시부야 코토바', text: text })
        .then(function () { toast('공유 완료!'); return 'shared'; })
        .catch(function (err) {
          var next = shareFallbackStep('share-error', true, hasClipboard, err && err.name);
          if (next === 'clipboard') return copyFallback();
          if (next === 'unsupported') toast('공유를 지원하지 않는 브라우저예요');
          return next;
        });
    }
    if (first === 'clipboard') return copyFallback();
    toast('공유를 지원하지 않는 브라우저예요');
    return Promise.resolve('unsupported');
  }

  // ---------- UI ----------
  var vocabCache = null;
  // Cycle 23: after a correct pick, hold on a feedback card (meaning +
  // example) until the player taps next. Results/streak/share state
  // are already saved before this shows, so the flow is unchanged.
  var pendingFeedback = null;
  var pendingFeedbackAt = 0; // cycle 729
  // Cycle 34: in-progress quiz state lives at module level, not in a
  // renderPanel closure. A wrong pick records the outcome, which
  // fires kotoba:profile-updated and re-rendered the whole panel —
  // wiping attempted/disabled/hint and letting the next correct pick
  // be recorded as a first-try success.
  /*DAILY-QUIZ-STATE-START*/
  function createQuizAttempt(date, pos) {
    return { date: date, pos: pos, attempted: false, wrongIds: [], feedback: '' };
  }
  function quizAttemptFor(state, date, pos) {
    return (state && state.date === date && state.pos === pos)
      ? state : createQuizAttempt(date, pos);
  }
  // Cycle 660: completion reward follows the same rule as the
  // lesson/codex/dialogue surfaces (656-658): elimination after a
  // wrong pick + hint must not pay the full reward. Clean (first
  // try, result 2) words pay XP +10 each, assisted (result 1)
  // words XP +2 each, and the stamp needs an all-clean run.
  // All-clean stays XP +50 / stamp +1, unchanged.
  function dailyCompletionReward(results, total) {
    var list = Array.isArray(results) ? results : [];
    var clean = list.filter(function (r) { return r === 2; }).length;
    var assisted = list.filter(function (r) { return r === 1; }).length;
    return {
      xp: clean * 10 + assisted * 2,
      stamps: total > 0 && clean >= total ? 1 : 0,
      clean: clean,
      assisted: assisted,
      // Cycle 667: an all-assisted (elimination + hint) completion
      // is a decayed payoff, so it earns no LESSON daily-quest
      // progress or streak, matching every other decayed tier.
      questType: clean > 0 ? 'LESSON' : null,
    };
  }
  function markQuizWrong(state, choiceId, feedback) {
    state.attempted = true;
    if (choiceId != null && state.wrongIds.indexOf(String(choiceId)) < 0) {
      state.wrongIds.push(String(choiceId));
    }
    if (feedback) state.feedback = feedback;
    return state;
  }
  /*DAILY-QUIZ-STATE-END*/
  var quizAttempt = null;
  var suppressProfileRender = false;
  var renderedDailyDate = null; // cycle 232: date the panel shows
  var lastSeenDay = todayStr(); // cycle 232: rollover watcher base
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // Cycle 27 return card: absence length, honest streak state, the due
  // backlog framed as today's bounded session, weakness focus, and the
  // weekly goal. New players just see the weekly goal line.
  function returnCardHtml(summaryInput) {
    var s = summaryInput || null;
    try {
      if (!s && window.KotobaStudy && window.KotobaStudy.getReturnSummary) {
        s = window.KotobaStudy.getReturnSummary();
      }
    } catch (e) {}
    if (!s) return '';
    var w = s.weekly;
    var lines = [];
    if (s.isReturn) {
      lines.push('<div class="return-title">' + s.daysAway + '일 만이에요. 천천히 다시 시작해요.</div>');
    }
    if (s.streakState === 'freeze-cover') {
      lines.push('<div>연속 기록 ' + s.streakDays + '일 · 스트릭 보호권이 빈 하루를 커버해요 (남은 스트릭 보호권 '
        + s.streakFreezes + '개). 오늘 활동하면 그대로 이어져요.</div>');
    } else if (s.streakState === 'repair' && s.brokenStreak) {
      lines.push('<div>연속 기록 복구 중 · 복습 ' + s.brokenStreak.repairedCount + '/'
        + s.brokenStreak.needed + '개면 ' + s.brokenStreak.previousDays + '일 기록이 돌아와요.</div>');
    } else if (s.streakState === 'repair-available') {
      lines.push('<div>연속 기록 ' + s.streakDays + '일이 끊겼지만, 오늘 복습 5개면 복구할 수 있어요.</div>');
    } else if (s.streakState === 'reset' && s.isReturn) {
      lines.push('<div>오늘부터 새 연속 기록을 시작해요.</div>');
    }
    if (s.dueCount > s.sessionCount) {
      lines.push('<div>복습 ' + s.dueCount + '개가 쌓였지만 오늘은 ' + s.sessionCount
        + '개만 해도 충분해요. (약 ' + s.backlogSessions + '세션 분량)</div>');
    }
    if (s.waitingCount > 0 && s.workload && s.workload.promotionQuota <= 0) {
      lines.push('<div>새 단어 ' + s.waitingCount
        + '개 승격은 오늘·다음 주 복습 예정량이 줄 때까지 쉬어요.</div>');
    }
    if (s.focusMode) {
      lines.push('<div>약점 집중: ' + esc(s.focusMode.label) + ' (정답률 '
        + s.focusMode.accuracy + '%)를 다음 세션에 배정해 뒀어요.</div>');
    }
    // Cycle 36: weekly-goal rows moved into the today-plan checklist
    // below (one place for every goal + claim button). The return
    // card keeps only absence/streak/backlog/weakness context, and
    // disappears entirely when it has nothing to say.
    void w;
    if (!lines.length) return '';
    return '<div class="return-card">' + lines.join('') + '</div>';
  }

  // Cycle 36 today-plan checklist: review session, daily words,
  // daily quests and the weekly goal in one list with claim buttons,
  // so the title answers "what do I do today" at a glance instead
  // of scattering goals across the title and the phone.
  function todayPlanHtml(state, planInput) {
    var plan = planInput || null;
    try {
      if (!plan && window.KotobaStudy && window.KotobaStudy.getTodayPlan) {
        plan = window.KotobaStudy.getTodayPlan({
          dailyWords: { answered: state.results.length, total: WORD_COUNT }
        });
      }
    } catch (e) {}
    if (!plan) return '';
    var pct = plan.totalCount
      ? Math.round((plan.doneCount / plan.totalCount) * 100) : 100;
    var head = plan.allDone
      ? '오늘 할 일 완료!'
      : '오늘 할 일 ' + plan.doneCount + '/' + plan.totalCount
        + (plan.estMinutes ? ' · 약 ' + plan.estMinutes + '분' : '');
    var rows = plan.items.map(function (item) {
      var mark = item.state === 'done' ? '✓'
        : item.state === 'claimable' ? '보상' : '○';
      var btn = '';
      if (item.kind === 'quests' && item.claimableCount > 0) {
        btn = '<button type="button" class="plan-claim-btn" id="plan-claim-quests">보상 받기</button>';
      } else if (item.kind === 'weekly' && item.state === 'claimable') {
        btn = '<button type="button" class="plan-claim-btn" id="weekly-claim-title">보상 받기</button>';
      }
      // Cycle 513 (UI overhaul stage 23): one-line plan rows on
      // the title too; detail in the aria-label, weekly leg
      // breakdown in a fold (same grammar as the phone home).
      var cls = 'plan-row' + (item.state === 'done' ? ' done' : '')
        + (item.daily ? '' : ' weekly');
      var inner = '<span class="plan-mark">' + mark + '</span>'
        + '<span class="plan-text"><span class="plan-label">' + esc(item.label) + '</span></span>'
        + btn;
      if (item.kind === 'weekly' && !btn) {
        return '<details class="plan-row-wrap"><summary class="' + cls + '">' + inner
          + '<span class="plan-chevron" aria-hidden="true">▾</span></summary>'
          + '<div class="plan-detail">' + esc(item.detail) + '</div></details>';
      }
      return '<div class="' + cls + '" aria-label="' + esc(item.label) + ' · '
        + esc(item.detail) + '">' + inner + '</div>';
    }).join('');
    return '<div class="today-plan"><div class="today-plan-head"><span>' + head
      + '</span></div><div class="today-plan-bar"><span style="width:' + pct
      + '%"></span></div>' + rows + '</div>';
  }

  function renderPanel() {
    var host = document.getElementById('daily-panel');
    if (!host || !vocabCache || !vocabCache.length) return;
    var state = loadDaily();
    renderedDailyDate = state.date;
    var words = pickDailyWords(vocabCache, state.date);
    var codex = codexStats(vocabCache);
    var streak = 1;
    try { streak = window.KotobaStudy.profile.streakDays || 1; } catch (e) {}
    var pos = state.results.length;
    var done = pos >= WORD_COUNT;
    var catLine = Object.keys(codex.byCat).map(function (c) {
      var v = codex.byCat[c];
      return esc(c) + ' ' + v.owned + '/' + v.total;
    }).join(' · ');

    // Cycle 92: one today-plan computation for the summary line,
    // checklist, and return card (was three return-summary walks).
    var plan = null;
    var planSummary = '';
    try {
      plan = window.KotobaStudy && window.KotobaStudy.getTodayPlan
        ? window.KotobaStudy.getTodayPlan({ dailyWords: { answered: state.results.length, total: WORD_COUNT } }) : null;
      if (plan) planSummary = ' · 오늘 할 일 ' + plan.doneCount + '/' + plan.totalCount;
    } catch (e) {}
    var html = '<details class="daily-details"' + (panelExpanded ? ' open' : '') + '>'
      + '<summary class="daily-summary"><span>오늘의 단어 ' + state.results.length + '/' + WORD_COUNT
      + planSummary + '</span><span class="daily-meta">연속 ' + streak + '일 · 도감 '
      + codex.owned + '/' + codex.total + '</span></summary><div class="daily-details-body">';
    html += todayPlanHtml(state, plan);
    html += returnCardHtml(plan ? plan.summary : null);
    html += '<div class="daily-grid">' + words.map(function (_, i) {
      var r = state.results[i];
      var cellState = r === 2 ? 'is-clean' : r === 1 ? 'is-assisted' : i === pos && !done ? 'is-current' : 'is-empty';
      var cellMark = r === 2 ? '✓' : r === 1 ? '△' : i === pos && !done ? '●' : '○';
      return '<span class="daily-cell ' + cellState + '" aria-hidden="true">' + cellMark + '</span>';
    }).join('') + '</div>';

    if (pendingFeedback) {
      var fw = pendingFeedback;
      html += '<div class="daily-feedback-card"><p class="daily-q"><span class="daily-check">✓</span> <b>' + esc(fw.word) + '</b> <span class="daily-reading">' +
        esc(fw.reading) + '</span> — ' + esc(fw.meaning) + '</p>' +
        (fw.exampleJa ? '<p class="daily-example">' + esc(fw.exampleJa) + '<br>' + esc(fw.exampleKo || '') + '</p>' : '') +
        '<button type="button" class="daily-share-btn" id="daily-next">' +
        (done ? '결과 보기' : '다음 단어') + '</button></div>';
    } else if (done) {
      html += '<p class="daily-done">오늘의 단어 완성! ' + fmtTime(state.finishedSec) +
        ' · 내일 자정(KST)에 새 단어가 와요.</p>' +
        '<button type="button" class="daily-share-btn" id="daily-share">결과 공유하기</button>';
    } else {
      var w = words[pos];
      var choices = pickChoices(vocabCache, w, state.date, pos);
      quizAttempt = quizAttemptFor(quizAttempt, state.date, pos);
      html += '<p class="daily-q"><b>' + esc(w.word) + '</b> <span class="daily-reading">' + esc(w.reading) +
        '</span> — 뜻은?</p><div class="daily-choices">' +
        choices.map(function (c) {
          var wrong = quizAttempt.wrongIds.indexOf(String(c.id)) >= 0;
          return '<button type="button" class="daily-choice' + (wrong ? ' wrong' : '') +
            '" data-id="' + esc(c.id) + '"' + (wrong ? ' disabled' : '') + '>' + esc(c.meaning) + '</button>';
        }).join('') + '</div><p class="daily-feedback" id="daily-feedback">' +
        esc(quizAttempt.feedback || '') + '</p>';
    }
    html += '<details class="daily-codex"><summary>단어 도감 ' + codex.owned + '/' + codex.total +
      ' (카테고리별)</summary><p>' + catLine + '</p></details>';
    // Cycle 151: collapsed rules guide under the codex line, so
    // the title sheet stays one line until the player asks.
    var guide = buildDailyGuide(state);
    html += '<details class="daily-codex daily-guide"><summary class="daily-guide-summary">오늘의 단어 안내 · '
      + (guide.done
        ? '오늘 완성 (✓ ' + guide.clean + ' · △ ' + guide.assisted + ')'
        : '남은 ' + guide.remaining + '개 (✓ ' + guide.clean + ' · △ ' + guide.assisted + ')')
      + '</summary>'
      + guide.rows.map(function (row) {
        return '<p class="daily-guide-row"><b>' + esc(row.label) + '</b> · ' + esc(row.note) + '</p>';
      }).join('')
      + '</details>';
    // 상시 공유 버튼: 일일 완료 전/후, 구경만 한 방문자도 항상 공유 가능
    html += '<button type="button" class="daily-share-btn daily-invite-btn" id="daily-invite-share">게임 공유하기</button>';
    html += '</div></details>';
    host.innerHTML = html;
    var detailsEl = host.querySelector('.daily-details');
    if (detailsEl) detailsEl.addEventListener('toggle', function () { panelExpanded = detailsEl.open; });

    var nextBtn = document.getElementById('daily-next');
    // Cycle 729: the feedback card (with this button) replaces the
    // choices right after the answer tap, so a double-tap echo
    // skipped the example before it was read. Guard against the
    // moment the feedback first appeared, not every re-render.
    var nextGuard = nextBtn
      ? bindDailyChoiceGhostGuard(nextBtn, pendingFeedbackAt || 0) : null;
    if (nextBtn) nextBtn.addEventListener('click', function (e) {
      if (!nextGuard(e)) return; // cycle 729
      pendingFeedback = null;
      renderPanel();
    });
    var shareBtn = document.getElementById('daily-share');
    if (shareBtn) shareBtn.addEventListener('click', function () {
      shareText(buildShareText(loadDaily(), vocabCache), shareBtn, 'result');
    });
    var weeklyClaimBtn = document.getElementById('weekly-claim-title');
    if (weeklyClaimBtn) weeklyClaimBtn.addEventListener('click', function () {
      try {
        var res = window.KotobaStudy.claimWeeklyGoalReward();
        if (res) weeklyClaimBtn.textContent = '주간 보상 수령 완료!';
      } catch (e) {}
      renderPanel();
    });
    // Cycle 36: one-tap claim for finished daily quests from the
    // title checklist (same rewards as the phone quest list).
    var questClaimBtn = document.getElementById('plan-claim-quests');
    if (questClaimBtn) questClaimBtn.addEventListener('click', function () {
      try {
        if (window.KotobaStudy.claimClaimableQuests) {
          window.KotobaStudy.claimClaimableQuests();
        }
      } catch (e) {}
      renderPanel();
    });
    var inviteBtn = document.getElementById('daily-invite-share');
    if (inviteBtn) inviteBtn.addEventListener('click', function () {
      shareText(buildInviteText(loadDaily(), vocabCache), inviteBtn, 'invite');
    });
    var dailyOpenedAt = performance.now();
    host.querySelectorAll('.daily-choice').forEach(function (btn) {
      var ghostGuard = bindDailyChoiceGhostGuard(btn, dailyOpenedAt);
      btn.addEventListener('click', function (e) {
        if (!ghostGuard(e)) return; // cycle 684
        var st = loadDaily();
        // Cycle 232: the panel was rendered yesterday; never score
        // its choices against today's words. Re-render fresh.
        if (renderedDailyDate && st.date !== renderedDailyDate) {
          quizAttempt = null;
          pendingFeedback = null;
          lastSeenDay = st.date;
          renderPanel();
          return;
        }
        if (!st.startedAt) { st.startedAt = Date.now(); saveDaily(st); }
        var cur = pickDailyWords(vocabCache, st.date)[st.results.length];
        if (!cur) return;
        quizAttempt = quizAttemptFor(quizAttempt, st.date, st.results.length);
        var fb = document.getElementById('daily-feedback');
        if (btn.getAttribute('data-id') === cur.id) {
          var wasAttempted = quizAttempt.attempted;
          st.results.push(wasAttempted ? 1 : 2);
          if (st.results.length >= WORD_COUNT && st.startedAt) {
            st.finishedSec = Math.max(1, Math.round((Date.now() - st.startedAt) / 1000));
          }
          saveDaily(st);
          quizAttempt = null;
          // FSRS 복습 큐 등록 + 스트릭/보상 연결 (기존 엔진 재사용)
          // Cycle 34: recording fires profile-updated; suppress the
          // panel re-render until pendingFeedback is set below.
          suppressProfileRender = true;
          try {
            // Cycle 32: daily answer feeds FSRS + weakness log
            // (first-try vs after-hint both count as correct here;
            // the miss was already recorded on the wrong pick).
            if (window.KotobaStudy.recordQuizOutcome) {
              window.KotobaStudy.recordQuizOutcome([{ word: cur.word, reading: cur.reading, meaning: cur.meaning, senseKey: cur.senseKey,
                exampleJa: cur.exampleJa, exampleKo: cur.exampleKo, source: '오늘의 단어',
                categoryLabel: cur.categoryLabel, topicLabel: cur.topicLabel }], true, 'daily',
                wasAttempted ? { exposure: 'assisted' } : undefined);
            } else {
              window.KotobaStudy.registerWord({ word: cur.word, reading: cur.reading, meaning: cur.meaning, senseKey: cur.senseKey,
                exampleJa: cur.exampleJa, exampleKo: cur.exampleKo, source: '오늘의 단어',
                categoryLabel: cur.categoryLabel, topicLabel: cur.topicLabel });
            }
            if (st.results.length >= WORD_COUNT) {
              var dailyReward = dailyCompletionReward(st.results, WORD_COUNT);
              window.KotobaStudy.awardReward({ xp: dailyReward.xp, stamps: dailyReward.stamps, questType: dailyReward.questType });
              // Cycle 387: completion moment for world VFX (game.js).
              // score counts first-try answers (result 2); perfect = all.
              try {
                var firstTry = st.results.filter(function (r) { return r === 2; }).length;
                window.dispatchEvent(new CustomEvent('kotoba:daily-words-complete', {
                  detail: { score: firstTry, total: WORD_COUNT,
                    perfect: firstTry >= WORD_COUNT, finishedSec: st.finishedSec || 0 }
                }));
              } catch (e) {}
            }
          } catch (e) {}
          suppressProfileRender = false;
          pendingFeedback = cur;
          pendingFeedbackAt = performance.now(); // cycle 729
          renderPanel();
        } else {
          var hint = '아쉬워요. 힌트: ' + (cur.topicLabel || cur.categoryLabel || '') +
            ' 주제예요' + (cur.exampleJa ? ' · 예문 「' + cur.exampleJa + '」' : '') + '. 한 번 더 골라보세요.';
          var firstWrong = !quizAttempt.attempted;
          // Mark before recording so any re-render it triggers
          // already sees the attempted/wrong/hint state.
          markQuizWrong(quizAttempt, btn.getAttribute('data-id'), hint);
          btn.disabled = true;
          btn.classList.add('wrong');
          if (fb) fb.textContent = hint;
          if (firstWrong && window.KotobaStudy && window.KotobaStudy.recordQuizOutcome) {
            suppressProfileRender = true;
            try {
              window.KotobaStudy.recordQuizOutcome([{ word: cur.word, reading: cur.reading, meaning: cur.meaning, senseKey: cur.senseKey,
                exampleJa: cur.exampleJa, exampleKo: cur.exampleKo, source: '오늘의 단어',
                categoryLabel: cur.categoryLabel, topicLabel: cur.topicLabel }], false, 'daily');
            } catch (e) {}
            suppressProfileRender = false;
          }
        }
      });
    });
  }

  var panelHome = null; // { parent, next } on the title card
  var panelExpanded = false; // cycle 72: title shows a one-line summary first
  function mount() {
    var card = document.querySelector('.title-card');
    if (!card || document.getElementById('daily-panel')) return;
    var panel = document.createElement('section');
    panel.id = 'daily-panel';
    panel.className = 'daily-panel';
    panel.setAttribute('aria-label', '오늘의 단어와 도감');
    var hint = card.querySelector('.title-boot-status');
    if (hint) card.insertBefore(panel, hint); else card.appendChild(panel);
    panelHome = { parent: card, next: hint || null };
    renderPanel();
  }
  // Cycle 58: the panel used to live only on the title card, so after
  // START the daily words were unreachable without a reload. Move the
  // single panel node into the static #daily-dialog (static so the
  // cycle 49 menu pause sees it) and put it back on close — one node,
  // one state, no double reward.
  function openDaily() {
    var dialog = document.getElementById('daily-dialog');
    var body = document.getElementById('daily-dialog-body');
    var panel = document.getElementById('daily-panel');
    if (!dialog || !body || !panel) return false;
    if (!panelHome) {
      panelHome = { parent: panel.parentNode, next: panel.nextSibling };
    }
    body.appendChild(panel);
    panelExpanded = true;
    renderPanel();
    if (!dialog.open) dialog.showModal();
    body.scrollTop = 0; // cycle 719: new surface, top
    return true;
  }
  function restoreDailyPanel() {
    var panel = document.getElementById('daily-panel');
    if (!panel || !panelHome || !panelHome.parent) return;
    if (panelHome.next && panelHome.next.parentNode === panelHome.parent) {
      panelHome.parent.insertBefore(panel, panelHome.next);
    } else {
      panelHome.parent.appendChild(panel);
    }
    panelExpanded = false;
    renderPanel();
  }
  function tryVocab() {
    try {
      var v = window.KotobaStudy && window.KotobaStudy.db && window.KotobaStudy.db.vocab;
      if (v && v.length) { vocabCache = v; mount(); renderPanel(); return true; }
    } catch (e) {}
    return false;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var dailyDialog = document.getElementById('daily-dialog');
    if (dailyDialog) dailyDialog.addEventListener('close', restoreDailyPanel);
    if (!tryVocab()) {
      var n = 0;
      var timer = setInterval(function () { if (tryVocab() || ++n > 40) clearInterval(timer); }, 500);
      window.addEventListener('kotoba:study-ready', tryVocab);
    }
    // Cycle 232: watch for KST midnight while the page stays open.
    // Interval covers playing across midnight; visibility/pageshow
    // cover a PWA resumed next morning (background timers throttle).
    function checkDayRollover() {
      if (dayRolloverDecision(lastSeenDay, Date.now()) !== 'rollover') return;
      lastSeenDay = todayStr();
      quizAttempt = null;
      pendingFeedback = null;
      try {
        // Forces ensureDailyReset so daily quests/plan roll over
        // (and profile-updated refreshes HUD/title surfaces).
        if (window.KotobaStudy && window.KotobaStudy.getTodayQuests) {
          window.KotobaStudy.getTodayQuests();
        }
      } catch (e) {}
      try {
        window.dispatchEvent(new CustomEvent('kotoba:day-rollover', {
          detail: { date: lastSeenDay }
        }));
      } catch (e) {}
      renderPanel();
      try {
        if (window.KotobaGame && window.KotobaGame.showToast) {
          window.KotobaGame.showToast(
            '새로운 하루가 시작됐어요. 오늘의 단어와 일일 퀘스트가 새로워졌어요.', 4200);
        }
      } catch (e) {}
    }
    setInterval(checkDayRollover, 30000);
    // Cycle 237: hidden time is not solving time. startedAt is
    // persisted, so leaving mid-daily and returning hours later
    // inflated finishedSec (the share-card time) by the whole
    // absence. Shift startedAt forward by the hidden span on
    // resume, same core as the review card clock. A stale-date
    // state loads fresh (startedAt null), so rollover is safe in
    // either listener order.
    var dailyHiddenAt = document.hidden ? Date.now() : 0;
    function markDailyHidden() {
      if (!dailyHiddenAt) dailyHiddenAt = Date.now();
    }
    function resumeDailyClock() {
      if (!dailyHiddenAt) return;
      var hiddenAt = dailyHiddenAt;
      dailyHiddenAt = 0;
      var study = window.KotobaStudy;
      if (!study || !study.activeClockShiftMs) return;
      var st = loadDaily();
      if (!st.startedAt || st.finishedSec
          || st.results.length >= WORD_COUNT) return;
      var shift = study.activeClockShiftMs(hiddenAt, Date.now(), st.startedAt);
      if (shift > 0) { st.startedAt += shift; saveDaily(st); }
    }
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { markDailyHidden(); return; }
      resumeDailyClock();
      checkDayRollover();
    });
    window.addEventListener('pagehide', markDailyHidden);
    window.addEventListener('pageshow', function () {
      if (document.visibilityState !== 'hidden') resumeDailyClock();
      checkDayRollover();
    });
    window.addEventListener('kotoba:profile-updated', function () {
      // Cycle 34: never rebuild the panel under an in-progress
      // question (attempted state is preserved if it does render,
      // but focus/scroll would still jump).
      if (suppressProfileRender) return;
      // Cycle 43: profile-updated is now coalesced into a
      // microtask, so it can arrive after the correct-pick
      // handler already rendered the feedback card and cleared
      // suppressProfileRender. The panel is current; skip the
      // duplicate rebuild while feedback is up.
      if (pendingFeedback) return;
      if (quizAttempt && quizAttempt.attempted) return;
      renderPanel();
    });
  });

  // 테스트/검증용 공개 API
  window.KotobaDaily = {
    shareText: shareText, shareFile: shareFile, downloadFile: downloadFile,
    shareFallbackStep: shareFallbackStep,
    _shareStartDecision: shareStartDecision,
    _shareLabelRestoreDecision: shareLabelRestoreDecision,
    pickDailyWords: pickDailyWords, pickChoices: pickChoices,
    buildShareText: buildShareText, buildInviteText: buildInviteText, buildDailyGuide: buildDailyGuide,
    codexStats: codexStats,
    todayStr: todayStr, loadDaily: loadDaily, GAME_URL: GAME_URL,
    _dayRolloverDecision: dayRolloverDecision,
    openDaily: openDaily,
    getQuizAttempt: function () { return quizAttempt; }
  };
})();
