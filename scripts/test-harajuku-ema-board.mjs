#!/usr/bin/env node
// Cycle 306 standalone Node stub test for Meiji Jingu custom Ema & shared board:
// covers custom ema hang + local persistence + backward compatibility,
// length/profanity/link/rate-limit validation, XSS-safe DOM rendering (textContent only),
// Supabase EmaBoardClient pagination + delete-own token-hash verification, and offline/preparing fallback.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hjSrc = readFileSync(join(root, 'game', 'js', 'harajuku-system.js'), 'utf8');
const seSrc = readFileSync(join(root, 'game', 'js', 'study-engine.js'), 'utf8');
const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');

function sha256Hex(str) {
  return createHash('sha256').update(String(str), 'utf8').digest('hex');
}

// Minimal DOM mock that strictly tracks textContent vs innerHTML to assert zero XSS innerHTML writes.
function makeMockEl(tag = 'div') {
  const listeners = {};
  let _innerHTML = '';
  let _textContent = '';
  let innerHtmlWrites = 0;
  const el = {
    tagName: tag.toUpperCase(),
    className: '',
    style: {},
    dataset: {},
    disabled: false,
    children: [],
    parentNode: null,
    get textContent() { return _textContent; },
    set textContent(v) {
      _textContent = String(v == null ? '' : v);
      if (_textContent === '') this.children = [];
    },
    get innerHTML() { return _innerHTML; },
    set innerHTML(v) {
      innerHtmlWrites++;
      _innerHTML = String(v == null ? '' : v);
    },
    get _innerHtmlWrites() { return innerHtmlWrites; },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      child.parentNode = null;
    },
    setAttribute() {},
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    click() { (listeners.click || []).forEach((fn) => fn()); },
    classList: {
      add() {}, remove() {}, toggle() {}
    }
  };
  return el;
}

function collectNodes(rootEl, out = []) {
  out.push(rootEl);
  for (const c of rootEl.children || []) collectNodes(c, out);
  return out;
}

globalThis.document = { createElement: (tag) => makeMockEl(tag) };
globalThis.window = {
  THREE: {
    Object3D: class {
      constructor() {
        this.position = { set() {} };
        this.rotation = { set() {} };
        this.scale = { set() {} };
        this.matrix = {};
      }
      updateMatrix() {}
    },
    Color: class { setHex() { return this; } }
  },
  KotobaToon: {}
};

eval(hjSrc);
const Hj = globalThis.window.ShibuyaHarajuku;
assert.ok(Hj && Hj.hangCustomEma && Hj.validateEmaInput && Hj.EmaBoardClient,
  'Cycle 306 custom ema APIs must be mounted on window.ShibuyaHarajuku');

// ------------------------------------------------------------------
// 1. Custom ema hang + local persistence + backward compatibility
// ------------------------------------------------------------------
{
  let saves = 0;
  const mockStudy = {
    profile: {
      harajukuShrine: {
        // Pre-existing cycle 301 legacy entry without text/nickname
        emaWishes: [{ id: 'goukaku', dateStr: '2026-12-22' }],
        omikujiDate: '',
        omikujiLast: null
      }
    },
    saveProfile: () => { saves++; }
  };
  const rateState = { val: {} };
  const rateStore = { get: () => rateState.val, set: (v) => { rateState.val = v; } };

  // Legacy entry resolves cleanly
  const legacyResolved = Hj.resolveLocalEmaEntry(mockStudy.profile.harajukuShrine.emaWishes[0]);
  assert.ok(legacyResolved.text.includes('合格祈願'), 'Legacy preset entry should resolve to wish text');
  assert.equal(legacyResolved.nickname, '참배객');

  // Custom free-text ema hang
  const t0 = Date.parse('2026-12-23T01:00:00Z');
  const r1 = Hj.hangCustomEma(
    { text: '今年こそJLPT N2合格！', nickname: '하루' },
    { study: mockStudy, dateStr: '2026-12-23', now: t0, rateStore }
  );
  assert.equal(r1.ok, true);
  assert.equal(r1.entry.id, 'custom');
  assert.equal(r1.entry.text, '今年こそJLPT N2合格！');
  assert.equal(r1.entry.nickname, '하루');
  assert.equal(r1.totalHung, 2);
  assert.equal(saves, 1);

  // Preset-seeded custom ema preserves presetId
  const r2 = Hj.hangCustomEma(
    { text: '健康祈願 · 가족 모두 건강!', nickname: '유즈', presetId: 'kenkou' },
    { study: mockStudy, dateStr: '2026-12-23', now: t0 + 61000, rateStore }
  );
  assert.equal(r2.ok, true);
  assert.equal(r2.entry.id, 'kenkou');
  assert.equal(r2.totalHung, 3);

  // Legacy hangEmaWish API remains 100% backward compatible
  const legacyHang = Hj.hangEmaWish('ryouen', { study: mockStudy, dateStr: '2026-12-23' });
  assert.equal(legacyHang.ok, true);
  assert.equal(legacyHang.totalHung, 4);

  // Verify cap at 24 entries
  for (let i = 0; i < 25; i++) {
    Hj.hangCustomEma(
      { text: `소원 ${i}`, nickname: '하루' },
      { study: mockStudy, dateStr: '2026-12-23', skipRateLimit: true }
    );
  }
  assert.equal(mockStudy.profile.harajukuShrine.emaWishes.length, 24, 'emaWishes must cap at 24');
}

// ------------------------------------------------------------------
// 2. Length, profanity, link, and rate-limit validation
// ------------------------------------------------------------------
{
  // Empty
  assert.equal(Hj.validateEmaInput({ text: '   ', nickname: '하루' }).reason, 'empty');

  // Exact 60 code points (including emoji astral char) passes; 61 fails
  const sixty = 'あ'.repeat(59) + '🌸';
  const sixtyOne = 'あ'.repeat(60) + '🌸';
  assert.equal(Hj.validateEmaInput({ text: sixty, nickname: '하루' }).ok, true, '60 code points must pass');
  assert.equal(Hj.validateEmaInput({ text: sixtyOne, nickname: '하루' }).reason, 'too_long', '61 code points must fail');

  // Links / URLs rejected in both text and nickname
  for (const bad of [
    'https://spam.example/wish',
    'http://evil.kr',
    'www.test.jp 방문하세요',
    'check out mysite.com please',
    'ｈｔｔｐｓ：／／ｆｕｌｌｗｉｄｔｈ．ｃｏｍ',
    'javascript:alert(1)'
  ]) {
    assert.equal(Hj.validateEmaInput({ text: bad, nickname: '하루' }).reason, 'link', `Link should be blocked: ${bad}`);
  }
  assert.equal(Hj.validateEmaInput({ text: '합격 기원', nickname: 'spam.io' }).reason, 'link', 'Link in nickname must be blocked');

  // Profanity rejected (Korean, spaced, zero-width, English, Japanese, external filterFn)
  for (const bad of ['씨발 합격', '씨 발', '씨\u200b발', 'f.u.c.k this', 'shiiiiit', '死ね']) {
    assert.equal(Hj.validateEmaInput({ text: bad, nickname: '하루' }).reason, 'profanity', `Profanity should be blocked: ${bad}`);
  }
  assert.equal(
    Hj.validateEmaInput({ text: 'custombadword', nickname: '하루' }, {
      filterFn: (s) => s.replace('custombadword', '***')
    }).reason,
    'profanity',
    'External multiplayer/board filterFn match must reject'
  );

  // Rate limit: 1 per minute + daily cap 10 per KST day
  const rateState = { val: {} };
  const rateStore = { get: () => rateState.val, set: (v) => { rateState.val = v; } };
  const mockStudy = { profile: {}, saveProfile() {} };
  const baseTime = Date.parse('2026-12-23T00:00:00Z');

  const first = Hj.hangCustomEma({ text: '첫 소원', nickname: '하루' }, {
    study: mockStudy, dateStr: '2026-12-23', now: baseTime, rateStore
  });
  assert.equal(first.ok, true);

  const tooSoon = Hj.hangCustomEma({ text: '두 번째 소원', nickname: '하루' }, {
    study: mockStudy, dateStr: '2026-12-23', now: baseTime + 30_000, rateStore
  });
  assert.equal(tooSoon.ok, false);
  assert.equal(tooSoon.reason, 'cooldown');

  // Fill remaining 9 of the 10 daily cap, spaced > 60s apart
  for (let i = 1; i < 10; i++) {
    const r = Hj.hangCustomEma({ text: `소원 ${i}`, nickname: '하루' }, {
      study: mockStudy, dateStr: '2026-12-23', now: baseTime + i * 65_000, rateStore
    });
    assert.equal(r.ok, true, `Daily hang #${i + 1} should succeed`);
  }
  const overCap = Hj.hangCustomEma({ text: '11번째 소원', nickname: '하루' }, {
    study: mockStudy, dateStr: '2026-12-23', now: baseTime + 10 * 65_000, rateStore
  });
  assert.equal(overCap.ok, false);
  assert.equal(overCap.reason, 'daily_cap');

  // Next KST day resets daily cap
  const nextDay = Hj.hangCustomEma({ text: '다음날 소원', nickname: '하루' }, {
    study: mockStudy, dateStr: '2026-12-24', now: baseTime + 24 * 3600_000, rateStore
  });
  assert.equal(nextDay.ok, true, 'Daily cap must reset on next KST day');
}

// ------------------------------------------------------------------
// 3. XSS-safe board list rendering (textContent only, zero innerHTML)
// ------------------------------------------------------------------
{
  const container = makeMockEl('div');
  const xssText = '<img src=x onerror="alert(1)"> 합격!';
  const xssNick = '<script>alert(2)</script>';
  let deletedId = null;
  let deletedTok = null;

  Hj.renderEmaBoardList(container, [
    {
      id: '11111111-1111-4111-8111-111111111111',
      text: xssText,
      nickname: xssNick,
      createdAt: '2026-12-23T02:00:00Z'
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      text: '다른 사람의 소원',
      nickname: '소라',
      createdAt: '2026-12-23T01:00:00Z'
    }
  ], {
    ownTokens: { '11111111-1111-4111-8111-111111111111': 'my-secret-token-1234567890' },
    onDelete: (id, tok) => { deletedId = id; deletedTok = tok; }
  });

  const allNodes = collectNodes(container);
  for (const n of allNodes) {
    assert.equal(n._innerHtmlWrites, 0, 'renderEmaBoardList must NEVER use innerHTML');
  }
  const textNode = allNodes.find((n) => n.className === 'shrine-ema-card-text');
  const nickNode = allNodes.find((n) => n.className === 'shrine-ema-card-nick');
  assert.equal(textNode.textContent, xssText, 'XSS text must be assigned verbatim to textContent');
  assert.equal(nickNode.textContent, xssNick, 'XSS nickname must be assigned verbatim to textContent');

  // Delete button appears ONLY for own ema
  const delBtns = allNodes.filter((n) => n.className === 'shrine-ema-del-btn');
  assert.equal(delBtns.length, 1, 'Only own ema should render a delete button');
  // Cycle 687: first tap only arms (정말 삭제), second confirms.
  delBtns[0].click();
  assert.equal(deletedId, null, 'first tap must not delete');
  delBtns[0].dataset.deleteArmedAt = String(performance.now() - 1000);
  delBtns[0].click();
  assert.equal(deletedId, '11111111-1111-4111-8111-111111111111');
  assert.equal(deletedTok, 'my-secret-token-1234567890');
}

// ------------------------------------------------------------------
// 4. EmaBoardClient: post, pagination (20/page), delete-own token-hash
// ------------------------------------------------------------------
{
  const dbRows = [];
  let idSeq = 1;
  let lastSelectedCols = '';

  function makeUuid(n) {
    const hex = String(n).padStart(12, '0');
    return `00000000-0000-4000-8000-${hex}`;
  }

  // Seed 24 remote rows from other users
  for (let i = 1; i <= 24; i++) {
    const sec = String(i).padStart(2, '0');
    dbRows.push({
      id: makeUuid(idSeq++),
      text: `みんなの願い #${i}`,
      nickname: `유저${i}`,
      author_token_hash: sha256Hex(`other-user-token-${i}-padding`),
      created_at: `2026-12-23T00:00:${sec}.000Z`
    });
  }

  const mockSupabase = {
    from(table) {
      assert.equal(table, 'ema_board');
      return {
        select(cols) {
          lastSelectedCols = cols;
          assert.ok(!cols.includes('author_token_hash'), 'SELECT must never request author_token_hash');
          let orFilter = null;
          const chain = {
            order() { return chain; },
            or(f) { orFilter = f; return chain; },
            limit(n) {
              let rows = dbRows.slice().sort((a, b) => {
                if (a.created_at !== b.created_at) return a.created_at < b.created_at ? 1 : -1;
                return a.id < b.id ? 1 : (a.id > b.id ? -1 : 0);
              });
              if (orFilter) {
                const m = orFilter.match(/created_at\.lt\."([^"]+)",and\(created_at\.eq\."([^"]+)",id\.lt\.([^)]+)\)/);
                assert.ok(m, `Expected keyset cursor filter, got ${orFilter}`);
                const [, ts, , cid] = m;
                rows = rows.filter((r) => r.created_at < ts || (r.created_at === ts && r.id < cid));
              }
              const data = rows.slice(0, n).map(({ id, text, nickname, created_at }) => ({
                id, text, nickname, created_at
              }));
              return Promise.resolve({ data, error: null });
            }
          };
          return chain;
        },
        insert(payload) {
          assert.match(payload.author_token_hash, /^[0-9a-f]{64}$/, 'author_token_hash must be 64-char sha256 hex');
          const row = {
            id: makeUuid(idSeq++),
            text: payload.text,
            nickname: payload.nickname,
            author_token_hash: payload.author_token_hash,
            created_at: '2026-12-23T01:00:00.000Z'
          };
          dbRows.push(row);
          return {
            select(cols) {
              assert.ok(!cols.includes('author_token_hash'));
              return {
                single() {
                  return Promise.resolve({
                    data: { id: row.id, text: row.text, nickname: row.nickname, created_at: row.created_at },
                    error: null
                  });
                }
              };
            }
          };
        }
      };
    },
    rpc(name, args) {
      assert.equal(name, 'delete_ema');
      const expectedHash = sha256Hex(args.p_token);
      const idx = dbRows.findIndex((r) => r.id === args.p_id && r.author_token_hash === expectedHash);
      if (idx >= 0) {
        dbRows.splice(idx, 1);
        return Promise.resolve({ data: true, error: null });
      }
      return Promise.resolve({ data: false, error: null });
    }
  };

  const client = new Hj.EmaBoardClient({
    client: mockSupabase,
    hashFn: (tok) => Promise.resolve(sha256Hex(tok))
  });

  // Post own ema
  const myToken = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  const wrongToken = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
  const posted = await client.postEma({ text: '日本語ペラペラになりたい！', nickname: '하루' }, myToken);
  assert.equal(posted.ok, true);
  assert.equal(posted.item.text, '日本語ペラペラになりたい！');
  assert.equal(posted.item.nickname, '하루');
  assert.equal('author_token_hash' in posted.item, false, 'Decoded row must not expose author_token_hash');

  // Fetch page 1 (20 items) + page 2 (5 items) via cursor pagination
  const p1 = await client.fetchPage();
  assert.equal(p1.ok, true);
  assert.equal(p1.items.length, 20);
  assert.equal(p1.hasMore, true);
  assert.ok(p1.nextCursor && p1.nextCursor.id);
  assert.equal(p1.items[0].id, posted.item.id, 'Newest posted ema should appear first');

  const p2 = await client.fetchPage(p1.nextCursor);
  assert.equal(p2.ok, true);
  assert.equal(p2.items.length, 5);
  assert.equal(p2.hasMore, false);
  const merged = Hj.emaCore.mergePage(p1.items, p2.items);
  assert.equal(merged.length, 25, 'All 25 unique rows should be paginated cleanly');

  // Delete own ema: wrong token fails, right token succeeds
  const badDel = await client.deleteEma(posted.item.id, wrongToken);
  assert.equal(badDel.ok, true);
  assert.equal(badDel.removed, false, 'Wrong token must NOT delete row');
  assert.equal(dbRows.length, 25);

  const okDel = await client.deleteEma(posted.item.id, myToken);
  assert.equal(okDel.ok, true);
  assert.equal(okDel.removed, true, 'Matching author token must delete own row');
  assert.equal(dbRows.length, 24);
  assert.ok(lastSelectedCols.includes('id') && !lastSelectedCols.includes('author_token_hash'));
}

// ------------------------------------------------------------------
// 5. Offline / table-not-yet-created / fetch-failure fallback
// ------------------------------------------------------------------
{
  const missingTableClient = new Hj.EmaBoardClient({
    client: {
      from() {
        return {
          select() {
            const chain = {
              order() { return chain; },
              limit() { return Promise.resolve({ data: null, error: { code: '42P01', message: 'relation "public.ema_board" does not exist' } }); }
            };
            return chain;
          }
        };
      }
    }
  });
  const prepRes = await missingTableClient.fetchPage();
  assert.equal(prepRes.ok, false);
  assert.equal(prepRes.reason, 'preparing', 'Missing table (42P01) must fail soft as preparing');

  const networkFailClient = new Hj.EmaBoardClient({
    client: {
      from() {
        return {
          select() {
            const chain = {
              order() { return chain; },
              limit() { return Promise.reject(new Error('Failed to fetch')); }
            };
            return chain;
          }
        };
      }
    }
  });
  const errRes = await networkFailClient.fetchPage();
  assert.equal(errRes.ok, false);
  assert.equal(errRes.reason, 'error', 'Network error must fail soft without throwing');

  const offlineClient = new Hj.EmaBoardClient({ client: null });
  const offRes = await offlineClient.fetchPage();
  assert.equal(offRes.ok, false);
  assert.equal(offRes.reason, 'offline');

  // Fallback list render shows subtle notice + local ema plaque
  const container = makeMockEl('div');
  Hj.renderEmaBoardList(container, [
    { id: 'local-1', text: '오프라인 소원', nickname: '하루', dateStr: '2026-12-23', isLocal: true }
  ], { notice: '공유 소원판에 연결할 수 없어 내 기기에만 저장돼요.' });
  const nodes = collectNodes(container);
  assert.ok(nodes.some((n) => n.className === 'shrine-ema-notice' && n.textContent.includes('내 기기에만')),
    'Offline fallback must render subtle sharing-unavailable notice');
  assert.ok(nodes.some((n) => n.className === 'shrine-ema-card-text' && n.textContent === '오프라인 소원'),
    'Offline fallback must still render locally hung ema');
}

// ------------------------------------------------------------------
// 6. Save migration & i18n coverage sanity checks
// ------------------------------------------------------------------
assert.ok(seSrc.includes('entry.text') && seSrc.includes('entry.nickname'),
  'study-engine.js sanitizeHarajukuShrine must preserve custom ema text & nickname');
assert.ok(enSrc.includes('Do not enter personal information'),
  'locales/en.js must include English privacy warning translation');
assert.ok(enSrc.includes('Shared Ema Board'),
  'locales/en.js must include English shared board title translation');

console.log('test-harajuku-ema-board: PASS');
