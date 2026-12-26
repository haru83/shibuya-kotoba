// Cycle 235: per-post answer draft autosave (shared reply-draft
// core in diary-feed.js; see dfReplyDraftUpdate there).
// Cycle 234: compose draft autosave (see bdDraftRecord).
// Cycle 229: idempotent post/answer writes (see diary-feed.js) —
// pending intent journal + token reuse + reconcile-before-retry,
// so a lost response no longer duplicates on retry.
// Cycle 228: write + SDK-load timeout (see diary-feed.js) —
// createPost/answer/helpful/rpc and the SDK script load could hang
// forever on a stalled connection, leaving submit buttons disabled.
// Cycle 198: exact answer/helpful counts — the side queries were
// capped at 1000 rows, undercounting once a page passed 1000
// combined answers/helpful marks and possibly unsetting
// helpedByMe. Counts now come from embedded aggregates
// (board_answers(count)) with a range-paged fallback.
// Cycle 197: answer pagination — answers used to stop at the
// oldest 100, so a newer accepted/helpful answer could be
// invisible while the post already showed 해결됨.
// Cycle 195: cursor pagination (더 보기) — the list used to stop
// at the newest 30, so older correction requests (the ones most
// in need of an answer) became unreachable.
// Cycle 189: author_id is no longer selected (privacy); helped-by-me
// is tracked in a local id set instead of reading other authors.
// Cycle 188: multiplayer stage 4 — correction / question board
// (Supabase tables, anonymous guests, no auth).
//
// Learners post a Japanese sentence for correction (원문 + 궁금한
// 점) or a question; others answer with a correction suggestion.
// The post author can accept one answer (채택), anyone can mark an
// answer helpful (도움됨). Same security model as the diary feed
// (cycle 187): public reads, guest writes, own-delete via a random
// token whose SHA-256 hash only is stored, checked by
// security-definer RPCs — see supabase-board-schema.sql in the
// improvement folder. Until that SQL is applied the board fails
// soft with a "preparing" state. Remote text renders via
// textContent only. Shared text helpers come from the diary core.
(function () {
  'use strict';

  /*BOARD-CORE-START*/
  var BOARD_SENTENCE_MAX = 300;
  var BOARD_NOTE_MAX = 200;
  var BOARD_ANSWER_MAX = 300;
  var BOARD_LIST_LIMIT = 30;
  var BOARD_ANSWER_PAGE = 50;
  var BOARD_POST_COOLDOWN_MS = 30000;
  var BOARD_ANSWER_COOLDOWN_MS = 5000;
  var BOARD_KINDS = ['correction', 'question'];

  // Cycle 255: clamp to at most `max` code points (the server caps
  // count code points) without splitting a grapheme cluster: a
  // UTF-16 slice(0, 12) cut an emoji in half and left a lone
  // surrogate in nicknames, and a code-point cut still split flags,
  // skin tones and combining marks. Intl.Segmenter where available;
  // the code-point fallback at least never emits a lone surrogate.
  function bdClampGraphemes(s, max) {
    var str = String(s == null ? '' : s);
    if (!(max > 0)) return '';
    var cps = Array.from(str);
    if (cps.length <= max) return str;
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      var seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      var out = '', used = 0;
      for (var part of seg.segment(str)) {
        var n = Array.from(part.segment).length;
        if (used + n > max) break;
        out += part.segment; used += n;
      }
      return out;
    }
    return cps.slice(0, max).join('');
  }

  // Cycle 256: the HTML maxLength attribute counts UTF-16 code
  // units, but every cap above counts code points, so
  // maxLength = cap silently halved the budget for astral text
  // (a 12-character nickname held only 6 emoji, 120-char chat
  // only 60). Two units per code point is the exact worst case;
  // the grapheme clamp on submit still enforces the real cap.
  function bdMaxLengthUnits(max) {
    return max > 0 ? Math.floor(max) * 2 : 0;
  }
  function bdKind(raw) {
    return BOARD_KINDS.indexOf(raw) >= 0 ? raw : 'correction';
  }
  // h = diary core helpers {clampText, clean, isUuid,
  // isMissingSchema, isRateLimited, randomToken, sha256Hex}.
  function bdDecodePost(raw, h, filterFn) {
    if (!raw || typeof raw !== 'object' || !h.isUuid(raw.id)) return null;
    var sentence = h.clean(raw.sentence, BOARD_SENTENCE_MAX, true, filterFn);
    if (!sentence) return null;
    return {
      id: raw.id,
      nickname: h.clampText(raw.nickname, 12, false) || '게스트',
      kind: bdKind(raw.kind),
      sentence: sentence,
      note: h.clean(raw.note, BOARD_NOTE_MAX, true, filterFn),
      acceptedAnswerId: h.isUuid(raw.accepted_answer_id) ? raw.accepted_answer_id : null,
      createdAt: typeof raw.created_at === 'string' ? raw.created_at : '',
      answerCount: (h.embeddedCount && h.embeddedCount(raw, 'board_answers')) || 0
    };
  }
  function bdDecodeAnswer(raw, h, filterFn) {
    if (!raw || typeof raw !== 'object' || !h.isUuid(raw.id)) return null;
    var body = h.clean(raw.body, BOARD_ANSWER_MAX, true, filterFn);
    if (!body) return null;
    return {
      id: raw.id,
      postId: h.isUuid(raw.post_id) ? raw.post_id : '',
      nickname: h.clampText(raw.nickname, 12, false) || '게스트',
      body: body,
      createdAt: typeof raw.created_at === 'string' ? raw.created_at : '',
      helpfulCount: (h.embeddedCount && h.embeddedCount(raw, 'board_helpful')) || 0,
      helpedByMe: false
    };
  }
  // Cycle 228: coded timeout + timer cleanup (see diary-feed.js).
  function bdWithTimeout(promise, ms) {
    var timer = null;
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        var e = new Error('timeout');
        e.code = 'timeout';
        reject(e);
      }, ms);
    });
    return Promise.race([promise, timeout]).then(function (v) {
      clearTimeout(timer);
      return v;
    }, function (e) {
      clearTimeout(timer);
      throw e;
    });
  }
  function bdIsTimeout(error) {
    return !!(error && (error.code === 'timeout' ||
      error.message === 'timeout'));
  }
  // opts: { client, helpers, authorId, getNickname, filterFn, now }
  function BoardClient(opts) {
    this.client = opts.client;
    this.h = opts.helpers;
    this.authorId = opts.authorId;
    this.getNickname = opts.getNickname || function () { return '게스트'; };
    this.filterFn = opts.filterFn || null;
    this.now = opts.now || function () { return Date.now(); };
    this.timeoutMs = opts.timeoutMs || 10000;
    this.helpedIds = opts.helpedIds || new Set();
    this.intentStore = opts.intentStore ||
      (this.h.memoryIntentStore ? this.h.memoryIntentStore() : null);
    this._writeInflight = {};
    this.lastPostAt = 0;
    this.lastAnswerAt = 0;
  }
  BoardClient.prototype._fail = function (error) {
    if (bdIsTimeout(error)) return { ok: false, reason: 'timeout', error: error };
    if (this.h.isMissingSchema(error)) return { ok: false, reason: 'preparing' };
    if (this.h.isRateLimited(error)) return { ok: false, reason: 'rate' };
    return { ok: false, reason: 'error', error: error };
  };
  // Cycle 229: newest rows for intent reconciliation (diary twin).
  BoardClient.prototype._recentRows = function (table, cols, eqCol, eqVal, decode) {
    var self = this;
    var query;
    try { query = this.client.from(table).select(cols); }
    catch (e) { return Promise.resolve(self._fail(e)); }
    if (eqCol) query = query.eq(eqCol, eqVal);
    query = query.order('created_at', { ascending: false })
      .order('id', { ascending: false });
    return bdWithTimeout(query.limit(30).then(function (res) {
      if (res.error) return self._fail(res.error);
      return { ok: true, rows: (res.data || []).map(decode).filter(Boolean) };
    }).catch(function (e) { return self._fail(e); }), this.timeoutMs)
      .catch(function (e) { return self._fail(e); });
  };
  // Cycle 229: idempotent insert (diary twin; helpers from h).
  BoardClient.prototype._idempotentWrite = function (spec) {
    var self = this;
    if (this._writeInflight[spec.key]) return this._writeInflight[spec.key];
    var promise = Promise.resolve().then(function () {
      return self._idempotentWriteInner(spec);
    }).then(function (res) {
      delete self._writeInflight[spec.key];
      return res;
    }, function (e) {
      delete self._writeInflight[spec.key];
      return self._fail(e);
    });
    this._writeInflight[spec.key] = promise;
    return promise;
  };
  BoardClient.prototype._idempotentWriteInner = function (spec) {
    var self = this;
    var h = this.h;
    var store = this.intentStore;
    var now = this.now();
    var intent = null;
    if (store) {
      try { intent = store.get(spec.key); } catch (e) { intent = null; }
    }
    var existing = !!(store && h.intentFresh && h.intentFresh(intent, now));
    if (intent && !existing && store) {
      try { store.del(spec.key); } catch (e) { /* ignore */ }
    }
    var token = existing ? intent.token : h.randomToken();
    var skew = h.INTENT_SKEW_MS || 90000;
    var sinceMs = (existing ? intent.at : now) - skew;
    function clearIntent() {
      if (store) { try { store.del(spec.key); } catch (e) { /* ignore */ } }
    }
    function attemptInsert() {
      if (!existing && store) {
        try { store.set(spec.key, { token: token, at: now }); } catch (e) { /* ignore */ }
      }
      return bdWithTimeout(Promise.resolve()
        .then(function () { return spec.insert(token); })
        .then(function (res) {
          if (res && res.error) {
            if (String(res.error.code || '') === '23505') {
              return spec.reconcile(sinceMs).then(function (rec) {
                clearIntent();
                if (rec.ok && rec.row) return spec.build(rec.row, token, true);
                return self._fail(res.error);
              });
            }
            return self._fail(res.error);
          }
          clearIntent();
          return spec.build(res && res.data, token, false);
        })
        .catch(function (e) { return self._fail(e); }), self.timeoutMs)
        .catch(function (e) { return self._fail(e); });
    }
    if (!existing) return attemptInsert();
    return spec.reconcile(sinceMs).then(function (rec) {
      if (!rec.ok) return rec;
      if (rec.row) {
        clearIntent();
        return spec.build(rec.row, token, true);
      }
      return attemptInsert();
    });
  };
  // cursor (optional): {createdAt, id} of the last row already
  // shown (cycle 195 keyset pagination, helpers from diary core).
  // Fetches LIMIT+1 rows so hasMore is exact.
  BoardClient.prototype.fetchPosts = function (cursor) {
    var self = this;
    return this._fetchPosts(cursor, true).then(function (res) {
      if (res.ok || !(self.h.isEmbedError && self.h.isEmbedError(res.error))) {
        return res.ok ? res : self._fail(res.error);
      }
      return self._fetchPosts(cursor, false).then(function (retry) {
        return retry.ok ? retry : self._fail(retry.error);
      });
    });
  };
  BoardClient.prototype._fetchPosts = function (cursor, withCounts) {
    var self = this;
    var query = this.client.from('board_posts')
      .select('id,nickname,kind,sentence,note,accepted_answer_id,created_at' +
        (withCounts ? ',board_answers(count)' : ''))
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });
    var filter = this.h.cursorFilter ? this.h.cursorFilter(cursor) : null;
    if (filter) query = query.or(filter);
    return bdWithTimeout(query
      .limit(BOARD_LIST_LIMIT + 1)
      .then(function (res) {
        if (res.error) return { ok: false, error: res.error };
        var raw = res.data || [];
        var hasMore = raw.length > BOARD_LIST_LIMIT;
        var pageRows = raw.slice(0, BOARD_LIST_LIMIT);
        var last = pageRows[pageRows.length - 1];
        var nextCursor = last
          ? { createdAt: last.created_at, id: last.id } : null;
        var posts = pageRows
          .map(function (r) { return bdDecodePost(r, self.h, self.filterFn); })
          .filter(Boolean);
        var done = { ok: true, posts: posts, hasMore: hasMore, nextCursor: nextCursor };
        var embedOk = withCounts && pageRows.every(function (r) {
          return Array.isArray(r.board_answers);
        });
        if (embedOk || !posts.length || !self.h.sideCounts) return done;
        return self.h.sideCounts(self.client, 'board_answers', 'post_id',
          posts.map(function (p) { return p.id; }))
          .then(function (counts) {
            if (counts) {
              posts.forEach(function (p) { p.answerCount = counts[p.id] || 0; });
            }
            return done;
          });
      })
      .catch(function (e) { return { ok: false, error: e }; }), this.timeoutMs)
      .catch(function (e) { return { ok: false, error: e }; });
  };
  // cursor (optional): {createdAt, id} of the last answer shown;
  // ascending keyset page, PAGE+1 for exact hasMore (cycle 197).
  BoardClient.prototype.fetchAnswers = function (postId, cursor) {
    var self = this;
    if (!this.h.isUuid(postId)) return Promise.resolve({ ok: false, reason: 'invalid' });
    return this._fetchAnswers(postId, cursor, true).then(function (res) {
      if (res.ok || !(self.h.isEmbedError && self.h.isEmbedError(res.error))) {
        return res.ok ? res : self._fail(res.error);
      }
      return self._fetchAnswers(postId, cursor, false).then(function (retry) {
        return retry.ok ? retry : self._fail(retry.error);
      });
    });
  };
  BoardClient.prototype._fetchAnswers = function (postId, cursor, withCounts) {
    var self = this;
    var query = this.client.from('board_answers')
      .select('id,post_id,nickname,body,created_at' +
        (withCounts ? ',board_helpful(count)' : ''))
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true });
    var filter = this.h.cursorFilterAsc ? this.h.cursorFilterAsc(cursor) : null;
    if (filter) query = query.or(filter);
    return bdWithTimeout(query
      .limit(BOARD_ANSWER_PAGE + 1)
      .then(function (res) {
        if (res.error) return { ok: false, error: res.error };
        var raw = res.data || [];
        var hasMore = raw.length > BOARD_ANSWER_PAGE;
        var pageRows = raw.slice(0, BOARD_ANSWER_PAGE);
        var last = pageRows[pageRows.length - 1];
        var nextCursor = last
          ? { createdAt: last.created_at, id: last.id } : null;
        var answers = pageRows
          .map(function (r) { return bdDecodeAnswer(r, self.h, self.filterFn); })
          .filter(Boolean);
        // helpedByMe is local state (cycle 189), not side rows.
        answers.forEach(function (a) {
          a.helpedByMe = self.helpedIds.has(a.id);
        });
        var done = { ok: true, answers: answers, hasMore: hasMore, nextCursor: nextCursor };
        var embedOk = withCounts && pageRows.every(function (r) {
          return Array.isArray(r.board_helpful);
        });
        if (embedOk || !answers.length || !self.h.sideCounts) return done;
        return self.h.sideCounts(self.client, 'board_helpful', 'answer_id',
          answers.map(function (a) { return a.id; }))
          .then(function (counts) {
            if (counts) {
              answers.forEach(function (a) { a.helpfulCount = counts[a.id] || 0; });
            }
            return done;
          });
      })
      .catch(function (e) { return { ok: false, error: e }; }), this.timeoutMs)
      .catch(function (e) { return { ok: false, error: e }; });
  };
  // entry: {kind, sentence, note}. Returns {ok, id, token}.
  BoardClient.prototype.createPost = function (entry) {
    var self = this;
    var sentence = this.h.clean(entry && entry.sentence, BOARD_SENTENCE_MAX, true, this.filterFn);
    if (!sentence) return Promise.resolve({ ok: false, reason: 'empty' });
    if (this.now() - this.lastPostAt < BOARD_POST_COOLDOWN_MS) {
      return Promise.resolve({ ok: false, reason: 'cooldown' });
    }
    var kind = bdKind(entry && entry.kind);
    var note = this.h.clean(entry && entry.note, BOARD_NOTE_MAX, true, this.filterFn);
    var nickname = this.h.clampText(this.getNickname(), 12, false) || '게스트';
    return this._idempotentWrite({
      key: this.h.intentKey(['board-post', kind, sentence, note]),
      reconcile: function (sinceMs) {
        return self._recentRows('board_posts',
          'id,nickname,kind,sentence,note,accepted_answer_id,created_at',
          null, null,
          function (r) { return bdDecodePost(r, self.h, self.filterFn); })
          .then(function (res) {
            if (!res.ok) return res;
            return {
              ok: true,
              row: self.h.matchIntentRow(res.rows, function (p) {
                return p.nickname === nickname && p.kind === kind &&
                  p.sentence === sentence && p.note === note;
              }, sinceMs)
            };
          });
      },
      insert: function (token) {
        return self.h.sha256Hex(token).then(function (hash) {
          return self.client.from('board_posts').insert({
            author_id: self.authorId,
            nickname: nickname,
            kind: kind,
            sentence: sentence,
            note: note,
            delete_token_hash: hash
          }).select('id,created_at').single();
        });
      },
      build: function (row, token, deduped) {
        self.lastPostAt = self.now();
        return { ok: true, id: row && row.id, token: token, deduped: !!deduped };
      }
    });
  };
  BoardClient.prototype.answer = function (postId, rawBody) {
    var self = this;
    if (!this.h.isUuid(postId)) return Promise.resolve({ ok: false, reason: 'invalid' });
    var body = this.h.clean(rawBody, BOARD_ANSWER_MAX, true, this.filterFn);
    if (!body) return Promise.resolve({ ok: false, reason: 'empty' });
    if (this.now() - this.lastAnswerAt < BOARD_ANSWER_COOLDOWN_MS) {
      return Promise.resolve({ ok: false, reason: 'cooldown' });
    }
    var nickname = this.h.clampText(this.getNickname(), 12, false) || '게스트';
    return this._idempotentWrite({
      key: this.h.intentKey(['board-answer', postId, body]),
      reconcile: function (sinceMs) {
        return self._recentRows('board_answers',
          'id,post_id,nickname,body,created_at', 'post_id', postId,
          function (r) { return bdDecodeAnswer(r, self.h, self.filterFn); })
          .then(function (res) {
            if (!res.ok) return res;
            return {
              ok: true,
              row: self.h.matchIntentRow(res.rows, function (a) {
                return a.nickname === nickname && a.body === body;
              }, sinceMs)
            };
          });
      },
      insert: function (token) {
        return self.h.sha256Hex(token).then(function (hash) {
          return self.client.from('board_answers').insert({
            post_id: postId,
            author_id: self.authorId,
            nickname: nickname,
            body: body,
            delete_token_hash: hash
          }).select('id,created_at').single();
        });
      },
      build: function (row, token, deduped) {
        self.lastAnswerAt = self.now();
        return {
          ok: true,
          answer: bdDecodeAnswer({
            id: row && row.id, post_id: postId,
            nickname: nickname,
            body: body,
            created_at: row && (row.created_at || row.createdAt)
          }, self.h, self.filterFn),
          token: token,
          deduped: !!deduped
        };
      }
    });
  };
  BoardClient.prototype._rpc = function (name, args) {
    var self = this;
    return bdWithTimeout(this.client.rpc(name, args).then(function (res) {
      if (res.error) return self._fail(res.error);
      return { ok: true, removed: res.data === true, data: res.data };
    }).catch(function (e) { return self._fail(e); }), this.timeoutMs).catch(function (e) { return self._fail(e); });
  };
  BoardClient.prototype.deletePost = function (postId, token) {
    if (!this.h.isUuid(postId) || !token) return Promise.resolve({ ok: false, reason: 'invalid' });
    return this._rpc('delete_board_post', { p_id: postId, p_token: token });
  };
  BoardClient.prototype.deleteAnswer = function (answerId, token) {
    if (!this.h.isUuid(answerId) || !token) return Promise.resolve({ ok: false, reason: 'invalid' });
    return this._rpc('delete_board_answer', { p_id: answerId, p_token: token });
  };
  // Only the post author (delete token holder) can accept.
  BoardClient.prototype.acceptAnswer = function (postId, token, answerId) {
    if (!this.h.isUuid(postId) || !token || !this.h.isUuid(answerId)) {
      return Promise.resolve({ ok: false, reason: 'invalid' });
    }
    return this._rpc('accept_board_answer', {
      p_post_id: postId, p_token: token, p_answer_id: answerId
    });
  };
  BoardClient.prototype.helpful = function (answerId, authorSecret) {
    var self = this;
    if (!this.h.isUuid(answerId)) return Promise.resolve({ ok: false, reason: 'invalid' });
    return bdWithTimeout(this.h.sha256Hex(authorSecret).then(function (hash) {
      return self.client.from('board_helpful').insert({
        answer_id: answerId, author_id: self.authorId, author_token_hash: hash
      });
    }).then(function (res) {
      if (res && res.error) {
        if (String(res.error.code || '') === '23505') return { ok: true, already: true };
        return self._fail(res.error);
      }
      return { ok: true };
    }).catch(function (e) { return self._fail(e); }), this.timeoutMs).catch(function (e) { return self._fail(e); });
  };
  BoardClient.prototype.unhelpful = function (answerId, authorSecret) {
    if (!this.h.isUuid(answerId)) return Promise.resolve({ ok: false, reason: 'invalid' });
    return this._rpc('unhelpful_board_answer', {
      p_answer_id: answerId, p_author_id: this.authorId, p_token: authorSecret
    });
  };

  // Cycle 234: board compose draft persistence — the compose box
  // only survived re-renders in memory (cycle 188); switching phone
  // tabs destroys the board DOM, and reload/crash lost a
  // half-written correction request entirely (diary got autosave
  // in cycle 233, the board did not). Pure record/decision core,
  // 7-day TTL, caps mirror the compose inputs.
  var BOARD_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  function bdDraftRecord(sentence, note, kind, nowMs) {
    var body = typeof sentence === 'string' ? bdClampGraphemes(sentence, BOARD_SENTENCE_MAX) : '';
    var memo = typeof note === 'string' ? bdClampGraphemes(note, BOARD_NOTE_MAX) : '';
    if ((!body.trim() && !memo.trim()) || !isFinite(nowMs)) return null;
    return { sentence: body, note: memo, kind: bdKind(kind), at: nowMs };
  }
  function bdDraftDecision(raw, nowMs) {
    if (!raw) return { action: 'none' };
    var rec = null;
    try { rec = JSON.parse(raw); } catch (e) { return { action: 'discard' }; }
    if (!rec || typeof rec.sentence !== 'string' || typeof rec.note !== 'string'
        || (!rec.sentence.trim() && !rec.note.trim())
        || !isFinite(rec.at) || !isFinite(nowMs)
        || nowMs - rec.at > BOARD_DRAFT_TTL_MS
        || rec.at - nowMs > BOARD_DRAFT_TTL_MS) {
      return { action: 'discard' };
    }
    return {
      action: 'restore',
      sentence: bdClampGraphemes(rec.sentence, BOARD_SENTENCE_MAX),
      note: bdClampGraphemes(rec.note, BOARD_NOTE_MAX),
      kind: bdKind(rec.kind)
    };
  }

  var BoardCore = {
    SENTENCE_MAX: BOARD_SENTENCE_MAX, NOTE_MAX: BOARD_NOTE_MAX,
    ANSWER_MAX: BOARD_ANSWER_MAX, LIST_LIMIT: BOARD_LIST_LIMIT,
    ANSWER_PAGE: BOARD_ANSWER_PAGE,
    POST_COOLDOWN_MS: BOARD_POST_COOLDOWN_MS,
    ANSWER_COOLDOWN_MS: BOARD_ANSWER_COOLDOWN_MS,
    KINDS: BOARD_KINDS, kind: bdKind,
    decodePost: bdDecodePost, decodeAnswer: bdDecodeAnswer,
    withTimeout: bdWithTimeout, isTimeout: bdIsTimeout,
    draftRecord: bdDraftRecord, draftDecision: bdDraftDecision,
    clampGraphemes: bdClampGraphemes, maxLengthUnits: bdMaxLengthUnits,
    DRAFT_TTL_MS: BOARD_DRAFT_TTL_MS,
    Client: BoardClient
  };
  /*BOARD-CORE-END*/

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BoardCore;
    return;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // ---- Browser client ----
  var config = window.KotobaMultiplayerConfig || {};
  var configured = !!(config.supabaseUrl && config.supabaseAnonKey);
  var helpers = window.KotobaDiaryFeed && window.KotobaDiaryFeed.core;
  var POST_TOKENS_KEY = 'kotoba_board_post_tokens_v1';     // postId -> token
  var ANSWER_TOKENS_KEY = 'kotoba_board_answer_tokens_v1'; // answerId -> token
  var AUTHOR_SECRET_KEY = 'kotoba_diary_author_secret_v1'; // shared with diary likes
  var HELPED_KEY = 'kotoba_board_helped_v1'; // answerIds marked helpful here (cycle 189)
  var BOARD_DRAFT_KEY = 'kotoba_board_draft_v1'; // cycle 234 compose autosave
  // Cycle 235: per-post answer drafts (postId -> {body, at}).
  var ANSWER_DRAFTS_KEY = 'kotoba_board_answer_drafts_v1';
  function loadAnswerDraft(postId) {
    if (!helpers || !helpers.replyDraftFor) return '';
    var map = loadJson(ANSWER_DRAFTS_KEY);
    var body = helpers.replyDraftFor(map, postId, BOARD_ANSWER_MAX, Date.now());
    saveJson(ANSWER_DRAFTS_KEY,
      helpers.replyDraftsPrune(map, BOARD_ANSWER_MAX, Date.now()));
    return body;
  }
  function saveAnswerDraft(postId, body) {
    if (!helpers || !helpers.replyDraftUpdate) return;
    saveJson(ANSWER_DRAFTS_KEY, helpers.replyDraftUpdate(
      loadJson(ANSWER_DRAFTS_KEY), postId, body,
      BOARD_ANSWER_MAX, Date.now()));
  }
  function clearAnswerDraft(postId) { saveAnswerDraft(postId, ''); }
  function saveBoardDraft(sentence, note) {
    try {
      var rec = bdDraftRecord(sentence, note, boardState.composeKind, Date.now());
      if (rec) localStorage.setItem(BOARD_DRAFT_KEY, JSON.stringify(rec));
      else clearBoardDraft();
    } catch (e) { /* private mode / quota: draft is best-effort */ }
  }
  function clearBoardDraft() {
    try { localStorage.removeItem(BOARD_DRAFT_KEY); } catch (e) {}
    if (typeof boardState !== 'undefined' && boardState) boardState.draftRestored = false;
  }
  function loadBoardDraft() {
    var raw = null;
    try { raw = localStorage.getItem(BOARD_DRAFT_KEY); } catch (e) {}
    var decision = bdDraftDecision(raw, Date.now());
    if (decision.action === 'discard') clearBoardDraft();
    return decision.action === 'restore' ? decision : null;
  }

  function loadJson(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || 'null');
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function saveJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }
  function authorId() {
    try {
      var id = localStorage.getItem('kotoba_mp_id');
      if (id) return id;
    } catch (e) { /* fall through */ }
    return 'g-board-guest';
  }
  function helpedIds() {
    try {
      var v = JSON.parse(localStorage.getItem(HELPED_KEY) || '[]');
      return new Set(Array.isArray(v) && helpers
        ? v.filter(helpers.isUuid) : []);
    } catch (e) { return new Set(); }
  }
  function saveHelpedIds(set) {
    try {
      localStorage.setItem(HELPED_KEY, JSON.stringify(Array.from(set).slice(-500)));
    } catch (e) { /* private mode */ }
  }
  function authorSecret() {
    var s = null;
    try { s = localStorage.getItem(AUTHOR_SECRET_KEY); } catch (e) { /* ignore */ }
    if (!s && helpers) {
      s = helpers.randomToken();
      try { localStorage.setItem(AUTHOR_SECRET_KEY, s); } catch (e) { /* ignore */ }
    }
    return s;
  }
  function toast(msg) {
    if (window.KotobaGame && window.KotobaGame.showToast) {
      window.KotobaGame.showToast(msg);
    }
  }
  // Cycle 687: single-tap irreversible deletes (post/answer here,
  // diary/comment, writing history, ema) fired on one tap -- a
  // mis-tap next to 답변/좋아요 permanently deleted own content
  // with no undo. First tap arms (label 정말 삭제), a second tap
  // after the 600ms dwell (cycle 686) confirms; the arm expires
  // after 6s so a stale armed button cannot confirm later.
  function deleteConfirmArmed(btn, armedLabel) {
    var now = performance.now();
    var armedAt = Number(btn.dataset.deleteArmedAt) || 0;
    if (!armedAt || now - armedAt > 6000) {
      btn.dataset.deleteArmedAt = String(now);
      if (!btn.dataset.deleteOrigLabel) btn.dataset.deleteOrigLabel = btn.textContent;
      btn.textContent = armedLabel;
      setTimeout(function () {
        if (Number(btn.dataset.deleteArmedAt) === now) {
          delete btn.dataset.deleteArmedAt;
          btn.textContent = btn.dataset.deleteOrigLabel || btn.textContent;
        }
      }, 6000);
      return false;
    }
    if (now - armedAt < 600) return false;
    delete btn.dataset.deleteArmedAt;
    return true;
  }

  var supabaseClient = null;
  var boardClient = null;
  var scriptVersion = '';
  try {
    var vm = document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/);
    if (vm) scriptVersion = '?v=' + vm[1];
  } catch (e) { /* unversioned */ }
  // Cycle 228: deduped in-flight load with timeout + retry reset
  // (see diary-feed.js loadSdk).
  var sdkPromise = null;
  var sdkAttempt = 0;
  function loadSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var settled = false;
      var timer = setTimeout(function () { fail(new Error('timeout')); }, 10000);
      function fail(e) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        sdkPromise = null;
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(e);
      }
      // Cycle 228: cache-bust retries — a fresh element with the
      // same URL can join the stalled fetch instead of refetching.
      s.src = 'js/lib/supabase.min.js' + scriptVersion +
        (sdkAttempt ? (scriptVersion ? '&r=' : '?r=') + sdkAttempt : '');
      sdkAttempt++;
      s.async = true;
      s.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      s.onerror = function () { fail(new Error('supabase sdk load failed')); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }
  function makeClient(client) {
    var mpCore = window.KotobaMultiplayer && window.KotobaMultiplayer.core;
    return new BoardClient({
      client: client,
      helpers: helpers,
      authorId: authorId(),
      helpedIds: helpedIds(),
      getNickname: function () {
        return window.KotobaMultiplayer && window.KotobaMultiplayer.getNickname
          ? window.KotobaMultiplayer.getNickname() : '게스트';
      },
      filterFn: mpCore ? mpCore.filterProfanity : null,
      intentStore: window.KotobaDiaryFeed && window.KotobaDiaryFeed.writeIntentStore
        ? window.KotobaDiaryFeed.writeIntentStore() : null
    });
  }
  function ensureClient() {
    if (!configured || !helpers) return Promise.reject(new Error('unconfigured'));
    if (boardClient) return Promise.resolve(boardClient);
    return loadSdk().then(function () {
      if (!supabaseClient) {
        supabaseClient = window.supabase.createClient(
          config.supabaseUrl, config.supabaseAnonKey,
          { auth: { persistSession: false, autoRefreshToken: false } });
      }
      boardClient = makeClient(supabaseClient);
      return boardClient;
    });
  }
  function reasonToast(reason) {
    if (reason === 'preparing') toast('첨삭 게시판을 준비 중이에요. 조금만 기다려 주세요.');
    else if (reason === 'cooldown' || reason === 'rate') toast('너무 빨리 올리고 있어요. 잠시만 기다려 주세요.');
    else if (reason === 'empty') toast('내용을 입력해 주세요.');
    else toast('연결에 실패했어요. 잠시 후 다시 시도해 주세요.');
  }

  // ---- Board UI (mounted into the writing tab) ----
  var boardRoot = null;
  var boardState = { status: 'idle', posts: [], filter: 'all', composeKind: 'correction', hasMore: false, nextCursor: null, loadingMore: false, refreshing: false, draftRestored: false, composeOpen: false };
  var refreshSeq = 0;
  // Cycle 642: a load-more started while a refresh is in flight
  // captures the new refresh generation but the old cursor, so it
  // could merge a stale page into the refreshed list. A submit
  // completion likewise must only clear the exact draft snapshot it
  // posted; text typed while the request was in flight is a new
  // draft, not part of the submitted one.
  function boardLoadMoreDecision(loadingMore, refreshing) {
    return !loadingMore && !refreshing ? 'start' : 'blocked';
  }
  function boardDraftClearDecision(submitted, current) {
    return submitted === current ? 'clear' : 'preserve';
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(
      window.KotobaI18n && window.KotobaI18n.locale === 'en' ? 'en-US' : 'ko-KR');
  }
  function mountBoard(container) {
    if (!container) return;
    boardRoot = container;
    renderBoard();
    refreshBoard();
  }
  function refreshBoard() {
    if (!boardRoot) return Promise.resolve();
    if (!configured || !helpers) {
      boardState = { status: 'preparing', posts: [], filter: boardState.filter, composeKind: boardState.composeKind, hasMore: false, nextCursor: null, loadingMore: false, refreshing: false, draftRestored: boardState.draftRestored, composeOpen: boardState.composeOpen };
      renderBoard();
      return Promise.resolve();
    }
    var seq = ++refreshSeq;
    boardState.refreshing = true;
    if (boardState.status !== 'ready') {
      boardState.status = 'loading';
      renderBoard();
    } else {
      var moreBtn = boardRoot.querySelector('.board-more');
      if (moreBtn) moreBtn.disabled = true;
    }
    return ensureClient().then(function (client) {
      return client.fetchPosts();
    }).then(function (res) {
      if (seq !== refreshSeq) return; // a newer refresh superseded us
      boardState.refreshing = false;
      boardState.loadingMore = false;
      if (res.ok) {
        boardState.status = 'ready'; boardState.posts = res.posts;
        boardState.hasMore = !!res.hasMore;
        boardState.nextCursor = res.nextCursor || null;
      } else {
        boardState.status = res.reason === 'preparing' ? 'preparing' : 'error';
        boardState.posts = []; boardState.hasMore = false; boardState.nextCursor = null;
      }
      renderBoard();
    }).catch(function () {
      if (seq !== refreshSeq) return;
      boardState.refreshing = false;
      boardState.loadingMore = false;
      boardState.status = 'error';
      boardState.posts = []; boardState.hasMore = false; boardState.nextCursor = null;
      renderBoard();
    });
  }
  function loadMoreBoard() {
    if (!boardRoot ||
        boardLoadMoreDecision(boardState.loadingMore, boardState.refreshing) !== 'start' ||
        !boardState.hasMore || !boardState.nextCursor) return Promise.resolve();
    boardState.loadingMore = true;
    renderBoard();
    var cursor = boardState.nextCursor;
    var seq = refreshSeq;
    return ensureClient().then(function (client) {
      return client.fetchPosts(cursor);
    }).then(function (res) {
      if (seq !== refreshSeq) return; // refreshed meanwhile; page is stale
      boardState.loadingMore = false;
      if (!res.ok) { reasonToast(res.reason); renderBoard(); return; }
      boardState.posts = helpers.mergePage(boardState.posts, res.posts);
      boardState.hasMore = !!res.hasMore;
      boardState.nextCursor = res.nextCursor || null;
      renderBoard();
    }).catch(function () {
      if (seq !== refreshSeq) return;
      boardState.loadingMore = false;
      reasonToast('error');
      renderBoard();
    });
  }
  function kindLabel(kind) { return kind === 'question' ? '질문' : '첨삭 요청'; }
  function renderBoard() {
    if (!boardRoot) return;
    // Preserve a half-written compose draft across re-renders.
    var draftSentence = '', draftNote = '';
    var oldSentence = boardRoot.querySelector('.board-sentence-input');
    var oldNote = boardRoot.querySelector('.board-note-input');
    if (oldSentence) draftSentence = oldSentence.value;
    if (oldNote) draftNote = oldNote.value;
    // Cycle 234: fresh mount (tab switch destroyed the DOM, reload,
    // crash) — restore the autosaved draft instead of starting blank.
    if (!draftSentence && !draftNote) {
      var savedDraft = loadBoardDraft();
      if (savedDraft) {
        draftSentence = savedDraft.sentence;
        draftNote = savedDraft.note;
        boardState.composeKind = savedDraft.kind;
        // Sticky until submit/clear: the async refresh re-render
        // preserves the DOM values, so a per-render flag would
        // drop the restore note a moment after showing it.
        boardState.draftRestored = true;
      }
    }
    boardRoot.textContent = '';
    var head = el('div', 'diary-feed-head');
    head.appendChild(el('span', 'diary-feed-title', '✏️ 첨삭·질문 게시판'));
    var refreshBtn = el('button', 'tool-pill-btn diary-feed-refresh', '새로고침');
    refreshBtn.type = 'button';
    refreshBtn.addEventListener('click', function () { refreshBoard(); });
    head.appendChild(refreshBtn);
    boardRoot.appendChild(head);
    var policy = el('details', 'rpg-head-details social-policy-fold');
    policy.appendChild(el('summary', '', '자세히'));
    policy.appendChild(el('div', 'diary-feed-policy',
      '일본어 문장을 올리면 다른 학습자가 첨삭해 줘요. 내 글은 삭제할 수 있어요.'));
    boardRoot.appendChild(policy);
    boardRoot.appendChild(composeCard(draftSentence, draftNote, boardState.draftRestored));
    var chips = el('div', 'board-filter-chips');
    [['all', '전체'], ['correction', '첨삭 요청'], ['question', '질문']].forEach(function (pair) {
      var chip = el('button', 'tool-pill-btn board-filter-chip' +
        (boardState.filter === pair[0] ? ' active' : ''), pair[1]);
      chip.type = 'button';
      chip.addEventListener('click', function () {
        boardState.filter = pair[0];
        renderBoard();
      });
      chips.appendChild(chip);
    });
    boardRoot.appendChild(chips);
    var body = el('div', 'board-body');
    boardRoot.appendChild(body);
    if (boardState.status === 'loading') {
      body.appendChild(el('div', 'quest-empty-row social-note', '게시판을 불러오는 중이에요…'));
      return;
    }
    if (boardState.status === 'preparing') {
      body.appendChild(el('div', 'quest-empty-row social-note',
        '첨삭 게시판을 준비 중이에요. 조금만 기다려 주세요.'));
      return;
    }
    if (boardState.status === 'error') {
      body.appendChild(el('div', 'quest-empty-row social-note', '게시판을 불러오지 못했어요.'));
      var retry = el('button', 'tool-pill-btn', '다시 시도');
      retry.type = 'button';
      retry.addEventListener('click', function () { refreshBoard(); });
      body.appendChild(retry);
      return;
    }
    var posts = boardState.posts.filter(function (p) {
      return boardState.filter === 'all' || p.kind === boardState.filter;
    });
    if (!posts.length && !boardState.hasMore) {
      body.appendChild(el('div', 'quest-empty-row social-note',
        boardState.posts.length
          ? '이 종류의 글이 아직 없어요.'
          : '아직 글이 없어요. 첫 첨삭 요청을 올려 보세요!'));
      return;
    }
    if (!posts.length) {
      body.appendChild(el('div', 'quest-empty-row social-note',
        '불러온 글 중에는 이 종류가 없어요. 이전 글을 더 불러와 보세요.'));
    }
    posts.forEach(function (post) { body.appendChild(postCard(post)); });
    if (boardState.hasMore) {
      var moreBtn = el('button', 'tool-pill-btn board-more',
        boardState.loadingMore || boardState.refreshing
          ? '불러오는 중이에요…' : '이전 글 더 보기');
      moreBtn.type = 'button';
      moreBtn.disabled = !!(boardState.loadingMore || boardState.refreshing);
      moreBtn.addEventListener('click', function () { loadMoreBoard(); });
      body.appendChild(moreBtn);
    }
  }
  function composeCard(draftSentence, draftNote, draftRestored) {
    // Cycle 521 (UI overhaul stage 31): the compose form was an
    // always-open text card above the post list. One-line pill row
    // now; the form lives in the fold and auto-opens for a draft.
    var wrap = el('details', 'board-compose-wrap');
    var hasDraft = !!(draftSentence || draftNote);
    if (boardState.composeOpen || hasDraft) wrap.open = true;
    var row = el('summary', 'quest-row board-compose-row');
    row.appendChild(el('span', 'quest-row-dot'));
    var main = el('span', 'quest-row-main');
    main.appendChild(el('strong', '', '새 글 쓰기'));
    main.appendChild(el('span', '', kindLabel(boardState.composeKind)));
    row.appendChild(main);
    if (hasDraft) row.appendChild(el('span', 'mini-tag gold', '초안 있음'));
    row.appendChild(el('span', 'quest-row-chevron', '⌄'));
    wrap.appendChild(row);
    wrap.addEventListener('toggle', function () {
      boardState.composeOpen = wrap.open;
    });
    var card = el('div', 'phone-card board-compose');
    var kinds = el('div', 'board-filter-chips');
    BOARD_KINDS.forEach(function (kind) {
      var chip = el('button', 'tool-pill-btn board-kind-chip' +
        (boardState.composeKind === kind ? ' active' : ''), kindLabel(kind));
      chip.type = 'button';
      chip.addEventListener('click', function () {
        boardState.composeKind = kind;
        boardState.composeOpen = true;
        saveBoardDraft(draftSentence, draftNote);
        renderBoard();
      });
      kinds.appendChild(chip);
    });
    card.appendChild(kinds);
    var sentence = document.createElement('textarea');
    sentence.className = 'jp-input jp-textarea board-sentence-input';
    sentence.rows = 2;
    sentence.maxLength = bdMaxLengthUnits(BOARD_SENTENCE_MAX);
    sentence.value = draftSentence || '';
    sentence.placeholder = boardState.composeKind === 'question'
      ? '궁금한 일본어 표현이나 문장을 적어 보세요'
      : '첨삭받고 싶은 일본어 문장을 적어 보세요';
    sentence.setAttribute('aria-label', '원문 입력');
    // Cycle 258: this sentence is what gets corrected — autocorrect must
    // not rewrite romaji/kana before a peer ever sees it.
    sentence.setAttribute('lang', 'ja');
    sentence.setAttribute('autocomplete', 'off');
    sentence.setAttribute('autocorrect', 'off');
    sentence.setAttribute('autocapitalize', 'none');
    sentence.setAttribute('spellcheck', 'false');
    card.appendChild(sentence);
    var note = document.createElement('input');
    note.type = 'text';
    note.className = 'diary-comment-input board-note-input';
    note.maxLength = bdMaxLengthUnits(BOARD_NOTE_MAX);
    note.value = draftNote || '';
    note.placeholder = '궁금한 점 (선택, 한국어로 적어도 돼요)';
    note.setAttribute('aria-label', '궁금한 점 입력');
    note.setAttribute('autocomplete', 'off');
    card.appendChild(note);
    function autosaveDraft() { saveBoardDraft(sentence.value, note.value); }
    sentence.addEventListener('input', autosaveDraft);
    sentence.addEventListener('compositionend', autosaveDraft);
    note.addEventListener('input', autosaveDraft);
    note.addEventListener('compositionend', autosaveDraft);
    if (draftRestored) {
      card.appendChild(el('div', 'quest-empty-row social-note board-draft-note',
        '작성 중이던 초안을 복원했어요. 제출하면 지워져요.'));
    }
    var submit = el('button', 'btn-primary-sm board-submit', '게시판에 올리기');
    submit.type = 'button';
    submit.addEventListener('click', function () {
      if (submit.disabled) return; // cycle 637 in-flight parity
      if (!sentence.value.trim()) { reasonToast('empty'); return; }
      var submittedKind = boardState.composeKind;
      var submittedSentence = sentence.value;
      var submittedNote = note.value;
      var submittedDraft = submittedKind + '\0' + submittedSentence +
        '\0' + submittedNote;
      submit.disabled = true;
      ensureClient().then(function (client) {
        return client.createPost({
          kind: submittedKind,
          sentence: submittedSentence,
          note: submittedNote
        });
      }).then(function (res) {
        submit.disabled = false;
        if (!res.ok) { reasonToast(res.reason); return; }
        if (res.id && res.token) {
          var tokens = loadJson(POST_TOKENS_KEY);
          tokens[res.id] = res.token;
          saveJson(POST_TOKENS_KEY, tokens);
        }
        var currentSentence = boardRoot
          ? boardRoot.querySelector('.board-sentence-input') : null;
        var currentNote = boardRoot
          ? boardRoot.querySelector('.board-note-input') : null;
        var currentDraft = boardState.composeKind + '\0' +
          (currentSentence ? currentSentence.value : sentence.value) + '\0' +
          (currentNote ? currentNote.value : note.value);
        var storedDraft = loadBoardDraft();
        var storedDraftKey = storedDraft
          ? storedDraft.kind + '\0' + storedDraft.sentence + '\0' + storedDraft.note
          : submittedDraft;
        if (boardDraftClearDecision(submittedDraft, currentDraft) === 'clear' &&
            boardDraftClearDecision(submittedDraft, storedDraftKey) === 'clear') {
          if (currentSentence) currentSentence.value = '';
          if (currentNote) currentNote.value = '';
          sentence.value = '';
          note.value = '';
          clearBoardDraft();
          boardState.composeOpen = false;
        } else {
          // Text/kind changed while posting: that is the next draft.
          if (currentDraft === submittedDraft && storedDraft) {
            boardState.composeKind = storedDraft.kind;
            if (currentSentence) currentSentence.value = storedDraft.sentence;
            if (currentNote) currentNote.value = storedDraft.note;
            sentence.value = storedDraft.sentence;
            note.value = storedDraft.note;
          }
          saveBoardDraft(currentSentence ? currentSentence.value : sentence.value,
            currentNote ? currentNote.value : note.value);
          boardState.composeOpen = true;
        }
        boardState.draftRestored = false;
        window.dispatchEvent(new CustomEvent('kotoba:social-moment',
          { detail: { kind: 'board-post' } }));
        toast('게시판에 올렸어요!');
        refreshBoard();
      }).catch(function () {
        submit.disabled = false;
        reasonToast('error');
      });
    });
    card.appendChild(submit);
    wrap.appendChild(card);
    return wrap;
  }
  function postCard(post) {
    // Cycle 509 (UI overhaul stage 19): one-line pill row; full
    // sentence, note, actions and answers in the expanded detail.
    var card = el('details', 'social-row-wrap diary-feed-card board-post-card');
    var row = el('summary', 'quest-row social-row board-row');
    row.appendChild(el('span', 'quest-row-dot'));
    var main = el('span', 'quest-row-main');
    main.appendChild(el('strong', '', post.sentence));
    main.appendChild(el('span', '', post.nickname + ' · ' + fmtDate(post.createdAt)));
    row.appendChild(main);
    row.appendChild(el('span', 'mini-tag' + (post.kind === 'question' ? '' : ' gold'),
      kindLabel(post.kind)));
    if (post.acceptedAnswerId) {
      row.appendChild(el('span', 'mini-tag board-solved-tag', '✅ 해결됨'));
    }
    row.appendChild(el('span', 'mini-tag', '💬 ' + post.answerCount));
    row.appendChild(el('span', 'quest-row-chevron', '⌄'));
    card.appendChild(row);
    var detail = el('div', 'forge-row-detail social-row-detail');
    var head = el('div', 'phone-card-head');
    head.appendChild(el('span', 'diary-feed-nick', post.nickname));
    head.appendChild(el('small', 'diary-feed-date', fmtDate(post.createdAt)));
    detail.appendChild(head);
    detail.appendChild(el('div', 'card-jp diary-feed-text', post.sentence));
    if (post.note) {
      detail.appendChild(el('div', 'board-note-text', '궁금한 점: ' + post.note));
    }
    var actions = el('div', 'writing-history-actions diary-feed-actions');
    var answerBtn = el('button', 'tool-pill-btn board-answer-btn',
      '💬 답변 ' + post.answerCount);
    answerBtn.type = 'button';
    actions.appendChild(answerBtn);
    var postTokens = loadJson(POST_TOKENS_KEY);
    if (postTokens[post.id]) {
      var delBtn = el('button', 'tool-pill-btn board-delete-btn', '내 글 삭제');
      delBtn.type = 'button';
      delBtn.addEventListener('click', function () {
        // Cycle 635: in-flight guard (like/help/submit parity) --
        // a double-tap fired two deletes and double toasts.
        if (delBtn.disabled) return;
        if (!deleteConfirmArmed(delBtn, '정말 삭제')) return; // cycle 687
        delBtn.disabled = true;
        ensureClient().then(function (client) {
          return client.deletePost(post.id, postTokens[post.id]);
        }).then(function (res) {
          if (!res.ok) { delBtn.disabled = false; delBtn.textContent = delBtn.dataset.deleteOrigLabel || '내 글 삭제'; reasonToast(res.reason); return; }
          var tokens = loadJson(POST_TOKENS_KEY);
          delete tokens[post.id];
          saveJson(POST_TOKENS_KEY, tokens);
          toast('글을 삭제했어요.');
          refreshBoard();
        }).catch(function () {
          delBtn.disabled = false;
          delBtn.textContent = delBtn.dataset.deleteOrigLabel || '내 글 삭제';
          reasonToast('error');
        });
      });
      actions.appendChild(delBtn);
    }
    detail.appendChild(actions);
    var answerBox = el('div', 'diary-comments hidden');
    detail.appendChild(answerBox);
    card.appendChild(detail);
    answerBtn.addEventListener('click', function () {
      if (!answerBox.classList.contains('hidden')) {
        answerBox.classList.add('hidden');
        return;
      }
      answerBox.classList.remove('hidden');
      loadAnswers(post, answerBox, answerBtn);
    });
    return card;
  }
  // Cycle 197: answer list is stateful (load-more pages, own
  // answer append, delete/accept in place) instead of reloading
  // page 1 — which hid answers past the old 100 cap, reset the
  // count to the loaded length, and (via renderBoard on accept)
  // closed the very list being read.
  // Cycle 640: per-box load generation. Closing and reopening
  // the answer list queues a second loadAnswers; without a
  // sequence guard the older response could land last and
  // overwrite the fresh list (and a load-more still in flight
  // from the previous open would merge its stale page into the
  // new state and clobber its cursor).
  function answerLoadDecision(requestSeq, currentSeq) {
    return requestSeq === currentSeq ? 'apply' : 'drop-stale';
  }
  function loadAnswers(post, box, answerBtn) {
    var seq = box._answerLoadSeq = (box._answerLoadSeq || 0) + 1;
    box.textContent = '';
    box.appendChild(el('div', 'quest-empty-row social-note', '답변을 불러오는 중이에요…'));
    ensureClient().then(function (client) {
      return client.fetchAnswers(post.id);
    }).then(function (res) {
      if (answerLoadDecision(seq, box._answerLoadSeq) !== 'apply') return;
      if (!res.ok) {
        box.textContent = '';
        box.appendChild(el('div', 'quest-empty-row social-note',
          res.reason === 'preparing'
            ? '첨삭 게시판을 준비 중이에요. 조금만 기다려 주세요.'
            : '답변을 불러오지 못했어요.'));
        return;
      }
      var restoredDraft = loadAnswerDraft(post.id);
      var state = {
        seq: seq,
        answers: res.answers, hasMore: !!res.hasMore,
        nextCursor: res.nextCursor || null, loadingMore: false,
        draft: restoredDraft, draftRestored: !!restoredDraft
      };
      post.answerCount = state.hasMore
        ? Math.max(post.answerCount || 0, state.answers.length)
        : state.answers.length;
      answerBtn.textContent = '💬 답변 ' + post.answerCount;
      renderAnswers(post, box, answerBtn, state);
    }).catch(function () {
      if (answerLoadDecision(seq, box._answerLoadSeq) !== 'apply') return;
      box.textContent = '';
      box.appendChild(el('div', 'quest-empty-row social-note', '답변을 불러오지 못했어요.'));
    });
  }
  function renderAnswers(post, box, answerBtn, state) {
    box.textContent = '';
    var list = el('div', 'diary-comment-list');
    if (!state.answers.length) {
      list.appendChild(el('div', 'quest-empty-row social-note',
        '아직 답변이 없어요. 첨삭을 남겨 보세요!'));
    }
    // Accepted answer first, then by helpful count (loaded set).
    var sorted = state.answers.slice().sort(function (a, b) {
      var aa = a.id === post.acceptedAnswerId ? 0 : 1;
      var bb = b.id === post.acceptedAnswerId ? 0 : 1;
      return aa - bb || b.helpfulCount - a.helpfulCount;
    });
    sorted.forEach(function (a) { list.appendChild(answerRow(post, a, box, answerBtn, state)); });
    box.appendChild(list);
    if (state.hasMore) {
      var moreBtn = el('button', 'tool-pill-btn board-answer-more',
        state.loadingMore ? '불러오는 중이에요…' : '답변 더 보기');
      moreBtn.type = 'button';
      moreBtn.disabled = !!state.loadingMore;
      moreBtn.addEventListener('click', function () {
        if (state.loadingMore || !state.nextCursor) return;
        state.loadingMore = true;
        renderAnswers(post, box, answerBtn, state);
        var seq = state.seq;
        ensureClient().then(function (client) {
          return client.fetchAnswers(post.id, state.nextCursor);
        }).then(function (res) {
          if (answerLoadDecision(seq, box._answerLoadSeq) !== 'apply') return;
          state.loadingMore = false;
          if (!res.ok) { reasonToast(res.reason); renderAnswers(post, box, answerBtn, state); return; }
          state.answers = helpers.mergePageAsc(state.answers, res.answers);
          state.hasMore = !!res.hasMore;
          state.nextCursor = res.nextCursor || null;
          post.answerCount = Math.max(post.answerCount || 0, state.answers.length);
          answerBtn.textContent = '💬 답변 ' + post.answerCount;
          renderAnswers(post, box, answerBtn, state);
        }).catch(function () {
          if (answerLoadDecision(seq, box._answerLoadSeq) !== 'apply') return;
          state.loadingMore = false;
          reasonToast('error');
          renderAnswers(post, box, answerBtn, state);
        });
      });
      box.appendChild(moreBtn);
    }
    var draftNote = null;
    if (state.draftRestored && state.draft) {
      draftNote = el('div', 'quest-empty-row social-note board-answer-draft-note',
        '작성 중이던 초안을 복원했어요. 제출하면 지워져요.');
      box.appendChild(draftNote);
    }
    var row = el('div', 'diary-comment-row');
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'diary-comment-input board-answer-input';
    input.maxLength = bdMaxLengthUnits(BOARD_ANSWER_MAX);
    input.placeholder = '첨삭 제안이나 답변을 입력하세요';
    input.setAttribute('aria-label', '답변 입력');
    input.setAttribute('enterkeyhint', 'send');
    input.setAttribute('autocomplete', 'off');
    input.value = state.draft || '';
    function autosaveAnswerDraft() {
      state.draft = input.value;
      saveAnswerDraft(post.id, input.value);
      if (!input.value.trim()) {
        state.draftRestored = false;
        if (draftNote && draftNote.parentNode) {
          draftNote.parentNode.removeChild(draftNote);
          draftNote = null;
        }
      }
    }
    input.addEventListener('input', autosaveAnswerDraft);
    input.addEventListener('compositionend', autosaveAnswerDraft);
    var send = el('button', 'tool-pill-btn diary-comment-send', '등록');
    send.type = 'button';
    function submit() {
      // Cycle 637: Enter calls submit() directly, bypassing the
      // disabled send button -- a double Enter (or Enter after a
      // tap) posted the same answer twice while in flight.
      if (send.disabled) return;
      var submittedText = input.value;
      if (!submittedText.trim()) return;
      send.disabled = true;
      ensureClient().then(function (client) {
        return client.answer(post.id, submittedText);
      }).then(function (r) {
        send.disabled = false;
        if (!r.ok) { reasonToast(r.reason); return; }
        if (r.answer && r.token) {
          var tokens = loadJson(ANSWER_TOKENS_KEY);
          tokens[r.answer.id] = r.token;
          saveJson(ANSWER_TOKENS_KEY, tokens);
        }
        var storedDraft = loadAnswerDraft(post.id);
        if (boardDraftClearDecision(submittedText, input.value) === 'clear' &&
            boardDraftClearDecision(submittedText, storedDraft) === 'clear') {
          state.draft = '';
          clearAnswerDraft(post.id);
        } else {
          state.draft = input.value !== submittedText ? input.value : storedDraft;
          saveAnswerDraft(post.id, state.draft);
        }
        state.draftRestored = false;
        window.dispatchEvent(new CustomEvent('kotoba:social-moment',
          { detail: { kind: 'board-answer' } }));
        if (r.answer) {
          state.answers = helpers.mergePageAsc(state.answers, [r.answer]);
          post.answerCount = (post.answerCount || 0) + 1;
          answerBtn.textContent = '💬 답변 ' + post.answerCount;
          renderAnswers(post, box, answerBtn, state);
        } else {
          loadAnswers(post, box, answerBtn);
        }
      }).catch(function () {
        send.disabled = false;
        reasonToast('error');
      });
    }
    send.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (window.KotobaImeEnterDecision && window.KotobaImeEnterDecision(e) === 'submit') { e.preventDefault(); submit(); }
    });
    row.appendChild(input);
    row.appendChild(send);
    box.appendChild(row);
  }
  function answerRow(post, answer, box, answerBtn, state) {
    var accepted = answer.id === post.acceptedAnswerId;
    var row = el('div', 'board-answer-line' + (accepted ? ' accepted' : ''));
    var head = el('div', 'board-answer-head');
    head.appendChild(el('span', 'diary-feed-nick', answer.nickname));
    if (accepted) head.appendChild(el('span', 'mini-tag board-solved-tag', '✅ 채택됨'));
    row.appendChild(head);
    row.appendChild(el('div', 'card-jp diary-feed-text', answer.body));
    var actions = el('div', 'board-answer-actions');
    var helpBtn = el('button', 'tool-pill-btn board-helpful-btn' + (answer.helpedByMe ? ' active' : ''),
      '👍 도움됨 ' + answer.helpfulCount);
    helpBtn.type = 'button';
    helpBtn.setAttribute('aria-pressed', String(answer.helpedByMe));
    helpBtn.addEventListener('click', function () {
      helpBtn.disabled = true;
      ensureClient().then(function (client) {
        return answer.helpedByMe
          ? client.unhelpful(answer.id, authorSecret())
          : client.helpful(answer.id, authorSecret());
      }).then(function (res) {
        helpBtn.disabled = false;
        if (!res.ok) { reasonToast(res.reason); return; }
        answer.helpedByMe = !answer.helpedByMe;
        var helped = helpedIds();
        if (answer.helpedByMe) helped.add(answer.id); else helped.delete(answer.id);
        saveHelpedIds(helped);
        if (boardClient) boardClient.helpedIds = helped;
        answer.helpfulCount = Math.max(0,
          answer.helpfulCount + (answer.helpedByMe ? 1 : -1));
        helpBtn.textContent = '👍 도움됨 ' + answer.helpfulCount;
        helpBtn.classList.toggle('active', answer.helpedByMe);
        helpBtn.setAttribute('aria-pressed', String(answer.helpedByMe));
      }).catch(function () {
        helpBtn.disabled = false;
        reasonToast('error');
      });
    });
    actions.appendChild(helpBtn);
    var postTokens = loadJson(POST_TOKENS_KEY);
    if (postTokens[post.id] && !accepted) {
      var acceptBtn = el('button', 'tool-pill-btn board-accept-btn', '채택하기');
      acceptBtn.type = 'button';
      acceptBtn.addEventListener('click', function () {
        if (acceptBtn.disabled) return;
        // Cycle 697: accepting sat beside 도움됨 and fired on one
        // tap; a mis-tap marked the post solved with no un-accept.
        // Arm first (정말 채택, 600ms dwell, 6s expiry, 687 parity).
        if (!deleteConfirmArmed(acceptBtn, '정말 채택')) return;
        acceptBtn.disabled = true;
        ensureClient().then(function (client) {
          return client.acceptAnswer(post.id, postTokens[post.id], answer.id);
        }).then(function (res) {
          if (!res.ok || res.data !== true) {
            acceptBtn.disabled = false;
            acceptBtn.textContent = '채택하기';
            reasonToast(res.reason || 'error'); return;
          }
          post.acceptedAnswerId = answer.id;
          window.dispatchEvent(new CustomEvent('kotoba:social-moment',
            { detail: { kind: 'board-accept' } }));
          toast('답변을 채택했어요!');
          // Update in place: a full renderBoard() would rebuild
          // the card and close the answer list being read.
          var card = box.closest ? box.closest('.board-post-card') : null;
          var cardHead = card && card.querySelector('.phone-card-head');
          if (cardHead && !cardHead.querySelector('.board-solved-tag')) {
            cardHead.appendChild(el('span', 'mini-tag board-solved-tag', '✅ 해결됨'));
          }
          renderAnswers(post, box, answerBtn, state);
        }).catch(function () {
          acceptBtn.disabled = false;
          acceptBtn.textContent = '채택하기';
          reasonToast('error');
        });
      });
      actions.appendChild(acceptBtn);
    }
    var answerTokens = loadJson(ANSWER_TOKENS_KEY);
    if (answerTokens[answer.id]) {
      var del = el('button', 'mp-chat-act board-answer-delete', '삭제');
      del.type = 'button';
      del.addEventListener('click', function () {
        if (del.disabled) return;
        if (!deleteConfirmArmed(del, '정말 삭제')) return; // cycle 687
        del.disabled = true;
        ensureClient().then(function (client) {
          return client.deleteAnswer(answer.id, answerTokens[answer.id]);
        }).then(function (res) {
          if (!res.ok) { del.disabled = false; del.textContent = del.dataset.deleteOrigLabel || '삭제'; reasonToast(res.reason); return; }
          var tokens = loadJson(ANSWER_TOKENS_KEY);
          delete tokens[answer.id];
          saveJson(ANSWER_TOKENS_KEY, tokens);
          state.answers = state.answers.filter(function (a) { return a.id !== answer.id; });
          post.answerCount = Math.max(0, (post.answerCount || 0) - 1);
          answerBtn.textContent = '💬 답변 ' + post.answerCount;
          renderAnswers(post, box, answerBtn, state);
        }).catch(function () {
          del.disabled = false;
          del.textContent = del.dataset.deleteOrigLabel || '삭제';
          reasonToast('error');
        });
      });
      actions.appendChild(del);
    }
    row.appendChild(actions);
    return row;
  }

  window.KotobaBoard = {
    core: BoardCore,
    isConfigured: function () { return configured && !!helpers; },
    mountBoard: mountBoard,
    refreshBoard: refreshBoard,
    // QA/capture only: render fake posts / force preparing state.
    _debugPosts: function (rows) {
      boardState.status = 'ready';
      boardState.posts = (rows || []).map(function (r) {
        var p = helpers ? bdDecodePost(r, helpers, null) : null;
        if (p) p.answerCount = r.answerCount || 0;
        return p;
      }).filter(Boolean);
      renderBoard();
      return boardState.posts.length;
    },
    _debugPreparing: function () {
      boardState.status = 'preparing';
      boardState.posts = [];
      renderBoard();
    },
    // QA/capture only: swap in a fake supabase-like client.
    _debugSetClient: function (client) {
      boardClient = makeClient(client);
      return true;
    }
  };
})();
