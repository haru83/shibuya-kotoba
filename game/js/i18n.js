// Cycle 183: i18n foundation (multilingual support, English first).
//
// Architecture: gettext-style language packs. Korean is the source locale
// (strings in code/data stay Korean); each extra locale is a pack in
// js/locales/<code>.js mapping the exact Korean source string to its
// translation, registered as window.KotobaLocales[<code>]. Template
// strings keep their ${...} placeholders in both key and translation and
// are matched as patterns against rendered text. A MutationObserver
// translates DOM text/attributes for legacy renderers, and new code can
// call KotobaI18n.t('한국어') directly. Adding a language = adding one
// pack file + one entry in LOCALES below; no renderer changes needed.
(function () {
  'use strict';
  var LOCALES = [
    { code: 'ko', label: '한국어' },
    { code: 'en', label: 'English' }
  ];
  var STORAGE_KEY = 'kotoba-locale';
  var KO_RE = /[가-힣]/;

  function detectLocale() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && LOCALES.some(function (l) { return l.code === saved; })) return saved;
    } catch (e) { /* private mode */ }
    var nav = (navigator.language || 'ko').toLowerCase();
    return nav.indexOf('ko') === 0 ? 'ko' : 'en';
  }

  var locale = detectLocale();
  var pack = (window.KotobaLocales && window.KotobaLocales[locale]) || {};
  // Two-character words safe to substitute inside longer strings.
  var SHORT_FRAGMENTS = { '진행': 1, '일기': 1, '학습': 1, '전액': 1, '활동': 1, '회복': 1, '남음': 1, '수령': 1, '전투': 1, '지금': 1, '맑음': 1, '겨울': 1, '주간': 1, '보스': 1, '강수': 1,
    // Cycle 184: diary category/level badges render concatenated
    // ("일상 / 초급"), so these two-char labels must fragment-match.
    '일상': 1, '음식': 1, '여행': 1, '계절': 1, '감정': 1, '학교': 1, '직장': 1, '취미': 1, '쇼핑': 1, '건강': 1, '초급': 1, '중급': 1, '고급': 1, '어휘': 1, '단어': 1,
    // Cycle 191: photo-card stats/moment tokens (정화 42%, 노을 · 맑음).
    '정화': 1, '노을': 1, '잠긴': 1,
    // Cycle 194: two-char labels glued into concatenated strings
    // (3/28 보유 · 3/7 착용, 메인 퀘스트 3/3 완료, 버프 안내, ¥ 부족).
    '보유': 1, '착용': 1, '완료': 1, '안내': 1, '슬롯': 1, '목표': 1,
    '등록': 1, '수집': 1, '업적': 1, '퀘스트': 1, '메인': 1, '전체': 1,
    '표현': 1, '최고': 1, '퀴즈': 1, '약국': 1, '차단': 1, '부족': 1,
    '레벨': 1, '접속': 1, '선택': 1, '진단': 1, '지난': 1, '대비': 1,
    '소진': 1, '거침': 1, '평범': 1, '장착': 1, '카드': 1,
    // Cycle 208: gamepad guide row (B · RB 대시 · Y).
    '대시': 1,
    // Cycle 213: guide toggle collapse label (접기 ▴) is two
    // characters, so it needs fragment matching like 펼치기 (3).
    '접기': 1,
    // Cycle 214: phone-tab residue sweep — two-char labels glued
    // into guide summaries and wardrobe rows (쓰기 ·, LV.2 해금,
    // 머리 슬롯, 오늘 9 · 내일 0, 보상 3/3).
    '쓰기': 1, '해금': 1, '머리': 1, '얼굴': 1, '몸통': 1, '잠김': 1,
    '전부': 1, '부터': 1, '까지': 1, '단계': 1, '상점': 1, '가능': 1,
    '자정': 1, '보상': 1, '상태': 1, '발견': 1, '완성': 1, '무기': 1,
    '자동': 1, '피해': 1, '기절': 1, '주기': 1, '급여': 1,
    '예문': 1, '열기': 1, '오늘': 1, '내일': 1, '모레': 1, '전설': 1,
    '유료': 1, '명령': 1, '기초': 1, '대기': 1, '가지': 1,
    '다음': 1, '충격': 1, '파쇄': 1, '반경': 1, '로도': 1, '제련': 1,
    '목 ': 1, '귀 ': 1, '순환': 1, '단축': 1, '회차': 1,
    '해독': 1, '폭발': 1, '참격': 1,
    // Cycle 215: dialogue/combat/dungeon residue sweep — two-char
    // labels glued into concatenated strings (弱: 雷 (번개),
    // restaurant 점원, Bookmark 토글, 미궁 1F objective, A 결정,
    // (へんぴん) — 반품).
    '번개': 1, '점원': 1, '토글': 1, '미궁': 1, '결정': 1,
    '반품': 1, '없음': 1, '있음': 1, '뒤로': 1,
    // Cycle 342: road monster name glued into the duel template
    // (Word duel with 캇파) — two chars, needs fragment matching.
    '캇파': 1 };
  var patterns = [];   // {re, names, template}
  var fragments = [];  // [ko, en] longest-first for concatenated strings

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  Object.keys(pack).forEach(function (key) {
    var val = pack[key];
    if (!val || val === key) return;
    if (key.indexOf('${') !== -1) {
      var names = [];
      var src = key.split(/\$\{([^}]*)\}/).map(function (part, i) {
        if (i % 2 === 1) { names.push(part); return '([\\s\\S]*?)'; }
        return escapeRe(part);
      }).join('');
      var literalLen = key.replace(/\$\{[^}]*\}/g, '').length;
      patterns.push({ re: new RegExp('^' + src + '$'), names: names, template: val, literalLen: literalLen });
    } else if ((key.length >= 3 || SHORT_FRAGMENTS[key]) && KO_RE.test(key)) {
      fragments.push([key, val]);
    }
  });
  // Cycle 184: most specific template first — a bare ${...} pattern
  // matches any text and must not shadow literal-heavy templates.
  patterns.sort(function (a, b) { return b.literalLen - a.literalLen; });
  fragments.sort(function (a, b) { return b[0].length - a[0].length; });
  // Cycle 184: the pack tripled with lesson content, so bucket fragments
  // by their first two characters; a text only tests buckets whose
  // bigram actually appears in it (same longest-first order).
  var fragmentBuckets = {};
  fragments.forEach(function (f) {
    var head = f[0].slice(0, 2);
    (fragmentBuckets[head] = fragmentBuckets[head] || []).push(f);
  });

  function translate(text) {
    if (!text || locale === 'ko' || !KO_RE.test(text)) return text;
    var trimmed = text.trim();
    if (pack[trimmed]) return text.replace(trimmed, pack[trimmed]);
    var partial = null;
    for (var i = 0; i < patterns.length; i++) {
      var m = trimmed.match(patterns[i].re);
      if (m) {
        // Substitute by position: pack authors may translate string
        // literals inside ${...} expressions, changing the name text.
        var idx = 0;
        var out = patterns[i].template.replace(/\$\{[^}]*\}/g, function () {
          idx += 1;
          return m[idx] != null ? m[idx] : '';
        });
        if (!KO_RE.test(out)) return text.replace(trimmed, out);
        // Keep the best partial match, but let a more specific
        // template still win before falling back to fragments.
        if (!partial) partial = out;
      }
    }
    if (partial) text = text.replace(trimmed, partial);
    var result = text;
    var candidates = [];
    var seenHeads = {};
    for (var b = 0; b + 1 < result.length; b++) {
      var head = result.slice(b, b + 2);
      if (!seenHeads[head] && fragmentBuckets[head]) {
        seenHeads[head] = 1;
        candidates = candidates.concat(fragmentBuckets[head]);
      }
    }
    candidates.sort(function (a, b2) { return b2[0].length - a[0].length; });
    for (var f = 0; f < candidates.length; f++) {
      if (result.indexOf(candidates[f][0]) !== -1) {
        result = result.split(candidates[f][0]).join(candidates[f][1]);
        if (!KO_RE.test(result)) break;
      }
    }
    // Counter units glued to numbers (8개, 13분, 5일) never appear as
    // standalone strings in source, so normalize them here.
    result = result
      .replace(/(\d)개/g, '$1')
      .replace(/(\d)분/g, '$1 min')
      .replace(/(\d)일/g, '$1d')
      .replace(/(\d)회/g, '$1x')
      .replace(/(\d)곳/g, '$1 places')
      .replace(/(\d)층/g, '$1F')
      .replace(/(\d)단계/g, 'stage $1')
      .replace(/(\d)초/g, '$1s')
      .replace(/(\d)명/g, '$1 people')
      .replace(/(\d)문제/g, '$1 questions')
      // Cycle 194: card/score/type/animal counters (카드 3장, 85점).
      .replace(/(\d)장/g, '$1')
      .replace(/(\d)점/g, '$1 pts')
      .replace(/(\d)종/g, '$1 types')
      .replace(/(\d)마리/g, '$1')
      // Cycle 214: boss pattern shot counter (방사 링 10발).
      .replace(/(\d)발/g, '$1 shots');
    return result;
  }

  var translating = false;
  function translateNode(node) {
    if (!node || locale === 'ko') return;
    if (node.nodeType === 3) {
      var next = translate(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') return;
    ['title', 'aria-label', 'placeholder', 'alt',
      // Cycle 213: CSS ::after guide toggle labels live in data
      // attributes (attr()) so the observer can translate them;
      // generated content in the stylesheet is unreachable.
      'data-expand-label', 'data-collapse-label'].forEach(function (attr) {
      var v = node.getAttribute && node.getAttribute(attr);
      if (v && KO_RE.test(v)) {
        var nv = translate(v);
        if (nv !== v) node.setAttribute(attr, nv);
      }
    });
    for (var c = node.firstChild; c; c = c.nextSibling) translateNode(c);
  }

  function translateAll() {
    if (locale === 'ko' || translating) return;
    translating = true;
    try { translateNode(document.body); } finally { translating = false; }
  }

  function startObserver() {
    if (locale === 'ko' || !window.MutationObserver) return;
    // Cycle 215: translate only the mutated subtrees. The old
    // observer re-scanned the whole body on every mutation batch;
    // with the 18k-entry pack that lagged 1-2s in headless capture,
    // so freshly opened panels (controls save guide, onboarding
    // pill) sat in Korean before flipping. Attribute mutations are
    // watched too: title/aria-label set via setAttribute (time
    // button, voice buttons) never fired childList/characterData.
    var pending = [];
    var queued = false;
    function flush() {
      queued = false;
      var nodes = pending;
      pending = [];
      translating = true;
      try {
        nodes.forEach(function (n) {
          if (n.isConnected !== false) translateNode(n);
        });
      } finally { translating = false; }
    }
    var observer = new MutationObserver(function (mutations) {
      if (translating) return;
      mutations.forEach(function (mu) {
        if (mu.type === 'characterData') {
          if (KO_RE.test(mu.target.nodeValue || '')) pending.push(mu.target);
        } else if (mu.type === 'attributes') {
          var v = mu.target.getAttribute && mu.target.getAttribute(mu.attributeName);
          if (v && KO_RE.test(v)) pending.push(mu.target);
        } else {
          Array.prototype.forEach.call(mu.addedNodes, function (n) {
            if (n.nodeType === 1 || (n.nodeType === 3 && KO_RE.test(n.nodeValue || ''))) {
              pending.push(n);
            }
          });
        }
      });
      if (!pending.length || queued) return;
      // Flush synchronously: rAF is throttled to the render loop,
      // which on slow GPUs left fresh panels in Korean for seconds
      // (cycle 215 headless capture). Our own writes re-enter the
      // observer but are filtered by the KO_RE checks above.
      flush();
    });
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true,
      attributeFilter: ['title', 'aria-label', 'placeholder', 'alt',
        'data-expand-label', 'data-collapse-label']
    });
  }

  // Cycle 264: Japanese content language tagging. The page lang is
  // ko/en, so screen readers pronounced every Japanese word, lesson
  // line and quiz choice with the Korean/English voice (only the
  // text inputs and one board sentence carried lang="ja"). Known
  // Japanese-display elements are tagged lang="ja" when their text
  // is actually Japanese: kana/kanji present and no Hangul, so a
  // Korean quiz option in a .c-jp span or a Korean diary body in
  // .card-jp is never mistagged, and mixed bookmark rows stay
  // untagged rather than switching voice for their Korean label.
  var JA_RE = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/;
  function japaneseLangDecision(text) {
    var t = String(text == null ? '' : text);
    return JA_RE.test(t) && !KO_RE.test(t);
  }
  var JA_SELECTOR = 'ruby, .card-jp, .act-jp, .c-jp, .p-jp, .k-jp,'
    + ' .psb-jp, .jp-sub, .story-jp, .story-choice-jp, .anime-line-jp,'
    + ' .diary-jp, .rpg-jp-quote, .ped-chat-jp, .mp-chat-chip-jp, #dlg-jp';
  function tagJapaneseNode(node) {
    if (!node || node.nodeType !== 1) return;
    var els = [];
    if (node.matches && node.matches(JA_SELECTOR)) els.push(node);
    if (node.querySelectorAll) {
      Array.prototype.forEach.call(node.querySelectorAll(JA_SELECTOR),
        function (el) { els.push(el); });
    }
    els.forEach(function (el) {
      // Re-evaluate on text change too: a reused element whose text
      // flipped from Japanese to Korean must not keep lang="ja".
      if (japaneseLangDecision(el.textContent)) {
        if (el.getAttribute('lang') !== 'ja') el.setAttribute('lang', 'ja');
      } else if (el.getAttribute('lang') === 'ja'
        && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') {
        el.removeAttribute('lang');
      }
    });
  }
  function startJapaneseTagger() {
    tagJapaneseNode(document.body);
    if (!window.MutationObserver) return;
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mu) {
        if (mu.type === 'characterData') {
          var host = mu.target.parentElement;
          var tagged = host && host.closest && host.closest(JA_SELECTOR);
          if (tagged) tagJapaneseNode(tagged);
        } else {
          Array.prototype.forEach.call(mu.addedNodes, tagJapaneseNode);
        }
      });
    });
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true
    });
  }

  function setLocale(code) {
    if (!LOCALES.some(function (l) { return l.code === code; })) return;
    try { window.localStorage.setItem(STORAGE_KEY, code); } catch (e) { /* ignore */ }
    if (code !== locale) window.location.reload();
  }

  // Language selector: title screen + controls panel. Labels are native
  // names, so they read correctly in either locale without translation.
  function injectSelectors() {
    var html = LOCALES.map(function (l) {
      return '<button type="button" class="kotoba-locale-btn' + (l.code === locale ? ' active' : '')
        + '" data-locale="' + l.code + '" aria-pressed="' + (l.code === locale) + '">' + l.label + '</button>';
    }).join('');
    var titleCard = document.querySelector('.title-card');
    if (titleCard && !document.getElementById('title-locale-row')) {
      var row = document.createElement('div');
      row.id = 'title-locale-row';
      row.className = 'kotoba-locale-row';
      row.innerHTML = '<span class="kotoba-locale-globe" aria-hidden="true">🌐</span>' + html;
      titleCard.appendChild(row);
    }
    var panel = document.getElementById('controls-panel');
    if (panel && !document.getElementById('controls-locale-row')) {
      var crow = document.createElement('div');
      crow.id = 'controls-locale-row';
      crow.className = 'kotoba-locale-row';
      crow.innerHTML = '<span class="kotoba-locale-globe" aria-hidden="true">🌐</span>' + html;
      panel.appendChild(crow);
    }
    document.querySelectorAll('.kotoba-locale-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { setLocale(btn.getAttribute('data-locale')); });
    });
  }

  function init() {
    document.documentElement.lang = locale;
    if (locale !== 'ko') {
      document.title = 'Shibuya Kotoba | Learn Japanese in 3D Shibuya';
      translateAll();
      startObserver();
    }
    injectSelectors();
    startJapaneseTagger();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.KotobaI18n = {
    locale: locale,
    locales: LOCALES.slice(),
    t: translate,
    setLocale: setLocale,
    translateAll: translateAll,
    packSize: Object.keys(pack).length,
    _japaneseLangDecision: japaneseLangDecision,
    _tagJapaneseNode: tagJapaneseNode
  };
})();
