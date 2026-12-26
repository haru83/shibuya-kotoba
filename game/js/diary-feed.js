// Cycle 235: per-target reply draft autosave — comment/answer
// inputs only survived re-renders in memory (cycle 197 state.draft);
// switching phone tabs destroys the feed/board DOM, and reload or
// a crash lost a half-written comment/answer. Diary (233) and
// board compose (234) drafts persist; replies now do too, keyed
// by diary/post id in a capped, expiring map (see
// dfReplyDraftUpdate). Keys stay out of the save export.
// Cycle 229: idempotent community writes — a write that reached
// the server but whose response stalled (cycle 228 timeout) made
// the retry insert a duplicate diary/comment/post/answer. Each
// write now journals a pending intent {token, at} keyed by its
// content before inserting and reuses that delete token on retry;
// a retry first reconciles against the newest rows and adopts the
// already-landed row instead of inserting again (the reused token
// still deletes it). A 23505 from the optional unique index on
// delete_token_hash (supabase-idempotency.sql) reconciles the
// same way. Likes/helpful were already PK-idempotent.
// Cycle 228: community write + SDK-load timeout — reads already
// timed out (dfWithTimeout) but writes (share/comment/like/delete)
// and the SDK script load did not, so a stalled connection left
// send buttons disabled and the feed/board/multiplayer stuck in
// "connecting/loading" until reload. Writes now share the read
// timeout; the SDK load dedupes in-flight callers, times out, and
// clears its cache so a retry appends a fresh script.
// Cycle 198: exact feed counts — side queries capped at 1000 rows
// (explicit limit, or PostgREST's default max) undercounted likes/
// comments once a page's diaries passed 1000 combined, and could
// even unset likedByMe. Counts now come from embedded aggregates
// (diary_likes(count)) in the main query, with a range-paged side
// query fallback if the embed is unavailable.
// Cycle 197: comment/answer pagination — comments used to stop
// at the oldest 100 (asc + limit 100), so newer comments, their
// delete buttons and the true count became unreachable.
// Cycle 195: cursor pagination (더 보기) — the feed used to stop
// at the newest 30, so older diaries (incl. your own, for delete)
// became unreachable once 30 newer ones existed.
// Cycle 189: author_id is no longer selected (privacy); liked-by-me
// is tracked in a local id set instead of reading other authors.
// Cycle 187: multiplayer stage 3 — diary sharing feed + comments
// + likes (Supabase tables, anonymous guests, no auth).
//
// Writing-tab diaries can be shared to a public feed; anyone can
// read, comment and like. Deleting your own diary/comment needs the
// random delete token generated at insert time (only its SHA-256
// hash is stored server-side, checked by security-definer RPCs —
// see supabase-diary-schema.sql in the improvement folder).
//
// Until that SQL is applied the tables do not exist: every call
// fails soft and the feed shows a "preparing" state instead of
// breaking the game. Remote text renders via textContent only.
(function () {
  'use strict';

  /*DIARY-CORE-START*/
  var DIARY_BODY_MAX = 500;
  var DIARY_PROMPT_MAX = 120;
  var DIARY_COMMENT_MAX = 200;
  var DIARY_FEED_LIMIT = 30;
  var DIARY_COMMENT_PAGE = 50;
  var DIARY_SHARE_COOLDOWN_MS = 30000;
  var DIARY_COMMENT_COOLDOWN_MS = 5000;

  // Cycle 255: clamp to at most `max` code points (the server caps
  // count code points) without splitting a grapheme cluster: a
  // UTF-16 slice(0, 12) cut an emoji in half and left a lone
  // surrogate in nicknames, and a code-point cut still split flags,
  // skin tones and combining marks. Intl.Segmenter where available;
  // the code-point fallback at least never emits a lone surrogate.
  function dfClampGraphemes(s, max) {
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
  function dfMaxLengthUnits(max) {
    return max > 0 ? Math.floor(max) * 2 : 0;
  }
  function dfClampText(raw, max, keepNewlines) {
    var s = String(raw == null ? '' : raw)
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ');
    if (keepNewlines) {
      s = s.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n');
    } else {
      s = s.replace(/\s+/g, ' ');
    }
    s = s.trim();
    return dfClampGraphemes(s, max).trim();
  }
  // Clean user text for sharing: clamp + profanity filter (the
  // multiplayer core owns the word list; injected so this module
  // stays testable and the list lives in one place).
  function dfClean(raw, max, keepNewlines, filterFn) {
    var s = dfClampText(raw, max, keepNewlines);
    if (s && typeof filterFn === 'function') s = filterFn(s).trim();
    return s;
  }
  function dfIsUuid(s) {
    return typeof s === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  }
  // Missing table / schema cache / RPC: the SQL has not been
  // applied yet. Anything else is a plain failure.
  function dfIsMissingSchema(error) {
    if (!error) return false;
    var code = String(error.code || '');
    var msg = String(error.message || '');
    return code === '42P01' || code === 'PGRST205' || code === 'PGRST202' ||
      /does not exist|could not find the table|schema cache/i.test(msg);
  }
  // Embedded-aggregate rejection (relationship/column not in the
  // schema cache) is worth one plain retry; a timeout or network
  // failure is not — retrying would just double the wait.
  function dfIsEmbedError(error) {
    if (!error || dfIsMissingSchema(error)) return false;
    return /^(PGRST|42)/.test(String(error.code || ''));
  }
  function dfIsRateLimited(error) {
    if (!error) return false;
    return /rate_limited/i.test(String(error.message || ''));
  }
  // Cycle 195: keyset cursor for feed pagination. The cursor is
  // (created_at, id) of the last row of a page; ordering is
  // created_at desc, id desc, so the next page is everything
  // strictly after it. Validated strictly before it is interpolated
  // into a PostgREST or-filter (no filter injection via a tampered
  // cursor).
  function dfValidCursor(cursor) {
    return !!cursor && dfIsUuid(cursor.id) &&
      typeof cursor.createdAt === 'string' &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:?\d{2})$/.test(cursor.createdAt);
  }
  function dfCursorFilter(cursor) {
    if (!dfValidCursor(cursor)) return null;
    var ts = '"' + cursor.createdAt + '"';
    return 'created_at.lt.' + ts +
      ',and(created_at.eq.' + ts + ',id.lt.' + cursor.id + ')';
  }
  // Cycle 197: ascending twin for comments/answers (oldest first):
  // the next page is everything strictly after the cursor.
  function dfCursorFilterAsc(cursor) {
    if (!dfValidCursor(cursor)) return null;
    var ts = '"' + cursor.createdAt + '"';
    return 'created_at.gt.' + ts +
      ',and(created_at.eq.' + ts + ',id.gt.' + cursor.id + ')';
  }
  // Append a fetched page, dropping ids already shown (a refresh
  // racing a load-more, or rows shifting between pages, must not
  // duplicate cards).
  function dfMergePage(existing, page) {
    var seen = {};
    var out = [];
    (existing || []).concat(page || []).forEach(function (row) {
      if (!row || !row.id || seen[row.id]) return;
      seen[row.id] = 1;
      out.push(row);
    });
    return out;
  }
  // Ascending merge: dedup, then (createdAt, id) order. Sorting on
  // merge lets a just-posted own comment (newest) sit in the list
  // before the middle pages are loaded without breaking order
  // when those pages arrive later.
  function dfMergePageAsc(existing, page) {
    return dfMergePage(existing, page).sort(function (a, b) {
      if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
  }
  // PostgREST embedded aggregate: select('...,diary_likes(count)')
  // returns diary_likes: [{count: N}] computed server-side, so the
  // count is exact no matter how many rows exist (cycle 198).
  function dfEmbeddedCount(raw, key) {
    var v = raw && raw[key];
    if (!Array.isArray(v) || !v.length) return null;
    var c = v[0] && v[0].count;
    return typeof c === 'number' && Number.isFinite(c) && c >= 0
      ? Math.floor(c) : null;
  }
  // Fallback exact counts when the embedded aggregate is rejected
  // (e.g. relationship not in the schema cache): page the side
  // table with range() until a short page, instead of one capped
  // query. Ordering by the parent column keeps groups contiguous,
  // so per-parent counts stay exact across page boundaries.
  // Resolves to {parentId: count}, or null on any error (counts
  // are best-effort; the feed itself must still show).
  var DF_SIDE_PAGE = 1000;
  var DF_SIDE_MAX_PAGES = 100;
  function dfSideCounts(client, table, col, ids) {
    var counts = {};
    ids.forEach(function (id) { counts[id] = 0; });
    var page = 0;
    function step() {
      var from = page * DF_SIDE_PAGE;
      var query;
      try {
        query = client.from(table).select(col)

          .in(col, ids)
          .order(col, { ascending: true })
          .range(from, from + DF_SIDE_PAGE - 1);
      } catch (e) { return Promise.resolve(null); }
      return query.then(function (res) {
          if (res.error || !Array.isArray(res.data)) return null;
          res.data.forEach(function (row) {
            if (Object.prototype.hasOwnProperty.call(counts, row[col])) {
              counts[row[col]] += 1;
            }
          });
          page += 1;
          if (res.data.length === DF_SIDE_PAGE && page < DF_SIDE_MAX_PAGES) {
            return step();
          }
          return counts;
        })
        .catch(function () { return null; });
    }
    return step();
  }
  function dfRandomToken(randomBytes) {
    var bytes;
    if (typeof randomBytes === 'function') bytes = randomBytes(24);
    else if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      bytes = crypto.getRandomValues(new Uint8Array(24));
    } else {
      bytes = new Uint8Array(24);
      for (var i = 0; i < 24; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes).map(function (b) {
      return ('0' + (b & 255).toString(16)).slice(-2);
    }).join('');
  }
  function dfSha256Hex(text) {
    var subtle = typeof crypto !== 'undefined' && crypto.subtle;
    if (!subtle) return Promise.reject(new Error('crypto unavailable'));
    return subtle.digest('SHA-256', new TextEncoder().encode(text))
      .then(function (buf) {
        return Array.from(new Uint8Array(buf)).map(function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('');
      });
  }
  // Remote rows are untrusted: validate + re-filter before render
  // (a modified client must not push raw text into other DOMs).
  function dfDecodeDiary(raw, filterFn) {
    if (!raw || typeof raw !== 'object' || !dfIsUuid(raw.id)) return null;
    var body = dfClean(raw.body, DIARY_BODY_MAX, true, filterFn);
    if (!body) return null;
    var score = typeof raw.score === 'number' && Number.isFinite(raw.score)
      ? Math.max(0, Math.min(100, Math.round(raw.score))) : null;
    return {
      id: raw.id,
      nickname: dfClampText(raw.nickname, 12, false) || '게스트',
      prompt: dfClean(raw.prompt, DIARY_PROMPT_MAX, false, filterFn),
      body: body,
      score: score,
      createdAt: typeof raw.created_at === 'string' ? raw.created_at : '',
      likeCount: dfEmbeddedCount(raw, 'diary_likes') || 0,
      commentCount: dfEmbeddedCount(raw, 'diary_comments') || 0,
      likedByMe: false
    };
  }
  function dfDecodeComment(raw, filterFn) {
    if (!raw || typeof raw !== 'object' || !dfIsUuid(raw.id)) return null;
    var body = dfClean(raw.body, DIARY_COMMENT_MAX, false, filterFn);
    if (!body) return null;
    return {
      id: raw.id,
      diaryId: dfIsUuid(raw.diary_id) ? raw.diary_id : '',
      nickname: dfClampText(raw.nickname, 12, false) || '게스트',
      body: body,
      createdAt: typeof raw.created_at === 'string' ? raw.created_at : ''
    };
  }

  // Cycle 228: reject with a coded timeout so _fail can tell a
  // stall apart from a server error; clear the timer on settle.
  function dfWithTimeout(promise, ms) {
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
  function dfIsTimeout(error) {
    return !!(error && (error.code === 'timeout' ||
      error.message === 'timeout'));
  }
  // Cycle 229: pending-write intent journal (see header). The key
  // is content-derived and local-only; the token inside is the
  // row's delete credential, so the journal must never leave this
  // device (it is not part of the save export allowlist).
  var DF_INTENT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  // Server created_at vs client clock: allow a little skew when
  // deciding whether a matching row could be our landed write.
  var DF_INTENT_SKEW_MS = 90000;
  function dfIntentKey(parts) {
    return (parts || []).map(function (p) {
      return p == null ? '' : String(p);
    }).join('\u0001');
  }
  function dfIntentFresh(intent, now) {
    return !!(intent && typeof intent.token === 'string' && intent.token &&
      typeof intent.at === 'number' && Number.isFinite(intent.at) &&
      now - intent.at < DF_INTENT_TTL_MS &&
      intent.at - now < DF_INTENT_SKEW_MS);
  }
  function dfMemoryIntentStore() {
    var map = {};
    return {
      get: function (key) { return map[key] || null; },
      set: function (key, value) { map[key] = value; },
      del: function (key) { delete map[key]; }
    };
  }
  // First row (newest first) matching the intent content and
  // created no earlier than sinceMs — our already-landed write.
  function dfMatchIntentRow(rows, match, sinceMs) {
    var list = rows || [];
    for (var i = 0; i < list.length; i++) {
      var row = list[i];
      if (!row || !match(row)) continue;
      var t = Date.parse(row.createdAt || row.created_at || '');
      if (Number.isFinite(t) && t >= sinceMs) return row;
    }
    return null;
  }
  // Client over a supabase-js-like client (mocked in stub tests).
  // opts: { client, authorId, getNickname, filterFn, hashFn,
  //         randomBytes, now }
  function DiaryFeedClient(opts) {
    this.client = opts.client;
    this.authorId = opts.authorId;
    this.getNickname = opts.getNickname || function () { return '게스트'; };
    this.filterFn = opts.filterFn || null;
    this.hashFn = opts.hashFn || dfSha256Hex;
    this.randomBytes = opts.randomBytes || null;
    this.now = opts.now || function () { return Date.now(); };
    this.timeoutMs = opts.timeoutMs || 10000;
    this.likedIds = opts.likedIds || new Set();
    this.intentStore = opts.intentStore || dfMemoryIntentStore();
    this._writeInflight = {};
    this.lastShareAt = 0;
    this.lastCommentAt = 0;
  }
  DiaryFeedClient.prototype._fail = function (error) {
    if (dfIsTimeout(error)) return { ok: false, reason: 'timeout', error: error };
    if (dfIsMissingSchema(error)) return { ok: false, reason: 'preparing' };
    if (dfIsRateLimited(error)) return { ok: false, reason: 'rate' };
    return { ok: false, reason: 'error', error: error };
  };
  // Cycle 229: newest rows of a table for intent reconciliation.
  // Resolves {ok:true, rows} or a _fail result — a failed
  // reconcile must block the retry insert, not fall through to a
  // blind duplicate.
  DiaryFeedClient.prototype._recentRows = function (table, cols, eqCol, eqVal, decode) {
    var self = this;
    var query;
    try { query = this.client.from(table).select(cols); }
    catch (e) { return Promise.resolve(self._fail(e)); }
    if (eqCol) query = query.eq(eqCol, eqVal);
    query = query.order('created_at', { ascending: false })
      .order('id', { ascending: false });
    return dfWithTimeout(query.limit(30).then(function (res) {
      if (res.error) return self._fail(res.error);
      return {
        ok: true,
        rows: (res.data || []).map(decode).filter(Boolean)
      };
    }).catch(function (e) { return self._fail(e); }), this.timeoutMs)
      .catch(function (e) { return self._fail(e); });
  };
  // Cycle 229: run one insert idempotently.
  // spec: { key, reconcile(sinceMs) -> Promise<{ok,row?}|fail>,
  //         insert(token) -> Promise<res>, build(row, token, deduped) }
  DiaryFeedClient.prototype._idempotentWrite = function (spec) {
    var self = this;
    var key = spec.key;
    if (this._writeInflight[key]) return this._writeInflight[key];
    var promise = Promise.resolve().then(function () {
      return self._idempotentWriteInner(spec);
    }).then(function (res) {
      delete self._writeInflight[key];
      return res;
    }, function (e) {
      delete self._writeInflight[key];
      return self._fail(e);
    });
    this._writeInflight[key] = promise;
    return promise;
  };
  DiaryFeedClient.prototype._idempotentWriteInner = function (spec) {
    var self = this;
    var store = this.intentStore;
    var now = this.now();
    var intent = null;
    try { intent = store.get(spec.key); } catch (e) { intent = null; }
    var existing = dfIntentFresh(intent, now);
    if (intent && !existing) {
      try { store.del(spec.key); } catch (e) { /* ignore */ }
    }
    var token = existing ? intent.token : dfRandomToken(this.randomBytes);
    var sinceMs = (existing ? intent.at : now) - DF_INTENT_SKEW_MS;
    function clearIntent() {
      try { store.del(spec.key); } catch (e) { /* ignore */ }
    }
    function attemptInsert() {
      if (!existing) {
        // Journal before the request leaves: if the response is
        // lost, the retry reuses this token and reconciles.
        try { store.set(spec.key, { token: token, at: now }); } catch (e) { /* ignore */ }
      }
      return dfWithTimeout(Promise.resolve()
        .then(function () { return spec.insert(token); })
        .then(function (res) {
          if (res && res.error) {
            if (String(res.error.code || '') === '23505') {
              // Unique delete_token_hash index: this exact write
              // already landed. Adopt its row if we can see it.
              return spec.reconcile(sinceMs).then(function (rec) {
                clearIntent();
                if (rec.ok && rec.row) return spec.build(rec.row, token, true);
                return self._fail(res.error);
              });
            }
            // Definitive or unknown failure: keep the intent so a
            // retry reconciles before inserting again.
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
  // shown. Fetches LIMIT+1 rows so hasMore is exact, not guessed
  // from a full page.
  DiaryFeedClient.prototype.fetchFeed = function (cursor) {
    var self = this;
    return this._fetchFeed(cursor, true).then(function (res) {
      // Embedded counts rejected (relationship missing from the
      // schema cache): retry once without them and aggregate via
      // the range-paged fallback. A missing table is not retried:
      // the plain query would fail the same way ("preparing").
      if (res.ok || !dfIsEmbedError(res.error)) {
        return res.ok ? res : self._fail(res.error);
      }
      return self._fetchFeed(cursor, false).then(function (retry) {
        return retry.ok ? retry : self._fail(retry.error);
      });
    });
  };
  DiaryFeedClient.prototype._fetchFeed = function (cursor, withCounts) {
    var self = this;
    var query = this.client.from('diaries')
      .select('id,nickname,prompt,body,score,created_at' +
        (withCounts ? ',diary_likes(count),diary_comments(count)' : ''))
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });
    var filter = dfCursorFilter(cursor);
    if (filter) query = query.or(filter);
    return dfWithTimeout(query
      .limit(DIARY_FEED_LIMIT + 1)
      .then(function (res) {
        if (res.error) return { ok: false, error: res.error };
        var raw = res.data || [];
        var hasMore = raw.length > DIARY_FEED_LIMIT;
        var pageRows = raw.slice(0, DIARY_FEED_LIMIT);
        var last = pageRows[pageRows.length - 1];
        var nextCursor = last
          ? { createdAt: last.created_at, id: last.id } : null;
        var diaries = pageRows
          .map(function (r) { return dfDecodeDiary(r, self.filterFn); })
          .filter(Boolean);
        // likedByMe is local state (cycle 189): never derive it
        // from side rows, which a row cap could truncate away.
        diaries.forEach(function (d) {
          d.likedByMe = self.likedIds.has(d.id);
        });
        var done = { ok: true, diaries: diaries, hasMore: hasMore, nextCursor: nextCursor };
        // Embed keys absent from the rows (stripped somewhere):
        // fall through to the exact side aggregation.
        var embedOk = withCounts && pageRows.every(function (r) {
          return Array.isArray(r.diary_likes) && Array.isArray(r.diary_comments);
        });
        if (embedOk || !diaries.length) return done;
        var ids = diaries.map(function (d) { return d.id; });
        return Promise.all([
          dfSideCounts(self.client, 'diary_likes', 'diary_id', ids),
          dfSideCounts(self.client, 'diary_comments', 'diary_id', ids)
        ]).then(function (parts) {
          diaries.forEach(function (d) {
            if (parts[0]) d.likeCount = parts[0][d.id] || 0;
            if (parts[1]) d.commentCount = parts[1][d.id] || 0;
          });
          return done;
        });
      })
      .catch(function (e) { return { ok: false, error: e }; }), this.timeoutMs)
      .catch(function (e) { return { ok: false, error: e }; });
  };
  // cursor (optional): {createdAt, id} of the last comment shown.
  // Fetches PAGE+1 rows so hasMore is exact (cycle 197).
  DiaryFeedClient.prototype.fetchComments = function (diaryId, cursor) {
    var self = this;
    if (!dfIsUuid(diaryId)) return Promise.resolve({ ok: false, reason: 'invalid' });
    var query = this.client.from('diary_comments')
      .select('id,diary_id,nickname,body,created_at')
      .eq('diary_id', diaryId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true });
    var filter = dfCursorFilterAsc(cursor);
    if (filter) query = query.or(filter);
    return dfWithTimeout(query
      .limit(DIARY_COMMENT_PAGE + 1)
      .then(function (res) {
        if (res.error) return self._fail(res.error);
        var raw = res.data || [];
        var hasMore = raw.length > DIARY_COMMENT_PAGE;
        var pageRows = raw.slice(0, DIARY_COMMENT_PAGE);
        var last = pageRows[pageRows.length - 1];
        return {
          ok: true,
          comments: pageRows
            .map(function (r) { return dfDecodeComment(r, self.filterFn); })
            .filter(Boolean),
          hasMore: hasMore,
          nextCursor: last ? { createdAt: last.created_at, id: last.id } : null
        };
      })
      .catch(function (e) { return self._fail(e); }), this.timeoutMs)
      .catch(function (e) { return self._fail(e); });
  };
  // entry: {prompt, body, score}. Returns {ok, diary, token} — the
  // token stays on this device and is the only delete credential.
  DiaryFeedClient.prototype.share = function (entry) {
    var self = this;
    var body = dfClean(entry && entry.body, DIARY_BODY_MAX, true, this.filterFn);
    if (!body) return Promise.resolve({ ok: false, reason: 'empty' });
    var now = this.now();
    if (now - this.lastShareAt < DIARY_SHARE_COOLDOWN_MS) {
      return Promise.resolve({ ok: false, reason: 'cooldown' });
    }
    var score = entry && typeof entry.score === 'number' && Number.isFinite(entry.score)
      ? Math.max(0, Math.min(100, Math.round(entry.score))) : null;
    var prompt = dfClean(entry && entry.prompt, DIARY_PROMPT_MAX, false, this.filterFn);
    var nickname = dfClampText(this.getNickname(), 12, false) || '게스트';
    return this._idempotentWrite({
      key: dfIntentKey(['diary', prompt, body, score]),
      reconcile: function (sinceMs) {
        return self._recentRows('diaries',
          'id,nickname,prompt,body,score,created_at', null, null,
          function (r) { return dfDecodeDiary(r, self.filterFn); })
          .then(function (res) {
            if (!res.ok) return res;
            return {
              ok: true,
              row: dfMatchIntentRow(res.rows, function (d) {
                return d.nickname === nickname && d.body === body &&
                  d.prompt === prompt && d.score === score;
              }, sinceMs)
            };
          });
      },
      insert: function (token) {
        return self.hashFn(token).then(function (hash) {
          return self.client.from('diaries').insert({
            author_id: self.authorId,
            nickname: nickname,
            prompt: prompt,
            body: body,
            score: score,
            delete_token_hash: hash
          }).select('id,created_at').single();
        });
      },
      build: function (row, token, deduped) {
        self.lastShareAt = self.now();
        return { ok: true, id: row && row.id, token: token, deduped: !!deduped };
      }
    });
  };
  DiaryFeedClient.prototype.comment = function (diaryId, rawBody) {
    var self = this;
    if (!dfIsUuid(diaryId)) return Promise.resolve({ ok: false, reason: 'invalid' });
    var body = dfClean(rawBody, DIARY_COMMENT_MAX, false, this.filterFn);
    if (!body) return Promise.resolve({ ok: false, reason: 'empty' });
    var now = this.now();
    if (now - this.lastCommentAt < DIARY_COMMENT_COOLDOWN_MS) {
      return Promise.resolve({ ok: false, reason: 'cooldown' });
    }
    var nickname = dfClampText(this.getNickname(), 12, false) || '게스트';
    return this._idempotentWrite({
      key: dfIntentKey(['diary-comment', diaryId, body]),
      reconcile: function (sinceMs) {
        return self._recentRows('diary_comments',
          'id,diary_id,nickname,body,created_at', 'diary_id', diaryId,
          function (r) { return dfDecodeComment(r, self.filterFn); })
          .then(function (res) {
            if (!res.ok) return res;
            return {
              ok: true,
              row: dfMatchIntentRow(res.rows, function (c) {
                return c.nickname === nickname && c.body === body;
              }, sinceMs)
            };
          });
      },
      insert: function (token) {
        return self.hashFn(token).then(function (hash) {
          return self.client.from('diary_comments').insert({
            diary_id: diaryId,
            author_id: self.authorId,
            nickname: nickname,
            body: body,
            delete_token_hash: hash
          }).select('id,created_at').single();
        });
      },
      build: function (row, token, deduped) {
        self.lastCommentAt = self.now();
        return {
          ok: true,
          comment: dfDecodeComment({
            id: row && row.id, diary_id: diaryId,
            nickname: nickname,
            body: body,
            created_at: row && (row.created_at || row.createdAt)
          }, self.filterFn),
          token: token,
          deduped: !!deduped
        };
      }
    });
  };
  DiaryFeedClient.prototype.like = function (diaryId, authorSecret) {
    var self = this;
    if (!dfIsUuid(diaryId)) return Promise.resolve({ ok: false, reason: 'invalid' });
    return dfWithTimeout(this.hashFn(authorSecret).then(function (hash) {
      return self.client.from('diary_likes').insert({
        diary_id: diaryId, author_id: self.authorId, author_token_hash: hash
      });
    }).then(function (res) {
      if (res && res.error) {
        // Already liked (PK conflict) is success from the UI's view.
        if (String(res.error.code || '') === '23505') return { ok: true, already: true };
        return self._fail(res.error);
      }
      return { ok: true };
    }).catch(function (e) { return self._fail(e); }), this.timeoutMs).catch(function (e) { return self._fail(e); });
  };
  DiaryFeedClient.prototype.unlike = function (diaryId, authorSecret) {
    var self = this;
    if (!dfIsUuid(diaryId)) return Promise.resolve({ ok: false, reason: 'invalid' });
    return dfWithTimeout(this.client.rpc('unlike_diary', {
      p_diary_id: diaryId, p_author_id: this.authorId, p_token: authorSecret
    }).then(function (res) {
      if (res.error) return self._fail(res.error);
      return { ok: true, removed: res.data === true };
    }).catch(function (e) { return self._fail(e); }), this.timeoutMs).catch(function (e) { return self._fail(e); });
  };
  DiaryFeedClient.prototype.deleteDiary = function (diaryId, token) {
    var self = this;
    if (!dfIsUuid(diaryId) || !token) return Promise.resolve({ ok: false, reason: 'invalid' });
    return dfWithTimeout(this.client.rpc('delete_diary', { p_id: diaryId, p_token: token })
      .then(function (res) {
        if (res.error) return self._fail(res.error);
        return { ok: true, removed: res.data === true };
      })
      .catch(function (e) { return self._fail(e); }), this.timeoutMs).catch(function (e) { return self._fail(e); });
  };
  DiaryFeedClient.prototype.deleteComment = function (commentId, token) {
    var self = this;
    if (!dfIsUuid(commentId) || !token) return Promise.resolve({ ok: false, reason: 'invalid' });
    return dfWithTimeout(this.client.rpc('delete_diary_comment', { p_id: commentId, p_token: token })
      .then(function (res) {
        if (res.error) return self._fail(res.error);
        return { ok: true, removed: res.data === true };
      })
      .catch(function (e) { return self._fail(e); }), this.timeoutMs).catch(function (e) { return self._fail(e); });
  };

  // Cycle 235: per-target reply drafts. Pure map core shared by
  // diary comments (here) and board answers (board.js via core):
  // {targetId: {body, at}}, 7-day TTL, newest 50 kept, corrupt /
  // expired / future-skewed entries pruned on every read/write.
  var DF_REPLY_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  var DF_REPLY_DRAFT_MAX_ENTRIES = 50;
  function dfReplyDraftsPrune(map, maxBody, nowMs) {
    var out = {};
    if (!map || typeof map !== 'object' || Array.isArray(map)
        || !isFinite(nowMs)) return out;
    var cap = isFinite(maxBody) && maxBody > 0 ? maxBody : DIARY_COMMENT_MAX;
    var rows = [];
    Object.keys(map).forEach(function (id) {
      var rec = map[id];
      if (!dfIsUuid(id) || !rec || typeof rec.body !== 'string'
          || !rec.body.trim() || !isFinite(rec.at)
          || nowMs - rec.at > DF_REPLY_DRAFT_TTL_MS
          || rec.at - nowMs > DF_REPLY_DRAFT_TTL_MS) return;
      rows.push({ id: id, body: dfClampGraphemes(rec.body, cap), at: rec.at });
    });
    rows.sort(function (a, b) { return b.at - a.at; });
    rows.slice(0, DF_REPLY_DRAFT_MAX_ENTRIES).forEach(function (r) {
      out[r.id] = { body: r.body, at: r.at };
    });
    return out;
  }
  function dfReplyDraftUpdate(map, targetId, body, maxBody, nowMs) {
    var out = dfReplyDraftsPrune(map, maxBody, nowMs);
    if (!dfIsUuid(targetId) || !isFinite(nowMs)) return out;
    var cap = isFinite(maxBody) && maxBody > 0 ? maxBody : DIARY_COMMENT_MAX;
    if (typeof body === 'string' && body.trim()) {
      out[targetId] = { body: dfClampGraphemes(body, cap), at: nowMs };
      out = dfReplyDraftsPrune(out, maxBody, nowMs);
    } else {
      delete out[targetId];
    }
    return out;
  }
  function dfReplyDraftFor(map, targetId, maxBody, nowMs) {
    var clean = dfReplyDraftsPrune(map, maxBody, nowMs);
    var rec = dfIsUuid(targetId) ? clean[targetId] : null;
    return rec ? rec.body : '';
  }

  var DiaryCore = {
    BODY_MAX: DIARY_BODY_MAX, PROMPT_MAX: DIARY_PROMPT_MAX,
    COMMENT_MAX: DIARY_COMMENT_MAX, FEED_LIMIT: DIARY_FEED_LIMIT,
    COMMENT_PAGE: DIARY_COMMENT_PAGE,
    SHARE_COOLDOWN_MS: DIARY_SHARE_COOLDOWN_MS,
    COMMENT_COOLDOWN_MS: DIARY_COMMENT_COOLDOWN_MS,
    clampText: dfClampText, clean: dfClean, isUuid: dfIsUuid,
    clampGraphemes: dfClampGraphemes, maxLengthUnits: dfMaxLengthUnits,
    isMissingSchema: dfIsMissingSchema, isRateLimited: dfIsRateLimited,
    isEmbedError: dfIsEmbedError,
    randomToken: dfRandomToken, sha256Hex: dfSha256Hex,
    decodeDiary: dfDecodeDiary, decodeComment: dfDecodeComment,
    validCursor: dfValidCursor, cursorFilter: dfCursorFilter,
    cursorFilterAsc: dfCursorFilterAsc,
    mergePage: dfMergePage, mergePageAsc: dfMergePageAsc,
    embeddedCount: dfEmbeddedCount, sideCounts: dfSideCounts,
    withTimeout: dfWithTimeout, isTimeout: dfIsTimeout,
    intentKey: dfIntentKey, intentFresh: dfIntentFresh,
    memoryIntentStore: dfMemoryIntentStore,
    matchIntentRow: dfMatchIntentRow,
    INTENT_TTL_MS: DF_INTENT_TTL_MS, INTENT_SKEW_MS: DF_INTENT_SKEW_MS,
    replyDraftsPrune: dfReplyDraftsPrune,
    replyDraftUpdate: dfReplyDraftUpdate,
    replyDraftFor: dfReplyDraftFor,
    REPLY_DRAFT_TTL_MS: DF_REPLY_DRAFT_TTL_MS,
    REPLY_DRAFT_MAX_ENTRIES: DF_REPLY_DRAFT_MAX_ENTRIES,
    Client: DiaryFeedClient
  };
  /*DIARY-CORE-END*/

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DiaryCore;
    return;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // ---- Browser client ----
  var config = window.KotobaMultiplayerConfig || {};
  var configured = !!(config.supabaseUrl && config.supabaseAnonKey);
  var SHARED_KEY = 'kotoba_diary_shared_v1';   // entryId -> {diaryId, token}
  var COMMENT_TOKENS_KEY = 'kotoba_diary_comment_tokens_v1'; // commentId -> token
  var AUTHOR_SECRET_KEY = 'kotoba_diary_author_secret_v1';
  var LIKED_KEY = 'kotoba_diary_liked_v1'; // diaryIds liked on this device (cycle 189)
  // Cycle 229: pending-write intents (key -> {token, at}); holds
  // delete tokens, so it stays out of the save export allowlist.
  var INTENTS_KEY = 'kotoba_write_intents_v1';
  // Cycle 235: per-diary comment drafts (diaryId -> {body, at}).
  var COMMENT_DRAFTS_KEY = 'kotoba_diary_comment_drafts_v1';
  function loadCommentDraft(diaryId) {
    var map = loadJson(COMMENT_DRAFTS_KEY, {});
    var body = dfReplyDraftFor(map, diaryId, DIARY_COMMENT_MAX, Date.now());
    // Persist the pruned map so expired drafts do not linger.
    saveJson(COMMENT_DRAFTS_KEY,
      dfReplyDraftsPrune(map, DIARY_COMMENT_MAX, Date.now()));
    return body;
  }
  function saveCommentDraft(diaryId, body) {
    saveJson(COMMENT_DRAFTS_KEY, dfReplyDraftUpdate(
      loadJson(COMMENT_DRAFTS_KEY, {}), diaryId, body,
      DIARY_COMMENT_MAX, Date.now()));
  }
  function clearCommentDraft(diaryId) { saveCommentDraft(diaryId, ''); }

  function loadJson(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || 'null');
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function saveJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }
  function authorId() {
    try {
      var id = localStorage.getItem('kotoba_mp_id');
      if (id) return id;
    } catch (e) { /* fall through */ }
    return 'g-diary-guest';
  }
  function authorSecret() {
    var s = null;
    try { s = localStorage.getItem(AUTHOR_SECRET_KEY); } catch (e) { /* ignore */ }
    if (!s) {
      s = dfRandomToken();
      try { localStorage.setItem(AUTHOR_SECRET_KEY, s); } catch (e) { /* ignore */ }
    }
    return s;
  }
  function sharedMap() {
    var m = loadJson(SHARED_KEY, {});
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  }
  function likedIds() {
    var v = loadJson(LIKED_KEY, []);
    return new Set(Array.isArray(v) ? v.filter(dfIsUuid) : []);
  }
  function saveLikedIds(set) { saveJson(LIKED_KEY, Array.from(set).slice(-500)); }
  function commentTokens() {
    var m = loadJson(COMMENT_TOKENS_KEY, {});
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  }
  // Cycle 229: localStorage-backed intent journal shared by the
  // diary and board clients (board reads the same key). Expired
  // intents are pruned on write; the map is capped so a stuck
  // journal cannot grow without bound.
  function writeIntentStore() {
    function load() {
      var m = loadJson(INTENTS_KEY, {});
      return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
    }
    return {
      get: function (key) { return load()[key] || null; },
      set: function (key, value) {
        var m = load();
        var now = Date.now();
        Object.keys(m).forEach(function (k) {
          if (!dfIntentFresh(m[k], now)) delete m[k];
        });
        m[key] = value;
        var keys = Object.keys(m);
        if (keys.length > 50) {
          keys.sort(function (a, b) { return (m[a].at || 0) - (m[b].at || 0); });
          keys.slice(0, keys.length - 50).forEach(function (k) { delete m[k]; });
        }
        saveJson(INTENTS_KEY, m);
      },
      del: function (key) {
        var m = load();
        if (key in m) { delete m[key]; saveJson(INTENTS_KEY, m); }
      }
    };
  }
  function myDiaryTokens() {
    // diaryId -> token, from the shared-entry map.
    var out = {};
    var m = sharedMap();
    Object.keys(m).forEach(function (entryId) {
      if (m[entryId] && m[entryId].diaryId) out[m[entryId].diaryId] = m[entryId].token;
    });
    return out;
  }
  function toast(msg) {
    if (window.KotobaGame && window.KotobaGame.showToast) {
      window.KotobaGame.showToast(msg);
    }
  }
  // Cycle 687: single-tap irreversible deletes (diary/comment here,
  // board post/answer, writing history, ema) fired on one tap -- a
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
  function t(text) {
    return window.KotobaI18n && window.KotobaI18n.t
      ? window.KotobaI18n.t(text) : text;
  }

  var supabaseClient = null;
  var feedClient = null;
  var scriptVersion = '';
  try {
    var vm = document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/);
    if (vm) scriptVersion = '?v=' + vm[1];
  } catch (e) { /* unversioned */ }
  // Cycle 228: one in-flight load shared by all callers; a stalled
  // script (neither load nor error) times out and clears the cache
  // + element so the next attempt retries instead of hanging.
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
  function ensureClient() {
    if (!configured) return Promise.reject(new Error('unconfigured'));
    if (feedClient) return Promise.resolve(feedClient);
    return loadSdk().then(function () {
      if (!supabaseClient) {
        supabaseClient = window.supabase.createClient(
          config.supabaseUrl, config.supabaseAnonKey,
          { auth: { persistSession: false, autoRefreshToken: false } });
      }
      var mpCore = window.KotobaMultiplayer && window.KotobaMultiplayer.core;
      feedClient = new DiaryFeedClient({
        client: supabaseClient,
        authorId: authorId(),
        likedIds: likedIds(),
        getNickname: function () {
          return window.KotobaMultiplayer && window.KotobaMultiplayer.getNickname
            ? window.KotobaMultiplayer.getNickname() : '게스트';
        },
        filterFn: mpCore ? mpCore.filterProfanity : null,
        intentStore: writeIntentStore()
      });
      return feedClient;
    });
  }

  function reasonToast(reason) {
    if (reason === 'preparing') toast('일기 공유 피드를 준비 중이에요. 조금만 기다려 주세요.');
    else if (reason === 'cooldown' || reason === 'rate') toast('너무 빨리 올리고 있어요. 잠시만 기다려 주세요.');
    else if (reason === 'empty') toast('공유할 내용이 없어요.');
    else toast('연결에 실패했어요. 잠시 후 다시 시도해 주세요.');
  }

  // Cycle 639: share/unshare wrote back the shared-token map
  // snapshot taken before the async request, so sharing two
  // entries concurrently (or share + unshare) let the later
  // write clobber the earlier token -- the diary stayed public
  // but its delete token was lost, so it could never be
  // unshared and re-sharing duplicated it. Reload the map at
  // write time (board.js token writes already do), and keep
  // one in-flight operation per entry so a re-rendered button
  // cannot double-share the same entry.
  var shareInFlight = {};
  // Share one writing-history entry. Resolves {ok, reason?}.
  function shareEntry(entry) {
    if (!configured) { reasonToast('preparing'); return Promise.resolve({ ok: false, reason: 'preparing' }); }
    if (entry && entry.id && sharedMap()[entry.id]) {
      return Promise.resolve({ ok: true, already: true });
    }
    if (entry && entry.id && shareInFlight[entry.id]) {
      return shareInFlight[entry.id];
    }
    var pending = ensureClient().then(function (client) {
      return client.share({
        prompt: entry && entry.prompt,
        body: entry && (entry.improved || entry.original),
        score: entry && entry.score
      });
    }).then(function (res) {
      if (!res.ok) { reasonToast(res.reason); return res; }
      if (entry && entry.id && res.id) {
        var map = sharedMap();
        map[entry.id] = { diaryId: res.id, token: res.token };
        saveJson(SHARED_KEY, map);
      }
      window.dispatchEvent(new CustomEvent('kotoba:social-moment',
        { detail: { kind: 'diary-share' } }));
      toast('일기를 피드에 공유했어요!');
      refreshFeed();
      return res;
    }).catch(function () {
      reasonToast('error');
      return { ok: false, reason: 'error' };
    });
    if (entry && entry.id) {
      shareInFlight[entry.id] = pending;
      pending.then(function () { delete shareInFlight[entry.id]; });
    }
    return pending;
  }
  function unshareEntry(entryId) {
    var rec = sharedMap()[entryId];
    if (!rec) return Promise.resolve({ ok: true, already: true });
    if (shareInFlight[entryId]) return shareInFlight[entryId];
    var pending = ensureClient().then(function (client) {
      return client.deleteDiary(rec.diaryId, rec.token);
    }).then(function (res) {
      if (!res.ok) { reasonToast(res.reason); return res; }
      var map = sharedMap();
      // Only drop the record we actually deleted; a re-share
      // that landed meanwhile owns a newer diary/token.
      if (map[entryId] && map[entryId].diaryId === rec.diaryId) {
        delete map[entryId];
        saveJson(SHARED_KEY, map);
      }
      toast('공유를 취소했어요.');
      refreshFeed();
      return res;
    }).catch(function () {
      reasonToast('error');
      return { ok: false, reason: 'error' };
    });
    shareInFlight[entryId] = pending;
    pending.then(function () { delete shareInFlight[entryId]; });
    return pending;
  }
  function isShared(entryId) { return !!sharedMap()[entryId]; }

  // ---- Feed UI (mounted into the writing tab) ----
  var feedRoot = null;
  var feedState = { status: 'idle', diaries: [], hasMore: false, nextCursor: null, loadingMore: false, refreshing: false };
  // Cycle 634: board.js already sequence-guards its refresh, but the
  // diary feed did not. mountFeed refreshes on every writing-tab
  // render, so overlapping refreshes could land out of order and an
  // older page could overwrite a newer one; a load-more in flight
  // during a refresh merged its stale page into the fresh list and
  // clobbered the fresh cursor/hasMore. Only the latest refresh
  // generation may apply; load-more applies only within its own.
  var feedRefreshSeq = 0;
  function feedRequestDecision(requestSeq, currentSeq) {
    return requestSeq === currentSeq ? 'apply' : 'drop-stale';
  }
  // Cycle 642: load-more must not start during a refresh (it would
  // capture the new generation with the old cursor), and a comment
  // submit completion must only clear the exact submitted draft.
  function feedLoadMoreDecision(loadingMore, refreshing) {
    return !loadingMore && !refreshing ? 'start' : 'blocked';
  }
  function feedDraftClearDecision(submitted, current) {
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
  function mountFeed(container) {
    if (!container) return;
    feedRoot = container;
    renderFeed();
    refreshFeed();
  }
  function refreshFeed() {
    if (!feedRoot) return Promise.resolve();
    if (!configured) {
      feedState = { status: 'preparing', diaries: [], hasMore: false, nextCursor: null, loadingMore: false, refreshing: false };
      renderFeed();
      return Promise.resolve();
    }
    var seq = ++feedRefreshSeq;
    if (feedState.status !== 'ready') {
      feedState = { status: 'loading', diaries: feedState.diaries, hasMore: false, nextCursor: null, loadingMore: false, refreshing: true };
      renderFeed();
    } else {
      feedState.refreshing = true;
      var moreBtn = feedRoot.querySelector('.diary-feed-more');
      if (moreBtn) moreBtn.disabled = true;
    }
    return ensureClient().then(function (client) {
      return client.fetchFeed();
    }).then(function (res) {
      if (feedRequestDecision(seq, feedRefreshSeq) !== 'apply') return;
      if (res.ok) {
        feedState = { status: 'ready', diaries: res.diaries,
          hasMore: !!res.hasMore, nextCursor: res.nextCursor || null, loadingMore: false, refreshing: false };
      } else {
        feedState = { status: res.reason === 'preparing' ? 'preparing' : 'error',
          diaries: [], hasMore: false, nextCursor: null, loadingMore: false, refreshing: false };
      }
      renderFeed();
    }).catch(function () {
      if (feedRequestDecision(seq, feedRefreshSeq) !== 'apply') return;
      feedState = { status: 'error', diaries: [], hasMore: false, nextCursor: null, loadingMore: false, refreshing: false };
      renderFeed();
    });
  }
  function loadMoreFeed() {
    if (!feedRoot ||
        feedLoadMoreDecision(feedState.loadingMore, feedState.refreshing) !== 'start' ||
        !feedState.hasMore || !feedState.nextCursor) return Promise.resolve();
    feedState.loadingMore = true;
    renderFeed();
    var cursor = feedState.nextCursor;
    var seq = feedRefreshSeq;
    return ensureClient().then(function (client) {
      return client.fetchFeed(cursor);
    }).then(function (res) {
      if (feedRequestDecision(seq, feedRefreshSeq) !== 'apply') return;
      feedState.loadingMore = false;
      if (!res.ok) { reasonToast(res.reason); renderFeed(); return; }
      feedState.diaries = dfMergePage(feedState.diaries, res.diaries);
      feedState.hasMore = !!res.hasMore;
      feedState.nextCursor = res.nextCursor || null;
      renderFeed();
    }).catch(function () {
      if (feedRequestDecision(seq, feedRefreshSeq) !== 'apply') return;
      feedState.loadingMore = false;
      reasonToast('error');
      renderFeed();
    });
  }
  function renderFeed() {
    if (!feedRoot) return;
    feedRoot.textContent = '';
    var head = el('div', 'diary-feed-head');
    head.appendChild(el('span', 'diary-feed-title', '📖 일기 공유 피드'));
    var refreshBtn = el('button', 'tool-pill-btn diary-feed-refresh', '새로고침');
    refreshBtn.type = 'button';
    refreshBtn.addEventListener('click', function () { refreshFeed(); });
    head.appendChild(refreshBtn);
    feedRoot.appendChild(head);
    var policy = el('details', 'rpg-head-details social-policy-fold');
    policy.appendChild(el('summary', '', '자세히'));
    policy.appendChild(el('div', 'diary-feed-policy',
      '공유한 일기는 누구나 볼 수 있어요. 내 일기는 공유 취소로 지울 수 있어요.'));
    feedRoot.appendChild(policy);
    var body = el('div', 'diary-feed-body');
    feedRoot.appendChild(body);
    if (feedState.status === 'loading') {
      body.appendChild(el('div', 'quest-empty-row social-note', '피드를 불러오는 중이에요…'));
      return;
    }
    if (feedState.status === 'preparing') {
      body.appendChild(el('div', 'quest-empty-row social-note',
        '일기 공유 피드를 준비 중이에요. 조금만 기다려 주세요.'));
      return;
    }
    if (feedState.status === 'error') {
      body.appendChild(el('div', 'quest-empty-row social-note', '피드를 불러오지 못했어요.'));
      var retry = el('button', 'tool-pill-btn', '다시 시도');
      retry.type = 'button';
      retry.addEventListener('click', function () { refreshFeed(); });
      body.appendChild(retry);
      return;
    }
    if (!feedState.diaries.length && !feedState.hasMore) {
      body.appendChild(el('div', 'quest-empty-row social-note',
        '아직 공유된 일기가 없어요. 첫 일기를 공유해 보세요!'));
      return;
    }
    feedState.diaries.forEach(function (diary) {
      body.appendChild(diaryCard(diary));
    });
    if (feedState.hasMore) {
      var moreBtn = el('button', 'tool-pill-btn diary-feed-more',
        feedState.loadingMore || feedState.refreshing
          ? '불러오는 중이에요…' : '이전 일기 더 보기');
      moreBtn.type = 'button';
      moreBtn.disabled = !!(feedState.loadingMore || feedState.refreshing);
      moreBtn.addEventListener('click', function () { loadMoreFeed(); });
      body.appendChild(moreBtn);
    }
  }
  function diaryCard(diary) {
    // Cycle 509 (UI overhaul stage 19): one-line pill row; full
    // diary, actions and comments live in the expanded detail.
    var card = el('details', 'social-row-wrap diary-feed-card');
    var row = el('summary', 'quest-row social-row diary-row');
    row.appendChild(el('span', 'quest-row-dot'));
    var main = el('span', 'quest-row-main');
    main.appendChild(el('strong', '', diary.prompt || diary.body));
    main.appendChild(el('span', '', diary.nickname + ' · ' + fmtDate(diary.createdAt)));
    row.appendChild(main);
    if (diary.score !== null) {
      row.appendChild(el('span', 'mini-tag gold', diary.score + '점'));
    }
    row.appendChild(el('span', 'mini-tag', '♥ ' + diary.likeCount));
    row.appendChild(el('span', 'mini-tag', '💬 ' + diary.commentCount));
    row.appendChild(el('span', 'quest-row-chevron', '⌄'));
    card.appendChild(row);
    var detail = el('div', 'forge-row-detail social-row-detail');
    if (diary.prompt) {
      detail.appendChild(el('div', 'writing-history-prompt', '주제: ' + diary.prompt));
    }
    detail.appendChild(el('div', 'card-jp diary-feed-text', diary.body));
    var actions = el('div', 'writing-history-actions diary-feed-actions');
    var likeBtn = el('button', 'tool-pill-btn diary-like-btn' + (diary.likedByMe ? ' active' : ''),
      (diary.likedByMe ? '♥' : '♡') + ' 좋아요 ' + diary.likeCount);
    likeBtn.type = 'button';
    likeBtn.setAttribute('aria-pressed', String(diary.likedByMe));
    likeBtn.addEventListener('click', function () { toggleLike(diary, likeBtn); });
    actions.appendChild(likeBtn);
    var commentBtn = el('button', 'tool-pill-btn diary-comment-btn',
      '💬 댓글 ' + diary.commentCount);
    commentBtn.type = 'button';
    actions.appendChild(commentBtn);
    var myTokens = myDiaryTokens();
    if (myTokens[diary.id]) {
      var delBtn = el('button', 'tool-pill-btn diary-delete-btn', '내 일기 삭제');
      delBtn.type = 'button';
      delBtn.addEventListener('click', function () {
        // Cycle 635: in-flight guard (like/submit parity) -- a
        // double-tap fired two deletes and double toasts.
        if (delBtn.disabled) return;
        if (!deleteConfirmArmed(delBtn, '정말 삭제')) return; // cycle 687
        delBtn.disabled = true;
        ensureClient().then(function (client) {
          return client.deleteDiary(diary.id, myTokens[diary.id]);
        }).then(function (res) {
          if (!res.ok) { delBtn.disabled = false; delBtn.textContent = delBtn.dataset.deleteOrigLabel || '내 일기 삭제'; reasonToast(res.reason); return; }
          var map = sharedMap();
          Object.keys(map).forEach(function (entryId) {
            if (map[entryId] && map[entryId].diaryId === diary.id) delete map[entryId];
          });
          saveJson(SHARED_KEY, map);
          toast('공유를 취소했어요.');
          refreshFeed();
        }).catch(function () {
          delBtn.disabled = false;
          delBtn.textContent = delBtn.dataset.deleteOrigLabel || '내 일기 삭제';
          reasonToast('error');
        });
      });
      actions.appendChild(delBtn);
    }
    detail.appendChild(actions);
    var commentBox = el('div', 'diary-comments hidden');
    detail.appendChild(commentBox);
    card.appendChild(detail);
    commentBtn.addEventListener('click', function () {
      var open = !commentBox.classList.contains('hidden');
      if (open) { commentBox.classList.add('hidden'); return; }
      commentBox.classList.remove('hidden');
      loadComments(diary, commentBox, commentBtn);
    });
    return card;
  }
  function toggleLike(diary, btn) {
    btn.disabled = true;
    ensureClient().then(function (client) {
      return diary.likedByMe
        ? client.unlike(diary.id, authorSecret())
        : client.like(diary.id, authorSecret());
    }).then(function (res) {
      btn.disabled = false;
      if (!res.ok) { reasonToast(res.reason); return; }
      diary.likedByMe = !diary.likedByMe;
      var liked = likedIds();
      if (diary.likedByMe) liked.add(diary.id); else liked.delete(diary.id);
      saveLikedIds(liked);
      if (feedClient) feedClient.likedIds = liked;
      diary.likeCount = Math.max(0, diary.likeCount + (diary.likedByMe ? 1 : -1));
      btn.textContent = (diary.likedByMe ? '♥' : '♡') + ' 좋아요 ' + diary.likeCount;
      btn.classList.toggle('active', diary.likedByMe);
      btn.setAttribute('aria-pressed', String(diary.likedByMe));
    }).catch(function () {
      btn.disabled = false;
      reasonToast('error');
    });
  }
  // Cycle 197: comment list is stateful so load-more pages, a
  // just-posted own comment and deletes all update in place
  // instead of reloading page 1 (which hid everything past the
  // old 100 cap and reset the count to the loaded length).
  // Cycle 640: per-box load generation (board.js parity).
  // Closing and reopening the comment list queues a second
  // loadComments; without a sequence guard the older response
  // could land last and overwrite the fresh list, and a
  // load-more still in flight from the previous open would
  // merge its stale page into the new state.
  function commentLoadDecision(requestSeq, currentSeq) {
    return requestSeq === currentSeq ? 'apply' : 'drop-stale';
  }
  function loadComments(diary, box, commentBtn) {
    var seq = box._commentLoadSeq = (box._commentLoadSeq || 0) + 1;
    box.textContent = '';
    box.appendChild(el('div', 'quest-empty-row social-note', '댓글을 불러오는 중이에요…'));
    ensureClient().then(function (client) {
      return client.fetchComments(diary.id);
    }).then(function (res) {
      if (commentLoadDecision(seq, box._commentLoadSeq) !== 'apply') return;
      if (!res.ok) {
        box.textContent = '';
        box.appendChild(el('div', 'quest-empty-row social-note',
          res.reason === 'preparing'
            ? '일기 공유 피드를 준비 중이에요. 조금만 기다려 주세요.'
            : '댓글을 불러오지 못했어요.'));
        return;
      }
      var restoredDraft = loadCommentDraft(diary.id);
      var state = {
        seq: seq,
        comments: res.comments, hasMore: !!res.hasMore,
        nextCursor: res.nextCursor || null, loadingMore: false,
        draft: restoredDraft, draftRestored: !!restoredDraft
      };
      // Loaded length is the true count only when exhausted;
      // otherwise keep the feed count (never shrink it to a page).
      diary.commentCount = state.hasMore
        ? Math.max(diary.commentCount || 0, state.comments.length)
        : state.comments.length;
      commentBtn.textContent = '💬 댓글 ' + diary.commentCount;
      renderComments(diary, box, commentBtn, state);
    }).catch(function () {
      if (commentLoadDecision(seq, box._commentLoadSeq) !== 'apply') return;
      box.textContent = '';
      box.appendChild(el('div', 'quest-empty-row social-note', '댓글을 불러오지 못했어요.'));
    });
  }
  function renderComments(diary, box, commentBtn, state) {
    box.textContent = '';
    var list = el('div', 'diary-comment-list');
    if (!state.comments.length) {
      list.appendChild(el('div', 'quest-empty-row social-note',
        '아직 댓글이 없어요. 첫 댓글을 남겨 보세요!'));
    }
    state.comments.forEach(function (c) {
      list.appendChild(commentRow(diary, c, box, commentBtn, state));
    });
    box.appendChild(list);
    if (state.hasMore) {
      var moreBtn = el('button', 'tool-pill-btn diary-comment-more',
        state.loadingMore ? '불러오는 중이에요…' : '댓글 더 보기');
      moreBtn.type = 'button';
      moreBtn.disabled = !!state.loadingMore;
      moreBtn.addEventListener('click', function () {
        if (state.loadingMore || !state.nextCursor) return;
        state.loadingMore = true;
        renderComments(diary, box, commentBtn, state);
        var seq = state.seq;
        ensureClient().then(function (client) {
          return client.fetchComments(diary.id, state.nextCursor);
        }).then(function (res) {
          if (commentLoadDecision(seq, box._commentLoadSeq) !== 'apply') return;
          state.loadingMore = false;
          if (!res.ok) { reasonToast(res.reason); renderComments(diary, box, commentBtn, state); return; }
          state.comments = dfMergePageAsc(state.comments, res.comments);
          state.hasMore = !!res.hasMore;
          state.nextCursor = res.nextCursor || null;
          diary.commentCount = Math.max(diary.commentCount || 0, state.comments.length);
          commentBtn.textContent = '💬 댓글 ' + diary.commentCount;
          renderComments(diary, box, commentBtn, state);
        }).catch(function () {
          if (commentLoadDecision(seq, box._commentLoadSeq) !== 'apply') return;
          state.loadingMore = false;
          reasonToast('error');
          renderComments(diary, box, commentBtn, state);
        });
      });
      box.appendChild(moreBtn);
    }
    var draftNote = null;
    if (state.draftRestored && state.draft) {
      draftNote = el('div', 'quest-empty-row social-note diary-draft-note',
        '작성 중이던 초안을 복원했어요. 제출하면 지워져요.');
      box.appendChild(draftNote);
    }
    var row = el('div', 'diary-comment-row');
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'diary-comment-input';
    input.maxLength = dfMaxLengthUnits(DIARY_COMMENT_MAX);
    input.placeholder = '댓글을 입력하세요 (일본어도 좋아요!)';
    input.setAttribute('aria-label', '댓글 입력');
    input.setAttribute('enterkeyhint', 'send');
    input.setAttribute('autocomplete', 'off');
    input.value = state.draft || '';
    function autosaveCommentDraft() {
      state.draft = input.value;
      saveCommentDraft(diary.id, input.value);
      if (!input.value.trim()) {
        state.draftRestored = false;
        if (draftNote && draftNote.parentNode) {
          draftNote.parentNode.removeChild(draftNote);
          draftNote = null;
        }
      }
    }
    input.addEventListener('input', autosaveCommentDraft);
    input.addEventListener('compositionend', autosaveCommentDraft);
    var send = el('button', 'tool-pill-btn diary-comment-send', '등록');
    send.type = 'button';
    function submit() {
      // Cycle 637: Enter calls submit() directly, bypassing the
      // disabled send button -- a double Enter (or Enter after a
      // tap) posted the same comment twice while in flight.
      if (send.disabled) return;
      var text = input.value;
      if (!text.trim()) return;
      send.disabled = true;
      ensureClient().then(function (client) {
        return client.comment(diary.id, text);
      }).then(function (r) {
        send.disabled = false;
        if (!r.ok) { reasonToast(r.reason); return; }
        if (r.comment && r.token) {
          var tokens = commentTokens();
          tokens[r.comment.id] = r.token;
          saveJson(COMMENT_TOKENS_KEY, tokens);
        }
        var storedDraft = loadCommentDraft(diary.id);
        if (feedDraftClearDecision(text, input.value) === 'clear' &&
            feedDraftClearDecision(text, storedDraft) === 'clear') {
          state.draft = '';
          clearCommentDraft(diary.id);
        } else {
          state.draft = input.value !== text ? input.value : storedDraft;
          saveCommentDraft(diary.id, state.draft);
        }
        state.draftRestored = false;
        window.dispatchEvent(new CustomEvent('kotoba:social-moment',
          { detail: { kind: 'diary-comment' } }));
        if (r.comment) {
          // Append in place: reloading page 1 would hide the new
          // comment behind unloaded pages on a busy diary.
          state.comments = dfMergePageAsc(state.comments, [r.comment]);
          diary.commentCount = (diary.commentCount || 0) + 1;
          commentBtn.textContent = '💬 댓글 ' + diary.commentCount;
          renderComments(diary, box, commentBtn, state);
        } else {
          loadComments(diary, box, commentBtn);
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
  function commentRow(diary, comment, box, commentBtn, state) {
    var row = el('div', 'diary-comment-line');
    row.appendChild(el('span', 'diary-feed-nick', comment.nickname));
    row.appendChild(el('span', 'diary-comment-text', comment.body));
    var tokens = commentTokens();
    if (tokens[comment.id]) {
      var del = el('button', 'mp-chat-act diary-comment-delete', '삭제');
      del.type = 'button';
      del.addEventListener('click', function () {
        if (del.disabled) return;
        if (!deleteConfirmArmed(del, '정말 삭제')) return; // cycle 687
        del.disabled = true;
        ensureClient().then(function (client) {
          return client.deleteComment(comment.id, tokens[comment.id]);
        }).then(function (res) {
          if (!res.ok) { del.disabled = false; del.textContent = del.dataset.deleteOrigLabel || '삭제'; reasonToast(res.reason); return; }
          var t2 = commentTokens();
          delete t2[comment.id];
          saveJson(COMMENT_TOKENS_KEY, t2);
          state.comments = state.comments.filter(function (c) { return c.id !== comment.id; });
          diary.commentCount = Math.max(0, (diary.commentCount || 0) - 1);
          commentBtn.textContent = '💬 댓글 ' + diary.commentCount;
          renderComments(diary, box, commentBtn, state);
        }).catch(function () {
          del.disabled = false;
          del.textContent = del.dataset.deleteOrigLabel || '삭제';
          reasonToast('error');
        });
      });
      row.appendChild(del);
    }
    return row;
  }

  window.KotobaDiaryFeed = {
    core: DiaryCore,
    writeIntentStore: writeIntentStore,
    isConfigured: function () { return configured; },
    isShared: isShared,
    shareEntry: shareEntry,
    unshareEntry: unshareEntry,
    mountFeed: mountFeed,
    refreshFeed: refreshFeed,
    // QA/capture only: render a fake feed without a server, or
    // force the preparing state (tables not applied yet).
    _debugFeed: function (rows) {
      feedState = {
        status: 'ready', hasMore: false, nextCursor: null, loadingMore: false, refreshing: false,
        diaries: (rows || []).map(function (r) {
          var d = dfDecodeDiary(r, null);
          if (d) {
            d.likeCount = r.likeCount || 0;
            d.commentCount = r.commentCount || 0;
            d.likedByMe = !!r.likedByMe;
          }
          return d;
        }).filter(Boolean)
      };
      renderFeed();
      return feedState.diaries.length;
    },
    _debugPreparing: function () {
      feedState = { status: 'preparing', diaries: [], hasMore: false, nextCursor: null, loadingMore: false, refreshing: false };
      renderFeed();
    },
    // QA/capture only: swap in a fake supabase-like client.
    _debugSetClient: function (client) {
      var mpCore = window.KotobaMultiplayer && window.KotobaMultiplayer.core;
      feedClient = new DiaryFeedClient({
        client: client,
        authorId: authorId(),
        likedIds: likedIds(),
        getNickname: function () {
          return window.KotobaMultiplayer && window.KotobaMultiplayer.getNickname
            ? window.KotobaMultiplayer.getNickname() : '게스트';
        },
        filterFn: mpCore ? mpCore.filterProfanity : null,
        intentStore: writeIntentStore()
      });
      return true;
    }
  };
})();
